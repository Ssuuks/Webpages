// 방어전 셈: 위협과 막을 확률(자동 방어), 방어 시설의 값과 해금, 직접 방어에 드는 옵션.
import { c02RewardUnlocked } from './c02.js';
import { FACILITY_C02_REWARD, FACILITY_UNLOCK, FACILITY_BP, FACILITY_TRIAL, getDefenseLayout, getFacilityAutoScore } from './facilities.js';
export { getDefenseLayout, getFacilityResultStats } from './facilities.js';
/* 정본 work/defense-remaster/RESCUE-JOIN.md — DOM 없는 셈.
   - 자동 방어의 확률: P = 병력 × 장비(화력 · 방탄) 배율 × (1 + 함께 나가는 분대 몫의 합), R = (P + 시설 몫 Q) ÷ T, R → 확률(다섯 점을 곧게 잇는다).
     T(행렬의 위협) = 그 행렬 기본 수비대(raidtable.js — 방어전 표와 같은 수비대)의 P ÷ DEF.r0 — 기본 수비대는 시설 없이 R = r0.
   - 지면 그 자리에서 잃는 것은 자동 방어 값뿐이다. 경보는 남고, 다시 막거나 피해를 감수한다(guard.LOSS). 수비대 · 시설은 줄지 않는다.
   - 저장: fort { fac: { 시설id: 단계 }, gift(감시탑을 받았다) }.
   판 규칙(core.js)은 읽기만 한다(행렬 표 · 섞인 종류). */
import { RAID, raidK, raidRow, raidMix, raidTwist } from './core.js';
import { MUTATIONS } from './roster.js';
import { endedCycles } from './store.js';
import { GUARD, CLASS, SQUAD_BP, BP, guardOn, guardReady, baseB, raidFolk, raidInfo, syncRaid } from './guard.js';

/* ---------- 수치 ---------- */
export const DEF = {
  odds: [[0.6, 0.2], [0.8, 0.45], [1.0, 0.7], [1.2, 0.9], [1.3, 0.98]],   // R → 막을 확률(점 사이는 곧게, 0.6 아래는 R에 비례해 0까지)
  gear: 0.05,                   // 장비 한 단계: 화력 · 방탄 배율 각각 +0.05
  unit: 0.06, good: 1.25,       // 분대 몫 = 0.06 × 등급, 상성이 맞으면 ×1.25
  r0: 0.85, fac: 0.5,           // 기본 수비대의 R(시설 없이) — T를 정한다. 여기에 시설 점수의 절반이 더해져, 보통으로 자란 수비대가 70~90%다
  auto: 1.5,                    // 자동 방어 값 1.5B
  reward: { auto: { coin: 0.7, parts: 3, woke: 0.7 } },   // 자동으로 막으면: 직접 보상의 몫(설계도는 직접 막아야 받는다)
  cost: [{ b: 1, parts: 0, bp: false }, { b: 2, parts: 10, bp: true }, { b: 3, parts: 20, bp: true }],   // 시설 · 분대 1 · 2 · 3단계(분대 1등급은 합류할 때 무료)
  towerAt: FACILITY_UNLOCK.tower - 1, // L24 승리 뒤 감시탑 1단계 — 자동 방어가 열린다
};
/* 방어 시설(열리는 차례) — 설계도 id와 같다. direct = 화면에 적는 하는 일 */
export const FACS = [
  { id: 'barricade', name: '바리케이드', direct: '충돌 손실을 대신 받아요 (부서지면 그 판은 멈춤)' },
  { id: 'tower', name: '감시탑', direct: '적을 표시하고 멀리 쏴요. 자동 방어가 열려요' },
  { id: 'bell', name: '종탑', direct: '위험할 때 잃은 병력 일부가 돌아와요 (1번)' },
  { id: 'lamp', name: '조명등', direct: '불빛 안의 적이 느려져요' },
  { id: 'infirmary', name: '의무실', direct: '잃은 병력을 조금씩 되살려요 (한도 있음)' },
  { id: 'magazine', name: '탄약고', direct: '잠깐씩 모두가 더 빨리 쏴요' },
  { id: 'mg_tower', name: '기관총탑', direct: '가까운 적을 계속 쏴요' },
  { id: 'mortar', name: '박격포', direct: '몰려 있는 적을 넓게 터뜨려요' },
];
export const FAC = Object.fromEntries(FACS.map((f) => [f.id, f]));
export const KING_KINDS = ['horde', 'ambush', 'toxic', 'elite'];

