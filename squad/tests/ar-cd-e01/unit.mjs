// CD-E01 L2 engine unit/contract tests. Run: node --test squad/tests/ar-cd-e01/unit.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { DT, ValidationError } from '../../assets/kernel/contracts.js';
import { createRng, rand } from '../../assets/kernel/rng.js';
import { CatalogError } from '../../assets/catalog/compile.js';
import { createL2Session, restoreL2Session } from '../../assets/battle/l2/engine.js';
import { ATTACK_TYPES, DEFENSE_TYPES, compileL2Catalog } from '../../assets/battle/l2/contracts.js';
import { fixtureCatalog, fixtureDefinitions, AFFINITY_ID, TEST_AFFINITY, unitSpec, slot, ability, effect, REPRESENTATIVE } from './fixtures.mjs';
import { run, scenario, summarize, enemyPack } from './harness.mjs';

const S = v => ({ value: v, unit: 'Sec' }), M = v => ({ value: v, unit: 'M' }), MPS = v => ({ value: v, unit: 'MPerSec' });
const instant = { kind: 'instant' };
const proj = (speed, maxDistance = 40, extra = {}) => ({ kind: 'projectile', speed: MPS(speed), radius: M(0.1), maxDistance: M(maxDistance), pierce: { maxTargets: 1, retain: 1 }, ...extra });
const tgt = { mode: 'target', select: 'nearest' };
const session = (extra = [], seed = 1) => createL2Session({ catalog: fixtureCatalog(extra), affinity: AFFINITY_ID, seed });
const ticks = sec => Math.round(sec / DT);
const of = (evs, type, extra = {}) => evs.filter(e => e.type === type && Object.entries(extra).every(([k, v]) => e[k] === v));
const dummy = (o = {}) => unitSpec({ label: 'dummy', moveSpeed: 0, attack: 0, ...o });
const shooter = (key, { auto = true, ...o } = {}) => unitSpec({ label: 'shooter', team: 'ally', x: 0, z: 0, attack: 10, moveSpeed: 0, abilities: [slot(key, auto)], ...o });
const spawnShooter = (s, key, o = {}) => s.spawn(shooter(key, o));

test('catalog: fixture compiles; data-only representatives cover the 18 required attacks', () => {
  const c = fixtureCatalog();
  assert.equal(c.profile, 'fixture');
  for (const k of REPRESENTATIVE) assert.ok(c.get('l2ability', 'l2ability:' + k), k);
  assert.equal(REPRESENTATIVE.length, 18);
});

test('catalog: invalid data, references and forbidden variable combinations are rejected', () => {
  const rejects = (mut, code, msg) => {
    const defs = fixtureDefinitions();
    mut(defs, k => defs.find(d => d.id === 'l2ability:' + k).data, k => defs.find(d => d.id === 'l2effect:' + k).data);
    assert.throws(() => compileL2Catalog({ profile: 'fixture', definitions: defs }), e => e instanceof CatalogError && e.code === code, msg);
  };
  rejects((ds, a) => { a('pistol').effects = ['l2effect:missing']; }, 'REF_MISSING', 'unknown effect ref');
  rejects((ds) => { delete ds[0].data.sniper.building; }, 'REQUIRED', 'affinity cell missing');
  rejects((ds, a) => { a('pistol').coefficient = NaN; }, 'INVALID_VALUE', 'nonfinite');
  rejects((ds, a) => { a('pistol').delivery = { kind: 'homing' }; }, 'RULE_KIND', 'unregistered delivery');
  rejects((ds, a) => { a('pistol').unknown = 1; }, 'UNKNOWN_FIELD', 'unknown field');
  rejects((ds, a, e) => { delete e('execute').when; }, 'COMBINATION', 'execute without condition');
  rejects((ds, a) => { a('rocket').targeting = { mode: 'self' }; }, 'COMBINATION', 'projectile self');
  rejects((ds, a) => { a('rocket').delivery.pierce = { maxTargets: 2, retain: 1 }; }, 'COMBINATION', 'area impact + pierce');
  rejects((ds, a) => { a('healgun').filter = 'hostile'; }, 'COMBINATION', 'heal hostile');
  rejects((ds, a) => { a('pistol').filter = 'friendly'; }, 'COMBINATION', 'damage friendly');
  rejects((ds, a) => { delete a('pistol').attackType; }, 'COMBINATION', 'damage without attack type');
  rejects((ds, a) => { a('warcry').attackType = 'light'; }, 'COMBINATION', 'attack type without damage');
  rejects((ds, a) => { a('burst').burst.interval = S(0); }, 'COMBINATION', 'burst without interval');
  rejects((ds, a) => { delete a('sniper').targeting.select; }, 'COMBINATION', 'target without select');
  rejects((ds, a) => { a('laser').shape = { kind: 'circle', radius: M(2), maxTargets: 3 }; }, 'COMBINATION', 'forward circle');
  rejects((ds, a) => { a('pistol').volley = { count: 1, spreadDeg: 10 }; }, 'COMBINATION', 'single volley spread');
  rejects((ds, a, e) => { e('execute').chance = 1; }, 'RANGE', 'chance must be (0,1)');
  rejects((ds, a, e) => { delete e('chill').duration; delete e('chill').stacking; }, 'COMBINATION', 'stat without duration');
  rejects((ds, a, e) => { delete e('burn').stacking; }, 'COMBINATION', 'duration without stacking');
  rejects((ds, a, e) => { e('rally').trigger = 'activation'; }, 'COMBINATION', 'activation trigger must target self');
  rejects((ds, a, e) => { e('chill').stacking = { policy: 'refresh', max: 3 }; }, 'COMBINATION', 'refresh max>1');
  rejects((ds, a) => { a('gas').delivery.interval = S(0); }, 'COMBINATION', 'pulses without interval');
  // E02-01: sub-step repeating intervals are rejected at admission (time quantum = DT)
  rejects((ds, a, e) => { e('burn').interval = S(1e-20); }, 'RANGE', 'status interval < DT');
  rejects((ds, a) => { a('rifle').period = S(1e-12); }, 'RANGE', 'period < DT');
  rejects((ds, a) => { a('burst').burst.interval = S(1e-12); }, 'RANGE', 'burst interval < DT');
  rejects((ds, a) => { a('gas').delivery.interval = S(1e-12); }, 'RANGE', 'pulse interval < DT');
  // E02-03: periodic hp needs a stack group, no per-effect stack counting
  rejects((ds, a, e) => { delete e('burn').group; }, 'COMBINATION', 'periodic hp without group');
  rejects((ds, a, e) => { e('burn').stacking = { policy: 'stack', max: 3 }; }, 'COMBINATION', 'periodic hp stack policy');
  rejects((ds, a, e) => { e('chill').group = 'cold'; }, 'COMBINATION', 'group on non-periodic');
  // E02-04: duplicate effect references; E02-05: area + single; E02-07: unbounded factors
  rejects((ds, a) => { a('pistol').effects = ['l2effect:direct', 'l2effect:direct']; }, 'DUPLICATE_REF', 'duplicate effect ref');
  rejects((ds, a) => { a('mortar').targeting = { mode: 'target', select: 'nearest' }; a('mortar').shape = { kind: 'single' }; }, 'COMBINATION', 'fixed area following a single target');
  rejects((ds, a) => { a('pistol').coefficient = 1e5; }, 'RANGE', 'coefficient bound');
  rejects((ds, a, e) => { e('rally').stacking = { policy: 'stack', max: 1000 }; }, 'RANGE', 'stack bound');
  rejects((ds, a) => { a('shotgun').volley = { count: 1e6, spreadDeg: 30 }; }, 'RANGE', 'volley throughput cap');
  rejects((ds, a) => { a('gas').delivery.pulses = 1e9; }, 'RANGE', 'pulse throughput cap');
});

