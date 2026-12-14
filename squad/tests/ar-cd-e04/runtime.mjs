// CD-E04 Battle Runtime tests: HANDOFF §6.3 #14, #27~29, #31, #32, #34~37 and the architecture §13 E04 row
// (tick order, single drain, loss units, wipe barriers, specials, tombstones, follow-up/deferred, offers, commands,
// pendingFacts, checkpoint/restore, determinism, product isolation). Fixture values only (not balance).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ValidationError } from '../../assets/kernel/contracts.js';
import { CatalogError } from '../../assets/catalog/compile.js';
import { createBattle, restoreBattle, FOLLOW_MAX } from '../../assets/battle/runtime.js';
import { shotAttackOf, variantId } from '../../assets/battle/content.js';
import { radiusOf, shapeOf } from '../../assets/battle/squad.js';
import { shotsOf } from '../../assets/battle/forces.js';
import { createL2Session } from '../../assets/battle/l2/engine.js';
import { rowCircles } from '../../assets/battle/l2/geometry.js';
import { ability } from '../ar-cd-e01/fixtures.mjs';
import { contentOf, configOf, stageOf, grunts, volleySize, RT_BATTLE } from './content.mjs';

const C = await contentOf();
const battle = (o = {}, ports) => createBattle({ config: configOf(o), content: o.content ?? C, ports });
const restore = (cp, ports, content = C) => restoreBattle({ checkpoint: cp, content, ports });
const tickOf = bt => bt.facts().tick;
/** Step n ticks (or until the battle ends); returns cues tagged with their tick. */
function run(bt, n, input) {
  const out = [];
  for (let i = 0; i < n && !bt.result(); i++) {
    bt.step(typeof input === 'function' ? input(i) : input);
    const t = tickOf(bt);
    for (const c of bt.cues()) out.push({ ...c, tick: t });
  }
  return out;
}
const runUntil = (bt, pred, max = 3000, input) => { for (let i = 0; i < max; i++) { if (pred(bt)) return true; if (bt.result()) return false; bt.step(input); } return pred(bt); };
const bodyOf = bt => bt.state().forces.body;
const kinds = (cues, k) => cues.filter(c => c.kind === k);
const W = id => C.battle.require('bweapon', id).data;
/** New projectiles of a source since `seen`, grouped by act -> count (and their dmg). */
function newShots(bt, src, seen) {
  const by = new Map();
  for (const p of bt.l2view().projectiles()) {
    if (p.src !== src || seen.has(p.id)) continue;
    seen.add(p.id);
    const g = by.get(p.act) ?? { n: 0, dmg: p.dmg, act: p.act };
    g.n++; by.set(p.act, g);
  }
  return [...by.values()];
}

// ---------------- session / tick order ----------------
test('E04-R0 create: content identity required, config admission, initial window; single drain and tick alignment', async () => {
  assert.throws(() => createBattle({ config: configOf(), content: { ...C, identity: undefined } }), ValidationError);
  assert.throws(() => battle({ seed: -1 }), ValidationError);
  assert.throws(() => battle({ stage: { ahead: 5 } }), /window/, 'activation window shorter than the body range');
  assert.throws(() => battle({ squad: 'bfoe:grunt' }), ValidationError);
  assert.throws(() => battle({ specials: ['bspecial:medic', 'bspecial:medic'], specialCap: 1 }), /specialCap/);
  const bt = battle({ stage: { foes: grunts(30) }, hero: 'bhero:captain', specials: ['bspecial:gunner'], facilities: [{ def: 'bfacility:turret', x: 0, z: 0 }] });
  for (let i = 0; i < 300; i++) {
    bt.step({ dir: i % 90 < 45 ? 1 : -1, skill: i % 40 === 0 });
    assert.equal(bt.l2view().drainEvents().length, 0, 'every L2 event is consumed inside the tick barriers');
    assert.equal(bt.l2view().tick, tickOf(bt), 'exactly one L2 step per live tick');
  }
  const st = bt.state();
  const alive = bt.l2view().ids().filter(id => bt.l2view().entity(id).alive);
  assert.equal(Object.keys(st.registry).length, alive.length, 'registry links every live L2 entity');
  for (const id of bt.l2view().ids()) assert.ok(st.registry[id]);
});

// ---------------- #14 squad shape (S1 at R2) ----------------
test('E04-14 R change -> one setShape at R2; R unchanged (cap) -> none; restore recomputes the shape and rejects a mismatch', () => {
  const bt = battle({ squad: 'bsquad:still', stage: { speed: 0 } });
  assert.equal(kinds(run(bt, 5), 'shape').length, 0);
  assert.ok(bt.command({ kind: 'grantTroops', n: 20 }).ok);
  assert.equal(kinds(run(bt, 1), 'shape').length, 1, 'one setShape for the R change');
  assert.equal(kinds(run(bt, 5), 'shape').length, 0);
  const body = bt.l2view().entity(bodyOf(bt).l2);
  assert.deepEqual({ circles: body.circles.map(c => ({ ...c })) }, shapeOf(radiusOf(30)));
  bt.command({ kind: 'grantTroops', n: 90 }); run(bt, 1);
  bt.command({ kind: 'grantTroops', n: 20 });
  assert.equal(kinds(run(bt, 1), 'shape').length, 0, 'R at the 1.4 cap: N 120 -> 140 changes no shape');
  const cp = bt.checkpoint();
  assert.equal(restore(cp).digest(), bt.digest());
  const bad = structuredClone(cp); bad.squad.shapeN = 10;
  assert.throws(() => restore(bad), /shape/);
});

