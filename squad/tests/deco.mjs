/* node --test squad/tests/deco.mjs — 꾸미기 · 생활 시설 · 만족도 · 새벽 지도(STORY.md 6.5 · 6.6 · 8.2 — 7-E1) */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../assets/store.js';
import * as T from '../assets/town.js';
import * as D from '../assets/deco.js';
import * as V from '../assets/village.js';
import * as B from '../assets/bond.js';
import * as M from '../assets/mates.js';
import * as F from '../assets/defense.js';
import * as G from '../assets/guard.js';
import { CALL } from '../assets/roster.js';

const n = (o = {}) => S.normalize(o);
const starred = (last = 60) => Object.fromEntries(Array.from({ length: last }, (_, i) => [i + 1, 3]));
const foundMany = (count = 25) => {
  const ids = [...D.DECOS.filter((x) => x.kind === 'mate' || x.kind === 'rec' || x.kind === 'gold').map((x) => x.id), 'desert_base', 'desert_s1', 'desert_s2', 'desert_s3'];
  return Object.fromEntries(ids.slice(0, count).map((id) => [id, 1]));
};
const joy2 = (extra = {}) => n({ maxL: 1, town: { found: foundMany(25), ...extra } });
const joy3 = (town = {}) => n({ maxL: 61, stars: starred(), town });

test('저장 모양: 새 town 칸 · 옛 날짜 · 이상한 값 · 모르는 칸 · 두 번 정리', () => {
  const fresh = n(S.defaults());
  assert.deepEqual(fresh.town, { day: 0, news: [], place: {}, buy: {}, found: {}, mig: 0, wait: 0, fest: -1, camp: -1 });
  assert.equal(Object.hasOwn(fresh.town, 'got'), false);
  assert.equal(Object.hasOwn(fresh.town, 'joy'), false);
  const old = n({ ...S.defaults(), town: { day: 5 } });
  assert.equal(old.town.day, 5);
  assert.deepEqual(n(old), old);
  const bad = n({ ...S.defaults(), town: { day: 12, place: { hq: 'x', lodge: ['a', 3] }, buy: { shop_bench: 9, x: -1 }, mig: -4, got: 5, zz: 1 } });
  assert.deepEqual(bad.town.place, { lodge: ['a'] });
  assert.deepEqual(bad.town.buy, { shop_bench: 3 });
  assert.equal(bad.town.mig, 0);
  assert.equal(Object.hasOwn(bad.town, 'got'), false);
  assert.equal(bad.town.zz, 1);
  assert.deepEqual(n(bad), bad);
});

test('얻는 곳: 장 끝 · 지역 별3 · 회차 가운데 최다 · 새벽 · 인연 · 기록 · 황금 · 파견 · 상점', () => {
  assert.deepEqual(Object.keys(D.decoOwned(n({ maxL: 11 }))), ['desert_base']);
  for (const [count, want] of [[3, 'desert_s1'], [6, 'desert_s2'], [10, 'desert_s3']]) {
    const d = n({ maxL: 11, stars: Object.fromEntries(Array.from({ length: count }, (_, i) => [i + 1, 3])) });
    assert.ok(D.decoOwned(d)[want], want);
  }
  const cycles = n({ maxL: 61, stars: {}, cyc: { 2: { maxL: 7, stars: { 1: 3, 2: 3, 3: 3, 4: 3, 5: 3, 6: 3 }, best: {}, fails: {} } } });
  assert.equal(D.star3(cycles, 0), 6);
  assert.ok(D.decoOwned(cycles).desert_s2);
  const dawn = n({ endless: { best: 8 } });
  assert.equal(D.decoOwned(dawn).desert_sp, 1);
  assert.equal(D.decoOwned(dawn).park_sp, 1);
  const mate = n({ maxL: 11, bond: { mungchi: { p: 10, s: 0, t: -1, q: 0 } } });
  assert.equal(D.decoOwned(mate).mate_mungchi, 1);
  const rec = n({ maxL: 11, raid: { rec: { 10: { p: 1 } } } });
  assert.equal(D.decoOwned(rec).rec_p, 1);
  const gold = n({ maxL: 61, stars: starred() });
  for (const id of ['gold_statue', 'gold_gate', 'gold_lamp']) assert.equal(D.decoOwned(gold)[id], 1);
  const extra = n({ maxL: 11, town: { found: { snow_s1: 1, shop_bench: 1 }, buy: { shop_well: 2 } } });
  assert.equal(D.decoOwned(extra).snow_s1, 1);
  assert.equal(D.decoOwned(extra).shop_bench, undefined);
  assert.equal(D.decoOwned(extra).shop_well, 2);
  const before = JSON.stringify(cycles.cyc);
  D.decoOwned(cycles);
  assert.equal(JSON.stringify(cycles.cyc), before, 'decoOwned는 prog를 불러 새 회차를 만들지 않는다');
});

