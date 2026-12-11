import { evaluate } from "../contracts/condition.ts";
import type { FactReader, MetricReader } from "../contracts/condition.ts";
import type { Catalog } from "../contracts/catalog.ts";
import type { GameState } from "../contracts/state.ts";

type TriggerContext = GameState["content"]["occurrences"][string]["context"];
type Definition = Readonly<{ id: string }>;
const known = (defs: readonly Definition[], id: string): boolean => defs.some(d => d.id === id);
const own = <T>(record: Readonly<Record<string, T>>, id: string): T | undefined =>
  Object.hasOwn(record, id) ? record[id] : undefined;

/** 01-data-contract §4: read facts and metrics from the supplied state/catalog only.
 * An absent catalog id is unknown, whereas a known but unearned value is false/zero.
 * Trigger context is supplied only while creating occurrences. No state is modified.
 */
export function buildFactReader(game: GameState, catalog: Catalog, context?: TriggerContext | null):
  Readonly<{ readFact: FactReader; readMetric: MetricReader }> {
  const stageStars = (id: string): number | undefined =>
    known(catalog.stages, id) ? own(game.campaign.stages, id)?.bestStars ?? 0 : undefined;
  const sumStars = (ids: readonly string[]): number | undefined => {
    let sum = 0;
    for (const id of ids) {
      const stars = stageStars(id);
      if (stars === undefined) return undefined;
      sum += stars;
    }
    return sum;
  };

  const readMetric: MetricReader = metric => {
    switch (metric.kind) {
      case "total-stars": {
        if (metric.setId === null) return sumStars(catalog.stages.filter(s => s.mode === "campaign").map(s => s.id));
        const set = catalog.stageSets.find(s => s.id === metric.setId);
        return set?.complete ? sumStars(set.stageIds) : undefined;
      }
      case "stage-stars": return stageStars(metric.id);
      case "actor-level": return known(catalog.actors, metric.id) ? own(game.roster, metric.id)?.level ?? 0 : undefined;
      case "actor-rank": return known(catalog.actors, metric.id) ? own(game.roster, metric.id)?.rank ?? 0 : undefined;
      case "bond-level": {
        if (!known(catalog.actors, metric.id)) return undefined;
        if (!own(game.roster, metric.id)) return 0;
        if (!catalog.relationship) return undefined;
        const points = own(game.relationship, metric.id)?.points ?? 0;
        return catalog.relationship.thresholds.filter(t => t <= points).length;
      }
      case "upgrade-level": return known(catalog.growth?.upgradeTracks ?? [], metric.id) ? own(game.upgrades, metric.id) ?? 0 : undefined;
      case "research-level": return known(catalog.research, metric.id) ? own(game.research, metric.id) ?? 0 : undefined;
      case "guard-class-level": return known(catalog.guardClasses, metric.id) ? own(game.guard.classes, metric.id)?.level ?? 0 : undefined;
      case "facility-level": return known(catalog.facilities, metric.id) ? own(game.guard.facilities, metric.id)?.level ?? 0 : undefined;
      case "day": return game.counters.day;
      case "alarms-resolved": return game.counters.alarmsResolved;
      case "owned-actors": return Object.keys(game.roster).length;
      case "endless-best-segment": return game.collection.endlessBest;
    }
  };

  // A malformed/cyclic ammo condition is not an unlock. Keep the guard local to a read.
  const ammoStack = new Set<string>();
  const readFact: FactReader = fact => {
    switch (fact.kind) {
      case "stage-cleared": return known(catalog.stages, fact.id) ? (own(game.campaign.stages, fact.id)?.wins ?? 0) > 0 : undefined;
      case "milestone": return known(catalog.milestones, fact.id) ? own(game.campaign.milestones, fact.id) !== undefined : undefined;
      case "actor-owned": return known(catalog.actors, fact.id) ? own(game.roster, fact.id) !== undefined : undefined;
      case "actor-discovered":
      case "actor-accompanying":
      case "actor-settled":
      case "actor-present": {
        if (!known(catalog.actors, fact.id)) return undefined;
        const stage = own(game.npc, fact.id)?.stage;
        if (fact.kind === "actor-discovered") return stage !== undefined;
        if (fact.kind === "actor-accompanying") return stage === "accompanying";
        if (fact.kind === "actor-settled") return stage === "settled";
        return stage === "settled" && !game.dispatch.some(d => d.actorId === fact.id);
      }
      case "scene-read":
      case "scene-finished":
        return known(catalog.scenes, fact.id)
          ? Object.values(game.content.history).some(h => h.sceneId === fact.id && (h.read || (fact.kind === "scene-finished" && h.skipped)))
          : undefined;
      case "feature":
        // Absent features are locked (catalog.ts); the current unlock condition is never re-evaluated here.
        return known(catalog.features, fact.id) && own(game.receipts.grants, "feature:" + fact.id) !== undefined;
      case "ammo-unlocked": {
        const ammo = catalog.ammo.find(a => a.id === fact.id);
        if (!ammo) return undefined;
        const acquire = ammo.acquire;
        if (acquire.kind === "default") return true;
        if (acquire.kind === "development") return readFact({ kind: "development-done", id: acquire.developmentId });
        if (ammoStack.has(fact.id)) return undefined;
        ammoStack.add(fact.id);
        try {
          return evaluate(acquire.unlock, readFact, readMetric);
        } finally {
          ammoStack.delete(fact.id);
        }
      }
      case "development-done": return known(catalog.developments, fact.id) ? own(game.developments, fact.id) !== undefined : undefined;
      case "facility-owned": return known(catalog.facilities, fact.id) ? own(game.guard.facilities, fact.id) !== undefined : undefined;
      case "relic-collected": return known(catalog.relics, fact.id) ? own(game.collection.relics, fact.id) !== undefined : undefined;
      case "stage-set-complete": {
        const set = catalog.stageSets.find(s => s.id === fact.id);
        if (!set?.complete) return undefined;
        const stars = set.stageIds.map(stageStars);
        if (stars.some(s => s === undefined)) return undefined;
        return stars.every(s => s !== undefined && s >= fact.minStars);
      }
      case "alarm-open": return Object.values(game.alarms).some(a => a.state === "open");
      case "alarm-blocking": return Object.values(game.alarms).some(a =>
        a.state === "open" && catalog.alarms.some(d => d.id === a.defId && d.blocking));
      case "context-participant": return context == null ? undefined : context.participants.includes(fact.id);
      case "context-stage": return context == null ? undefined : context.stageId === fact.id;
      case "context-outcome": return context == null ? undefined : context.outcome === fact.value;
    }
  };
  return { readFact, readMetric };
}
