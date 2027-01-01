// CD-E01 L2 engine unit/contract tests. Run: node --test squad/tests/ar-cd-e01/unit.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { DT, ValidationError } from '../../assets/kernel/contracts.js';
import { createRng, rand } from '../../assets/kernel/rng.js';
import { CatalogError } from '../../assets/catalog/compile.js';
import { createL2Session, restoreL2Session, MAX_RETIRED_LABELS, MAX_PENDING } from '../../assets/battle/l2/engine.js';
import { DEFENSE_TYPES, compileL2Catalog, guidanceOf, MAX_LENGTH, MAX_SHOTS_PER_ACTIVATION, MAX_SUSTAINED_WORK, l2Contracts, L2_RULES_VERSION } from '../../assets/battle/l2/contracts.js';
import { compileCatalog } from '../../assets/catalog/compile.js';
import { createGrid } from '../../assets/battle/l2/geometry.js';
import { fixtureCatalog, fixtureDefinitions, AFFINITY_ID, INITIAL_AFFINITY_ID, TEST_AFFINITY, INITIAL_AFFINITY, ATTACK_CLASSES, unitSpec, slot, ability, effect, REPRESENTATIVE, EXTENDED } from './fixtures.mjs';
import { run, scenario, summarize, enemyPack } from './harness.mjs';
import { createSquadAdapter, deathChance } from './adapter.mjs';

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
  const rowOf = (ds, a) => ds.find(d => d.id === AFFINITY_ID).data.rows.find(r => r.attack === 'l2attack:' + a);
  const table = ds => ds.find(d => d.id === AFFINITY_ID).data.rows;
  rejects((ds) => { delete rowOf(ds, 'sniper').building; }, 'REQUIRED', 'affinity cell missing');
  // 5x4 attack classes are Catalog data: missing / duplicate / unregistered class rows are rejected
  rejects((ds) => { const t = table(ds); t.splice(t.indexOf(rowOf(ds, 'rifle')), 1); }, 'REQUIRED', 'affinity misses a registered class');
  rejects((ds) => { table(ds).push({ ...rowOf(ds, 'light') }); }, 'DUPLICATE_REF', 'affinity lists a class twice');
  rejects((ds) => { rowOf(ds, 'rifle').attack = 'l2attack:laserbeam'; }, 'REF_MISSING', 'affinity row of an unregistered class');
  rejects((ds, a) => { a('pistol').attackType = 'l2attack:laserbeam'; }, 'REF_MISSING', 'ability with an unregistered class');
  rejects((ds) => { rowOf(ds, 'heavy').large = 101; }, 'RANGE', 'affinity cell bound');
  rejects((ds, a) => { a('pistol').coefficient = NaN; }, 'INVALID_VALUE', 'nonfinite');
  rejects((ds, a) => { a('pistol').damageLabels = [{label:'new',value:0.5},{label:'new',value:0.9}]; }, 'DUPLICATE_REF', 'damage label listed twice');
  rejects((ds, a) => { a('pistol').delivery = { kind: 'homing' }; }, 'RULE_KIND', 'unregistered delivery');
  rejects((ds, a) => { a('pistol').unknown = 1; }, 'UNKNOWN_FIELD', 'unknown field');
  rejects((ds, a, e) => { delete e('execute').when; }, 'COMBINATION', 'execute without condition');
  rejects((ds, a) => { a('rocket').targeting = { mode: 'self' }; }, 'COMBINATION', 'projectile self');
  rejects((ds, a) => { a('rocket').delivery.pierce = { maxTargets: 2, retain: 1 }; }, 'COMBINATION', 'area impact + pierce');
  rejects((ds, a) => { a('healgun').filter = 'hostile'; }, 'COMBINATION', 'heal hostile');
  rejects((ds, a) => { a('pistol').filter = 'friendly'; }, 'COMBINATION', 'damage friendly');
  rejects((ds, a) => { delete a('pistol').attackType; }, 'COMBINATION', 'damage without attack type');
  rejects((ds, a) => { a('warcry').attackType = 'l2attack:light'; }, 'COMBINATION', 'attack type without damage');
  rejects((ds, a) => { a('burst').burst.interval = S(0); }, 'COMBINATION', 'burst without interval');
  rejects((ds, a) => { a('pistol').burst.reaim = true; }, 'COMBINATION', 'single/forward shot cannot opt into target burst reaim');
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
  rejects((ds, a, e) => { e('stun').group = 'cc'; }, 'COMBINATION', 'group on restrict');
  rejects((ds, a, e) => { e('push').group = 'kb'; }, 'COMBINATION', 'group on instantaneous op');
  rejects((ds, a, e) => { e('chill').group = 'cold'; e('chill').stacking = { policy: 'stack', max: 3 }; }, 'COMBINATION', 'grouped stat stack policy');
  // E02-R01: lengths bounded so spatial work stays bounded
  rejects((ds, a) => { a('sniper').range = M(1e9); }, 'RANGE', 'range 1e9');
  rejects((ds, a) => { a('rocket').shape.radius = M(1e5); }, 'RANGE', 'radius 1e5');
  // E02-04: duplicate effect references; E02-05: area + single; E02-07: unbounded factors
  rejects((ds, a) => { a('pistol').effects = ['l2effect:direct', 'l2effect:direct']; }, 'DUPLICATE_REF', 'duplicate effect ref');
  rejects((ds, a) => { a('mortar').targeting = { mode: 'target', select: 'nearest' }; a('mortar').shape = { kind: 'single' }; }, 'COMBINATION', 'fixed area following a single target');
  rejects((ds, a) => { a('pistol').coefficient = 1e5; }, 'RANGE', 'coefficient bound');
  rejects((ds, a, e) => { e('rally').stacking = { policy: 'stack', max: 1000 }; }, 'RANGE', 'stack bound');
  rejects((ds, a) => { a('shotgun').volley = { count: 1e6, spreadDeg: 30 }; }, 'RANGE', 'volley throughput cap');
  rejects((ds, a) => { a('gas').delivery.pulses = 1e9; }, 'RANGE', 'pulse throughput cap');
  // E02-V3-01/03/05: volley x burst cap, point mode spread, follow-up effects limited to its hit pipeline
  rejects((ds, a) => { a('mortar').volley = { count: 64, spreadDeg: 0 }; a('mortar').burst = { count: 64, interval: S(DT) }; }, 'RANGE', 'volley x burst > cap');
  rejects((ds, a) => { a('sniper').targeting.lead = true; }, 'COMBINATION', 'lead without a fixed delayed area');
  rejects((ds, a) => { a('airburst').volley = { count: 3, spreadDeg: 10 }; }, 'COMBINATION', 'point mode spread');
  rejects((ds, a, e) => { a('ricochet-shot').effects = ['l2effect:direct', 'l2effect:rally']; e('rally').trigger = 'activation'; e('rally').to = 'self'; }, 'COMBINATION', 'follow-up activation effect');
});

test('5x4 affinity: every attack/defense cell (20) is applied at hit from the injected table; rifle and sniper are distinct', () => {
  const extra = ATTACK_CLASSES.map(a => ability('aff-' + a, { attackType: a, targeting: tgt, delivery: instant, effects: ['l2effect:direct'] }));
  for (const [id, table] of [[AFFINITY_ID, TEST_AFFINITY], [INITIAL_AFFINITY_ID, INITIAL_AFFINITY]]) {
    let cells = 0;
    for (const a of ATTACK_CLASSES) for (const d of DEFENSE_TYPES) {
      const s = createL2Session({ catalog: fixtureCatalog(extra), affinity: id, seed: 1 });
      const t = s.spawn(dummy({ defense: d, hp: 1000, maxHp: 1000, z: 5 }));
      const src = spawnShooter(s, 'aff-' + a, { auto: false });
      assert.deepEqual(s.activate(src, 'l2ability:aff-' + a, { targetId: t }).ok, true);
      assert.equal(s.entity(t).hp, 1000 - 10 * table[a][d], id + ' ' + a + '/' + d);
      cells++;
    }
    assert.equal(cells, 20);
  }
  assert.notDeepEqual(INITIAL_AFFINITY.rifle, INITIAL_AFFINITY.sniper);
  assert.ok(INITIAL_AFFINITY.sniper.building < INITIAL_AFFINITY.rifle.building, 'sniper deals less to buildings (user decision)');
});

