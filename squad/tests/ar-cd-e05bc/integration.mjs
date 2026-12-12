// CD-E05-B/C integration tests: same-tick wipe with a death follow-up, bossDown -> offer -> restore with summoned
// children, allied order (facilities before the hero skill), per-source modifier stacking across BE/BD points, one
// combined fixture (every enemy / hazard / facility family + hero + specials + boss) for seed and cross-session
// determinism and mid-battle restore, events counted once and attributed, mode-boundary commands (setFront, reroll,
// facility) and their rejections. Fixture values only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contentOf } from './content.mjs';
import { battle, restore, kinds, run, foeRec, ent, near } from './helpers.mjs';

// ---------------- barriers / order ----------------
test('E05I-W1 wipe and a foe kill in the same barrier: the kill is recorded, its death follow-ups never run; one tick earlier they do', () => {
  const o = { squad: 'bsquad:one', hero: 'bhero:captain', stage: { foes: [{ z: 5, x: 3, def: 'bfoe:splitter' }, { z: 20, x: 0.5, def: 'bfoe:archer' }] } };
  const probe = battle(o); run(probe, 900);
  assert.equal(probe.result().outcome, 'lost');
  const T = probe.state().clock.tick;
  const at = lead => {
    const bt = battle(o);
    while (bt.state().clock.tick < T - 1 - lead) bt.step();
    bt.step({ skill: true });
    const first = bt.cues(), all = [...first, ...run(bt, 900)];
    return { bt, first, all };
  };
  const same = at(0);
  assert.equal(same.bt.result().outcome, 'lost'); assert.equal(same.bt.result().cause, 'wipe');
  assert.equal(same.bt.state().clock.tick, T, 'the skill tick is the wipe tick');
  assert.equal(kinds(same.first, 'kill').length, 1, 'the splitter dies in the wipe tick');
  assert.equal(kinds(same.all, 'event').length, 0, 'no death event / split after the wipe');
  assert.equal(foeRec(same.bt, 'bfoe:mite').length, 0);
  assert.deepEqual(same.bt.state().deferred, [], 'nothing left deferred');
  const before = at(1);
  assert.equal(kinds(before.all, 'event').length, 2, 'one tick earlier: blast + split run');
});

test('E05I-O1 allied order: a facility fires before the hero skill in R6b; its instant kill is re-filtered (manual skill spends once)', () => {
  const bt = battle({ squad: 'bsquad:raid', hero: 'bhero:captain', facilities: [{ def: 'bfacility:tower', x: 3, z: 1, active: false }], stage: { foes: [{ z: 5, x: 3, def: 'bfoe:mite' }] } });
  run(bt, 170);
  const charge = bt.state().forces.hero.charge;
  assert.ok(charge >= 50, 'skill is ready');
  assert.ok(bt.command({ kind: 'facility', index: 0, active: true }).ok);
  bt.step({ skill: true });
  const cues = bt.cues(), al = kinds(cues, 'allied');
  assert.deepEqual(al.map(c => [c.what, c.ok]), [['facility', true], ['skill', true]]);
  assert.equal(kinds(cues, 'kill')[0].role, 'facility:tower');
  assert.ok(bt.state().forces.hero.charge < charge, 'manual skill spends once');
  assert.ok(kinds(cues, 'skillSkipped').some(c => c.reason === 'no-target'));
  assert.deepEqual(bt.state().raidFac.marks, {}, 'same-tick dead target is pruned');
  assert.equal(restore(bt.checkpoint()).digest(), bt.digest(), 'checkpoint immediately after kill restores');
  assert.equal(bt.state().raidFac.list[0].c.acts, 1);
});

