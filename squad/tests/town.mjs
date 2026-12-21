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
  for (const f of ['./assets/town.js', './assets/townview.js', './assets/pix/town.js', './assets/townworld.js', './assets/townart.js', './assets/pix/townprops.js', './assets/town/atlas.webp']) assert.ok(sw.includes(f), f + '는 SHELL에 있다');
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

/* ---------- 마을 장면(단계 1.5 — townworld.js · townart.js) ---------- */
import * as W from '../assets/townworld.js';
import { SPRITES, ATLAS_W, ATLAS_H, ATLAS_SRC } from '../assets/townart.js';
import { PROPS, propRaster, decoRaster } from '../assets/pix/townprops.js';
import { DECOS, LIFE, PLACES } from '../assets/deco.js';
import { LEAD_IDS } from '../assets/roster.js';
import { SCENE_W, SCENE_H, TOWN_SCENES, sceneStation } from '../assets/townscene.js';

test('마을의 때: 첫날은 낮, 출격마다 낮 → 노을 → 밤 → 새벽 → 낮', () => {
  const d = S.defaults();
  const ids = [];
  for (let i = 0; i < 5; i++) { ids.push(T.dayPhase(d).id); T.bumpDay(d); }
  assert.deepEqual(ids, ['day', 'dusk', 'night', 'dawn', 'day']);
  for (const p of T.DAY_PHASES) assert.ok(W.PHASE_LOOK[p.id], p.id + '의 색이 있다');
});

/* 그림 이름: 'p:'는 코드 도트(townprops.js), 아니면 AI 아틀라스 */
function checkSprite(s, where) {
  if (s.startsWith('p:')) {
    const n = s.slice(2);
    assert.ok(PROPS[n], `${where}: ${n}는 코드 도트에 있다`);
    return;
  }
  const r = SPRITES[s];
  assert.ok(r, `${where}: ${s}는 아틀라스에 있다`);
  assert.ok(r[0] >= 0 && r[1] >= 0 && r[0] + r[2] <= ATLAS_W && r[1] + r[3] <= ATLAS_H && r[4] > 0 && r[5] > 0, s + ' 칸이 바르다');
}

test('장면: 건물 아홉 모두 자리 · 문 · 네 단계 모습이 있고, 누르는 자리는 그림과 따로 세계 안에 있다', () => {
  assert.deepEqual(W.TIER_ORDER, T.TOWN_STAGES.slice(1).map((s) => s.tier), '단계 순서가 town.js와 같다');
  for (const b of T.BUILDINGS) {
    const sp = W.SPOTS[b.id];
    assert.ok(sp && W.NODES[sp.door], b.id + ' 자리와 문 마디');
    assert.equal(W.LOOKS[b.id].length, 4, b.id + ' 네 단계');
    for (let t = 0; t < 4; t++) {
      for (const p of W.lookOf(b.id, t)) checkSprite(p[0], `${b.id} ${t}단계`);
      const bx = W.boxOf(b.id, t), h = W.hitOf(b.id, t);
      assert.ok(bx.x >= -4 && bx.x + bx.w <= W.WORLD_W + 4 && bx.y >= 0 && bx.y + bx.h <= W.WORLD_H, `${b.id} ${t}단계는 세계 안`);
      assert.ok(h.w >= 40 && h.h >= 30, `${b.id} ${t}단계 누르는 자리는 손가락만 하다(${Math.round(h.w)}×${Math.round(h.h)})`);
    }
  }
  // 건물 크기가 다 같지 않다(본부가 가장 크다)
  for (let t = 1; t < 4; t++) {
    const area = (id) => { const bx = W.boxOf(id, t); return bx.w * bx.h; };
    assert.ok(T.BUILDINGS.every((b) => b.id === 'hq' || area('hq') >= area(b.id)), `${t}단계: 본부가 가장 크다`);
  }
  const img = new URL('../' + ATLAS_SRC.replace('./', ''), import.meta.url);
  const buf = fs.readFileSync(img);
  assert.equal(buf.toString('ascii', 0, 4) + buf.toString('ascii', 8, 12), 'RIFFWEBP', 'atlas.webp가 있다');
  assert.ok(buf.length < 700 * 1024, `아틀라스는 700KB 아래(${Math.round(buf.length / 1024)}KB)`);
});

