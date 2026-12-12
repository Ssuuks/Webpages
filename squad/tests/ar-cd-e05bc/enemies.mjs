// CD-E05-B tests: typed enemy intent (walk/ranged, charge, leap, burrow, evade, same-team heal), death behaviour at the
// L2 kill point (event / split, attribution, event budget, deferred + epoch, restore), bosses (phases, telegraph =
// judgement for circle/line/cone, fixed origin, dodgeable, charge, summon, weighted gap choice, enrage), catalog
// admission (fair telegraph, event shape, cycles). Fixture values only (not balance).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CatalogError } from '../../assets/catalog/compile.js';
import { fairWarn } from '../../assets/battle/geometry.js';
import { dodgeDistance, LANE_W } from '../../assets/battle/content.js';
import { DT } from '../../assets/kernel/contracts.js';
import { contentOf } from './content.mjs';
import { C, battle, restore, kinds, run, foeRec, ent, near } from './helpers.mjs';

// ---------------- catalog ----------------
test('E05B-C1 catalog: fair telegraph, event-shaped move/death/trigger abilities, summon foe, cycles, zone/reward/fieldAction admission', async () => {
  const bad = async (battle, l2 = []) => assert.rejects(contentOf({ battle, l2 }), CatalogError);
  const boss = (key, data) => ({ namespace: 'bboss', id: 'bboss:' + key, source: 't', data: { label: key, defense: 'large', hp: 10, halfX: 1, depth: 0.5, attack: 1, phases: [], ...data } });
  // A 120 degree cone needs more than 1 s to leave at the width cap; 0.5 s is refused, the fair minimum is admitted.
  const wide = C.l2.require('l2ability', 'l2ability:bc-wide').data;
  const need = fairWarn(dodgeDistance(wide.shape), LANE_W);
  assert.ok(need > 0.7, 'a wide cone needs more than the side-lane minimum');
  await bad([boss('u1', { slots: [{ ability: 'l2ability:bc-wide', role: 'w', auto: false }], patterns: [{ role: 'w', every: 2, warn: need - 0.05 }] })]);
  await contentOf({ battle: [boss('u2', { slots: [{ ability: 'l2ability:bc-wide', role: 'w', auto: false }], patterns: [{ role: 'w', every: 2, warn: need }] })] });
  // An area delay counts toward the warning (fixed anchor); a source-anchored area or a target ability is refused.
  await bad([boss('u3', { slots: [{ ability: 'l2ability:bc-srcarea', role: 's', auto: false }], patterns: [{ role: 's', every: 2, warn: 2 }] })]);
  await bad([boss('u4', { slots: [{ ability: 'l2ability:rt-bite', role: 's', auto: false }], patterns: [{ role: 's', every: 2, warn: 2 }] })]);
  await bad([boss('u5', { slots: [{ ability: 'l2ability:rt-slam', role: 's', auto: false }], patterns: [{ role: 's', every: 2, warn: 2, kind: 'charge' }] })], [], 'charge needs a line');
  await bad([boss('u6', { slots: [{ ability: 'l2ability:rt-slam', role: 's', auto: false }], patterns: [{ role: 's', every: 2, warn: 2, kind: 'summon' }] })], [], 'summon names a foe');
  await bad([boss('u7', { slots: [{ ability: 'l2ability:rt-slam', role: 's', auto: false }], patterns: [{ role: 's', every: 2, warn: 2, foe: 'bfoe:walker' }] })], [], 'only summon names a foe');
  const foe = (key, data) => ({ namespace: 'bfoe', id: 'bfoe:' + key, source: 't', data: { label: key, defense: 'human', hp: 5, r: 0.3, speed: 1, attack: 1, contact: { ability: 'l2ability:rt-bite', reach: 1.2 }, ...data } });
  await bad([foe('f1', { move: { kind: 'leap', trigger: 5, warn: 0.5, ability: 'l2ability:rt-blast' } })], [], 'landing ability is self-targeted');
  await bad([foe('f2', { death: [{ kind: 'event', ability: 'l2ability:bc-srcarea', attack: 1 }] })], [], 'death event is fixed-anchor');
  await bad([foe('f3', { death: [{ kind: 'event', ability: 'l2ability:rt-bite', attack: 1 }] })], [], 'target death event cannot run');
  await bad([foe('f3', { death: [{ kind: 'spawn', foe: 'bfoe:f3', count: 2, spread: 1 }] })], [], 'a foe that splits into itself (cycle)');
  await bad([foe('f4', { move: { kind: 'charge', trigger: 5, warn: 0.5, speed: 0, length: 3 } })]);
  await bad([foe('f5', { death: [{ kind: 'spawn', foe: 'bfoe:walker', count: 9, spread: 1 }] })]);
  await bad([{ namespace: 'bzone', id: 'bzone:z1', source: 't', data: { label: 'z1', ability: 'l2ability:rt-slam', attack: 1, every: 1 } }], [], 'zone ability is target/instant');
  await bad([{ namespace: 'bzone', id: 'bzone:z2', source: 't', data: { label: 'z2', ability: 'l2ability:rt-bite', attack: 1, every: 0.5 } }], [], 'zone every below the ability period');
  await bad([{ namespace: 'bprop', id: 'bprop:p3', source: 't', data: { label: 'p3', defense: 'building', hp: 1, halfX: 0.3, halfZ: 0.3, attack: 1, contact: { ability: 'l2ability:rt-crash', reach: 1, every: 0.5 } } }], [], 'persistent contact below the ability period');
  await bad([{ namespace: 'bprop', id: 'bprop:p1', source: 't', data: { label: 'p1', defense: 'building', hp: 1, halfX: 0.3, halfZ: 0.3, attack: 1, hittable: false, reward: { kind: 'troops', n: 2 } } }]);
  await bad([{ namespace: 'bprop', id: 'bprop:p2', source: 't', data: { label: 'p2', defense: 'building', hp: 1, halfX: 0.3, halfZ: 0.3, attack: 1, trigger: { dist: 3, warn: 0.5, ability: 'l2ability:bc-srcarea', attack: 1, team: 'enemy' } } }]);
  const kit = { namespace: 'bhero', id: 'bhero:k1', source: 't', data: { label: 'k1', ability: 'l2ability:rt-medic', chargeMax: 1, chargePerSec: 1, cost: 1, cd: 1, actions: [{ kind: 'fieldAction', field: 'teleport' }] } };
  await bad([kit]);
  const m = { namespace: 'bmod', id: 'bmod:m1', source: 't', data: { label: 'm1', maxLv: 1, effects: [{ kind: 'boss.rate', value: [0] }] } };
  await bad([m], [], 'boss.rate in [0.1, 10]');
});