test('4x4 affinity: every attack/defense cell is applied at hit from the injected table', () => {
  const extra = ATTACK_TYPES.map(a => ability('aff-' + a, { attackType: a, targeting: tgt, delivery: instant, effects: ['l2effect:direct'] }));
  for (const a of ATTACK_TYPES) for (const d of DEFENSE_TYPES) {
    const s = session(extra);
    const t = s.spawn(dummy({ defense: d, hp: 1000, maxHp: 1000, z: 5 }));
    const src = spawnShooter(s, 'aff-' + a, { auto: false });
    assert.deepEqual(s.activate(src, 'l2ability:aff-' + a, { targetId: t }).ok, true);
    assert.equal(s.entity(t).hp, 1000 - 10 * TEST_AFFINITY[a][d], a + '/' + d);
  }
});

test('attack and attack speed are independent; period = period/attackSpeed, damage = attack x coefficient', () => {
  const extra = [ability('tap', { attackType: 'light', period: S(0.5), targeting: tgt, delivery: instant, effects: ['l2effect:direct'] })];
  const measure = base => {
    const s = session(extra);
    const t = s.spawn(dummy({ hp: 1e6, maxHp: 1e6, z: 5 }));
    s.spawn(shooter('tap', base));
    const ev = run(s, ticks(5.9), { ai: false });
    const dmg = of(ev, 'damage');
    return { n: dmg.length, per: dmg[0].amount };
  };
  const a = measure({ attack: 10, attackSpeed: 1 }), b = measure({ attack: 20, attackSpeed: 1 }), c = measure({ attack: 10, attackSpeed: 2 });
  assert.equal(a.n, 12); assert.equal(a.per, 10);
  assert.equal(b.n, a.n); assert.equal(b.per, 2 * a.per);
  assert.equal(c.n, 2 * a.n); assert.equal(c.per, a.per);
});

test('per-shot damage (E02-04): coefficient is damage per projectile/pulse; total = hits x unit; no hidden split', () => {
  const extra = [ability('six', { attackType: 'light', coefficient: 1, volley: { count: 6, spreadDeg: 0 }, delivery: proj(30), effects: ['l2effect:direct'] }),
    ability('sixth', { attackType: 'light', coefficient: 1 / 6, volley: { count: 6, spreadDeg: 0 }, delivery: proj(30), effects: ['l2effect:direct'] }),
    ability('burst3', { attackType: 'light', coefficient: 1, burst: { count: 3, interval: S(0.1) }, delivery: proj(30), effects: ['l2effect:direct'] }),
    ability('pulse4', { attackType: 'light', coefficient: 1, targeting: { mode: 'self' }, delivery: { kind: 'area', delay: S(0), pulses: 4, interval: S(0.5), anchor: 'fixed' }, shape: { kind: 'circle', radius: M(3), maxTargets: 1 }, effects: ['l2effect:direct'] })];
  const fire = (key, setup) => {
    const s = session(extra), src = spawnShooter(s, key, { auto: false });
    const t = setup(s);
    s.activate(src, 'l2ability:' + key);
    run(s, ticks(3), { ai: false });
    return { s, t, src };
  };
  // atk10 x coef1, 6 pellets on one line: all hit 60, the pellets reaching a target with hp 30 deal 30 (rest pass on / miss), none 0
  let r = fire('six', s => s.spawn(dummy({ z: 5, hp: 1000, maxHp: 1000 })));
  assert.equal(1000 - r.s.entity(r.t).hp, 60);
  r = fire('six', s => s.spawn(dummy({ z: 5, hp: 30, maxHp: 1000 })));
  assert.equal(r.s.ledger()[r.src].damage, 30, 'three pellets kill, overkill excluded, remaining pellets fly on');
  r = fire('six', s => s.spawn(dummy({ x: 5, z: 5, hp: 1000, maxHp: 1000 })));
  assert.equal(r.s.entity(r.t).hp, 1000, 'no pellet hits: 0');
  r = fire('sixth', s => s.spawn(dummy({ z: 5, hp: 1000, maxHp: 1000 })));
  assert.ok(Math.abs(1000 - r.s.entity(r.t).hp - 10) < 1e-9, 'explicit 1/6 coefficient expresses a split volley');
  r = fire('burst3', s => s.spawn(dummy({ z: 5, hp: 1000, maxHp: 1000 })));
  assert.equal(1000 - r.s.entity(r.t).hp, 30);
  r = fire('pulse4', s => s.spawn(dummy({ z: 1, hp: 1000, maxHp: 1000 })));
  assert.equal(1000 - r.s.entity(r.t).hp, 40, 'each pulse applies its unit');
});

test('aggregate force (1-A): one bounded set of logical projectiles carries D(N) for N up to 1e8; partial hits, attribution, restore', () => {
  // 5 logical bullets each carrying 1/5 of the aggregate volley damage (the B02 adapter decides D(N) and the split).
  const extra = [ability('agg5', { attackType: 'light', coefficient: 0.2, volley: { count: 5, spreadDeg: 40 }, delivery: proj(40, 30), effects: ['l2effect:direct'] })];
  let projCounts = new Set();
  for (const N of [100, 1e4, 1e6, 1e8]) {
    const D = N * 12; // aggregate effective attack supplied by the squad owner; L2 never multiplies by N again
    const s = session(extra, 5);
    const squad = s.spawn(unitSpec({ label: 'aggregate', team: 'ally', vitals: 'port', x: 0, z: 0, r: 1, attack: D, moveSpeed: 0, abilities: [slot('agg5', false)] }));
    const hero = spawnShooter(s, 'pistol', { auto: false, attack: 7, x: 0.5 });
    // 3 of the 5 fan directions hit wide targets; the outer two miss
    const big = s.spawn(dummy({ z: 10, r: 2.2, hp: 1e15, maxHp: 1e15 }));
    s.activate(squad, 'l2ability:agg5');
    projCounts.add(s.projectiles().length);
    s.activate(hero, 'l2ability:pistol');
    s.drainEvents(); // checkpoint at a drained boundary (P01/B01 own drain/apply/checkpoint ordering)
    const mid = s.snapshot();
    const evA = run(s, ticks(1), { ai: false });
    const B = restoreL2Session({ catalog: fixtureCatalog(extra), snapshot: mid });
    const evB = run(B, ticks(1), { ai: false });
    assert.equal(JSON.stringify(evB), JSON.stringify(evA), 'restore N=' + N);
    const l = s.ledger();
    assert.equal(of(evA, 'hit', { src: squad }).length, 3, 'N=' + N);
    assert.equal(l[squad].damage, 3 * D * 0.2 * TEST_AFFINITY.light.human, 'N=' + N);
    assert.equal(l[hero].damage, 7, 'other sources keep their own attribution');
    assert.equal(s.snapshot().rs, createRng(5).rs, 'no RNG draws proportional to N');
    assert.ok(Number.isFinite(s.entity(big).hp));
  }
  assert.deepEqual([...projCounts], [5], 'logical projectile count independent of N');
});

