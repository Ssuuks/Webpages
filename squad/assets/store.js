import {C02_LEVELS,c02ChaptersCleared,c02WorldUnlocks,c02AmmoEvent,c02AmmoUnlocked} from './c02.js';
/* 진행 상태의 처음 값과, 진행에서 계산하는 값(회차 · 별 · 상한 · 해금). 읽기만 한다 — 저장과 불러오기는 app/ · persistence/가 맡는다. */
import { HEROES, HERO_MAX_LV, CAPS, AMMO, RELICS, RELIC_IDS, LEARN, LEARN_IDS } from './roster.js';
import { C1_LEVELS, ammoUnlockRegion, regionAmmoUnlocked } from './c1.js';
export { upgradePrice as upgCost } from './domain/roster.js';

export const SAVE_V = 2;

/** 옛 한 덩어리 저장 모양의 처음 값을 만든다. */
export function defaults() {
  return {
    v: SAVE_V,
    maxL: 1,          // 열린 가장 높은 레벨
    cur: 1,           // 다음에 할 레벨
    stars: {},        // 레벨 → 별(0~3)
    best: {},         // 레벨 → 최고 남은 병력
    coins: 0,
    upg: { start: 0, fire: 0, coin: 0 },
    set: { sound: true, music: true, vibe: true, shake: true, low: false, preview: false, autoSkill: false, hitbox: false, campfireMotion: true, ignoreSystemReducedMotion: false },
    tips: {},         // 한 번 본 안내
    fails: {},        // 레벨 → 연속 실패 수
    plays: 0,
    heroes: { sel: '', lv: {} },     // 합류한 영웅 → 레벨
    acquisitions: [],                // BR5: actual new ownership receipts, not story seen or legacy migration
    seenHeroes: [],                  // 합류 안내를 본 영웅
    codex: { foe: [], unit: [], hero: [], biome: [] },
    stats: { wins: 0, kills: 0, bossKills: 0, maxN: 0, spGot: 0, heroUses: 0, resumes: 0, spUp: 0, flips: 0 },   // spUp·flips: SIM 9(특수병 레벨 업·빨간 게이트 역전)
    lastRunId: '',
    lastLaunchId: '',  // a staged initial checkpoint is resumable only after this commit
    settledRuns: [],
    backupAt: 0,
    nagged: 0,
    updated: 0,
    /* 엔드게임(ENDGAME.md) — 모두 필드 추가다. 1회차의 진행은 위 maxL·cur·stars·best·fails 그대로(옛 탭이 읽고 써도 깨지지 않는다) */
    cycle: 1,                        // 지금 하는 회차(1부터)
    endSeen: 0,                      // 엔딩 화면을 본 가장 높은 회차
    cyc: {},                         // 2회차부터의 진행: { '2': { maxL, cur, stars, best, fails } }
    upgX: { start: 0, fire: 0, coin: 0 },   // 10단계 위로 산 강화(upg는 옛 탭이 0~10으로 자르므로 따로 둔다)
    fin: { start: 0, fire: 0, coin: 0 },    // 최종 강화(57.7 — 무한모드에만): 강화가 최종(30단계)이면 그 칸이 +N으로 이어진다 — 시작 병력 칸 = 방호
    heroX: {},                       // 영웅마다 Lv5 위로 올린 레벨(heroes.lv는 옛 탭이 5로 자른다)
    endless: { best: 0, bestN: 0, runs: 0, unl: 0, kings: 0, rel: 0, bestT: 0, m5: 0, m10: 0, m20: 0, rtix: 0 },   // 87절: rtix = 시작 유물 보급 무료 남은 번(20분 첫 이정표)   // 80절: 최고 판 시간(초) · 이정표를 넘긴 판 수   // 무한모드 최고 기록(잡은 보스 수·최대 병력)과 판 수, 알린 해금 단계, 대왕 누적 처치, 출발 카드가 알린 유물 수
    pets: { own: {}, sel: '', team: [], slots: 1, eggs: 0, pity: 0, got: 0 },   // 펫: 가진 펫 → { lv, sh(조각) }, 고른 펫, 알 개수, 천장 세기, 받은 첫 알
    ammo: { sel: '', selE: '', seen: 0 },   // 탄종(ARSENAL.md 3절): 캠페인에 고른 탄종('' = 보통탄), 무한모드 준비 화면에서 고른 탄종(selE — 무한모드 전용 탄 포함), 열림 안내를 본 별 문턱. 열림은 저장하지 않고 모은 별로 센다
    gun: { sel: 'rifle' },
    story: { seen: [] },             // 이야기(STORY.md 3.4 · 11절 — PLAN.md 단계 2): 본 장면 id(한 번만 보여 준다). 옛 저장은 처음 열 때 지난 장면을 본 것으로 친다(normalize)
    roll: {},                        // 주민 명부(STORY.md 6.4): 1회차 레벨 → 그 레벨을 처음 깬 대장 id. 2회차부터는 cyc[c].roll(처음 쓸 때 생긴다). 나머지(이름 · 곳 · 한 줄)는 chronicle.js가 셈한다
    town: { day: 0 },                // 마을(STORY.md 11절 · PLAN.md 단계 1): 출격 날짜(출격 1번 = 하루). 주민 수 · 마을 단계는 저장하지 않고 별 · 회차 진행에서 셈한다(town.js)
    /* 동료(STORY.md 4 · 11절 — PLAN.md 단계 3): 옛 heroes · pets는 지우지 않고, 처음 열 때(mates가 없을 때) 한 번 옮긴다(normalize) */
    mates: {},                       // 동료id → { lv(대장 레벨), star(성 1~5), sig(쌓인 신호), res(공명) } — 합류한 동료만
    deck: { lead: '', sup: [] },     // 덱: 대장 하나 + 지원(열린 칸 pets.slots까지)
    parts: 0,                        // 부품(알이 나오던 자리)
    call: { pity: 0, pick: 0, packDay: -1, packN: 0 },   // 무전탑: 천장 셈 · 고르는 신호(아직 안 준 것) · 부품 꾸러미를 산 날 · 그날 산 수
    /* 밤 행렬 · 수비대(guard.js): guard는 첫 경보에 생긴다(그 전에는 null). 병력 · 장비는 저장하지 않고 주민 수와 시설에서 셈한다 */
    guard: null,                     // { units: [{ id, cls, grade 1~3, out 함께 나감 }], open: [합류한 분대], uid, lead? 방어전 대장(없으면 편성의 대장) }
    raid: { c: 1, done: {}, rec: {}, coin: [], woke: 0 },   // 이번 회차의 행렬(done: 경보 레벨 → 'direct' | 'auto' | 'lost' 피해 감수 | 'pass', fall? 마지막으로 진 방어, gone? 끌려간 주민), 기록(rec — 회차를 넘어 남는다), 최근 캠페인 정산(B), 행렬에서 구한 주민
    fort: { fac: {} },               // 방어 시설: 시설id → 단계, gift(감시탑을 받았다)
    bond: {},                        // 인연(STORY.md 10.2 — bond.js): 동료id → { p 점수, s 알림을 낸 단계, t 광장에서 누른 날, q 들은 모닥불 수 }. 합류한 동료만
    quest: {},                       // 현장 의뢰(STORY.md 10.1 — quest.js): 2회차에서 이룬 레벨 → 1(현장 노트)
    send: [],                        // 파견(STORY.md 10.3 — send.js): [{ id, to, back, at }]
    lab: [],                         // 연구소(STORY.md 10.1 — lab.js): 단계마다 고른 갈래 id, '' = 아직
    supply: { men: false, legend: false, revive: false, relic: '' },   // 무한모드 출격 보급품(ENDGAME.md 27절): 다음 출격에 살 것 — 출격하는 순간 코인을 내고 비운다           // 총 종류(ENDGAME.md 21절 — 무한모드 개편 판): 출격 때 들고 갈 총. 열림은 탄종처럼 모은 별로 센다
  };
}
/* 회차 하나는 L1~CYCLE_LEVELS. 그 회차의 L60을 깨면(maxL > 60) 끝난 회차다 */
export const CYCLE_LEVELS = C1_LEVELS;   // BT-C: 1회차 115판(c1.js)
/* C01 115, C02 90 (the final arena is release-gated); legacy patrol remains 60. */
export const CYC_LEVELS = 60;
export const LAST_CAMPAIGN_CYCLE = 2;
/** 그 회차의 레벨 수. */
export const cycLevels = (c) => (c <= 1 ? C1_LEVELS : c===2?C02_LEVELS:CYC_LEVELS);
const newProg = () => ({ maxL: 1, cur: 1, stars: {}, best: {}, fails: {} });
/* 회차 c의 진행 { maxL, cur, stars, best, fails } — 1회차는 저장 그 자체(옛 필드), 2회차부터는 data.cyc[c](없으면 만든다) */
export function prog(d, c = d.cycle) {
  const k = Math.max(1, c | 0);
  if (k <= 1) return d;
  if (!d.cyc[k]) d.cyc[k] = newProg();
  return d.cyc[k];
}
/* 끝낸(엔딩을 본 것으로 치는) 가장 높은 회차. 예전에 L60을 넘긴 저장(maxL > 60)은 1회차를 끝낸 것 */
export function endedCycles(d) {
  let c = 0;
  while (c < LAST_CAMPAIGN_CYCLE && (c === 0 ? d.maxL : d.cyc && d.cyc[c + 1] ? d.cyc[c + 1].maxL : 0) > cycLevels(c + 1)) c++;
  return c;
}
/* 열린 가장 높은 회차 */
export const maxCycle = (d) => Math.min(LAST_CAMPAIGN_CYCLE, endedCycles(d) + 1);
/** Keep the completion marker (last stage + 1) distinguishable from arriving at the last stage. */
export function campaignReach(d) {
  const cycle = maxCycle(d), last = cycLevels(cycle);
  const maxL = cycle === 1 ? d.maxL : d.cyc?.[cycle]?.maxL ?? 1;
  const complete = maxL > last;
  return { cycle, level: Math.min(last, maxL), complete, rank: cycle * 1000 + Math.min(last + 1, maxL) };
}
/* 무한모드 빌드의 해금(단계 해금 기획서 1절). 여는 조건은 모두 이미 저장하는 것(엔딩·무한모드 기록·회차)이라 새 진행 화폐는 없다.
   선형 단계 unl(만든 단계 stageMax = core.CARD.stageMax까지):
     1: 1회차 엔딩(무한모드와 함께) → 보스 뒤 3택 1
     2: + 무한모드 3구간에 처음 닿기(잡은 보스 best ≥ 2) → 탄 효과·탄종 상자·시너지(·장애물)
     3: + 첫 대왕(best ≥ 6) → 유물(넷)
   따로 가는 줄: flame = 2회차 엔딩(4단계 화염병 — 캠페인만 하는 사람에게도 무한모드를 다시 열 이유),
   relics = unl 3이면 RELICS의 kings 0인 넷 + 대왕 누적(kings) 2·3·4·5번에 하나씩(5단계). kings는 1단계를 넣은 뒤부터 셌으므로
   첫 대왕을 잡은 기록(best ≥ 6)이 있으면 적어도 1로 친다.
   next: 다음에 열 것과 그 조건(화면의 '다음: 3구간에 닿기' 한 줄) — { unl, best }(무한모드에서 잡은 보스 수) | { relic, kings }(대왕 누적) | null */