// ---------------- #31 / #32 / #34 body shot tiers ----------------
test('E04-31 shot count = old volleySize(N) for N 1..300; real projectiles per activation; per-shot attack independent and nondecreasing', async () => {
  const w = W('bweapon:carbine');
  for (let n = 1; n <= 300; n++) assert.equal(shotsOf(w, n), volleySize(n), 'N=' + n);
  for (let n = 1; n < 300; n++) assert.ok(shotAttackOf(w, n + 1) >= shotAttackOf(w, n));
  const bt = battle({ squad: 'bsquad:still', stage: { speed: 0, foes: [{ z: 12, x: 0, def: 'bfoe:post' }] } });
  const src = bodyOf(bt).l2, seen = new Set();
  const volleys = n => { const out = []; for (let i = 0; i < 40; i++) { bt.step(); out.push(...newShots(bt, src, seen)); } return out; };
  for (const [grant, n] of [[0, 10], [6, 16], [8, 24], [1, 25], [75, 100], [150, 250]]) {
    if (grant) assert.ok(bt.command({ kind: 'grantTroops', n: grant }).ok);
    const vs = volleys().slice(1); // the first activation after a change may have been fired before R9'
    assert.ok(vs.length >= 1);
    for (const v of vs) { assert.equal(v.n, Math.min(12, volleySize(n)), 'N=' + n); assert.equal(v.dmg, shotAttackOf(w, n), 'per-shot attack = shotAttack(N)'); }
  }
  // Total damage = hits x per-shot damage (no split of a total by shot count), over a window at constant N.
  const led = () => bt.l2view().ledger()[src].byAbility[variantId(w.template, 12)];
  const a = led(); run(bt, 90); const b = led();
  assert.ok(b.hits - a.hits > 0);
  assert.ok(Math.abs((b.damage - a.damage) - (b.hits - a.hits) * shotAttackOf(w, 250)) < 1e-6);
  // Admission rejects a decreasing per-shot curve.
  const bad = structuredClone(RT_BATTLE.find(d => d.id === 'bweapon:carbine'));
  bad.id = 'bweapon:bad'; bad.data.shotAttack = [{ n: 1, value: 5 }, { n: 10, value: 4 }];
  await assert.rejects(contentOf({ battle: [bad] }), CatalogError);
});

test('E04-31b several boundary crossings before one point swap once (R9\' final N); 12 shots is the ceiling', () => {
  const bt = battle({ squad: 'bsquad:still', stage: { speed: 0 } });
  run(bt, 2);
  assert.ok(bt.command({ kind: 'grantTroops', n: 10 }).ok);
  assert.ok(bt.command({ kind: 'grantTroops', n: 30 }).ok);
  const sw = kinds(run(bt, 1), 'swap');
  assert.equal(sw.length, 1);
  assert.equal(sw[0].shots, volleySize(50));
  bt.command({ kind: 'grantTroops', n: 250 }); run(bt, 1);
  assert.equal(bt.l2view().slots(bodyOf(bt).l2)[0].ability, variantId(W('bweapon:carbine').template, 12));
  assert.equal(bt.facts().n, 300);
});

test('E04-32 swap keeps the cooldown (next inherited) and flying shots keep count, damage and attribution', () => {
  const bt = battle({ squad: 'bsquad:still', stage: { speed: 0, foes: [{ z: 13.5, x: 0, def: 'bfoe:post' }] } });
  const src = bodyOf(bt).l2, seen = new Set();
  let fired = [];
  for (let i = 0; i < 60 && !fired.length; i++) { bt.step(); fired = newShots(bt, src, seen); }
  assert.equal(fired.length, 1);
  const flying = bt.l2view().projectiles().filter(p => p.act === fired[0].act).map(p => ({ id: p.id, dmg: p.dmg }));
  const nextBefore = bt.l2view().slots(src)[0].next;
  bt.command({ kind: 'grantTroops', n: 10 });
  const cues = run(bt, 1);
  assert.equal(kinds(cues, 'swap').length, 1);
  assert.equal(bt.l2view().slots(src)[0].next, nextBefore, 'cooldown not pulled forward');
  const still = bt.l2view().projectiles().filter(p => p.act === fired[0].act);
  assert.ok(still.length > 0 && still.length <= flying.length);
  for (const p of still) assert.equal(p.dmg, flying.find(f => f.id === p.id).dmg, 'flying shot keeps its snapshot');
});

test('E04-34 R <= 1.4 for every N, squad shape <= 3 circles, exactly one L2 body', () => {
  const bt = battle({ squad: 'bsquad:still', stage: { speed: 0 } });
  for (let k = 0; k < 6; k++) {
    bt.command({ kind: 'grantTroops', n: 50 }); run(bt, 1);
    const st = bt.state(), e = bt.l2view().entity(st.forces.body.l2);
    assert.ok(radiusOf(st.squad.n) <= 1.4);
    assert.ok((e.circles?.length ?? 1) <= 3);
    assert.ok(Math.max(...(e.circles ?? [{ x: 0, r: e.r }]).map(c => Math.abs(c.x) + c.r)) <= 1.4 + 1e-9);
    assert.equal(Object.values(st.registry).filter(r => r.kind === 'body').length, 1);
  }
  assert.equal(bt.facts().n, 300, 'nMax');
});

// ---------------- #27 drums and event activation ----------------
test('E04-27a drum destroyed by fire: ally circle event with its own power (killer power irrelevant), squad damage 0, credit to the killer', () => {
  const dmgToPost = n => {
    const bt = battle({ squad: 'bsquad:still', stage: { speed: 0, props: [{ z: 10, x: 0, def: 'bprop:drum' }], foes: [{ z: 10.5, x: 2.3, def: 'bfoe:post' }] } });
    if (n) bt.command({ kind: 'grantTroops', n });
    const before = bt.facts().n;
    runUntil(bt, b => b.state().stats.events > 0, 600);
    run(bt, 2);
    const st = bt.state();
    assert.equal(st.stats.kills.squad['bprop:drum'], 1);
    assert.equal(st.squad.n, before, 'the ally blast never damages the squad');
    return st.stats.damage.squad['bfoe:post'];
  };
  const a = dmgToPost(0), b = dmgToPost(90);
  assert.ok(Math.abs(a - 8 * 0.8) < 1e-9, 'blast = drum attack x heavy/human, credited to the destroyer role: ' + a);
  assert.equal(a, b, 'blast power does not scale with the destroyer');
});

test('E04-27b drum contact: contact loss + domain remove, no explosion, no kill credit', () => {
  const bt = battle({ stage: { props: [{ z: 4, x: 0, def: 'bprop:bigdrum' }] } });
  const cues = run(bt, 120);
  const st = bt.state();
  assert.equal(st.squad.n, 10 - 3);
  assert.deepEqual(kinds(cues, 'loss').map(c => c.amount), [3]);
  assert.equal(st.stats.events, 0);
  assert.deepEqual(st.stats.kills, {});
  assert.equal(st.field.props.length, 0);
});

