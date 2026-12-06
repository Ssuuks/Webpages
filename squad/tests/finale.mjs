/* node --test squad/tests/finale.mjs — 진보스 띠 글 · 패턴 띠 · 엔딩 불꽃 · 경기장 한 줄(9-E1) */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as R from '../assets/roster.js';
import * as S from '../assets/story.js';
import * as K from '../assets/chronicle.js';

const SRC = (f) => fs.readFileSync(new URL(`../assets/${f}`, import.meta.url), 'utf8');
const ending2 = S.SCENES.find((sc) => sc.id === 'ending2');

test('밤 방송 띠 글은 2회차 L60에만 나오고 나머지는 지역 보스 글을 쓴다', () => {
  const band = K.bossBand(2, 60, 'super');
  assert.deepEqual({ name: band.name, kind: band.kind, title: band.title, line: band.line }, {
    name: S.NIGHT_BOSS.name, kind: S.NIGHT_BOSS.kind, title: S.NIGHT_BOSS.title, line: S.NIGHT_BOSS.line,
  });
  for (const cycle of [1, 3]) assert.equal(K.bossBand(cycle, 60, 'super').name, R.bossNameOf(60, 'super'));
  assert.equal(K.bossBand(2, 50, 'super').title, R.BIOMES[4].boss.title);
});

test('밤 방송의 다섯 패턴 이름만 바뀌고 다른 패턴은 원래 이름을 쓴다', () => {
  for (const [id, name] of Object.entries({ slam: '바퀴', volley: '불꽃 발사대', line: '퍼레이드 줄', charge: '행진', wide: '방송 파동' })) {
    assert.equal(K.patName(2, 60, id), name);
  }
  assert.equal(K.patName(2, 60, 'double'), R.BOSS_PAT.double.name);
  assert.equal(K.patName(2, 59, 'slam'), '내려찍기');
  assert.equal(K.patName(1, 60, 'slam'), '내려찍기');
});

test('엔딩 불꽃은 합류한 3단계 이상 동료 중 점수가 가장 높은 동료와 본다', () => {
  const noBond = { mates: { mungchi: {} } };
  assert.equal(K.fireLine(noBond), null);
  const base = K.linesOf(ending2);
  const untouched = K.linesOf(ending2, noBond);
  assert.deepEqual(untouched, base);
  const boriWins = {
    mates: { bori: {}, mungchi: {} },
    bond: { bori: { s: 3, p: 40 }, mungchi: { s: 2, p: 90 } },
  };
  assert.deepEqual(K.fireLine(boriWins), { who: 'narr', text: S.FIRE_LINES.bori, id: 'bori' });
  const tie = {
    mates: { bori: {}, fox: {} },
    bond: { bori: { s: 3, p: 40 }, fox: { s: 3, p: 40 } },
  };
  const expected = [ 'bori', 'fox' ].sort((a, b) => R.MATE_IDS.indexOf(a) - R.MATE_IDS.indexOf(b))[0];
  assert.equal(K.fireLine(tie).id, expected);
  const lines = K.linesOf(ending2, tie);
  assert.equal(lines.length, base.length);
  const fireIndex = base.findIndex((ln) => ln.fire);
  assert.notEqual(fireIndex, -1);
  assert.deepEqual(lines[fireIndex], { who: 'narr', text: S.FIRE_LINES[expected], fire: true });
  for (let i = 0; i < lines.length; i++) if (i !== fireIndex) assert.deepEqual(lines[i], base[i]);
  assert.deepEqual(K.linesOf(ending2), base);
});

test('2회차 정예·대왕 경기장 한 줄은 지역·난이도에 맞고 다른 때는 없다', () => {
  assert.equal(K.arenaLine(2, 5, 'hard').name, '꼬마 도깨비');
  assert.equal(K.arenaLine(2, 60, 'super').name, '');
  assert.equal(K.arenaLine(1, 5, 'hard'), null);
  assert.equal(K.arenaLine(2, 7, ''), null);
});

test('불꽃 아홉 줄과 경기장 여섯 지역 글이 있고 ending2에 선택 줄이 하나다', () => {
  assert.deepEqual(Object.keys(S.FIRE_LINES).sort(), R.MATE_IDS.slice().sort());
  assert.equal(S.ARENA_LINES.length, 6);
  assert.ok(S.ARENA_LINES.every((row) => row.hard && row.super));
  assert.equal(ending2.lines.filter((ln) => ln.fire).length, 1);
});

test('main.js가 띠 글·패턴·경기장 함수를 연결한다', () => {
  const main = SRC('main.js');
  assert.ok(main.includes('bossBand('));
  assert.ok(main.includes('patName('));
  assert.ok(main.includes('arenaLine('));
  assert.ok(!main.includes('BOSS_PAT[p.k] ? BOSS_PAT[p.k].name'));
});