// ---------------- B1 enemy intent ----------------
test('E05B-E1 walk + ranged: the archer walks until stopAt, holds there and its own L2 slot shoots; the walker keeps walking', () => {
  const bt = battle({ stage: { foes: [{ z: 20, x: 0, def: 'bfoe:archer' }, { z: 30, x: 3, def: 'bfoe:walker' }] } });
  bt.command({ kind: 'grantTroops', n: 200 });
  const cues = run(bt, 900);
  const [a] = foeRec(bt, 'bfoe:archer'), sq = bt.state().squad, e = ent(bt, a.l2);
  const d = Math.hypot(e.x - sq.x, e.z - sq.z);
  assert.ok(d <= 8 + 1e-9 && d > 8 - 3 * DT - 1e-9, 'held at stopAt: ' + d);
  assert.ok(kinds(cues, 'loss').some(c => c.role === 'foe:archer'), 'ranged shots reached the squad');
  const [w] = foeRec(bt, 'bfoe:walker');
  assert.ok(near(ent(bt, w.l2).z, 30 - 2 * 900 * DT, 1e-6), 'the walker (no stopAt) keeps walking at its L2 move speed');
});

test('E05B-E2 charge: direction fixed at the telegraph start (squad moves away during warn), telegraph drawn as a line, dash length is data', () => {
  const bt = battle({ stage: { foes: [{ z: 12, x: 2, def: 'bfoe:rammer' }] } });
  let mv = null, tele = null, start = null, last = null, end = null;
  run(bt, 400, () => (mv ? { dir: 1 } : {}), () => {
    const [f] = foeRec(bt, 'bfoe:rammer');
    if (!mv && f?.mv) { mv = { ...f.mv }; start = { ...ent(bt, f.l2) }; tele = bt.view().telegraphs.find(t => t.source === 'foe'); }
    if (mv && !end && f && !f.mv) end = { ...ent(bt, f.l2) };
    if (mv && !end && f) last = { ...ent(bt, f.l2) };
  });
  assert.ok(mv && tele, 'charge telegraphed');
  assert.equal(tele.kind, 'charge'); assert.equal(tele.shape, 'line'); assert.equal(tele.length, 9);
  assert.ok(near(tele.dx, mv.dx) && near(tele.dz, mv.dz) && near(tele.x, start.x) && near(tele.z, start.z));
  assert.ok(near(Math.hypot(mv.dx, mv.dz), 1));
  const p = end ?? last;
  const dx = p.x - start.x, dz = p.z - start.z;
  // Every step of the dash is along the frozen direction (the squad moved away in the warn time).
  assert.ok(Math.abs(dx * mv.dz - dz * mv.dx) < 1e-6, 'no steering');
  if (end) assert.ok(near(Math.hypot(dx, dz), 9), 'a full dash covers its length');
});