const chainStage = (count, extra = {}) => ({ squad: 'bsquad:still', stage: { speed: 0, props: Array.from({ length: count }, (_, i) => ({ z: 10, x: i * 2.8, def: 'bprop:drum' })), ...extra } });
test('E04-27c drum chain beyond FOLLOW_MAX -> deferred (epoch) -> checkpoint/restore -> executes next tick; tombstones released by retire', () => {
  const bt = battle(chainStage(12));
  assert.ok(runUntil(bt, b => b.state().deferred.length > 0, 600));
  let st = bt.state();
  assert.equal(st.stats.kills.squad['bprop:drum'], 1 + FOLLOW_MAX, 'chain kills keep the first destroyer as creditRole');
  const drums = Object.values(st.stats.kills).reduce((s, m) => s + (m['bprop:drum'] ?? 0), 0);
  assert.equal(drums, 1 + FOLLOW_MAX, 'one kill by fire + FOLLOW_MAX follow-up rounds in that tick');
  assert.equal(st.deferred.length, 1);
  assert.equal(st.deferred[0].epoch, st.clock.epoch);
  const cp = bt.checkpoint(), rb = restore(cp);
  for (let i = 0; i < 30; i++) { bt.step(); rb.step(); assert.equal(rb.digest(), bt.digest()); }
  st = bt.state();
  assert.equal(Object.values(st.stats.kills).reduce((s, m) => s + (m['bprop:drum'] ?? 0), 0), 12);
  assert.equal(st.deferred.length, 0);
  assert.deepEqual(Object.keys(st.stats.kills), ['squad'], 'chain kills are credited to the first destroyer (creditRole)');
  assert.deepEqual(Object.keys(st.tombstones), [], 'event sources and killed drums are released at retire');
  assert.equal(Object.keys(st.registry).length, bt.l2view().ids().filter(id => bt.l2view().entity(id).alive).length);
});

test('E04-27d deferred is dropped and counted at a terminal state (abort) and at a segment change', () => {
  for (const cmd of [{ kind: 'abort' }, { kind: 'beginSegment', stage: stageOf({ speed: 0 }) }]) {
    const bt = battle(chainStage(12));
    runUntil(bt, b => b.state().deferred.length > 0, 600);
    assert.ok(bt.command(cmd).ok);
    const st = bt.state();
    assert.equal(st.deferred.length, 0);
    assert.equal(st.diagnostics.droppedDeferred, 1);
    if (cmd.kind === 'beginSegment') { assert.equal(st.clock.epoch, 1); assert.equal(st.field.props.length, 0); assert.equal(st.clock.phase, 'run'); }
    else assert.equal(bt.result().outcome, 'aborted');
  }
});

// ---------------- #28 / #29 ----------------
test('E04-28 heal: hostile heal rejected at admission; enemy friendly heal on self and allies; regeneration status', async () => {
  await assert.rejects(contentOf({ l2: [ability('rt-badheal', { range: { value: 3, unit: 'M' }, targeting: { mode: 'self' }, filter: 'hostile', delivery: { kind: 'instant' }, shape: { kind: 'circle', radius: { value: 3, unit: 'M' }, maxTargets: 4 }, effects: ['l2effect:mend'] })] }), CatalogError);
  const bt = battle({ squad: 'bsquad:still', stage: { speed: 0, foes: [{ z: 12, x: 0, def: 'bfoe:mender' }, { z: 12.2, x: 0.9, def: 'bfoe:regen' }] } });
  run(bt, 400);
  const h = bt.state().stats.healing;
  assert.ok(h['foe:mender']?.['bfoe:mender'] > 0, 'friendly circle heals its own source');
  assert.ok(h['foe:mender']?.['bfoe:regen'] > 0, 'and a same-team ally');
  assert.ok(h['foe:regen']?.['bfoe:mender'] > 0 || h['foe:regen']?.['bfoe:regen'] > 0, 'heal-over-time status');
});

test('E04-29 facilities are not hittable: enemy area/projectile never targets them; the squad takes the loss', () => {
  const bt = battle({ squad: 'bsquad:still', facilities: [{ def: 'bfacility:turret', x: 0, z: 0 }], stage: { foes: [{ z: 12, x: 0, def: 'bfoe:bomber' }] } });
  const fac = bt.state().raidFac.list[0].l2;
  run(bt, 200);
  assert.ok(bt.state().squad.ledger.byCause.wave?.lost > 0, 'wave hits the squad body');
  assert.equal(bt.l2view().entity(fac).hittable, false);
  // Same specs straight on L2: the area centered on the facility never lists it.
  const l2 = createL2Session({ catalog: C.l2, affinity: C.affinity, seed: 1 });
  const f = l2.spawn({ label: 'facility', team: 'ally', defense: 'building', vitals: 'port', portAffinity: 'none', x: 0, z: 0, r: 0.5, attack: 1, attackSpeed: 1, moveSpeed: 0, killable: false, displaceable: false, hittable: false, guidance: 'none', abilities: [], reactions: [] });
  const s = l2.spawn({ label: 'b', team: 'enemy', defense: 'human', vitals: 'hp', hp: 9, maxHp: 9, x: 0, z: 5, r: 0.3, attack: 1, attackSpeed: 1, moveSpeed: 0, killable: true, displaceable: true, hittable: true, guidance: 'full', abilities: [{ ability: 'l2ability:rt-wave', auto: false }], reactions: [] });
  l2.activate(s, 'l2ability:rt-wave', { x: 0, z: 0 });
  for (let i = 0; i < 5; i++) l2.step();
  assert.equal(l2.drainEvents().filter(e => e.tgt === f).length, 0);
});

// ---------------- loss units (§7.1) and portAffinity none ----------------
const lossesBy = (cues, tick) => kinds(cues, 'loss').filter(c => c.tick === tick);
test('E04-L1 loss units: activation policy sums one activation, hit policy one per hit, two attacks are two units', () => {
  const unitsPerTick = (defs) => {
    const bt = battle({ squad: 'bsquad:still', stage: { speed: 0, foes: defs.map((def, i) => ({ z: 10, x: defs.length > 1 ? (i ? 0.35 : -0.35) : 0, def })) } });
    bt.command({ kind: 'grantTroops', n: 90 });
    const cues = run(bt, 200), ticks = [...new Set(kinds(cues, 'loss').map(c => c.tick))];
    assert.ok(ticks.length >= 2);
    return ticks.map(t => lossesBy(cues, t));
  };
  for (const l of unitsPerTick(['bfoe:volley-a'])) { assert.equal(l.length, 1); assert.ok(l[0].unit.startsWith('r:')); assert.equal(l[0].raw, 1.5); }
  for (const l of unitsPerTick(['bfoe:volley-h'])) { assert.equal(l.length, 3); assert.ok(l.every(c => c.unit.startsWith('h:') && c.raw === 0.5)); }
  for (const l of unitsPerTick(['bfoe:volley-a', 'bfoe:volley-a'])) { assert.equal(l.length, 2, 'independent activations'); assert.notEqual(l[0].unit, l[1].unit); }
});

