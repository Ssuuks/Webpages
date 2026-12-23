import {C02_LEVELS,c02ChaptersCleared,c02WorldUnlocks,c02AmmoRegion,c02AmmoEvent,c02AmmoUnlocked} from './c02.js';
/* 진행 저장 — 키는 'squad.v1' 그대로, v2는 필드를 더하기만 한다(옛 탭이 저장해도 새 필드가 남는다).
   localStorage가 막혀 있으면(사생활 보호 모드 등) 메모리로 계속 돈다. */
import { HEROES, HERO_IDS, HERO_MAX_LV, HERO_LV_HARD, heroesEarned, heroCap, CAPS, PET_IDS, PET_MAX_LV, PET_SLOTS, AMMO, RELICS, RELIC_IDS, GUNS, LEARN, LEARN_IDS, MATES, MATE_IDS, matesEarned, STAR_MAX, CALL } from './roster.js';
import { SCENES } from './story.js';
import { normalizeAcquisitions, normalizeNews } from './brstate.js';
import { C1_LEVELS, worldOf, ammoUnlockRegion, regionAmmoUnlocked } from './c1.js';
export { UPG_CYCLE_K, upgradePrice as upgCost } from './domain/roster.js';

const KEY = 'squad.v1';
const BAK = 'squad.bak';
const CORRUPT = 'squad.corrupt';
export const SAVE_V = 2;

