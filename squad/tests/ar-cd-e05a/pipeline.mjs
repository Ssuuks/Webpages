// CD-E05-A BS pipeline tests (pure functions, fake contribution pipe): loss stages 1~7, gate separation, recovery pool,
// periodic recovery, reinforcement, conditional revive. Fixture values only (not balance).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { keyedRng } from '../../assets/kernel/rng.js';
import { createSquad, applyLossUnit, applyGate, applyHeal, applyGain, periodicHeal, addSpecial, EVADE_DRAWS, restoreLosses, recoverable } from '../../assets/battle/squad.js';
import { finiteProduct } from '../../assets/battle/content.js';

const DEF = { start: 10, nMax: 300, death: { minLoss: 3, frac: 0.2, chance: 1 }, escortMin: 0 };
/** Fake BR pipe: mods = [{kind, v, uses?, g?, ...filters}] in declaration order; entries with the same g are effects
 *  of ONE instance (one shared use count). */
function pipeOf(mods = [], o = {}) {
  const shared = {};
  const instOf = m => (m.g === undefined ? { uses: m.uses ?? null, kind: m.kind } : (shared[m.g] ??= { uses: m.uses ?? null, kind: m.g }));
  const insts = mods.map(m => ({ inst: instOf(m), e: m, v: m.v }));
  const used = [], losses = [];
  return { used, losses, tick: o.tick ?? 1,
    at: point => insts.filter(c => c.e.kind === point && (c.inst.uses === null || c.inst.uses > 0)),
    use: inst => { inst.uses--; used.push(inst.kind); },
    absorb: o.absorb ?? ((u, k) => k), onLoss: (u, real, pooled) => losses.push({ real, pooled }) };
}
const squad = (n = 10, def = DEF) => ({ ...createSquad({ ...def, start: n }), shapeN: n });
const unit = (amount, o = {}) => ({ amount, cause: o.cause ?? 'contact', threat: o.threat ?? 'normal', role: 'x', unitKey: 'h:1', contact: o.contact ?? false });
const rng = (s = 1) => keyedRng(s, 'test');

test('E05A-L1 stage 1/2: reductions compose their residuals (product of 1 - v) and the loss is made whole once with the carry; contact-only; cause/threat filters', () => {
  const p = pipeOf([{ kind: 'loss.reduce', v: 0.5 }, { kind: 'loss.reduce', v: 0.5, causes: ['volley'] }, { kind: 'loss.contact', v: 0.5 }]);
  let sq = squad(50);
  assert.equal(applyLossUnit(sq, unit(4, { contact: true }), DEF, rng(), p).real, 1, '4 x 0.5 x 0.5 = 1 (volley-only reduce skipped)');
  assert.equal(applyLossUnit(sq, unit(4), DEF, rng(), p).real, 2, 'non-contact unit: contact reduction skipped');
  assert.equal(applyLossUnit(sq, unit(4, { cause: 'volley' }), DEF, rng(), p).real, 1, 'cause filter matches');
  sq = squad(50);
  for (let i = 0; i < 4; i++) applyLossUnit(sq, unit(1), DEF, rng(), p); // 0.5 each
  assert.equal(sq.n, 48, 'fractions carry in lossFrac (no per-unit rounding loss)');
  const two = pipeOf([{ kind: 'loss.reduce', v: 0.5 }, { kind: 'loss.reduce', v: 0.5 }]);
  sq = squad(50);
  assert.equal(applyLossUnit(sq, unit(3), DEF, rng(), two).real, 0, '3 x 0.5 x 0.5 = 0.75: one floor after composition');
  assert.equal(sq.lossFrac, 0.75);
  // V1-02 counterexample: 2 soldiers, 20% then 50% -> 0.8 -> 0 lost, carry 0.8; the reverse order gives the same.
  for (const order of [[0.2, 0.5], [0.5, 0.2]]) {
    sq = squad(50);
    const pr = pipeOf(order.map(v => ({ kind: 'loss.reduce', v })));
    assert.equal(applyLossUnit(sq, unit(2), DEF, rng(), pr).real, 0, 'order ' + order);
    assert.ok(Math.abs(sq.lossFrac - 0.8) < 1e-9);
    assert.equal(applyLossUnit(sq, unit(2), DEF, rng(), pr).real, 1, '0.8 + 0.8 = 1.6 -> 1, carry 0.6');
    assert.ok(Math.abs(sq.lossFrac - 0.6) < 1e-9);
  }
  // The carry is not reduced again: carry 0.75 + 1 x 0.5 = 1.25 -> 1.
  sq = squad(50); sq.lossFrac = 0.75;
  assert.equal(applyLossUnit(sq, unit(1), DEF, rng(), pipeOf([{ kind: 'loss.reduce', v: 0.5 }])).real, 1);
  assert.ok(Math.abs(sq.lossFrac - 0.25) < 1e-9);
  // 0% and 100% edges; a fully reduced unit leaves the carry as it was.
  sq = squad(50);
  assert.equal(applyLossUnit(sq, unit(5), DEF, rng(), pipeOf([{ kind: 'loss.reduce', v: 0 }])).real, 5);
  sq.lossFrac = 0.5;
  assert.equal(applyLossUnit(sq, unit(5), DEF, rng(), pipeOf([{ kind: 'loss.reduce', v: 1 }, { kind: 'loss.reduce', v: 0.3 }])).real, 0);
  assert.equal(sq.lossFrac, 0.5);
  // Fractional inputs accumulate exactly as whole soldiers.
  sq = squad(50);
  for (let i = 0; i < 10; i++) applyLossUnit(sq, unit(0.3), DEF, rng(), pipeOf([{ kind: 'loss.contact', v: 0.5 }]));
  assert.equal(sq.n, 47, 'non-contact 10 x 0.3 = 3 (contact reduction skipped)');
  const ex = pipeOf([{ kind: 'loss.reduce', v: 1, except: ['boss'] }, { kind: 'loss.reduce', v: 1, threat: 'heavy' }]);
  sq = squad(50);
  assert.equal(applyLossUnit(sq, unit(3), DEF, rng(), ex).real, 0);
  assert.equal(applyLossUnit(sq, unit(3, { cause: 'boss' }), DEF, rng(), ex).real, 3, 'except excludes; normal threat skips the heavy-only stage');
  assert.equal(applyLossUnit(sq, unit(3, { cause: 'boss', threat: 'heavy' }), DEF, rng(), ex).real, 0);
});

