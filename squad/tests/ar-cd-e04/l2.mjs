// CD-E04 L2 state/rules 6 tests: S1 shapes, S2 setAbilities, S3 riders, S7 provenance/portAffinity, S8 setDefense, S9 lane.
// Numbers follow CD-E03-C-HANDOFF §6.3. Fixture values only (not balance).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ValidationError } from '../../assets/kernel/contracts.js';
import { createL2Session, restoreL2Session } from '../../assets/battle/l2/engine.js';
import { compileL2Catalog, MAX_SHAPE_CIRCLES } from '../../assets/battle/l2/contracts.js';
import { rowCircles, inLine, inCone, reach, near, overlaps, bodyOverlaps, sweepPart, inCircle, boundRadius, bodyHalfX } from '../../assets/battle/l2/geometry.js';
import { hitHalf, radiusWithCap, SQUAD_DEPTH } from '../../assets/battle/geometry.js';
import { fixtureDefinitions, ability, effect, unitSpec, slot, AFFINITY_ID } from '../ar-cd-e01/fixtures.mjs';

const S = v => ({ value: v, unit: 'Sec' }), M = v => ({ value: v, unit: 'M' }), MPS = v => ({ value: v, unit: 'MPerSec' });
const proj = (speed, dist, extra = {}) => ({ kind: 'projectile', speed: MPS(speed), radius: M(0.1), maxDistance: M(dist), pierce: { maxTargets: 1, retain: 1 }, ...extra });
const tgt = { mode: 'target', select: 'nearest' };
const instant = { kind: 'instant' };
const d = (namespace, key, data) => ({ namespace, id: namespace + ':' + key, source: 'tests/ar-cd-e04/l2.mjs', data });
const E4_AFF = d('l2affinity', 'e4', { rows: ['light', 'rifle', 'shotgun', 'heavy', 'sniper'].map(a => ({ attack: 'l2attack:' + a, human: 1, shield: 0, large: 0.5, building: 1.5 })) });
export const E4_EXTRA = [
  E4_AFF,
  ability('e4-shot', { attackType: 'light', period: S(1), range: M(30), delivery: proj(60, 30), effects: ['l2effect:direct'] }),
  ability('e4-pierce', { attackType: 'light', period: S(1), range: M(30), delivery: proj(60, 30, { pierce: { maxTargets: 3, retain: 0.5 } }), effects: ['l2effect:direct'] }),
  ability('e4-pellets', { attackType: 'shotgun', period: S(1), range: M(30), volley: { count: 2, spreadDeg: 2 * Math.atan(1 / 10) * 180 / Math.PI }, delivery: proj(60, 30), effects: ['l2effect:direct'] }),
  ability('e4-ring', { attackType: 'light', range: M(3), targeting: { mode: 'self' }, delivery: instant, shape: { kind: 'circle', radius: M(3), maxTargets: 8 }, effects: ['l2effect:direct'] }),
  ability('e4-ring1', { attackType: 'light', range: M(3), targeting: { mode: 'self' }, delivery: instant, shape: { kind: 'circle', radius: M(3), maxTargets: 1 }, effects: ['l2effect:direct'] }),
  ability('e4-beam', { attackType: 'light', range: M(10), delivery: instant, shape: { kind: 'line', length: M(10), width: M(2), maxTargets: 8 }, effects: ['l2effect:direct'] }),
  ability('e4-fan', { attackType: 'light', range: M(6), delivery: instant, shape: { kind: 'cone', radius: M(6), angleDeg: 60, maxTargets: 8 }, effects: ['l2effect:direct'] }),
  ability('e4-zap', { attackType: 'light', period: S(0.02), range: M(10), targeting: tgt, delivery: instant, effects: ['l2effect:direct'] }),
  ability('e4-burst', { attackType: 'light', period: S(1), range: M(30), burst: { count: 4, interval: S(0.1) }, delivery: proj(20, 30), effects: ['l2effect:direct'] }),
  ability('e4-aura', { attackType: 'light', coefficient: 0.1, period: S(5), range: M(5), targeting: { mode: 'self' }, delivery: { kind: 'area', delay: S(0), pulses: 10, interval: S(0.2), anchor: 'source' }, shape: { kind: 'circle', radius: M(5), maxTargets: 8 }, effects: ['l2effect:direct'] }),
  ability('e4-mine', { attackType: 'light', coefficient: 0.1, period: S(5), range: M(20), targeting: { mode: 'point', select: 'nearest' }, delivery: { kind: 'area', delay: S(0.5), pulses: 5, interval: S(0.2), anchor: 'fixed' }, shape: { kind: 'circle', radius: M(2), maxTargets: 8 }, effects: ['l2effect:direct'] }),
  ability('e4-dot', { attackType: 'light', coefficient: 0, period: S(0.02), range: M(10), targeting: tgt, delivery: instant, effects: ['l2effect:toxin'] }),
  ability('e4-dot2', { attackType: 'light', coefficient: 0, period: S(0.02), range: M(10), targeting: tgt, delivery: instant, effects: ['l2effect:e4-toxin2'] }),
  effect('e4-toxin2', { op: { kind: 'hp', mode: 'damage', basis: 'attack', factor: 0.5 }, duration: S(2), interval: S(0.5), stacking: { policy: 'refresh', max: 1 }, group: 'toxin' }),
  effect('e4-extra', { op: { kind: 'hp', mode: 'damage', basis: 'flat', factor: 1 } }),
  effect('e4-extra2', { op: { kind: 'hp', mode: 'damage', basis: 'flat', factor: 2 } }),
  effect('e4-onact', { trigger: 'activation', to: 'self', op: { kind: 'stat', stat: 'attack', multiplier: 1.1 }, duration: S(1), stacking: { policy: 'refresh', max: 1 } }),
  effect('e4-killbuff', { trigger: 'kill', to: 'self', op: { kind: 'stat', stat: 'attackSpeed', multiplier: 2 }, duration: S(1), stacking: { policy: 'refresh', max: 1 } }),
  ability('e4-lane', { attackType: 'rifle', period: S(1), range: M(30), volley: { count: 5, spreadDeg: 0, lane: { from: 'body', pad: 0.42, jitter: 0.8 } }, delivery: proj(60, 30), effects: ['l2effect:direct'] }),
  ability('e4-lane-fixed', { attackType: 'rifle', period: S(1), range: M(30), volley: { count: 2, spreadDeg: 0, lane: { from: 'fixed', half: 2, jitter: 0 } }, delivery: proj(60, 30), effects: ['l2effect:direct'] }),
  ability('e4-lane-burst', { attackType: 'rifle', period: S(2), range: M(30), volley: { count: 3, spreadDeg: 0, lane: { from: 'body', pad: 0, jitter: 0.5 } }, burst: { count: 3, interval: S(0.2) }, delivery: proj(10, 30), effects: ['l2effect:direct'] }),
];
const catalogOf = (extra = []) => compileL2Catalog({ profile: 'fixture', definitions: fixtureDefinitions([...E4_EXTRA, ...extra]) });
const CAT = catalogOf();
const session = (o = {}) => createL2Session({ catalog: o.catalog ?? CAT, affinity: o.affinity ?? AFFINITY_ID, seed: o.seed ?? 11 });
const of = (ev, type, m = {}) => ev.filter(e => e.type === type && Object.entries(m).every(([k, v]) => e[k] === v));
const spawnAt = (s, o) => { const spec = unitSpec(o); if (o.circles||o.shapes) delete spec.r; return s.spawn(spec); };
const shooter = (s, key, o = {}) => spawnAt(s, { label: 'shooter', team: 'ally', x: 0, z: 0, attack: 10, moveSpeed: 0, abilities: [slot(key, false)], ...o });
const stepN = (s, n) => { const ev = []; for (let i = 0; i < n; i++) { s.step(); ev.push(...s.drainEvents()); } return ev; };
const fire = (s, src, key, aim) => { const r = s.activate(src, 'l2ability:' + key, aim); assert.ok(r.ok, JSON.stringify(r)); return r; };

