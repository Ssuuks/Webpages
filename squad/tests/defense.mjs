/* node --test squad/tests/defense.mjs — 자동 방어 · 완전 위임 · 방어 시설 · 소모품 · 지면 생기는 것 · 복구(PLAN.md 단계 6, STORY.md 5.3 · 7.4~7.5 · 7.8~7.9)
   확률 다섯 점 · 셈 글이 화면의 수와 같다 · 지면 생기는 것이 R을 따른다 · 복구하면 돌아온다 · 새 옵션이 없으면 판 해시 그대로 · 지나간 행렬 정리는 같은 저장에 같은 결과 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as C from './archived-pre-e07/core.js';
import * as S from '../assets/store.js';
import * as G from '../assets/guard.js';
import * as D from '../assets/defense.js';
import { FACILITY_BP } from './archived-pre-e07/facilities.js';
import { RAID_LINES, WHO } from '../assets/story.js';
import { BUILDINGS } from '../assets/town.js';

function upTo(L, st = 2) {
  const d = S.defaults();
  d.maxL = L; d.cur = Math.min(60, L);
  for (let l = 1; l < L && l <= 60; l++) d.stars[l] = st;
  return d;
}
/* L33(행렬 6이 와 있다) · 감시탑을 받은 저장 */
function at33() {
  const d = upTo(33);
  D.syncDefense(d);
  return d;
}
/* 1회차를 끝낸 저장(위임이 열린다) — 2회차 L5 전, 1회차 대왕 행렬이 와 있다 */
function ended() {
  const d = upTo(61);
  D.syncDefense(d);
  return d;
}
const near = (a, b, e = 1e-9) => Math.abs(a - b) <= e;

/* ---------- 확률(STORY.md 7.5) ---------- */
test('확률: 다섯 점(0.6 → 20% · 0.8 → 45% · 1.0 → 70% · 1.2 → 90% · 1.3 → 98%), 점 사이는 곧게, 0.6 아래는 R에 비례, 1.3 위는 98%', () => {
  for (const [R, p] of [[0.6, 0.2], [0.8, 0.45], [1.0, 0.7], [1.2, 0.9], [1.3, 0.98]]) assert.ok(near(D.raidOdds(R), p), `R ${R}`);
  assert.ok(near(D.raidOdds(0.9), 0.575));
  assert.ok(near(D.raidOdds(0.3), 0.1));
  assert.equal(D.raidOdds(0), 0);
  assert.equal(D.raidOdds(2), 0.98);
  let prev = -1;
  for (let R = 0; R <= 1.6; R += 0.01) { const p = D.raidOdds(R); assert.ok(p >= prev); prev = p; }
});

test('위협 T = 그 행렬 기본 수비대(방어전 표와 같은 수비대)의 P ÷ 1.2 — 기본 수비대는 시설 · 소모품 없이 R = 1.2(90%)', () => {
  for (const [c, k] of [[1, 1], [1, 6], [1, 9], [1, 12], [2, 4], [3, 12]]) {
    const row = C.raidRow(c, k);
    const d = upTo(33);
    d.guard = { n: row.n, hurt: 0, heal: 0, gun: row.gun, armor: row.armor, units: row.units.map((u, i) => ({ id: 'u' + i, cls: u.cls, grade: u.grade, xp: 0, lv: 1, kit: '', hurt: 0 })), kits: {}, bp: {}, open: [], uid: 9 };
    d.fort = { fac: {}, scar: [], sleep: 0, fixed: {} };
    const a = D.autoCalc(d, c, k, {});
    assert.ok(near(a.R, D.DEF.r0, 1e-9), `c${c} k${k} R ${a.R}`);
    assert.equal(D.DEF.r0, 1.2);
    assert.ok(near(a.p, 0.9, 1e-9));
    assert.ok(a.T > 0);
  }
  // 위협은 행렬이 갈수록 크다(1회차 표)
  const T = Array.from({ length: 12 }, (_, i) => D.threatOf(1, i + 1));
  assert.ok(T[11] > 5 * T[0], T.join(' '));
});

