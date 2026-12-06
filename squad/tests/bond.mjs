/* node --test squad/tests/bond.mjs — 인연 · 광장 방문(STORY.md 10.2 · PLAN.md 6a-E2) */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as R from '../assets/roster.js';
import * as S from '../assets/store.js';
import * as T from '../assets/story.js';
import * as K from '../assets/chronicle.js';
import * as B from '../assets/bond.js';
import * as V from '../assets/village.js';

const SRC = (f) => fs.readFileSync(new URL(`../assets/${f}`, import.meta.url), 'utf8');
const n = (o) => S.normalize(o);
const joinedSave = (maxL = 4, extra = {}) => n({ maxL, ...extra });
const cleanBond = () => ({ p: 0, s: 0, t: -1, q: 0 });

test('저장 모양: town 알림 · 새 칸은 옛 저장에도 맞추고 bond는 합류 동료만 둔다', () => {
  const fresh = n(S.defaults());
  assert.deepEqual(fresh.bond, {});
  assert.deepEqual(fresh.town, { day: 0, news: [], place: {}, buy: {}, found: {}, mig: 0, wait: 0, fest: -1 });

  const old = joinedSave(4);
  assert.deepEqual(old.bond.mungchi, { ...cleanBond(), s: 1 });
  assert.deepEqual(old.bond.fox, { ...cleanBond(), s: 1 });
  assert.deepEqual(old.town.news, []);

  const current = joinedSave(4, { bond: {} });
  assert.deepEqual(current.bond.mungchi, cleanBond());
  assert.deepEqual(current.bond.fox, cleanBond());
  assert.deepEqual(current.town.news, []);
  assert.deepEqual(n(current), n(n(current)));

  const news = Array.from({ length: 9 }, (_, i) => ({ k: 'k' + i, i }));
  const normalized = n({ ...S.defaults(), town: { day: 7, news } });
  assert.deepEqual(normalized.town.news, news.slice(-8));
  assert.deepEqual(n({ ...S.defaults(), town: { day: 0, news: 'bad' } }).town.news, []);

  const bad = joinedSave(4, { bond: {
    mungchi: { p: -5, s: 9, t: 'x', q: -1, future: 'kept' },
    fox: { p: 12, s: 0, t: -1, q: 0 },
    bori: { p: 50, s: 5, t: 2, q: 4 },
    unknown: { p: 9, s: 2, t: 3, q: 1 },
  } });
  assert.deepEqual(bad.bond.mungchi, { p: 0, s: 5, t: -1, q: 0, future: 'kept' });
  assert.equal(bad.bond.fox.p, 12);
  assert.equal(Object.hasOwn(bad.bond, 'bori'), false);
  assert.equal(Object.hasOwn(bad.bond, 'unknown'), false);
});

test('단계: 10 · 30 · 60 · 100점에서 오르고 5단계가 끝이다', () => {
  const d = joinedSave(4, { bond: {} });
  const m = d.bond.mungchi;
  for (const [p, lv] of [[0, 1], [9, 1], [10, 2], [59, 3], [60, 4], [100, 5], [9999, 5]]) {
    m.p = p;
    assert.equal(B.bondLv(d, 'mungchi'), lv, `p=${p}`);
  }
  assert.equal(B.bondLv(d, 'nabi'), 0);
});

test('함께 출격: 대장 +2 · 지원 +1, 중복 지원과 미합류 동료는 제외한다', () => {
  const d = joinedSave(4, { bond: {} });
  V.onFinish(d, { paid: true, lead: 'mungchi', sup: ['fox', 'fox', 'nabi'] });
  assert.equal(d.bond.mungchi.p, 2);
  assert.equal(d.bond.fox.p, 1);
  assert.equal(Object.hasOwn(d.bond, 'nabi'), false);
  const before = JSON.stringify(d.bond);
  V.onFinish(d, { paid: false, lead: 'mungchi', sup: ['fox'] });
  assert.equal(JSON.stringify(d.bond), before);
});

test('단계 알림: 닫힌 대사 앞에서 멈추고 장면을 본 뒤 이어서 내며 반복 호출은 멱등이다', () => {
  const d = joinedSave(4, { bond: { mungchi: { p: 9, s: 1, t: -1, q: 0 }, fox: { p: 0, s: 1, t: -1, q: 0 } } });
  const out = V.onFinish(d, { paid: true, lead: 'mungchi', sup: [] });
  assert.deepEqual(out.news, [{ k: 'bond', id: 'mungchi', lv: 2 }]);
  assert.equal(d.bond.mungchi.s, 2);

  d.bond.mungchi.p = 100;
  let news = [];
  assert.equal(B.syncBond(d, news), true);
  assert.deepEqual(news, [{ k: 'bond', id: 'mungchi', lv: 3 }]);
  assert.equal(d.bond.mungchi.s, 3);
  K.markSeen(d, 'confession');
  news = [];
  assert.equal(B.syncBond(d, news), true);
  assert.deepEqual(news, [
    { k: 'bond', id: 'mungchi', lv: 4 },
    { k: 'bond', id: 'mungchi', lv: 5 },
  ]);
  assert.equal(d.bond.mungchi.s, 5);
  news = [];
  assert.equal(B.syncBond(d, news), false);
  assert.deepEqual(news, []);
});