test('가진 것은 늘고 만족도 점수는 내려가지 않는다', () => {
  const saves = [
    n({ maxL: 11 }),
    n({ maxL: 21, stars: { 1: 3, 2: 3, 3: 3 } }),
    n({ maxL: 31, stars: Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i + 1, 3])) }),
    n({ maxL: 61, stars: starred() }),
    n({ maxL: 61, stars: starred(), endless: { best: 8 }, bond: { mungchi: { p: 20, s: 0, t: -1, q: 0 } }, raid: { rec: { 10: { p: 1 }, 20: { a: 1 } } } }),
  ];
  for (let i = 1; i < saves.length; i++) {
    const a = D.decoOwned(saves[i - 1]), b = D.decoOwned(saves[i]);
    for (const [id, count] of Object.entries(a)) assert.ok((b[id] || 0) >= count, `${id}: ${count} → ${b[id] || 0}`);
    assert.ok(D.joyScore(saves[i]) >= D.joyScore(saves[i - 1]));
  }
});

test('놓기: 단계별 칸 · 중복 · 빈 자리 · 잘못된 요청은 저장을 바꾸지 않음 · 빼고 다시 놓기', () => {
  const d = n({ maxL: 21, town: { found: { snow_base: 1 } } });
  assert.equal(D.slotsOf(d, 'depot'), 1);
  assert.equal(D.slotsOf(d, 'plaza'), 2);
  assert.equal(D.place(d, 'depot', 'desert_base').ok, true);
  assert.deepEqual(D.place(d, 'radio', 'desert_base'), { ok: false, why: '아직 열리지 않은 건물이에요' });
  assert.deepEqual(D.place(d, 'depot', 'snow_base'), { ok: false, why: '칸이 다 찼어요' });
  assert.equal(D.place(d, 'plaza', 'snow_base').ok, true);
  for (const [bid, id] of [['unknown', 'desert_base'], ['hq', 'unknown'], ['hq', 'park_base']]) {
    const before = JSON.stringify(d);
    assert.equal(D.place(d, bid, id).ok, false);
    assert.equal(JSON.stringify(d), before);
  }
  const removed = D.unplace(d, 'depot', 0);
  assert.deepEqual(removed, { ok: true, id: 'desert_base' });
  assert.equal(D.place(d, 'depot', 'desert_base').ok, true);
  assert.deepEqual(n(d).town.place, d.town.place);
});

test('상점: 엔딩 뒤 열리고 비상 · 코인 · 구입 상한을 지킨다', () => {
  const beforeEnd = n({ maxL: 11, coins: 9999 });
  assert.equal(D.buy(beforeEnd, 'shop_bench').why, '1회차 엔딩 뒤에 열려요');
  const d = n({ maxL: 61, coins: 10000, town: { day: 0, news: [], place: {}, buy: {}, found: {}, mig: 0, wait: 0, fest: -1 } });
  d.raid.done[60] = 'direct';
  assert.equal(D.buy(d, 'shop_bench').ok, true);
  assert.equal(d.coins, 9200);
  assert.equal(d.town.buy.shop_bench, 1);
  D.buy(d, 'shop_bench'); D.buy(d, 'shop_bench');
  assert.equal(D.buy(d, 'shop_bench').why, '다 샀어요');
  const poor = n({ maxL: 61, coins: 1 }); poor.raid.done[60] = 'direct';
  assert.equal(D.buy(poor, 'shop_bench').why, '코인이 모자라요');
  const alert = n({ maxL: 61, coins: 10000 });
  assert.ok(G.raidDue(alert));
  const coins = alert.coins;
  assert.equal(D.buy(alert, 'shop_bench').why, '비상이에요 — 행렬을 막은 뒤에 열려요');
  assert.equal(alert.coins, coins);
});