test('셈 글: 방어 시트에 적는 한 줄의 수가 그대로 셈이다((수비대 + 시설) ÷ 위협 = R0, + 소모품 = R, 확률은 R의 다섯 점)', () => {
  const d = at33();
  d.coins = 99999;
  D.ensureFort(d).fac.barricade = 1;
  const a = D.autoCalc(d, 1, 6, { guard: 1, ammo: 1 });
  const nums = (re) => { const m = a.line.match(re); assert.ok(m, `${re} — ${a.line}`); return m.slice(1).map(Number); };
  const [n] = nums(/병력 (\d+)명/);
  const [, gm] = nums(/총 (\d+)단계 ([\d.]+)/);
  const [, am] = nums(/방탄 (\d+)단계 ([\d.]+)/);
  const [fac] = nums(/시설 ([\d.]+)/);
  const [T, R0] = nums(/위협 (\d+) = ([\d.]+)/);
  const [R, pct] = nums(/R ([\d.]+) → 막을 확률 (\d+)%/);
  const share = /병과 조 ([\d.]+)/.test(a.line) ? nums(/병과 조 ([\d.]+)/)[0] : 1;
  assert.equal(n, d.guard.n - G.hurtN(d));
  assert.ok(Math.abs((n * gm * am * share + fac) / T - R0) < 0.03, `(${n}×${gm}×${am}×${share}+${fac})÷${T} ≈ ${R0}`);
  assert.equal(a.F,0); assert.ok(near(a.R0,(a.P+a.Q)/a.T));
  const legacy=D.autoCalc(d,1,6,{guard:1,ammo:1},null);
  assert.ok(near(legacy.R0,legacy.P*(1+legacy.F)/legacy.T));
  assert.equal(R0, +a.R0.toFixed(2));
  assert.equal(R, +a.R.toFixed(2));
  assert.ok(near(a.R - a.R0, 0.15, 1e-9), '임시 경비 0.10 + 탄약 0.05');
  assert.match(a.line, /임시 경비 \+0\.10 · 탄약 \+0\.05/);
  assert.equal(pct, Math.round(100 * a.p));
  assert.ok(near(a.p, D.raidOdds(a.R)));
});

test('확률은 수비대가 클수록 오른다: 모집 · 장비 · 조 · 등급 · 시설 · 소모품 하나하나', () => {
  const d = at33();
  d.coins = 1e7; d.parts = 9999;
  d.raid.done[30] = 'direct';   // 비상을 끝내 시설을 지을 수 있게
  let r = D.autoCalc(d, 1, 6).R;
  const rise = (what, fn) => { fn(); const r2 = D.autoCalc(d, 1, 6).R; assert.ok(r2 > r, `${what}: ${r} → ${r2}`); r = r2; };
  d.town.pop = 9999;
  rise('모집', () => { d.guard.n += 5; });
  rise('총', () => { assert.ok(G.buyGear(d, 'gun').ok); });
  rise('방탄', () => { assert.ok(G.buyGear(d, 'armor').ok); });
  rise('바리케이드', () => { assert.ok(D.buildFac(d, 'barricade').ok); });
  rise('조 하나 더', () => { d.guard.units.push({ id: 'x', cls: 'scout', grade: 1, xp: 0, lv: 1, kit: '', hurt: 0 }); });
  rise('등급', () => { d.guard.units[d.guard.units.length - 1].grade = 2; });
  const p0 = D.autoCalc(d, 1, 6).R;
  assert.ok(D.autoCalc(d, 1, 6, { guard: 1 }).R > p0);
  // 상성: 그 행렬에 맞는 병과 조는 몫 ×1.25
  const kinds = D.raidKinds(1, 6);
  const good = G.CLASSES.find((x) => x.good.some((g) => kinds.good.includes(g)));
  const bad = G.CLASSES.find((x) => !x.good.some((g) => kinds.good.includes(g)));
  const P = (cls) => D.powerOf({ n: 10, gun: 0, armor: 0, units: [{ cls, grade: 1, lv: 1 }] }, kinds).share;
  assert.ok(near(P(good.id), 1.25 * P(bad.id)));
});