export function endlessUnlocks(d, stageMax = 1) {
  const ended = endedCycles(d);
  const best = d.endless ? Math.max(0, d.endless.best | 0) : 0;
  const kings = Math.max(d.endless ? Math.max(0, d.endless.kings | 0) : 0, best >= 6 ? 1 : 0);
  /* 단계 2(STORY.md 9절): 2회차 장 끝이 '먼저 닿는 쪽' — 지금 조건(무한모드 기록)은 그대로 두고 둘 중 높은 쪽. 2회차 엔딩이면 유물은 전부(대왕 누적을 기다리지 않는다) */
  const ladder = ended < 1 ? 0 : Math.max(best >= 6 ? 3 : best >= 2 ? 2 : 1, chapterUnlocks(d).unl);
  const unl = Math.max(0, Math.min(stageMax, ladder));
  const relics = unl >= 3 ? (ended >= 2 ? RELIC_IDS.slice() : RELIC_IDS.filter((id) => kings >= RELICS[id].kings)) : [];
  let next = null;
  if (unl >= 1 && unl < Math.min(3, stageMax)) next = unl === 1 ? { unl: 2, best: 2 } : { unl: 3, best: 6 };
  else if (unl >= 3) { const id = RELIC_IDS.find((r) => !relics.includes(r)); if (id) next = { relic: id, kings: RELICS[id].kings }; }
  return { unl, flame: ended >= 2, relics, next };
}
/* 무한모드 출격 자체는 2장 엔딩 뒤 소개 장면을 보면 열린다(2026-12-28 사용자 결정). 위 단계표는 그 안에서 무엇이 나오는지만 정한다 */
export const ENDLESS_SCENE = 'narrative-scene:c2_unlock_endless';
/** 무한모드를 소개할 때가 됐는지 본다(2장 엔딩 뒤). */
export {dispatchReady, callOpen} from './c02.js';
export const endlessReady = (d) => (d.endSeen | 0) >= 2;
/** 무한모드로 출격할 수 있는지 본다. */
export const endlessEntered = (d) => endlessReady(d) && !!d.story?.seen?.includes(ENDLESS_SCENE);
/* 72절: 무한모드가 아는 것(B1 — 2회차의 그 레벨을 깨야 무한모드에도 나온다). 2회차를 다 깼으면(끝낸 회차 2 이상) null = 다 안다(예전 무한모드 그대로).
   아니면 { id: true } — 2회차에서 깬 레벨(1..maxL−1)이 가르친 것만. 고르는 순서는 LEARN_IDS(판 안 지문이 저장마다 같게) */
