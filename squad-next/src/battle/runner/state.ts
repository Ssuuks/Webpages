/** V0-06 Runner state (DIP-04 §4). Plain JSON only: it is the checkpoint payload and the stateHash input,
 * so every field is a number/string/boolean/null/array/object — no class instances, no undefined.
 * The legacy core.js globals (RCAP, emit queue, run-level mutable arrays) become fields here or session
 * parameters (see PR table "전역 상태 → 매개변수").
 */
export type RunnerPhase = "run" | "arena" | "won" | "lost";
export type RunnerOutcome = "win" | "loss" | "aborted";

/** One row cell. `value` (fire-gate) is the current, possibly fractional, rise; `hp` is the remaining
 * hp of wall/crate (null for cells that bullets pass). */
export type CellState = {
  id: number;
  kind: "empty" | "gate" | "fire-gate" | "wall" | "crate";
  op: "add" | "mul" | "div" | null;
  value: number;
  max: number;
  perHit: number;
  hp: number | null;
  maxHp: number | null;
  troops: number;
};
export type RowState = { z: number; done: boolean; cells: CellState[] };
export type FoeRec = { id: number; enemyId: string; x: number; z: number; hp: number; maxHp: number };
export type BulletRec = { id: number; x: number; z: number; dmg: number; left: number; hits: number[] };
/** The attack warning being shown, fixed when it started (PR #261: judged as shown, one at a time). */
export type BossWarnRec = { phase: number; index: number; kind: "slam" | "charge"; left: number; x: number; x0: number; x1: number; cost: number };
export type BossRec = {
  /** entity id (projection, bullet target) */
  id: number;
  bossId: string; x: number; z: number; hp: number; maxHp: number;
  phase: number; timers: number[]; warn: BossWarnRec | null;
  shieldLeft: number; shieldFrac: number; crownBroken: boolean;
};
export type SkillRec = { charge: number; activeLeft: number; uses: number };
/** Loss entries [tick, troops] of the last RECENT_TICKS ticks (heal-recent window, DIP-04 §4). */
export type RecentRec = [number, number];
/** Losses by cause; only causes that happened are present (keys ⊂ contracts LossCause). */
export type LossRec = { [cause: string]: number };

export type RunnerState = {
  /** battle RNG cursor (mulberry32 state); also copied to checkpoint.rngState */
  rs: number;
  tick: number;
  phase: RunnerPhase;
  outcome: RunnerOutcome | null;
  z: number; x: number; vx: number;
  count: number;
  recent: RecentRec[];
  skill: SkillRec;
  fire: { cooldown: number };
  bullets: BulletRec[];
  rows: RowState[];
  /** spawns[i] already created (DIP-04 §4-5; creation order = data order) */
  spawned: boolean[];
  foes: FoeRec[];
  boss: BossRec | null;
  stats: { kills: number; collectedCoins: number; lossByCause: LossRec };
  nextId: number;
  /** stateHash of the RunnerConfig this state was made with (PR #261 N1: restore refuses another config) */
  configHash: string;
};