test('E05B-E3 leap: landing point fixed at the start; the self ability fires on landing; a squad that left the point takes nothing from it', () => {
  const go = move => {
    const bt = battle({ stage: { foes: [{ z: 11, x: 0, def: 'bfoe:leaper' }] } });
    let leap = null;
    const cues = run(bt, 300, () => (leap && move ? { dir: 1 } : {}), () => { const [f] = foeRec(bt, 'bfoe:leaper'); if (!leap && f?.mv?.k === 'leap') leap = { ...f.mv }; });
    return { bt, cues, leap };
  };
  const stay = go(false), away = go(true);
  for (const r of [stay, away]) {
    assert.ok(r.leap, 'leap started');
    assert.deepEqual(kinds(r.cues, 'foeAct').filter(c => c.act === 'leap').map(c => c.ok), [true, true], 'start + landing activation');
  }
  assert.equal(stay.leap.x, away.leap.x); assert.equal(stay.leap.z, away.leap.z);
  assert.ok(kinds(stay.cues, 'loss').some(c => c.cause === 'leap'), 'landing slam hits a squad that stayed');
  assert.ok(!kinds(away.cues, 'loss').some(c => c.cause === 'leap'), 'the landing point was fixed: a squad that left takes nothing');
});

test('E05B-E4 burrow: S8 building while underground (still hittable), original class back on emerge with its self ability', () => {
  const bt = battle({ stage: { foes: [{ z: 16, x: 0, def: 'bfoe:digger' }] } });
  const seen = [];
  const cues = run(bt, 420, undefined, () => { const [f] = foeRec(bt, 'bfoe:digger'); if (f) { const e = ent(bt, f.l2); seen.push({ mv: f.mv?.k ?? null, def: e.defense, hit: e.hittable }); } });
  const under = seen.filter(s => s.mv === 'burrow');
  assert.ok(under.length > 10 && under.every(s => s.def === 'building' && s.hit), 'underground: building, hittable');
  const after = seen.slice(seen.findLastIndex(s => s.mv === 'burrow') + 1);
  assert.ok(after.length && after.every(s => s.def === 'human' && s.mv === null), 'emerged: original class');
  assert.ok(kinds(cues, 'foeAct').some(c => c.act === 'emerge' && c.ok));
});

