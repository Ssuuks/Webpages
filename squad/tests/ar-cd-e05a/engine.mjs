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
import { createL2Session, restoreL2Session } from '../../assets/battle/l2/engine.js';
import { unitSpec } from '../ar-cd-e01/fixtures.mjs';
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
/** setMods with a default granting source (src) on every entry; remove accepts mod ids for that source. */
const setMods = (bt, x, src = 'relic:1') => bt.command({ kind: 'setMods',
  ...(x.add ? { add: x.add.map(a => ({ src, ...a })) } : {}), ...(x.remove ? { remove: x.remove.map(r => (typeof r === 'string' ? { mod: r, src } : r)) } : {}),
  ...(x.levels ? { levels: x.levels.map(l => ({ src, ...l })) } : {}), ...Object.fromEntries(Object.entries(x).filter(([k]) => !['add', 'remove', 'levels'].includes(k))) });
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
  await bad([m('x6', { maxLv: 1, effects: [{ kind: 'loss.revive', value: [1.5] }] })], [], 'revive N is a whole number');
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
    [{ add: [{ mod: 'bmod:power' }], levels: [{ mod: 'bmod:power', lv: 9 }] }, 'bad-level'],
    [{ add: [{ mod: 'bmod:power' }], remove: [{ mod: 'bmod:power', src: 'relic:2' }] }, 'unknown-mod'],
    [{}, 'bad-mods'], [{ add: [{ mod: 'bmod:armor', owner: 'kit' }] }, 'bad-mods'], [{ add: [{ mod: 'bmod:armor', src: '' }] }, 'bad-mods'],
    [{ add: [{ mod: 'bmod:armor', src: 7 }] }, 'bad-mods'], [{ remove: ['bmod:armor'] }, 'unknown-mod'], [{ add: [{ mod: 'bmod:nope' }] }, null],
  ]) {
    const r = setMods(bt, x);
    assert.equal(r.ok, false, JSON.stringify(x));
    if (reason) assert.equal(r.reason, reason, JSON.stringify(x)); else assert.match(r.reason, /^invalid:/);
    assert.equal(bt.digest(), d); assert.equal(JSON.stringify(bt.checkpoint()), cp);
  }
  assert.equal(RIDERS.length, MAX_RIDERS + 1);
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
  assert.deepEqual(mods(bt).map(m => [m.mod, m.owner, m.src, m.lv]), [['bmod:power', 'cmd', 'relic:1', 2]], 'same source refreshes, higher level kept');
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

