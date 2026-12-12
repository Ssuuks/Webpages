// CD-E05-B tests: rule types found missing by the E03 feature-mapping check (no new engine concept, typed data only):
// shutter cycle (F04-17), lucky box groups with blank / empty boxes (F04-13), thief drain of add gates (F05-10), boss
// stagger on accumulated damage (F05-18), summon line with gaps (F05-22). Fixture values only (not balance).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CatalogError } from '../../assets/catalog/compile.js';
import { contentOf } from './content.mjs';
import { battle, restore, kinds, run, ent, near, foeRec } from './helpers.mjs';

test('E05B-G1 shutter: open the first 1.2 s of every 3 s (not hittable, no contact), closed otherwise; same clock after restore', () => {
  const bt = battle({ squad: 'bsquad:main', stage: { speed: 0, props: [{ z: 9, x: 0, def: 'bprop:shutter' }] } });
  const seen = [];
  run(bt, 400, undefined, cs => { const p = bt.state().field.props[0]; if (p) seen.push({ t: bt.state().clock.t, h: ent(bt, p.l2).hittable }); });
  for (const s of seen) assert.equal(s.h, (s.t % 3) >= 1.2 - 1e-6, 't ' + s.t);
  // Contact only while closed: a shutter on top of a still squad bites while closed and not while open.
  const sq = battle({ squad: 'bsquad:still', stage: { speed: 0, props: [{ z: 0, x: 0, def: 'bprop:shutter' }] } });
  const bites = []; run(sq, 100, undefined, cs => { for (const c of kinds(cs, 'loss')) bites.push(sq.state().clock.t); });
  assert.ok(bites.length === 1 && bites[0] >= 1.2 - 1e-6, String(bites));
  // Restore in the open phase continues with the same clock.
  const a = battle({ squad: 'bsquad:main', stage: { speed: 0, props: [{ z: 9, x: 0, def: 'bprop:shutter' }] } });
  run(a, 30); const b = restore(a.checkpoint());
  run(a, 200); run(b, 200);
  assert.equal(a.digest(), b.digest());
  // Admission: open < period.
  assert.rejects(() => contentOf({ battle: [{ namespace: 'bprop', id: 'bprop:badshut', source: 't', data: { label: 'x', defense: 'building', hp: 1, halfX: 1, halfZ: 0.3, attack: 1, cycle: { period: 2, open: 2 } } }] }), CatalogError);
});

test('E05B-G2 lucky boxes: opening one box of a group removes the others (no reward), dormant members never spawn; blank costs soldiers, empty gives nothing', () => {
  // Two boxes in the window (both may fall in one tick: the first kill event opens the group, the other gives nothing)
  // and a third far ahead (dormant: window ahead 20).
  const props = [{ z: 6, x: -1, def: 'bprop:crate', group: 'g1' }, { z: 6.2, x: 1, def: 'bprop:blank', group: 'g1' }, { z: 30, x: 0, def: 'bprop:empty', group: 'g1' }];
  const bt = battle({ squad: 'bsquad:main', stage: { speed: 0, props, ahead: 20 } });
  const n0 = bt.state().squad.n, cues = run(bt, 200);
  const rw = kinds(cues, 'reward'), op = kinds(cues, 'groupOpened');
  assert.equal(rw.length, 1);
  assert.equal(op.length, 1); assert.equal(op[0].removed, 1);
  assert.equal(bt.state().field.props.length, 0);
  assert.deepEqual(bt.state().field.opened, ['g1']);
  assert.equal(bt.state().squad.n, n0 + (rw[0].what === 'troops' ? 4 : -3));
  // The dormant third box (z 30, far outside the window) never spawns once the group is open.
  const far = battle({ squad: 'bsquad:main', stage: { speed: 2, props, ahead: 20 } });
  const fc = run(far, 900);
  assert.equal(kinds(fc, 'reward').length, 1);
  assert.equal(far.state().field.props.filter(p => p.def === 'bprop:empty').length, 0);
  // Blank alone: n - 3 through gate arithmetic (no recovery pool); empty alone: unchanged.
  const bl = battle({ squad: 'bsquad:main', stage: { speed: 0, props: [{ z: 6, x: 0, def: 'bprop:blank' }] } });
  const nb = bl.state().squad.n; run(bl, 200);
  assert.equal(bl.state().squad.n, nb - 3);
  const em = battle({ squad: 'bsquad:main', stage: { speed: 0, props: [{ z: 6, x: 0, def: 'bprop:empty' }] } });
  const ne = em.state().squad.n; const ec = run(em, 200);
  assert.equal(em.state().squad.n, ne); assert.equal(kinds(ec, 'reward')[0].what, 'none');
  // Bad group ids are refused at admission.
  assert.throws(() => battle({ stage: { speed: 0, props: [{ z: 6, x: 0, def: 'bprop:crate', group: '' }] } }));
});

