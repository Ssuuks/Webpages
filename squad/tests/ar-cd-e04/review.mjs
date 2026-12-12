// CD-E04 independent review counterexamples (PR #312 review, V1-01..V1-05, P2-2). Each test reproduces the reported
// defect path and pins the corrected contract. Fixture values only (not balance).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ValidationError } from '../../assets/kernel/contracts.js';
import { CatalogError } from '../../assets/catalog/compile.js';
import { createBattle, restoreBattle } from '../../assets/battle/runtime.js';
import { SQUAD_R_CAP, WINDOW_MARGIN, abilityReach, requiredAhead } from '../../assets/battle/content.js';
import { radiusOf, shapeOf } from '../../assets/battle/squad.js';
import { ROAD } from '../../assets/battle/geometry.js';
import { ability, effect, AFFINITY_ID } from '../ar-cd-e01/fixtures.mjs';
import { contentOf, configOf, stageOf, grunts, RT_BATTLE } from './content.mjs';

const C = await contentOf();
const battle = (o = {}, ports, content = C) => createBattle({ config: configOf(o), content, ports });
const restore = (cp, ports, content = C) => restoreBattle({ checkpoint: cp, content, ports });
const tickOf = bt => bt.facts().tick;
const runUntil = (bt, pred, max = 3000, input) => { for (let i = 0; i < max; i++) { if (pred(bt)) return true; if (bt.result()) return false; bt.step(typeof input === 'function' ? input(i) : input); } return pred(bt); };
function run(bt, n, input) {
  const out = [];
  for (let i = 0; i < n && !bt.result(); i++) { bt.step(typeof input === 'function' ? input(i) : input); for (const c of bt.cues()) out.push({ ...c, tick: tickOf(bt) }); }
  return out;
}
const kinds = (cues, k) => cues.filter(c => c.kind === k);
const M = v => ({ value: v, unit: 'M' }), S = v => ({ value: v, unit: 'Sec' }), MPS = v => ({ value: v, unit: 'MPerSec' });
const def = (namespace, key, data) => ({ namespace, id: namespace + ':' + key, source: 'tests/ar-cd-e04/review.mjs', data });
const withData = (id, patch) => { const d = structuredClone(RT_BATTLE.find(x => x.id === id)); Object.assign(d.data, patch); return d; };

// ---------------- V1-01 ----------------
test('V1-01 bossDown -> offer(back arena) -> choose(beginSegment{stage}) -> run: z advances, new foes/gates work, epoch, restore', () => {
  const next = stageOf({ speed: 6, rows: [{ z: 6, cells: [{ op: 'add', value: 7, x0: -5, x1: 5 }] }], foes: [{ z: 24, x: 0, def: 'bfoe:post' }] });
  const log = [];
  const hook = { onFact: f => { log.push(f.kind); return f.kind === 'bossDown' ? [{ kind: 'openOffer', offerId: 'seg', choices: [[{ kind: 'beginSegment', stage: next }]] }] : []; } };
  const bt = battle({ squad: 'bsquad:still', stage: { speed: 0 }, mode: { win: 'none' } }, hook);
  assert.ok(bt.command({ kind: 'enterArena', boss: 'bboss:dummy', x: 0, dz: 8 }).ok);
  assert.ok(runUntil(bt, b => b.facts().phase === 'offer', 600));
  assert.equal(bt.state().mode.back, 'arena', 'the offer opened from the arena');
  const e0 = bt.state().clock.epoch, z0 = bt.state().squad.z, n0 = bt.facts().n;
  // Contract counterexamples first: no stage / short window are rejected, nothing changes.
  const d = bt.digest();
  assert.equal(bt.command({ kind: 'beginSegment' }).reason, 'stage-required');
  assert.equal(bt.digest(), d);
  assert.ok(bt.command({ kind: 'choose', offerId: 'seg', pick: 0 }).ok);
  assert.notEqual(bt.digest(), d);
  let st = bt.state();
  assert.equal(st.clock.phase, 'run', 'beginSegment returns the run to run (not back to the arena)');
  assert.equal(st.clock.epoch, e0 + 1); assert.equal(st.foes.boss, null); assert.equal(st.mode.reached, false);
  assert.equal(st.mode.back, undefined); assert.equal(st.mode.offer, null);
  const cp = bt.checkpoint(), rb = restore(cp);
  assert.deepEqual(rb.checkpoint(), cp);
  const cues = run(bt, 90), rcues = run(rb, 90);
  assert.equal(rb.digest(), bt.digest(), 'restored session continues identically');
  assert.deepEqual(rcues, cues);
  st = bt.state();
  assert.ok(st.squad.z > z0 + 6, 'speed 6 moves the squad forward: ' + st.squad.z);
  assert.deepEqual(kinds(cues, 'gate').map(g => [g.op, g.value]), [['add', 7]], 'the new segment gate applies once');
  assert.ok(st.squad.ledger.byCause.gate.gained === 7 && bt.facts().n >= n0 + 7 - st.squad.ledger.lost);
  assert.deepEqual(st.foes.active.map(f => f.def), ['bfoe:post'], 'the new segment foe entered the window');
  run(bt, 90);
  assert.ok(bt.state().stats.damage.squad['bfoe:post'] > 0, 'and the squad body fires at it');
});

