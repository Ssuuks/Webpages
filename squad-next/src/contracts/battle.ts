/** D05 battle I/O for every mode. Each mode owns its loop/state; only identical math is shared
 * (battle/common). Sessions are owned by the application, never by UI. A session reads the
 * immutable catalog + a resolved LoadoutSnapshot; it never reads GameState, storage, DOM or clock.
 * Exactly one fixed tick per step() at TICK_HZ. Rendering interpolates; it never steps.
 */
import type { Catalog, KitEffect, Scalar } from "./catalog.ts";

export type JsonValue = null | boolean | number | string |
  readonly JsonValue[] | { readonly [key: string]: JsonValue };

export const TICK_HZ = 60;
export const DT = 1 / TICK_HZ;
/** Max simulated ticks per animation frame (catch-up budget). Excess real time is dropped. */
export const MAX_TICKS_PER_FRAME = 5;

export type BattleMode = "campaign" | "patrol" | "endless" | "defense";
export type LossCause =
  | "gate" | "foe" | "boss" | "wall" | "crate" | "saw" | "drum" | "spit" | "pool" | "fog"
  | "fire" | "rock" | "mine" | "mole" | "breach";

/* ---------- loadout snapshot (built by app/growth from GameState + catalog at sortie start) ---------- */
type ResolveScalars<E> = E extends unknown ? { readonly [K in keyof E]: E[K] extends Scalar ? number : E[K] } : never;
/** KitEffect with every level-scaled scalar resolved to a number for this actor's level/rank. */
export type ResolvedKitEffect = ResolveScalars<KitEffect>;
export type ResolvedHero = Readonly<{
  actorId: string; kitId: string; level: number; rank: number;
  passive: readonly ResolvedKitEffect[];
  active: Readonly<{ cooldownSec: number; durationSec: number; effects: readonly ResolvedKitEffect[] }> | null;
}>;
/** Support slot: `passive` = kit.supportPassive resolved at the support's level (kit.passive and
 * kit.active apply to the leader only). */
export type ResolvedSupport = Readonly<{
  actorId: string; kitId: string; level: number; rank: number; passive: readonly ResolvedKitEffect[];
}>;
export type LoadoutSnapshot = Readonly<{
  leader: ResolvedHero | null;
  supports: readonly ResolvedSupport[];
  /** damage is ALREADY level-scaled: gun.damage * (1 + gun.damagePerLevel * (level - 1)). Sessions never re-apply level. */
  gun: Readonly<{ gunId: string; level: number; damage: number; intervalSec: number; rangeM: number; pierce: number }>;
  ammo: Readonly<{ ammoId: string; effectMul: number }>;
  startTroops: number;
  /** product of upgrade/research multipliers; 1 = none */
  fireMul: number;
  /** crate/supply troop multiplier from the supply upgrade track; 1 = none. Runner floors the resulting troop gain. */
  supplyMul: number;
  coinGainPct: number;
  /** special unit types that may appear in cages this run, with their resolved max level */
  specials: readonly Readonly<{ specialId: string; maxLevel: number }>[];
}>;

/* ---------- inputs ---------- */
export type MoveInput =
  | Readonly<{ kind: "axis"; value: number }>   // -1..1, clamped by sim
  | Readonly<{ kind: "target"; x: number }>     // absolute lateral target (drag), clamped by sim
  | null;                                       // no movement input this tick
/** Runner starts at tick 0; the next live step requires tick = previous tick + 1.
 * Terminal sessions ignore later inputs; restore continues at checkpoint.tick + 1. */
export type RunnerInput = Readonly<{ tick: number; move: MoveInput; skill: boolean }>;
export type EndlessInput = RunnerInput & Readonly<{
  offer: Readonly<{ kind: "pick"; index: number }> | Readonly<{ kind: "reroll" }> | null;
}>;
export type DefenseInput = RunnerInput;