test('E05I-M1 per-source stacking on the new points: foe.move from two sources multiplies; a source removed restores the rest', () => {
  const o = { stage: { foes: [{ z: 30, x: 0, def: 'bfoe:walker' }] } };
  const z = srcs => {
    const bt = battle(o);
    for (const src of srcs) assert.ok(bt.command({ kind: 'setMods', add: [{ mod: 'bmod:xslow', src }] }).ok);
    run(bt, 60);
    return { bt, z: ent(bt, foeRec(bt, 'bfoe:walker')[0].l2).z };
  };
  const z0 = z([]).z, z1 = z(['relic:1']).z, z2 = z(['relic:1', 'relic:2']);
  assert.ok(near(30 - z1, (30 - z0) * 0.5, 1e-6)); assert.ok(near(30 - z2.z, (30 - z0) * 0.25, 1e-6));
  assert.ok(z2.bt.command({ kind: 'setMods', add: [{ mod: 'bmod:xslow', src: 'relic:1' }] }).ok);
  assert.equal(z2.bt.state().mods.filter(m => m.mod === 'bmod:xslow').length, 2, 'same (mod, owner, src) is one instance (upsert)');
  assert.ok(z2.bt.command({ kind: 'setMods', remove: [{ mod: 'bmod:xslow', src: 'relic:2' }] }).ok);
  const e = ent(z2.bt, foeRec(z2.bt, 'bfoe:walker')[0].l2);
  run(z2.bt, 1);
  assert.ok(near(ent(z2.bt, foeRec(z2.bt, 'bfoe:walker')[0].l2).z, e.z - 2 * 0.5 / 60, 1e-9), 'one source left: x0.5');
});

// ---------------- combined fixture ----------------
const mixed = (seed = 7) => ({
  seed, squad: 'bsquad:raid', hero: 'bhero:captain', specials: ['bspecial:medic', 'bspecial:gunner'],
  facilities: [{ def: 'bfacility:barricade', x: 0, z: 1 }, { def: 'bfacility:tower', x: -3, z: 2 }, { def: 'bfacility:mg', x: 3, z: 2 }, { def: 'bfacility:mortar', x: 0, z: 0 },
    { def: 'bfacility:lamp', x: 0, z: 4 }, { def: 'bfacility:magazine', x: -1, z: 0 }, { def: 'bfacility:bell', x: 1, z: 0 }, { def: 'bfacility:infirmary', x: 2, z: 0 }],
  stage: { speed: 1, ahead: 70, rows: [{ z: 6, cells: [{ op: 'add', value: 10, x0: -5, x1: 0 }, { op: 'mul', value: 2, x0: 0, x1: 5 }] }],
    foes: [{ z: 10, x: -2, def: 'bfoe:walker' }, { z: 12, x: 2, def: 'bfoe:splitter' }, { z: 14, x: 0, def: 'bfoe:rammer' }, { z: 16, x: -1, def: 'bfoe:leaper' },
      { z: 18, x: 1, def: 'bfoe:digger' }, { z: 20, x: 3, def: 'bfoe:archer' }, { z: 22, x: -3, def: 'bfoe:dodger' }, { z: 24, x: 0, def: 'bfoe:nest' }, { z: 26, x: 2, def: 'bfoe:walker' }],
    props: [{ z: 9, x: 3, def: 'bprop:crate' }, { z: 15, x: -3, def: 'bprop:saw' }, { z: 19, x: 2, def: 'bprop:mine' }, { z: 23, x: -2, def: 'bprop:boulder' }],
    zones: [{ z0: 11, z1: 13, x0: -1, x1: 1, def: 'bzone:fire' }] },
});
const input = i => ({ tx: Math.sin(i / 40) * 3, skill: i % 90 === 0 });
function play(bt, from, to, log) {
  for (let i = from; i < to && !bt.result(); i++) {
    if (i === 600) assert.ok(bt.command({ kind: 'enterArena', boss: 'bboss:mixer', x: 0, dz: 12 }).ok, 'arena at 10 s');
    if (i % 120 === 0 && bt.facts().n < 40) bt.command({ kind: 'grantTroops', n: 30 });
    bt.step(input(i)); log?.push(...bt.cues());
  }
}

