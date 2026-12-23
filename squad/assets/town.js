/* 마을 껍데기(STORY.md 3.3 · 6.2 · 6.3, PLAN.md 3.1) — DOM 없는 셈.
   주민 수 · 마을 단계 · 다음 단계까지는 저장하지 않고 별 · 회차 진행에서 셈한다(옛 저장도 처음 여는 순간 그만큼의 마을이 선다).
   저장하는 것은 `town.day`(출격 날짜 — 출격 1번 = 하루)와 7-E1에서 더한 꾸미기 · 이주민 · 알림 칸이다.
   판 규칙(core.js)은 건드리지 않는다 — 여기서 core에서 가져오는 것은 레벨 태그와 상한 식을 읽기만 한다. */
import { levelTag, upgCap } from './core.js';
import { heroCapC, heroCost, finCost, LEAD_IDS, CALL, STAR_MAX, STAR_SIG, resCost } from './roster.js';
import { capStage, endedCycles, maxCycle, CYCLE_LEVELS, upgLv, upgMaxAt, heroMaxAt, upgCost, finOpenFor, finLv, heroLvOf } from './store.js';
import { isWorldEnd, worldOf } from './c1.js';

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
/* 레벨 하나를 별 n개로 깼을 때 마을에 느는 사람(구조 + 이주민) */
export const popOf = (L, stars) => rescueOf(L, stars) + migrantsOf(L, stars);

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
/* 주민 수 { total, rescued, migrants } */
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
  return { total: rescued + migrants + woke + quest + dawn + mig, rescued, migrants, woke, quest, dawn, mig };
}
/** 마을 주민 수. */
export const townPop = (d) => townPopInfo(d).total;

/* ---------- 마을 단계 = 지금의 상한(6.3) ---------- */
/* 단계 값은 지금 capStage 그대로다(1 = 1회차 엔딩 전, 2 = 1회차 엔딩, +2회차 엔딩, +올 별3). 이름 · 건물 그림 단계만 새로 붙는다 */
export const TOWN_STAGES = [
  null,
  { n: 1, name: '피난 캠프', tier: 'tent' },
  { n: 2, name: '고갯마을', tier: 'wood' },
  { n: 3, name: '고갯읍', tier: 'stone' },
  { n: 4, name: '고갯성', tier: 'steel' },
];
/** 마을 성장 단계(1~4). */
export const townStage = (d) => capStage(d);
/** 지금 마을 단계의 이름과 모습. */
export const townStageInfo = (d) => TOWN_STAGES[Math.max(1, Math.min(4, townStage(d)))];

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

/* ---------- 강화 · 영웅 상한의 상태(화면 main.js와 마을 점이 함께 읽는다) ---------- */
/* 강화 하나 { lv, cap(지금 살 수 있는 끝), max(이 단계의 끝), canBuy, locked, maxed, at(더 올리려면 깨야 하는 레벨 — 1회차만), stage }.
   1회차는 진행에 따라 10단계까지(예전 그대로), 2회차가 열리면 진행 조건 없이 20단계, 최종(2회차 엔딩 · 올 별3) 30단계 */
