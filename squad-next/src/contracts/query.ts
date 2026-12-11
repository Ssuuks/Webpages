/** Read models for UI (app/query.ts builds them from envelope + catalog; pure, memoized by revision).
 * Reveal rule: a view lists only revealed/unlocked entries. Locked features yield `null` views or
 * sections. Hidden ids (unrevealed actors, pending scene facts, unrevealed ammo/relics, future stages
 * beyond the next locked one) are never present. UI must not compute rules; it renders these values.
 * Every ActionView is computed by running the same guard checks as the command handler, without
 * mutation, so `enabled` true means the command would currently be admitted (stale races aside).
 */
import type { ActiveGuard, Notice } from "./state.ts";
import type { PresentationFrame } from "./scene.ts";
import type { FEATURE_IDS, SERVICE_KINDS } from "./catalog.ts";
import type { RejectReason, UiCommand, CommandResult } from "./commands.ts";
import type { BattleProjection, VisualCue } from "./battle.ts";

export type FeatureId = (typeof FEATURE_IDS)[number];
export type ServiceKind = (typeof SERVICE_KINDS)[number];
export type CostView = readonly Readonly<{ kind: "currency" | "item" | "shards"; id: string; amount: number; have: number }>[];
export type ActionView = Readonly<{
  enabled: boolean;
  reason: Exclude<RejectReason, "stale" | "storage-error" | "unsupported"> | null;
  cost: CostView;
}>;

export type StageView = Readonly<{
  id: string; worldId: string; cycle: number; localIndex: number;
  state: "locked" | "open" | "cleared"; bestStars: 0 | 1 | 2 | 3; hintText: string | null; start: ActionView;
}>;
export type ActorView = Readonly<{
  id: string; name: string; portraitId: string | null; level: number; rank: number; shards: number;
  bond: Readonly<{ level: number; points: number; next: number | null }> | null;
  npcStage: "discovered" | "accompanying" | "settled" | null; present: boolean; dispatched: boolean;
  /** plaza tap (feature plaza, settled + present, daily cap); null when not offered */
  plaza: ActionView | null;
}>;
export type AlarmView = Readonly<{
  alarmId: string; defId: string; blocking: boolean; createdDay: number; expiresDay: number | null;
  onExpire: "pass" | "fail" | "auto"; attempts: number;
  /** mandatory (UD-02): only `direct` is offered; auto and delegate are null */
  mandatory: boolean;
  direct: ActionView | null; auto: (ActionView & Readonly<{ odds: number }>) | null; delegate: ActionView | null;
}>;
export type PendingSceneView = Readonly<{
  occurrenceId: string; title: string | null; system: "daily" | "camp" | "bond" | "scenario";
  actorIds: readonly string[]; highlighted: boolean; dismissable: boolean; start: ActionView;
}>;

export type HubView = Readonly<{
  revision: number; day: number; active: ActiveGuard;
  features: Readonly<Partial<Record<FeatureId, true>>>;
  stages: readonly StageView[];
  wallet: Readonly<Record<string, number>>;
  items: Readonly<Record<string, number>>;
  roster: readonly ActorView[];
  loadout: Readonly<{ leader: string | null; supports: readonly string[]; gunId: string | null; ammoId: string | null }>;
  /** front mandatory occurrence when it is startable (then sorties are `blocked`); null otherwise */
  mandatory: Readonly<{ occurrenceId: string }> | null;
  /** why sorties are blocked right now (startable front mandatory scene, open blocking alarm) */
  blocked: "scene" | "alarm" | null;
  pending: readonly PendingSceneView[];
  alarms: readonly AlarmView[] | null;
  endless: Readonly<{ start: ActionView; best: number }> | null;
  /** unacknowledged one-time grants (key prefixes actor: npc: rule: dev: feature:) — ack-grants */
  notices: readonly Readonly<{ grantKey: string; notice: Notice }>[];
}>;