test('V1-01 beginSegment requires an admitted StageSpec with the window contract; from run it stays run', () => {
  const bt = battle({ squad: 'bsquad:still', stage: { speed: 0 } });
  const d = bt.digest();
  for (const [cmd, why] of [[{ kind: 'beginSegment' }, 'stage-required'], [{ kind: 'beginSegment', stage: stageOf({ ahead: 10 }) }, 'window'],
    [{ kind: 'beginSegment', stage: { ...stageOf(), extra: 1 } }, /^invalid:/], [{ kind: 'beginSegment', stage: stageOf({ foes: [{ z: 5, x: 0, def: 'bfoe:nope' }] }) }, /^invalid:/]]) {
    const r = bt.command(cmd);
    assert.equal(r.ok, false);
    if (typeof why === 'string') assert.equal(r.reason, why); else assert.match(r.reason, why);
    assert.equal(bt.digest(), d, JSON.stringify(cmd));
  }
  assert.ok(bt.command({ kind: 'beginSegment', stage: stageOf({ speed: 3 }) }).ok);
  assert.equal(bt.facts().phase, 'run');
  run(bt, 30);
  assert.ok(bt.state().squad.z > 1);
});

// ---------------- V1-02 ----------------
test('V1-02 formation radius cap is one engine constant 1.4: any bsquad cap is refused; R never exceeds 1.4 at any N', async () => {
  assert.equal(SQUAD_R_CAP, 1.4);
  assert.ok(SQUAD_R_CAP <= ROAD / 3);
  const main = RT_BATTLE.find(x => x.id === 'bsquad:main').data;
  for (const cap of [1.41, 1.6, 1.0, 1.4]) {
    await assert.rejects(contentOf({ battle: [def('bsquad', 'wide', { ...structuredClone(main), cap })] }), CatalogError, 'cap ' + cap);
  }
  await contentOf({ battle: [def('bsquad', 'wide', structuredClone(main))] }); // positive control: no cap field compiles
  for (const n of [1, 9, 60, 300, 1e6]) assert.ok(radiusOf(n) <= 1.4);
  assert.equal(radiusOf(1e6), 1.4);
  assert.ok(radiusOf(34) < 1.4 && radiusOf(35) === 1.4, 'the cap binds from N = 35 (0.35 + 0.18 sqrt N)');
  const bt = battle({ squad: 'bsquad:still', stage: { speed: 0 } });
  bt.command({ kind: 'grantTroops', n: 10_000 });
  bt.step();
  assert.equal(bt.facts().n, 300, 'N upper bound nMax');
  const body = bt.l2view().entity(bt.state().forces.body.l2);
  assert.deepEqual({ circles: body.circles.map(c => ({ ...c })) }, shapeOf(1.4));
});

