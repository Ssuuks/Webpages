import type { BattleResult, DefenseResult, RunnerResult } from "../contracts/battle.ts";
import type { Catalog } from "../contracts/catalog.ts";
import type { GameState, Notice } from "../contracts/state.ts";
import { RUN_RECEIPT_KEEP } from "../contracts/state.ts";
import { applyGrant } from "./grants.ts";

type RewardTable = Catalog["rewardTables"][number];

function checkedAmount(value: number): number {
  if (!Number.isSafeInteger(value) || value < 0) throw new RangeError("invalid settlement amount");
  return value;
}

/** DIP-02 §4.1 step 1: record the runner result, never recompute stars.
 * Run receipt idempotency belongs to settleRun/op:settle, not this helper. */
export function recordRunnerResult(game: GameState, result: RunnerResult): GameState {
  if (result.outcome === "aborted") return game;
  const stages = game.campaign.stages;
  const prev = (Object.hasOwn(stages, result.stageId) ? stages[result.stageId] : undefined)
    ?? { bestStars: 0, wins: 0, losses: 0 };
  const next = result.outcome === "win"
    ? { ...prev, wins: checkedAmount(prev.wins + 1), bestStars: Math.max(prev.bestStars, result.stars) }
    : { ...prev, losses: checkedAmount(prev.losses + 1) };
  return { ...game, campaign: { ...game.campaign, stages: { ...stages, [result.stageId]: next } } };
}

/** DIP-02 §4.2: compute and round each authored row separately.
 * Multiple rows for a currency accumulate; collected and special terms are not multiplied. */
export function calculateRunnerRewards(result: RunnerResult, table: RewardTable): Readonly<Record<string, number>> {
  if (result.outcome === "aborted") return {};
  const amounts = new Map<string, number>();
  const add = (id: string, base: number, collected: boolean, special: number): void => {
    const amount = checkedAmount(Math.round(base * (100 + result.coinGainPct) / 100)
      + (collected ? result.collectedCoins : 0) + special);
    amounts.set(id, checkedAmount((amounts.get(id) ?? 0) + amount));
  };
  if (result.outcome === "win") {
    for (const row of table.win) {
      add(row.currencyId, row.base + row.perStar * result.stars
        + row.perKills * Math.floor(result.kills / row.killDiv),
      row.addCollected, row.perSpecial * result.specialsAlive);
    }
  } else {
    for (const row of table.loss) {
      add(row.currencyId, row.base + row.perKills * Math.floor(result.kills / row.killDiv),
        row.addCollected, 0);
    }
  }
  return Object.fromEntries(amounts);
}

/** DIP-02 §4.1 step 2: apply the stage's reward table, using the result's frozen loadout values.
 * Receipt, first-win grants, day, and reconciliation are owned by later settlement steps. */
export function applyRunnerRewards(game: GameState, result: RunnerResult, catalog: Catalog):
  Readonly<{ game: GameState; rewards: Readonly<Record<string, number>> }> {
  if (result.outcome === "aborted") return { game, rewards: {} };
  const stage = catalog.stages.find(s => s.id === result.stageId);
  if (!stage) throw new Error("unknown runner stage: " + result.stageId);
  const table = catalog.rewardTables.find(t => t.id === stage.rewardTableId);
  if (!table) throw new Error("unknown reward table: " + stage.rewardTableId);
  const rewards = calculateRunnerRewards(result, table);
  const entries = Object.entries(rewards);
  if (!entries.length) return { game, rewards };
  const delta = entries.map(([id, amount]) => {
    const previous = (Object.hasOwn(game.wallet, id) ? game.wallet[id] : undefined) ?? 0;
    return [id, checkedAmount(previous + amount)] as const;
  });
  return { game: { ...game, wallet: { ...game.wallet, ...Object.fromEntries(delta) } }, rewards };
}

/** DIP-02 §4.1: the settlement orchestrator owns ordering; later domain owners supply
 * their transitions, never run receipts or day increments. Missing applicable owners
 * fail closed rather than committing a partial settlement. */