test('E04-L2 DoT ticks are one unit each; portAffinity none: direct and status amounts skip the 5x4 table', () => {
  const bt = battle({ squad: 'bsquad:still', stage: { speed: 0, foes: [{ z: 10, x: 0, def: 'bfoe:toxer' }] } });
  bt.command({ kind: 'grantTroops', n: 90 });
  const cues = kinds(run(bt, 200), 'loss');
  const direct = cues.filter(c => !c.unit.startsWith('s:')), dot = cues.filter(c => c.unit.startsWith('s:'));
  assert.ok(direct.length >= 1 && dot.length >= 3);
  for (const c of direct) assert.equal(c.raw, 4, 'heavy x human 0.8 is not applied to the squad');
  for (const c of dot) assert.ok(Math.abs(c.raw - 4 * 0.05) < 1e-12, 'burn tick = attack x 0.05, no affinity');
  for (const t of new Set(dot.map(c => c.tick))) { const u = dot.filter(c => c.tick === t).map(c => c.unit); assert.equal(new Set(u).size, u.length); }
});

// ---------------- wipe barriers ----------------
test('E04-W1 R3 gate wipe: no contact, no allied activation, no L2 step, lost', () => {
  const bt = battle({ stage: { rows: [{ z: 0.5, cells: [{ op: 'mul', value: 0, x0: -5, x1: 5 }] }], foes: [{ z: 2, x: 0, def: 'bfoe:grunt' }] }, hero: 'bhero:captain' });
  let t = 0;
  for (let i = 0; i < 100 && !bt.result(); i++) { t = tickOf(bt); bt.step({ skill: true }); }
  const cues = bt.cues();
  assert.equal(bt.result().outcome, 'lost'); assert.equal(bt.result().cause, 'wipe');
  assert.equal(bt.l2view().tick, t, 'no L2 step in the wipe tick');
  assert.equal(cues.filter(c => c.kind === 'allied' || c.kind === 'contact').length, 0);
  bt.step(); bt.step();
  assert.equal(bt.l2view().tick, t, 'terminal: L2 frozen');
  assert.equal(bt.command({ kind: 'grantTroops', n: 5 }).reason, 'terminal');
});

test('E04-W2 C1 wipe (N=1 contact + same-tick skill input, facility, targeted body): allied activations 0, no resource spent, no L2 step', () => {
  const o = { squad: 'bsquad:one', stage: { speed: 0, foes: [{ z: 9, x: 0, def: 'bfoe:tank' }] }, hero: 'bhero:captain', facilities: [{ def: 'bfacility:turret', x: 0, z: 0 }], specials: ['bspecial:gunner'] };
  const probe = battle(o);
  assert.ok(runUntil(probe, b => !!b.result(), 2000));
  const T = tickOf(probe);
  const bt = battle(o);
  run(bt, T - 1);
  const ids = () => { const s = bt.state(); return [s.forces.hero.l2, s.raidFac.list[0].l2, s.forces.sources[0].l2, s.forces.body.l2]; };
  const acts = () => { const led = bt.l2view().ledger(); return ids().map(id => Object.values(led[id]?.byAbility ?? {}).reduce((a, b) => a + b.activations, 0)); };
  const before = acts(), heroBefore = bt.state().forces.hero, l2t = bt.l2view().tick;
  bt.step({ skill: true });
  assert.equal(bt.result().outcome, 'lost');
  assert.equal(bt.l2view().tick, l2t, 'no L2 step');
  assert.deepEqual(acts(), before, 'hero, facility, targeted special and body: no activation');
  const h = bt.state().forces.hero;
  assert.equal(h.uses, heroBefore.uses); assert.ok(h.charge >= heroBefore.charge, 'skill charge not spent');
  assert.equal(bt.cues().filter(c => c.kind === 'allied').length, 0);
});

test('E04-W3 special dies at C1 -> same-tick targeted activation refused (removed), nothing spent', () => {
  const bt = battle({ squad: 'bsquad:still', stage: { speed: 0, foes: [{ z: 6, x: 0, def: 'bfoe:ogre' }] }, specials: ['bspecial:gunner'] });
  const cues = run(bt, 300);
  const lost = kinds(cues, 'specialLost');
  assert.equal(lost.length, 1);
  const same = cues.filter(c => c.tick === lost[0].tick && c.kind === 'allied' && c.what === 'targeted');
  assert.ok(same.some(c => c.ok === false && c.reason === 'removed'), JSON.stringify(same));
  assert.equal(bt.state().forces.sources.length, 0);
  assert.equal(bt.facts().specials, 0);
});

test('E04-W4 special removed at C1: no R7 activation, its flying shot still lands and is credited via tombstone (also after restore); retire releases it', () => {
  const o = { squad: 'bsquad:still', stage: { speed: 0, foes: [{ z: 2.6, x: 1.0, def: 'bfoe:ogre' }, { z: 13, x: 0, def: 'bfoe:post' }] }, specials: ['bspecial:rifleman'] };
  const bt = battle(o);
  const rifleman = bt.state().forces.sources[0].l2;
  assert.ok(runUntil(bt, b => b.state().forces.sources.length === 0, 200));
  assert.ok(bt.state().tombstones[rifleman], 'tombstone kept while its shot flies');
  assert.ok(bt.l2view().projectiles().some(p => p.src === rifleman));
  const rb = restore(bt.checkpoint());
  for (const b of [bt, rb]) {
    run(b, 300);
    const st = b.state();
    assert.ok(st.stats.damage['special:rifleman']['bfoe:post'] > 0, 'credited after removal');
    assert.equal(st.tombstones[rifleman], undefined, 'released at retire');
    assert.equal(b.l2view().ledger()[rifleman], undefined);
  }
  assert.equal(rb.digest(), bt.digest());
});

