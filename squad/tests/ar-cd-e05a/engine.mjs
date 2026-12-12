// CD-E05-A Battle Runtime tests for the allied engine: setMods (atomic, levels, timers, counts), BA assembly (profile,
// riders, attack.mul/speed, shot count vs per-shot attack), special acquisition/levels, hero/support typed kits,
// runtime loss/recovery wiring, window contract, checkpoint/restore and determinism. Fixture values only (not balance).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CatalogError } from '../../assets/catalog/compile.js';
import { createBattle, restoreBattle } from '../../assets/battle/runtime.js';
import { shotAttackOf, variantId, SQUAD_R_CAP } from '../../assets/battle/content.js';
import { radiusOf } from '../../assets/battle/squad.js';
import { shotsOf } from '../../assets/battle/forces.js';
import { pickTarget, DENSE_R } from '../../assets/battle/targeting.js';
import { MAX_RIDERS } from '../../assets/battle/l2/contracts.js';
import { contentOf, configOf, grunts, E5_BATTLE, RIDERS } from './content.mjs';

const C = await contentOf();
const battle = (o = {}) => createBattle({ config: configOf(o), content: C });
const restore = cp => restoreBattle({ checkpoint: cp, content: C });
const W = id => C.battle.require('bweapon', id).data;
const RIFLE = W('bweapon:e5rifle');
const body = bt => bt.state().forces.body;
const ent = (bt, l2) => bt.l2view().entity(l2);
const slot = (bt, l2) => bt.l2view().slots(l2)[0];
const mods = bt => bt.state().mods;
function run(bt, n, input) {
  const out = [];
  for (let i = 0; i < n && !bt.result(); i++) { bt.step(typeof input === 'function' ? input(i) : input); out.push(...bt.cues()); }
  return out;
}
const setMods = (bt, x) => bt.command({ kind: 'setMods', ...x });
/** A file of ogres straight ahead (each makes one contact loss unit of 5 and is removed). */
const ogres = (k, z0 = 1.5, gap = 1.5) => Array.from({ length: k }, (_, i) => ({ z: z0 + i * gap, x: 0, def: 'bfoe:ogre' }));

test('E05A-C1 catalog: one value per level, point value ranges, profile key, rider admission, one l2Activate per kit, levels within maxLv', async () => {
  const bad = async (battleDefs, l2 = []) => assert.rejects(contentOf({ battle: battleDefs, l2 }), CatalogError);
  const m = (key, data) => ({ namespace: 'bmod', id: 'bmod:' + key, source: 't', data: { label: key, ...data } });
  await bad([m('x1', { maxLv: 2, effects: [{ kind: 'loss.reduce', value: [0.5] }] })]);
  await bad([m('x2', { maxLv: 1, effects: [{ kind: 'loss.evade', value: [1.5] }] })]);
  await bad([m('x3', { maxLv: 1, effects: [{ kind: 'attack.profile', key: 'nope' }] })]);
  await bad([m('x4', { maxLv: 1, effects: [{ kind: 'attack.rider', ids: ['l2effect:nope'], src: ['body'] }] })]);
  await bad([m('x5', { maxLv: 1, effects: [{ kind: 'warp.speed', value: [1] }] })]);
  const k = (key, data) => ({ namespace: 'bhero', id: 'bhero:' + key, source: 't', data: { label: key, ability: 'l2ability:rt-grenade', chargeMax: 1, chargePerSec: 1, cost: 1, cd: 1, ...data } });
  await bad([k('h1', { actions: [{ kind: 'l2Activate', ability: 'l2ability:rt-grenade' }, { kind: 'l2Activate', ability: 'l2ability:rt-medic' }] })]);
  await bad([k('h2', { actions: [{ kind: 'timedModifier', mod: 'bmod:armor', lv: 3 }] })]);
  await bad([k('h3', { auto: { when: 'troopsBelow' } })]);
  await bad([k('h4', { actions: [{ kind: 'fieldAction' }] })], [], 'fieldAction arrives with E05-B (BF contract)');
  await bad([k('h5', { passive: [{ mod: 'bmod:nope' }] })]);
  const sp = { namespace: 'bspecial', id: 'bspecial:x', source: 't', data: { label: 'x', ability: 'l2ability:rt-medic', role: 'heal', policy: 'auto', attackScale: 1, levels: [{ ability: 'l2ability:nope', attackScale: 1 }] } };
  await bad([sp]);
  const dup = { namespace: 'bweapon', id: 'bweapon:dup', source: 't', data: { ...RIFLE, profiles: [{ key: 'a', template: 'l2ability:e5-pierce' }, { key: 'a', template: 'l2ability:e5-pierce' }] } };
  await bad([dup]);
  assert.ok(C.modOrder['bmod:ammo'] < C.modOrder['bmod:armor'], 'declaration order = canonical id order');
});