test('snapshot at fire: source changes after firing do not alter in-flight projectiles; attribution per source', () => {
  const s = session([ability('slow', { attackType: 'light', delivery: proj(5), effects: ['l2effect:direct'] })]);
  const t = s.spawn(dummy({ z: 5, hp: 1000, maxHp: 1000 }));
  const squad = s.spawn(unitSpec({ label: 'aggregate', team: 'ally', vitals: 'port', x: 0, z: 0, attack: 10, moveSpeed: 0, abilities: [slot('slow', false)] }));
  const hero = spawnShooter(s, 'slow', { auto: false, attack: 7, x: 0.2 });
  s.activate(squad, 'l2ability:slow'); s.activate(hero, 'l2ability:slow');
  s.setBase(squad, { attack: 1000 }); // e.g. aggregate strength changed after the shot
  s.remove(hero);                     // source gone: its bullet still lands and is credited
  const ev = run(s, ticks(2), { ai: false });
  assert.equal(s.entity(t).hp, 1000 - 17);
  const l = s.ledger();
  assert.equal(l[squad].damage, 10);
  assert.equal(of(ev, 'retire', { src: hero })[0].ledger.damage, 7, 'removed source credited, then retired');
  assert.equal(of(ev, 'damage').length, 2);
});

test('high-speed projectile sweeps (no tunnelling), first contact wins and same target is never re-hit', () => {
  const s = session([ability('rail', { attackType: 'light', delivery: proj(900, 60, { radius: M(0.01) }), effects: ['l2effect:direct'] }),
    ability('drill', { attackType: 'light', delivery: proj(1, 20, { pierce: { maxTargets: 5, retain: 1 } }), effects: ['l2effect:direct'] })]);
  const thin = s.spawn(dummy({ z: 7.3, r: 0.1, hp: 100, maxHp: 100 })), near = s.spawn(dummy({ z: 20, r: 0.1, hp: 100, maxHp: 100 }));
  const src = spawnShooter(s, 'rail', { auto: false });
  s.activate(src, 'l2ability:rail');
  run(s, 2, { ai: false });
  assert.equal(s.entity(thin).hp, 90); assert.equal(s.entity(near).hp, 100);
  const s2 = session([ability('drill', { attackType: 'light', delivery: proj(1, 20, { pierce: { maxTargets: 5, retain: 1 } }), effects: ['l2effect:direct'] })]);
  const big = s2.spawn(dummy({ z: 2, r: 3, hp: 100, maxHp: 100 }));
  const src2 = spawnShooter(s2, 'drill', { auto: false });
  s2.activate(src2, 'l2ability:drill');
  const ev = run(s2, ticks(5), { ai: false });
  assert.equal(of(ev, 'hit', { tgt: big }).length, 1);
});

test('pierce: max targets and residual damage; dead target lets later shot pass; single kill, overkill excluded', () => {
  const s = session([ability('pierce', { attackType: 'light', delivery: proj(60, 30, { pierce: { maxTargets: 3, retain: 0.5 } }), effects: ['l2effect:direct'] })]);
  const ids = [5, 6, 7, 8].map(z => s.spawn(dummy({ z, r: 0.3, hp: 1000, maxHp: 1000 })));
  const src = spawnShooter(s, 'pierce', { auto: false });
  s.activate(src, 'l2ability:pierce');
  run(s, ticks(1), { ai: false });
  assert.deepEqual(ids.map(i => 1000 - s.entity(i).hp), [10, 5, 2.5, 0]);
  const s2 = session([ability('twin', { attackType: 'light', volley: { count: 2, spreadDeg: 0 }, delivery: proj(30), effects: ['l2effect:direct'] })]);
  const front = s2.spawn(dummy({ z: 4, hp: 3, maxHp: 100 })), back = s2.spawn(dummy({ z: 8, hp: 100, maxHp: 100 }));
  const src2 = spawnShooter(s2, 'twin', { auto: false });
  s2.activate(src2, 'l2ability:twin');
  const ev = run(s2, ticks(1), { ai: false });
  assert.equal(of(ev, 'kill', { tgt: front }).length, 1);
  assert.equal(s2.ledger()[src2].damage, 3 + 10);
  assert.equal(s2.entity(back).hp, 90);
});

test('shape boundaries: single, circle, line (width+length) and cone are inclusive at the edge', () => {
  const extra = [
    ability('blast', { attackType: 'light', targeting: { mode: 'point', select: 'nearest' }, delivery: instant, shape: { kind: 'circle', radius: M(2), maxTargets: 10 }, effects: ['l2effect:direct'] }),
    ability('beam', { attackType: 'light', delivery: instant, shape: { kind: 'line', length: M(10), width: M(2), maxTargets: 10 }, effects: ['l2effect:direct'] }),
    ability('fan', { attackType: 'light', delivery: instant, shape: { kind: 'cone', radius: M(10), angleDeg: 90, maxTargets: 10 }, effects: ['l2effect:direct'] }),
    ability('one', { attackType: 'light', targeting: tgt, delivery: instant, effects: ['l2effect:direct'] }),
  ];
  const hitSet = (key, spots, aim) => {
    const s = session(extra);
    const ids = spots.map(([x, z]) => s.spawn(dummy({ x, z, hp: 100, maxHp: 100 })));
    const src = spawnShooter(s, key, { auto: false });
    assert.equal(s.activate(src, 'l2ability:' + key, aim ? aim(ids) : undefined).ok, true);
    return ids.map(i => s.entity(i).hp < 100);
  };
  assert.deepEqual(hitSet('blast', [[0, 12.5], [0, 12.51], [2.5, 10]], () => ({ x: 0, z: 10 })), [true, false, true]);
  assert.deepEqual(hitSet('beam', [[1.5, 5], [1.51, 5], [0, 10.5], [0, 10.6], [0, -0.5]]), [true, false, true, false, true]);
  assert.deepEqual(hitSet('fan', [[5, 5], [5.1, 5], [-5, 5], [0, 10.5], [0, 10.6]]), [true, false, true, true, false]);
  assert.deepEqual(hitSet('one', [[0, 5], [0, 5.2]], ids => ({ targetId: ids[1] })), [false, true]);
});

test('execute: condition gate, immunity, per-activation limit consumes exactly one chance roll', () => {
  const extra = [effect('exec-sure', { op: { kind: 'execute' }, when: { kind: 'compare', metric: { kind: 'hp-ratio' }, op: 'lte', value: 0.25 } }),
    ability('reaper', { attackType: 'light', coefficient: 0.01, targeting: tgt, delivery: instant, effects: ['l2effect:direct', 'l2effect:exec-sure'] }),
    ability('reaper6', { attackType: 'light', coefficient: 0.01, volley: { count: 6, spreadDeg: 10 }, targeting: tgt, delivery: instant, effects: ['l2effect:direct', 'l2effect:execute'] })];
  const once = (spec, key = 'reaper', seed = 1) => {
    const s = session(extra, seed), t = s.spawn(dummy({ z: 3, maxHp: 100, ...spec })), src = spawnShooter(s, key, { auto: false });
    s.activate(src, 'l2ability:' + key, { targetId: t });
    return { s, t, ev: s.drainEvents() };
  };
  let r = once({ hp: 25.1 }); // 25.1 - 0.1 = 25 -> ratio .25 after direct damage (data order)
  assert.equal(r.s.entity(r.t).alive, false); assert.equal(of(r.ev, 'kill').length, 1); assert.equal(of(r.ev, 'kill')[0].cause, 'execute');
  r = once({ hp: 30 }); assert.equal(r.s.entity(r.t).alive, true);
  r = once({ hp: 10, killable: false }); assert.equal(r.s.entity(r.t).alive, true); assert.equal(of(r.ev, 'kill').length, 0);
  r = once({ hp: 50, killable: false }, 'reaper6', 99);
  assert.equal(r.s.snapshot().rs, 99, 'condition false: no chance roll consumed');
  r = once({ hp: 10, killable: false }, 'reaper6', 99);
  const cursor = createRng(99);
  rand(cursor); // 6 instant hits, one eligible attempt -> exactly one draw
  assert.equal(r.s.snapshot().rs, cursor.rs);
  assert.equal(r.s.entity(r.t).alive, true);
});

