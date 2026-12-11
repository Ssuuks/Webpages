// U04-discard — DIP-02 §3.1 / 00 §5.5 (UD-03, DD31): drop the in-flight activity at a version boundary
// or after a failed same-version battle restore. Pure. No conversion, migration or clean-up of any kind:
// ids the running catalog no longer knows stay as they are (facts → unknown, queries hide them).
import type { Catalog } from "../contracts/catalog.ts";
import type { Active, GameState } from "../contracts/state.ts";

export type Discarded = "battle" | "settlement" | "scene" | null;
export type DiscardOutcome = Readonly<{ game: GameState; discarded: Discarded }>;

/**
 * battle | settlement → dropped (no session, no settleRun, no run receipt: rewards/stars/day/stats 0).
 * scene, formal reread → dropped (history unchanged).
 * scene, formal first, no answered choice → dropped; the occurrence keeps its queue position (beat 0 next).
 * scene, formal first, a choice already answered (its effect was applied in that commit) → closed exactly
 *   like a skip completion (DIP-03 §5 op:scene-complete): history{read:false, skipped:true, omitted:false,
 *   choices}, occurrence removed from occurrences and queue, camp post-processing (DIP-03 §6.3) when the
 *   running catalog still defines that scene as a camp scene.
 * The caller (app op:discard-active) sets active := null and catalogId := current, then reconciles.
 */
export function discardActive(game: GameState, active: Active | null, catalog: Catalog): DiscardOutcome {
  if (active === null) return { game, discarded: null };
  if (active.kind !== "scene") return { game, discarded: active.kind };
  if (active.formal === "reread" || Object.keys(active.choices).length === 0) return { game, discarded: "scene" };
  return { game: closeSceneSkipped(game, active.occurrenceId, active.choices, catalog), discarded: "scene" };
}

/** Skip completion of a first (formal) reading with the answered choices. Shared with the story session
 * module (V0-08 U08-session) so the two paths cannot drift. Unknown occurrence → unchanged. */
export function closeSceneSkipped(game: GameState, occurrenceId: string, choices: Readonly<Record<string, string>>,
    catalog: Catalog): GameState {
  const occ = game.content.occurrences[occurrenceId];
  if (occ === undefined) return game;
  const day = game.counters.day;
  const occurrences = { ...game.content.occurrences };
  delete occurrences[occurrenceId];
  const history = {
    ...game.content.history,
    [occurrenceId]: { occurrenceId, sceneId: occ.sceneId, variantId: occ.variantId, finishedDay: day,
      read: false, skipped: true, omitted: false, choices: { ...choices } },
  };
  let next: GameState = {
    ...game,
    content: { ...game.content, occurrences, history, queue: game.content.queue.filter(id => id !== occurrenceId) },
  };
  const scene = catalog.scenes.find(s => s.id === occ.sceneId);
  if (scene?.system === "camp" && scene.trigger.kind === "camp") {
    const actorId = scene.trigger.actorId;
    const rel = next.relationship[actorId];
    const relationship = rel === undefined ? next.relationship
      : { ...next.relationship, [actorId]: { ...rel, campIndex: rel.campIndex + 1 } };
    const camp = catalog.relationship === null ? next.camp : { nextDay: day + catalog.relationship.campEveryDays };
    next = { ...next, relationship, camp };
  }
  return next;
}