/* ---------- 자동 · 위임 ---------- */
test('감시탑: 1회차 L30 새벽(L30을 깨면) 1단계를 받는다 — 자동 방어가 열린다(두 번 해도 같다)', () => {
  const d = upTo(30);
  D.syncDefense(d);
  assert.equal(D.facLv(d, 'tower'), 0);
  assert.equal(D.autoOpen(d), false);
  assert.ok(D.autoWhy(d));
  d.maxL = 31; d.stars[30] = 2;
  assert.equal(D.syncDefense(d), true);
  assert.equal(D.facLv(d, 'tower'), 1);
  assert.equal(d.fort.gift, 1);
  assert.equal(D.autoOpen(d), true);
  const snap = JSON.stringify(d);
  D.syncDefense(d);
  assert.equal(JSON.stringify(d), snap);
  // 받은 감시탑이 침식되면 자동은 닫힌다(고치면 다시)
  d.fort.scar.push('tower');
  assert.equal(D.autoOpen(d), false);
  assert.match(D.autoWhy(d), /^감시탑 수리 필요$/);
});

test('자동 방어: 1.5B + 소모품을 내고 확률대로 — 막으면 코인 70% · 부품 3 · 경험치 · 깨운 사람 70%, 지면 보상 없이 잠시의 상태 · 비상은 끝난다', () => {
  const d = at33();
  const B = G.baseB(d);
  d.coins = 10 * B; d.parts = 0;
  const cc = D.consCost(d, { guard: 1 });
  const win = D.autoDefend(d, { guard: 1 }, () => 0);
  assert.ok(win.ok && win.won);
  assert.equal(win.coin, Math.round(G.GUARD.reward.coin * B * 0.7));
  assert.equal(d.coins, 10 * B - D.autoCost(d, B) - cc.coin + win.coin);
  assert.equal(d.parts, 3);
  assert.equal(d.raid.done[30], 'auto');
  assert.equal(G.raidDue(d), null);
  assert.equal(D.autoDefend(d).ok, false, '막을 행렬이 없다');
  // 지면
  const e = at33();
  e.coins = 10 * B;
  const lose = D.autoDefend(e, {}, () => 0.9999);
  assert.ok(lose.ok && !lose.won);
  assert.equal(e.coins, 10 * B - D.autoCost(e, B));
  assert.equal(e.raid.done[30], 'lost');
  assert.equal(G.raidDue(e), null);
  assert.ok(lose.loss.sleep > 0 || lose.loss.woke);
  // 돈이 모자라면 아무것도 바뀌지 않는다
  const f = at33();
  f.coins = 1;
  const snap = JSON.stringify(f);
  assert.equal(D.autoDefend(f, {}, () => 0).ok, false);
  assert.equal(JSON.stringify(f), snap);
});

test('완전 위임: 1회차 엔딩 뒤에 열리고 2.5~3B — 반드시 막는다, 코인 50% · 경험치 50%, 부품 · 설계도 · 깨운 사람 없음', () => {
  const d = at33();
  d.coins = 1e6;
  assert.equal(D.hireOpen(d), false);
  assert.equal(D.hireDefend(d).ok, false);
  const e = ended();
  assert.equal(D.hireOpen(e), true);
  const B = G.baseB(e);
  assert.ok(D.hireCost(e, 1, B) >= Math.ceil(2.5 * B) && D.hireCost(e, 12, B) === Math.ceil(3 * B));
  e.coins = 10 * B; e.parts = 7;
  const woke = e.raid.woke | 0, bp = JSON.stringify(e.guard.bp);
  const due = G.raidDue(e);
  const r = D.hireDefend(e);
  assert.ok(r.ok && r.won);
  assert.equal(e.coins, 10 * B - D.hireCost(e, due.k, B) + Math.round(G.GUARD.reward.coin * B * 0.5));
  assert.equal(e.parts, 7);
  assert.equal(e.raid.woke | 0, woke);
  assert.equal(JSON.stringify(e.guard.bp), bp);
  assert.equal(e.raid.done[due.L], 'hire');
});