test('damage vs heal: heal ignores affinity, emits no hit/struck, clamps at max, never revives; kill once', () => {
  const extra = [ability('patch', { coefficient: 1, targeting: tgt, filter: 'friendly', delivery: instant, effects: ['l2effect:mend'] }),
    ability('thorns', { attackType: 'light', coefficient: 1, targeting: tgt, delivery: instant, effects: ['l2effect:direct'] }),
    ability('smite', { attackType: 'heavy', coefficient: 100, targeting: tgt, range: M(30), delivery: instant, effects: ['l2effect:direct'] })];
  for (const d of DEFENSE_TYPES) {
    const s = session(extra);
    const ally = s.spawn(unitSpec({ label: 'ally', team: 'ally', defense: d, z: 2, hp: 50, maxHp: 100, moveSpeed: 0, reactions: [{ on: 'struck', ability: 'l2ability:thorns' }] }));
    const medic = spawnShooter(s, 'patch', { auto: false });
    s.activate(medic, 'l2ability:patch', { targetId: ally });
    const ev = s.drainEvents();
    assert.equal(s.entity(ally).hp, 60, d);
    assert.equal(of(ev, 'hit').length, 0); assert.equal(of(ev, 'activate').length, 1);
  }
  const s = session(extra);
  const ally = s.spawn(unitSpec({ label: 'ally', team: 'ally', z: 2, hp: 95, maxHp: 100, moveSpeed: 0 }));
  const medic = spawnShooter(s, 'patch', { auto: false });
  s.activate(medic, 'l2ability:patch', { targetId: ally });
  assert.equal(s.entity(ally).hp, 100); assert.equal(s.ledger()[medic].healing, 5);
  run(s, ticks(1), { ai: false });
  assert.equal(s.activate(medic, 'l2ability:patch', { targetId: ally }).ok, true);
  assert.equal(of(s.drainEvents(), 'heal').length, 0, 'full hp: no heal event');
  // killer (lower id) and healer (higher id) act in the same tick: dead ally is not healed or revived
  const s2 = session(extra);
  const weak = s2.spawn(unitSpec({ label: 'ally', team: 'ally', z: 2, hp: 40, maxHp: 100, moveSpeed: 0 }));
  s2.spawn(unitSpec({ label: 'foe', team: 'enemy', z: 10, attack: 10, moveSpeed: 0, abilities: [slot('smite')] }));
  s2.spawn(unitSpec({ label: 'medic', team: 'ally', z: 0, attack: 10, moveSpeed: 0, abilities: [slot('healgun')] }));
  const ev = run(s2, 3, { ai: false });
  assert.equal(of(ev, 'kill', { tgt: weak }).length, 1);
  assert.equal(of(ev, 'heal').length, 0);
  assert.equal(s2.entity(weak), undefined);
});

test('statuses: periodic tick count, refresh extends, stack caps, ignore keeps, stats/restrictions expire', () => {
  const extra = [effect('stoic', { op: { kind: 'stat', stat: 'moveSpeed', multiplier: 0.5 }, duration: S(2), stacking: { policy: 'ignore', max: 1 } }),
    ...['burn', 'toxin', 'chill', 'stoic', 'stun'].map(k => ability('apply-' + k, { ...(k === 'burn' || k === 'toxin' ? { attackType: 'light' } : {}), coefficient: 0.000001, period: S(0.1), targeting: tgt, delivery: instant, effects: ['l2effect:' + k] }))];
  const fresh = key => { const s = session(extra); const t = s.spawn(dummy({ z: 3, hp: 1000, maxHp: 1000, moveSpeed: 2, abilities: [slot('burst')], attack: 5 })); const src = spawnShooter(s, 'apply-' + key, { auto: false, attack: 20 }); return { s, t, src, go: () => s.activate(src, 'l2ability:apply-' + key, { targetId: t }) }; };
  // burn: attack basis 20*0.05=1 x light/human 1 per 0.5s for 3s = 6 ticks; refresh at 2s extends to 5s = 10 ticks
  let { s, t, go } = fresh('burn');
  go(); let ev = run(s, ticks(4), { ai: false });
  assert.equal(of(ev, 'damage', { cause: 'status' }).length, 6); assert.equal(of(ev, 'status', { op: 'expire' }).length, 1);
  ({ s, t, go } = fresh('burn')); go(); ev = run(s, ticks(2), { ai: false }); go(); ev.push(...run(s, ticks(4), { ai: false }));
  assert.equal(of(ev, 'damage', { cause: 'status' }).length, 10);
  // toxin from one source refreshes a single instance
  ({ s, t, go } = fresh('toxin')); for (let i = 0; i < 4; i++) { go(); run(s, ticks(0.1), { ai: false }); }
  assert.equal(s.entity(t).statuses.length, 1); assert.equal(s.entity(t).statuses[0].stacks, 1);
  // chill multiplies moveSpeed then expires; ignore keeps the first instance's timer
  ({ s, t, go } = fresh('chill')); go(); assert.equal(s.entity(t).moveSpeed, 0.8); run(s, ticks(2.1), { ai: false }); assert.equal(s.entity(t).moveSpeed, 2);
  ({ s, t, go } = fresh('stoic')); go(); run(s, ticks(1), { ai: false }); go();
  assert.ok(Math.abs(s.entity(t).statuses[0].remaining - 1) < 1e-9);
  // stun blocks auto/manual attacks and cancels pending burst shots
  ({ s, t, go } = fresh('stun'));
  const foe = t; s.setBase(foe, { attack: 5 });
  s.place(foe, 0, 3);
  run(s, 1, { ai: false }); // foe starts its burst at the shooter (ally at 0,0 within range)
  go();
  ev = run(s, ticks(0.9), { ai: false });
  assert.equal(of(ev, 'activate', { src: foe }).length, 0);
  assert.equal(s.entity(foe).canAttack, false);
  assert.equal(s.activate(foe, 'l2ability:burst').reason, 'restricted');
  assert.equal(s.ledger()[foe].shots, 1, 'burst shots 2/3 cancelled by stun');
});

