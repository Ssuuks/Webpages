/** DD04 command pipeline contract. UI issues ONLY these commands; it can never submit battle
 * results, reward amounts, grants, unlocks or scene completion. The application binds the writer
 * epoch; UI only echoes the revision it rendered from (stale view => `stale`).
 *
 * Pipeline (app/application.ts, one command at a time per tab): cached envelope -> if
 * receipts.commands[commandId] exists return it (replayed, no mutation) -> freshness check ->
 * ADMISSION -> NEEDS_CLEAR_FLOW -> pure handler -> launch? -> reconcile -> receipt -> commit(CAS).
 * Freshness: admission "free"/"any" commands require expectedRevision === envelope.revision.
 * "scene"/"battle" commands are checked by identity instead (occurrenceId+beat / runId), because
 * scene progress and battle checkpoints advance the revision while the same screen stays open.
 * Scene cursor flush: the scene controller advances `beat` in memory (sceneAdvance). Before it
 * executes ANY scene-admission command it first commits `op:scene-progress(cursor)` in the same
 * serial queue when cursor !== active.beat, so the identity check compares equal values.
 */
import { z } from "zod";
import { Id, Nat, Pos } from "./schema.ts";
import type { Catalog } from "./catalog.ts";
import type { BattleResult, JsonValue, BattleCheckpoint, BattleConfig } from "./battle.ts";
import type { Active, CommandReceipt, GameState, Notice } from "./state.ts";

const Meta = { commandId: z.string().min(1).max(64), expectedRevision: Pos };
const C = <K extends string, S extends z.ZodRawShape>(kind: K, shape: S) =>
  z.object({ ...Meta, kind: z.literal(kind), ...shape }).strict();

export const UiCommandSchema = z.discriminatedUnion("kind", [
  // flow / content (DIP-03)
  C("start-stage", { stageId: Id }),
  C("cancel-start", {}),
  C("start-scene", { occurrenceId: Id }),           // optional pending scene or formal reread
  C("scene-skip", { occurrenceId: Id, beat: Nat }),
  C("scene-choose", { occurrenceId: Id, beat: Nat, optionId: Id }),
  C("scene-dismiss", { occurrenceId: Id }),         // optional occurrence whose scene has skipPolicy "dismiss" (camp scenes use "finish": not dismissable)
  C("ack-grants", { grantKeys: z.array(z.string().min(1)).min(1).max(64) }),
  // battle (DIP-04/05/06)
  C("abort-battle", { runId: Id }),
  C("start-endless", {}),
  C("start-defense", { alarmId: Id }),
  C("auto-defend", { alarmId: Id }),
  C("delegate-defense", { alarmId: Id }),
  // growth / economy (DIP-08)
  C("set-loadout", { leader: Id.nullable(), supports: z.array(Id).max(4), gunId: Id.nullable(), ammoId: Id.nullable() }),
  C("upgrade-track", { trackId: Id }),
  C("gun-level", { gunId: Id }),
  C("hero-level", { actorId: Id }),
  C("hero-rank", { actorId: Id }),
  C("buy", { shopId: Id, offerId: Id }),
  C("call", { poolId: Id }),
  C("research", { nodeId: Id }),
  C("develop", { developmentId: Id }),
  C("dispatch", { actorId: Id, destinationId: Id }),
  // village / defense prep (DIP-06/07)
  C("decor-buy", { decorId: Id }),
  C("decor-place", { decorId: Id, spotId: Id.nullable() }),
  C("guard-class-up", { classId: Id }),
  C("facility-buy", { facilityId: Id }),
  C("facility-upgrade", { facilityId: Id }),
  C("facility-place", { facilityId: Id, slotId: Id.nullable() }),
  C("equipment-up", { equipmentId: Id }),
  C("service-action", { serviceId: Id, actionId: Id }),
  C("plaza-tap", { actorId: Id }),
]);
export type UiCommand = z.infer<typeof UiCommandSchema>;
export type UiCommandKind = UiCommand["kind"];

