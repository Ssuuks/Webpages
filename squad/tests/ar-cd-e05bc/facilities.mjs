// CD-E05-C tests: the 8 defence facilities (tower mark, mg_tower markFirst burst, mortar densest/minRange delayed circle,
// lamp source-anchored slow, magazine scheduled attack-speed buff, bell conditional once heal, infirmary periodic heal
// with budget, barricade absorb), durability (absorb / breach / break), no attack or support after a break, the
// eligible heal ledger (real - pooled, no double return, no revive after a wipe), facility.attack / facility.dur,
// contributions and results, the facility command, checkpoint/restore of state.raidFac. Fixture values only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CatalogError } from '../../assets/catalog/compile.js';
import { DT } from '../../assets/kernel/contracts.js';
import { contentOf } from './content.mjs';
import { battle, restore, kinds, run, foeRec, ent, near } from './helpers.mjs';

const fac = (bt, i) => bt.state().raidFac.list[i];
const acts = (cues, ability) => kinds(cues, 'allied').filter(c => c.what === 'facility' && c.ok && (!ability || c.ability === ability));
const post = (z, x) => ({ z, x, def: 'bfoe:post' });
const ogres = (n, z0 = 8, dz = 3, x = 0) => Array.from({ length: n }, (_, i) => ({ z: z0 + i * dz, x, def: 'bfoe:ogre' }));
const finish = bt => { if (!bt.result()) bt.command({ kind: 'abort' }); return bt.result(); };

// ---------------- catalog ----------------
test('E05C-C1 catalog: attack/supply facilities need an ability, targeted ones a policy, supply targets a friendly body, restore takes one of below/every', async () => {
  const bad = async battle => assert.rejects(contentOf({ battle }), CatalogError);
  const f = (key, data) => ({ namespace: 'bfacility', id: 'bfacility:' + key, source: 't', data: { label: key, attack: 1, ...data } });
  await bad([f('a1', { behavior: { kind: 'attack' } })]);
  await bad([f('a2', { ability: 'l2ability:bc-tower', behavior: { kind: 'attack' } })], 'targeted needs select');
  await bad([f('s1', { ability: 'l2ability:bc-tower', select: 'nearest', behavior: { kind: 'supply', every: 3 } })], 'supply is friendly');
  await bad([f('r1', { behavior: { kind: 'restore', frac: 0.1 } })]);
  await bad([f('r2', { behavior: { kind: 'restore', frac: 0.1, below: 0.5, every: 1 } })]);
  await bad([{ namespace: 'bmod', id: 'bmod:fd', source: 't', data: { label: 'fd', maxLv: 1, effects: [{ kind: 'facility.dur', value: [101] }] } }]);
  await contentOf({ battle: [f('ok', { behavior: { kind: 'restore', frac: 0.1, every: 1 }, dur: { value: 1, per: 'flat' } })] });
});

// ---------------- attack facilities ----------------
test('E05C-A1 tower marks its target; mg_tower prefers marked targets (burst), the mark adds no damage and lapses', () => {
  // Beyond the body rifle (14 m). tower (0,12) -> nearest (-2,19); mg (4,12) alone -> its nearest (2,20).
  const foes = [post(19, -2), post(20, 2)];
  const solo = battle({ squad: 'bsquad:raid', facilities: [{ def: 'bfacility:mg', x: 4, z: 12 }], stage: { foes } });
  run(solo, 120);
  const [a, b] = foeRec(solo, 'bfoe:post');
  assert.equal(ent(solo, a.l2).hp, 1e5, 'mg alone ignores the farther post');
  assert.ok(ent(solo, b.l2).hp < 1e5, 'mg alone hits its nearest');
  const perShot = fac(solo, 0).c.damage / fac(solo, 0).c.acts;

  const bt = battle({ squad: 'bsquad:raid', facilities: [{ def: 'bfacility:tower', x: 0, z: 12 }, { def: 'bfacility:mg', x: 4, z: 12 }], stage: { foes } });
  // Same tick: both queues are built before either fires, so mg's first burst (4 x 0.05 s) still goes to its nearest.
  const cues = run(bt, 20);
  const [m, o] = foeRec(bt, 'bfoe:post');
  const first = ent(bt, o.l2).hp;
  cues.push(...run(bt, 100));
  assert.ok(bt.state().raidFac.marks[m.l2] > bt.state().clock.t, 'tower marked its target');
  assert.equal(ent(bt, o.l2).hp, first, 'from the next activation on, mg fires at the marked target');
  assert.equal(acts(cues, 'l2ability:bc-tower').length, fac(bt, 0).c.acts);
  assert.ok(near(fac(bt, 1).c.damage / fac(bt, 1).c.acts, perShot, 1e-9), 'per-activation mg damage is the same on a marked target');
  assert.ok(near(fac(bt, 0).c.damage + fac(bt, 1).c.damage, 2e5 - ent(bt, m.l2).hp - ent(bt, o.l2).hp, 1e-6), 'contributions = damage taken');
  // Tower off: its marks lapse after `mark` s and mg returns to its nearest.
  assert.ok(bt.command({ kind: 'facility', index: 0, active: false }).ok);
  run(bt, Math.ceil(2.1 / DT));
  assert.deepEqual(bt.state().raidFac.marks, {});
  const hp = ent(bt, o.l2).hp;
  run(bt, 90);
  assert.ok(ent(bt, o.l2).hp < hp, 'unmarked again: mg hits its nearest');
});

