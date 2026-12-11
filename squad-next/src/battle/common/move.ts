/** U05-move — lateral movement, squad body and contact geometry (DIP-04 §4-1, §2).
 * Ported from squad/assets/core.js @ 750602fb: hitHalf L108, touches L112, moveTime L129, moveTimeFrom L139,
 * fairWarn L146, slamZone L150, slamFairWarn L166, pickCell L4241. Movement follows the DIP-04 §4-1 rule (the canonical
 * meaning); the legacy drag controller (`vx = clamp((tx − x)·12, ±16)`, step L4058) is replaced by the
 * same accelerate/turn/decelerate rule without overshoot.
 * Pure: inputs are never mutated; no RNG, clock or globals (legacy mutable RCAP → explicit cap).
 */
import type { MoveInput } from "../../contracts/battle.ts";
import { radius } from "./math.ts";
import {
  ACCEL, CONTACT_GRACE, DECEL, DT, EPS, RADIUS_CAP, REACT_FAR, SLAM_EDGE, SOLO_HALF, SQUAD_DEPTH, TURN, VMAX, WARN_MIN,
} from "./constants.ts";

export type MoveState = Readonly<{ x: number; vx: number }>;
export type SquadBody = Readonly<{ R: number; hx: number; hz: number }>;

/** Squad contact half-width for drawn radius R (L108): a few px inside the drawn edge, single soldier = sprite half. */
export function hitHalf(R: number): number {
  return Math.min(R - CONTACT_GRACE, SOLO_HALF + 1.5 * (R - 0.53));
}
/** Squad body: drawn radius R (capped), contact half-width hx and half-depth hz. */
export function squadBody(count: number): SquadBody {
  const R = radius(count, RADIUS_CAP);
  return { R, hx: hitHalf(R), hz: SQUAD_DEPTH * R };
}
/** Rectangle (±hx, ±hz) vs ground ellipse (centre offset dx,dz; semi-axes a,b) overlap (L112). Boundary = no touch. */
export function touches(dx: number, dz: number, hx: number, hz: number, a: number, b: number): boolean {
  const ex = Math.max(0, Math.abs(dx) - hx) / a;
  const ez = Math.max(0, Math.abs(dz) - hz) / b;
  return ex * ex + ez * ez < 1;
}
/** Seconds to move |d| m from rest at full input (L129). */
export function moveTime(d: number): number {
  const a = Math.abs(d);
  const d1 = (VMAX * VMAX) / (2 * ACCEL);
  return a <= d1 ? Math.sqrt((2 * a) / ACCEL) : VMAX / ACCEL + (a - d1) / VMAX;
}
/** Seconds to move d (signed) while currently moving at vx (L139): opposite motion stops first at TURN. */
export function moveTimeFrom(d: number, vx: number): number {
  if (!vx || d === 0 || Math.sign(vx) === Math.sign(d)) return moveTime(d);
  const v = Math.abs(vx);
  return v / TURN + moveTime(Math.abs(d) + (v * v) / (2 * TURN));
}
/** Fair warning seconds for a d m dodge with lanes laneW m wide (L146). */
export function fairWarn(d: number, laneW: number): number {
  if (d <= 0) return 0;
  return d > laneW ? Math.max(WARN_MIN, moveTime(d) + REACT_FAR) : WARN_MIN;
}
/** Squad-centre hit range of a strike covering [x0, x1] for a squad of radius R (L150, without the road clip). */
export function slamZone(x0: number, x1: number, R: number): [number, number] {
  return [x0 - SLAM_EDGE * R, x1 + SLAM_EDGE * R];
}

/** Fair warning seconds for a strike covering [x0, x1] against a squad at x moving at vx (L166~180, P14
 * step 3): for each exit not past ±edge, the dodge distance to just outside slamZone (0.01 m margin), plus
 * the stop-and-turn time and drift when vx points the other way; the shortest exit wins. 0 when the squad
 * is not in the zone; WARN_MIN when both exits are closed. The legacy road-wide EDGE is the parameter
 * `edge`; laneW is the strike's own width (legacy lanes are the strike width: slam L5826~5841, charge L5617). */
