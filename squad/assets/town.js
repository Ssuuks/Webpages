/* 마을 껍데기(STORY.md 3.3 · 6.2 · 6.3, PLAN.md 3.1) — DOM 없는 셈.
   주민 수 · 마을 단계 · 다음 단계까지는 저장하지 않고 별 · 회차 진행에서 셈한다(옛 저장도 처음 여는 순간 그만큼의 마을이 선다).
   저장하는 것은 `town.day`(출격 날짜 — 출격 1번 = 하루)와 7-E1에서 더한 꾸미기 · 이주민 · 알림 칸이다.
   판 규칙(core.js)은 건드리지 않는다 — 여기서 core에서 가져오는 것은 레벨 태그와 상한 식을 읽기만 한다. */
import { levelTag } from './core.js';
import { chapterOneUpgradeCap } from './domain/roster.js';
import { heroCapC } from './roster.js';
import { capStage, maxCycle, CYCLE_LEVELS, upgLv, upgMaxAt, heroMaxAt } from './store.js';
import { isWorldEnd, worldOf, levelAt, worldEnd, C1_LEVELS } from './c1.js';
import { C02_REGIONS, C02_LEVELS } from './c02.js';

/* 새벽 지도(STORY.md 8.2 — 7-E1): 원정 최고 기록에서 셈한다 — 저장하지 않는다. */
export const DAWN = { mig: 10, loops: 5, mon: [2, 3, 5] };
/** 무한모드 최고 기록이 이 지역(0~5)을 지난 횟수. */
export const dawnLoops = (d, i) => { const b = Math.max(0, (d.endless && d.endless.best) | 0); return b > i ? Math.floor((b - 1 - i) / 6) + 1 : 0; };
/** 무한모드 기록으로 늘어난 주민 수. */
export function dawnPop(d) { let n = 0; for (let i = 0; i < 6; i++) n += Math.min(DAWN.loops, dawnLoops(d, i)) * DAWN.mig; return n; }

/* ---------- 구조 = 주민(3.3) ---------- */
/* 구조 대상 R(L): 보통 5 · 정예(어려움) 10 · 대왕(매우 어려움) 20. 별 1 = 첫 클리어 60%, 별 2 80%, 별 3 100%.
   대왕을 깨면 지역 이주민 20 × 장(별과 상관없이). 회차마다 따로 센다 — 구조는 1 · 2회차 이야기의 몫이라 3회차(순찰)부터는 새 주민이 없다 */
export const RESCUE = { normal: 5, hard: 10, super: 20, star: [0, 0.6, 0.8, 1], migrant: 20, cycles: 2, quest: 3 };
/** 이 레벨에서 별을 다 받으면 구하는 주민 수. */
export function rescueTarget(L) {
  const t = levelTag(L).tag;
  return t === 'super' ? RESCUE.super : t === 'hard' ? RESCUE.hard : RESCUE.normal;
}
const starsIn = (n) => Math.max(0, Math.min(3, n | 0));
/* 별 n개로 구한 사람 수 */
export const rescueOf = (L, stars) => Math.round(rescueTarget(L) * RESCUE.star[starsIn(stars)]);
/* 대왕(10의 배수)을 깨서 이주해 오는 사람 수 — 별과 상관없이 깨기만 하면 */
export const migrantsOf = (L, stars) => (starsIn(stars) > 0 && L <= CYCLE_LEVELS && isWorldEnd(L) ? RESCUE.migrant * (worldOf(L) + 1) : 0);   // BT-C: 지역 끝 대왕

