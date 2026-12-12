// CD-E05-B tests: environment (BF) — shot-changed gates on the BS gate path, gate.bonus, fieldAction (gatePull /
// pathGuard, atomic refusal), persistent saw (sway), rolling boulder, mine trigger telegraph at a fixed point, crate /
// cage rewards, floor zones, dividers with ladder crossings (field.cross), pads and wind; restore mid-trigger.
// Drum shot / contact / chain are covered by E04-27a..d (unchanged contract). Fixture values only (not balance).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DT } from '../../assets/kernel/contracts.js';
import { battle, restore, kinds, run, ent, near } from './helpers.mjs';

const gateRow = (z, value, shot) => ({ z, cells: [{ op: 'add', value, x0: -5, x1: 5, ...(shot ? { shot } : {}) }] });

test('E05B-F1 shot-changed gate: allied fire raises its value by step per `per` damage up to cap; crossing applies the live value (BS gate path)', () => {
  const plain = battle({ squad: 'bsquad:main', stage: { speed: 2, rows: [gateRow(14, 2)] } });
  const shot = battle({ squad: 'bsquad:main', stage: { speed: 2, rows: [gateRow(14, 2, { per: 3, step: 1, cap: 6 })] } });
  const c0 = kinds(run(plain, 500), 'gate'), c1 = kinds(run(shot, 500), 'gate');
  assert.deepEqual(c0.map(c => c.value), [2]);
  assert.equal(c1.length, 1);
  assert.ok(c1[0].value > 2 && c1[0].value <= 6 && Number.isInteger(c1[0].value), 'raised by whole steps up to cap: ' + c1[0].value);
  assert.equal(shot.state().field.gates.length, 0, 'the crossed gate body left');
  // The gate body is a port body: it never takes HP damage and is never a facility/special target (hp null).
  assert.ok(!Object.keys(shot.state().stats.kills.squad ?? {}).length);
});

test('E05B-F2 gate.bonus (adds): a positive gate also grants v soldiers through the gain path (cause rally); a negative gate does not', () => {
  const go = (value, mod) => {
    const bt = battle({ stage: { speed: 3, rows: [gateRow(6, value)] } });
    if (mod) assert.ok(bt.command({ kind: 'setMods', add: [{ mod: 'bmod:xbonus', src: 'relic:1' }] }).ok);
    run(bt, 200);
    return bt.state().squad;
  };
  assert.equal(go(2, true).n - go(2, false).n, 3);
  assert.equal(go(2, true).ledger.byCause?.rally?.gained ?? go(2, true).ledger.gained - go(2, false).ledger.gained, 3);
  assert.equal(go(-2, true).n, go(-2, false).n);
});

test('E05B-F3 fieldAction gatePull: the nearest gate row ahead is set to its cap; with no gate manual cast still runs L2 and spends once', () => {
  const bt = battle({ hero: 'bhero:puller', stage: { speed: 0, rows: [gateRow(10, 1, { per: 1000, step: 1, cap: 9 })] } });
  run(bt, 10);
  const cues = run(bt, 1, { skill: true });
  assert.ok(kinds(cues, 'fieldAction').some(c => c.field === 'gatePull'), JSON.stringify(cues));
  assert.equal(bt.state().field.gates[0].v, 9);
  const none = battle({ hero: 'bhero:puller' });
  run(none, 10);
  const h0 = none.state().forces.hero, d0 = none.digest();
  const c = run(none, 1, { skill: true });
  const sk = kinds(c, 'allied').filter(x => x.what === 'skill');
  assert.deepEqual(sk.map(x => x.ok), [true]);
  assert.ok(kinds(c, 'skillSkipped').some(x => x.reason === 'no-gate'));
  const h1 = none.state().forces.hero;
  assert.ok(h1.charge < h0.charge, 'charge spent once');
  assert.equal(none.l2view().ledger()[h1.l2]?.byAbility?.['l2ability:rt-medic']?.activations ?? 0, 1, 'the L2 part ran');
  assert.notEqual(none.digest(), d0, 'time advanced (sanity)');
});