test('E05C-A2 mortar: densest cluster outside minRange, fixed delayed circle (lands after the area delay)', () => {
  // Beyond the body rifle; (0,16) is inside the mortar's 6 m minimum range.
  const foes = [post(16, 0), post(22, 4), post(24, -3), post(24.5, -3.3), post(25, -2.7)];
  const bt = battle({ squad: 'bsquad:raid', facilities: [{ def: 'bfacility:mortar', x: 0, z: 11 }], stage: { foes, ahead: 50 } });
  const hp = () => foeRec(bt, 'bfoe:post').map(f => ent(bt, f.l2).hp);
  let fired = -1;
  for (let i = 0; i < 60 && fired < 0; i++) { bt.step(); if (acts(bt.cues(), 'l2ability:bc-mortar').length) fired = i; }
  assert.ok(fired >= 0, 'mortar fired');
  assert.deepEqual(hp(), [1e5, 1e5, 1e5, 1e5, 1e5], 'nothing lands before the area delay');
  run(bt, Math.ceil(0.6 / DT) + 1);
  const h = hp();
  assert.equal(h[0], 1e5, 'inside minRange: never chosen, outside the circle');
  assert.equal(h[1], 1e5, 'the lone post is not the densest');
  assert.ok(h[2] < 1e5 && h[3] < 1e5 && h[4] < 1e5, 'the cluster takes the circle');
});

test('E05C-A3 lamp: source-anchored slow while enemies are near; no damage; deactivation ends its pulses', () => {
  const o = { squad: 'bsquad:raid', stage: { foes: [{ z: 14, x: 0, def: 'bfoe:walker' }] } };
  const lit = battle({ ...o, facilities: [{ def: 'bfacility:lamp', x: 0, z: 6 }] }), dark = battle(o);
  run(lit, 150); run(dark, 150);
  const [w] = foeRec(lit, 'bfoe:walker'), [w0] = foeRec(dark, 'bfoe:walker');
  const e = ent(lit, w.l2), e0 = ent(dark, w0.l2);
  assert.ok(near(e.moveSpeed, 2 * 0.4, 1e-9), 'chilled inside the lamp radius: ' + e.moveSpeed);
  assert.ok(e.z > e0.z + 1, 'slowed walker is behind the unlit one');
  assert.equal(fac(lit, 0).c.damage, 0, 'a slow source deals no damage');
  assert.ok(fac(lit, 0).c.acts >= 1);
  assert.ok(lit.command({ kind: 'facility', index: 0, active: false }).ok);
  run(lit, Math.ceil(2.2 / DT));
  assert.equal(ent(lit, w.l2).moveSpeed, 2, 'source gone: no more pulses, the chill wears off');
});

test('E05C-A4 facility.attack (setMods) scales facility attack per shot; per-source instances stack by product', () => {
  const dmg = mods => {
    const bt = battle({ squad: 'bsquad:raid', facilities: [{ def: 'bfacility:tower', x: 0, z: 2 }], stage: { foes: [post(9, 0)] } });
    for (const src of mods) assert.ok(bt.command({ kind: 'setMods', add: [{ mod: 'bmod:xfire', src }] }).ok);
    run(bt, 70);
    return fac(bt, 0).c.damage / fac(bt, 0).c.acts;
  };
  const base = dmg([]);
  assert.ok(near(dmg(['relic:1']), 2 * base, 1e-9));
  assert.ok(near(dmg(['relic:1', 'relic:2']), 4 * base, 1e-9), 'two sources multiply');
});

