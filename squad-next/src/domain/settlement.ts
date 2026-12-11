import type { RunnerResult } from "../contracts/battle.ts";
import type { Catalog } from "../contracts/catalog.ts";
import type { GameState } from "../contracts/state.ts";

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
