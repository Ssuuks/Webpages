/** V0 runner boundary; defense/endless add their own typed contracts in their slice. */
export type JsonValue = null | boolean | number | string |
  readonly JsonValue[] | { readonly [key: string]: JsonValue };
export type Loadout = Readonly<{
  leader: string | null; supports: readonly string[]; gunId: string; ammoId: string;
}>;
export type RunnerConfig = Readonly<{
  runId: string; mode: "campaign" | "patrol"; stageId: string; encounterId: string;
  rulesId: string; catalogId: string; seed: number; loadout: Loadout;
  initialTroops: number; troopCap: number;
}>;
export type RunnerInput = Readonly<{
  tick: number; axis: number; activateSkill: boolean;
}>;
export type RunnerResult = Readonly<{
  runId: string; mode: RunnerConfig["mode"]; stageId: string;
  rulesId: string; catalogId: string; participants: readonly string[];
  ticks: number; remainingTroops: number; kills: number; collectedCoins: number;
}> & (
  | Readonly<{ outcome: "win"; stars: 1 | 2 | 3 }>
  | Readonly<{ outcome: "loss" | "aborted"; stars: 0 }>
);
type Positioned = Readonly<{ id: string; x: number; z: number }>;
export type RunnerEntityProjection = Positioned & (
  | Readonly<{ kind: "enemy" | "boss"; hp: number; maxHp: number; radius: number }>
  | Readonly<{ kind: "gate"; operation: "add" | "mul" | "div"; value: number; width: number }>
  | Readonly<{ kind: "projectile" }>
);
export type RunnerProjection = Readonly<{
  tick: number; troops: number; skillReady: boolean;
  squad: Readonly<{ x: number; z: number; radius: number }>;
  entities: readonly RunnerEntityProjection[];
}>;
export type RunnerCheckpoint<S extends JsonValue> = Readonly<{
  config: RunnerConfig; tick: number; rngState: number; state: S;
}>;
/** Application owns the session. No UI-created results, no storage/DOM/clock dependency. */
export interface RunnerSession<S extends JsonValue> {
  step(input: RunnerInput): void;
  project(): RunnerProjection;
  snapshot(): RunnerCheckpoint<S>;
  result(): RunnerResult | null;
}
export interface RunnerFactory<S extends JsonValue> {
  create(config: RunnerConfig): RunnerSession<S>;
  restore(checkpoint: RunnerCheckpoint<S>): RunnerSession<S>;
}