test('trigger bases and limits: activation vs projectile vs hit vs kill; per-activation and target cooldown', () => {
  const extra = [
    effect('heat', { trigger: 'projectile', to: 'self', op: { kind: 'stat', stat: 'attackSpeed', multiplier: 0.95 }, duration: S(5), stacking: { policy: 'stack', max: 10 } }),
    effect('focus', { trigger: 'activation', to: 'self', op: { kind: 'stat', stat: 'attack', multiplier: 1.1 }, duration: S(5), stacking: { policy: 'stack', max: 10 } }),
    effect('fervor', { trigger: 'kill', to: 'self', op: { kind: 'stat', stat: 'attackSpeed', multiplier: 1.2 }, duration: S(5), stacking: { policy: 'stack', max: 5 } }),
    ability('pellets', { attackType: 'shotgun', volley: { count: 5, spreadDeg: 8 }, delivery: proj(30, 10), effects: ['l2effect:direct', 'l2effect:heat', 'l2effect:focus', 'l2effect:stun', 'l2effect:fervor'] }),
  ];
  const s = session(extra);
  const t = s.spawn(dummy({ z: 4, r: 1, hp: 1000, maxHp: 1000 }));
  const a = s.spawn(dummy({ x: 6, z: 4, r: 0.3, hp: 1, maxHp: 1 })), b = s.spawn(dummy({ x: -6, z: 4, r: 0.3, hp: 1, maxHp: 1 }));
  const src = spawnShooter(s, 'pellets', { auto: false });
  s.activate(src, 'l2ability:pellets');
  let ev = run(s, ticks(0.5), { ai: false });
  const st = Object.fromEntries(s.entity(src).statuses.map(x => [x.effect, x.stacks]));
  assert.equal(st['l2effect:heat'], 5); assert.equal(st['l2effect:focus'], 1);
  assert.equal(of(ev, 'hit', { tgt: t }).length, 5, '5 pellets hit');
  assert.equal(of(ev, 'status', { tgt: t, effect: 'l2effect:stun' }).length, 1, 'stun once per activation');
  // second volley 1s later: stun still on target cooldown (3s)
  run(s, ticks(0.6), { ai: false });
  s.activate(src, 'l2ability:pellets');
  ev = run(s, ticks(0.5), { ai: false });
  assert.equal(of(ev, 'status', { tgt: t, effect: 'l2effect:stun' }).length, 0);
  // kill trigger: kill two 1hp targets with manual shots -> fervor 2 stacks
  const s2 = session(extra);
  const k1 = s2.spawn(dummy({ x: 0, z: 3, hp: 1, maxHp: 1 }));
  const src2 = spawnShooter(s2, 'pellets', { auto: false });
  s2.activate(src2, 'l2ability:pellets'); run(s2, ticks(1.1), { ai: false });
  s2.spawn(dummy({ x: 0, z: 3, hp: 1, maxHp: 1 }));
  s2.activate(src2, 'l2ability:pellets'); run(s2, ticks(0.5), { ai: false });
  assert.equal(s2.entity(src2).statuses.find(x => x.effect === 'l2effect:fervor').stacks, 2);
  assert.equal(s2.entity(k1), undefined);
});

test('struck/contact reactions reuse abilities, obey cooldown and never cascade', () => {
  const extra = [ability('thorns', { attackType: 'light', targeting: tgt, range: M(50), delivery: instant, effects: ['l2effect:direct'] }),
    ability('poke', { attackType: 'light', targeting: tgt, range: M(50), delivery: instant, effects: ['l2effect:direct'] })];
  const s = session(extra);
  const ally = s.spawn(unitSpec({ label: 'a', team: 'ally', z: 0, hp: 100, maxHp: 100, attack: 10, moveSpeed: 0, abilities: [slot('poke', false)], reactions: [{ on: 'struck', ability: 'l2ability:thorns' }] }));
  const foe = s.spawn(unitSpec({ label: 'b', z: 5, hp: 100, maxHp: 100, attack: 3, moveSpeed: 0, reactions: [{ on: 'struck', ability: 'l2ability:thorns' }] }));
  s.activate(ally, 'l2ability:poke', { targetId: foe });
  const ev = s.drainEvents();
  assert.equal(of(ev, 'activate').length, 2, 'one poke + one reaction, no ping-pong');
  assert.equal(s.entity(foe).hp, 90); assert.equal(s.entity(ally).hp, 97);
  // contact: biter overlapping squad aggregate -> period-limited bites onto a port target
  const s2 = session();
  const squad = s2.spawn(unitSpec({ label: 'agg', team: 'ally', vitals: 'port', z: 0, r: 1, attack: 0, moveSpeed: 0 }));
  s2.spawn(unitSpec({ label: 'biter', z: 1.2, r: 0.5, attack: 4, moveSpeed: 0, reactions: [{ on: 'contact', ability: 'l2ability:bite' }] }));
  const ev2 = run(s2, ticks(3), { ai: false });
  const port = of(ev2, 'port', { tgt: squad });
  assert.equal(port.length, 3); assert.ok(port.every(p => p.mode === 'damage' && p.amount === 4 * TEST_AFFINITY.light.human));
  assert.equal(s2.entity(squad).hp, null, 'port vitals are owned outside L2');
});

test('filters: hostile shots pass allies, friendly abilities never touch hostiles, self filter', () => {
  const s = session();
  const blocker = s.spawn(unitSpec({ label: 'ally', team: 'ally', z: 3, hp: 100, maxHp: 100, moveSpeed: 0 }));
  const foe = s.spawn(dummy({ z: 10, hp: 100, maxHp: 100 }));
  spawnShooter(s, 'pistol');
  run(s, ticks(1), { ai: false });
  assert.equal(s.entity(blocker).hp, 100); assert.ok(s.entity(foe).hp < 100);
  const s2 = session();
  s2.spawn(dummy({ z: 3, hp: 10, maxHp: 100 }));
  const medic = spawnShooter(s2, 'healgun');
  run(s2, ticks(2), { ai: false });
  assert.equal(s2.ledger()[medic].activations, 0, 'no wounded friendly: no activation');
  const s3 = session([ability('selfmend', { coefficient: 1, targeting: { mode: 'self' }, filter: 'self', delivery: instant, shape: { kind: 'circle', radius: M(5), maxTargets: 5 }, effects: ['l2effect:mend'] })]);
  const me = s3.spawn(unitSpec({ label: 'me', team: 'ally', z: 0, hp: 50, maxHp: 100, attack: 10, moveSpeed: 0, abilities: [slot('selfmend', false)] }));
  const pal = s3.spawn(unitSpec({ label: 'pal', team: 'ally', z: 1, hp: 50, maxHp: 100, moveSpeed: 0 }));
  s3.activate(me, 'l2ability:selfmend');
  assert.equal(s3.entity(me).hp, 60); assert.equal(s3.entity(pal).hp, 50);
});

test('determinism: same seed/input same result; seeds matter for chance; interleaved sessions are isolated', () => {
  const a = summarize('gas', scenario('gas', { seed: 5 })), b = summarize('gas', scenario('gas', { seed: 5 }));
  assert.deepEqual(a, b);
  const ra = scenario('executioner', { seed: 3 }), rb = scenario('executioner', { seed: 3 });
  assert.equal(JSON.stringify(ra.events), JSON.stringify(rb.events));
  const digests = new Set([1, 2, 3, 4, 5, 6, 7, 8].map(seed => scenario('executioner', { seed }).session.digest()));
  assert.ok(digests.size > 1, 'chance effect consumes the session seed');
  // interleave two sessions tick-by-tick vs isolated runs
  const mk = (seed, key) => { const s = session([], seed); enemyPack(s); spawnShooter(s, key, { attack: 20 }); return s; };
  const iso1 = mk(11, 'shotgun'), iso2 = mk(12, 'executioner');
  run(iso1, 300); run(iso2, 300);
  const x1 = mk(11, 'shotgun'), x2 = mk(12, 'executioner');
  for (let i = 0; i < 300; i++) { run(x1, 1); run(x2, 1); }
  assert.equal(x1.digest(), iso1.digest()); assert.equal(x2.digest(), iso2.digest());
});