test('E05A-M1 setMods is one transaction: every invalid request (also a valid part followed by an invalid one) changes nothing', () => {
  const bt = battle({ stage: { speed: 0 } });
  run(bt, 5);
  const d = bt.digest(), cp = JSON.stringify(bt.checkpoint());
  for (const [x, reason] of [
    [{ add: [{ mod: 'bmod:armor', lv: 3 }] }, 'bad-level'], [{ add: [{ mod: 'bmod:armor', duration: 0 }] }, 'bad-duration'],
    [{ add: [{ mod: 'bmod:armor', uses: 0 }] }, 'bad-uses'], [{ remove: ['bmod:armor'] }, 'unknown-mod'], [{ levels: [{ mod: 'bmod:power', lv: 2 }] }, 'unknown-mod'],
    [{ add: [{ mod: 'bmod:capa' }, { mod: 'bmod:capb' }] }, 'rider-cap'], [{ add: [{ mod: 'bmod:power' }], levels: [{ mod: 'bmod:power', lv: 9 }] }, 'bad-level'],
    [{}, 'bad-mods'], [{ add: [{ mod: 'bmod:armor', owner: 'kit' }] }, 'bad-mods'], [{ add: [{ mod: 'bmod:nope' }] }, null],
  ]) {
    const r = setMods(bt, x);
    assert.equal(r.ok, false, JSON.stringify(x));
    if (reason) assert.equal(r.reason, reason, JSON.stringify(x)); else assert.match(r.reason, /^invalid:/);
    assert.equal(bt.digest(), d); assert.equal(JSON.stringify(bt.checkpoint()), cp);
  }
  assert.equal(MAX_RIDERS, 8); assert.equal(RIDERS.length, 9);
});

test('E05A-M2 levels, refresh, timers and counts: power lv1 -> lv2 -> removed; a timed instance ends on time; re-add refreshes and keeps the higher level', () => {
  const bt = battle({ stage: { speed: 0 } });
  const b0 = body(bt), base = shotAttackOf(RIFLE, 10), ab = slot(bt, b0.l2).ability;
  assert.ok(setMods(bt, { add: [{ mod: 'bmod:power' }] }).ok);
  assert.equal(ent(bt, b0.l2).attack, 2 * base);
  assert.ok(setMods(bt, { levels: [{ mod: 'bmod:power', lv: 2 }] }).ok);
  assert.equal(ent(bt, b0.l2).attack, 3 * base);
  assert.equal(slot(bt, b0.l2).ability, ab, 'attack modifiers never change the shot count (installed variant)');
  assert.ok(setMods(bt, { remove: ['bmod:power'] }).ok);
  assert.equal(ent(bt, b0.l2).attack, base);
  assert.ok(setMods(bt, { add: [{ mod: 'bmod:power', lv: 2, duration: 0.5 }] }).ok);
  assert.ok(setMods(bt, { add: [{ mod: 'bmod:power', lv: 1, duration: 0.5 }] }).ok, 're-add refreshes');
  assert.deepEqual(mods(bt).map(m => [m.mod, m.owner, m.lv]), [['bmod:power', 'cmd', 2]], 'one instance per (mod, owner), higher level kept');
  const cues = run(bt, 29);
  assert.equal(cues.filter(c => c.kind === 'modEnd').length, 0);
  const end = run(bt, 2).filter(c => c.kind === 'modEnd');
  assert.deepEqual(end.map(c => [c.mod, c.why]), [['bmod:power', 'time']]);
  assert.equal(ent(bt, b0.l2).attack, base, 'expired modifier leaves the assembly at R9');
  // Count-limited (mod default uses 2): two blocked units consume it, then it ends.
  const bd = battle({ stage: { speed: 0, foes: ogres(3) } });
  assert.ok(setMods(bd, { add: [{ mod: 'bmod:dodge' }] }).ok);
  const c2 = run(bd, 240);
  assert.deepEqual(c2.filter(c => c.kind === 'modEnd').map(c => c.why), ['uses']);
  assert.equal(bd.state().squad.n, 5, 'two units blocked, the third lands');
});

