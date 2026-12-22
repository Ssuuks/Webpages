/* node --test squad/tests/town.mjs — 마을(PLAN.md 단계 1 · 1.5): 주민 · 마을 단계 · 다음 단계 · 점 · 저장 · 장면 표 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as C from './archived-pre-e07/core.js';
import * as S from '../assets/store.js';
import * as T from '../assets/town.js';

const L60 = S.CYCLE_LEVELS;
/* 1회차를 별 s로 모두 깬 저장 */
function cleared(s) {
  const d = S.defaults();
  d.maxL = L60 + 1; d.cur = L60;
  for (let L = 1; L <= L60; L++) d.stars[L] = s;
  return d;
}

test('구조 대상 R(L)은 levelTag와 같다 — 보통 5 · 어려움 10 · 매우 어려움 20', () => {
  const seen = { normal: 0, hard: 0, super: 0 };
  for (let L = 1; L <= L60; L++) {
    const t = C.levelTag(L).tag;
    const want = t === 'super' ? 20 : t === 'hard' ? 10 : 5;
    assert.equal(T.rescueTarget(L), want, `L${L}`);
    seen[t === 'super' || t === 'hard' ? t : 'normal']++;
  }
  assert.ok(seen.normal > 0 && seen.hard > 0 && seen.super > 0);
});

test('별에 따른 구조 비율 0 · 60% · 80% · 100%, 이주민은 대왕을 깰 때만(별과 상관없이)', () => {
  assert.equal(T.rescueOf(1, 0), 0);
  assert.equal(T.rescueOf(1, 1), 3);
  assert.equal(T.rescueOf(1, 2), 4);
  assert.equal(T.rescueOf(1, 3), 5);
  assert.equal(T.migrantsOf(10, 1), 20);
  assert.equal(T.migrantsOf(60, 3), 120);
  assert.equal(T.migrantsOf(10, 0), 0);
  assert.equal(T.migrantsOf(9, 3), 0);
});

test('1회차를 모두 ★3으로 깨면 840명, ★1만이면 672명, 새 저장은 0명', () => {
  assert.equal(T.townPop(cleared(3)), 840);
  assert.equal(T.townPop(cleared(1)), 672);
  assert.equal(T.townPop(S.defaults()), 0);
});

test('별 기록이 없던 옛 저장도 이미 깬 레벨은 별 1로 쳐서 마을이 선다', () => {
  const d = S.defaults();
  d.maxL = 11; d.cur = 11;
  const pop = T.townPop(d);
  assert.ok(pop > 0, '깬 레벨이 있으면 주민이 있다');
  const want = Array.from({ length: 10 }, (_, i) => T.popOf(i + 1, 1)).reduce((a, b) => a + b, 0);
  assert.equal(pop, want);
});

test('구조는 1 · 2회차만 센다(3회차부터는 새 주민이 없다)', () => {
  const d = cleared(3);
  d.cyc = { 2: { maxL: L60 + 1, cur: L60, stars: {}, best: {}, fails: {} }, 3: { maxL: 30, cur: 30, stars: {}, best: {}, fails: {} } };
  for (let L = 1; L <= L60; L++) d.cyc[2].stars[L] = 3;
  for (let L = 1; L <= 29; L++) d.cyc[3].stars[L] = 3;
  assert.equal(S.maxCycle(d), 2);
  assert.equal(T.townPop(d), 840 * 2);
});

test('마을 단계는 capStage 그대로, 이름 · 그림 단계만 붙는다', () => {
  const d = S.defaults();
  assert.equal(T.townStage(d), S.capStage(d));
  assert.equal(T.townStageInfo(d).tier, 'tent');
  assert.equal(T.townStageInfo(cleared(1)).n, S.capStage(cleared(1)));
  assert.equal(T.townStage(cleared(3)), S.capStage(cleared(3)));
  const full = cleared(3);
  full.cyc = { 2: { maxL: L60 + 1, cur: L60, stars: {}, best: {}, fails: {} } };
  for (let L = 1; L <= L60; L++) full.cyc[2].stars[L] = 3;
  assert.equal(T.townStage(full), 4);
  assert.equal(T.townStageInfo(full).tier, 'steel');
  assert.equal(T.nextStage(full), null);
});

test('다음 단계 — 1회차 안은 레벨, 그 뒤는 2회차 엔딩 · 올 별3', () => {
  const n = T.nextStage(S.defaults());
  assert.equal(n.kind, 'level');
  assert.ok(n.at >= 1 && n.left >= 1);
  const d = cleared(1);
  assert.equal(T.nextStage(d).kind, 'end2');
  d.cyc = { 2: { maxL: L60 + 1, cur: L60, stars: {}, best: {}, fails: {} } };
  assert.equal(T.nextStage(d), null, '단계 2: 2회차 엔딩 하나로 최종 — 다음 단계가 없다');
});

test('옛 저장을 열면 같은 마을이 서고, normalize는 town을 더하고 모르는 키는 잃지 않는다', () => {
  const o = S.normalize(JSON.parse(JSON.stringify(S.defaults())));
  assert.deepEqual(o.town, { day: 0, news: [], place: {}, buy: {}, found: {}, mig: 0, wait: 0, fest: -1, camp: -1 });
  const old = S.defaults(); delete old.town;
  assert.deepEqual(S.normalize(old).town, { day: 0, news: [], place: {}, buy: {}, found: {}, mig: 0, wait: 0, fest: -1, camp: -1 });
  const n = S.normalize({ ...S.defaults(), town: { day: 12, future: 'x' } });
  assert.equal(n.town.day, 12);
  assert.equal(n.town.future, 'x');
  assert.equal(S.normalize({ ...S.defaults(), town: { day: -5 } }).town.day, 0);
  assert.equal(S.normalize({ ...S.defaults(), town: [] }).town.day, 0);
});