// ---------------- V1-03 ----------------
const busy = () => ({ stage: { speed: 6, foes: grunts(60, 10, 1.2), rows: [{ z: 4, cells: [{ op: 'add', value: 12, x0: -5, x1: 0 }, { op: 'mul', value: 2, x0: 0, x1: 5 }] }, { z: 40, cells: [{ op: 'div', value: 2, x0: -5, x1: 5 }] }], props: [{ z: 15, x: -2, def: 'bprop:drum' }, { z: 16, x: 0.5, def: 'bprop:drum' }, { z: 25, x: 3, def: 'bprop:wall' }] }, hero: 'bhero:captain', specials: ['bspecial:medic', 'bspecial:gunner'], facilities: [{ def: 'bfacility:turret', x: 0, z: 0 }], mode: { win: 'distance', endZ: 70 } });
const input = i => ({ dir: (i % 150) < 75 ? 1 : -1, skill: i % 37 === 0 });
test('V1-03 checkpoint domain invariants: tampered N/ledger/pool/shapeN/phase/offer/links/cursors/affinity/live window are rejected', () => {
  const a = battle(busy());
  run(a, 200, input);
  const cp = a.checkpoint();
  assert.ok(cp.squad.sp.length === 2 && cp.forces.hero && cp.foes.active.length > 0, 'fixture covers specials, hero and active foes');
  const t = f => { const x = structuredClone(cp); f(x); return x; };
  const cases = [
    ['N negative', x => { x.squad.n = -10; }, /squad\.n/],
    ['N above nMax', x => { x.squad.n = 301; }, /squad\.n/],
    ['N not from the ledger', x => { x.squad.n += 1; x.squad.peak = Math.max(x.squad.peak, x.squad.n); }, /ledger/],
    ['N fractional', x => { x.squad.n += 0.5; }, /squad\.n/],
    ['ledger total', x => { x.squad.ledger.lost += 1; }, /ledger/],
    ['pool negative', x => { x.squad.pool = -1; }, /pool/],
    ['pool above losses', x => { x.squad.pool = x.squad.ledger.lost + 1; }, /pool/],
    ['lossFrac 1', x => { x.squad.lossFrac = 1; }, /lossFrac/],
    ['shapeN 0', x => { x.squad.shapeN = 0; }, /shapeN/],
    ['wiped with N', x => { x.squad.wiped = true; }, /wiped|lost/],
    ['peak below N', x => { x.squad.peak = x.squad.n - 1; }, /peak/],
    ['offer phase without offer', x => { x.clock.phase = 'offer'; }, /offer/],
    ['back outside an offer', x => { x.mode.back = 'arena'; }, /back/],
    ['arena without boss', x => { x.clock.phase = 'arena'; }, /boss/],
    ['unknown pending fact', x => { x.pendingFacts.push({ kind: 'nope' }); }, /pendingFacts/],
    ['special roster desync', x => { x.squad.sp.pop(); }, /sources/],
    ['hero charge above max', x => { x.forces.hero.charge = 1e9; }, /hero/],
    ['facility removed', x => { x.raidFac.list = []; }, /raidFac|registry/],
    ['foe cursor out of range', x => { x.foes.next = 999; }, /foes\.next/],
    ['row cursor out of range', x => { x.field.row = -1; }, /field\.row/],
    ['tombstone also live', x => { const id = x.forces.body.l2; x.tombstones[id] = x.registry[id]; }, /tombstone/],
    ['nextId behind records', x => { x.nextId = 1; }, /registry/],
    ['L2 tick differs', x => { x.clock.tick += 1; x.clock.t = x.clock.tick / 60; }, /tick/],
    ['clock t differs', x => { x.clock.t += 1; }, /clock\.t/],
    ['terminal cause on a live run', x => { x.clock.cause = 'abort'; }, /cause/],
    ['diagnostics negative', x => { x.diagnostics.saturated = -1; }, /diagnostics/],
    ['deferred payload def', x => { x.deferred.push({ epoch: x.clock.epoch, payload: { kind: 'explode', x: 0, z: 0, team: 'ally', ability: 'l2ability:rt-blast', attack: 8, role: 'hazard:drum', def: 'bprop:nope' } }); }, /deferred/],
    ['body weapon unknown', x => { x.forces.body.weapon = 'bweapon:nope'; }, ValidationError],
    ['L2 affinity differs from content', x => { x.l2.affinity = AFFINITY_ID; }, /affinity/],
    ['live window below the loadout reach', x => { x.field.stage = { ...structuredClone(x.config.stage), window: { ahead: 15, back: 4 } }; }, /field\.stage\.window/],
  ];
  for (const [name, f, why] of cases) assert.throws(() => restore(t(f)), why, name);
  assert.deepEqual(restore(cp).checkpoint(), cp, 'untampered checkpoint still restores');
});

