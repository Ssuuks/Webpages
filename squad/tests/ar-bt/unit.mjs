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
import { normalize, endedCycles, cycLevels } from '../../assets/store.js';
import { syncDefense } from '../../assets/defense.js';
import { raidDue } from '../../assets/guard.js';
import { settleDue } from '../../assets/chronicle.js';

const ops = (lv) => new Set(lv.rows.flatMap((r) => (r.cells || []).map((c) => c.op)));
const join = (maxLevel, stars = 0) => {
  const r = reduceRoster(catalog, createRoster(), facts({ maxLevel, stars }), { type: 'join-progress', autoLead: true }, port(wallet()), { revision: 0 });
  assert.equal(r.ok, true, JSON.stringify(r));
  return r.outcome;
};
const save = (maxL) => normalize({ plays: 1, coins: 100, maxL, story: { seen: [] }, stars: Object.fromEntries(Array.from({ length: maxL - 1 }, (_, i) => [i + 1, 1])) });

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
  assert.equal(cycLevels(1), 115); assert.equal(cycLevels(2), 60);
  // 판 구성(태그)은 보정표가 만들어진 식 그대로 — 바꾸면 보정 행과 판이 어긋난다
  assert.equal(levelTag(10).tag, 'super'); assert.equal(levelTag(15).tag, 'hard'); assert.equal(levelTag(16).tag, 'rest');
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
  assert.equal(settleDue(save(15)), false);
  assert.equal(settleDue(save(16)), true);
});

test('첫 경보는 P02 L5(전역 20) 승리 뒤, 그 전에는 방어가 오지 않는다', () => {
  for (const maxL of [2, 16, 20]) { const d = save(maxL); syncDefense(d); assert.equal(raidDue(d), null, 'no raid at maxL ' + maxL); }
  const d = save(21); syncDefense(d);
  const due = raidDue(d);
  assert.ok(due); assert.equal(due.k, 1); assert.equal(due.c, 1);
  assert.deepEqual(W.RAID_AT.slice(0, 3), [20, 25, 30]);
});

test('1회차 끝은 L115 승리: 그 전에는 끝난 회차가 없다', () => {
  assert.equal(endedCycles(save(115)), 0);
  assert.equal(endedCycles(save(116)), 1);
});