type RunReceipt = GameState["receipts"]["runs"][string];
type TriggerContext = GameState["content"]["occurrences"][string]["context"];
type Transition = Readonly<{game: GameState; notices: readonly Notice[]}>;
type DefenseTransition = Transition & Readonly<{rewards: Readonly<Record<string, number>>}>;
export type SettlementEvent = Readonly<{context: TriggerContext}> & (
  | Readonly<{kind: "after-win"; stageId: string}>
  | Readonly<{kind: "milestone"; milestoneId: string}>
  | Readonly<{kind: "grant"; actorId: string}>
  | Readonly<{kind: "npc-stage"; actorId: string; stage: GameState["npc"][string]["stage"]}>
  | Readonly<{kind: "alarm"; alarmId: string; alarmDefId: string; on: "created" | "resolved" | "failed"}>
);
export type SettlementOwners = Readonly<{
  settleDefense?: (game: GameState, result: DefenseResult, catalog: Catalog) => DefenseTransition;
  returnDispatches?: (game: GameState, newDay: number, catalog: Catalog) => Transition;
  expireAlarms?: (game: GameState, newDay: number, catalog: Catalog) => Transition;
  townPool?: (game: GameState, catalog: Catalog) => Transition;
  createOccurrences?: (game: GameState, events: readonly SettlementEvent[], catalog: Catalog) => GameState;
}>;
export type SettlementOutcome = Readonly<{game: GameState; notices: readonly Notice[]; receipt: RunReceipt | null}>;

const own = <T>(record: Readonly<Record<string, T>>, key: string): T | undefined =>
  Object.hasOwn(record, key) ? record[key] : undefined;
function runSeqOf(id: string): number {
  if (!/^run-[1-9]\d*$/.test(id)) throw new TypeError("invalid run id: " + id);
  return checkedAmount(Number(id.slice(4)));
}
function unavailable(owner: string): never {
  throw new Error("unsupported settlement owner: " + owner);
}
function eventMatches(scene: Catalog["scenes"][number], event: SettlementEvent): boolean {
  const t = scene.trigger;
  switch (event.kind) {
    case "after-win": return t.kind === event.kind && t.stageId === event.stageId;
    case "milestone": return t.kind === event.kind && t.milestoneId === event.milestoneId;
    case "grant": return t.kind === event.kind && t.actorId === event.actorId;
    case "npc-stage": return t.kind === event.kind && t.actorId === event.actorId && t.stage === event.stage;
    case "alarm": return t.kind === event.kind && t.alarmId === event.alarmDefId && t.on === event.on;
  }
}