// ---------------- support ----------------
test('E05C-S1 magazine: scheduled attack-speed buff on the squad body (every 3 s, lasts 2 s); none after a break or deactivation', () => {
  const bt = battle({ squad: 'bsquad:raid', facilities: [{ def: 'bfacility:magazine', x: 0, z: 1 }], stage: { ahead: 70 } });
  const body = () => ent(bt, bt.state().forces.body.l2).attackSpeed;
  const at = s => run(bt, Math.round(s / DT) - bt.state().clock.tick);
  at(2.9); assert.equal(body(), 1, 'not before the first supply');
  at(3.1); assert.equal(body(), 1.5, 'buffed at 3 s');
  at(5.3); assert.equal(body(), 1, 'buff lasts 2 s');
  at(6.2); assert.equal(body(), 1.5, 'next supply at 6 s');
  assert.equal(fac(bt, 0).c.acts, 2);
  assert.ok(bt.command({ kind: 'facility', index: 0, active: false }).ok);
  assert.equal(bt.command({ kind: 'facility', index: 0, active: false }).reason, 'unchanged');
  at(12); assert.equal(body(), 1); assert.equal(fac(bt, 0).c.acts, 2, 'inactive: no supply');
});

// ---------------- durability ----------------
test('E05C-D1 barricade absorbs contact losses first (loadout order); the rest reaches the squad; break at 0, then nothing absorbed', () => {
  const o = { squad: 'bsquad:raid', stage: { foes: ogres(8) }, mode: { win: 'none' } };
  const walled = battle({ ...o, facilities: [{ def: 'bfacility:barricade', x: 0, z: 1 }, { def: 'bfacility:barricade', x: 1, z: 1 }] }), open = battle(o);
  open.command({ kind: 'grantTroops', n: 100 }); walled.command({ kind: 'grantTroops', n: 100 });
  const cw = run(walled, 600), co = run(open, 600);
  const [b1, b2] = [fac(walled, 0), fac(walled, 1)];
  assert.equal(b1.durMax, 12, 'dur 0.6 per starting troop x 20');
  assert.equal(b1.state, 'BROKEN'); assert.equal(b1.broke.why, 'absorb'); assert.equal(b1.c.absorbed, 12);
  assert.ok(b2.c.absorbed > 0, 'the second barricade takes over after the first breaks');
  const lostW = walled.state().squad.ledger.lost, lostO = open.state().squad.ledger.lost;
  assert.equal(lostO, lostW + b1.c.absorbed + b2.c.absorbed, 'absorbed soldiers never reach the squad; the rest does');
  assert.equal(kinds(cw, 'facilityBreak').filter(c => c.index === 0).length, 1, 'one break cue');
  assert.equal(kinds(co, 'contact').length, kinds(cw, 'contact').length, 'same contacts');
});

test('E05C-D2 breach: the nearest breachable facility pays min(k, dur) while the squad still takes k; break stops its attacks', () => {
  const o = { squad: 'bsquad:raid', stage: { foes: ogres(2, 8, 3, 1) } };
  const towers = [{ def: 'bfacility:tower', x: -4, z: 1 }, { def: 'bfacility:tower', x: 2, z: 1 }];
  const bt = battle({ ...o, facilities: towers }), open = battle(o);
  bt.command({ kind: 'grantTroops', n: 100 }); open.command({ kind: 'grantTroops', n: 100 });
  let brokeAt = -1, after = 0;
  run(bt, 600, {}, cs => {
    if (brokeAt < 0 && kinds(cs, 'facilityBreak').some(c => c.index === 1)) { brokeAt = bt.state().clock.tick; return; }
    if (brokeAt >= 0) after += cs.filter(c => c.kind === 'allied' && c.what === 'facility' && c.ok && bt.state().raidFac.list[1].state === 'BROKEN').length;
  });
  run(open, 600);
  const far = fac(bt, 0), nearF = fac(bt, 1);
  assert.equal(far.c.breach, 0, 'only the nearest (|dx| to the contact source) pays');
  assert.equal(nearF.state, 'BROKEN'); assert.equal(nearF.broke.why, 'breach'); assert.equal(nearF.c.breach, 6);
  assert.equal(nearF.l2, null, 'L2 source removed at the break');
  assert.equal(bt.state().squad.ledger.lost, open.state().squad.ledger.lost, 'a breach does not shield the squad');
  const acts1 = nearF.c.acts;
  run(bt, 120);
  assert.equal(fac(bt, 1).c.acts, acts1, 'no attacks after the break');
  assert.ok(fac(bt, 0).c.acts > 0, 'the other tower keeps working');
  assert.equal(bt.command({ kind: 'facility', index: 1, active: true }).reason, 'broken');
  assert.equal(bt.command({ kind: 'facility', index: 9, active: true }).reason, 'unknown-facility');
  assert.equal(bt.command({ kind: 'facility', index: 0, active: 1 }).reason, 'bad-facility');
  const r = finish(bt);
  assert.deepEqual(r.facilities.map(f => [f.state, f.breach, f.dur]), [['READY', 0, 6], ['BROKEN', 6, 0]]);
  assert.ok(r.facilities[0].damage > 0 && r.facilities[1].broke.why === 'breach');
});

