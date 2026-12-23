import {c02RewardUnlocked} from './c02.js';
import { NEW_FACILITY_IDS, FACILITY_UNLOCK, FACILITY_BP, FACILITY_TRIAL, getDefenseLayout, getFacilityAutoScore } from './facilities.js';
export { getDefenseLayout, getFacilityResultStats } from './facilities.js';
import { partsEvent } from './playlog.js';
/* 세 가지 방어 · 방어 시설 · 소모품 · 지면 · 복구 · 훈련 · 전술 장비(STORY.md 5.3 · 7.4~7.5 · 7.8~7.9, PLAN.md 3.6) — DOM 없는 셈.
   - 자동 방어의 확률: P = 병력(다친 사람 빼고) × 총 배율 × 방탄 배율 × (1 + 병과 조 몫의 합), R = P × (1 + F) ÷ T + S, R → 확률(다섯 점을 곧게 잇는다).
     T(행렬의 위협) = 그 행렬 기본 수비대(raidtable.js — 방어전 표와 같은 수비대)의 P ÷ DEF.r0 — 기본 수비대는 시설 · 소모품 없이 R = r0.
   - 지면 생기는 것(잠시의 상태 — 7.8): R ≥ 0.9면 홀린 주민만, 아래면 침식 흔적 하나 · 홀린 주민 · 부상. 복구(값 또는 복구 의뢰 판)로 돌아온다.
   - 지나간 행렬(guard.syncRaid의 pend)은 수수료 · 보상 없는 자동 방어로 정리한다(syncDefense — 불러온 뒤 · 판 끝, 멱등).
   - 저장: fort { fac: { 시설id: 단계 }, scar: [시설id], mark: [방어 시설 밖 id — 선택], sleep, fixed: { 시설id: 1 }, gift }, guard.train(훈련한 날), raid.pend · raid.news.
   판 규칙(core.js)은 읽기만 한다(행렬 표 · 섞인 종류). */
import { RAID, raidK, raidL, raidRow, raidMix, raidTwist, hash, VERSION } from './core.js';
import { MUTATIONS } from './roster.js';
import { townStage } from './town.js';
import { endedCycles, placedN, runWasSettled, rememberRunSettlement } from './store.js';
import {
  GUARD, CLASS, CLASSES, BP, guardOn, guardReady, hurtN, unitLv, unitMax, baseB, raidCycle, raidTop, raidDue, raidInfo, syncRaid, loseRaid, winRaid, claimDirectRaidSettlement,
} from './guard.js';