/* 회차 c의 레벨별 별(그 회차의 진행으로 이미 깬 레벨은 적어도 별 1로 친다 — 별을 못 적던 옛 저장도 마을이 선다) */
function starsOf(d, c, L) {
  const P = c <= 1 ? d : d.cyc && d.cyc[c];
  if (!P) return 0;
  const st = (P.stars && P.stars[L]) | 0;
  return starsIn(st || (L < (P.maxL | 0) ? 1 : 0));
}
/* 회차 c에서 구한 사람 { rescued, migrants } */
export function cyclePop(d, c) {
  let rescued = 0, migrants = 0;
  for (let L = 1; L <= CYCLE_LEVELS; L++) {
    const s = starsOf(d, c, L);
    if (!s) continue;
    rescued += rescueOf(L, s);
    migrants += migrantsOf(L, s);
  }
  return { rescued, migrants };
}
/* 주민 수 { total, rescued, migrants, … , gone } — gone은 막지 못한 밤에 끌려가 아직 돌아오지 못한 사람(guard.LOSS) */
export function townPopInfo(d) {
  let rescued = 0, migrants = 0;
  for (let c = 1; c <= Math.min(maxCycle(d), RESCUE.cycles); c++) {
    const p = cyclePop(d, c);
    rescued += p.rescued;
    migrants += p.migrants;
  }
  const woke = d.raid ? Math.max(0, d.raid.woke | 0) : 0;   // 밤 행렬에 홀린 사람을 구한 수(guard.winRaid — 1 · 2회차)
  const quest = d.quest ? Object.keys(d.quest).length * RESCUE.quest : 0;   // 현장 의뢰로 구한 사람(8-E1)
  const dawn = dawnPop(d);   // 새벽 지도 이주민(7-E1 — 셈)
  const mig = Math.max(0, (d.town && d.town.mig) | 0);   // 만족도로 온 이주민(7-E1 — deco.dayDeco가 쌓는다)
  const all = rescued + migrants + woke + quest + dawn + mig;
  const gone = d.raid ? Math.min(all, Math.max(0, d.raid.gone | 0)) : 0;
  return { total: all - gone, rescued, migrants, woke, quest, dawn, mig, gone };
}
/** 마을 주민 수. */
export const townPop = (d) => townPopInfo(d).total;

/* ---------- 마을 단계 = 이야기에서 마을이 커진 정도(6.3) ---------- */
/* 겉모습만 정한다: 마을 배경 · 밤 행렬의 문. 강화 · 영웅 레벨 상한과 방어 · 분대 칸은 store.capStage가 따로 정한다.
   clear = [회차, 레벨]을 깨면 커진다. gate = 밤 행렬에서 지키는 문 그림(0~3). 저장하지 않고 진행에서 셈한다 */
export const TOWN_STAGES = [
  null,
  { n: 1, name: '피난 캠프', tier: 'tent', gate: 0 },
  { n: 2, name: '고갯마을', tier: 'wood', gate: 1, clear: [1, levelAt(2, 10)] },   // 무너진 도시: 와장창을 물리치고 건축 자재 확보(L45)
  { n: 3, name: '고갯읍', tier: 'stone', gate: 2, clear: [1, C1_LEVELS] },   // 1장 엔딩: 공동시설과 포장길
  { n: 4, name: '고갯성', tier: 'steel', gate: 3, clear: [2, C02_REGIONS[3].start + 12] },   // 2장 L53: 나비가 마을 어귀에서 경계를 선다
  { n: 5, name: '생활 도시', tier: 'city', gate: 3, clear: [2, C02_LEVELS] },   // 2장 엔딩: 추모비를 광장으로 옮긴다
];
/** 이 레벨을 깨면 마을에 전기가 들어온다(용암 협곡 발전소 복구, L95). 단계는 그대로고 불빛만 달라진다. */
export const TOWN_POWER = worldEnd(4);
const clearedLevel = (d, [c, L]) => ((c === 1 ? d.maxL : d.cyc?.[c]?.maxL) | 0) > L;
/** 마을 성장 단계(1~5). */
export const townStage = (d) => TOWN_STAGES.reduce((n, s) => (s?.clear && clearedLevel(d, s.clear) ? s.n : n), 1);
/** 지금 마을 단계의 이름과 모습, 전기가 들어왔는지(lit). */
export const townStageInfo = (d) => ({ ...TOWN_STAGES[townStage(d)], lit: clearedLevel(d, [1, TOWN_POWER]) });