export function learnedOf(d) {
  if (endedCycles(d) >= 2) return null;
  const p = d.cyc && d.cyc[2];
  const top = p ? Math.max(0, (p.maxL | 0) - 1) : 0;
  const out = {};
  for (const id of LEARN_IDS) if (LEARN[id].L <= top) out[id] = true;
  return out;
}
/* 강화 단계(10단계 위 포함)와 영웅 레벨(Lv5 위 포함) */
export const upgLv = (d, id) => (d.upg[id] | 0) + (d.upgX ? d.upgX[id] | 0 : 0);
/* 최종 강화(57.7): 그 강화가 최종 상한(CAPS.upgFinal)이면 열린다. finLv = 산 +N */
export const finLv = (d, id) => (d.fin ? d.fin[id] | 0 : 0);
/** 기본 강화를 끝까지 올려 최종 강화가 열렸는지 본다. */
export const finOpenFor = (d, id) => upgLv(d, id) >= CAPS.upgFinal;
/* 대장 레벨: 단계 3부터는 mates[id].lv가 정본. 옛 칸(heroes.lv — 옛 탭이 Lv5로 자른다 · heroX)도 함께 올려 옛 탭이 읽어도 같게 둔다 */
const legacyHeroLv = (d, id) => { const l = d.heroes.lv[id] | 0; return l + (l >= HERO_MAX_LV && d.heroX ? d.heroX[id] | 0 : 0); };
/* 단계 4: 대장 키트가 있는 동료 아홉 모두 — 옛 칸(heroes.lv)은 옛 영웅 셋(HERO_IDS)만 */
export const heroLvOf = (d, id) => (d.mates && d.mates[id] && HEROES[id] ? Math.max(d.mates[id].lv | 0, legacyHeroLv(d, id)) : legacyHeroLv(d, id));