/* ---------- 수치 [초안 — STORY.md 7.4 · 7.5 · 7.8 · 5.3] ---------- */
export const DEF = {
  odds: [[0.6, 0.2], [0.8, 0.45], [1.0, 0.7], [1.2, 0.9], [1.3, 0.98]],   // R → 막을 확률(점 사이는 곧게, 0.6 아래는 R에 비례해 0까지)
  gear: 0.05,                   // 총 · 방탄 한 단계: 배율 +0.05
  unit: 0.05, unitLv: 0.05, good: 1.25,   // 조 몫 = 0.05 × 등급 × (1 + 0.05 × 레벨), 상성이 맞으면 ×1.25
  r0: 1.2,                      // 기본 수비대의 R(시설 · 소모품 없이) — T를 정한다. 1.2 = 90%: 직접 길의 수비대는 거의 막고, L35부터 자동만 한 수비대(보상 70% · 지면 부상)가 70% 남짓(tools/coinflow.mjs)
  fac: 0.05, lampRush: 0.05,    // 시설 몫 F: 바리케이드 · 감시탑 · 조명등 단계마다 +0.05, 조명등은 질주 행렬에 단계마다 +0.05 더
  auto: 1.5, hire: [2.5, 3],    // 자동 1.5B · 위임 2.5~3B(행렬이 셀수록 3B 쪽)
  cons: {                       // 소모품(한 번의 방어에 3개까지): 값 · R +
    guard: { name: '임시 경비', b: 0.5, r: 0.1, what: '시작 병력 +10%' },
    ammo: { name: '탄약', b: 0.3, r: 0.05, what: '화력 +1' },
    flare: { name: '조명탄', parts: 2, r: 0.1, what: '우두머리 체력 −15%', only: ['elite', 'king'] },
  },
  consMax: 3, magazine: { ammo: 2, cut: 0.2 },   // 탄약고: 탄약 2개까지 · 값 −20%
  reward: { auto: { coin: 0.7, parts: 3, xp: 0.7, woke: 0.7 }, hire: { coin: 0.5, parts: 0, xp: 0.5, woke: 0 } },
  deep: 0.9,                    // 지는 정도: R이 이것 아래면 침식 흔적 · 부상까지
  sleep: (k) => 3 + k,          // 홀린 주민(행렬 k)
  repair: { b: 1, parts: 5 },   // 복구 1B + 부품 5 — 흔적 하나를 걷고 홀린 주민을 데려온다
  facCost: [{ b: 1, parts: 0, bp: false }, { b: 2, parts: 10, bp: true }, { b: 3, parts: 20, bp: true }],   // 시설 1 · 2 · 3단계
  train: { b: 1, step: 0.25, xp: 10 },   // 훈련: 출격 1번(마을의 하루)마다 조 하나 — B × (1 + 0.25 × (등급 − 1)) = 1~2B, 경험치 +10
  trainDeco: { cut: 0.05, max: 4 },   // 수비대 막사 꾸미기 하나마다 훈련 값 −5%(4개까지 — 7-E1) [초안]
  kit: { b: 1, parts: 5 },      // 전술 장비 만들기: 설계도가 있으면 1B + 부품 5
  towerAt: 30,                  // 1회차 3장 끝(L30 새벽)에 감시탑 1단계를 받는다 — 자동 방어가 열린다
};
/* 방어 시설(STORY.md 7.4) — 설계도 id와 같다 */
export const FACS = [
  { id: 'barricade', name: '바리케이드', f: true, auto: '독립 시설 전력 · 지면 침식 흔적을 먼저 받아요', direct: '충돌 손실 흡수 · 파손되면 멈춰요' },
  { id: 'tower', name: '감시탑', f: true, auto: '독립 시설 전력 · 자동 방어가 열려요', direct: '정찰 표식과 지원 사격' },
  { id: 'lamp', name: '조명등', f: true, auto: '독립 시설 전력 · 질주 행렬에 유리', direct: '범위 내 적 접근 지연' },
  { id: 'bell', name: '종탑', f: false, auto: '지면 홀린 주민이 바로 정신을 차려요', direct: '위기 시 예비 병력이 돌아와요' },
  { id: 'magazine', name: '탄약고', f: false, auto: '탄약 소모품 2개까지 · 값 −20%', direct: '주기적으로 사격을 지원해요' },
  { id: 'infirmary', name: '의무실', f: false, auto: '부상이 출격 1번 빨리 나아요', direct: '부상 병력 일부를 회복해요' },
  { id:'mg_tower',name:'기관총탑',f:false,auto:'독립 시설 전력',direct:'근거리 연속 사격',dedicated:true },
  { id:'mortar',name:'박격포',f:false,auto:'독립 시설 전력',direct:'군집에 지연 범위 공격',dedicated:true },
];
export const FAC = Object.fromEntries(FACS.map((f) => [f.id, f]));
/* 전술 장비(STORY.md 7.3) — 설계도 id와 같다. bonus = 자동 방어에서 그 조 몫에 더한다 */
export const KITS = [
  { id: 'sandbag', name: '모래주머니', what: '자동 방어 전력 상승 · 직접 방어 방탄 +1', bonus: () => 0.05 },
  { id: 'scope', name: '망원경', what: '저격 · 정찰조에 달면 자동 방어 전력 상승 · 직접 방어 저격수 +1레벨', bonus: (u) => (u.cls === 'sniper' || u.cls === 'scout' ? 0.05 : 0) },
  { id: 'flare', name: '조명탄', what: '정예 · 대왕 행렬에서 자동 방어 전력 상승 · 직접 방어 우두머리 체력 −15%', bonus: (u, kinds) => (kinds.some((k) => k === 'elite' || k === 'king') ? 0.08 : 0) },
  { id: 'ammo', name: '예비 탄통', what: '중화기조에 달면 자동 방어 전력 상승 · 직접 방어 로켓병 +1레벨', bonus: (u) => (u.cls === 'heavy' ? 0.05 : 0) },
  { id: 'kit', name: '구급 상자', what: '부상이 출격 1번 빨리 나아요', bonus: () => 0 },
  { id: 'megaphone', name: '확성기', what: '지면 홀린 주민이 바로 정신을 차려요', bonus: () => 0 },
];
export const KIT = Object.fromEntries(KITS.map((k) => [k.id, k]));
export const KING_KINDS = ['horde', 'ambush', 'toxic', 'elite'];