test('V1-03 normal checkpoints restore in run / offer / arena / terminal, incl. a lagging shapeN and a stopped terminal L2 tick', () => {
  const same = bt => { const cp = bt.checkpoint(), r = restore(cp, bt.__ports); assert.deepEqual(r.checkpoint(), cp); return r; };
  // run with shapeN != N (losses after R2 this tick): allowed lag, recomputed next R2.
  const a = battle(busy());
  let lag = false;
  for (let i = 0; i < 900 && !a.result(); i++) {
    a.step(input(i));
    const st = a.state();
    if (st.squad.shapeN !== st.squad.n) { lag = true; const r = same(a); a.step(input(i + 1)); r.step(input(i + 1)); assert.equal(r.digest(), a.digest()); break; }
  }
  assert.ok(lag, 'a checkpoint with shapeN != N occurred');
  // arena and offer
  const hook = { onFact: f => (f.kind === 'bossDown' ? [{ kind: 'openOffer', offerId: 'o', choices: [[{ kind: 'grantTroops', n: 1 }]] }] : []) };
  const b = battle({ squad: 'bsquad:still', stage: { speed: 0 } }, hook);
  b.command({ kind: 'enterArena', boss: 'bboss:dummy', x: 0, dz: 8 });
  b.step(); assert.equal(b.facts().phase, 'arena'); same(b);
  assert.ok(runUntil(b, x => x.facts().phase === 'offer', 600)); same(b);
  // terminal: won by distance, then R0 ticks advance the clock while L2 stays frozen.
  const w = battle(busy());
  runUntil(w, () => false, 1500, input);
  assert.equal(w.result().outcome, 'won');
  w.step(); w.step();
  assert.ok(w.state().clock.tick > w.l2view().tick, 'terminal: L2 tick stopped');
  same(w);
  // terminal: lost (wipe) by a division gate.
  const l = battle({ squad: 'bsquad:one', stage: { speed: 6, rows: [{ z: 2, cells: [{ op: 'mul', value: 0, x0: -5, x1: 5 }] }] } });
  runUntil(l, () => false, 200);
  assert.equal(l.result().outcome, 'lost');
  same(l);
});

// ---------------- V2-01 ----------------
test('V2-01 abort from run / arena / offer -> terminal without offer/back -> checkpoint restores; L2 frozen, commands refused', () => {
  const hook = { onFact: f => (f.kind === 'bossDown' ? [{ kind: 'openOffer', offerId: 'o', choices: [[{ kind: 'grantTroops', n: 1 }]] }] : []) };
  const make = where => {
    const bt = battle({ squad: 'bsquad:still', stage: { speed: 0, foes: grunts(3) } }, hook);
    if (where !== 'run') { bt.command({ kind: 'enterArena', boss: 'bboss:dummy', x: 0, dz: 8 }); bt.step(); }
    if (where === 'offer') assert.ok(runUntil(bt, b => b.facts().phase === 'offer', 600));
    assert.equal(bt.facts().phase, where);
    return bt;
  };
  for (const where of ['run', 'arena', 'offer']) {
    const bt = make(where);
    assert.ok(bt.command({ kind: 'abort' }).ok, where);
    const st = bt.state();
    assert.equal(st.clock.phase, 'aborted'); assert.equal(st.mode.offer, null); assert.equal(st.mode.back, undefined, where + ': no back after abort');
    assert.equal(bt.facts().offer, null); assert.equal(bt.view().offer, null);
    assert.equal(bt.result().outcome, 'aborted');
    const l2t = bt.l2view().tick;
    bt.step(); bt.step();
    assert.equal(bt.l2view().tick, l2t, 'terminal: L2 frozen');
    for (const cmd of [{ kind: 'grantTroops', n: 1 }, { kind: 'choose', offerId: 'o', pick: 0 }, { kind: 'abort' }]) assert.equal(bt.command(cmd).reason, 'terminal', where + ' ' + cmd.kind);
    const cp = bt.checkpoint(), r = restore(cp, hook);
    assert.deepEqual(r.checkpoint(), cp, where + ': restore');
    r.step(); bt.step(); assert.equal(r.digest(), bt.digest());
    assert.equal(r.facts().offer, null); assert.equal(r.result().outcome, 'aborted');
  }
});