const up = (x) => Math.max(1, Math.ceil(x));
export function ensureFort(d) {
  if (!d.fort || typeof d.fort !== 'object') d.fort = { fac: {} };
  return d.fort;
}
/** 방어 시설의 단계(없으면 0). */
export const facLv = (d, id) => (d.fort && d.fort.fac ? d.fort.fac[id] | 0 : 0);

/* ---------- 자동 방어의 확률 ---------- */
export function raidOdds(R) {
  const P = DEF.odds;
  if (!(R > 0)) return 0;
  if (R < P[0][0]) return (P[0][1] * R) / P[0][0];
  for (let i = 1; i < P.length; i++) if (R <= P[i][0]) { const [a, pa] = P[i - 1], [b, pb] = P[i]; return pa + ((pb - pa) * (R - a)) / (b - a); }
  return P[P.length - 1][1];
}
/* 행렬의 종류들: 상성을 세는 것(겹침 · 대왕은 첫 하나 — 정찰조가 있으면 하나 더)과 섞인 것 전부 */
export function raidKinds(c, k0, scout = false) {
  const k = raidK(k0);
  const kind = RAID.kinds[k - 1];
  const all = kind === 'king' ? KING_KINDS.slice() : raidMix(k, c);
  const n = kind === 'mix' || kind === 'king' ? 1 + (scout ? 1 : 0) : all.length;
  return { all: kind === 'king' ? ['king', ...all] : all, good: all.slice(0, n).concat(kind === 'king' ? ['king'] : []) };
}
/** 그 분대가 이 행렬에 잘 맞는지 본다. */
export const unitGood = (cls, kinds) => !!CLASS[cls] && CLASS[cls].good.some((g) => kinds.good.includes(g));
/* 수비대 g({ n, gun, armor, units: [{ cls, grade }] })의 P와 분대 몫 합 */
export function powerOf(g, kinds) {
  const gm = 1 + DEF.gear * (g.gun | 0), am = 1 + DEF.gear * (g.armor | 0);
  const share = (g.units || []).reduce((a, u) => a + DEF.unit * u.grade * (unitGood(u.cls, kinds) ? DEF.good : 1), 0);
  return { n: g.n, gm, am, share, P: g.n * gm * am * (1 + share) };
}
const kindsFor = (c, k, units) => raidKinds(c, k, (units || []).some((u) => u.cls === 'scout'));
/* 행렬 (c, k)의 위협 T = 기본 수비대(표의 줄)의 P ÷ r0 */
export function threatOf(c, k) {
  const row = raidRow(c, k);
  return powerOf(row, kindsFor(c, k, row.units)).P / DEF.r0;
}
/* 지금 수비대의 P */
export function guardPower(d, c, k) {
  const g = guardReady(d), kinds = kindsFor(c, k, g.units);
  return { ...powerOf(g, kinds), kinds };
}
/** 자동 방어 계산: R = (P + Q) ÷ T, p = 막을 확률. */
export function autoCalc(d, c, k) {
  const pw = guardPower(d, c, k), T = threatOf(c, k);
  const Q = DEF.fac * getFacilityAutoScore(getDefenseLayout(d), T, pw.kinds.all, FACILITY_TRIAL);
  const R = (pw.P + Q) / T;
  return { P: pw.P, Q, T, R, p: raidOdds(R), kinds: pw.kinds };
}

/* ---------- 무엇이 열렸나 · 값 ---------- */
export const autoOpen = (d) => facLv(d, 'tower') > 0;
/** 자동 방어를 못 쓰는 이유. */
export const autoWhy = () => `1장 레벨 ${DEF.towerAt} 클리어 필요 (감시탑)`;
/** 자동 방어 값(코인). */
export const autoCost = (d, B = baseB(d)) => up(B * DEF.auto);
/* 자동으로 막았을 때 받는 것 — 직접 보상(guard.raidReward)의 몫 */
export function sideReward(d, c, k, how, B = baseB(d)) {
  const W = DEF.reward[how];
  return { coin: Math.round(GUARD.reward.coin * B * W.coin), parts: W.parts, woke: Math.round(raidFolk(d, c) * W.woke) };
}