test('E05I-D1 combined fixture: same seed agrees, another seed differs; checkpoint/restore before and inside the arena continues identically', () => {
  const a = battle(mixed()), log = [];
  play(a, 0, 1200, log);
  assert.ok(!a.result() || a.result().outcome !== 'aborted');
  const b = battle(mixed()); play(b, 0, 1200);
  assert.equal(a.digest(), b.digest(), 'same seed, same commands: same digest');
  const c = battle(mixed(8)); play(c, 0, 1200);
  assert.notEqual(c.digest(), a.digest(), 'another seed differs');
  for (const cut of [300, 750]) {
    const x = battle(mixed()), lx = [];
    play(x, 0, cut, lx);
    const r = restore(structuredClone(x.checkpoint())), lr = [];
    play(x, cut, 1200, lx); play(r, cut, 1200, lr);
    assert.equal(r.digest(), x.digest(), 'restore at ' + cut);
    assert.deepEqual(lr, lx.slice(lx.length - lr.length), 'same cues after the restore at ' + cut);
  }
  // Every family showed up (sanity of the fixture, not balance).
  const k = new Set(log.map(c => c.kind));
  for (const want of ['kill', 'event', 'contact', 'loss', 'allied', 'gate', 'foeAct', 'pattern', 'reward', 'facilityHeal'])
    assert.ok(k.has(want), 'cue kind ' + want);
});

test('E05I-E1 events once and attributed: every event cue is counted once in stats; every kill carries its killer role and point', () => {
  const bt = battle(mixed()), log = [];
  play(bt, 0, 1200, log);
  const st = bt.state();
  assert.equal(kinds(log, 'event').length, st.stats.events, 'event cues = stats.events');
  for (const c of kinds(log, 'kill')) { assert.ok(typeof c.role === 'string' && c.role.length, 'role'); assert.ok(Number.isFinite(c.x) && Number.isFinite(c.z)); }
  const kills = Object.values(st.stats.kills).reduce((s, m) => s + Object.values(m).reduce((a, n) => a + n, 0), 0);
  assert.equal(kinds(log, 'kill').length, kills, 'kill cues = kill stats');
  const ids = kinds(log, 'kill').map(c => c.tgt);
  assert.equal(new Set(ids).size, ids.length, 'a body dies once');
  const r = finishOf(bt);
  assert.equal(r.facilities.length, 8);
  assert.equal(r.facilities.reduce((s, f) => s + f.healed, 0), r.troops.byCause.facility?.healed ?? 0, 'facility heal ledger = squad ledger');
});
const finishOf = bt => { if (!bt.result()) bt.command({ kind: 'abort' }); return bt.result(); };

test('E05I-O2 bossDown -> hook offer -> checkpoint during the offer restores -> choose resumes; summoned children survive the offer', async () => {
  const content = await contentOf({ battle: [{ namespace: 'bboss', id: 'bboss:weakcaller', source: 't', data: { label: 'weakcaller', defense: 'large', hp: 300, halfX: 1, depth: 0.6, attack: 1,
    slots: [{ ability: 'l2ability:rt-slam', role: 'call', auto: false }], phases: [], patterns: [{ role: 'call', every: 1, warn: 0.5, kind: 'summon', foe: 'bfoe:walker', count: 2, spread: 1.5 }] } }] });
  const log = [];
  const hook = { onFact: (f, facts) => { log.push(f.kind); return f.kind === 'bossDown' ? [{ kind: 'openOffer', offerId: 'o1', choices: [[{ kind: 'grantTroops', n: 5 }]] }] : []; } };
  const bt = battle({ content, squad: 'bsquad:raid', hero: 'bhero:captain', stage: { speed: 0 } }, hook);
  assert.ok(bt.command({ kind: 'enterArena', boss: 'bboss:weakcaller', x: 0, dz: 14 }).ok);
  bt.command({ kind: 'grantTroops', n: 200 });
  for (let i = 0; i < 4000 && bt.facts().phase !== 'offer'; i++) bt.step({ skill: true });
  assert.equal(bt.facts().phase, 'offer');
  assert.deepEqual(log.filter(k => k === 'bossDown'), ['bossDown']);
  const kids = foeRec(bt, 'bfoe:walker').length;
  const cp = bt.checkpoint(), r = restore(structuredClone(cp), content);
  assert.equal(r.digest(), bt.digest());
  for (const x of [bt, r]) { assert.ok(x.command({ kind: 'choose', offerId: 'o1', pick: 0 }).ok); run(x, 120); }
  assert.equal(r.digest(), bt.digest());
  assert.ok(kids >= 1, 'summoned walkers were alive at the offer');
  assert.ok(bt.state().foes.boss.down);
});

