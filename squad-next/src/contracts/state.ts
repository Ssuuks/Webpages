/** SV01/SV02/ST01~04: the single persistent model of the new product (no legacy fields).
 * Every section exists from V0 (empty when unused) so later milestones add data, not structure.
 * Each section has exactly ONE owning domain module (br-c-design/00-architecture.md §3).
 * Presence of a roster key = combat ownership. NPC lifecycle is independent of ownership.
 * Wall-clock time never appears here: `counters.day` (settled sorties) is the only game time.
 */
import { z } from "zod";
import { Id, Nat, Pos, Uint32, Int } from "./schema.ts";
import type { DeepReadonly } from "./schema.ts";
import type { BattleCheckpoint, BattleResult, DefenseConfig, EndlessConfig, JsonValue, RunnerConfig } from "./battle.ts";

const rec = <T extends z.ZodTypeAny>(v: T) => z.record(Id, v);

export const NpcStageSchema = z.enum(["discovered", "accompanying", "settled"]);
export const TriggerContextSchema = z.object({
  runId: Id.nullable(), stageId: Id.nullable(), alarmId: Id.nullable(),
  outcome: z.enum(["win", "loss", "aborted"]).nullable(), participants: z.array(Id),
}).strict();
export const OccurrenceSchema = z.object({
  id: Id, sceneId: Id, triggerKey: z.string().min(1).max(96), createdDay: Nat,
  variantId: Id, required: z.boolean(), context: TriggerContextSchema,
}).strict();
export type Occurrence = z.infer<typeof OccurrenceSchema>;
export const SceneHistorySchema = z.object({
  occurrenceId: Id, sceneId: Id, variantId: Id, finishedDay: Nat,
  read: z.boolean(), skipped: z.boolean(), omitted: z.boolean(),
  /** beat index (decimal string) → chosen option id; set once by the choose command */
  choices: z.record(z.string().regex(/^\d+$/), Id),
}).strict();
export const AlarmRecordSchema = z.object({
  defId: Id, createdDay: Nat,
  /** open -> resolved (success by any route or expire-pass) | failed (failure closed it) | expired (expire-fail) */
  state: z.enum(["open", "resolved", "failed", "expired"]),
  attempts: Nat, activeRunId: Id.nullable(), penalized: z.boolean(),
  closedBy: z.enum(["direct", "auto", "delegate", "expire"]).nullable(), closedDay: Nat.nullable(),
}).strict();
export const NoticeSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("actor-joined"), actorId: Id, grantKey: z.string() }).strict(),
  z.object({ kind: z.literal("npc-stage"), actorId: Id, stage: NpcStageSchema }).strict(),
  z.object({ kind: z.literal("currency"), currencyId: Id, delta: Int }).strict(),
  z.object({ kind: z.literal("item"), itemId: Id, delta: Int }).strict(),
  z.object({ kind: z.literal("feature-unlocked"), featureId: z.string() }).strict(),
  z.object({ kind: z.literal("bond-stage"), actorId: Id, stage: Pos }).strict(),
  z.object({ kind: z.literal("dispatch-return"), dispatchId: Id, actorId: Id }).strict(),
  z.object({ kind: z.literal("alarm"), alarmId: Id, event: z.enum(["created", "resolved", "failed", "expired"]) }).strict(),
  z.object({ kind: z.literal("development-done"), developmentId: Id }).strict(),
  z.object({ kind: z.literal("research-level"), nodeId: Id, level: Pos }).strict(),
  z.object({ kind: z.literal("camp-due"), actorId: Id }).strict(),
]);
export type Notice = z.infer<typeof NoticeSchema>;
/** Settlement record. `notices` = everything settleRun + the following reconcile emitted for this run:
 * the settlement screen (query.settlement(runId)) is rendered from this receipt alone after active=null. */
export const RunReceiptSchema = z.object({
  runId: Id, mode: z.enum(["campaign", "patrol", "endless", "defense"]), stageId: Id.nullable(), alarmId: Id.nullable(),
  outcome: z.enum(["win", "loss", "aborted"]), stars: Int.refine(v => v >= 0 && v <= 3),
  rewards: z.record(Id, Int), grantKeys: z.array(z.string()), day: Nat, resultHash: z.string(),
  notices: z.array(NoticeSchema),
}).strict();
/** Grant keys (closed set, br-c-design/01-data-contract.md §3): "actor:<id>" | "npc:<id>:<stage>" |
 * "first-win:<stageId>" | "rule:<grantRuleId>" | "alarm:<alarmId>:success" | "dev:<developmentId>" |
 * "feature:<featureId>". Quantity grants (rewards, purchases, dispatch, call shards) have no key. */
