/* node --test squad/tests/guard2.mjs — 다음 행렬 · 정찰 보고 · 주민 명부 수비대 장(STORY.md 6.4 · 7.3 · 7.6) */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../assets/store.js';
import * as G from '../assets/guard.js';
import { RAID } from './archived-pre-e07/core.js';
import { BOSS_PAT } from '../assets/roster.js';
import { GUARD_REC } from '../assets/story.js';

test('다음 행렬: 경보까지 남은 레벨, 회차, 열두 행렬 뒤에는 null', () => {
  const d = S.defaults();
  const first = G.raidNext(d);
  assert.deepEqual(first, { c: 1, k: 1, L: 5, left: 4, name: G.RAID_KINDS[RAID.kinds[0]].name });
  assert.ok(first.name);

  d.maxL = 5;
  assert.deepEqual(G.raidNext(d), { c: 1, k: 2, L: 10, left: 5, name: G.RAID_KINDS[RAID.kinds[1]].name });
  d.maxL = 60;
  assert.equal(G.raidNext(d), null);
  d.maxL = 61;
  const nextCycle = G.raidNext(d);
  assert.deepEqual(nextCycle, { c: 2, k: 1, L: 5, left: 5, name: G.RAID_KINDS[RAID.kinds[0]].name });
  assert.ok(nextCycle.name);
});

test('정찰: 다치지 않은 정찰조만 2회차 패턴 이름을 보고, 1회차에는 패턴이 없다', () => {
  const d = S.defaults();
  assert.deepEqual(G.raidScout(d, 2, 2), { on: false, pats: [] });
  d.guard = { units: [{ cls: 'scout', hurt: 0 }] };
  for (const k of [2, 6, 12]) {
    const first = G.raidScout(d, 2, k);
    assert.equal(first.on, true);
    assert.ok(first.pats.length > 0, `2회차 k${k}`);
    assert.ok(first.pats.every((p) => p.name === BOSS_PAT[p.k].name));
    assert.deepEqual(G.raidScout(d, 2, k), first);
  }
  assert.deepEqual(G.raidScout(d, 1, 2), { on: true, pats: [] });
  d.guard.units[0].hurt = 1;
  assert.deepEqual(G.raidScout(d, 2, 2), { on: false, pats: [] });
});

test('수비대 장: 기록 레벨 차례와 세 특별 기록 글', () => {
  const d = S.defaults();
  assert.deepEqual(G.recList(d), []);
  d.raid.rec = { 10: { p: 1 }, 5: { a: 1, f: 1 } };
  const list = G.recList(d);
  assert.deepEqual(list.map((x) => x.L), [5, 10]);
  assert.deepEqual(list.map((x) => x.got), [['a', 'f'], ['p']]);
  assert.ok(list.every((x) => x.name));
  assert.ok(GUARD_REC.p && GUARD_REC.a && GUARD_REC.f);
  assert.deepEqual(GUARD_REC, {
    p: '완벽 방어 — 한 명도 흩어지지 않은 밤',
    a: '아슬아슬 — 마지막 몇 명이 지킨 밤',
    f: '우두머리 빨리 잡기 — 일찍 끝난 밤',
  });
  assert.ok(Object.values(GUARD_REC).every((line) => line.length <= 30));
});

test('세 함수는 저장을 바꾸지 않는다', () => {
  const d = S.defaults();
  d.maxL = 61;
  d.cyc[2] = { maxL: 20, cur: 20, stars: {}, best: {}, fails: {} };
  d.guard = { units: [{ cls: 'scout', hurt: 0 }] };
  d.raid.rec = { 10: { p: 1 }, 5: { a: 1, f: 1 } };
  const before = JSON.stringify(d);
  G.raidNext(d);
  G.raidScout(d, 2, 2);
  G.recList(d);
  assert.equal(JSON.stringify(d), before);
});