test('E05B-G3 thief: the nearest add cell of an uncrossed row within reach loses frac x |value| per second (below 0 allowed); crossing applies floor(value - drained)', () => {
  const rows = [{ z: 8, cells: [{ op: 'add', value: 4, x0: -5, x1: 0 }, { op: 'add', value: 10, x0: 0.01, x1: 5 }] }];
  const mk = foes => battle({ squad: 'bsquad:still', stage: { speed: 0, rows, foes } });
  const bt = mk([{ z: 9, x: -2, def: 'bfoe:thief' }]);
  run(bt, 120); // 2 s: the left cell (nearest) loses 0.5 x 4 x 2 = 4
  const dr = bt.state().field.drain;
  assert.deepEqual(Object.keys(dr), ['0:0']);
  assert.ok(near(dr['0:0'], 4, 1e-6), String(dr['0:0']));
  assert.equal(bt.view().drain['0:0'], dr['0:0']);
  run(bt, 60); // 3 s: 6 drained -> value -2
  const cp = bt.checkpoint(), b2 = restore(cp);
  assert.equal(b2.digest(), bt.digest());
  // A thief beyond reach drains nothing; then the squad crosses: left cell value floor(4 - 6) = -2.
  const none = mk([{ z: 20, x: -2, def: 'bfoe:thief' }]); run(none, 120);
  assert.deepEqual(none.state().field.drain, {});
  const crossing = battle({ squad: 'bsquad:main', stage: { speed: 2.5, rows: [{ z: 8, cells: [{ op: 'add', value: 4, x0: -5, x1: 5 }] }], foes: [{ z: 9, x: 0, def: 'bfoe:thief' }] } });
  let gc = [], nBefore = null;
  for (let i = 0; i < 240 && !gc.length; i++) {
    const n = crossing.state().squad.n, dr = crossing.state().field.drain['0:0'] ?? 0;
    crossing.step();
    gc = kinds(crossing.cues(), 'gate');
    // R3 crossing reads the drain accumulated up to the previous tick (R4 drains after it).
    if (gc.length) { nBefore = n; assert.equal(gc[0].value, Math.floor(4 - dr + 1e-9)); }
  }
  assert.equal(gc.length, 1);
  assert.ok(gc[0].value < 4, 'the crossing uses the drained value ' + gc[0].value);
  assert.equal(gc[0].n, nBefore + gc[0].value);
  assert.equal(crossing.state().field.drain['0:0'], undefined, 'crossed rows forget their drain');
});

test('E05B-G4 boss stagger: damage outside a stagger accumulates; at the threshold patterns stop for `time`, pending telegraphs end, the boss is pushed', () => {
  const bt = battle({ mode: { win: 'boss' } });
  bt.command({ kind: 'grantTroops', n: 150 });
  assert.ok(bt.command({ kind: 'enterArena', boss: 'bboss:brute', x: 0, dz: 10 }).ok);
  const z0 = ent(bt, bt.state().foes.boss.l2).z;
  let st = null, during = [];
  run(bt, 600, undefined, cs => {
    const s = kinds(cs, 'bossStagger')[0];
    if (s && !st) st = { ...s, t: bt.state().clock.t, z: ent(bt, bt.state().foes.boss.l2).z };
    const b = bt.state().foes.boss;
    if (st && bt.state().clock.t < st.until - 1e-9) during.push(b.tele.length);
  });
  assert.ok(st, 'staggered');
  assert.ok(near(st.until - st.t, 2, 1e-6));
  assert.ok(near(st.z - z0, 1.5, 1e-6), 'pushed away from the squad');
  assert.ok(during.length > 0 && during.every(n => n === 0), 'no telegraph while staggered');
  assert.ok(bt.state().foes.boss.acc < 300);
  assert.equal(bt.view().boss.phase, 0);
  // Restore inside a stagger continues identically.
  const a = battle({ mode: { win: 'boss' } }); a.command({ kind: 'grantTroops', n: 150 }); a.command({ kind: 'enterArena', boss: 'bboss:brute', x: 0, dz: 10 });
  let cpAt = null;
  for (let i = 0; i < 600 && !cpAt; i++) { a.step(); if (kinds(a.cues(), 'bossStagger').length) cpAt = a.checkpoint(); }
  assert.ok(cpAt); const b = restore(cpAt);
  const ta = run(a, 120).map(c => c.kind).join(), tb = run(b, 120).map(c => c.kind).join();
  assert.equal(ta, tb); assert.equal(a.digest(), b.digest());
});