test('지나간 행렬(pass)은 수수료 · 보상 없는 자동 방어로 정리 — 같은 저장이면 같은 결과, 두 번 해도 같다, 지면 생기는 것까지', () => {
  const mk = () => { const d = upTo(5); D.syncDefense(d); d.maxL = 21; for (let l = 5; l < 21; l++) d.stars[l] = 2; return d; };
  const a = mk(), b = mk();
  const coins = a.coins;
  D.syncDefense(a); D.syncDefense(b);
  assert.deepEqual(a.raid.news, b.raid.news);
  assert.deepEqual(a.fort, b.fort);
  assert.equal(a.raid.news.length, 3, '행렬 1 · 2 · 3이 지나갔다');
  assert.deepEqual(a.raid.pend, []);
  assert.equal(a.coins, coins, '수수료도 보상도 없다');
  for (const n of a.raid.news) {
    assert.equal(n.how, 'pass');
    assert.equal(n.won, D.passRoll(1, n.k) < n.p);
    assert.equal(a.raid.done[5 * n.k], n.won ? 'pass' : 'lost');
    if (!n.won) assert.ok(n.loss);
  }
  const snap = JSON.stringify(a);
  D.syncDefense(a);
  assert.equal(JSON.stringify(a), snap);
  const seen = D.takeNews(a);
  assert.equal(seen.length, 3);
  assert.deepEqual(a.raid.news, []);
});

/* ---------- 지면 생기는 것 · 복구(STORY.md 7.8) ---------- */
test('지면 생기는 것은 R을 따른다: R ≥ 0.9면 잠든 주민만 · 아래면 침식 흔적(바리케이드 먼저 · 감시탑은 마지막 · 공병조가 막는다) · 부상', () => {
  const d = at33();
  D.ensureFort(d).fac.barricade = 1; d.fort.fac.lamp = 1;
  const soft = D.applyLoss(d, 1, 6, 0.95, () => 0);
  assert.equal(soft.sleep, 3 + 6);
  assert.equal(soft.scar, '');
  assert.equal(d.fort.sleep, 9);
  assert.deepEqual(d.fort.scar, []);
  const n0 = d.guard.hurt | 0;
  const hard = D.applyLoss(d, 1, 6, 0.5, () => 0);
  assert.equal(hard.scar, 'barricade');
  assert.ok((d.guard.hurt | 0) > n0);
  assert.equal(D.facOn(d, 'barricade'), 0, '침식된 시설은 멈춘다');
  assert.equal(D.applyLoss(d, 1, 6, 0.5, () => 0).scar, 'lamp');
  assert.equal(D.applyLoss(d, 1, 6, 0.5, () => 0).scar, 'tower', '감시탑은 마지막');
  // 공병조가 있으면 흔적을 막는다
  const e = at33();
  e.guard.units.push({ id: 'e1', cls: 'engineer', grade: 1, xp: 0, lv: 1, kit: '', hurt: 0 });
  const blk = D.applyLoss(e, 1, 6, 0.5, () => 0);
  assert.equal(blk.blocked, 'engineer');
  assert.deepEqual(e.fort.scar, []);
  // 종탑 · 확성기: 잠든 주민이 바로 깬다
  const f = at33();
  f.fort.fac.bell = 1;
  const bell = D.applyLoss(f, 1, 6, 0.95);
  assert.equal(bell.woke, 'bell');
  assert.equal(f.fort.sleep, 0);
});