const up = (x) => Math.max(1, Math.ceil(x));
const pay = (d, coin, parts = 0, reason = '') => {
  if (d.coins < coin) return '코인이 모자라요';
  if ((d.parts | 0) < parts) return '부품이 모자라요';
  d.coins -= coin;
  d.parts = (d.parts | 0) - parts;
  partsEvent(d, reason, -parts);
  return '';
};
export function ensureFort(d) {
  if (!d.fort || typeof d.fort !== 'object') d.fort = { fac: {}, scar: [], sleep: 0, fixed: {} };
  return d.fort;
}
export const facLv = (d, id) => (d.fort && d.fort.fac ? d.fort.fac[id] | 0 : 0);
/* 10-E1: fort.mark는 옛 저장 이력만 보존한다. 확대 침식은 등록해도 활성화하지 않는다. */
export function setScarMore(fn) { void fn; }
export const scarred = (d, id) => !!(d.fort && Array.isArray(d.fort.scar) && d.fort.scar.includes(id));
/* 쓸 수 있는 시설 단계(침식되면 0) */
export const facOn = (d, id) => (scarred(d, id) ? 0 : facLv(d, id));
export const facSlots = (d) => GUARD.slots[Math.max(1, Math.min(4, townStage(d)))];
export const facCount = (d) => FACS.filter((f) => !f.dedicated && facLv(d, f.id) > 0).length;

/* ---------- 확률(STORY.md 7.5) ---------- */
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
const unitShare = (u, kinds) => {
  const lv = u.lv || unitLv(u);
  let s = DEF.unit * u.grade * (1 + DEF.unitLv * lv);
  if (u.kit && KIT[u.kit]) s += KIT[u.kit].bonus(u, kinds.all);
  const C = CLASS[u.cls];
  return C && C.good.some((g) => kinds.good.includes(g)) ? s * DEF.good : s;
};
/* 수비대 g({ n, gun, armor, units: [{ cls, grade, lv?, kit? }] })의 P와 조 몫 합 */
export function powerOf(g, kinds) {
  const gm = 1 + DEF.gear * (g.gun | 0), am = 1 + DEF.gear * (g.armor | 0);
  const share = (g.units || []).reduce((a, u) => a + unitShare(u, kinds), 0);
  return { n: g.n, gm, am, share, P: g.n * gm * am * (1 + share) };
}
/* 행렬 (c, k)의 위협 T = 기본 수비대(표의 줄 — 조는 Lv1 · 장비 없음)의 P ÷ r0 */
export function threatOf(c, k) {
  const row = raidRow(c, k);
  const scout = (row.units || []).some((u) => u.cls === 'scout');
  const kinds = raidKinds(c, k, scout);
  return powerOf({ n: row.n, gun: row.gun, armor: row.armor, units: (row.units || []).map((u) => ({ cls: u.cls, grade: u.grade, lv: 1 })) }, kinds).P / DEF.r0;
}
/* 지금 수비대의 P(다친 사람 · 쉬는 조 빼고) */
export function guardPower(d, c, k) {
  const g = d.guard;
  const ready = g ? g.units.filter((u) => !(u.hurt > 0)) : [];
  const scout = ready.some((u) => u.cls === 'scout');
  const kinds = raidKinds(c, k, scout);
  const n = g ? Math.max(1, g.n - hurtN(d)) : GUARD.form.n;
  return { ...powerOf({ n, gun: g ? g.gun : 1, armor: g ? g.armor : 1, units: ready }, kinds), kinds, scout };
}
/* 시설 몫 F(침식된 시설은 빠진다) */
export function facShare(d, kinds) {
  let F = 0;
  for (const f of FACS) if (f.f) F += DEF.fac * facOn(d, f.id);
  if (kinds.all.includes('rush')) F += DEF.lampRush * facOn(d, 'lamp');
  return F;
}
/* 소모품: 고른 것 { guard: 0|1, ammo: 0~2, flare: 0|1 } → 쓸 수 있게 고친 것 · 값 · S */
export function consFix(d, c, k, pick = {}) {
  const kinds = raidKinds(c, k).all;
  const out = {};
  let left = DEF.consMax;
  for (const id of Object.keys(DEF.cons)) {
    const C = DEF.cons[id];
    const max = id === 'ammo' && facOn(d, 'magazine') ? DEF.magazine.ammo : 1;
    if (C.only && !C.only.some((x) => kinds.includes(x))) continue;
    const n = Math.max(0, Math.min(max, left, Math.floor(Number(pick[id]) || 0)));
    if (n) { out[id] = n; left -= n; }
  }
  return out;
}
export function consCost(d, cons, B = baseB(d)) {
  let coin = 0, parts = 0;
  for (const id of Object.keys(cons)) {
    const C = DEF.cons[id], n = cons[id];
    if (C.b) coin += n * up(B * C.b * (id === 'ammo' && facOn(d, 'magazine') ? 1 - DEF.magazine.cut : 1));
    if (C.parts) parts += n * C.parts;
  }
  return { coin, parts };
}
export const consShare = (cons) => Object.keys(cons).reduce((a, id) => a + DEF.cons[id].r * cons[id], 0);
const f2 = (x) => x.toFixed(2);
/* 자동 방어 DR: R=(P+Q)/T+S. null config is the historical multiplier control. */
// DR default uses independent facility power Q; null explicitly selects historical control for measurements.
export function autoCalc(d, c, k, pick = {}, facilityConfig = FACILITY_TRIAL) {
  const pw = guardPower(d, c, k);
  const F = facilityConfig ? 0 : facShare(d, pw.kinds);
  const cons = consFix(d, c, k, pick);
  const S = consShare(cons);
  const T = threatOf(c, k);
  const Q=facilityConfig?getFacilityAutoScore(getDefenseLayout(d),T,pw.kinds.all,facilityConfig):0;
  const R0 = facilityConfig?(pw.P+Q)/T:(pw.P * (1 + F)) / T;
  const R = R0 + S;
  const p = raidOdds(R);
  const g = d.guard || { gun: 1, armor: 1 };
  const parts = [`병력 ${pw.n}명`, `총 ${g.gun}단계 ${f2(pw.gm)}`, `방탄 ${g.armor}단계 ${f2(pw.am)}`];
  if (pw.share > 0) parts.push(`병과 조 ${f2(1 + pw.share)}`);
  if (!facilityConfig&&F > 0) parts.push(`시설 ${f2(1 + F)}`);
  let line = `${facilityConfig?'('+parts.join(' × ')+' + 시설 '+f2(Q)+')':parts.join(' × ')} ÷ 위협 ${Math.round(T)} = ${f2(R0)}`;
  const cs = Object.keys(cons).map((id) => `${DEF.cons[id].name}${cons[id] > 1 ? ` ×${cons[id]}` : ''} +${f2(DEF.cons[id].r * cons[id])}`);
  if (cs.length) line += ` · ${cs.join(' · ')}`;
  line += ` → R ${f2(R)} → 막을 확률 ${Math.round(100 * p)}%`;   // 셈 검증용(시험 · 도구) — 화면에는 summary만
  const summary = powerSummary(d, pw.n, g, cons);
  return { P: pw.P, F:facilityConfig?0:F, ...(facilityConfig?{Q}:{}), S, T, R0, R, p, cons, line, edge: raidEdge(p), summary, kinds: pw.kinds };
}
/* 방어 시트에 보이는 전력 비교 — 내부 셈(R · 몫 · 배율 · 위협)은 쓰지 않는다 */
/* 전세 — 막을 확률로 정해 화면의 %와 늘 같은 말을 한다 */
export const RAID_EDGE = [[0.95, '아군 압도적 우세'], [0.8, '아군 우세'], [0.6, '아군 소폭 우세'], [0.4, '백중세'], [0.25, '아군 소폭 열세'], [0, '아군 열세']];
export const raidEdge = (p) => (RAID_EDGE.find(([min]) => Math.round(100 * p) >= Math.round(100 * min)) || RAID_EDGE[RAID_EDGE.length - 1])[1];
function powerSummary(d, n, g, cons) {
  const units = d.guard ? d.guard.units.filter((u) => !(u.hurt > 0)).length : 0;
  const facs = getDefenseLayout(d).filter((f) => f.active).length;
  const used = Object.values(cons).reduce((a, x) => a + x, 0);
  const from = [`병력 ${n}명`, `총 ${g.gun}단계`, `방탄 ${g.armor}단계`, units ? `병과 조 ${units}개` : '', facs ? `방어 시설 ${facs}곳` : '', used ? `소모품 ${used}개` : ''].filter(Boolean);
  return `합친 전력: ${from.join(' · ')}`;
}

