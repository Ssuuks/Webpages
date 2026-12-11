/** SV01/SV02 persistence port. Implemented once by platform/idb-repository.ts (V0-04).
 * State shapes live in state.ts; this file fixes the repository semantics only.
 *
 * One IDB database `squad-next-save` (version 1), object store `slots`, single key per slot ("main").
 * One readwrite transaction per write; a write resolves only after `oncomplete`.
 * - initialize: never overwrites (exists -> `exists`).
 * - takeOver: CAS on revision+epoch; increments BOTH revision and writerEpoch. The repository never
 *   retries. The app calls it at boot (one re-read + retry if the first attempt is stale, 00 §5.1) and
 *   on the explicit "continue here" action; it never re-takes a tab automatically after `taken-over`.
 * - commit: inside the transaction compare revision, writerEpoch and guardOf(stored) === expected
 *   (deep equal); require next.revision === expected.revision + 1 and next.writerEpoch unchanged;
 *   validate next with SaveEnvelopeSchema before put. Any mismatch -> `stale`, nothing written.
 * - A failed/aborted transaction leaves the previous envelope intact (atomicity is IDB's).
 * - read never grants writer authority. Adapter never touches legacy `squad` storage keys.
 * - Corrupt (schema-invalid) records are reported as `corrupt` and are NOT auto-reset; the app
 *   offers export-for-report + explicit new game (user decision UD-04 for wording only).
 */
import type { JsonValue } from "./battle.ts";
import type { SaveEnvelope, WriteGuard } from "./state.ts";
export type { Active, ActiveGuard, Continuation, GameState, Occurrence, SaveEnvelope, WriteGuard } from "./state.ts";
export { guardOf } from "./state.ts";

export type SaveRead<S extends JsonValue = JsonValue> =
  | Readonly<{ kind: "found"; value: SaveEnvelope<S> }>
  | Readonly<{ kind: "missing" }>
  | Readonly<{ kind: "corrupt"; detail: string }>
  /** another schemaVersion: not parsed or converted (UD-03) → BootState new-game-required(other-version) */
  | Readonly<{ kind: "incompatible"; schemaVersion: number }>
  | Readonly<{ kind: "storage-error"; detail: string }>;
export type SaveWrite<S extends JsonValue = JsonValue> =
  | Readonly<{ ok: true; value: SaveEnvelope<S> }>
  | Readonly<{ ok: false; reason: "exists" | "missing" | "stale" | "invalid" | "storage-error" }>;

export interface SaveRepository<S extends JsonValue = JsonValue> {
  read(): Promise<SaveRead<S>>;
  initialize(initial: SaveEnvelope<S>): Promise<SaveWrite<S>>;
  takeOver(expectedRevision: number, expectedEpoch: number): Promise<SaveWrite<S>>;
  commit(expected: WriteGuard, next: SaveEnvelope<S>): Promise<SaveWrite<S>>;
  /** Raw stored record as canonical JSON text for the corrupt-save export (no validation). */
  readRaw(): Promise<string | null>;
  /** Deletes the slot (one readwrite transaction). Only after an explicit user confirmation on the
   * corrupt-save screen; never automatic. A later initialize() starts the new game. */
  reset(): Promise<Readonly<{ ok: true }> | Readonly<{ ok: false; reason: "storage-error" }>>;
}
