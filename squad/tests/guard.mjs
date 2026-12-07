/* node --test squad/tests/guard.mjs — 밤 행렬 · 수비대 · 직접 방어전(PLAN.md 단계 5, STORY.md 7.1~7.3 · 7.6~7.7)
   방어전이 같은 입력에 같은 결과 · 캠페인 · 원정 해시 그대로 · 수비대가 줄지 않는다(부상은 상태) · 1회차에서 행렬 12번을 직접 막으며 갈 수 있다 */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../assets/core.js';
import * as S from '../assets/store.js';
import * as G from '../assets/guard.js';
import { townPopInfo, BUILDINGS } from '../assets/town.js';
import { SCENES, RAID_LINES, WHO } from '../assets/story.js';
import { RAID_TABLE } from '../assets/raidtable.js';
import { makeBot } from './bots.mjs';
import { play } from '../tools/benchlib.mjs';

/* 회차 1에서 레벨 1~L−1을 별 st로 깬 저장 */
function upTo(L, st = 2) {
  const d = S.defaults();
  d.maxL = L; d.cur = Math.min(60, L);
  for (let l = 1; l < L && l <= 60; l++) d.stars[l] = st;
  return d;
}
/* 방어전 한 판(봇) — { won, hash, n, s } */
function raidRun(opt, seed, bot = 'sloppy0.1') {
  const lv = C.buildRaid(opt.k, opt.c);
  const s = C.newRaid(opt);
  const r = play(lv, makeBot(bot, seed), {}, { state: s, max: Math.ceil((lv.arenaZ / lv.speed + 60) / C.DT) });
  return { won: !!r.won, hash: C.stateHash(s), n: s.squad.n, s };
}
const baseOpt = (c, k) => { const row = C.raidRow(c, k); return { k, c, n: row.n, gun: row.gun, armor: row.armor, units: row.units, lead: { id: 'mungchi' } }; };

/* ---------- 판(core.newRaid) ---------- */
test('방어전: 같은 입력(행렬 · 회차 · 수비대 · 봇 시드)이면 끝 상태 해시 · 결과가 같다', () => {
  for (const [c, k] of [[1, 1], [1, 6], [1, 12], [2, 9], [3, 4]]) {
    const a = raidRun(baseOpt(c, k), 11), b = raidRun(baseOpt(c, k), 11);
    assert.equal(a.hash, b.hash, `c${c} k${k}`);
    assert.equal(a.won, b.won);
    assert.equal(a.n, b.n);
    // 판 모양도 같은 (k, c)면 늘 같다
    assert.deepEqual(JSON.parse(JSON.stringify(C.buildRaid(k, c))), JSON.parse(JSON.stringify(C.buildRaid(k, c))));
  }
});

test('방어전 판: mode raid · 시작 병력 = 수비대 − 다친 수 · 총 = 화력 · 병과 조 = 특수병 · 대장 Lv3 고정 · 우두머리는 그 지역 정예', () => {
  const s = C.newRaid({ k: 7, c: 1, n: 33, gun: 4, armor: 3, units: [{ cls: 'sniper', grade: 2 }, { cls: 'heavy', grade: 1 }, { cls: 'engineer', grade: 1 }], lead: { id: 'bori' } });
  assert.equal(s.mode, 'raid');
  assert.deepEqual({ k: s.raid.k, c: s.raid.c, armor: s.raid.armor }, { k: 7, c: 1, armor: 3 });
  assert.equal(s.squad.n, 33);
  assert.equal(s.fireLv, 4);
  assert.equal(s.hero.id, 'bori');
  assert.equal(s.hero.lv, C.RAID.heroLv);
  assert.deepEqual(s.squad.sp.map((m) => m.k).sort(), ['rocket', 'sniper']);
  assert.ok(s.raid.wall >= 2, '공병조 바리케이드');
  assert.equal(C.raidLook(7), 35, '행렬 7(L35)은 공장 지대 앞 정예(L35) 그림');
  assert.equal(C.raidLook(12), 60, '대왕 행렬 = 곰곰이(L60)');
  for (let k = 1; k <= 12; k++) {
    const lv = C.buildRaid(k, 1);
    assert.equal(lv.L, C.raidLook(k));
    assert.ok(lv.raid && lv.raid.k === k && lv.raid.c === 1);
    const run = lv.arenaZ / lv.speed;
    assert.ok(run >= 20 && run <= 40, `행렬 ${k}: 길 ${run.toFixed(1)}초(우두머리전과 합쳐 30~45초)`);
  }
});

