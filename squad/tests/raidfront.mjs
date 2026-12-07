import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../assets/core.js';

/* D8 candidate: the old raid table/test remains the legacy control. */
test('D8: stationary squad, timed enemies advance on a fixed world, no travelling gates', () => {
  const s = C.newRaid({ k: 1, c: 1, n: 100, gun: 1, fixedFront: true });
  const front = s.raid.front;
  assert.ok(front && front.pending.length > 0);
  assert.equal(s.rows.length, 0);
  assert.equal(s.squad.z, 0);
  assert.equal(s.squad.vz, 0);
  const next = front.pending[0];
  while (s.t < next.at + C.DT) C.step(s, { tx: 3 });
  const foe = s.foes.find((f) => f.id === next.foe.id);
  assert.ok(foe && foe.alive);
  const z = foe.z;
  C.step(s, { tx: 3 });
  assert.ok(foe.z < z);
  assert.equal(s.squad.z, 0);
  assert.equal(s.squad.vz, 0);
  assert.ok(s.squad.x > 0);
  assert.ok(C.progress(s) > 0);
  assert.equal(front.lineZ, C.RAID_FRONT.lineZ);
});

test('D8: line breach outside the squad still consumes the existing barricade before troops', () => {
  const s = C.newRaid({ k: 1, c: 1, n: 10, gun: 1, armor: 0, units: [{ cls: 'engineer', grade: 1 }], fixedFront: true });
  const f = { ...s.raid.front.pending[0].foe, x: 4.6, z: C.RAID_FRONT.lineZ, hp: 1, max: 1, spd: 1 };
  s.foes = [f];
  const wall = s.raid.wall;
  C.step(s, { tx: -4 });
  assert.equal(f.alive, false);
  assert.ok(s.raid.wall < wall);
  assert.equal(s.squad.n, 10);
  assert.ok(s.ev.some((e) => e.t === 'rwall'));
});

test('D8: boss enters and approaches the same fixed line; old raid and repair remain unchanged', () => {
  const opt = { k: 1, c: 1, n: 100, gun: 1 };
  const s = C.newRaid({ ...opt, fixedFront: true });
  s.raid.front.pending = [];
  s.t = s.raid.front.bossAt;
  C.step(s, { tx: 0 });
  assert.equal(s.phase, 'arena');
  assert.ok(s.boss && s.boss.z > 0);
  const z = s.boss.z;
  C.step(s, { tx: 0 });
  assert.ok(s.boss.z < z);
  assert.equal(s.squad.z, 0);
  assert.equal(s.squad.vz, 0);
  for (const old of [C.newRaid(opt), C.newRaid({ ...opt, fix: true, fixedFront: true })]) {
    assert.equal(old.raid.front, undefined);
    C.step(old, { tx: 0 });
    assert.ok(old.squad.z > 0);
  }
});

test('D8: candidate snapshot and seed are deterministic; malformed front is rejected', () => {
  const opt = { k: 3, c: 1, n: 30, gun: 3, fixedFront: true };
  const a = C.newRaid(opt), b = C.newRaid(opt);
  for (let i = 0; i < 180; i++) { C.step(a, { tx: -2 }); C.step(b, { tx: -2 }); }
  assert.equal(C.stateHash(a), C.stateHash(b));
  const restored = C.restore(C.snapshot(a));
  assert.ok(restored);
  assert.equal(C.stateHash(restored), C.stateHash(a));
  for (let i = 0; i < 180; i++) { C.step(a, { tx: 2 }); C.step(restored, { tx: 2 }); }
  assert.equal(C.stateHash(restored), C.stateHash(a));
  const bad = C.snapshot(a); bad.raid.front.lineZ = 50;
  assert.equal(C.restore(bad), null);
});

test('D8: stationary enemy budget does not grow when the player upgrades', () => {
  const opt = { k: 5, c: 1, n: 10, gun: 1, fixedFront: true };
  const a = C.newRaid(opt), b = C.newRaid({ ...opt, n: 100, gun: 10 });
  assert.deepEqual(a.raid.front.pending, b.raid.front.pending);
  assert.equal(a.bossHp, b.bossHp);
});
