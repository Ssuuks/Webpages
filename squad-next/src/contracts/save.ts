import type { Fact } from "./condition.ts";
import type { JsonValue, Loadout, RunnerCheckpoint, RunnerResult } from "./battle.ts";

/** SV01/SV02: durable state only; UI flags and frame projections stay outside. */
export type Occurrence = Readonly<{
  id: string; sceneId: string; triggerKey: string; variantId: string | null;
  facts: readonly Readonly<{ fact: Fact; value: boolean }>[];
}>;
export type SceneHistory = Readonly<{
  occurrence: Occurrence; read: boolean; skipped: boolean;
  choices: Readonly<Record<string, string>>;
}>;
export type RunReceipt = Readonly<{
  runId: string; result: RunnerResult;
  rewards: Readonly<Record<string, number>>; grants: readonly string[];
}>;
export type GameState = Readonly<{
  campaign: Readonly<{ bestStars: Readonly<Record<string, 1 | 2 | 3>>; milestones: readonly string[] }>;
  roster: Readonly<Record<string, Readonly<{ level: number; rank: number }>>>;
  loadout: Loadout;
  balances: Readonly<Record<string, number>>;
  pending: readonly Occurrence[];
  history: Readonly<Record<string, SceneHistory>>;
  acknowledgedGrants: readonly string[];
  runReceipts: Readonly<Record<string, RunReceipt>>;
  commandReceipts: Readonly<Record<string, CommandReceipt>>;
  grantKeys: readonly string[];
}>;
export type Continuation = Readonly<{ kind: "start-stage"; stageId: string }> |
  Readonly<{ kind: "return-to-menu" }>;
export type Active<S extends JsonValue> =
  | Readonly<{ kind: "battle"; checkpoint: RunnerCheckpoint<S> }>
  | Readonly<{ kind: "settlement"; result: RunnerResult }>
  | Readonly<{ kind: "scene"; occurrence: Occurrence; cursor: number;
      continuation: Continuation }>;
export type SaveEnvelope<S extends JsonValue> = Readonly<{
  schemaVersion: number; catalogId: string; rulesId: string; revision: number;
  writerEpoch: number; game: GameState; active: Active<S> | null;
}>;
export type ActiveGuard =
  | Readonly<{ kind: "none" }>
  | Readonly<{ kind: "battle"; runId: string; tick: number }>
  | Readonly<{ kind: "settlement"; runId: string }>
  | Readonly<{ kind: "scene"; occurrenceId: string; cursor: number }>;
export type WriteGuard = Readonly<{
  revision: number; writerEpoch: number; active: ActiveGuard;
}>;
export type SaveRead<S extends JsonValue> =
  | Readonly<{ kind: "found"; value: SaveEnvelope<S> }>
  | Readonly<{ kind: "missing" | "corrupt" | "storage-error" }>;
export type SaveWrite<S extends JsonValue> =
  | Readonly<{ ok: true; value: SaveEnvelope<S> }>
  | Readonly<{ ok: false; reason: "exists" | "missing" | "stale" | "invalid" | "storage-error" }>;

/** One IDB readwrite transaction per write. Commit resolves only after oncomplete.
 * initialize must not overwrite; takeover CAS increments revision AND epoch.
 * commit must match revision, epoch and active guard; next.revision = expected+1.
 * commit never changes writerEpoch. A failed write must leave the previous envelope intact.
 * Writer binds its epoch at initialize/takeOver; a read never grants writer authority.
 * Explicit takeover is a user/application ownership decision, never an automatic retry.
 * Adapter validates persisted schema and state; no old squad storage access.
 */
export interface SaveRepository<S extends JsonValue> {
  read(): Promise<SaveRead<S>>;
  initialize(initial: SaveEnvelope<S>): Promise<SaveWrite<S>>;
  takeOver(expectedRevision: number, expectedEpoch: number): Promise<SaveWrite<S>>;
  commit(expected: WriteGuard, next: SaveEnvelope<S>): Promise<SaveWrite<S>>;
}

type CommandMeta = Readonly<{ id: string; expectedRevision: number; writerEpoch: number }>;
/** UI commands deliberately cannot submit battle results or reward amounts. */
export type Command = CommandMeta & (
  | Readonly<{ kind: "start-stage"; stageId: string }>
  | Readonly<{ kind: "cancel-start"; occurrenceId: string }>
  | Readonly<{ kind: "advance-scene" | "skip-scene"; occurrenceId: string; cursor: number }>
  | Readonly<{ kind: "choose"; occurrenceId: string; cursor: number; optionId: string }>
  | Readonly<{ kind: "ack-grant"; grantKey: string }>
);
export type CommandReceipt = Readonly<{ commandId: string; kind: Command["kind"]; revision: number }>;
/** Retry of the same command returns its original durable receipt; no new mutation. */
export type CommandResult =
  | Readonly<{ ok: true; receipt: CommandReceipt }>
  | Readonly<{ ok: false; reason: "locked" | "stale" | "invalid" | "storage-error" }>;
/** Only currently public stage/actor/scene information; no pending scene facts or hidden IDs. */
export type GameQuery = Readonly<{
  revision: number; active: ActiveGuard;
  availableStageIds: readonly string[]; ownedActorIds: readonly string[];
  bestStars: GameState["campaign"]["bestStars"]; loadout: Loadout;
  balances: GameState["balances"];
}>;
export interface GameApplication {
  execute(command: Command): Promise<CommandResult>;
  query(): GameQuery;
}