export function slamFairWarn(x: number, vx: number, R: number, x0: number, x1: number, laneW: number, edge: number): number {
  const [a, b] = slamZone(x0, x1, R);
  return rangeFairWarn(x, vx, a, b, laneW, edge);
}
/** Margin past a hit range that counts as out of it (legacy L166~180 "0.01 m"); also the DIP-04 §5 exit test. */
export const EXIT_MARGIN = 0.01;
/** slamFairWarn for a squad-centre hit range [a, b] given directly (barrage shots, PR #261 사용자 확인 2026-12-11). */
export function rangeFairWarn(x: number, vx: number, a: number, b: number, laneW: number, edge: number): number {
  if (x < a || x > b) return 0;
  let best = Infinity;
  const exits: ReadonlyArray<readonly [boolean, number]> = [[a - EXIT_MARGIN >= -edge, -(x - (a - EXIT_MARGIN))], [b + EXIT_MARGIN <= edge, b + EXIT_MARGIN - x]];
  for (const [ok, d] of exits) {
    if (!ok) continue;
    const away = vx !== 0 && Math.sign(vx) !== Math.sign(d);
    const v = Math.abs(vx);
    const turn = away ? v / TURN : 0;
    const extra = away ? (v * v) / (2 * TURN) : 0;
    best = Math.min(best, fairWarn(Math.abs(d) + extra, laneW) + turn);
  }
  return best === Infinity ? WARN_MIN : best;
}

function approach(v: number, target: number, rate: number): number {
  const step = rate * DT;
  return v < target ? Math.min(target, v + step) : Math.max(target, v - step);
}
/** Acceleration toward a target velocity: TURN against current motion, DECEL when slowing, else ACCEL. */
function rateFor(vx: number, target: number): number {
  if (vx !== 0 && target !== 0 && Math.sign(vx) !== Math.sign(target)) return TURN;
  return Math.abs(target) < Math.abs(vx) ? DECEL : ACCEL;
}
const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);

/** One tick of lateral movement (DIP-04 §4-1). `edge` = encounter half-width for the squad centre.
 * axis a∈[−1,1]: target speed a·VMAX. target x: approach with the same rates and stop exactly on x (no overshoot).
 * null / non-finite input: decelerate to 0. x is clamped to ±edge; pushing into the edge zeroes vx. */
export function stepMove(s: MoveState, input: MoveInput, edge: number): MoveState {
  if (!(edge >= 0)) throw new RangeError("edge");
  let vx = s.vx, x = s.x;
  if (input && input.kind === "target" && Number.isFinite(input.x)) {
    const tx = clamp(input.x, -edge, edge);
    const d = tx - x;
    if (Math.abs(d) <= EPS) return { x: tx, vx: 0 };
    // fastest speed that can still stop on tx with DECEL, and never more than reaches tx this tick
    const want = Math.sign(d) * Math.min(VMAX, Math.sqrt(2 * DECEL * Math.abs(d)), Math.abs(d) / DT);
    vx = approach(vx, want, rateFor(vx, want));
    const nx = x + vx * DT;
    if (Math.abs(tx - nx) <= EPS || (tx - nx) * d <= 0) return { x: tx, vx: 0 };   // reached or crossed: stop on tx
    x = nx;
  } else {
    const a = input && input.kind === "axis" && Number.isFinite(input.value) ? clamp(input.value, -1, 1) : 0;
    const want = a * VMAX;
    vx = approach(vx, want, rateFor(vx, want));
    x = x + vx * DT;
  }
  if (x < -edge) { x = -edge; if (vx < 0) vx = 0; }
  if (x > edge) { x = edge; if (vx > 0) vx = 0; }
  return { x, vx };
}

/** Cell a lateral position falls in, for a row of n (1..3) cells evenly splitting ±half (L4241):
 * a position exactly on a boundary belongs to the LEFT cell; outside ±half maps to the outer cell. */
export function pickCell(x: number, n: number, half: number): number {
  if (!Number.isInteger(n) || n < 1 || n > 3) throw new RangeError("row cell count 1..3");
  const w = (2 * half) / n;
  let idx = 0;
  for (let i = 1; i < n; i++) if (x > -half + i * w) idx = i;
  return idx;
}
/** Lateral span [x0, x1] of cell i of n evenly splitting ±half (projection width and targeting). */
export function cellSpan(i: number, n: number, half: number): [number, number] {
  if (!Number.isInteger(n) || n < 1 || n > 3 || !Number.isInteger(i) || i < 0 || i >= n) throw new RangeError("cell index");
  const w = (2 * half) / n;
  return [-half + i * w, -half + (i + 1) * w];
}