/* ---------- 무엇이 열렸나 · 값 ---------- */
export const autoOpen = (d) => facOn(d, 'tower') > 0;
export const autoWhy = (d) => (facLv(d, 'tower') ? '감시탑이 침식됐어요 — 고치면 다시 열려요' : '1장 3지역 끝에 감시탑이 서면 열려요');
export const hireOpen = (d) => endedCycles(d) >= 1;
export const autoCost = (d, B = baseB(d)) => up(B * DEF.auto);
export function hireCost(d, k0, B = baseB(d)) {
  const k = raidK(k0);
  return up(B * (DEF.hire[0] + ((DEF.hire[1] - DEF.hire[0]) * (k - 1)) / (RAID.n - 1)));
}
/* 막았을 때 받는 것(자동 · 위임) — 직접 보상(guard.raidReward)의 몫 */
export function sideReward(d, c, k, how, B = baseB(d)) {
  const W = DEF.reward[how];
  const coin = Math.round(GUARD.reward.coin * B * W.coin);
  const woke = c <= 2 ? Math.round(GUARD.woke(raidK(k)) * W.woke) : 0;
  return { coin, parts: W.parts, xp: Math.round(GUARD.xp * W.xp), woke };
}
/* 부상 낫는 속도: 의무실 · 구급 상자(다치지 않은 조가 들고 있으면) — 한 번 빨리 */
export const hurtLess = (d) => (facOn(d, 'infirmary') ? 1 : 0) + (d.guard && d.guard.units.some((u) => u.kit === 'kit' && !(u.hurt > 0)) ? 1 : 0);

