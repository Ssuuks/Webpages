/** BR-C U09-reconcile — DIP-02 §5; DIP-03 §4 (late policy).
 * Pure fixed-point transition. The app owns CAS/receipt accumulation and passes the
 * active scene (if any). Later-stage owners and occurrence creation are injected. */
import type { Catalog, SceneDef } from "../contracts/catalog.ts";
import { eligible } from "../contracts/condition.ts";
import type { Condition } from "../contracts/condition.ts";
import { canonicalJson } from "../contracts/determinism.ts";
import type { Active, GameState, Notice } from "../contracts/state.ts";
import { buildFactReader } from "./facts.ts";
import { applyGrant } from "./grants.ts";
import type { GrantSource } from "./grants.ts";

type TriggerContext = GameState["content"]["occurrences"][string]["context"];
/** Same grant/npc-stage event shape as settlement step 7, plus feature unlock.
 * U08-occ owns the complete trigger event union and occurrence creation. */
export type ReconcileEvent = Readonly<{context: TriggerContext}> & (
  | Readonly<{kind: "feature-unlocked"; featureId: string}>
  | Readonly<{kind: "grant"; actorId: string}>
  | Readonly<{kind: "npc-stage"; actorId: string; stage: GameState["npc"][string]["stage"]}>
);
export type ReconcileOutcome = Readonly<{game: GameState; notices: readonly Notice[]}>;
type ReconcileStep = (game: GameState, catalog: Catalog) => ReconcileOutcome;
export type ReconcileOwners = Readonly<{
  createOccurrences?: (game: GameState, events: readonly ReconcileEvent[], catalog: Catalog) => GameState;
  // Each owner returns its updated state, including any immediately created occurrences.
  createAlarmsAndUnlocks: ReconcileStep;
  revealBonds: ReconcileStep;
  scheduleCamp: ReconcileStep;
}>;

/** Invalid state/transition: app handlers map this to invalid. */
export class ReconcileInvalidError extends Error {
  constructor(message: string) { super(message); this.name = "ReconcileInvalidError"; }
}
/** Missing implementation owner: app handlers map this to unsupported. */
export class ReconcileUnsupportedError extends Error {
  constructor(message: string) { super(message); this.name = "ReconcileUnsupportedError"; }
}
const MAX_RECONCILE_ITERATIONS = 16; // DIP-02 §5 convergence bound, not a balance value.
const own = <T>(record: Readonly<Record<string, T>>, id: string): T | undefined =>
  Object.hasOwn(record, id) ? record[id] : undefined;
const qualifies = (game: GameState, catalog: Catalog, condition: Condition): boolean => {
  const {readFact,readMetric} = buildFactReader(game,catalog);
  return eligible(condition,readFact,readMetric);
};
const contextOf = (): TriggerContext => ({
  runId:null,stageId:null,alarmId:null,outcome:null,participants:[],
});
function mark(game: GameState, key: string, source: GrantSource): GameState {
  return {...game,receipts:{...game.receipts,grants:{...game.receipts.grants,
    [key]:{...source,day:game.counters.day}}}};
}
function matches(scene: SceneDef, event: ReconcileEvent): boolean {
  const t = scene.trigger;
  switch (event.kind) {
    case "feature-unlocked": return t.kind === event.kind && t.featureId === event.featureId;
    case "grant": return t.kind === event.kind && t.actorId === event.actorId;
    case "npc-stage": return t.kind === event.kind && t.actorId === event.actorId && t.stage === event.stage;
  }
}

/** Stage 0: evaluate only unstarted occurrences. A recall changes the chosen
 * variant, not the occurrence identity or its original context; omit records history. */
