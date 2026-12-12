// CD-E04/E05-A BS — squad troops N, movement, radius/shape, loss/gain/heal pipelines (CD-E03 §7.1, §6.12-8, §6.15-3).
// Owns `state.squad` only. No HP: a port `amount` of 1 = one soldier. No content-ID branches.
// The loss pipeline is a fixed stage table; each stage reads its typed modifier contributions from `pipe` (built by BR
// from the active mods, in declaration order). Gate arithmetic never passes the combat pipeline (§7.1, DL04).
// pipe: { at(point) -> [{inst, e, v}], use(inst), tick, absorb(unit, k) -> k', onLoss(unit, real, pooled) }.
import { DT } from '../kernel/contracts.js';
import { rand } from '../kernel/rng.js';
import { EDGE, ACCEL, VMAX, TURN, hitHalf, radiusWithCap, SQUAD_DEPTH } from './geometry.js';
import { applyGateOperation } from './gate.js';
import { SQUAD_R_CAP, finiteProduct } from './content.js';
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
  // evadeAcc: expected-value carry of large evade units; reviveTick: the tick of the last revive (one per tick).
  return { x, vx: 0, z, n: def.start, peak: def.start, lossFrac: 0, healAcc: 0, evadeAcc: 0, reviveTick: -1, pool: 0, shapeN: def.start, sp: [], nextOrder: 1, wiped: false,
    ledger: { lost: 0, gained: 0, healed: 0, byCause: {} } };
}

/** R2 movement: input {dir:-1|0|1, tx?:number}. Forward speed `fwd` (0 in arena). Returns nothing; owns x/vx/z. */
export function moveSquad(sq, input, fwd, vmul = 1) {
  let want = 0;
  if (input && Number.isFinite(input.tx)) { const d = input.tx - sq.x; want = Math.abs(d) < 0.05 ? 0 : Math.sign(d); }
  else if (input && (input.dir === 1 || input.dir === -1)) want = input.dir;
  const target = want * VMAX * vmul, a = sq.vx && Math.sign(sq.vx) !== Math.sign(target) && target ? TURN : ACCEL;
  if (sq.vx < target) sq.vx = Math.min(target, sq.vx + a * DT); else if (sq.vx > target) sq.vx = Math.max(target, sq.vx - a * DT);
  let x = sq.x + sq.vx * DT;
  if (input && Number.isFinite(input.tx) && Math.sign(input.tx - x) !== Math.sign(input.tx - sq.x)) { x = input.tx; sq.vx = 0; }
  if (x > EDGE) { x = EDGE; sq.vx = 0; } else if (x < -EDGE) { x = -EDGE; sq.vx = 0; }
  sq.x = x;
  sq.z += fwd * DT;
}

const bump = (sq, cause, field, v) => { const c = sq.ledger.byCause[cause] ??= { lost: 0, gained: 0, healed: 0 }; c[field] += v; sq.ledger[field] += v; };

/** Evade draws per soldier up to this unit size; larger units use the expected value with a carry (old block rule). */
export const EVADE_DRAWS = 40;
const matches = (e, u) => (!e.causes || e.causes.includes(u.cause)) && (!e.except || !e.except.includes(u.cause)) && (!e.threat || e.threat === u.threat);
const chance = (p, rng) => p >= 1 || (p > 0 && rand(rng) < p);
/** A count-limited instance is checked when its contribution is applied: once its uses reach 0 its remaining
 *  contributions (same stage or later stages, same unit or later units) do not apply (V1-03). */
const live = c => c.inst.uses === null || c.inst.uses > 0;
/** Residual product of the matching reductions of one point (each source's residual multiplies, §7.6 A1). */
export function residual(list, ok) { let r = 1; for (const c of list) if (live(c) && ok(c)) r *= 1 - c.v; return r; }
function evade(sq, k, p, rng) {
  if (p <= 0) return 0;
  if (p >= 1) return k;
  if (k > EVADE_DRAWS) { const v = k * p + sq.evadeAcc, b = Math.floor(v); sq.evadeAcc = Math.min(v - b, 0.999999); return Math.min(k, b); }
  let b = 0;
  for (let i = 0; i < k; i++) if (rand(rng) < p) b++;
  return b;
}
/** Loss pipeline for ONE loss unit (§7.1), stages in fixed order:
 *  1 reduction and 2 contact-only reduction compose their residual ratios (product of 1 - v) and the loss is made whole
 *  ONCE: a = amount x residual + lossFrac, k = floor(a), lossFrac = a - k (the previous carry is not reduced again);
 *  3 evade (squad RNG per soldier, expected value above EVADE_DRAWS); 4 facility absorb (BD); 5 real loss -> recovery
 *  pool (eligible causes) -> facility ledger (BD); 6 revive (one per tick); 7 special death (guard first, threshold).
 *  unit {amount, cause, threat, role, unitKey, contact}; def = bsquad. Returns {real, k, nBefore, wiped, revived, deaths}. */