// ---------------- mode-boundary commands ----------------
test('E05I-C1 setFront holds the squad (Runtime boundary only); reroll needs an open offer; facility/setFront phases and bad shapes are refused atomically', () => {
  const bt = battle({ squad: 'bsquad:raid', stage: { speed: 3 }, facilities: [{ def: 'bfacility:tower', x: 0, z: 1 }] });
  run(bt, 30);
  const z = bt.state().squad.z;
  assert.ok(bt.command({ kind: 'setFront', hold: true }).ok);
  run(bt, 30);
  assert.equal(bt.state().squad.z, z, 'held');
  assert.ok(bt.command({ kind: 'setFront', hold: false }).ok);
  run(bt, 30);
  assert.ok(bt.state().squad.z > z, 'released');
  const d = bt.digest();
  for (const [cmd, why] of [[{ kind: 'setFront', hold: 'yes' }, 'bad-front'], [{ kind: 'setFront', hold: true, lane: 1 }, 'bad-front'], [{ kind: 'reroll', offerId: 'o1', choices: [[]] }, 'phase'],
    [{ kind: 'facility', index: 0 }, 'bad-facility'], [{ kind: 'facility', index: 0, active: true }, 'unchanged']]) {
    const r = bt.command(cmd);
    assert.equal(r.ok, false); assert.equal(r.reason, why, JSON.stringify(cmd));
  }
  assert.equal(bt.digest(), d, 'refusals change nothing');
  assert.ok(bt.command({ kind: 'enterArena', boss: 'bboss:liner', x: 0, dz: 12 }).ok);
  assert.equal(bt.command({ kind: 'setFront', hold: true }).reason, 'phase', 'setFront is a run/offer boundary');
  assert.ok(bt.command({ kind: 'facility', index: 0, active: false }).ok, 'facilities switch in the arena too');
  // Reroll inside an offer replaces the choices and counts.
  const s = battle({ stage: { speed: 4, arenaZ: 2 } }, { onFact: f => f.kind === 'segmentEnd' ? [{ kind: 'openOffer', offerId: 'r1', choices: [[{ kind: 'grantTroops', n: 1 }]] }] : [] });
  for (let i = 0; i < 200 && s.facts().phase !== 'offer'; i++) s.step();
  assert.equal(s.facts().phase, 'offer');
  assert.equal(s.command({ kind: 'reroll', offerId: 'zz', choices: [[]] }).reason, 'unknown-offer');
  assert.equal(s.command({ kind: 'reroll', offerId: 'r1', choices: [[{ kind: 'reroll', offerId: 'r1', choices: [] }]] }).reason, 'bad-offer-choice');
  assert.ok(s.command({ kind: 'reroll', offerId: 'r1', choices: [[{ kind: 'grantTroops', n: 7 }], [{ kind: 'grantTroops', n: 9 }]] }).ok);
  const n = s.facts().n;
  assert.ok(s.command({ kind: 'choose', offerId: 'r1', pick: 1 }).ok);
  assert.equal(s.facts().n, n + 9);
  s.command({ kind: 'abort' });
  assert.equal(s.result().rerolls, 1);
});