// ---------------- V1-04 ----------------
test('V1-04 window contract: ahead >= longest allied reach (travel + shape + chain + follow-up) + largest enemy body + margin', async () => {
  const sniper = C.l2.require('l2ability', 'l2ability:rt-sniper~x3').data;
  assert.equal(abilityReach(C.l2, 'l2ability:rt-sniper~x3'), sniper.delivery.maxDistance.value + sniper.delivery.radius.value, 'projectile travel beyond range');
  assert.equal(abilityReach(C.l2, 'l2ability:rt-grenade'), 16 + 2, 'instant target range + circle radius');
  // Before: ahead >= body range (20) was accepted although the sniper shot flies 22.05 m.
  const need = requiredAhead(C, stageOf({ foes: grunts(3) }), { weapon: 'bweapon:sniper', specials: [], facilities: [] });
  assert.equal(need, 22.05 + 0.35 + WINDOW_MARGIN);
  assert.throws(() => battle({ squad: 'bsquad:marks', stage: { ahead: 20, foes: grunts(3) } }), /window/);
  assert.throws(() => battle({ squad: 'bsquad:marks', stage: { ahead: need - 0.01, foes: grunts(3) } }), /window/);
  battle({ squad: 'bsquad:marks', stage: { ahead: need, foes: grunts(3) } });
  assert.throws(() => battle({ squad: 'bsquad:marks', stage: { ahead: need, props: [{ z: 30, x: 0, def: 'bprop:wall' }] } }), /window/, 'wall half-extent 1.6');
  assert.throws(() => battle({ stage: { ahead: 18.9 }, hero: 'bhero:captain' }), /window/, 'hero grenade 18');
  assert.throws(() => battle({ stage: { ahead: 26 }, facilities: [{ def: 'bfacility:turret', x: 0, z: 15 }] }), /window/, 'facility 15 m ahead + reach 12');
  // Runtime: setWeapon / addSpecial / beginSegment re-check the same contract with the live loadout.
  const bt = battle({ stage: { ahead: 16, foes: grunts(3) } }), d = bt.digest();
  assert.equal(bt.command({ kind: 'setWeapon', weapon: 'bweapon:sniper' }).reason, 'window');
  assert.ok(bt.command({ kind: 'setWeapon', weapon: 'bweapon:carbine' }).ok);
  const C2 = await contentOf({ battle: [def('bspecial', 'longshot', { label: 'longshot', ability: 'l2ability:rt-sniper~x3', role: 'gun3', policy: 'targeted', select: 'nearest', attackScale: 1 })] });
  const bs = battle({ stage: { ahead: 16, foes: grunts(3) } }, undefined, C2), d2 = bs.digest();
  assert.equal(bs.command({ kind: 'addSpecial', special: 'bspecial:longshot' }).reason, 'window');
  assert.equal(bs.digest(), d2);
  assert.ok(bs.command({ kind: 'addSpecial', special: 'bspecial:gunner' }).ok);
  const bm = battle({ squad: 'bsquad:marks', stage: { speed: 0 } });
  assert.equal(bm.command({ kind: 'beginSegment', stage: stageOf({ ahead: 20 }) }).reason, 'window');
  assert.notEqual(bt.digest(), d);
});