test('E05A-M3 source identity (A5): the same mod from different sources stacks by its point rule; each source keeps its own level/timer/uses/removal', () => {
  const bt = battle({ stage: { speed: 0 } });
  const b0 = body(bt), base = shotAttackOf(RIFLE, 10);
  assert.ok(setMods(bt, { add: [{ mod: 'bmod:power' }] }, 'relic:1').ok);
  assert.ok(setMods(bt, { add: [{ mod: 'bmod:power', lv: 2, duration: 0.5 }] }, 'research:7').ok);
  assert.equal(ent(bt, b0.l2).attack, 2 * 3 * base, 'two sources multiply (x2 x x3)');
  assert.deepEqual(mods(bt).map(m => [m.src, m.lv]), [['relic:1', 1], ['research:7', 2]]);
  assert.ok(setMods(bt, { levels: [{ mod: 'bmod:power', lv: 2 }] }, 'relic:1').ok);
  assert.equal(ent(bt, b0.l2).attack, 9 * base, 'x3 x x3');
  const rs = restore(JSON.parse(JSON.stringify(bt.checkpoint())));
  assert.equal(rs.digest(), bt.digest());
  for (let i = 0; i < 40; i++) { rs.step(); }
  const end = run(bt, 31).filter(c => c.kind === 'modEnd');
  run(bt, 9); assert.equal(rs.digest(), bt.digest(), 'restored two-source state continues identically');
  assert.deepEqual(end.map(c => [c.src, c.why]), [['research:7', 'time']], 'only the timed source expires');
  assert.equal(ent(bt, b0.l2).attack, 3 * base, 'the other source stays');
  assert.ok(setMods(bt, { add: [{ mod: 'bmod:power' }] }, 'research:7').ok);
  assert.ok(setMods(bt, { remove: ['bmod:power'] }, 'relic:1').ok);
  assert.equal(ent(bt, b0.l2).attack, 2 * base, 'removing one source keeps the other');
  // Two supports granting the same passive: two kit instances, residuals multiply (0.5 x 0.5); both cast the same timed mod.
  const two = battle({ stage: { speed: 0, foes: [{ z: 1.5, x: 0, def: 'bfoe:ogre' }] }, supports: ['bsupport:drum', 'bsupport:drum2'] });
  assert.deepEqual(mods(two).map(m => [m.mod, m.owner, m.src]), [['bmod:armor', 'kit', 'bsupport:drum'], ['bmod:armor', 'kit', 'bsupport:drum2']]);
  const c = run(two, 7);
  assert.deepEqual(c.filter(x => x.kind === 'modOn').map(x => x.src), ['bsupport:drum', 'bsupport:drum2'], 'each kit owns its cast');
  assert.equal(ent(two, body(two).l2).attack, 4 * base, 'rush from two kits: x2 x x2');
  run(two, 120);
  assert.equal(two.state().squad.ledger.lost, 1, 'contact 5 x 0.5 x 0.5 = 1.25 -> 1');
  assert.equal(setMods(two, { remove: ['bmod:armor'] }, 'bsupport:drum').reason, 'unknown-mod', 'a command never removes a kit instance');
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
  assert.ok(c0.some(c => c.kind === 'allied' && c.what === 'skill' && c.ok));
  assert.ok(c0.some(c => c.kind === 'skillSkipped' && c.reason === 'no-target'));
  assert.equal(none.state().forces.hero.uses, 1); assert.ok(none.state().forces.hero.charge < 100); assert.ok(none.state().squad.n > 10); assert.equal(none.state().squad.sp.length, 1);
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
  assert.deepEqual(mods(bt), [{ mod: 'bmod:armor', owner: 'kit', src: 'bsupport:drum', lv: 1, left: null, uses: null }]);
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
  assert.equal(setMods(bt, { remove: ['bmod:armor'] }, 'bsupport:drum').reason, 'unknown-mod', 'not even by naming its source');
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

test('S3 hard limit: L2 admits 24 unique riders and rejects the 25th at spawn and restore', () => {
  const catalog=C.l2, l2=createL2Session({catalog,affinity:C.identity.affinity,seed:1});
  const spec=riders=>unitSpec({abilities:[{ability:RIFLE.template,auto:false,riders}]});
  const count=new RegExp('0\\.\\.'+MAX_RIDERS+' riders');
  const id=l2.spawn(spec(RIDERS.slice(0,MAX_RIDERS)));
  const valid=l2.snapshot();
  assert.equal(restoreL2Session({catalog,snapshot:valid}).slots(id)[0].riders.length,MAX_RIDERS);
  assert.throws(()=>l2.spawn(spec(RIDERS)),count);
  assert.deepEqual(l2.snapshot(),valid);
  const over=JSON.parse(JSON.stringify(valid));over.entities[0].slots[0].rd.push(RIDERS[MAX_RIDERS]);
  assert.throws(()=>restoreL2Session({catalog,snapshot:over}),count);
});

test('E05A-K3 technical saturation (V1-04): strong builds keep the L2 limits instead of failing the step; riders keep the first MAX_RIDERS; target auto waits', () => {
  // Permanent riders + a timed rider grant cross the cap by one; the cast itself is not refused.
  const bt = battle({ stage: { speed: 0 }, hero: 'bhero:overload' });
  assert.ok(setMods(bt, { add: ['capa','capb','capc'].map(k=>({mod:'bmod:'+k})) }).ok);
  run(bt, 10);
  const c = run(bt, 1, { skill: true });
  assert.deepEqual(c.filter(x => x.kind === 'allied' && x.what === 'skill').map(x => x.ok), [true]);
  assert.deepEqual(slot(bt, body(bt).l2).riders, RIDERS.slice(0, MAX_RIDERS));
  assert.ok(c.some(x => x.kind === 'assemblySaturated'));
  run(bt, 200);
  assert.deepEqual(slot(bt, body(bt).l2).riders, RIDERS.slice(0, MAX_RIDERS-3), 'timed riders leave, the rest stays');
  // Base saturation: attack.mul 1e6 from three sources and attack.speed 100 from two keep the L2 limits; steps go on.
  const sb = battle({ stage: { speed: 0, foes: grunts(3, 8, 1, 'bfoe:post') }, specials: ['bspecial:lvgun'] });
  for (const src of ['a', 'b', 'c']) assert.ok(setMods(sb, { add: [{ mod: 'bmod:mega' }] }, src).ok);
  for (const src of ['a', 'b']) assert.ok(setMods(sb, { add: [{ mod: 'bmod:hyper' }] }, src).ok);
  const b1 = body(sb);
  assert.equal(ent(sb, b1.l2).attack, 1e15); assert.equal(ent(sb, b1.l2).attackSpeed, 1000);
  run(sb, 30);
  assert.equal(sb.result(), null); assert.ok(sb.command({ kind: 'addSpecial', special: 'bspecial:lvgun' }).ok, 'level change under saturation');
  assert.ok(sb.command({ kind: 'grantTroops', n: 200 }).ok); run(sb, 2);
  assert.equal(ent(sb, b1.l2).attack, 1e15);
  const sn = battle({ stage: { speed: 0, ahead: 46 }, supports: ['bsupport:sniper'] });
  run(sn, 60);
  assert.equal(sn.state().forces.supports[0].uses, 0, 'no target -> no auto cast, nothing spent');
  const st = battle({ stage: { speed: 0, ahead: 46, foes: [{ z: 20, x: 0, def: 'bfoe:post' }] }, supports: ['bsupport:sniper'] });
  run(st, 60);
  assert.ok(st.state().forces.supports[0].uses > 0);
});

test('E05A-K5 finite composition in the runtime (V2-01): attack.mul 1e6 x 53 sources then 0x -> attack 0, gain/move through 0x, steps and restore stay finite', () => {
  const finite = bt => { const sq = bt.state().squad; return [sq.n, sq.x, sq.vx, sq.pool, sq.healAcc, sq.lossFrac, sq.ledger.gained].every(Number.isFinite); };
  const bt = battle({ stage: { speed: 0, foes: grunts(3, 8, 1, 'bfoe:post') } });
  const srcs = Array.from({ length: 53 }, (_, i) => 'relic:' + i);
  for (const src of srcs) assert.ok(setMods(bt, { add: [{ mod: 'bmod:mega' }, { mod: 'bmod:surge' }, { mod: 'bmod:jet' }] }, src).ok);
  assert.equal(ent(bt, body(bt).l2).attack, 1e15, 'saturated without the 0x source');
  assert.ok(setMods(bt, { add: [{ mod: 'bmod:zmul' }, { mod: 'bmod:zgain' }, { mod: 'bmod:zmove' }] }, 'relic:zero').ok, 'admitted, no exception');
  assert.equal(ent(bt, body(bt).l2).attack, 0, '1e318 x 0 = 0, not NaN');
  assert.ok(bt.command({ kind: 'grantTroops', n: 5 }).ok); assert.equal(bt.state().squad.n, 10, 'gain through 0x');
  run(bt, 20, { dir: 1 });
  assert.equal(bt.state().squad.vx, 0, 'move through 0x'); assert.ok(finite(bt)); assert.equal(bt.result(), null);
  const rs = restore(JSON.parse(JSON.stringify(bt.checkpoint())));
  assert.equal(rs.digest(), bt.digest());
  assert.ok(setMods(bt, { remove: ['bmod:zmul', 'bmod:zgain', 'bmod:zmove'] }, 'relic:zero').ok);
  assert.equal(ent(bt, body(bt).l2).attack, 1e15);
  assert.ok(bt.command({ kind: 'grantTroops', n: 1 }).ok); assert.equal(bt.state().squad.n, 300, 'gain saturated at nMax');
  run(bt, 30, { dir: -1 }); assert.ok(finite(bt)); assert.ok(bt.state().squad.x < 0, 'move factor saturated, motion stays finite (lane edge)');
  const r2 = restore(JSON.parse(JSON.stringify(bt.checkpoint())));
  run(bt, 10); run(r2, 10); assert.equal(r2.digest(), bt.digest(), 'restored saturated state continues identically');
});

test('E05A-K4 kit targets follow the ability filter (V1-07): a friendly targeted heal casts on the squad with no enemy; hostile kits keep enemies', () => {
  const bt = battle({ stage: { speed: 0, foes: [{ z: 1.5, x: 0, def: 'bfoe:ogre' }] }, hero: 'bhero:nurse' });
  run(bt, 120);
  const sq = bt.state().squad;
  assert.ok(bt.state().forces.hero.uses > 0, 'auto target found an ally');
  assert.ok((sq.ledger.byCause.heal?.healed ?? 0) > 0, 'L2 port heal returns pool soldiers through BS');
  const quiet = battle({ stage: { speed: 0 }, hero: 'bhero:nurse' });
  const c = run(quiet, 10);
  assert.ok(c.some(x => x.kind === 'allied' && x.what === 'skill' && x.ok), 'no enemy needed for a friendly ability');
  assert.equal(quiet.state().squad.n, 10, 'nothing to return: the pool is empty');
  const chief = battle({ stage: { speed: 0 }, hero: 'bhero:chief' });
  run(chief, 130);
  const skipped = run(chief, 1, { skill: true });
  assert.ok(skipped.some(x => x.kind === 'skillSkipped' && x.reason === 'no-target'));
  assert.ok(skipped.some(x => x.kind === 'allied' && x.what === 'skill' && x.ok));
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
    [x => { x.mods.push({ mod: 'bmod:swift', owner: 'kit', src: 'bsupport:drum', lv: 1, left: null, uses: null }); }, /kit instance/],
    [x => { x.mods.push({ mod: 'bmod:swift', owner: 'skill', src: 'bhero:chief', lv: 1, left: 1, uses: null }); }, /skill instance/],
    [x => { delete x.mods[0].src; }, /instance fields/],
    [x => { x.mods[0].src = ''; }, /source id/],
    [x => { x.forces.body.atk *= 2; }, /forces\.base/],
    [x => { x.l2.entities.find(e => e.id === x.forces.body.l2).base.attack += 1; }, /L2 base/],
    [x => { x.l2.entities.find(e => e.id === x.forces.sources[0].l2).base.attackSpeed = 2; }, /L2 base/],
    [x => { const sl = x.l2.entities.find(e => e.id === x.forces.body.l2).slots[0]; sl.auto = !sl.auto; }, /slots/],
    [x => { x.forces.body.n = 0; }, /body\.n/],
    [x => { x.squad.sp[0].lv = 9; }, /sp\.lv/],
    [x => { x.squad.evadeAcc = 1; }, /evadeAcc/],
    [x => { x.forces.supports[0].uses = 9; }, /support state/],
    [x => { x.forces.supports = []; }, /supports/],
  ]) assert.throws(() => restore(t(f)), re);
});