test('방어전: 잃는 병사는 공병조 바리케이드가 먼저 받고, 방탄이 줄인다(행렬 판에만)', () => {
  const s = C.newRaid({ k: 3, c: 1, n: 100, gun: 1, armor: 0, units: [{ cls: 'engineer', grade: 1 }] });
  const wall = s.raid.wall;
  assert.equal(wall, Math.max(2, Math.round(100 * C.RAID.wall)));
  const a = C.newRaid({ k: 3, c: 1, n: 100, gun: 1, armor: 10, units: [] });
  const b = C.newRaid({ k: 3, c: 1, n: 100, gun: 1, armor: 0, units: [] });
  // 같은 판 · 같은 봇: 방탄 10이 남는 병력이 많거나 같다(여러 시드 합)
  let na = 0, nb = 0;
  for (let i = 0; i < 6; i++) {
    const lv = C.buildRaid(3, 1);
    const sa = C.newRaid({ k: 3, c: 1, n: 100, gun: 1, armor: 10, units: [] }), sb = C.newRaid({ k: 3, c: 1, n: 100, gun: 1, armor: 0, units: [] });
    play(lv, makeBot('sloppy0.1', 40 + i), {}, { state: sa, max: 4000 });
    play(lv, makeBot('sloppy0.1', 40 + i), {}, { state: sb, max: 4000 });
    na += sa.squad.peak - sa.stats.lost; nb += sb.squad.peak - sb.stats.lost;
  }
  assert.ok(na >= nb, `방탄 ${na} ≥ 맨몸 ${nb}`);
  assert.ok(a.raid.armor === 10 && b.raid.armor === 0);
});

test('캠페인 · 원정 해시 그대로 — 단계 5 전 코드(HEAD)에서 잰 지문과 같다, 판에 raid · mode가 없다', () => {
  const out = [];
  for (const L of [5, 15, 30, 60]) {
    const lv = C.prepareLevel(L, 1);
    const s = C.newGame(lv, { start: 12, fire: 2, hero: { id: 'mungchi', lv: 3 } });
    assert.equal(s.raid, undefined);
    assert.equal(s.mode, undefined);
    const bot = makeBot('sloppy0.1', 7);
    let x = 0;
    while ((s.phase === 'run' || s.phase === 'arena') && s.tick < 6000) { C.step(s, bot(s)); if (s.tick % 300 === 0) x = C.hash(x, C.stateHash(s)); }
    out.push(C.hash(x, C.stateHash(s), s.phase, s.squad.n));
  }
  const e = C.newEndless({ seed: 1234, start: 20, fire: 1 });
  assert.equal(e.raid, undefined);
  const bot = makeBot('sloppy0.1', 3);
  let x = 0;
  while (e.phase !== 'lost' && e.tick < 4000) { const of = C.offerOf(e); if (of) C.pickCard(e, 0); else C.step(e, bot(e)); if (e.tick % 250 === 0) x = C.hash(x, C.stateHash(e)); }
  out.push(C.hash(x, C.stateHash(e)));
  assert.deepEqual(out, [764949668, 4063534984, 3435167301, 847815295, 3781383987]);
});

test('방어전 스냅숏: 이어 하면 같은 판이다 · 망가진 raid는 받지 않는다', () => {
  const opt = baseOpt(1, 5);
  const lv = C.buildRaid(5, 1);
  const s = C.newRaid(opt);
  const bot = makeBot('sloppy0.1', 5);
  for (let i = 0; i < 600; i++) C.step(s, bot(s));
  const t = C.restore(C.snapshot(s));
  assert.ok(t && t.mode === 'raid');
  assert.equal(C.stateHash(t), C.stateHash(s));
  const b1 = makeBot('sloppy0.1', 9), b2 = makeBot('sloppy0.1', 9);
  for (let i = 0; i < 400; i++) { C.step(s, b1(s)); C.step(t, b2(t)); }
  assert.equal(C.stateHash(t), C.stateHash(s));
  const bad = C.snapshot(s); bad.raid = 'x';
  assert.equal(C.restore(bad), null);
  void lv;
});