/* ---------- configs ---------- */
type ConfigBase = Readonly<{
  runId: string; catalogId: string; seed: number; loadout: LoadoutSnapshot;
}>;
export type RunnerConfig = ConfigBase & Readonly<{
  mode: "campaign" | "patrol"; stageId: string; encounterId: string;
  par: number; starTwoFrac: number; starThreeFrac: number; maxTicks: number; troopCap: number;
}>;
export type EndlessConfig = ConfigBase & Readonly<{
  mode: "endless"; encounterId: string; troopCap: number; maxTicks: number;
  /** cards/relics available this run (already filtered by unlock conditions at start) */
  cardIds: readonly string[]; relicIds: readonly string[];
}>;
export type GuardSnapshot = Readonly<{
  classes: readonly Readonly<{ classId: string; level: number; power: number }>[];
  facilities: readonly Readonly<{ facilityId: string; level: number; slotId: string }>[];
}>;
export type DefenseConfig = ConfigBase & Readonly<{
  mode: "defense"; alarmId: string; encounterId: string; guard: GuardSnapshot; maxTicks: number;
}>;
export type BattleConfig = RunnerConfig | EndlessConfig | DefenseConfig;

/* ---------- results (produced only by the session; UI never constructs one) ---------- */
type ResultBase = Readonly<{
  runId: string; catalogId: string;
  /** copied from config.loadout by the session so settlement needs only the result */
  leaderId: string | null; supportIds: readonly string[]; coinGainPct: number;
  ticks: number; kills: number; collectedCoins: number; skillUses: number;
  lossByCause: Readonly<Partial<Record<LossCause, number>>>;
  /** stateHash of the terminal sim state (determinism evidence; not a legacy hash) */
  finalHash: string;
}>;
export type RunnerResult = ResultBase & Readonly<{
  mode: "campaign" | "patrol"; stageId: string; remainingTroops: number; specialsAlive: number; bossDefeated: boolean;
}> & (
  | Readonly<{ outcome: "win"; stars: 1 | 2 | 3 }>
  | Readonly<{ outcome: "loss" | "aborted"; stars: 0 }>
);
export type EndlessResult = ResultBase & Readonly<{
  mode: "endless"; outcome: "loss" | "aborted"; segmentsCleared: number; bossesDefeated: number;
  cardsTaken: readonly string[]; relicsCollected: readonly string[];
}>;
export type FacilityLedgerRow = Readonly<{
  facilityId: string; slotId: string; damageDealt: number; damageTaken: number; broken: boolean;
}>;
export type DefenseResult = ResultBase & Readonly<{
  mode: "defense"; alarmId: string; outcome: "win" | "loss" | "aborted";
  breaches: number; remainingTroops: number; facilities: readonly FacilityLedgerRow[];
}>;
export type BattleResult = RunnerResult | EndlessResult | DefenseResult;