/** Application-internal operations. Never constructed by UI code (import-boundary test). */
export type InternalOp<S extends JsonValue = JsonValue> =
  | Readonly<{ kind: "op:new-game"; saveSeed: number }>
  | Readonly<{ kind: "op:checkpoint"; runId: string; checkpoint: BattleCheckpoint<BattleConfig, S> }>
  | Readonly<{ kind: "op:terminal"; runId: string; result: BattleResult }>
  | Readonly<{ kind: "op:settle"; runId: string }>
  /** boot only (00 §5.5, DIP-02 §3.1). version: the saved catalogId differs from the running one (UD-03).
   * restore-failed: same version but the battle checkpoint fails restore (hash mismatch).
   * active := null (battle or unsettled result discarded — no settlement, rewards, stars, day or stats; a
   * first-read scene restarts from beat 0, or closes as skipped if a choice effect was already applied),
   * catalogId := current, then reconcile. No conversion of any kind. */
  | Readonly<{ kind: "op:discard-active"; reason: "version" | "restore-failed" }>
  | Readonly<{ kind: "op:scene-progress"; occurrenceId: string; beat: number }>
  | Readonly<{ kind: "op:scene-complete"; occurrenceId: string }>
  | Readonly<{ kind: "op:reconcile" }>;

export type RejectReason =
  | "stale"        // revision/epoch/active guard mismatch (another tab or newer state)
  | "locked"       // feature/stage/content not unlocked or not revealed; auto/delegate on a mandatory alarm
  | "busy"         // incompatible active slot (battle/scene/settlement in progress)
  | "blocked"      // blocking alarm or mandatory scene queue must be handled first
  | "insufficient" // cost not payable
  | "limit"        // cap/limit reached (max level, purchase limit, slots full)
  | "invalid"      // malformed or references unknown/unowned ids
  | "storage-error"
  | "unsupported"; // command kind belongs to a feature not implemented in this build (never fake success)

export type CommandResult =
  | Readonly<{ ok: true; receipt: CommandReceipt; replayed: boolean }>
  | Readonly<{ ok: false; reason: RejectReason; detail: string | null }>;

/** Pure handler contract (domain/*). Must not read clock/storage/DOM; all randomness via
 * determinism.unitRoll(game.saveSeed, purpose, ...stable keys). */
export type HandlerContext = Readonly<{ catalog: Catalog }>;
/** launch !== null => active must be null; the app creates the session (factory.create is pure)
 * and stores active = battle{checkpoint: session.snapshot()} in the SAME commit. */
export type HandlerOutcome<S extends JsonValue = JsonValue> =
  | Readonly<{ ok: true; game: GameState; active: Active<S> | null; launch: BattleConfig | null; notices: readonly Notice[] }>
  | Readonly<{ ok: false; reason: Exclude<RejectReason, "stale" | "storage-error">; detail: string | null }>;
export type CommandHandler<K, S extends JsonValue = JsonValue> =
  (game: GameState, active: Active<S> | null, command: K, ctx: HandlerContext) => HandlerOutcome<S>;

/** Active-slot admission table (DD05). `free` = allowed only when active === null. */
export const ADMISSION: Readonly<Record<UiCommandKind, "free" | "scene" | "battle" | "any">> = Object.freeze({
  "start-stage": "free", "cancel-start": "scene", "start-scene": "free", "scene-skip": "scene",
  "scene-choose": "scene", "scene-dismiss": "free", "ack-grants": "any", "abort-battle": "battle",
  "start-endless": "free", "start-defense": "free", "auto-defend": "free", "delegate-defense": "free",
  "set-loadout": "free", "upgrade-track": "free", "gun-level": "free", "hero-level": "free", "hero-rank": "free", "buy": "free",
  "call": "free", "research": "free", "develop": "free", "dispatch": "free", "decor-buy": "free",
  "decor-place": "free", "guard-class-up": "free", "facility-buy": "free", "facility-upgrade": "free",
  "facility-place": "free", "equipment-up": "free", "service-action": "free", "plaza-tap": "free",
});
/** Commands rejected with `blocked` while (a) the FRONT mandatory occurrence is startable — it survives
 * stale/latePolicy processing and its startGuard is true — or (b) a blocking alarm is open.
 * A non-startable front (e.g. its actor is away) waits in the queue and does NOT block (no deadlock). */
export const NEEDS_CLEAR_FLOW: ReadonlySet<UiCommandKind> = new Set<UiCommandKind>([
  "start-stage", "start-endless",
]);