test('snapshot/restore mid-battle: in-flight projectiles, pending bursts/pulses, statuses, gates restore exactly', () => {
  const build = () => {
    const s = session([], 21);
    enemyPack(s, { rows: 3, cols: 4, z0: 6, hp: 300 });
    s.spawn(unitSpec({ label: 'enemy-gunner', z: 14, attack: 3, moveSpeed: 0, abilities: [slot('spit')], reactions: [{ on: 'contact', ability: 'l2ability:bite' }] }));
    for (const [k, x] of [['burst', -2], ['mortar', -1], ['gas', 0], ['flamer', 1], ['sniper', 2], ['executioner', 3], ['frost', -3], ['shock', 4]])
      s.spawn(unitSpec({ label: 'src', team: 'ally', x, z: 0, hp: 200, maxHp: 200, attack: 15, moveSpeed: 0, abilities: [slot(k)], reactions: [{ on: 'struck', ability: 'l2ability:bite' }] }));
    return s;
  };
  const A = build();
  run(A, 95);
  const snap = A.snapshot();
  assert.ok(snap.projectiles.length > 0, 'projectiles in flight');
  assert.ok(snap.queue.length > 0, 'pending bursts/pulses');
  assert.ok(snap.entities.some(e => e.st.length), 'active statuses');
  assert.ok(Object.keys(snap.gates).length > 0, 'cooldown gates');
  const evA = run(A, 400);
  const B = restoreL2Session({ catalog: fixtureCatalog(), snapshot: JSON.parse(JSON.stringify(snap)) });
  const evB = run(B, 400);
  assert.equal(JSON.stringify(evB), JSON.stringify(evA));
  assert.equal(B.digest(), A.digest());
  assert.deepEqual(B.ledger(), A.ledger());
  // restore admission
  assert.throws(() => restoreL2Session({ catalog: fixtureCatalog([ability('extra', { attackType: 'light', delivery: instant, targeting: tgt, effects: ['l2effect:direct'] })]), snapshot: snap }), ValidationError);
  assert.throws(() => restoreL2Session({ catalog: fixtureCatalog(), snapshot: { ...snap, v: 99 } }), ValidationError);
  assert.throws(() => restoreL2Session({ catalog: fixtureCatalog(), snapshot: { ...snap, rs: -1 } }), ValidationError);
});

test('runtime admission: spawn/commands reject invalid input; manual activation reasons', () => {
  const s = session();
  const bad = o => assert.throws(() => s.spawn(unitSpec(o)), ValidationError);
  bad({ abilities: [slot('nope')] }); bad({ x: NaN }); bad({ extra: 1 }); bad({ hp: 200 }); bad({ defense: 'armor' }); bad({ team: 'neutral' });
  bad({ reactions: [{ on: 'struck', ability: 'l2ability:pistol' }] }); bad({ abilities: [slot('pistol'), slot('pistol')] });
  assert.throws(() => s.spawn({ ...unitSpec({ vitals: 'port' }), hp: 5 }), ValidationError);
  const src = spawnShooter(s, 'sniper', { auto: false });
  const foe = s.spawn(dummy({ z: 100 }));
  assert.equal(s.activate(src, 'l2ability:pistol').reason, 'unknown-ability');
  assert.equal(s.activate(src, 'l2ability:sniper', { targetId: 999 }).reason, 'invalid-aim');
  assert.equal(s.activate(src, 'l2ability:sniper', { targetId: foe }).reason, 'out-of-range');
  assert.equal(s.activate(src, 'l2ability:sniper', { targetId: src }).reason, 'invalid-aim', 'hostile filter excludes self');
  assert.throws(() => s.setBase(src, { attack: -1 }), ValidationError);
  assert.throws(() => s.setBase(src, { armor: 1 }), ValidationError);
  assert.throws(() => createL2Session({ catalog: fixtureCatalog(), affinity: 'l2affinity:none', seed: 1 }), CatalogError);
  assert.throws(() => createL2Session({ catalog: fixtureCatalog(), affinity: AFFINITY_ID, seed: -1 }), ValidationError);
});

test('mortar commits the point at fire: a target that leaves the area is not hit; late arrival is', () => {
  const s = session();
  const foe = s.spawn(dummy({ z: 10, hp: 100, maxHp: 100 }));
  const src = spawnShooter(s, 'mortar', { auto: false });
  s.activate(src, 'l2ability:mortar', { x: 0, z: 10 });
  s.place(foe, 0, 14);
  const late = s.spawn(dummy({ z: 25, hp: 100, maxHp: 100 }));
  run(s, ticks(1), { ai: false });
  s.place(late, 0, 10.5);
  run(s, ticks(0.5), { ai: false });
  assert.equal(s.entity(foe).hp, 100); assert.ok(s.entity(late).hp < 100);
});

test('representatives: all 18 run as data-only combinations with their characteristic outcome', () => {
  const r = Object.fromEntries(REPRESENTATIVE.map(k => [k, scenario(k)]));
  const L = k => r[k].ledger[r[k].src], ev = (k, t, x) => of(r[k].events, t, x);
  for (const k of REPRESENTATIVE.filter(k => !['healgun', 'healzone', 'warcry'].includes(k))) assert.ok(L(k).damage > 0, k);
  assert.ok(L('rifle').activations > L('pistol').activations);
  assert.ok(L('machinegun').shots >= 2 * L('machinegun').activations - 1);
  assert.equal(L('burst').shots, 3 * L('burst').activations - (L('burst').shots % 3 ? 3 - (L('burst').shots % 3) : 0));
  assert.ok(L('shotgun').shots === 6 * L('shotgun').activations);
  assert.ok(L('sniper').hits > L('sniper').shots, 'sniper pierces');
  assert.ok(L('rocket').hits > L('rocket').shots, 'rocket splash');
  assert.ok(L('mortar').hits > 0 && ev('mortar', 'activate').length > 0);
  assert.ok(L('laser').hits > 0);
  assert.ok(ev('flamer', 'damage', { cause: 'status' }).length > 0);
  assert.ok(ev('frost', 'status', { op: 'apply' }).length > 0);
  assert.ok(ev('gas', 'damage', { cause: 'status' }).length > 0);
  assert.ok(ev('shock', 'status', { effect: 'l2effect:stun' }).length > 0);
  assert.ok(ev('impact', 'displace').length > 0);
  assert.ok(ev('executioner', 'kill').length > 0);
  assert.ok(L('healgun').healing > 0 && L('healzone').healing > 0);
  assert.ok(ev('warcry', 'status', { effect: 'l2effect:rally' }).length >= 4);
});