test('E05A-L2 stage 3 evade: per-soldier draws up to EVADE_DRAWS (deterministic RNG), expected value with carry above; p 0/1 edges; uses only on a real trigger', () => {
  const p = () => pipeOf([{ kind: 'loss.evade', v: 0.5 }]);
  const a = squad(200), b = squad(200);
  const ra = rng(3), rb = rng(3);
  for (let i = 0; i < 20; i++) { applyLossUnit(a, unit(5), DEF, ra, p()); applyLossUnit(b, unit(5), DEF, rb, p()); }
  assert.equal(a.n, b.n, 'same seed, same draws');
  assert.ok(a.n > 100 && a.n < 200, 'some but not all soldiers evade: ' + a.n);
  const big = squad(300), r = rng(4), before = { ...r };
  const k = EVADE_DRAWS + 1; // 41 -> expected value path, no RNG draw
  applyLossUnit(big, unit(k), DEF, r, p());
  assert.equal(big.n, 300 - (k - Math.floor(k * 0.5)), 'blocked = floor(41 x 0.5) = 20');
  assert.ok(Math.abs(big.evadeAcc - 0.5) < 1e-9, 'carry 0.5 kept');
  assert.deepEqual(r, before, 'expected-value path draws nothing');
  applyLossUnit(big, unit(k), DEF, r, p());
  assert.equal(big.n, 300 - 21 - 20, 'carry completes the second unit: 41 x 0.5 + 0.5 = 21 blocked');
  const all = squad(10), none = squad(10);
  assert.equal(applyLossUnit(all, unit(5), DEF, rng(), pipeOf([{ kind: 'loss.evade', v: 1 }])).real, 0);
  assert.equal(applyLossUnit(none, unit(5), DEF, rng(), pipeOf([{ kind: 'loss.evade', v: 0 }])).real, 5);
  const lim = pipeOf([{ kind: 'loss.evade', v: 1, uses: 2 }]), sq = squad(20);
  applyLossUnit(sq, unit(0.4), DEF, rng(), lim); // k = 0: no trigger, no use
  assert.equal(lim.used.length, 0);
  for (let i = 0; i < 3; i++) applyLossUnit(sq, unit(2), DEF, rng(), lim);
  assert.equal(lim.used.length, 2); assert.equal(sq.n, 18, 'two uses block two units; the third lands');
});