test('만족도: 꾸미기 · 황금 · 생활 시설 점수와 단계 문턱, 다음 단계', () => {
  const d = n({ maxL: 21 });
  assert.equal(D.joyScore(d, { mate_mungchi: 1, gold_statue: 1 }), 4);
  assert.equal(D.joyStage(d, { mate_mungchi: 24 }), 1);
  assert.equal(D.joyStage(d, { mate_mungchi: 25 }), 2);
  assert.equal(D.joyStage(d, { mate_mungchi: 55 }), 3);
  assert.equal(D.joyInfo(n({ maxL: 21, town: { buy: { shop_bench: 3, shop_flower: 3, shop_fence: 3, shop_flag: 3, shop_lamp: 3, shop_well: 3 } } })).stage, 1);
  assert.equal(D.joyScore(d, { desert_base: 1, desert_s1: 1 }), 4, '지역 꾸미기 둘 + 생활 시설 1단계 점수');
  assert.equal(D.lifeInfo(d, { desert_base: 1 })[0].lv, 1);
  assert.equal(D.lifeInfo(d, { desert_base: 1, desert_s1: 1, desert_s2: 1 })[0].lv, 2);
  assert.equal(D.lifeInfo(d, { desert_base: 1, desert_s1: 1, desert_s2: 1, desert_s3: 1, desert_sp: 1 })[0].lv, 3);
  assert.equal(D.lifeInfo(d, {})[0].lv, 0);
  assert.equal(D.DECO.joy[1], 25);
  assert.equal(D.DECO.joy[2], 55);
});

test('하루: 이주민은 비상 중 기다렸다가 오고, 상한을 넘지 않으며 축제는 5일마다 한 번', () => {
  const normal = joy2();
  V.onBegin(normal, {});
  assert.equal(normal.town.mig, 1);
  const alert = n({ maxL: 5, town: { found: foundMany(25) } }); G.syncRaid(alert);
  V.onBegin(alert, {});
  assert.equal(alert.town.mig, 0);
  assert.equal(alert.town.wait, 1);
  alert.raid.done[5] = 'direct';
  const out = V.onBoot(alert);
  assert.equal(alert.town.mig, 1);
  assert.equal(alert.town.wait, 0);
  assert.deepEqual(out.news.filter((x) => x.k === 'mig'), [{ k: 'mig', n: 1 }]);
  normal.town.mig = D.DECO.migMax;
  V.onBegin(normal, {});
  assert.equal(normal.town.mig, D.DECO.migMax);

  const festival = joy3({ day: 14, fest: 10 });
  V.onBegin(festival, {});
  assert.equal(festival.parts, 0, '4일째에는 축제 부품이 없다');
  festival.town.day = 15;
  const fest = V.onBegin(festival, {});
  assert.equal(festival.parts, 10);
  assert.deepEqual(fest.news, [{ k: 'fest', parts: 10 }]);
  V.onBegin(festival, {});
  assert.equal(festival.parts, 10, '같은 날은 한 번만');
});

test('알림: 옛 저장은 조용히 맞추고, 새 꾸미기 · 만족도 상승만 알리며 상점 구매는 알리지 않는다', () => {
  const old = n({ maxL: 11 });
  const silent = [];
  assert.equal(D.syncDeco(old, silent), true);
  assert.deepEqual(silent, []);
  delete old.town.got;
  delete old.town.joy;
  const boot = V.onBoot(old);
  assert.equal(boot.news.some((x) => x.k === 'deco'), false);
  assert.ok(old.town.got.desert_base);
  old.maxL = 21;
  const finish = V.onFinish(old, { paid: true, mode: 'campaign', lead: '', sup: [] });
  assert.deepEqual(finish.news.filter((x) => x.k === 'deco'), [{ k: 'deco', id: 'snow_base', from: '장 끝 여명' }]);
  assert.equal(V.onBoot(old).news.some((x) => x.k === 'deco'), false);

  const rise = joy3({ joy: 1 });
  const changed = V.onBoot(rise).news.filter((x) => x.k === 'joy');
  assert.deepEqual(changed, [{ k: 'joy', lv: 2 }, { k: 'joy', lv: 3 }]);
  const shop = n({ maxL: 61, town: { buy: {}, joy: 1, got: {} } }); shop.raid.done[60] = 'direct';
  shop.town.got = Object.fromEntries(Object.keys(D.decoOwned(shop)).map((id) => [id, 1]));
  D.buy(shop, 'shop_bench');
  const buyNews = []; D.syncDeco(shop, buyNews);
  assert.equal(buyNews.some((x) => x.k === 'deco'), false);
  for (const item of [
    { k: 'deco', id: 'desert_base' }, { k: 'joy', lv: 2 }, { k: 'mig', n: 3 }, { k: 'fest', parts: 10 },
  ]) assert.ok(V.newsText(item).length > 0, JSON.stringify(item));
});