test('복구: 값(1B + 부품 5) 또는 복구 의뢰 판(무료)으로 흔적 하나를 걷고 잠든 주민을 모두 깨운다 — 시설이 돌아온다', () => {
  const d = at33();
  d.fort.fac.barricade = 2;
  D.applyLoss(d, 1, 6, 0.5, () => 0);
  assert.ok(D.needRepair(d) && D.fortDot(d));
  const B = G.baseB(d);
  d.coins = 5 * B; d.parts = 10;
  const r = D.repair(d, 'pay');
  assert.ok(r.ok);
  assert.equal(r.fixed, 'barricade');
  assert.ok(r.woke > 0);
  assert.equal(d.coins, 5 * B - Math.ceil(B));
  assert.equal(d.parts, 5);
  assert.equal(D.facOn(d, 'barricade'), 2);
  assert.equal(d.fort.sleep, 0);
  assert.equal(d.fort.fixed.barricade, 1, '고친 자리(마을 그림의 판자)');
  assert.equal(D.needRepair(d), false);
  assert.equal(D.repair(d).ok, false);
  // 복구 의뢰는 무료
  D.applyLoss(d, 1, 6, 0.95);
  const c0 = d.coins;
  assert.ok(D.repair(d, 'run').ok);
  assert.equal(d.coins, c0);
  assert.deepEqual(D.repairRun(d), { c: 1, k: 6, fix: 1 });
});

test('복구 의뢰 판: 짧고(25초 안 — 길이로) 같은 입력에 같은 판, s.raid.fix가 해시에 든다', () => {
  for (const [c, k] of [[1, 1], [1, 6], [2, 12]]) {
    const lv = C.buildRaid(k, c, { fix: true });
    assert.equal(lv.raid.fix, 1);
    assert.ok(lv.arenaZ / lv.speed < 25, `c${c} k${k} ${lv.arenaZ / lv.speed}`);
    assert.equal(lv.plan.length, 3);
    assert.deepEqual(JSON.parse(JSON.stringify(lv)), JSON.parse(JSON.stringify(C.buildRaid(k, c, { fix: true }))));
    const row = C.raidRow(c, k);
    const o = { k, c, n: row.n, gun: row.gun, armor: row.armor, units: row.units, lead: { id: 'mungchi' } };
    const s = C.newRaid({ ...o, fix: 1 });
    assert.equal(s.raid.fix, 1);
    assert.notEqual(C.stateHash(s), C.stateHash(C.newRaid(o)));
    const back = C.restore(C.snapshot(s));
    assert.equal(back.raid.fix, 1);
    assert.equal(C.stateHash(back), C.stateHash(s));
  }
});

