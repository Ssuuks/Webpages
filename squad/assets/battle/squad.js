// CD-E04 BS — squad troops N, movement, radius/shape, loss/gain/heal pipelines (CD-E03 §7.1, §6.12-8, §6.15-3).
// Owns `state.squad` only. No HP: a port `amount` of 1 = one soldier. No content-ID branches.
// E04 minimal pipeline: reduction/evade/facility contribution points exist as ordered stages with no active modifier yet
// (E05 fills them from mods). Gate arithmetic never passes the combat pipeline (§7.1, DL04).
import { DT } from '../kernel/contracts.js';
import { rand } from '../kernel/rng.js';
import { EDGE, ACCEL, VMAX, TURN, hitHalf, radiusWithCap, SQUAD_DEPTH } from './geometry.js';
import { applyGateOperation } from './gate.js';
import { SQUAD_R_CAP } from './content.js';
import { rowCircles } from './l2/geometry.js';

/** Formation radius with the single engine cap SQUAD_R_CAP = 1.4 (§6.15-3, V1-02). */
export function radiusOf(n) { return radiusWithCap(Math.max(1, n), SQUAD_R_CAP); }
/** S1 squad hit shape: rowCircles(hitHalf(R), 0.55R, 3); a single circle becomes {r}. */
export function shapeOf(R) {
  const c = rowCircles(hitHalf(R), SQUAD_DEPTH * R, 3);
  return c.length === 1 ? { r: c[0].r } : { circles: c };
}
export function sameShape(a, entity) {
  if (a.r !== undefined) return entity.circles === null && entity.r === a.r;
  const b = entity.circles;
  return !!b && b.length === a.circles.length && a.circles.every((c, i) => c.x === b[i].x && c.z === b[i].z && c.r === b[i].r);
}
export function createSquad(def, x = 0, z = 0) {
  // shapeN: the N the current L2 shape was derived from (restore recomputes the shape from it, §10).
  // pool: combat losses that port heal may return (E04 minimal recovery pool; E05 maps the full pool/period rules).
  return { x, vx: 0, z, n: def.start, peak: def.start, lossFrac: 0, healAcc: 0, pool: 0, shapeN: def.start, sp: [], nextOrder: 1, wiped: false,
    ledger: { lost: 0, gained: 0, healed: 0, byCause: {} } };
}

/** R2 movement: input {dir:-1|0|1, tx?:number}. Forward speed `fwd` (0 in arena). Returns nothing; owns x/vx/z. */
export function moveSquad(sq, input, fwd) {
  let want = 0;
  if (input && Number.isFinite(input.tx)) { const d = input.tx - sq.x; want = Math.abs(d) < 0.05 ? 0 : Math.sign(d); }
  else if (input && (input.dir === 1 || input.dir === -1)) want = input.dir;
  const target = want * VMAX, a = sq.vx && Math.sign(sq.vx) !== Math.sign(target) && target ? TURN : ACCEL;
  if (sq.vx < target) sq.vx = Math.min(target, sq.vx + a * DT); else if (sq.vx > target) sq.vx = Math.max(target, sq.vx - a * DT);
  let x = sq.x + sq.vx * DT;
  if (input && Number.isFinite(input.tx) && Math.sign(input.tx - x) !== Math.sign(input.tx - sq.x)) { x = input.tx; sq.vx = 0; }
  if (x > EDGE) { x = EDGE; sq.vx = 0; } else if (x < -EDGE) { x = -EDGE; sq.vx = 0; }
  sq.x = x;
  sq.z += fwd * DT;
}

const bump = (sq, cause, field, v) => { const c = sq.ledger.byCause[cause] ??= { lost: 0, gained: 0, healed: 0 }; c[field] += v; sq.ledger[field] += v; };

/** Loss pipeline for ONE loss unit (§7.1): stages in fixed order; floor + shared lossFrac; special death threshold.
 *  unit {amount, cause, threat, role, unitKey}; policy = bsquad.death; rng = squad stream.
 *  Returns {real, nBefore, wiped, deaths:[order]} (deaths = roster orders that die, latest joined first). */