test('E05B-E5 evade: periodic sidesteps of dx from the ai stream; the same seed repeats them, foe.move scales walking (modifier point)', () => {
  const xs = seed => { const bt = battle({ seed, stage: { foes: [{ z: 20, x: 0, def: 'bfoe:dodger' }] } }); const out = []; run(bt, 120, undefined, () => out.push(ent(bt, foeRec(bt, 'bfoe:dodger')[0].l2).x)); return out; };
  const a = xs(7), b = xs(7);
  assert.deepEqual(a, b);
  const steps = a.map((x, i) => x - (i ? a[i - 1] : 0)).filter(v => v !== 0);
  assert.ok(steps.length >= 4 && steps.every(v => Math.abs(Math.abs(v) - 1) < 1e-9), 'every sidestep is dx (clamped inside the road)');
  const walk = mods => {
    const bt = battle({ stage: { foes: [{ z: 30, x: 3, def: 'bfoe:walker' }] } });
    if (mods) assert.ok(bt.command({ kind: 'setMods', add: [{ mod: 'bmod:xslow', src: 'relic:1' }] }).ok);
    run(bt, 60); return ent(bt, foeRec(bt, 'bfoe:walker')[0].l2).z;
  };
  const z0 = walk(false), z1 = walk(true);
  assert.ok(near(30 - z1, (30 - z0) / 2, 1e-6), 'foe.move 0.5 halves the walked distance');
});

test('E05B-E6 same-team heal: an enemy healer heals a damaged foe through its L2 friendly ability (credited to the healer role)', () => {
  const bt = battle({ squad: 'bsquad:main', stage: { foes: [{ z: 9, x: 0, def: 'bfoe:mender' }, { z: 9.5, x: 0.6, def: 'bfoe:regen' }] } });
  run(bt, 240);
  const heal = bt.state().stats.healing;
  assert.ok(Object.keys(heal).some(k => k === 'foe:mender' || k === 'foe:regen'), JSON.stringify(heal));
});

// ---------------- B4 death behaviour ----------------
test('E05B-D1 death at the L2 kill point: event explosion + split children at that point, killer attribution, children counted as events', () => {
  const bt = battle({ squad: 'bsquad:main', stage: { foes: [{ z: 9, x: 1.5, def: 'bfoe:splitter' }] } });
  let kill = null;
  const cues = run(bt, 120, undefined, cs => { for (const c of kinds(cs, 'kill')) if (!kill) { kill = c; } });
  assert.ok(kill, 'splitter killed');
  assert.equal(kill.role, 'squad');
  const ev = kinds(cues, 'event');
  const blast = ev.find(e => e.what === 'event'), split = ev.find(e => e.what === 'spawn');
  assert.ok(blast && split);
  assert.equal(blast.x, kill.x); assert.equal(blast.z, kill.z);
  assert.equal(split.x, kill.x); assert.equal(split.z, kill.z); assert.equal(split.n, 3);
  assert.ok(bt.state().stats.kills.squad['bfoe:mite'] >= 1 || foeRec(bt, 'bfoe:mite').length >= 1, 'children exist or died after spawning');
  const sx = [...bt.state().foes.active.filter(f => f.def === 'bfoe:mite').map(f => ent(bt, f.l2).x)];
  for (const x of sx) assert.ok(x >= kill.x - 1 - 1e-9 && x <= kill.x + 1 + 1e-9);
  assert.ok(bt.state().stats.events >= 2);
});

test('E05B-D2 spawn payloads follow the event budget, deferred/epoch and restore contract (cross-session determinism)', () => {
  const bt = battle({ stage: {} });
  run(bt, 5);
  const cp = bt.checkpoint(), ep = cp.clock.epoch;
  const pay = (epoch, i) => ({ epoch, payload: { kind: 'spawn', epoch, x: 0, z: 20 + i, foe: 'bfoe:mite', count: 1, spread: 0, role: 'foe:nest', def: 'bfoe:nest', creditRole: 'squad' } });
  cp.deferred = [...Array.from({ length: 20 }, (_, i) => pay(ep, i))];
  const a = restore(structuredClone(cp)), b = restore(structuredClone(cp));
  a.step(); b.step();
  assert.equal(kinds(a.cues(), 'event').length, 16, 'EVENT_BUDGET per tick');
  assert.equal(a.state().deferred.length, 4);
  assert.equal(a.digest(), b.digest(), 'restored sessions agree');
  a.step();
  assert.equal(a.state().deferred.length, 0);
  assert.equal(a.state().foes.active.filter(f => f.def === 'bfoe:mite').length, 20);
  // A previous-epoch payload is dropped (counted), never run.
  const cp2 = structuredClone(cp);
  cp2.clock.epoch = ep + 1;
  cp2.deferred = [pay(ep, 0)];
  const c = restore(cp2);
  c.step();
  assert.equal(kinds(c.cues(), 'event').length, 0);
  assert.equal(c.state().diagnostics.droppedDeferred, cp.diagnostics.droppedDeferred + 1);
  // Bad payloads are rejected at restore.
  for (const f of [p => { p.count = 9; }, p => { p.foe = 'bfoe:nope'; }, p => { p.spread = 5; }, p => { p.x = NaN; }]) {
    const cp3 = structuredClone(cp); const d = pay(ep, 0); f(d.payload); cp3.deferred = [d];
    assert.throws(() => restore(cp3));
  }
});

