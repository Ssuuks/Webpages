/* node --test squad/tests/scar.mjs — 방어 시설 밖 침식 흔적(STORY.md 7.8 — 7-E3) */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../assets/store.js';
import * as D from '../assets/defense.js';
import * as Deco from '../assets/deco.js';
import * as Q from '../assets/quest.js';
import * as Town from '../assets/town.js';
import * as V from '../assets/village.js';

const n = (o) => S.normalize(o);
function ended() {
  const d = n({ maxL: 61, stars: {} });
  D.syncDefense(d);
  d.guard.units = [];
  return d;
}

test('저장: fort.mark는 SCAR_MORE만 중복 없이 남기고 빈 칸·옛 저장은 칸을 만들지 않는다', () => {
  const d = n({ fort: { mark: ['shop', 'shop', 'x', 'diner'], fixed: { diner: 1, x: 1 } } });
  assert.deepEqual(d.fort.mark, ['shop', 'diner']);
  assert.deepEqual(d.fort.fixed, { diner: 1 });
  assert.deepEqual(n(d).fort, d.fort);
  const empty = n({ fort: { mark: [] } });
  assert.equal(Object.hasOwn(empty.fort, 'mark'), false);
  const old = n({ maxL: 40 });
  assert.equal(Object.hasOwn(old.fort, 'mark'), false);
  assert.deepEqual(S.defaults().fort, { fac: {}, scar: [], sleep: 0, fixed: {} });
  assert.deepEqual(S.SCAR_MORE, ['shop', 'quests', 'diner', 'ice', 'works', 'tea', 'spa', 'gift']);
  assert.deepEqual(S.SCAR_MORE.slice(2), Deco.LIFE.map((x) => x.id));
});

test('대상: 새 열린 대상은 fort.mark에, 바리케이드·공병조 차례와 R 문턱은 그대로', () => {
  const d = ended();
  const out = D.applyLoss(d, 1, 3, 0.5, () => 0);
  assert.equal(out.mark, 'shop');
  assert.equal(out.scar, '');
  assert.deepEqual(d.fort.scar, []);
  assert.deepEqual(d.fort.mark, ['shop']);

  const barricade = ended();
  barricade.fort.fac.barricade = 1;
  const hit = D.applyLoss(barricade, 1, 3, 0.5, () => 0);
  assert.equal(hit.scar, 'barricade');
  assert.equal(hit.mark, '');

  const engineer = ended();
  engineer.guard.units = [{ id: 'e', cls: 'engineer', hurt: 0, kit: '' }];
  const blocked = D.applyLoss(engineer, 1, 3, 0.5, () => 0);
  assert.equal(blocked.blocked, 'engineer');
  assert.equal(blocked.mark, '');
  assert.deepEqual(engineer.fort.mark, undefined);

  const shallow = ended();
  const safe = D.applyLoss(shallow, 1, 3, 0.9, () => 0);
  assert.equal(safe.mark, '');
  assert.equal(safe.scar, '');
  assert.deepEqual(shallow.fort.mark, undefined);
});

test('등록이 없으면 옛 방어 시설만 대상으로 하고 등록 함수를 되돌린다', () => {
  const d = ended();
  d.fort.fac = {};
  D.setScarMore(null);
  try {
    const out = D.applyLoss(d, 1, 3, 0.5, () => 0);
    assert.equal(out.scar, '');
    assert.equal(out.mark, '');
    assert.deepEqual(d.fort.mark, undefined);
  } finally {
    D.setScarMore(V.scarMore);
  }
});

test('멈춤: 상점 구입·의뢰 판정은 막히고 생활 시설 단계만 0으로 셈한다', () => {
  const shop = ended();
  shop.coins = 10000;
  shop.raid.done[60] = 'direct';
  shop.fort.mark = ['shop'];
  assert.deepEqual(Deco.buy(shop, 'shop_bench'), { ok: false, why: '침식 흔적 — 방어 시설에서 고치면 다시 열려요' });
  assert.equal(Deco.decoInfo(shop).shop.why, '침식 흔적 — 방어 시설에서 고치면 다시 열려요');

  const board = ended();
  board.fort.mark = ['quests'];
  const res = { mode: 'campaign', paid: true, won: true, cycle: 2, L: 2, prevStars: 0, lead: '', s: { squad: { n: 50, peak: 50 } } };
  assert.equal(Q.boardShut(board, res), true);
  assert.equal(Q.questInfo(board, 2, 2).shut, true);
  assert.equal(Q.questInfo(board, 2, 2).scar, true);
  assert.equal(Q.judgeQuest(board, res), false);
  assert.deepEqual(board.quest, {});

  const life = ended();
  const before = Deco.lifeInfo(life).find((x) => x.id === 'diner');
  assert.equal(before.lv, 1);
  life.fort.mark = ['diner'];
  const after = Deco.lifeInfo(life).find((x) => x.id === 'diner');
  assert.equal(after.lv, 0);
  assert.equal(after.scar, true);
  assert.equal(Deco.joyScore(life), Deco.joyScore({ ...life, fort: { ...life.fort, mark: [] } }) - Deco.DECO.pt.life);
});

test('복구: 방어 시설 흔적부터 걷고, 새 흔적은 고친 기록에 남긴 뒤 mark 칸을 지운다', () => {
  const d = ended();
  d.fort.scar = ['lamp'];
  d.fort.mark = ['diner'];
  assert.equal(D.needRepair(d), true);
  assert.equal(D.repair(d, 'run').fixed, 'lamp');
  assert.deepEqual(d.fort.mark, ['diner']);
  assert.equal(D.repair(d, 'run').fixed, 'diner');
  assert.equal(d.fort.fixed.diner, 1);
  assert.equal(Object.hasOwn(d.fort, 'mark'), false);

  const marked = ended();
  marked.fort.mark = ['shop'];
  assert.equal(D.needRepair(marked), true);
});

test('이름: scarList는 방어 시설부터 이름을 붙이고 SCAR_MORE 생활 시설 순서를 맞춘다', () => {
  const d = ended();
  d.fort.scar = ['lamp'];
  d.fort.mark = ['shop', 'quests', 'diner'];
  assert.deepEqual(Deco.scarList(d), [
    { id: 'lamp', name: '조명등', fac: true },
    { id: 'shop', name: '꾸미기 상점', fac: false },
    { id: 'quests', name: '의뢰 게시판', fac: false },
    { id: 'diner', name: '휴게소 식당', fac: false },
  ]);
  assert.ok(Deco.scarList(d).every((x) => x.name));
});

test('가진 것: 생활 시설 흔적은 저장된 이주민·알린 만족도·주민 수를 줄이지 않는다', () => {
  const d = ended();
  d.town.mig = 12;
  d.town.joy = 2;
  d.town.got ||= {};
  d.town.got.desert_base = 1;
  const before = { mig: d.town.mig, joy: d.town.joy, got: { ...d.town.got }, pop: Town.townPop(d) };
  d.fort.mark = ['diner'];
  assert.equal(d.town.mig, before.mig);
  assert.equal(d.town.joy, before.joy);
  assert.deepEqual(d.town.got, before.got);
  assert.equal(Town.townPop(d), before.pop);
});