test('E05B-G5 summon line: rows `dz` apart, each with `gaps` empty slots drawn from the ai stream (same seed = same gaps); admission', async () => {
  const lines = seed => {
    const bt = battle({ mode: { win: 'boss' }, seed }); bt.command({ kind: 'grantTroops', n: 90 });
    bt.command({ kind: 'enterArena', boss: 'bboss:liner2', x: 0, dz: 12 });
    const before = new Set(bt.state().foes.active.map(f => f.id));
    const ev = kinds(run(bt, 160), 'event').filter(e => e.what === 'spawn');
    const born = bt.state().foes.active.filter(f => !before.has(f.id)).map(f => ent(bt, f.l2)).filter(Boolean);
    return { ev, xs: born.map(e => Math.round(e.x * 1000) / 1000 + '@' + Math.round(e.z * 10) / 10) };
  };
  const a = lines(7), b = lines(7);
  assert.equal(a.ev[0].n, 8, 'two rows of 5 with one gap each');
  assert.deepEqual(a.xs, b.xs);
  const zs = new Set(a.xs.slice(0, 8).map(s => s.split('@')[1]));
  assert.equal(zs.size, 2);
  const bad = (line, extra = {}) => contentOf({ battle: [{ namespace: 'bboss', id: 'bboss:bl', source: 't', data: { label: 'bl', defense: 'large', hp: 9, halfX: 1, depth: 0.6, attack: 1,
    slots: [{ ability: 'l2ability:rt-slam', role: 'c', auto: false }], phases: [], patterns: [{ role: 'c', every: 2, warn: 0.5, kind: 'summon', foe: 'bfoe:walker', count: 3, line, ...extra }] } }] });
  await assert.rejects(() => bad({ gaps: 3 }), CatalogError);
  await assert.rejects(() => contentOf({ battle: [{ namespace: 'bboss', id: 'bboss:bl2', source: 't', data: { label: 'bl2', defense: 'large', hp: 9, halfX: 1, depth: 0.6, attack: 1,
    slots: [{ ability: 'l2ability:rt-slam', role: 'c', auto: false }], phases: [], patterns: [{ role: 'c', every: 2, warn: 0.5, line: { gaps: 0 } }] } }] }), CatalogError);
  await bad({ gaps: 2, rows: 3 });
});

test('E05B-G6 FOE-BOARD §5 officer: nearby-foe buff from existing L2 parts (friendly source pulse + refreshed stat status), released after leaving', () => {
  // Officer at z 40 (speed 0). Walker A starts beside it and walks away; walker B starts 10 m to the side (out of range).
  const bt = battle({ stage: { foes: [{ z: 40, x: 0, def: 'bfoe:officer' }, { z: 40, x: 1, def: 'bfoe:walker' }, { z: 40, x: 10, def: 'bfoe:walker' }] } });
  const [a, b] = foeRec(bt, 'bfoe:walker').sort((p, q) => p.x - q.x);
  const rallied = id => ent(bt, id).statuses.some(s => s.effect === 'l2effect:bc-rallied');
  const log = [];
  run(bt, 300, undefined, () => { const ea = ent(bt, a.l2), eb = ent(bt, b.l2); if (ea && eb) log.push({ t: bt.state().clock.t, za: ea.z, zb: eb.z, ra: rallied(a.l2), rb: rallied(b.l2) }); });
  assert.ok(log.some(r => r.ra), 'the walker beside the officer is buffed');
  assert.ok(log.every(r => !r.rb), 'the walker out of range is never buffed');
  // While buffed, A walks 1.5x faster than B (same base speed); once it is 4 m+ away the refresh stops and the status ends.
  const on = log.findIndex(r => r.ra), off = log.findIndex((r, i) => i > on && !r.ra);
  assert.ok(off > on, 'buff released after leaving the radius');
  assert.ok(40 - log[off].za >= 4 - 1e-6, 'released only after leaving the 4 m radius');
  const i = on + 5, da = log[i - 1].za - log[i].za, db = log[i - 1].zb - log[i].zb;
  assert.ok(log[i].ra && db > 0 && near(da, 1.5 * db, 1e-9), `buffed step ${da} vs ${db}`);
  const j = off + 5; assert.ok(near(log[j - 1].za - log[j].za, log[j - 1].zb - log[j].zb, 1e-9), 'same speed after release');
  // Determinism: a restore mid-buff continues identically.
  const c = battle({ stage: { foes: [{ z: 40, x: 0, def: 'bfoe:officer' }, { z: 40, x: 1, def: 'bfoe:walker' }] } });
  run(c, 30); const d = restore(c.checkpoint()); run(c, 200); run(d, 200);
  assert.equal(c.digest(), d.digest());
});

test('E05B-G7 officer target labels and source-type group: two officers do not multiply and props are excluded', () => {
  const bt = battle({ stage: { speed: 0, foes: [{ z: 40, x: -1, def: 'bfoe:officer' }, { z: 40, x: 1, def: 'bfoe:officer' }, { z: 40, x: 0, def: 'bfoe:walker' }], props: [{ z: 40, x: 0, def: 'bprop:crate' }] } });
  run(bt, 30);
  const w = ent(bt, foeRec(bt, 'bfoe:walker')[0].l2), prop = ent(bt, bt.state().field.props[0].l2);
  assert.ok(near(w.moveSpeed, 3));
  assert.ok(w.statuses.some(s => s.effect === 'l2effect:bc-rallied'));
  assert.ok(!prop.statuses.some(s => s.effect === 'l2effect:bc-rallied'));
  assert.equal(restore(bt.checkpoint()).digest(), bt.digest());
});