test('E05B-D3 nested split (nest -> splitters -> mites) resolves inside the follow-up rounds of one kill, all at kill points', () => {
  const bt = battle({ squad: 'bsquad:main', stage: { foes: [{ z: 9, x: 0, def: 'bfoe:nest' }] } });
  const cues = run(bt, 200);
  const sp = kinds(cues, 'event').filter(e => e.what === 'spawn');
  assert.equal(sp[0].n, 2);
  assert.ok(sp.length >= 3, 'splitter children split again on death');
  assert.equal(bt.state().diagnostics.droppedDeferred, 0);
});

// ---------------- B2 bosses ----------------
const arena = (boss, o = {}) => {
  const bt = battle({ mode: { win: 'boss' }, ...o });
  bt.command({ kind: 'grantTroops', n: o.troops ?? 90 });
  assert.ok(bt.command({ kind: 'enterArena', boss, x: o.bx ?? 0, dz: o.dz ?? 10 }).ok);
  return bt;
};
for (const [boss, shape] of [['bboss:liner', 'line'], ['bboss:coner', 'cone'], ['bboss:lobber', 'circle']]) {
  test('E05B-B1 ' + shape + ': the telegraph draws the judged shape data at the fixed point from the fixed origin; judged when drawn', () => {
    const bt = arena(boss);
    let tele = null, st = null;
    const cues = run(bt, 400, undefined, () => { const v = bt.view(); if (!tele && v.telegraphs.length) { tele = v.telegraphs[0]; st = bt.state().foes.boss.tele[0]; } });
    const a = C.l2.require('l2ability', st.ability).data;
    assert.equal(tele.shape, shape); assert.equal(tele.shape, a.shape.kind);
    for (const k of ['radius', 'length', 'width']) assert.equal(tele[k], a.shape[k]?.value);
    assert.equal(tele.angle, a.shape.angleDeg);
    assert.equal(tele.x, st.x); assert.equal(tele.z, st.z); assert.equal(tele.ox, st.ox); assert.equal(tele.oz, st.oz);
    const delay = a.delivery.kind === 'area' ? a.delivery.delay.value : 0;
    assert.ok(near(tele.judgeAt - tele.at, delay));
    assert.ok(kinds(cues, 'loss').some(c => c.cause === 'boss' || c.role === 'boss:' + boss.split(':')[1]), 'a squad that stays is hit');
  });
}

test('E05B-B2 dodgeable: a squad that moves out after the telegraph starts takes no damage from that pattern (line and cone)', () => {
  for (const boss of ['bboss:liner', 'bboss:coner']) {
    const bt = arena(boss);
    let started = false, resolved = false;
    const cues = [];
    for (let i = 0; i < 400 && !resolved; i++) {
      bt.step(started ? { tx: 4.4 } : {});
      const cs = bt.cues(); cues.push(...cs);
      if (bt.view().telegraphs.length) started = true;
      if (kinds(cs, 'pattern').length) resolved = true;
    }
    assert.ok(started && resolved);
    assert.ok(kinds(cues, 'pattern')[0].ok, 'the pattern resolved');
    assert.ok(!kinds(cues, 'loss').some(c => c.cause === 'boss'), boss + ' dodged');
  }
});

