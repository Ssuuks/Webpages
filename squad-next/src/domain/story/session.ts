/** BR-C U08-session — DIP-03 §4–5.
 * Pure transitions only. The app owns active admission/identity freshness, CAS,
 * in-memory cursor, persistence cadence, continuation execution and reconcile.
 * The relationship owner supplies addPoints and (V1) camp completion. */
import type { Catalog, SceneDef } from "../../contracts/catalog.ts";
import type { RejectReason } from "../../contracts/commands.ts";
import { eligible } from "../../contracts/condition.ts";
import { beatsOf, frameAt, waitNeedsChoice } from "../../contracts/scene.ts";
import type { Active, Continuation, GameState } from "../../contracts/state.ts";
import { buildFactReader } from "../facts.ts";
import { createOccurrences } from "./triggers.ts";
import type { TriggerContext } from "./triggers.ts";

type SceneActive = Extract<Active, {kind: "scene"}>;
type Occurrence = GameState["content"]["occurrences"][string];
type History = GameState["content"]["history"][string];
type Variant = SceneDef["variants"][number];
type Reason = Exclude<RejectReason, "stale" | "storage-error">;
export type SessionOutcome =
  | Readonly<{ok: true; game: GameState; active: SceneActive | null; continuation: Continuation | null}>
  | Readonly<{ok: false; game: GameState; reason: Reason; detail: string | null}>;
export type SessionOwners = Readonly<{
  addPoints?: (game: GameState, actorId: string, points: number) => GameState;
  completeCamp?: (game: GameState, scene: SceneDef, catalog: Catalog) => GameState;
}>;

const own = <T>(record: Readonly<Record<string,T>>, id: string): T | undefined =>
  Object.hasOwn(record,id) ? record[id] : undefined;
const ok = (game: GameState, active: SceneActive | null, continuation: Continuation | null = null): SessionOutcome =>
  ({ok:true,game,active,continuation});
const reject = (game: GameState, reason: Reason, detail: string | null = null): SessionOutcome =>
  ({ok:false,game,reason,detail});
const qualifies = (game: GameState, catalog: Catalog, condition: SceneDef["startGuard"]): boolean => {
  const {readFact,readMetric} = buildFactReader(game,catalog);
  return eligible(condition,readFact,readMetric);
};
const findScene = (catalog: Catalog, id: string): SceneDef | undefined =>
  catalog.scenes.find(s=>s.id===id);
const findVariant = (scene: SceneDef, id: string): Variant | undefined =>
  scene.variants.find(v=>v.id===id);
function closeOccurrence(game: GameState, id: string, history: History): GameState {
  const occurrences = {...game.content.occurrences};
  delete occurrences[id];
  return {...game,content:{...game.content,occurrences,
    queue:game.content.queue.filter(key=>key!==id),
    history:{...game.content.history,[id]:history}}};
}

/** Same unstarted occurrence policy as reconcile stage 0 (#263).
 * Omit returns the updated game even when starting is rejected. The app must
 * persist this policy through its reconcile/transaction boundary, not treat
 * a failed HandlerOutcome as a successful scene start. No active scene is touched. */
function lateAtStart(game: GameState, o: Occurrence, scene: SceneDef, catalog: Catalog): GameState {
  if (scene.stale === null || !qualifies(game,catalog,scene.stale)) return game;
  switch (scene.latePolicy) {
    case "defer": return game;
    case "recall": {
      const id=scene.recallVariantId;
      if (id===null || !findVariant(scene,id)) throw new TypeError("invalid recall variant: "+scene.id);
      if (o.variantId===id) return game;
      return {...game,content:{...game.content,occurrences:{
        ...game.content.occurrences,[o.id]:{...o,variantId:id}}}};
    }
    case "omit": return closeOccurrence(game,o.id,{
      occurrenceId:o.id,sceneId:o.sceneId,variantId:o.variantId,finishedDay:game.counters.day,
      read:false,skipped:false,omitted:true,choices:{},
    });
  }
}