/* ---------- 판 옵션(core.newRaid) — 없으면 그대로 ---------- */
test('단계 6 판 옵션: 없거나 0이면 상태 해시 그대로, 있으면 바리케이드 · 조명등 · 조명탄 · 임시 경비 · 의무실 · 화력 · 방탄 · 특수병 레벨이 그 몫만큼', () => {
  const row = C.raidRow(1, 6);
  const o = { k: 6, c: 1, n: row.n, gun: row.gun, armor: row.armor, units: row.units, lead: { id: 'mungchi' } };
  const s0 = C.newRaid(o);
  const h0 = C.stateHash(s0);
  assert.equal(C.stateHash(C.newRaid({ ...o, fix: 0, fire: 0, wall: 0, lamp: 0, medic: 0, guardN: 0, flare: 0, armorUp: 0, spUp: {} })), h0);
  assert.equal(s0.raid.fix, undefined);
  const w = C.newRaid({ ...o, wall: 2 });
  assert.equal(w.raid.wall - s0.raid.wall, Math.max(2, Math.round(o.n * C.RAID.fac.wall * 2)));
  const l = C.newRaid({ ...o, lamp: 1 });
  assert.ok(l.foes.every((f, i) => f.hp === Math.max(1, Math.round(s0.foes[i].hp * (1 - C.RAID.fac.lamp)))));
  assert.equal(C.newRaid({ ...o, flare: 1 }).bossHp, Math.max(30, Math.round(s0.bossHp * 0.85)));
  assert.equal(C.newRaid({ ...o, guardN: 1 }).squad.n, o.n + Math.max(1, Math.round(o.n * 0.1)));
  assert.ok(C.newRaid({ ...o, medic: 1 }).squad.sp.some((m) => m.k === 'medic') || s0.squad.sp.some((m) => m.k === 'medic'));
  assert.equal(C.newRaid({ ...o, fire: 2 }).fireLv, s0.fireLv + 2);
  assert.equal(C.newRaid({ ...o, armorUp: 1 }).raid.armor, s0.raid.armor + 1);
  const sp = C.newRaid({ ...o, units: [{ cls: 'sniper', grade: 1 }], spUp: { sniper: 1 } });
  const sp0 = C.newRaid({ ...o, units: [{ cls: 'sniper', grade: 1 }] });
  assert.equal(sp.squad.sp[0].lv, sp0.squad.sp[0].lv + 1);
});

test('raidOpts: 저장의 시설 · 고른 소모품 · 단 장비가 판 옵션이 된다(침식된 시설은 빠진다)', () => {
  const d = at33();
  Object.assign(d.fort.fac, { barricade: 2, lamp: 1, magazine: 1, infirmary: 1 });
  d.guard.units = [{ id: 'a', cls: 'sniper', grade: 1, xp: 0, lv: 1, kit: 'scope', hurt: 0 }, { id: 'b', cls: 'heavy', grade: 1, xp: 0, lv: 1, kit: 'sandbag', hurt: 0 }];
  const { opt, cons } = D.raidOpts(d, 1, 6, { guard: 1, ammo: 2, flare: 1 });
  assert.deepEqual(cons, { guard: 1, ammo: 2 }, '조명탄은 정예 · 대왕만, 탄약고가 있으면 탄약 2개');
  const { facilities, facilityAmmo, ...legacy } = opt;
  assert.deepEqual(legacy, { fire: 3, wall: 2, lamp: 1, medic: 1, guardN: 1, armorUp: 1, spUp: { sniper: 1 } });
  assert.deepEqual(facilities,D.getDefenseLayout(d));
  assert.equal(facilityAmmo,2);
  d.fort.scar.push('barricade');
  assert.equal(D.raidOpts(d, 1, 6).opt.wall, undefined);
  // 소모품은 3개까지
  d.fort.scar = [];
  assert.deepEqual(D.consFix(d, 1, 4, { guard: 1, ammo: 2, flare: 1 }), { guard: 1, ammo: 2 });
  assert.deepEqual(D.consFix(d, 1, 4, { guard: 1, ammo: 1, flare: 1 }), { guard: 1, ammo: 1, flare: 1 });
});

/* ---------- 시설 · 훈련 · 전술 장비 ---------- */
test('방어 시설: 1단계는 코인만 · 2 · 3단계는 부품 + 설계도, 칸(마을 단계)까지, 비상 동안은 못 짓는다', () => {
  const d = at33();
  d.coins = 1e7; d.parts = 999;
  assert.ok(G.raidDue(d));
  const snap = JSON.stringify(d);
  const r0 = D.buildFac(d, 'barricade');
  assert.equal(r0.ok, false);
  assert.match(r0.why, /비상/);
  assert.equal(JSON.stringify(d), snap);
  d.raid.done[30] = 'direct';
  const B = G.baseB(d);
  const c0 = d.coins;
  assert.ok(D.buildFac(d, 'barricade').ok);
  assert.equal(d.coins, c0 - Math.ceil(B));
  assert.equal(D.buildFac(d, 'barricade').ok, false, '설계도 없이 2단계는 안 된다');
  d.guard.bp.barricade = 1;
  const p0 = d.parts;
  assert.ok(D.buildFac(d, 'barricade').ok);
  assert.equal(D.facLv(d, 'barricade'), 2);
  assert.equal(d.parts, p0 - 10);
  // 칸: 감시탑(받은 것) + 바리케이드 = 마을 1단계의 칸 2
  assert.equal(D.facSlots(d), G.GUARD.slots[1]);
  assert.equal(D.facCount(d), 2);
  assert.match(D.buildFac(d, 'lamp').why, /칸/);
});