// ---------------- S1 ----------------
test('E04-2 rowCircles reproduces HANDOFF §2.2, axis swap, kMax spacing <= rho', () => {
  const squad = N => { const R = radiusWithCap(N, 2.4); return rowCircles(hitHalf(R), SQUAD_DEPTH * R, 3); };
  const fix = c => c.map(x => [+x.x.toFixed(2), +x.z.toFixed(2), +x.r.toFixed(2)]);
  assert.deepEqual(fix(squad(1)), [[0, 0, 0.34]]);
  assert.equal(squad(2).length, 2); assert.equal(squad(3).length, 2);
  assert.deepEqual(fix(squad(10)), [[-0.29, 0, 0.51], [0, 0, 0.51], [0.29, 0, 0.51]]);
  assert.deepEqual(fix(squad(40)), [[-0.55, 0, 0.82], [0, 0, 0.82], [0.55, 0, 0.82]]);
  assert.deepEqual(fix(squad(180)), [[-0.96, 0, 1.32], [0, 0, 1.32], [0.96, 0, 1.32]]);
  assert.deepEqual(fix(rowCircles(1.8, 0.8, 4)), [[-1, 0, 0.8], [-0.33, 0, 0.8], [0.33, 0, 0.8], [1, 0, 0.8]]);
  assert.deepEqual(fix(rowCircles(1.1, 0.35, 4)), [[-0.66, 0, 0.44], [-0.22, 0, 0.44], [0.22, 0, 0.44], [0.66, 0, 0.44]]);
  assert.deepEqual(fix(rowCircles(0.35, 1.1, 4)), [[0, -0.66, 0.44], [0, -0.22, 0.44], [0, 0.22, 0.44], [0, 0.66, 0.44]], 'hz > hx swaps the axis');
  for (const [hx, hz, k] of [[5, 0.3, 4], [3, 0.2, 2], [2.28, 1.32, 3]]) {
    const c = rowCircles(hx, hz, k), s = c.length > 1 ? c[1].x - c[0].x : 0;
    assert.ok(c.length <= k);
    assert.ok(s <= c[0].r + 1e-12, 'spacing <= rho');
    assert.ok(Math.abs(c[0].x - c[0].r + hx) < 1e-12 && Math.abs(c.at(-1).x + c.at(-1).r - hx) < 1e-12, 'ends exactly ±hx');
  }
});

test('E04-3 one projectile crossing two sub-circles of one entity: one hit, one damage', () => {
  const s = session(), src = shooter(s, 'e4-pierce');
  const tall = spawnAt(s, { x: 0, z: 10, moveSpeed: 0, circles: [{ x: 0, z: -0.6, r: 0.5 }, { x: 0, z: 0.6, r: 0.5 }] });
  fire(s, src, 'e4-pierce');
  const ev = [...s.drainEvents(), ...stepN(s, 40)];
  assert.equal(of(ev, 'hit', { tgt: tall }).length, 1);
  assert.equal(of(ev, 'damage', { tgt: tall }).length, 1);
});

test('E04-4 two pellets on different sub-circles of the same entity: two hits with different hitId', () => {
  const s = session(), src = shooter(s, 'e4-pellets');
  const wide = spawnAt(s, { x: 0, z: 10, moveSpeed: 0, circles: [{ x: -1, z: 0, r: 0.4 }, { x: 1, z: 0, r: 0.4 }] });
  fire(s, src, 'e4-pellets');
  const ev = [...s.drainEvents(), ...stepN(s, 20)];
  const dmg = of(ev, 'damage', { tgt: wide });
  assert.equal(dmg.length, 2);
  assert.notEqual(dmg[0].hitId, dmg[1].hitId);
  assert.equal(dmg[0].act, dmg[1].act);
});

test('E04-5 pierce counts and retain decay are per entity, independent of sub-circle count', () => {
  const s = session(), src = shooter(s, 'e4-pierce');
  const a = spawnAt(s, { x: 0, z: 5, moveSpeed: 0, hp: 1000, maxHp: 1000, circles: [{ x: 0, z: -0.8, r: 0.4 }, { x: 0, z: 0, r: 0.4 }, { x: 0, z: 0.8, r: 0.4 }] });
  const b = spawnAt(s, { x: 0, z: 8, moveSpeed: 0, hp: 1000, maxHp: 1000 });
  const c = spawnAt(s, { x: 0, z: 11, moveSpeed: 0, hp: 1000, maxHp: 1000, circles: [{ x: 0, z: -0.4, r: 0.4 }, { x: 0, z: 0.4, r: 0.4 }] });
  const dd = spawnAt(s, { x: 0, z: 14, moveSpeed: 0, hp: 1000, maxHp: 1000 });
  fire(s, src, 'e4-pierce');
  const ev = [...s.drainEvents(), ...stepN(s, 40)];
  assert.deepEqual([a, b, c].map(id => of(ev, 'damage', { tgt: id }).map(x => x.amount)), [[10], [5], [2.5]]);
  assert.equal(of(ev, 'damage', { tgt: dd }).length, 0, 'pierce 3 = three entities');
});