/* ---------- 지면 생기는 것(STORY.md 7.8) ---------- */
/* R에 따라: 홀린 주민(종탑 · 확성기면 바로 정신을 차린다), R < 0.9면 침식 흔적 하나(공병조가 막는다 → 바리케이드가 먼저 → 다른 시설, 감시탑은 마지막) · 부상 */
export function applyLoss(d, c, k, R, rnd = Math.random) {
  const fort = ensureFort(d);
  const out = { sleep: 0, scar: '', mark: '', blocked: '', hurt: 0, unit: '', woke: false };
  const bell = facOn(d, 'bell') > 0, mega = !!(d.guard && d.guard.units.some((u) => u.kit === 'megaphone' && !(u.hurt > 0)));
  if (bell || mega) out.woke = bell ? 'bell' : 'megaphone';
  else { out.sleep = DEF.sleep(raidK(k)); fort.sleep = (fort.sleep | 0) + out.sleep; }
  if (R < DEF.deep) {
    const eng = d.guard && d.guard.units.some((u) => u.cls === 'engineer' && !(u.hurt > 0));
    const facs = FACS.filter((f) => facLv(d, f.id) > 0 && !scarred(d, f.id)).map((f) => f.id);
    const pool = facs;
    if (eng && pool.length) out.blocked = 'engineer';
    else if (pool.length) {
      const rest = pool.filter((id) => id !== 'barricade' && id !== 'tower');
      const id = pool.includes('barricade') ? 'barricade' : rest.length ? rest[Math.min(rest.length - 1, Math.floor(rnd() * rest.length))] : 'tower';
      out.scar = id; fort.scar.push(id);
    }
    const h = loseRaid(d, hurtLess(d));
    out.hurt = h.hurt;
    out.unit = h.unit;
  }
  return out;
}
const opens = (d, k) => {
  const g = d.guard;
  const open = CLASSES.filter((x) => x.k === raidK(k) && !g.open.includes(x.id)).map((x) => x.id);
  for (const id of open) g.open.push(id);
  return open;
};
const giveXp = (d, xp) => { for (const u of d.guard.units) if (!(u.hurt > 0)) { u.xp = (u.xp | 0) + xp; u.lv = unitLv(u); } };
const news = (d, n) => { const R = d.raid; if (!Array.isArray(R.news)) R.news = []; R.news.push(n); while (R.news.length > 6) R.news.shift(); };

/* ---------- 자동 · 위임(저장을 바꾼다 — { ok, ... } | { ok: false, why }) ---------- */
/* 자동 방어: 1.5B + 소모품을 내고 확률대로. 막으면 코인 70% · 부품 3 · 경험치 70% · 구한 사람 70%, 지면 보상 없음 · 잠시의 상태. 비상은 막든 지든 끝난다 */
export function autoDefend(d, pick = {}, rnd = Math.random, facilityConfig) {
  syncRaid(d);
  const r = raidDue(d);
  if (!r) return { ok: false, why: '막을 행렬이 없어요' };
  if (!autoOpen(d)) return { ok: false, why: autoWhy(d) };
  const B = baseB(d);
  const calc = autoCalc(d, r.c, r.k, pick, facilityConfig);
  const cc = consCost(d, calc.cons, B);
  const why = pay(d, autoCost(d, B) + cc.coin, cc.parts, 'raid-auto-cons');
  if (why) return { ok: false, why };
  const won = rnd() < calc.p;
  const L = raidL(r.k);
  const res = { ok: true, won, R: calc.R, p: calc.p, c: r.c, k: r.k, cons: calc.cons };
  if (won) {
    const rw = sideReward(d, r.c, r.k, 'auto', B);
    d.coins += rw.coin;
    d.parts = (d.parts | 0) + rw.parts;
    partsEvent(d, 'raid-auto', rw.parts, { cycle: r.c, k: r.k });
    giveXp(d, rw.xp);
    d.raid.woke = (d.raid.woke | 0) + rw.woke;
    Object.assign(res, rw, { open: opens(d, r.k) });
    d.raid.done[L] = 'auto';
  } else {
    res.loss = applyLoss(d, r.c, r.k, calc.R, rnd);
    d.raid.done[L] = 'lost';
  }
  return res;
}
/* 완전 위임: 2.5~3B, 반드시 막는다. 코인 50% · 경험치 50%, 부품 · 설계도 · 구한 사람 없음 */
export function hireDefend(d) {
  syncRaid(d);
  const r = raidDue(d);
  if (!r) return { ok: false, why: '막을 행렬이 없어요' };
  if (!hireOpen(d)) return { ok: false, why: '1장 엔딩 뒤에 열려요' };
  const B = baseB(d);
  const why = pay(d, hireCost(d, r.k, B));
  if (why) return { ok: false, why };
  const rw = sideReward(d, r.c, r.k, 'hire', B);
  d.coins += rw.coin;
  giveXp(d, rw.xp);
  d.raid.done[raidL(r.k)] = 'hire';
  return { ok: true, won: true, c: r.c, k: r.k, ...rw, open: opens(d, r.k) };
}
/* 지나간 행렬의 정리 굴림 — 행렬마다 정해진 값(같은 저장을 다시 열어도 같다) */
export const passRoll = (c, k) => (hash(VERSION, 'raidpass', c, raidK(k)) >>> 0) / 4294967296;

