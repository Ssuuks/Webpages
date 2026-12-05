/* node --test squad/tests/town.mjs — 마을(PLAN.md 단계 1 · 1.5): 주민 · 마을 단계 · 다음 단계 · 점 · 저장 · 장면 표 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as C from '../assets/core.js';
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
  assert.equal(S.maxCycle(d), 3);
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
  assert.equal(T.nextStage(d).kind, 'stars');
});

test('옛 저장을 열면 같은 마을이 서고, normalize는 town을 더하고 모르는 키는 잃지 않는다', () => {
  const o = S.normalize(JSON.parse(JSON.stringify(S.defaults())));
  assert.deepEqual(o.town, { day: 0 });
  const old = S.defaults(); delete old.town;
  assert.deepEqual(S.normalize(old).town, { day: 0 });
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
  const core = fs.readFileSync(new URL('../assets/core.js', import.meta.url), 'utf8');
  assert.ok(!/town/i.test(core), 'core.js에 마을이 새지 않는다');
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  const patch = fs.readFileSync(new URL('../assets/patch.js', import.meta.url), 'utf8');
  const v = /VERSION = 'squad-v([\d.]+)'/.exec(sw)[1];
  assert.equal(/ver: '([\d.]+)'/.exec(patch)[1], v);
  for (const f of ['./assets/town.js', './assets/townview.js', './assets/pix/town.js', './assets/townworld.js', './assets/townart.js', './assets/town/atlas.webp']) assert.ok(sw.includes(f), f + '는 SHELL에 있다');
});

test('새 일 점: 살 수 있는 강화 · 합류 영웅 · 알', () => {
  const d = S.defaults();
  d.coins = 0;
  assert.equal(T.anyDot(T.townDots(d, {})), false);
  d.coins = 1e6;
  const dots = T.townDots(d, {});
  assert.equal(dots.camp, true);
  assert.equal(dots.forge, true);
  assert.equal(dots.depot, true);
  assert.equal(T.townDots(S.defaults(), { newHero: true }).lodge, true);
  const p = S.defaults(); p.pets.eggs = 2;
  assert.equal(T.townDots(p, { petOpen: false }).radio, false);
  assert.equal(T.townDots(p, { petOpen: true }).radio, true);
});

test('건물 일곱 칸은 지금 화면을 그대로 연다(새 열림 조건 없음)', () => {
  assert.deepEqual(T.BUILDINGS.map((b) => b.id), ['hq', 'camp', 'forge', 'depot', 'lodge', 'armory', 'radio']);
  const opens = new Set(T.BUILDINGS.map((b) => b.opens));
  assert.deepEqual([...opens].sort(), ['hero', 'levels', 'pet', 'upg']);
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

/* ---------- 마을 장면(단계 1.5 — townworld.js · townart.js) ---------- */
import * as W from '../assets/townworld.js';
import { SPRITES, ATLAS_W, ATLAS_H, ATLAS_SRC } from '../assets/townart.js';

test('마을의 때: 첫날은 낮, 출격마다 낮 → 노을 → 밤 → 새벽 → 낮', () => {
  const d = S.defaults();
  const ids = [];
  for (let i = 0; i < 5; i++) { ids.push(T.dayPhase(d).id); T.bumpDay(d); }
  assert.deepEqual(ids, ['day', 'dusk', 'night', 'dawn', 'day']);
  for (const p of T.DAY_PHASES) assert.ok(W.PHASE_LOOK[p.id], p.id + '의 색이 있다');
});

test('장면: 건물 일곱 모두 자리와 네 단계 모습이 있고, 쓰는 그림은 아틀라스에 있다', () => {
  assert.deepEqual(W.TIER_ORDER, T.TOWN_STAGES.slice(1).map((s) => s.tier), '단계 순서가 town.js와 같다');
  const used = new Set();
  for (const b of T.BUILDINGS) {
    assert.ok(W.SPOTS[b.id], b.id + ' 자리');
    assert.equal(W.LOOKS[b.id].length, 4, b.id + ' 네 단계');
    for (let t = 0; t < 4; t++) {
      for (const p of W.lookOf(b.id, t)) used.add(p[0]);
      const bx = W.boxOf(b.id, t);
      assert.ok(bx.x >= -4 && bx.x + bx.w <= W.WORLD_W + 4 && bx.y >= 0 && bx.y + bx.h <= W.WORLD_H, `${b.id} ${t}단계는 세계 안`);
    }
  }
  for (const d of W.DECOR) used.add(d.s);
  for (const c of W.CENTER) if (c.s) used.add(c.s);
  for (const [f, b] of W.FOLK) { used.add(f); if (b) used.add(b); }
  for (const s of used) {
    const r = SPRITES[s];
    assert.ok(r, s + '는 아틀라스에 있다');
    assert.ok(r[0] >= 0 && r[1] >= 0 && r[0] + r[2] <= ATLAS_W && r[1] + r[3] <= ATLAS_H && r[4] > 0 && r[5] > 0, s + ' 칸이 바르다');
  }
  const img = new URL('../' + ATLAS_SRC.replace('./', ''), import.meta.url);
  const buf = fs.readFileSync(img);
  assert.equal(buf.toString('ascii', 0, 4) + buf.toString('ascii', 8, 12), 'RIFFWEBP', 'atlas.webp가 있다');
  assert.ok(buf.length < 700 * 1024, `아틀라스는 700KB 아래(${Math.round(buf.length / 1024)}KB)`);
});

test('장면: 주민 수는 2~MAX_NPC, 땅은 같은 단계 · 때면 늘 같은 그림', () => {
  assert.equal(W.npcCount(0), 2);
  assert.equal(W.npcCount(840), W.MAX_NPC);
  assert.ok(W.npcCount(300) > W.npcCount(100));
  const a = W.bakeGround(2, 'night'), b = W.bakeGround(2, 'night');
  assert.equal(a.data.length, W.WORLD_W * W.WORLD_H * 4);
  assert.ok(Buffer.from(a.data).equals(Buffer.from(b.data)), '같은 단계 · 때의 땅은 같다');
  for (let t = 0; t < 4; t++) for (const p of Object.keys(W.PHASE_LOOK)) {
    const g = W.bakeGround(t, p);
    let holes = 0;
    for (let i = 3; i < g.data.length; i += 4 * 97) if (g.data[i] !== 255) holes++;
    assert.equal(holes, 0, `${t} ${p}: 땅에 빈 곳이 없다`);
  }
});
