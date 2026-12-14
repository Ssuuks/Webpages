import { partsEvent } from './playlog.js';
/* 꾸미기 · 생활 시설 · 만족도 · 이주민 · 축제 · 여명의 지도(STORY.md 6.5 · 6.6 · 8.2 — 7-E1) — DOM 없는 셈.
   - 진행으로 얻는 꾸미기는 저장하지 않고 셈한다(decoOwned): 장 끝 · 별 3 · 여명의 지도 · 인연 2 · 특별 전투 기록 · 모든 별 3. 파견에서 찾은 것은 town.found, 상점에서 산 것은 town.buy.
   - 놓기: town.place { 건물id: [꾸미기id] } — 칸 = 마을 단계(광장은 두 배). 가게 효과(경제 · 편의만): 보급창 코인 · 무전탑 천장(mates.pityOf) · 수비대 막사 훈련 값(defense.trainCost) · 동료 숙소 인연(bond.js).
   - 만족도 = 꾸미기 점수 + 생활 시설 점수 — 가진 것이 줄지 않으니 내려가지 않는다.
   - 판 규칙은 건드리지 않는다. */
import { BIOMES, MATES, MATE_IDS } from './roster.js';
import { endedCycles, maxCycle, allStars, placedN } from './store.js';
import { worldStart, worldEnd, settledBy } from './c1.js';
import { townStage, townDay, BUILDINGS, dawnLoops, dawnPop, DAWN } from './town.js';
import { guardOn, raidDue } from './guard.js';
import { pityOf } from './mates.js';
import { DEF, FAC, scarred } from './defense.js';
import { bondLv } from './bond.js';
import { JOY_LINES } from './story.js';

export const DECO = {
  star: [3, 6, 10],            // 지역의 별3 꾸미기 셋: 그 지역 레벨 열 개 가운데 별 3인 수(회차 가운데 가장 많은 회차)
  pt: { item: 1, gold: 3, life: 2 },   // 만족도 점수: 꾸미기 하나(상점 것은 산 개수만큼) · 황금 꾸미기 하나 · 생활 시설 단계 하나
  joy: [0, 25, 55],            // 만족도 단계 1 보통 · 2 활기 · 3 축제가 되는 점수
  joyMig: [0, 1, 2],           // 출격(마을의 하루)마다 오는 이주민 — 단계별
  migMax: 200,                 // 만족도로 받는 이주민의 끝(town.mig + town.wait)
  joyCoin: [0, 5, 10],         // 캠페인 정산 코인 +% — 단계별
  depot: 1,                    // 보급창에 놓은 꾸미기 하나마다 캠페인 정산 코인 +1%
  festEvery: 5, festParts: 10, // 축제: 축제 단계이고 1회차를 끝냈으면 출격 5번마다 부품 10
  life: [1, 3, 5],             // 생활 시설 단계 1 · 2 · 3이 되는 그 지역 꾸미기 수
  shopMax: 3,                  // 상점 꾸미기 하나를 살 수 있는 수
  spotW: 2,                    // 광장 방문: 놓은 꾸미기 하나마다 그 자리에 올 무게 +2(기본 1) — bond.spotOf가 쓴다
};
export const JOY_NAMES = ['', '보통', '활기', '축제'];