test('E04-W5 wipe and boss kill in the same tick -> lost (wipe has priority over the win condition)', () => {
  const o = { squad: 'bsquad:one', stage: { speed: 6 }, hero: 'bhero:captain', mode: { win: 'boss' } };
  const enter = b => { run(b, 160); assert.ok(b.command({ kind: 'enterArena', boss: 'bboss:spitter', x: 0, dz: 15.2 }).ok); };
  const probe = battle(o); enter(probe);
  assert.ok(runUntil(probe, b => !!b.result(), 2000));
  assert.equal(probe.result().outcome, 'lost');
  const T = tickOf(probe);
  const bt = battle(o); enter(bt);
  while (tickOf(bt) < T - 1) bt.step();
  bt.step({ skill: true });
  const r = bt.result();
  assert.equal(r.outcome, 'lost'); assert.equal(r.cause, 'wipe');
  assert.equal(r.kills.byDef['bboss:spitter'], 1, 'boss down in that tick');
  assert.equal(bt.state().foes.boss.down, true);
});

// ---------------- #36 / #37 ----------------
/** Search a deterministic tank start z so that the C1 bite lands in a tick that also satisfies `want(cues, bodyVolleys)`. */
function alignBite(o, want, extra = [], z0 = 11, z1 = 15) {
  for (let z = z0; z <= z1; z += 0.0125) {
    const foes = [{ z, x: 0, def: 'bfoe:tank' }, ...extra].sort((a, b) => a.z - b.z);
    const bt = battle({ ...o, stage: { speed: 0, ahead: 26, foes } }), src = bodyOf(bt).l2, seen = new Set();
    for (let i = 0; i < 600; i++) {
      bt.step();
      const cues = bt.cues(), shots = newShots(bt, src, seen);
      if (cues.some(c => c.kind === 'loss')) { if (want(cues, shots)) return { z, T: tickOf(bt), foes }; break; }
    }
  }
  return null;
}
test('E04-36 same tick, opposite boundaries: C1 9->8 swaps at R9\' (R7 fires 4), heal 8->9 at C2 swaps at R9 (next fires 5)', () => {
  const o = { squad: 'bsquad:nine', specials: ['bspecial:bigmedic'] };
  // A second static target keeps the forward body firing after the biting foe is consumed at C1.
  const hit = alignBite(o, (c, shots) => kinds(c, 'swap').length === 2 && shots.length === 1, [{ z: 13.9, x: 0.6, def: 'bfoe:tower' }]);
  assert.ok(hit, 'an aligned tick exists');
  const bt = battle({ ...o, stage: { speed: 0, ahead: 26, foes: hit.foes } });
  const src = bodyOf(bt).l2, seen = new Set();
  let atT = null, after = null;
  for (let i = 0; i < 700 && !after; i++) {
    bt.step();
    const cues = bt.cues(), shots = newShots(bt, src, seen);
    if (tickOf(bt) === hit.T) {
      assert.deepEqual(kinds(cues, 'swap').map(c => c.shots), [4, 5], 'one swap per point, in order R9\' then R9');
      atT = shots;
    } else if (atT && shots.length) after = shots;
  }
  assert.deepEqual(atT.map(v => v.n), [4], 'R7 of that tick fired the 4-shot variant');
  assert.deepEqual(after.map(v => v.n), [5], 'the next activation fires 5');
  assert.equal(bt.facts().n, 9);
});

test('E04-37 targeted body across a C1 boundary: queued role slot resolves to the swapped ability, one resource spent; consumed target / out of range -> no activation, nothing spent', () => {
  const o = { squad: 'bsquad:marks9' }, tower = [{ z: 16, x: 0.5, def: 'bfoe:tower' }];
  const okAt = c => c.some(x => x.kind === 'allied' && x.what === 'targeted' && x.ok);
  const hit = alignBite(o, okAt, tower);
  assert.ok(hit);
  const bt = battle({ ...o, stage: { speed: 0, ahead: 26, foes: hit.foes } });
  const src = bodyOf(bt).l2, tpl = W('bweapon:sniper-hp').template;
  const acts = () => Object.values(bt.l2view().ledger()[src].byAbility).reduce((a, b) => a + b.activations, 0);
  run(bt, hit.T - 1);
  const acts0 = acts();
  bt.step();
  const c = bt.cues().filter(x => x.kind === 'allied' && x.what === 'targeted');
  assert.equal(c.length, 1);
  assert.equal(c[0].ok, true); assert.equal(c[0].ability, variantId(tpl, 4), 'resolved through the role slot to the post-R9\' variant');
  assert.equal(acts() - acts0, 1, 'one activation (one cooldown) spent');
  assert.ok(Math.abs(bt.l2view().slots(src)[0].next - ((tickOf(bt) - 1) / 60 + 1)) < 1e-9, 'R6b runs before the R7 step: L2 time is (T-1)·DT');
  // The queued target was the biting foe, consumed at C1: refused, cooldown untouched.
  const gone = alignBite({ squad: 'bsquad:marks9' }, cs => cs.some(x => x.kind === 'allied' && x.reason === 'invalid-aim'));
  assert.ok(gone);
  const g = battle({ squad: 'bsquad:marks9', stage: { speed: 0, ahead: 26, foes: gone.foes } }), gs = bodyOf(g).l2;
  run(g, gone.T - 1);
  const next0 = g.l2view().slots(gs)[0].next;
  g.step();
  assert.equal(g.l2view().slots(gs)[0].next, next0);
  // Out of range: nothing queued, nothing spent.
  const far = battle({ squad: 'bsquad:marks9', stage: { speed: 0, ahead: 30, foes: [{ z: 25, x: 0, def: 'bfoe:post' }] } });
  assert.equal(run(far, 60).filter(x => x.kind === 'allied').length, 0);
  assert.equal(far.l2view().slots(far.state().forces.body.l2)[0].next, 0);
});