test('막사 훈련: 출격 한 번(마을의 하루)에 조 하나 · 경험치 +10 · 등급이 높을수록 비싸다 / 전술 장비: 설계도가 있으면 만들고 조에 단다(떼면 창고로)', () => {
  const d = at33();
  d.coins = 1e6; d.parts = 99;
  d.guard.units = [{ id: 'a', cls: 'sniper', grade: 1, xp: 0, lv: 1, kit: '', hurt: 0 }, { id: 'b', cls: 'heavy', grade: 2, xp: 0, lv: 1, kit: '', hurt: 0 }];
  const B = G.baseB(d);
  assert.equal(D.trainCost(d, d.guard.units[0], B).coin, Math.ceil(B));
  assert.equal(D.trainCost(d, d.guard.units[1], B).coin, Math.ceil(1.25 * B));
  assert.ok(D.trainUnit(d, 'a').ok);
  assert.equal(d.guard.units[0].xp, 10);
  assert.equal(D.trainUnit(d, 'b').ok, false, '하루에 한 번');
  d.town.day++;
  assert.ok(D.trainUnit(d, 'b').ok);
  // 장비
  assert.equal(D.craftKit(d, 'scope').ok, false);
  d.guard.bp.scope = 1;
  assert.ok(D.craftKit(d, 'scope').ok);
  assert.equal(d.guard.kits.scope, 1);
  const before = D.autoCalc(d, 1, 6).R;
  assert.ok(D.equipKit(d, 'a', 'scope').ok);
  assert.equal(d.guard.units[0].kit, 'scope');
  assert.equal(d.guard.kits.scope, undefined);
  assert.ok(D.autoCalc(d, 1, 6).R > before, '망원경: 저격조 몫 +0.05');
  assert.equal(D.equipKit(d, 'b', 'scope').ok, false, '창고에 없다');
  assert.ok(D.equipKit(d, 'a', '').ok);
  assert.equal(d.guard.kits.scope, 1);
});

/* ---------- 2 · 3회차 판(PLAN.md 3.6 ⑤ ⑥) ---------- */
test('2회차부터 방어전에 배운 적(둘) · 변이(2회차 하나 · 3회차 둘) — 1회차는 없음, 정해진 값', () => {
  assert.equal(C.raidTwist(6, 1), null);
  for (let k = 1; k <= 12; k++) {
    const t2 = C.raidTwist(k, 2), t3 = C.raidTwist(k, 3);
    // 2회차는 그 레벨 전에 배운 것만(행렬 1 — L5 전에는 배운 적이 없다), 3회차는 다 안다
    assert.ok(t2.foes.length <= 2 && (k < 3 || t2.foes.length === 2), `c2 k${k} ${t2.foes}`);
    assert.equal(t2.muts.length, 1);
    assert.equal(t3.foes.length, 2);
    assert.equal(t3.muts.length, 2);
    assert.deepEqual(C.raidTwist(k, 2), t2);
    const lv = C.buildRaid(k, 2);
    assert.equal(lv.cycle, 2);
    if (t2.foes.length) assert.ok(lv.foes.some((f) => f.elite && f.kind !== 'brute'), `c2 k${k} 배운 적이 있다`);
    const info = D.raidTwistInfo(2, k);
    assert.equal(info.foes.length, t2.foes.length);
    assert.ok(info.muts[0].name && info.muts[0].text);
  }
  assert.equal(D.raidTwistInfo(1, 3), null);
});

