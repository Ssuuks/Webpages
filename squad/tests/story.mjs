/* node --test squad/tests/story.mjs — 이야기(PLAN.md 단계 2 · STORY.md 3.4 · 6.4 · 10.4): 장면 조건 · 옛 저장 · 녹음 조각 · 기억할 이름 · 주민 명부 · 저장 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as S from '../assets/store.js';
import * as Y from '../assets/story.js';

const L60 = S.CYCLE_LEVELS;
/* 회차 1을 레벨 top까지 깬 저장(별 s) */
function upTo(top, s = 1) {
  const d = S.normalize(S.defaults());
  d.maxL = top + 1; d.cur = Math.min(L60, top + 1);
  for (let L = 1; L <= top; L++) d.stars[L] = s;
  return S.normalize(d);
}
/* 1회차를 끝내고 2회차를 top까지 */
function c2(top) {
  const d = upTo(L60);
  d.cycle = 2;
  d.cyc = { 2: { maxL: top + 1, cur: Math.min(L60, top + 1), stars: {}, best: {}, fails: {} } };
  for (let L = 1; L <= top; L++) d.cyc[2].stars[L] = 1;
  return S.normalize(d);
}

test('장면: id가 겹치지 않고, 말하는 사람은 모두 있고, 줄이 비지 않는다', () => {
  assert.equal(new Set(Y.SCENE_IDS).size, Y.SCENES.length);
  const d = c2(L60);
  for (const sc of Y.SCENES) {
    const lines = Y.sceneLines(d, sc);
    assert.ok(lines.length >= 1 && lines.length <= 16, `${sc.id}: ${lines.length}줄`);
    if (sc.weight === 'big') assert.ok(sc.lines.length >= 5, `${sc.id}: 큰 사건은 5줄 이상`);
    for (const [who, text] of lines) {
      assert.ok(who === '' || Y.SPEAKERS[who], `${sc.id}: ${who}`);
      assert.ok(typeof text === 'string' && text.length > 0 && text.length < 140, `${sc.id}: 줄 길이`);
    }
  }
  for (const t of Y.TAPES) for (const [who] of t.lines) assert.ok(who === '' || Y.SPEAKERS[who], `조각 ${t.n}: ${who}`);
});

test('장면 조건: 새 저장은 프롤로그만, 진행하면 그 자리의 장면이 차례로 열린다', () => {
  const d = S.normalize(S.defaults());
  assert.deepEqual(Y.dueScenes(d).map((s) => s.id), ['prologue']);
  Y.markSeen(d, 'prologue');
  assert.deepEqual(Y.dueScenes(d), []);
  assert.deepEqual(Y.dueScenes(upTo(9)).map((s) => s.id), ['prologue'], 'L10을 깨기 전에는 새벽이 없다');
  assert.deepEqual(Y.dueScenes(upTo(10)).map((s) => s.id), ['prologue', 'c1d1']);
  assert.ok(!Y.dueScenes(upTo(54)).some((s) => s.id === 'c1L56'));
  assert.ok(Y.dueScenes(upTo(55)).some((s) => s.id === 'c1L56'), 'L56에 닿으면(L55를 깨면) 뭉치의 고백');
  const end = upTo(L60);
  assert.ok(Y.dueScenes(end).some((s) => s.id === 'c1end'));
  assert.ok(!Y.dueScenes(end).some((s) => s.id === 'c2pro'), '2회차를 시작하기 전에는 2회차 프롤로그가 없다');
  end.cycle = 2;
  assert.ok(Y.dueScenes(end).some((s) => s.id === 'c2pro'));
  const ids = Y.dueScenes(c2(L60)).map((s) => s.id);
  assert.ok(ids.includes('c2ch3') && ids.includes('c2ch4') && ids.includes('c2L56') && ids.includes('c2end'));
  assert.deepEqual(ids, Y.SCENE_IDS.filter((id) => ids.includes(id)), '장면은 SCENES 차례대로');
});

test('옛 저장: 이미 지난 장면은 본 것으로 치고(지난 이야기에 남는다), 새로 열리는 장면만 보인다', () => {
  const d = upTo(23);
  assert.equal(d.story.init, 0, '옛 저장은 init 0(이야기가 생긴 뒤 처음 연다)');
  assert.equal(Y.markPast(d), 3);
  assert.deepEqual(d.story.seen, ['prologue', 'c1d1', 'c1d2']);
  assert.deepEqual(Y.dueScenes(d), []);
  assert.deepEqual(Y.pastScenes(d).map((s) => s.id), ['prologue', 'c1d1', 'c1d2']);
  d.maxL = 31;
  assert.deepEqual(Y.dueScenes(d).map((s) => s.id), ['c1d3']);
});

test('녹음 조각: 2회차 대왕마다 하나, 조각 1 · 2는 3장 끝까지 잡음뿐', () => {
  assert.equal(Y.tapesOf(c2(9)).length, 0);
  const a = c2(20);
  assert.deepEqual(Y.tapesOf(a).map((t) => [t.n, t.clear]), [[1, false], [2, false]]);
  assert.deepEqual(Y.tapeLines(a, 1), Y.NOISE);
  const b = c2(30);
  assert.deepEqual(Y.tapesOf(b).map((t) => t.clear), [true, true, true]);
  assert.deepEqual(Y.tapeLines(b, 2), Y.TAPES[1].lines);
  assert.equal(Y.tapesOf(c2(L60)).length, 6);
  // 조각이 붙은 장면은 조각을 앞에
  const sc = Y.SCENES.find((s) => s.id === 'c2d1');
  assert.match(Y.sceneLines(a, sc)[0][1], /녹음 조각 1/);
});