const REGION = [   // [장 끝, 별3 ①, 별3 ②, 별3 ③, 여명의 지도 특산]
  ['고개 이정표', '선인장 화분', '낙타 풍경', '모래시계 분수', '사막 장미 돌'],
  ['기지 깃발', '눈사람', '얼음 등불', '털모자 빨랫줄', '오로라 유리병'],
  ['도시 표지판', '꽃 심은 신호등', '고깔 화단', '버스 정류장 의자', '멈춘 시계탑 바늘'],
  ['숲길 팻말', '버섯 의자', '반딧불 병', '이끼 그네', '은빛 포자 등'],
  ['협곡 화로', '흑요석 조각', '돌탑', '용암 정원', '식은 불꽃 돌'],
  ['놀이공원 표', '회전목마 말', '풍선 기둥', '작은 관람차', '꺼진 전구 화환'],
];
const MATE_DECO = {
  mungchi: '확성기 받침', bori: '약초 화분', nabi: '낮잠 쿠션', fox: '국솥', penguin: '안테나 풍향계',
  cat: '반듯한 게시판', sprite: '찻상', newt: '노동요 북', puppy: '기념품 진열대',
};
export const DECOS = [
  ...REGION.flatMap((names, b) => [
    { id: `${BIOMES[b].id}_base`, name: names[0], kind: 'base', biome: b },
    ...[0, 1, 2].map((j) => ({ id: `${BIOMES[b].id}_s${j + 1}`, name: names[j + 1], kind: 'star', biome: b, j })),
    { id: `${BIOMES[b].id}_sp`, name: names[4], kind: 'sp', biome: b },
  ]),
  ...MATE_IDS.map((id) => ({ id: `mate_${id}`, name: `${MATES[id].name}의 ${MATE_DECO[id]}`, kind: 'mate', mate: id })),
  { id: 'rec_p', name: '완벽 방어 방패', kind: 'rec', flag: 'p' },
  { id: 'rec_a', name: '아슬아슬 깃발', kind: 'rec', flag: 'a' },
  { id: 'rec_f', name: '우두머리 사냥 트로피', kind: 'rec', flag: 'f' },
  { id: 'gold_statue', name: '황금 뭉치상', kind: 'gold' },
  { id: 'gold_gate', name: '황금 문', kind: 'gold' },
  { id: 'gold_lamp', name: '황금 가로등', kind: 'gold' },
  { id: 'shop_bench', name: '나무 벤치', kind: 'shop', price: 800 },
  { id: 'shop_flower', name: '꽃화분', kind: 'shop', price: 600 },
  { id: 'shop_fence', name: '나무 울타리', kind: 'shop', price: 900 },
  { id: 'shop_flag', name: '줄깃발', kind: 'shop', price: 1000 },
  { id: 'shop_lamp', name: '가로등', kind: 'shop', price: 1200 },
  { id: 'shop_well', name: '우물', kind: 'shop', price: 2000 },
];
export const DECO_BY_ID = Object.fromEntries(DECOS.map((x) => [x.id, x]));
export const FROM = { base: '장 끝 여명', star: '별 3', sp: '여명의 지도', mate: '인연', rec: '특별 전투 기록', gold: '모든 별 3', shop: '상점', found: '파견' };
/* 생활 시설(STORY.md 6.2) — 1회차 그 지역의 장을 끝내면(장 끝 꾸미기) 선다. 단계 = 그 지역 꾸미기 수(DECO.life) */
export const LIFE = [
  { id: 'diner', name: '휴게소 식당', biome: 0 }, { id: 'ice', name: '빙수 가게', biome: 1 }, { id: 'works', name: '공사장', biome: 2 },
  { id: 'tea', name: '약초 찻집', biome: 3 }, { id: 'spa', name: '온천', biome: 4 }, { id: 'gift', name: '기념품 가게', biome: 5 },
];
/* 꾸미기를 놓는 곳: 건물(town.BUILDINGS) + 광장 */
export const PLACES = [...BUILDINGS.map((b) => b.id), 'plaza'];