// CD-HR common foundation: all values and IDs below are fixtures, not production hero tuning.
const hrDef = (namespace, key, data) => ({namespace, id: namespace + ':' + key, source:'hr-fixture', data});
const hrMod = (key, effects, maxLv = 1) => hrDef('bmod', key, {label:key, maxLv, effects});
const hrKit = (label, extra) => ({label, chargeMax:10, chargePerSec:10, cost:10, cd:2, ...extra});
test('HR-P1 definition-ID scopes: power, rate, rider, expiration, restore and invalid IDs', async () => {
  const target = ['bspecial:lvgun'];
  const defs = [hrMod('hr-id', [
    {kind:'attack.mul',src:['special'],targetIds:target,value:[2]},
    {kind:'attack.speed',src:['special'],targetIds:target,value:[1.5]},
    {kind:'attack.rider',src:['special'],targetIds:target,ids:[RIDERS[0]]}
  ])];
  const content = await contentOf({battle:defs});
  const bt = createBattle({content,config:configOf({stage:{speed:0},specials:['bspecial:lvgun','bspecial:plain']})});
  const [a,b] = bt.state().forces.sources;
  const oldA = ent(bt,a.l2).attack, oldB = ent(bt,b.l2).attack;
  assert.ok(setMods(bt,{add:[{mod:'bmod:hr-id',duration:0.5}]}).ok);
  assert.equal(ent(bt,a.l2).attack,oldA*2); assert.equal(ent(bt,b.l2).attack,oldB);
  assert.equal(ent(bt,a.l2).attackSpeed,1.5); assert.equal(ent(bt,b.l2).attackSpeed,1);
  assert.deepEqual(slot(bt,a.l2).riders,[RIDERS[0]]); assert.deepEqual(slot(bt,b.l2).riders,[]);
  const rs = restoreBattle({content,checkpoint:JSON.parse(JSON.stringify(bt.checkpoint()))});
  run(bt,40); run(rs,40); assert.equal(bt.digest(),rs.digest());
  assert.equal(ent(bt,a.l2).attack,oldA); assert.deepEqual(slot(bt,a.l2).riders,[]);
  for (const ids of [['bspecial:missing'],['bhero:chief'],[...target,...target]]) {
    await assert.rejects(contentOf({battle:[hrMod('bad-hr',[{kind:'attack.mul',src:['special'],targetIds:ids,value:[2]}])]}), CatalogError);
  }
});
test('HR-P2 mode, basic slot, independent skill, effective level and fixed reference recruitment', async () => {
  const basic = {ability:'l2ability:rt-grenade',aim:'nearest',visualKey:'fixture'};
  const h = hrDef('bhero','hr-main',hrKit('hr-main',{basic,power:{attackScale:[2,4],troopInfluence:0.5},
    actions:[{kind:'grantTroops',fraction:0.1}],defense:hrKit('hr-main',{actions:[{kind:'grantTroops',n:2}]})}));
  const content = await contentOf({battle:[h]});
  const cfg = configOf({stage:{speed:0},hero:h.id});
  const create = (extra) => createBattle({content,config:{...cfg,loadout:{...cfg.loadout,...extra}}});
  assert.throws(()=>create({kitLevels:{[h.id]:2}}), /referenceTroops/);
  assert.throws(()=>create({referenceTroops:30,kitLevels:{[h.id]:11}}), /kitLevels/);
  const a = create({referenceTroops:30,kitLevels:{[h.id]:2}});
  const hero = a.state().forces.hero;
  assert.equal(ent(a,hero.l2).attack,4*(1+0.5*(shotAttackOf(RIFLE,10)-1)));
  assert.equal(slot(a,hero.l2).ability,basic.ability);
  run(a,62,{skill:true}); assert.equal(a.state().squad.n,13);
  const b = create({kitMode:'defense'}); assert.equal(b.l2view().slots(b.state().forces.hero.l2).length,0);
  run(b,62,{skill:true}); assert.equal(b.state().squad.n,12);
  const rs = restoreBattle({content,checkpoint:JSON.parse(JSON.stringify(a.checkpoint()))});
  run(a,30);run(rs,30);assert.equal(a.digest(),rs.digest());
});
test('HR-P3 effect-only supports and one-pass amplification, level growth, charge and duration', async () => {
  const defs = [
    hrMod('hr-amp',[{kind:'support.amp',value:[1.5]}]),
    hrMod('hr-boost',[{kind:'attack.mul',src:['body'],value:[1.1,1.2]},{kind:'kit.charge',src:['hero'],value:[1.5,2]},{kind:'kit.duration',src:['hero'],value:[1.2,1.4]}],2),
    hrMod('hr-rush',[{kind:'attack.mul',src:['body'],value:[2]}]),
    hrDef('bsupport','hr-a',hrKit('a',{passive:[{mod:'bmod:hr-amp'}]})),
    hrDef('bsupport','hr-b',hrKit('b',{passive:[{mod:'bmod:hr-boost',scaleWithLevel:true},{mod:'bmod:hr-amp'}]})),
    hrDef('bhero','hr-h',hrKit('h',{duration:2,actions:[{kind:'timedModifier',mod:'bmod:hr-rush',duration:2}]}))
  ];
  const content = await contentOf({battle:defs});
  const cfg = configOf({stage:{speed:0},hero:'bhero:hr-h',supports:['bsupport:hr-a','bsupport:hr-b']});
  const bt = createBattle({content,config:{...cfg,loadout:{...cfg.loadout,kitLevels:{'bsupport:hr-b':2}}}});
  assert.equal(bt.l2view().slots(bt.state().forces.supports[0].l2).length,0);
  const base = shotAttackOf(RIFLE,10);
  assert.ok(Math.abs(ent(bt,body(bt).l2).attack-base*1.3)<1e-8);
  run(bt,30,{skill:true});
  const timed = bt.state().mods.find(x=>x.mod==='bmod:hr-rush');
  assert.ok(timed && timed.left>3 && timed.left<=3.2);
  assert.ok(bt.state().forces.hero.act>3);
  const rs = restoreBattle({content,checkpoint:JSON.parse(JSON.stringify(bt.checkpoint()))});
  run(bt,240);run(rs,240);assert.equal(bt.digest(),rs.digest());
});