// ---------------- hooks, offers, commands, pendingFacts ----------------
const offerHook = (log, on = 'bossDown') => ({ onFact: (f, facts) => { log.push({ ...f, tick: facts.tick }); return f.kind === on ? [{ kind: 'openOffer', offerId: 'o1', choices: [[{ kind: 'grantTroops', n: 5 }], [{ kind: 'beginSegment', stage: stageOf({ speed: 0 }) }], [{ kind: 'addSpecial', special: 'bspecial:medic' }, { kind: 'addSpecial', special: 'bspecial:gunner' }]] }] : []; } });
test('E04-O1 bossDown -> hook openOffer (atomic) -> offer pauses the battle -> choose applies the pick and resumes', () => {
  const log = [];
  const bt = battle({ squad: 'bsquad:still', stage: { speed: 0 }, mode: { win: 'none' } }, offerHook(log));
  assert.ok(bt.command({ kind: 'enterArena', boss: 'bboss:dummy', x: 0, dz: 8 }).ok);
  assert.equal(bt.facts().phase, 'arena');
  assert.ok(runUntil(bt, b => b.facts().phase === 'offer', 600));
  assert.equal(log.filter(f => f.kind === 'bossDown').length, 1);
  assert.deepEqual(log.map(f => f.kind), ['arenaEnter', 'bossDown'], 'arenaEnter delivered at the next R10 as a pending fact');
  const t = tickOf(bt), d = bt.digest();
  bt.step(); bt.step();
  assert.equal(tickOf(bt), t); assert.equal(bt.digest(), d, 'offer: step is a no-op');
  assert.equal(bt.command({ kind: 'openOffer', offerId: 'x', choices: [[]] }).reason, 'hook-only');
  assert.equal(bt.command({ kind: 'choose', offerId: 'nope', pick: 0 }).reason, 'unknown-offer');
  const n = bt.facts().n;
  assert.ok(bt.command({ kind: 'choose', offerId: 'o1', pick: 0 }).ok);
  assert.equal(bt.facts().n, n + 5); assert.equal(bt.facts().phase, 'arena'); assert.equal(bt.facts().offer, null);
  run(bt, 1);
  assert.ok(log.some(f => f.kind === 'offerOpen'), 'offerOpen fact delivered after the pause');
});

test('E04-O2 compound command: individually valid parts exceeding the cap together -> full rollback (digest unchanged); invalid/unsupported commands change nothing', () => {
  const log = [];
  const bt = battle({ squad: 'bsquad:still', stage: { speed: 0 }, specialCap: 1 }, offerHook(log));
  bt.command({ kind: 'enterArena', boss: 'bboss:dummy', x: 0, dz: 8 });
  assert.ok(runUntil(bt, b => b.facts().phase === 'offer', 600));
  const d = bt.digest(), cp = JSON.stringify(bt.checkpoint());
  const r = bt.command({ kind: 'choose', offerId: 'o1', pick: 2 });
  assert.deepEqual({ ok: r.ok, reason: r.reason, index: r.index }, { ok: false, reason: 'special-cap', index: 1 });
  assert.equal(bt.digest(), d); assert.equal(JSON.stringify(bt.checkpoint()), cp);
  assert.equal(bt.facts().phase, 'offer'); assert.equal(bt.facts().specials, 0);
  for (const [cmd, reason] of [[{ kind: 'grantTroops', n: -1 }, 'bad-n'], [{ kind: 'setMods' }, 'bad-mods'], [{ kind: 'setFront' }, 'bad-front'], [{ kind: 'reroll' }, 'unknown-offer'] /* E05-B/C: Runtime boundaries exist; malformed input is refused */, [{ kind: 'nope' }, 'unknown-command'], [{ kind: 'setWeapon', weapon: 'bweapon:nope' }, null], [{ kind: 'beginSegment', stage: { speed: -1 } }, null]]) {
    const x = bt.command(cmd);
    assert.equal(x.ok, false);
    if (reason) assert.equal(x.reason, reason);
    assert.equal(bt.digest(), d, JSON.stringify(cmd));
  }
  assert.ok(bt.command({ kind: 'choose', offerId: 'o1', pick: 0 }).ok);
});

test('E04-O3 offer keeps deferred (same epoch) -> choose -> runs next tick; a segment pick drops it; checkpoint during offer restores', () => {
  const o = arenaZ => ({ ...chainStage(12), stage: { speed: 6, props: chainStage(12).stage.props, ...(arenaZ ? { arenaZ } : {}) } });
  const probe = battle(o());
  assert.ok(runUntil(probe, b => b.state().deferred.length > 0, 600));
  const A = tickOf(probe), z = probe.state().squad.z;
  const make = () => { const log = []; return { log, bt: battle(o(z - 0.05), offerHook(log, 'segmentEnd')) }; };
  const a = make();
  assert.ok(runUntil(a.bt, b => b.facts().phase === 'offer', 600));
  assert.equal(tickOf(a.bt), A);
  assert.equal(a.bt.state().deferred.length, 1, 'deferred preserved through the offer');
  const cp = a.bt.checkpoint(), b = restore(cp, offerHook([], 'segmentEnd'));
  for (const x of [a.bt, b]) assert.ok(x.command({ kind: 'choose', offerId: 'o1', pick: 0 }).ok);
  const k0 = a.bt.state().stats.kills.squad['bprop:drum'];
  a.bt.step(); b.step();
  assert.equal(a.bt.state().stats.kills.squad['bprop:drum'], k0 + 1 + FOLLOW_MAX, 'deferred blast ran after choose (then the next rounds)');
  assert.equal(b.digest(), a.bt.digest());
  const c = make();
  runUntil(c.bt, x => x.facts().phase === 'offer', 600);
  assert.ok(c.bt.command({ kind: 'choose', offerId: 'o1', pick: 1 }).ok);
  assert.equal(c.bt.state().deferred.length, 0); assert.equal(c.bt.state().diagnostics.droppedDeferred, 1);
});

test('E04-O4 facts produced while R10 applies hook commands go to pendingFacts -> checkpoint -> restore -> delivered next R10', () => {
  const mk = log => ({ onFact: (f, facts) => { log.push({ kind: f.kind, tick: facts.tick }); return f.kind === 'segmentEnd' ? [{ kind: 'enterArena', boss: 'bboss:dummy', x: 3, dz: 30 }] : []; } });
  const la = [], a = battle({ stage: { speed: 6, arenaZ: 3 } }, mk(la));
  assert.ok(runUntil(a, x => x.facts().phase === 'arena', 200));
  assert.deepEqual(la.map(f => f.kind), ['segmentEnd']);
  const cp = a.checkpoint();
  assert.deepEqual(cp.pendingFacts.map(f => f.kind), ['arenaEnter']);
  const lb = [], b = restore(cp, mk(lb));
  a.step(); b.step();
  assert.deepEqual(la.slice(1), lb);
  assert.deepEqual(lb.map(f => f.kind), ['arenaEnter']);
  assert.equal(a.digest(), b.digest());
});