/* ---------- 진행에 맞추기(불러온 뒤 · 판 끝 — 멱등) ---------- */
/* guard.syncRaid(결성 · 지나감) + 감시탑 선물(1회차 L30 새벽) + 지나간 행렬 정리(수수료 · 보상 없는 자동 방어 — 지면 잠시의 상태). 바뀐 것이 있으면 true */
export function syncDefense(d, facilityConfig) {
  let ch = syncRaid(d);
  const fort = ensureFort(d);
  if (guardOn(d) && !facLv(d, 'tower') && !fort.gift && ((d.maxL | 0) > DEF.towerAt || endedCycles(d) >= 1)) {
    fort.fac.tower = 1;
    fort.gift = 1;
    ch = true;
  }
  const R = d.raid;
  if (R && Array.isArray(R.pend) && R.pend.length) {
    for (const x of R.pend) {
      if (!guardOn(d)) break;
      const calc = autoCalc(d, x.c, x.k, {}, facilityConfig);
      const won = passRoll(x.c, x.k) < calc.p;
      const n = { c: x.c, k: x.k, how: 'pass', won, R: +calc.R.toFixed(2), p: +calc.p.toFixed(2) };
      if (!won) {
        n.loss = applyLoss(d, x.c, x.k, calc.R, () => passRoll(x.c, x.k + 0.5));
        if (R.c === x.c) R.done[raidL(x.k)] = 'lost';
      }
      news(d, n);
    }
    R.pend = [];
    ch = true;
  }
  return ch;
}
/* 아직 안 본 정리 소식(화면이 보여 주고 지운다) */
export const takeNews = (d) => { const R = d.raid; const n = R && Array.isArray(R.news) ? R.news.slice() : []; if (R) R.news = []; return n; };

/* ---------- 방어 시설(STORY.md 7.4) ---------- */
/* 다음 단계 값: { lv(다음), coin, parts, bp(설계도가 있어야 하나), bpOk } | null(3단계) */
export function facCost(d, id, B = baseB(d)) {
  const lv = facLv(d, id) + 1;
  if (lv > DEF.facCost.length) return null;
  const C = DEF.facCost[lv - 1];
  const have = !!(d.guard && d.guard.bp && d.guard.bp[FACILITY_BP[id]||id]);
  return { lv, coin: up(B * C.b), parts: C.parts, bp: C.bp, bpOk: !C.bp || have };
}
// 이야기에 맞춰 여는 시설(종탑·조명등·의무실)은 그 전에 지었으면 그대로 쓰고 강화한다.
export const facUnlocked=(d,id)=>!FACILITY_UNLOCK[id]||(d.maxL|0)>=FACILITY_UNLOCK[id]||(NEW_FACILITY_IDS.includes(id)?c02RewardUnlocked(id==='mg_tower'?'mg-tower':id,d.cyc?.[2]?.maxL??1):facLv(d,id)>0);
export function buildFac(d, id, expectedLv) {
  if (!FAC[id]) return { ok: false, why: '' };
  if(!facUnlocked(d,id))return {ok:false,why:'아직 건설할 수 없어요'};
  if(expectedLv!==undefined&&expectedLv!==facLv(d,id))return {ok:false,why:'시설 단계가 바뀌었어요'};
  if (!guardOn(d)) return { ok: false, why: '첫 밤 행렬 뒤에 지을 수 있어요' };
  if (raidDue(d)) return { ok: false, why: '비상이에요 — 행렬을 막은 뒤에 지어요' };
  if (scarred(d, id)) return { ok: false, why: '침식 흔적부터 걷어요' };
  const c = facCost(d, id);
  if (!c) return { ok: false, why: '가장 높은 단계예요' };
  if (c.lv === 1 && !FAC[id].dedicated && facCount(d) >= facSlots(d)) return { ok: false, why: '시설 칸이 다 찼어요 — 마을이 커지면 늘어요' };
  if (!c.bpOk) return { ok: false, why: `${FAC[id].name} 설계도가 있어야 해요` };
  const why = pay(d, c.coin, c.parts, 'facility');
  if (why) return { ok: false, why };
  ensureFort(d).fac[id] = c.lv;
  return { ok: true, lv: c.lv };
}