// ---------------- V1-05 ----------------
test('V1-05 boss patterns: only point/instant/circle single-shot abilities are admitted (base and phase slots)', async () => {
  const l2 = [
    ability('rv-stomp', { attackType: 'heavy', range: M(3), targeting: { mode: 'self' }, delivery: { kind: 'instant' }, shape: { kind: 'circle', radius: M(3), maxTargets: 4 }, effects: ['l2effect:direct'] }),
    ability('rv-sweep', { attackType: 'heavy', range: M(10), targeting: { mode: 'forward' }, delivery: { kind: 'instant' }, shape: { kind: 'line', length: M(10), width: M(2), maxTargets: 4 }, effects: ['l2effect:direct'] }),
    ability('rv-lob', { attackType: 'heavy', range: M(20), targeting: { mode: 'point', select: 'nearest' }, delivery: { kind: 'area', delay: S(1), pulses: 1, interval: S(0), anchor: 'fixed' }, shape: { kind: 'circle', radius: M(2), maxTargets: 4 }, effects: ['l2effect:direct'] }),
    ability('rv-pair', { attackType: 'heavy', range: M(20), targeting: { mode: 'point', select: 'nearest' }, burst: { count: 2, interval: S(0.5) }, delivery: { kind: 'instant' }, shape: { kind: 'circle', radius: M(2), maxTargets: 4 }, effects: ['l2effect:direct'] }),
  ];
  const golem = RT_BATTLE.find(x => x.id === 'bboss:golem').data;
  const boss = slots => def('bboss', 'rv', { ...structuredClone(golem), slots: [{ ability: 'l2ability:rt-spit', role: 'spit', auto: true }, { ability: slots[0], role: 'slam', auto: false }],
    phases: [{ ...structuredClone(golem.phases[0]), slots: [{ ability: 'l2ability:rt-spit', role: 'spit', auto: true }, { ability: slots[1], role: 'slam', auto: false }] }] });
  // E05-B widened the telegraph contract to fixed-anchor areas (and line/cone from a still boss): rv-lob is admitted now
  // (CD-E05-BC-HANDOFF §5); self/forward/target/burst patterns stay refused.
  await contentOf({ l2, battle: [boss(['l2ability:rv-lob', 'l2ability:rt-slam2'])] });
  for (const bad of ['l2ability:rt-spit', 'l2ability:rv-stomp', 'l2ability:rv-sweep', 'l2ability:rv-pair']) {
    await assert.rejects(contentOf({ l2, battle: [boss([bad, 'l2ability:rt-slam2'])] }), /pattern ability/, 'base ' + bad);
    await assert.rejects(contentOf({ l2, battle: [boss(['l2ability:rt-slam', bad])] }), /pattern ability/, 'phase ' + bad);
  }
  await contentOf({ l2, battle: [boss(['l2ability:rt-slam', 'l2ability:rt-slam2'])] }); // positive control
  // A non-pattern role may keep any ability (spit stays a target projectile).
  await contentOf({ l2, battle: [def('bboss', 'rv2', { ...structuredClone(golem), slots: [...golem.slots, { ability: 'l2ability:rv-stomp', role: 'stomp', auto: true }] })] });
});

test('V1-05 the telegraphed point is the judged point: leaving it avoids the slam, staying takes it', () => {
  const arena = () => {
    const bt = battle({ squad: 'bsquad:still', stage: { speed: 0 }, mode: { win: 'boss' } });
    bt.command({ kind: 'grantTroops', n: 290 });
    assert.ok(bt.command({ kind: 'enterArena', boss: 'bboss:golem', x: 0, dz: 10 }).ok);
    assert.ok(runUntil(bt, b => b.state().foes.boss.tele.length > 0, 600));
    return bt;
  };
  const slamOf = (bt, move) => {
    const tele = bt.state().foes.boss.tele[0], x0 = tele.x, cues = [];
    while (!cues.some(c => c.kind === 'pattern') && !bt.result()) { bt.step(move); cues.push(...bt.cues()); assert.equal(bt.state().foes.boss.tele[0]?.x ?? x0, x0, 'fixed point'); }
    return { cues, x0, x: bt.state().squad.x };
  };
  const leave = slamOf(arena(), { tx: 4.4 }), stay = slamOf(arena(), { dir: 0 });
  assert.ok(Math.abs(leave.x - leave.x0) > 1.6 + 1.4, 'the squad left the telegraphed circle');
  assert.equal(kinds(leave.cues, 'loss').filter(c => c.cause === 'boss').length, 0, 'no slam loss outside the fixed point');
  assert.ok(kinds(leave.cues, 'pattern').every(c => c.ok), 'the slam still resolved (at the fixed point)');
  assert.equal(kinds(stay.cues, 'loss').filter(c => c.cause === 'boss').length, 1, 'one heavy activation unit when staying');
});