test('E05A-A1 assembly: shot count from N and per-shot attack x modifier grow independently; attack.speed per source kind', () => {
  const bt = battle({ stage: { speed: 0 }, specials: ['bspecial:lvgun'], hero: 'bhero:saver' });
  const b0 = body(bt), sp = bt.state().forces.sources[0], hero = bt.state().forces.hero;
  assert.ok(setMods(bt, { add: [{ mod: 'bmod:power', lv: 2 }, { mod: 'bmod:haste' }] }).ok);
  for (const n of [10, 20, 60, 140, 300]) {
    bt.command({ kind: 'grantTroops', n: n - bt.state().squad.n }); run(bt, 1);
    assert.equal(slot(bt, b0.l2).ability, variantId(RIFLE.template, shotsOf(RIFLE, n)), 'shots = table(N)');
    assert.equal(ent(bt, b0.l2).attack, 3 * shotAttackOf(RIFLE, n), 'per-shot attack = curve(N) x mod');
    assert.ok(radiusOf(n) <= SQUAD_R_CAP);
  }
  assert.equal(ent(bt, b0.l2).attackSpeed, 1.5); assert.equal(ent(bt, sp.l2).attackSpeed, 1.5);
  assert.equal(ent(bt, sp.l2).attack, shotAttackOf(RIFLE, 300), 'body-only attack.mul skips the special (scale 1)');
  assert.equal(ent(bt, hero.l2).attackSpeed, 1, 'haste lists body/special only');
  for (const id of [b0.l2, sp.l2, hero.l2]) assert.equal(ent(bt, id).portAffinity, 'none', 'allied portAffinity none');
});

test('E05A-A2 profile + riders: the profile swap keeps the cooldown (from) and flying shots; riders follow the level and leave on removal', () => {
  const bt = battle({ stage: { speed: 0, foes: grunts(6, 9, 1, 'bfoe:post') } });
  const b0 = body(bt);
  run(bt, 40);
  const before = bt.l2view().projectiles().filter(p => p.src === b0.l2);
  assert.ok(before.length > 0, 'body has shots in flight');
  const next = slot(bt, b0.l2).next;
  assert.ok(setMods(bt, { add: [{ mod: 'bmod:ammo' }] }).ok);
  assert.equal(slot(bt, b0.l2).ability, variantId('l2ability:e5-pierce', shotsOf(RIFLE, 10)), 'same shot tier, profile template');
  assert.equal(slot(bt, b0.l2).next, next, 'cooldown kept');
  assert.equal(body(bt).profile, 'pierce');
  const after = bt.l2view().projectiles().filter(p => p.src === b0.l2);
  assert.deepEqual(after.map(p => [p.id, p.ab, p.dmg]), before.map(p => [p.id, p.ab, p.dmg]), 'flying shots keep their snapshot');
  assert.ok(setMods(bt, { add: [{ mod: 'bmod:frost' }] }).ok);
  assert.deepEqual(slot(bt, b0.l2).riders, ['l2effect:chill']);
  assert.ok(setMods(bt, { levels: [{ mod: 'bmod:frost', lv: 2 }] }).ok);
  assert.deepEqual(slot(bt, b0.l2).riders, ['l2effect:burn']);
  assert.ok(setMods(bt, { remove: ['bmod:frost', 'bmod:ammo'] }).ok);
  assert.deepEqual(slot(bt, b0.l2).riders, []);
  assert.equal(slot(bt, b0.l2).ability, variantId(RIFLE.template, shotsOf(RIFLE, 10)));
  run(bt, 60);
  // Cross-weapon swap (same role) uses `from` with the old weapon's ability; profile without a key on the new weapon -> base.
  assert.ok(setMods(bt, { add: [{ mod: 'bmod:ammo' }] }).ok);
  const n2 = slot(bt, b0.l2).next;
  assert.ok(bt.command({ kind: 'setWeapon', weapon: 'bweapon:e5smg' }).ok);
  assert.equal(slot(bt, b0.l2).ability, variantId('l2ability:e5-smg', shotsOf(W('bweapon:e5smg'), 10)));
  assert.equal(slot(bt, b0.l2).next, n2); assert.equal(body(bt).profile, null);
  assert.equal(ent(bt, b0.l2).attack, shotAttackOf(W('bweapon:e5smg'), 10));
});

