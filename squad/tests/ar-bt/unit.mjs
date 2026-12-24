// BT-C(2026-12-14) 신규 1회차 115판 진행 계약과 조기 해금 음성 시험.
// 신규 저장의 해금 순서(SCENARIO): L1 승리 → 뭉치 합류, 첫 판 +/−, × L2, ÷ P02 L2(전역 17),
// P01 L15 승리 → 첫 정착(그 전에는 마을 · 영구 성장 · 방어 없음), P02 L5(전역 20) 승리 → 첫 경보.
// 기존 저장 호환 · 이전 보유 권리는 2026-12-14 원칙(옛 저장 마이그레이션 없음)에 따라 시험하지 않는다.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as W from '../../assets/c1.js';
import { prepareLevel, levelTag, UNLOCK } from '../../assets/core.js';
import { reduceRoster, createRoster, growthLimit } from '../../assets/domain/roster.js';
import { catalog, facts, wallet, port } from '../ar-m02/fixtures.mjs';
import { defaults, endedCycles, cycLevels, sceneReached } from '../../assets/store.js';
import { syncDefense } from '../../assets/defense.js';
import { raidDue } from '../../assets/guard.js';
import { gravesListed, cardLine, sceneById } from '../../assets/chronicle.js';
import { placeOpen, decoOwned, star3 } from '../../assets/deco.js';
import { coinsFor } from '../../assets/core.js';

const ops = (lv) => new Set(lv.rows.flatMap((r) => (r.cells || []).map((c) => c.op)));
const join = (maxLevel, stars = 0) => {
  const r = reduceRoster(catalog, createRoster(), facts({ maxLevel, stars }), { type: 'join-progress', autoLead: true }, port(wallet()), { revision: 0 });
  assert.equal(r.ok, true, JSON.stringify(r));
  return r.outcome;
};
const save = (maxL) => ({ ...defaults(), plays: 1, coins: 100, maxL, story: { seen: [] }, stars: Object.fromEntries(Array.from({ length: maxL - 1 }, (_, i) => [i + 1, 1])) });

test('C1 지역 배치: 15 · 20 · 20 · 20 · 20 · 20 = 115, 모든 판이 보정표 행으로 열린다', () => {
  assert.deepEqual(W.C1_WORLDS, [15, 20, 20, 20, 20, 20]);
  assert.equal(W.C1_LEVELS, 115);
  assert.deepEqual([15, 35, 55, 75, 95, 115].map(W.isWorldEnd), [true, true, true, true, true, true]);
  assert.deepEqual([1, 16, 36, 56, 76, 96].map(W.isWorldStart), [true, true, true, true, true, true]);
  assert.equal(W.worldOf(15), 0); assert.equal(W.worldOf(16), 1); assert.equal(W.localOf(17), 2); assert.equal(W.worldOf(115), 5);
  for (let L = 1; L <= W.C1_LEVELS; L++) {
    const lv = prepareLevel(L, 1);
    assert.equal(lv.L, L);
    assert.ok(lv.bossHp > 0 && lv.rows.length > 0, 'L' + L);
  }
  assert.equal(cycLevels(1), 115); assert.equal(cycLevels(2), 90); assert.equal(cycLevels(3), 60);
});

test('대왕 등급: 1회차는 지역 끝(15 · 35 · 55 · 75 · 95 · 115)만 매우 어려움, 지역 안 5의 배수는 어려움 — 판 · 코인이 같은 등급을 쓴다', () => {
  for (let L = 1; L <= W.C1_LEVELS; L++) {
    const want = W.isWorldEnd(L) ? 'super' : L >= 5 && L % 5 === 0 ? 'hard' : L >= 5 && L % 5 === 1 ? 'rest' : '';
    assert.equal(levelTag(L).tag, want, 'tag L' + L);
    assert.equal(prepareLevel(L, 1).params.tag, want, 'level params L' + L);
  }
  assert.equal(levelTag(10).tag, 'hard'); assert.equal(levelTag(15).tag, 'super');
  // 정산 코인 배수도 실제 등급: 대왕 ×2, 정예 ×1.5
  const s = { stats: { kills: 0, coins: 0 }, squad: { sp: [] } };
  assert.equal(coinsFor({ L: 15 }, s, true, 0), (10 + 30) * 2);
  assert.equal(coinsFor({ L: 10 }, s, true, 0), (10 + 20) * 1.5);
  // 2회차(60판 · 10판 장 보정표)는 예전 등급 그대로
  assert.equal(levelTag(10, 2).tag, 'super'); assert.equal(levelTag(15, 2).tag, 'hard');
  assert.equal(prepareLevel(10, 2).params.tag, 'super');
});