test('방어전 표(raidtable.js): SIM이 같고, 1~3회차 행렬 12번 모두 기본 수비대 · 승률 70~85%', () => {
  assert.equal(RAID_TABLE.sim, C.SIM);
  const base = G.baseGuards(3);
  for (let c = 1; c <= 3; c++) for (let k = 1; k <= 12; k++) {
    const r = RAID_TABLE.rows[c][k];
    assert.ok(r, `c${c} k${k}`);
    assert.ok(r.win >= 0.7 && r.win <= 0.85, `c${c} k${k} 승률 ${r.win}`);
    assert.equal(r.n, base[c][k].n);
    assert.deepEqual(r.units, base[c][k].units);
    assert.ok(r.mul > 0);
    assert.deepEqual(C.raidRow(c, k), r);
  }
  // 표 밖 회차(4회차)는 3회차 끝을 이어서 키운다
  const r4 = C.raidRow(4, 1);
  assert.ok(r4.mul > RAID_TABLE.rows[3][12].mul);
});

/* ---------- 수비대(guard.js) ---------- */
test('결성: 새 저장은 첫 경보(레벨 5가 열림)에 병력 10 · 총 · 방탄 1단계, 그 전에는 수비대가 없다', () => {
  const d0 = upTo(4);
  G.syncRaid(d0);
  assert.equal(d0.guard, null);
  assert.equal(G.raidDue(d0), null);
  const d = upTo(5);
  assert.equal(G.syncRaid(d), true);
  assert.deepEqual({ n: d.guard.n, gun: d.guard.gun, armor: d.guard.armor, units: d.guard.units }, { n: 10, gun: 1, armor: 1, units: [] });
  assert.deepEqual(G.raidDue(d), { c: 1, k: 1, L: 5 });
  assert.equal(G.syncRaid(d), false, '두 번 해도 같다');
  // 결성 장면은 수비대가 생기면
  const sc = SCENES.find((x) => x.id === 'raid_form');
  assert.ok(sc && sc.when.guard === true);
  assert.ok(sc.lines.every((l) => WHO[l.who]), '말하는 사람이 명부에 있다');
});

test('옛 저장: 지금 경보가 온 행렬의 기본 수비대로 결성하고, 앞의 행렬은 지나간 것으로 · 그 행렬들로 열리는 병과는 열어 둔다', () => {
  const d = upTo(33);   // L30까지 열림 — 행렬 6(L30)이 막을 차례
  G.syncRaid(d);
  const row = C.raidRow(1, 6);
  assert.equal(d.guard.n, row.n);
  assert.equal(d.guard.gun, row.gun);
  assert.deepEqual(G.raidDue(d), { c: 1, k: 6, L: 30 });
  for (let k = 1; k < 6; k++) assert.equal(d.raid.done[5 * k], 'pass');
  assert.deepEqual([...d.guard.open].sort(), ['engineer', 'heavy', 'medic', 'sniper']);
  // 1회차를 끝내고 2회차 L5 전: 대왕 행렬(1회차 12)이 아직 남는다
  const e = upTo(61);
  G.syncRaid(e);
  assert.deepEqual(G.raidDue(e), { c: 1, k: 12, L: 60 });
  assert.ok(e.guard.n >= C.raidRow(1, 12).n - 0);
  // 2회차 첫 경보가 오면 행렬 표가 다시 돈다(기록 · 깨운 주민은 그대로)
  e.raid.rec[60] = { p: 1 }; e.raid.woke = 7;
  e.cyc = { 2: { maxL: 5, cur: 5, stars: {}, best: {}, fails: {} } };
  G.syncRaid(e);
  assert.equal(e.raid.c, 2);
  assert.deepEqual(e.raid.done, {});
  assert.deepEqual(G.raidDue(e), { c: 2, k: 1, L: 5 });
  assert.deepEqual(e.raid.rec[60], { p: 1 });
  assert.equal(e.raid.woke, 7);
});