export function applyLossUnit(sq, unit, def, rng) {
  const nBefore = sq.n;
  if (sq.wiped || nBefore <= 0) return { real: 0, nBefore, wiped: sq.wiped, deaths: [] };
  let amount = unit.amount;
  // 1 reduction, 2 contact-only reduction, 3 evade, 4 facility absorb: contribution points (no active modifier in E04).
  const v = amount + sq.lossFrac, real = Math.min(nBefore, Math.floor(v));
  sq.lossFrac = Math.min(v - Math.floor(v), 0.999999);
  sq.n = nBefore - real;
  sq.pool += real;
  bump(sq, unit.cause, 'lost', real);
  const deaths = [];
  // 7 special death (threshold policy, provisional values): heavy, or a large single unit relative to N before.
  if (real > 0 && sq.sp.length && (unit.threat === 'heavy' || real >= Math.max(def.death.minLoss, Math.ceil(def.death.frac * nBefore)))) {
    const latest = sq.sp.reduce((a, b) => (b.order > a.order ? b : a));
    if (rand(rng) < def.death.chance) deaths.push(latest.order);
  }
  if (sq.n <= 0) { sq.n = 0; sq.wiped = true; }
  for (const o of deaths) sq.sp = sq.sp.filter(s => s.order !== o);
  return { real, nBefore, wiped: sq.wiped, deaths };
}
/** Escort: below escortMin troops every special leaves (latest first). Returns leaving orders. */
export function escortCheck(sq, def) {
  if (sq.wiped || !sq.sp.length || sq.n >= def.escortMin) return [];
  const out = sq.sp.map(s => s.order).sort((a, b) => b - a);
  sq.sp = [];
  return out;
}
/** Gain pipeline: cap nMax; ignored once wiped. */
export function applyGain(sq, amount, why, def) {
  if (sq.wiped || !(amount > 0)) return 0;
  const before = sq.n;
  sq.n = Math.min(def.nMax, sq.n + Math.floor(amount));
  sq.peak = Math.max(sq.peak, sq.n);
  bump(sq, why, 'gained', sq.n - before);
  return sq.n - before;
}
/** Port heal: fractional accumulator, returns at most the recovery pool (combat losses), cap nMax; after the
 *  barrier's losses and only when not wiped. An empty pool keeps no accumulator (no banked heal). */
export function applyHeal(sq, amount, def) {
  if (sq.wiped || !(amount > 0)) return 0;
  if (sq.pool <= 0) { sq.healAcc = 0; return 0; }
  const v = amount + sq.healAcc, whole = Math.min(Math.floor(v), sq.pool);
  sq.healAcc = whole < Math.floor(v) ? 0 : v - Math.floor(v);
  const before = sq.n;
  sq.n = Math.min(def.nMax, sq.n + whole);
  sq.pool -= sq.n - before;
  sq.peak = Math.max(sq.peak, sq.n);
  bump(sq, 'heal', 'healed', sq.n - before);
  return sq.n - before;
}
/** Number gate (BF -> BS 'gate' path): applyGateOperation semantics, no reduction/evade/special death. */
export function applyGate(sq, op, value, def) {
  if (sq.wiped) return 0;
  const before = sq.n, after = Math.max(0, applyGateOperation(before, op, value, def.nMax));
  sq.n = Math.floor(after);
  if (sq.n > before) { bump(sq, 'gate', 'gained', sq.n - before); sq.peak = Math.max(sq.peak, sq.n); }
  else if (sq.n < before) bump(sq, 'gate', 'lost', before - sq.n);
  if (sq.n <= 0) { sq.n = 0; sq.wiped = true; }
  return sq.n - before;
}
export function addSpecial(sq, kind) { const order = sq.nextOrder++; sq.sp.push({ kind, lv: 1, order }); return order; }
