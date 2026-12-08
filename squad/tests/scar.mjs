/* node --test squad/tests/scar.mjs — 확대 침식 비활성 및 옛 저장 호환(10-E1) */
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

test('대상: 새 확대 침식 없음, 바리케이드·공병조 차례와 R 문턱은 그대로', () => {
  const d = ended();
  assert.equal(D.facLv(d, 'tower'), 1);
  const out = D.applyLoss(d, 1, 3, 0.5, () => 0);
  assert.equal(out.mark, '');
  assert.equal(out.scar, 'tower');
  assert.deepEqual(d.fort.scar, ['tower']);
  assert.equal(d.fort.mark, undefined);

  const barricade = ended();
  barricade.fort.fac.barricade = 1;
  const hit = D.applyLoss(barricade, 1, 3, 0.5, () => 0);
  assert.equal(hit.scar, 'barricade');
  assert.equal(hit.mark, '');

  const engineer = ended();
  engineer.fort.fac.lamp = 1;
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

test('옛 등록 API로도 확대 침식을 재활성화할 수 없다', () => {
  const d = ended();
  d.fort.fac = {};
  D.setScarMore(() => ['shop', 'quests', 'diner']);
  assert.deepEqual(V.scarMore(d), []);
  try {
    const out = D.applyLoss(d, 1, 3, 0.5, () => 0);
    assert.equal(out.scar, '');
    assert.equal(out.mark, '');
    assert.deepEqual(d.fort.mark, undefined);
  } finally {
    D.setScarMore(V.scarMore);
  }
});

test('옛 mark가 있어도 상점·의뢰·생활 시설은 정상 이용', () => {
  const shop = ended();
  shop.coins = 10000;
  shop.raid.done[60] = 'direct';
  shop.fort.mark = ['shop'];
  assert.equal(Deco.buy(shop, 'shop_bench').ok, true);
  assert.equal(shop.town.buy.shop_bench, 1);
  assert.equal(Deco.decoInfo(shop).shop.why, '');

  const board = S.defaults();
  board.maxL = 4;
  board.fort.mark = ['quests'];
  const res = { mode: 'campaign', paid: true, won: true, cycle: 2, L: 2, prevStars: 0, lead: '', s: { squad: { n: 50, peak: 50 }, stats: { flips: 2 } } };
  assert.equal(Q.boardShut(board, res), false);
  assert.equal(Q.questInfo(board, 2, 2).shut, false);
  assert.equal(Q.questInfo(board, 2, 2).scar, false);
  const clean = S.defaults();
  clean.maxL = 4;
  assert.equal(Q.judgeQuest(clean, res), true);
  assert.equal(Q.judgeQuest(board, res), true);
  assert.deepEqual(board.quest, clean.quest);

  const life = ended();
  const before = Deco.lifeInfo(life).find((x) => x.id === 'diner');
  assert.equal(before.lv, 1);
  life.fort.mark = ['diner'];
  const after = Deco.lifeInfo(life).find((x) => x.id === 'diner');
  assert.equal(after.lv, before.lv);
  assert.equal(after.scar, false);
  assert.equal(Deco.joyScore(life), Deco.joyScore({ ...life, fort: { ...life.fort, mark: [] } }));
});

test('복구: 방어 시설만 복구하고 옛 mark는 비용 없이 보존', () => {
  const d = ended();
  d.fort.fac.lamp = 1;
  d.fort.scar = ['lamp'];
  d.fort.fixed.shop = 1;
  d.fort.mark = ['diner'];
  assert.equal(D.needRepair(d), true);
  assert.equal(D.repair(d, 'run').fixed, 'lamp');
  assert.deepEqual(d.fort.mark, ['diner']);
  assert.equal(d.fort.fixed.shop, 1);
  assert.equal(d.fort.fixed.lamp, 1);
  assert.equal(D.needRepair(d), false);
  const snapshot = structuredClone(d);
  assert.equal(D.repair(d, 'pay').ok, false);
  assert.deepEqual(d, snapshot);

  const marked = ended();
  marked.fort.mark = ['shop'];
  assert.equal(D.needRepair(marked), false);
  assert.equal(D.fortDot(marked), false);
  const snapshot2 = structuredClone(marked);
  assert.equal(D.repair(marked, 'run').ok, false);
  assert.deepEqual(marked, snapshot2);
});

test('이름: scarList는 활성 방어 시설만 반환', () => {
  const d = ended();
  d.fort.scar = ['lamp'];
  d.fort.mark = ['shop', 'quests', 'diner'];
  assert.deepEqual(Deco.scarList(d), [
    { id: 'lamp', name: '조명등', fac: true },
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