export type ServiceView = Readonly<{
  serviceId: string; kind: ServiceKind; providerActorId: string | null; buildingId: string | null;
  /** locked = `available` condition false; absent = provider required but not present (away) */
  state: "open" | "locked" | "absent";
  actions: readonly Readonly<{ actionId: string; kind: "heal-injuries" | "open-panel"; action: ActionView }>[];
}>;
export type TownView = Readonly<{
  tierId: string | null; backgroundId: string | null;
  locations: readonly Readonly<{ id: string; name: string; kind: string; x: number; y: number }>[];
  buildings: readonly Readonly<{ id: string; name: string; locationId: string; spriteId: string | null }>[];
  services: readonly ServiceView[];
  residents: readonly Readonly<{ actorId: string; locationId: string; present: boolean }>[];
  decor: readonly Readonly<{ decorId: string; name: string; owned: boolean; spotId: string | null;
    spots: readonly string[]; spriteId: string | null; buy: ActionView | null }>[] | null;
}>;
/** A level-up row; `next` is null at cap. */
export type LeveledView = Readonly<{ id: string; name: string; level: number; cap: number; next: ActionView | null }>;
export type GrowthView = Readonly<{
  tracks: readonly (LeveledView & Readonly<{ stat: "start-troops" | "fire" | "supply" }>)[] | null;
  heroes: readonly Readonly<{ actorId: string; level: number; levelCap: number; rank: number; rankCap: number;
    levelUp: ActionView | null; rankUp: ActionView | null }>[] | null;
  guns: readonly LeveledView[];
  /** revealed ammo only */
  ammo: readonly Readonly<{ ammoId: string; name: string; unlocked: boolean }>[];
  research: readonly LeveledView[] | null;
  developments: readonly Readonly<{ developmentId: string; ammoId: string; done: boolean; develop: ActionView | null }>[] | null;
  loadout: Readonly<{ supportSlots: number; leaderSelectable: boolean; gunSelectable: boolean; ammoSelectable: boolean }>;
}>;
export type EconomyView = Readonly<{
  shops: readonly Readonly<{ shopId: string; serviceId: string; offers: readonly Readonly<{
    offerId: string; grant: Readonly<{ kind: "currency" | "item"; id: string; amount: number }>;
    remaining: number | null; buy: ActionView }>[] }>[];
  calls: readonly Readonly<{ poolId: string; candidates: readonly string[]; pityIn: number; call: ActionView }>[] | null;
  dispatch: Readonly<{
    slots: number;
    active: readonly Readonly<{ dispatchId: string; actorId: string; destinationId: string; returnDay: number }>[];
    destinations: readonly Readonly<{ destinationId: string; name: string }>[];
    /** actors that can be sent now (owned, not away) */
    available: readonly string[];
  }> | null;
}>;
export type DefensePrepView = Readonly<{
  classes: readonly (LeveledView & Readonly<{ injuredUntilDay: number | null }>)[];
  facilities: readonly Readonly<{ facilityId: string; name: string; owned: boolean; level: number; maxLevel: number;
    slotKind: "front" | "tower" | "rear" | "special"; slotId: string | null; buy: ActionView | null; upgrade: ActionView | null }>[] | null;
  slots: readonly Readonly<{ slotId: string; kind: "front" | "tower" | "rear" | "special"; x: number; z: number; occupant: string | null }>[] | null;
  equipment: readonly LeveledView[];
  /** inputs of the auto-defense ratio (guardPower + facilityPower) / threat */
  power: Readonly<{ guard: number; facility: number }>;
}>;
export type CodexView = Readonly<{
  actors: readonly Readonly<{ actorId: string; name: string; portraitId: string | null; owned: boolean;
    npcStage: "discovered" | "accompanying" | "settled" | null }>[];
  cgs: readonly Readonly<{ assetId: string; sceneIds: readonly string[] }>[];  // assetId = registry slot id
  stories: readonly Readonly<{ occurrenceId: string; sceneId: string; variantId: string; finishedDay: number;
    read: boolean; skipped: boolean; omitted: boolean;
    /** local read-only replay (feature replay ∧ read) */ replayable: boolean;
    /** formal reread via start-scene (allowFormalReread ∧ !read ∧ !omitted) */ rereadable: boolean }>[];
  relics: readonly Readonly<{ relicId: string; name: string; collected: number }>[] | null;
  endless: Readonly<{ best: number; runs: number }> | null;
}>;
export type SceneView = Readonly<{ occurrenceId: string; sceneId: string; frame: PresentationFrame; skippable: boolean; replay: boolean }>;
/** Built from receipts.runs[runId] (including its notices), so it is available after active=null. */
export type SettlementView = Readonly<{
  runId: string; mode: "campaign" | "patrol" | "endless" | "defense"; stageId: string | null; alarmId: string | null;
  outcome: "win" | "loss" | "aborted"; stars: number;
  rewards: Readonly<Record<string, number>>; notices: readonly Notice[];
}>;

/** The only surface UI uses (app/application.ts implements it). UI never imports domain/battle. */
export interface GameApplication {
  execute(command: UiCommand): Promise<CommandResult>;
  hub(): HubView | null;              // null while booting or when the save is unreadable
  /** null when the corresponding feature set is locked (town / growth / economy / guard / codex) */
  town(): TownView | null;
  growth(): GrowthView | null;
  economy(): EconomyView | null;
  defensePrep(): DefensePrepView | null;
  codex(): CodexView | null;
  scene(): SceneView | null;
  /** receipt view of a settled run; null when unknown or pruned */
  settlement(runId: string): SettlementView | null;
  /** live battle projection for the renderer; null when no battle is active */
  battle(): BattleProjection | null;
  drainCues(): readonly VisualCue[];
  /** Advance the active scene by one beat (tap). In-memory; the app persists via op:scene-progress
   * every PERSIST_EVERY beats, on hidden, and before any scene command; it commits op:scene-complete
   * after the last beat. Ignored when beat !== current beat (double tap) or the current wait is a
   * choice with no recorded answer (a recorded answer — formal reread or recovery — advances like a tap). */
  sceneAdvance(occurrenceId: string, beat: number): void;
  /** Read-only local replay frame (codex). No command, no state change. null if not replayable. */
  replayFrame(occurrenceId: string, beat: number): PresentationFrame | null;
  /** called on every committed revision or boot-state change */
  subscribe(listener: () => void): () => void;
  boot(): BootState;
  /** explicit user actions from boot states; never automatic */
  takeOver(): Promise<BootState>;     // "continue on this device/tab" (writer epoch +1)
  newGame(): Promise<BootState>;      // only from new-game-required, or after an explicit reset confirmation
}
export type BootState =
  | Readonly<{ kind: "loading" }>
  /** discarded: the activity dropped by op:discard-active at this boot (shown once; not persisted) */
  | Readonly<{ kind: "ready"; revision: number; discarded: "battle" | "settlement" | "scene" | null }>
  /** no-save: first run. other-version: save of another schemaVersion — never read or converted; a new
   * game needs explicit confirmation (reset() then initialize()). */
  | Readonly<{ kind: "new-game-required"; reason: "no-save" | "other-version" }>
  | Readonly<{ kind: "taken-over" }>                       // another tab owns the writer epoch
  | Readonly<{ kind: "corrupt"; detail: string }>
  | Readonly<{ kind: "storage-error"; detail: string }>;
