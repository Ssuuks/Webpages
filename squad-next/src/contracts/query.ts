/** Read models for UI (app/query.ts builds them from envelope + catalog; pure, memoized by revision).
 * Reveal rule: a view lists only revealed/unlocked entries. Locked features yield `null` sections.
 * Hidden ids (unrevealed actors, pending scene facts, unrevealed ammo, future stages beyond the
 * next locked one) are never present. UI must not compute rules; it renders these values.
 */
import type { ActiveGuard, Notice } from "./state.ts";
import type { PresentationFrame } from "./scene.ts";
import type { FEATURE_IDS } from "./catalog.ts";

export type FeatureId = (typeof FEATURE_IDS)[number];
export type StageView = Readonly<{
  id: string; worldId: string; cycle: number; localIndex: number;
  state: "locked" | "open" | "cleared"; bestStars: 0 | 1 | 2 | 3; hintText: string | null;
}>;
export type ActorView = Readonly<{
  id: string; name: string; portraitId: string | null; level: number; rank: number; shards: number;
  bond: Readonly<{ level: number; points: number; next: number | null }> | null;
  npcStage: "discovered" | "accompanying" | "settled" | null; present: boolean; dispatched: boolean;
  injured: boolean;
}>;
export type CostView = readonly Readonly<{ id: string; amount: number; have: number }>[];
export type ActionView = Readonly<{ enabled: boolean; reason: string | null; cost: CostView }>;
export type AlarmView = Readonly<{
  alarmId: string; defId: string; blocking: boolean; createdDay: number; expiresDay: number | null;
  direct: ActionView; auto: (ActionView & Readonly<{ odds: number }>) | null; delegated: boolean;
}>;
export type PendingSceneView = Readonly<{ occurrenceId: string; title: string | null; system: "daily" | "camp" | "bond" | "scenario"; actorIds: readonly string[] }>;

export type HubView = Readonly<{
  revision: number; day: number; active: ActiveGuard;
  features: Readonly<Partial<Record<FeatureId, true>>>;
  stages: readonly StageView[];
  wallet: Readonly<Record<string, number>>;
  roster: readonly ActorView[];
  loadout: Readonly<{ leader: string | null; supports: readonly string[]; gunId: string | null; ammoId: string | null }>;
  /** mandatory scenes block start-stage until played (front of queue) */
  mandatory: Readonly<{ occurrenceId: string } > | null;
  pending: readonly PendingSceneView[];
  alarms: readonly AlarmView[] | null;
  notices: readonly Readonly<{ grantKey: string; notice: Notice }>[];
}>;
export type SceneView = Readonly<{ occurrenceId: string; sceneId: string; frame: PresentationFrame; skippable: boolean; replay: boolean }>;
export type SettlementView = Readonly<{
  runId: string; mode: string; outcome: "win" | "loss" | "aborted"; stars: number;
  rewards: Readonly<Record<string, number>>; notices: readonly Notice[];
}>;

/** The only surface UI uses (app/application.ts implements it). UI never imports domain/battle. */
export interface GameApplication {
  execute(command: import("./commands.ts").UiCommand): Promise<import("./commands.ts").CommandResult>;
  hub(): HubView | null;              // null while booting or when the save is unreadable
  scene(): SceneView | null;
  settlement(): SettlementView | null;
  /** live battle projection for the renderer; null when no battle is active */
  battle(): import("./battle.ts").BattleProjection | null;
  drainCues(): readonly import("./battle.ts").VisualCue[];
  /** Advance the active scene by one beat (tap). In-memory; the app persists via op:scene-progress
   * every PERSIST_EVERY beats / on hidden, and commits op:scene-complete after the last beat.
   * Ignored when beat !== current beat (double tap) or the current wait is a choice. */
  sceneAdvance(occurrenceId: string, beat: number): void;
  /** called on every committed revision or boot-state change */
  subscribe(listener: () => void): () => void;
  boot(): BootState;
  /** explicit user actions from boot states; never automatic */
  takeOver(): Promise<BootState>;     // "continue on this device/tab" (writer epoch +1)
  newGame(): Promise<BootState>;      // only from new-game-required, or after an explicit reset confirmation
}
export type BootState =
  | Readonly<{ kind: "loading" }>
  | Readonly<{ kind: "ready"; revision: number }>
  | Readonly<{ kind: "new-game-required" }>
  | Readonly<{ kind: "taken-over" }>                       // another tab owns the writer epoch
  | Readonly<{ kind: "catalog-mismatch"; saved: string; current: string }> // active run from other catalog
  | Readonly<{ kind: "corrupt"; detail: string }>
  | Readonly<{ kind: "storage-error"; detail: string }>;