test('new ability/effect IDs and a new source kind run without engine changes', () => {
  const extra = [effect('zz-novel-daze', { op: { kind: 'restrict', move: true, attack: false }, duration: S(0.5), stacking: { policy: 'refresh', max: 1 } }),
    ability('zz-novel-drone-cannon', { attackType: 'sniper', coefficient: 2, targeting: tgt, delivery: proj(20, 20), shape: { kind: 'circle', radius: M(1.5), maxTargets: 4 }, effects: ['l2effect:direct', 'l2effect:zz-novel-daze', 'l2effect:push'] })];
  const s = session(extra);
  enemyPack(s);
  const drone = s.spawn(unitSpec({ label: 'zz-novel-drone', team: 'ally', defense: 'building', z: 0, attack: 25, moveSpeed: 0, abilities: [slot('zz-novel-drone-cannon')] }));
  const ev = run(s, ticks(4));
  assert.ok(s.ledger()[drone].damage > 0); assert.ok(of(ev, 'displace').length > 0);
  const src = ['engine.js', 'contracts.js', 'geometry.js'].map(f => readFileSync(new URL('../../assets/battle/l2/' + f, import.meta.url), 'utf8')).join('\n');
  const keys = [...REPRESENTATIVE, 'bite', 'spit', 'direct', 'mend', 'chill', 'toxin', 'stun', 'rally', 'zz-novel'];
  for (const k of keys.filter(k => !ATTACK_TYPES.includes(k))) assert.ok(!new RegExp('[\'"`]' + k + '[\'"`]').test(src), 'engine mentions fixture key ' + k);
  assert.ok(!/l2(ability|effect|affinity):[a-z0-9]/.test(src), 'no concrete content IDs');
  assert.ok(!/\.label\s*[!=]==\s*['"]|['"]\s*[!=]==\s*\w+\.label|switch\s*\(\s*\w+\.label/.test(src.replaceAll('typeof spec.label', '')), 'labels are never compared with content values');
  assert.ok(!/Math\.random|Date\.now|performance\.now|document|window/.test(src), 'no ambient entropy/clock/DOM');
});

test('product isolation: L2 imports only kernel/catalog; product graph does not reach battle/l2', () => {
  const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
  for (const f of ['engine.js', 'contracts.js', 'geometry.js']) {
    const text = readFileSync(path.join(root, 'assets/battle/l2', f), 'utf8');
    for (const m of text.matchAll(/^\s*import\s[^;]*?from\s+'([^']+)'/gm))
      assert.ok(/^\.\/[a-z]+\.js$|^\.\.\/\.\.\/kernel\/|^\.\.\/\.\.\/catalog\/compile\.js$/.test(m[1]), f + ' imports ' + m[1]);
  }
  const seen = new Set();
  const walk = rel => {
    if (seen.has(rel)) return; seen.add(rel);
    for (const m of readFileSync(path.join(root, rel), 'utf8').matchAll(/^\s*import\s[^;]*?from\s+'(\.[^']+)'/gm)) walk(path.posix.normalize(path.posix.join(path.posix.dirname(rel), m[1])));
  };
  walk('assets/main.js');
  assert.ok(seen.size > 10);
  for (const f of seen) assert.ok(!f.includes('battle/l2/'), 'product imports ' + f);
  assert.ok(!readFileSync(path.join(root, 'sw.js'), 'utf8').includes('battle/l2'), 'not in SW shell (not a product file yet)');
});

test('E02-03 periodic damage groups: same group strongest only (credited to its source), other groups add, independent expiry', () => {
  const dot = (key, group, sec) => effect(key, { op: { kind: 'hp', mode: 'damage', basis: 'attack', factor: 1 }, duration: S(sec), interval: S(0.5), stacking: { policy: 'refresh', max: 1 }, group });
  const apply = key => ability('a-' + key, { attackType: 'light', coefficient: 0.000001, targeting: tgt, range: M(50), delivery: instant, effects: ['l2effect:' + key] });
  const extra = [dot('fireA', 'fire', 2), dot('fireB', 'fire', 1), dot('acid', 'acid', 2), apply('fireA'), apply('fireB'), apply('acid')];
  const setup = () => {
    const s = session(extra);
    const t = s.spawn(dummy({ z: 5, hp: 1e6, maxHp: 1e6 }));
    const weak = s.spawn(unitSpec({ label: 'w', team: 'ally', x: 0, z: 0, attack: 5, moveSpeed: 0, abilities: [slot('a-fireA', false), slot('a-fireB', false), slot('a-acid', false)] }));
    const strong = s.spawn(unitSpec({ label: 's', team: 'ally', x: 1, z: 0, attack: 15, moveSpeed: 0, abilities: [slot('a-fireA', false), slot('a-fireB', false)] }));
    const other = s.spawn(unitSpec({ label: 'o', team: 'ally', x: 2, z: 0, attack: 7.5, moveSpeed: 0, abilities: [slot('a-acid', false)] }));
    return { s, t, weak, strong, other };
  };
  const statusDmg = (ev, src) => of(ev, 'damage', { cause: 'status' }).filter(e => src === undefined || e.src === src).reduce((a, e) => a + e.amount, 0);
  // DPS 10 (weak) then DPS 30 (strong, different effect id, same group): only 30/s, credited to strong; acid DPS 15 adds -> 45/s
  let { s, t, weak, strong, other } = setup();
  s.activate(weak, 'l2ability:a-fireA', { targetId: t });
  s.activate(strong, 'l2ability:a-fireB', { targetId: t });
  s.activate(other, 'l2ability:a-acid', { targetId: t });
  let ev = run(s, ticks(1.05), { ai: false });
  assert.equal(statusDmg(ev, weak), 0); assert.equal(statusDmg(ev, strong), 30); assert.equal(statusDmg(ev, other), 15);
  assert.equal(statusDmg(ev), 45, '1s: fire 30 + acid 15');
  // strong (1s) expired; suppressed weak instance (2s) resumes on its own timer
  ev = run(s, ticks(1), { ai: false });
  assert.equal(statusDmg(ev, strong), 0); assert.equal(statusDmg(ev, weak), 10); assert.equal(statusDmg(ev, other), 15);
  // a weaker later application never overwrites the stronger one (reverse order)
  ({ s, t, weak, strong } = setup());
  s.activate(strong, 'l2ability:a-fireA', { targetId: t });
  s.activate(weak, 'l2ability:a-fireA', { targetId: t });
  assert.equal(s.entity(t).statuses.length, 2, 'separate instances per source');
  ev = run(s, ticks(1.05), { ai: false });
  assert.equal(statusDmg(ev, strong), 30); assert.equal(statusDmg(ev, weak), 0);
  // checkpoint mid-way reproduces suppression/expiry exactly
  ({ s, t, weak, strong, other } = setup());
  s.activate(weak, 'l2ability:a-fireA', { targetId: t }); s.activate(strong, 'l2ability:a-fireB', { targetId: t });
  run(s, ticks(0.6), { ai: false });
  const snap = s.snapshot(), a = run(s, ticks(2), { ai: false });
  const b = run(restoreL2Session({ catalog: fixtureCatalog(extra), snapshot: snap }), ticks(2), { ai: false });
  assert.equal(JSON.stringify(b), JSON.stringify(a));
});

test('E02-01 no hang: one-step intervals terminate with exact counts; repeated rules progress', () => {
  const extra = [effect('fast-dot', { op: { kind: 'hp', mode: 'damage', basis: 'flat', factor: 1 }, duration: S(1), interval: S(1 / 60), stacking: { policy: 'refresh', max: 1 }, group: 'fast' }),
    ability('fast', { attackType: 'light', period: S(1 / 60), targeting: tgt, delivery: { kind: 'area', delay: S(0), pulses: 30, interval: S(1 / 60), anchor: 'fixed' }, shape: { kind: 'circle', radius: M(1), maxTargets: 1 }, effects: ['l2effect:fast-dot'] })];
  const s = session(extra);
  const t = s.spawn(dummy({ z: 3, hp: 1e6, maxHp: 1e6 }));
  const src = spawnShooter(s, 'fast', { auto: false });
  s.activate(src, 'l2ability:fast', { targetId: t });
  const t0 = Date.now();
  const ev = run(s, ticks(3), { ai: false });
  assert.ok(Date.now() - t0 < 2000);
  const n = of(ev, 'damage', { cause: 'status' }).length;
  assert.ok(n >= 59 && n <= 90, 'one application per step while refreshed: ' + n);
});

test('E02-05/06 moving targets: fixed point does not follow; continuous move is swept, teleport is not', () => {
  const extra = [ability('rail', { attackType: 'light', delivery: proj(600, 40, { radius: M(0.02) }), effects: ['l2effect:direct'] })];
  for (const [how, expect] of [['move', 990], ['place', 1000]]) {
    const s = session(extra);
    const t = s.spawn(dummy({ x: -0.1, z: 5, r: 0.02, hp: 1000, maxHp: 1000 }));
    const src = spawnShooter(s, 'rail', { auto: false });
    s.activate(src, 'l2ability:rail');
    s[how](t, 0.1, 5); // crosses the bullet line during this step
    s.step();
    assert.equal(s.entity(t).hp, expect, how);
  }
});

test('E02 §0 stun policy: source-bound spray/aura and unfired burst stop for good; fixed area, fired projectile continue', () => {
  const area = (pulses, anchor) => ({ kind: 'area', delay: S(0), pulses, interval: S(0.2), anchor });
  const extra = [
    effect('daze', { op: { kind: 'restrict', move: false, attack: true }, duration: S(0.3), stacking: { policy: 'refresh', max: 1 } }),
    ability('apply-daze', { coefficient: 0, targeting: tgt, delivery: instant, effects: ['l2effect:daze'] }),
    ability('spray', { attackType: 'light', period: S(100), targeting: { mode: 'self' }, delivery: area(10, 'source'), shape: { kind: 'circle', radius: M(5), maxTargets: 4 }, effects: ['l2effect:direct'] }),
    ability('pool', { attackType: 'light', period: S(100), targeting: { mode: 'point', select: 'nearest' }, delivery: area(10, 'fixed'), shape: { kind: 'circle', radius: M(3), maxTargets: 4 }, effects: ['l2effect:direct'] }),
    ability('tri', { attackType: 'light', period: S(100), targeting: tgt, burst: { count: 5, interval: S(0.2) }, delivery: instant, effects: ['l2effect:direct'] }),
    ability('slow', { attackType: 'light', period: S(100), delivery: proj(2, 20), effects: ['l2effect:direct'] }),
  ];
  const cases = { spray: [10, 2], pool: [10, 10], tri: [5, 2], slow: [1, 1] };
  for (const [key, [free, stunned]] of Object.entries(cases)) {
    for (const stun of [false, true]) {
      for (const viaRestore of stun ? [false, true] : [false]) {
        let s = session(extra);
        const t = s.spawn(dummy({ z: 3, hp: 1e6, maxHp: 1e6 }));
        const src = spawnShooter(s, key, { auto: false });
        const stunner = s.spawn(dummy({ x: 8, z: 0, attack: 1, abilities: [slot('apply-daze', false)] }));
        const aim = key === 'pool' ? { x: 0, z: 3 } : key === 'tri' ? { targetId: t } : undefined;
        assert.equal(s.activate(src, 'l2ability:' + key, aim).ok, true, key);
        run(s, ticks(0.3), { ai: false });
        if (stun) {
          assert.equal(s.activate(stunner, 'l2ability:apply-daze', { targetId: src }).ok, true);
          assert.equal(s.entity(src).canAttack, false);
        }
        if (viaRestore) s = restoreL2Session({ catalog: fixtureCatalog(extra), snapshot: s.snapshot() });
        run(s, ticks(3), { ai: false });
        assert.equal(s.entity(src).canAttack, true, 'stun expired');
        assert.equal(s.ledger()[src].byAbility['l2ability:' + key].hits, stun ? stunned : free, `${key} stun=${stun} restore=${viaRestore}`);
      }
    }
  }
});

test('E02-07 numeric bounds: non-finite/overflow input rejected before state change; derived values saturate finite', () => {
  const s = session();
  const before = s.digest();
  assert.throws(() => s.spawn(unitSpec({ attack: Number.MAX_VALUE })), ValidationError);
  assert.throws(() => s.spawn(unitSpec({ hp: 1e16, maxHp: 1e16 })), ValidationError);
  assert.equal(s.digest(), before, 'rejected spawn changes nothing');
  const src = spawnShooter(s, 'warcry', { auto: false, attack: 1e15 });
  assert.throws(() => s.setBase(src, { attack: 1e16 }), ValidationError);
  assert.throws(() => s.setBase(src, { attackSpeed: Infinity }), ValidationError);
  s.activate(src, 'l2ability:warcry');
  assert.ok(Number.isFinite(s.entity(src).attack));
  const snap = s.snapshot();
  assert.deepEqual(JSON.parse(JSON.stringify(snap)), snap);
  assert.throws(() => restoreL2Session({ catalog: fixtureCatalog(), snapshot: { ...snap, t: Infinity } }), ValidationError);
});

test('E02-08 one activation per ability slot per tick for manual and auto, regardless of period/attack speed', () => {
  const extra = [ability('spam', { attackType: 'light', period: S(1 / 60), targeting: tgt, delivery: instant, effects: ['l2effect:direct'] })];
  const s = session(extra);
  const t = s.spawn(dummy({ z: 3, hp: 1e9, maxHp: 1e9 }));
  const src = spawnShooter(s, 'spam', { auto: false, attackSpeed: 1000 });
  const ok = Array.from({ length: 6 }, () => s.activate(src, 'l2ability:spam', { targetId: t }).ok);
  assert.deepEqual(ok, [true, false, false, false, false, false]);
  s.step();
  assert.equal(s.activate(src, 'l2ability:spam', { targetId: t }).ok, true);
  const s2 = session(extra);
  s2.spawn(dummy({ z: 3, hp: 1e9, maxHp: 1e9 }));
  const auto = spawnShooter(s2, 'spam', { attackSpeed: 1000 });
  const ev = run(s2, 60, { ai: false });
  assert.equal(of(ev, 'activate', { src: auto }).length, 60);
  assert.equal(s2.activate(auto, 'l2ability:spam', { targetId: s2.ids()[0] }).reason, 'cooldown', 'auto already fired this tick');
});

test('E02-09 ledger retention: retired sources fold into per-label aggregates after their last projectile/status', () => {
  const s = session([ability('slow', { attackType: 'light', delivery: proj(5), effects: ['l2effect:direct'] })]);
  const t = s.spawn(dummy({ z: 5, hp: 1e9, maxHp: 1e9 }));
  const g = spawnShooter(s, 'slow', { auto: false, label: 'gunner' });
  s.activate(g, 'l2ability:slow'); s.remove(g);
  run(s, 3, { ai: false });
  assert.ok(s.ledger()[g], 'kept while its projectile is in flight');
  const ev = run(s, ticks(2), { ai: false });
  assert.equal(s.ledger()[g], undefined);
  const retire = of(ev, 'retire', { src: g })[0];
  assert.equal(retire.ledger.damage, 10); assert.equal(s.retired().gunner.damage, 10);
  for (let round = 0; round < 5; round++) {
    for (let i = 0; i < 2000; i++) s.remove(s.spawn(dummy({ label: 'churn', z: 50 })));
    s.step(); s.drainEvents();
  }
  assert.ok(Object.keys(s.ledger()).length <= s.ids().length, 'ledger bounded by live entities');
  assert.equal(s.retired().churn.entities, 10000);
  assert.ok(JSON.stringify(s.snapshot()).length < 10000, 'checkpoint does not grow with history');
  assert.equal(s.entity(t).hp, 1e9 - 10);
});