test('장면: 풍경 · 집 · 광장 · 사람이 쓰는 그림은 모두 있다(코드 도트는 그려진다)', () => {
  for (const o of W.PLACES) checkSprite(o.s, `놓을 것 ${o.s}@${o.x},${o.y}`);
  for (const row of W.HOUSE_LOOK) for (const s of row) checkSprite(s, '집');
  for (const c of W.CENTER) if (c.s) checkSprite(c.s, '광장 가운데');
  for (const [f, b] of W.FOLK) { checkSprite(f, '주민'); if (b) checkSprite(b, '주민'); }
  for (const r of W.ROLES) { checkSprite(r.kind[0], r.id); if (r.kind[1]) checkSprite(r.kind[1], r.id); }
  for (const n of W.PROP_NAMES) {
    const R = propRaster(n);
    assert.ok(R && R.w > 0 && R.h > 0 && R.w <= 140 && R.h <= 140, n + ' 크기');
    assert.ok(R.a.some(Boolean), n + '는 빈 그림이 아니다');
    for (const c of R.a) if (c) { assert.match(c, /^#[0-9A-Fa-f]{6}$/, n + ' 색'); break; }
  }
});

test('장면: 단계마다 길이 이어져 있고, 사람이 가는 자리(일터 · 집 문 · 건물 문)는 모두 걸어서 닿는다', () => {
  for (let t = 0; t < 4; t++) {
    const G = W.graphOf(t);
    const reach = (n, what) => assert.ok(W.route(G, 'gate', n), `${t}단계: ${what}(${n})에 닿는다`);
    for (const [id, s] of Object.entries(W.STATIONS)) if (W.tierOk(s, t)) reach(s.node, id);
    for (const b of T.BUILDINGS) reach(W.SPOTS[b.id].door, b.id + ' 문');
    for (const h of W.HOUSES) reach(W.doorOf(h).node, `집 ${h.x},${h.y}`);
    // 일 · 동료가 고르는 자리는 STATIONS에 있다
    for (const r of W.ROLES) for (const k of Object.keys(r.st)) assert.ok(W.STATIONS[k], `${r.id}: ${k}`);
    for (const [id, m] of Object.entries(W.MATES)) for (const k of Object.keys(m.st)) assert.ok(k === 'house' || W.STATIONS[k], `${id}: ${k}`);
    for (const k of Object.keys(W.FOLK_ST)) assert.ok(k === 'house' || W.STATIONS[k], `주민: ${k}`);
  }
  // 위로 올라갈수록 길이 늘거나 같다(마을이 커진다)
  const roads = (t) => W.ROADS.filter((r) => W.tierOk(r, t)).length;
  assert.ok(roads(0) <= roads(1) && roads(1) <= roads(2) && roads(2) <= roads(3));
  // 합류할 수 있는 동료 모두에게 마을 일터나 쉬는 자리가 있다.
  for (const id of LEAD_IDS) assert.ok(W.MATES[id], id);
});

test('장면: 네 단계는 모습이 다르다 — 담 · 건물 · 땅이 바뀐다', () => {
  for (const b of T.BUILDINGS) {
    const sig = [0, 1, 2, 3].map((t) => W.lookOf(b.id, t).map((p) => p[0]).join(','));
    assert.ok(new Set(sig).size >= 3, `${b.id}: 단계마다 모습이 바뀐다`);
  }
  const placesAt = (t) => W.PLACES.filter((o) => W.tierOk(o, t)).map((o) => o.s + o.x + ',' + o.y).join('|');
  assert.notEqual(placesAt(0), placesAt(3));
  assert.notDeepEqual(W.HOUSE_LOOK[0], W.HOUSE_LOOK[3]);
  for (let t = 0; t < 4; t++) {
    for (const piece of ['entry', 'lookout', 'rampart']) checkSprite(piece + t, '마을 방어 시설');
  }
});

test('원화 마을: 시설 누르는 자리와 주민 경로가 네 원화에 맞고 오프라인에서 열린다', () => {
  assert.deepEqual(TOWN_SCENES.map((scene) => scene.id), W.TIER_ORDER);
  const shell = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  for (const [tier, scene] of TOWN_SCENES.entries()) {
    const art = fs.readFileSync(new URL('../' + scene.src.slice(2), import.meta.url));
    assert.equal(art.toString('ascii', 8, 12), 'WEBP');
    assert.ok(shell.includes(scene.src), scene.id + ' 원화가 오프라인 캐시에 있다');
    for (const building of T.BUILDINGS) {
      const { x, y, w, h } = scene.spots[building.id];
      assert.ok(x >= 0 && y >= 0 && x + w <= SCENE_W && y + h <= SCENE_H, building.id);
      assert.ok(W.route(scene.graph, 'gate', building.id, scene.points), building.id + '에 닿는다');
    }
    for (const [id, action] of Object.entries(W.STATIONS)) {
      if (!W.tierOk(action, tier)) continue;
      const duty = sceneStation(scene, id, action);
      assert.ok(duty.x >= 0 && duty.x <= SCENE_W && duty.y >= 0 && duty.y <= SCENE_H, id);
      assert.ok(W.route(scene.graph, 'gate', duty.node, scene.points), id + ' 일터에 닿는다');
    }
  }
});

test('장면: 주민 수는 2~MAX_FOLK, 땅은 같은 단계 · 때면 늘 같은 그림이고 빈 곳이 없다', () => {
  assert.equal(W.folkCount(0), 2);
  assert.equal(W.folkCount(840), W.MAX_FOLK);
  assert.ok(W.folkCount(300) > W.folkCount(100));
  const a = W.bakeGround(2, 'night'), b = W.bakeGround(2, 'night');
  assert.equal(a.data.length, W.WORLD_W * W.WORLD_H * 4);
  assert.ok(Buffer.from(a.data).equals(Buffer.from(b.data)), '같은 단계 · 때의 땅은 같다');
  for (let t = 0; t < 4; t++) for (const p of Object.keys(W.PHASE_LOOK)) {
    const g = W.bakeGround(t, p);
    let holes = 0;
    for (let i = 3; i < g.data.length; i += 4 * 97) if (g.data[i] !== 255) holes++;
    assert.equal(holes, 0, `${t} ${p}: 땅에 빈 곳이 없다`);
  }
  assert.notDeepEqual(Buffer.from(W.bakeGround(0, 'day').data), Buffer.from(W.bakeGround(3, 'day').data), '천막과 강철의 땅이 다르다');
});

/* A58: actual decoration raster and deterministic scene placement contract. */
test('꾸미기: 모든 기존 ID는 비어 있지 않은 소형 도트가 있다', () => {
  for (const { id } of DECOS) {
    const r = decoRaster(id);
    assert.ok(r && r.count() > 0, id);
    assert.ok(!r.a.includes('#FF00FF'), id + ' palette');
    assert.ok(r.w > 0 && r.h > 0, id + ' size');
  }
  assert.equal(decoRaster('unknown_item'), null);
});
test('꾸미기: 네 마을의 최대 배치 슬롯과 생활 시설은 경로와 건물에 겹치지 않는다', () => {
  const ids = DECOS.map(x => x.id);
  const shops = LIFE.map(x => ({ ...x, lv: 3, scar: false }));
  const overlaps = (a,b) => a.x < b.x+b.w && a.x+a.w > b.x && a.y < b.y+b.h && a.y+a.h > b.y;
  for (const [i,scene] of TOWN_SCENES.entries()) {
    for (let shift=0;shift<ids.length;shift++) {
      let n=shift;
      const placed = Object.fromEntries(PLACES.map(id=>[id,Array.from({length:(i+1)*(id==='plaza'?2:1)},()=>ids[n++%ids.length])]));
      const before=JSON.stringify({placed,shops});
      const result=W.layoutTownDecor(scene,placed,shops);
      const expected=Object.values(placed).flat().length+shops.length;
      assert.equal(result.items.length,expected,scene.id+' '+shift);
      assert.equal(result.omitted.length,0);
      assert.equal(JSON.stringify({placed,shops}),before,'view must not mutate state');
      for (const [j,item] of result.items.entries()) {
        const {box}=item;
        assert.ok(box.x>=8 && box.y>=8 && box.x+box.w<=SCENE_W-8 && box.y+box.h<=SCENE_H-8);
        assert.ok(!Object.values(scene.spots).some(b=>overlaps(box,b)));
        assert.ok(!result.items.slice(0,j).some(o=>overlaps(box,o.box)));
        for (const [a,links] of Object.entries(scene.graph)) for (const b of links) {
          const p=scene.points[a],q=scene.points[b],dx=q[0]-p[0],dy=q[1]-p[1];
          const dist=(x,y)=>{ const t=Math.max(0,Math.min(1,((x-p[0])*dx+(y-p[1])*dy)/(dx*dx+dy*dy||1))); return Math.hypot(x-p[0]-t*dx,y-p[1]-t*dy); };
          assert.ok(dist(item.x,item.y)>=item.w/2+8);
          assert.ok(dist(item.x,item.y-item.h/2)>=item.w/2+6);
        }
      }
      if (shift===0) assert.deepEqual(W.layoutTownDecor(scene,placed,shops),result);
    }
  }
});
test('꾸미기: 비활성 생활 시설은 그리지 않고 침식 시설은 기존 상태를 표시한다', () => {
  const scene=TOWN_SCENES[0];
  const res=W.layoutTownDecor(scene,{},[{id:'diner',lv:0,scar:false},{id:'ice',lv:0,scar:true}]);
  assert.equal(res.items.length,1);
  assert.equal(res.items[0].id,'ice');
  assert.equal(res.items[0].scar,true);
  assert.equal(res.items[0].lv,0);
});