export function defaults() {
  return {
    v: SAVE_V,
    maxL: 1,          // 열린 가장 높은 레벨
    cur: 1,           // 다음에 할 레벨
    stars: {},        // 레벨 → 별(0~3)
    best: {},         // 레벨 → 최고 남은 병력
    coins: 0,
    upg: { start: 0, fire: 0, coin: 0 },
    set: { sound: true, music: true, vibe: true, shake: true, low: false, preview: false, autoSkill: false, hitbox: false },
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
    /* 밤 행렬 · 수비대(STORY.md 7 · 11절 — PLAN.md 단계 5): guard는 첫 경보에 생긴다(guard.syncRaid — 그 전에는 null). 수비대는 줄지 않는다 */
    guard: null,                     // { n 병력, hurt 다친 수, heal 낫기까지 출격 수, gun · armor 공용 장비 단계, units [{ id, cls, grade, lv, xp, kit, hurt }], kits, bp 설계도, open 열린 병과, uid }
    raid: { c: 1, done: {}, rec: {}, coin: [], woke: 0, pend: [], news: [] },   // 이번 회차의 행렬(done: 경보 레벨 → 'direct' | 'auto' | 'hire' | 'pass' | 'lost'), 기록(rec — 회차를 넘어 남는다), 최근 캠페인 정산(B), 행렬에서 깨운 주민, 단계 6: pend 정리할 지나간 행렬 [{ c, k }] · news 정리 소식(화면이 보이고 지운다)
    fort: { fac: {}, scar: [], sleep: 0, fixed: {} },   // 방어 시설(STORY.md 7.4 · 7.8 — 단계 6): 시설id → 단계, 침식 흔적(시설id), 잠든 주민 수, 고친 자리(판자 그림), gift(감시탑을 받았다)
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
/* 선형 해금 단계만(예전 이름 — endlessUnlocks를 부른다) */
export function endlessStage(d, stageMax = 1) {
  return endlessUnlocks(d, stageMax).unl;
}
/* 강화 단계(10단계 위 포함)와 영웅 레벨(Lv5 위 포함) */
export const upgLv = (d, id) => (d.upg[id] | 0) + (d.upgX ? d.upgX[id] | 0 : 0);
export function addUpg(d, id) { if ((d.upg[id] | 0) < 10) d.upg[id] = (d.upg[id] | 0) + 1; else d.upgX[id] = (d.upgX[id] | 0) + 1; }
/* 최종 강화(57.7): 그 강화가 최종 상한(CAPS.upgFinal)이면 열린다. finLv = 산 +N */
export const finLv = (d, id) => (d.fin ? d.fin[id] | 0 : 0);
export const finOpenFor = (d, id) => upgLv(d, id) >= CAPS.upgFinal;
export function addFin(d, id) { if (!d.fin) d.fin = { start: 0, fire: 0, coin: 0 }; d.fin[id] = (d.fin[id] | 0) + 1; }
/* 대장 레벨: 단계 3부터는 mates[id].lv가 정본. 옛 칸(heroes.lv — 옛 탭이 Lv5로 자른다 · heroX)도 함께 올려 옛 탭이 읽어도 같게 둔다 */
const legacyHeroLv = (d, id) => { const l = d.heroes.lv[id] | 0; return l + (l >= HERO_MAX_LV && d.heroX ? d.heroX[id] | 0 : 0); };
/* 단계 4: 대장 키트가 있는 동료 아홉 모두 — 옛 칸(heroes.lv)은 옛 영웅 셋(HERO_IDS)만 */
export const heroLvOf = (d, id) => (d.mates && d.mates[id] && HEROES[id] ? Math.max(d.mates[id].lv | 0, legacyHeroLv(d, id)) : legacyHeroLv(d, id));
export function addHeroLv(d, id) {
  const next = heroLvOf(d, id) + 1;
  if (d.mates && d.mates[id]) d.mates[id].lv = next;
  if (!HERO_IDS.includes(id)) return;
  if ((d.heroes.lv[id] | 0) < HERO_MAX_LV) d.heroes.lv[id] = Math.min(HERO_MAX_LV, next);
  else d.heroX[id] = next - HERO_MAX_LV;
}

let memory = null;
let mode = 'ok';       // ok | memory | full
export const storageMode = () => mode;

/* 저장소를 실제로 쓸 수 있는지 한 번 확인한다 */
export function probe() {
  try {
    localStorage.setItem('squad.probe', '1');
    localStorage.removeItem('squad.probe');
    mode = 'ok';
  } catch (e) {
    mode = e && (e.name === 'QuotaExceededError' || e.code === 22) ? 'full' : 'memory';
  }
  return mode;
}

const num = (v, d = 0) => (Number.isFinite(+v) ? +v : d);
const clampInt = (v, a, b) => Math.max(a, Math.min(b, Math.floor(num(v, a))));

/* 주민 명부 칸: 레벨(1~60) → 아는 동료 id */
function fixRoll(r) {
  const out = {};
  if (r && typeof r === 'object') for (const k of Object.keys(r)) {
    const L = Math.floor(+k);
    if (L >= 1 && L <= CYCLE_LEVELS && typeof r[k] === 'string' && MATES[r[k]]) out[L] = r[k];
  }
  return out;
}

/* 값 범위를 고치고, 지난 진행으로 얻었어야 할 영웅을 채운다 */
export function normalize(o) {
  const d = defaults();
  const out = {
    ...d, ...o,
    lastLaunchId: typeof o.lastLaunchId==='string'&&/^[a-z0-9-]{1,96}$/i.test(o.lastLaunchId)?o.lastLaunchId:'',
    settledRuns:Array.isArray(o.settledRuns)?[...new Set(o.settledRuns.filter(x=>typeof x==='string'&&/^[a-z0-9-]{1,96}$/i.test(x)))]:[],
    upg: { ...d.upg, ...(o.upg || {}) },
    set: { ...d.set, ...(o.set || {}) },
    stars: { ...(o.stars || {}) },
    best: { ...(o.best || {}) },
    tips: { ...(o.tips || {}) },
    fails: { ...(o.fails || {}) },
    heroes: { sel: (o.heroes && o.heroes.sel) || '', lv: { ...((o.heroes && o.heroes.lv) || {}) } },
    codex: { ...d.codex, ...(o.codex || {}) },
    stats: { ...d.stats, ...(o.stats || {}) },
    seenHeroes: Array.isArray(o.seenHeroes) ? o.seenHeroes.slice() : [],
    cyc: {},
    upgX: { ...d.upgX, ...(o.upgX && typeof o.upgX === 'object' ? o.upgX : {}) },
    fin: { ...d.fin, ...(o.fin && typeof o.fin === 'object' ? o.fin : {}) },
    heroX: { ...(o.heroX && typeof o.heroX === 'object' ? o.heroX : {}) },
    endless: { ...d.endless, ...(o.endless && typeof o.endless === 'object' ? o.endless : {}) },
  };
  if (num(o.v, 1) > SAVE_V) out.v = num(o.v);   // 더 새 버전의 저장은 버전을 낮추지 않는다
  else out.v = SAVE_V;
  out.coins = Math.max(0, Math.floor(num(out.coins)));
  out.maxL = clampInt(out.maxL, 1, 100000);
  out.cur = clampInt(out.cur, 1, out.maxL);
  out.plays = Math.max(0, Math.floor(num(out.plays)));
  for (const k of Object.keys(out.stars)) out.stars[k] = clampInt(out.stars[k], 0, 3);
  for (const k of Object.keys(out.upg)) out.upg[k] = clampInt(out.upg[k], 0, 10);
  for (const k of Object.keys(out.codex)) if (!Array.isArray(out.codex[k])) out.codex[k] = [];
  // 영웅: 모르는 id는 버리고, 레벨은 1..상한, 진행으로 얻은 영웅은 채운다
  const cap = heroCap(out.maxL);
  for (const id of Object.keys(out.heroes.lv)) {
    if (!HERO_IDS.includes(id)) delete out.heroes.lv[id];
    else out.heroes.lv[id] = clampInt(out.heroes.lv[id], 1, Math.min(HERO_MAX_LV, Math.max(cap, out.heroes.lv[id] | 0)));
  }
  for (const id of heroesEarned(out.maxL, totalStars(out))) if (!out.heroes.lv[id]) out.heroes.lv[id] = 1;
  if (!out.heroes.lv[out.heroes.sel]) out.heroes.sel = Object.keys(out.heroes.lv)[0] || '';
  // 엔드게임 필드: 10단계 위 강화는 10단계를 채운 강화에만, Lv5 위 영웅 레벨은 Lv5인 영웅에만(산 것은 깎지 않는다)
  for (const k of Object.keys(out.upgX)) out.upgX[k] = out.upg[k] >= 10 ? clampInt(out.upgX[k], 0, 10000) : 0;
  for (const k of Object.keys(out.fin)) if (k in d.fin) out.fin[k] = clampInt(out.fin[k], 0, 10000); else delete out.fin[k];   // 최종 강화: 아는 칸만, 0 이상 정수(산 것은 깎지 않는다)
  for (const id of Object.keys(out.heroX)) {
    if (!HERO_IDS.includes(id) || (out.heroes.lv[id] | 0) < HERO_MAX_LV) delete out.heroX[id];
    else out.heroX[id] = clampInt(out.heroX[id], 0, HERO_LV_HARD - HERO_MAX_LV);
  }
  // 회차 진행: 앞 회차를 끝낸 데까지만 읽는다
  const src = o.cyc && typeof o.cyc === 'object' ? o.cyc : {};
  for (let c = 2; c <= LAST_CAMPAIGN_CYCLE && src[c] && typeof src[c] === 'object' && endedCycles(out) >= c - 1; c++) {
    const p = src[c];
    const q = { maxL: clampInt(p.maxL, 1, cycLevels(c) + 1), cur: 1, stars: { ...(p.stars || {}) }, best: { ...(p.best || {}) }, fails: { ...(p.fails || {}) } };
    if (p.roll && typeof p.roll === 'object') q.roll = fixRoll(p.roll);   // 주민 명부(2회차부터 — 쓴 적이 있을 때만 생긴다)
    q.cur = clampInt(p.cur, 1, Math.min(cycLevels(c), q.maxL));
    for (const k of Object.keys(q.stars)) q.stars[k] = clampInt(q.stars[k], 0, 3);
    out.cyc[c] = q;
  }
  out.cycle = clampInt(out.cycle, 1, maxCycle(out));
  out.endSeen = clampInt(out.endSeen, 0, endedCycles(out));
  for (const k of ['best', 'bestN', 'runs', 'unl', 'kings', 'rel', 'bestT', 'm5', 'm10', 'm20', 'rtix']) out.endless[k] = Math.max(0, Math.floor(num(out.endless[k])));
  // 펫: 모르는 id는 버리고, 레벨 1..PET_MAX_LV, 조각·알은 0 이상
  const ps = o.pets && typeof o.pets === 'object' ? o.pets : {};
  const pets = { own: {}, sel: '', eggs: Math.max(0, Math.floor(num(ps.eggs))), pity: clampInt(ps.pity, 0, 99), got: num(ps.got) ? 1 : 0 };
  for (const id of Object.keys(ps.own && typeof ps.own === 'object' ? ps.own : {})) {
    if (!PET_IDS.includes(id) || !ps.own[id]) continue;   // 옛 펫 여섯만(핵심 셋의 지원 솜씨는 옛 칸에 안 든다)
    pets.own[id] = { lv: clampInt(ps.own[id].lv, 1, PET_MAX_LV), sh: Math.max(0, Math.floor(num(ps.own[id].sh))) };
  }
  pets.sel = pets.own[ps.sel] ? ps.sel : '';
  // 여러 마리 출격: slots(연 자리 수 1..PET_SLOTS.length), team(출격하는 펫 — 가진 것만 한 번씩, 자리 수까지). 예전 저장은 고른 한 마리로. sel은 늘 team의 첫 마리
  pets.slots = Math.max(clampInt(ps.slots, 1, PET_SLOTS.length), slotFloor(out));   // 2회차 장 끝에 열리는 칸(CHAPTER_UNLOCKS — 코인으로 먼저 산 칸은 그대로)
  pets.team = (Array.isArray(ps.team) ? ps.team : pets.sel ? [pets.sel] : []).filter((id, i, l) => pets.own[id] && l.indexOf(id) === i).slice(0, pets.slots);
  pets.sel = pets.team[0] || '';
  out.pets = pets;
  // 탄종: 모르는 id는 보통탄으로(열렸는지는 쓸 때 모은 별로 본다)
  const am = o.ammo && typeof o.ammo === 'object' ? o.ammo : {};
  // 캠페인(sel)과 무한모드(selE)는 따로 고른다 — 옛 저장(한 칸)은 무한모드에 그 탄을, 캠페인에는 무한모드 전용 탄이 아니면 그대로
  const selE = AMMO[am.selE] ? am.selE : AMMO[am.sel] ? am.sel : '';
  out.ammo = { sel: AMMO[am.sel] && !AMMO[am.sel].b2 ? am.sel : '', selE, seen: Math.max(0, Math.floor(num(am.seen))) };
  const su = o.supply && typeof o.supply === 'object' ? o.supply : {};
  out.supply = { men: su.men === true, legend: su.legend === true, revive: su.revive === true, relic: typeof su.relic === 'string' && su.relic.length < 24 ? su.relic : '' };
  const gn = o.gun && typeof o.gun === 'object' ? o.gun : {};
  out.gun = { sel: GUNS[gn.sel] ? gn.sel : 'rifle' };
  migrateMates(o, out);
  out.acquisitions = normalizeAcquisitions(o.acquisitions, out);
  // 이야기: 본 장면(모르는 id도 그대로 — 더 새 탭이 더한 것). 처음 여는 옛 저장은 지난 장면을 모두 본 것으로 치고 지난 이야기에 열어 둔다
  const sty = o.story && typeof o.story === 'object' && Array.isArray(o.story.seen) ? o.story : null;
  const seenIds = sty ? sty.seen.filter((id, i, l) => typeof id === 'string' && id.length < 40 && l.indexOf(id) === i).slice(0, 400) : SCENES.filter((sc) => sceneReached(out, sc.when)).map((sc) => sc.id);
  out.story = { ...(sty || {}), seen: seenIds };
  out.roll = fixRoll(o.roll);
  // 마을: 알려진 칸은 값을 고치고, 더 새 탭이 더한 칸(꾸미기 · 광장 …)은 그대로 둔다
  const tw = o.town && typeof o.town === 'object' && !Array.isArray(o.town) ? o.town : {};
  out.town = { ...tw, day: clampInt(tw.day, 0, 1e9) };
  out.guard = fixGuard(o.guard);
  out.raid = fixRaid(o.raid);
  out.fort = fixFort(o.fort);
  out.town = fixTown(out.town);
  out.bond = fixBond(o.bond, out, !(o.bond && typeof o.bond === 'object'));
  out.quest = fixQuest(o.quest);
  out.lab = fixLab(o.lab);
  out.send = fixSend(o.send, out);
  return out;
}

/* 현장 의뢰(quest.js): 1~60 레벨 키만 · 값은 1 */
function fixQuest(q) {
  const res = {};
  if (q && typeof q === 'object' && !Array.isArray(q)) for (const k of Object.keys(q)) { const L = +k; if (q[k] && Number.isInteger(L) && L >= 1 && L <= CYCLE_LEVELS) res[L] = 1; }
  return res;
}

/* 연구소(lab.js): 여섯 칸 · 문자열만(모르는 id는 lab.js가 무시한다 — 더 새 탭이 더한 갈래일 수 있다) */
function fixLab(a) {
  const src = Array.isArray(a) ? a : [];
  return Array.from({ length: 6 }, (_, i) => (typeof src[i] === 'string' ? src[i] : ''));
}

/* 파견(send.js): 합류한 동료만 · 한 동료 한 번 · 셋까지. 모르는 칸은 그대로 */
function fixSend(a, out) {
  const res = [];
  for (const x of Array.isArray(a) ? a : []) {
    if (!x || typeof x !== 'object' || !out.mates[x.id] || res.some((y) => y.id === x.id)) continue;
    res.push({ ...x, to: clampInt(x.to, 0, 5), back: Math.max(0, Math.floor(num(x.back))), at: Math.max(0, Math.floor(num(x.at))) });
  }
  return res.slice(0, 3);
}

/* 밤 행렬 · 수비대의 모양(STORY.md 11절): 숫자는 0 이상 정수, 아는 병과 · 결과만 — 더 새 탭이 더한 칸은 그대로 둔다. 결성 · 지나감은 guard.syncRaid */
export const GUARD_CLS = ['sniper', 'heavy', 'engineer', 'medic', 'scout'];
const RAID_DONE = ['direct', 'pass', 'auto', 'hire', 'lost'];
function fixGuard(g) {
  if (!g || typeof g !== 'object' || Array.isArray(g)) return null;
  const n = clampInt(g.n, 1, 1e6);
  const units = (Array.isArray(g.units) ? g.units : []).filter((u) => u && typeof u === 'object' && GUARD_CLS.includes(u.cls)).slice(0, 12).map((u, i) => {
    const grade = clampInt(u.grade, 1, 5);
    const xp = Math.max(0, Math.floor(num(u.xp)));
    return { ...u, id: typeof u.id === 'string' && u.id.length < 12 ? u.id : 'u' + (i + 1), cls: u.cls, grade, xp, lv: Math.min(2 * grade, 1 + Math.floor(xp / 10)), kit: typeof u.kit === 'string' && u.kit.length < 24 ? u.kit : '', hurt: clampInt(u.hurt, 0, 9) };
  });
  const ids = new Set();
  for (const u of units) { while (ids.has(u.id)) u.id += '+'; ids.add(u.id); }
  const cnt = (o) => { const r = {}; if (o && typeof o === 'object' && !Array.isArray(o)) for (const k of Object.keys(o)) if (k.length < 24) { const v = Math.max(0, Math.floor(num(o[k]))); if (v) r[k] = v; } return r; };
  const bp = {};
  if (g.bp && typeof g.bp === 'object' && !Array.isArray(g.bp)) for (const k of Object.keys(g.bp)) if (k.length < 24 && g.bp[k]) bp[k] = 1;
  const hurt = clampInt(g.hurt, 0, n - 1);
  return {
    ...g, n, hurt, heal: hurt ? clampInt(g.heal, 0, 9) : 0,
    gun: clampInt(g.gun, 1, 10), armor: clampInt(g.armor, 1, 10), units, kits: cnt(g.kits), bp,
    open: (Array.isArray(g.open) ? g.open : []).filter((c, i, l) => GUARD_CLS.includes(c) && l.indexOf(c) === i),
    uid: Math.max(clampInt(g.uid, 0, 1e6), units.length),
    ...(g.train != null ? { train: clampInt(g.train, 0, 1e9) } : {}),
  };
}
function fixRaid(r) {
  const o = r && typeof r === 'object' && !Array.isArray(r) ? r : {};
  const done = {}, rec = {};
  if (o.done && typeof o.done === 'object') for (const k of Object.keys(o.done)) if (/^\d{1,2}$/.test(k) && RAID_DONE.includes(o.done[k])) done[k] = o.done[k];
  if (o.rec && typeof o.rec === 'object') for (const k of Object.keys(o.rec)) {
    const v = o.rec[k];
    if (!/^\d{1,2}$/.test(k) || !v || typeof v !== 'object') continue;
    const f = {};
    for (const key of ['p', 'a', 'f']) if (v[key]) f[key] = 1;
    if (Object.keys(f).length) rec[k] = f;
  }
  return {
    ...o, c: clampInt(o.c, 1, 1e4), done, rec,
    ...(Array.isArray(o.drSettled)?{drSettled:[...new Set(o.drSettled.filter(id=>typeof id==='string'&&id.length>0&&id.length<=80))].slice(-64)}:{}),
    coin: (Array.isArray(o.coin) ? o.coin : []).map((x) => Math.floor(num(x))).filter((x) => x > 0).slice(-5),
    woke: Math.max(0, Math.floor(num(o.woke))),
    pend: (Array.isArray(o.pend) ? o.pend : []).filter((x) => x && typeof x === 'object').map((x) => ({ c: clampInt(x.c, 1, 1e4), k: clampInt(x.k, 1, 12) })).slice(0, 24),
    news: (Array.isArray(o.news) ? o.news : []).filter((x) => x && typeof x === 'object').slice(-6),
  };
}

/* 방어 시설 · 지면(단계 6): 아는 시설만 · 단계 1~3, fort.scar는 지은 시설만(겹치지 않게), fort.mark는 SCAR_MORE만(중복 없이), 잠든 주민 0 이상 정수 — 더 새 탭이 더한 칸은 그대로 */
export const FORT_IDS = ['barricade', 'tower', 'lamp', 'bell', 'magazine', 'infirmary','mg_tower','mortar'];
/* 7-E3: 방어 시설 밖 침식 대상(fort.mark) — 꾸미기 상점 · 의뢰 게시판 · 생활 시설(deco.LIFE id와 같다 — 시험이 본다) */
export const SCAR_MORE = ['shop', 'quests', 'diner', 'ice', 'works', 'tea', 'spa', 'gift'];
function fixFort(f) {
  const o = f && typeof f === 'object' && !Array.isArray(f) ? f : {};
  const fac = {}, fixed = {};
  if (o.fac && typeof o.fac === 'object') for (const id of FORT_IDS) { const v = clampInt(o.fac[id], 0, 3); if (v) fac[id] = v; }
  if (o.fixed && typeof o.fixed === 'object') for (const id of [...FORT_IDS, ...SCAR_MORE]) if (o.fixed[id]) fixed[id] = 1;
  const scar = (Array.isArray(o.scar) ? o.scar : []).filter((id, i, l) => fac[id] && l.indexOf(id) === i);
  const out = { ...o, fac, scar, sleep: Math.max(0, Math.floor(num(o.sleep))), fixed };
  const mark = (Array.isArray(o.mark) ? o.mark : []).filter((id, i, l) => SCAR_MORE.includes(id) && l.indexOf(id) === i);
  if (mark.length) out.mark = mark; else delete out.mark;
  if (o.gift) out.gift = 1; else delete out.gift;
  return out;
}

/* 마을(town.js · village.js · deco.js): 알림(최근 16 — village.NEWS_MAX와 같게) · 꾸미기 놓은 것 · 상점에서 산 것 · 파견에서 찾은 것 · 이주민 · 축제 · 알린 꾸미기 · 알린 만족도 단계.
   모양만 고친다 — 꾸미기 id · 건물 id가 맞는지는 deco.js가 본다(store는 꾸미기 표를 모른다). 모르는 칸은 그대로 */
function fixTown(t) {
  const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
  // BR6 sidecar normalization retains FIFO identity even after reload.
  const news = normalizeNews({ ...t });
  const place = {};
  for (const [k, v] of Object.entries(obj(t.place) || {})) if (Array.isArray(v)) place[k] = v.filter((x) => typeof x === 'string').slice(0, 16);
  const buy = {};
  for (const [k, v] of Object.entries(obj(t.buy) || {})) { const n = clampInt(v, 0, 3); if (n) buy[k] = n; }
  const found = {};
  for (const [k, v] of Object.entries(obj(t.found) || {})) if (v) found[k] = 1;
  const out = { ...news, place, buy, found, mig: Math.max(0, Math.floor(num(t.mig))), wait: Math.max(0, Math.floor(num(t.wait))), fest: Math.max(-1, Math.floor(num(t.fest, -1))), camp: Math.floor(num(t.camp, -1)) };
  if (obj(t.got)) { out.got = {}; for (const k of Object.keys(t.got)) if (t.got[k]) out.got[k] = 1; } else delete out.got;
  if (t.joy != null && Number.isFinite(+t.joy)) out.joy = clampInt(t.joy, 1, 3); else delete out.joy;
  return out;
}
/* 건물 bid에 놓은 꾸미기 수(town.place — 7-E1). 가게 효과는 이 수로 셈한다 */
export const placedN = (d, bid) => { const p = d.town && d.town.place && d.town.place[bid]; return Array.isArray(p) ? p.length : 0; };
/* 인연(bond.js): 합류한 동료만 · 점수 0 이상 정수 · 알림 단계 0~5 · 누른 날 −1 이상. 옛 저장(칸이 없음)은 합류한 동료의 첫 단계 알림을 낸 것으로 친다(한꺼번에 아홉 줄이 뜨지 않게) */
function fixBond(b, out, old) {
  const src = b && typeof b === 'object' && !Array.isArray(b) ? b : {};
  const res = {};
  for (const id of MATE_IDS) {
    if (!out.mates[id]) continue;
    const x = src[id] && typeof src[id] === 'object' ? src[id] : {};
    res[id] = { ...x, p: Math.max(0, Math.floor(num(x.p))), s: clampInt(x.s ?? (old ? 1 : 0), 0, 5), t: Math.max(-1, Math.floor(num(x.t, -1))), q: Math.max(0, Math.floor(num(x.q))) };
  }
  return res;
}

/* 동료 옮기기(STORY.md 4.7): mates가 없는 저장만 한 번 — 영웅 레벨 그대로 · 1성, 펫 성 = ⌈Lv/2⌉ · 신호 = 조각, 알 하나 = 부품 CALL.egg,
   고른 영웅 · 펫 출격 목록 = 덱. 이미 5성이면 공명 0. 그 뒤로는 새 칸만 읽는다(두 번 열어도 같다).
   늘 하는 것: 진행으로 합류한 동료를 Lv1 · 1성으로 채우고, 옛 탭이 올린 영웅 레벨 · 펫 레벨은 받는다(max — 줄지 않는다). 덱은 옛 칸(heroes.sel · pets.team)에도 비춘다 */
function migrateMates(o, out) {
  const had = o.mates && typeof o.mates === 'object' && !Array.isArray(o.mates);
  const mates = {};
  const fix = (m) => {
    const star = clampInt(m && m.star, 1, STAR_MAX);
    return { lv: clampInt(m && m.lv, 1, HERO_LV_HARD), star, sig: Math.max(0, Math.floor(num(m && m.sig))), res: star >= STAR_MAX ? Math.max(0, Math.floor(num(m && m.res))) : 0 };
  };
  if (had) for (const id of MATE_IDS) if (o.mates[id] && typeof o.mates[id] === 'object') mates[id] = fix(o.mates[id]);
  const legacyMax = {};
  for (const id of HERO_IDS) { const l = legacyHeroLv(out, id); if (l) legacyMax[id] = l; }
  const own = out.pets.own;
  if (!had) {
    for (const id of Object.keys(legacyMax)) if (MATES[id]) mates[id] = { lv: legacyMax[id], star: 1, sig: 0, res: 0 };
    for (const id of Object.keys(own)) if (MATES[id]) mates[id] = { lv: 1, star: Math.max(1, Math.min(STAR_MAX, Math.ceil(own[id].lv / 2))), sig: own[id].sh | 0, res: 0 };
  } else {
    for (const id of Object.keys(legacyMax)) if (mates[id]) mates[id].lv = Math.max(mates[id].lv, legacyMax[id]); else if (MATES[id]) mates[id] = { lv: legacyMax[id], star: 1, sig: 0, res: 0 };
    for (const id of Object.keys(own)) if (mates[id]) mates[id].star = Math.max(mates[id].star, Math.min(STAR_MAX, Math.ceil(own[id].lv / 2)));
  }
  for (const id of matesEarned(out.maxL, totalStars(out))) if (!mates[id]) mates[id] = { lv: 1, star: 1, sig: 0, res: 0 };
  out.mates = {};
  for (const id of MATE_IDS) if (mates[id]) out.mates[id] = mates[id];   // 합류 차례로(두 번 열어도 같은 모양)
  const eggs = had ? 0 : CALL.egg * (out.pets.eggs | 0);
  out.parts = Math.max(0, Math.floor(num(o.parts))) + eggs;
  const c = o.call && typeof o.call === 'object' ? o.call : {};
  out.call = { pity: clampInt(c.pity, 0, CALL.pity - 1), pick: Math.max(0, Math.floor(num(c.pick))), packDay: Math.floor(num(c.packDay, -1)), packN: clampInt(c.packN, 0, 99) };
  // 덱: 대장은 대장 키트가 있는 합류한 동료, 지원은 지원 솜씨가 있는 합류한 동료(대장과 다른 · 한 번씩 · 열린 칸까지)
  const dk = had && o.deck && typeof o.deck === 'object' ? o.deck : { lead: out.heroes.sel, sup: out.pets.team };
  const canLead = (id) => MATES[id] && MATES[id].lead && mates[id];
  const lead = canLead(dk.lead) ? dk.lead : canLead(out.heroes.sel) ? out.heroes.sel : HERO_IDS.find(canLead) || '';   // 저절로 고르는 대장은 옛 셋에서만(옛 저장의 덱 그대로 — 고개 길 여섯은 사람이 골랐을 때만)
  const sup = (Array.isArray(dk.sup) ? dk.sup : []).filter((id, i, l) => MATES[id] && MATES[id].sup && mates[id] && id !== lead && l.indexOf(id) === i).slice(0, out.pets.slots);
  out.deck = { lead, sup };
  out.heroes.sel = lead;
  out.pets.team = sup.filter((id) => own[id]);   // 옛 탭은 가진 펫만 안다
  out.pets.sel = out.pets.team[0] || '';
}

// Record the exact durable input behind each mutable progress copy. Timestamps
// are for display, not write authority; distinct writes can share a clock tick.
const progressSource = new WeakMap();
export function progressIsIsolated() {
  try { localStorage.getItem(KEY); return false; } catch { return true; }
}
export function progressIsCurrent(data, { replacement = false } = {}) {
  if (!progressSource.has(data) || (!replacement && (data.corrupt || data.v > SAVE_V))) return false;
  try { return progressSource.get(data) === localStorage.getItem(KEY); }
  catch { return progressSource.get(data) === memory; }
}
export function load() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch { raw = memory; }
  let data;
  try {
    data = normalize(raw ? JSON.parse(raw) : defaults());
  } catch {
    // 읽지 못한 원본은 지우지 않고 옆에 둔다
    try { localStorage.setItem(CORRUPT, raw); } catch { /* 무시 */ }
    data = normalize(defaults());
    data.corrupt = true;
  }
  progressSource.set(data, raw);
  return data;
}

export const runWasSettled=(d,id)=>!!id&&(d.lastRunId===id||d.settledRuns?.includes(id));
export function rememberRunSettlement(d,id){
  if(!id||runWasSettled(d,id))return false;
  d.settledRuns=[...(d.settledRuns??[]),id];
  d.lastRunId=id;
  return true;
}
export function save(data) {
  data.updated = Date.now();
  const copy = { ...data };
  delete copy.corrupt;
  const raw = JSON.stringify(copy);
  memory = raw;
  try { localStorage.setItem(KEY, raw); mode = 'ok'; } catch (e) {
    mode = e && (e.name === 'QuotaExceededError' || e.code === 22) ? 'full' : 'memory';
    if (mode === 'full') {
      // 부수적인 칸부터 비우고 한 번 더
      // 되돌리기용 보관(BAK)은 남긴다 — 방금 약속한 되돌리기가 사라지지 않게
      try { localStorage.removeItem(CORRUPT); localStorage.setItem(KEY, raw); mode = 'ok'; } catch { /* 메모리에만 */ }
    }
  }
  const accepted = mode === 'ok' || progressIsIsolated();
  if (accepted) progressSource.set(data, raw);
  return accepted;
}

export function wipe() {
  memory = null;
  try { localStorage.removeItem(KEY); } catch { /* 무시 */ }
  return normalize(defaults());
}

/* 가져오기·초기화 전에 지금 진행을 한 칸 보관(되돌리기용). 저장소에 못 쓰면 이 탭 동안만 메모리에 둔다. */
let bakMemory = null;
let bakMemoryOnly = false;
export function keepBackup(data) {
  bakMemory = { at: Date.now(), data: JSON.parse(JSON.stringify(data)) };
  try { localStorage.setItem(BAK, JSON.stringify(bakMemory)); bakMemoryOnly = false; } catch { bakMemoryOnly = true; }
  return true;
}
export function readBackup() {
  let raw;
  try { raw = localStorage.getItem(BAK); } catch { return bakMemory; }
  if (!raw) return bakMemoryOnly ? bakMemory : null;
  try {
    const o = JSON.parse(raw);
    return o && o.data ? o : null;
  } catch { return null; }
}
export function dropBackup() { bakMemory = null; bakMemoryOnly = false; try { localStorage.removeItem(BAK); } catch { /* 무시 */ } }

/* 강화 */
export const UPGRADES = [
  { id: 'start', name: '시작 병력', max: 10, effect: (lv) => `${12 + 2 * lv}명으로 출발${lv ? ` · 무한모드 게이트 밖 손실 −${Math.round(100 * (1 - 1 / (1 + 0.007 * lv)))}%` : ''}` },   // 71절(66.2): 무한모드 방호(core BUILD.startDef)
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
export function capStage(d) {
  if (endedCycles(d) < 1) return 1;
  return end2Done(d) ? 4 : allStars(d) ? 3 : 2;
}
/* 단계의 끝(강화 단계 · 영웅 레벨). 단계 1은 진행에 따라 그 안에서 열린다 */
export const upgMaxAt = (stage) => (stage <= 1 ? 10 : Math.min(CAPS.upgFinal, CAPS.upgOpen + CAPS.upgStep * (stage - 2)));
export const heroMaxAt = (stage) => (stage <= 1 ? HERO_MAX_LV : Math.min(CAPS.heroFinal, CAPS.heroOpen + CAPS.heroStep * (stage - 2)));

/* ---------- 2회차 장 끝 해금(STORY.md 9절 — roster.CHAPTER_UNLOCKS) ----------
   저장하지 않고 2회차 진행에서 셈한다. 지금 조건(별 · 무한모드 기록 · 코인)도 그대로라 '먼저 닿는 쪽'으로 열린다 */
/* A region clears only after its last C02 stage. */
export const chapterEnds = d => c02ChaptersCleared(d.cyc?.[2]?.maxL??1);
export const chapterUnlocks = d => c02WorldUnlocks(d.cyc?.[2]?.maxL??1);

/* 2회차 장 끝에 열리는 지원 칸 수(0 = 아직) — 코인으로 먼저 산 칸이 더 많으면 그쪽 */
export const slotFloor = (d) => chapterUnlocks(d).slots;
/* 탄종이 열렸나: 관통·부식은 지역 진행, 속사·빙결·작렬·전격은 마을의 소개 장면을 본 뒤, 나머지는 별 문턱. ammoChapter = 그 탄종을 여는 2회차 장(없으면 0) */
export const ammoOpenOf = (d, id) => ammoUnlockRegion(id)
  ? regionAmmoUnlocked(id, {endedCycles:endedCycles(d),currentCycle:d.cycle,endSeen:d.endSeen,cycle2MaxLevel:d.cyc?.[2]?.maxL})
  : c02AmmoEvent(id) ? !!d.story?.seen?.includes(c02AmmoEvent(id))
  : !!AMMO[id] && totalStars(d) >= AMMO[id].stars;
/* 별과 진행을 모두 채워 마을에서 소개 장면을 기다리는 탄종 */
export const ammoEventReady = (d) => Object.keys(AMMO).filter((id) => c02AmmoEvent(id) && !ammoOpenOf(d, id)
  && c02AmmoUnlocked(id, d.cyc?.[2]?.maxL ?? 1) && totalStars(d) >= AMMO[id].stars);
export const ammoChapter=id=>(c02AmmoRegion(id)?.index??-1)+1;

/* ---------- 이야기 장면의 때(story.js SCENES의 when) — 이 저장에서 이미 지났나 ---------- */
export function sceneReached(d, when) {
  if (when.firstDefenseSafe) return false; // special occurrence only; replay still follows seen/history
  if (when.unlock === 'first') return (d.plays | 0) > 0 || (d.maxL | 0) > 1 || totalStars(d) > 0;
  if (when.minClear && (d.maxL | 0) <= when.minClear) return false;
  if (when.join) return !!d.mates?.[when.join];
  if (when.guard) return !!(d.guard && d.guard.n > 0);   // 밤 행렬: 수비대가 생겼다(첫 경보 — guard.syncRaid)
  const c = when.cycle | 0;
  if (when.ending) return endedCycles(d) >= c;
  const P = c <= 1 ? d : d.cyc && d.cyc[c];
  return !!P && (P.maxL | 0) > (when.L | 0);   // 레벨 카드 앞 · 깬 직후 모두: 그 레벨을 깼으면 지난 것
}

/* 도감·통계 기록 */
export function seen(data, kind, id) {
  const list = data.codex[kind];
  if (list && !list.includes(id)) { list.push(id); return true; }
  return false;
}