/* ---------- 복구(STORY.md 7.8) ---------- */
export const needRepair = (d) => !!(d.fort && ((d.fort.scar && d.fort.scar.length) || d.fort.sleep > 0));
export const repairCost = (d, B = baseB(d)) => ({ coin: up(B * DEF.repair.b), parts: DEF.repair.parts });
/* 고친다: 흔적 하나(먼저 생긴 것)를 걷고 홀린 주민을 모두 데려온다. how = 'pay'(값) | 'run'(복구 의뢰 판을 이겼다 — 무료) */
export function repair(d, how = 'pay') {
  if (!needRepair(d)) return { ok: false, why: '고칠 곳이 없어요' };
  if (how === 'pay') { const c = repairCost(d); const why = pay(d, c.coin, c.parts, 'repair'); if (why) return { ok: false, why }; }
  const fort = d.fort;
  const id = fort.scar.shift() || '';
  if (id) fort.fixed[id] = 1;
  const woke = fort.sleep | 0;
  fort.sleep = 0;
  return { ok: true, fixed: id, woke };
}
/** Terminal-only receipt: direct reward/injury, village effects and the run
 * id belong in one caller-owned progress commit. No active raid resume. */
export function applyRaidSettlement(d,p,onDirect=()=>{}) {
  if(runWasSettled(d,p.id))return {ok:true,already:true};
  let result=null;
  if(p.fix){
    if(p.won){
      // A delayed result must never repair the NEXT scar instead.
      if((d.fort?.scar?.[0]??'')!==p.scar || (d.fort?.sleep??0)!==p.sleep)return {ok:false,stale:true};
      result=repair(d,'run');
    }
  }else{
    if(!claimDirectRaidSettlement(d,p.c,p.k,p.id))return {ok:false,stale:true};
    let roll=0;
    result=p.won?winRaid(d,p.c,p.k,p.rec,()=>p.rolls[roll++]??0):loseRaid(d,hurtLess(d));
    onDirect(d,{won:p.won,lead:p.lead});
  }
  rememberRunSettlement(d,p.id);
  return {ok:true,result};
}
/* 복구 의뢰 판의 행렬(그 회차에서 경보가 온 가장 늦은 행렬 — 없으면 첫 행렬) */
export function repairRun(d) {
  const c = raidCycle(d);
  return { c, k: raidTop(d, c) || 1, fix: 1 };
}

/* ---------- 방어전에 드는 시설 · 소모품 · 장비(core.newRaid 옵션 — 단계 6, 없으면 판 그대로) ---------- */
export function raidOpts(d, c, k, pick = {}) {
  const cons = consFix(d, c, k, pick);
  const kinds = raidKinds(c, k).all;
  const ready = d.guard ? d.guard.units.filter((u) => !(u.hurt > 0)) : [];
  const o = {};
  const mag = facOn(d, 'magazine');
  const fire = (mag ? Math.ceil(mag / 2) : 0) + (cons.ammo | 0);
  if (fire) o.fire = fire;
  if (facOn(d, 'barricade')) o.wall = facOn(d, 'barricade');
  if (facOn(d, 'lamp')) o.lamp = facOn(d, 'lamp');
  if (facOn(d, 'infirmary')) o.medic = 1;
  if (cons.guard) o.guardN = 1;
  if (cons.flare || (ready.some((u) => u.kit === 'flare') && kinds.some((x) => x === 'elite' || x === 'king'))) o.flare = 1;
  if (ready.some((u) => u.kit === 'sandbag')) o.armorUp = 1;
  const spUp = {};
  for (const u of ready) { if (u.kit === 'scope' && u.cls === 'sniper') spUp.sniper = 1; if (u.kit === 'ammo' && u.cls === 'heavy') spUp.heavy = 1; }
  if (Object.keys(spUp).length) o.spUp = spUp;
  o.facilities=getDefenseLayout(d);
  o.facilityAmmo=cons.ammo|0;
  return { opt: o, cons };
}
/* 직접 방어전을 시작할 때 소모품 값을 낸다(지면 다시 할 때도 그 판의 몫을 낸다) */
export function payCons(d, cons) {
  const cc = consCost(d, cons);
  const why = pay(d, cc.coin, cc.parts, 'raid-direct-cons');
  return why ? { ok: false, why } : { ok: true, ...cc };
}
/* 종탑: 방어전에서 잃은 병사 일부가 판 끝에 돌아온다(단계마다 10% — 결과 화면의 남은 병력) */
export const bellBack = (d, lost) => Math.floor(Math.max(0, lost) * 0.1 * facOn(d, 'bell'));