/* 건물 bid에 놓은 꾸미기 수(town.place — 7-E1). 가게 효과는 이 수로 셈한다 */
export const placedN = (d, bid) => { const p = d.town && d.town.place && d.town.place[bid]; return Array.isArray(p) ? p.length : 0; };


/* 강화 */
export const UPGRADES = [
  { id: 'start', name: '시작 병력', max: 10, effect: (lv) => `${12 + 2 * lv}명으로 출발${lv ? ` · 침식 수색 게이트 밖 손실 −${Math.round(100 * (1 - 1 / (1 + 0.007 * lv)))}%` : ''}` },   // 71절(66.2): 무한모드 방호(core BUILD.startDef)
  { id: 'fire', name: '화력', max: 10, effect: (lv) => `총알 피해 +${5 * lv}%` },
  { id: 'coin', name: '보급', max: 10, effect: (lv) => `받는 코인 +${10 * lv}%` },
];
/* 값: 1~10단계는 40·1.5^단계(그대로). 11단계부터는 열 단계마다 같은 걸음을 되풀이하되 회차만큼 비싸다 —
   40·1.5^(단계 % 10) × (1 + UPG_CYCLE_K·⌊단계/10⌋): 11단계 68, 20단계 2614, 21단계 96 …
   회차 c의 +10단계 × 3종 = 13,600 × (1 + 0.7·(c−1))코인. 보급(코인 +10%/단계)이 회차마다 +100%p씩 벌이를 키우는 것과 걸음이 맞는다
   (1회차의 '벌어서 사는 순서'가 회차마다 되풀이된다 — core.expectAt(L, c)의 가정) */

