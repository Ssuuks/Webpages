// 방어전 셈: 위협과 막을 확률, 방어 시설 · 소모품 · 장비, 졌을 때 생기는 피해와 복구 값.
import {c02RewardUnlocked} from './c02.js';
import { FACILITY_C02_REWARD, FACILITY_UNLOCK, FACILITY_BP, FACILITY_TRIAL, getDefenseLayout, getFacilityAutoScore } from './facilities.js';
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
import { endedCycles, placedN } from './store.js';
import {
  GUARD, CLASS, BP, guardOn, guardReady, hurtN, unitLv, baseB, raidCycle, raidTop, raidInfo, syncRaid, loseRaid,
} from './guard.js';

/* ---------- 수치 [초안 — STORY.md 7.4 · 7.5 · 7.8 · 5.3] ---------- */
export const DEF = {
  odds: [[0.6, 0.2], [0.8, 0.45], [1.0, 0.7], [1.2, 0.9], [1.3, 0.98]],   // R → 막을 확률(점 사이는 곧게, 0.6 아래는 R에 비례해 0까지)
  gear: 0.05,                   // 총 · 방탄 한 단계: 배율 +0.05
  unit: 0.05, unitLv: 0.05, good: 1.25,   // 조 몫 = 0.05 × 등급 × (1 + 0.05 × 레벨), 상성이 맞으면 ×1.25
  r0: 1.2,                      // 기본 수비대의 R(시설 · 소모품 없이) — T를 정한다. 1.2 = 90%: 직접 길의 수비대는 거의 막고, L35부터 자동만 한 수비대(보상 70% · 지면 부상)가 70% 남짓
  fac: 0.05, lampRush: 0.05,    // 시설 몫 F: 바리케이드 · 감시탑 · 조명등 단계마다 +0.05, 조명등은 질주 행렬에 단계마다 +0.05 더
  auto: 1.5, hire: [2.5, 3],    // 자동 1.5B · 위임 2.5~3B(행렬이 셀수록 3B 쪽)
  cons: {                       // 소모품(한 번의 방어에 3개까지): 값 · R +
    guard: { name: '임시 경비', b: 0.5, r: 0.1, what: '시작 병력 +10%' },
    ammo: { name: '탄약', b: 0.3, r: 0.05, what: '화력 +1' },
    flare: { name: '조명탄', parts: 2, r: 0.1, what: '보스 체력 −15%', only: ['elite', 'king'] },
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
  towerAt: FACILITY_UNLOCK.tower-1, // L24 승리 뒤 감시탑 1단계 — 자동 방어가 열린다
};
/* 방어 시설(STORY.md 7.4) — 설계도 id와 같다 */
export const FACS = [
  { id: 'barricade', name: '바리케이드', f: true, auto: '독립 시설 전력 · 지면 먼저 고장 나요', direct: '충돌 손실 흡수 · 파손되면 멈춰요' },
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
  { id: 'sandbag', name: '모래주머니', what: '자동 방어 강화, 직접 방어 방탄 +1', bonus: () => 0.05 },
  { id: 'scope', name: '망원경', what: '저격 · 정찰조용 — 자동 강화, 직접 방어 저격수 +1레벨', bonus: (u) => (u.cls === 'sniper' || u.cls === 'scout' ? 0.05 : 0) },
  { id: 'flare', name: '조명탄', what: '정예 · 대왕 행렬용 — 자동 강화, 직접 방어 보스 체력 −15%', bonus: (u, kinds) => (kinds.some((k) => k === 'elite' || k === 'king') ? 0.08 : 0) },
  { id: 'ammo', name: '예비 탄통', what: '중화기조용 — 자동 강화, 직접 방어 로켓병 +1레벨', bonus: (u) => (u.cls === 'heavy' ? 0.05 : 0) },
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
/** 방어 시설의 단계(없으면 0). */
export const facLv = (d, id) => (d.fort && d.fort.fac ? d.fort.fac[id] | 0 : 0);
/** 그 시설이 고장 났는지 본다. */
export const scarred = (d, id) => !!(d.fort && Array.isArray(d.fort.scar) && d.fort.scar.includes(id));
/* 쓸 수 있는 시설 단계(침식되면 0) */
export const facOn = (d, id) => (scarred(d, id) ? 0 : facLv(d, id));
/** 마을 단계로 정해지는 방어 시설 칸 수. */
export const facSlots = (d) => GUARD.slots[Math.max(1, Math.min(4, townStage(d)))];
/** 칸을 차지하는 방어 시설 수. */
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
/** 고른 소모품의 값(코인 · 부품). */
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
  if (pw.share > 0) parts.push(`분대 ${f2(1 + pw.share)}`);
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
/** 막을 확률을 유리 · 불리 같은 말로 바꾼다. */
export const raidEdge = (p) => (RAID_EDGE.find(([min]) => Math.round(100 * p) >= Math.round(100 * min)) || RAID_EDGE[RAID_EDGE.length - 1])[1];
function powerSummary(d, n, g, cons) {
  const units = d.guard ? d.guard.units.filter((u) => !(u.hurt > 0)).length : 0;
  const facs = getDefenseLayout(d).filter((f) => f.active).length;
  const used = Object.values(cons).reduce((a, x) => a + x, 0);
  const from = [`병력 ${n}명`, `총 ${g.gun}`, `방탄 ${g.armor}`, units ? `분대 ${units}` : '', facs ? `시설 ${facs}` : '', used ? `소모품 ${used}` : ''].filter(Boolean);
  return from.join(' · ');
}

/* ---------- 무엇이 열렸나 · 값 ---------- */
export const autoOpen = (d) => facOn(d, 'tower') > 0;
/** 자동 방어를 못 쓰는 이유. */
export const autoWhy = (d) => (facLv(d, 'tower') ? '감시탑 수리 필요' : `1장 레벨 ${DEF.towerAt} 클리어 필요 (감시탑)`);
/** 경비 고용(반드시 막는 방어)이 열렸는지 본다. */
export const hireOpen = (d) => endedCycles(d) >= 1;
/** 자동 방어 값(코인). */
export const autoCost = (d, B = baseB(d)) => up(B * DEF.auto);
/** 경비 고용 값(코인). 뒤 행렬일수록 비싸다. */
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
/* R에 따라: 홀린 주민(종탑 · 확성기면 바로 정신을 차린다), R < 0.9면 침식 흔적 하나(공병조가 막는다 → 바리케이드가 먼저 → 다른 시설) · 부상.
   지면 이길 때까지 다시 막으므로(2026-12-25 사용자 결정) 거듭 져도 나빠지지 않게 한다: 고장은 한 번에 한 곳, 홀린 주민은 수리할 때까지 더 늘지 않는다.
   감시탑은 고장 나지 않는다 — 자동 방어로 다시 막는 길이 늘 열려 있다 */
export function applyLoss(d, c, k, R, rnd = Math.random) {
  const fort = ensureFort(d);
  const out = { sleep: 0, scar: '', mark: '', blocked: '', hurt: 0, unit: '', woke: false };
  const bell = facOn(d, 'bell') > 0, mega = !!(d.guard && d.guard.units.some((u) => u.kit === 'megaphone' && !(u.hurt > 0)));
  if (bell || mega) out.woke = bell ? 'bell' : 'megaphone';
  else if (!(fort.sleep > 0)) { out.sleep = DEF.sleep(raidK(k)); fort.sleep = out.sleep; }
  if (R < DEF.deep) {
    const eng = d.guard && d.guard.units.some((u) => u.cls === 'engineer' && !(u.hurt > 0));
    const pool = fort.scar.length ? [] : FACS.filter((f) => f.id !== 'tower' && facLv(d, f.id) > 0).map((f) => f.id);
    if (eng && pool.length) out.blocked = 'engineer';
    else if (pool.length) {
      const id = pool.includes('barricade') ? 'barricade' : pool[Math.min(pool.length - 1, Math.floor(rnd() * pool.length))];
      out.scar = id; fort.scar.push(id);
    }
    const h = loseRaid(d, hurtLess(d));
    out.hurt = h.hurt;
    out.unit = h.unit;
  }
  return out;
}
const news = (d, n) => { const R = d.raid; if (!Array.isArray(R.news)) R.news = []; R.news.push(n); while (R.news.length > 6) R.news.shift(); };

/* 지나간 행렬의 정리 굴림 — 행렬마다 정해진 값(같은 저장을 다시 열어도 같다) */
export const passRoll = (c, k) => (hash(VERSION, 'raidpass', c, raidK(k)) >>> 0) / 4294967296;

/* ---------- 진행에 맞추기(불러온 뒤 · 판 끝 — 멱등) ---------- */
/* guard.syncRaid(결성 · 지나감) + 감시탑 선물(1회차 L24 승리 뒤) + 지나간 행렬 정리(수수료 · 보상 없는 자동 방어 — 지면 잠시의 상태). 바뀐 것이 있으면 true */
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
export const facUnlocked=(d,id)=>facLv(d,id)>0||(FACILITY_C02_REWARD[id]
  ? c02RewardUnlocked(FACILITY_C02_REWARD[id],d.cyc?.[2]?.maxL??1)
  : !FACILITY_UNLOCK[id]||(d.maxL|0)>=FACILITY_UNLOCK[id]);

/* ---------- 복구(STORY.md 7.8) ---------- */
export const needRepair = (d) => !!(d.fort && ((d.fort.scar && d.fort.scar.length) || d.fort.sleep > 0));
/** 시설 하나를 고치는 값. */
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
/* 종탑: 방어전에서 잃은 병사 일부가 판 끝에 돌아온다(단계마다 10% — 결과 화면의 남은 병력) */
export const bellBack = (d, lost) => Math.floor(Math.max(0, lost) * 0.1 * facOn(d, 'bell'));

/* ---------- 막사: 훈련 · 전술 장비(STORY.md 7.3) ---------- */
const today = (d) => (d.town && d.town.day) | 0;
/** 오늘 이미 훈련했는지 본다. */
export const trainedToday = (d) => !!(d.guard && d.guard.train != null && d.guard.train === today(d));
/** 병과 조 훈련의 값과 얻는 경험치. */
export function trainCost(d, u, B = baseB(d)) {
  if (!u) return null;
  return { coin: up(B * DEF.train.b * (1 + DEF.train.step * (u.grade - 1)) * (1 - DEF.trainDeco.cut * Math.min(DEF.trainDeco.max, placedN(d, 'guard')))), xp: DEF.train.xp };
}
/** 전술 장비 하나를 만드는 값. */
export const kitCost = (d, B = baseB(d)) => ({ coin: up(B * DEF.kit.b), parts: DEF.kit.parts });

/* ---------- 방어 시트에 보이는 것 ---------- */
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

// DR results must report actual returned troops, never recalculate from the current save.
export const raidBellReturned=(s,d)=>s.raid?.front?(s.raid.facilities?.find(f=>f.id==='bell')?.contribution.returned||0):bellBack(d,s.stats.lost|0);