test('지역 경계: 추모 명부 · 레벨 카드 첫 줄 · 지역 꾸미기 보상은 c1.js 지역 끝/시작에서만', () => {
  // 추모 명부: P01 명부는 L15 승리 뒤(L10 승리로는 아님), P02 명부는 L35 승리 뒤
  const chs = (maxL) => [...new Set(gravesListed(save(maxL), 1).map((g) => g.ch))];
  assert.deepEqual(chs(11), []); assert.deepEqual(chs(15), []);
  assert.ok(chs(16).every((c) => c === 1));
  assert.ok(!chs(35).includes(2) && !chs(60).includes(4));
  // 레벨 카드 첫 줄: 지역 시작 판에만 있고 빈 줄이 아니다
  for (const L of [1, 16, 36, 56, 76, 96]) assert.ok(cardLine(1, L), 'card line L' + L);
  for (const L of [11, 21, 31, 41, 51]) assert.equal(cardLine(1, L), '', 'no card line L' + L);
  assert.equal(cardLine(2, 11), ''); assert.equal(cardLine(2, 16), ''); // C2 text not shipped
  // 지역 꾸미기(장 끝 여명): 모래 고개는 L15 승리 뒤, 눈보라 기지는 L35 승리 뒤
  assert.ok(!decoOwned(save(11)).desert_base); assert.ok(!decoOwned(save(15)).desert_base);
  assert.ok(decoOwned(save(16)).desert_base); assert.ok(!decoOwned(save(30)).snow_base); assert.ok(decoOwned(save(36)).snow_base);
  // 별 3 꾸미기는 지역 판(P01 15판)에서 센다
  const d = save(16); for (let L = 11; L <= 15; L++) d.stars[L] = 3;
  assert.equal(star3(d, 0), 5); assert.equal(star3(d, 1), 0);
});

test('첫 정착 전에는 꾸미기를 놓을 수 없다', () => {
  assert.equal(placeOpen(save(10), 'plaza'), false);
  assert.equal(placeOpen(save(15), 'plaza'), false);
  assert.equal(placeOpen(save(16), 'plaza'), true);
});

test('게이트 연산 해금: L1은 +/−만, × L2, ÷는 L17(P02 L2) 전에는 없다', () => {
  assert.equal(UNLOCK.mul, 2); assert.equal(UNLOCK.div, 17); assert.equal(UNLOCK.hero, 2);
  const first = ops(prepareLevel(1, 1));
  assert.ok(!first.has('mul') && !first.has('div'), [...first].join());
  assert.ok(ops(prepareLevel(2, 1)).has('mul'));
  for (let L = 1; L < 17; L++) assert.ok(!ops(prepareLevel(L, 1)).has('div'), 'no ÷ at L' + L);
  assert.ok(ops(prepareLevel(17, 1)).has('div'));
});

test('동료 합류: L1 승리 전에는 아무도 없고, L1 승리 → 뭉치, 모루(fox)는 L5 승리 뒤', () => {
  assert.deepEqual(join(1), []);
  assert.deepEqual(join(2), ['mate:mungchi']);
  assert.deepEqual(join(5), ['mate:mungchi']);
  assert.deepEqual(join(6), ['mate:mungchi', 'mate:fox']);
  assert.ok(!join(25, 49).includes('mate:bori'));
  assert.ok(join(25, 50).includes('mate:bori'));
});

test('첫 정착 전에는 영구 성장이 없다(강화 0단계 · 대장 Lv1), L15 승리 뒤 열린다', () => {
  const c = catalog;
  for (const maxLevel of [1, 2, 10, 15]) {
    assert.equal(growthLimit(c, facts({ maxLevel }), 'upgrade'), 0, 'upgrade at maxL ' + maxLevel);
    assert.equal(growthLimit(c, facts({ maxLevel }), 'lead'), 1, 'lead at maxL ' + maxLevel);
  }
  assert.ok(growthLimit(c, facts({ maxLevel: 16 }), 'upgrade') > 0);
  const r = reduceRoster(c, createRoster(), facts({ maxLevel: 10 }), { type: 'raise-upgrade', id: 'start' }, port(wallet({ 'currency:coins': 99999 })), { revision: 0 });
  assert.equal(r.ok, false); assert.equal(r.code ?? r.error?.code, 'AT_CAP');
  assert.equal(W.settledBy(15), false); assert.equal(W.settledBy(16), true);
});

test('첫 정착 장면(dawn1_1)은 L15 승리 뒤에만 차례가 된다', () => {
  const { when } = sceneById('dawn1_1');
  assert.equal(sceneReached(save(15), when), false);
  assert.equal(sceneReached(save(16), when), true);
});

test('첫 경보는 P02 L5(전역 20) 승리 뒤, 그 전에는 방어가 오지 않는다', () => {
  for (const maxL of [2, 16, 20]) { const d = save(maxL); syncDefense(d); assert.equal(raidDue(d), null, 'no raid at maxL ' + maxL); }
  const d = save(21); syncDefense(d);
  const due = raidDue(d);
  assert.ok(due); assert.equal(due.k, 1); assert.equal(due.c, 1);
  assert.deepEqual(W.RAID_AT.slice(0, 3), [20, 28, 38]);
});

test('1회차 끝은 L115 승리: 그 전에는 끝난 회차가 없다', () => {
  assert.equal(endedCycles(save(115)), 0);
  assert.equal(endedCycles(save(116)), 1);
});