export function applyLossUnit(sq, unit, def, rng, pipe) {
  const nBefore = sq.n;
  if (sq.wiped || nBefore <= 0) return { real: 0, k: 0, nBefore, wiped: sq.wiped, revived: 0, deaths: [] };
  const ok = c => matches(c.e, unit);
  const r = residual(pipe.at('loss.reduce'), ok) * (unit.contact ? residual(pipe.at('loss.contact'), ok) : 1);
  const a = unit.amount * r + sq.lossFrac;
  let k = Math.floor(a + 1e-9);
  sq.lossFrac = Math.min(Math.max(0, a - k), 0.999999);
  // Evade: each source is an independent draw on what is left. A draw fires when k > 0 and its probability is > 0 (a 0%
  // contribution never fires and spends no use); a fired count-limited draw spends one use whatever it rolled.
  for (const c of pipe.at('loss.evade')) {
    if (k <= 0 || !(c.v > 0) || !live(c) || !ok(c)) continue;
    k -= evade(sq, k, c.v, rng);
    if (c.inst.uses !== null) pipe.use(c.inst);
  }
  if (k > 0) k = Math.max(0, Math.min(k, pipe.absorb(unit, k)));
  const real = Math.min(nBefore, k);
  sq.n = nBefore - real;
  const pooled = real > 0 && !(def.pool?.exclude ?? []).includes(unit.cause) ? real : 0;
  sq.pool += pooled;
  bump(sq, unit.cause, 'lost', real);
  if (real > 0) pipe.onLoss(unit, real, pooled);
  let revived = 0;
  if (real > 0 && sq.reviveTick !== pipe.tick) for (const c of pipe.at('loss.revive')) {
    if (!live(c) || sq.n > (c.e.below ?? 0)) continue;
    const to = Math.min(def.nMax, c.v);
    if (to <= sq.n) continue;
    // A revive returns lost soldiers: it is recovery (ledger healed) and spends the pool it overlaps (no double return).
    revived = to - sq.n; sq.n = to; sq.pool -= Math.min(sq.pool, revived); sq.peak = Math.max(sq.peak, sq.n);
    bump(sq, 'revive', 'healed', revived);
    sq.reviveTick = pipe.tick;
    if (c.inst.uses !== null) pipe.use(c.inst);
    break;
  }
  const deaths = [];
  // 7 special death (threshold policy, provisional values): heavy, or a large single unit relative to N before.
  if (real > 0 && sq.sp.length && (unit.threat === 'heavy' || real >= Math.max(def.death.minLoss, Math.ceil(def.death.frac * nBefore)))) {
    const latest = sq.sp.reduce((a, b) => (b.order > a.order ? b : a));
    let kept = false;
    for (const c of pipe.at('death.guard')) {
      if (!live(c) || !ok(c)) continue;
      if (chance(c.v, rng)) { kept = true; if (c.inst.uses !== null) pipe.use(c.inst); break; }
    }
    if (!kept && rand(rng) < def.death.chance) deaths.push(latest.order);
  }
  if (sq.n <= 0) { sq.n = 0; sq.wiped = true; }
  for (const o of deaths) sq.sp = sq.sp.filter(s => s.order !== o);
  return { real, k, nBefore, wiped: sq.wiped, revived, deaths };
}
/** Escort: below escortMin troops every special leaves (latest first). Returns leaving orders. */
export function escortCheck(sq, def) {
  if (sq.wiped || !sq.sp.length || sq.n >= def.escortMin) return [];
  const out = sq.sp.map(s => s.order).sort((a, b) => b - a);
  sq.sp = [];
  return out;
}
/** Gain pipeline (reinforcement, never the pool): gain.mul contributions, cap nMax; ignored once wiped.
 *  field 'healed' (E05-C facility restore): the same writer returns lost soldiers, without gain.mul (a return is not a
 *  reinforcement), and books them as healed under `why`. */
export function applyGain(sq, amount, why, def, pipe, field = 'gained') {
  if (sq.wiped || !(amount > 0)) return 0;
  const x = field === 'healed' ? amount : finiteProduct([amount, ...(pipe?.at('gain.mul') ?? []).filter(c => !c.e.causes || c.e.causes.includes(why)).map(c => c.v)]);
  const before = sq.n;
  sq.n = Math.min(def.nMax, sq.n + Math.floor(x));
  sq.peak = Math.max(sq.peak, sq.n);
  bump(sq, why, field, sq.n - before);
  return sq.n - before;
}
/** Port heal: fractional accumulator, returns at most the recovery pool (combat losses), cap nMax; after the
 *  barrier's losses and only when not wiped. An empty pool keeps no accumulator (no banked heal). */
export function applyHeal(sq, amount, def, pipe) {
  amount = finiteProduct([amount, ...(pipe?.at('heal.mul') ?? []).map(c => c.v)]);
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
/** R5 periodic recovery (heal.periodic, soldiers per second): the same pool/accumulator as port heal. */
export function periodicHeal(sq, def, pipe, dt) {
  let rate = 0;
  for (const c of pipe.at('heal.periodic')) rate += c.v;
  return rate > 0 ? applyHeal(sq, rate * dt, def, pipe) : 0;
}
/** Number gate (BF -> BS 'gate' path): applyGateOperation semantics, no reduction/evade/special death/pool. Its own
 *  gate.reduce contributions compose their residuals (product of 1 - v) and cut a gate loss once, in whole soldiers
 *  (kept loss = ceil(loss x residual); no carry: gate arithmetic stays integer); gains are untouched. */
export function applyGate(sq, op, value, def, pipe) {
  if (sq.wiped) return 0;
  const before = sq.n;
  let after = Math.floor(Math.max(0, applyGateOperation(before, op, value, def.nMax)));
  if (after < before) { const r = residual(pipe?.at('gate.reduce') ?? [], () => true); after = before - Math.max(0, Math.ceil((before - after) * r - 1e-9)); }
  sq.n = after;
  if (sq.n > before) { bump(sq, 'gate', 'gained', sq.n - before); sq.peak = Math.max(sq.peak, sq.n); }
  else if (sq.n < before) bump(sq, 'gate', 'lost', before - sq.n);
  if (sq.n <= 0) { sq.n = 0; sq.wiped = true; }
  return sq.n - before;
}
export function addSpecial(sq, kind) { const order = sq.nextOrder++; sq.sp.push({ kind, lv: 1, order }); return order; }