test('광장: L2 뒤에 열리고 방문자는 날짜에 따라 결정되며 자리가 있다', () => {
  const closed = joinedSave(2, { bond: {} });
  assert.deepEqual(B.plazaInfo(closed), { open: false, day: 0, who: [] });

  const two = joinedSave(4, { bond: {} });
  assert.equal(B.plazaInfo(two).open, true);
  assert.equal(B.plazaInfo(two).who.length, 1);
  const many = joinedSave(15, { bond: {} });
  const first = B.plazaInfo(many);
  assert.equal(first.who.length, 2);
  assert.notEqual(first.who[0].id, first.who[1].id);
  assert.deepEqual(B.plazaInfo(many), first);
  for (const visitor of first.who) {
    assert.ok(T.PLAZA_SPOTS.includes(visitor.spot));
    assert.ok(T.PLAZA_LINES[visitor.id].some((line) => line.text === visitor.line));
  }
  const ids = new Set();
  for (let day = 0; day < 40; day++) {
    many.town.day = day;
    for (const who of B.plazaInfo(many).who) ids.add(who.id);
  }
  assert.ok(ids.size > 1, '방문자가 한 동료로만 고정되지 않는다');
});

test('광장 누르기: 하루 한 번만 점수를 얻고 다음 날 다시 누를 수 있다', () => {
  const d = joinedSave(4, { bond: {} });
  const id = B.plazaInfo(d).who[0].id;
  const before = d.bond[id].p;
  const tapped = B.tapPlaza(d, id);
  assert.equal(tapped.ok, true);
  assert.equal(d.bond[id].p, before + 1);
  assert.equal(B.plazaInfo(d).who.find((x) => x.id === id).tapped, true);
  assert.deepEqual(B.tapPlaza(d, id), { ok: false, why: '오늘은 벌써 이야기했어요' });
  const absent = R.MATE_IDS.find((mate) => !B.plazaInfo(d).who.some((x) => x.id === mate));
  const unchanged = JSON.stringify(d.bond);
  assert.equal(B.tapPlaza(d, absent).ok, false);
  assert.equal(JSON.stringify(d.bond), unchanged);

  let nextId = '';
  for (let day = 1; day < 100 && !nextId; day++) {
    d.town.day = day;
    nextId = B.plazaInfo(d).who.find((x) => x.id === id)?.id || '';
  }
  assert.equal(nextId, id, '테스트 기간 안에 다음 방문 날을 찾는다');
  assert.equal(B.tapPlaza(d, id).ok, true);
});

test('광장 대사 조건: 짤랑이가 합류하기 전에는 뭉치의 짝 대사가 나오지 않는다', () => {
  const d = joinedSave(53, { bond: {} });
  for (let day = 0; day < 60; day++) {
    d.town.day = day;
    const who = B.plazaInfo(d).who.find((x) => x.id === 'mungchi');
    if (who) assert.ok(!T.PLAZA_LINES.mungchi.some((line) => line.mate === 'puppy' && line.text === who.line));
  }
});

test('글: 동료 아홉의 단계 · 광장 대사 조건이 유효하고 화면 문구가 이름과 단계를 쓴다', () => {
  const sceneIds = new Set(T.SCENES.map((scene) => scene.id));
  for (const id of R.MATE_IDS) {
    assert.equal(T.BOND_LINES[id].length, 5, id);
    assert.ok(T.PLAZA_LINES[id].length >= 3, id);
    for (const line of [...T.BOND_LINES[id], ...T.PLAZA_LINES[id]]) {
      if (line.need) assert.ok(sceneIds.has(line.need), `${id} need=${line.need}`);
      if (line.mate) assert.ok(R.MATES[line.mate], `${id} mate=${line.mate}`);
    }
  }
  const text = B.newsText({ k: 'bond', id: 'bori', lv: 2 });
  assert.match(text, /보리/);
  assert.match(text, /믿는 동료/);
  assert.equal(B.newsText({ k: 'unknown' }), '');
});

test('연결: main.js가 마을 흐름을 부르고 새 모듈을 내보낸다', () => {
  const main = SRC('main.js');
  assert.ok((main.match(/onBoot\(data\)/g) || []).length >= 2);
  assert.match(main, /onBegin\(data, run\)/);
  assert.match(main, /onFinish\(data, \{/);
  assert.match(main, /onEndless\(data, \{/);
  assert.match(main, /townNews\(data, 1\)/);
  assert.match(main, /village: \{ plaza:/);
  assert.equal(typeof V.onBoot, 'function');
});