export const GrantReceiptSchema = z.object({
  day: Nat, source: z.enum(["run", "rule", "alarm", "command", "scene"]), ref: z.string(),
}).strict();
export const COMMAND_KINDS = [
  "start-stage", "cancel-start", "start-scene", "scene-skip", "scene-choose", "scene-dismiss", "ack-grants",
  "abort-battle", "set-loadout", "upgrade-track", "gun-level", "hero-level", "hero-rank", "buy", "call",
  "research", "develop", "dispatch", "decor-buy", "decor-place", "guard-class-up", "facility-buy",
  "facility-upgrade", "facility-place", "equipment-up", "service-action", "start-defense", "auto-defend",
  "delegate-defense", "plaza-tap", "start-endless",
  // application-internal operations (never issued by UI):
  "op:new-game", "op:checkpoint", "op:terminal", "op:settle", "op:abandon-run", "op:scene-progress", "op:scene-complete", "op:reconcile",
] as const;
export const CommandReceiptSchema = z.object({
  commandId: z.string().min(1).max(64), kind: z.enum(COMMAND_KINDS), revision: Pos, notices: z.array(NoticeSchema),
}).strict();
export type CommandReceipt = z.infer<typeof CommandReceiptSchema>;

export const GameStateSchema = z.object({
  saveSeed: Uint32,
  counters: z.object({ day: Nat, runSeq: Nat, callSeq: Nat, alarmSeq: Nat, dispatchSeq: Nat, alarmsResolved: Nat }).strict(),
  campaign: z.object({
    stages: rec(z.object({ bestStars: Int.refine(v => v >= 0 && v <= 3), wins: Nat, losses: Nat }).strict()),
    milestones: rec(z.object({ day: Nat }).strict()),
  }).strict(),
  roster: rec(z.object({ level: Pos, rank: Pos, shards: Nat }).strict()),
  npc: rec(z.object({ stage: NpcStageSchema }).strict()),
  loadout: z.object({ leader: Id.nullable(), supports: z.array(Id), gunId: Id.nullable(), ammoId: Id.nullable() }).strict(),
  wallet: rec(Nat), items: rec(Nat), upgrades: rec(Nat),
  gunLevels: rec(Pos), research: rec(Nat), developments: rec(z.object({ day: Nat }).strict()),
  dispatch: z.array(z.object({ id: Id, actorId: Id, destinationId: Id, startDay: Nat, returnDay: Nat }).strict()),
  village: z.object({ decor: rec(z.object({ spotId: Id.nullable() }).strict()) }).strict(),
  guard: z.object({
    classes: rec(z.object({ level: Pos, injuredUntilDay: Nat.nullable() }).strict()),
    facilities: rec(z.object({ level: Pos, slotId: Id.nullable() }).strict()),
    equipment: rec(Pos),
  }).strict(),
  alarms: rec(AlarmRecordSchema),
  /** per alarm definition: creation clock (milestone alarms: existence = created once) */
  alarmClock: rec(z.object({ anchorDay: Nat, lastDay: Nat.nullable() }).strict()),
  relationship: rec(z.object({ points: Nat, revealed: Nat, campIndex: Nat, plazaDay: Nat.nullable() }).strict()),
  camp: z.object({ nextDay: Nat.nullable() }).strict(),
  content: z.object({
    queue: z.array(Id), occurrences: rec(OccurrenceSchema), history: rec(SceneHistorySchema),
    acks: rec(z.literal(true)),
  }).strict(),
  collection: z.object({
    relics: rec(z.object({ firstDay: Nat, count: Pos }).strict()), endlessBest: Nat, endlessRuns: Nat,
  }).strict(),
  /** purchase counters: "<shopId>:<offerId>" total and "<shopId>:<offerId>@<day>" per-day */
  purchases: z.record(z.string(), Nat),
  receipts: z.object({
    runs: rec(RunReceiptSchema), grants: z.record(z.string(), GrantReceiptSchema),
    commands: z.record(z.string(), CommandReceiptSchema),
    /** run receipts with seq <= runFloor were pruned; such runs are settled by definition */
    runFloor: Nat,
  }).strict(),
}).strict();
export type GameState = DeepReadonly<z.infer<typeof GameStateSchema>>;

/** Mandatory continuation after a formal scene finishes. */
export type Continuation =
  | Readonly<{ kind: "start-stage"; stageId: string }>
  | Readonly<{ kind: "hub" }>;