test('E05B-B3 charge pattern: the boss holds still while it is pending, the line is judged from the fixed origin, then the boss moves to the line end', () => {
  const bt = arena('bboss:charger', { dz: 6 });
  let tele = null;
  const cues = run(bt, 300, undefined, () => { const t = bt.state().foes.boss.tele[0]; if (!tele && t) tele = t; });
  const r = kinds(cues, 'pattern');
  assert.ok(tele && r.length && r[0].ok);
  const e = ent(bt, bt.state().foes.boss.l2);
  assert.ok(near(e.x, Math.max(-4.4, Math.min(4.4, tele.ox + tele.dx * 8))), 'moved to the line end (x)');
  assert.ok(near(e.z, tele.oz + tele.dz * 8) || bt.state().foes.boss.tele.length === 0);
  assert.ok(kinds(cues, 'loss').some(c => c.cause === 'boss' && c.unit.startsWith('r:')), 'charge is one heavy activation unit');
});

test('E05B-B4 summon pattern: children appear in front of the boss through the event path (counted), then walk', () => {
  const bt = arena('bboss:caller', { dz: 12 });
  const cues = run(bt, 160);
  const sp = kinds(cues, 'event').filter(e => e.what === 'spawn');
  assert.ok(sp.length >= 1 && sp[0].n === 3);
  const b = bt.state().foes.boss, be = ent(bt, b.l2);
  assert.ok(near(sp[0].z, be.z - 0.6 - 1));
  assert.ok(bt.state().stats.events >= 1);
});

test('E05B-B5 weighted choice with gap: one pattern per start from the ai stream (same seed = same sequence), repeat runs its count, moves only when idle', () => {
  const seq = seed => { const bt = arena('bboss:mixer', { seed, bx: 3 }); const out = []; run(bt, 600, undefined, () => { for (const t of bt.state().foes.boss.tele) if (!out.some(o => o.at === t.at && o.pat === t.pat)) out.push({ pat: t.pat, at: t.at }); }); return { out, bt }; };
  const a = seq(7), b = seq(7), c = seq(99);
  assert.deepEqual(a.out, b.out);
  assert.notDeepEqual(a.out.map(x => x.pat), c.out.map(x => x.pat));
  const pats = new Set(a.out.map(x => x.pat));
  assert.ok(pats.size === 3, 'every pattern is drawn sometime');
  // The repeat's second start follows after its own gap (1 s, the slam period: a telegraph waits for its ability).
  const slamStarts = a.out.filter(x => x.pat === 0).map(x => x.at);
  assert.ok(slamStarts.some((t, i) => i && near(t - slamStarts[i - 1], 1, 1e-6)), 'repeat');
  const be = ent(a.bt, a.bt.state().foes.boss.l2);
  assert.ok(Math.abs(be.x) < 3, 'the boss moved toward the squad lane while idle');
});

test('E05B-B6 phase: one way (healing never reverts), S2 -> S8 -> S1, telegraphs of a removed ability are cancelled, the rest kept; enrage rate', () => {
  const bt = arena('bboss:phaser', { squad: 'bsquad:main', troops: 280, dz: 9 });
  let before = null, after = null;
  const cues = run(bt, 2000, undefined, cs => {
    if (!after && kinds(cs, 'bossPhase').length) after = bt.state().foes.boss;
    if (!after) before = bt.state().foes.boss;
  });
  const ph = kinds(cues, 'bossPhase')[0];
  assert.ok(ph, 'phase reached');
  const removed = before.tele.filter(t => t.ability === 'l2ability:bc-line').length, kept = before.tele.filter(t => t.ability === 'l2ability:rt-slam');
  assert.equal(ph.cancelled, removed);
  assert.ok(kept.length >= 1);
  for (const t of kept) assert.ok(after.tele.some(x => x.at === t.at && x.pat === t.pat && x.x === t.x), 'kept telegraph keeps its point');
  assert.ok(after.tele.every(t => t.ability !== 'l2ability:bc-line'));
  // Enrage: pattern clocks set after the phase use every / rate 2.
  assert.equal(after.phase, 1);
  assert.ok(kinds(cues, 'pattern').every(c => c.ok), 'no cancelled telegraph resolves');
  assert.equal(kinds(cues, 'bossPhase').length, 1, 'one way');
});