// ---------------- determinism, checkpoint, restore ----------------
const busy = () => ({ stage: { speed: 6, foes: grunts(60, 10, 1.2), rows: [{ z: 4, cells: [{ op: 'add', value: 12, x0: -5, x1: 0 }, { op: 'mul', value: 2, x0: 0, x1: 5 }] }, { z: 40, cells: [{ op: 'div', value: 2, x0: -5, x1: 5 }] }], props: [{ z: 15, x: -2, def: 'bprop:drum' }, { z: 16, x: 0.5, def: 'bprop:drum' }, { z: 25, x: 3, def: 'bprop:wall' }] }, hero: 'bhero:captain', specials: ['bspecial:medic', 'bspecial:gunner'], facilities: [{ def: 'bfacility:turret', x: 0, z: 0 }], mode: { win: 'distance', endZ: 70 } });
const input = i => ({ dir: (i % 150) < 75 ? 1 : -1, skill: i % 37 === 0 });
test('E04-35 same seed -> same digest every tick; mid checkpoint restore and cross-session restore continue identically', async () => {
  const a = battle(busy()), b = battle(busy());
  for (let i = 0; i < 300; i++) { a.step(input(i)); b.step(input(i)); assert.equal(a.digest(), b.digest()); }
  const cp = a.checkpoint();
  const C2 = await contentOf();
  const r1 = restore(cp), r2 = restore(JSON.parse(JSON.stringify(cp)), undefined, C2);
  for (let i = 300; i < 900 && !a.result(); i++) { for (const x of [a, r1, r2]) x.step(input(i)); assert.equal(r1.digest(), a.digest()); assert.equal(r2.digest(), a.digest()); }
  assert.ok(a.result(), 'the busy scenario ends');
  assert.deepEqual(r2.result(), a.result());
  assert.notEqual(battle({ ...busy(), seed: 8 }).digest(), battle(busy()).digest());
});

test('E04-C1 checkpoint right after restore is identical; identity/version/registry/rng/deferred tampering is rejected', async () => {
  const a = battle(busy());
  run(a, 200, input);
  const cp = a.checkpoint(), r = restore(cp);
  assert.deepEqual(r.checkpoint(), cp);
  const other = await contentOf({ battle: [{ namespace: 'bfoe', id: 'bfoe:extra', source: 'test', data: { label: 'x', defense: 'human', hp: 1, r: 0.3, speed: 1, attack: 1, contact: { ability: 'l2ability:rt-bite', reach: 1 } } }] });
  assert.throws(() => restore(cp, undefined, other), /identity/);
  const t = f => { const x = structuredClone(cp); f(x); return x; };
  assert.throws(() => restore(t(x => { x.v = 99; })), ValidationError);
  assert.throws(() => restore(t(x => { delete x.registry[x.forces.body.l2]; })), /registry|body/);
  assert.throws(() => restore(t(x => { x.rng.squad.rs = -1; })), ValidationError);
  assert.throws(() => restore(t(x => { x.deferred.push({ epoch: x.clock.epoch + 1, payload: { ability: 'l2ability:rt-blast' } }); })), /epoch/);
  assert.throws(() => restore(t(x => { x.extra = 1; })), /state keys/);
  assert.throws(() => restore(t(x => { x.forces.body.tier = 0; })), /tier/);
});

test('E04-C2 unconsumed L2 events at a checkpoint block the session (no silent drop)', () => {
  const a = battle({ squad: 'bsquad:still', stage: { speed: 0, foes: [{ z: 10, x: 0, def: 'bfoe:post' }] } });
  run(a, 30);
  const body = bodyOf(a).l2;
  a.l2view().remove(a.state().foes.active[0].l2); // a defect: an L2 event outside the BR barriers
  assert.throws(() => a.checkpoint(), /unconsumed/);
  assert.throws(() => a.step(), /blocked/);
});