test('E04-6 circle/line/cone: one overlapping sub-circle is enough, listed once, maxTargets per entity', () => {
  const s = session(), src = shooter(s, 'e4-ring', { abilities: [slot('e4-ring', false), slot('e4-ring1', false), slot('e4-beam', false), slot('e4-fan', false)] });
  // Only the left sub-circle (x=-2.8, r .5) reaches the ring (3 + .5); the right one is far.
  const m = spawnAt(s, { x: 0, z: 0, hp: 1000, maxHp: 1000, moveSpeed: 0, circles: [{ x: -2.8, z: 0.5, r: 0.5 }, { x: 4, z: 0.5, r: 0.5 }, { x: -2.6, z: 0.6, r: 0.5 }] });
  fire(s, src, 'e4-ring');
  let ev = s.drainEvents();
  assert.equal(of(ev, 'hit', { tgt: m }).length, 1);
  const m2 = spawnAt(s, { x: 0, z: 1, hp: 1000, maxHp: 1000, moveSpeed: 0, circles: [{ x: -2.7, z: 0, r: 0.5 }, { x: 2.7, z: 0, r: 0.5 }] });
  s.step(); s.drainEvents();
  fire(s, src, 'e4-ring1');
  ev = s.drainEvents();
  assert.equal(of(ev, 'hit').length, 1, 'maxTargets 1 counts entities');
  // Line forward (width 2): only a sub-circle at x=1.3 r .4 touches (|v| - W/2 = .3 <= .4).
  const l = spawnAt(s, { x: 3, z: 6, hp: 1000, maxHp: 1000, moveSpeed: 0, circles: [{ x: -1.7, z: 0, r: 0.4 }, { x: 1, z: 0, r: 0.4 }] });
  s.step(); s.drainEvents(); fire(s, src, 'e4-beam');
  assert.equal(of(s.drainEvents(), 'hit', { tgt: l }).length, 1);
  const c = spawnAt(s, { x: 5, z: 3, hp: 1000, maxHp: 1000, moveSpeed: 0, circles: [{ x: -4, z: 0, r: 0.3 }, { x: 1, z: 0, r: 0.3 }] });
  s.step(); s.drainEvents(); fire(s, src, 'e4-fan');
  assert.equal(of(s.drainEvents(), 'hit', { tgt: c }).length, 1);
});

test('E04-7 inLine is the exact circle-rectangle test: diagonal corner outside misses, near the side hits', () => {
  const L = 10, W = 2;
  assert.equal(inLine(0, 0, 0, 1, L, W, { x: W / 2 + 0.3, z: L + 0.3, r: 0.4 }), false, 'corner over-reach removed');
  assert.equal(inLine(0, 0, 0, 1, L, W, { x: W / 2 + 0.3, z: L / 2, r: 0.4 }), true);
  assert.equal(inLine(0, 0, 0, 1, L, W, { x: 0, z: -0.4, r: 0.4 }), true, 'inclusive boundary behind the origin');
  const s = session(), src = shooter(s, 'e4-beam');
  const corner = spawnAt(s, { x: W / 2 + 0.3, z: L + 0.3, r: 0.4, moveSpeed: 0 }), side = spawnAt(s, { x: -(W / 2 + 0.3), z: 5, r: 0.4, moveSpeed: 0 });
  fire(s, src, 'e4-beam');
  const ev = s.drainEvents();
  assert.equal(of(ev, 'hit', { tgt: corner }).length, 0);
  assert.equal(of(ev, 'hit', { tgt: side }).length, 1);
});

test('E04-8 cone keeps the current center-angle meaning on each sub-circle (#10 point stays a miss)', () => {
  // Same judgement as a single circle at the sub-circle center (unit #10 boundary semantics preserved).
  for (const p of [[5.1, 5], [3, 4], [0, 5.9], [3.4, 5]]) {
    const single = inCone(0, 0, 0, 1, 6, 60, { x: p[0], z: p[1], r: 0.2 });
    const s = session(), src = shooter(s, 'e4-fan');
    const m = spawnAt(s, { x: p[0] + 3, z: p[1], moveSpeed: 0, circles: [{ x: -3, z: 0, r: 0.2 }, { x: 3, z: 0, r: 0.2 }] });
    fire(s, src, 'e4-fan');
    assert.equal(of(s.drainEvents(), 'hit', { tgt: m }).length, single ? 1 : 0, 'point ' + p);
  }
  assert.equal(inCone(0, 0, 0, 1, 6, 60, { x: 5.1, z: 5, r: 0.5 }), false);
});

test('E04-9 chain: entry reach <= range, nearest by near/id, hop origin is the entity center', () => {
  const run = mz => {
    const s = session(), src = shooter(s, 'chainshock');
    const t0 = spawnAt(s, { x: 0, z: 5, r: 0.3, hp: 1000, maxHp: 1000, moveSpeed: 0 });
    const m = spawnAt(s, { x: 0, z: mz, hp: 1000, maxHp: 1000, moveSpeed: 0, circles: [{ x: -1.5, z: 0, r: 0.3 }, { x: 1.5, z: 0, r: 0.3 }] });
    const t2 = spawnAt(s, { x: 0, z: mz + 2.9, r: 0.3, hp: 1000, maxHp: 1000, moveSpeed: 0 });
    fire(s, src, 'chainshock', { targetId: t0 });
    return { ev: s.drainEvents(), t0, m, t2 };
  };
  const out = run(8.2); // reach hypot(1.5,3.2)-.3 = 3.23 > 3 although center 3.2 <= 3 + bounding 1.8
  assert.deepEqual(of(out.ev, 'chain').map(e => e.tgt), []);
  const inn = run(7.9); // reach 2.965 <= 3; from M's center T2 is 2.9 away (from T0 it is 5.8)
  assert.deepEqual(of(inn.ev, 'chain').map(e => [e.from, e.tgt]), [[inn.t0, inn.m], [inn.m, inn.t2]]);
  assert.ok(Math.abs(reach(0, 5, 0, 7.9, 1.8, [{ x: -1.5, z: 0, r: 0.3 }, { x: 1.5, z: 0, r: 0.3 }]) - (Math.hypot(1.5, 2.9) - 0.3)) < 1e-12);
});

test('E04-10 autoAim/target range: single = dist <= range + r; multi = nearest sub-circle boundary, ordered by near', () => {
  const s = session(), src = shooter(s, 'e4-zap', { abilities: [slot('e4-zap', true)] });
  const lat = spawnAt(s, { x: 0, z: 10.8, moveSpeed: 0, circles: [{ x: -1.5, z: 0, r: 0.3 }, { x: 1.5, z: 0, r: 0.3 }] });
  assert.equal(s.activate(src, 'l2ability:e4-zap', { targetId: lat }).reason, 'out-of-range', 'reach 10.60 > 10 though center <= 10 + bound');
  s.step(); assert.equal(of(s.drainEvents(), 'activate').length, 0, 'autoAim sees no target');
  const a = spawnAt(s, { x: 0, z: 9, r: 0.3, moveSpeed: 0 });
  const b = spawnAt(s, { x: 0, z: 9.5, moveSpeed: 0, circles: [{ x: 0, z: -1, r: 0.3 }, { x: 0, z: 1, r: 0.3 }] });
  s.step(); s.step();
  const hits = of(s.drainEvents(), 'hit');
  assert.equal(hits[0].tgt, b, 'near 8.5 < 9');
  assert.equal(near(0, 0, 0, 9.5, [{ x: 0, z: -1, r: 0.3 }]), 8.5);
  void a;
});

