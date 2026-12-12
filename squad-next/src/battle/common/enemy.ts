/** U05-enemy — per-behavior enemy step functions (DIP-04 §4.1, tick step 6) and enemy damage/contact.
 * V0 implements the behaviors V0 data uses: walker / runner / brute (identical motion; speed, radius and
 * hp differ by data). Other behaviors are ADDED by cards V1-02 / V2-08 / V3-10 / V3-11 (DIP-04 §4.1 table
 * is canonical); `stepEnemy` has no entry for them, and the runner refuses an encounter that needs one.
 * Ported in meaning from squad/assets/core.js @ 750602fb foesUpdate L4366 (z −= speed·DT, homing L4404~4409
 * measured on dz before the move, contact L4424 `touches(…, hitHalf(R), SQUAD_DEPTH·R, r·FOE_HX, r)`,
 * cost L310 contactCost). params keys are exactly catalog ENEMY_PARAM_KEYS (parseCatalog enforces).
 * Pure: inputs never mutated; no RNG/clock.
 */
import type { Catalog } from "../../contracts/catalog.ts";
import { contactCost } from "./math.ts";
import { DT, FOE_HX } from "./constants.ts";
import { touches, type SquadBody } from "./move.ts";

export type EnemyDef = Catalog["enemies"][number];
export type Behavior = EnemyDef["behavior"];
export type FoeState = Readonly<{ id: number; enemyId: string; x: number; z: number; hp: number; maxHp: number }>;
export type EnemyCtx = Readonly<{ squadX: number; squadZ: number }>;
/** Spawn request from a behavior (splitter kids, …); none in V0. */
export type SpawnRequest = Readonly<{ enemyId: string; x: number; z: number; hpFrac: number }>;
/** Enemy projectile / ground mark request (spitter, cannon, …); none in V0. */
export type ProjectileRequest = Readonly<{ kind: string; x: number; z: number }>;
export type EnemyStepOut = Readonly<{
  foe: FoeState; squadLoss: number; spawned: readonly SpawnRequest[]; projectiles: readonly ProjectileRequest[];
}>;
export type EnemyStep = (foe: FoeState, def: EnemyDef, ctx: EnemyCtx) => EnemyStepOut;

const NONE: readonly never[] = Object.freeze([]);

function param(def: EnemyDef, key: string): number {
  const v = def.params[key];
  if (v === undefined) throw new TypeError(`enemy ${def.id} lacks param ${key}`);   // parseCatalog guarantees the key set
  return v;
}

/** walker/runner/brute: advance toward the squad at `speed`; when dz < homeDist close the lateral gap at
 * `home` m/s without overshooting (dz measured before this tick's move, as legacy). */
const walk: EnemyStep = (foe, def, ctx) => {
  const dz = foe.z - ctx.squadZ;
  let x = foe.x;
  if (dz < param(def, "homeDist")) {
    const d = ctx.squadX - x, m = param(def, "home") * DT;
    x += d > m ? m : d < -m ? -m : d;
  }
  return { foe: { ...foe, x, z: foe.z - def.speed * DT }, squadLoss: 0, spawned: NONE, projectiles: NONE };
};

/** behavior → pure step. Only behaviors implemented so far have an entry (see header). */
export const stepEnemy: Readonly<Partial<Record<Behavior, EnemyStep>>> = Object.freeze({
  walker: walk, runner: walk, brute: walk,
});
export const SUPPORTED_BEHAVIORS: ReadonlySet<Behavior> = new Set(Object.keys(stepEnemy) as Behavior[]);

export function createFoe(id: number, def: EnemyDef, x: number, z: number): FoeState {
  if (!(def.hp > 0)) throw new RangeError(`enemy ${def.id} hp`);
  return { id, enemyId: def.id, x, z, hp: def.hp, maxHp: def.hp };
}
/** Squad contact (tick step 6): squad body rectangle vs the foe's ground ellipse (radius·FOE_HX × radius). */
export function foeTouches(foe: FoeState, def: EnemyDef, squadX: number, squadZ: number, body: SquadBody): boolean {
  return touches(foe.x - squadX, foe.z - squadZ, body.hx, body.hz, def.radius * FOE_HX, def.radius);
}
/** Troops lost when this foe touches the squad: contactCost(remaining hp, encounter soldierHp). */
export function contactLoss(foe: FoeState, soldierHp: number): number {
  return contactCost(Math.max(0, foe.hp), soldierHp);
}
/** Apply squad damage. armor (EnemyDef, 0..1) reduces it to dmg·(1 − armor); dealt is capped at the
 * remaining hp; killed when hp reaches 0. */
export function damageFoe(foe: FoeState, def: EnemyDef, dmg: number): { foe: FoeState; dealt: number; killed: boolean } {
  if (!(dmg >= 0)) throw new RangeError("damage");
  const dealt = Math.min(Math.max(0, foe.hp), dmg * (1 - def.armor));
  const hp = foe.hp - dealt;
  const killed = hp <= 0;
  return { foe: { ...foe, hp: killed ? 0 : hp }, dealt, killed };
}