export function star3(d, b) {
  let best = 0;
  for (let c = 1; c <= maxCycle(d); c++) {
    const stars = c === 1 ? d.stars : d.cyc && d.cyc[c] && d.cyc[c].stars;
    let n = 0;
    const [a, z] = c === 1 ? [worldStart(b), worldEnd(b)] : [10 * b + 1, 10 * b + 10];   // BT-C: 1회차는 c1.js 지역(15 · 20판), 2회차부터 10판 장
    for (let L = a; L <= z; L++) if ((stars && stars[L] | 0) >= 3) n++;
    best = Math.max(best, n);
  }
  return best;
}
function progressOwned(d) {
  const out = {};
  const add = (id, n = 1) => { if (n > 0) out[id] = Math.max(out[id] || 0, n); };
  for (let b = 0; b < BIOMES.length; b++) {
    if ((d.maxL | 0) > worldEnd(b) || endedCycles(d) >= 1) add(`${BIOMES[b].id}_base`);   // BT-C: 그 지역 대왕(c1.js 지역 끝)을 깼다
    const n = star3(d, b);
    for (let j = 0; j < DECO.star.length; j++) if (n >= DECO.star[j]) add(`${BIOMES[b].id}_s${j + 1}`);
    if (dawnLoops(d, b) >= 1) add(`${BIOMES[b].id}_sp`);
  }
  for (const id of MATE_IDS) if (bondLv(d, id) >= 2) add(`mate_${id}`);
  const rec = d.raid && d.raid.rec && typeof d.raid.rec === 'object' ? Object.values(d.raid.rec) : [];
  for (const x of DECOS.filter((x) => x.kind === 'rec')) if (rec.some((r) => r && r[x.flag])) add(x.id);
  if (allStars(d)) for (const x of DECOS) if (x.kind === 'gold') add(x.id);
  return out;
}
export function decoOwned(d) {
  const out = progressOwned(d);
  const t = d.town || {};
  for (const x of DECOS) {
    if (x.kind === 'shop') { const n = Math.max(0, (t.buy && t.buy[x.id]) | 0); if (n) out[x.id] = n; }
    else if (t.found && t.found[x.id]) out[x.id] = Math.max(1, out[x.id] || 0);
  }
  return out;
}
/* 꾸미기를 놓을 수 있는 건물(화면의 잠금과 같다 — townview lockedById): 무전탑은 1회차 엔딩 뒤, 막사 · 방어 시설은 수비대 결성 뒤 */
/* BT-C: 첫 정착(P01 L15 승리) 전에는 마을이 없어 꾸미기도 놓지 못한다 */
export const settledTown = (d) => maxCycle(d) > 1 || endedCycles(d) >= 1 || settledBy(d.maxL);
export function placeOpen(d, bid) {
  if (!settledTown(d)) return false;
  if (bid === 'radio') return endedCycles(d) >= 1;
  if (bid === 'guard' || bid === 'fort') return guardOn(d);
  return PLACES.includes(bid);
}
export function slotsOf(d, bid) {
  if (!placeOpen(d, bid)) return 0;
  if (!PLACES.includes(bid)) return 0;
  return townStage(d) * (bid === 'plaza' ? 2 : 1);
}
export function placedOf(d, bid) {
  const p = d.town && d.town.place && d.town.place[bid];
  return Array.isArray(p) ? p.filter((id) => !!DECO_BY_ID[id]) : [];
}
export function freeOf(d, id, owned = decoOwned(d)) {
  let n = owned[id] || 0;
  for (const bid of PLACES) n -= placedOf(d, bid).filter((x) => x === id).length;
  return Math.max(0, n);
}
export function place(d, bid, id) {
  if (!placeOpen(d, bid)) return { ok: false, why: '아직 열리지 않은 건물이에요' };
  if (!PLACES.includes(bid)) return { ok: false, why: '거기에는 놓을 수 없어요' };
  if (!DECO_BY_ID[id]) return { ok: false, why: '모르는 꾸미기예요' };
  if (!freeOf(d, id)) return { ok: false, why: '남은 것이 없어요' };
  if (placedOf(d, bid).length >= slotsOf(d, bid)) return { ok: false, why: '칸이 다 찼어요' };
  if (!d.town || typeof d.town !== 'object' || Array.isArray(d.town)) d.town = { day: 0 };
  if (!d.town.place || typeof d.town.place !== 'object' || Array.isArray(d.town.place)) d.town.place = {};
  if (!Array.isArray(d.town.place[bid])) d.town.place[bid] = [];
  d.town.place[bid].push(id);
  return { ok: true };
}
export function unplace(d, bid, i) {
  const p = d.town && d.town.place && d.town.place[bid];
  if (!Array.isArray(p) || !Number.isInteger(i) || i < 0 || i >= p.length) return { ok: false, why: '' };
  const [id] = p.splice(i, 1);
  return { ok: true, id };
}
export const shopOpen = (d) => endedCycles(d) >= 1;
export function buy(d, id) {
  if (!shopOpen(d)) return { ok: false, why: '1회차 엔딩 뒤에 열려요' };
  if (raidDue(d)) return { ok: false, why: '비상이에요 — 행렬을 막은 뒤에 열려요' };
  if (scarred(d, 'shop')) return { ok: false, why: '침식 흔적 — 방어 시설에서 고치면 다시 열려요' };
  const x = DECO_BY_ID[id];
  if (!x || x.kind !== 'shop') return { ok: false, why: '상점에 없는 꾸미기예요' };
  const n = (d.town && d.town.buy && d.town.buy[id]) | 0;
  if (n >= DECO.shopMax) return { ok: false, why: '다 샀어요' };
  if ((d.coins | 0) < x.price) return { ok: false, why: '코인이 모자라요' };
  d.coins -= x.price;
  if (!d.town || typeof d.town !== 'object' || Array.isArray(d.town)) d.town = { day: 0 };
  if (!d.town.buy) d.town.buy = {};
  d.town.buy[id] = n + 1;
  return { ok: true, n: n + 1 };
}
export function regionN(d, b, owned = decoOwned(d)) {
  return DECOS.filter((x) => x.biome === b && (x.kind === 'base' || x.kind === 'star' || x.kind === 'sp')).reduce((n, x) => n + (owned[x.id] || 0), 0);
}
export function lifeInfo(d, owned = decoOwned(d)) {
  return LIFE.map((x) => { const scar = scarred(d, x.id); return { ...x, lv: scar ? 0 : DECO.life.filter((n) => regionN(d, x.biome, owned) >= n).length, scar }; });
}
export function joyScore(d, owned = decoOwned(d)) {
  let n = 0;
  for (const x of DECOS) n += (owned[x.id] || 0) * (x.kind === 'gold' ? DECO.pt.gold : DECO.pt.item);
  for (const shop of lifeInfo(d, owned)) n += shop.lv * DECO.pt.life;
  return n;
}
export function joyStage(d, owned = decoOwned(d)) {
  const score = joyScore(d, owned);
  return DECO.joy.filter((n) => score >= n).length;
}
export function coinPct(d, owned = decoOwned(d)) {
  return DECO.joyCoin[joyStage(d, owned) - 1] + DECO.depot * placedN(d, 'depot');
}
export const decoCoins = (d, base) => Math.max(0, Math.round(base * coinPct(d) / 100));
export function joyInfo(d) {
  const owned = decoOwned(d), score = joyScore(d, owned), stage = joyStage(d, owned);
  return { score, stage, name: JOY_NAMES[stage], next: stage >= 3 ? null : DECO.joy[stage], shops: lifeInfo(d, owned), coin: coinPct(d, owned), mig: DECO.joyMig[stage - 1], fest: stage === 3 && endedCycles(d) >= 1 };
}
export function dawnMap(d) {
  const e = d.endless || {}, best = Math.max(0, e.best | 0);
  return { best, kings: e.kings | 0, mig: dawnPop(d), lands: BIOMES.map((b, i) => { const loops = dawnLoops(d, i); return { biome: b.id, name: b.name, loops, mon: DAWN.mon.filter((n) => loops >= n).length, sp: `${b.id}_sp` }; }) };
}
export function decoInfo(d) {
  const owned = decoOwned(d), progress = progressOwned(d), t = d.town || {};
  const placed = {};
  for (const bid of PLACES) placed[bid] = placedOf(d, bid);
  const shopWhy = !shopOpen(d) ? '1회차 엔딩 뒤에 열려요' : raidDue(d) ? '비상이에요 — 행렬을 막은 뒤에 열려요' : scarred(d, 'shop') ? '침식 흔적 — 방어 시설에서 고치면 다시 열려요' : '';
  return {
    owned: DECOS.filter((x) => owned[x.id] > 0).map((x) => ({ id: x.id, name: x.name, kind: x.kind, biome: x.biome, mate: x.mate, n: owned[x.id], placed: PLACES.reduce((n, bid) => n + placed[bid].filter((id) => id === x.id).length, 0), from: x.kind !== 'shop' && t.found && t.found[x.id] && !progress[x.id] ? FROM.found : FROM[x.kind] })),
    slots: Object.fromEntries(PLACES.map((bid) => [bid, slotsOf(d, bid)])), place: placed,
    shop: { open: shopOpen(d), why: shopWhy, items: DECOS.filter((x) => x.kind === 'shop').map((x) => ({ id: x.id, name: x.name, price: x.price, n: (t.buy && t.buy[x.id]) | 0, max: DECO.shopMax })) },
    fx: { coin: coinPct(d, owned), pity: pityOf(d), train: DEF.trainDeco.cut * Math.min(DEF.trainDeco.max, placedN(d, 'guard')) * 100, lodge: placedN(d, 'lodge') },
  };
}
export const SCAR_NAMES = { shop: '꾸미기 상점', quests: '의뢰 게시판' };
/* 지금 난 침식 흔적 전부(방어 시설 먼저) — 화면이 이름만 그린다 */
export function scarList(d) {
  const f = d.fort || {};
  const name = (id) => (FAC[id] ? FAC[id].name : SCAR_NAMES[id] || (LIFE.find((x) => x.id === id) || {}).name || id);
  return (Array.isArray(f.scar) ? f.scar : []).map((id) => ({ id, name: name(id), fac: !!FAC[id] }));
}
/* 놓지 않은 꾸미기가 있고 놓을 칸이 남았다 */
export function decoDot(d) {
  const owned = decoOwned(d);
  const free = DECOS.some((x) => freeOf(d, x.id, owned) > 0);
  return free && PLACES.some((bid) => slotsOf(d, bid) > placedOf(d, bid).length);
}
const townOf = (d) => {
  if (!d.town || typeof d.town !== 'object' || Array.isArray(d.town)) d.town = { day: 0 };
  return d.town;
};
export function syncDeco(d, news = []) {
  const t = townOf(d), owned = decoOwned(d);
  let changed = false;
  const progress = progressOwned(d);
  if (!t.got || typeof t.got !== 'object' || Array.isArray(t.got)) { t.got = Object.fromEntries(Object.keys(owned).map((id) => [id, 1])); changed = true; }
  else for (const x of DECOS) if (owned[x.id] && !t.got[x.id]) { if (x.kind !== 'shop') news.push({ k: 'deco', id: x.id, from: t.found && t.found[x.id] && !progress[x.id] ? FROM.found : FROM[x.kind] }); t.got[x.id] = 1; changed = true; }
  const stage = joyStage(d, owned);
  if (t.joy == null) { t.joy = stage; changed = true; }
  else if (stage > t.joy) { for (let lv = t.joy + 1; lv <= stage; lv++) news.push({ k: 'joy', lv }); t.joy = stage; changed = true; }
  if (t.wait > 0 && !raidDue(d)) { const n = t.wait; t.mig = (t.mig | 0) + n; news.push({ k: 'mig', n }); t.wait = 0; changed = true; }
  return changed;
}
export function dayDeco(d, news = [], grantParts = (n) => { d.parts = (d.parts | 0) + n; partsEvent(d, 'festival', n); }) {
  const t = townOf(d), stage = joyStage(d);
  const n = Math.max(0, Math.min(DECO.joyMig[stage - 1], DECO.migMax - (t.mig | 0) - (t.wait | 0)));
  if (n > 0) { if (raidDue(d)) t.wait = (t.wait | 0) + n; else t.mig = (t.mig | 0) + n; }
  if (stage === 3 && endedCycles(d) >= 1 && townDay(d) - t.fest >= DECO.festEvery) {
    grantParts(DECO.festParts); t.fest = townDay(d); news.push({ k: 'fest', parts: DECO.festParts });
  }
}
export function newsText(n) {
  if (!n) return '';
  if (n.k === 'deco') { const x = DECO_BY_ID[n.id]; return x ? `새 꾸미기: ${x.name} — ${n.from || FROM[x.kind]}` : ''; }
  if (n.k === 'joy') { const ln = JOY_LINES[n.lv]; return ln ? `마을이 ${JOY_NAMES[n.lv]}! ${ln.who}: ${ln.text}` : ''; }
  if (n.k === 'mig') return `이주민 ${n.n}명이 한꺼번에 왔어요`;
  if (n.k === 'fest') return `축제! 부품 +${n.parts}`;
  return '';
}