test('HR-P4 duration snapshot: action order, existing modifiers, subsequent casts and expiry', async () => {
  const amp = hrMod('hr-time', [{kind:'kit.duration',src:['hero'],value:[2]}]);
  const power = hrMod('hr-power', [{kind:'attack.mul',src:['body'],value:[2]}]);
  const a = {kind:'timedModifier',mod:amp.id,duration:2};
  const b = {kind:'timedModifier',mod:power.id,duration:2};
  const hero = (key, actions) => hrDef('bhero',key,hrKit(key,{duration:2,actions}));
  const first = hero('hr-time-first',[a,b]), last = hero('hr-time-last',[b,a]);
  const long = hero('hr-time-long',[{...a,duration:6},b]);
  const content = await contentOf({battle:[amp,power,first,last,long]});
  const create = h => createBattle({content,config:configOf({stage:{speed:0},hero:h.id})});
  const castNext = bt => {
    const prev = bt.state().forces.hero.uses;
    // Allow 4s active time plus 1s recharge and floating-point tick boundaries.
    for (let i=0;i<600 && !bt.result();i++) {
      bt.step({skill:true});
      if (bt.state().forces.hero.uses > prev) return;
    }
    assert.fail('expected successful hero cast');
  };
  const left = (bt, id) => bt.state().mods.find(x=>x.mod===id && x.owner==='skill')?.left;
  const check = (bt, seconds) => {
    assert.equal(bt.state().forces.hero.act,seconds);
    assert.equal(left(bt,power.id),seconds);
  };
  for (const h of [first,last]) {
    const bt = create(h);
    castNext(bt); check(bt,2); assert.equal(left(bt,amp.id),2);
    castNext(bt); check(bt,2); // original modifier expired before the next cast
    const ext = create(h);
    assert.ok(setMods(ext,{add:[{mod:amp.id}]}).ok);
    castNext(ext); check(ext,4); assert.equal(left(ext,amp.id),4);
    assert.ok(setMods(ext,{remove:[amp.id]}).ok);
    check(ext,4); // no retroactive shortening
    castNext(ext); check(ext,2);
  }
  const bt = create(long);
  castNext(bt); check(bt,2); assert.equal(left(bt,amp.id),6);
  castNext(bt); check(bt,4); assert.equal(left(bt,amp.id),12);
  const rs = restoreBattle({content,checkpoint:JSON.parse(JSON.stringify(bt.checkpoint()))});
  run(bt,120); run(rs,120); assert.equal(bt.digest(),rs.digest());
});