/* 출격 날짜(출격 1번 = 하루) */
export const townDay = (d) => Math.max(0, (d.town && d.town.day) | 0);
/** 마을 날짜를 하루 넘기고 새 날짜를 돌려준다. */
export function bumpDay(d) {
  if (!d.town || typeof d.town !== 'object') d.town = { day: 0 };
  d.town.day = townDay(d) + 1;
  return d.town.day;
}
/* 마을의 때: 출격 하루가 지날 때마다 낮 → 노을 → 밤 → 새벽(첫날은 낮). 저장하지 않고 날짜에서 센다 */
export const DAY_PHASES = [
  { id: 'day', name: '낮' },
  { id: 'dusk', name: '노을' },
  { id: 'night', name: '밤' },
  { id: 'dawn', name: '새벽' },
];
/** 지금 마을의 시간대. */
export const dayPhase = (d) => DAY_PHASES[townDay(d) % DAY_PHASES.length];

/* ---------- 강화 · 영웅 상한의 상태(화면 main.js와 알림 점 alerts.js가 함께 읽는다) ---------- */
/* 강화 하나 { lv, cap(지금 살 수 있는 끝), max(이 단계의 끝), canBuy, locked, maxed, at(더 올리려면 깨야 하는 레벨 — 1회차만), stage }.
   1회차는 진행에 따라 10단계(레벨 60) → 16단계(레벨 110)까지, 2회차가 열리면 진행 조건 없이 20단계, 최종(2회차 엔딩 · 올 별3) 30단계 */
export function upgState(d, id) {
  const stage = capStage(d);
  const lv = upgLv(d, id);
  const max = upgMaxAt(stage);
  const m = d.maxL;
  const cap = stage === 1 ? Math.min(max, chapterOneUpgradeCap(m)) : max;
  const maxed = lv >= max;
  const locked = !maxed && lv >= cap;
  let at = 0;
  if (locked) for (let k = m + 1; k <= CYCLE_LEVELS + 1; k++) if (chapterOneUpgradeCap(k) > lv) { at = k - 1; break; }
  return { lv, cap, max, maxed, locked, canBuy: !maxed && !locked, at, stage };
}
/* 영웅 레벨 상한: 지금 살 수 있는 끝(cap)과 이 단계의 끝(max), 더 올리려면 깨야 하는 레벨(at — 1회차만) */
export function heroLimitOf(d) {
  const stage = capStage(d);
  const max = heroMaxAt(stage);
  const m = d.maxL;
  const cap = stage === 1 ? heroCapC(1, m) : max;
  let at = 0;
  if (cap < max) for (let k = m + 1; k <= CYCLE_LEVELS + 1; k++) if (heroCapC(1, k) > cap) { at = k - 1; break; }
  return { cap, max, at, stage };
}

/* ---------- 건물(6.2) — 1단계는 지금 화면을 그대로 연다 ---------- */
/* opens: 어느 화면을 여나('levels' · 'upg' + only · 'hero' · 'pet'). 열림은 지금 화면이 열리는 조건 그대로(새 조건을 만들지 않는다) */
export const BUILDINGS = [
  { id: 'hq', name: '본부', who: '뭉치', opens: 'levels' },
  { id: 'camp', name: '훈련소', who: '뭉치', opens: 'upg', only: 'start' },
  { id: 'forge', name: '대장간', who: '대장장이', opens: 'upg', only: 'fire' },
  { id: 'depot', name: '보급창', who: '촌장', opens: 'upg', only: 'coin' },
  { id: 'lodge', name: '동료 숙소', who: '보리', opens: 'hero' },
  { id: 'armory', name: '무기고', who: '뭉치', opens: 'upg', only: 'ammo' },
  { id: 'radio', name: '무전탑', who: '방울', opens: 'pet' },
  { id: 'guard', name: '마을 방어', who: '뭉치', opens: 'guard' },   // 첫 행렬(수비대 결성) 뒤에 열린다 — 분대 · 방어 시설
  { id: 'fort', name: '방어 시설', who: '쪽지', opens: 'guard' },   // 같은 화면의 시설 칸. 꾸미기 자리로도 쓴다
];