test('E04-11 setShape applies from the next step; same-step judgement used the previous shape', () => {
  const s = session(), src = shooter(s, 'e4-shot', { abilities: [slot('e4-shot', true)] });
  const t = spawnAt(s, { x: 1, z: 10, r: 0.3, moveSpeed: 0, hp: 1000, maxHp: 1000 });
  let ev = stepN(s, 30);
  assert.equal(of(ev, 'hit').length, 0, 'x=1 single circle is missed by the x=0 lane');
  const before = s.entity(t);
  s.setShape(t, { circles: [{ x: -1, z: 0, r: 0.3 }, { x: 1, z: 0, r: 0.3 }] });
  const after = s.entity(t);
  assert.deepEqual([after.hp, after.x, after.z, after.statuses.length], [before.hp, before.x, before.z, before.statuses.length]);
  assert.equal(after.r, 1.3);
  ev = stepN(s, 60);
  assert.ok(of(ev, 'hit', { tgt: t }).length >= 1);
  s.setShape(t, { r: 0.3 });
  assert.equal(s.entity(t).circles, null);
});

test('E04-12 shape caps: 9 circles, session 257, offset, r+circles rejected with state and digest unchanged', () => {
  const s = session();
  const circ = n => Array.from({ length: n }, (_, i) => ({ x: i * 0.1, z: 0, r: 0.2 }));
  for (let i = 0; i < MAX_SHAPE_CIRCLES / 8; i++) spawnAt(s, { x: i, z: 20, moveSpeed: 0, circles: circ(8) });
  const dig = s.digest(), ids = s.ids().length;
  assert.throws(() => spawnAt(s, { x: 0, z: 30, moveSpeed: 0, circles: circ(2) }), /shape budget/);
  assert.throws(() => spawnAt(s, { x: 0, z: 30, moveSpeed: 0, circles: circ(9) }), ValidationError);
  assert.throws(() => spawnAt(s, { x: 0, z: 30, moveSpeed: 0, circles: [{ x: 17, z: 0, r: 0.2 }, { x: 0, z: 0, r: 0.2 }] }), /offset/);
  assert.throws(() => s.spawn({ ...unitSpec({ x: 0, z: 30 }), circles: circ(2) }), /exactly one/);
  const single = spawnAt(s, { x: 0, z: 40, r: 0.3, moveSpeed: 0 });
  const dig2 = s.digest();
  assert.throws(() => s.setShape(single, { circles: circ(2) }), /shape budget/);
  assert.throws(() => s.setShape(single, { r: 1, circles: circ(2) }), /exactly one/);
  assert.equal(s.digest(), dig2);
  assert.equal(s.ids().length, ids + 1); assert.notEqual(dig, dig2);
});

test('E04-13 snapshot/restore round trip with shapes; mismatching bounding radius rejected', () => {
  const s = session(), src = shooter(s, 'e4-shot', { abilities: [slot('e4-shot', true)] });
  spawnAt(s, { x: 0, z: 9, moveSpeed: 1, hp: 500, maxHp: 500, circles: [{ x: -1, z: 0, r: 0.4 }, { x: 1, z: 0, r: 0.4 }] });
  stepN(s, 20);
  const snap = s.snapshot(), back = restoreL2Session({ catalog: CAT, snapshot: snap });
  assert.equal(back.digest(), s.digest());
  stepN(s, 30); stepN(back, 30);
  assert.equal(back.digest(), s.digest());
  const t = structuredClone(snap); t.entities.find(e => e.sh).r = 9;
  assert.throws(() => restoreL2Session({ catalog: CAT, snapshot: t }), /bounding radius/);
  const t2 = structuredClone(snap); t2.entities.find(e => e.sh).sh[0].x = 99;
  assert.throws(() => restoreL2Session({ catalog: CAT, snapshot: t2 }), /offset/);
  void src;
});

// ---------------- S2 / S3 ----------------
test('E04-15 setAbilities: kept slot keeps next/fired, from inherits next, new slot is ready now', () => {
  const s = session(), src = shooter(s, 'e4-shot', { abilities: [slot('e4-shot', true), slot('pistol', true)] });
  spawnAt(s, { x: 0, z: 15, moveSpeed: 0, hp: 1e6, maxHp: 1e6 });
  s.step(); s.drainEvents();
  const [shot0, pistol0] = s.slots(src);
  assert.ok(shot0.next > s.time && pistol0.next > s.time);
  s.setAbilities(src, { abilities: [{ ability: 'l2ability:e4-shot', auto: true }, { ability: 'l2ability:rifle', auto: true, from: 'l2ability:pistol' }, { ability: 'l2ability:e4-zap', auto: false }], reactions: [] });
  const [shot1, rifle1, zap1] = s.slots(src);
  assert.equal(shot1.next, shot0.next); assert.equal(rifle1.next, pistol0.next, 'from inherits next (no cooldown bypass)');
  assert.equal(zap1.next, s.time, 'new slot ready now');
  assert.equal(s.activate(src, 'l2ability:e4-shot').reason, 'cooldown', 'kept slot keeps its per-tick fired mark/next');
  assert.equal(s.activate(src, 'l2ability:e4-zap', { targetId: s.ids()[1] }).reason, 'out-of-range');
});

test('E04-16 removed ability: queued burst shots and source-anchor pulses halt, work returned once; projectiles, fixed areas, statuses stay', () => {
  const s = session(), src = shooter(s, 'e4-burst', { abilities: [slot('e4-burst', false), slot('e4-aura', false), slot('e4-mine', false), slot('e4-dot2', false)] });
  const foe = spawnAt(s, { x: 0, z: 4, moveSpeed: 0, hp: 1e6, maxHp: 1e6 });
  fire(s, src, 'e4-burst'); fire(s, src, 'e4-aura'); fire(s, src, 'e4-mine', { x: 0, z: 4 }); fire(s, src, 'e4-dot2', { targetId: foe });
  s.step(); s.drainEvents();
  const load0 = s.load(), pend0 = s.pending();
  assert.ok(pend0.some(p => p.ab === 'l2ability:e4-burst') && pend0.some(p => p.ab === 'l2ability:e4-aura') && pend0.some(p => p.ab === 'l2ability:e4-mine'));
  const flying = s.projectiles().length;
  assert.ok(flying >= 1);
  s.setAbilities(src, { abilities: [{ ability: 'l2ability:pistol', auto: false }], reactions: [] });
  const pend1 = s.pending();
  assert.ok(!pend1.some(p => p.ab === 'l2ability:e4-burst' || p.ab === 'l2ability:e4-aura'), 'source-bound items halted');
  assert.ok(pend1.some(p => p.ab === 'l2ability:e4-mine'), 'fixed area keeps running');
  const burstLeft = pend0.filter(p => p.ab === 'l2ability:e4-burst').length, auraLeft = pend0.filter(p => p.ab === 'l2ability:e4-aura').length;
  assert.equal(load0 - s.load(), burstLeft * 2 + auraLeft, 'reserved work returned exactly once');
  assert.equal(s.projectiles().length, flying);
  assert.equal(s.entity(foe).statuses.length, 1);
  const ev = stepN(s, 120);
  assert.ok(of(ev, 'damage', { ab: 'l2ability:e4-mine' }).length > 0, 'fixed area credited to the original ability');
  assert.ok(of(ev, 'damage', { ab: 'l2ability:e4-dot2', cause: 'status' }).length > 0);
  assert.ok(of(ev, 'damage', { ab: 'l2ability:e4-burst' }).length >= 1, 'already fired projectile lands');
  assert.equal(s.load(), 0);
});

