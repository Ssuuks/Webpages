// CD-E04/E05-A BS — squad troops N, movement, radius/shape, loss/gain/heal pipelines (CD-E03 §7.1, §6.12-8, §6.15-3).
// Owns `state.squad` only. No HP: a port `amount` of 1 = one soldier. No content-ID branches.
// The loss pipeline is a fixed stage table; each stage reads its typed modifier contributions from `pipe` (built by BR
// from the active mods, in declaration order). Gate arithmetic never passes the combat pipeline (§7.1, DL04).
// pipe: { at(point) -> [{inst, e, v}], use(inst), tick, absorb(unit, k) -> k', onLoss(unit, real, pooled) }.
import { DT } from '../kernel/contracts.js';
import { rand } from '../kernel/rng.js';
import { EDGE, ACCEL, VMAX, TURN, hitHalf, radiusWithCap, SQUAD_DEPTH } from './geometry.js';
import { applyGateOperation } from './gate.js';
import { SQUAD_R_CAP, finiteProduct, recoveryPeak } from './content.js';
import { rowCircles } from './l2/geometry.js';

/** Formation radius with the single engine cap SQUAD_R_CAP = 1.4 (§6.15-3, V1-02). */
export function radiusOf(n) { return radiusWithCap(Math.max(1, n), SQUAD_R_CAP); }
/** S1 squad hit shape: rowCircles(hitHalf(R), 0.55R, 3); a single circle becomes {r}. */
export function shapeOf(R) {
  const c = rowCircles(hitHalf(R), SQUAD_DEPTH * R, 3);
  return c.length === 1 ? { r: c[0].r } : { circles: c };
}
/** 새로 계산한 부대 모양이 지금 엔진에 있는 모양과 같은지 본다. */
export function sameShape(a, entity) {
  if (a.r !== undefined) return entity.circles === null && entity.r === a.r;
  const b = entity.circles;
  return !!b && b.length === a.circles.length && a.circles.every((c, i) => c.x === b[i].x && c.z === b[i].z && c.r === b[i].r);
}
/** 부대의 처음 상태(병력 · 위치 · 손실 기록)를 만든다. */
export function createSquad(def, x = 0, z = 0) {
  // shapeN: the N the current L2 shape was derived from (restore recomputes the shape from it, §10).
  // recoveryByCause is the single outstanding combat-loss ledger. pool is its derived ordinary-heal subtotal.
  // evadeAcc: expected-value carry of large evade units; reviveTick: the tick of the last revive (one per tick).
  return { x, vx: 0, z, n: def.start, peak: def.start, segmentStart: def.start, segmentPeak: def.start, lossFrac: 0, healAcc: 0, evadeAcc: 0, reviveTick: -1, pool: 0, recoveryByCause: {}, shapeN: def.start, sp: [], nextOrder: 1, wiped: false,
    ledger: { lost: 0, gained: 0, healed: 0, byCause: {} } };
}

/** Release brake (m/s²) for the keyboard hold: the pre-AR product's value (B01 moveLateral). */
export const STOP = 100;
/** Seconds of wind a dragged squad stands downwind of the finger: 3 m/s = 1.2 m. Leaning the other way holds the lane. */
export const WIND_LEAN = 0.4;
/** R2 movement: input {dir:-1|0|1, tx?:number}. Forward speed `fwd` (0 in arena). Returns nothing; owns x/vx/z.
 *  tx (finger/mouse drag): follow a retained target with the original B01 gain (12/s) and 16m/s cap.
 *  dir (keyboard hold): accelerate to fixed VMAX (TURN when reversing), brake with STOP on release. */