test('E05A-L6 count-limited instances: checked when applied, so a spent instance never fires again (same stage, later stage, later unit); 0% never fires; sources independent', () => {
  // One instance (uses 1) with two evade effects: the first fires and spends it, the second is skipped.
  let p = pipeOf([{ kind: 'loss.evade', v: 1, uses: 1, g: 'a' }, { kind: 'loss.evade', v: 1, uses: 1, g: 'a' }]), sq = squad(20);
  assert.equal(applyLossUnit(sq, unit(4), DEF, rng(), p).real, 0, 'first effect blocks all');
  assert.deepEqual(p.used, ['a']);
  p = pipeOf([{ kind: 'loss.evade', v: 0.5, uses: 1, g: 'a' }, { kind: 'loss.evade', v: 1, uses: 1, g: 'a' }]); sq = squad(300);
  const r = applyLossUnit(sq, unit(100), DEF, rng(), p);
  assert.equal(r.real, 50, 'the spent instance does not run its second evade (expected value 50 left)'); assert.equal(p.used.length, 1);
  // Same instance across stages: evade spends it, its revive no longer fires.
  p = pipeOf([{ kind: 'loss.evade', v: 0.5, uses: 1, g: 'b' }, { kind: 'loss.revive', v: 9, uses: 1, g: 'b' }]); sq = squad(2);
  applyLossUnit(sq, unit(2), DEF, rng(1), p);
  assert.equal(p.used.length, 1); assert.ok(sq.n < 9, 'no revive from a spent instance');
  // 0% contribution: never fires, never spends.
  p = pipeOf([{ kind: 'loss.evade', v: 0, uses: 1 }, { kind: 'death.guard', v: 0, uses: 1 }]); sq = squad(20); addSpecial(sq, 'a');
  applyLossUnit(sq, unit(5), DEF, rng(), p); assert.deepEqual(p.used, [], '0% evade and a failed guard spend nothing');
  // Two sources of the same effect are independent: each spends its own use.
  p = pipeOf([{ kind: 'loss.evade', v: 1, uses: 1, g: 'x' }, { kind: 'loss.evade', v: 1, uses: 1, g: 'y' }]); sq = squad(20);
  applyLossUnit(sq, unit(3), DEF, rng(), p); applyLossUnit(sq, unit(3), DEF, rng(), p); applyLossUnit(sq, unit(3), DEF, rng(), p);
  assert.deepEqual(p.used, ['x', 'y']); assert.equal(sq.n, 17, 'two protected units, the third lands');
  // A revive value is a whole number of soldiers: N stays an integer.
  sq = squad(3); applyLossUnit(sq, unit(3), DEF, rng(), pipeOf([{ kind: 'loss.revive', v: 4 }]));
  assert.ok(Number.isInteger(sq.n) && Number.isInteger(sq.pool) && Number.isInteger(sq.ledger.healed));
});

test('E05A-L3 stage 4/5: facility absorb link before real loss; pool takes eligible causes only; onLoss gets (real, pooled); real loss capped by N', () => {
  const p = pipeOf([], { absorb: (u, k) => k - 2 });
  const sq = squad(10);
  assert.equal(applyLossUnit(sq, unit(5), DEF, rng(), p).real, 3, 'absorb removes 2 soldiers');
  assert.equal(sq.pool, 3); assert.deepEqual(p.losses, [{ real: 3, pooled: 3 }]);
  const ex = { ...DEF, pool: { exclude: ['boss'] } }, sq2 = squad(10, ex), p2 = pipeOf();
  applyLossUnit(sq2, unit(4, { cause: 'boss' }), ex, rng(), p2);
  assert.equal(sq2.pool, 0, 'excluded cause never enters the recovery pool'); assert.deepEqual(p2.losses, [{ real: 4, pooled: 0 }]);
  const sq3 = squad(3), r3 = applyLossUnit(sq3, unit(50), DEF, rng(), pipeOf());
  assert.equal(r3.real, 3); assert.equal(sq3.pool, 3); assert.equal(sq3.wiped, true, 'loss beyond N: real = N, wipe');
});