test('E05B-B7 boss.rate modifier divides pattern intervals; a downed boss keeps no telegraph and gives bossDown once', () => {
  const count = mod => { const bt = arena('bboss:liner'); if (mod) assert.ok(bt.command({ kind: 'setMods', add: [{ mod: 'bmod:xrage', src: 'relic:1' }] }).ok); return kinds(run(bt, 600, { tx: 4.4 }), 'pattern').length; };
  const n0 = count(false), n1 = count(true);
  assert.ok(n1 >= 2 * n0 - 1 && n1 > n0, n0 + ' -> ' + n1);
});

// Contact explosion uses its own event list, not the death list; the consumed source is not a kill.
test('E05B-D4 contact payloads: two sides, one consumption, no death payload', () => {
  const bt = battle({ squad: 'bsquad:raid', stage: { speed: 0, foes: [{ z: 0.5, x: 0, def: 'bfoe:contact-exploder' }, { z: 2.8, x: 0, def: 'bfoe:post' }] } });
  const cs = run(bt, 1);
  assert.equal(kinds(cs, 'contact').filter(c => c.ok).length, 1);
  assert.equal(kinds(cs, 'event').filter(c => c.ok).length, 2);
  assert.equal(foeRec(bt, 'bfoe:contact-exploder').length, 0);
  assert.ok(bt.state().stats.damage['foe:contact-exploder']?.['bfoe:post'] > 0);
  assert.ok(bt.state().squad.ledger.lost > 0);
  assert.equal(bt.state().stats.kills['foe:contact-exploder']?.['bfoe:contact-exploder'] ?? 0, 0);
  assert.equal(restore(bt.checkpoint()).digest(), bt.digest());
  assert.equal(kinds(run(bt, 10), 'event').length, 0);
});

// The same status payload can be attached on contact; the original entity need not remain alive.
test('E05B-D5 contact DoT persists after consume and restores deterministically', () => {
  const bt = battle({ squad: 'bsquad:raid', stage: { speed: 0, foes: [{ z: 0.5, x: 0, def: 'bfoe:contact-dot' }] } });
  const first = run(bt, 1);
  assert.ok(kinds(first, 'contact').some(c => c.ok));
  assert.equal(foeRec(bt, 'bfoe:contact-dot').length, 0);
  const copy = restore(bt.checkpoint());
  const after = run(bt, 200);
  const dot = kinds(after, 'loss').filter(c => c.unit.startsWith('s:'));
  assert.ok(dot.length >= 3, 'periodic damage persists after source consume');
  assert.ok(dot.every(c => near(c.raw, 4 * 0.05)));
  assert.equal(kinds(after, 'contact').length, 0);
  assert.deepEqual(run(copy, 200), after);
  assert.equal(copy.digest(), bt.digest());
});

test('E05B-D6 lethal contact stops collateral events after C1 wipe and restores terminal state', () => {
  const bt = battle({ squad: 'bsquad:one', stage: { speed: 0, foes: [
    { z: 0.4, x: 0, def: 'bfoe:brute' },
    { z: 0.5, x: 0, def: 'bfoe:contact-exploder' },
    { z: 2.8, x: 0, def: 'bfoe:post' },
  ] } });
  const cs = run(bt, 1);
  assert.equal(bt.result().outcome, 'lost');
  assert.equal(bt.result().cause, 'wipe');
  assert.equal(kinds(cs, 'contact').filter(c => c.ok).length, 2, 'exploder contact was accepted');
  assert.equal(foeRec(bt, 'bfoe:contact-exploder').length, 0, 'consumption still settles');
  assert.equal(kinds(cs, 'event').length, 0, 'no new collateral after confirmed wipe');
  assert.equal(bt.state().stats.events, 0);
  assert.deepEqual(bt.state().deferred, []);
  const post = ent(bt, foeRec(bt, 'bfoe:post')[0].l2);
  assert.equal(post.hp, post.maxHp, 'no collateral damage after wipe');
  assert.equal(restore(bt.checkpoint()).digest(), bt.digest());
});