// ---------------- P2-2 ----------------
test('P2-2 projectile parent -> instant follow-up cast: one root-activation unit, no rootFallback; delayed follow-up casts are refused', async () => {
  const l2 = [
    ability('rv-splash', { attackType: 'heavy', coefficient: 0.5, range: M(3), targeting: { mode: 'self' }, delivery: { kind: 'instant' }, shape: { kind: 'circle', radius: M(3), maxTargets: 8 }, effects: ['l2effect:direct'] }),
    effect('rv-shellcast', { op: { kind: 'cast', ability: 'l2ability:rv-splash' } }),
    ability('rv-shell', { attackType: 'heavy', period: S(1), range: M(12), targeting: { mode: 'target', select: 'nearest' }, delivery: { kind: 'projectile', speed: MPS(20), radius: M(0.1), maxDistance: M(14), pierce: { maxTargets: 1, retain: 1 } }, effects: ['l2effect:direct', 'l2effect:rv-shellcast'] }),
  ];
  const battleDefs = [
    def('bfoe', 'sheller', { label: 'sheller', defense: 'human', hp: 1e5, r: 0.35, speed: 0, attack: 2, contact: { ability: 'l2ability:rt-bite', reach: 1.2 }, abilities: ['l2ability:rv-shell'] }),
    def('bpolicy', 'shell', { ability: 'l2ability:rv-shell', lossUnit: 'activation', threat: 'heavy', cause: 'shell' }),
    def('bpolicy', 'splash', { ability: 'l2ability:rv-splash', lossUnit: 'own', threat: 'normal', cause: 'splash' }),
  ];
  const C4 = await contentOf({ l2, battle: battleDefs });
  const bt = battle({ squad: 'bsquad:still', stage: { speed: 0, foes: [{ z: 8, x: 0, def: 'bfoe:sheller' }] } }, undefined, C4);
  const cues = run(bt, 300);
  const shell = kinds(cues, 'loss').filter(c => c.cause === 'shell');
  assert.ok(shell.length >= 3, 'the shell hit the squad repeatedly');
  for (const c of shell) { assert.ok(c.unit.startsWith('r:')); assert.equal(c.threat, 'heavy'); }
  assert.equal(new Set(shell.map(c => c.unit)).size, shell.length, 'one unit per root activation');
  // The follow-up's origin is the hit squad body, which the cast excludes; the squad is the only hittable ally in E04,
  // so a follow-up cannot add a squad loss of its own (no a:/fallback unit) — recorded as an E04 reachability fact.
  assert.equal(kinds(cues, 'loss').filter(c => c.cause === 'splash').length, 0);
  assert.equal(bt.state().diagnostics.rootFallback, 0);
  // Delayed follow-ups (projectile/area) are refused by L2 admission, so a follow-up never outlives its root barrier.
  const delayed = ability('rv-late', { attackType: 'heavy', range: M(3), targeting: { mode: 'self' }, delivery: { kind: 'area', delay: S(1), pulses: 1, interval: S(0), anchor: 'fixed' }, shape: { kind: 'circle', radius: M(3), maxTargets: 8 }, effects: ['l2effect:direct'] });
  await assert.rejects(contentOf({ l2: [delayed, effect('rv-latecast', { op: { kind: 'cast', ability: 'l2ability:rv-late' } }),
    ability('rv-shell2', { ...structuredClone(l2[2].data), attackType: 'heavy', effects: ['l2effect:direct', 'l2effect:rv-latecast'] })] }), CatalogError);
});