export function settleRun(game: GameState, result: BattleResult, catalog: Catalog,
  owners: SettlementOwners = {}): SettlementOutcome {
  // 0: receipt idempotency (including already-pruned receipts); derive the new day.
  const key = result.runId;
  const seq = runSeqOf(key);
  const prior = own(game.receipts.runs, key);
  if (prior || seq <= game.receipts.runFloor) return {game, notices: [], receipt: prior ?? null};
  if (result.catalogId !== catalog.catalogId) throw new TypeError("settlement catalog mismatch");
  const day = game.counters.day;
  const newDay = checkedAmount(day + (result.outcome !== "aborted" && result.mode !== "defense" ? 1 : 0));
  let next = game;
  let rewards: Readonly<Record<string, number>> = {};
  const notices: Notice[] = [];
  const consume = (out: Transition): void => { next = out.game; notices.push(...out.notices); };
  const creditNotices = (amounts: Readonly<Record<string, number>>): void => {
    for (const [currencyId, delta] of Object.entries(amounts)) {
      if (delta !== 0) notices.push({kind: "currency", currencyId, delta});
    }
  };
  const runner = result.mode === "campaign" || result.mode === "patrol";
  const stage = runner ? catalog.stages.find(s => s.id === result.stageId && s.mode === result.mode) : undefined;
  if (runner && !stage) throw new TypeError("unknown settlement stage");

  // 1: mode-specific terminal records. Defense is the V2-01 owner; abort only releases its run lock.
  if (runner) {
    next = recordRunnerResult(next, result);
  } else if (result.mode === "endless") {
    const relics = {...next.collection.relics};
    for (const id of result.relicsCollected) {
      if (!catalog.relics.some(r => r.id === id)) throw new TypeError("unknown collected relic: " + id);
      const old = own(relics, id);
      relics[id] = {firstDay: old?.firstDay ?? newDay, count: checkedAmount((old?.count ?? 0) + 1)};
    }
    next = {...next, collection: {...next.collection, relics,
      endlessRuns: checkedAmount(next.collection.endlessRuns + 1),
      endlessBest: Math.max(next.collection.endlessBest, checkedAmount(result.segmentsCleared))}};
  } else if (result.mode === "defense") {
    if (result.outcome === "aborted") {
      const a = own(next.alarms, result.alarmId);
      if (!a || a.state !== "open" || a.activeRunId !== key) throw new TypeError("invalid active defense alarm");
      next = {...next, alarms: {...next.alarms, [result.alarmId]: {...a, activeRunId: null}}};
    } else {
      const out = (owners.settleDefense ?? (() => unavailable("settleDefense")))(next, result, catalog);
      consume(out);
      rewards = out.rewards;
    }
  }

  // 2: reward table (runner) or endless segment rewards. Defense rewards were applied in step 1.
  if (result.outcome !== "aborted") {
    if (runner) {
      const out = applyRunnerRewards(next, result, catalog);
      next = out.game; rewards = out.rewards; creditNotices(rewards);
    } else if (result.mode === "endless" && result.outcome === "loss") {
      if (!catalog.endless) throw new TypeError("missing endless reward rules");
      const amounts = new Map<string, number>();
      for (const row of catalog.endless.rewardPerSegment) {
        amounts.set(row.currencyId, checkedAmount((amounts.get(row.currencyId) ?? 0) + row.amount * result.segmentsCleared));
      }
      rewards = Object.fromEntries(amounts);
      const wallet = {...next.wallet};
      for (const [id, amount] of amounts) wallet[id] = checkedAmount((own(wallet, id) ?? 0) + amount);
      next = {...next, wallet}; creditNotices(rewards);
    }
  }

  // 3: win milestones then first-win bundle. Only identity grants have individual keys;
  // quantity grants share the bundle's single idempotency marker.
  if (runner && stage && result.outcome === "win") {
    const milestones = {...next.campaign.milestones};
    for (const id of stage.winMilestones) if (!Object.hasOwn(milestones, id)) milestones[id] = {day: newDay};
    next = {...next, campaign: {...next.campaign, milestones}};
    const marker = "first-win:" + stage.id;
    if ((own(game.campaign.stages, stage.id)?.wins ?? 0) === 0 && !Object.hasOwn(next.receipts.grants, marker)) {
      const source = {source: "run" as const, ref: key};
      next = {...next, receipts: {...next.receipts, grants: {...next.receipts.grants,
        [marker]: {...source, day: newDay}}}};
      for (const grant of stage.firstWinGrants) {
        const grantKey = grant.kind === "actor" ? "actor:" + grant.actorId
          : grant.kind === "npc-stage" ? "npc:" + grant.actorId + ":" + grant.stage : null;
        // applyGrant timestamps receipts from its input's day. Use the settlement day
        // for that call, restoring the counter until the explicit step 4 transition.
        const out = applyGrant({...next, counters: {...next.counters, day: newDay}}, grant, grantKey, source, catalog);
        consume({game: {...out.game, counters: {...out.game.counters, day}}, notices: out.notices});
      }
    }
  }

  // 4: advance the single in-game day counter (never on defense or abort).
  if (newDay !== day) next = {...next, counters: {...next.counters, day: newDay}};

  // 5: daily transitions in exact order, only when a day actually elapsed.
  if (newDay > day) {
    // 5a dispatch returns (V2-05 owner; deterministic id order inside that owner).
    if (owners.returnDispatches) consume(owners.returnDispatches(next, newDay, catalog));
    else if (next.dispatch.some(d => d.returnDay <= newDay)) unavailable("returnDispatches");
    // 5b recover guard injuries.
    const classes = {...next.guard.classes};
    for (const [id, row] of Object.entries(classes)) {
      if (row.injuredUntilDay !== null && row.injuredUntilDay <= newDay) classes[id] = {...row, injuredUntilDay: null};
    }
    next = {...next, guard: {...next.guard, classes}};
    // 5c remove stale per-day counters, preserving total counters and current/future days.
    const purchases = Object.fromEntries(Object.entries(next.purchases).filter(([id]) => {
      const match = /@(\d+)$/.exec(id);
      return !match || Number(match[1]) >= newDay;
    }));
    next = {...next, purchases};
    // 5d expire alarms, never create alarms here (V2-01).
    if (owners.expireAlarms) consume(owners.expireAlarms(next, newDay, catalog));
    else if (Object.values(next.alarms).some(a => {
      if (a.state !== "open" || a.activeRunId !== null) return false;
      const def = catalog.alarms.find(d => d.id === a.defId);
      return !def || (def.expireAfterDays !== null && newDay >= a.createdDay + def.expireAfterDays);
    })) unavailable("expireAlarms");
    // 5e daily town-pool owner (V1-08).
    if (owners.townPool) consume(owners.townPool(next, catalog));
    else if (catalog.scenes.some(s => s.trigger.kind === "town-pool")) unavailable("townPool");
  }

  // 6: bond points use frozen result participants, not the current loadout.
  if (result.outcome !== "aborted" && Object.hasOwn(next.receipts.grants, "feature:bond")) {
    const rules = catalog.relationship;
    if (!rules) throw new TypeError("missing relationship rules");
    const relationship = {...next.relationship};
    const addPoints = (id: string | null, amount: number): void => {
      if (id === null || !Object.hasOwn(next.roster, id)) return;
      const row = own(relationship, id);
      if (!row) throw new TypeError("owned actor without relationship: " + id);
      relationship[id] = {...row, points: checkedAmount(row.points + amount)};
    };
    if (result.mode === "defense") {
      if (result.outcome === "win") addPoints(result.leaderId, rules.defenseLead);
    } else {
      addPoints(result.leaderId, rules.sortieLead);
      for (const id of new Set(result.supportIds)) if (id !== result.leaderId) addPoints(id, rules.sortieSupport);
    }
    next = {...next, relationship};
  }

  // 7: ordered trigger events, before the caller's reconcile. U08-occ owns occurrence generation.
  const context: TriggerContext = {runId: key, stageId: runner ? result.stageId : null,
    alarmId: result.mode === "defense" ? result.alarmId : null, outcome: result.outcome,
    participants: [...new Set([...(result.leaderId === null ? [] : [result.leaderId]), ...result.supportIds])]};
  const events: SettlementEvent[] = [];
  if (runner && result.outcome === "win") events.push({kind: "after-win", stageId: result.stageId, context});
  for (const id of Object.keys(next.campaign.milestones)) {
    if (!Object.hasOwn(game.campaign.milestones, id)) events.push({kind: "milestone", milestoneId: id, context});
  }
  for (const n of notices) if (n.kind === "actor-joined") events.push({kind: "grant", actorId: n.actorId, context});
  for (const n of notices) if (n.kind === "npc-stage") events.push({kind: "npc-stage", actorId: n.actorId, stage: n.stage, context});
  for (const n of notices) if (n.kind === "alarm") {
    const defId = own(next.alarms, n.alarmId)?.defId ?? own(game.alarms, n.alarmId)?.defId;
    if (!defId) throw new TypeError("missing alarm definition for event");
    events.push({kind: "alarm", alarmId: n.alarmId, alarmDefId: defId,
      on: n.event === "expired" ? "failed" : n.event, context: {...context, alarmId: n.alarmId}});
  }
  if (events.length && owners.createOccurrences) next = owners.createOccurrences(next, events, catalog);
  else if (events.some(e => catalog.scenes.some(s => eventMatches(s, e)))) unavailable("createOccurrences");

  // 8: persist the run receipt, pruning by numeric run sequence; reconcile notices are appended by op:settle.
  const receipt: RunReceipt = {runId: key, mode: result.mode, stageId: runner ? result.stageId : null,
    alarmId: result.mode === "defense" ? result.alarmId : null, outcome: result.outcome,
    stars: runner ? result.stars : 0, rewards,
    grantKeys: Object.keys(next.receipts.grants).filter(id => !Object.hasOwn(game.receipts.grants, id)),
    day: newDay, resultHash: result.finalHash, notices};
  const runs = {...next.receipts.runs, [key]: receipt};
  let runFloor = next.receipts.runFloor;
  const ordered = Object.keys(runs).sort((a, b) => runSeqOf(a) - runSeqOf(b));
  for (const id of ordered.slice(0, Math.max(0, ordered.length - RUN_RECEIPT_KEEP))) {
    delete runs[id]; runFloor = Math.max(runFloor, runSeqOf(id));
  }
  next = {...next, receipts: {...next.receipts, runs, runFloor}};
  return {game: next, notices, receipt};
}
