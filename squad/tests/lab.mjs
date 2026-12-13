/* node --test squad/tests/lab.mjs — 원정 유물 풀 · 연구소 · 새벽 표시(PLAN.md 8-E2 · 8-E3 · 8-E4 · 8-E6) */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as C from './archived-pre-e07/core.js';
import * as R from '../assets/roster.js';
import * as S from '../assets/store.js';
import * as L from '../assets/lab.js';
import * as V from '../assets/village.js';
import * as CH from '../assets/chronicle.js';
import * as STORY from '../assets/story.js';
import { saveRun, loadRun, clearRun } from '../assets/save.js';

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

test('새벽 몫: 64시드 정예·대왕의 보장 유물을 읽고 판 상태는 그대로 둔다', () => {
  for (let seed = 1; seed <= 64; seed++) for (const seg of [3, 6]) {
    const s = C.newEndless(base({ seed, dawn: 1 }));
    s.endless.seg = seg;
    const offer = C.relicOfferFor(s);
    assert.ok(Array.isArray(offer), `${seed}/${seg}: 유물 3택`);
    const before = C.stateHash(s);
    const id = C.dawnPick(s, offer);
    assert.equal(C.stateHash(s), before, `${seed}/${seg}: 판 상태`);
    assert.ok(id === '' || offer.some((o) => o.r === id), `${seed}/${seg}: ${id} ∉ ${offer.map((o) => o.r)}`);
    const top = seg === 6 ? 6 : 3;
    if (id) assert.ok((R.RELIC_REGION[id] ?? 9) < top, `${seed}/${seg}: ${id}`);
    if (offer.some((o) => (R.RELIC_REGION[o.r] ?? 9) < top)) assert.ok(id, `${seed}/${seg}: 지역 후보가 있는데 빈 값`);
  }
});

test('새벽 몫은 새벽이 없는 판에서 빈 값이다', () => {
  const s = C.newEndless(base({ seed: 4 }));
  s.endless.seg = 3;
  const offer = C.relicOfferFor(s);
  assert.equal(C.dawnPick(s, offer), '');
});

test('원정 새벽 띠는 구간 지역과 BIOMES 차례를 따른다', () => {
  assert.deepEqual(CH.dawnBand(1), { biome: 0, text: STORY.DAWN_BAND[0] });
  assert.equal(CH.dawnBand(7).biome, 0);
  assert.equal(CH.dawnBand(6).biome, 5);
  assert.equal(CH.dawnBand(12).biome, 5);
  assert.deepEqual(STORY.DAWN_BAND, ['모래 고개를 닮은 땅에 여명을!', '눈보라 기지를 닮은 땅에 여명을!', '무너진 도시를 닮은 땅에 여명을!', '버섯 숲을 닮은 땅에 여명을!', '용암 협곡을 닮은 땅에 여명을!', '한밤 놀이공원을 닮은 땅에 여명을!']);
  assert.ok(STORY.DAWN_BAND.every(t => t.length <= 20));
  for (let i = 0; i < R.BIOMES.length; i++) assert.ok(STORY.DAWN_BAND[i].startsWith(R.BIOMES[i].name));
});

