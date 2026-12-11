/** U05-fire — squad fire power, volley timing/layout and bullet target selection (DIP-04 §4-10~11, §7).
 * Ported in meaning from squad/assets/core.js @ 750602fb: dps L267, fire L4687 (volley size, muzzle
 * L4673), bulletsUpdate L4774 (first target along the path, foe width f.r + 0.12). Legacy pets/cards/
 * gun variants/global state are not part of the runner; the per-tick accumulator becomes an explicit
 * cooldown value. Ammo effect: `none` only in V0 (other AmmoEffect kinds are V3-03).
 * Pure: no RNG (the volley layout is even, not rolled), no clock, inputs never mutated.
 */
import { volleySize } from "./math.ts";
import { DT, EPS, MUZZLE_FRAC, TROOP_EXPONENT } from "./constants.ts";

function troops(n: number): void {
  if (!Number.isSafeInteger(n) || n < 0) throw new RangeError("troop count");
}
/** squadDps(n) = gun.damage · n^TROOP_EXPONENT · fireMul · damageMul (DIP-04 §4; gun.damage is already
 * level-scaled in the LoadoutSnapshot, damageMul = composed kit damage-mul). */
export function squadDps(count: number, gunDamage: number, fireMul: number, damageMul: number): number {
  troops(count);
  if (count === 0) return 0;
  return gunDamage * Math.pow(count, TROOP_EXPONENT) * fireMul * damageMul;
}

/** Cooldown step (DIP-04 §4-10): cooldown −= DT; each time it is ≤ 0 one volley fires and the period
 * intervalSec / fireRateMul is added back. Several volleys per tick are possible for short periods.
 * No squad (count 0) → no fire and the cooldown does not move. */
export function stepFire(cooldown: number, count: number, intervalSec: number, fireRateMul: number): { cooldown: number; volleys: number } {
  troops(count);
  if (!(intervalSec > 0) || !(fireRateMul > 0)) throw new RangeError("fire period");
  if (count === 0) return { cooldown, volleys: 0 };
  const period = intervalSec / fireRateMul;
  let cd = cooldown - DT, volleys = 0;
  while (cd <= EPS) {
    const next = cd + period;
    if (!(next > cd)) throw new RangeError("fire period too small to advance the cooldown");   // PR #261 P1-1
    volleys++; cd = next;
  }
  return { cooldown: cd, volleys };
}

/** Whether `period` (s) changes a cooldown in floating point. After `cooldown −= DT` the value is at least
 * about −DT, the largest magnitude the step loop adds to, so a period that moves −DT moves every value it
 * meets. The factory refuses a loadout that fails this (PR #261 P1-1); how many volleys one tick may fire
 * is a design decision still open, so a short period that does advance is allowed. */
export function fireCanAdvance(period: number): boolean {
  return period > 0 && -DT + period > -DT;
}

/** One volley: volleySize(count) bullets evenly across the squad width (centre ± R), from the muzzle
 * z = squadZ + MUZZLE_FRAC·R, each dealing dps · intervalSec / volley (DIP-04 §4-10). */
export function volleyLayout(count: number, squadX: number, squadZ: number, R: number, dps: number, intervalSec: number):
  { xs: number[]; z: number; dmg: number } {
  const b = volleySize(count);
  const xs: number[] = [];
  for (let i = 0; i < b; i++) xs.push(squadX - R + ((i + 0.5) * 2 * R) / b);
  return { xs, z: squadZ + MUZZLE_FRAC * R, dmg: (dps * intervalSec) / b };
}

/** A bullet target in world space: lateral range [lo, hi], depth range [zNear, zFar], ordering key
 * (smaller = met first). */
export type BulletTarget = Readonly<{ id: number; lo: number; hi: number; zNear: number; zFar: number; key: number }>;
/** Index of the first target this tick's bullet path (x = bx, z ∈ (z0, z1]) meets, or −1 (DIP-04 §4-11).
 * The nearest key wins; ties go to the earlier array entry (= creation order); ids in `skip` (already
 * pierced) are ignored. */
export function pickBulletTarget(bx: number, z0: number, z1: number, targets: readonly BulletTarget[], skip: readonly number[]): number {
  let best = -1, bestKey = Infinity;
  for (let i = 0; i < targets.length; i++) {
    const t = targets[i]!;
    if (bx < t.lo || bx > t.hi || t.zFar <= z0 || t.zNear > z1) continue;
    if (skip.length && skip.includes(t.id)) continue;
    if (t.key < bestKey) { best = i; bestKey = t.key; }
  }
  return best;
}