test('E05A-L4 stage 6 conditional revive: before the wipe, once per tick, uses, below threshold; spends the overlapping pool (no double recovery)', () => {
  const mods = () => [{ kind: 'loss.revive', v: 6, uses: 1 }];
  let p = pipeOf(mods()), sq = squad(5);
  const r = applyLossUnit(sq, unit(5), DEF, rng(), p);
  assert.equal(r.revived, 6); assert.equal(sq.n, 6); assert.equal(sq.wiped, false, 'revive runs before the wipe check');
  assert.equal(sq.pool, 0, 'pool 5 spent by the revive'); assert.equal(sq.ledger.healed, 5); assert.equal(sq.ledger.gained, 1); assert.deepEqual(p.used, ['loss.revive']);
  assert.equal(applyHeal(sq, 10, DEF), 0, 'nothing left to heal back: no double recovery');
  // Same tick: a second wipe does not revive again (one per tick) even with uses left.
  p = pipeOf([{ kind: 'loss.revive', v: 6 }]); sq = squad(5);
  applyLossUnit(sq, unit(5), DEF, rng(), p); applyLossUnit(sq, unit(6), DEF, rng(), p);
  assert.equal(sq.wiped, true, 'second unit in the same tick wipes');
  // Uses exhausted -> wipe; below threshold triggers before N reaches 0.
  p = pipeOf([{ kind: 'loss.revive', v: 6, uses: 1 }], { tick: 1 }); sq = squad(5);
  applyLossUnit(sq, unit(5), DEF, rng(), p);
  const p2 = { ...p, tick: 2 }; applyLossUnit(sq, unit(6), DEF, rng(), p2);
  assert.equal(sq.wiped, true, 'count-limited revive is spent');
  sq = squad(10); const pb = pipeOf([{ kind: 'loss.revive', v: 8, below: 3 }]);
  applyLossUnit(sq, unit(6), DEF, rng(), pb); assert.equal(sq.n, 4, 'N 4 > below 3: no revive');
  applyLossUnit(sq, unit(1), DEF, rng(), { ...pb, tick: 2 }); assert.equal(sq.n, 8, 'N 3 <= below 3: revive to 8');
  const cap = { ...DEF, nMax: 7 }; sq = squad(5, cap);
  applyLossUnit(sq, unit(5), cap, rng(), pipeOf([{ kind: 'loss.revive', v: 50 }])); assert.equal(sq.n, 7, 'revive capped by nMax');
});

test('E05A-L5 stage 7 special death after recovery: heavy/large unit kills the latest special; guard first (uses); wipe without revive also drops specials', () => {
  let sq = squad(20); addSpecial(sq, 'a'); addSpecial(sq, 'b');
  let r = applyLossUnit(sq, unit(1, { threat: 'heavy' }), DEF, rng(), pipeOf());
  assert.deepEqual(r.deaths, [2]); assert.deepEqual(sq.sp.map(s => s.kind), ['a']);
  r = applyLossUnit(sq, unit(1), DEF, rng(), pipeOf()); assert.deepEqual(r.deaths, [], 'small normal unit: no death');
  const g = pipeOf([{ kind: 'death.guard', v: 1, uses: 1 }]);
  r = applyLossUnit(sq, unit(5), DEF, rng(), g); assert.deepEqual(r.deaths, [], 'guard keeps the special'); assert.deepEqual(g.used, ['death.guard']);
  r = applyLossUnit(sq, unit(5), DEF, rng(), g); assert.deepEqual(r.deaths, [1], 'guard spent -> special dies');
  const gb = pipeOf([{ kind: 'death.guard', v: 1, causes: ['volley'] }]); sq = squad(20); addSpecial(sq, 'a');
  assert.deepEqual(applyLossUnit(sq, unit(5), DEF, rng(), gb).deaths, [1], 'guard filtered by cause');
  sq = squad(3); addSpecial(sq, 'a');
  r = applyLossUnit(sq, unit(3), DEF, rng(), pipeOf());
  assert.equal(r.wiped, true); assert.equal(sq.sp.length, 0);
  sq = squad(3); addSpecial(sq, 'a');
  r = applyLossUnit(sq, unit(3, { threat: 'heavy' }), DEF, rng(), pipeOf([{ kind: 'loss.revive', v: 4 }]));
  assert.equal(r.revived, 4); assert.deepEqual(r.deaths, [1], 'revive restores troops, not the special (order: revive -> death)');
});