test('신규 원정: prepareEndless는 기존 유물 풀을 쓰고 dawn을 주입하지 않는다', async () => {
  const main = await readFile(new URL('../assets/main.js', import.meta.url), 'utf8');
  const start = main.slice(main.indexOf('function prepareEndless() {'), main.indexOf('function settleEndless('));
  assert.match(start, /s = newEndless\(/);
  assert.doesNotMatch(start, /\bdawn\s*:/);
  for (let seed = 1; seed <= 64; seed++) for (const seg of [3, 6, 9, 12]) {
    const s = C.newEndless(base({ seed }));
    s.endless.seg = seg;
    const offer = C.relicOfferFor(s);
    assert.equal(s.endless.dawn, undefined);
    assert.equal(C.dawnPick(s, offer), '');
    assert.deepEqual(offer.map(o => o.r), offers(seed, seg, { dawn: 0 }));
  }
});
test('옛 원정: 저장된 dawn·선택 유물·카드 제안·지문은 이어하기 뒤 유지된다', () => {
  clearRun();
  try {
    const s = C.newEndless(base({ dawn: 1, relics: ['boots'] }));
    s.endless.seg = 3;
    s.endless.offer = C.relicOfferFor(s);
    const h = C.stateHash(s);
    const expected = C.dawnPick(s, s.endless.offer);
    saveRun({ v: 1, mode: 'endless', id: 'legacy-dawn-test', L: 1, state: C.snapshot(s) });
    const copy = C.restore(loadRun().state);
    assert.equal(copy.endless.dawn, 1);
    assert.deepEqual(copy.endless.relics, s.endless.relics);
    assert.deepEqual(copy.endless.offer, s.endless.offer);
    assert.equal(C.dawnPick(copy, copy.endless.offer), expected);
    assert.equal(C.stateHash(copy), h);
  } finally { clearRun(); }
});

const readyLab = (n = 0) => {
  const d = S.defaults();
  d.maxL = 61;
  d.cyc[2] = { maxL: 31, cur: 31, stars: {}, best: {}, fails: {} };
  for (let i = 1; i <= n; i++) d.quest[i] = 1;
  return d;
};

test('연구소 선택 필드 없음은 지문 그대로다', () => {
  const a = C.newEndless(base());
  const empty = C.newEndless(base({ lab: [] }));
  const ignored = C.newEndless(base({ lab: ['nope', 'coin'] }));
  assert.equal(a.endless.lab, undefined);
  assert.equal(empty.endless.lab, undefined);
  assert.equal(ignored.endless.lab, undefined);
  assert.equal(C.stateHash(a), C.stateHash(empty));
  assert.equal(C.stateHash(a), C.stateHash(ignored));
});

test('열 갈래 하나씩만 판에 들고 중복 옵션은 결정적이다', () => {
  const plain = C.newEndless(base());
  for (const id of R.LAB_RUN) {
    const a = C.newEndless(base({ lab: [id] }));
    const b = C.newEndless(base({ lab: [id, id] }));
    assert.deepEqual(a.endless.lab, [id], id);
    assert.notEqual(C.stateHash(a), C.stateHash(plain), id);
    assert.equal(C.stateHash(a), C.stateHash(b), id);
  }
});

test('출발 갈래: 다시 뽑기 · 병력 · 총 · 별 · 탄 효과', () => {
  const rr = C.newEndless(base({ lab: ['rr'] }));
  const rr2 = C.newEndless(base({ lab: ['rr2'] }));
  const men = C.newEndless(base({ lab: ['men'] }));
  const gun = C.newEndless(base({ lab: ['gun2'] }));
  const tier = C.newEndless(base({ lab: ['tier'] }));
  const fx = C.newEndless(base({ ammo: 'rapid', lab: ['fx1'] }));
  assert.equal(C.rerollsOf(rr), C.rerollsOf(C.newEndless(base())) + R.LAB.rr);
  assert.equal(C.rerollsOf(rr2), C.rerollsOf(C.newEndless(base())) + R.LAB.rr2);
  assert.equal(men.squad.n, Math.round(C.newEndless(base()).squad.n * (1 + R.LAB.men)));
  assert.equal(C.bldOf(gun).gl[C.bldOf(gun).gt], R.lvNext(1));
  assert.equal(tier.squad.tier, Math.min(C.tierMax(tier), C.newEndless(base()).squad.tier + 1));
  assert.equal(fx.endless.fx[fx.ammo], R.lvNext(R.FX_BASE_LV));
});

test('넓은 탁자는 첫 보스 뒤 카드만 하나 더 준다', () => {
  const s = C.newEndless(base({ lab: ['card4'] }));
  const p = C.newEndless(base());
  for (const bosses of [0, 1, 2]) {
    s.endless.bosses = p.endless.bosses = bosses;
    assert.equal(C.cardCount(s), C.cardCount(p) + (bosses === 1 ? R.LAB.card : 0));
  }
});

test('저장 모양: 연구소는 늘 여섯 문자열 칸이고 멱등이다', () => {
  const empty = S.normalize(S.defaults());
  assert.deepEqual(empty.lab, ['', '', '', '', '', '']);
  const old = S.normalize({ maxL: 1, town: { day: 4 } });
  assert.deepEqual(old.lab, ['', '', '', '', '', '']);
  assert.deepEqual(S.normalize(empty), empty);
  assert.deepEqual(S.normalize({ ...empty, lab: [3, 'rr', null] }).lab, ['', 'rr', '', '', '', '']);
  assert.deepEqual(S.normalize({ ...empty, lab: ['a', 'b', 'c', 'd', 'e', 'f', 'g'] }).lab, ['a', 'b', 'c', 'd', 'e', 'f']);
});

test('고르기: 2회차 3장 · 노트 문턱 · 단계별 두 id만 허용', () => {
  assert.equal(L.choose(S.defaults(), 0, 'rr'), '2회차 3장을 끝내면 열려요');
  const d = readyLab(4);
  d.lab[0] = 'card4';
  assert.equal(L.labOpen(d), true);
  assert.equal(L.choose(d, 0, 'rr'), '현장 노트 5개가 필요해요');
  assert.equal(d.lab[0], 'card4');
  assert.equal(L.labPicks(d)[0], '', '노트가 모자라면 옛 선택도 감춘다');
  d.quest[5] = 1;
  assert.deepEqual(L.choose(d, 0, 'card4'), { ok: true });
  assert.deepEqual(L.choose(d, 0, 'rr'), { ok: true });
  const before = d.lab.slice();
  assert.equal(L.choose(d, 0, 'crate'), '');
  assert.equal(L.choose(d, 6, 'rr'), '');
  assert.deepEqual(d.lab, before);
  assert.deepEqual(L.labInfo(d).rows[0], { n: 0, need: 5, a: L.LAB_ROWS[0].a, b: L.LAB_ROWS[0].b, pick: 'rr', can: true });
});

test('원정 옵션은 열린 단계의 판 안 갈래만 싣는다', () => {
  const d = readyLab(55);
  d.lab = ['card4', 'crate', 'sp2', 'men', 'tier', 'coin', 'unknown'];
  assert.deepEqual(L.labOpt(d), ['card4', 'crate', 'sp2', 'men', 'tier']);
  assert.deepEqual(L.labOpt(S.defaults()), []);
});

test('판 밖 연구소 갈래는 잠금·노트 부족이면 무시하고, 열린 유료 원정만 정산한다', () => {
  const locked = S.defaults(); locked.lab[5] = 'coin';
  const lockedNews = [];
  L.labMeta(locked, { mode: 'endless', paid: true, coins: 1000, lead: 'mungchi', sup: ['fox'] }, lockedNews);
  assert.equal(locked.coins, 0);
  assert.deepEqual(lockedNews, []);
  const notesShort = readyLab(4); notesShort.lab[5] = 'coin';
  const shortNews = [];
  L.labMeta(notesShort, { mode: 'endless', paid: true, coins: 1000, lead: 'mungchi', sup: ['fox'] }, shortNews);
  assert.equal(notesShort.coins, 0);
  assert.deepEqual(shortNews, []);

  const d = readyLab(55); d.lab[5] = 'coin';
  const news = [];
  L.labMeta(d, { mode: 'endless', paid: true, coins: 1000, lead: 'mungchi', sup: ['fox'] }, news);
  assert.equal(d.coins, 200);
  assert.deepEqual(news, [{ k: 'lab', coin: 200, sig: 0 }]);
  assert.equal(V.newsText(news[0]), '연구소 — 원정 코인 +200');
  const sig = readyLab(55); sig.lab[5] = 'sig';
  sig.mates.mungchi = { lv: 1, star: 1, sig: 0, res: 0 };
  sig.mates.fox = { lv: 1, star: 1, sig: 0, res: 0 };
  const sigNews = [];
  L.labMeta(sig, { mode: 'endless', paid: true, coins: 500, lead: 'mungchi', sup: ['fox'] }, sigNews);
  assert.equal(sig.mates.mungchi.sig, 2);
  assert.equal(sig.mates.fox.sig, 2);
  assert.deepEqual(sigNews, [{ k: 'lab', coin: 0, sig: 4 }]);
  const before = JSON.stringify([sig.coins, sig.mates, sig.town]);
  L.labMeta(sig, { mode: 'endless', paid: false, coins: 500, lead: 'mungchi', sup: ['fox'] }, sigNews);
  assert.equal(JSON.stringify([sig.coins, sig.mates, sig.town]), before);
  assert.equal(sigNews.length, 1);
});

test('함정 갈래의 원인 키는 실제 네 원인만 둔다', async () => {
  assert.deepEqual(R.LAB.trapBy, ['saw', 'fire', 'rock', 'mine']);
  const core = await readFile(new URL('./archived-pre-e07/core.js', import.meta.url), 'utf8');
  for (const cause of R.LAB.trapBy) assert.match(core, new RegExp(`lose\\(s,[^;]*'${cause}'`), cause);
  assert.ok(!R.LAB.trapBy.includes('trap'));
});

test('첫 특수병 갈래의 Lv2 인원은 LAB.spN으로 센다', async () => {
  assert.ok(Number.isInteger(R.LAB.spN) && R.LAB.spN >= 1);
  const core = await readFile(new URL('./archived-pre-e07/core.js', import.meta.url), 'utf8');
  assert.match(core, /labOn\(s, 'sp2'\) && \(s\.stats\.spGot\s*\|\s*0\) < LAB\.spN/);
});

test('LAB.spN명이 Lv2로 합류하고 그다음은 Lv1이다', () => {
  const s = C.newEndless(base({ lab: ['', '', 'sp2'] }));
  const ids = R.UNIT_IDS.slice(0, 3);
  for (const id of ids) {
    s.endless.offer = [{ k: 'unit', u: id, n: 1 }];
    C.pickCard(s, 0);
  }
  assert.deepEqual(s.squad.sp.map((u) => u.lv), ids.map((_, i) => i < R.LAB.spN ? R.LAB.sp : 1));
});

test('원정 이어 하기: e.lab과 지문이 저장·불러오기 뒤 유지된다', () => {
  clearRun();
  const s = C.newEndless(base({ lab: ['rr', 'crate'] }));
  const h = C.stateHash(s);
  saveRun({ v: 1, mode: 'endless', id: 'lab-test', L: 1, state: C.snapshot(s) });
  const loaded = loadRun();
  const copy = C.restore(loaded.state);
  assert.deepEqual(copy.endless.lab, ['rr', 'crate']);
  assert.equal(C.stateHash(copy), h);
  clearRun();
});

test('실제 원정 연결과 정산이 labOpt·coins를 넘긴다', async () => {
  const main = await readFile(new URL('../assets/main.js', import.meta.url), 'utf8');
  assert.match(main, /const lab = labOpt\(data\)/);
  assert.match(main, /\.\.\.\(lab\.length \? \{ lab \} : \{\}\)/);
  // AR-I-A01: the endless village step is the M05 endless-finished settlement step (coins from the settled result).
  assert.match(await readFile(new URL('../assets/domain/settlement.js', import.meta.url), 'utf8'), /step\(steps,'M05',\{type:'endless-finished',\.\.\.result/);
  assert.match(main, /lab: \(\) => labInfo\(data\)/);
});