test('방어전 판은 앞서 돈 판과 상관없다(2회차 판이 바꾼 몸 상한이 다음 판 만들기에 새지 않는다)', () => {
  const j = (k, c) => JSON.stringify(C.buildRaid(k, c));
  const a = j(9, 2), b = j(3, 1);
  const row = C.raidRow(2, 9);
  const s = C.newRaid({ k: 9, c: 2, n: row.n, gun: row.gun, armor: row.armor, units: row.units });
  for (let i = 0; i < 400 && s.phase === 'run'; i++) C.step(s, { x: 0 });
  assert.equal(j(9, 2), a);
  assert.equal(j(3, 1), b);
});

test('방어전 표 보고(raidtable-report.json): 1~3회차 행렬 36칸 모두 승률 70~85% · 판 45초 안(중앙값)', () => {
  const rep = JSON.parse(fs.readFileSync(new URL('../tools/raidtable-report.json', import.meta.url), 'utf8'));
  assert.equal(rep.length, 36);
  for (const r of rep) {
    assert.ok(r.win >= 70 && r.win <= 85, `c${r.c} k${r.k} 승률 ${r.win}`);
    assert.ok(r.len <= 45, `c${r.c} k${r.k} ${r.len}초`);
  }
});

/* ---------- 저장 · 글 ---------- */
test('저장: fort는 필드 추가만 — 옛 저장은 빈 fort, 두 번 normalize해도 같다, 망가진 값은 고친다(없는 시설의 흔적은 버린다)', () => {
  const old = S.normalize({ maxL: 40 });
  assert.deepEqual(old.fort, { fac: {}, scar: [], sleep: 0, fixed: {} });
  assert.deepEqual(old.raid.pend, []);
  assert.deepEqual(old.raid.news, []);
  const d = at33();
  d.fort.fac.barricade = 2;
  D.applyLoss(d, 1, 6, 0.5, () => 0);
  d.guard.train = 4;
  const a = S.normalize(JSON.parse(JSON.stringify(d)));
  const b = S.normalize(JSON.parse(JSON.stringify(a)));
  assert.deepEqual(a.fort, d.fort);
  assert.deepEqual(b.fort, a.fort);
  assert.equal(a.guard.train, 4);
  const bad = S.normalize({ maxL: 40, fort: { fac: { barricade: 9, wizard: 2, lamp: -1 }, scar: ['lamp', 'barricade', 'barricade', 'x'], sleep: -4, fixed: { tower: 1, y: 1 } } });
  assert.deepEqual(bad.fort, { fac: { barricade: 3 }, scar: ['barricade'], sleep: 0, fixed: { tower: 1 } });
});

test('글: 안전모(방어 시설)가 명부에 있다 · 새 대사(자동 · 위임 · 흔적 · 고침 · 시설 · 감시탑)의 말하는 사람 · 마을 아홉째 건물 방어 시설', () => {
  assert.ok(WHO.helmet && WHO.helmet.name);
  for (const id of ['auto', 'hire', 'hired', 'scar', 'fixed', 'fort', 'tower']) assert.ok(RAID_LINES[id] && WHO[RAID_LINES[id].who] && RAID_LINES[id].text, id);
  const b = BUILDINGS.find((x) => x.id === 'fort');
  assert.ok(b && b.opens === 'fort' && b.who === '쪽지');
  for (const f of D.FACS) assert.ok(G.BP[FACILITY_BP[f.id]||f.id], f.id);
  assert.equal(G.BLUEPRINTS.length,12);
  for (const k of D.KITS) assert.ok(G.BLUEPRINTS.some((x) => x.id === k.id), k.id);
});