function begin(game: GameState, id: string, catalog: Catalog, continuation: Continuation): SessionOutcome {
  const pending=own(game.content.occurrences,id);
  const h=own(game.content.history,id);
  if (!pending && !h) return reject(game,"invalid");
  const scene=findScene(catalog,pending?.sceneId ?? h!.sceneId);
  if (!scene) return reject(game,"invalid");
  if (!pending) {
    if (!h || !scene.allowFormalReread || h.read || !findVariant(scene,h.variantId))
      return reject(game,"invalid");
    if (!qualifies(game,catalog,scene.startGuard)) return reject(game,"locked");
    return ok(game,{kind:"scene",occurrenceId:id,beat:0,choices:{...h.choices},
      formal:"reread",continuation});
  }
  if (pending.required && game.content.queue[0]!==id) return reject(game,"blocked");
  const next=lateAtStart(game,pending,scene,catalog);
  const o=own(next.content.occurrences,id);
  if (!o || !findVariant(scene,o.variantId)) return reject(next,"invalid");
  if (!qualifies(next,catalog,scene.startGuard)) return reject(next,"locked");
  return ok(next,{kind:"scene",occurrenceId:id,beat:0,choices:{},formal:"first",continuation});
}

export function startScene(game: GameState, active: Active | null, occurrenceId: string, catalog: Catalog): SessionOutcome {
  if (active!==null) return reject(game,"busy");
  return begin(game,occurrenceId,catalog,{kind:"hub"});
}

/** Called within start-stage after the app has evaluated ordinary stage rules.
 * A non-startable front waits; a different mandatory front is handled by the
 * app's clear-flow check. No battle launch or continuation execution here. */
export function startBeforeStage(game: GameState, active: Active | null, stageId: string,
  context: TriggerContext, catalog: Catalog): SessionOutcome {
  if (active!==null) return reject(game,"busy");
  let next=createOccurrences(game,[{kind:"before-stage",stageId,context}],catalog);
  for (;;) {
    const id=next.content.queue[0];
    if (id===undefined) return ok(next,null);
    const o=own(next.content.occurrences,id);
    if (!o) return reject(next,"invalid");
    const s=findScene(catalog,o.sceneId);
    if (!s) return reject(next,"invalid");
    if (s.trigger.kind!=="before-stage" || s.trigger.stageId!==stageId) return ok(next,null);
    const result=begin(next,id,catalog,{kind:"start-stage",stageId});
    if (result.ok) return result;
    next=result.game;
    if (result.reason==="locked") return ok(next,null);
    // An omitted head may expose another before-stage occurrence.
    if (result.reason==="invalid" && !own(next.content.occurrences,id)) continue;
    return result;
  }
}

function locate(game: GameState, active: Active | null, id: string, catalog: Catalog):
  Readonly<{active: SceneActive; scene: SceneDef; variant: Variant}> | undefined {
  if (active?.kind!=="scene" || active.occurrenceId!==id) return undefined;
  const entry=active.formal==="first" ? own(game.content.occurrences,id) : own(game.content.history,id);
  if (!entry) return undefined;
  const scene=findScene(catalog,entry.sceneId);
  const variant=scene && findVariant(scene,entry.variantId);
  if (!scene || !variant || !Number.isInteger(active.beat) || active.beat<0 || active.beat>beatsOf(variant.steps).length) return undefined;
  return {active,scene,variant};
}

/** Compute one cursor step. The app decides whether/how to persist it. */
export function advanceScene(game: GameState, active: Active | null, occurrenceId: string,
  beat: number, catalog: Catalog): SessionOutcome {
  const at=locate(game,active,occurrenceId,catalog);
  if (!at || at.active.beat!==beat) return reject(game,"invalid");
  const frame=frameAt(at.variant.steps,beat);
  if (frame.finished || (waitNeedsChoice(frame) && own(at.active.choices,String(beat))===undefined))
    return reject(game,"invalid");
  return ok(game,{...at.active,beat:beat+1});
}