/* ---------- projections (read-only view for renderer; no RNG, no mutation) ---------- */
type Pos2 = Readonly<{ id: number; x: number; z: number }>;
export type EntityProjection = Pos2 & (
  | Readonly<{ kind: "enemy"; enemyId: string; hp: number; maxHp: number; radius: number; state: "move" | "attack" | "stun" | "dying" }>
  | Readonly<{ kind: "boss"; bossId: string; hp: number; maxHp: number; radius: number; phase: number; warn: string | null;
      /** 2026-12-11 사용자 확인 (PR #261): squad-centre hit ranges being warned, clipped to the road (legacy
       * slamZone L150 "화면도 이 범위를 빨갛게 그린다"); slam/charge one zone, barrage one per spit in flight.
       * Slam/charge use inclusive squad-centre range expanded by SLAM_EDGE × current R, clipped for projection. */
      warnZones: readonly Readonly<{ x0: number; x1: number; leftSec: number }>[];
      shield: Readonly<{ leftSec: number; absorbFrac: number }> | null;
      action: "walk" | "hold" | "dash" | "stun" | "clash" }>
  | Readonly<{ kind: "gate"; op: "add" | "mul" | "div"; value: number; width: number }>
  | Readonly<{ kind: "fire-gate"; value: number; max: number; width: number }>
  | Readonly<{ kind: "wall" | "crate" | "cage" | "door"; hp: number; maxHp: number; width: number; specialId: string | null }>
  | Readonly<{ kind: "hazard"; hazard: string; x1: number; z1: number }>
  | Readonly<{ kind: "projectile"; owner: "squad" | "special" | "hero" | "facility" | "enemy" }>
  | Readonly<{ kind: "facility"; facilityId: string; hp: number; maxHp: number; broken: boolean }>
);
export type BattleHud = Readonly<{
  troops: number; troopCap: number; progress: number; // 0..1 of course length or wave time
  skill: Readonly<{ ready: boolean; charge: number; active: boolean; remainingSec: number }> | null;
  boss: Readonly<{ hp: number; maxHp: number }> | null;
}>;
export type BattleProjection = Readonly<{
  tick: number; mode: BattleMode; phase: "run" | "arena" | "offer" | "won" | "lost";
  squad: Readonly<{ x: number; z: number; radius: number; count: number; specials: readonly Readonly<{ specialId: string; level: number }>[] }>;
  entities: readonly EntityProjection[];
  hud: BattleHud;
  offer: Readonly<{ options: readonly Readonly<{ kind: "card" | "relic"; id: string }>[]; rerollsLeft: number }> | null;
}>;
/** One-shot presentation events since last drain (sound/fx). Never part of snapshot or hash. */
export type VisualCue = Readonly<{ tick: number; x: number; z: number }> & (
  | Readonly<{ kind: "shot" | "hit" | "kill" | "rescue" | "loss" | "heal" | "crown-break" | "breach" }>
  | Readonly<{ kind: "gate"; op: "add" | "mul" | "div"; value: number; before: number; after: number }>
  | Readonly<{ kind: "skill-cast" | "skill-end" | "skill-ready"; actorId: string }>
  | Readonly<{ kind: "boss-warn"; pattern: string }>
  | Readonly<{ kind: "boss-phase"; phase: number }>
  | Readonly<{ kind: "boss-defeat" | "offer" | "segment" }>
);

/* ---------- checkpoint / session ---------- */
export type BattleCheckpoint<C extends BattleConfig, S extends JsonValue> = Readonly<{
  config: C; tick: number; rngState: number; state: S;
  /** stateHash(state) at snapshot time; restore() verifies it */
  hash: string;
}>;
export interface BattleSession<C extends BattleConfig, I extends RunnerInput, R extends BattleResult, S extends JsonValue> {
  readonly config: C;
  /** Advance exactly one tick. After a terminal result, step() is a no-op. */
  step(input: I): void;
  project(): BattleProjection;
  drainCues(): readonly VisualCue[];
  snapshot(): BattleCheckpoint<C, S>;
  result(): R | null;
  /** Ends the run as aborted (player quit). Idempotent; returns the terminal result. */
  abort(): R;
}
export interface BattleFactory<C extends BattleConfig, I extends RunnerInput, R extends BattleResult, S extends JsonValue> {
  create(config: C, catalog: Catalog): BattleSession<C, I, R, S>;
  /** Same-version restore only: throws if checkpoint.config.catalogId !== catalog.catalogId or the hash
   * does not match (corruption). Cross-version activities are discarded at boot instead (op:discard-active). */
  restore(checkpoint: BattleCheckpoint<C, S>, catalog: Catalog): BattleSession<C, I, R, S>;
}
export type RunnerSession<S extends JsonValue> = BattleSession<RunnerConfig, RunnerInput, RunnerResult, S>;
export type EndlessSession<S extends JsonValue> = BattleSession<EndlessConfig, EndlessInput, EndlessResult, S>;
export type DefenseSession<S extends JsonValue> = BattleSession<DefenseConfig, DefenseInput, DefenseResult, S>;
export type RunnerCheckpoint<S extends JsonValue> = BattleCheckpoint<RunnerConfig, S>;