/* 모은 별: 모든 회차의 합(예전에 L61+에서 받은 별도 남는다) */
export function totalStars(d) {
  let n = 0;
  for (const k in d.stars) n += d.stars[k] | 0;
  if (d.cyc) for (const c in d.cyc) for (const k in d.cyc[c].stars) n += d.cyc[c].stars[k] | 0;
  return n;
}
/* 회차 c에서 받은 별(L1~60) */
export function cycleStars(d, c) {
  const st = (c <= 1 ? d.stars : d.cyc && d.cyc[c] ? d.cyc[c].stars : null) || {};
  let n = 0;
  for (let L = 1; L <= cycLevels(c); L++) n += st[L] | 0;
  return n;
}

/* 상한 단계(ENDGAME.md 57절 — 회차마다 끝없이 풀던 상한을 2회차 안에서 끝낸다 · 57.7 보상은 단계적으로):
   1 = 1회차(엔딩 전) — 진행에 따라 강화 10단계 · 영웅 Lv5(core.upgCap · roster.heroCap, 그대로)
   2 = 2회차가 열림 — 진행 조건 없이 강화 CAPS.upgOpen · 영웅 CAPS.heroOpen까지
   + 보상 한 칸씩(순서 상관없이): 2회차 엔딩(end2Done) · 어느 회차든 L1~60 모두 별 3개(올 별3 — allStars) — 하나면 3, 둘 다면 4 = 최종(CAPS.upgFinal · heroFinal).
   올 별3을 1회차에서 해도 1회차 동안은 단계 1(2회차가 열리는 순간 3) */