test('E05A-G1 gate arithmetic is separate: no reduction/evade/pool/special death; gate.reduce cuts only gate losses; gains untouched', () => {
  const p = pipeOf([{ kind: 'loss.reduce', v: 1 }, { kind: 'loss.evade', v: 1 }]);
  let sq = squad(20); addSpecial(sq, 'a');
  assert.equal(applyGate(sq, 'add', -10, DEF, p), -10, 'combat reductions never touch a gate');
  assert.equal(sq.pool, 0); assert.equal(sq.sp.length, 1); assert.equal(sq.lossFrac, 0);
  const gr = pipeOf([{ kind: 'gate.reduce', v: 0.5 }]);
  sq = squad(20);
  assert.equal(applyGate(sq, 'add', -9, DEF, gr), -5, '9 - floor(9 x 0.5) = 5');
  assert.equal(applyGate(sq, 'div', 3, DEF, gr), -5, '15 -> ceil(15/3)=5: loss 10 cut to 5');
  assert.equal(applyGate(sq, 'mul', 2, DEF, gr), 10, 'gain gate unchanged');
  assert.equal(applyLossUnit(sq, unit(4), DEF, rng(), gr).real, 4, 'gate.reduce never touches combat loss');
  sq = squad(4); assert.equal(applyGate(sq, 'add', -10, DEF, gr), -2, 'gate loss 4 cut by floor(4 x 0.5)');
  // Several gate reductions compose their residuals once (whole soldiers, no carry): 9 x 0.5 x 0.5 = 2.25 -> 3 kept.
  const gr2 = pipeOf([{ kind: 'gate.reduce', v: 0.5 }, { kind: 'gate.reduce', v: 0.5 }]);
  sq = squad(20); assert.equal(applyGate(sq, 'add', -9, DEF, gr2), -3); assert.equal(sq.lossFrac, 0);
  sq = squad(20); assert.equal(applyGate(sq, 'add', -9, DEF, pipeOf([{ kind: 'gate.reduce', v: 1 }])), 0, '100% gate reduction');
  sq = squad(4); assert.equal(applyGate(sq, 'add', -10, DEF, pipeOf()), -4); assert.equal(sq.wiped, true, 'gate wipe without reduction');
});

test('E05A-H1 recovery (pool) vs reinforcement (gain): heal.mul, periodic recovery from the pool only, gain.mul with cause filter never fills the pool', () => {
  let sq = squad(20); applyLossUnit(sq, unit(6), DEF, rng(), pipeOf());
  assert.equal(sq.pool, 6);
  assert.equal(applyHeal(sq, 2, DEF, pipeOf([{ kind: 'heal.mul', v: 2 }])), 4, 'heal.mul doubles the return');
  assert.equal(applyHeal(sq, 10, DEF, pipeOf()), 2, 'capped by the pool');
  assert.equal(applyHeal(sq, 10, DEF, pipeOf()), 0);
  sq = squad(20); applyLossUnit(sq, unit(5), DEF, rng(), pipeOf());
  const per = pipeOf([{ kind: 'heal.periodic', v: 2 }, { kind: 'heal.periodic', v: 1 }]);
  let got = 0; for (let i = 0; i < 60; i++) got += periodicHeal(sq, DEF, per, 1 / 60);
  assert.equal(got, 3, '3 soldiers/s for 1 s'); assert.equal(sq.pool, 2);
  for (let i = 0; i < 600; i++) got += periodicHeal(sq, DEF, per, 1 / 60);
  assert.equal(got, 5, 'periodic recovery stops at the pool'); assert.equal(sq.n, 20);
  const gm = pipeOf([{ kind: 'gain.mul', v: 2, causes: ['skill'] }]);
  assert.equal(applyGain(sq, 3, 'skill', DEF, gm), 6); assert.equal(applyGain(sq, 3, 'card', DEF, gm), 3, 'cause filter');
  assert.equal(sq.pool, 0, 'reinforcement never fills the pool');
  sq.wiped = true; assert.equal(applyGain(sq, 3, 'skill', DEF, gm), 0, 'no gain once wiped');
});