test('막지 않은 행렬은 다음 경보가 오면 보상 없이 지나간다(병과도 열리지 않는다)', () => {
  const d = upTo(5);
  G.syncRaid(d);
  const coins = d.coins;
  d.maxL = 10; d.stars[5] = 2; d.stars[6] = 2; d.stars[7] = 2; d.stars[8] = 2; d.stars[9] = 2;
  G.syncRaid(d);
  assert.equal(d.raid.done[5], 'pass');
  assert.deepEqual(G.raidDue(d), { c: 1, k: 2, L: 10 });
  assert.equal(d.coins, coins);
  assert.deepEqual(d.guard.open, []);
  assert.deepEqual(d.guard.bp, {});
});

test('직접 막으면: 코인 2B · 부품 8 · 처음 막은 행렬의 설계도 · 병과 열림 · 깨운 주민 · 기록 · 비상 끝', () => {
  const d = upTo(10);
  G.syncRaid(d);
  d.raid.done = {}; // k1을 막지 않고 k2가 왔다 — k2를 막는다
  const B = G.baseB(d);
  const before = townPopInfo(d).total;
  const r = G.winRaid(d, 1, 2, { p: 1, f: 1 }, () => 0.99);
  assert.equal(r.coin, 2 * B);
  assert.equal(d.coins, 2 * B);
  assert.equal(r.parts, 8);
  assert.equal(r.bp, 'scope');
  assert.deepEqual(r.open, ['heavy']);
  assert.equal(r.woke, G.GUARD.woke(2));
  assert.equal(townPopInfo(d).total, before + r.woke);
  assert.deepEqual(d.raid.rec[10], { p: 1, f: 1 });
  assert.equal(d.raid.done[10], 'direct');
  assert.equal(G.raidDue(d), null);
  // 다시 막아도(같은 행렬 — 시험) 설계도는 30%만, 기록은 새 것만
  const r2 = G.winRaid(d, 1, 2, { p: 1, a: 1 }, () => 0.1);
  assert.notEqual(r2.bp, 'scope');
  assert.ok(r2.bp && G.BP[r2.bp]);
  assert.deepEqual(r2.rec, { a: 1 });
});

test('수비대는 줄지 않는다 — 진 방어는 병력 20% · 가장 센 조 하나가 출격 2번 쉬는 상태(의무조가 있으면 1번)', () => {
  const d = upTo(33);
  G.syncRaid(d);
  d.guard.units = [{ id: 'u1', cls: 'sniper', grade: 2, lv: 3, xp: 20, kit: '', hurt: 0 }, { id: 'u2', cls: 'heavy', grade: 1, lv: 1, xp: 0, kit: '', hurt: 0 }];
  const n = d.guard.n;
  const units = d.guard.units.length;
  for (let i = 0; i < 5; i++) {
    G.loseRaid(d);
    assert.equal(d.guard.n, n, '병력은 그대로');
    assert.equal(d.guard.units.length, units, '조도 그대로');
    assert.ok(d.guard.hurt <= Math.ceil(0.2 * n), '다친 사람은 20%를 넘어 쌓이지 않는다');
    assert.ok(G.guardReady(d).n >= 1);
  }
  assert.equal(d.guard.units.find((u) => u.id === 'u1').hurt, 2, '가장 센 조(저격 2등급)가 쉰다');
  assert.equal(G.guardReady(d).n, n - d.guard.hurt);
  assert.deepEqual(G.guardReady(d).units.map((u) => u.cls), [], '쉬는 조는 나가지 않는다');
  // 출격 두 번이면 낫는다
  G.healSortie(d); G.healSortie(d);
  assert.equal(d.guard.hurt, 0);
  assert.ok(d.guard.units.every((u) => !(u.hurt > 0)));
  // 의무조가 있으면 1번
  d.guard.units.push({ id: 'u3', cls: 'medic', grade: 1, lv: 1, xp: 0, kit: '', hurt: 0 });
  G.loseRaid(d);
  assert.equal(d.guard.heal, 1);
  G.healSortie(d);
  assert.equal(d.guard.hurt, 0);
  // 비상은 그대로 — 다시 막기
  assert.deepEqual(G.raidDue(d), { c: 1, k: 6, L: 30 });
});