test('E05B-F4 fieldAction pathGuard: untriggered hazards within dist ahead are removed without effect; none -> manual cast with skipped effect', () => {
  const bt = battle({ hero: 'bhero:guard', stage: { speed: 0, props: [{ z: 8, x: 0, def: 'bprop:mine' }, { z: 30, x: 0, def: 'bprop:mine' }] } });
  run(bt, 10);
  const cues = run(bt, 1, { skill: true });
  assert.deepEqual(kinds(cues, 'fieldAction').map(c => c.removed), [1]);
  assert.deepEqual(bt.state().field.props.map(p => p.z), [30]);
  const c2 = run(bt, 70, { skill: true });
  assert.ok(kinds(c2, 'skillSkipped').some(x => x.reason === 'no-hazard'));
  assert.ok(kinds(c2, 'allied').some(x => x.what === 'skill' && x.ok));
});

test('E05B-F5 mine: telegraph at a fixed point when the squad comes within dist; after warn its event fires there (squad that stays is hit, one that left is not)', () => {
  const go = move => {
    const bt = battle({ stage: { speed: 2, props: [{ z: 8, x: 0, def: 'bprop:mine' }] } });
    let trig = null, tele = null;
    const cues = run(bt, 300, () => (trig && move ? { tx: 4.4 } : {}), () => { const p = bt.state().field.props[0]; if (!trig && p?.trig) { trig = { ...p.trig }; tele = bt.view().telegraphs.find(t => t.source === 'hazard'); } });
    return { cues, trig, tele, bt };
  };
  const stay = go(false), away = go(true);
  assert.ok(stay.trig && stay.tele);
  assert.equal(stay.tele.kind, 'trigger'); assert.equal(stay.tele.shape, 'circle'); assert.equal(stay.tele.radius, 2);
  assert.equal(stay.tele.x, stay.trig.x); assert.equal(stay.tele.z, stay.trig.z);
  assert.ok(near(stay.trig.at - (stay.tele.at), 0));
  const ev = kinds(stay.cues, 'event').find(e => e.what === 'trigger');
  assert.ok(ev && ev.x === stay.trig.x && ev.z === stay.trig.z);
  assert.ok(kinds(stay.cues, 'loss').some(c => c.cause === 'mine'));
  assert.ok(!kinds(away.cues, 'loss').some(c => c.cause === 'mine'));
  assert.equal(stay.bt.state().field.props.length, 0, 'a fired mine is removed (no kill)');
});

test('E05B-F6 saw (sway, persistent contact every 1 s, not hittable) and boulder (rolls, consumed on contact)', () => {
  const bt = battle({ stage: { speed: 0, props: [{ z: 0.4, x: 0, def: 'bprop:saw' }, { z: 12, x: 3, def: 'bprop:boulder' }] } });
  const xs = [];
  const cues = run(bt, 240, undefined, () => { const p = bt.state().field.props.find(q => q.def === 'bprop:saw'); xs.push(p.x); });
  assert.ok(Math.max(...xs) > 1.9 && Math.min(...xs) < -1.9, 'sways by amp');
  const sawLoss = kinds(cues, 'loss').filter(c => c.role === 'hazard:saw');
  assert.ok(sawLoss.length >= 2, 'persistent contact bites again');
  const e = bt.state().field.props.find(q => q.def === 'bprop:saw');
  assert.equal(ent(bt, e.l2).hittable, false);
  const bo = bt.state().field.props.find(q => q.def === 'bprop:boulder');
  assert.ok(!bo || near(bo.z, 12 - 3 * 240 * DT, 1e-6), 'rolls at its speed');
});

