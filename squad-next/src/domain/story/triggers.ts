/** U08-occ — DIP-03 §3–4, 01-data-contract §1.1.
 * Only materialization belongs here; stale/late policy and start guards belong
 * to reconcile/session. Producers own event emission and town-pool selection. */
import type { Catalog, SceneDef } from "../../contracts/catalog.ts";
import { eligible } from "../../contracts/condition.ts";
import { OccurrenceSchema } from "../../contracts/state.ts";
import type { GameState } from "../../contracts/state.ts";
import { buildFactReader } from "../facts.ts";

export type TriggerContext = GameState["content"]["occurrences"][string]["context"];
/** Superset of SettlementEvent (#262) and ReconcileEvent (#263).
 * Top-level matching keys are deliberately identical to both producers. */
export type TriggerEvent = Readonly<{ context: TriggerContext }> & (
  | Readonly<{ kind: "before-stage" | "after-win"; stageId: string }>
  | Readonly<{ kind: "milestone"; milestoneId: string }>
  | Readonly<{ kind: "grant"; actorId: string }>
  | Readonly<{ kind: "npc-stage"; actorId: string; stage: GameState["npc"][string]["stage"] }>
  | Readonly<{ kind: "alarm"; alarmId: string; alarmDefId: string; on: "created" | "resolved" | "failed" }>
  | Readonly<{ kind: "bond-stage"; actorId: string; stage: number }>
  | Readonly<{ kind: "camp"; actorId: string; index: number }>
  | Readonly<{ kind: "town-pool" }>
  | Readonly<{ kind: "feature-unlocked"; featureId: string }>
);

function matches(t: SceneDef["trigger"], ev: TriggerEvent): boolean {
  switch (ev.kind) {
    case "before-stage": return t.kind === ev.kind && t.stageId === ev.stageId;
    case "after-win": return t.kind === ev.kind && t.stageId === ev.stageId && ev.context.outcome === "win";
    case "milestone": return t.kind === ev.kind && t.milestoneId === ev.milestoneId;
    case "grant": return t.kind === ev.kind && t.actorId === ev.actorId;
    case "npc-stage": return t.kind === ev.kind && t.actorId === ev.actorId && t.stage === ev.stage;
    case "alarm": return t.kind === ev.kind && t.alarmId === ev.alarmDefId
      && ev.alarmId.split("@")[0] === ev.alarmDefId && t.on === ev.on;
    case "bond-stage": return t.kind === ev.kind && t.actorId === ev.actorId && t.stage === ev.stage;
    case "camp": return t.kind === ev.kind && t.actorId === ev.actorId && t.index === ev.index;
    case "town-pool": return t.kind === ev.kind;
    case "feature-unlocked": return t.kind === ev.kind && t.featureId === ev.featureId;
  }
}

function triggerKey(ev: TriggerEvent, day: number): string {
  switch (ev.kind) {
    case "after-win":
      if (ev.context.runId === null) throw new TypeError("after-win requires runId");
      return ev.context.runId;
    case "alarm": return ev.alarmId;
    case "camp": return ev.actorId + "." + ev.index;
    case "town-pool": return "d" + day;
    // DIP-03 §3 and SceneTriggerSchema explicitly refine the generic once key.
    case "feature-unlocked": return "feature:" + ev.featureId;
    default: return "once";
  }
}

const order = (a: SceneDef, b: SceneDef): number =>
  b.priority - a.priority || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

export function createOccurrences(game: GameState, events: readonly TriggerEvent[], catalog: Catalog): GameState {
  let next = game;
  for (const ev of events) {
    const candidates = catalog.scenes.filter(s => matches(s.trigger, ev)).sort(order);
    for (const scene of candidates) {
      const key = triggerKey(ev, next.counters.day);
      const id = scene.repeat === "once" ? scene.id : scene.id + "@" + key;
      if (Object.hasOwn(next.content.occurrences, id) || Object.hasOwn(next.content.history, id)) continue;
      const {readFact, readMetric} = buildFactReader(next, catalog, ev.context);
      if (!eligible(scene.condition, readFact, readMetric)) continue;
      const variant = scene.variants.find(v => eligible(v.when, readFact, readMetric));
      if (!variant) throw new TypeError("scene has no eligible variant: " + scene.id);
      // Parsing validates the contractual ID length and copies the context/participants.
      const occurrence = OccurrenceSchema.parse({
        id, sceneId: scene.id, triggerKey: key, createdDay: next.counters.day,
        variantId: variant.id, required: scene.required, context: ev.context,
      });
      next = {...next, content: {...next.content,
        occurrences: {...next.content.occurrences, [id]: occurrence},
        queue: scene.required ? [...next.content.queue, id] : next.content.queue,
      }};
    }
  }
  return next;
}