test('E05A-S1 specials: acquire new -> spawn; same kind -> level (ability swap keeps cooldown and flying shots); max -> fallback troops or reject; cap', () => {
  const bt = battle({ stage: { speed: 0, foes: grunts(4, 9, 1, 'bfoe:post') }, specials: ['bspecial:lvgun'], specialCap: 2 });
  const src = () => bt.state().forces.sources;
  run(bt, 60);
  const g = src()[0], fly = bt.l2view().projectiles().filter(p => p.src === g.l2);
  assert.ok(fly.length > 0, 'slow special shot in flight');
  const next = slot(bt, g.l2).next;
  assert.ok(bt.command({ kind: 'addSpecial', special: 'bspecial:lvgun' }).ok, 'same kind -> level 2');
  assert.equal(src()[0].id, g.id, 'source kept (not respawned)');
  assert.equal(slot(bt, g.l2).ability, 'l2ability:e5-slowgun2'); assert.equal(slot(bt, g.l2).next, next);
  assert.equal(ent(bt, g.l2).attack, 1.5 * shotAttackOf(RIFLE, 10));
  assert.deepEqual(bt.l2view().projectiles().filter(p => p.src === g.l2 && fly.some(f => f.id === p.id)).map(p => p.dmg), fly.map(p => p.dmg));
  assert.equal(bt.command({ kind: 'levelSpecial', special: 'bspecial:lvgun' }).reason, 'max-level');
  assert.equal(bt.command({ kind: 'addSpecial', special: 'bspecial:lvgun' }).reason, 'max-level', 'no fallback declared');
  assert.equal(bt.command({ kind: 'levelSpecial', special: 'bspecial:lvmedic' }).reason, 'not-in-roster');
  assert.ok(bt.command({ kind: 'addSpecial', special: 'bspecial:lvmedic' }).ok);
  assert.equal(src().length, 2);
  const m = src()[1];
  assert.ok(bt.command({ kind: 'levelSpecial', special: 'bspecial:lvmedic' }).ok);
  assert.equal(slot(bt, m.l2).ability, 'l2ability:e5-medic2');
  assert.ok(bt.command({ kind: 'levelSpecial', special: 'bspecial:lvmedic' }).ok);
  assert.equal(slot(bt, m.l2).ability, 'l2ability:e5-medic2', 'level 3 inherits the ability');
  assert.equal(ent(bt, m.l2).attack, 2 * shotAttackOf(RIFLE, 10));
  const n = bt.state().squad.n;
  assert.ok(bt.command({ kind: 'addSpecial', special: 'bspecial:lvmedic' }).ok, 'max level -> fallback');
  assert.equal(bt.state().squad.n, n + 4);
  assert.equal(bt.command({ kind: 'addSpecial', special: 'bspecial:plain' }).reason, 'special-cap');
  run(bt, 1);
  assert.deepEqual(bt.state().squad.sp.map(x => [x.kind, x.lv]), [['bspecial:lvgun', 2], ['bspecial:lvmedic', 3]]);
});