test('새벽 지도와 주민: 지역별 바퀴 · 주민 상한 · 기념비 · 만족도 이주민 합산', () => {
  const eight = n({ endless: { best: 8 } });
  assert.deepEqual(D.dawnMap(eight).lands.map((x) => x.loops), [2, 2, 1, 1, 1, 1]);
  assert.equal(T.townPopInfo(eight).dawn, 80);
  const zero = n();
  assert.deepEqual(D.dawnMap(zero).lands.map((x) => x.loops), [0, 0, 0, 0, 0, 0]);
  assert.equal(T.townPopInfo(zero).dawn, 0);
  const sixty = n({ endless: { best: 60 } });
  assert.deepEqual(D.dawnMap(sixty).lands.map((x) => x.loops), [10, 10, 10, 10, 10, 10]);
  assert.equal(T.townPopInfo(sixty).dawn, 300);
  assert.ok(D.dawnMap(sixty).lands.every((x) => x.mon === 3));
  const mig = n({ town: { mig: 7 } });
  assert.equal(T.townPopInfo(mig).mig, 7);
  assert.ok(T.townPopInfo(mig).total >= 7);
});

test('가게 효과: 보급창 코인 · 무전탑 천장 · 막사 훈련 · 숙소 인연', () => {
  const depot = n({ maxL: 21, town: { place: { depot: ['desert_base', 'snow_base'] } } });
  assert.equal(D.coinPct(depot), 2);
  assert.equal(V.bonusCoins(depot, 1000), 20);
  const radio = n({ maxL: 61, parts: CALL.parts * 9, town: { place: { radio: ['desert_base', 'snow_base'] } } });
  assert.equal(M.pityOf(radio), CALL.pity - 1);
  const calls = Array.from({ length: 9 }, () => M.callOnce(radio, () => 0));
  assert.equal(calls[8].pick, CALL.pick);
  const barracks = n({ town: { place: { guard: ['desert_base'] } } });
  assert.equal(F.trainCost(barracks, { grade: 1 }, 1000).coin, 950);
  const lodge = n({ maxL: 11, town: { place: { lodge: ['desert_base', 'snow_base', 'city_base', 'forest_base'] } } });
  const visitor = B.plazaInfo(lodge).who[0];
  const points = lodge.bond[visitor.id].p;
  assert.equal(B.tapPlaza(lodge, visitor.id).ok, true);
  assert.equal(lodge.bond[visitor.id].p, points + 2);
  const lead = 'mungchi', before = lodge.bond[lead].p;
  V.onFinish(lodge, { paid: true, lead, sup: [] });
  assert.equal(lodge.bond[lead].p, before + 3);
});

test('광장 자리 무게: 한 건물에 꾸미기 넷을 놓으면 60일 중 가장 많이 뽑힌다', () => {
  const d = n({ maxL: 11, town: { place: { hq: ['desert_base', 'snow_base', 'city_base', 'forest_base'] } } });
  const counts = Object.fromEntries(T.BUILDINGS.map((b) => [b.id, 0]).concat([['plaza', 0]]));
  for (let day = 0; day < 60; day++) {
    d.town.day = day;
    for (const who of B.plazaInfo(d).who) counts[who.spot]++;
  }
  const max = Math.max(...Object.values(counts));
  assert.equal(counts.hq, max, JSON.stringify(counts));
});