test('ability damage label modifiers use data rather than a special enemy name', () => {
  const extra = [ability('novel-label-hit', { attackType: 'light', targeting: tgt, delivery: instant,
    effects: ['l2effect:direct'], damageLabels:[{label:'custom-target',value:0.6}] })];
  const hit = label => {
    const s = session(extra);
    const t = s.spawn(dummy({label,defense:'human',hp:1000,maxHp:1000,z:5}));
    const src = spawnShooter(s,'novel-label-hit',{auto:false});
    assert.ok(s.activate(src,'l2ability:novel-label-hit',{targetId:t}).ok);
    return 1000-s.entity(t).hp;
  };
  const normal=hit('other-target');
  assert.ok(normal>0);
  assert.ok(Math.abs(hit('custom-target')-normal*0.6)<1e-8);
  assert.equal(hit('boss'),normal);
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
  for (const k of [...keys, ...ATTACK_CLASSES]) assert.ok(!new RegExp('[\'"`]' + k + '[\'"`]').test(src), 'engine mentions fixture key ' + k);
  assert.ok(!/l2(ability|effect|affinity|attack):[a-z0-9]/.test(src), 'no concrete content IDs');
  assert.ok(!/\.label\s*[!=]==\s*['"]|['"]\s*[!=]==\s*\w+\.label|switch\s*\(\s*\w+\.label/.test(src.replaceAll('typeof spec.label', '')), 'labels are never compared with content values');
  assert.ok(!/Math\.random|Date\.now|performance\.now|document|window/.test(src), 'no ambient entropy/clock/DOM');
});

test('E07 L2 boundary: dependencies remain downward; product reaches L2 only through BR', () => {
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
  const allowed=new Set(['assets/battle/runtime.js','assets/battle/content.js','assets/battle/forces.js',
    'assets/battle/squad.js','assets/battle/field.js','assets/battle/foes.js','assets/battle/targeting.js','assets/battle/campaign-session.js']);
  const sw=readFileSync(path.join(root,'sw.js'),'utf8');
  assert.ok(seen.has('assets/battle/runtime.js'));
  for (const f of seen) {
    if(f.startsWith('assets/battle/l2/')) {assert.ok(sw.includes('./'+f));continue;}
    const src=readFileSync(path.join(root,f),'utf8');
    if(/(?:from|import)\s*['"][^'"]*\/l2\//.test(src))assert.ok(allowed.has(f),f+' directly reaches L2');
  }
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
  assert.equal(retire.ledger.damage, 10); assert.equal(s.retired().labels.gunner.damage, 10);
  for (let round = 0; round < 5; round++) {
    for (let i = 0; i < 2000; i++) s.remove(s.spawn(dummy({ label: 'churn', z: 50 })));
    s.step(); s.drainEvents();
  }
  assert.ok(Object.keys(s.ledger()).length <= s.ids().length, 'ledger bounded by live entities');
  assert.equal(s.retired().labels.churn.entities, 10000);
  assert.ok(JSON.stringify(s.snapshot()).length < 10000, 'checkpoint does not grow with history');
  assert.equal(s.entity(t).hp, 1e9 - 10);
  // E02-09R: unique labels are bounded (per-label buckets capped, the rest fold into one overflow bucket);
  // labels are opaque data, never object-prototype keys.
  const before = JSON.stringify(s.snapshot()).length;
  for (let round = 0; round < 5; round++) {
    for (let i = 0; i < 2000; i++) s.remove(s.spawn(dummy({ label: i === 0 && round === 0 ? '__proto__' : 'u' + round + '-' + i, z: 50 })));
    s.step(); s.drainEvents();
  }
  const r = s.retired();
  assert.equal(Object.keys(r.labels).length, MAX_RETIRED_LABELS);
  assert.ok(Object.hasOwn(r.labels, '__proto__') && r.labels.__proto__.entities === 1, '__proto__ is an ordinary own label');
  assert.equal(Object.values(r.labels).reduce((n, x) => n + x.entities, 0) + r.other.entities, 20001);
  assert.ok(JSON.stringify(s.snapshot()).length - before < 30000, 'unique labels do not grow the checkpoint without bound');
  const back = restoreL2Session({ catalog: fixtureCatalog([ability('slow', { attackType: 'light', delivery: proj(5), effects: ['l2effect:direct'] })]), snapshot: s.snapshot() });
  assert.deepEqual(back.retired(), r);
});

// ---------------- CD-E02 re-review (head b9c6cd7) blockers ----------------

test('E02-R01 bounded spatial work: lengths capped by catalog; oversized boxes never walk cells; huge moves stay correct', () => {
  // grid: a box wider than maxCells goes to an always-returned list; an oversized query returns all inserted (no cell walk)
  const g = createGrid(4, 16);
  g.insert(0, 0, 0, 1, 1); g.insert(1, -1e9, -1e9, 1e9, 1e9); g.insert(2, 100, 100, 101, 101);
  assert.deepEqual([...g.query(0, 0, 1, 1)].sort(), [0, 1]);
  const t0 = performance.now();
  assert.deepEqual([...g.query(-1e9, -1e9, 1e9, 1e9)].sort(), [0, 1, 2]);
  assert.ok(performance.now() - t0 < 50, 'oversized query is O(entries), not O(cells)');
  assert.equal(MAX_LENGTH, 1e4);
  // engine: a target moving across the whole admitted coordinate range in one step is still swept, quickly
  const extra = [ability('rail', { attackType: 'light', range: M(MAX_LENGTH), delivery: proj(600, 40, { radius: M(0.02) }), effects: ['l2effect:direct'] })];
  const s = session(extra);
  const t = s.spawn(dummy({ x: -1e5, z: 5, r: 0.02, hp: 1000, maxHp: 1000 }));
  const src = spawnShooter(s, 'rail', { auto: false });
  s.activate(src, 'l2ability:rail');
  s.move(t, 1e5, 5);
  const t1 = performance.now(); s.step();
  assert.ok(performance.now() - t1 < 200);
  assert.equal(s.entity(t).hp, 990);
  // max-range auto aim over the full grid
  const s2 = session(extra);
  for (let i = 0; i < 50; i++) s2.spawn(dummy({ x: (i - 25) * 300, z: 200 + i * 150 }));
  spawnShooter(s2, 'rail');
  const t2 = performance.now(); run(s2, 30, { ai: false });
  assert.ok(performance.now() - t2 < 500);
});

test('E02-03R refresh keeps the attribution of the stronger snapshot (same effect, same source, weaker ability)', () => {
  const extra = [effect('sear', { op: { kind: 'hp', mode: 'damage', basis: 'unit', factor: 1 }, duration: S(2), interval: S(0.5), stacking: { policy: 'refresh', max: 1 }, group: 'fire' }),
    ability('hot', { attackType: 'light', coefficient: 3, targeting: tgt, delivery: instant, effects: ['l2effect:sear'] }),
    ability('warm', { attackType: 'light', coefficient: 1, targeting: tgt, delivery: instant, effects: ['l2effect:sear'] })];
  const s = session(extra);
  const t = s.spawn(dummy({ z: 3, hp: 1e6, maxHp: 1e6 }));
  const src = s.spawn(unitSpec({ label: 'src', team: 'ally', x: 0, z: 0, attack: 10, moveSpeed: 0, abilities: [slot('hot', false), slot('warm', false)] }));
  s.activate(src, 'l2ability:hot', { targetId: t }); s.activate(src, 'l2ability:warm', { targetId: t });
  const ev = run(s, ticks(1.05), { ai: false });
  const dot = of(ev, 'damage', { cause: 'status' });
  assert.deepEqual(dot.map(e => [e.amount, e.ab]), [[30, 'l2ability:hot'], [30, 'l2ability:hot']]);
  const by = s.ledger()[src].byAbility;
  assert.equal(by['l2ability:hot'].damage, 60); assert.equal(by['l2ability:warm'].damage, 0, 'weaker refresh credits nothing');
  // a stronger later application takes over amount and attribution; the timer only extends
  s.activate(src, 'l2ability:hot', { targetId: t });
  assert.ok(Math.abs(s.entity(t).statuses[0].remaining - 2) < 1e-9);
});

test('E02-06R impact circle judged at contact time; the contacted target is always included', () => {
  const extra = [ability('flak', { attackType: 'light', delivery: proj(600, 40, { radius: M(0.02) }), shape: { kind: 'circle', radius: M(0.05), maxTargets: 4 }, effects: ['l2effect:direct'] })];
  for (const [how, hp] of [['move', 990], ['place', 1000]]) {
    const s = session(extra);
    const t = s.spawn(dummy({ x: -0.5, z: 5, r: 0.02, hp: 1000, maxHp: 1000 }));
    const bystander = s.spawn(dummy({ x: -0.5, z: 5.3, r: 0.02, hp: 1000, maxHp: 1000 })); // not in the path, outside the burst
    const src = spawnShooter(s, 'flak', { auto: false });
    s.activate(src, 'l2ability:flak');
    s[how](t, 0.5, 5); s[how](bystander, 0.03, 5.3);
    const ev = run(s, 1, { ai: false });
    assert.equal(s.entity(t).hp, hp, how);
    if (how === 'move') {
      assert.equal(of(ev, 'hit').length, 1);
      // contact-time judgement: a target that was inside the burst at contact time is hit even if it moved away
      const wide = [ability('flak2', { attackType: 'light', delivery: proj(600, 40, { radius: M(0.02) }), shape: { kind: 'circle', radius: M(1), maxTargets: 4 }, effects: ['l2effect:direct'] })];
      const s2 = session(wide);
      const a = s2.spawn(dummy({ x: -0.5, z: 5, r: 0.02, hp: 1000, maxHp: 1000 }));
      const b = s2.spawn(dummy({ x: -0.6, z: 5.5, r: 0.02, hp: 1000, maxHp: 1000 }));
      s2.activate(spawnShooter(s2, 'flak2', { auto: false }), 'l2ability:flak2');
      s2.move(a, 0.5, 5); s2.move(b, 2, 5.5);
      run(s2, 1, { ai: false });
      assert.equal(s2.entity(a).hp, 990); assert.equal(s2.entity(b).hp, 990, 'b was inside the burst at contact time (not at step end)');
    }
  }
});

test('E02-07R effective stats saturate per factor: huge buff stacks then a 0 factor give 0, never NaN; checkpoint ok', () => {
  const effs = Array.from({ length: 161 }, (_, i) => effect('m' + i, { trigger: 'activation', to: 'self', op: { kind: 'stat', stat: 'attack', multiplier: i === 160 ? 0 : 100 }, duration: S(5), stacking: { policy: 'refresh', max: 1 } }));
  const abs = [];
  for (let j = 0; j * 16 < effs.length; j++) abs.push(ability('pump' + j, { coefficient: 0, targeting: { mode: 'self' }, filter: 'self', delivery: instant, shape: { kind: 'circle', radius: M(0.1), maxTargets: 1 }, effects: effs.slice(j * 16, j * 16 + 16).map(e => e.id) }));
  const extra = [...effs, ...abs];
  const s = session(extra);
  const src = s.spawn(unitSpec({ label: 'p', team: 'ally', x: 0, z: 0, attack: 10, moveSpeed: 0, abilities: abs.map((a, j) => slot('pump' + j, false)) }));
  for (let j = 0; j < abs.length - 1; j++) assert.equal(s.activate(src, 'l2ability:pump' + j).ok, true);
  assert.equal(s.entity(src).attack, 1e18, 'saturated, finite');
  assert.equal(s.activate(src, 'l2ability:pump' + (abs.length - 1)).ok, true);
  assert.equal(s.entity(src).attack, 0);
  assert.ok(!Number.isNaN(s.entity(src).attack));
  const back = restoreL2Session({ catalog: fixtureCatalog(extra), snapshot: s.snapshot() });
  assert.equal(back.entity(src).attack, 0); assert.equal(back.digest(), s.digest());
});

test('E02-08R the per-tick activation cap is shared by auto, manual and reactions (two strikers, manual then struck)', () => {
  const extra = [ability('zap', { attackType: 'light', targeting: tgt, delivery: instant, effects: ['l2effect:direct'] }),
    ability('retort', { attackType: 'light', targeting: tgt, delivery: instant, effects: ['l2effect:direct'] })];
  const s = session(extra);
  const r = s.spawn(unitSpec({ label: 'reactor', x: 0, z: 3, hp: 1e6, maxHp: 1e6, attack: 10, moveSpeed: 0, abilities: [slot('retort', false)], reactions: [{ on: 'struck', ability: 'l2ability:retort' }] }));
  const a = spawnShooter(s, 'zap', { auto: false, x: -1, hp: 1e6, maxHp: 1e6 }), b = spawnShooter(s, 'zap', { auto: false, x: 1, hp: 1e6, maxHp: 1e6 });
  s.activate(a, 'l2ability:zap', { targetId: r }); s.activate(b, 'l2ability:zap', { targetId: r });
  let ev = s.drainEvents();
  assert.equal(of(ev, 'activate', { src: r }).length, 1, 'one reaction per tick');
  assert.equal(s.entity(a).hp + s.entity(b).hp, 2e6 - 10);
  s.step(); s.drainEvents();
  // manual retort, then struck in the same tick: the reaction does not fire a second time
  assert.equal(s.activate(r, 'l2ability:retort', { targetId: a }).ok, true);
  s.activate(b, 'l2ability:zap', { targetId: r });
  ev = s.drainEvents();
  assert.equal(of(ev, 'activate', { src: r }).length, 1);
  // next tick: the per-opponent reaction cooldown (reaction period 1s) still limits b; a different opponent may trigger once
  s.step(); s.drainEvents();
  s.activate(b, 'l2ability:zap', { targetId: r });
  assert.equal(of(s.drainEvents(), 'activate', { src: r }).length, 0, 'b on reaction cooldown');
});

test('E02-R02 a restriction between scheduled pulses/shots stops source-bound output for good', () => {
  const extra = [effect('blink', { op: { kind: 'restrict', move: false, attack: true }, duration: S(0.1), stacking: { policy: 'refresh', max: 1 } }),
    ability('blinker', { coefficient: 0, targeting: tgt, delivery: instant, effects: ['l2effect:blink'] }),
    ability('aura', { attackType: 'light', period: S(100), targeting: { mode: 'self' }, delivery: { kind: 'area', delay: S(0), pulses: 3, interval: S(0.5), anchor: 'source' }, shape: { kind: 'circle', radius: M(5), maxTargets: 4 }, effects: ['l2effect:direct'] }),
    ability('triple', { attackType: 'light', period: S(100), targeting: tgt, burst: { count: 3, interval: S(0.5) }, delivery: instant, effects: ['l2effect:direct'] }),
    ability('puddle', { attackType: 'light', period: S(100), targeting: { mode: 'point', select: 'nearest' }, delivery: { kind: 'area', delay: S(0), pulses: 3, interval: S(0.5), anchor: 'fixed' }, shape: { kind: 'circle', radius: M(2), maxTargets: 4 }, effects: ['l2effect:direct'] })];
  for (const [key, expect] of [['aura', 1], ['triple', 1], ['puddle', 3]]) {
    const s = session(extra);
    const t = s.spawn(dummy({ z: 3, hp: 1000, maxHp: 1000 }));
    const src = spawnShooter(s, key, { auto: false });
    const stunner = s.spawn(dummy({ x: 8, z: 0, attack: 1, abilities: [slot('blinker', false)] }));
    s.activate(src, 'l2ability:' + key, key === 'puddle' ? { x: 0, z: 3 } : key === 'triple' ? { targetId: t } : undefined);
    run(s, ticks(0.1), { ai: false });
    s.activate(stunner, 'l2ability:blinker', { targetId: src });
    run(s, ticks(0.2), { ai: false });
    assert.equal(s.entity(src).canAttack, true, 'stun over before the next pulse');
    run(s, ticks(2), { ai: false });
    assert.equal(s.entity(t).hp, 1000 - 10 * expect, key);
  }
  // attack speed driven to 0 by the owner also halts source-bound output
  const s = session(extra);
  const t = s.spawn(dummy({ z: 3, hp: 1000, maxHp: 1000 }));
  const src = spawnShooter(s, 'aura', { auto: false });
  s.activate(src, 'l2ability:aura'); s.setBase(src, { attackSpeed: 0 }); s.setBase(src, { attackSpeed: 1 });
  run(s, ticks(2), { ai: false });
  assert.equal(s.entity(t).hp, 990);
});

// ---------------- CD-E02 re-review §3: combat judgement completed in L2 ----------------

test('guidance: none / limited / full from one projectile rule; real contact only; lost target; admission by source policy', () => {
  assert.deepEqual(['pistol', 'seeker', 'marksman'].map(k => guidanceOf(fixtureDefinitions().find(d => d.id === 'l2ability:' + k).data)), ['none', 'limited', 'full']);
  const extra = [ability('dumb', { attackType: 'sniper', coefficient: 8, period: S(5), range: M(40), targeting: tgt, delivery: proj(20, 45, { radius: M(0.05) }), effects: ['l2effect:direct'] })];
  const shootAt = (key, opts = {}) => {
    const s = session(extra);
    const t = s.spawn(dummy({ x: 0, z: 12, r: 0.3, hp: 1000, maxHp: 1000 }));
    const decoy = opts.decoy ? s.spawn(dummy({ x: 0, z: 20, r: 0.3, hp: 1000, maxHp: 1000 })) : null;
    const src = spawnShooter(s, key, { auto: false, attack: 10 });
    s.activate(src, 'l2ability:' + key, { targetId: t });
    const ev = [];
    for (let i = 0; i < ticks(3); i++) {
      const e = s.entity(t);
      if (e) { if (opts.vanish && i === 2) s.remove(t); else s.move(t, e.x + 6 * DT, e.z); }
      s.step(); ev.push(...s.drainEvents());
    }
    return { s, t, decoy, ev };
  };
  assert.equal(of(shootAt('dumb').ev, 'hit').length, 0, 'unguided misses a lateral mover');
  const full = shootAt('marksman');
  assert.equal(of(full.ev, 'hit', { tgt: full.t }).length, 1, 'full guidance hits by contact');
  const lim = shootAt('seeker');
  assert.equal(of(lim.ev, 'hit', { tgt: lim.t }).length, 1, 'limited guidance (90 deg/s) still catches a slow mover');
  // fast lateral mover beats limited turning, not full turning
  const fast = (key) => {
    const s = session(extra), t = s.spawn(dummy({ x: 0, z: 12, r: 0.3, hp: 1000, maxHp: 1000 })), src = spawnShooter(s, key, { auto: false });
    s.activate(src, 'l2ability:' + key, { targetId: t }); const ev = [];
    for (let i = 0; i < ticks(3); i++) { const e = s.entity(t); if (e) s.move(t, e.x + 25 * DT, e.z); s.step(); ev.push(...s.drainEvents()); }
    return of(ev, 'hit', { tgt: t }).length;
  };
  assert.equal(fast('seeker'), 0); assert.equal(fast('marksman'), 1);
  // lost target: 'expire' removes the projectile; 'straight' keeps flying and can hit something in its path
  const lost = shootAt('marksman', { vanish: true });
  assert.equal(of(lost.ev, 'expire').filter(e => e.lost).length, 1); assert.equal(of(lost.ev, 'hit').length, 0);
  const cont = shootAt('seeker', { vanish: true, decoy: true });
  assert.ok(of(cont.ev, 'hit', { tgt: cont.decoy }).length === 1, 'straight after loss, hits by contact');
  // unhittable target is not struck through (no guaranteed damage)
  const s = session(extra), t = s.spawn(dummy({ z: 12, hp: 1000, maxHp: 1000 })), src = spawnShooter(s, 'marksman', { auto: false });
  s.activate(src, 'l2ability:marksman', { targetId: t }); s.setHittable(t, false);
  run(s, ticks(1), { ai: false });
  assert.equal(s.entity(t).hp, 1000);
  // source policy: squad guns 'none' cannot carry guided abilities (slots, reactions, follow-ups)
  const s2 = session(extra);
  assert.throws(() => s2.spawn(unitSpec({ guidance: 'none', abilities: [slot('seeker')] })), ValidationError);
  assert.throws(() => s2.spawn(unitSpec({ guidance: 'limited', abilities: [slot('marksman')] })), ValidationError);
  assert.throws(() => s2.spawn(unitSpec({ guidance: 'none', reactions: [{ on: 'struck', ability: 'l2ability:marksman' }] })), ValidationError);
  assert.throws(() => s2.spawn(unitSpec({ guidance: 'sometimes' })), ValidationError);
  s2.spawn(unitSpec({ guidance: 'limited', abilities: [slot('seeker')] }));
  s2.spawn(unitSpec({ guidance: 'none', abilities: [slot('rifle'), slot('shotgun'), slot('machinegun')] }));
  // homing mid-flight restores exactly
  const s3 = session(extra), t3 = s3.spawn(dummy({ z: 12, hp: 1000, maxHp: 1000 })), src3 = spawnShooter(s3, 'seeker', { auto: false });
  s3.activate(src3, 'l2ability:seeker', { targetId: t3 }); run(s3, 5, { ai: false });
  const move = sess => { for (let i = 0; i < 90; i++) { const e = sess.entity(t3); if (e) sess.move(t3, e.x + 4 * DT, e.z); sess.step(); } return sess.drainEvents(); };
  const snap = s3.snapshot(), A = move(s3), B = move(restoreL2Session({ catalog: fixtureCatalog(extra), snapshot: snap }));
  assert.equal(JSON.stringify(B), JSON.stringify(A));
});

test('point detonation: a circle-impact projectile aimed at a point bursts there unless it strikes something first', () => {
  const s = session();
  const a = s.spawn(dummy({ x: 1.2, z: 8, hp: 1000, maxHp: 1000 })), b = s.spawn(dummy({ x: -1, z: 8.5, hp: 1000, maxHp: 1000 })), far = s.spawn(dummy({ x: 4, z: 8, hp: 1000, maxHp: 1000 }));
  const src = spawnShooter(s, 'airburst', { auto: false });
  assert.equal(s.activate(src, 'l2ability:airburst', { x: 0, z: 8 }).ok, true);
  const ev = run(s, ticks(1), { ai: false });
  const det = of(ev, 'detonate');
  assert.equal(det.length, 1); assert.ok(Math.abs(det[0].z - 8) < 1e-9 && Math.abs(det[0].x) < 1e-9);
  assert.equal(s.entity(a).hp, 1000 - 40 * 1.5 * 0.6 / 1.5); // heavy x human 0.6, coefficient 4 x attack 10
  assert.equal(s.entity(b).hp, s.entity(a).hp); assert.equal(s.entity(far).hp, 1000);
});

test('chain: nearest unvisited within range, id tie-break, falloff per jump, bounded jumps; chain hits never chain', () => {
  const run1 = (projectile) => {
    const extra = projectile ? [ability('arcbolt', { attackType: 'light', coefficient: 1, targeting: tgt, delivery: proj(40, 20), chain: { jumps: 3, range: M(3), falloff: 0.5 }, effects: ['l2effect:direct'] })]
      : [ability('arcbolt', { attackType: 'light', coefficient: 1, targeting: tgt, delivery: instant, chain: { jumps: 3, range: M(3), falloff: 0.5 }, effects: ['l2effect:direct'] })];
    const s = session(extra);
    const t0 = s.spawn(dummy({ x: 0, z: 5, hp: 1000, maxHp: 1000 })), t1 = s.spawn(dummy({ x: 2, z: 5, hp: 1000, maxHp: 1000 }));
    const t2 = s.spawn(dummy({ x: -2, z: 5, hp: 1000, maxHp: 1000 })), t3 = s.spawn(dummy({ x: 4, z: 5, hp: 1000, maxHp: 1000 }));
    const src = spawnShooter(s, 'arcbolt', { auto: false, attack: 10 });
    s.activate(src, 'l2ability:arcbolt', { targetId: t0 });
    const ev = run(s, ticks(1), { ai: false });
    assert.deepEqual([t0, t1, t2, t3].map(t => 1000 - s.entity(t).hp), [10, 5, 0, 2.5], projectile ? 'projectile' : 'instant');
    assert.deepEqual(of(ev, 'chain').map(e => [e.from, e.tgt, e.k]), [[t0, t1, 1], [t1, t3, 2]]);
  };
  run1(false); run1(true);
  // jumps cap: a long line of targets stops after `jumps`
  const s = session();
  const ts = Array.from({ length: 10 }, (_, i) => s.spawn(dummy({ x: i * 2, z: 5, hp: 1e6, maxHp: 1e6 })));
  const src = spawnShooter(s, 'chainshock', { auto: false });
  s.activate(src, 'l2ability:chainshock', { targetId: ts[0] });
  assert.equal(of(s.drainEvents(), 'hit').length, 4);
});

test('follow-up cast: ricochet to the next target on hit, status spread around a kill (state transfer); depth 1, no recursion', () => {
  const s = session();
  const t0 = s.spawn(dummy({ x: 0, z: 6, hp: 1000, maxHp: 1000 })), t1 = s.spawn(dummy({ x: 0, z: 9, hp: 1000, maxHp: 1000 })), t2 = s.spawn(dummy({ x: 0, z: 20, hp: 1000, maxHp: 1000 }));
  const src = spawnShooter(s, 'ricochet', { auto: false });
  s.activate(src, 'l2ability:ricochet', { targetId: t0 });
  let ev = run(s, ticks(1), { ai: false });
  assert.deepEqual([t0, t1, t2].map(t => 1000 - s.entity(t).hp), [10, 5, 0]);
  assert.equal(of(ev, 'cast').length, 1);
  assert.equal(s.ledger()[src].byAbility['l2ability:ricochet-shot'].damage, 5);
  // kill spread: frost-nova around the killed target (excluding it), grouped slow
  const s2 = session();
  const v = s2.spawn(dummy({ x: 0, z: 6, hp: 20, maxHp: 20 })), n = s2.spawn(dummy({ x: 1, z: 6, hp: 1000, maxHp: 1000, moveSpeed: 2 })), f = s2.spawn(dummy({ x: 0, z: 15, hp: 1000, maxHp: 1000, moveSpeed: 2 }));
  const k = spawnShooter(s2, 'harvester', { auto: false });
  s2.activate(k, 'l2ability:harvester', { targetId: v });
  ev = s2.drainEvents();
  assert.equal(of(ev, 'kill', { tgt: v }).length, 1);
  assert.equal(s2.entity(n).moveSpeed, 1, 'slowed by spread'); assert.equal(s2.entity(f).moveSpeed, 2);
  assert.equal(of(ev, 'cast', { from: v }).length, 1);
  // catalog: follow-up must be a single instant application that cannot cast again; cycles rejected
  const bad = (extra, code) => assert.throws(() => fixtureCatalog(extra), e => e instanceof CatalogError && e.code === code);
  bad([effect('again', { op: { kind: 'cast', ability: 'l2ability:ricochet' } }), ability('loop', { attackType: 'light', targeting: tgt, delivery: instant, effects: ['l2effect:direct', 'l2effect:again'] })], 'COMBINATION');
  bad([effect('selfcast', { trigger: 'activation', to: 'self', op: { kind: 'cast', ability: 'l2ability:frost-nova' } }), ability('x', { attackType: 'light', targeting: tgt, delivery: instant, effects: ['l2effect:direct', 'l2effect:selfcast'] })], 'COMBINATION');
  bad([effect('cyc', { op: { kind: 'cast', ability: 'l2ability:cycab' } }), ability('cycab', { attackType: 'light', targeting: tgt, delivery: instant, effects: ['l2effect:direct', 'l2effect:cyc'] })], 'REF_CYCLE');
});

test('agreed status rules: grouped stats strongest per group (slow and buff), groups multiply; refresh never shortens; boss execute immunity', () => {
  const st = (key, stat, m, group, sec = 2) => effect(key, { op: { kind: 'stat', stat, multiplier: m }, duration: S(sec), stacking: { policy: 'refresh', max: 1 }, ...(group ? { group } : {}) });
  const ap = key => ability('ap-' + key, { coefficient: 0, targeting: tgt, filter: 'hostile', range: M(50), delivery: instant, effects: ['l2effect:' + key] });
  const extra = [st('slowA', 'moveSpeed', 0.5, 'slow'), st('slowB', 'moveSpeed', 0.8, 'slow', 4), st('mud', 'moveSpeed', 0.5, 'terrain'),
    ...['slowA', 'slowB', 'mud', 'stun'].map(ap)];
  const s = session(extra);
  const t = s.spawn(dummy({ z: 5, hp: 1000, maxHp: 1000, moveSpeed: 4 }));
  const src = s.spawn(unitSpec({ label: 'c', team: 'ally', x: 0, z: 0, moveSpeed: 0, abilities: ['slowA', 'slowB', 'mud', 'stun'].map(k => slot('ap-' + k, false)) }));
  s.activate(src, 'l2ability:ap-slowB', { targetId: t }); s.activate(src, 'l2ability:ap-slowA', { targetId: t });
  assert.equal(s.entity(t).moveSpeed, 2, 'same group: strongest slow (x0.5) only');
  s.activate(src, 'l2ability:ap-mud', { targetId: t });
  assert.equal(s.entity(t).moveSpeed, 1, 'different groups multiply');
  run(s, ticks(2.05), { ai: false });
  assert.equal(s.entity(t).moveSpeed, 3.2, 'strong slow expired; weaker same-group slow resumes');
  // stun: a shorter refresh never shortens the running stun
  const extra2 = [effect('longstun', { op: { kind: 'restrict', move: true, attack: true }, duration: S(3), stacking: { policy: 'refresh', max: 1 } }),
    ability('ls', { coefficient: 0, targeting: tgt, delivery: instant, effects: ['l2effect:longstun'] })];
  const s2 = session(extra2);
  const t2 = s2.spawn(dummy({ z: 5 }));
  const c2 = s2.spawn(unitSpec({ label: 'c', team: 'ally', x: 0, z: 0, abilities: [slot('ls', false)] }));
  s2.activate(c2, 'l2ability:ls', { targetId: t2 }); s2.step();
  const remaining = () => s2.entity(t2).statuses[0].remaining;
  const r0 = remaining();
  // same effect re-applied after 1s by a weaker duration source is still capped at max(remaining, new)
  run(s2, ticks(1), { ai: false });
  s2.activate(c2, 'l2ability:ls', { targetId: t2 });
  assert.ok(remaining() >= r0 - 1 - 1e-9 && Math.abs(remaining() - 3) < 1e-9);
  // probabilistic/conditional execute excludes bosses (killable:false)
  const s3 = session();
  const boss = s3.spawn(dummy({ z: 5, defense: 'large', hp: 10, maxHp: 100, killable: false }));
  const ex = spawnShooter(s3, 'executioner', { auto: false, attack: 0.001 });
  for (let i = 0; i < 20; i++) { s3.activate(ex, 'l2ability:executioner', { targetId: boss }); run(s3, ticks(1.6), { ai: false }); }
  assert.equal(s3.entity(boss).alive, true);
});

test('extended set runs as data-only combinations and is deterministic', () => {
  for (const key of EXTENDED) {
    const a = summarize(key, scenario(key)), b = summarize(key, scenario(key));
    assert.deepEqual(a, b, key);
    assert.ok(a.hits > 0, key + ' hits');
  }
  const r = scenario('chainshock');
  assert.ok(of(r.events, 'chain').length > 0);
});

test('port contract fixture: an external squad owner turns port events into troop loss/recovery and special deaths; L2 holds no troops', () => {
  const battle = (seed) => {
    const s = session();
    const squad = s.spawn(unitSpec({ label: 'aggregate', team: 'ally', vitals: 'port', x: 0, z: 0, r: 1, attack: 100, moveSpeed: 0 }));
    const spitter = s.spawn(unitSpec({ label: 'spitter', x: 0, z: 8, attack: 50, moveSpeed: 0, abilities: [slot('spit')] }));
    const medic = s.spawn(unitSpec({ label: 'medic', team: 'ally', x: 1, z: -1, attack: 200, moveSpeed: 0, abilities: [slot('healzone', false)] }));
    const ad = createSquadAdapter({ id: squad, N: 1000, cap: 1000, troopHp: 1, specials: ['a', 'b', 'c', 'd'], K: 20, seed, dOf: n => n * 0.1 });
    let portDamage = 0, portHeal = 0;
    const tick = () => { s.step(); const ev = s.drainEvents(); for (const e of of(ev, 'port')) e.mode === 'damage' ? portDamage += e.amount : portHeal += e.amount; s.setBase(squad, ad.apply(ev)); };
    for (let i = 0; i < ticks(6); i++) tick();
    const afterDamage = ad.N;
    s.remove(spitter); for (let i = 0; i < ticks(2); i++) tick(); // let in-flight spit land
    const beforeHeal = ad.N;
    s.activate(medic, 'l2ability:healzone');
    for (let i = 0; i < ticks(6); i++) tick();
    return { s, squad, ad, afterDamage: beforeHeal, portDamage, portHeal };
  };
  const a = battle(9), b = battle(9);
  assert.ok(a.portDamage > 0 && a.portHeal > 0);
  assert.equal(a.s.entity(a.squad).hp, null, 'no squad HP in L2');
  assert.equal(a.s.ids().length, 2, 'no troop/special entities (squad + medic)');
  assert.ok(a.afterDamage < 1000 && a.ad.N > a.afterDamage && a.ad.N <= 1000, 'loss then capped recovery');
  assert.ok(Math.abs(a.s.entity(a.squad).attack - a.ad.N * 0.1) < 1e-9, 'D(N) fed back');
  assert.deepEqual(a.ad.snapshot(), b.ad.snapshot(), 'deterministic with the adapter seed');
  assert.ok(a.ad.specials.some(x => !x.alive), 'loss-proportional special deaths happen (K fixture)');
});

test('E02-V3-01 bounded scheduled work: per-ability admission, session-wide reservation cap, one record per area; restore equal', () => {
  const area = (delay, pulses) => ({ kind: 'area', delay: S(delay), pulses, interval: S(DT), anchor: 'fixed' });
  const flood = (key, delay, pulses) => ability(key, { attackType: 'heavy', coefficient: 0.01, period: S(DT), range: M(30), targeting: { mode: 'point', select: 'nearest' },
    volley: { count: 4, spreadDeg: 0 }, burst: { count: 4, interval: S(DT) }, delivery: area(delay, pulses), shape: { kind: 'circle', radius: M(1), maxTargets: 4 }, effects: ['l2effect:direct'] });
  // Reviewer counterexample (delay 100 s, every step, 4x4x10) and its maximum (64x64x600) no longer compile.
  const compiles = x => { try { fixtureCatalog([x]); return 'ok'; } catch (e) { return e.code; } };
  assert.equal(compiles(flood('flood', 100, 10)), 'RANGE', 'sustained work at attack speed 1 exceeds the per-ability bound');
  const max = flood('flood', 100, 600); max.data.volley.count = 64; max.data.burst.count = 64;
  assert.equal(compiles(max), 'RANGE', 'volley x burst exceeds the per-activation bound');
  assert.equal(MAX_SHOTS_PER_ACTIVATION, 256);
  // An admitted ability (19 records x 72 live activations) still floods when several sources stack: the session cap holds.
  const extra = [flood('flood', 1, 10)];
  const s = session(extra);
  s.spawn(dummy({ hp: 1e9, maxHp: 1e9, z: 5 }));
  const srcs = [0, 1, 2, 3, 4].map(i => s.spawn(shooter('flood', { x: i })));
  const manual = s.spawn(shooter('flood', { x: -1, auto: false }));
  let peak = 0, refused = 0, mid = null;
  for (let i = 0; i < 300; i++) {
    s.step();
    refused += of(s.drainEvents(), 'saturated').length;
    peak = Math.max(peak, s.load());
    assert.ok(s.load() >= s.pending().length + s.projectiles().length, 'reservation covers every live record');
    if (i === 150) mid = s.snapshot();
  }
  assert.ok(peak <= MAX_PENDING, 'reserved work never exceeds the bound: ' + peak);
  assert.ok(peak > MAX_PENDING - 64 && refused > 0, 'the bound is reached and further activations are refused');
  assert.ok(s.pending().every(q => q.kind !== 'pulse' || q.remaining <= 10), 'one compressed record per area');
  assert.deepEqual(s.activate(manual, 'l2ability:flood', { x: 0, z: 5 }), { ok: false, reason: 'saturated' }, 'manual activation reports saturation');
  // restore mid-flood continues identically; once sources stop, all reserved work is released
  const a = restoreL2Session({ catalog: fixtureCatalog(extra), snapshot: mid });
  const b = restoreL2Session({ catalog: fixtureCatalog(extra), snapshot: mid });
  for (let i = 0; i < 120; i++) { a.step(); b.step(); }
  assert.equal(a.digest(), b.digest());
  for (const id of [...srcs, manual]) s.remove(id);
  for (let i = 0; i < 200; i++) s.step();
  assert.deepEqual([s.load(), s.pending().length], [0, 0]);
  // Compressed pulses keep the exact schedule: gas fires its pulses at delay + k*interval (representative totals unchanged).
  const g = summarize('gas', scenario('gas'));
  assert.deepEqual([g.activations, g.hits, g.damage, g.kills], [2, 48, 411.5, 1]);
});

test('E02-V3-02 a same-group DoT that already expired never suppresses the weaker one; last regular tick kept', () => {
  const dot = (key, factor, dur) => effect(key, { op: { kind: 'hp', mode: 'damage', basis: 'flat', factor }, duration: S(dur), interval: S(DT), stacking: { policy: 'refresh', max: 1 }, group: 'grp' });
  const extra = [dot('strongdot', 20, 0.025), dot('weakdot', 10, 0.1),
    ability('dots', { attackType: 'light', coefficient: 0, targeting: tgt, delivery: instant, effects: ['l2effect:strongdot', 'l2effect:weakdot'] })];
  const s = session(extra);
  const t = s.spawn(dummy({ hp: 1000, maxHp: 1000, z: 5 }));
  s.activate(s.spawn(shooter('dots', { auto: false })), 'l2ability:dots', { targetId: t });
  s.drainEvents();
  const per = [];
  for (let i = 0; i < 6; i++) { s.step(); per.push(of(s.drainEvents(), 'damage', { cause: 'status' }).reduce((x, e) => x + e.amount, 0)); }
  assert.deepEqual(per, [20, 10, 10, 10, 10, 10]);
});

test('E02-V3-03 point mode: later burst shots still land on the committed point after the source moves', () => {
  const extra = [ability('lob', { attackType: 'heavy', period: S(2), range: M(30), targeting: { mode: 'point', select: 'nearest' }, burst: { count: 2, interval: S(0.1) },
    delivery: proj(60, 30), shape: { kind: 'circle', radius: M(1), maxTargets: 4 }, effects: ['l2effect:direct'] })];
  const s = session(extra);
  const src = s.spawn(shooter('lob', { auto: false }));
  assert.equal(s.activate(src, 'l2ability:lob', { x: 0, z: 8 }).ok, true);
  s.place(src, 4, 0);
  const det = of(run(s, ticks(1), { ai: false }), 'detonate');
  assert.equal(det.length, 2);
  for (const e of det) { assert.ok(Math.abs(e.x) < 1e-9 && Math.abs(e.z - 8) < 1e-9, JSON.stringify([e.x, e.z])); }
});

test('E02-V3-04 final short flight segment sweeps targets over the same fraction of the step (negative and positive)', () => {
  const extra = [ability('dart', { attackType: 'light', delivery: proj(600, 1, { radius: M(0.01) }), effects: ['l2effect:direct'] }),
    ability('dart40', { attackType: 'light', delivery: proj(600, 40, { radius: M(0.01) }), effects: ['l2effect:direct'] })];
  const shot = (key, z, x0, x1) => {
    const s = session(extra);
    const t = s.spawn(dummy({ x: x0, z, r: 0.02, hp: 1000, maxHp: 1000 }));
    s.activate(s.spawn(shooter(key, { auto: false })), 'l2ability:' + key);
    s.move(t, x1, z);
    run(s, 2, { ai: false });
    return s.entity(t).hp;
  };
  assert.equal(shot('dart', 0.5, 1, -1), 1000, 'dart ends after 0.1 step; target crosses the path later in the step');
  assert.equal(shot('dart', 0.5, 0.02, -0.02), 990, 'slow crossing still met within the short segment');
  assert.equal(shot('dart40', 5, 1, -1), 990, 'full-step flight meets the crossing target at mid-step');
});

test('E02-V3-05 follow-up abilities run only their hit pipeline: other triggers rejected at compile; hit self-buff allowed', () => {
  const defs = fixtureDefinitions([effect('selfbuff', { trigger: 'activation', to: 'self', op: { kind: 'stat', stat: 'attack', multiplier: 2 }, duration: S(5), stacking: { policy: 'refresh', max: 1 } }),
    ability('child', { attackType: 'light', coefficient: 1, range: M(5), targeting: tgt, delivery: instant, effects: ['l2effect:direct', 'l2effect:selfbuff'] }),
    effect('tochild', { op: { kind: 'cast', ability: 'l2ability:child' } }),
    ability('parent', { attackType: 'light', targeting: tgt, delivery: instant, effects: ['l2effect:direct', 'l2effect:tochild'] })]);
  assert.throws(() => compileL2Catalog({ profile: 'fixture', definitions: defs }), e => e instanceof CatalogError && e.code === 'COMBINATION' && /hit/.test(e.message));
  const killChild = fixtureDefinitions([effect('onkill', { trigger: 'kill', to: 'self', op: { kind: 'stat', stat: 'attack', multiplier: 2 }, duration: S(5), stacking: { policy: 'refresh', max: 1 } }),
    ability('child', { attackType: 'light', range: M(5), targeting: tgt, delivery: instant, effects: ['l2effect:direct', 'l2effect:onkill'] }),
    effect('tochild', { op: { kind: 'cast', ability: 'l2ability:child' } }),
    ability('parent', { attackType: 'light', targeting: tgt, delivery: instant, effects: ['l2effect:direct', 'l2effect:tochild'] })]);
  assert.throws(() => compileL2Catalog({ profile: 'fixture', definitions: killChild }), e => e instanceof CatalogError && e.code === 'COMBINATION');
  // A hit-triggered self effect in the follow-up is supported and executed (source attack 10 -> 20).
  const extra = [effect('hitbuff', { to: 'self', op: { kind: 'stat', stat: 'attack', multiplier: 2 }, duration: S(5), stacking: { policy: 'refresh', max: 1 } }),
    ability('child', { attackType: 'light', range: M(5), targeting: tgt, delivery: instant, effects: ['l2effect:direct', 'l2effect:hitbuff'] }),
    effect('tochild', { op: { kind: 'cast', ability: 'l2ability:child' } }),
    ability('parent', { attackType: 'light', targeting: tgt, delivery: instant, effects: ['l2effect:direct', 'l2effect:tochild'] })];
  const s = session(extra);
  const a = s.spawn(dummy({ hp: 1000, maxHp: 1000, z: 5 })), b = s.spawn(dummy({ hp: 1000, maxHp: 1000, x: 2, z: 5 }));
  const src = s.spawn(shooter('parent', { auto: false }));
  s.activate(src, 'l2ability:parent', { targetId: a });
  assert.equal(s.entity(a).hp, 990); assert.equal(s.entity(b).hp, 990); assert.equal(s.entity(src).attack, 20);
});

test('version admission: only the current L2 rules/schema catalog creates or restores a session', () => {
  const defs = fixtureDefinitions();
  const old = compileCatalog({ schemaVersion: 3, rulesVersion: 3, profile: 'fixture', definitions: defs }, l2Contracts);
  assert.throws(() => createL2Session({ catalog: old, affinity: AFFINITY_ID, seed: 1 }), ValidationError);
  const snap = session().snapshot();
  assert.throws(() => restoreL2Session({ catalog: old, snapshot: snap }), ValidationError);
  assert.equal(fixtureCatalog().rulesVersion, L2_RULES_VERSION);
  assert.throws(() => restoreL2Session({ catalog: fixtureCatalog(), snapshot: { ...snap, v: 3 } }), ValidationError);
});

test('special death model comparison (port fixture): power model is split-invariant, linear is not; both deterministic', () => {
  const N = 1000, K = 0.5;
  const survive = (model, losses) => { let n = N, q = 1; for (const L of losses) { q *= 1 - deathChance(model, K, L, n); n -= L; } return q; };
  assert.ok(Math.abs(survive('power', [300]) - survive('power', [100, 100, 100])) < 1e-12);
  assert.ok(Math.abs(survive('power', [300]) - survive('power', Array(300).fill(1))) < 1e-9);
  assert.ok(Math.abs(survive('linear', [300]) - survive('linear', [100, 100, 100])) > 1e-4, 'linear depends on the split');
  assert.equal(deathChance('linear', 20, 100, 100), 1);
  const go = model => {
    const ad = createSquadAdapter({ id: 1, N: 100, cap: 100, troopHp: 10, specials: ['a', 'b', 'c'], K: 2, seed: 9, dOf: n => n, deathModel: model });
    for (let i = 0; i < 20; i++) ad.apply([{ type: 'port', mode: 'damage', tgt: 1, amount: 20 }]);
    return [ad.N, ad.specials.map(x => x.alive)];
  };
  assert.deepEqual(go('power'), go('power'));
  assert.deepEqual(go('linear'), go('linear'));
});

test('E02-V4-01 point detonation is judged at arrival time within the step (enter after / leave after)', () => {
  const extra = [ability('flash', { attackType: 'heavy', range: M(30), targeting: { mode: 'point', select: 'nearest' }, delivery: proj(600, 30),
    shape: { kind: 'circle', radius: M(1), maxTargets: 4 }, effects: ['l2effect:direct'] })];
  const blast = (x0, x1) => {
    const s = session(extra);
    const t = s.spawn(dummy({ x: x0, z: 1, r: 0.02, hp: 1000, maxHp: 1000 }));
    s.activate(s.spawn(shooter('flash', { auto: false })), 'l2ability:flash', { x: 0, z: 1 });
    s.move(t, x1, 1);
    const ev = run(s, 1, { ai: false });
    assert.equal(of(ev, 'detonate').length, 1);
    return s.entity(t).hp;
  };
  assert.equal(blast(5, 0), 1000, 'enters the radius after the detonation (arrival at 0.1 of the step)');
  assert.equal(blast(0, 5), 1000 - 10 * TEST_AFFINITY.heavy.human, 'was inside at detonation, left later in the step');
});

test('E02-V5-01 cancelled burst shots / source-bound pulses return their reservation at once; fired shots and fixed areas stay', () => {
  // Reviewer counterexample: 4-pellet volley x 64-shot burst every 2 s, 60 m/s, 1 m flight, 12 sources, removed after 1 tick.
  const extra = [ability('salvo', { attackType: 'light', period: S(200), volley: { count: 4, spreadDeg: 0 }, burst: { count: 64, interval: S(2) }, delivery: proj(60, 1), effects: ['l2effect:direct'] })];
  const s = session(extra);
  s.spawn(dummy({ hp: 1e9, maxHp: 1e9, z: 10 }));
  const srcs = Array.from({ length: 12 }, (_, i) => s.spawn(shooter('salvo', { x: i, auto: false })));
  for (const id of srcs) assert.equal(s.activate(id, 'l2ability:salvo').ok, true);
  const extraSrc = s.spawn(shooter('salvo', { x: -1, auto: false }));
  assert.deepEqual(s.activate(extraSrc, 'l2ability:salvo'), { ok: false, reason: 'saturated' }, 'near the bound before the cancel');
  s.step();
  assert.equal(s.projectiles().length, 0);
  for (const id of srcs) s.remove(id);
  assert.deepEqual([s.load(), s.pending().length, Object.keys(s.snapshot().acts).length], [0, 0, 0], 'reservation and act references released at once');
  const snap = s.snapshot();
  assert.equal(s.activate(extraSrc, 'l2ability:salvo').ok, true, 'a new source fires right after the cancel');
  const r = restoreL2Session({ catalog: fixtureCatalog(extra), snapshot: snap });
  assert.deepEqual([r.load(), r.pending().length], [0, 0]);
  assert.equal(r.activate(extraSrc, 'l2ability:salvo').ok, true, 'same after restore');

  // Same-tick due items: a struck reaction stuns the source during the first of two due source-bound pulses.
  const extra2 = [ability('zap', { coefficient: 0, targeting: tgt, delivery: instant, effects: ['l2effect:stun'] }),
    ability('aura2', { attackType: 'light', range: M(3), targeting: { mode: 'self' }, volley: { count: 2, spreadDeg: 0 }, delivery: { kind: 'area', delay: S(0.1), pulses: 5, interval: S(0.25), anchor: 'source' },
      shape: { kind: 'circle', radius: M(3), maxTargets: 4 }, effects: ['l2effect:direct'] })];
  const s2 = session(extra2);
  const foe = s2.spawn(dummy({ hp: 1000, maxHp: 1000, z: 1, reactions: [{ on: 'struck', ability: 'l2ability:zap' }] }));
  const src2 = s2.spawn(shooter('aura2', { auto: false }));
  s2.activate(src2, 'l2ability:aura2');
  let ev = [];
  for (let i = 0; i < ticks(2); i++) {
    s2.step(); ev = ev.concat(s2.drainEvents());
    assert.ok(s2.load() >= s2.pending().length + s2.projectiles().length && s2.load() >= 0, 'never negative / never below live records');
  }
  assert.equal(of(ev, 'hit', { src: src2 }).length, 1, 'stunned after the first pulse: the second due pulse and the rest stop');
  assert.equal(s2.entity(foe).hp, 990);
  assert.deepEqual([s2.load(), s2.pending().length, Object.keys(s2.snapshot().acts).length], [0, 0, 0], 'returned exactly once, no requeue');

  // Kept: a projectile already in flight and a fixed area keep working after their source is removed.
  const s3 = session();
  const t3 = s3.spawn(dummy({ hp: 1e6, maxHp: 1e6, z: 6 }));
  const gun = s3.spawn(shooter('pistol', { auto: false })), lobber = s3.spawn(shooter('gas', { auto: false }));
  s3.activate(gun, 'l2ability:pistol'); s3.activate(lobber, 'l2ability:gas', { x: 0, z: 6 });
  s3.step(); s3.remove(gun); s3.remove(lobber);
  assert.equal(s3.projectiles().length, 1); assert.ok(s3.pending().some(q => q.kind === 'pulse'), 'fixed area kept');
  assert.equal(s3.load(), s3.projectiles().length + s3.pending().length);
  run(s3, ticks(5), { ai: false });
  assert.ok(s3.entity(t3).hp < 1e6 - 10, 'projectile hit and fixed pulses continued');
  assert.deepEqual([s3.load(), s3.pending().length, s3.projectiles().length], [0, 0, 0]);
});

test('B2 hit target fields compose independently; live defense, missing metadata and kill casts',()=>{
  const filter={labels:['foe','boss'],defenses:['shield'],definitionIds:['bfoe:fixture'],tags:['tank','elite'],tiers:[3,4]};
  const bonus=effect('b2-bonus',{hitTarget:filter,op:{kind:'hp',mode:'damage',basis:'unit',factor:0.5}});
  const chill=effect('b2-chill',{hitTarget:filter,op:{kind:'restrict',move:true,attack:false},duration:S(2),stacking:{policy:'refresh',max:1}});
  const bounce=effect('b2-bounce',{hitTarget:filter,op:{kind:'cast',ability:'l2ability:ricochet-shot'}});
  const kill=effect('b2-kill',{trigger:'kill',hitTarget:filter,op:{kind:'cast',ability:'l2ability:ricochet-shot'}});
  const gun=ability('b2-gun',{attackType:'rifle',targeting:tgt,delivery:instant,effects:['l2effect:direct',bonus.id,chill.id,bounce.id,kill.id]});
  const extra=[bonus,chill,bounce,kill,gun], catalog=fixtureCatalog(extra);
  const meta={definitionId:'bfoe:fixture',tags:['tank'],tier:3};
  const good={label:'foe',defense:'shield',targetMeta:meta};
  for(const [patch,match] of [[{},true],[{label:'prop'},false],[{defense:'human'},false],[{targetMeta:{...meta,definitionId:'bfoe:other'}},false],[{targetMeta:{...meta,tags:['fast']}},false],[{targetMeta:{...meta,tier:2}},false],[{targetMeta:undefined},false],[{label:'boss',targetMeta:{...meta,tags:['elite'],tier:4}},true]]){
    const s=createL2Session({catalog,affinity:AFFINITY_ID,seed:1});
    const spec={...good,...patch,z:5};if(spec.targetMeta===undefined)delete spec.targetMeta;
    const t=s.spawn(dummy(spec)), next=s.spawn(dummy({x:1,z:6}));
    const src=spawnShooter(s,'b2-gun',{auto:false});
    assert.ok(s.activate(src,gun.id,{targetId:t}).ok);
    const base=10*TEST_AFFINITY.rifle[spec.defense];
    assert.ok(Math.abs(s.entity(t).hp-(100-base*(match?1.5:1)))<1e-8);
    assert.equal(s.entity(t).canMove,!match);assert.equal(s.entity(next).hp,match?95:100);
    const copy=restoreL2Session({catalog,snapshot:s.snapshot()});assert.equal(copy.digest(),s.digest());
    s.step();copy.step();assert.equal(copy.digest(),s.digest());
  }
  for(const [label,match] of [['foe',true],['prop',false]]){
    const s=createL2Session({catalog,affinity:AFFINITY_ID,seed:2});
    const t=s.spawn(dummy({...good,label,hp:1,z:5})), next=s.spawn(dummy({x:1,z:6}));
    const src=spawnShooter(s,'b2-gun',{auto:false});
    assert.ok(s.activate(src,gun.id,{targetId:t}).ok);
    const casts=s.drainEvents().filter(x=>x.type==='cast');
    // Base damage kills before the hit rider; kill-cast still sees the dead body's static metadata.
    assert.equal(casts.length,match?2:0);
    assert.equal(s.entity(next).hp,match?90:100);
  }
  assert.throws(()=>fixtureCatalog([effect('b2-bad',{...bonus.data,hitTarget:{tiers:[0]}})]));
  assert.throws(()=>fixtureCatalog([effect('b2-empty',{...bonus.data,hitTarget:{}})]));
});

test('B2 alternatives are OR across fields and apply exactly once on overlapping matches',()=>{
  const f=effect('b2-any',{hitTarget:{labels:['foe','boss'],any:[{labels:['boss']},{defenses:['large']},{tiers:[4,5]}]},op:{kind:'hp',mode:'damage',basis:'unit',factor:1}});
  const g=ability('b2-any',{attackType:'rifle',targeting:tgt,delivery:instant,effects:['l2effect:direct',f.id]});
  for(const [label,defense,tier,match] of [['boss','large',5,true],['foe','large',1,true],['foe','human',4,true],['foe','human',1,false],['prop','large',5,false]]){
    const s=session([f,g]);const t=s.spawn(dummy({label,defense,targetMeta:{definitionId:'fixture',tier},z:5}));const src=spawnShooter(s,'b2-any',{auto:false});
    assert.ok(s.activate(src,g.id,{targetId:t}).ok);
    assert.ok(Math.abs(s.entity(t).hp-(100-10*TEST_AFFINITY.rifle[defense]*(match?2:1)))<1e-8);
  }
  assert.throws(()=>fixtureCatalog([effect('b2-empty-branch',{...f.data,hitTarget:{any:[{}]}})]));
  assert.throws(()=>fixtureCatalog([effect('b2-activation',{...f.data,trigger:'activation',to:'self'})]));
});

test('non-blocking numeric ports receive each projectile once without spending ordinary or piercing hits',()=>{
  for(const ability of ['pistol','sniper','rocket']){
    const catalog=fixtureCatalog();
    const make=withGate=>{
      let s=createL2Session({catalog,affinity:AFFINITY_ID,seed:1});
      const src=spawnShooter(s,ability,{auto:false});
      const gate=withGate?s.spawn(dummy({vitals:'port',portAffinity:'l2',defense:'building',
        label:'numeric-port',projectileThrough:true,killable:false,displaceable:false,z:3,r:.65})):null;
      const a=s.spawn(dummy({z:5,hp:1000,maxHp:1000}));
      const b=s.spawn(dummy({z:6.5,hp:1000,maxHp:1000}));
      const target=gate??a;
      const aim=ability==='pistol'?undefined:{targetId:target};
      const activated=s.activate(src,'l2ability:'+ability,aim);assert.ok(activated.ok,JSON.stringify({ability,withGate,activated}));
      const events=[];let restored=false;
      for(let t=0;t<120;t++){
        s.step();const e=s.drainEvents();events.push(...e);
        if(withGate&&!restored&&e.some(x=>x.type==='port'&&x.tgt===gate)){
          assert.ok(s.projectiles().length>0,'gate must not terminate flight');
          s=restoreL2Session({catalog,snapshot:s.snapshot()});restored=true;
        }
      }
      return {events,gate,a,b,damage:[1000-s.entity(a).hp,1000-s.entity(b).hp],restored};
    };
    const plain=make(false),passed=make(true);
    const contacts=of(passed.events,'port',{tgt:passed.gate,mode:'damage'});
    assert.equal(contacts.length,1,ability+' gate counted once even if in splash');
    assert.ok(passed.restored);
    assert.ok(passed.damage[0]>0);
    assert.deepEqual(passed.damage,plain.damage,ability+' real enemy budget and damage unchanged');
    const gh=of(passed.events,'hit',{tgt:passed.gate})[0],eh=of(passed.events,'hit',{tgt:passed.a})[0];
    assert.equal(gh.proj,eh.proj,ability+' same physical shot reaches the enemy');
  }
  const s=session();
  assert.throws(()=>s.spawn(dummy({projectileThrough:true})),/port-only/);
});