function applyLatePolicies(game: GameState, catalog: Catalog, active: Active | null): GameState {
  let next = game;
  for (const id of Object.keys(game.content.occurrences).sort()) {
    if (active?.kind === "scene" && active.occurrenceId === id) continue;
    const o = own(next.content.occurrences,id);
    if (!o) continue;
    const scene = catalog.scenes.find(s => s.id === o.sceneId);
    if (!scene) throw new ReconcileInvalidError("unknown occurrence scene: " + o.sceneId);
    if (scene.stale === null || !qualifies(next,catalog,scene.stale)) continue;
    switch (scene.latePolicy) {
      case "defer": break;
      case "recall": {
        if (scene.recallVariantId === null || !scene.variants.some(v=>v.id===scene.recallVariantId))
          throw new ReconcileInvalidError("invalid recall variant: " + scene.id);
        if (o.variantId !== scene.recallVariantId)
          next = {...next,content:{...next.content,occurrences:{
            ...next.content.occurrences,[id]:{...o,variantId:scene.recallVariantId}}}};
        break;
      }
      case "omit": {
        const occurrences = {...next.content.occurrences};
        delete occurrences[id];
        next = {...next,content:{...next.content,occurrences,
          queue:next.content.queue.filter(key=>key!==id),
          history:{...next.content.history,[id]:{
            occurrenceId:id,sceneId:o.sceneId,variantId:o.variantId,finishedDay:next.counters.day,
            read:false,skipped:false,omitted:true,choices:{},
          }}}};
        break;
      }
    }
  }
  return next;
}

export function reconcile(game: GameState, catalog: Catalog, owners: ReconcileOwners,
  active: Active | null): ReconcileOutcome {
  if (active === undefined) throw new ReconcileInvalidError("missing explicit active argument");
  if (!owners) throw new ReconcileUnsupportedError("missing reconcile owners");
  const steps = [owners.createAlarmsAndUnlocks,owners.revealBonds,owners.scheduleCamp];
  if (steps.some(step=>typeof step!=="function"))
    throw new ReconcileUnsupportedError("missing reconcile owner for stage 3, 4 or 5");
  let next = game;
  const notices: Notice[] = [];
  const checkDay = (state: GameState): void => {
    if (state.counters.day !== game.counters.day) throw new ReconcileInvalidError("reconcile changed day");
  };
  const emit = (events: readonly ReconcileEvent[]): void => {
    if (events.length === 0) return;
    if (owners.createOccurrences) {
      next = owners.createOccurrences(next,events,catalog);
      checkDay(next);
    } else if (events.some(e=>catalog.scenes.some(s=>matches(s,e)))) {
      // A missing owner must not silently discard a supplied story trigger.
      throw new ReconcileUnsupportedError("unsupported reconcile owner: createOccurrences");
    }
  };
  for (let iter=0;iter<MAX_RECONCILE_ITERATIONS;iter++) {
    const before = canonicalJson(next);
    // 0: stale / late policy — before new unlocks and grants, again on next iteration.
    next = applyLatePolicies(next,catalog,active);
    // 1: feature latch in catalog order. Re-read facts for every feature.
    for (const feature of catalog.features) {
      const key = "feature:" + feature.id;
      if (own(next.receipts.grants,key) || !qualifies(next,catalog,feature.unlock)) continue;
      next = mark(next,key,{source:"rule",ref:feature.id});
      notices.push({kind:"feature-unlocked",featureId:feature.id});
      emit([{kind:"feature-unlocked",featureId:feature.id,context:contextOf()}]);
    }
    // 2: grant rules in catalog order, with a bundle marker and individual actor/NPC keys.
    for (const rule of catalog.grantRules) {
      const key = "rule:" + rule.id;
      if (own(next.receipts.grants,key) || !qualifies(next,catalog,rule.when)) continue;
      const source: GrantSource = {source:"rule",ref:rule.id};
      const events: ReconcileEvent[] = [];
      for (const grant of rule.grants) {
        const grantKey = grant.kind==="actor" ? "actor:"+grant.actorId
          : grant.kind==="npc-stage" ? "npc:"+grant.actorId+":"+grant.stage : null;
        const out = applyGrant(next,grant,grantKey,source,catalog);
        next = out.game;
        notices.push(...out.notices);
        for (const n of out.notices) {
          if (n.kind==="actor-joined") events.push({kind:"grant",actorId:n.actorId,context:contextOf()});
          if (n.kind==="npc-stage") events.push({kind:"npc-stage",actorId:n.actorId,stage:n.stage,context:contextOf()});
        }
      }
      next = mark(next,key,source);
      emit(events);
    }
    // 3: alarm creation & guard/equipment/gun unlocks (owner creates occurrences immediately).
    // 4: bond reveal (owner creates occurrences immediately).
    // 5: camp schedule/due (owner creates occurrences immediately).
    for (const step of steps) {
      const out = step(next,catalog);
      checkDay(out.game);
      next = out.game;
      notices.push(...out.notices);
    }
    if (canonicalJson(next) === before) return {game:next,notices};
  }
  throw new ReconcileInvalidError("reconcile did not converge");
}