test('출격 날짜: bumpDay는 하루씩 올린다(town이 없어도)', () => {
  const d = S.defaults(); delete d.town;
  assert.equal(T.townDay(d), 0);
  assert.equal(T.bumpDay(d), 1);
  assert.equal(T.bumpDay(d), 2);
  assert.equal(T.townDay(d), 2);
});

test('판 규칙은 그대로다 — core.js는 마을을 모르고, sw.js VERSION과 patch.js ver가 짝이다', () => {
  const core = fs.readFileSync(new URL('./archived-pre-e07/core.js', import.meta.url), 'utf8');
  assert.ok(!/town/i.test(core), 'core.js에 마을이 새지 않는다');
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  const patch = fs.readFileSync(new URL('../assets/patch.js', import.meta.url), 'utf8');
  const v = /VERSION = 'squad-v([\d.]+)'/.exec(sw)[1];
  assert.equal(/ver: '([\d.]+)'/.exec(patch)[1], v);
  for (const f of ['./assets/town.js', './assets/townview.js', './assets/townart.js', './assets/pix/townprops.js', './assets/town/atlas.webp']) assert.ok(sw.includes(f), f + '는 SHELL에 있다');
});

test('새 일 점: 살 수 있는 강화 · 합류 영웅 · 호출할 부품 · 고르는 신호 · 올릴 성(단계 3 — 알 자리)', () => {
  const d = S.defaults();
  d.coins = 0;
  assert.equal(T.anyDot(T.townDots(d, {})), false);
  d.coins = 1e6;
  const dots = T.townDots(d, {});
  assert.equal(dots.camp, true);
  assert.equal(dots.forge, true);
  assert.equal(dots.depot, true);
  assert.equal(T.townDots(S.defaults(), { newHero: true }).lodge, true);
  const p = S.defaults(); p.parts = 10;
  assert.equal(T.townDots(p, { petOpen: false }).radio, false);
  assert.equal(T.townDots(p, { petOpen: true }).radio, true);
  const q = S.defaults(); q.parts = 9;
  assert.equal(T.townDots(q, { petOpen: true }).radio, false);
  q.call.pick = 5;
  assert.equal(T.townDots(q, { petOpen: true }).radio, true);
  const r = S.defaults(); r.mates = { fox: { lv: 1, star: 2, sig: 9, res: 0 } };
  assert.equal(T.townDots(r, { petOpen: true }).radio, true);
  r.mates.fox.sig = 8;
  assert.equal(T.townDots(r, { petOpen: true }).radio, false);
});

test('건물 일곱 칸은 지금 화면을 그대로 연다(새 열림 조건 없음) · 단계 5의 수비대 막사가 여덟째 · 단계 6의 방어 시설이 아홉째', () => {
  assert.deepEqual(T.BUILDINGS.map((b) => b.id), ['hq', 'camp', 'forge', 'depot', 'lodge', 'armory', 'radio', 'guard', 'fort']);
  const opens = new Set(T.BUILDINGS.map((b) => b.opens));
  assert.deepEqual([...opens].sort(), ['fort', 'guard', 'hero', 'levels', 'pet', 'upg']);
  assert.equal(T.townDots(S.defaults(), { fortDot: true }).fort, true);
  assert.equal(T.townDots(S.defaults(), {}).fort, false);
  // 수비대 막사의 점: 밤 행렬이 와 있을 때(main.js가 guard.js로 셈해 flags로 넘긴다)
  assert.equal(T.townDots(S.defaults(), { guardDot: true }).guard, true);
  assert.equal(T.townDots(S.defaults(), {}).guard, false);
});

test('upgState · heroLimitOf는 main.js가 쓰던 값을 그대로 낸다', () => {
  const d = S.defaults();
  const u = T.upgState(d, 'start');
  assert.equal(u.stage, 1);
  assert.equal(u.max, 10);
  assert.ok(u.cap <= u.max);
  const h = T.heroLimitOf(d);
  assert.ok(h.cap <= h.max);
  assert.equal(T.upgState(cleared(1), 'start').stage, 2);
});

/* ---------- 마을의 때 · 꾸미기 그림 (옛 마을 지도 시험은 archive/tests/townworld.mjs) ---------- */
import { decoRaster } from '../assets/pix/townprops.js';
import { DECOS } from '../assets/deco.js';

test('마을의 때: 첫날은 낮, 출격마다 낮 → 노을 → 밤 → 새벽 → 낮', () => {
  const d = S.defaults();
  const ids = [];
  for (let i = 0; i < 5; i++) { ids.push(T.dayPhase(d).id); T.bumpDay(d); }
  assert.deepEqual(ids, ['day', 'dusk', 'night', 'dawn', 'day']);
});

/* A58: actual decoration raster contract. */
test('꾸미기: 모든 기존 ID는 비어 있지 않은 소형 도트가 있다', () => {
  for (const { id } of DECOS) {
    const r = decoRaster(id);
    assert.ok(r && r.count() > 0, id);
    assert.ok(!r.a.includes('#FF00FF'), id + ' palette');
    assert.ok(r.w > 0 && r.h > 0, id + ' size');
  }
  assert.equal(decoRaster('unknown_item'), null);
});