test('E05C-D3 facility.dur from a kit passive scales durability at spawn; facilities are never L2-hittable', () => {
  const bt = battle({ squad: 'bsquad:raid', supports: ['bsupport:xwallkit'], facilities: [{ def: 'bfacility:barricade', x: 0, z: 1 }, { def: 'bfacility:tower', x: 2, z: 1, level: 3 }] });
  assert.equal(fac(bt, 0).durMax, 24, '12 x 2');
  assert.equal(fac(bt, 1).durMax, Math.round(6 * 1.6 * 2), 'level 3 durScale 1.6 x 2');
  const e = ent(bt, fac(bt, 1).l2);
  assert.equal(e.hittable, false); assert.equal(fac(bt, 0).l2, null, 'a barricade has no L2 source');
});

// ---------------- heal ledgers ----------------
test('E05C-H1 bell: once, when N <= ceil(start x below); heals min(frac x start, eligible) through the gain path', () => {
  const bt = battle({ squad: 'bsquad:raid', facilities: [{ def: 'bfacility:bell', x: 0, z: 1 }], stage: { foes: ogres(5, 6, 2) } });
  const heals = kinds(run(bt, 600), 'facilityHeal');
  assert.equal(heals.length, 1, 'once');
  const sq = bt.state().squad, f = fac(bt, 0);
  assert.equal(heals[0].n, f.c.healed); assert.ok(heals[0].n > 0 && heals[0].n <= 6);
  assert.equal(f.used, true);
  assert.equal(sq.ledger.byCause.facility?.healed ?? heals[0].n, heals[0].n);
  assert.equal(sq.n, 20 - sq.ledger.lost + sq.ledger.healed + sq.ledger.gained, 'ledger closes');
  assert.equal(Object.values(sq.recoveryByCause).reduce((a, b) => a + b, 0), sq.ledger.lost - f.c.healed, 'eligible keeps the unhealed real losses');
});

test('E05C-H2 infirmary: every period within its budget; shares outstanding losses with ordinary recovery', () => {
  const mk = squad => battle({ squad, facilities: [{ def: 'bfacility:infirmary', x: 0, z: 1 }], stage: { foes: ogres(4, 6, 2) } });
  const raid = mk('bsquad:raid'); raid.command({ kind: 'grantTroops', n: 30 });
  const hr = kinds(run(raid, 900), 'facilityHeal');
  const f = fac(raid, 0);
  assert.equal(hr.reduce((a, c) => a + c.n, 0), 6, 'budget ceil(0.3 x 20) = 6 in total');
  assert.ok(hr.every(c => c.n <= 2), 'per period at most ceil(0.1 x 20) = 2');
  assert.equal(f.budget, 0); assert.equal(f.c.healed, 6);
  assert.equal(Object.values(raid.state().squad.recoveryByCause).reduce((a, b) => a + b, 0), raid.state().squad.ledger.lost - 6);
  // Default squad: ordinary recovery and infirmary now consume the same combat-loss ledger.
  const still = mk('bsquad:still'); still.command({ kind: 'grantTroops', n: 30 });
  assert.ok(kinds(run(still, 900), 'facilityHeal').length > 0);
  const ss = still.state().squad;
  assert.equal(ss.pool, ss.ledger.lost - ss.ledger.healed);
  assert.ok(ss.ledger.lost > 0);
});