export function moveSquad(sq, input, fwd, lateral=1, wind=0) {
  if (input && Number.isFinite(input.tx)) {
    // 12/s against a 3 m/s wind left the squad 0.25 m off, so nobody had to lean into it (2026-12-29).
    const tx = Math.max(-EDGE, Math.min(EDGE, input.tx + wind * WIND_LEAN));
    sq.vx = Math.max(-16, Math.min(16, (tx - sq.x) * 12)) * lateral;
    sq.x = Math.max(-EDGE, Math.min(EDGE, sq.x + sq.vx * DT));
    sq.z += fwd * DT;
    return;
  }
  const want = input && (input.dir === 1 || input.dir === -1) ? input.dir : 0;
  if(lateral!==1)sq.vx=Math.max(-VMAX*lateral,Math.min(VMAX*lateral,sq.vx));
  const target = want * VMAX*lateral, a = sq.vx && Math.sign(sq.vx) !== Math.sign(target) && target ? TURN : target ? ACCEL : STOP;
  if (sq.vx < target) sq.vx = Math.min(target, sq.vx + a * DT); else if (sq.vx > target) sq.vx = Math.max(target, sq.vx - a * DT);
  let x = sq.x + sq.vx * DT;
  if (x > EDGE) { x = EDGE; sq.vx = 0; } else if (x < -EDGE) { x = -EDGE; sq.vx = 0; }
  sq.x = x;
  sq.z += fwd * DT;
}

const bump = (sq, cause, field, v) => { const c = sq.ledger.byCause[cause] ??= { lost: 0, gained: 0, healed: 0 }; c[field] += v; sq.ledger[field] += v; };

/** Read the shared outstanding-loss ledger with a consumer-specific cause filter. */
export const recoverable = (sq, exclude = []) => Object.entries(sq.recoveryByCause).reduce((n, [cause, v]) => n + (exclude.includes(cause) ? 0 : v), 0);
function syncPool(sq, def) {
  sq.pool = recoverable(sq, def.pool?.exclude);
  if (!sq.pool) sq.healAcc = 0;
}
/** Deterministic cause order; all consumers debit the same ledger, never another consumer's private copy. */
function spendRecovery(sq, amount, def, exclude = []) {
  let left = amount;
  for (const cause of Object.keys(sq.recoveryByCause).sort()) {
    if (exclude.includes(cause) || left <= 0) continue;
    const v = Math.min(left, sq.recoveryByCause[cause]);
    sq.recoveryByCause[cause] -= v; left -= v;
    if (!sq.recoveryByCause[cause]) delete sq.recoveryByCause[cause];
  }
  syncPool(sq, def);
  return amount - left;
}
/** Evade draws per soldier up to this unit size; larger units use the expected value with a carry (old block rule). */
export const EVADE_DRAWS = 40;
const matches = (e, u) => (!e.causes || e.causes.includes(u.cause)) && (!e.except || !e.except.includes(u.cause)) && (!e.threat || e.threat === u.threat);
const chance = (p, rng) => p >= 1 || (p > 0 && rand(rng) < p);
/** A count-limited instance is checked when its contribution is applied: once its uses reach 0 its remaining
 *  contributions (same stage or later stages, same unit or later units) do not apply (V1-03). */
