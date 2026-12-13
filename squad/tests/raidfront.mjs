import test from 'node:test';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as C from './archived-pre-e07/core.js';
import { RAID_TABLE } from '../assets/raidtable.js';
import { raidSeedChunks, raidRuns, measure, FRONT_VERIFY_SEED, FRONT_VERIFY_N, frontSummary, frontVerificationTable, frontVerificationReports, frontReport, FRONT_EXPLORE_SEED } from '../tools/raidtable.mjs';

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

test('D8: candidate tuning is separate from legacy and preserves lamp/flare and wave schedule', () => {
  const opts = { k: 1, c: 1, n: 10, gun: 1, fixedFront: true };
  const before = C.newRaid({ ...opts, fixedFront: false });
  const normal = C.newRaid(opts), reduced = C.newRaid({ ...opts, lamp: 3, flare: true });
  assert.deepEqual(C.raidFrontTuning(1, 1), { wave: 1.23, boss: 1.1 });
  assert.deepEqual(C.raidFrontTuning(1, 5), { wave: 1.33, boss: 1 });
  assert.deepEqual(C.raidFrontTuning(2, 7), { wave: 1.19, boss: 1 });
  assert.ok(reduced.bossHp < normal.bossHp);
  assert.ok(reduced.raid.front.pending.reduce((a,p)=>a+p.foe.hp,0) < normal.raid.front.pending.reduce((a,p)=>a+p.foe.hp,0));
  assert.deepEqual(reduced.raid.front.pending.map(p=>p.at), normal.raid.front.pending.map(p=>p.at));
  const override = { ...RAID_TABLE, rows: { ...RAID_TABLE.rows, 1: { ...RAID_TABLE.rows[1], 1: { ...RAID_TABLE.rows[1][1], front: { wave: 2, boss: 2 } } } } };
  try {
    C.useRaid(override);
    assert.deepEqual(C.snapshot(C.newRaid({ ...opts, fixedFront: false })), C.snapshot(before));
    const harder = C.newRaid(opts);
    assert.ok(harder.bossHp > normal.bossHp);
    assert.ok(harder.raid.front.pending.reduce((a,p)=>a+p.foe.hp,0) > normal.raid.front.pending.reduce((a,p)=>a+p.foe.hp,0));
  } finally { C.useRaid(RAID_TABLE); }
});
test('D8: parallel verification partitions exactly 400 independent seeds, no empty or duplicate jobs', async () => {
  assert.equal(FRONT_VERIFY_N, 400);
  assert.equal(FRONT_VERIFY_SEED, 777777);
  for (const W of [1,3,4,7,401]) {
    const parts = raidSeedChunks(FRONT_VERIFY_SEED, FRONT_VERIFY_N, W);
    assert.ok(parts.every(p=>p.count>0));
    assert.deepEqual(parts.flatMap(p=>Array.from({length:p.count},(_,i)=>p.seed0+i)), Array.from({length:400},(_,i)=>777777+i));
  }
  const pool = { run: async job=>raidRuns(...job.args) };
  const serial = raidRuns(RAID_TABLE,1,1,FRONT_VERIFY_SEED,3,'sloppy0.1',true,true);
  const parallel = await measure(pool,2,RAID_TABLE,1,1,3,FRONT_VERIFY_SEED,true,true);
  assert.deepEqual(parallel.raw,serial.raw);
  assert.deepEqual(parallel.t,serial.t);
  assert.equal(parallel.won,serial.won);
  assert.equal(frontSummary({n:400,won:280,win:.7,t:[30],bossT:[1],arr:[],left:[]}).inBand,true);
  assert.equal(frontSummary({n:400,won:340,win:.85,t:[45],bossT:[1],arr:[],left:[]}).inBand,true);
  assert.equal(frontSummary({n:400,won:341,win:.8525,t:[45],bossT:[1],arr:[],left:[]}).inBand,false);
  assert.equal(frontSummary({n:400,won:320,win:.8,t:[45.01],bossT:[1],arr:[],left:[]}).inBand,false);
});

test('D8: offline candidates require complete, in-band exploration and never mutate the legacy table', () => {
  const row = { c: 1, k: 1, kind: 'exploratory', seed0: FRONT_EXPLORE_SEED, n: 20,
    candidate: { wave: 1.2, boss: 1.1, n: 20, won: 16, win: .8, medianSeconds: 39 } };
  const report = { kind: 'exploratory', seed0: FRONT_EXPLORE_SEED, n: 20, rows: [row] };
  const cells = [{ c: 1, k: 1 }];
  const before = JSON.stringify(RAID_TABLE);
  const table = frontVerificationTable(report, cells);
  assert.deepEqual(table.rows[1][1].front, { wave: 1.2, boss: 1.1 });
  assert.equal(JSON.stringify(RAID_TABLE), before);
  assert.equal(table.rows[1][2], RAID_TABLE.rows[1][2]);
  assert.throws(() => frontVerificationTable(report, [...cells, { c: 1, k: 2 }]), /missing/);
  assert.throws(() => frontVerificationTable({ ...report, rows: [row,row] }, cells), /duplicate/);
  assert.throws(() => frontVerificationTable({ ...report, seed0: FRONT_VERIFY_SEED }, cells), /invalid/);
  const replay = { ...report, seed0: 889100, rows: [{ ...row, seed0: 889100 }] };
  assert.deepEqual(frontVerificationTable(replay, cells).rows[1][1].front, { wave: 1.2, boss: 1.1 });
  const overlap = { ...report, seed0: FRONT_VERIFY_SEED - 1, rows: [{ ...row, seed0: FRONT_VERIFY_SEED - 1 }] };
  assert.throws(() => frontVerificationTable(overlap, cells), /invalid/);
  assert.throws(() => frontVerificationTable({ ...report, rows: [{ ...row, seed0: 889100 }] }, cells), /invalid/);
  assert.throws(() => frontVerificationTable({ ...report, rows: [{...row, candidate: {...row.candidate, won: 19, win: .95, inBand: true}}] }, cells), /outside target/);
  assert.throws(() => frontVerificationTable({ ...report, rows: [{...row, candidate: {...row.candidate, medianSeconds: 46}}] }, cells), /outside target/);
});