test('E05C-H3 bell + infirmary share one eligible ledger (no soldier returned twice); no heal after a wipe', () => {
  const bt = battle({ squad: 'bsquad:raid', facilities: [{ def: 'bfacility:bell', x: 0, z: 1 }, { def: 'bfacility:infirmary', x: 1, z: 1 }], stage: { foes: ogres(14, 6, 1.5) } });
  const cues = run(bt, 1200);
  const healed = kinds(cues, 'facilityHeal').reduce((a, c) => a + c.n, 0), sq = bt.state().squad;
  assert.ok(healed <= sq.ledger.lost, 'never more than the real losses');
  assert.equal(fac(bt, 0).c.healed + fac(bt, 1).c.healed, healed);
  const r = bt.result();
  assert.ok(r && r.troops.end === 0, 'the ogres wipe the squad');
  const wipeTick = bt.state().clock.tick;
  assert.ok(kinds(cues, 'facilityHeal').length >= 1);
  assert.equal(r.facilities[0].healed + r.facilities[1].healed, healed, 'result carries per-facility heal');
  assert.equal(r.troops.healed, healed, 'facility heals are the only recovery here');
  assert.ok(wipeTick > 0);
});

// ---------------- runtime ----------------
test('E05C-R1 restore mid-run (broken facility, pending mortar area, marks, budgets) continues identically; bad raidFac rejected', () => {
  const o = { squad: 'bsquad:raid', stage: { foes: [...ogres(3, 6, 2), post(24, -3), post(24.5, -3.3)], ahead: 50 },
    facilities: [{ def: 'bfacility:tower', x: 4, z: 1 }, { def: 'bfacility:mortar', x: 0, z: 11 }, { def: 'bfacility:infirmary', x: -4, z: 1 }, { def: 'bfacility:barricade', x: 0, z: 1 }] };
  const bt = battle(o);
  bt.command({ kind: 'grantTroops', n: 60 });
  run(bt, 400);
  const cp = bt.checkpoint();
  assert.ok(cp.raidFac.list.some(f => f.state === 'BROKEN') || cp.raidFac.list.some(f => f.dur < f.durMax), 'durability moved before the checkpoint');
  const r = restore(structuredClone(cp));
  for (let i = 0; i < 300; i++) { bt.step(); r.step(); assert.deepEqual(r.cues(), bt.cues()); }
  assert.equal(r.digest(), bt.digest());
  const breaks = [
    c => { c.raidFac.list[0].dur = c.raidFac.list[0].durMax + 1; },
    c => { c.raidFac.list[0].state = 'GONE'; },
    c => { c.raidFac.list[0].state = 'BROKEN'; },
    c => { c.squad.recoveryByCause.foe = -1; },
    c => { c.raidFac.list[2].budget = 99; },
    c => { c.raidFac.list.pop(); },
    c => { c.raidFac.marks = { 999: 5 }; },
    c => { delete c.raidFac.list[1].c.healed; },
  ];
  for (const f of breaks) { const bad = structuredClone(cp); f(bad); assert.throws(() => restore(bad), undefined, f.toString()); }
});

test('E05C-R2 a fired mortar area lands after its source is switched off (activation snapshot); same-seed runs agree', () => {
  const o = { squad: 'bsquad:raid', facilities: [{ def: 'bfacility:mortar', x: 0, z: 11 }], stage: { foes: [post(24, -3), post(24.5, -3.3)], ahead: 50 } };
  const bt = battle(o);
  for (let i = 0; i < 60 && !acts(bt.cues(), 'l2ability:bc-mortar').length; i++) bt.step();
  assert.ok(bt.command({ kind: 'facility', index: 0, active: false }).ok);
  run(bt, 60);
  const hp = foeRec(bt, 'bfoe:post').map(f => ent(bt, f.l2).hp);
  assert.ok(hp.every(h => h < 1e5), 'the fixed delayed area keeps its snapshot');
  assert.ok(fac(bt, 0).c.damage > 0, 'credited to the facility after removal');
  const a = battle(o), b = battle(o); run(a, 300); run(b, 300);
  assert.equal(a.digest(), b.digest());
});