export const ContinuationSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("start-stage"), stageId: Id }).strict(),
  z.object({ kind: z.literal("hub") }).strict(),
]);
/** The single in-flight activity. Battle checkpoints are validated by the owning battle factory. */
export type Active<S extends JsonValue = JsonValue> =
  | Readonly<{ kind: "battle"; mode: "campaign" | "patrol"; runId: string; checkpoint: BattleCheckpoint<RunnerConfig, S> }>
  | Readonly<{ kind: "battle"; mode: "endless"; runId: string; checkpoint: BattleCheckpoint<EndlessConfig, S> }>
  | Readonly<{ kind: "battle"; mode: "defense"; runId: string; checkpoint: BattleCheckpoint<DefenseConfig, S> }>
  | Readonly<{ kind: "settlement"; runId: string; result: BattleResult }>
  /** choices: beat index -> option id, persisted on scene-choose (effects applied in the same commit) */
  | Readonly<{ kind: "scene"; occurrenceId: string; beat: number; choices: Readonly<Record<string, string>>;
      formal: "first" | "reread"; continuation: Continuation }>;
export const ActiveSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("battle"), mode: z.enum(["campaign", "patrol", "endless", "defense"]), runId: Id,
    checkpoint: z.object({ config: z.record(z.unknown()), tick: Nat, rngState: Uint32, state: z.unknown(), hash: z.string() }).strict() }).strict(),
  z.object({ kind: z.literal("settlement"), runId: Id, result: z.record(z.unknown()) }).strict(),
  z.object({ kind: z.literal("scene"), occurrenceId: Id, beat: Nat, choices: z.record(z.string().regex(/^\d+$/), Id),
    formal: z.enum(["first", "reread"]), continuation: ContinuationSchema }).strict(),
]);

export const SCHEMA_VERSION = 1;
export const SaveEnvelopeSchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION), catalogId: Id, rulesId: Id, revision: Pos, writerEpoch: Pos,
  game: GameStateSchema, active: ActiveSchema.nullable(),
}).strict();
export type SaveEnvelope<S extends JsonValue = JsonValue> = Readonly<{
  schemaVersion: typeof SCHEMA_VERSION; catalogId: string; rulesId: string; revision: number; writerEpoch: number;
  game: GameState; active: Active<S> | null;
}>;
/** Guard compared inside the IDB transaction (revision CAS + writer epoch + active identity). */
export type ActiveGuard =
  | Readonly<{ kind: "none" }>
  | Readonly<{ kind: "battle"; runId: string; tick: number }>
  | Readonly<{ kind: "settlement"; runId: string }>
  | Readonly<{ kind: "scene"; occurrenceId: string; beat: number }>;
export type WriteGuard = Readonly<{ revision: number; writerEpoch: number; active: ActiveGuard }>;
export function guardOf(e: SaveEnvelope): WriteGuard {
  const a = e.active;
  const active: ActiveGuard = a === null ? { kind: "none" }
    : a.kind === "battle" ? { kind: "battle", runId: a.runId, tick: a.checkpoint.tick }
    : a.kind === "settlement" ? { kind: "settlement", runId: a.runId }
    : { kind: "scene", occurrenceId: a.occurrenceId, beat: a.beat };
  return { revision: e.revision, writerEpoch: e.writerEpoch, active };
}

/** Canonical empty state. The application's new-game op adds default loadout from the catalog. */
export function emptyGameState(saveSeed: number): z.infer<typeof GameStateSchema> {
  return {
    saveSeed,
    counters: { day: 0, runSeq: 0, callSeq: 0, alarmSeq: 0, dispatchSeq: 0, alarmsResolved: 0 },
    campaign: { stages: {}, milestones: {} },
    roster: {}, npc: {},
    loadout: { leader: null, supports: [], gunId: null, ammoId: null },
    wallet: {}, items: {}, upgrades: {}, gunLevels: {}, research: {}, developments: {},
    dispatch: [], village: { decor: {} },
    guard: { classes: {}, facilities: {}, equipment: {} },
    alarms: {}, alarmClock: {}, relationship: {}, camp: { nextDay: null },
    content: { queue: [], occurrences: {}, history: {}, acks: {} },
    collection: { relics: {}, endlessBest: 0, endlessRuns: 0 },
    purchases: {},
    receipts: { runs: {}, grants: {}, commands: {}, runFloor: 0 },
  };
}
export const RUN_RECEIPT_KEEP = 64;
export const COMMAND_RECEIPT_KEEP = 256;
export const REPEAT_HISTORY_KEEP = 8;
/** closed alarm records kept (open ones are never pruned); totals live in counters.alarmsResolved */
export const CLOSED_ALARM_KEEP = 32;