test('기억할 이름: 1회차는 장마다 돌아오지 못한 사람, 2회차는 그날 밤의 41명(일곱씩 · 6장 여섯)', () => {
  assert.equal(Y.NAMES41.length, 41);
  assert.equal(new Set(Y.NAMES41).size, 41, '이름이 겹치지 않는다');
  assert.equal(Y.rememberOf(upTo(9)).length, 0);
  assert.equal(Y.rememberOf(upTo(30)).length, 3);
  const all = Y.rememberOf(c2(L60));
  assert.equal(all.filter((m) => m.c === 1).length, 5, '1회차 6장(엔딩)은 탈이 비어 있었다');
  assert.equal(all.filter((m) => m.c === 2).length, 41);
  assert.equal(Y.rememberOf(c2(10)).filter((m) => m.c === 2).length, 7);
  assert.equal(Y.rememberOf(c2(50)).filter((m) => m.c === 2).length, 35);
});

test('주민 명부: 깬 레벨마다 한 사람, 같은 저장이면 늘 같고, 대장 기록은 처음 깬 대장 하나', () => {
  const d = upTo(12);
  assert.equal(Y.rollOf(d).length, 12);
  assert.deepEqual(Y.rollOf(d), Y.rollOf(S.normalize(JSON.parse(JSON.stringify(d)))), '같은 저장 → 같은 명부');
  const r10 = Y.residentOf(1, 10, 'bori');
  assert.equal(r10.state, '변이체에서 돌아온 사람');
  assert.equal(r10.how, '금관을 부숴서 깨웠다');
  assert.equal(Y.residentOf(1, 3, 'bori').how, '치료해서 깨웠다');
  assert.equal(Y.residentOf(1, 3, 'cmd').how, '지휘관이 수를 세어 깨웠다');
  assert.match(Y.residentOf(1, 23, 'nabi').where, /^무너진 도시 · /);
  assert.equal(Y.leadOf(d, 1, 5), 'mungchi', '옛 저장의 지난 레벨은 뭉치');
  assert.equal(Y.noteLead(d, 1, 13, 'nabi'), true);
  assert.equal(Y.noteLead(d, 1, 13, 'bori'), false, '처음 깬 대장만');
  assert.equal(Y.leadOf(d, 1, 13), 'nabi');
  assert.equal(Y.noteLead(d, 3, 1, 'bori'), false, '3회차부터(순찰)는 명부에 안 적는다');
  assert.equal(Y.noteLead(d, 1, 14, ''), true);
  assert.equal(d.roll[1][14], 'cmd');
  // 1 · 2회차를 다 하면 120명
  assert.equal(Y.rollOf(c2(L60)).length, 120);
  // 이름은 꽤 고르게 흩어진다(같은 이름이 몰리지 않는다)
  const names = new Set(Y.rollOf(c2(L60)).map((r) => r.name));
  assert.ok(names.size >= 90, `이름 ${names.size}가지`);
});

test('저장: story · roll은 필드 추가만, 모르는 값은 버리고 더 새 탭의 칸은 지킨다', () => {
  const d = S.normalize({ ...S.defaults(), story: { seen: ['prologue', 'prologue', 7, 'x'.repeat(40)], init: 1, more: 'keep' }, roll: { 1: { 2: 'bori', x: 'y', 3: 5 }, z: {}, 2: [] } });
  assert.deepEqual(d.story.seen, ['prologue']);
  assert.equal(d.story.init, 1);
  assert.equal(d.story.more, 'keep');
  assert.deepEqual(d.roll, { 1: { 2: 'bori' } });
  const old = S.defaults(); delete old.story; delete old.roll;
  const n = S.normalize(old);
  assert.deepEqual(n.story, { seen: [], init: 0 });
  assert.deepEqual(n.roll, {});
  assert.deepEqual(S.normalize({ ...S.defaults(), story: [], roll: 'x' }).story, { seen: [], init: 0 });
});

test('화면 · 캐시: story.js는 SHELL에 있고, 판 규칙은 이야기를 모르고, 장면은 판 밖에서만 연다', () => {
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.ok(sw.includes("'./assets/story.js'"));
  const core = fs.readFileSync(new URL('../assets/core.js', import.meta.url), 'utf8');
  assert.ok(!/story/i.test(core.replace(/history/gi, '')), 'core.js에 이야기가 새지 않는다');
  const main = fs.readFileSync(new URL('../assets/main.js', import.meta.url), 'utf8');
  assert.ok(/function tryStart\(L, opts = \{\}\) \{\s*if \(modalOpen\(\)\) return;\s*if \(playDue\(/.test(main), '레벨 카드 앞에 장면');
  assert.ok(/if \(mode === 'play' \|\| mode === 'pause' \|\| mode === 'pick'\) return false;/.test(main), '판 안에서는 장면을 열지 않는다');
  assert.ok(/if \(!prevStars\) noteLead\(data, cyc, L,/.test(main), '명부는 첫 클리어에만 적는다');
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  for (const id of ['scrStory', 'storySkip', 'storyText', 'scrRoll', 'rollList', 'btnRoll']) assert.ok(html.includes(`id="${id}"`), id);
});