test('E05A-S2 window contract covers special level abilities and support kits (admission and live acquisition)', () => {
  assert.throws(() => battle({ specials: ['bspecial:longeye'] }), /window/, 'level-2 ability reach counts at admission');
  assert.throws(() => battle({ supports: ['bsupport:sniper'] }), /window/);
  const bt = battle({ stage: { speed: 0 } });
  assert.equal(bt.command({ kind: 'addSpecial', special: 'bspecial:longeye' }).reason, 'window');
  assert.ok(battle({ specials: ['bspecial:longeye'], stage: { ahead: 46 } }));
  assert.throws(() => battle({ supports: ['bsupport:drum', 'bsupport:drum'] }), /supports/);
});

test('E05A-K1 hero kit: resource/cooldown/duration gate; one L2 activation first, then troops and recruit; a refused activation spends nothing', () => {
  const none = battle({ stage: { speed: 0 }, hero: 'bhero:chief' });
  run(none, 130);
  const h0 = none.state().forces.hero;
  assert.equal(h0.charge, 100);
  const c0 = run(none, 1, { skill: true });
  assert.deepEqual(c0.filter(c => c.kind === 'allied' && c.what === 'skill').map(c => c.reason), ['no-target']);
  assert.equal(none.state().forces.hero.charge, 100); assert.equal(none.state().squad.n, 10); assert.equal(none.state().squad.sp.length, 0);
  const bt = battle({ stage: { speed: 0, foes: grunts(3, 6, 1, 'bfoe:post') }, hero: 'bhero:chief' });
  run(bt, 130);
  const c1 = run(bt, 1, { skill: true });
  assert.ok(c1.some(c => c.kind === 'allied' && c.what === 'skill' && c.ok));
  let h = bt.state().forces.hero;
  assert.equal(h.charge, 50); assert.equal(h.uses, 1); assert.ok(h.cd > 0 && h.act > 0);
  assert.equal(bt.state().squad.n, 15); assert.deepEqual(bt.state().squad.sp.map(x => [x.kind, x.lv]), [['bspecial:lvmedic', 1]]);
  run(bt, 20, { skill: true });
  h = bt.state().forces.hero;
  assert.equal(h.uses, 1, 'cooldown blocks'); assert.equal(h.charge, 50, 'no charge while the kit duration runs (0.33 s left)');
  run(bt, 60, { skill: true });
  assert.equal(bt.state().forces.hero.uses, 2);
  assert.deepEqual(bt.state().squad.sp.map(x => [x.kind, x.lv]), [['bspecial:lvmedic', 2]], 'second recruit levels the same kind');
});

test('E05A-K2 support kit: passive kit instance, auto ready timed modifier (kit duration overrides the mod), use cap; troopsBelow hero', () => {
  const bt = battle({ stage: { speed: 0 }, supports: ['bsupport:drum'] });
  assert.deepEqual(mods(bt), [{ mod: 'bmod:armor', owner: 'kit', lv: 1, left: null, uses: null }]);
  const b0 = body(bt), base = shotAttackOf(RIFLE, 10);
  const cues = run(bt, 7);
  assert.ok(cues.some(c => c.kind === 'modOn' && c.mod === 'bmod:rush'));
  assert.equal(ent(bt, b0.l2).attack, 2 * base);
  const end = run(bt, 40).filter(c => c.kind === 'modEnd');
  assert.deepEqual(end.map(c => c.mod), ['bmod:rush']);
  assert.equal(ent(bt, b0.l2).attack, base);
  run(bt, 600);
  assert.equal(bt.state().forces.supports[0].uses, 2, 'use cap');
  assert.equal(setMods(bt, { remove: ['bmod:armor'] }).reason, 'unknown-mod', 'a command never removes a kit instance');
  // troopsBelow: the saver only casts while N <= 0.5 x peak.
  const sv = battle({ stage: { speed: 0, foes: [{ z: 1.5, x: 0, def: 'bfoe:ogre' }] }, hero: 'bhero:saver' });
  let casts = 0;
  for (let i = 0; i < 600 && !sv.result(); i++) {
    const n = sv.state().squad.n, peak = sv.state().squad.peak, u = sv.state().forces.hero.uses;
    sv.step();
    if (sv.state().forces.hero.uses > u) { casts++; assert.ok(n <= 0.5 * peak, 'auto condition held at R5: ' + n + '/' + peak); }
  }
  assert.ok(casts > 0); assert.equal(sv.state().squad.ledger.byCause.skill.gained, 3 * casts);
});