export function chooseScene(game: GameState, active: Active | null, occurrenceId: string,
  beat: number, optionId: string, catalog: Catalog, owners: SessionOwners = {}): SessionOutcome {
  const at=locate(game,active,occurrenceId,catalog);
  if (!at || at.active.beat!==beat || own(at.active.choices,String(beat))!==undefined)
    return reject(game,"invalid");
  const wait=frameAt(at.variant.steps,beat).wait;
  const option=wait?.kind==="choice" ? wait.options.find(o=>o.id===optionId) : undefined;
  if (!option) return reject(game,"invalid");
  let next=game;
  if (at.active.formal==="first") {
    for (const effect of option.effects) {
      // DIP-03 §6.2: no bond points before combat ownership.
      if (!own(next.roster,effect.actorId)) continue;
      if (!owners.addPoints) return reject(game,"unsupported","relationship.addPoints owner missing");
      next=owners.addPoints(next,effect.actorId,effect.points);
    }
  }
  return ok(next,{...at.active,choices:{...at.active.choices,[String(beat)]:optionId},beat:beat+1});
}

/** The first unanswered choice at or after from. Recorded choices are never
 * automatically changed; even a skip must stop for unanswered choices. */
function unanswered(variant: Variant, active: SceneActive, from: number): number | null {
  const beats=beatsOf(variant.steps);
  for (let i=from;i<beats.length;i++) {
    if (waitNeedsChoice(frameAt(variant.steps,i)) && own(active.choices,String(i))===undefined) return i;
  }
  return null;
}

function finish(game: GameState, at: NonNullable<ReturnType<typeof locate>>,
  skipped: boolean, catalog: Catalog, owners: SessionOwners): SessionOutcome {
  const {active,scene,variant}=at;
  const id=active.occurrenceId;
  if (unanswered(variant,active,0)!==null) return reject(game,"invalid");
  let next=game;
  if (active.formal==="first") {
    next=closeOccurrence(game,id,{
      occurrenceId:id,sceneId:scene.id,variantId:variant.id,finishedDay:game.counters.day,
      read:!skipped,skipped,omitted:false,choices:{...active.choices},
    });
    if (scene.system==="camp") {
      if (!owners.completeCamp) return reject(game,"unsupported","relationship camp owner missing");
      next=owners.completeCamp(next,scene,catalog);
    }
  } else if (!skipped) {
    const h=own(game.content.history,id);
    if (!h) return reject(game,"invalid");
    next={...game,content:{...game.content,history:{
      ...game.content.history,[id]:{...h,read:true,choices:{...active.choices}}}}};
  }
  return ok(next,null,active.continuation);
}

export function skipScene(game: GameState, active: Active | null, occurrenceId: string,
  beat: number, catalog: Catalog, owners: SessionOwners = {}): SessionOutcome {
  const at=locate(game,active,occurrenceId,catalog);
  if (!at || at.active.beat!==beat) return reject(game,"invalid");
  if (at.scene.skipPolicy==="forbid") return reject(game,"locked");
  const next=unanswered(at.variant,at.active,beat);
  if (next!==null) return ok(game,{...at.active,beat:next});
  return finish(game,at,true,catalog,owners);
}

export function completeScene(game: GameState, active: Active | null, occurrenceId: string,
  catalog: Catalog, owners: SessionOwners = {}): SessionOutcome {
  const at=locate(game,active,occurrenceId,catalog);
  if (!at || at.active.beat!==beatsOf(at.variant.steps).length) return reject(game,"invalid");
  return finish(game,at,false,catalog,owners);
}

export function cancelStart(game: GameState, active: Active | null): SessionOutcome {
  if (active?.kind!=="scene" || active.continuation.kind!=="start-stage") return reject(game,"invalid");
  return ok(game,{...active,continuation:{kind:"hub"}});
}