// ---------------- product import boundary (E07-A) ----------------
test('E07-A boots the campaign through its Runtime adapter and ships every dependency offline',()=>{
  const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../');
  const assets=path.join(root,'assets');
  const main=readFileSync(path.join(assets,'main.js'),'utf8');
  const sw=readFileSync(path.join(root,'sw.js'),'utf8');
  const html=readFileSync(path.join(root,'index.html'),'utf8');
  const visited=new Set();
  function check(file) {
    if(visited.has(file))return;
    visited.add(file);
    const src=readFileSync(file,'utf8');
    const rel=path.relative(root,file).replaceAll('\\','/');
    assert.ok(sw.includes('./'+rel),rel+' missing from SW SHELL');
    if(rel.startsWith('assets/catalog/'))assert.ok(!src.match(/from\s+['"][^'"]*\/battle\//),rel+' must not import BR');
    for(const m of src.matchAll(/(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]/g))check(path.resolve(path.dirname(file),m[1]));
  }
  check(path.join(assets,'battle/campaign-session.js'));
  check(path.join(assets,'battle/campaign-view.js'));
  assert.ok(main.includes('campaignScreen(lv'));
  assert.ok(main.includes('br.step('));
  assert.ok(html.includes('assets/main.js'));
  const bridge=readFileSync(path.join(assets,'battle/campaign-session.js'),'utf8');
  assert.ok(!bridge.match(/from\s+['"][^'"]*(?:core|step|state)\.js/),'adapter must not import legacy combat');
});

// ---------------- boss phase / patterns (BE) and BP view ----------------
test('E04-B1 boss: phase at R4 applies S2 (from) -> S8 -> S1 in one tick; telegraph shape = resolving ability data; slam is one heavy activation unit', () => {
  const bt = battle({ squad: 'bsquad:still', stage: { speed: 0 }, mode: { win: 'boss' } });
  bt.command({ kind: 'grantTroops', n: 290 });
  assert.ok(bt.command({ kind: 'enterArena', boss: 'bboss:golem', x: 0, dz: 10 }).ok);
  const boss = bt.state().foes.boss.l2, l2 = bt.l2view();
  const e0 = l2.entity(boss), slam0 = l2.slots(boss).find(s => s.ability === 'l2ability:rt-slam');
  assert.equal(e0.defense, 'large'); assert.equal(e0.circles.length, 4);
  let phaseTick = null, tele = null;
  const cues = [];
  let slamNext = slam0.next;
  for (let i = 0; i < 1200 && !bt.result(); i++) {
    if (!phaseTick) slamNext = l2.slots(boss).find(s => s.ability === 'l2ability:rt-slam').next;
    bt.step(); const cs = bt.cues(); cues.push(...cs.map(c => ({ ...c, tick: tickOf(bt) })));
    const v = bt.view();
    if (!tele && v.telegraphs.length) tele = { view: v.telegraphs[0], ability: bt.state().foes.boss.tele[0].ability };
    if (kinds(cs, 'bossPhase').length) {
      phaseTick = tickOf(bt);
      const e = l2.entity(boss), sl = l2.slots(boss);
      assert.deepEqual(sl.map(s => s.ability), ['l2ability:rt-spit', 'l2ability:rt-slam2'], 'S2 role-slot swap');
      assert.equal(sl[1].next, slamNext, 'from inherits next');
      assert.equal(e.defense, 'shield', 'S8');
      assert.deepEqual(e.circles.map(c => ({ ...c })), rowCircles(1.8, 0.5, 4), 'S1 phase depth 0.5');
      assert.ok(e.hp / e.maxHp < 0.5);
    }
  }
  assert.ok(phaseTick, 'phase reached');
  assert.equal(bt.result().outcome, 'won');
  const ad = C.l2.require('l2ability', tele.ability).data;
  assert.equal(tele.view.shape, ad.shape.kind); assert.equal(tele.view.radius, ad.shape.radius.value, 'telegraph = judgement shape data');
  const slam = kinds(cues, 'loss').filter(c => c.cause === 'boss');
  assert.ok(slam.length >= 2, 'slams before and after the phase');
  assert.ok(kinds(cues, 'pattern').every(c => c.ok), 'no telegraph resolves with a removed ability');
  for (const c of slam) { assert.ok(c.unit.startsWith('r:')); assert.equal(c.threat, 'heavy'); assert.ok(c.raw === 6 || c.raw === 9, 'boss attack 6 x slam/slam2 coefficient'); }
});

test('E04-B2 a phase change during a telegraph cancels it (its ability left the slots) instead of resolving another shape', async () => {
  const fast = structuredClone(RT_BATTLE.find(d => d.id === 'bboss:golem'));
  fast.id = 'bboss:golem-fast'; fast.data.hp = 1200;
  const C3 = await contentOf({ battle: [fast] });
  const bt = battle({ content: C3, squad: 'bsquad:still', stage: { speed: 0 }, mode: { win: 'boss' } });
  bt.command({ kind: 'grantTroops', n: 290 });
  bt.command({ kind: 'enterArena', boss: 'bboss:golem-fast', x: 0, dz: 10 });
  const cues = run(bt, 1200);
  assert.deepEqual(kinds(cues, 'bossPhase').map(c => c.cancelled), [1]);
  assert.ok(kinds(cues, 'pattern').every(c => c.ok));
  assert.equal(bt.result().outcome, 'won');
});

test('E04-BP view/cues are frozen, derived, never write back (digest unchanged), bodies carry world sub-circles', () => {
  const bt = battle(busy());
  run(bt, 120, input);
  const d = bt.digest(), v = bt.view();
  assert.ok(Object.isFrozen(v) && Object.isFrozen(v.bodies) && Object.isFrozen(bt.cues()));
  assert.equal(bt.digest(), d);
  const sq = v.bodies.find(b => b.role === 'squad'), e = bt.l2view().entity(bodyOf(bt).l2);
  const want = (e.circles ?? [{ x: 0, z: 0, r: e.r }]).map(c => ({ x: e.x + c.x, z: e.z + c.z, r: c.r }));
  assert.deepEqual(sq.circles.map(c => ({ ...c })), want);
  assert.equal(v.n, bt.facts().n);
  assert.ok(v.bodies.every(b => b.role !== null));
  assert.throws(() => { v.n = 1; });
});

test('S9-G5 BR real step: near miss, overlap and large squad corner; same body as L2',()=>{
  for(const [x,hit] of [[0.70,false],[0.67,true]]){
    const bt=battle({squad:'bsquad:one',stage:{speed:0,foes:[{z:0,x,def:'bfoe:post'}]}});
    const contacts=kinds(run(bt,1),'contact').filter(c=>c.owner==='foe'&&c.ok);
    assert.equal(contacts.length,hit?1:0);
  }
  const large=battle({squad:'bsquad:still',stage:{speed:0,foes:[{z:1,x:1.5,def:'bfoe:post'}]}});
  assert.ok(large.command({kind:'grantTroops',n:90}).ok);
  assert.equal(kinds(run(large,1),'contact').filter(c=>c.owner==='foe'&&c.ok).length,0);
  const restored=restore(JSON.parse(JSON.stringify(large.checkpoint())));
  assert.equal(restored.digest(),large.digest());
  assert.deepEqual(run(restored,20),run(large,20));
  assert.equal(restored.digest(),large.digest());
});
test('S9-G6 catalog bodyParts: mixed field geometry, debug projection and restore; invalid union rejected',async()=>{
  const wall=structuredClone(RT_BATTLE.find(d=>d.id==='bprop:wall'));
  wall.id='bprop:geometry-mixed';
  wall.data.bodyParts=[{x:-0.8,z:0,r:0.3},{x:0.4,z:0,hx:0.7,hz:0.2}];
  const content=await contentOf({battle:[wall]});
  const bt=battle({content,stage:{speed:0,props:[{z:10,x:0,def:wall.id}]}});
  const p=bt.state().field.props[0];
  assert.deepEqual(bt.l2view().entity(p.l2).shapes,wall.data.bodyParts);
  const restored=restore(JSON.parse(JSON.stringify(bt.checkpoint())),undefined,content);
  assert.equal(restored.digest(),bt.digest());
  assert.deepEqual(run(restored,20),run(bt,20));
  assert.equal(restored.digest(),bt.digest());
  const invalid=structuredClone(wall); invalid.data.bodyParts=[{x:0,z:0,r:1,hx:1,hz:1}];
  await assert.rejects(contentOf({battle:[invalid]}),CatalogError);
});