test('E05A-K3 a kit cast whose timed modifier would exceed the rider cap is refused before any spend; target auto waits for a target', () => {
  const bt = battle({ stage: { speed: 0 }, hero: 'bhero:overload' });
  assert.ok(setMods(bt, { add: [{ mod: 'bmod:capa' }] }).ok);
  run(bt, 10);
  const c = run(bt, 1, { skill: true });
  assert.deepEqual(c.filter(x => x.kind === 'allied' && x.what === 'skill').map(x => x.reason), ['rider-cap']);
  assert.equal(bt.state().forces.hero.charge, 10); assert.equal(bt.state().forces.hero.uses, 0);
  assert.equal(mods(bt).some(m => m.mod === 'bmod:capb'), false);
  assert.ok(setMods(bt, { remove: ['bmod:capa'] }).ok);
  run(bt, 1, { skill: true });
  assert.equal(bt.state().forces.hero.uses, 1);
  assert.deepEqual(slot(bt, body(bt).l2).riders, RIDERS.slice(5));
  const sn = battle({ stage: { speed: 0, ahead: 46 }, supports: ['bsupport:sniper'] });
  run(sn, 60);
  assert.equal(sn.state().forces.supports[0].uses, 0, 'no target -> no auto cast, nothing spent');
  const st = battle({ stage: { speed: 0, ahead: 46, foes: [{ z: 20, x: 0, def: 'bfoe:post' }] }, supports: ['bsupport:sniper'] });
  run(st, 60);
  assert.ok(st.state().forces.supports[0].uses > 0);
});

test('E05A-B1 runtime loss wiring: contact-only reduction, cause-excluded pool, periodic recovery, revive before wipe, move.mul', () => {
  const ogre = { speed: 0, foes: [{ z: 1.5, x: 0, def: 'bfoe:ogre' }] };
  const plain = battle({ stage: ogre }), shield = battle({ stage: ogre });
  assert.ok(setMods(shield, { add: [{ mod: 'bmod:shield' }] }).ok);
  run(plain, 120); run(shield, 120);
  assert.ok(plain.state().squad.n < 10); assert.equal(shield.state().squad.n, 10, 'contact loss fully reduced');
  const wave = battle({ stage: { speed: 0, foes: [{ z: 6, x: 0, def: 'bfoe:bomber' }] } });
  assert.ok(setMods(wave, { add: [{ mod: 'bmod:shield' }] }).ok);
  run(wave, 300);
  const sq = wave.state().squad;
  assert.ok(sq.ledger.byCause.wave.lost > 0, 'non-contact unit not reduced by loss.contact'); assert.equal(sq.pool, 0, 'wave excluded from the pool');
  const a = battle({ stage: ogre }), r = battle({ stage: ogre });
  assert.ok(setMods(r, { add: [{ mod: 'bmod:regen' }] }).ok);
  run(a, 200); run(r, 200);
  assert.ok((r.state().squad.ledger.byCause.heal?.healed ?? 0) > 0); assert.ok(r.state().squad.n > a.state().squad.n);
  assert.ok(r.state().squad.pool <= r.state().squad.ledger.lost);
  const ph = battle({ stage: { speed: 0, foes: ogres(5) } });
  assert.ok(setMods(ph, { add: [{ mod: 'bmod:phoenix' }] }).ok);
  const cues = run(ph, 900);
  assert.ok(cues.some(c => c.kind === 'loss' && c.revived === 6), 'revive cue');
  assert.equal(ph.result()?.outcome ?? 'lost', 'lost', 'single-use revive, then the wipe');
  const m1 = battle({ stage: { speed: 0 } }), m2 = battle({ stage: { speed: 0 } });
  assert.ok(setMods(m2, { add: [{ mod: 'bmod:swift' }] }).ok);
  run(m1, 15, { dir: 1 }); run(m2, 15, { dir: 1 });
  assert.equal(m1.state().squad.vx, 11); assert.ok(m2.state().squad.vx > 1.5 * m1.state().squad.vx, 'lateral speed cap x2');
  const gate = { speed: 6, rows: [{ z: 1, cells: [{ op: 'add', value: -6, x0: -5, x1: 5 }] }] };
  const g1 = battle({ stage: gate }), g2 = battle({ stage: gate });
  assert.ok(setMods(g2, { add: [{ mod: 'bmod:gatekeep' }, { mod: 'bmod:armor', lv: 2 }] }).ok);
  run(g1, 20); run(g2, 20);
  assert.equal(g1.state().squad.n, 4); assert.equal(g2.state().squad.n, 7, 'gate.reduce only; loss.reduce never touches a gate');
  assert.equal(g2.state().squad.pool, 0);
});