test('D8: explicit exploration correction can use a different sample without changing legacy', () => {
  const make = (n, seed0, wave, k) => ({kind:'exploratory',n,seed0,rows:[{c:1,k,kind:'exploratory',n,seed0,candidate:{wave,boss:1,n,won:n*.75,win:.75,medianSeconds:40}}]});
  const first = make(24,889100,1.2,1), second = make(200,889000,1.3,1), other = make(24,889100,2,2);
  const cells = [{c:1,k:1},{c:1,k:2}], before = JSON.stringify(RAID_TABLE);
  const table = frontVerificationReports([first,other,second],cells);
  assert.deepEqual(table.rows[1][1].front,{wave:1.3,boss:1});
  assert.deepEqual(table.rows[1][2].front,{wave:2,boss:1});
  assert.equal(JSON.stringify(RAID_TABLE),before);
  assert.throws(()=>frontVerificationReports([first,second],cells),/missing/);
  assert.throws(()=>frontVerificationReports([first,other,make(200,777777,1.3,1)],cells),/invalid/);
});
test('D8: checkpoint cannot claim completion before legacy and fixed results exist', () => {
  const cells = [{c:1,k:1},{c:1,k:2}];
  const legacy = {c:1,k:1,fixedFront:false}, fixed = {c:1,k:1,fixedFront:true,inBand:true};
  const partial = frontReport([legacy,fixed],cells,400,false);
  assert.equal(partial.completedCells,1);
  assert.equal(partial.complete,false);
  assert.equal(partial.allSelectedPass,false);
  const both = frontReport([legacy,fixed,{...legacy,k:2},{...fixed,k:2}],cells,400,false);
  assert.equal(both.complete,true);
  assert.equal(both.allSelectedPass,true);
  assert.equal(both.full,false);
  assert.equal(frontReport([legacy,fixed,{...legacy,k:2},{...fixed,k:2,inBand:false}],cells,400,false).allSelectedPass,false);
});

// Independent Test B values are preserved verbatim as an offline evidence fixture.
test('D8: all 36 default runtime rows equal independent candidates; legacy and repair are separate', () => {
  const expected = JSON.parse(fs.readFileSync(new URL('../tools/raidfront-verified-36.json', import.meta.url), 'utf8'));
  assert.equal(Object.keys(expected).length, 36);
  const base = JSON.stringify(RAID_TABLE);
  C.useRaid(RAID_TABLE);
  try {
    for (let c = 1; c <= 3; c++) for (let k = 1; k <= 12; k++) {
      const key = c + ':' + k, [wave,boss] = expected[key];
      assert.ok(Number.isFinite(wave) && wave > 0 && Number.isFinite(boss) && boss > 0, key);
      assert.deepEqual(C.raidFrontTuning(c,k), {wave,boss}, key);
      const row = RAID_TABLE.rows[c][k];
      assert.equal(row.front, undefined, key);
      const opts = {c,k,n:row.n,gun:row.gun,armor:row.armor,units:row.units,lead:{id:'mungchi'}};
      const fixed = C.newRaid({...opts,fixedFront:true});
      const legacy = C.snapshot(C.newRaid(opts));
      const repair = C.snapshot(C.newRaid({...opts,fix:true,fixedFront:true}));
      assert.ok(fixed.raid.front && fixed.raid.front.pending.length, key);
      assert.equal(fixed.squad.z,0,key);
      assert.equal(fixed.squad.vz,0,key);
      assert.equal(legacy.raid.front,undefined,key);
      assert.equal(repair.raid.front,undefined,key);
      const override = {...RAID_TABLE,rows:{...RAID_TABLE.rows,[c]:{...RAID_TABLE.rows[c],[k]:{...row,front:{wave,boss}}}}};
      C.useRaid(override);
      assert.deepEqual(C.snapshot(C.newRaid({...opts,fixedFront:true})),C.snapshot(fixed),key);
      assert.deepEqual(C.snapshot(C.newRaid(opts)),legacy,key);
      assert.deepEqual(C.snapshot(C.newRaid({...opts,fix:true,fixedFront:true})),repair,key);
      C.useRaid(RAID_TABLE);
    }
    assert.equal(JSON.stringify(RAID_TABLE),base);
    // Beyond the verified 1–3 cycle range, retain the previous fallback.
    assert.deepEqual(C.raidFrontTuning(4,1),{wave:1,boss:1});
  } finally { C.useRaid(RAID_TABLE); }
});