/* ---------- 막사: 훈련 · 전술 장비(STORY.md 7.3) ---------- */
const today = (d) => (d.town && d.town.day) | 0;
export const trainedToday = (d) => !!(d.guard && d.guard.train != null && d.guard.train === today(d));
export function trainCost(d, u, B = baseB(d)) {
  if (!u) return null;
  return { coin: up(B * DEF.train.b * (1 + DEF.train.step * (u.grade - 1)) * (1 - DEF.trainDeco.cut * Math.min(DEF.trainDeco.max, placedN(d, 'guard')))), xp: DEF.train.xp };
}
export function trainUnit(d, uid) {
  const g = d.guard;
  const u = g && g.units.find((x) => x.id === uid);
  if (!u) return { ok: false, why: '' };
  if (trainedToday(d)) return { ok: false, why: '오늘은 훈련했어요 — 출격 한 번 뒤에 또 해요' };
  if (u.hurt > 0) return { ok: false, why: '다친 조는 쉬어야 해요' };
  if (unitMax(u)) return { ok: false, why: '레벨 상한이에요 — 승급하면 더 올라요' };
  const c = trainCost(d, u);
  const why = pay(d, c.coin);
  if (why) return { ok: false, why };
  u.xp = (u.xp | 0) + c.xp;
  u.lv = unitLv(u);
  g.train = today(d);
  return { ok: true, lv: u.lv };
}
export const kitCost = (d, B = baseB(d)) => ({ coin: up(B * DEF.kit.b), parts: DEF.kit.parts });
export function craftKit(d, id) {
  const g = d.guard;
  if (!g || !KIT[id]) return { ok: false, why: '' };
  if (!g.bp[id]) return { ok: false, why: `${KIT[id].name} 설계도가 있어야 해요` };
  const c = kitCost(d);
  const why = pay(d, c.coin, c.parts, 'guard-kit');
  if (why) return { ok: false, why };
  g.kits[id] = (g.kits[id] | 0) + 1;
  return { ok: true };
}
/* 조에 장비를 단다(id '' = 뗀다 — 떼면 창고로 돌아온다). 조 하나에 한 칸 */
export function equipKit(d, uid, id) {
  const g = d.guard;
  const u = g && g.units.find((x) => x.id === uid);
  if (!u) return { ok: false, why: '' };
  if (id && !KIT[id]) return { ok: false, why: '' };
  if (id && !(g.kits[id] > 0)) return { ok: false, why: '창고에 없어요 — 막사에서 만들어요' };
  if (u.kit && KIT[u.kit]) g.kits[u.kit] = (g.kits[u.kit] | 0) + 1;
  u.kit = '';
  if (id) { g.kits[id]--; if (!g.kits[id]) delete g.kits[id]; u.kit = id; }
  return { ok: true };
}

/* ---------- 방어 시트에 보이는 것 ---------- */
/* 행렬의 꾀(2회차부터 — 배운 적 · 변이): { foes: [이름], muts: [{ name, text }] } | null */
const FOE_NAME = { bomb: '자폭 좀비', shield: '방패 정예', cart: '수레 좀비', leap: '도약 좀비', heal: '치유 좀비', firez: '불 좀비', mole: '땅굴 좀비', ice: '얼음 좀비' };
export function raidTwistInfo(c, k) {
  const t = raidTwist(k, c);
  if (!t) return null;
  return { foes: t.foes.map((id) => FOE_NAME[id] || id), muts: t.muts.map((id) => ({ id, name: MUTATIONS[id].name, text: MUTATIONS[id].text(1) })) };
}
export { raidInfo, BP };
/* 수비대 막사 · 방어 시설 건물의 점: 고칠 곳이 있다 */
export const fortDot = (d) => needRepair(d);
/* 자동 방어 기대값(도구 · 시험): 1.5B를 내고 확률 p로 1.4B */
export const autoExpect = (d, c, k) => { const B = baseB(d), a = autoCalc(d, c, k, {}); return { p: a.p, net: a.p * sideReward(d, c, k, 'auto', B).coin - autoCost(d, B) }; };
export { guardReady };

// DR results must report actual returned troops, never recalculate from the current save.
export const raidBellReturned=(s,d)=>s.raid?.front?(s.raid.facilities?.find(f=>f.id==='bell')?.contribution.returned||0):bellBack(d,s.stats.lost|0);
