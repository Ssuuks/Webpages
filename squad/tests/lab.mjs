/* node --test squad/tests/lab.mjs — 원정 유물 풀 · 연구소(PLAN.md 8-E2 · 8-E3) */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as C from '../assets/core.js';
import * as R from '../assets/roster.js';

const base = (x = {}) => ({
  seed: 11, start: C.START_N, fire: 10, hero: { id: 'mungchi', lv: 5 }, build: 2, unl: 3,
  ammoOpen: R.AMMO_IDS2.slice(), relicsOpen: R.RELIC_IDS.filter((id) => !R.RELIC_CUT.includes(id)), ...x,
});
const offers = (seed, seg, extra = {}) => {
  const s = C.newEndless(base({ seed, ...extra }));
  s.endless.seg = seg;
  return C.relicOfferFor(s).map((x) => x.r);
};

test('선택 필드 없음: 옵션 0과 유물 없는 판은 지문 그대로, dawn 필드가 생기지 않는다', () => {
  const a = C.newEndless(base());
  const zero = C.newEndless(base({ dawn: 0 }));
  assert.equal(a.endless.dawn, undefined);
  assert.equal(zero.endless.dawn, undefined);
  assert.equal(C.stateHash(a), C.stateHash(zero));
  const plain = C.newEndless(base({ unl: 2 }));
  const ignored = C.newEndless(base({ unl: 2, dawn: 1 }));
  assert.equal(ignored.endless.dawn, undefined);
  assert.equal(C.stateHash(plain), C.stateHash(ignored));
});

test('선택 필드 있음: dawn이 지문에 들고 같은 옵션은 틱을 진행해도 결정적이다', () => {
  const a = C.newEndless(base({ dawn: 1 }));
  const b = C.newEndless(base({ dawn: 1 }));
  const plain = C.newEndless(base());
  assert.equal(a.endless.dawn, 1);
  assert.notEqual(C.stateHash(a), C.stateHash(plain));
  assert.equal(C.stateHash(a), C.stateHash(b));
  for (let i = 0; i < 8; i++) { C.step(a, { dir: 0 }); C.step(b, { dir: 0 }); }
  assert.equal(C.stateHash(a), C.stateHash(b));
});

test('정예 뒤: 새벽이 온 0~2 지역 유물을 한 장 보장하고 기존 풀에서 나머지를 채운다', () => {
  assert.equal(C.segInfo(3).tag, 'hard');
  for (let seed = 0; seed < 20; seed++) {
    const got = offers(seed + 1, 3, { dawn: 1 });
    assert.equal(got.length, 3);
    const regional = got.filter((id) => (R.RELIC_REGION[id] ?? 9) < 3).length;
    assert.ok(regional >= 1, `${seed}: ${got}`);
    assert.ok(got.every((id) => R.RELIC_IDS.includes(id)), `${seed}: ${got}`);
  }
  assert.ok(Array.from({ length: 20 }, (_, seed) => offers(seed + 1, 3)).flat().some((id) => (R.RELIC_REGION[id] ?? 9) >= 3));
});

test('정예 뒤 모자란 때: 지역 한 장을 보장하고 원래 섞기 풀에서 채우며 같은 갈래는 둘까지', () => {
  const got = offers(22, 3, { dawn: 1, relics: ['boots', 'hoard', 'cryo', 'ward'] });
  const plain = offers(22, 3, { relics: ['boots', 'hoard', 'cryo', 'ward'] });
  assert.equal(got.length, 3);
  assert.ok(got.some((id) => (R.RELIC_REGION[id] ?? 9) < 3), got.join(','));
  assert.ok(got.filter((id) => plain.includes(id)).length >= 2, `${plain} -> ${got}`);
  const tribes = {};
  for (const id of got) { const tribe = R.RELICS[id].tribe || id; tribes[tribe] = (tribes[tribe] || 0) + 1; }
  assert.ok(Object.values(tribes).every((n) => n <= 2));
});

test('대왕 뒤: 여섯 지역 모두가 앞순위에 들고 3~5 지역 유물도 나온다', () => {
  assert.equal(C.segInfo(6).tag, 'super');
  const got = Array.from({ length: 30 }, (_, seed) => offers(seed + 1, 6, { dawn: 1 })).flat();
  assert.ok(got.some((id) => (R.RELIC_REGION[id] ?? 9) >= 3));
});

test('정예 뒤: 남은 새벽 지역 후보가 없으면 원래 유물 순서를 쓴다', () => {
  const make = (dawn) => {
    const s = C.newEndless(base({ seed: 22, ...(dawn ? { dawn: 1 } : {}) }));
    s.endless.seg = 3;
    // 개편 판은 유물을 다섯 개까지만 가질 수 있어, 여섯 정예 지역 유물을 전부 소지할 수는 없다.
    // 열린 풀에 지역 유물을 모두 뺀 상태로 보장 후보가 비었을 때의 폴백을 확인한다.
    s.endless.relicsOpen = R.RELIC_IDS.filter((id) => (R.RELIC_REGION[id] ?? 9) >= 3);
    return C.relicOfferFor(s).map((x) => x.r);
  };
  assert.deepEqual(make(true), make(false));
});

test('64시드 비교 통과: 실제 원정에 dawn을 연결한다', async () => {
  const main = await readFile(new URL('../assets/main.js', import.meta.url), 'utf8');
  assert.match(main, /build: 2, dawn: 1/);
});