export function allStars(d) {
  for (let c = 1; c <= maxCycle(d); c++) if ((c === 1 || (d.cyc && d.cyc[c])) && cycleStars(d, c) >= cycLevels(c) * 3) return true;
  return false;
}
export const end2Done = (d) => endedCycles(d) >= 2;
/* 단계 2(STORY.md 9절): 최종 상한(30단계 · Lv9)은 2회차 엔딩 하나로 연다. 올 별3은 중간 단계(25 · Lv8)를 그대로 연다 — '올 별3 = 황금 꾸미기'로 바꾸는 것은 단계 7(옛 저장이 이미 연 상한은 줄지 않는다) */
export const finalOpen = (d) => end2Done(d);
/** 강화 상한 단계(1~4, 회차와 별로 오른다). */
export function capStage(d) {
  if (endedCycles(d) < 1) return 1;
  return end2Done(d) ? 4 : allStars(d) ? 3 : 2;
}
/* 단계의 끝(강화 단계 · 영웅 레벨). 단계 1은 진행에 따라 그 안에서 열린다 */
export const upgMaxAt = (stage) => (stage <= 1 ? 10 : Math.min(CAPS.upgFinal, CAPS.upgOpen + CAPS.upgStep * (stage - 2)));
/** 강화 상한 단계에서의 영웅 최고 레벨. */
export const heroMaxAt = (stage) => (stage <= 1 ? HERO_MAX_LV : Math.min(CAPS.heroFinal, CAPS.heroOpen + CAPS.heroStep * (stage - 2)));

/* ---------- 2회차 장 끝 해금(STORY.md 9절 — roster.CHAPTER_UNLOCKS) ----------
   저장하지 않고 2회차 진행에서 셈한다. 지금 조건(별 · 무한모드 기록 · 코인)도 그대로라 '먼저 닿는 쪽'으로 열린다 */
/* A region clears only after its last C02 stage. */
export const chapterEnds = d => c02ChaptersCleared(d.cyc?.[2]?.maxL??1);
/** 2회차 진행으로 열린 것(지원 칸 · 무한모드 단계 · 탄종). */
export const chapterUnlocks = d => c02WorldUnlocks(d.cyc?.[2]?.maxL??1,d.endSeen);

/* 탄종이 열렸나: 관통·부식은 지역 진행, 속사·빙결·작렬·전격은 마을의 소개 장면을 본 뒤, 나머지는 별 문턱. ammoChapter = 그 탄종을 여는 2회차 장(없으면 0) */
export const ammoOpenOf = (d, id) => ammoUnlockRegion(id)
  ? regionAmmoUnlocked(id, {endedCycles:endedCycles(d),currentCycle:d.cycle,endSeen:d.endSeen,cycle2MaxLevel:d.cyc?.[2]?.maxL})
  : c02AmmoEvent(id) ? !!d.story?.seen?.includes(c02AmmoEvent(id))
  : !!AMMO[id] && totalStars(d) >= AMMO[id].stars;
/* 별과 진행을 모두 채워 출격 준비에서 소개 장면을 기다리는 탄종 */
export const ammoEventReady = (d) => Object.keys(AMMO).filter((id) => c02AmmoEvent(id) && !ammoOpenOf(d, id)
  && c02AmmoUnlocked(id, d.cyc?.[2]?.maxL ?? 1) && totalStars(d) >= AMMO[id].stars);

/* ---------- 이야기 장면의 때(story.js SCENES의 when) — 이 저장에서 이미 지났나 ---------- */
export function sceneReached(d, when) {
  if (when.firstDefenseSafe) return false; // special occurrence only; replay still follows seen/history
  if (when.unlock === 'first') return (d.plays | 0) > 0 || (d.maxL | 0) > 1 || totalStars(d) > 0;
  if (when.minClear && (d.maxL | 0) <= when.minClear) return false;
  if (when.join) return !!d.mates?.[when.join];
  if (when.guard) return !!d.guard;   // 밤 행렬: 수비대가 생겼다(첫 경보 — guard.syncRaid)
  const c = when.cycle | 0;
  if (when.ending) return endedCycles(d) >= c;
  const P = c <= 1 ? d : d.cyc && d.cyc[c];
  return !!P && (P.maxL | 0) > (when.L | 0);   // 레벨 카드 앞 · 깬 직후 모두: 그 레벨을 깼으면 지난 것
}