test('E05A-T1 densest policy: most hostile centres within DENSE_R, then nearest, then id', () => {
  const e = (id, x, z) => ({ id, x, z, r: 0.3, circles: null, hp: 1 });
  const o = { x: 0, z: 0 };
  const lone = e(1, 0, 3), pack = [e(2, 0, 9), e(3, 1, 9), e(4, -1, 9.5)];
  assert.equal(pickTarget(o, [lone, ...pack], 20, 'densest').id, 2, 'pack member nearest the origin wins the tie');
  assert.equal(pickTarget(o, [lone, ...pack], 5, 'densest').id, 1, 'out of range candidates never selected');
  assert.ok(DENSE_R > 0);
});

test('E05A-R1 checkpoint/restore with mods, kits, levels and riders continues identically; tampering is rejected', () => {
  const o = { stage: { speed: 1, foes: grunts(20, 8) }, hero: 'bhero:chief', supports: ['bsupport:drum'], specials: ['bspecial:lvgun'] };
  const a = battle(o), b = battle(o);
  const input = i => ({ dir: i % 80 < 40 ? 1 : -1, skill: i % 50 === 0 });
  for (const x of [a, b]) assert.ok(setMods(x, { add: [{ mod: 'bmod:frost', lv: 2 }, { mod: 'bmod:ammo' }, { mod: 'bmod:power', duration: 3 }, { mod: 'bmod:dodge' }] }).ok);
  for (let i = 0; i < 200; i++) { a.step(input(i)); b.step(input(i)); assert.equal(a.digest(), b.digest()); }
  const cp = a.checkpoint(), r = restore(JSON.parse(JSON.stringify(cp)));
  assert.deepEqual(r.checkpoint(), cp);
  for (let i = 200; i < 500 && !a.result(); i++) { a.step(input(i)); r.step(input(i)); assert.equal(r.digest(), a.digest()); }
  const t = f => { const x = JSON.parse(JSON.stringify(cp)); f(x); return x; };
  for (const [f, re] of [
    [x => { x.mods.find(m => m.mod === 'bmod:frost').lv = 3; }, /mods\.lv/],
    [x => { x.mods[0].owner = 'boss'; }, /owner/],
    [x => { x.mods.push({ ...x.mods[0] }); }, /one instance/],
    [x => { x.mods = x.mods.filter(m => m.mod !== 'bmod:ammo'); }, /profile|riders/],
    [x => { x.mods.push({ mod: 'bmod:swift', owner: 'kit', lv: 1, left: null, uses: null }); }, /kit instance/],
    [x => { x.squad.sp[0].lv = 9; }, /sp\.lv/],
    [x => { x.squad.evadeAcc = 1; }, /evadeAcc/],
    [x => { x.forces.supports[0].uses = 9; }, /support state/],
    [x => { x.forces.supports = []; }, /supports/],
  ]) assert.throws(() => restore(t(f)), re);
});