test('E04-17 setAbilities validation failure leaves slots and digest unchanged (no partial apply)', () => {
  const s = session(), src = shooter(s, 'e4-shot', { abilities: [slot('e4-shot', true), slot('pistol', true)] });
  stepN(s, 3);
  const dig = s.digest();
  const bad = [
    { abilities: [{ ability: 'l2ability:e4-shot', auto: true }, { ability: 'l2ability:rifle', auto: true, from: 'l2ability:e4-shot' }], reactions: [] },
    { abilities: [{ ability: 'l2ability:rifle', auto: true, from: 'l2ability:pistol' }, { ability: 'l2ability:e4-zap', auto: true, from: 'l2ability:pistol' }], reactions: [] },
    { abilities: [{ ability: 'l2ability:nope', auto: true }], reactions: [] },
    { abilities: [{ ability: 'l2ability:rifle', auto: true }, { ability: 'l2ability:rifle', auto: true }], reactions: [] },
    { abilities: [{ ability: 'l2ability:rifle', auto: true, riders: ['l2effect:direct'] }], reactions: [] },
    { abilities: [{ ability: 'l2ability:rifle', auto: true }], reactions: [{ on: 'struck', ability: 'l2ability:rifle' }] },
    { abilities: [], reactions: [], extra: 1 },
  ];
  for (const b of bad) assert.throws(() => s.setAbilities(src, b), ValidationError);
  assert.equal(s.digest(), dig);
});

test('E04-18 riders: order ability onHit then riders in slot order; duplicate/self/trigger/heal-on-hostile rejected', () => {
  const s = session(), src = shooter(s, 'e4-zap', { abilities: [{ ability: 'l2ability:e4-zap', auto: false, riders: ['l2effect:e4-extra2', 'l2effect:e4-extra'] }] });
  const foe = spawnAt(s, { x: 0, z: 5, moveSpeed: 0, hp: 1e6, maxHp: 1e6 });
  fire(s, src, 'e4-zap', { targetId: foe });
  const dmg = of(s.drainEvents(), 'damage');
  assert.deepEqual(dmg.map(x => x.amount), [10, 2, 1]);
  assert.equal(new Set(dmg.map(x => x.hitId)).size, 1);
  const rej = riders => assert.throws(() => s.setAbilities(src, { abilities: [{ ability: 'l2ability:e4-zap', auto: false, riders }], reactions: [] }), ValidationError);
  rej(['l2effect:e4-extra', 'l2effect:e4-extra']);
  rej(['l2effect:direct']);
  rej(['l2effect:e4-onact']);
  rej(Array.from({ length: 9 }, () => 'l2effect:e4-extra'));
  assert.throws(() => s.spawn(unitSpec({ team: 'ally', abilities: [{ ability: 'l2ability:e4-zap', auto: false, riders: ['l2effect:mend'] }] })), /heal rider/);
  assert.throws(() => s.spawn(unitSpec({ team: 'ally', abilities: [{ ability: 'l2ability:healgun', auto: false, riders: ['l2effect:e4-extra'] }] })), ValidationError);
});

test('E04-19 act rider snapshot: a projectile in flight keeps the riders it was fired with', () => {
  const s = session(), src = shooter(s, 'e4-shot', { abilities: [{ ability: 'l2ability:e4-shot', auto: false, riders: ['l2effect:e4-extra'] }] });
  const foe = spawnAt(s, { x: 0, z: 20, moveSpeed: 0, hp: 1e6, maxHp: 1e6 });
  fire(s, src, 'e4-shot');
  s.drainEvents();
  s.setAbilities(src, { abilities: [{ ability: 'l2ability:e4-shot', auto: false, riders: ['l2effect:e4-extra2'] }], reactions: [] });
  const ev = stepN(s, 30);
  assert.deepEqual(of(ev, 'damage', { tgt: foe }).map(x => x.amount), [10, 1]);
});

test('E04-20 riders apply to direct and chain hits, not to cast follow-ups; kill riders only at depth 0', () => {
  const s = session(), src = shooter(s, 'chainshock', { abilities: [{ ability: 'l2ability:chainshock', auto: false, riders: ['l2effect:e4-extra'] }, { ability: 'l2ability:ricochet', auto: false, riders: ['l2effect:e4-extra2', 'l2effect:e4-killbuff'] }] });
  const t0 = spawnAt(s, { x: 0, z: 5, r: 0.3, hp: 1e6, maxHp: 1e6, moveSpeed: 0 }), t1 = spawnAt(s, { x: 0, z: 7, r: 0.3, hp: 1e6, maxHp: 1e6, moveSpeed: 0 });
  fire(s, src, 'chainshock', { targetId: t0 });
  let ev = s.drainEvents();
  assert.deepEqual(of(ev, 'damage', { tgt: t1 }).map(x => x.amount), [10, 1], 'chain hit gets the rider');
  s.step(); s.drainEvents();
  fire(s, src, 'ricochet', { targetId: t0 });
  ev = stepN(s, 30);
  const follow = of(ev, 'damage', { ab: 'l2ability:ricochet-shot' });
  assert.ok(follow.length >= 1 && follow.every(x => x.amount === 5), 'follow-up uses its own plan only');
  assert.ok(of(ev, 'damage', { ab: 'l2ability:ricochet', amount: 2 }).length === 1, 'direct hit gets the rider');
  // kill rider fires at depth 0 only (the weak target dies from the direct hit).
  const s2 = session(), src2 = shooter(s2, 'e4-zap', { abilities: [{ ability: 'l2ability:e4-zap', auto: false, riders: ['l2effect:e4-killbuff'] }] });
  const weak = spawnAt(s2, { x: 0, z: 4, hp: 5, maxHp: 5, moveSpeed: 0 });
  fire(s2, src2, 'e4-zap', { targetId: weak });
  ev = s2.drainEvents();
  assert.equal(of(ev, 'kill').length, 1);
  assert.equal(of(ev, 'status', { tgt: src2, effect: 'l2effect:e4-killbuff' }).length, 1);
});