export function upgState(d, id) {
  const stage = capStage(d);
  const lv = upgLv(d, id);
  const max = upgMaxAt(stage);
  const m = d.maxL;
  const cap = stage === 1 ? Math.min(max, upgCap(m, 1)) : max;
  const maxed = lv >= max;
  const locked = !maxed && lv >= cap;
  let at = 0;
  if (locked) for (let k = m + 1; k <= CYCLE_LEVELS + 1; k++) if (upgCap(k, 1) > lv) { at = k - 1; break; }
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

/* ---------- 다음 단계까지 ---------- */
/* 1회차 안: 상한(강화 단계 · 영웅 레벨)이 더 오르는 가장 가까운 레벨 — { kind: 'level', at(깨야 하는 레벨), left(남은 레벨 수), ending(그게 1회차 엔딩이면) }.
   그 뒤: { kind: 'end2' } 2회차 엔딩 · { kind: 'stars', have, need } 한 회차 올 별3 · 최종이면 null */
export function nextStage(d) {
  const stage = townStage(d);
  if (stage === 1) {
    const m = d.maxL;
    const max = upgMaxAt(1);
    const u0 = Math.min(max, upgCap(m, 1));
    const h0 = heroCapC(1, m);
    for (let k = m + 1; k <= CYCLE_LEVELS + 1; k++) {
      if (k === CYCLE_LEVELS + 1 || Math.min(max, upgCap(k, 1)) > u0 || heroCapC(1, k) > h0) return { kind: 'level', at: k - 1, left: k - m, ending: k === CYCLE_LEVELS + 1 };
    }
    return { kind: 'level', at: CYCLE_LEVELS, left: 1, ending: true };
  }
  if (stage >= 4) return null;
  const out = [];
  if (endedCycles(d) < 2) out.push({ kind: 'end2' });
  if (!(allStarsHave(d) >= CYCLE_LEVELS * 3)) out.push({ kind: 'stars', have: allStarsHave(d), need: CYCLE_LEVELS * 3 });
  return out[0] || null;
}
/* 어느 회차든 가장 많이 모은 회차의 별(올 별3 = L1~60 모두 ★3 = 180) */
function allStarsHave(d) {
  let best = 0;
  for (let c = 1; c <= maxCycle(d); c++) {
    const st = (c === 1 ? d.stars : d.cyc && d.cyc[c] ? d.cyc[c].stars : null) || {};
    let n = 0;
    for (let L = 1; L <= CYCLE_LEVELS; L++) n += st[L] | 0;
    best = Math.max(best, n);
  }
  return best;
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
  { id: 'guard', name: '수비대 막사', who: '뭉치', opens: 'guard' },   // 단계 5: 첫 행렬(수비대 결성) 뒤에 열린다 — 병력 모집 · 공용 장비 · 병과 조 · 승급
  { id: 'fort', name: '방어 시설', who: '쪽지', opens: 'fort' },   // 단계 6: 첫 행렬 뒤 — 시설 칸 · 짓기 · 침식 흔적 · 복구
];

/* 새 일이 있는 건물(점) — 살 수 있는 강화 · 새로 합류한 영웅 · 호출할 부품 · 올릴 성. opt: { newHero(합류 안내를 아직 안 본 영웅이 있다), petOpen(무전탑이 열렸다) } */
export function townDots(d, opt = {}) {
  const dots = {};
  const buy = (id) => {
    if (finOpenFor(d, id) && upgLv(d, id) >= upgMaxAt(capStage(d))) return d.coins >= finCost(finLv(d, id));
    const st = upgState(d, id);
    return st.canBuy && d.coins >= upgCost(st.lv);
  };
  dots.camp = buy('start');
  dots.forge = buy('fire');
  dots.depot = buy('coin');
  const lim = heroLimitOf(d);
  dots.lodge = !!opt.newHero;
  dots.grow = LEAD_IDS.some((id) => { const l = heroLvOf(d, id); return l > 0 && l < lim.cap && d.coins >= heroCost(l); });
  // 단계 3: 호출할 부품 · 줄 고르는 신호 · 올릴 수 있는 성/공명(신호가 다음 걸음만큼)
  dots.radio = !!opt.petOpen && ((d.parts | 0) >= CALL.parts || (d.call && d.call.pick > 0) || Object.values(d.mates || {}).some((m) => (m.sig | 0) >= (m.star < STAR_MAX ? STAR_SIG[m.star - 1] : resCost(m.res | 0))));
  dots.guard = !!opt.guardDot;
  dots.fort = !!opt.fortDot;   // 단계 6: 고칠 곳(침식 흔적 · 잠든 주민)이 있다   // 단계 5: 밤 행렬이 와 있다(셈은 guard.js — main.js가 flags로 넘긴다)
  return dots;
}
/** 새 소식 점이 하나라도 있는지 본다. */
export const anyDot = (dots) => Object.values(dots).some(Boolean);

// 정착 전 정산의 보조 버튼은 마을이 아니라 출격 준비로 간다.
export const resultTownDot = (d, flags) => flags.settled === true && anyDot(townDots(d, flags));