test('E05A-F1 finite composition (V2-01): overflow x 0 = 0 (not NaN), overflow then reducing factors, underflow then growth, normal range unchanged; BS gain/heal stay finite', () => {
  const big = k => Array(k).fill(1e6);
  assert.equal(finiteProduct([...big(53), 0]), 0, '1e318 x 0 = 0');
  assert.ok(Number.isNaN(big(53).reduce((m, v) => m * v, 1) * 0), 'the plain product is NaN here');
  assert.ok(Math.abs(finiteProduct([...big(53), 1e-300, 1e-18]) - 1) < 1e-12, 'a later reducing factor still counts past an intermediate overflow');
  assert.ok(Math.abs(finiteProduct([...Array(400).fill(1e-6), ...big(400)]) - 1) < 1e-9, 'underflow then growth');
  assert.equal(finiteProduct(big(60)), Number.MAX_VALUE); assert.equal(finiteProduct(big(60), 1e15), 1e15, 'saturated once, at the end');
  for (const xs of [[2, 3, 0.1], [0.7, 1.3, 2.9, 1e6], [5, 1e-3]]) assert.equal(finiteProduct(xs), xs.reduce((m, v) => m * v, 1), 'normal range: the same product');
  // BS: gain.mul 100 x 155 sources then 0x -> no gain; without the 0x -> capped at nMax; heal likewise, never NaN.
  const gains = [...Array(155).fill({ kind: 'gain.mul', v: 100 })];
  let sq = squad(20);
  assert.equal(applyGain(sq, 3, 'skill', DEF, pipeOf([...gains, { kind: 'gain.mul', v: 0 }])), 0); assert.equal(sq.n, 20);
  assert.equal(applyGain(sq, 3, 'skill', DEF, pipeOf(gains)), 280); assert.equal(sq.n, 300);
  assert.ok(Number.isFinite(sq.ledger.gained) && Number.isFinite(sq.peak));
  const heals = [...Array(155).fill({ kind: 'heal.mul', v: 100 })];
  sq = squad(20); applyLossUnit(sq, unit(6), DEF, rng(), pipeOf());
  assert.equal(applyHeal(sq, 2, DEF, pipeOf([...heals, { kind: 'heal.mul', v: 0 }])), 0);
  assert.equal(sq.pool, 6); assert.equal(sq.healAcc, 0); assert.equal(sq.n, 14);
  assert.equal(applyHeal(sq, 2, DEF, pipeOf(heals)), 6, 'capped by the pool'); assert.equal(sq.pool, 0);
  assert.ok([sq.n, sq.healAcc, sq.lossFrac, sq.ledger.healed].every(Number.isFinite));
  sq = squad(20); applyLossUnit(sq, unit(6), DEF, rng(), pipeOf());
  assert.equal(periodicHeal(sq, DEF, pipeOf([{ kind: 'heal.periodic', v: 1e6 }, ...heals, { kind: 'heal.mul', v: 0 }]), 1 / 60), 0, 'periodic recovery through a 0x heal.mul');
});

test('E05A-H2 shared recovery ledger: facility exclusion, ordinary healing, reinforcement and revive', () => {
  const def = { ...DEF, pool: { exclude: ['boss'] } }, sq = squad(20, def);
  applyLossUnit(sq, unit(4, { cause: 'boss' }), def, rng(), pipeOf());
  applyLossUnit(sq, unit(6), def, rng(), pipeOf());
  assert.equal(recoverable(sq), 10); assert.equal(sq.pool, 6);
  assert.equal(restoreLosses(sq, 2, 'facility', def, ['boss']), 2);
  assert.equal(sq.pool, 4);
  assert.equal(applyHeal(sq, 3, def, pipeOf()), 3);
  assert.equal(restoreLosses(sq, 4, 'facility', def), 4);
  assert.equal(recoverable(sq), 1);
  applyGain(sq, 5, 'skill', def, pipeOf()); assert.equal(recoverable(sq), 1);
  applyGate(sq, 'add', -2, def, pipeOf()); assert.equal(recoverable(sq), 1);
  applyLossUnit(sq, unit(1), def, rng(), pipeOf([{ kind: 'loss.revive', v: 30, below: 29 }]));
  assert.equal(recoverable(sq), 0); assert.equal(sq.pool, 0);
  assert.equal(sq.ledger.healed, 11); assert.equal(sq.n, 20 + sq.ledger.gained + sq.ledger.healed - sq.ledger.lost);
});