// ---------------- S7 / S8 ----------------
test('E04-21 portAffinity: required for port, forbidden for hp; none = pre-affinity in direct, DoT, strongest/refresh', () => {
  const s = session({ affinity: 'l2affinity:e4' });
  assert.throws(() => s.spawn({ ...unitSpec({ vitals: 'port' }), portAffinity: undefined }), /portAffinity/);
  assert.throws(() => s.spawn(unitSpec({ portAffinity: 'none' })), /port-only/);
  assert.throws(() => s.spawn(unitSpec({ vitals: 'port', portAffinity: 'raw' })), /portAffinity/);
  const foe = spawnAt(s, { x: 0, z: 0, attack: 10, moveSpeed: 0, abilities: [slot('e4-zap', false), slot('e4-dot', false), slot('e4-dot2', false)] });
  for (const def of ['shield', 'large', 'building']) {
    const none = spawnAt(s, { team: 'ally', vitals: 'port', portAffinity: 'none', defense: def, x: -1, z: 3, moveSpeed: 0 });
    const l2 = spawnAt(s, { team: 'ally', vitals: 'port', portAffinity: 'l2', defense: def, x: 1, z: 3, moveSpeed: 0 });
    s.drainEvents();
    for (const id of [none, l2]) { s.step(); s.step(); fire(s, foe, 'e4-zap', { targetId: id }); }
    const ev = s.drainEvents();
    const mult = { shield: 0, large: 0.5, building: 1.5 }[def];
    assert.deepEqual(of(ev, 'port', { tgt: none }).map(x => x.amount), [10]);
    assert.deepEqual(of(ev, 'port', { tgt: l2 }).map(x => x.amount), mult ? [10 * mult] : []);
    s.remove(none); s.remove(l2);
  }
  // DoT: toxin (unit .5 => 0 amount with coefficient 0) is weak; toxin2 attack .5 => 5 per tick. Same group: strongest by effective value.
  const p = spawnAt(s, { team: 'ally', vitals: 'port', portAffinity: 'none', defense: 'shield', x: 0, z: 3, moveSpeed: 0 });
  s.step(); s.drainEvents(); fire(s, foe, 'e4-dot2', { targetId: p });
  const ev = stepN(s, 130);
  const ticks = of(ev, 'port', { tgt: p, cause: 'status' });
  assert.ok(ticks.length >= 3 && ticks.every(x => x.amount === 5 && x.act === null && x.root === null && x.hitId === null));
  assert.equal(s.entity(p).portAffinity, 'none');
});

test('E04-22 provenance: cast follow-up inherits root; one hit shares hitId across base/onHit/rider/kill; status ticks are null', () => {
  const s = session(), src = shooter(s, 'ricochet', { abilities: [{ ability: 'l2ability:ricochet', auto: false, riders: ['l2effect:e4-extra'] }, slot('e4-dot2', false)] });
  const t0 = spawnAt(s, { x: 0, z: 5, r: 0.3, hp: 11, maxHp: 11, moveSpeed: 0 }), t1 = spawnAt(s, { x: 0, z: 7, r: 0.3, hp: 1e6, maxHp: 1e6, moveSpeed: 0 });
  const root = fire(s, src, 'ricochet', { targetId: t0 }).act;
  const ev = [...s.drainEvents(), ...stepN(s, 20)];
  const direct = ev.filter(e => ['hit', 'damage', 'kill'].includes(e.type) && e.tgt === t0);
  assert.deepEqual(direct.map(e => e.type), ['hit', 'damage', 'damage', 'kill']);
  assert.equal(new Set(direct.map(e => e.hitId)).size, 1);
  assert.ok(direct.every(e => e.act === root && e.root === root));
  const follow = of(ev, 'damage', { tgt: t1, ab: 'l2ability:ricochet-shot' });
  assert.equal(follow.length, 1);
  assert.equal(follow[0].root, root); assert.notEqual(follow[0].act, root); assert.notEqual(follow[0].hitId, direct[0].hitId);
  fire(s, src, 'e4-dot2', { targetId: t1 });
  const tick = of(stepN(s, 40), 'damage', { tgt: t1, cause: 'status' });
  assert.ok(tick.length > 0 && tick.every(e => e.act === null && e.root === null && e.hitId === null));
});

test('E04-23 hitSeq is independent of nextId: entity/act/projectile ids stay contiguous', () => {
  const s = session(), src = shooter(s, 'e4-pellets', { abilities: [slot('e4-pellets', true)] });
  for (let i = 0; i < 5; i++) spawnAt(s, { x: i - 2, z: 6 + i, r: 0.4, hp: 1e6, maxHp: 1e6, moveSpeed: 0 });
  const ev = stepN(s, 200);
  const acts = of(ev, 'activate').length, shots = s.ledger()[src].shots;
  assert.equal(s.snapshot().nextId - 1, 6 + acts + shots, 'nextId counts entities, acts and projectiles only');
  const hitIds = [...new Set(of(ev, 'hit').map(e => e.hitId))];
  assert.ok(hitIds.length >= 3);
  assert.deepEqual(hitIds, hitIds.map((_, i) => i + 1), 'hitId from its own counter');
  assert.equal(s.snapshot().hitSeq, hitIds.length);
});

test('E04-24 setDefense: 4 classes only, not on portAffinity none; identity kept; new class for direct hits, DoT keeps snapshot', () => {
  const s = session({ affinity: 'l2affinity:e4' });
  const src = shooter(s, 'e4-zap', { abilities: [slot('e4-zap', false), slot('e4-dot2', false)] });
  const foe = spawnAt(s, { x: 0, z: 5, moveSpeed: 0, hp: 1e6, maxHp: 1e6, circles: [{ x: -0.5, z: 0, r: 0.3 }, { x: 0.5, z: 0, r: 0.3 }] });
  const port = spawnAt(s, { team: 'enemy', vitals: 'port', portAffinity: 'none', x: 3, z: 5, moveSpeed: 0 });
  assert.throws(() => s.setDefense(foe, 'armored'), ValidationError);
  assert.throws(() => s.setDefense(port, 'building'), /portAffinity none/);
  fire(s, src, 'e4-dot2', { targetId: foe }); s.drainEvents();
  const before = s.entity(foe);
  s.setDefense(foe, 'building');
  const after = s.entity(foe);
  assert.deepEqual([after.id, after.hp, after.r, after.circles.length, after.statuses.length, after.hittable], [before.id, before.hp, before.r, 2, 1, true]);
  s.step(); s.drainEvents();
  fire(s, src, 'e4-zap', { targetId: foe });
  assert.deepEqual(of(s.drainEvents(), 'damage', { tgt: foe }).map(x => x.amount), [15], 'building 1.5 at hit time');
  const ticks = of(stepN(s, 40), 'damage', { tgt: foe, cause: 'status' });
  assert.ok(ticks.length && ticks.every(x => x.amount === 5), 'DoT keeps its human snapshot (5)');
  // New DoT after the change computes 7.5 and refreshes the weaker 5 snapshot (strongest rule on effective values).
  fire(s, src, 'e4-dot2', { targetId: foe });
  const t2 = of(stepN(s, 40), 'damage', { tgt: foe, cause: 'status' });
  assert.ok(t2.length && t2.every(x => x.amount === 7.5));
});