const live = c => c.inst.uses === null || c.inst.uses > 0;
const markPeak = sq => { sq.peak=Math.max(sq.peak,sq.n);sq.segmentPeak=Math.max(sq.segmentPeak,sq.n); };
/** 새 구간의 시작 병력과 최고 병력을 지금 병력으로 다시 잡는다. */
export function beginRecoverySegment(sq) {sq.segmentStart=sq.n;sq.segmentPeak=sq.n;}
function recoveryBasis(basis,sq,def,pipe){
  switch(basis){
    case 'runStart': return def.start;
    case 'segmentStart': return sq.segmentStart;
    case 'segmentFloor': return pipe.recoveryFloor??sq.segmentStart;
    case 'segmentPeak': return sq.segmentPeak;
    case 'runPeak': return sq.peak;
    case 'current': return sq.n;
    case 'recoverable': return recoverable(sq);
    default: throw new TypeError('Unknown recovery basis');
  }
}
/** No arbitrary formulas: a reference, a bounded ratio, a threshold and one of three amount methods. */
export function recoveryTarget(sq,def,pipe,{e,v}){
  if(sq.n<(e.minTroops??0))return sq.n;
  if(e.threshold){
    const t=recoveryBasis(e.threshold.basis,sq,def,pipe)*e.threshold.ratio;
    if(e.threshold.comparison==='lt'?sq.n>=t:sq.n>t)return sq.n;
  } else if(sq.n>(e.below??0))return sq.n;
  const method=e.method??'target',ref=e.basis?recoveryBasis(e.basis,sq,def,pipe):null;
  const amount=e.basis?Math.round((method==='deficit'?Math.max(0,ref-sq.n):ref)*v):v;
  const target=method==='target'?amount:sq.n+amount;
  return Math.max(sq.n,Math.min(def.nMax,target,e.allowReinforcement===false?sq.n+recoverable(sq):def.nMax));
}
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
export function applyLossUnit(sq, unit, def, rng, pipe, initialLossMul = 1) {
  const nBefore = sq.n;
  if (sq.wiped || nBefore <= 0) return { real: 0, k: 0, nBefore, wiped: sq.wiped, revived: 0, deaths: [] };
  const ok = c => matches(c.e, unit);
  const r = initialLossMul * residual(pipe.at('loss.reduce'), ok) * (unit.contact ? residual(pipe.at('loss.contact'), ok) : 1);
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
  if (real > 0) Object.defineProperty(sq.recoveryByCause, unit.cause, { value: (Object.hasOwn(sq.recoveryByCause, unit.cause) ? sq.recoveryByCause[unit.cause] : 0) + real, writable: true, enumerable: true, configurable: true });
  syncPool(sq, def);
  bump(sq, unit.cause, 'lost', real);
  if (real > 0) pipe.onLoss(unit, real, pooled);
  let revived = 0;
  if (real > 0 && sq.reviveTick !== pipe.tick) for (const c of pipe.at('loss.revive')) {
    if (!live(c)) continue;
    const to = recoveryTarget(sq,def,pipe,c);
    if (to <= sq.n) continue;
    // A revive consumes outstanding losses first; any excess is reinforcement, not a second return.
    revived = to - sq.n; sq.n = to; markPeak(sq);
    const returned = spendRecovery(sq, revived, def);
    if (returned) bump(sq, 'revive', 'healed', returned);
    if (revived > returned) bump(sq, 'revive', 'gained', revived - returned);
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
/** Return outstanding losses with the consumer's own exclusion filter; never apply reinforcement modifiers. */
export function restoreLosses(sq, amount, why, def, exclude = []) {
  if (sq.wiped || !(amount > 0)) return 0;
  const n = spendRecovery(sq, Math.min(Math.floor(amount), def.nMax - sq.n), def, exclude);
  sq.n += n; markPeak(sq);
  if (n) bump(sq, why, 'healed', n);
  return n;
}
/** Gain pipeline (reinforcement, never the loss ledger): gain.mul contributions, cap nMax; ignored once wiped. */
/** Read-only: the troops a grant of `amount` would add now (gain modifiers and the cap included). */
export function gainAmount(sq, amount, why, def, pipe) {
  if (sq.wiped || !(amount > 0)) return 0;
  const x = finiteProduct([amount, ...(pipe?.at('gain.mul') ?? []).filter(c => !c.e.causes || c.e.causes.includes(why)).map(c => c.v)]);
  return Math.max(0, Math.min(def.nMax - sq.n, Math.floor(x)));
}
/** 부대에 병력을 더하고 실제로 늘어난 수를 돌려준다. */
export function applyGain(sq, amount, why, def, pipe) {
  if (sq.wiped || !(amount > 0)) return 0;
  const before = sq.n;
  sq.n += gainAmount(sq, amount, why, def, pipe);
  markPeak(sq);
  bump(sq, why, 'gained', sq.n - before);
  return sq.n - before;
}
const healAmount = (amount, pipe) => finiteProduct([amount, ...(pipe?.at('heal.mul') ?? []).map(c => c.v)]);
const periodicRate = (sq, pipe) => { let rate = 0; for (const c of pipe.at('heal.periodic')) rate += c.e?.of === 'segmentPeak' ? c.v * recoveryPeak(sq.segmentPeak) : c.e?.of === 'lost' ? c.v * sq.pool : c.v; return rate; };
/** Read-only effective periodic recovery capacity per second. Never calls applyHeal. */
export function periodicHealRate(sq, def, pipe) {
  return sq.wiped || sq.pool <= 0 || sq.n >= def.nMax ? 0 : healAmount(periodicRate(sq, pipe), pipe);
}
/** Port heal: fractional accumulator, returns at most the recovery pool (combat losses), cap nMax; after the
 *  barrier's losses and only when not wiped. An empty pool keeps no accumulator (no banked heal). */
export function applyHeal(sq, amount, def, pipe) {
  amount = healAmount(amount, pipe);
  if (sq.wiped || !(amount > 0)) return 0;
  if (sq.pool <= 0) { sq.healAcc = 0; return 0; }
  const v = amount + sq.healAcc, whole = Math.min(Math.floor(v), sq.pool);
  sq.healAcc = whole < Math.floor(v) ? 0 : v - Math.floor(v);
  return restoreLosses(sq, whole, 'heal', def, def.pool?.exclude);
}
/** R5 periodic recovery (heal.periodic, soldiers per second): the same pool/accumulator as port heal. */
export function periodicHeal(sq, def, pipe, dt) {
  const rate = periodicRate(sq, pipe);
  return rate > 0 ? applyHeal(sq, rate * dt, def, pipe) : 0;
}
/** Number gate (BF -> BS 'gate' path): applyGateOperation semantics, no reduction/evade/special death/pool. Its own
 *  gate.reduce contributions compose their residuals (product of 1 - v) and cut a gate loss once, in whole soldiers
 *  (kept loss = ceil(loss x residual); no carry: gate arithmetic stays integer); gains are untouched. */
export function gateNumberAfter(sq, op, value, def, pipe) {
  const before = sq.n;
  if (sq.wiped) return before;
  let after = Math.floor(Math.max(0, applyGateOperation(before, op, value, def.nMax)));
  if (after < before) { const r = residual(pipe?.at('gate.reduce') ?? [], () => true); after = before - Math.max(0, Math.ceil((before - after) * r - 1e-9)); }
  return after;
}
/** Both the actual gate award and its read-only preview round the share of the realized gain once. */
export const gateBonusAmount = (g, before, after) => g.bonus + Math.ceil(Math.max(0, after - before) * g.share - 1e-9);
/** Current-state prediction, not a simulation of intervening ticks or new gate shots. */
export function previewGateTroops(sq, g, def, pipe, specialAfter=sq.n) {
  if (sq.wiped) return sq.n;
  const after = g.special !== undefined ? specialAfter : gateNumberAfter(sq, g.op, g.value, def, pipe);
  return after + gainAmount({n:after,wiped:after<=0}, gateBonusAmount(g,sq.n,after), 'rally',def,pipe);
}
export function applyGate(sq, op, value, def, pipe) {
  if (sq.wiped) return 0;
  const before = sq.n;
  sq.n = gateNumberAfter(sq, op, value, def, pipe);
  if (sq.n > before) { bump(sq, 'gate', 'gained', sq.n - before); markPeak(sq); }
  else if (sq.n < before) bump(sq, 'gate', 'lost', before - sq.n);
  if (sq.n <= 0) { sq.n = 0; sq.wiped = true; }
  return sq.n - before;
}
// G02 population stays in the liberated village; not a combat loss or a healable injury.
export function retireTroops(sq,n){sq.n-=n;bump(sq,'settled','lost',n);}
/** 특수병 한 명을 레벨 1로 더하고 그 순번을 돌려준다. */
export function addSpecial(sq, kind) { const order = sq.nextOrder++; sq.sp.push({ kind, lv: 1, order }); return order; }