test('E05B-F7 crate and cage: destroyed by allied fire -> troops through the gain path / a special through the acquisition rules', () => {
  const bt = battle({ squad: 'bsquad:main', stage: { speed: 0, props: [{ z: 6, x: 0, def: 'bprop:crate' }, { z: 7, x: 0, def: 'bprop:cage' }] } });
  const n0 = bt.state().squad.n;
  const cues = run(bt, 200);
  assert.deepEqual(kinds(cues, 'reward').map(c => c.what).sort(), ['special', 'troops']);
  assert.equal(bt.state().squad.n, n0 + 4);
  assert.ok(bt.state().squad.sp.some(s => s.kind === 'bspecial:medic'));
});

test('E05B-F8 floor zone: inside the rectangle the zone bites every `every` s (L2 ability, cause fire); outside nothing', () => {
  const zone = x0 => ({ zones: [{ z0: -1, z1: 6, x0, x1: x0 + 2, def: 'bzone:fire' }] });
  const inside = battle({ stage: { speed: 0, ...zone(-1) } }), outside = battle({ stage: { speed: 0, ...zone(2) } });
  const a = kinds(run(inside, 120), 'loss').filter(c => c.cause === 'fire'), b = kinds(run(outside, 120), 'loss').filter(c => c.cause === 'fire');
  assert.ok(a.length >= 3 && a.length <= 5, String(a.length));
  assert.equal(b.length, 0);
  assert.equal(ent(inside, inside.state().field.zones[0].l2).hittable, false);
});

test('E05B-F9 divider: crossing is blocked; field.cross allows that many crossings per divider (ladder); pads scale forward speed; wind pushes', () => {
  const go = (o, mod, input = { tx: 3 }) => {
    const bt = battle({ stage: { speed: 2, ...o } });
    if (mod) assert.ok(bt.command({ kind: 'setMods', add: [{ mod, src: 'relic:1' }] }).ok);
    const cues = run(bt, 120, input);
    return { bt, cues };
  };
  const wall = { walls: [{ z0: -1, z1: 50, x: 1 }] };
  const blocked = go(wall), ladder = go(wall, 'bmod:xcross');
  assert.ok(blocked.bt.state().squad.x < 1 && kinds(blocked.cues, 'blocked').length >= 1);
  assert.ok(ladder.bt.state().squad.x > 1 && kinds(ladder.cues, 'cross').length === 1);
  const back = go(wall, 'bmod:xcross', i => ({ tx: i < 60 ? 3 : -3 }));
  assert.ok(back.bt.state().squad.x > 1, 'one crossing only: the way back is blocked');
  const pad = go({ pads: [{ z0: -1, z1: 100, mul: 2 }] }, null, {}), none = go({}, null, {});
  assert.ok(near(pad.bt.state().squad.z, 2 * none.bt.state().squad.z, 1e-6));
  const wind = go({ winds: [{ z0: -1, z1: 100, vx: 1 }] }, null, {});
  assert.ok(wind.bt.state().squad.x > 1.5, 'wind pushes the squad');
});

test('E05B-F10 restore mid-telegraph (mine) and mid-leap continues identically; bad BF state is rejected', () => {
  const bt = battle({ stage: { speed: 2, props: [{ z: 8, x: 0, def: 'bprop:mine' }], foes: [{ z: 14, x: 0, def: 'bfoe:leaper' }], zones: [{ z0: 3, z1: 9, x0: -1, x1: 1, def: 'bzone:fire' }] } });
  run(bt, 40);
  for (let i = 0; i < 200 && !bt.state().field.props[0]?.trig; i++) bt.step();
  assert.ok(bt.state().field.props[0].trig);
  const cp = bt.checkpoint(), r = restore(structuredClone(cp));
  for (let i = 0; i < 120; i++) { bt.step(); r.step(); }
  assert.equal(r.digest(), bt.digest());
  for (const f of [c => { c.field.props[0].trig = { at: 'x' }; }, c => { c.field.zoneNext = 9; }, c => { c.field.t0 = c.clock.t + 1; }, c => { c.field.cross = { 0: -1 }; }]) {
    const bad = structuredClone(cp); f(bad); assert.throws(() => restore(bad));
  }
});