test('E04-25 burrow round trip (human -> building -> human) with a mid checkpoint equals the uninterrupted run', () => {
  const run = split => {
    let s = session({ affinity: 'l2affinity:e4', seed: 3 });
    shooter(s, 'e4-shot', { abilities: [slot('e4-shot', true)] });
    const mole = spawnAt(s, { x: 0, z: 12, moveSpeed: 0, hp: 1e6, maxHp: 1e6 });
    const ev = [];
    for (let i = 0; i < 180; i++) {
      if (i === 40) s.setDefense(mole, 'building');
      if (i === 120) s.setDefense(mole, 'human');
      if (split && i === 80) s = restoreL2Session({ catalog: CAT, snapshot: s.snapshot() });
      s.step(); ev.push(...s.drainEvents());
    }
    return { dig: s.digest(), dmg: of(ev, 'damage').map(x => x.amount) };
  };
  const a = run(false), b = run(true);
  assert.deepEqual(b, a);
  assert.ok(a.dmg.includes(10) && a.dmg.includes(15), 'human 1.0 and building 1.5 both observed');
});

test('E04-26 boss phase in one tick S2 -> S8 -> S1: next step uses the new ability, class and shape', () => {
  const s = session({ affinity: 'l2affinity:e4' });
  const sq = spawnAt(s, { team: 'ally', vitals: 'port', portAffinity: 'none', x: 0, z: 0, moveSpeed: 0, attack: 10, abilities: [slot('e4-shot', true)] });
  const boss = spawnAt(s, { label: 'boss', x: 1.2, z: 12, moveSpeed: 0, hp: 1e6, maxHp: 1e6, killable: false, defense: 'large', abilities: [slot('spit', true)], r: 0.5 });
  stepN(s, 30);
  s.setAbilities(boss, { abilities: [{ ability: 'l2ability:e4-zap', auto: true, from: 'l2ability:spit' }], reactions: [] });
  s.setDefense(boss, 'building');
  s.setShape(boss, { circles: [{ x: -1.2, z: 0, r: 0.6 }, { x: 0, z: 0, r: 0.6 }, { x: 1.2, z: 0, r: 0.6 }] });
  const ev = stepN(s, 90);
  assert.ok(of(ev, 'damage', { tgt: boss }).every(x => x.amount === 15), 'squad shots now hit the widened body as building');
  assert.ok(of(ev, 'damage', { tgt: boss }).length > 0);
  assert.ok(of(ev, 'activate', { src: boss }).every(x => x.ab === 'l2ability:e4-zap'));
  void sq;
});

// ---------------- S9 ----------------
test('E04-33 lane: parallel origins within ±(bodyHalfX + pad), deterministic, restorable; bad combinations rejected', () => {
  const s = session(), src = spawnAt(s, { team: 'ally', vitals: 'port', portAffinity: 'none', x: 0.5, z: 0, moveSpeed: 0, abilities: [slot('e4-lane', false), slot('e4-lane-fixed', false)],
    circles: [{ x: -0.5, z: 0, r: 0.5 }, { x: 0, z: 0, r: 0.5 }, { x: 0.5, z: 0, r: 0.5 }] });
  fire(s, src, 'e4-lane');
  const ps = s.projectiles();
  assert.equal(ps.length, 5);
  const w = 1 + 0.42;
  for (const p of ps) { assert.ok(Math.abs(p.x - 0.5) <= w + 1e-12 && p.z === 0); assert.deepEqual([p.dx, p.dz], [0, 1]); }
  assert.ok(new Set(ps.map(p => p.x)).size === 5);
  const snap = s.snapshot();
  const again = restoreL2Session({ catalog: CAT, snapshot: snap });
  s.step(); again.step();
  assert.equal(again.digest(), s.digest());
  fire(s, src, 'e4-lane-fixed');
  const fx = s.projectiles().slice(-2).map(p => p.x - 0.5);
  assert.deepEqual(fx, [-1, 1]);
  const bad = [{ count: 3, spreadDeg: 0, lane: { from: 'body', pad: 0.4, jitter: 0.5 } }];
  const comp = (vol, extra = {}) => () => catalogOf([ability('bad-lane', { attackType: 'rifle', range: M(30), volley: vol, delivery: proj(60, 30), effects: ['l2effect:direct'], ...extra })]);
  assert.doesNotThrow(comp(bad[0]));
  assert.throws(comp(bad[0], { targeting: { mode: 'point', select: 'nearest' } }), /forward or target/);
  assert.throws(comp(bad[0], { delivery: instant, shape: { kind: 'line', length: M(5), width: M(1), maxTargets: 3 } }), /projectile/);
  assert.throws(comp({ count: 3, spreadDeg: 5, lane: { from: 'body', pad: 0.4, jitter: 0.5 } }), /exclusive/);
});

test('E04-38 lane data range: jitter, pad/half by source, unknown key, point, spread rejected at compile, session create and restore', () => {
  const lane = l => [ability('bad-lane', { attackType: 'rifle', range: M(30), volley: { count: 3, spreadDeg: 0, lane: l }, delivery: proj(60, 30), effects: ['l2effect:direct'] })];
  for (const l of [{ from: 'body', pad: 0.4, jitter: 1.1 }, { from: 'body', pad: 0.4, jitter: -0.1 }, { from: 'body', pad: 0.4, half: 1, jitter: 0 },
    { from: 'fixed', pad: 0.4, half: 1, jitter: 0 }, { from: 'fixed', jitter: 0 }, { from: 'fixed', half: 0, jitter: 0 }, { from: 'body', pad: 0.4, jitter: 0, x: 1 },
    { from: 'body', jitter: 0 }, { from: 'side', pad: 0.4, jitter: 0 }])
    assert.throws(() => catalogOf(lane(l)), Error, JSON.stringify(l));
  // A hand-made catalog that bypasses compile is refused by the engine (session create / restore read the same rule).
  const good = catalogOf(lane({ from: 'body', pad: 0.4, jitter: 0.5 }));
  const forged = { ...good, list: ns => ns !== 'l2ability' ? good.list(ns) : good.list(ns).map(x => x.id === 'l2ability:bad-lane'
    ? { ...x, data: { ...x.data, volley: { ...x.data.volley, lane: { from: 'body', pad: 0.4, jitter: 2 } } } } : x) };
  assert.throws(() => createL2Session({ catalog: forged, affinity: AFFINITY_ID, seed: 1 }), /lane/);
  const s = createL2Session({ catalog: good, affinity: AFFINITY_ID, seed: 1 });
  assert.throws(() => restoreL2Session({ catalog: forged, snapshot: s.snapshot() }), /lane/);
  const dig = s.digest();
  assert.throws(() => s.spawn(unitSpec({ abilities: [slot('nope')] })), ValidationError);
  assert.equal(s.digest(), dig);
});