test('HR-P5 permanent level scales active modifiers and grants; basic fires without skill; tampered kit level rejected',async()=>{
  const m=hrMod('hr-lv-active',[{kind:'attack.mul',src:['body'],value:[1.2,1.5,2]}],3);
  const p=hrMod('hr-lv-passive',[{kind:'heal.periodic',value:[0.1,0.2,0.3]}],3);
  const kit=hrDef('bhero','hr-levelled',hrKit('levelled',{basic:{ability:'l2ability:rt-grenade',aim:'nearest'},
    power:{attackScale:[1,2,3],troopInfluence:0},passive:[{mod:p.id,scaleWithLevel:true}],
    actions:[{kind:'timedModifier',mod:m.id,scaleWithLevel:true,duration:5},{kind:'grantTroops',nByLevel:[2,4,6]}]}));
  const content=await contentOf({battle:[m,p,kit]});
  const cfg=configOf({stage:{speed:0,foes:grunts(3,6,1,'bfoe:post')},hero:kit.id});
  const bt=createBattle({content,config:{...cfg,loadout:{...cfg.loadout,kitLevels:{[kit.id]:3}}}});
  const hero=bt.state().forces.hero;
  const cues=run(bt,120);
  const fired=bt.l2view().ledger()[hero.l2]?.byAbility?.['l2ability:rt-grenade'];
  assert.ok(fired?.activations>0&&fired.damage>0,'actual basic attack');
  assert.equal(bt.state().forces.hero.uses,0);
  const before=bt.state().squad.n;
  run(bt,1,{skill:true});
  assert.equal(bt.state().squad.n,before+6);
  assert.equal(bt.state().mods.find(x=>x.mod===m.id).lv,3);
  assert.equal(bt.state().mods.find(x=>x.mod===p.id).lv,3);
  for(const id of [m.id,p.id]){
    const cp=JSON.parse(JSON.stringify(bt.checkpoint()));cp.mods.find(x=>x.mod===id).lv=2;
    assert.throws(()=>restoreBattle({content,checkpoint:cp}),/level not from/);
  }
  const rs=restoreBattle({content,checkpoint:bt.checkpoint()});run(bt,60);run(rs,60);assert.equal(bt.digest(),rs.digest());
});
test('HR-P6 level-scaled reference recruitment and invalid mixed amounts', async()=>{
  const mk=(key,action)=>hrDef('bhero',key,hrKit(key,{actions:[action]}));
  const good=mk('hr-fraction-level',{kind:'grantTroops',fractionByLevel:[0.1,0.2]});
  const content=await contentOf({battle:[good]});
  const cfg=configOf({stage:{speed:0},hero:good.id});
  assert.throws(()=>createBattle({content,config:cfg}),/referenceTroops/);
  const bt=createBattle({content,config:{...cfg,loadout:{...cfg.loadout,referenceTroops:30,kitLevels:{[good.id]:2}}}});
  run(bt,62,{skill:true});assert.equal(bt.state().squad.n,16);
  await assert.rejects(contentOf({battle:[mk('hr-mixed',{kind:'grantTroops',n:2,fractionByLevel:[0.1]})]}),CatalogError);
});