test('막사: 모집(상한 = 주민 ÷ 10) · 공용 장비 · 조 모집(칸) · 승급(레벨 상한 · 4 · 5등급은 설계도 3 · 6장)', () => {
  const d = upTo(61, 2);
  G.syncRaid(d);
  d.coins = 1e6; d.parts = 1000;
  const cap = G.guardCap(d);
  assert.equal(cap, Math.max(10, Math.floor(townPopInfo(d).total / 10)));
  while (G.buyRecruit(d).ok) { /* 상한까지 */ }
  assert.equal(d.guard.n, Math.max(cap, C.raidRow(1, 12).n));
  assert.equal(G.buyRecruit(d).ok, false);
  const g0 = d.guard.gun;
  assert.ok(G.buyGear(d, 'gun').ok || g0 >= 10);
  for (let i = 0; i < 12; i++) G.buyGear(d, 'armor');
  assert.equal(d.guard.armor, 10);
  assert.equal(G.buyGear(d, 'armor').ok, false);
  d.guard.units = [];
  const slots = G.unitSlots(d);
  for (const cls of ['sniper', 'heavy', 'medic', 'engineer', 'scout']) G.hireUnit(d, cls);
  assert.equal(d.guard.units.length, Math.min(slots, 5));
  const u = d.guard.units[0];
  assert.equal(G.promoteUnit(d, u.id).ok, false, '레벨 2가 되어야');
  u.xp = 10; u.lv = G.unitLv(u);
  assert.ok(G.promoteUnit(d, u.id).ok);
  u.xp = 30; u.lv = G.unitLv(u);
  assert.ok(G.promoteUnit(d, u.id).ok);   // 3등급
  u.xp = 50; u.lv = G.unitLv(u);
  d.guard.bp = {};
  assert.equal(G.promoteUnit(d, u.id).ok, false, '4등급은 설계도 3장');
  d.guard.bp = { sandbag: 1, scope: 1, lamp: 1 };
  assert.ok(G.promoteUnit(d, u.id).ok);
  assert.equal(u.grade, 4);
});

test('저장: 필드 추가만 — 옛 저장은 guard null · raid 기본값, normalize를 두 번 해도 같다, 망가진 값은 고친다', () => {
  const old = S.normalize({ maxL: 12, stars: { 1: 3 } });
  assert.equal(old.guard, null);
  assert.deepEqual(old.raid, { c: 1, done: {}, rec: {}, coin: [], woke: 0, pend: [], news: [] });
  assert.deepEqual(old.fort, { fac: {}, scar: [], sleep: 0, fixed: {} });
  const d = upTo(33);
  G.syncRaid(d);
  G.winRaid(d, 1, 6, { p: 1 }, () => 0.5);
  G.recordSettle(d, 120);
  const a = S.normalize(JSON.parse(JSON.stringify(d)));
  const b = S.normalize(JSON.parse(JSON.stringify(a)));
  assert.deepEqual(a.guard, d.guard);
  assert.deepEqual(a.raid, d.raid);
  assert.deepEqual(b.guard, a.guard);
  assert.deepEqual(b.raid, a.raid);
  const bad = S.normalize({ maxL: 33, guard: { n: -5, gun: 99, units: [{ cls: 'wizard' }, { cls: 'sniper', grade: 9 }] }, raid: { c: 'x', done: { 5: 'direct', ab: 'pass', 10: 'zzz' }, coin: [1, 'a'], woke: -3 } });
  assert.ok(bad.guard.n >= 1 && bad.guard.gun <= 10);
  assert.deepEqual(bad.guard.units.map((u) => [u.cls, u.grade]), [['sniper', 5]]);
  assert.deepEqual(bad.raid.done, { 5: 'direct' });
  assert.equal(bad.raid.woke, 0);
  // 다른 모든 필드는 그대로(줄지 않는다)
  for (const k of Object.keys(S.defaults())) assert.ok(k in a, k);
});