test('E04-39 lane + burst > 1: setShape after activation -> checkpoint -> restore; queued shots use the shape at creation', () => {
  const build = () => {
    const s = session({ seed: 5 });
    const src = spawnAt(s, { team: 'ally', vitals: 'port', portAffinity: 'none', x: 0, z: 0, moveSpeed: 0, abilities: [slot('e4-lane-burst', false)], r: 0.3 });
    fire(s, src, 'e4-lane-burst');
    const first = s.projectiles().map(p => [p.id, p.x]);
    s.setShape(src, { circles: [{ x: -1.5, z: 0, r: 0.5 }, { x: 1.5, z: 0, r: 0.5 }] });
    return { s, first };
  };
  const a = build(), b = build();
  const restored = restoreL2Session({ catalog: CAT, snapshot: b.s.snapshot() });
  const trace = s => { const out = []; for (let i = 0; i < 30; i++) { s.step(); s.drainEvents(); out.push(s.projectiles().map(p => [p.id, +p.x.toFixed(9)])); } return out; };
  const ta = trace(a.s), tb = trace(restored);
  assert.deepEqual(tb, ta);
  const firstIds = new Set(a.first.map(p => p[0]));
  const later = ta[15].filter(p => !firstIds.has(p[0]));
  assert.ok(later.length >= 3 && later.some(p => Math.abs(p[1]) > 0.3 + 1e-9), 'queued shots spread over the new width (2.0)');
  assert.ok(later.every(p => Math.abs(p[1]) <= 2 + 1e-9));
  for (const [id, x] of a.first) { const now = ta[0].find(p => p[0] === id); if (now) assert.equal(now[1], +x.toFixed(9), 'flying shots unchanged'); }
});

// S9-B1-G: primitive geometry, shared BR/L2 body, mixed shape admission and actual L2 attacks.
test('S9-G1 common geometry: tangency, diagonal miss, mixed offsets and known BR corner counterexample',()=>{
  const box={x:0,z:0,hx:1,hz:.5}, circle={x:1.5,z:0,r:.5};
  assert.equal(overlaps(box,circle),true);
  assert.equal(overlaps(circle,box,false),false);
  assert.equal(overlaps(box,{...circle,x:1.49},false),true);
  assert.equal(overlaps(box,{x:1.4,z:.9,r:.5}),false);
  assert.equal(overlaps(box,{x:2,z:0,hx:1,hz:1}),true);
  assert.equal(overlaps(box,{x:2,z:0,hx:1,hz:1},false),false);
  assert.equal(overlaps({x:0,z:0,r:1},{x:2,z:0,r:1},false),false);
  const squad={x:0,z:0,r:1.28,circles:rowCircles(hitHalf(1.4),SQUAD_DEPTH*1.4,3)};
  assert.equal(bodyOverlaps(squad,{x:1.5,z:1.04,r:.42},false),false);
  assert.equal(bodyOverlaps(squad,{x:0,z:.8,r:.42},false),true);
  const mixed={x:2,z:3,r:5,shapes:[{x:-1,z:0,r:.25},{x:1,z:0,hx:.5,hz:.2}]};
  assert.equal(bodyOverlaps(mixed,{x:3.5,z:3,r:.1}),true);
  assert.equal(bodyOverlaps(mixed,{x:2,z:3,r:.1}),false);
  assert.equal(bodyHalfX(5,mixed.shapes),1.5);
  assert.equal(boundRadius([{x:0,z:0,hx:3,hz:4}]),5);
});
test('S9-G2 exact projectile AABB sweep and area boundaries',()=>{
  const box={x:0,z:0,hx:1,hz:.5};
  assert.equal(sweepPart(0,-3,0,3,box,0),2.5/6);
  assert.equal(sweepPart(1.4,.9,1.4,.9,box,.5),-1,'inflated square corner is not a hit');
  assert.equal(sweepPart(0,0,1,1,box,.1),0);
  assert.ok(Math.abs(sweepPart(0,-3,0,3,box,.1)-2.4/6)<1e-12);
  assert.equal(inCircle(1.4,.9,.5,box),false);
  assert.equal(inLine(0,-3,0,1,5,1,{...box,x:1.5}),true);
  assert.equal(inLine(0,-3,0,1,5,1,{...box,x:1.51}),false);
  assert.equal(inCone(0,-3,0,1,3,60,box),true);
  assert.equal(reach(0,2,0,0,2,[box]),1.5);
});
test('S9-G3 mixed body pierce one HP/ID, checkpoint replay and invalid shapes',()=>{
  const s=session(), src=shooter(s,'e4-pierce');
  const shapes=[{x:0,z:0,hx:1,hz:.5},{x:0,z:.3,r:.5}];
  const a=spawnAt(s,{x:0,z:5,hp:1000,maxHp:1000,moveSpeed:0,shapes});
  const b=spawnAt(s,{x:0,z:8,hp:1000,maxHp:1000,moveSpeed:0,shapes:[{x:0,z:0,hx:1,hz:.5}]});
  assert.deepEqual(s.entity(a).shapes,shapes);
  assert.equal(s.entity(a).circles,null);
  const pre=s.digest();
  for(const invalid of [[],Array(9).fill(shapes[0]),[{x:0,z:0,hx:1}], [{x:0,z:0,hx:1,hz:-1}], [{x:99,z:0,r:1}],[{x:0,z:0,hx:1,hz:1,r:1}]])
    assert.throws(()=>s.setShape(a,{shapes:invalid}),ValidationError);
  assert.equal(s.digest(),pre);
  fire(s,src,'e4-pierce');s.drainEvents();stepN(s,2);
  const cp=JSON.parse(JSON.stringify(s.snapshot())), back=restoreL2Session({catalog:CAT,snapshot:cp});
  assert.equal(back.digest(),s.digest());
  const ev=stepN(s,40), again=stepN(back,40);
  assert.deepEqual(again,ev);assert.equal(back.digest(),s.digest());
  assert.deepEqual([a,b].map(id=>of(ev,'damage',{tgt:id}).map(x=>x.amount)),[[10],[5]]);
});
test('S9-G4 mixed area/line only once per entity, a second ability remains independent',()=>{
  const s=session(),src=shooter(s,'e4-ring',{abilities:[slot('e4-ring',false),slot('e4-beam',false)]});
  const a=spawnAt(s,{x:0,z:2,hp:1000,maxHp:1000,moveSpeed:0,shapes:[{x:0,z:0,hx:1,hz:.5},{x:0,z:0,r:.5}]});
  fire(s,src,'e4-ring');assert.equal(of(s.drainEvents(),'damage',{tgt:a}).length,1);
  fire(s,src,'e4-beam');assert.equal(of(s.drainEvents(),'damage',{tgt:a}).length,1);
});

test('S9-G9 contact entry cannot extend ordinary attack range or activate a non-overlap',()=>{
  const s=session(), src=shooter(s,'e4-zap',{shapes:[{x:0,z:12,hx:1,hz:1}]}),t=spawnAt(s,{x:0,z:12,moveSpeed:0});
  const before=s.digest();
  assert.equal(s.activate(src,'l2ability:e4-zap',{targetId:t}).reason,'out-of-range');
  assert.equal(s.digest(),before);
  assert.equal(s.activateContact(src,'l2ability:e4-zap',t).ok,true);
  assert.equal(of(s.drainEvents(),'damage',{tgt:t}).length,1);
  const other=spawnAt(s,{x:5,z:12,moveSpeed:0});
  stepN(s,2);
  const pre=s.digest();
  assert.equal(s.activateContact(src,'l2ability:e4-zap',other).reason,'no-contact');
  assert.equal(s.digest(),pre);
});