// Restore B01 target following, retaining the drag-only input and fixed keyboard speed.
import { moveSquad } from '../../assets/battle/squad.js';
import { EDGE, VMAX } from '../../assets/battle/geometry.js';
import { DT } from '../../assets/kernel/contracts.js';
import {createDragInput} from '../../assets/battle/drag-input.js';
test('drag follows the original 12/s gain and 16m/s cap; keyboard keeps acceleration', () => {
  const sq = { x: 0, vx: 0, z: 0 };
  moveSquad(sq, { tx: 2.7 }, 10);
  assert.equal(sq.vx, 16);
  assert.equal(sq.x, 16 * DT);
  assert.ok(Math.abs(sq.z - 10 * DT) < 1e-12);
  for(let i=0;i<60;i++) moveSquad(sq,{tx:2.7},0);
  assert.ok(Math.abs(sq.x-2.7)<1e-5);
  const near={x:0,vx:0,z:0};
  moveSquad(near,{tx:0.5},0);
  assert.equal(near.vx,6);
  const edge={x:EDGE,vx:0,z:0};
  moveSquad(edge,{tx:99},0);
  assert.equal(edge.x,EDGE);
  moveSquad(edge,{tx:EDGE-0.5},0);
  assert.equal(edge.vx,-6);
  assert.ok(edge.x<EDGE && edge.x>EDGE-0.5);
  const k={x:0,vx:0,z:0};
  moveSquad(k,{dir:1},0);
  assert.ok(k.vx>0 && k.vx<VMAX);
  for(let i=0;i<60;i++) moveSquad(k,{dir:1},0);
  assert.ok(Math.abs(k.vx)<=VMAX+1e-9);
});
test('retained drag target catches up across ticks, release brakes as before', () => {
  const d=createDragInput(),sq={x:0,vx:0,z:0},scale=0.03125;
  const step=()=>{const tx=d.target(sq.x,scale,EDGE);moveSquad(sq,tx===null?{dir:0}:{tx},0);return tx;};
  d.down(1,100);d.move(1,180);
  assert.equal(step(),2.5);
  assert.equal(sq.x,16*DT);
  assert.equal(step(),2.5);
  for(let i=0;i<60;i++)step();
  assert.ok(Math.abs(sq.x-2.5)<1e-5);
  d.move(1,220);step();d.up(1,224);
  assert.equal(step(),3.875);
  assert.equal(d.held,false);
  const x=sq.x,vx=sq.vx;
  assert.equal(step(),null);
  assert.ok(Math.abs(sq.vx-Math.max(0,vx-100*DT))<1e-9);
  assert.ok(sq.x>=x);
  for(let i=0;i<60;i++)step();
  assert.equal(sq.vx,0);
  d.down(2,300);d.move(2,310);
  const before=sq.x;
  assert.ok(Math.abs(step()-Math.min(EDGE,before+10*scale))<1e-9);
});
test('retained target clamps at road edge and clear/discard remove stale target',()=>{
  const d=createDragInput();
  d.down(1,100);d.move(1,500);
  assert.equal(d.target(0,0.03125,EDGE),EDGE);
  d.move(1,490);
  assert.equal(d.target(0,0.03125,EDGE),EDGE-0.3125);
  d.discard();
  assert.equal(d.target(1,0.03125,EDGE),1);
  d.clear();
  assert.equal(d.target(0,0.03125,EDGE),null);
});
test('drag handoff, cancel and clear cannot jump or replay stale input', () => {
  const d=createDragInput();
  d.down(1,100);d.move(1,120);d.down(2,300);d.move(2,310);
  assert.equal(d.take(),30);
  d.move(1,150);d.up(2,315);
  assert.equal(d.take(),5);
  d.move(1,145);d.up(1,undefined);
  assert.equal(d.take(),-5);
  assert.equal(d.take(),null);
  d.down(3,200);d.move(3,250);d.clear();
  assert.equal(d.take(),null);
  d.down(4,200);d.move(4,250);d.discard();
  assert.equal(d.take(),0);
});

// BT-C follow-up: explicit encounters, not a difficulty-tag heuristic.
test('C1 boss identity follows story exceptions, every other stage uses regional midboss', () => {
  const names=['desert','snow','city','forest','lava','park'];
  const mids=['mid-lost-giant','mid-yeti','mid-demolition','mid-mycelium','mid-coal','mid-conductor'];
  const encounters=new Set([5,10,20,25,30,40,45,50,60,65,71,80,85,91,100,106,110,15,35,55,75,95,115]);
  for(let L=1;L<=W.C1_LEVELS;L++){
    const w=W.worldOf(L), named=encounters.has(L);
    assert.equal(W.c1BossDef(L),'bboss:'+(W.isWorldEnd(L)?names[w]+'-king':named?names[w]:mids[w]),'L'+L);
    assert.equal(W.isKingBossDef(W.c1BossDef(L)),W.isWorldEnd(L));
    assert.equal(W.isMidBossDef(W.c1BossDef(L)),!named);
    assert.equal(Boolean(W.midBossLabel(W.c1BossDef(L))),!named);
  }
  assert.equal(W.c1BossDef(1,2),null);
  assert.equal(W.c1BossDef(116),null);
  assert.equal(W.c1BossDef(0),null);
  assert.equal(W.c1BossDef(1.5),null);
});