test('B(값의 기준): 최근 캠페인 정산 다섯의 평균, 기록이 없으면 마지막으로 깬 레벨의 기대 정산', () => {
  const d = upTo(20);
  G.syncRaid(d);
  assert.equal(G.baseB(d), G.expectB(19, 1));
  for (const c of [100, 200, 300, 400, 500, 600]) G.recordSettle(d, c);
  assert.deepEqual(d.raid.coin, [200, 300, 400, 500, 600]);
  assert.equal(G.baseB(d), 400);
  G.recordSettle(d, 0);
  assert.equal(d.raid.coin.length, 5);
});

test('글: 행렬 열두 종류 · 병과 다섯 · 설계도 열둘 · 지역 우두머리 대사 여섯(말하는 사람이 명부에 있다) · 마을에 수비대 막사', () => {
  assert.equal(C.RAID.kinds.length, 12);
  for (const k of new Set(C.RAID.kinds)) assert.ok(G.RAID_KINDS[k], k);
  assert.deepEqual(G.CLASSES.map((c) => c.id), ['sniper', 'heavy', 'engineer', 'medic', 'scout']);
  assert.equal(G.BLUEPRINTS.length, 12);
  assert.equal(RAID_LINES.boss.length, 6);
  for (const L of [RAID_LINES.sheet, RAID_LINES.won, RAID_LINES.lost, RAID_LINES.hurt, RAID_LINES.barracks, RAID_LINES.recruit, ...RAID_LINES.boss]) assert.ok(WHO[L.who] && L.text, L.text);
  for (let k = 1; k <= 12; k++) for (const ch of C.raidPlan(k, 1)) assert.ok(G.RAID_CHUNK_NAME[ch], ch);
  const b = BUILDINGS.find((x) => x.id === 'guard');
  assert.ok(b && b.opens === 'guard');
});

/* ---------- 끝: 1회차에서 행렬 12번을 직접 막으며 갈 수 있다 ---------- */
test('1회차를 L1부터 L60까지 가며 경보마다 직접 막는다 — 받은 보상만 막사에 쓰고(모집 → 조 → 장비), 행렬 12번을 모두 막는다', () => {
  const d = upTo(1, 2);
  let tries = 0, losses = 0;
  const spend = () => {
    while (G.buyRecruit(d).ok) { /* 상한까지 */ }
    for (const cls of ['sniper', 'heavy', 'medic', 'engineer', 'scout']) if (!d.guard.units.some((u) => u.cls === cls)) G.hireUnit(d, cls);
    for (let i = 0; i < 20; i++) { const id = d.guard.gun <= d.guard.armor ? 'gun' : 'armor'; if (!G.buyGear(d, id).ok) break; }
  };
  for (let L = 2; L <= 61; L++) {
    d.maxL = L; d.cur = Math.min(60, L); d.stars[L - 1] = 2;
    G.syncRaid(d);
    const due = G.raidDue(d);
    if (!due) continue;
    for (let t = 0; t < 8; t++) {
      tries++;
      const r = raidRun({ ...G.guardReady(d), k: due.k, c: due.c, lead: { id: 'mungchi' } }, 100 * due.k + t);
      if (r.won) { G.winRaid(d, due.c, due.k, G.raidRecord(r.s, G.guardReady(d).n), () => 0.5); break; }
      losses++;
      G.loseRaid(d);
      G.healSortie(d); G.healSortie(d);   // 다음 시도 전 출격 두 번(다친 수비대가 낫는다)
    }
    assert.equal(d.raid.done[due.L], 'direct', `행렬 ${due.k}(L${due.L})을 직접 막았다`);
    spend();
  }
  const direct = Object.values(d.raid.done).filter((v) => v === 'direct').length;
  assert.equal(direct, 12, '1회차 행렬 12번');
  assert.equal(G.bpCount(d), 12, '설계도 열두 장');
  assert.deepEqual([...d.guard.open].sort(), ['engineer', 'heavy', 'medic', 'scout', 'sniper']);
  assert.ok(losses / tries < 0.5, `진 방어 ${losses}/${tries}`);
});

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