/* ---------- 진행에 맞추기(불러온 뒤 · 판 끝 — 멱등) ---------- */
/* guard.syncRaid(결성 · 분대 합류) + 감시탑 선물(1회차 L24 승리 뒤). 바뀐 것이 있으면 true */
export function syncDefense(d) {
  let ch = syncRaid(d);
  const fort = ensureFort(d);
  if (guardOn(d) && !facLv(d, 'tower') && !fort.gift && ((d.maxL | 0) > DEF.towerAt || endedCycles(d) >= 1)) {
    fort.fac.tower = 1;
    fort.gift = 1;
    ch = true;
  }
  return ch;
}

/* ---------- 시설 · 분대 키우기 — 값의 표는 하나다 ---------- */
/* 다음 단계 값: { lv(다음), coin, parts, bp(설계도가 있어야 하나), bpOk } | null(최고 단계) */
function growCost(d, lv, bpId, B) {
  if (lv > DEF.cost.length) return null;
  const C = DEF.cost[lv - 1];
  return { lv, coin: up(B * C.b), parts: C.parts, bp: C.bp ? bpId : '', bpOk: !C.bp || !!(d.guard && d.guard.bp && d.guard.bp[bpId]) };
}
/** 방어 시설의 다음 단계 값. */
export const facCost = (d, id, B = baseB(d)) => growCost(d, facLv(d, id) + 1, FACILITY_BP[id] || id, B);
/** 분대의 다음 등급 값. */
export const squadCost = (d, u, B = baseB(d)) => (u ? growCost(d, u.grade + 1, SQUAD_BP[u.cls], B) : null);
// 이야기에 맞춰 여는 시설(종탑·조명등·의무실)은 그 전에 지었으면 그대로 쓰고 강화한다.
export const facUnlocked=(d,id)=>facLv(d,id)>0||(FACILITY_C02_REWARD[id]
  ? c02RewardUnlocked(FACILITY_C02_REWARD[id],d.cyc?.[2]?.maxL??1)
  : !FACILITY_UNLOCK[id]||(d.maxL|0)>=FACILITY_UNLOCK[id]);

/** 지금 재화와 설계도로 올릴 수 있는 시설 · 분대가 있는지 본다(마을 메뉴의 알림). */
export function canStrengthen(d) {
  if (!guardOn(d)) return false;
  const B = baseB(d), ok = (c) => !!c?.bpOk && d.coins >= c.coin && (d.parts | 0) >= c.parts;
  return FACS.some((F) => facUnlocked(d, F.id) && ok(facCost(d, F.id, B))) || d.guard.units.some((u) => ok(squadCost(d, u, B)));
}

/* ---------- 직접 방어에 드는 시설 · 조명탄 · 확성기(core.newRaid 옵션) ---------- */
export function raidOpts(d) {
  const o = { facilities: getDefenseLayout(d) };
  const scout = guardReady(d).units.find((u) => u.cls === 'scout');
  if (scout) o.flare = scout.grade;
  if (d.guard && d.guard.bp && d.guard.bp.megaphone) o.call = 1;
  return o;
}

/* ---------- 방어 준비 화면에 보이는 것 ---------- */
/* 행렬의 꾀(2회차부터 — 배운 적 · 변이): { foes: [이름], muts: [{ name, text }] } | null */
const FOE_NAME = { bomb: '자폭 좀비', shield: '방패 정예', cart: '수레 좀비', leap: '도약 좀비', heal: '치유 좀비', firez: '불 좀비', mole: '땅굴 좀비', ice: '얼음 좀비' };
/** 2회차부터 밤 행렬에 섞이는 적과 변이의 이름 · 설명. */
export function raidTwistInfo(c, k) {
  const t = raidTwist(k, c);
  if (!t) return null;
  return { foes: t.foes.map((id) => FOE_NAME[id] || id), muts: t.muts.map((id) => ({ id, name: MUTATIONS[id].name, text: MUTATIONS[id].text(1) })) };
}
export { raidInfo, BP };
export { guardReady };
