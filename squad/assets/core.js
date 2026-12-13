// E07 product game generation, progression, and mode policies; BR/L2 owns combat.
import {PHYS,TRAP3,FOE_BASE,FOE2,WEAPON} from './catalog/combat-tuning.js';

export { TRAP3, WEAPON };

import {resolveFacilityLayout} from './facilities.js';
import {applyGateOperation} from './battle/gate.js';

import { ROAD, EDGE, SOLDIER_HP, MAX_N, SQUAD_DEPTH, hitHalf, slamZone, R_MAX, radiusWithCap } from "./battle/geometry.js";

export { ROAD, EDGE, SQUAD_DEPTH, slamZone };

import { FORK_FROM, TERRAIN, hideDistOf, LANE_X, laneC, LANES, RUSH, PAD, laneAt, FORK_TAPER, FORK, FORK_WALL, FORK_HORDE_FROM, FORK_HORDE_P, FORK_HORDE } from "./battle/terrain.js";

export { TERRAIN, hideDistOf, LANE_X, LANES, laneAt, FORK_TAPER };


import { hash } from './kernel/hash.js';

import { rand, randomBetween as U, chance } from './kernel/rng.js';

import { clamp, nice } from "./kernel/math.js";

import { DT } from './kernel/contracts.js';

export { hash, DT };

import { HEROES, unitVal, SP_LV_MAX, heroCapC, HERO_LV_HARD, CAPS, finFireLv, PETS, PET_MAX_LV, AMMO, AMMO_IDS, AMMO_IDS2, FX_NEW, fxK, FX_SLOTS, FX_BASE_LV, COMBOS, COMBO_IDS, RELICS, RELIC_IDS, MUTATIONS, MUT_IDS, MUT_MAX_LV, EGG, OBSTACLES, OBSTACLE_IDS, BUILD, fx2Val, ENH, COMBO_IDS2, GUNS, gunVal, lvNext, RELIC_CUT, RELIC_REGION, LAB, LAB_RUN, LEARN, LEARN_IDS, MUT_NEED, learnAtLevel, STAR_TRAIT } from "./roster.js";

import { CAL } from './caltable.js';

import { CYC } from './cyctable.js';

import { RAID_TABLE } from './raidtable.js';

/* 숫자부대 돌격 — 시뮬레이션 코어 (DOM 없음)
   - 고정 틱 DT, 시드 난수(mulberry32). 상태는 평범한 객체라 structuredClone으로 복제된다.
   - 화면·소리·진동은 state.ev(이번 틱에 생긴 일)만 보고 반응한다.
   - 레벨은 레벨 번호로 정해진다(모두에게 같다). 보정은 그 레벨에서 사람들이 '실제로 들고 오는 힘'(EXPECT: 기대 강화 +
     기대 영웅의 상시 효과)을 단 기준 봇으로 한다. 판 중 위협도 그 힘으로 출발한 골든 패스로 정한다.
   - 레벨 태그(levelTag): 5레벨마다 어려움, 10레벨마다 매우 어려움, 그 다음 레벨은 쉼.
     일반·쉼 레벨의 보스는 기준 병력 × m, 어려움·매우 어려움은 기준 봇(스킬·상자·특수병을 다 쓰는)이 겨우 이기는 체력 H*에서 여유를 뺀다. */

/* 물리 규칙(개편 판만 — ENDGAME.md 66.3 · 66.4 · 72절): 1 blast 폭발은 둘레 모든 것(벽 ×wall · 장갑문 · 드럼통 연쇄 · 상자 · 철창(연다) · 보스 — 추가 피해 예산), push 살아남은 좀비를 밀기(m),
   near 드럼통 폭발이 반경 안 분대에(병력 몫 — 자폭 좀비와 같이), 2 fire 불 → 드럼통(fuse초 심지), A melt 불이 느려짐 · 얼어붙음을 지운다, B shatter 얼어붙은 좀비는 폭발 ×.
   3 saw 톱날이 좀비도 벤다(sawBite 처음 · sawRate 초당 — 그 좀비 최대 체력의 몫, 73절) — 배치: 함정 길 '톱날 울타리'(GAUNT 'fence') · sawHorde 무리 앞 반쪽 톱날,
   4 밀린 좀비(폭발 · 나팔)와 뛰어내린 도약 좀비가 드럼통에 닿으면 터진다(pushT — 73절), 5 snipe 저격수 · 나비 저격에도 탄 효과(처음 맞힌 적에게, 실제로 준 피해만큼 — 74절). 짝 세기는 roster COMBO_V2(66.5) */
/* 78절(67.2 첫 묶음 — 개편 판 지형만): 구조로 더하는 함정 · 적. 수치는 [초안]
   roll 굴러오는 드럼통(from구간부터 구간마다 p, two구간부터 둘 · v m/s로 분대 쪽 · near m 안에서 구르기 시작)
   cart 수레 좀비(from구간부터 무리마다 p — 등의 드럼통: 쓰러지거나 닿으면 드럼통 폭발)
   fire 길의 불(from구간부터 구간마다 n개 · 폭 w · 길이 len — 분대 처음 hit + 닿아 있는 동안 rate/초, 좀비 초당 최대 체력의 foe)
   rock 낙석(from구간부터 구간마다 p · 한 줄에 n개 엇갈려 — 분대가 warn초 앞에 오면 그림자, warn초 뒤 떨어진다: 분대 hit · 좀비 깔림(거구 brute) · 드럼통 터짐) */


/* 72절(B1): 아는 길의 것(roster.LEARN — 2회차에서 깬 레벨이 가르친 것). 구간 · 레벨을 만드는 동안만 걸린다(buildSegment가 걸었다 푼다).
   null = 다 안다(예전 그대로 — 개편 판 지문 · 시험 주소 · 2회차를 다 깬 저장). 안 배운 것은 굴림은 그대로 하고 놓지만 않는다(같은 난수 줄에서 나머지가 같게) —
   다만 청크 하나가 통째로 빠지는 것(갈림길 · 함정 길 · 칸막이 · 행운 길 · 몰이)은 그 뒤 배치가 달라진다 */
let LEARN_ON = null;

const kn = (id) => !LEARN_ON || !!LEARN_ON[id];

/* 72절(72.2 C): 2회차 레벨이 가르치는 것(learnAtLevel) — 그 굴림은 늘 나온다(tp). 캠페인 2회차 레벨을 만드는 동안만 걸린다(buildLevel) — 무한모드는 늘 null(굴림 그대로) */
let TEACH = null;

const tp = (id, p) => (TEACH === id ? 1 : p);

/* 아는 것 목록(배열 · { id: true } 둘 다 받는다) → LEARN_IDS 순 배열. 다 알거나 없으면 null */
function learnList(x) {
  if (!x || typeof x !== 'object') return null;
  const l = LEARN_IDS.filter((id) => (Array.isArray(x) ? x.includes(id) : !!x[id]));
  return l.length === LEARN_IDS.length ? null : l;
}

const learnSet = (l) => { const o = {}; for (const id of l) o[id] = true; return o; };

/* 판 안(보스 패턴 · 변이 · 보스의 길의 것): s.learn = 아는 것의 id 배열(LEARN_IDS 순 — 다 알면 필드가 없다) */
const knS = (s, id) => !(s && s.learn) || s.learn.includes(id);

/* 72절: 개편 판의 세계 규칙(물리 규칙 1~4 · 반대 규칙 A · B · 길의 것의 동작 · 좁은 몸 · 톱날의 한 입)을 켜는 판 — 무한모드 개편 판과 캠페인 2회차부터(s.cyc).
   빌드의 것(카드 · 탄 효과 · 유물 · 상자 · 영웅 · 보스 체력 · 빠르기 곡선)은 그대로 bldOf가 맡는다. 1회차는 예전 규칙 그대로(지문) */
const physOf = (s) => !!(s && ((s.endless && s.endless.bld) || s.cyc >= 2));

/* 병력 상한: 캠페인은 MAX_N, 무한모드는 ENDLESS.maxN(사실상 없음 — 9999에서 멈추면 게이트·증원 카드가 헛돌아 위협만 커진다).
   NCAP: 레벨·구간을 만드는 동안의 상한(applyOp의 기본값 — buildSegment가 잠깐 올린다). 판 안에서는 nMax(s)를 넘긴다 */
let NCAP = MAX_N;

export const nMax = (s) => (s && s.endless ? ENDLESS.maxN : MAX_N);

/* 큰 수를 짧게: 9999까지는 그대로, 그 위는 만·억·조(세 자리 유효숫자 — 1.23만, 45.6만, 789만, 1.23억) */
export function fmtN(n) {
  const a = Math.abs(n), sg = n < 0 ? '−' : '';
  if (!(a >= 10000)) return sg + String(a);
  const [d, u] = a >= 1e12 ? [1e12, '조'] : a >= 1e8 ? [1e8, '억'] : [1e4, '만'];
  const v = a / d;
  const txt = v >= 100 ? String(Math.floor(v)) : v >= 10 ? (Math.floor(v * 10) / 10).toFixed(1) : (Math.floor(v * 100) / 100).toFixed(2);
  return sg + txt.replace(/\.?0+$/, (m) => (txt.includes('.') ? '' : m)) + u;
}

export const START_N = 12;

export const BULLET_SPEED = 48;

const BULLET_RANGE = 30;

// 무기 단계 0~3(캠페인·보통 판), 넷째 값은 과부하 코일(무한모드 유물). 개편 판은 이것이 총 ★1~10(ENDGAME.md 18.3 — ★마다 약 +30%: 다섯째 값 뒤는 +0.3씩) [초안]
const TIER_MAX = 3;

// 보통 판의 무기 단계 상한(유물이 올리면 tierMax(s))
/* 총 ★(개편 판 — 무기 단계 tier = ★ − 1): 상자와 카드가 모두 ★를 올린다. 상한은 ★5(바퀴 1~3), 19구간(바퀴 4)부터 ★10. 과부하 코일이면 +1 */
const STAR = { cap: 5, capLate: 10, lateFrom: 13 };

// 총 ★ 상한: ★5 → lateFrom구간부터 ★10(예전 19 — ENDGAME.md 20절)
const THREAT_TIER = 3;

// 무한모드 위협 식(buildSegment)이 보는 무기 단계 상한 — 코일의 넷째 단계는 위협에 안 들어가 오래 남는 이득이다
const WAKE = 45;

// 이 거리 안에 들어온 적이 다가오기 시작
export const BOSS_GAP = 28;

// 보스가 나타나는 거리
export const VERSION = 'squad-v1';

// 레벨 배치의 소금 — 바꾸지 않는다(바꾸면 모든 레벨이 달라진다)
export const SIM = 11;

const BOSS_HIT = 1.8;

// 내려찍기가 분대가 없는 칸을 노리는 확률(나머지는 분대가 선 칸 — 가만히 서 있으면 맞는다)

const BOSS_WALK_DIST = BOSS_GAP - 2.5;

// 나타나는 거리 − 닿는 거리(대략). 걷는 속도 = 이 거리 / (c × bossKill)


/* 메커닉이 처음 나오는 레벨 */
export const UNLOCK = {
  mul: 2, shoot: 2, wall: 3, summon: 3, hero: 3, crate: 4, runner: 4, spit: 5, cage: 5, medic: 5, saw: 6, brute: 7, div: 8,
  recruit: 9, sniper: 9, triple: 10, mul3: 10, rocket: 13,
  toxic: 11, split: 21,   // 정예 좀비(SIM 10): 둘째·셋째 지역의 첫 레벨
};

/* 특수병과 수치(이름·소개·레벨별 수치는 roster.js — 여기 SP의 share·every·dmg·r은 Lv1 값) */
const SP_MAX = 3;

// 분대에 최대 3명
const SP_ESCORT = 4;

// 같은 병과를 또 구하면 Lv2·Lv3(SIM 9) — 그 뒤로는 병사로(캠페인)
/* 특수병 레벨 상한: 캠페인은 SP_LV_MAX(3), 무한모드는 없다(Lv4부터는 roster.js의 over 규칙 — unitVal). LV_SANE: 저장을 읽을 때만 쓰는 울타리 */
const LV_SANE = 999;

/* 카드 강화(roster.ENH): 대상 id의 희귀('r')·전설('l') 강화를 몇 번 뽑았나 */
export const enhN = (s, id, kind) => { const B = s && s.endless && s.endless.bld; const e = B && B.enh && B.enh[id]; return e ? e[kind] | 0 : 0; };

// 61절 빙결 전설 '얼음 갑옷': 느려진 좀비에게 잃는 병사를 덜어 내는 몫(한 장 50% · 두 장 75%에서 멈춘다)
/* 총 Lv 카드가 나올 수 있나: 각성 전에는 Lv5가 상한(탄과 같다) */
const gunLvCan = (s) => { const B = s && s.endless && s.endless.bld; if (!B || !B.gt) return false; const lv = (B.gl && B.gl[B.gt]) || 1; return awakeOn(s) || lv < BUILD.evo; };

/* 개편 판의 총(ENDGAME.md 21절): { id, lv, v } — v는 그 총 Lv의 사격 규칙(roster.gunVal) + 총 강화(희귀·전설). 개편 판이 아니면 null(예전 총 그대로) */
export function gunOf(s){
  const b=s?.endless?.bld;
  if(!b)return null;
  const id=Object.hasOwn(GUNS,b.gt)?b.gt:'rifle',lv=b.gl?.[id]??1;
  return {id,lv,v:{...gunVal(id,lv)}};
}

const awakeOn = (s) => !!(s && s.endless && s.endless.bld && s.endless.seg >= BUILD.awakeFrom);

// 각성·숙련이 열렸나(첫 대왕 뒤부터 — BUILD.awakeFrom)
export const spLvMax = (s) => (s && s.endless ? (s.endless.bld && !awakeOn(s) ? BUILD.evo : LV_SANE) : SP_LV_MAX);

// 개편 판의 특수병은 각성이 열리기 전 Lv5가 상한, 그 뒤는 끝없음(숙련)   // 개편 판의 특수병은 Lv5(고유 능력)가 상한 — 각성은 4단계
const SP = {
  medic: { share: unitVal('medic', 'share', 1) },
  sniper: { every: unitVal('sniper', 'every', 1), dmg: unitVal('sniper', 'dmg', 1), near: 2, far: 36 },
  rocket: { every: unitVal('rocket', 'every', 1), dmg: 0.6, r: unitVal('rocket', 'r', 1), speed: 30, near: 8, far: 30 },
  // 화염병(단계 해금 4단계 — 화염병 줄을 연 무한모드 판에만, SP_KINDS 밖): near~far m 앞에서 지대(폭 × 길이) 안 체력 합이 min·D 넘는 가장 큰 무리
  // (로켓병과 같은 고르기 — crowdAt), 보스전에서는 보스 발밑. 레벨별 간격·크기·유지·초당 피해는 roster.js UNITS.flame.lv
  flame: { every: unitVal('flame', 'every', 1), dmg: unitVal('flame', 'dmg', 1), w: unitVal('flame', 'w', 1), len: unitVal('flame', 'len', 1), T: unitVal('flame', 'T', 1), near: 8, far: 20, min: 0.3 },
};

/* 캠페인·화염병 줄을 안 연 판의 병과(이 순서 그대로 — 철창·금색 칸·카드의 병과 뽑기가 이 목록의 길이·차례로 고른다. 늘리면 캠페인 배치와 앞 단계 지문이 바뀐다).
   SP_FLAME: 화염병 줄(4단계)을 연 무한모드 판의 병과 — 판마다 spKindsOf(s) */
const SP_KINDS = ['medic', 'sniper', 'rocket'];

const SP_FLAME = [...SP_KINDS, 'flame'];

// 저격수·로켓병·화염병의 레벨 1당(Lv1 위로) 보스전 추가 피해 한도(SIM 9 — 레벨 오른 특수병이 보스전에서도 세게)
const has = (L, m) => L >= UNLOCK[m];

/* ---------- 난수 ---------- */

/* ---------- 공통 수식 ---------- */
// Generation/reference estimate only; BR computes the actual attack.
export function dps(n,tier=0,fireLv=0){return n<=0?0:6*n**.8*WEAPON[clamp(tier,0,WEAPON.length-1)]*(1+.05*fireLv);}

/* 몸 반지름 상한: 보통 2.4m, 개편 판은 BUILD.narrow(세 칸 길 — 갈림 벽·세 칸 게이트·세 칸 내려찍기 — 한 칸(3.3m)에 몸이 들어가게, ENDGAME.md 20.2).
   step·buildSegment·botTarget이 그 판에 맞춰 정한다(화면은 마지막 step의 값을 쓴다) */

let RCAP = R_MAX;

export const radiusCap = () => RCAP;

const capFor = (s) => (physOf(s) ? BUILD.narrow : R_MAX);

// 72절: 2회차부터도(칸막이 · 세 칸 길)
export function radius(n) { return radiusWithCap(n, RCAP); }

const radiusFor = s => radiusWithCap(s.squad.n, capFor(s));

/* 게이트 연산. 결과가 0 이하면 전멸(덧셈만 가능, 나눗셈은 올림이라 0이 되지 않는다) */
export function applyOp(n, op, v, max = NCAP) {
  return applyGateOperation(n, op, v, max);
}

/* 게이트가 이로운지(파랑) 해로운지(빨강) — 숫자만으로 정한다 */
export function cellGood(c) {
  if (c.op === 'unit') return 1;
  if (c.op === 'add') return c.v > 0 ? 1 : c.v < 0 ? -1 : 0;
  if (c.op === 'mul') return c.v > 1 ? 1 : 0;
  return -1;
}

/* 접촉 비용: 남은 체력 10마다 병사 1명 */
const contactCost = (hp) => Math.max(1, Math.ceil(hp / SOLDIER_HP));

/* ---------- 레벨 태그 ----------
   L%10==0 매우 어려움(지역 끝), L%5==0 어려움, 그 바로 다음 레벨은 쉼. L1-4는 태그 없음.
   coinMul: 그 레벨에서 받는 기본 코인 배수(coinsFor가 곱한다 — 화면은 배수만 보여 준다) */
const TAG_INFO = {
  '': { tag: '', label: '', coinMul: 1 },
  hard: { tag: 'hard', label: '어려움', coinMul: 1.5 },
  super: { tag: 'super', label: '매우 어려움', coinMul: 2 },
  rest: { tag: 'rest', label: '쉼', coinMul: 1 },
};

export function levelTag(L) {
  const l = Math.max(1, Math.floor(L));
  let t = '';
  if (l >= 5) {
    if (l % 10 === 0) t = 'super';
    else if (l % 5 === 0) t = 'hard';
    else if (l % 5 === 1) t = 'rest';
  }
  return { ...TAG_INFO[t] };
}

/* 태그 전체 효과(청크 ×0.5, 모든 청크의 위협 배수, 열쇠 상자, 상자 접촉 50%)는 L15부터. L5·L10은 소개 레벨이라 보스만 어렵다(2단계 — 1단계는 마지막 두 청크도) */
const TAG_FULL_FROM = 15;

const HARD_CHUNKS = 0.5;

// 어려움·매우 어려움(L15+)의 청크 수 배수
/* 판 중 위협 배수(적·벽·상자·철창 체력).
   SIM 8: 어려움 1.2 → 1.25 — 스치기가 안 물어 집중한 사람이 어려운 판(L15+)의 달리기에서 덜 죽었다(경기장 전 실패 35 → 29%, 스킬 안 누르는 사람 승률 +9%p).
   SIM 7의 승률·경기장 전 실패에 맞춘다(매우 어려움은 그대로 맞았다) */
const TAG_THREAT = { '': 1, hard: 1.25, super: 1.5, rest: 0.55 };

/* 2단계(P08): 무리 수 배수(태그), 졸개 체력(D의 몫 — 어려운 태그는 더 단단하다), 무리 압력 상한 */
const TAG_WAVE = { '': 1, hard: 1.2, super: 1.5, rest: 0.55 };

const GRUNT_HP = { onboard: 0.15, early: 0.18, normal: 0.19, hard: 0.27 };

const gruntHpOf = (l, hardish) => (hardish ? GRUNT_HP.hard : l <= 4 ? GRUNT_HP.onboard : l <= 10 ? GRUNT_HP.early : GRUNT_HP.normal);

const PRESSURE_MAX = 1.8;

const BRUTE_X = 5;

// 거구 체력 = 졸개 × BRUTE_X
/* 단, 그대로 부딪혀도 골든 패스 병력의 이만큼까지만 잃게(작은 분대가 거구 하나에 몰살되지 않게).
   SIM 8: 0.4 → 0.55 — SIM 7 거구 접촉 손실의 반 넘게(53%)가 그림 끝에서 0.12m 안쪽 스치기였다(CONTACT_GRACE로 이제 안 문다).
   스친 것 대신 제대로 맞은 거구가 더 아프게 해 판 중 긴장(낙폭)을 SIM 7과 같게 둔다 */
const BRUTE_CAP = 0.55;

/* P10: 못 부순 상자·철창에 부딪히면 남은 체력의 이만큼(10마다 1명)을 잃는다 */
const CRATE_HIT = { normal: 0.25, hard: 0.5 };

/* 화면에 한꺼번에 보이는 좀비 수 상한(360×640에서 읽히게): 40m 구간 안 FOE_CAP마리. 넘치면 수를 줄이고 체력을 몰아 준다 */
const FOE_CAP = 34;

const FOE_WIN = 40;

/* 보스 정하는 법(레벨 태그·구간별). 상수는 tools/bench.mjs로 difficulty_targets 구간에 맞췄다.
   mode 'ref': 체력 = dps(m × 기준 병력, 기대 화력) × bossKill — 상자·특수병 없이 기준 병력으로 깰 수 있는지 보정에서 확인한다.
   mode 'pop'(어려움·매우 어려움): 사람 흉내 봇 무리(POP)를 경기장까지 돌려 각자 이길 수 있는 가장 큰 체력을 잰 뒤, 무리의 승률이
   band에 가장 가깝게 되는 체력. 단 H*(기준 봇이 기대 강화·영웅, 스킬 자동, 상자·특수병을 다 써서 도착 병력의 10%를 남기고 이기는
   가장 큰 체력)를 넘지 않는다 — 기준 봇은 늘 이긴다. 상자·철창을 쓰지 않으면 어려울 수 있다(일반 레벨은 없이도 깬다).
   qaKeep('ref'만): 배치 검사에 걸리면(서 있기만 해도 이기면) 보스를 조금씩 세게 하되, 사람 흉내 무리의 산만한 사람(sl3)이 이만큼은 이기는 데까지만.
   c: 보스가 분대에 닿기까지 c × bossKill 초(격앙 전 걸음 기준) */
const BOSS_SPEC = {
  onboard: { mode: 'ref', m: 0.65, c: 1.6, qaKeep: 0.92 },
  early: { mode: 'ref', m: 0.95, c: 1.2, qaKeep: 0.75 },    // L5-10 일반
  // L11+ 일반 — 2단계: 판 중 위협이 세져 m을 낮추고, 보스가 늦게 닿게(c↑ — 이긴 판의 20~50%만 맞붙게).
  // SIM 8: 0.55 → 0.565 — 스치기가 안 물어 사람 흉내 봇이 기준 봇보다 조금 더 남겨 온다(산만한 사람 +4%p). SIM 7의 승률·보스 접촉에 맞춘다
  normal: { mode: 'ref', m: 0.565, c: 1.04, qaKeep: 0.45 },
  rest: { mode: 'ref', m: 0.42, c: 1.4, qaKeep: 0.88 },
  // band: 사람 흉내 무리(POP)의 첫 시도 승률 목표 [하한, 상한] — on 집중(스킬 씀), off 집중(스킬 안 씀), sl3 산만
  // band.w를 주면 POP의 w 대신 그 가중치로 벌점을 매긴다
  // pump(3단계): 덧셈 칸을 쏘아 올리는 집중한 사람 — 쏘아 올리지 않는 사람(on)과 숙련자(expert) 구간 사이
  // L5(첫 어려움): 산만한 사람의 하한과 집중한 사람의 상한을 한 체력으로 둘 다 맞출 수 없다 — 집중한 사람 쪽을 지킨다(sl3 가중치 0.25, README 알려진 차이)
  hard5: { mode: 'pop', c: 0.9, band: { on: [0.72, 0.8], off: [0.6, 1], sl3: [0.42, 0.58], pump: [0.75, 0.88], w: { on: 1.5, off: 0.6, sl3: 0.25, pump: 1 } } },
  super10: { mode: 'pop', c: 0.9, band: { on: [0.55, 0.65], off: [0.45, 1], sl3: [0.22, 0.38], pump: [0.6, 0.8] } },
  // 어려움 L11+: 산만한 사람 가중치 1(무리 기본 0.5) — 새 표본에서 산만한 사람이 구간 아래(13%)로 떨어졌다
  hard: { mode: 'pop', c: 0.9, band: { on: [0.5, 0.62], off: [0.38, 1], sl3: [0.18, 0.38], pump: [0.58, 0.74], w: { on: 1.5, off: 0.6, sl3: 1, pump: 1 } } },
  super: { mode: 'pop', c: 0.9, band: { on: [0.32, 0.48], off: [0.2, 1], sl3: [0, 0.24], pump: [0.38, 0.6] } },
};

function bossSpecFor(L, tag = levelTag(L).tag) {
  const l = Math.max(1, Math.floor(L));
  if (tag === 'super') return BOSS_SPEC[l < TAG_FULL_FROM ? 'super10' : 'super'];
  if (tag === 'hard') return BOSS_SPEC[l < TAG_FULL_FROM ? 'hard5' : 'hard'];
  if (tag === 'rest') return BOSS_SPEC.rest;
  if (l <= 4) return BOSS_SPEC.onboard;
  return BOSS_SPEC[l <= 10 ? 'early' : 'normal'];
}

/* ---------- 레벨 기준값 ---------- */
function levelParams(L) {
  const l = Math.max(1, Math.floor(L));
  const kt = Math.min(l - 1, 29) / 29;          // 시간에 걸린 값(속도·보스·내려찍기): L1→0, L30 이후→1
  const over = Math.max(0, l - 30);
  const k = kt + Math.min(0.6, 0.01 * over);     // 위협 쪽 값은 L30 뒤에도 천천히 오른다
  const tg = levelTag(l);
  const tagFull = !!tg.tag && l >= TAG_FULL_FROM;
  const hardish = tg.tag === 'hard' || tg.tag === 'super';
  const baseChunks = Math.min(12, 7 + Math.floor(l / 3));
  const bossKill = 7 + 6 * kt + Math.min(2, over * 0.05);   // 기준 병력이 보스를 잡는 데 걸리는 초(m=1)
  const spec = bossSpecFor(l, tg.tag);
  return {
    L: l,
    k,
    kt,
    tag: tg.tag,
    tagFull,
    threat: TAG_THREAT[tg.tag] || 1,            // 쉼 레벨과 tagFull(L15+ 어려운 태그)에만
    speed: 8.5 + 1.5 * kt,
    P: Math.round(30 + 8 * Math.pow(l - 1, 1.15)),    // 무난한 플레이로 보스에 도착하는 병력(강화 없을 때 추정)
    chunks: hardish && tagFull ? Math.round(baseChunks * HARD_CHUNKS) : baseChunks,   // 어려운 판은 짧게(L5·L10은 소개 레벨이라 그대로)
    pressure: Math.min(PRESSURE_MAX, 0.55 + 0.65 * k + 0.005 * over),
    hardish,
    waveMul: TAG_WAVE[tg.tag] || 1,
    gruntHp: gruntHpOf(l, hardish),
    gruntBase: gruntHpOf(l, false),
    crateHit: hardish && tagFull ? CRATE_HIT.hard : CRATE_HIT.normal,
    maxMul: l < UNLOCK.mul ? 0 : l < 10 ? 4 : 5,   // 2단계: ×·÷ 비중을 올린다(곱셈은 차이를 보존한다, 생각 줄도 ×를 쓴다)
    bossKill,
    boss: spec,
    bossWalk: BOSS_WALK_DIST / (spec.c * bossKill),
    slamEvery: 3.2 - 1.0 * kt,
    slamWarn: 1.25 - 0.4 * kt,
    slamThird: l >= UNLOCK.triple,
  };
}

/* ---------- 기대 강화(EXPECT) ----------
   EXPECT(L) = sloppy0.1 봇이 L1부터 코인으로 가장 싼 강화·영웅 레벨을 사며(재도전·지원 포함) 돈 캠페인에서, L 첫 시도 때 강화의
   중앙값(tools/caltable.mjs가 두 번 되풀이해 굳힌 뒤 caltable.js에 적는다). 표 밖 레벨은 마지막 값에서 늘려 잡는다.
   start·fire·coin은 강화 단계(시작 병력 = 12 + 2·start, 화력 +5%·fire). hero는 그때 가장 많이 데려가는 영웅과 레벨. */
let CALT = CAL;

/* 회차 표(cyctable.js — 2회차부터의 L1~60 보정 결과). 도구용: 통째로 바꾼다({ sim, cycles: { 2: { levels } } }) */
let CYCT = CYC;

const heroCapAt = (L, c = 1) => (c > 1 ? heroCapC(c, L) : Math.min(5, 2 + Math.floor((Math.max(1, L) - 1) / 10)));

// roster.heroCap(C)과 같다
function draftExpect(l) {
  const u = Math.min(10, Math.floor((l - 1) / 5));
  return { start: u, fire: u, coin: u, hero: l >= UNLOCK.hero ? 'mungchi' : '', heroLv: l >= UNLOCK.hero ? Math.max(1, heroCapAt(l) - 1) : 0 };
}

/* 회차 c(2부터)의 기대 강화 = 1회차 EXPECT + 10·(c−1)단계, 영웅 +2·(c−1)레벨(ENDGAME.md 4절) — 앞 회차에서 다 올린 레벨(5 + 2·(c−2)) 아래로는 보지 않는다.
   회차의 값 곡선(store.upgCost)이 1회차의 걸음을 되풀이하게 되어 있어 강화가 붙는 순서도 1회차와 같다고 본다.
   57절: 최종 상한(강화 CAPS.upgFinal · 영웅 CAPS.heroFinal) 위로는 보지 않는다 — 2·3회차는 그대로(3회차 L60이 30 · Lv9), 4회차부터는 최종 상한 그대로 */
const CYCLE_UPG = 10;

const CYCLE_HERO = 2;

export function expectAt(L, c = 1) {
  if (c > 1) {
    const b = expectAt(L);
    const up = CYCLE_UPG * (c - 1);
    const F = CAPS.upgFinal;
    return { start: Math.min(F, b.start + up), fire: Math.min(F, b.fire + up), coin: Math.min(F, b.coin + up), hero: b.hero || 'mungchi', heroLv: Math.min(CAPS.heroFinal, Math.max((b.heroLv | 0) + CYCLE_HERO * (c - 1), 5 + CYCLE_HERO * (c - 2))) };
  }
  const l = Math.max(1, Math.floor(L));
  const T = CALT && CALT.sim === SIM && CALT.expect;
  if (!T) return draftExpect(l);
  const e = T[l];
  if (e) return { start: e.start | 0, fire: e.fire | 0, coin: e.coin | 0, hero: e.hero || '', heroLv: e.heroLv | 0 };
  // 표 밖: 가장 큰 레벨의 값에서 10레벨마다 1단계씩(최대 10), 영웅 레벨은 상한까지
  let top = 0;
  for (const k in T) if (+k > top && +k < l) top = +k;
  if (!top) return draftExpect(l);
  const b = T[top];
  const up = Math.floor((l - top) / 10);
  return {
    start: Math.min(10, (b.start | 0) + up), fire: Math.min(10, (b.fire | 0) + up), coin: Math.min(10, (b.coin | 0) + up),
    hero: b.hero || (l >= UNLOCK.hero ? 'mungchi' : ''), heroLv: b.hero || l >= UNLOCK.hero ? Math.min(heroCapAt(l), Math.max(1, (b.heroLv | 0) + up)) : 0,
  };
}

/* EXPECT(L)을 newGame 옵션으로 { start, fire, hero } */
function expectLoadout(L, c = 1) {
  const e = expectAt(L, c);
  // 2회차부터는 영웅이 L1부터 함께 간다
  const hero = (c > 1 || Math.floor(L) >= UNLOCK.hero) && e.hero && e.heroLv > 0 && HEROES[e.hero] ? { id: e.hero, lv: e.heroLv } : null;
  return { start: START_N + 2 * e.start, fire: e.fire, hero };
}

/* 지금 진행(열린 가장 높은 레벨 maxL)에서 코인으로 '새로' 살 수 있는 강화 단계 상한 = EXPECT(maxL) + 1.
   이미 더 산 저장은 그대로 둔다(상한은 새로 사는 것만 막는다). 세 강화 모두 같은 값 */
/* 회차 c(열린 가장 높은 회차)에서는 10·(c−1) + (그 회차 진행 maxL에 따른 1회차 식) — 회차마다 +10단계가 진행에 따라 풀린다.
   57절: 이 식은 이제 보정(배치 검사 capLoadout)과 1회차 화면만 본다 — 2회차가 열리면 살 수 있는 상한은 진행과 상관없다(store.capStage).
   최종 상한(CAPS.upgFinal) 위로는 안 오른다(2·3회차 값은 그대로) */
export function upgCap(maxL, c = 1) {
  const e = expectAt(maxL);
  return Math.min(CAPS.upgFinal, (c > 1 ? CYCLE_UPG * (c - 1) : 0) + clamp(Math.max(e.start, e.fire, e.coin) + 1, 1, 10));
}

/* ---------- 레벨 생성 ---------- */
/* 청크 종류: gate(게이트 줄) shoot(통짜 마이너스 게이트) guard(좋은 칸을 지키는 장애물) trap(×3 뒤 ÷2 함정, 한 청크 두 줄)
   wave(좀비 무리) wall(바리케이드) crate(보급 상자) spit(독침 좀비) saw(톱날) rest(숨 돌리기)
   2단계: surge(마지막 게이트 앞 몰이 — 양옆에서 몰려오는 무리), key(어려운 레벨의 열쇠 상자), crisis(L3·L4의 한 번의 위기) */
const GROW_KINDS = ['gate', 'guard', 'trap'];

const THREAT_KINDS = ['wave', 'shoot', 'wall', 'crate', 'spit', 'saw'];

const TRAP_FROM = 8;

// ×3(L10 전에는 ×2) 바로 뒤 ÷2 함정
const SURGE_FROM = 5;

// 마지막 게이트 앞 몰이 청크
const JACK_FROM = 4;

// 빨강 잭팟 줄
const THINK_FROM = 5;

// 생각 줄(×2 대 +a, 겉보기 ±15%)
const CRISIS_LEVELS = [3, 4];

const KIND_UNLOCK = { gate: 1, wave: 1, rest: 1, shoot: UNLOCK.shoot, guard: UNLOCK.wall, trap: TRAP_FROM, wall: UNLOCK.wall, crate: UNLOCK.crate, spit: UNLOCK.spit, saw: UNLOCK.saw };

const KIND_WEIGHT = { gate: 5, guard: 2, trap: 0.6, wave: 2.4, shoot: 1, wall: 1, crate: 1.1, spit: 1.3, saw: 1.1 };

/* 레벨마다 처음 소개하는 청크 */
const INTRO = { 2: 'shoot', 3: 'wall', 4: 'crate', 5: 'spit', 6: 'saw' };

const FOE_INTRO = [UNLOCK.runner, UNLOCK.brute];

function weighted(o, kinds, L, avoid) {
  let list = kinds.filter((k) => L >= KIND_UNLOCK[k] && k !== avoid);
  if (!list.length) list = kinds.filter((k) => L >= KIND_UNLOCK[k]);
  let sum = 0;
  for (const k of list) sum += KIND_WEIGHT[k];
  let r = rand(o) * sum;
  for (const k of list) { r -= KIND_WEIGHT[k]; if (r <= 0) return k; }
  return list[list.length - 1];
}

/* 청크 순서. 정해진 자리(먼저 정한 것이 이긴다): 첫·마지막 = gate, 소개 청크 = 1번, 새 적 소개 무리 = 3번, 5번째마다 rest,
   마지막 바로 앞 = crisis(L3·L4) 또는 surge(L5+), 어려움·매우 어려움은 surge 바로 앞 = key(열쇠 상자) */
function planChunks(p, g) {
  const K = p.chunks;
  const plan = [];
  const intro = INTRO[p.L];
  const crisis = CRISIS_LEVELS.includes(p.L);
  const surge = p.L >= SURGE_FROM && K >= 5 && p.tag !== 'rest';
  const keyAt = p.hardish && p.tagFull && surge ? K - 3 : -1;   // 열쇠는 태그 전체가 걸리는 L15부터(L5·L10은 보스 한정 어려움)
  let lastThreat = '';
  for (let i = 0; i < K; i++) {
    let kind;
    if (i === 0) kind = 'gate';
    else if (i === K - 1) kind = 'gate';
    else if (intro && i === 1) kind = intro;
    else if (FOE_INTRO.includes(p.L) && i === 3) kind = 'wave';
    else if (crisis && i === K - 2) kind = 'crisis';
    else if (surge && i === K - 2) kind = 'surge';
    else if (i === keyAt) kind = 'key';
    else if (i % 5 === 4) kind = 'rest';
    else if (GROW_KINDS.includes(plan[i - 1])) kind = weighted(g, THREAT_KINDS, p.L, p.L < 10 ? lastThreat : '');
    else kind = weighted(g, GROW_KINDS, p.L, '');
    if (THREAT_KINDS.includes(kind)) lastThreat = kind;
    plan.push(kind);
  }
  // 무한모드 2구간부터 구간마다 갈림길 하나를 끼운다(다른 청크를 대신하지 않는다 — 구간의 성장·위협 흐름은 그대로)
  // 굴림(칸막이 · 행운 길)을 끼우기 전에 먼저 한다 — 그 사이에 g를 쓰는 것이 없어 예전 순서와 같은 난수다
  const fork = (p.endless || p.camp) && p.seg >= FORK_FROM && kn('fork');   // 72절: 2회차 레벨(p.camp)도
  const maze = !!p.maze && chance(g, tp('maze', LANES.mazeP)), luck = !!p.luck && chance(g, tp('luck', p.luckP || LANES.luckP));
  const rush = !!p.rush && p.rushRoll < tp('rush', RUSH.p), nGaunt = p.gaunt ? (p.seg >= GAUNT.two ? 2 : 1) : 0;
  if (p.camp) {   // 72절(2회차부터): 끼우는 청크마다 보통 청크(성장 · 위협) 하나를 뒤에서부터 덜어 레벨 길이가 1회차와 비슷하게 — 첫 · 마지막 게이트, 소개 청크, 보통 청크 하나는 남긴다
    let n = (fork ? 1 : 0) + (p.chain ? 1 : 0) + (maze ? 1 : 0) + (luck ? 1 : 0) + (rush ? 1 : 0) + nGaunt;
    const reg = (i) => i > 0 && i < plan.length - 1 && !(intro && i === 1) && !(FOE_INTRO.includes(p.L) && i === 3) && (GROW_KINDS.includes(plan[i]) || THREAT_KINDS.includes(plan[i]));
    for (let i = plan.length - 2; i > 0 && n > 0; i--) {
      if (!reg(i)) continue;
      let left = 0;
      for (let j = 1; j < plan.length - 1; j++) if (reg(j)) left++;
      if (left <= 1) break;
      plan.splice(i, 1);
      n--;
    }
  }
  if (fork) plan.splice(2, 0, 'fork');
  if (p.chain) plan.splice(3, 0, 'fork');   // 연속 갈림길(바퀴 5부터): 앞 선택이 다음 선택을 묶는다
  if (maze) plan.splice(plan.length - 3, 0, 'maze');   // 칸막이(22절 — 개편 판만): 보스 앞 몰이 전에
  if (luck) plan.splice(1, 0, 'luck');   // 행운의 동전(유물)이면 p.luckP
  if (rush) plan.splice(Math.max(1, plan.length - 2), 0, 'rush');   // 게이트 몰이(39.5): 굴림은 따로(p.rushRoll — 위 배치가 밀리지 않게), 마지막 게이트·몰이 앞
  if (p.gaunt) {   // 함정 길(46.4): 굴림은 따로 — 첫 게이트 뒤 · 마지막 두 청크 앞 아무 데나, 구간마다 하나(GAUNT.two부터 둘)
    const gg = { rs: hash(VERSION, 'gauntPlan', p.gauntSeed >>> 0, p.seg) };
    for (let i = nGaunt; i > 0; i--) {
      let at = 1 + Math.floor(rand(gg) * Math.max(1, plan.length - 3));
      while (plan[at - 1] === 'fork' && plan[at] === 'fork') at++;   // 연속 갈림길(25구간~) 사이에는 끼지 않는다
      plan.splice(at, 0, 'gaunt');
    }
  }
  return plan;
}

/* 가속 발판·특별 구간 기록(46.1·46.3 — 개편 판 생성만) */
function addPad(lv, x0, x1, z, len, mul) { (lv.pads || (lv.pads = [])).push({ id: lv.nextId++, x0, x1, z, len, mul }); }

function addZone(lv, k, z0, z1) { (lv.zones || (lv.zones = [])).push({ id: lv.nextId++, k, z0, z1 }); }

function lanes(count) {
  const out = [];
  const w = (2 * ROAD) / count;
  for (let i = 0; i < count; i++) out.push({ x0: -ROAD + i * w, x1: -ROAD + (i + 1) * w });
  return out;
}

/* 덧셈 칸: 쏘면 오른다. rise = 기대 화력으로 PUMP_T초 쏘면 오르는 몫(그 줄 병력 ng의 비율), cap = 오를 수 있는 끝.
   파랑(+) 칸은 v + 0.35·ng까지(P07: 덧셈이 차이를 메우지 않게), 빨강(−) 칸은 v + 0.6·ng까지.
   SIM 9(파고들기): 같은 줄에 파랑 덧셈 칸이 있으면 빨강 칸의 끝은 그 줄 파랑 칸 끝의 최댓값 + RED_OVER·ng(최소 RED_OVER_MIN) 이상 —
   오르는 빠르기(step)는 그대로라 끝까지 가려면 오래 쏴야 한다(기대 강화로 다가오는 동안에는 못 닿는다 — tests/run.mjs).
   끝을 직접 정한 칸(o.cap: 잭팟·생각·위기·보스 직전·지킨 줄의 쏴서 키우는 +)과 파랑 덧셈 칸이 없는 줄(× 대 −a 판돈 줄, 통짜 마이너스)은 그대로.
   골든 패스·고정 위치 할당량은 다가오는 동안 오르는 만큼만 보고(goldenValue·holdVal — 새 끝에 닿지 않는다) 레벨 배치는 SIM 8과 같다.
   o = { rise, cap, jack } — jack: 빨강 잭팟(몰아 쏘면 빨리 올라 그 줄의 최선이 된다) */
const PUMP_T = 3.2;

const PUMP_RISE = 0.4;

const CAP_BLUE = 0.35;

const CAP_RED = 0.6;

const RED_OVER = 0.25;

const RED_OVER_MIN = 4;

/* 무한모드 구간을 만드는 동안만 1보다 작다(buildSegment가 걸었다 푼다): 덧셈 칸의 이득(+a, 쏘아 올리는 몫, 지원병 상자)을 이 배수로 줄여
   한 구간의 순성장을 묶는다(ENDLESS.gk). 캠페인 생성에서는 늘 1 — x·1 = x라 배치·숫자가 그대로다 */
let GK = 1;

const G = (x) => x * GK;

const blueCapOf = (ng) => Math.max(GK < 1 ? 2 : 6, nice(G(ng * CAP_BLUE)));

function makeCell(op, v, ng, x0, x1, fire = 0, o = {}) {
  const c = { op, v, v0: v, x0, x1, step: 0, acc: 0, cap: v, hitT: -9 };
  if (op === 'add') {
    const rise = o.rise ?? G(PUMP_RISE);
    c.step = (dps(ng, 0, fire) * PUMP_T) / (rise * Math.max(ng, 6));
    c.cap = o.cap ?? v + (v < 0 ? Math.max(10, nice(ng * CAP_RED)) : blueCapOf(ng));
    c.rise = rise;
    if (o.jack) c.jack = true;
  }
  return c;
}

/* 한 줄의 칸들(ch = [[op, v, o], …] — cells와 같은 순서)에 빨강 칸의 높은 끝(RED_OVER)을 매긴다 */
function redOver(cells, ch, ng) {
  let blue = -Infinity;
  for (const c of cells) if (c.op === 'add' && c.v > 0 && c.cap > blue) blue = c.cap;
  if (blue === -Infinity) return cells;
  const top = blue + Math.max(RED_OVER_MIN, nice(ng * RED_OVER));
  for (let i = 0; i < cells.length; i++) {
    const c = cells[i];
    const o = ch[i][2];
    // cap0: 높이기 전 끝(SIM 8의 끝 — 기대 화력으로 4.8초쯤 몰아 쏘면 닿는다). 화면은 이 칸에 'MAX'를, 측정 봇 trueworst는 이 끝을 본다
    if (c.op === 'add' && c.v < 0 && !(o && o.cap != null) && c.cap < top) { c.cap0 = c.cap; c.cap = top; }
  }
  return cells;
}

/* 레벨 생성 중 위협 체력의 기준 화력: 골든 패스 병력 × 기대 화력 × 그 청크의 태그 배수 */
/* 첫 레벨들(L1~4)은 위협을 골든 패스의 ONBOARD_REF배 병력 기준으로 — 뒤처진 초보도 살아남게 */
const ONBOARD_REF = 0.75;

const threatD = (lv, ng) => dps(lv.L <= 4 ? ng * ONBOARD_REF : ng, 0, lv.fireE || 0) * (lv.thr || 1);

/* 다가오는 동안 쏠 수 있는 초: 총알이 닿는 30m를 분대(그리고 다가오는 적)가 좁히는 시간 */
const approachT = (p, foeSpd = 0) => (BULLET_RANGE - 2) / (p.speed + foeSpd);

/* 기준 플레이(골든 패스)가 이 칸을 고르면 몇 명이 되나 — 덧셈 칸은 2.4초쯤 쏴서 올린다고 본다(칸마다 오르는 빠르기대로) */
function goldenValue(n, c) {
  const v = c.op === 'add' ? Math.min(c.cap, c.v + Math.floor(0.75 * (c.rise ?? G(PUMP_RISE)) * n)) : c.v;
  return applyOp(n, c.op, v);
}

/* 좀비가 맞는 몸: 땅 위 타원 — 옆으로 ±FOE_HX·r(그 거리에서 그린 그림 폭 — 졸개 0.34m, 거구 0.76m), 앞뒤 ±r(그림자). 총알은 ±(r + 0.12)(멀리서 그린 크기) */
const FOE_HX = 0.8;

/* 톱날이 맞는 몸: 땅 위 타원 — 옆으로 ±w.w/2(그린 날 폭), 앞뒤 ±SAW_HD */
const SAW_HD = 0.35;

/* 톱날 피해(49절 — 개편 판만): 톱날마다 처음 닿는 순간 병력의 bite 몫을 한 번에 잃고, 닿아 있는 동안 초당 flat + rate × 병력.
   캠페인·앞 단계 판은 예전 그대로 초당 4 + 0.35 × 병력(보정표·지문이 그 규칙으로 잰 값) */
export const SAW2 = { bite: 0.08, flat: 6, rate: 0.55 };

function addFoe(lv, g, kind, x, z, hp, extra) {
  const f = { id: lv.nextId++, kind, x: clamp(x, -4.6, 4.6), z, hp: Math.max(1, Math.round(hp)), max: 0, alive: true, awake: false, hitT: -9, cd: 0, seed: (rand(g) * 1000) | 0, ...FOE_BASE[kind], ...extra };
  f.max = f.hp;
  if (kind === 'spit') f.cd = 0.6 + rand(g) * 1.2;
  lv.foes.push(f);
  return f;
}

/* 화면 상한: z0~z1에 새로 둘 수 있는 좀비 수(이미 있는 것 포함 FOE_WIN m 창마다 FOE_CAP) */
function foeRoom(lv, z0, z1) {
  let n = 0;
  for (const f of lv.foes) if (f.z > z0 - FOE_WIN / 2 && f.z < z1 + FOE_WIN / 2) n++;
  return Math.max(2, FOE_CAP - n);
}

/* 졸개 한 마리 체력 = gruntHp × D(어려운 태그는 단단하다) */
const gruntHp = (lv, ng) => (lv.gh || lv.params.gruntBase) * threatD(lv, ng);

function spawnWave(lv, g, p, z, ng, scale, opt = {}) {
  let hp = gruntHp(lv, ng);
  const m = Math.max(3, Math.round(13 * p.pressure * (lv.wm || 1) * scale * U(g, 0.85, 1.15)));
  const placed = [];
  const lane = opt.lane;   // {x0,x1} 이면 그 차선에만
  const x0 = lane ? lane.x0 + 0.6 : -4.4;
  const x1 = lane ? lane.x1 - 0.6 : 4.4;
  let budget = m;
  const forced = lv.force;
  if (has(p.L, 'brute') && (forced.has('brute') || (!opt.noBrute && chance(g, 0.35 + 0.2 * p.k)))) {
    forced.delete('brute');
    placed.push(addFoe(lv, g, 'brute', U(g, x0, x1), z + U(g, 4, 8), Math.min(hp * BRUTE_X, BRUTE_CAP * ng * SOLDIER_HP)));
    budget -= 6;
  }
  if (has(p.L, 'runner') && (forced.has('runner') || (!opt.noRunner && chance(g, 0.5)))) {
    forced.delete('runner');
    // 질주 좀비는 길 가장자리에서 비스듬히 파고든다(P08 — 정면 사격에 늦게 들어온다)
    const rn = Math.min(8, Math.max(2, Math.round(budget * 0.3)));
    const side = chance(g, 0.5) ? -1 : 1;
    for (let i = 0; i < rn; i++) {
      const sd = lane ? (lane.x0 + lane.x1 < 0 ? -1 : 1) : i % 2 ? side : -side;
      placed.push(addFoe(lv, g, 'runner', sd * U(g, 4.1, 4.6), z + 10 + i * 1.6, hp * 0.55));
    }
    budget -= Math.ceil(rn / 2);
  }
  // 화면 상한: 넘치면 수를 줄이고 체력을 몰아 준다(총량은 같다)
  let k = Math.max(2, budget);
  const room = Math.max(2, foeRoom(lv, z, z + 9) - placed.length);
  if (k > room) { hp *= k / room; k = room; }
  const grunts = [];
  for (let i = 0; i < k; i++) grunts.push(addFoe(lv, g, 'grunt', U(g, x0, x1), z + U(g, 0, 9), hp));
  for (const f of grunts) placed.push(f);
  if (p.endless && !opt.noElite) makeElites(g, p, grunts, ng);
  if (lv.og && !opt.noElite) makeShield(lv.og, grunts, kn('shield'));
  return placed;
}

/* 2단계 장애물(4구간부터 — lv.og가 있는 구간만): 무리의 앞쪽 졸개 하나를 방패 정예로(앞줄에서 총알을 막는다). 체력은 그대로 — 총알만 덜 들어간다.
   장애물 전용 난수(lv.og)라 무리의 자리·체력·다른 정예는 장애물이 없는 구간과 같다 */
function makeShield(og, grunts, on = true) {
  const pool = grunts.filter((f) => !f.elite).sort((a, b) => a.z - b.z || a.id - b.id);
  for (let i = OBST.shield.n; i > 0 && pool.length > 2; i--) { const f = pool.splice((rand(og) * Math.min(4, pool.length)) | 0, 1)[0]; if (on) f.elite = 'shield'; }   // 72절: 안 배웠으면 굴리기만
}

/* 무한모드: 무리의 졸개 몇을 정예로 바꾼다(체력 × ELITE.hp — 무리가 그만큼 단단해진다). 뒤쪽(먼) 졸개부터 — 앞줄 졸개를 잡는 동안 보인다 */
function makeElites(g, p, grunts, ng) {
  const pool = grunts.slice().sort((a, b) => b.z - a.z || a.id - b.id);
  for (const k of ['toxic', 'split']) {
    const E = ELITE[k];
    if (p.seg < E.from) continue;
    for (let i = E.n(p.seg); i > 0 && pool.length > 2; i--) setElite(pool.splice((rand(g) * Math.min(4, pool.length)) | 0, 1)[0], k, ng);
  }
}

function placeElites(lv, p) {
  if (p.endless || p.L < UNLOCK.toxic) return;
  const g = { rs: hash(VERSION, 'elite', p.L, lv.attempt) };
  // 그 레벨에서 처음 나오는 정예를 먼저 고른다(작은 무리에서도 빠지지 않게)
  const kinds = ['toxic', 'split'].filter((k) => p.L >= UNLOCK[k]).sort((x, y) => (UNLOCK[y] === p.L) - (UNLOCK[x] === p.L));
  const got = {};
  const pass = (min, only) => {
    for (const ch of lv.chunks) {
      const pool = lv.foes.filter((f) => f.kind === 'grunt' && !f.elite && !f.flank && f.z >= ch.z && f.z < ch.z + ch.len).sort((a, b) => b.z - a.z || a.id - b.id);
      if (pool.length < min) continue;
      for (const k of kinds) {
        if (only && k !== only) continue;
        for (let i = ELITE[k].nL(p.L, pool.length); i > 0 && pool.length > 2; i--) { setElite(pool.splice((rand(g) * Math.min(4, pool.length)) | 0, 1)[0], k, ch.ng); got[k] = 1; }
      }
      if (only && got[only]) return;
    }
  };
  pass(ELITE_WAVE);
  for (const k of kinds) if (!got[k]) pass(3, k);   // 무리가 작은 레벨(쉼 따위)에도 하나는 나오게
}

function setElite(f, k, ng) {
  const E = ELITE[k];
  f.elite = k;
  f.hp = f.max = Math.max(1, Math.round(Math.min(f.hp * E.hp, Math.max(f.hp, E.cap * ng * SOLDIER_HP))));
  return f;
}

/* 무리가 기준 화력에 얼마나 새어 들어오나(손실 병력 추정). 기준 봇과 같은 모형(foeLeftover): 몇 자리 중 가장 덜 잃는 자리에 선
   분대가, 닿을 적(옆으로 따라붙는 만큼 포함)의 체력 중 쏴서 못 잡는 몫을 맞는다. 골든 패스는 '무난한 사람'이라 LEAK_K배 */
const LEAK_K = 1.35;

const LEAK_XS = [-3.8, -2.5, -1.25, 0, 1.25, 2.5, 3.8];

/* 개편 판(BKON): 골든 패스의 화력도 위협 배수만큼(무리 체력이 lv.thr로 커지니 같은 잣대로 — 아니면 18구간쯤부터 '몰이 한 번에 전멸'로 읽혀
   보스 체력이 병사 몇 명 기준으로 무너지고 무리는 20%로 깎였다, ENDGAME.md 20.1). buildSegment가 청크마다 정한다 */
let LEAKT = 1;

function waveLeak(foes, ng, p, fire = 0, xs = LEAK_XS) {
  if (!foes.length) return 0;
  const D = dps(ng, 0, fire) * LEAKT;
  const R = radius(ng);
  let best = Infinity;
  for (const x of xs) best = Math.min(best, foeLeftover(foes, x, R, R + 0.3, D, p.speed, null));
  return Math.min(Math.max(0, ng - 1), Math.ceil((LEAK_K * best) / SOLDIER_HP));
}

/* 한 청크가 골든 패스에서 앗아 가는 병력의 상한(병력 비율): 넘으면 무리 체력을 줄인다 — 작은 분대가 한 무리에 몰살되는 배치를 막는다.
   몰이(surge)는 그 레벨의 가장 센 무리라 상한이 조금 높다 */
const LEAK_CAP = { wave: 0.3, surge: 0.4 };

function capLeak(foes, ng, p, fire, cap, xs) {
  let loss = waveLeak(foes, ng, p, fire, xs);
  for (let i = 0; i < 10 && loss > Math.max(2, cap * ng); i++) {
    for (const f of foes) { f.hp = f.max = Math.max(1, Math.round(f.hp * 0.85)); }
    loss = waveLeak(foes, ng, p, fire, xs);
  }
  return loss;
}

function makeRow(lv, z, cells, ng, src = 'gate', kind = 'plain') {
  const row = { id: lv.nextId++, z, cells, done: false, chosen: -1, ng, src, kind };
  lv.rows.push(row);
  return row;
}

/* 게이트 줄 고르기(P07). 줄 종류(row.kind):
   - stake 판돈 줄: 틀리면 판이 기운다 — ×m 대 큰 −a(또는 ÷2), ×가 없으면 +A 대 큰 −B(또는 ÷2)
   - think 생각 줄(L5+): ×2 대 +a(겉보기 ±15%, 덧셈 칸은 거의 안 오른다) — 지금 병력에 따라 답이 바뀐다
   - jack 빨강 잭팟(L4+): −a 칸을 약 2.5초 몰아 쏘면 그 줄의 최선, 아니면 손해. 옆은 작은 +b
   - plain 보통 줄: +a 대 −b / ÷2 / 작은 +c
   - last 보스 직전 줄: ×2 대 큰 +a
   음수 칸 없는 줄이 적게(계획: 65% → 35% 이하). 세 칸 줄(L10+)은 셋째 칸을 더한다 */
const ROW_MIX = {
  early: { stake: 0.55, jack: 0.15, plain: 0.3 },
  main: { stake: 0.05, think: 0.25, jack: 0.6, plain: 0.1 },
  // 어려움·매우 어려움(L15+, 3단계): 잭팟(몰아 쏘면 겉보기 최악이 최선)을 줄이고 판돈·생각 줄을 늘린다 — 쏘아 올리기만 아는 사람이
  // 어려운 판을 쉽게 넘지 않게, '늘 겉보기 최악 칸'이 잭팟 전략이 되지 않게
  hard: { stake: 0.3, think: 0.35, jack: 0.25, plain: 0.1 },
};

/* 어려움·매우 어려움(L15+)의 보스 직전 줄이 생각 줄인 몫(일반은 LAST_THINK) */
const LAST_THINK_HARD = 0.6;

function rowKind(g, p, canMul) {
  const mix = p.mix ? p.mix : p.L < THINK_FROM ? ROW_MIX.early : p.hardish && p.tagFull ? ROW_MIX.hard : ROW_MIX.main;
  let sum = 0;
  const ok = (k) => (k !== 'jack' || p.L >= JACK_FROM) && (k !== 'think' || (p.L >= THINK_FROM && (canMul || has(p.L, 'div'))));
  for (const k in mix) if (ok(k)) sum += mix[k];
  let r = rand(g) * sum;
  for (const k in mix) { if (!ok(k)) continue; r -= mix[k]; if (r <= 0) return k; }
  return 'plain';
}

/* 생각 줄의 덧셈 칸: a = ng × (1 ± lo~hi) — ×2(=2·ng)와 겉보기로 lo/2~hi/2 차이. 천천히 오른다(rise 0.05) */
const THINK_GAP = [0.16, 0.3];

const LAST_THINK = 0.3;

const THINK_EVIL = 0.5;

// L8+ 생각 줄 중 '덜 나쁜 쪽'(÷2 대 −a) 몫
const LAST_CAP = 0.5;

// 보스 직전 '쏴서 키우는 +' 칸이 오를 수 있는 몫(병력 비율) — 끝까지 쏘면 ×2보다 낫기도 하다   // 보스 직전 줄이 생각 줄인 몫(L5+)
function thinkAdd(g, ng, lo, hi) {
  const a = Math.max(5, nice(ng * (1 + (chance(g, 0.5) ? 1 : -1) * U(g, lo, hi))));
  return ['add', a, { rise: 0.05, cap: a + Math.max(1, nice(0.03 * ng)) }];
}

const badCell = (g, p, ng, lo, hi, divP) => (has(p.L, 'div') && chance(g, divP) ? ['div', 2] : ['add', -Math.max(3, nice(ng * U(g, lo, hi)))]);

/* 빨강 잭팟 칸: blueCap(옆 파랑 칸이 쏴서 닿는 끝)보다 0.2·ng 높은 데까지, 기대 화력으로 JACK_T초 몰아 쏘면 닿는다 */
const JACK_T = 2.5;

function jackCell(g, ng, blueCap) {
  const a = Math.max(3, nice(ng * U(g, 0.12, 0.25)));
  const cap = blueCap + Math.max(4, nice(G(0.2 * ng)));
  const rise = ((a + cap) / Math.max(ng, 6)) * (PUMP_T / JACK_T);
  return ['add', -a, { rise, cap, jack: true }];
}

function gateChoices(g, p, ng, target, ctx) {
  const ratio = target / ng;
  const out = [];
  let kind = 'plain';
  const third = (has(p.L, 'triple') && chance(g, 0.3)) || ctx.force.has('triple');
  ctx.force.delete('triple');
  const canMul = ctx.mulLeft > ctx.reserve && ng <= 3000;
  const forceMul = ctx.force.has('mul') || ctx.force.has('mul3');
  const mulOf = () => {
    const m = ctx.force.has('mul3') || (has(p.L, 'mul3') && ng < 150 && chance(g, 0.35)) ? 3 : 2;
    ctx.force.delete('mul');
    if (m === 3) ctx.force.delete('mul3');
    ctx.mulLeft--;
    return ['mul', m];
  };
  if (ctx.last && ctx.mulLeft > 0 && ng <= 3000) {
    // 보스 직전의 큰 한 방: ×2 대 쏴서 키우는 +, 또는(L5+, LAST_THINK) ×2 대 거의 안 오르는 +a(겉보기 차이 8~15% — 계산이 곧 보스전 병력)
    ctx.mulLeft--;
    kind = 'last';
    if (p.L >= THINK_FROM && chance(g, p.hardish && p.tagFull ? LAST_THINK_HARD : LAST_THINK)) out.push(['mul', 2], thinkAdd(g, ng, THINK_GAP[0], THINK_GAP[1]));
    else { const a = Math.max(10, nice(ng * U(g, 0.7, 0.9))); out.push(['mul', 2], ['add', a, { cap: a + Math.max(6, nice(ng * LAST_CAP)) }]); }
  } else if (ctx.force.has('div')) {
    ctx.force.delete('div');
    kind = 'stake';
    out.push(['add', Math.max(5, nice(ng * clamp(ratio - 1, 0.3, 1.2) * U(g, 0.85, 1.2)))], ['div', 2]);
  } else {
    // 어려움·매우 어려움(L15+)의 첫 게이트 줄은 늘 판돈 줄(3단계): 겉보기로 나쁜 칸이 실제로도 크게 나쁘다
    const firstHard = p.hardish && p.tagFull && ctx.rows === 0;
    kind = (forceMul && canMul) || firstHard ? 'stake' : rowKind(g, p, canMul);
    if (kind === 'stake') {
      const [lo, hi] = p.L <= 4 ? [0.2, 0.35] : [0.3, 0.5];
      if (canMul && (forceMul || ratio > 1.1 || chance(g, 0.6))) out.push(mulOf(), badCell(g, p, ng, lo, hi, 0.5));
      else out.push(['add', Math.max(5, nice(G(ng * clamp(ratio - 1, 0.35, 1.2) * U(g, 0.9, 1.2))))], badCell(g, p, ng, lo + 0.05, hi + 0.05, 0.4));
    } else if (kind === 'think') {
      // 겉보기 차이 8~15% — 어느 쪽이 큰지 계산해야 한다. 덧셈 칸은 거의 오르지 않아(천천히 오른다) 겉보기가 곧 답이다.
      // L8+는 THINK_EVIL만큼 '덜 나쁜 쪽' 계산: ÷2 대 −a(a ≈ 병력의 절반 ± 8~15%, 거의 안 오른다)
      // '덜 나쁜 쪽'은 레벨당 한 줄(ctx.lessBad와 같은 몫 — 두 칸 다 빨간 줄이 여럿이면 판이 너무 출렁인다)
      if (has(p.L, 'div') && ctx.lessBad > 0 && (!canMul || chance(g, THINK_EVIL))) {
        ctx.lessBad--;
        const a = Math.max(3, nice(ng * (0.5 + (chance(g, 0.5) ? 1 : -1) * U(g, 0.08, 0.15))));
        out.push(['div', 2], ['add', -a, { rise: 0.05, cap: -a + Math.max(1, nice(0.03 * ng)) }]);
      } else if (canMul) {
        ctx.mulLeft--;
        out.push(['mul', 2], thinkAdd(g, ng, THINK_GAP[0], THINK_GAP[1]));
      } else {
        // ×도 '덜 나쁜 쪽'도 남지 않았으면 보통 줄
        kind = 'plain';
        const a = Math.max(5, nice(G(ng * clamp(ratio - 1, 0.25, 1.5) * U(g, 0.85, 1.2))));
        out.push(['add', a], ['add', -Math.max(3, nice(ng * U(g, 0.2, 0.45)))]);
      }
    } else if (kind === 'jack') {
      const b = Math.max(3, nice(G(ng * U(g, 0.2, 0.35))));
      out.push(['add', b], jackCell(g, ng, b + blueCapOf(ng)));
    } else {
      const a = Math.max(5, nice(G(ng * clamp(ratio - 1, 0.25, 1.5) * U(g, 0.85, 1.2))));
      out.push(['add', a]);
      const r = rand(g);
      if (has(p.L, 'div') && ctx.rows > 0 && r < 0.15) out.push(['div', 2]);
      else if (r < 0.75) out.push(['add', -Math.max(3, nice(ng * U(g, 0.2, 0.45)))]);
      else out.push(['add', Math.max(2, nice(a * U(g, 0.3, 0.6)))]);
    }
  }
  if (third) {
    const r = rand(g);
    if (r < 0.6 || kind === 'last') out.push(['add', -Math.max(3, nice(ng * U(g, 0.3, 0.6)))]);
    else out.push(['add', Math.max(3, nice(G(ng * U(g, 0.15, 0.35))))]);
  }
  // '덜 나쁜 쪽' 줄: −a 대 ÷2 (L8부터 가끔, 마지막 두 청크에는 없음)
  if (has(p.L, 'div') && ctx.lessBad > 0 && !ctx.late && out.length === 2 && !out.some((o) => o[0] === 'div') && chance(g, 0.18)) {
    ctx.lessBad--;
    if (out.some((o) => o[0] === 'mul')) ctx.mulLeft++;
    out.length = 0;
    kind = 'stake';
    out.push(['div', 2]);
    out.push(['add', -Math.max(5, nice(ng * U(g, 0.25, 0.4)))]);
  }
  // 섞기
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rand(g) * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  out.kind = kind;
  return out;
}

/* 고정 위치 할당량(P03): 판 내내 한 자리에 서 있는 분대(x = −4.4·−2.5 → 왼쪽 무리, 0 → 가운데, +2.5·+4.4 → 오른쪽 무리)가
   얻는 몫이 어느 한 무리에 몰리지 않게 칸 순서를 고른다. 몫은 그 무리가 지나는 칸의 결과(덧셈 칸은 서서 쏘아 올린 값)로 본 성장 log(결과/병력)의 합 —
   정답 칸의 '수'가 아니라 '크기'로 맞춰야 ×2 한 줄이 작은 줄 셋을 이기지 않는다.
   두 칸 줄에서 x=0은 왼쪽 칸을 지난다(경계 규칙). 세 칸 줄의 가운데 정답은 세 칸 줄의 1/3 이하.
   점수가 같으면 원래(난수로 섞은) 순서를 쓴다. ctx.hold = [왼, 가운데, 오른] 성장 합, ctx.mid3 = 세 칸 줄 가운데 정답 수.
   cost(i)를 주면 칸 i 쪽 차선에 따로 드는 손실(지키는 벽·무리)을 뺀다 */
const HOLD_X = [-2.5, 0, 2.5];

const holdVal = (c, ng) => (c.op === 'add' ? applyOp(ng, 'add', Math.min(c.cap, c.v + Math.floor(1.1 * (c.rise ?? G(PUMP_RISE)) * ng))) : goldenValue(ng, c));

function holdBalance(ch, ng, ctx, fire = 0, goodIdx = -1, cost = null) {
  const n = ch.length;
  if (n < 2) return ch;
  const perms = n === 2 ? [[0, 1], [1, 0]] : [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  const ln = lanes(n);
  const hold = ctx.hold;
  const n0 = Math.max(1, ng);
  let best = null;
  perms.forEach((pm, pi) => {
    const cells = redOver(pm.map((j, i) => makeCell(ch[j][0], ch[j][1], ng, ln[i].x0, ln[i].x1, fire, ch[j][2])), pm.map((j) => ch[j]), ng);
    // 서 있는 분대는 앞의 덧셈 칸을 3.5초쯤 쏘아 올린다
    const val = cells.map((c, i) => holdVal(c, ng) - (cost ? cost(pm[i]) : 0));
    let bi = 0;
    for (let i = 1; i < n; i++) if (val[i] > val[bi]) bi = i;
    if (goodIdx >= 0) { bi = pm.indexOf(goodIdx); val[bi] = Math.max(val[bi], ...val) + 1; }   // guard 줄: 정해 둔 좋은 칸
    const row = { cells };
    const idx = HOLD_X.map((x) => pickCell(row, x));
    const g = idx.map((i) => Math.log(Math.max(1, val[i]) / n0));
    let sc = Math.max(...g.map((v, c) => hold[c] + v));
    if (n === 3 && idx[1] === bi && ctx.mid3 + 1 > Math.ceil((ctx.rows3 + 1) / 3)) sc += 0.5;
    sc += pi * 1e-6;   // 같으면 원래(난수) 순서
    if (!best || sc < best.sc) best = { sc, pm, g, mid: idx[1] === bi };
  });
  best.g.forEach((v, c) => { hold[c] += v; });
  if (n === 3) { ctx.rows3++; if (best.mid) ctx.mid3++; }
  const out = best.pm.map((j) => ch[j]);
  out.kind = ch.kind;
  out.perm = best.pm;
  return out;
}

const cellsOf = (ch, ng, fire) => { const ln = lanes(ch.length); return redOver(ch.map(([op, v, o], i) => makeCell(op, v, ng, ln[i].x0, ln[i].x1, fire, o)), ch, ng); };

const bestGolden = (cells, ng) => { let b = -Infinity; for (const c of cells) b = Math.max(b, goldenValue(ng, c)); return b; };

const wallProp = (lv, x0, x1, z, hp, extra) => {
  const h = Math.max(1, Math.round(hp));
  const w = { id: lv.nextId++, kind: 'wall', x0, x1, z, hp: h, max: h, alive: true, hitT: -9, ...extra };
  lv.props.push(w);
  return w;
};

/* 무리 체력 합을 total로 맞춘다(비율 그대로) */
function scaleFoes(foes, total) {
  const sum = foes.reduce((a, f) => a + f.hp, 0);
  if (sum <= 0) return;
  for (const f of foes) { f.hp = f.max = Math.max(1, Math.round((f.hp * total) / sum)); }
}

/* 몰이(surge) 무리 체력: 그 구간 기대 화력 × 쏠 수 있는 시간 × 이 배수(어려움·매우 어려움은 '가장 센 무리') */
const SURGE_K = { normal: 0.6, hard: 1.3, super: 1.6 };

/* 위기(L3·L4): ÷2 대 −a, a = 병력 × (CRISIS_LOSS ± 0.05) — 어느 쪽이 덜 나쁜지는 지금 병력에 따라 다르다 */
const CRISIS_LOSS = 0.5;

/* 열쇠(어려운 레벨): 30m 구간 안 보상(열쇠 상자 + 다른 보상) 체력 합 = 그 구간에서 쏠 수 있는 양의 1.05~1.35배 — 다 가질 수 없다 */
const KEY_WIN = [0.45, 0.6];

// 3단계: 0.72~0.85 → 0.45~0.6(산만하지 않은 사람도 거의 못 깨서 열쇠가 쓸모없었다)
/* 지킨 줄의 '쏴서 키우는 +' 칸이 JACK_T초 몰아 쏘면 오르는 몫(병력 비율) */
const GUARD_PUMP = [0.8, 1.0];

const RIVAL_WIN = [0.6, 0.75];

const padMul = (k, m) => (k <= PAD.early.to ? Math.min(PAD.early.mul, m) : m);

/* 함정 길(46.4 — 개편 판만): from구간부터 구간마다 하나(two구간부터 둘). pats = [패턴, 열리는 구간] — 열린 것 중 무작위.
   pair 쌍 톱날(반쪽 둘이 거울처럼) · zig 엇갈린 톱날(반쪽 셋 지그재그) · boost 가속 톱날 · guard 톱날 문지기(좋은 칸 앞 톱날 + 반쪽 가속) · double 겹 쌍 톱날.
   gate: 마지막 톱날에서 게이트 줄까지(m), add·sub: 세 칸 게이트의 +a · −b(그 구간 기준 병력 몫) */
const GAUNT = { from: 2, two: 16, pats: [['pair', 2], ['fence', 4], ['zig', 7], ['boost', 10], ['guard', 7], ['double', 19]], gate: 6, add: [0.25, 0.5], sub: [0.2, 0.4], early: 6, addEarly: [0.15, 0.3] };

// 64절: 2구간부터(2~6구간은 쌍 톱날만 — 예전 4), 톱날 문지기 13 → 7구간, early구간까지는 세 칸 게이트의 + 몫 addEarly(앞당긴 함정 길의 큰 +가 보스를 쉽게 했다 — 62.1 E3)
/* 새 적 셋(46.6 — 개편 판만, 무리의 졸개를 바꾼다 — 따로 굴림):
   bomb 자폭 좀비(질주 몸): 닿으면 병력 hit + 제 체력 몫, 총에 쓰러지면 둘레 r m 좀비에게 지금 화력 × dmg초 몫, 분대가 그 안이면 병력 near
   leap 도약 좀비: at m 안에 오면 crouch초 웅크렸다가 dist m 앞으로(분대 x 쪽으로) T초에 뛴다
   thief 게이트 도둑: 가장 좋은 덧셈 칸 ahead m 앞에 서서, 분대가 near m 안이면 그 칸을 초당 원래 값의 drain씩 빨아 먹는다(0 아래로) */

/* 구간 성격(39.6 — 개편 판만, 2구간부터): 풍요(rich — 좋은 칸 ×good·나쁜 칸 ×bad) · 보통 · 기근(lean). 시드·구간으로 정해 카드 화면에서 다음 구간 것을 미리 보인다 */
const MOOD = { from: 2, rich: { p: 0.2, good: 1.6, bad: 0.7, rare: true }, lean: { p: 0.25, good: 0.4, bad: 2 } };

// 64절: 기근 좋은 칸 ×0.5 → 0.4 · 나쁜 칸 ×1.6 → 2(보스는 기근 전 골든 패스로 만들어 — 기근 구간은 보스 앞 병력이 모자란다)
export function segMood(seed, k) {
  if (k < MOOD.from) return '';
  const r = rand({ rs: hash(VERSION, 'mood', seed >>> 0, k) });
  return r < MOOD.rich.p ? 'rich' : r < MOOD.rich.p + MOOD.lean.p ? 'lean' : '';
}

/* 정예 좀비(무한모드 — 캠페인 레벨에는 없다: 배치·난수·해시 그대로). 졸개 몸에 f.elite가 붙는다. 총·저격·로켓·스킬로 '잡았을 때'만 일이 난다(물려서 사라지면 아무 일 없다)
   - toxic(오염 좀비): 잡힌 자리에 오염 웅덩이. POOL_T초 동안은 예고(해 없음 — 바로 앞에서 잡았으면 그대로 지나간다), 그 뒤 POOL_LIFE초 동안 밟으면 한 번
     병력의 POOL_HIT × 겹친 몫을 잃는다. 폭·예고 시간은 독침과 같다(±POOL_R, 1초 — 같은 '옆 칸으로 비켜서기'). 갈림길 안에는 생기지 않는다(옆으로 못 피한다)
   - split(분열 좀비): 잡히면 질주 좀비 kids마리로 갈라진다(한 마리 체력 = 제 체력 × kidHp). 멀리서 잡으면 다가오는 동안 마저 잡히고, 코앞에서 잡으면 문다
   from: 나오기 시작하는 구간, hp: 졸개 체력 배수, cap: 체력 상한(병력 몫 — 부딪히면 그만큼 잃는다), n(k): 무리 하나에 섞이는 수 */
const ELITE = {
  toxic: { from: 2, hp: 2, cap: 0.3, n: (k) => 1 + (k >= 6), nL: (L, m) => 1 + (L >= 41 && m >= 12) },
  split: { from: 3, hp: 1.6, cap: 0.25, kids: 2, kidHp: 0.3, n: (k) => 1 + (k >= 9), nL: (L, m) => 1 + (L >= 51 && m >= 12) },
};

/* 캠페인(SIM 10): 오염 좀비 L11(UNLOCK.toxic)부터, 분열 좀비 L21(UNLOCK.split)부터 — 무리(졸개 ELITE_WAVE마리 이상인 청크)마다 한 마리씩(오염 L41·분열 L51부터, 졸개 12마리 이상인 큰 무리에는 둘씩 — nL).
   레벨 생성이 끝난 뒤 따로 난수 흐름으로 고른다(placeElites) — 게이트·적·상자의 자리와 숫자는 SIM 9 그대로이고 졸개 몇의 체력과 표식만 달라진다.
   늘어난 위협은 보정(보스 체력·별 기준)이 다시 재서 맞춘다 */
const ELITE_WAVE = 6;

export const POOL_R = 1.2;

const CHUNK = {
  rest(lv, g, p, z, ng) {
    return { len: p.tight ? TERRAIN.tightRest : 30, ng };
  },

  gate(lv, g, p, z, ng, target, ctx) {
    const rowZ = z + 30;
    // 첫 판 첫 줄은 고르기 쉬운 +10 대 −5
    let ch = p.L === 1 && !lv.rows.length ? Object.assign([['add', 10], ['add', -5]], { kind: 'plain' }) : gateChoices(g, p, ng, target, ctx);
    if (ch.length >= 2 && (lv.rows.length || p.L > 1)) {
      if (p.L === 1) {
        // 첫 판은 둘째 줄부터 늘 오른쪽이 정답(튜토리얼)
        if (applyOp(ng, ch[0][0], ch[0][1]) > applyOp(ng, ch[1][0], ch[1][1])) { const k = ch.kind; ch.reverse(); ch.kind = k; }
      } else ch = holdBalance(ch, ng, ctx, lv.fireE);
    }
    const cells = cellsOf(ch, ng, lv.fireE);
    makeRow(lv, rowZ, cells, ng, 'gate', ch.kind || 'plain');
    // 게이트 앞을 지키는 졸개 몇 명(L2부터)
    if (p.L >= 2 && chance(g, 0.35)) {
      const m = Math.round(U(g, 3, 6));
      const hp = gruntHp(lv, ng);
      for (let i = 0; i < m; i++) addFoe(lv, g, 'grunt', U(g, -4.2, 4.2), rowZ - 14 + U(g, 0, 4), hp);
      ng -= Math.min(2, Math.floor(m / 3));
    }
    return { len: 48, ng: Math.max(1, bestGolden(cells, ng)) };
  },

  shoot(lv, g, p, z, ng) {
    const rowZ = z + 34;
    const v0 = -Math.max(5, nice(ng * U(g, 0.15, 0.3)));
    const c = makeCell('add', v0, ng, -ROAD, ROAD, lv.fireE);
    makeRow(lv, rowZ, [c], ng, 'shoot', 'shoot');
    return { len: 50, ng: Math.max(1, goldenValue(ng, c)) };
  },

  /* 지켜진 칸(P07): 좋은 칸(×2·×3, 없으면 큰 +) 앞을 벽이나 무리가 막는다. 체력은 다가오는 동안 녹일 수 있는 양의 0.9~1.1배.
     옆 칸은 70% 판돈(−a), 30% 몰아 쏘면 오르는 작은 + */
  guard(lv, g, p, z, ng, target, ctx) {
    const rowZ = z + 34;
    const ratio = target / ng;
    let good;
    if (ctx.mulLeft > ctx.reserve && ng <= 3000) { ctx.mulLeft--; good = ['mul', has(p.L, 'mul3') && ng < 150 && chance(g, 0.3) ? 3 : 2]; }
    else good = ['add', Math.max(8, nice(G(ng * clamp(ratio - 1, 0.5, 1.5) * U(g, 1.2, 1.5))))];
    const stake = has(p.L, 'shoot') && chance(g, 0.7);
    // 판돈이 아니면 '쏴서 키우는 +'(L4+): 작게 보이지만 몰아 쏘면 ×2와 비슷해진다 — 벽을 뚫고 ×2냐, 열린 칸을 키우냐
    let poor;
    // 판돈 칸 −a는 판돈 줄의 나쁜 칸과 같은 크기(병력의 30~50% — SIM 8: 20~35%에서 올렸다. 스치기가 안 물어 잘못 고른 뒤 무너지는 판이 줄어,
    // 판돈 줄 최악 칸의 손해·승→패 뒤집힘이 SIM 7보다 낮아졌다 — 갈라 보기 시드 8로 0.22·22% → 0.23·23%, SIM 7과 같다)
    if (stake) poor = ['add', -Math.max(3, nice(ng * U(g, 0.2, 0.35)))];
    else if (p.L >= JACK_FROM) {
      const c = Math.max(2, nice(G(ng * U(g, 0.08, 0.2))));
      const cap = c + Math.max(6, nice(G(ng * U(g, GUARD_PUMP[0], GUARD_PUMP[1]))));
      poor = ['add', c, { rise: ((cap - c) / Math.max(ng, 6)) * (PUMP_T / JACK_T), cap }];
    } else poor = ['add', Math.max(2, nice(G(ng * U(g, 0.08, 0.22))))];
    const wall = chance(g, 0.5);
    const D = threatD(lv, ng);
    const melt = D * 0.85 * (wall ? approachT(p) : approachT(p, FOE_BASE.grunt.spd));
    const hp = melt * (p.L <= 4 ? U(g, 0.55, 0.75) : p.L <= 10 || !p.hardish ? U(g, 0.75, 0.95) : U(g, 0.9, 1.1));
    // 좋은 칸의 쪽은 고정 위치 할당량(holdBalance)으로 — 서 있는 분대도 막는 것을 쏘므로 손실은 남는 몫만
    const order = chance(g, 0.5) ? [good, poor] : [poor, good];
    const left = Math.max(0, hp - D * 0.85 * approachT(p) * 1.1);
    const pick = holdBalance(order, ng, ctx, lv.fireE, order.indexOf(good), (j) => (order[j] === good ? contactCost(left) : 0));
    const goodLeft = pick[0] === good;
    const cells = cellsOf(pick, ng, lv.fireE);
    makeRow(lv, rowZ, cells, ng, 'guard', 'guard');
    const lane = lanes(2)[goodLeft ? 0 : 1];
    let loss = 0;
    if (wall) {
      wallProp(lv, lane.x0 + 0.15, lane.x1 - 0.15, rowZ - 11, hp, { guard: true });
      loss = hp > melt ? contactCost(hp - melt) : 0;
    } else {
      const foes = spawnWave(lv, g, p, rowZ - 22, ng, 0.6, { lane, noBrute: p.L < 12 });
      scaleFoes(foes, hp);
      loss = capLeak(foes, ng, p, lv.fireE, LEAK_CAP.wave, [(lane.x0 + lane.x1) / 2]);
    }
    const n2 = Math.max(1, ng - loss);
    const gi = goodLeft ? 0 : 1;
    return { len: 52, ng: Math.max(n2, goldenValue(n2, cells[gi]), goldenValue(ng, cells[1 - gi])) };
  },

  /* ×3(L10 전에는 ×2) 바로 뒤 ÷2 함정(P07): 첫 줄 ×m | +a, 18m 뒤 둘째 줄은 × 쪽 차선이 ÷2, 다른 쪽은 작은 +b.
     ×를 고르면 곧바로 옆으로 비켜야 한다. ×가 남지 않았으면 보통 게이트 줄 */
  trap(lv, g, p, z, ng, target, ctx) {
    if (!(ctx.mulLeft > ctx.reserve && ng <= 3000)) return CHUNK.gate(lv, g, p, z, ng, target, ctx);
    ctx.mulLeft--;
    const m = has(p.L, 'mul3') && ng < 400 ? 3 : 2;
    const a = Math.max(5, nice(ng * U(g, 0.5, 0.8)));
    const ch = Object.assign(chance(g, 0.5) ? [['mul', m], ['add', a]] : [['add', a], ['mul', m]], { kind: 'trap' });
    const pick = holdBalance(ch, ng, ctx, lv.fireE);
    const mi = pick[0][0] === 'mul' ? 0 : 1;
    const c1 = cellsOf(pick, ng, lv.fireE);
    const z1 = z + 26;
    makeRow(lv, z1, c1, ng, 'gate', 'trap');
    const nMul = applyOp(ng, 'mul', m);
    const nAdd = goldenValue(ng, c1[1 - mi]);
    const b = Math.max(3, nice(Math.min(nMul, nAdd) * U(g, 0.1, 0.2)));
    const ch2 = [];
    ch2[mi] = has(p.L, 'div') ? ['div', 2] : ['add', -Math.max(5, nice(nMul * U(g, 0.4, 0.5)))];
    ch2[1 - mi] = ['add', b];
    // 둘째 줄의 값은 첫 줄 뒤 병력 기준 — 서 있는 분대 할당량은 그대로 둔다(× 쪽에 서 있으면 ÷2를 맞는다)
    const c2 = cellsOf(ch2, Math.round((nMul + nAdd) / 2), lv.fireE);
    makeRow(lv, z1 + (p.gaunt ? Math.max(18, p.speed * BUILD.speed.trapT) : 18), c2, Math.round((nMul + nAdd) / 2), 'gate', 'trap');   // 76절: 개편 판은 1초 × 속도
    const viaMul = goldenValue(nMul, c2[1 - mi]);
    const viaAdd = goldenValue(nAdd, c2[1 - mi]);
    return { len: 64, ng: Math.max(1, viaMul, viaAdd) };
  },

  wave(lv, g, p, z, ng) {
    let foes;
    if (chance(g, 0.45)) {
      foes = spawnWave(lv, g, p, z + 26, ng, 1);
    } else {
      // 양쪽으로 나뉜 무리 — 한쪽은 적다
      const ln = lanes(2);
      const big = chance(g, 0.5) ? 0 : 1;
      foes = spawnWave(lv, g, p, z + 26, ng, 0.75, { lane: ln[big] });
      foes = foes.concat(spawnWave(lv, g, p, z + 28, ng, 0.35, { lane: ln[1 - big], noBrute: true, noRunner: true }));
      foes = foes.filter((f) => (big === 0 ? f.x > 0 : f.x < 0) || f.kind === 'runner');
    }
    if (p.sawHorde) {   // 73절: 무리 앞 반쪽 톱날(개편 판 7구간부터) — 그쪽으로 끌면 갈리고, 내가 그쪽으로 가면 내가 베인다(따로 굴림)
      const g3 = { rs: hash(VERSION, 'sawHorde', Math.round(z * 10), p.seg | 0) };
      if (rand(g3) < PHYS.sawHorde.p) {
        const side = rand(g3) < 0.5 ? -1 : 1, xa = side < 0 ? -ROAD + 0.6 : 0.2, xb = side < 0 ? -0.2 : ROAD - 0.6;
        lv.saws.push({ id: lv.nextId++, z: z + 26 - PHYS.sawHorde.ahead, x: U(g3, xa, xb), xa, xb, spd: 3.5 + 1.5 * p.k, dir: side, w: 1.1, trap: 1 });
      }
    }
    return { len: 46, ng: Math.max(1, ng - capLeak(foes, ng, p, lv.fireE, LEAK_CAP.wave)) };
  },

  /* 바리케이드: 한 칸은 약한 벽, 나머지는 단단하다. 약한 칸은 톱날(L6+)이나 독침(L5+)이 지킨다(P08 — 쉬운 길에 반응 시험) */
  wall(lv, g, p, z, ng) {
    const D = threatD(lv, ng);
    // 세 칸 벽은 분대가 작을 때만(큰 분대는 한 칸에 다 못 들어간다)
    const n = has(p.L, 'triple') && radius(ng) <= 1.4 && chance(g, 0.5) ? 3 : 2;
    const ln = lanes(n);
    const open = Math.floor(rand(g) * n);
    const wz = z + 30;
    ln.forEach((l, i) => {
      const hp = i === open ? D * U(g, 0.5, 0.8) : D * U(g, 2.2, 3.4);
      wallProp(lv, l.x0 + 0.15, l.x1 - 0.15, wz, hp);
    });
    let loss = 0;
    const ol = ln[open];
    if (has(p.L, 'saw') && chance(g, 0.5)) {
      // 약한 칸 앞을 오가는 톱날
      lv.saws.push({ id: lv.nextId++, z: wz - 7, x: U(g, ol.x0 + 0.6, ol.x1 - 0.6), xa: ol.x0 + 0.6, xb: ol.x1 - 0.6, spd: 3.5 + 1.5 * p.k, dir: chance(g, 0.5) ? 1 : -1, w: 1.1, guard: true });
      loss += Math.ceil(ng * 0.03);
    } else if (has(p.L, 'spit') && chance(g, 0.6)) {
      // 약한 칸 뒤에 독침 좀비(분대가 지나갈 자리를 노린다)
      addFoe(lv, g, 'spit', (ol.x0 + ol.x1) / 2 + U(g, -0.6, 0.6), wz + 9, 0.5 * D, { guard: true });
      loss += Math.ceil(ng * 0.03);
    }
    if (p.L >= 5 && chance(g, 0.5)) {
      const hp = gruntHp(lv, ng);
      for (let i = 0; i < 4; i++) addFoe(lv, g, 'grunt', U(g, -4, 4), wz + 6 + U(g, 0, 6), hp);
    }
    return { len: 46, ng: Math.max(1, ng - loss) };
  },

  crate(lv, g, p, z, ng) {
    const D = threatD(lv, ng);
    const ln = lanes(2);
    const side = chance(g, 0.5) ? 0 : 1;
    const l = ln[side];
    const cz = z + 32;
    const r = rand(g);
    const reward = r < 0.5 ? { type: 'gun' } : r < 0.85 ? { type: 'men', v: Math.max(5, nice(G(ng * U(g, 0.25, 0.4)))) } : { type: 'coin', v: 10 + 2 * p.L };
    const cx = (l.x0 + l.x1) / 2;
    const hp = Math.round(D * U(g, 1.0, 1.6));
    lv.props.push({ id: lv.nextId++, kind: 'crate', x0: cx - 1.1, x1: cx + 1.1, z: cz, hp, max: hp, alive: true, hitT: -9, reward });
    // 반대쪽에는 위협
    const other = ln[1 - side];
    if (has(p.L, 'saw') && chance(g, 0.4)) {
      lv.saws.push({ id: lv.nextId++, z: cz - 6, x: other.x0 + 1, xa: other.x0 + 0.6, xb: other.x1 - 0.6, spd: 3.5 + 1.5 * p.k, dir: 1, w: 1.1 });
    } else {
      spawnWave(lv, g, p, cz - 4, ng, 0.45, { lane: other, noBrute: true });
    }
    return { len: 48, ng: reward.type === 'men' ? ng + Math.round(reward.v * 0.6) : ng };
  },

  spit(lv, g, p, z, ng) {
    const D = threatD(lv, ng);
    const n = p.L >= 12 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const x = -3.4 + (6.8 * (i + 0.5)) / n + U(g, -0.6, 0.6);
      addFoe(lv, g, 'spit', x, z + 40 + U(g, -2, 2), 0.5 * D);
    }
    spawnWave(lv, g, p, z + 30, ng, 0.35, { noBrute: true });
    return { len: 50, ng: Math.max(1, ng - Math.ceil(ng * 0.04)) };
  },

  saw(lv, g, p, z, ng) {
    const n = (p.L >= 14 && chance(g, 0.5) ? 2 : 1) + (p.tight ? 1 : 0);   // 촘촘한 함정(바퀴 4부터): 톱날 하나 더
    for (let i = 0; i < n; i++) {
      const full = chance(g, 0.5);
      const half = chance(g, 0.5) ? -1 : 1;
      const xa = full ? -ROAD + 0.6 : half < 0 ? -ROAD + 0.6 : 0.2;
      const xb = full ? ROAD - 0.6 : half < 0 ? -0.2 : ROAD - 0.6;
      lv.saws.push({ id: lv.nextId++, z: z + 24 + i * 14, x: U(g, xa, xb), xa, xb, spd: 3.5 + 1.5 * p.k, dir: chance(g, 0.5) ? 1 : -1, w: 1.1 });
    }
    return { len: 46, ng: Math.max(1, ng - Math.ceil(ng * 0.04)) };
  },

  /* 몰이(P08): 마지막 게이트 앞. 정면 무리 + 길 양옆 가장자리에서 파고드는 두 줄. 어려움·매우 어려움은 그 레벨의 가장 센 무리 */
  surge(lv, g, p, z, ng) {
    const D = threatD(lv, ng);
    const K = p.hardish && p.tagFull ? SURGE_K[p.tag] : SURGE_K.normal;   // L5·L10(소개 레벨)은 보통 몰이(태그 배수만)
    const front = spawnWave(lv, g, p, z + 30, ng, 0.5, { noRunner: true });
    const side = [];
    const per = Math.max(3, Math.round(4 * p.pressure * (lv.wm || 1)));
    for (const sd of [-1, 1]) {
      for (let i = 0; i < per; i++) side.push(addFoe(lv, g, 'grunt', sd * U(g, 4.1, 4.6), z + 14 + (i * 22) / per + U(g, -1, 1), 1, { home: 1.7, homeDist: 26, flank: true }));
    }
    const tA = approachT(p, FOE_BASE.grunt.spd);
    // 정면은 쏠 시간이 다 있고, 옆줄은 분대 쪽으로 파고든 뒤에야 맞는다
    scaleFoes(front, K * 0.55 * D * tA);
    scaleFoes(side, K * 0.45 * D * tA);
    // 양옆 뒤쪽에서 독침(병력에 비례해 깎는다 — 약한 분대도 한 번에 무너지지 않는다)
    if (has(p.L, 'spit')) for (const sd of [-1, 1]) addFoe(lv, g, 'spit', sd * U(g, 3.2, 3.9), z + 44 + U(g, -2, 2), 0.5 * D, { flank: true });
    lv.marks.push({ t: 'surge', z });
    const loss = capLeak(front.concat(side), ng, p, lv.fireE, LEAK_CAP.surge);
    return { len: 50, ng: Math.max(1, ng - loss) };
  },

  /* 위기(P09, L3·L4): 두 칸 다 빨간 줄 ÷2 | −a(a ≈ 골든 병력의 절반). 누구나 병력이 크게 준다
     (비율로 줄어 약한 분대도 살아남는다). −a는 빨간 칸이라 처음부터 몰아 쏘면 ÷2보다 덜 잃는다. 바로 뒤 마지막 줄의 ×2로 회복 */
  crisis(lv, g, p, z, ng, target, ctx) {
    const rowZ = z + 32;
    const a = Math.max(5, nice(ng * (CRISIS_LOSS + U(g, -0.08, 0.02))));
    const minus = ['add', -a, { rise: 0.05, cap: -Math.max(2, nice(a * 0.8)) }];   // 거의 오르지 않는다(쏴서 메우는 위기가 아니다)
    const ch = Object.assign(chance(g, 0.5) ? [['div', 2], minus] : [minus, ['div', 2]], { kind: 'crisis' });
    const pick = holdBalance(ch, ng, ctx, lv.fireE);
    const cells = cellsOf(pick, ng, lv.fireE);
    makeRow(lv, rowZ, cells, ng, 'gate', 'crisis');
    return { len: 46, ng: Math.max(1, bestGolden(cells, ng)) };
  },

  /* 갈림길(ARSENAL.md 5절 — 무한모드): 길 가운데 분리대. 코(z0)부터 좌우가 갈리고 끝(z1)까지 옆 칸으로 못 넘어간다.
     위험한 쪽: 차선을 통째로 막은 벽(체력 숫자) → 뚫으면 바로 뒤 보상 상자(무기 강화 또는 큰 지원병). 못 뚫으면 벽 규칙대로 부딪혀 잃는다.
     안전한 쪽: 약한 졸개 몇. 갈린 뒤에는 옆으로 피할 것이 없다(톱날·독침 없음, 독침 좀비도 그동안 쏘지 않는다).
     벽 체력 = 그 차선을 달리며 쏟는 화력(위협 기준 — 구간이 오를수록 커진다)의 FORK_WALL배: 앞 구간은 넉넉히 뚫리고, 뒤로 갈수록
     강화·무기 단계·스킬·특수병이 받쳐 줘야 뚫린다(들어가기 전에 벽 숫자를 보고 고른다). 골든 패스는 안전한 쪽(병력 그대로) */
  fork(lv, g, p, z, ng) {
    // 2단계 장애물(4구간부터): 위험한 쪽이 셋에 하나꼴로 장갑문(셋째 패턴). 장애물 전용 난수로 먼저 정하고 벽·떼는 그대로 만든 뒤 바꾼다 —
    // 구간의 나머지(게이트·적·상자의 자리·숫자·id, 판의 난수 흐름)가 장애물이 없는 구간과 같게
    const door = !!lv.og && chance(lv.og, tp('door', OBST.door.p)) && kn('door');
    const D = threatD(lv, ng);
    const risk = chance(g, 0.5) ? 1 : -1;
    const z0 = z + FORK.nose, zf = z0 + FORK_TAPER, wz = zf + FORK.wall, z1 = wz + FORK.after;
    const lane = (sd) => (sd > 0 ? { x0: 0, x1: ROAD } : { x0: -ROAD, x1: 0 });
    const rl = lane(risk);
    const hp = D * ((BULLET_RANGE - 2) / p.speed) * U(g, FORK_WALL[0], FORK_WALL[1]);
    const cx = (rl.x0 + rl.x1) / 2;
    const reward = chance(g, 0.6) ? { type: 'gun' } : { type: 'men', v: Math.max(6, nice(ng * FORK.men)) };
    const ch = Math.max(1, Math.round(hp * 0.12));
    const horde = p.seg >= FORK_HORDE_FROM && chance(g, TEACH === 'hide' ? 0 : FORK_HORDE_P);   // 72절: 늦게 보이는 길을 가르치는 레벨은 벽 쪽(떼는 가려지지 않는다)
    const hidden = !!p.hide && !horde && chance(g, tp('hide', TERRAIN.hideP));   // 늦게 보이는 길(바퀴 3부터): 벽·문 숫자가 가까이 가야 보인다 — 대신 병사 보상이 크다
    if (hidden && reward.type === 'men') reward.v = Math.round(reward.v * TERRAIN.hideBonus);
    const div = { id: 0, z0, z1, risk, wall: 0 };
    let doorId = 0;
    if (horde) {
      // 좀비 떼: 벽 대신 차선을 메운 무리(거구 하나 + 분열 좀비 둘 + 졸개). 체력 합 H — 못 잡은 만큼 물린다(벽과 같은 '남은 체력 10마다 1명')
      const f0 = lv.foes.length;
      const H = hp * U(g, FORK_HORDE[0], FORK_HORDE[1]);
      const xr = () => U(g, rl.x0 + 0.8, rl.x1 - 0.8);
      addFoe(lv, g, 'brute', cx + U(g, -0.6, 0.6), wz - 2, H * 0.3, { fork: true });
      const K = ELITE.split;
      for (let i = 0; i < 2; i++) {
        const f = addFoe(lv, g, 'grunt', xr(), zf + 16 + i * 6 + U(g, -1, 1), (H * 0.1) / (1 + K.kids * K.kidHp), { fork: true });
        f.elite = 'split';
      }
      const m = 10;
      for (let i = 0; i < m; i++) addFoe(lv, g, 'grunt', xr(), zf + 6 + (i * (FORK.wall - 8)) / m + U(g, -0.8, 0.8), (H * 0.5) / m, { fork: true });
      if (door) doorId = lv.foes.splice(f0)[0].id;   // 장갑문 자리: 만든 떼를 거두고 그 첫 id(거구)를 문에 준다
      else { div.kind = 'horde'; div.hp = Math.round(H); }
    } else {
      div.wall = wallProp(lv, rl.x0 + 0.15, rl.x1 - 0.15, wz, hp, { fork: true }).id;
    }
    if (door) {
      // 장갑문: 벽 자리에 체력 = 벽 식 × OBSTACLES.door.hp. 받는 피해는 총알 종류마다 다르다(doorMul — 보통 총알은 덜, 관통·작렬·로켓은 더)
      const h = Math.max(1, Math.round(hp * OBSTACLES.door.hp));
      const w = div.wall ? lv.props.find((q) => q.id === div.wall) : null;
      if (w) { w.kind = 'door'; w.hp = w.max = h; }
      else { lv.props.push({ id: doorId, kind: 'door', x0: rl.x0 + 0.15, x1: rl.x1 - 0.15, z: wz, hp: h, max: h, alive: true, hitT: -9, fork: true }); div.wall = doorId; }
      div.kind = 'door';
    }
    if (hidden) { div.hidden = true; const w = lv.props.find((q) => q.id === div.wall); if (w) w.hide = true; }
    lv.props.push({ id: lv.nextId++, kind: 'crate', x0: cx - 1.1, x1: cx + 1.1, z: wz + 7, hp: ch, max: ch, alive: true, hitT: -9, reward, fork: true });
    const sl = lane(-risk);
    // 안전한 쪽 졸개 다섯: 체력 합이 그 차선에서 다가오는 동안 쏟는 양의 FORK.safe배 — 서서 쏘기만 해도 다 잡힌다
    const gh = (D * approachT(p, FOE_BASE.grunt.spd) * FORK.safe) / 5;
    for (let i = 0; i < 5; i++) addFoe(lv, g, 'grunt', U(g, sl.x0 + 0.8, sl.x1 - 0.8), zf + 12 + i * 4 + U(g, -1, 1), gh);
    div.id = lv.nextId++;
    (lv.divs || (lv.divs = [])).push(div);
    return { len: z1 - z + FORK.tail, ng };
  },

  /* 게이트 몰이(39.5 — RUSH): 게이트 줄이 연달아(모두 세 칸). +a 대 −b 줄 사이에 큰 + 줄 하나(51절 전 ×2), ÷2 줄 하나. 굴림은 따로(g2) */
  rush(lv, g, p, z, ng) {
    const g2 = { rs: hash(VERSION, 'rush', Math.round(z * 10), ng | 0, p.seg | 0) };
    const n = RUSH.n[0] + Math.floor(rand(g2) * (RUSH.n[1] - RUSH.n[0] + 1));
    const iMul = 1 + Math.floor(rand(g2) * (n - 2)), iDiv = (iMul + 1 + Math.floor(rand(g2) * (n - 2))) % n;
    const A = () => Math.max(2, nice(ng * U(g2, RUSH.add[0], RUSH.add[1]))), Bv = () => -Math.max(2, nice(ng * U(g2, RUSH.sub[0], RUSH.sub[1])));
    const gap = RUSH.gap / (p.dense || 1);   // 94절: 82절의 '줄 사이를 시간으로'(rowT 0.5초 — 발판 위 15~17m)를 되돌렸다 — 몰이가 띄엄띄엄해 쉬워졌다(사람 판). 줄 사이는 다시 7m(발판 위 0.2초 남짓)   // 55절: 줄 사이는 오브젝트 간격을 좁혀도(denseZ) 그대로 RUSH.gap — 한 줄 사이에 옆 칸까지는 가게(45절)
    for (let i = 0; i < n; i++) {
      const rowZ = z + 20 + i * gap;
      const edges = [-ROAD, LANE_X[0], LANE_X[1], ROAD];   // 45절: 늘 세 칸(두 칸이면 가운데 선 하나만 넘으면 돼 끝에서 끝이 짧다)
      // 55절: 보통 줄은 파랑 하나 · 빨강 둘(셋째 칸이 파랑인 몫 blue3 — 예전 50%), red3 몫은 셋 다 빨강(덜 나쁜 칸을 고르는 줄). 굴림 수는 줄마다 같게(r3 · r4)
      const r3 = rand(g2), r4 = rand(g2);
      const ops = i === iMul ? [['add', Math.max(4, nice(ng * U(g2, RUSH.jack[0], RUSH.jack[1])))], ['add', Bv()], ['add', Bv()]] : i === iDiv ? [['div', 2], ['add', A()], ['add', Bv()]]
        : r4 < RUSH.red3 ? [['add', Bv()], ['add', Bv()], ['add', Bv()]] : [['add', A()], ['add', Bv()], r3 < RUSH.blue3 ? ['add', A()] : ['add', Bv()]];
      shuffle(g2, ops);
      const cells = ops.map(([op, v], c) => makeCell(op, v, ng, edges[c], edges[c + 1], lv.fireE));
      makeRow(lv, rowZ, cells, ng, 'gate', 'rush');
    }
    const zEnd = z + 20 + (n - 1) * gap;
    (lv.rush || (lv.rush = [])).push({ z0: z + 20, z1: zEnd });
    // 46.2 가속 몰이: 첫 줄 8m 앞에 길 전체 가속 발판 — 마지막 줄을 지나 3m까지
    addPad(lv, -ROAD - 1, ROAD + 1, z + 12, zEnd + 3 - (z + 12), RUSH.boost);
    addZone(lv, 'rush', z + 19, zEnd + 1);
    return { len: 20 + n * gap + 10, ng };
  },

  /* 함정 길(46.4 — GAUNT): 반쪽 톱날 둘이 한 줄에(거울처럼) · 지그재그 · 가속 발판 · 좋은 칸 앞 톱날 — 그리고 바로 뒤 세 칸 게이트. 굴림은 모두 따로(g2) */
  gaunt(lv, g, p, z, ng) {
    const g2 = { rs: hash(VERSION, 'gaunt', Math.round(z * 10), ng | 0, p.seg | 0) };
    const open = GAUNT.pats.filter(([pk, from]) => p.seg >= from && (kn('pad') || (pk !== 'boost' && pk !== 'guard'))).map(([pk]) => pk);   // 72절: 가속 톱날 · 톱날 문지기는 가속 발판을 배운 뒤
    const pat = open[Math.floor(rand(g2) * open.length)] || 'pair';
    const spd = 3.5 + 1.5 * p.k;
    const edges = [-ROAD, LANE_X[0], LANE_X[1], ROAD];
    const half = (zz, side, u) => {   // 반쪽 톱날: side −1 왼쪽 반 · +1 오른쪽 반, u = 시작 자리(0 가운데 쪽 ~ 1 가장자리)
      const xa = side < 0 ? -ROAD + 0.6 : 0.2, xb = side < 0 ? -0.2 : ROAD - 0.6;
      const x = side < 0 ? xb - u * (xb - xa) : xa + u * (xb - xa);
      lv.saws.push({ id: lv.nextId++, z: zz, x, xa, xb, spd, dir: side, w: 1.1, trap: 1 });   // 가장자리 쪽으로 출발
    };
    const pair = (zz, u) => { half(zz, -1, u); half(zz, 1, u); };   // 거울: 같은 u에서 서로 반대로 — 가운데에서 만났다 갈라진다
    const full = (zz) => lv.saws.push({ id: lv.nextId++, z: zz, x: U(g2, -ROAD + 0.6, ROAD - 0.6), xa: -ROAD + 0.6, xb: ROAD - 0.6, spd, dir: rand(g2) < 0.5 ? 1 : -1, w: 1.1, trap: 1 });
    const AD = p.seg <= GAUNT.early ? GAUNT.addEarly : GAUNT.add;   // 64절: 첫 바퀴는 + 몫을 작게
    const A = () => Math.max(2, nice(ng * U(g2, AD[0], AD[1]))), Bv = () => -Math.max(2, nice(ng * U(g2, GAUNT.sub[0], GAUNT.sub[1])));
    let last = z + 20, ops = null, guard = -1;
    if (pat === 'pair') pair(last, rand(g2));
    else if (pat === 'zig') { const sd = rand(g2) < 0.5 ? -1 : 1; for (let i = 0; i < 3; i++) half(z + 18 + 5 * i, i & 1 ? -sd : sd, rand(g2)); last = z + 28; }
    else if (pat === 'boost') { addPad(lv, -ROAD - 1, ROAD + 1, z + 8, PAD.gauntLen, PAD.gaunt); pair(z + 20, rand(g2)); full(z + 28); last = z + 28; }
    else if (pat === 'fence') { pair(z + 16, rand(g2)); spawnWave(lv, g2, p, z + 24, ng, 0.35, { noBrute: true, noRunner: true }); last = z + 16; }   // 게이트는 톱날 바로 뒤(6m), 졸개는 그 뒤에서 게이트 · 톱날을 지나 온다   // 73절 톱날 울타리: 쌍 톱날 8m 뒤 졸개 — 톱날 쪽에 서면 좀비가 끌려와 갈린다
    else if (pat === 'double') { const u = rand(g2); pair(z + 20, u); pair(z + 26, (u + 0.5) % 1); last = z + 26; ops = [['add', 2 * A()], ['div', 2], ['add', A()]]; }   // 51절: ×2 → 큰 +
    if (pat === 'guard') {   // 톱날 문지기: 좋은 칸 4m 앞을 그 칸 폭만 오가는 톱날, 좋은 칸 쪽 반에 반쪽 가속 발판
      guard = Math.floor(rand(g2) * 3);
      ops = [['add', Bv()], ['add', Bv()], ['add', Bv()]];
      ops[guard] = ['add', 2 * A()];   // 51절: 좋은 칸은 늘 큰 +(예전 반은 ×2)
      pair(z + 16, rand(g2));   // 가속된 채 쌍 톱날부터
      last = z + 24;
    } else if (!ops) ops = shuffle(g2, [['add', A()], ['add', Bv()], rand(g2) < 0.5 ? ['add', A()] : ['add', Bv()]]);
    else shuffle(g2, ops);
    const rowZ = last + GAUNT.gate;
    const cells = ops.map(([op, v], c) => makeCell(op, v, ng, edges[c], edges[c + 1], lv.fireE));
    makeRow(lv, rowZ, cells, ng, 'gate', 'gaunt');
    if (guard >= 0) {
      const c = cells[guard];
      lv.saws.push({ id: lv.nextId++, z: rowZ - 4, x: U(g2, c.x0 + 0.4, c.x1 - 0.4), xa: c.x0 + 0.4, xb: c.x1 - 0.4, spd, dir: rand(g2) < 0.5 ? 1 : -1, w: 1.1, trap: 1 });
      const side = guard === 1 ? (rand(g2) < 0.5 ? -1 : 1) : guard === 0 ? -1 : 1;
      addPad(lv, side < 0 ? -ROAD - 1 : 0, side < 0 ? 0 : ROAD + 1, rowZ - 24, 22, PAD.gaunt);
    }
    addZone(lv, 'gaunt', z + 8, rowZ + 1);
    lv.marks.push({ t: 'gaunt', z: z + 8, pat });
    // 골든 값은 늘리지 않는다(몰이와 같다 — 잘 지나면 앞서고, 못 지나면 뒤처진다. 늘리면 보스 체력·뒤 청크 위협이 함께 커진다)
    return { len: rowZ - z + 14, ng };
  },

  /* 행운 길(22절): 칸막이로 나뉜 세 칸 끝에 가려진 상자 셋 — 소·중·대가 무작위(어느 칸이든 손해는 없다). 상자는 약하다(지나가며 쏘면 열린다) */
  luck(lv, g, p, z, ng) {
    const D = threatD(lv, ng);
    const z0 = z + 14, z1 = z0 + LANES.luckLen;
    const sizes = shuffle(g, [0, 2, 3]);   // 39.6: 꽝 · 중 · 대(예전 소 · 중 · 대) — 손해 보는 칸이 하나 있다
    const lg = lv.nextId++;   // 39.4: 셋 중 하나(같은 lg의 상자는 하나만 열린다)
    for (let c = 0; c < 3; c++) {
      const x0 = c === 0 ? -ROAD : LANE_X[c - 1], x1 = c === 2 ? ROAD : LANE_X[c], cx = (x0 + x1) / 2;
      const hp = Math.max(1, Math.round(D * 0.06));   // 아주 약하게 — 칸에서 못 비키니 지나가며 쏘면 늘 열린다
      lv.props.push({ id: lv.nextId++, kind: 'crate', x0: cx - 1.0, x1: cx + 1.0, z: z1 - 8, hp, max: hp, alive: true, hitT: -9, reward: { type: 'lucky', size: sizes[c] }, luck: true, lg });
    }
    (lv.lanes || (lv.lanes = [])).push({ id: lv.nextId++, k: 'luck', z0, z1, open: [] });
    addZone(lv, 'luck', z0, z1);
    return { len: z1 - z + 10, ng };
  },
  /* 칸막이 미로(22절): stretch토막. 토막이 바뀌는 곳마다 칸막이가 LANES.pre + LANES.open m 열린다(51절에 둘 다 12m — 59절에 다시 빈 칸 쪽 하나만 4m). 토막마다 '빈 칸'(벽 없음)이 하나 있고
     다음 토막의 빈 칸은 그 옆이나 그대로 — 열린 곳을 따라가면 늘 벽 없이 지난다. 나머지 칸은 단단한 벽(wallP)이나 좀비 무리 */
  maze(lv, g, p, z, ng) {
    const D = threatD(lv, ng);
    const z0 = z + 10, z1 = z0 + LANES.mazeLen, n = LANES.stretch, sl = (z1 - z0 - FORK_TAPER) / n;
    const lane = { id: 0, k: 'maze', z0, z1, open: [] };
    let free = Math.floor(rand(g) * 3);
    const hp = gruntHp(lv, ng);
    const g2 = p.mazeGates ? { rs: hash(VERSION, 'mazeGate', Math.round(z0 * 10), ng | 0) } : null;   // 미로 게이트(39.5): 굴림은 따로
    for (let i = 0; i < n; i++) {
      const za = z0 + FORK_TAPER + i * sl;
      const kinds = ['', '', ''];
      if (i > 0) {
        const nb = free === 0 ? 1 : free === 2 ? 1 : chance(g, 0.5) ? 0 : 2;   // 옆 칸
        const od = (p.dense || 1) / Math.max(1, p.speed / LANES.vRef), oa = za - LANES.pre / od, ob = za + LANES.open / od;   // 64절: 14m/s보다 빠르면 열린 곳도 그만큼 길게(지나가는 시간 0.29초 그대로)   // 55절: 열린 곳의 길이는 간격을 좁혀도(denseZ) 그대로 LANES.pre + LANES.open m
        if (LANES.both) lane.open.push([0, oa, ob], [1, oa, ob]);   // 51절: 양쪽 칸막이 — 옆 칸 어디로든(굴림은 예전과 같게 nb를 그대로 굴린다)
        else lane.open.push([Math.min(free, nb), oa, ob]);   // 59절: 빈 칸과 옆 칸(nb) 사이 칸막이 하나만 — 빈 칸이 옮겨 가면(75%) 길, 그대로면(25%) 꾐
        if (chance(g, 0.75)) free = nb;
      }
      for (let c = 0; c < 3; c++) {
        const x0 = c === 0 ? -ROAD : LANE_X[c - 1], x1 = c === 2 ? ROAD : LANE_X[c];
        if (c !== free && chance(g, i === 0 ? 0.5 : LANES.wallP)) {
          const wh = D * U(g, 2.2, 3.4);
          if (g2 && rand(g2) < RUSH.mazeDiv) kinds[c] = 'div';   // 벽 대신 ÷2 칸(벽은 없다)
          else { wallProp(lv, x0 + 0.15, x1 - 0.15, za + sl * 0.62, wh, { maze: true }); kinds[c] = 'wall'; }
        } else if (c !== free || chance(g, 0.5)) {
          if (c !== free) kinds[c] = 'foe';
          const m = LANES.foeN[0] + Math.floor(rand(g) * (LANES.foeN[1] - LANES.foeN[0]));   // 49절: 3~5 → 4~6마리
          for (let k = 0; k < m; k++) addFoe(lv, g, 'grunt', U(g, x0 + 0.6, x1 - 0.6), za + 3 + U(g, 0, sl - 6), hp, { maze: true });
          // 미로 보상(28절): 빈 칸이 아닌 좀비 칸은 무리 뒤에 작은 행운 상자 — 뚫고 가면 얻는다(굴림 없이 — 뒤 배치가 밀리지 않게)
          if (c !== free && i > 0) lv.props.push({ id: lv.nextId++, kind: 'crate', x0: (x0 + x1) / 2 - 0.9, x1: (x0 + x1) / 2 + 0.9, z: za + sl - 1.5, hp: Math.max(1, Math.round(D * 0.06)), max: Math.max(1, Math.round(D * 0.06)), alive: true, hitT: -9, reward: { type: 'lucky', size: 1 }, luck: true, mazeBox: true });
        }
      }
      if (g2) {   // 토막 끝 게이트 줄: 칸마다 한 칸 — 빈 칸 작은 +, 좀비·벽 뒤 큰 +(마지막 토막은 더 큰 + — 51절 전 ×2), 벽 대신 ÷2
        const last = i === n - 1;
        const cells = [0, 1, 2].map((c) => {
          const x0 = c === 0 ? -ROAD : LANE_X[c - 1], x1 = c === 2 ? ROAD : LANE_X[c];
          if (kinds[c] === 'div') return makeCell('div', 2, ng, x0, x1, lv.fireE);
          if (kinds[c] === 'foe' || kinds[c] === 'wall') return makeCell('add', Math.max(2, nice(ng * (last ? RUSH.mazeEnd : RUSH.mazeBig) * U(g2, 0.8, 1.2))), ng, x0, x1, lv.fireE);
          return makeCell('add', Math.max(1, nice(ng * RUSH.mazeAdd * U(g2, 0.8, 1.2))), ng, x0, x1, lv.fireE);
        });
        makeRow(lv, za + sl - 3, cells, ng, 'gate', 'maze');
      }
    }
    // 미로 끝 보물(28절): 열린 곳을 따라온 마지막 빈 칸 끝에 행운 상자 중·대(길을 읽은 보상). 크기는 따로 굴린다(뒤 배치가 밀리지 않게)
    { const x0 = free === 0 ? -ROAD : LANE_X[free - 1], x1 = free === 2 ? ROAD : LANE_X[free], cx = (x0 + x1) / 2, hp = Math.max(1, Math.round(D * 0.06));
      const big = hash(VERSION, 'mazeTreasure', Math.round(z0 * 10), ng) % 3 === 0 ? 3 : 2;
      lv.props.push({ id: lv.nextId++, kind: 'crate', x0: cx - 1.0, x1: cx + 1.0, z: z1 - 4, hp, max: hp, alive: true, hitT: -9, reward: { type: 'lucky', size: big }, luck: true, mazeBox: true, treasure: true }); }
    lane.id = lv.nextId++;
    (lv.lanes || (lv.lanes = [])).push(lane);
    addZone(lv, 'maze', z0, z1);
    return { len: z1 - z + 12, ng };
  },

  /* 열쇠(P10, 어려움·매우 어려움): 한 차선에 표시된 열쇠 상자(무기 강화), 다른 차선에 다른 보상(지원병 상자). 같은 거리라 둘 다는 못 깬다.
     열쇠는 그 레벨의 가장 센 무리(몰이) 두 청크 앞 */
  key(lv, g, p, z, ng) {
    const D = threatD(lv, ng);
    // 30m를 지나는 동안 상자 하나에 쏟을 수 있는 양: 총알은 분대 폭(±(R+0.3))에 고르게 퍼지고 상자는 2.2m 폭이다
    const fireWin = D * (30 / p.speed) * Math.min(1, 2.2 / (2 * (radius(ng) + 0.3))) * 0.85;
    const ln = lanes(2);
    const side = chance(g, 0.5) ? 0 : 1;
    const cz = z + 32;
    const put = (l, hp, reward, extra) => {
      const cx = (l.x0 + l.x1) / 2;
      const h = Math.max(1, Math.round(hp));
      lv.props.push({ id: lv.nextId++, kind: 'crate', x0: cx - 1.1, x1: cx + 1.1, z: cz, hp: h, max: h, alive: true, hitT: -9, reward, ...extra });
    };
    put(ln[side], fireWin * U(g, KEY_WIN[0], KEY_WIN[1]), { type: 'gun' }, { key: true });
    put(ln[1 - side], fireWin * U(g, RIVAL_WIN[0], RIVAL_WIN[1]), { type: 'men', v: Math.max(5, nice(G(ng * U(g, 0.3, 0.45)))) });
    return { len: 50, ng };
  },
};

/* 특수병 배치 — 기존 배치를 바꾸지 않도록 레벨 생성이 끝난 뒤 별도 난수 흐름으로 넣는다.
   쉼 청크에 철창(L5+), 일부 'men' 상자를 철창으로(L5+), 게이트 줄의 가장 덜 좋은 칸을 금색 특수병 칸으로(L9+).
   금색 칸은 보통·생각·판돈 줄에만(함정·잭팟·지킨 줄의 뜻을 바꾸지 않게) — 바뀐 줄은 kind 'gold'.
   SIM 9: 철창·금색 칸의 수·자리·확률은 SIM 8 그대로(억지로 늘리지 않는다). 병과만 '바로 앞과 다른 병과' 규칙 없이 무작위 —
   같은 병과가 자연스럽게 두 번 나오면 두 번째는 병사 대신 레벨 업 */
const GOLD_KINDS = ['plain', 'think', 'stake'];

/* flame(무한모드 — 화염병 줄(4단계)을 연 판만): 열린 병과 끝에 화염병을 더한다. 철창·금색 칸 하나에 rand 한 번은 그대로라 수·자리는 같고 병과만 넷 중에서
   (화염병 줄을 안 연 판은 예전 그대로 — 앞 단계 지문). 화염병에는 소개 레벨이 없다(intro가 되지 않는다) */
function placeSpecials(lv, p, bare = false, seed = null, flame = false) {
  const kinds = SP_KINDS.filter((k) => p.L >= UNLOCK[k]);
  if (flame) kinds.push('flame');
  if (!kinds.length || p.L < UNLOCK.cage) return;
  const sg = { rs: seed ?? hash(VERSION, 'sp', p.L, lv.attempt) };
  const intro = kinds.find((k) => UNLOCK[k] === p.L);
  let last = '';
  // SIM 9: 같은 병과를 또 구하면 레벨이 오르므로 '바로 앞과 다른 병과' 규칙(SIM 8 — 겹치면 병사로 바뀌어 쓸모없던 때)을 없애고
  // 열린 병과 중 그냥 무작위로 — 같은 rand 한 번이라 철창·금색 칸의 수·자리는 SIM 8과 같다(병과만 다를 수 있다). bare는 SIM 8 그대로
  const pickKind = () => {
    let list = bare ? kinds.filter((k) => k !== last) : kinds;
    if (!list.length) list = kinds;
    const k = list[Math.floor(rand(sg) * list.length)];
    last = k;
    return k;
  };
  let introPlaced = !intro;
  // 1) 쉼 청크의 철창
  for (const c of lv.chunks) {
    if (c.kind !== 'rest') continue;
    const force = !introPlaced;
    // 철창이 처음 나온 뒤 금색 칸이 열리기 전까지(L6~8)도 철창 하나는 꼭 둔다
    const early = p.L < UNLOCK.recruit && !lv.props.some((q) => q.kind === 'cage');
    if (!force && !early && !chance(sg, 0.5)) continue;
    const k = force ? intro : pickKind();
    if (force) { introPlaced = true; last = k; }
    const cx = chance(sg, 0.5) ? -2.5 : 2.5;
    const hp = Math.round(0.9 * dps(c.ng, 0, lv.fireE) * (c.thr || 1));
    lv.props.push({ id: lv.nextId++, kind: 'cage', x0: cx - 1, x1: cx + 1, z: c.z + 14, hp, max: hp, alive: true, hitT: -9, reward: { type: 'unit', k } });
  }
  // 2) 지원병 상자 일부를 철창으로
  for (const pr of lv.props) {
    if (pr.kind !== 'crate' || pr.reward.type !== 'men' || !chance(sg, 0.35)) continue;
    pr.kind = 'cage';
    pr.reward = { type: 'unit', k: pickKind() };
  }
  // 3) 금색 특수병 칸(L9+): 마지막·1칸·'덜 나쁜 쪽' 줄은 빼고, 레벨당 최대 2줄
  if (p.L >= UNLOCK.recruit) {
    let made = 0;
    const gold = [0, 0, 0];   // 고정 위치 무리(HOLD_X)마다 금색 칸을 지난 수 — 한 자리에 서 있기만 해서 금색을 둘 얻지 않게
    for (let i = 0; i < lv.rows.length - 1 && made < 2; i++) {
      const row = lv.rows[i];
      // 어려움·매우 어려움(L15+)의 첫 판돈 줄은 금색으로 바꾸지 않는다(3단계 — 금색 칸이 나쁜 칸의 대가를 지워 '늘 진짜 최악 칸'이 이기던 곳)
      if (i === 0 && p.hardish && p.tagFull) continue;
      if (row.cells.length < 2 || !GOLD_KINDS.includes(row.kind) || row.cells.every((c) => cellGood(c) < 0) || !chance(sg, 0.45)) continue;
      // 가장 나쁜 칸을 금색으로 — 단, 가만히 선 분대(x=0)가 지나는 칸이면 이 줄은 건너뛴다(서 있기만 해도 얻으면 안 된다)
      let worst = 0;
      for (let j = 1; j < row.cells.length; j++) if (goldenValue(row.ng, row.cells[j]) < goldenValue(row.ng, row.cells[worst])) worst = j;
      if (worst === pickCell(row, 0)) continue;
      const by = HOLD_X.map((x) => pickCell(row, x) === worst);
      if (by.some((b, c) => b && gold[c] > 0)) continue;
      by.forEach((b, c) => { if (b) gold[c]++; });
      // 값은 가장 좋은 다른 칸보다 병력 30%만큼 적게 — 특수병과 병사 사이의 진짜 선택이 되게
      let best = -Infinity;
      for (let j = 0; j < row.cells.length; j++) if (j !== worst) best = Math.max(best, goldenValue(row.ng, row.cells[j]));
      const old = row.cells[worst];
      const v = Math.max(3, nice(best - row.ng - 0.3 * row.ng));
      row.cells[worst] = { ...makeCell('unit', v, row.ng, old.x0, old.x1, lv.fireE), k: pickKind() };
      row.kind = 'gold';
      made++;
      // 두 칸 줄의 금색은 늘 오른쪽(x=0은 왼쪽 칸을 지나므로) — 오른쪽에 서 있기만 해도 덕을 보지 않게, 오른쪽이 정답인
      // 다른 두 칸 게이트 줄 하나를 좌우로 바꿔 정답 하나를 왼쪽에 돌려준다(마지막 줄·금색 줄 제외, 뒤쪽 줄부터)
      if (row.cells.length === 2 && worst === 1) {
        for (let j = lv.rows.length - 2; j >= 0; j--) {
          const r = lv.rows[j];
          if (j === i || r.src !== 'gate' || r.kind === 'trap' || r.cells.length !== 2 || r.cells.some((c) => c.op === 'unit')) continue;
          if (goldenValue(r.ng, r.cells[1]) <= goldenValue(r.ng, r.cells[0])) continue;
          const [a, b] = r.cells;
          r.cells = [{ ...b, x0: a.x0, x1: a.x1 }, { ...a, x0: b.x0, x1: b.x1 }];
          break;
        }
      }
    }
  }
}

/* bare(SIM 9): 그 배치를 SIM 8처럼 — MAX 칸 없이(높인 끝을 cap0으로 되돌리고 빠르기도 그대로), 특수병 병과도 SIM 8 규칙(바로 앞과 다른 병과).
   보정(calibrateLevel)이 '이 배치에서 MAX 칸 때문에 서 있기만 해도 이기게 됐다'고 볼 때만 쓴다(표의 bare) */
/* cycle(회차, 2부터): 배치의 난수 흐름은 1회차와 같고(같은 청크·같은 종류·같은 자리), 골든 패스만 그 회차의 기대 강화로 출발한다 —
   게이트 숫자·적 체력이 회차의 힘에 맞게 커진다(병력에 따라 갈리는 몇 곳 — ×3은 150명 아래, 세 칸 벽은 작은 분대 — 은 달라질 수 있다) */
/* 72절(72.2 C · 72.4): 2회차부터의 레벨에 무한모드(개편 판)의 길의 것을 섞는다 — 1회차는 그대로(campOf null — 지문 · 보정 표 · 목표 불변).
   - 2회차: 그 레벨까지 배운 것만(roster.LEARN의 L ≤ 레벨 — 무한모드의 해금 표와 같다). 그 레벨에서 배우는 것(learnAtLevel — 보통 레벨에만 있다)은
     굴림이 늘 나오고(tp), 처음 것의 45m 앞에서 한 줄 안내(lv.marks 'learn' → 화면). 끝내 못 넣으면 lv.missing(시험이 비어 있어야 한다고 본다).
   - 지형 세기 k(무한모드의 구간 번호처럼 — 갈림길 떼 · 함정 길 패턴 · 둘째 드럼통 · 둘째 자폭 …): 배운 것 중 무한모드에서 가장 늦게 처음 나오는 구간(LEARN_FIRST).
     k보다 늦게 처음 나오는 것은 배웠어도 아직 안 나온다(무한모드와 같은 문턱) — 2회차 L43(얼음 좀비)에서 23구간, 그 뒤 L60까지 그대로.
   - 3회차부터: 다 알고(가르칠 것 없음) k는 2회차 같은 레벨의 것 — 섞는 세기는 같고 숫자만 회차의 힘만큼 크다(한 바퀴씩 더 세게 섞어 보았더니
     3회차 어려움 레벨에 함정 길이 겹쳐 사람 흉내 봇이 거의 못 깼다 — 72.6).
   - 판 규칙은 개편 판의 것(physOf — 2회차부터), 몸도 좁은 몸(BUILD.narrow)으로 만든다(골든 패스 · 보정이 실제 판과 같게) */
const LEARN_FIRST = {
  drum: BUILD.obstFrom, fork: FORK_FROM, door: BUILD.obstFrom, gaunt: GAUNT.from, shield: BUILD.obstFrom,
  pad: Math.min(PAD.spit.from, PAD.gate.from, PAD.fork.from, PAD.wave.from), bomb: FOE2.bomb.from, leap: FOE2.leap.from, thief: FOE2.thief.from,
  roll: TRAP3.roll.from, cart: TRAP3.cart.from, fire: TRAP3.fire.from, heal: TRAP3.heal.from, rock: TRAP3.rock.from, firez: TRAP3.firez.from,
  shutter: TRAP3.shutter.from, mole: TRAP3.mole.from, mine: TRAP3.mine.from, wind: TRAP3.wind.from, cannon: TRAP3.cannon.from,
  overlap: TRAP3.overlap.from, ice: TRAP3.ice.from, rush: RUSH.from, maze: LANES.mazeFrom, luck: LANES.luckFrom, hide: TERRAIN.hideFrom,
};

const CAMP = { kMin: 2 };

/* 회차 c · 레벨 L의 섞기: { k, known(아는 것 { id: true } — null이면 다), teach(이 레벨이 가르치는 길의 것 — 없으면 null) }. 1회차는 null */
function campOf(L, cycle = 1) {
  const c = Math.max(1, Math.floor(cycle) || 1);
  if (c < 2) return null;
  const l = Math.max(1, Math.floor(L));
  let k = CAMP.kMin;
  for (const id in LEARN_FIRST) if (LEARN[id].L <= l) k = Math.max(k, LEARN_FIRST[id]);
  if (c > 2) return { k, known: null, teach: null };
  const known = {};
  for (const id of LEARN_IDS) if (LEARN[id].L <= l) known[id] = true;
  const t = learnAtLevel(l);
  return { k, known, teach: t && !LEARN[t].boss ? t : null };
}

/* 레벨 · 구간에서 길의 것 id가 처음 나오는 자리(z — 없으면 null). 2회차 안내('learn')와 시험이 본다 */
function learnZ(lv, id) {
  let z = Infinity;
  const at = (v) => { if (v != null && v < z) z = v; };
  const foe = (el) => { for (const f of lv.foes) if (f.elite === el) at(f.z); };
  switch (id) {
    case 'drum': for (const q of lv.props) if (q.kind === 'drum' && !q.roll) at(q.z); break;
    case 'roll': for (const q of lv.props) if (q.kind === 'drum' && q.roll) at(q.z); break;
    case 'fork': for (const d of lv.divs || []) at(d.z0); break;
    case 'door': for (const d of lv.divs || []) if (d.kind === 'door') at(d.z0); break;
    case 'hide': for (const d of lv.divs || []) if (d.hidden) at(d.z0); break;
    case 'gaunt': case 'rush': for (const o of lv.zones || []) if (o.k === id) at(o.z0); break;
    case 'maze': case 'luck': for (const o of lv.lanes || []) if (o.k === id) at(o.z0); break;
    case 'pad': for (const o of lv.pads || []) at(o.z); break;
    case 'heal': foe('healer'); break;
    case 'bomb': case 'leap': case 'thief': case 'shield': case 'cart': case 'firez': case 'ice': case 'mole': case 'cannon': foe(id); break;
    case 'fire': for (const o of lv.fires || []) at(o.z); break;
    case 'rock': for (const o of lv.rocks || []) at(o.z); break;
    case 'mine': for (const o of lv.mines || []) at(o.z); break;
    case 'wind': for (const o of lv.winds || []) at(o.z); break;
    case 'shutter': for (const q of lv.props) if (q.kind === 'door' && q.shut != null) at(q.z); break;
    case 'overlap': at(lv.teachZ); break;
    default: return null;
  }
  return z < Infinity ? z : null;
}

/* 가르치는 적이 굴림에서 끝내 안 나왔을 때(무리 · 졸개가 모자란 레벨): 특별 구간 밖 졸개 하나를 그 적으로(가운데쯤 — 앞 40m · 경기장 앞 40m 빼고) */
const TEACH_FOE = { bomb: 1, leap: 1, cart: 1, heal: 1, firez: 1, ice: 1, mole: 1, shield: 1 };

function teachFoe(lv, id) {
  if (!TEACH_FOE[id]) return false;
  const sp = (z) => (lv.divs || []).some((d) => z >= d.z0 - 4 && z <= d.z1 + 2) || (lv.lanes || []).some((l) => z >= l.z0 - 4 && z <= l.z1 + 2) || (lv.zones || []).some((o) => z >= o.z0 - 6 && z <= o.z1 + 2);
  const pool = lv.foes.filter((f) => f.kind === 'grunt' && !f.elite && !f.flank && !f.fork && !f.maze && !f.guard && f.z > 40 && f.z < lv.arenaZ - 40 && !sp(f.z)).sort((a, b) => a.z - b.z || a.id - b.id);
  const f = pool[pool.length >> 1];
  if (!f) return false;
  if (id === 'bomb') { const B = FOE2.bomb; Object.assign(f, { kind: 'runner', r: FOE_BASE.runner.r, spd: B.spd, home: B.home, homeDist: FOE_BASE.runner.homeDist, elite: 'bomb' }); f.hp = f.max = Math.max(1, Math.round(f.hp * B.hp)); }
  else if (id === 'leap') { f.elite = 'leap'; f.hp = f.max = Math.max(1, Math.round(f.hp * FOE2.leap.hp)); }
  else f.elite = id === 'heal' ? 'healer' : id;
  return true;
}

function buildLevel(L, attempt = 0, bare = false, cycle = 1) {
  const C = campOf(L, cycle);
  const prev = RCAP, pl = LEARN_ON, pt = TEACH;
  RCAP = C ? BUILD.narrow : R_MAX;   // 판 중 RCAP는 step이 판마다 다시 건다(capFor) — 레벨은 늘 제 회차의 몸으로 만든다
  LEARN_ON = C ? C.known : null;
  TEACH = C ? C.teach : null;
  try { return buildLevel0(L, attempt, bare, cycle, C); } finally { RCAP = prev; LEARN_ON = pl; TEACH = pt; }
}

function buildLevel0(L, attempt, bare, cycle, C) {
  const p = levelParams(L);
  // 4회차부터는 3회차와 같은 배치(섞는 세기 · 아는 것이 같다 — 숫자만 회차의 힘만큼): 4회차 표 · 그 자리 보정이 3회차 표의 배치를 먼저 본다(cycKeep)
  const cs = C ? hash(VERSION, 'camp', Math.min(cycle, 3), p.L, attempt) : 0;
  // 72절: 무한모드 지형의 문턱을 k(구간 번호 자리)로 — 2회차는 아는 것만(kn). 가속 몰이(보스 바로 앞 빠른 게이트 줄)는 보통 · 쉼 레벨에만 —
  // 어려움 · 매우 어려움은 사람 흉내 무리로 보스를 맞추는데(pop), 몰이의 운이 경기장 병력을 갈라 집중한 사람과 산만한 사람의 차이를 지웠다(72.6)
  if (C) {
    const k = C.k;
    Object.assign(p, { camp: true, seg: k, hide: k >= TERRAIN.hideFrom && kn('hide'), tight: k >= TERRAIN.tightFrom, chain: k >= TERRAIN.chainFrom && kn('fork'),
      maze: k >= LANES.mazeFrom && kn('maze'), luck: k >= LANES.luckFrom && kn('luck'), rush: k >= RUSH.from && kn('rush') && p.tag !== 'hard' && p.tag !== 'super', rushRoll: rand({ rs: hash(VERSION, 'rushPlan', cs, k) }),
      mazeGates: true, gaunt: k >= GAUNT.from && kn('gaunt'), sawHorde: k >= PHYS.sawHorde.from && kn('gaunt'), gauntSeed: cs });
  }
  const g = { rs: hash(VERSION, p.L, attempt) };
  // 골든 패스는 기대 강화(EXPECT)의 시작 병력·화력으로 출발한다 — 판 중 위협이 '실제로 들고 오는 힘'에 맞게
  const E = expectLoadout(p.L, cycle);
  const lv = {
    L: p.L, attempt, seed: hash(VERSION, 'run', p.L, attempt), speed: p.speed, params: p, tag: p.tag,
    rows: [], foes: [], props: [], saws: [], plan: [], golden: [], chunks: [], nextId: 1,
    arenaZ: 0, bossHp: 0, par: 0, arrive: 0, helpStart: 0,
    startE: E.start, fireE: E.fire, heroE: E.hero, marks: [], bare: !!bare,
  };
  if (cycle > 1) lv.cycle = cycle;
  if (C && (kn('drum') || kn('door') || kn('shield'))) lv.og = { rs: hash(VERSION, 'obstacle', cs, attempt) };   // 72절: 장갑문 · 방패 정예 · 드럼통은 장애물 전용 난수로(무한모드와 같게)
  const plan = planChunks(p, g);
  lv.plan = plan;
  // 그 레벨에서 처음 소개하는 것은 반드시 한 번 나오게
  const force = new Set();
  for (const m of ['mul', 'runner', 'brute', 'div', 'triple', 'mul3']) if (UNLOCK[m] === p.L) force.add(m);
  lv.force = force;
  // ×는 하나를 보스 직전 줄 몫으로 남겨 둔다(L3부터)
  const reserve = p.maxMul >= 2 ? 1 : 0;
  const ctx = { mulLeft: p.maxMul, reserve, lessBad: p.L >= UNLOCK.div ? 1 : 0, late: false, last: false, force, hold: [0, 0, 0], rows3: 0, mid3: 0, rows: 0 };
  let z = 34;
  const n0 = E.start;
  let ng = n0;
  // 강화로 시작 병력이 늘면 도착 병력도 늘어난다(대략 √배)
  const PE = p.P * Math.sqrt(n0 / START_N);
  for (let i = 0; i < plan.length; i++) {
    ctx.late = i >= plan.length - 2;
    ctx.last = i === plan.length - 1 && reserve > 0;
    // 태그 위협 배수: 쉼은 모든 청크, 어려움·매우 어려움은 L15부터 모든 청크(L5·L10은 마지막 두 청크만 — 소개 청크를 지킨다)
    // 2단계: L5·L10(소개 레벨)은 보스만 어렵다(P09) — 판 중 위협 배수는 쉼 레벨과 L15+ 어려운 태그에만
    const tagged = p.tag === 'rest' || p.tagFull;
    lv.thr = tagged ? p.threat : 1;
    lv.wm = tagged ? p.waveMul : 1;
    lv.gh = tagged ? p.gruntHp : p.gruntBase;
    const target = n0 * Math.pow(PE / n0, (i + 1) / plan.length);
    // 너무 앞서가면 다음 줄은 덜 주고, 처지면 더 준다
    const t = ng > target * 1.25 ? target * 0.9 : ng < target * 0.8 ? target * 1.15 : target;
    const rowsBefore = lv.rows.length;
    const foesBefore = lv.foes.length;
    const r = CHUNK[plan[i]](lv, g, p, z, ng, t, ctx);
    // 거구 상한(무리 체력을 맞추느라 늘었어도): 그대로 부딪혀도 이 청크 골든 병력의 BRUTE_CAP까지만
    for (let j = foesBefore; j < lv.foes.length; j++) {
      const f = lv.foes[j];
      if (f.kind === 'brute') f.hp = f.max = Math.max(1, Math.min(f.hp, Math.floor(BRUTE_CAP * ng * SOLDIER_HP)));
    }
    ctx.rows = lv.rows.length;
    lv.chunks.push({ kind: plan[i], z, len: r.len, ng, rows: lv.rows.length - rowsBefore, thr: lv.thr });
    z += r.len;
    ng = Math.max(1, Math.round(r.ng));
    lv.golden.push(ng);
  }
  lv.arenaZ = z + 12;
  placeSpecials(lv, p, bare);
  placeElites(lv, p);
  if (C) {   // 72절: 드럼통 · 가속 발판 · 새 적 · 함정 셋째 묶음(무한모드와 같은 굴림 — 따로 굴린다), 가르치는 것의 안내 자리
    if (lv.og && kn('drum')) placeDrums(lv);
    delete lv.og;
    terrain46(lv, p, cs);
    if (C.known) { const l = learnList(C.known); if (l) lv.learn = l; }
    if (C.teach) {
      let tz = learnZ(lv, C.teach);
      if (tz == null && teachFoe(lv, C.teach)) tz = learnZ(lv, C.teach);
      if (tz == null) force.add(C.teach);
      else lv.marks.push({ t: 'learn', id: C.teach, z: tz });
    }
  }
  // 높인 끝은 레벨 생성(골든 패스·고정 위치 할당량)에 쓰이지 않으므로(tests/run.mjs) 되돌리면 SIM 8의 칸과 같다
  if (bare) for (const r of lv.rows) for (const c of r.cells) if (c.cap0 != null) { c.cap = c.cap0; delete c.cap0; }
  lv.foes.sort((a, b) => a.z - b.z || a.id - b.id);
  lv.missing = [...force];   // 끝까지 못 넣은 소개 항목(테스트에서 비어 있어야 함)
  delete lv.force;
  delete lv.thr;
  delete lv.wm;
  delete lv.gh;
  // Gate values and caps belong to stage generation; do not run legacy aim/balance simulations on entry.
  return lv;
}

/* ---------- 무한모드(ENDGAME.md 5절) ----------
   한 판이 끝나지 않는다: 구간(달리기 + 보스 하나)을 잇달아 붙인다. 보스를 잡으면 결과 화면 없이 다음 구간이 이어지고,
   병력·무기 단계·특수병·영웅 게이지·회복 풀을 그대로 들고 간다. 죽을 때까지.
   - 구간 k(1부터): 지역은 차례로(모래 고개 → … → 한밤 놀이공원 → 다시), 3번째는 정예, 6번째(한 바퀴의 끝)는 대왕.
     렌더러·화면은 s.L(그 지역·등급의 가상 레벨 61~120)만 보고 지역 그림·왕관·이름을 고른다.
   - 다음 구간은 '보스가 쓰러진 순간 들고 있는 병력·무기 단계'로 만든다(게이트 숫자·적 체력). 보정은 돌리지 않는다 — 식으로만 정한다.
     위협 = 그 병력의 화력(기준 화력 단계 ENDLESS.fire) × segMul(k). 구간마다 커져 언젠가는 무너진다.
     병력이 바닥선(segFloor — 무난한 진행의 병력)보다 적으면 위협은 바닥선 병력 기준이다: 뒤처지면 적이 그만큼 약해지지 않아 손실이 쌓인다.
   - 예고는 캠페인 L30+ 값 그대로. 달리는 속도만 구간마다 조금씩 빨라진다(segSpeed — 상한 1.4배, ARSENAL.md 9절): 줄 사이에 고를 시간이 줄어든다.
     함정 줄(18m 뒤 ÷2)은 가장 빠를 때도 옆 칸으로 비킬 시간(이동 + 0.45초)이 남는다(테스트).
   - 한 구간의 순성장: 보스 직전 줄의 ×2 하나 + 작은 덧셈(GK = ENDLESS.gk). 병력 상한은 ENDLESS.maxN(사실상 없음 — 캠페인만 MAX_N 9999).
   - 상태는 평범한 JSON(s.endless) — 다음 구간은 상태와 시드만으로 정해진다. 캠페인 판에는 s.endless가 없다(stateHash 그대로) */
export const ENDLESS = {
  maxN: 999999999999,       // 병력 상한(9999억 — 화면은 만·억으로 줄여 적는다, fmtN). 구간당 ×2 안팎이라 30구간을 넘겨도 닿지 않는다
  fire: 10,                 // 위협을 만드는 기준 화력 단계(1회차 끝의 기대 강화) — 화력 강화가 이보다 높으면 그만큼 더 멀리 간다
  floor0: START_N + 20,     // 바닥선의 밑(시작 병력 강화 10단계의 출발 병력)
  floorGrow: 1.6,           // 바닥선은 구간마다 이만큼(무난한 진행의 순성장 아래쪽)
  grow: 1.7,                // 골든 패스 목표 순성장(구간당 — 덧셈 칸 크기를 정한다. 보스 직전 ×2까지 실제로는 ×2 안팎)
  gk: 0.2,                  // 덧셈 이득 배수(생성 중 GK)
  chunks: { '': 7, hard: 6, super: 7 },
  threat: { hard: 1.15, super: 1.3 },   // 정예·대왕 구간의 판 중 위협 배수(캠페인 어려움 1.25·매우 어려움 1.5보다 낮다 — 이미 segMul이 곱해진다)
  wave: { hard: 1.1, super: 1.3 },
  mul0: 0.65, mulStep: 1.15,   // 판 중 위협 배수 segMul(k) = mul0 × mulStep^(k−1)
  bossMul0: 0.85, bossStep: 1.06,   // 보스 체력 배수 = bossMul0 × bossStep^(k−1) — 달리기보다 높게 시작한다(가만히 서 있는 분대가 첫 보스를 못 넘게)
  bossM: { '': 0.7, hard: 0.7, super: 0.75 },   // 보스 체력 = 골든 도착 병력 × m의 화력 × bossKill초 × 보스 배수
  bossKill: { '': 12, hard: 13, super: 14 },
  bossC: 1.05,              // 보스가 닿기까지 c × bossKill초
  speedStep: 0.04, speedMax: 1.4,   // 달리는 속도: 구간마다 +4%, 1.4배(10 → 14m/s, 11구간)에서 멈춘다 — 예고·옆 이동 속도는 그대로라 고를 시간이 준다
  speedStep2: 0.02, speedMax2: 1.8,   // 64절(개편 판만 — bldSpeed): speedMax에 닿은 뒤로도 구간마다 +2%, 1.8배(18m/s, 31구간)에서 멈춘다. 함정 줄(18m 뒤 ÷2)을 비킬 시간이 남는 끝(1.00초 ≥ 0.97초 — 시험)
  wait: 1.2,                // 보스가 쓰러진 뒤 다음 구간이 이어지기까지(초) — 쓰러지는 연출
  lead: 6,                  // 다음 구간의 첫 청크까지 더 두는 거리(m)
  coinBase: 10, coinStep: 20, coinTag: { '': 1, hard: 1.5, super: 2 }, coinLoop: 0.25,
};

/* 덧셈 칸을 구간 기준 병력 B(k)에 비례하게(ENDGAME.md 18.8): 좋은 칸(+)과 나쁜 칸(−) 모두, 크기 = 만들 때 병력 기준 값 × f(f = B(k) / 그때 병력). 같은 구간이면 누구에게나 같은 숫자.
   쏴서 올리는 폭(step)도 B(k)에 맞춘다 — 1칸 올리는 데 드는 피해 ÷ f(오르는 시간은 그대로) */
function bkScale(lv, f) {
  const sc = (x) => Math.sign(x) * Math.max(1, Math.round(Math.abs(x) * f));
  for (const r of lv.rows) {
    for (const c of r.cells) {
      if (c.op !== 'add') continue;
      c.v0 = sc(c.v0);
      c.v = c.v0;
      c.cap = Math.max(c.v0, sc(c.cap));
      c.step = c.step / f;
    }
  }
}

/* 구간 k(1부터)의 지역·등급·가상 레벨 */
export function segInfo(k) {
  const n = Math.max(1, Math.floor(k));
  const bi = (n - 1) % 6;
  const tag = n % 6 === 0 ? 'super' : n % 6 === 3 ? 'hard' : '';
  return { k: n, loop: Math.floor((n - 1) / 6), biome: bi, tag, L: 60 + 10 * bi + (tag === 'super' ? 10 : tag === 'hard' ? 5 : 2) };
}

/* 보스 b마리를 잡은 판에서 쓰러뜨린 대왕 수(6구간마다 대왕 — segInfo와 같은 규칙) */
export const segKings = (bosses) => Math.floor(Math.max(0, bosses | 0) / 6);

/* 구간 k의 달리는 속도 배수: 구간마다 speedStep씩 빨라지고 speedMax에서 멈춘다(ARSENAL.md 9절) */
const segSpeed = (k) => Math.min(ENDLESS.speedMax, 1 + ENDLESS.speedStep * (Math.max(1, k) - 1));

/* 개편 판의 달리는 속도 배수(64절): segSpeed가 멈춘 뒤(11구간)로 구간마다 speedStep2씩, speedMax2에서 멈춘다 — 뒤 구간은 '촘촘해지기'보다 '빨라지기'(DENSE.min 0.7 → 0.85) */
export const bldSpeed = (k) => { const V = BUILD.speed, x = Math.max(1, k) - 1, a = 1 + V.step * x; if (a <= V.mid) return Math.round(a * 1e6) / 1e6; return Math.min(V.max, Math.round((V.mid + V.step2 * (x - (V.mid - 1) / V.step)) * 1e6) / 1e6); };

// 76절(66.7)
const segMul = (k) => ENDLESS.mul0 * Math.pow(ENDLESS.mulStep, Math.max(1, k) - 1);

/* 바닥선: 1구간에는 없다(누구나 제 병력 기준으로 출발한다), 2구간부터 floor0 × floorGrow^(k−1) */
const segFloor = (k) => (k <= 1 ? 0 : Math.min(ENDLESS.maxN, Math.round(ENDLESS.floor0 * Math.pow(ENDLESS.floorGrow, k - 1))));

/* 구간 기준 병력 B(k)(개편 판 — 덧셈 칸의 크기, 18.8): 바닥선(1구간은 floor0) × BUILD.bk.mul */
export const segBk = (k) => (segFloor(k) || ENDLESS.floor0) * BUILD.bk.mul;

/* 개편 판 자동 보급(51절 — 절대치): 방금 잡은 구간 k의 B(k) × BUILD.supply[등급]. 지금 병력과 상관없다(예전 병력 +20% · 대왕 +50%는 앞선 판일수록 크게 불었다) */
const segSupply = (k) => Math.max(1, Math.round(segBk(k) * BUILD.supply[segInfo(k).tag]));

/* 구간 k의 보스를 잡으면 적립되는 코인: 그 지역의 기본 몫 × 등급 × (1 + 0.25·바퀴 수). 죽어도·포기해도 받는다 */
export function segCoins(k) {
  const i = segInfo(k);
  return Math.round((ENDLESS.coinBase + ENDLESS.coinStep * (i.biome + 1)) * ENDLESS.coinTag[i.tag] * (1 + ENDLESS.coinLoop * i.loop));
}

const ENDLESS_MIX = { stake: 0.3, jack: 0.4, plain: 0.3 };

function segParams(k) {
  const i = segInfo(k);
  const p = levelParams(i.L);
  const E = ENDLESS;
  p.endless = true;
  p.seg = i.k;
  p.speed *= segSpeed(i.k);
  p.k = 1.3;
  p.pressure = 1.5;
  p.maxMul = 1;                 // 보스 직전 줄의 ×2 하나
  p.chunks = E.chunks[i.tag];
  if (i.tag) { p.threat = E.threat[i.tag]; p.waveMul = E.wave[i.tag]; }
  p.mix = ENDLESS_MIX;
  p.bossKill = E.bossKill[i.tag];
  p.bossWalk = BOSS_WALK_DIST / (E.bossC * p.bossKill);
  p.boss = { mode: 'endless', m: E.bossM[i.tag], c: E.bossC };
  return p;
}

/* 구간 하나(레벨 한 판과 같은 모양의 객체 — z는 0부터). n = 그 순간 병력, tier = 무기 단계. 같은 (seed, k, n, tier, attempt, opt) → 같은 구간.
   opt.obs: 2단계 장애물(단계 해금 기획서 4절 — 2단계를 연 판만, RUN_ORDER.obstacle구간부터)을 넣는다. 장애물은 장애물 전용 난수(lv.og)로만 고르고
   기존 것을 그 자리에서 바꾸거나 뒤에 더한다 — 장갑문(갈림길 위험한 쪽), 방패 정예(무리마다 하나), 폭발 드럼통(구간마다 1~2개). 그 밖의 배치는 opt 없이 만든 구간과 같다.
   opt.flame: 4단계(화염병 줄을 연 판만) — 철창·금색 칸의 병과를 화염병까지 넷 중에서 고른다(수·자리·나머지 배치는 그대로, placeSpecials) */
export function buildSegment(seed, k, n, tier = 0, attempt = 0, opt = null) {
  const prev = RCAP, pl = LEARN_ON;
  RCAP = opt && opt.bk ? BUILD.narrow : R_MAX;   // 개편 판은 좁은 몸으로 만든다(골든 패스·보스 체력의 맞는 몫이 실제 판과 같게)
  LEARN_ON = opt && opt.learn ? learnSet(opt.learn) : null;   // 72절: 아는 것만(opt.learn — 배열, 없으면 다)
  try { return buildSegment0(seed, k, n, tier, attempt, opt); } finally { RCAP = prev; LEARN_ON = pl; }
}

function buildSegment0(seed, k, n, tier, attempt, opt) {
  const p = segParams(k);
  const E = ENDLESS;
  if (opt && opt.terrain) { p.hide = p.seg >= TERRAIN.hideFrom && kn('hide'); p.tight = p.seg >= TERRAIN.tightFrom; p.chain = p.seg >= TERRAIN.chainFrom && kn('fork'); p.maze = p.seg >= LANES.mazeFrom && kn('maze'); p.luck = p.seg >= LANES.luckFrom && kn('luck'); if (opt.luckP) p.luckP = opt.luckP; p.rush = p.seg >= RUSH.from && kn('rush'); p.rushRoll = rand({ rs: hash(VERSION, 'rushPlan', seed >>> 0, p.seg) }); p.mazeGates = true; p.mood = segMood(seed, p.seg); p.gaunt = p.seg >= GAUNT.from && kn('gaunt'); p.sawHorde = p.seg >= PHYS.sawHorde.from && kn('gaunt'); p.gauntSeed = seed >>> 0; p.dense = segDense(p.seg); p.speed *= bldSpeed(p.seg) / segSpeed(p.seg); }   // 64절: 개편 판의 뒤 구간 속도(bldSpeed) · 지형(개편 판만 — 바퀴 3·4·5부터), 함정 길(46.4)
  const g = { rs: hash(VERSION, 'endless', seed >>> 0, p.seg, attempt) };
  const n0 = clamp(Math.floor(n), 1, E.maxN);
  // 뒤처진 분대(바닥선 아래)에게는 위협이 바닥선 병력 기준(화력 ∝ 병력^0.8)
  const behind = Math.pow(Math.max(1, segFloor(p.seg) / n0), 0.8);
  const base = WEAPON[clamp(tier | 0, 0, THREAT_TIER)] * segMul(p.seg) * behind * (opt && opt.mul > 1 ? opt.mul : 1);   // 코일의 넷째 단계는 위협에 넣지 않는다(THREAT_TIER)
  const FE = opt && opt.fe > E.fire ? opt.fe : E.fire;   // 위협을 만드는 화력 단계(개편 판의 앞 구간은 실제 강화를 따라간다 — bldFe)
  const lv = {
    L: p.L, attempt, seed: hash(VERSION, 'endless-run', seed >>> 0), speed: p.speed, params: p, tag: p.tag,
    rows: [], foes: [], props: [], saws: [], plan: [], golden: [], chunks: [], nextId: 1,
    arenaZ: 0, bossHp: 0, par: 0, arrive: 0, helpStart: 0,
    startE: n0, fireE: FE, heroE: null, marks: [], bare: true, refMul: base,
  };
  if (opt && opt.obs && p.seg >= (opt.bk ? BUILD.obstFrom : RUN_ORDER.obstacle)) lv.og = { rs: hash(VERSION, 'obstacle', seed >>> 0, p.seg, attempt) };
  const BKON = !!(opt && opt.bk && BUILD.bk.on);   // 개편 판: 덧셈 칸은 B(k)에 비례(아래). 만들 때의 이득 축소는 ENDLESS.gk가 아니라 BUILD.bk.gain
  GK = BKON ? BUILD.bk.gain : E.gk;
  NCAP = E.maxN;
  const SW = opt && opt.swarm > 1 ? opt.swarm : 1, SH = opt && opt.swarmHp > 0 ? opt.swarmHp : 1;
  try {
    const plan = planChunks(p, g);
    lv.plan = plan;
    lv.force = new Set();
    const ctx = { mulLeft: p.maxMul, reserve: 1, lessBad: 0, late: false, last: false, force: lv.force, hold: [0, 0, 0], rows3: 0, mid3: 0, rows: 0 };
    let z = 34;
    let ng = n0;
    const PE = n0 * E.grow;
    for (let i = 0; i < plan.length; i++) {
      ctx.late = i >= plan.length - 2;
      ctx.last = i === plan.length - 1;
      lv.thr = base * (p.tagFull ? p.threat : 1);
      LEAKT = BKON ? lv.thr : 1;
      lv.wm = (p.tagFull ? p.waveMul : 1) * SW;   // 떼거리(변이): 무리 ×SW(좀비 수), 하나하나의 체력 ×SH — 무리 전체 체력은 ×SW × SH
      lv.gh = (p.tagFull ? p.gruntHp : p.gruntBase) * SH;
      const target = n0 * Math.pow(PE / n0, (i + 1) / plan.length);
      const t = ng > target * 1.25 ? target * 0.9 : ng < target * 0.8 ? target * 1.15 : target;
      const rowsBefore = lv.rows.length;
      const foesBefore = lv.foes.length;
      const r = CHUNK[plan[i]](lv, g, p, z, ng, t, ctx);
      for (let j = foesBefore; j < lv.foes.length; j++) {
        const f = lv.foes[j];
        if (f.kind === 'brute') f.hp = f.max = Math.max(1, Math.min(f.hp, Math.floor(BRUTE_CAP * ng * SOLDIER_HP)));
      }
      ctx.rows = lv.rows.length;
      lv.chunks.push({ kind: plan[i], z, len: r.len, ng, rows: lv.rows.length - rowsBefore, thr: lv.thr });
      z += r.len;
      ng = Math.max(1, Math.round(r.ng));
      lv.golden.push(ng);
    }
    lv.arenaZ = z + 12;
    placeSpecials(lv, p, false, hash(VERSION, 'endless-sp', seed >>> 0, p.seg, attempt), !!(opt && opt.flame));
    if (lv.og) { if (kn('drum')) placeDrums(lv); obstacleMarks(lv); }
    if (opt && opt.terrain) terrain46(lv, p, seed);   // 46.5·46.6: 가속 발판 · 새 적 셋(따로 굴림 — 위 배치·숫자는 그대로)
  } finally { GK = 1; NCAP = MAX_N; LEAKT = 1; delete lv.og; }
  // MAX 칸(높인 끝)은 쓰지 않는다 — 몰아 쏘기 확인(redFast)을 판 중간에 돌릴 수 없다
  for (const r of lv.rows) for (const c of r.cells) if (c.cap0 != null) { c.cap = c.cap0; delete c.cap0; }
  if (BKON) bkScale(lv, BUILD.bk.mul * (segFloor(p.seg) || E.floor0) / n0);
  if (p.mood && MOOD[p.mood]) {   // 구간 성격(39.6): 덧셈 칸의 좋은 쪽·나쁜 쪽 크기
    const M = MOOD[p.mood], sc = (x, k) => Math.sign(x) * Math.max(1, Math.round(Math.abs(x) * k));
    for (const r of lv.rows) for (const c of r.cells) {
      if (c.op !== 'add') continue;
      const k = c.v0 > 0 ? M.good : M.bad;
      c.v0 = sc(c.v0, k); c.v = c.v0; c.cap = c.cap > 0 ? Math.max(c.v0, sc(c.cap, c.v0 > 0 ? M.good : 1)) : Math.max(c.v0, c.cap);
    }
    lv.mood = p.mood;
  }
  if (BKON) {   // 개편 판: 벽·장갑문 체력은 위협 곡선을 덜 따라간다(ENDGAME.md 20절 — 탄·특수병의 힘은 거의 좀비에게만 들어 11구간쯤부터 벽이 안 깨졌다)
    const W = BUILD.wall, f = clamp(Math.pow((segMul(p.seg) * (opt.mul > 1 ? opt.mul : 1)) / segMul(W.from), -W.cut), W.lo, 1);
    if (f < 1) for (const pr of lv.props) if (pr.kind === 'wall' || pr.kind === 'door') { pr.hp = pr.max = Math.max(1, Math.round(pr.max * f)); }
  }
  // 코인 상자는 구간 번호만큼(가상 레벨 61~120의 값을 그대로 주지 않는다)
  for (const pr of lv.props) if (pr.reward && pr.reward.type === 'coin') pr.reward.v = Math.min(60, 10 + 5 * p.seg);
  if (opt && opt.terrain) denseZ(lv, segDense(p.seg));   // 55절: 뒤 구간일수록 오브젝트 사이가 가깝다(배치는 그대로, 거리만)
  lv.foes.sort((a, b) => a.z - b.z || a.id - b.id);
  delete lv.force;
  delete lv.thr;
  delete lv.wm;
  delete lv.gh;
  const Gn = lv.golden[lv.golden.length - 1] || n0;
  lv.arrive = Gn;
  lv.bossHp = Math.max(30, Math.round(dps(Gn * p.boss.m, 0, FE) * (base / segMul(p.seg)) * E.bossMul0 * Math.pow(E.bossStep, p.seg - 1) * p.bossKill * bossHitFrac(Gn)));
  return lv;
}

/* 55절(개편 판 지형): 뒤 구간일수록 구간 안의 거리를 줄인다 — 달리는 속도는 11구간에서 멈추지만(segSpeed) 오브젝트 사이 간격이 계속 좁아져
   다음 것을 쳐다볼 시간이 준다. from구간까지 1, 그 뒤 구간마다 −step, min에서 멈춘다. 다 만든 배치의 z(구간 시작 0 기준)를 그 비율로 곱한다 —
   무엇이 어디에 몇 개인지 · 숫자 · 체력은 그대로, 줄 · 좀비 · 상자 · 톱날 · 칸막이 · 발판 · 특별 구간 · 보스 자리까지 같은 비율 */
const DENSE = { from: 7, step: 0.02, min: 0.85 };

// 64절: min 0.7 → 0.85(14구간에서 멈춤) — 그 뒤로는 거리 대신 달리는 속도가 오른다(bldSpeed)
const segDense = (k) => clamp(1 - DENSE.step * (Math.max(1, k) - DENSE.from), DENSE.min, 1);

function denseZ(lv, c) {
  if (!(c < 1)) return;
  const f = (z) => z * c;
  for (const r of lv.rows) r.z = f(r.z);
  for (const o of lv.foes) o.z = f(o.z);
  for (const o of lv.props) o.z = f(o.z);
  for (const o of lv.saws) o.z = f(o.z);
  for (const o of lv.marks) o.z = f(o.z);
  for (const k of ['rocks', 'mines', 'fires', 'winds']) for (const o of lv[k] || []) o.z = f(o.z);   // 86절: 함정 셋째 묶음도(예전엔 빠져 14구간부터 겹침의 짝이 어긋났다 — 지뢰 줄과 무리 · 낙석과 도둑). 길이(불 · 바람)는 그대로 — 시간으로 읽는 것
  for (const o of lv.pads || []) { o.z = f(o.z); o.len *= c; }
  for (const k of ['divs', 'zones', 'rush']) for (const o of lv[k] || []) { o.z0 = f(o.z0); o.z1 = f(o.z1); }
  for (const l of lv.lanes || []) { l.z0 = f(l.z0); l.z1 = f(l.z1); for (const o of l.open) { o[1] = f(o[1]); o[2] = f(o[2]); } }
  for (const ch of lv.chunks) { ch.z = f(ch.z); ch.len *= c; }
  lv.arenaZ = f(lv.arenaZ);
  lv.dense = c;
}

/* 46.5·46.6(개편 판 지형): 청크를 다 만든 뒤 따로 굴려(hash) 더한다 — 갈림길 위험한 쪽·독침 앞·무리 앞의 가속 발판, 무리의 졸개 몇을 자폭·도약 좀비로,
   게이트 줄의 가장 좋은 덧셈 칸 앞에 게이트 도둑. 갈림길·칸막이·몰이·함정 길 안의 좀비는 바꾸지 않는다 */
function terrain46(lv, p, seed) {
  const g = { rs: hash(VERSION, 'terrain46', seed >>> 0, p.seg) };
  const k = p.seg;
  const inSpecial = (z) => (lv.divs && lv.divs.some((d) => z >= d.z0 - 4 && z <= d.z1 + 2)) || (lv.lanes && lv.lanes.some((l) => z >= l.z0 - 4 && z <= l.z1 + 2))
    || (lv.zones && lv.zones.some((o) => z >= o.z0 - 6 && z <= o.z1 + 2));
  // 가속 발판 — 갈림길 위험한 쪽(벽·문·떼 앞, 갈린 뒤라 들어가면 못 피한다)
  for (const d of lv.divs || []) {
    if (k < PAD.fork.from || rand(g) >= tp('pad', PAD.fork.p) || !kn('pad')) continue;   // 72절: 안 배웠으면 굴리기만
    const wz = d.z0 + FORK_TAPER + FORK.wall;
    addPad(lv, d.risk > 0 ? 0.2 : -ROAD - 1, d.risk > 0 ? ROAD + 1 : -0.2, wz - PAD.fork.len - 2, PAD.fork.len, padMul(k, PAD.fork.mul));
    d.pad = 1;
  }
  // 독침 앞(길 전체) · 무리 앞(반쪽)
  for (const ch of lv.chunks) {
    if (ch.kind === 'spit' && k >= PAD.spit.from) { if (rand(g) < tp('pad', PAD.spit.p) && kn('pad')) addPad(lv, -ROAD - 1, ROAD + 1, ch.z + 14, PAD.spit.len, padMul(k, PAD.spit.mul)); }
    else if (ch.kind === 'wave' && k >= PAD.wave.from && rand(g) < tp('pad', PAD.wave.p)) { const sd = rand(g) < 0.5 ? -1 : 1; if (kn('pad')) addPad(lv, sd < 0 ? -ROAD - 1 : 0, sd < 0 ? 0 : ROAD + 1, ch.z + 6, PAD.wave.len, padMul(k, PAD.wave.mul)); }
  }
  // 64절 게이트 앞 가속: 보통 세 칸 게이트 줄(특별 구간 · 마지막 줄 · 다른 발판과 겹치는 줄 빼고) 하나 — 굴림은 따로(gp — 위 굴림 순서 그대로)
  if (k >= PAD.gate.from && kn('pad')) {
    const gp = { rs: hash(VERSION, 'padGate', seed >>> 0, k) };
    if (rand(gp) < tp('pad', PAD.gate.p)) {
      const lastZ = lv.rows.reduce((m, r) => Math.max(m, r.z), -Infinity), G = PAD.gate;
      const rows = lv.rows.filter((r) => r.src === 'gate' && (r.cells.length === 3 || TEACH === 'pad') && r.z < lastZ && !inSpecial(r.z) && !inSpecial(r.z - G.before)
        && !(lv.pads || []).some((pd) => pd.z < r.z + 2 && pd.z + pd.len > r.z - G.before - 2));
      if (rows.length) { const r = rows[Math.floor(rand(gp) * rows.length)]; addPad(lv, -ROAD - 1, ROAD + 1, r.z - G.before, G.len, padMul(k, G.mul)); }
    }
  }
  // 새 적 — 자폭(질주 몸) · 도약
  const B = FOE2.bomb, Lp = FOE2.leap, T = FOE2.thief;
  if (k >= B.from) {
    for (const ch of lv.chunks) {
      if (ch.kind === 'fork' || ch.kind === 'maze' || ch.kind === 'luck' || ch.kind === 'rush' || ch.kind === 'gaunt') continue;
      const pool = lv.foes.filter((f) => f.kind === 'grunt' && !f.elite && !f.flank && !f.fork && !f.maze && !f.guard && f.z >= ch.z && f.z < ch.z + ch.len && !inSpecial(f.z)).sort((a, b) => a.z - b.z || a.id - b.id);
      if (pool.length < 5) continue;
      for (let i = k >= B.two ? 2 : 1; i > 0 && pool.length > 3; i--) {
        const f = pool.splice(Math.floor(rand(g) * pool.length), 1)[0];
        if (!kn('bomb')) continue;   // 72절: 안 배웠으면 굴리기만
        Object.assign(f, { kind: 'runner', r: FOE_BASE.runner.r, spd: B.spd, home: B.home, homeDist: FOE_BASE.runner.homeDist, elite: 'bomb' });
        f.hp = f.max = Math.max(1, Math.round(f.hp * B.hp));
      }
      if (k >= Lp.from) for (let i = k >= Lp.three ? 3 : Lp.n; i > 0 && pool.length > 3; i--) {
        const f = pool.splice(Math.floor(rand(g) * pool.length), 1)[0];
        if (!kn('leap')) continue;
        f.elite = 'leap';
        f.hp = f.max = Math.max(1, Math.round(f.hp * Lp.hp));
      }
    }
  }
  // 게이트 도둑 — 보통·생각·판돈·잭팟·금색 줄(마지막 줄 빼고)의 가장 좋은 덧셈 칸 앞
  if (k >= T.from) {
    const lastZ = lv.rows.reduce((m, r) => Math.max(m, r.z), -Infinity);
    const rows = lv.rows.filter((r) => r.src === 'gate' && ['plain', 'think', 'stake', 'jack', 'gold'].includes(r.kind) && r.z < lastZ && r.cells.some((c) => c.op === 'add' && c.v > 0) && !inSpecial(r.z));
    for (let i = k >= T.two ? 2 : 1; i > 0 && rows.length; i--) {
      const row = rows.splice(Math.floor(rand(g) * rows.length), 1)[0];
      let ci = -1;
      row.cells.forEach((c, j) => { if (c.op === 'add' && c.v > 0 && (ci < 0 || c.v > row.cells[ci].v)) ci = j; });
      const c = row.cells[ci];
      let ch = lv.chunks[0];
      for (const o of lv.chunks) if (o.z <= row.z) ch = o;
      const hp = Math.max(1, Math.round(dps(ch.ng, 0, lv.fireE || 0) * (ch.thr || 1) * T.hp));
      const th = { id: lv.nextId++, kind: 'grunt', x: (c.x0 + c.x1) / 2, z: row.z - T.ahead, hp, max: hp, alive: true, awake: false, hitT: -9, cd: 0, seed: (rand(g) * 1000) | 0, ...FOE_BASE.grunt, spd: 0, home: 0, homeDist: 0, elite: 'thief', row: row.id, ci, acc: 0 };
      if (kn('thief')) lv.foes.push(th);   // 72절: 안 배웠으면 굴리기만
    }
  }
  trap78(lv, p, seed, inSpecial);   // 78절: 함정 · 적 첫 묶음(따로 굴림)
}

/* 2단계 장애물의 자리·개수(보이는 수치는 roster.js OBSTACLES) [초안].
   door.p: 4구간부터 갈림길 위험한 쪽이 장갑문일 몫(벽 · 좀비 떼 · 장갑문이 셋에 하나꼴).
   shield.n: 무리(spawnWave) 하나에 섞이는 방패 정예 수.
   drum: two = 한 구간에 둘일 몫(아니면 하나), crate = 상자·철창 옆에 둘 몫(아니면 좀비 무리 앞), hp = 체력(그 청크 위협 화력의 이만큼 초 — 작다),
   w = 반폭(m), gap = 상자 바깥 옆으로 띄우는 거리(m — 반경 안), wave·deep = 무리로 치는 덩어리(한 좀비 둘레 옆으로 반경·앞뒤 deep m 안의 좀비 수), chunks = 무리를 찾는 청크 */
const OBST = {
  door: { p: 1 / 3 },
  shield: { n: 1 },
  drum: { two: 0.5, crate: 0.35, hp: 0.2, w: 0.45, gap: 0.9, wave: 4, deep: 6, chunks: ['wave', 'surge', 'spit', 'crate', 'gate'] },
};

/* 폭발 드럼통 놓기(장애물 전용 난수): 좀비 무리의 가장 빽빽한 덩어리 조금 앞(드럼통이 사거리에 들 때 덩어리가 걸어와 둘레에 있다 — 노릴 맛이 있게), 때로 상자·철창의 바깥 옆(반경 안 — 같이 쏘면 상자를 잃는다).
   갈림길 안·코 앞에는 두지 않는다(벽·떼·문 고르기가 이미 있다). 가운데 쪽이 아니라 바깥 옆이라 맞은편 상자(열쇠 대 지원병)는 반경 밖 */
function placeDrums(lv) {
  const og = lv.og, O = OBST.drum;
  const inDiv = (z) => !!lv.divs && lv.divs.some((d) => z >= d.z0 - 6 && z <= d.z1 + 2);
  const chunkAt = (z) => { let c = lv.chunks[0]; for (const ch of lv.chunks) if (ch.z <= z) c = ch; return c; };
  // 청크마다 가장 빽빽한 덩어리(한 좀비 둘레 — 옆으로 반경, 앞뒤로 O.deep m 안): 무리가 양옆으로 갈렸어도 한쪽 덩어리에 둔다
  const r = OBSTACLES.drum.r;
  const waves = [];
  for (const ch of lv.chunks) {
    if (!O.chunks.includes(ch.kind)) continue;
    const fs = lv.foes.filter((f) => f.kind !== 'spit' && !f.fork && !f.flank && f.z >= ch.z && f.z < ch.z + ch.len && !inDiv(f.z));
    let cl = [];
    for (const f of fs) { const c = fs.filter((g) => Math.abs(g.x - f.x) < r && Math.abs(g.z - f.z) < O.deep); if (c.length > cl.length) cl = c; }
    if (cl.length >= O.wave) waves.push(cl);
  }
  const boxes = lv.props.filter((q) => (q.kind === 'crate' || q.kind === 'cage') && !q.fork && !inDiv(q.z));
  const n = chance(og, O.two) ? 2 : 1;
  for (let i = 0; i < n; i++) {
    let x, z;
    if (boxes.length && (!waves.length || chance(og, O.crate))) {
      const c = boxes.splice((rand(og) * boxes.length) | 0, 1)[0];
      const cx = (c.x0 + c.x1) / 2;
      const sd = cx > 0 ? 1 : cx < 0 ? -1 : chance(og, 0.5) ? 1 : -1;
      x = clamp(cx + sd * ((c.x1 - c.x0) / 2 + O.gap), -ROAD + O.w + 0.05, ROAD - O.w - 0.05);
      z = c.z;
    } else if (waves.length) {
      const fs = waves.splice((rand(og) * waves.length) | 0, 1)[0];
      const zs = fs.map((f) => f.z).sort((a, b) => a - b);
      let sx = 0;
      for (const f of fs) sx += f.x;
      x = clamp(sx / fs.length, -3.9, 3.9);
      // 무리 가운데가 걸어와 닿는 자리: 무리는 WAKE m 앞에서 깨어 걷고, 드럼통은 사거리(BULLET_RANGE)에 들 때 처음 맞는다 — 그때 무리 가운데가 드럼통 둘레에 오게
      z = zs[zs.length >> 1] - (FOE_BASE.grunt.spd * (WAKE - BULLET_RANGE)) / (lv.speed + FOE_BASE.grunt.spd);
      if (inDiv(z)) continue;
    } else break;
    const ch = chunkAt(z);
    const hp = Math.max(1, Math.round(O.hp * dps(ch.ng, 0, lv.fireE) * (ch.thr || 1)));
    lv.props.push({ id: lv.nextId++, kind: 'drum', x0: x - O.w, x1: x + O.w, z, hp, max: hp, alive: true, hitT: -9 });
  }
}

/* 처음 보는 장애물 알림 자리: 구간마다 종류별로 가장 앞의 것(장갑문은 그 갈림길의 코 — 고르는 자리). 판에서 종류마다 한 번만 알린다(marksUpdate → 'obstacle') */
function obstacleMarks(lv) {
  const first = {};
  const put = (k, z) => { if (!(first[k] <= z)) first[k] = z; };
  for (const d of lv.divs || []) if (d.kind === 'door') put('door', d.z0);
  for (const q of lv.props) if (q.kind === 'drum') put('drum', q.z);
  for (const f of lv.foes) if (f.elite === 'shield') put('shield', f.z);
  for (const k of OBSTACLE_IDS) if (first[k] != null) lv.marks.push({ t: 'obstacle', kind: k, z: first[k] });
}

/* 장갑문이 이 판의 총알에서 받는 피해 배수: 보통 총알 gun, 관통 효과가 있으면 pierce, 작렬 효과면 레벨만큼(Lv2 = burst, Lv1은 gun과의 사이, Lv3도 burst까지) — 가진 것 중 가장 큰 값.
   봇의 갈림길 판단(divSteer)도 이 값을 본다 */
export function doorMul(s) {
  const D = OBSTACLES.door;
  if (bldOf(s) && relicOn(s, 'ap')) return 1;   // 77절 철갑탄
  const fx = fxOf(s);
  let k = D.gun;
  if (fx && fx.pierce) k = Math.max(k, D.pierce);
  if (fx && fx.burst) k = Math.max(k, D.gun + (D.burst - D.gun) * Math.min(1, fxK(fx.burst)));
  return k;
}

/* 방패 정예가 총알에서 받는 피해 배수(관통 효과가 있으면 방패를 무시한다) */
export const shieldMul = (s) => { const fx = fxOf(s); return (fx && fx.pierce) || (bldOf(s) && relicOn(s, 'ap')) ? 1 : OBSTACLES.shield.gun; };

/* 무한모드 새 판. opt = { seed, start, fire, hero, pet, ammo, unl, ammoOpen, flame, relicsOpen, relics }
   해금(단계 해금 기획서 1절 — store.endlessUnlocks가 센다): unl = 선형 단계(1 카드, 2 탄 효과·시너지·장애물, 3 유물 — CARD.stageMax까지),
   ammoOpen = 별로 열린 탄종, flame = 화염병(4단계, 2회차 엔딩 — 따로 가는 줄), relicsOpen = 열린 유물 id(3단계의 넷 + 5단계로 하나씩).
   상태 s.endless에는 그 단계가 열려 뜻이 있을 때만 싣는다 — 없는 값은 필드도 없게(앞 단계를 연 판의 지문 PLAIN_FP·STAGE1_FP… 그대로).
   relics(시험·측정용 — 화면은 주지 않는다): 처음부터 가진 유물(열린 것 중, RELIC.max까지). 판에서는 대왕 보스 뒤에만 얻는다 */
/* 개편 판의 구간 k 위협 덧배수: 앞 구간 경사(BUILD.ramp — 64절) × from구간 뒤로 구간마다 ×step.
   경사는 화력 단계(fire — 강화 + 최종 화력)에 따라: rampFire.lo 이하는 경사 몫의 min, hi부터 전부(강화 10은 예전에도 2·3구간에서 죽었다 — 62.0). fire를 안 주면 전부 */
const bldRamp = (k, fire) => {
  const r = BUILD.ramp || [1], i = Math.max(1, Math.floor(k)) - 1, v = r[Math.min(r.length - 1, i)], F = BUILD.rampFire;
  const w = fire == null || !F ? 1 : clamp(F.min + ((1 - F.min) * ((fire || 0) - F.lo)) / (F.hi - F.lo), F.min, 1);
  return 1 + (v - 1) * w;
};

const bldThreat = (k, fire) => bldRamp(k, fire) * Math.pow(BUILD.thr.step, Math.max(0, k - BUILD.thr.from)) * Math.pow(BUILD.thr.late || 1, Math.max(0, k - (BUILD.thr.lateFrom || 1e9)));

// 82절: lateFrom구간 뒤로 구간마다 ×late 더(25분쯤엔 누구든 끝난다 — 70.6)
/* 개편 판의 앞 구간은 위협을 '실제 강화(fire)'의 화력으로 만든다(기준은 ENDLESS.fire) — 강화가 높아도 처음 보스·좀비가 같은 시간을 버틴다(가만히 서 있는 분대가 첫 보스를 넘지 못한다).
   BUILD.early구간에 걸쳐 기준으로 돌아간다(1구간 전부 → early구간에 0) — 그 뒤로는 강화가 높은 만큼 더 멀리 간다 */
const bldFe = (k, fire) => BUILD.fireRef + Math.max(0, (fire | 0) - BUILD.fireRef) * BUILD.earlyK * clamp(1 - (Math.max(1, k) - 1) / BUILD.early, 0, 1);

// 71절: 기준 BUILD.fireRef(20)
const newBld = () => ({ sets: {}, crit: 0, gun: 0, chg: 0, dur: 0, shield: 0, armor: 0, shieldLeft: 0, spec: {}, down: [], rr: BUILD.reroll, rrn: 0, pi: 0, more: 0, curse: 0, rel: 0, pre: 0 });

// pre: 이 보스 뒤 카드 앞에 고른 장 수(유물·총 바꾸기)
export function newEndless(opt = {}) {
  const seed = (opt.seed >>> 0) || 1;
  const unl = Math.max(0, Math.min(CARD.stageMax, Math.floor(Number(opt.unl) || 0)));
  const flame = unl >= 1 && opt.flame === true;   // 화염병 줄(4단계): 첫 구간의 철창·금색 칸부터 화염병이 나온다
  const learn = opt.build === 2 && unl >= 1 ? learnList(opt.learn) : null;   // 72절(B1): 개편 판만 — 2회차에서 배운 것만(null = 다)
  const seg = buildSegment(seed, 1, opt.start ?? START_N, 0, 0, opt.build === 2 && unl >= 1 ? { ...(flame ? FLAME_ON : {}), fe: bldFe(1, opt.fire), bk: true, ...(learn ? { learn } : {}) } : flame ? FLAME_ON : null);
  const s = newGame(seg, opt);
  s.endless = { seed, seg: 1, bosses: 0, bank: 0, wait: 0, z0: 0 };
  // 보스 뒤 3택 1(opt.unl ≥ 1): 연 단계·별로 열린 탄종·고른 카드·지금 떠 있는 카드. 안 연 판에는 필드가 없다(해시 그대로)
  if (unl >= 1) {
    s.endless.unl = unl;
    s.endless.ammo = (Array.isArray(opt.ammoOpen) ? opt.ammoOpen : []).filter((a, i, l) => AMMO[a] && l.indexOf(a) === i);
    if (Array.isArray(opt.ammoStar)) s.endless.ammoStar = opt.ammoStar.filter((a, i, l) => AMMO[a] && l.indexOf(a) === i);   // 39.7: ★로 연 탄(출격 탄) — 판 안에는 다 나오고, 안 연 탄은 카드 무게 BUILD.fxLocked
    s.endless.picks = [];
    s.endless.offer = null;
    // 2단계(탄 효과·시너지): 효과마다 레벨 { 탄종: Lv }(해시는 AMMO_IDS 순서). 출격 탄종은 한 칸을 Lv2로 차지한다 — 대신 쪽은 s.ammo 그대로
    if (unl >= 2) { s.endless.fx = {}; if (s.ammo) s.endless.fx[s.ammo] = FX_BASE_LV; s.endless.obsSeen = []; }   // obsSeen: 이 판에서 알린 장애물 종류(처음 한 번씩)
    // 3단계(유물): 열린 유물 중 아는 것만 한 번씩(열리는 순서 그대로). 3단계 아래 판에는 필드가 없다
    // relics: 이 판에서 얻은 유물(얻은 순서), spent: 그중 써서 사라진 것(지금은 쓰는 유물이 없다 — 이어하기 호환) — 얻은 수(RELIC.max)에는 그대로 든다
    if (unl >= 3) {
      const e = s.endless;
      e.relicsOpen = relicList(opt.relicsOpen).filter((id) => opt.build === 2 || !RELICS[id].b2);   // 24절 새 유물은 개편 판에만(앞 단계 판의 상태·지문 그대로)
      e.relics = relicList(opt.relics).filter((id) => e.relicsOpen.includes(id)).slice(0, opt.build === 2 ? BUILD.relicMax : RELIC.max);
      e.spent = [];
    }
    // 따로 가는 줄(4단계 화염병 — 2회차 엔딩): 카드가 있는 판에만. 병과 뽑기(철창·금색 칸·특수병 카드 — spKindsOf)가 화염병까지 본다. 안 연 판에는 필드가 없다
    if (flame) s.endless.flame = true;
    // 빌드 개편(opt.build === 2 — ENDGAME.md 16절): 안 연 판에는 필드가 없다(앞 단계 지문 그대로)
    if (opt.build === 2) {
      s.endless.bld = newBld();
      if (learn) s.learn = learn;   // 72절: 아는 것(다 알면 필드가 없다 — 지문 그대로)
      const g = GUNS[opt.gun] ? opt.gun : 'rifle';   // 총 종류(21절): 출격 때 고른 총, Lv1 — 판 끝까지 그 총(48절: 총 바꾸기 없앰). gl = 총의 Lv, gp는 옛 필드(늘 '')
      Object.assign(s.endless.bld, { gt: g, gl: { [g]: 1 }, gp: '' });
      // 8-E3 연구소(STORY.md 10.1): 고른 갈래(판 안의 것만 — 넘긴 판에만 필드). 출발 상태를 여기서 바꾸고, 판 안의 셋(card4 · crate · trap · sp2)은 labOn으로 읽는다
      const lab = (Array.isArray(opt.lab) ? opt.lab : []).filter((id, i, l) => LAB_RUN.includes(id) && l.indexOf(id) === i);
      if (lab.length) {
        s.endless.lab = lab;
        const B = s.endless.bld, q = s.squad;
        if (lab.includes('rr')) B.rr += LAB.rr;
        if (lab.includes('rr2')) B.rr += LAB.rr2;
        if (lab.includes('men')) { q.n = Math.round(q.n * (1 + LAB.men)); q.peak = Math.max(q.peak, q.n); }
        if (lab.includes('gun2')) B.gl[g] = lvNext(B.gl[g] || 1);
        if (lab.includes('tier')) q.tier = Math.min(tierMax(s), q.tier + 1);
        if (lab.includes('fx1') && s.ammo && s.endless.fx && s.endless.fx[s.ammo]) s.endless.fx[s.ammo] = lvNext(s.endless.fx[s.ammo]);
      }
      s.endless.n0 = s.squad.n;   // 34절 의무병 전설 '응급 수혈'의 기준(구간을 시작한 병력 — startSegmentB가 고친다)
      // 출격 보급품(27절 — 산 판에만 필드가 생긴다): legend = 남은 전설 보장 수, revive = 남은 부활 수
      const so = opt.supply || {};
      if (so.legend || so.revive) s.endless.sup = { legend: so.legend ? 1 : 0, revive: so.revive ? 1 : 0 };
      // 최종 강화(57.7 — 산 판에만 필드가 생긴다): fire = 판의 화력 단계를 올린다(dps 전부 — 첫 구간 위협은 위에서 opt.fire로 이미 만들었다), def = 게이트 밖 손실 ÷(1 + FIN.def·N)(lose)
      const fo = opt.fin || {}, ff = Math.max(0, Math.min(LV_SANE, Math.floor(Number(fo.fire) || 0))), fd = Math.max(0, Math.min(LV_SANE, Math.floor(Number(fo.def) || 0)));
      if (ff || fd) { s.endless.fin = { fire: ff, def: fd }; if (ff) s.fireLv = finFireLv(s.fireLv, ff); }
      const sd = Math.max(0, Math.min(LV_SANE, Math.floor(Number(opt.sdef) || 0)));   // 71절(66.2): 시작 병력 강화 단계 → 게이트 밖 손실 방호(산 판에만 필드)
      if (sd) s.endless.sdef = sd;
      if (opt.dawn && s.endless.relics) s.endless.dawn = 1;   // 8-E2(STORY.md 8.1): 원정 유물 풀 — 새벽이 온 지역의 유물 먼저(넘긴 판 · 유물 3단계에만 필드)
    }
    if (s.endless.relics && s.endless.relics.length) relicSeg(s);   // 처음부터 가진 유물(시험·측정): 첫 구간에도 구간 규칙(확성기·코일·나침반·조준경)을 건다 — 개편 판인지 안 뒤에(24절: 개편 판은 대신이 없다)
  }
  // 공명(STORY.md 4.5): 덱 동료 가운데 공명 1 이상만 — 없으면 필드가 없다(해시 그대로). 판에 나온 대장 · 지원의 id만 받는다
  const rs = resOf(opt.res, s);
  if (rs) s.res = rs;
  s.refMul = seg.refMul;
  return s;
}

function resOf(o, s) {
  if (!o || typeof o !== 'object') return null;
  const ids = [...(s.hero ? [s.hero.id] : []), ...petsOf(s).map((p) => p.id)];
  const out = {};
  for (const id of ids) { const n = Math.max(0, Math.min(LV_SANE, Math.floor(Number(o[id]) || 0))); if (n) out[id] = n; }
  return Object.keys(out).length ? out : null;
}

const relicList = (l) => (Array.isArray(l) ? l : []).filter((id, i, a) => typeof id === 'string' && RELICS[id] && a.indexOf(id) === i);

/* ---------- 무한모드 보스 뒤 3택 1(단계 해금 기획서 1단계) ----------
   보스가 쓰러지고 연출(ENDLESS.wait)이 끝나면 다음 구간이 시작되기 전에 카드가 뜬다. 고를 때까지 판은 멈춘다(step이 틱을 세지 않는다).
   - 카드는 모두 이미 게임에 있는 효과: 증원(병력 ×CARD.men) · 무기(+1단계) · 특수병(열린 병과 합류 또는 가진 병과 Lv+1, 철창 규칙 그대로) ·
     탄종 바꾸기(별로 열린 탄종 중 지금 것 빼고 하나).
   - 서로 다른 종류 CARD.count장. 어떤 카드(와 어느 병과·탄종)가 나올지는 시드와 구간 번호로 정해진다 — 다시 뽑기 없음, 숨은 난수 없음.
     그 순간 쓸모없는 카드는 나오지 않는다(병력 상한, 무기 3단계, 특수병 자리가 차고 모두 Lv3이거나 호위 병사가 모자람, 바꿀 탄종 없음).
   - 다음 구간은 고르기 전의 병력·무기 단계로 만든 뒤 카드를 적용한다 — 그래야 다음 구간의 게이트·적 숫자가 카드만큼 같이 부풀지 않는다.
   - 떠 있는 카드는 상태(s.endless.offer)에 있어 이어하기로 다시 열어도 같은 카드가 뜬다 */
export const CARD = {
  stageMax: 3,      // 지금 만든 해금 단계(1: 보스 뒤 3택 1 기본 카드, 2: 탄 효과·시너지·장애물, 3: 유물 — 5단계는 유물이 하나씩 더 열릴 뿐 같은 단계)
  count: 3,
  men: 1.3,         // 증원: 병력 × 1.3
  kinds: ['men', 'gun', 'unit', 'ammo'],   // 1단계(탄종 바꾸기 'ammo')
  kinds2: ['men', 'gun', 'unit', 'fx'],    // 2단계부터(탄종 바꾸기 대신 탄 효과 'fx')
};

/* 지금 상태에서 나올 수 있는 카드 종류와 그 대상(특수병 병과·탄종 후보) */
function cardPool(s) {
  const q = s.squad;
  const e = s.endless;
  const units = spKindsOf(s).filter((k) => {
    const m = q.sp.find((o) => o.k === k);
    return m ? (m.lv || 1) < spLvMax(s) : q.sp.length < spMax(s) && q.n >= spEscort(s) * (q.sp.length + 1);
  });
  const ammo = (e.ammo || []).filter((a) => a !== (s.ammo || ''));
  const kinds = CARD.kinds.filter((k) => (k === 'men' ? q.n < nMax(s) : k === 'gun' ? q.tier < tierMax(s) : k === 'unit' ? units.length > 0 : ammo.length > 0));
  return { kinds, units, ammo };
}

/* 카드 고르기: 대왕 보스 뒤(3단계 판)는 유물(relicOffer — 없으면 카드), 2단계를 연 판은 makeOffer2, 1단계 판은 예전 그대로(1단계 지문) */
const makeOffer = (s) => (s.endless.bld ? makeOfferB(s) : relicOffer(s) || (s.endless.fx ? makeOffer2(s) : makeOffer1(s)));

/* 1단계: 시드·구간 번호로 정한 순서에서 앞의 CARD.count장(보이는 순서는 CARD.kinds 순) */
function makeOffer1(s) {
  const e = s.endless;
  const g = { rs: hash(VERSION, 'card', e.seed >>> 0, e.seg) };
  const pool = cardPool(s);
  const order = pool.kinds.slice();
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rand(g) * (i + 1)); const t = order[i]; order[i] = order[j]; order[j] = t; }
  const u = pool.units.length ? pool.units[Math.floor(rand(g) * pool.units.length)] : '';
  const a = pool.ammo.length ? pool.ammo[Math.floor(rand(g) * pool.ammo.length)] : '';
  const pick = order.slice(0, CARD.count).sort((x, y) => CARD.kinds.indexOf(x) - CARD.kinds.indexOf(y));
  return pick.map((k) => (k === 'unit' ? { k, u } : k === 'ammo' ? { k, a } : { k }));
}

/* 카드 한 장이 바꾸는 값(화면이 '병력 142 → 185'처럼 적는다): { k, from, to, u?, a? } */
export function cardInfo(s, c) {
  const q = s.squad;
  if (!c) return null;
  const B = bldOf(s);
  if (B) {
    const o = cardInfoB(s, c, B);
    if (o && (o.k === 'unit' || o.k === 'fx' || o.k === 'gunlv') && o.n >= 2) { o.enhId = o.k === 'unit' ? o.u : o.k === 'fx' ? o.a : o.g; o.enh = o.n === 2 ? 'rare' : 'legend'; }   // 카드 등급 = 강화(roster.ENH — 총도)
    return o;
  }
  return cardInfoOld(s, c, q);
}

function cardInfoB(s, c, B) {
  const q = s.squad;
  {
    // 개편 판: n = 등급(한 번에 오르는 레벨 1·2·3)
    const n = Math.max(1, c.n | 0);
    if (c.k === 'gun') return { k: 'gun', from: q.tier, to: Math.min(tierMax(s), q.tier + n), n };   // 총 ★ — 무기 개조는 ★로 합쳐졌다
    if (c.k === 'curse') return { k: 'curse', mul: BUILD.curse.mul, more: BUILD.curse.more };
    if (c.k === 'gunlv') { const lv = (B.gl && B.gl[c.g]) || 1; return { k: 'gunlv', g: c.g, from: lv, to: awakeOn(s) ? lvNext(lv) : Math.min(BUILD.evo, lvNext(lv)), n }; }   // 총 Lv(21.9)
    if (c.k === 'unit') {
      const m = q.sp.find((o) => o.k === c.u);
      const o = { k: 'unit', u: c.u, from: m ? m.lv || 1 : 0, to: m ? Math.min(spLvMax(s), lvNext(m.lv || 1)) : 1, n };   // 레벨은 늘 +1 — 희귀·전설은 강화(enh)
      const cb = combosBy(s, c.u);
      if (cb.length) o.combos = cb;
      return o;
    }
    if (c.k === 'fx' && fxFull(s, c.a)) {   // 44절: 칸이 찼다 — 바꾼다(버릴 효과는 고를 때 정한다, 기본은 가장 낮은 레벨)
      const fx = fxOf(s), drops = AMMO_IDS2.filter((a) => fx[a]).map((a) => ({ a, lv: fx[a], to: Math.min(bldOf(s) && !awakeOn(s) ? BUILD.evo : Infinity, Math.floor(fx[a] * BUILD.fxSwap.keep) + 1) }));
      const o = { k: 'fx', a: c.a, from: 0, to: drops.length ? Math.min(...drops.map((d) => d.to)) : 1, n, full: true, drops }; const cb = combosBy(s, c.a); if (cb.length) o.combos = cb; return o;
    }
    if (c.k === 'fx') { const lv = fxLv(s, c.a); const o = { k: 'fx', a: c.a, from: lv, to: bldOf(s) && !awakeOn(s) ? Math.min(BUILD.evo, lvNext(lv)) : lvNext(lv), n }; const cb = combosBy(s, c.a); if (cb.length) o.combos = cb; return o; }
  }
  if (c.k === 'relic') return RELICS[c.r] ? { k: 'relic', r: c.r } : null;
  return null;
}

function cardInfoOld(s, c, q) {
  if (c.k === 'men') return { k: 'men', from: q.n, to: Math.min(nMax(s), q.n + cardMen(q.n)) };
  if (c.k === 'gun') return { k: 'gun', from: q.tier, to: Math.min(tierMax(s), q.tier + 1) };
  if (c.k === 'unit') {
    const m = q.sp.find((o) => o.k === c.u);
    const o = { k: 'unit', u: c.u, from: m ? m.lv || 1 : 0, to: m ? Math.min(spLvMax(s), (m.lv || 1) + 1) : 1 };
    const cb = combosBy(s, c.u);   // 2단계 판: 이 특수병으로 켜지는 시너지(화면이 카드에 적는다 — 1단계 판은 늘 빈 목록이라 필드가 없다)
    if (cb.length) o.combos = cb;
    return o;
  }
  if (c.k === 'ammo') return { k: 'ammo', a: c.a, from: s.ammo || '', to: c.a };
  if (c.k === 'fx') { const lv = fxLv(s, c.a); const o = { k: 'fx', a: c.a, from: lv, to: lv + 1 }; const cb = combosBy(s, c.a); if (cb.length) o.combos = cb; return o; }
  if (c.k === 'relic') return RELICS[c.r] ? { k: 'relic', r: c.r } : null;   // 유물 카드(3단계): 글은 roster.js RELICS[r].text()·cost()
  return null;
}

const cardMen = (n) => Math.max(1, Math.round(n * (CARD.men - 1)));

/* ---------- 2단계: 탄 효과·탄종 상자·시너지(단계 해금 기획서 3절 — s.endless.fx가 있는 판에만) ----------
   - 탄 효과는 탄종의 좋은 점만(roster.js fxVal — Lv1·2·3 = 그 탄종 값의 50·100·150%). 출격 탄종은 Lv2로 한 칸을 차지하고 대신 쪽(s.ammo의 피해·사거리)을 그대로 진다.
   - 슬롯 FX_SLOTS칸. 같은 효과를 또 얻으면 레벨 +1(Lv3까지), 슬롯이 차면 가진 효과(Lv3 아래)만 더 얻는다.
   - 시너지(roster.js COMBOS)는 재료가 함께 있으면 켜진다(따로 저장하지 않는다 — 재료가 곧 상태). 켜지는 순간 'combo' 이벤트.
   - 1단계 판의 코드 경로(ammoHit·fire의 탄종 처리·makeOffer1)는 그대로 두고 따로 간다 — 부동소수 순서가 바뀌면 1단계 지문(STAGE1_FP)이 깨진다 */
/* 판 안 순서(기획서 2절 장치 2) — 다 연 사람도 처음 두 보스 뒤에는 기본 카드(증원·무기·특수병 합류/Lv+1·새 탄 효과)만 본다:
   up: 잡은 보스가 이만큼이 된 뒤의 카드부터 탄 효과 레벨 업·시너지를 완성하는 카드(탄종 상자 내용물도 같은 규칙),
   obstacle: 이 구간부터 장애물(기획서 4절), relic: 이 구간(대왕) 보스 뒤부터 유물(5절) — 장애물·유물은 그 단계를 만들 때 이 값을 본다 */
const RUN_ORDER = { up: 3, obstacle: 4, relic: 6 };

const FX_UP_FROM = RUN_ORDER.up;

// 봇이 보는 탄종 상자 하나 = 병력의 이만큼(특수병 한 명쯤)
export const fxOf = (s) => (s && s.endless && s.endless.fx) || null;

/* 빌드 개편(ENDGAME.md 16절)을 연 판의 빌드 상태(없으면 null — 앞 단계 판·캠페인은 예전 그대로):
   gun 무기 개조 레벨 · chg/dur 영웅 카드 · shield/armor 생존 카드 · shieldLeft 이번 구간에 남은 방패 · spec { 병과: 전문화 } · down 쓰러진 특수병 [{ k, lv }]
   rr 남은 다시 뽑기 · rrn 이번 카드에서 다시 뽑은 수 · pi 이번 보스 뒤 몇 번째 카드 · more 더 고를 카드 수 · curse 다음 구간 위협 배수 · rel 유물 카드를 볼 차례 */
export const bldOf = (s) => (s && s.endless && s.endless.bld) || null;

const labOn = (s, id) => !!(s.endless && s.endless.lab && s.endless.lab.includes(id));

const comboIds = (s) => (bldOf(s) ? COMBO_IDS2 : COMBO_IDS);

/* 한 판 유물 수 */
export const relicMax = (s) => (bldOf(s) ? BUILD.relicMax : RELIC.max);

export const fxLv = (s, a) => { const fx = fxOf(s); return fx ? fx[a] | 0 : 0; };

/* 슬롯 수 — 넓은 탄낭(유물)이면 RELICS.pouch.slots */
export const fxSlots = (s) => (relicOn(s, 'pouch') ? (bldOf(s) ? BUILD.pouch : RELICS.pouch.slots) : FX_SLOTS);

const fxCount = (fx) => AMMO_IDS2.reduce((n, a) => n + (fx[a] ? 1 : 0), 0);

/* 이 판의 탄 목록: 개편 판은 일곱(24절 — 전격·부식·치료 더), 캠페인·앞 단계 판은 넷 */
const ammoIds = (s) => (bldOf(s) ? AMMO_IDS2 : AMMO_IDS);

/* 효과 a를 지금 얻을 수 있나: 가진 효과면 늘(레벨 상한 없음), 새 효과면 빈 칸이 있을 때 */
/* 44절(개편 판): 칸이 다 찼어도 새 탄 효과 카드는 나온다 — 고르면 가진 효과 하나와 바꾼다(fxReplace) */
function fxFull(s, a) { const fx = fxOf(s); return !!(fx && bldOf(s) && AMMO[a] && !fx[a] && fxCount(fx) >= fxSlots(s)); }

/* 바꿀 때 버릴 효과: 고른 것(drop)이 가진 효과면 그것, 아니면 가장 낮은 레벨(같으면 탄 순서) */
function fxDropOf(s, drop) {
  const fx = fxOf(s);
  if (drop && fx[drop]) return drop;
  let best = '';
  for (const a of AMMO_IDS2) if (fx[a] && (!best || fx[a] < fx[best])) best = a;
  return best;
}

/* 탄 효과 바꾸기: drop을 버리고 a를 Lv(drop) × keep(내림)으로 — 이어서 카드 몫 +1(fxAdd). 60절부터 keep 0 — 버린 효과가 몇 레벨이든 Lv1부터 */
function fxReplace(s, drop, a) {
  const fx = s.endless.fx, lv0 = fx[drop] | 0;
  const lv = Math.floor(lv0 * BUILD.fxSwap.keep);
  delete fx[drop];
  fx[a] = Math.min(bldOf(s) && !awakeOn(s) ? BUILD.evo - 1 : Infinity, lv);
  emit(s, { t: 'fxSwap', from: drop, fromLv: lv0, a, x: s.squad.x, z: s.squad.z });
}

/* 52절(바꿀 탄 효과 고르기 화면): drop을 버리고 a를 Lv to로 들이면 꺼지는 시너지 · 켜지는 시너지 { off, on }.
   탄 효과 표를 잠깐 바꿔 셌다가 그대로(키 순서까지) 되돌린다 — 상태 · 지문은 그대로 */
export function swapCombos(s, drop, a, to = 1) {
  const fx = fxOf(s);
  if (!fx || !fx[drop] || fx[a]) return { off: [], on: [] };
  const was = combosOn(s), keep = { ...fx };
  delete fx[drop];
  fx[a] = Math.max(1, to | 0);
  const now = combosOn(s);
  for (const k of Object.keys(fx)) delete fx[k];
  Object.assign(fx, keep);
  return { off: was.filter((id) => !now.includes(id)), on: now.filter((id) => !was.includes(id)) };
}

export function fxCan(s, a) {
  const fx = fxOf(s);
  if (!fx || !AMMO[a]) return false;
  return fx[a] ? (!bldOf(s) || awakeOn(s) || fx[a] < BUILD.evo) : fxCount(fx) < fxSlots(s);   // 개편 판은 각성이 열리기 전 Lv5(진화)가 상한
}

/* 시너지 재료: 탄종 id = 그 탄 효과(출격 탄종이든 카드든), 병과 = 그 특수병(레벨 상관없이), 영웅 id = 출격 영웅 */
function hasPart(s, id) {
  if (AMMO[id]) return fxLv(s, id) > 0;
  if (SP[id]) return s.squad.sp.some((m) => m.k === id);
  return !!(s.hero && s.hero.id === id);
}

export const comboOn = (s, id) => !!fxOf(s) && (bldOf(s) ? COMBO_IDS2.includes(id) : !COMBOS[id].g2) && (COMBOS[id].need.every((x) => hasPart(s, x)) || comboHalf(s, id));

// 개편 판은 짝 넷 + 영웅 짝, 앞 단계 판은 여섯
export const combosOn = (s) => (fxOf(s) ? comboIds(s).filter((id) => comboOn(s, id)) : []);

export const COMBO_HALF = ['rapidRocket', 'burstFlame', 'rapidMungchi', 'cureMedic'];

function comboHalf(s, id) { return false && !!bldOf(s) && relicOn(s, 'resonator') && COMBO_HALF.includes(id) && COMBOS[id].need.filter((x) => !hasPart(s, x)).length === 1; }

/* 일시정지 '시너지' 칸(ENDGAME.md 23.7): 이 판의 짝마다 가진 재료·모자란 재료 */
export function comboParts(s, id) { const need = COMBOS[id].need; return { have: need.filter((x) => hasPart(s, x)), miss: need.filter((x) => !hasPart(s, x)) }; }

export const comboList = (s) => comboIds(s);

/* 재료 id를 얻으면 새로 켜지는 시너지들(이미 가졌으면 없다) */
function combosBy(s, id) {
  if (!fxOf(s) || hasPart(s, id)) return [];
  return comboIds(s).filter((c) => COMBOS[c].need.includes(id) && COMBOS[c].need.every((x) => x === id || hasPart(s, x)));
}

const comboEmit = (s, ids, x, z) => { for (const id of ids) emit(s, { t: 'combo', id, x: x ?? s.squad.x, z: z ?? s.squad.z }); };

/* 탄 효과 a를 얻는다(레벨 +1) — 부르는 쪽이 fxCan을 확인한다 */
function fxAdd(s, a, via, x, z) {
  const fx = s.endless.fx;
  const on = combosBy(s, a);
  fx[a] = bldOf(s) ? lvNext(fx[a] | 0) : (fx[a] | 0) + 1;   // 75절: 개편 판은 레벨 접기
  emit(s, { t: 'fxUp', a, lv: fx[a], via, x: x ?? s.squad.x, z: z ?? s.squad.z });
  comboEmit(s, on, x, z);
}

function shuffle(g, a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand(g) * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}

/* 2단계의 카드 후보: 증원·무기·특수병(1단계 그대로) + 탄 효과(별로 열린 탄종과 출격 탄종 중 지금 얻을 수 있는 것).
   up(3구간 보스 뒤)이 아니면 효과는 새것만, 새 시너지를 켜는 특수병·효과는 뺀다 */
function cardPool2(s) {
  const q = s.squad;
  const e = s.endless;
  const up = e.bosses >= FX_UP_FROM;
  const calm = (id) => up || !combosBy(s, id).length;
  const units = spKindsOf(s).filter((k) => {
    const m = q.sp.find((o) => o.k === k);
    return (m ? (m.lv || 1) < spLvMax(s) : q.sp.length < spMax(s) && q.n >= spEscort(s) * (q.sp.length + 1)) && calm(k);
  });
  const fx = ammoIds(s).filter((a) => ((e.ammo || []).includes(a) || s.ammo === a) && fxCan(s, a) && (up || !e.fx[a]) && calm(a));
  // 넓은 탄낭(유물)의 대신 쪽: 증원 카드가 나오지 않는다
  const kinds = CARD.kinds2.filter((k) => (k === 'men' ? q.n < nMax(s) && !relicOn(s, 'pouch') : k === 'gun' ? q.tier < tierMax(s) : k === 'unit' ? units.length > 0 : fx.length > 0));
  return { kinds, units, fx, up };
}

/* 2단계 카드: 범주(증원·무기·특수병·탄 효과) 중 서로 다른 것을 시드 순서로 CARD.count개(1단계와 범주 분포가 같다), 범주가 모자라면 다른 탄 효과로 채운다.
   3구간 보스 뒤에는 특수병·탄 효과의 대상을 고를 때 시너지를 켜는 것을 먼저 고르고 카드에 syn 표시(화면: 금빛 테두리) */
function makeOffer2(s) {
  const e = s.endless;
  const g = { rs: hash(VERSION, 'card', e.seed >>> 0, e.seg) };
  const pool = cardPool2(s);
  const count = cardCount(s);   // 수집가의 가방(유물)이면 2장
  const kinds = shuffle(g, pool.kinds.slice()).slice(0, count);
  const syn = (id) => pool.up && combosBy(s, id).length > 0;
  const rank = (list) => { const l = shuffle(g, list.slice()); return [...l.filter(syn), ...l.filter((x) => !syn(x))]; };
  const units = rank(pool.units);
  const fxs = kinds.includes('fx') ? rank(pool.fx).slice(0, Math.min(pool.fx.length, 1 + count - kinds.length)) : [];
  const mark = (c, id) => (syn(id) ? { ...c, syn: true } : c);
  const out = [];
  for (const k of CARD.kinds2) {
    if (!kinds.includes(k)) continue;
    if (k === 'unit') out.push(mark({ k, u: units[0] }, units[0]));
    else if (k === 'fx') for (const a of AMMO_IDS) { if (fxs.includes(a)) out.push(mark({ k, a }, a)); }
    else out.push({ k });
  }
  return out;
}

/* 탄종 상자: 무기 단계가 이미 3이면 이번 구간의 무기 강화 상자(갈림길 보상 상자·열쇠 상자 포함)가 탄종 상자로 — 내용물(탄 효과 하나)은
   지금 시드로 정해 상자에 싣는다(reward.a — 화면이 상자 위에 아이콘으로 띄운다, 부수기 전에 고른다). 후보는 카드와 같다(열린 탄종·슬롯·판 안 순서).
   얻을 수 있는 효과가 없으면 그대로 무기 상자(3단계라 병사로). 고른 카드가 들은 뒤(구간이 시작되는 순간)의 상태로 정한다 */
function fxCrates(s) {
  const e = s.endless;
  if (!e.fx || s.squad.tier < tierMax(s)) return;   // 과부하 코일(유물)이면 4단계가 된 뒤부터
  const pool = cardPool2(s).fx;
  if (!pool.length) return;
  const g = { rs: hash(VERSION, 'fxcrate', e.seed >>> 0, e.seg) };
  for (const p of s.props) if (p.kind === 'crate' && p.reward && p.reward.type === 'gun') p.reward = { type: 'fx', a: pool[Math.floor(rand(g) * pool.length)] };
}

/* 78절: 함정 · 적 첫 묶음 배치(개편 판 지형 — terrain46 끝, 따로 굴림 'trap78'). 무리 청크 · 아무 청크 앞(특별 구간은 비킨다) */
function trap78(lv, p, seed, inSpecial) {
  const g = { rs: hash(VERSION, 'trap78', seed >>> 0, p.seg) }, k = p.seg, T = TRAP3;
  const free = lv.chunks.filter((c) => c.kind !== 'rest' && !inSpecial(c.z + 20) && c.z > 20);
  const pick = (id) => { const f = TEACH && TEACH === id && free.length > 2 ? free.slice(0, -2) : free; return f.length ? f[Math.floor(rand(g) * f.length)] : null; };   // 72절: 가르치는 것은 보스 앞 두 청크 밖에
  const lane = () => laneC(Math.floor(rand(g) * 3));   // 84절: 칸 가운데(예전엔 칸 경계 ±1.67 · 0에 놓였다)
  if (k >= T.roll.from) for (let i = k >= T.roll.two ? 2 : 1; i > 0; i--) {   // 굴러오는 드럼통
    if (rand(g) >= tp('roll', T.roll.p)) continue;
    const c = pick('roll'); if (!c) break;
    const x = lane();
    if (kn('roll')) lv.props.push({ id: lv.nextId++, kind: 'drum', x0: x - 0.45, x1: x + 0.45, z: c.z + 30, hp: 5, max: 5, alive: true, hitT: -9, roll: T.roll.v });   // 72절: 안 배운 것은 굴리기만(아래도)
  }
  if (k >= T.cart.from) for (const c of lv.chunks) {   // 수레 좀비: 무리의 졸개 하나
    if (c.kind !== 'wave' || rand(g) >= tp('cart', T.cart.p)) continue;
    const f = lv.foes.find((o) => o.kind === 'grunt' && !o.elite && o.z >= c.z && o.z < c.z + (c.len || 46));
    if (f && kn('cart')) f.elite = 'cart';
  }
  if (k >= T.fire.from) for (let i = 0; i < T.fire.n; i++) {   // 길의 불
    const c = pick('fire'); if (!c) break;
    const half = rand(g) < 0.5, side = rand(g) < 0.5 ? -1 : 1;
    const x = half ? side * ROAD / 2 : 0, w = half ? ROAD : T.fire.w, fz = c.z + 12 + rand(g) * 10;
    if (kn('fire')) (lv.fires || (lv.fires = [])).push({ x, z: fz, w, len: T.fire.len });
  }
  if (k >= T.rock.from && rand(g) < tp('rock', T.rock.p)) {   // 낙석: 한 줄에 엇갈려
    const c = pick('rock');
    if (c) { const z0 = c.z + 16; for (let i = 0; i < T.rock.n; i++) { const x = laneC((i + Math.floor(rand(g) * 3)) % 3); if (kn('rock')) (lv.rocks || (lv.rocks = [])).push({ x, z: z0 + 4 * i }); } }
  }
  // 81절: 무리의 졸개를 바꾸는 적(치유 · 불 · 얼음), 길 끝의 대포 좀비, 지뢰 줄, 옆바람 판, 22구간부터 겹침
  for (const c of lv.chunks) {
    if (c.kind !== 'wave') continue;
    const fs = lv.foes.filter((o) => !o.elite && o.z >= c.z && o.z < c.z + (c.len || 46));
    if (k >= T.heal.from && kn('heal')) { const f = fs.filter((o) => o.kind === 'grunt').sort((a, b) => b.z - a.z)[0]; if (f) f.elite = 'healer'; }
    if (k >= T.firez.from && rand(g) < tp('firez', T.firez.p) && kn('firez')) { const f = fs.find((o) => o.kind === 'grunt' && !o.elite); if (f) f.elite = 'firez'; }
    if (k >= T.ice.from && kn('ice')) { const f = fs.find((o) => o.kind === 'brute' && !o.elite) || (TEACH === 'ice' ? fs.find((o) => o.kind === 'grunt' && !o.elite) : null); if (f) f.elite = 'ice'; }   // 72절: 가르치는 레벨은 거구가 없으면 졸개를
  }
  if (k >= T.cannon.from) for (let i = 0; i < T.cannon.n; i++) {
    const c = pick('cannon'); if (!c) break;
    const hp = Math.max(1, Math.round(dps(c.ng || 100, 0, lv.fireE || 0) * (c.thr || 1) * 0.6));
    const cn = { id: lv.nextId++, kind: 'spit', x: laneC(Math.floor(rand(g) * 3)), z: c.z + 30, hp, max: hp, alive: true, awake: false, hitT: -9, cd: 1 + rand(g), seed: (rand(g) * 1000) | 0, ...FOE_BASE.spit, elite: 'cannon' };
    if (kn('cannon')) lv.foes.push(cn);
  }
  if (k >= T.mine.from && rand(g) < tp('mine', T.mine.p)) {   // 지뢰 줄: 길을 가로지르는 줄, 빈틈 하나
    const c = pick('mine');
    if (c) { const z = c.z + 20, gx = U(g, -ROAD + T.mine.gap / 2 + 0.2, ROAD - T.mine.gap / 2 - 0.2); if (kn('mine')) for (let x = -ROAD + 0.4; x <= ROAD - 0.4; x += T.mine.step) if (Math.abs(x - gx) > T.mine.gap / 2) (lv.mines || (lv.mines = [])).push({ x, z }); }
  }
  if (k >= T.wind.from && rand(g) < tp('wind', T.wind.p)) {   // 옆바람 판: 길 전체를 옆으로 민다
    const c = pick('wind');
    if (c) { const v = (rand(g) < 0.5 ? -1 : 1) * T.wind.v; if (kn('wind')) (lv.winds || (lv.winds = [])).push({ z: c.z + 10, len: T.wind.len, v }); }
  }
  for (const c of lv.chunks) {   // 83절 땅굴 좀비: 무리의 졸개 하나가 땅속으로(곧게 기어 온다)
    if (k < T.mole.from || c.kind !== 'wave' || rand(g) >= tp('mole', T.mole.p)) continue;
    const f = lv.foes.find((o) => !o.elite && o.kind === 'grunt' && o.z >= c.z && o.z < c.z + (c.len || 46));
    if (f && kn('mole')) f.elite = 'mole';
  }
  if (k >= T.shutter.from && rand(g) < tp('shutter', T.shutter.p)) {   // 83절 셔터: 한 칸을 막은 장갑문이 per초마다 open초 열린다
    const c = pick('shutter');
    if (c) {
      const li = Math.floor(rand(g) * 3), x0 = [-ROAD, LANE_X[0], LANE_X[1]][li] ?? -ROAD, x1 = [LANE_X[0], LANE_X[1], ROAD][li] ?? ROAD;
      const h = Math.max(1, Math.round(dps(c.ng || 100, 0, lv.fireE || 0) * ((BULLET_RANGE - 2) / p.speed) * T.shutter.hp * OBSTACLES.door.hp));
      const sh = { id: lv.nextId++, kind: 'door', x0: x0 + 0.15, x1: x1 - 0.15, z: c.z + 26, hp: h, max: h, alive: true, hitT: -9, shut: Math.round(rand(g) * 100) / 100 };
      if (kn('shutter')) lv.props.push(sh);
    }
  }
  if (k >= T.overlap.from && kn('overlap')) {   // 겹침(67.2 ④ · 84절): 구간마다 하나 — 서로 맞물리게 놓는다(72절: 맨 끝 굴림이라 안 배웠으면 통째로 건너뛴다)
    const c = pick('overlap'), kind = T.overlap.kinds[Math.floor(rand(g) * T.overlap.kinds.length)];
    const th = kind === 'rockThief' ? lv.foes.find((f) => f.elite === 'thief' && !inSpecial(f.z)) : null;
    if (th) (lv.rocks || (lv.rocks = [])).push({ x: th.x, z: th.z, thief: th.id });   // 86절: 낙석 + 도둑 — 도둑이 지키는 좋은 칸 앞에 돌(다가가면 떨어진다): 좋은 칸을 가지려면 돌을 맞고, 비키면 칸을 놓친다. 돌은 도둑도 깔아 뭉갠다
    else if (c) {
      const li = Math.floor(rand(g) * 3), x = laneC(li);
      if (kind === 'fireDrum') {   // 길의 불 + 굴러오는 드럼통(불에 닿으면 터진다)
        (lv.fires || (lv.fires = [])).push({ x, z: c.z + 14, w: T.fire.w, len: T.fire.len });
        lv.props.push({ id: lv.nextId++, kind: 'drum', x0: x - 0.45, x1: x + 0.45, z: c.z + 34, hp: 5, max: 5, alive: true, hitT: -9, roll: T.roll.v });
      } else if (kind === 'mineHorde') {   // 지뢰 줄 + 무리(무리가 먼저 밟는다)
        const z = c.z + 20, gx = U(g, -ROAD + T.mine.gap / 2 + 0.2, ROAD - T.mine.gap / 2 - 0.2);
        for (let xx = -ROAD + 0.4; xx <= ROAD - 0.4; xx += T.mine.step) if (Math.abs(xx - gx) > T.mine.gap / 2) (lv.mines || (lv.mines = [])).push({ x: xx, z });
        const hp = Math.max(1, Math.round(dps(c.ng || 100, 0, lv.fireE || 0) * 0.15));
        for (let i = 0; i < T.overlap.horde; i++) addFoe(lv, g, 'grunt', -ROAD + 0.8 + (i * (2 * ROAD - 1.6)) / (T.overlap.horde - 1), z + 5 + rand(g) * 2, hp);
      } else if (kind === 'windSaw') {   // 옆바람 판 + 미는 쪽 칸의 톱날(좀비가 밀려 들어간다 — 분대도 버텨야)
        const d = li === 1 ? (rand(g) < 0.5 ? -1 : 1) : li === 0 ? -1 : 1, ol = d < 0 ? 0 : 2, xa = laneC(ol) - ROAD / 3 + 0.6, xb = laneC(ol) + ROAD / 3 - 0.6;
        (lv.winds || (lv.winds = [])).push({ z: c.z + 10, len: T.wind.len, v: d * T.wind.v });
        (lv.saws || (lv.saws = [])).push({ id: lv.nextId++, z: c.z + 20, x: U(g, xa, xb), xa, xb, spd: 3.5 + 1.5 * p.k, dir: rand(g) < 0.5 ? 1 : -1, w: 1.1 });
      } else {   // shutterCart: 셔터 + 바로 앞 수레 좀비(그 자리에서 터뜨리면 셔터도 부서진다)
        const h = Math.max(1, Math.round(dps(c.ng || 100, 0, lv.fireE || 0) * ((BULLET_RANGE - 2) / p.speed) * T.shutter.hp * OBSTACLES.door.hp));
        lv.props.push({ id: lv.nextId++, kind: 'door', x0: x - ROAD / 3 + 0.15, x1: x + ROAD / 3 - 0.15, z: c.z + 26, hp: h, max: h, alive: true, hitT: -9, shut: Math.round(rand(g) * 100) / 100 });
        addFoe(lv, g, 'grunt', x, c.z + 24, Math.max(1, Math.round(dps(c.ng || 100, 0, lv.fireE || 0) * 0.1)), { elite: 'cart' });
      }
    }
    if (TEACH === 'overlap' && (th || c)) lv.teachZ = th ? th.z : c.z + 10;   // 72절: 가르치는 겹침의 자리(안내 — learnZ. 레벨에만 있고 판 상태로는 안 간다)
  }
}

/* 개편 판의 무기 · 탄 효과 상자(ENDGAME.md 69.2 · 71절): 받을 것을 '지금 상태'로 정한다 — ★ 상한 아래면 ★ +1, 위면 탄 효과(카드와 같은 모음 —
   그 상자에 정해 둔 것이 오를 수 있으면 그것), 없으면 가진 탄 효과 중 가장 낮은 것, 그다음 총 Lv +1, 모두 끝이면 코인(그 구간 보스 코인의 CRATE_COIN).
   병력으로 바뀌는 일이 없다. crateSync가 구간 시작 · 상자를 연 뒤마다 상자의 reward를 이것으로 맞춰 두어 그림 · 봇이 보는 것이 받는 것이다 */
const CRATE_COIN = 0.25;

function crateNow(s, p) {
  const q = s.squad, e = s.endless, r = p.reward || {};
  const mul = r.mul ? { mul: r.mul } : null;
  if (q.tier < tierMax(s)) return { type: 'gun', ...mul };
  if (e.fx) {
    if (r.type === 'fx' && fxCan(s, r.a)) return r;
    const pool = cardPool2(s).fx;
    if (pool.length) return { type: 'fx', a: pool[hash(VERSION, 'fxcrate', e.seed >>> 0, e.seg, p.id) % pool.length], ...mul };
    let lo = null;
    for (const a of ammoIds(s)) if (e.fx[a] && fxCan(s, a) && (!lo || fxLv(s, a) < fxLv(s, lo))) lo = a;
    if (lo) return { type: 'fx', a: lo, ...mul };
  }
  if (gunLvCan(s)) return { type: 'gunlv', ...mul };
  return { type: 'coin', v: Math.max(1, Math.round(segCoins(e.seg) * CRATE_COIN)) };
}

function crateSync(s) {
  if (!bldOf(s)) return;
  for (const p of s.props) if (p.alive && p.kind === 'crate' && p.reward && (p.reward.type === 'gun' || p.reward.type === 'fx' || p.reward.type === 'gunlv' || p.reward.cr)) {
    const r = crateNow(s, p);
    p.reward = r.type === 'coin' ? { ...r, cr: 1 } : r;   // cr: 무기 · 탄 효과 상자였던 코인 상자(다시 오를 것이 생기면 되돌린다)
  }
}

/* ---------- 3단계·5단계: 유물(단계 해금 기획서 5절 — s.endless.relics가 있는 판(unl ≥ 3)에만) ----------
   - 대왕 구간(segInfo tag 'super' — 6·12·18…, RUN_ORDER.relic부터) 보스 뒤에 카드 대신 유물 카드 RELIC.show장 중 1장: 열린 유물 중 이 판에 아직 없는 것을
     시드·구간 번호로 정한 순서에서 앞의 것(보이는 순서는 RELIC_IDS 순). 남은 게 모자라면 그만큼, 없거나 이미 RELIC.max개면 보통 카드.
     그 판에서 좋은 점이 들 수 없는 유물(relicFits — 대신 쪽만 남는다)은 내지 않는다.
   - 유물은 수치가 아니라 규칙을 바꾼다(roster.js RELICS — 보이는 수치·글). 규칙은 relicOn(s, id)를 보는 곳들:
     나침반 relicSeg·forkPeek·openCrate, 주사위 relicAdd·보스 처치(다시 뽑기 횟수), 확성기 relicSeg, 코일 tierMax·relicSeg, 넷째 자리 spMax·spEscort,
     서약 spBack, 방패막 wardBlock(sawsUpdate·spitsUpdate), 가방 cardCount·eggP(화면), 탄낭 fxSlots·cardPool2.
   - 구간을 바꾸는 유물(확성기·코일·나침반)은 구간이 시작될 때 한 번 건다(relicSeg — 고른 카드·유물이 든 뒤, 탄종 상자를 정한 뒤).
     바뀐 숫자는 상태(덧셈 칸 step, 상자 reward)에 실려 이어하기로 다시 걸리지 않는다 */
export const RELIC = { max: 3, show: 3 };

export const relicsOf = (s) => (s && s.endless && s.endless.relics) || null;

/* 유물 id가 이 판에 켜져 있나(얻었고 아직 쓰지 않았다) */
export function relicOn(s, id) {
  const e = s && s.endless;
  return !!(e && e.relics && e.relics.includes(id) && !(e.spent && e.spent.includes(id)));
}

/* 적 변이(roster.MUTATIONS): 이 판에 쌓인 변이의 단계(0이면 없음). s.endless.mut = 나온 순서의 id 배열(같은 id가 또 나오면 2단계) */
export const mutLv = (s, id) => {
  const m = s && s.endless && s.endless.mut;
  if (!m) return 0;
  let n = 0;
  for (const x of m) if (x === id) n++;
  if (n && id === 'fog' && mutWard(s)) n--;   // 55절: 의무병 Lv5 '방역' — 한 단계 낮게(1단계는 안 받는다). 58절: 독(독안개)에만 — 장갑·떼거리·질주·분노·두꺼운 벽은 그대로
  return Math.min(MUT_MAX_LV, n);
};

/* 55절: 의무병 Lv5 진화 '방역'(개편 판) — 분대에 Lv5 이상 의무병이 있는 동안. 58절: 독에만 — 독안개를 한 단계 낮게, 오염 웅덩이에 잃는 병사 ×SP_EVO.medic.pool */
export const mutWard = (s) => !!(s && s.endless && s.endless.bld && s.squad && s.squad.sp.some((m) => m.k === 'medic' && (m.lv || 1) >= BUILD.evo));

/* 변이가 쌓인 단계(방역과 상관없이 — 화면이 '방역으로 한 단계 낮게'를 보여 줄 때) */
export const mutRaw = (s, id) => { const m = s && s.endless && s.endless.mut; let n = 0; if (m) for (const x of m) if (x === id) n++; return Math.min(MUT_MAX_LV, n); };

/* 대왕을 잡았다: 다음 바퀴의 변이를 시드·구간으로 정한다(직전과 같은 것은 빼고) — 'mutation' { id, lv(쌓인 단계), eff(받는 단계 — 방역) } */
function mutRoll(s) {
  const e = s.endless;
  if (!e.mut) e.mut = [];
  const last = e.mut[e.mut.length - 1];
  const left = MUT_IDS.filter((id) => id !== last && (!MUT_NEED[id] || knS(s, MUT_NEED[id])));   // 72절: 쓰는 것을 배운 변이만
  const g = { rs: hash(VERSION, 'mut', e.seed >>> 0, e.seg) };
  const id = left[Math.floor(rand(g) * left.length)];
  e.mut.push(id);
  if (s.stats) (s.stats.mutAt || (s.stats.mutAt = [])).push([e.seg + 1, id]);
  emit(s, { t: 'mutation', id, lv: mutRaw(s, id), eff: mutLv(s, id), seg: e.seg + 1 });   // eff: 의무병 '방역'으로 낮춘 단계(55절 — 0이면 안 받는다)
}

/* 새 구간에 거는 변이: 장갑(일반 좀비 절반에 arm), 두꺼운 벽(벽·장갑문 체력). 떼거리는 구간을 만들 때(buildSegment opt.swarm), 질주·분노·독안개는 판 중(mutLv)에 본다 */
function mutSeg(s) {
  const M = MUTATIONS, e = s.endless, q = s.squad;
  const g = { rs: hash(VERSION, 'mutSeg', e.seed >>> 0, e.seg) };
  const lv = (id) => mutLv(s, id);
  const arm = lv('armor'), rush = lv('rush'), thick = lv('thick');
  if (arm || rush) {   // 79절 방패 무리 · 도약 떼: 졸개 몇에 하나를 그 정예로
    let i = 0;
    for (const f of s.foes) {
      if (f.kind !== 'grunt' || f.elite || !f.alive) continue;
      i++;
      if (arm && i % M.armor.every[arm - 1] === 0) f.elite = 'shield';
      else if (rush && i % M.rush.every[rush - 1] === 1) { f.elite = 'leap'; f.hp = f.max = Math.max(1, Math.round(f.hp * FOE2.leap.hp)); }
    }
  }
  if (thick) {   // 79절 겹벽: 벽 · 장갑문 gap m 뒤에 한 겹 더(체력 그대로)
    const add = [];
    for (const p of s.props) if ((p.kind === 'wall' || p.kind === 'door') && p.alive && !p.passed && !p.layer) add.push({ ...p, id: s.nextId++, z: p.z + M.thick.gap, layer: 1 });
    s.props.push(...add);
  }
  const rows = s.rows.filter((r) => r.src === 'gate' && r.z > q.z + 30 && r.z < s.arenaZ - 10);
  const pickRow = () => (rows.length ? rows.splice(Math.floor(rand(g) * rows.length), 1)[0] : null);
  const sw = lv('sawroad');
  if (sw) for (let i = 0; i < M.sawroad.n[sw - 1]; i++) { const r = pickRow(); if (!r) break; s.saws.push({ id: s.nextId++, z: r.z - 7, x: U(g, -ROAD + 0.6, ROAD - 0.6), xa: -ROAD + 0.6, xb: ROAD - 0.6, spd: 4 + 1.5 * (s.params.k || 1), dir: rand(g) < 0.5 ? 1 : -1, w: 1.1, trap: 1 }); }
  const hu = lv('hurry');
  if (hu && s.pads) for (const o of s.pads) o.mul += M.hurry.v[hu - 1];
  if (lv('night')) { for (const d of s.divs || []) d.hidden = true; for (const p of s.props) if (p.kind === 'wall' || p.kind === 'door') p.hide = true; }   // 74절: 게이트 숫자는 늘 보인다(85절 · 71.18의 게이트 '?'를 걷었다 — 숫자를 읽고 고르는 것이 이 게임의 바탕)
  const th = lv('thieves');
  if (th) for (let i = 0; i < M.thieves.n[th - 1]; i++) {
    const r = pickRow(); if (!r) break;
    let ci = -1; r.cells.forEach((c, j) => { if (c.op === 'add' && c.v > 0 && (ci < 0 || c.v > r.cells[ci].v)) ci = j; });
    if (ci < 0) continue;
    const c = r.cells[ci], T = FOE2.thief, hp = Math.max(1, Math.round(dps(q.n, 0, s.refFire || 0) * T.hp));
    s.foes.push({ id: s.nextId++, kind: 'grunt', x: (c.x0 + c.x1) / 2, z: r.z - T.ahead, hp, max: hp, alive: true, awake: false, hitT: -9, cd: 0, seed: (rand(g) * 1000) | 0, ...FOE_BASE.grunt, spd: 0, home: 0, homeDist: 0, elite: 'thief', row: r.id, ci });
  }
  const rl = lv('rollroad');
  if (rl) for (let i = 0; i < M.rollroad.n[rl - 1]; i++) { const r = pickRow(); if (!r) break; const x = laneC(Math.floor(rand(g) * 3)); s.props.push({ id: s.nextId++, kind: 'drum', x0: x - 0.45, x1: x + 0.45, z: r.z + 8, hp: 5, max: 5, alive: true, hitT: -9, roll: TRAP3.roll.v }); }
  const mf = lv('minefield');   // 84절 지뢰밭: 게이트 줄 뒤에 지뢰 줄(틈 하나)
  if (mf) for (let i = 0; i < M.minefield.n[mf - 1]; i++) {
    const r = pickRow(); if (!r) break;
    const K = TRAP3.mine, z = r.z + 12, gx = -ROAD + K.gap / 2 + 0.2 + rand(g) * (2 * ROAD - K.gap - 0.4);
    for (let x = -ROAD + 0.4; x <= ROAD - 0.4; x += K.step) if (Math.abs(x - gx) > K.gap / 2) (s.mines || (s.mines = [])).push({ id: s.nextId++, x, z, alive: true });
  }
  const tn = lv('tunnel');   // 84절 땅굴: 졸개 몇에 하나를 땅굴 좀비로
  if (tn) { let i = 0; for (const f of s.foes) { if (f.kind !== 'grunt' || f.elite || !f.alive) continue; if (i++ % M.tunnel.every[tn - 1] === 1) f.elite = 'mole'; } }
  const fr = lv('fireroad');
  if (fr) for (let i = 0; i < M.fireroad.n[fr - 1]; i++) { const r = pickRow(); if (!r) break; const side = rand(g) < 0.5 ? -1 : 1; (s.flames || (s.flames = [])).push({ id: s.nextId++, x: side * ROAD / 2, z: r.z + 10, w: ROAD, len: TRAP3.fire.len, d: 0, t: 1e9, T: 1e9, lv: 0, src: 'road', road: 1 }); }
}

/* 무기 단계 상한(과부하 코일이면 RELICS.coil.tier — WEAPON의 끝 값) */
export function tierMax(s) {
  const coil = relicOn(s, 'coil');
  if (bldOf(s)) return Math.min(WEAPON.length - 1, (s.endless.seg >= STAR.lateFrom ? STAR.capLate : STAR.cap) - 1 + (coil ? 1 : 0));   // 개편 판: 총 ★ 상한
  return coil ? Math.min(WEAPON.length - 1, RELICS.coil.tier) : TIER_MAX;
}

/* 특수병 자리·호위 병사 수(넷째 자리면 RELICS.fourth) */
export const spMax = (s) => (relicOn(s, 'fourth') ? RELICS.fourth.slots : SP_MAX);

export const spEscort = (s) => (relicOn(s, 'fourth') && !bldOf(s) ? RELICS.fourth.escort : SP_ESCORT);

// 개편 판 유물에는 '대신'이 없다(24절)
/* 보스 뒤 카드 장 수(수집가의 가방이면 RELICS.bag.cards — 유물 카드 장 수는 그대로 RELIC.show) */
const cardCount = (s) => (bldOf(s) ? CARD.count + (relicOn(s, 'loot') ? RELICS.loot.n : 0) + (labOn(s, 'card4') && (s.endless.bosses | 0) === 1 ? LAB.card : 0) : relicOn(s, 'bag') ? RELICS.bag.cards : CARD.count);

// 개편 판: 전리품 자루면 +1장 · 연구소 넓은 탁자는 첫 보스 뒤만
/* 대왕이 아닌 무한모드 보스를 잡을 때 펫 알이 나올 확률(뽑기는 화면 쪽 — 시뮬레이션 밖의 난수). 대왕은 늘 하나 */
export const eggP = (s) => (relicOn(s, 'bag') ? RELICS.bag.egg : EGG.pEndless);

/* 갈림길 d의 보상 상자(위험한 쪽 — 철창이 됐을 수도) */
function forkCrate(s, d) {
  for (const p of s.props) if (p.fork && (p.kind === 'crate' || p.kind === 'cage') && p.z > d.z0 && p.z < d.z1 && Math.sign(p.x0 + p.x1) === d.risk) return p;
  return null;
}

/* 나침반: 지금 속이 보이는 갈림길 보상 상자(갈림길 알림 'fork'가 뜬 틱부터 — 코 MARK_AHEAD(= RELICS.compass.ahead, 테스트가 본다) m 앞, 아직 부서지지·지나치지 않았으면).
   알림과 같은 틱이게 d.seen을 본다. 보통은 벽에 가려 가까이 가야 보인다(ARSENAL.md 8절) — 화면이 벽 위에 내용물을 띄운다. 없으면 null */
export function forkPeek(s, d) {
  if (!relicOn(s, 'compass') || !d || !d.seen) return null;
  const p = forkCrate(s, d);
  return p && p.alive && !p.passed ? p : null;
}

/* 화염병 줄(4단계 — 2회차 엔딩)을 연 무한모드 판인가 */
export const flameOn = (s) => !!(s && s.endless && s.endless.flame === true);

/* 이 판에서 나올 수 있는 병과(특수병 카드·이어하기가 보고, 넷째 자리 유물이 이 수를 본다). 화염병 줄을 연 판은 넷(SP_FLAME), 아니면 예전 셋(SP_KINDS — 같은 배열·같은 차례) */
const spKindsOf = (s) => (flameOn(s) ? SP_FLAME : SP_KINDS);

/* 유물의 좋은 점이 이 판에서 들 수 있나(구현 판단 — 대신 쪽만 남는 유물은 카드로 내지 않는다):
   넷째 자리는 병과가 자리(SP_MAX)보다 많을 때만(같은 병과는 레벨이 오를 뿐이라 세 병과로는 넷째 자리가 늘 빈다 — 화염병 줄을 연 판(넷)에만 나온다),
   넓은 탄낭은 얻을 수 있는 탄 효과 종류(별로 열린 탄종 + 출격 탄종)가 슬롯(FX_SLOTS)보다 많을 때만 */
export function relicFits(s, id) {
  const e = s.endless;
  if (e.bld && RELIC_CUT.includes(id)) return false;   // 77절: 개편 판의 새 판에는 안 나온다
  if (id === 'dice' || id === 'pledge' || (RELICS[id] && RELICS[id].b2)) return !!e.bld;   // 다시 뽑기·쓰러진 특수병의 복귀·24절 새 유물은 빌드 개편 판에만 있다
  if (id === 'bag') return !e.bld;   // 수집가의 가방(알 — 판 밖 보상)은 개편 판에 안 나온다(24절)
  if (id === 'fourth') return spKindsOf(s).length > SP_MAX;
  if (id === 'pouch') return ammoIds(s).filter((a) => (e.ammo || []).includes(a) || s.ammo === a).length > FX_SLOTS;
  return !!RELICS[id];
}

/* 대왕 보스 뒤의 유물 카드(아니면 null — 보통 카드) */
function relicOffer(s) {
  const e = s.endless;
  if (!e.relics || e.seg < RUN_ORDER.relic || segInfo(e.seg).tag !== 'super' || e.relics.length >= RELIC.max) return null;
  const left = e.relicsOpen.filter((id) => !e.relics.includes(id) && relicFits(s, id));
  if (!left.length) return null;
  const g = { rs: hash(VERSION, 'relic', e.seed >>> 0, e.seg) };
  const show = shuffle(g, left).slice(0, RELIC.show);
  return RELIC_IDS.filter((id) => show.includes(id)).map((r) => ({ k: 'relic', r }));
}

/* 유물 카드 r을 지금 얻을 수 있나(열렸고, 이 판에 없고, RELIC.max개 아래) */
const relicCan = (e, r) => !!(e.relics && RELICS[r] && e.relicsOpen.includes(r) && !e.relics.includes(r) && e.relics.length < (e.bld ? BUILD.relicMax : RELIC.max));

/* 유물 id를 얻는다: 'relic' 이벤트. 넷째 자리는 바로 호위 병사 규칙(4 → 6명)이 든다 — 모자라면 가장 늦게 온 특수병이 떠난다 */
function relicAdd(s, id) {
  const q = s.squad;
  s.endless.relics.push(id);
  emit(s, { t: 'relic', id, x: q.x, z: q.z });
  if (id === 'fourth') escort(s);
  if (id === 'dice' && s.endless.bld) s.endless.bld.rr += RELICS.dice.n;
}

/* 구간이 시작될 때 유물이 구간에 거는 규칙(한 구간에 한 번 — 고른 카드·유물이 든 뒤):
   확성기 — 덧셈 칸의 오르는 빠르기(−로 시작한 빨간 칸은 red배 빨리, 파란 칸은 blue배 — step을 나눈다. 역전한 칸도 처음 색대로),
   코일 — 지원병 상자(reward 'men')의 병력 × men,
   나침반 — 갈림길 위험한 쪽 보상 상자의 병사 × v(지원병 상자는 병력에 곱하고, 무기·탄종 상자와 철창은 mul — 얻을 수 없어 병사로 바뀔 때.
   무기 단계·탄 효과 레벨·특수병 합류는 한 칸이라 그대로). 병력 수는 상자에 실어 둔다(화면·봇이 보는 숫자 = 받는 숫자) */
function relicSeg(s) {
  const M = RELICS.megaphone, b2 = !!bldOf(s);
  if (relicOn(s, 'megaphone')) for (const row of s.rows) for (const c of row.cells) if (c.op === 'add') c.step /= c.v0 < 0 ? (b2 ? M.red2 : M.red) : b2 ? 1 : M.blue;   // 개편 판: 파란 칸은 그대로('대신' 없음), 빨간 칸 red2(58절)
  if (relicOn(s, 'scope')) for (const row of s.rows) for (const c of row.cells) if (c.op === 'add') c.step /= RELICS.scope.v;   // 황금 조준경: 쏘아 올리는 폭 ×v
  const coil = relicOn(s, 'coil') && !b2, compass = relicOn(s, 'compass');
  if (!coil && !compass) return;
  const risky = new Set();
  if (compass) for (const d of s.divs || []) { const p = forkCrate(s, d); if (p) risky.add(p.id); }
  for (const p of s.props) {
    const r = p.reward;
    if (!r || !p.alive) continue;
    const cv = b2 ? RELICS.compass.v2 : RELICS.compass.v;   // 58절: 개편 판 v2
    const k = (coil && r.type === 'men' ? RELICS.coil.men : 1) * (risky.has(p.id) ? cv : 1);
    if (r.type === 'men' && k !== 1) r.v = Math.max(1, Math.round(r.v * k));
    else if (risky.has(p.id) && (r.type === 'gun' || r.type === 'fx' || r.type === 'unit')) r.mul = cv;
  }
}

/* 지금 떠 있는 카드(없으면 null) */
export const offerOf = (s) => (s && s.endless && s.endless.offer) || null;

/* 카드 i를 고른다: 다음 구간을 만들어 이어 붙이고(고르기 전의 병력·무기 단계로) 카드를 적용한다. 고른 것이 없으면 false */
export function pickCard(s, i, opt) {
  const e = s.endless;
  if (!e || !e.offer || !e.offer.length) return false;
  if (e.bld) return pickCardB(s, i, opt);
  const c = e.offer[clamp(Math.floor(Number(i) || 0), 0, e.offer.length - 1)];
  s.ev.length = 0;
  e.offer = null;
  nextSegment(s);
  const q = s.squad;
  const info = cardInfo(s, c);
  if (c.k === 'men') gain(s, cardMen(q.n), q.x, q.z, 'card');
  else if (c.k === 'gun') q.tier = Math.min(tierMax(s), q.tier + 1);
  else if (c.k === 'unit') addSpecial(s, c.u, 'card', q.x, q.z);
  else if (c.k === 'ammo') s.ammo = c.a;
  else if (c.k === 'fx' && fxCan(s, c.a)) fxAdd(s, c.a, 'card', q.x, q.z);
  else if (c.k === 'relic' && relicCan(e, c.r)) relicAdd(s, c.r);
  e.picks.push(c.k === 'unit' ? 'unit:' + c.u : c.k === 'ammo' ? 'ammo:' + c.a : c.k === 'fx' ? 'fx:' + c.a : c.k === 'relic' ? 'relic:' + c.r : c.k);
  emit(s, { t: 'card', ...info, x: q.x, z: q.z });
  if (e.fx) fxCrates(s);
  if (e.relics) relicSeg(s);
  return true;
}

/* ---------- 빌드 개편(ENDGAME.md 16절 — s.endless.bld가 있는 판) ----------
   - 증원은 카드가 아니다: 보스를 잡으면 자동 보급(BUILD.supply). 카드는 모두 오래 남는 빌드 카드 —
     무기 개조(화력 ×1.12, 상한 없음) · 탄 효과(Lv5 진화) · 특수병(Lv3 전문화) · 영웅(충전·지속) · 생존(게이트 방패·방탄복).
   - 등급 n(일반·희귀·전설 = 한 번에 +1·+2·+3레벨). 정예·대왕 보스 뒤는 희귀부터, 대왕 뒤 첫 장은 전설.
   - 정예·대왕 보스 뒤(BUILD.relicFrom 구간부터)는 유물을 먼저 고르고 이어서 카드. 유물은 BUILD.relicMax개까지.
   - 다시 뽑기(rerollCards): 판마다 BUILD.reroll번, 대왕을 잡으면 +1. 시드·구간·몇 번째 카드·다시 뽑은 수로 정해진다(숨은 난수 없음).
   - 위험한 계약: 다음 구간 위협 ×mul, 대신 카드를 more장 더 고른다.
   - 다음 구간은 카드를 다 고른 뒤 만든다 — 개편 판의 카드는 위협 식(병력·무기 단계)에 들지 않는다 */
function rarityOf(r, tag, seg = 1, hoard = 1) {
  const P = tag ? BUILD.tagRare[tag] : BUILD.rare;
  const up = Math.min(BUILD.legendMax, BUILD.legendUp * Math.max(0, seg - 6));   // 후반일수록 전설 확률이 오른다(일반에서 — 정예·대왕 첫 장은 희귀에서)
  let c = Math.max(0, P[0] - (P[0] > 0 ? up : 0)), rr = P[1] - (P[0] > 0 ? 0 : up);
  if (hoard > 1) { const lg = Math.max(0, 1 - c - rr) * hoard; rr *= hoard; c = Math.max(0, 1 - rr - lg); }   // 77절 보물 자루: 희귀 · 전설 ×hoard
  return r < c ? 1 : r < c + rr ? 2 : 3;
}

function relicOfferB(s) {
  const e = s.endless, B = e.bld;
  if (!e.relics || e.seg < BUILD.relicFrom || !segInfo(e.seg).tag || e.relics.length >= BUILD.relicMax) return null;
  const left = e.relicsOpen.filter((id) => !e.relics.includes(id) && relicFits(s, id));
  if (!left.length) return null;
  const g = { rs: hash(VERSION, 'relic', e.seed >>> 0, e.seg, B.rrn) };
  const show = [], per = {};   // 같은 갈래는 둘까지(24절 — 고르기가 '어느 방향으로 갈까'가 되게)
  let order = shuffle(g, left);
  if (e.dawn) {   // 8-E2b: 새벽이 온 지역 유물 하나를 보장하고, 나머지는 기존 섞기 순서로 채운다
    const top = segInfo(e.seg).tag === 'super' ? 6 : 3;
    const mine = order.filter((id) => (RELIC_REGION[id] ?? 9) < top);
    if (mine.length) order = [mine[0], ...order.filter((id) => id !== mine[0])];
  }
  for (const id of order) { const tr = RELICS[id].tribe || id; if ((per[tr] | 0) >= 2) continue; per[tr] = (per[tr] | 0) + 1; show.push(id); if (show.length >= RELIC.show) break; }
  return RELIC_IDS.filter((id) => show.includes(id)).map((r) => ({ k: 'relic', r }));
}

function makeOffer3(s) {
  const e = s.endless, B = e.bld, q = s.squad;
  const g = { rs: hash(VERSION, 'card3', e.seed >>> 0, e.seg, B.pi, B.rrn) };
  const gr = { rs: hash(VERSION, 'rarity', e.seed >>> 0, e.seg, B.pi) };   // 등급은 다시 뽑기와 상관없이 자리마다 정해진다(다시 뽑기로 전설을 낚지 못하게 — ENDGAME.md 20절)
  const tag = segInfo(e.seg).tag;
  const count = cardCount(s);
  const out = [];
  // 전문화: Lv3이 된 특수병(아직 안 고른 것 — 먼저 온 순서)의 두 갈래가 함께 나온다
  const W = BUILD.w;
  const cands = q.tier < tierMax(s) ? [{ c: { k: 'gun' }, w: W.gun }] : [];   // 총 ★ 상한이면 총 카드는 안 나온다
  if (gunLvCan(s)) cands.push({ c: { k: 'gunlv', g: B.gt }, w: W.gun * (q.tier < tierMax(s) ? 1 : 2) });   // 총 Lv(21.9 — 그 총의 능력). ★이 상한이면 그 몫까지
  for (const k of spKindsOf(s)) {
    const m = q.sp.find((o) => o.k === k);
    if (m) cands.push({ c: { k: 'unit', u: k }, w: W.unit * BUILD.own });
    else if (q.sp.length < spMax(s) && q.n >= spEscort(s) * (q.sp.length + 1)) cands.push({ c: { k: 'unit', u: k }, w: W.unit });
  }
  if (e.fx) for (const a of ammoIds(s)) if (((e.ammo || []).includes(a) || s.ammo === a) && fxCan(s, a)) cands.push({ c: { k: 'fx', a }, w: W.fx * (e.fx[a] ? BUILD.own : 1) * (e.ammoStar && !e.ammoStar.includes(a) && !e.fx[a] ? BUILD.fxLocked : 1) });
    else if (((e.ammo || []).includes(a) || s.ammo === a) && fxFull(s, a)) cands.push({ c: { k: 'fx', a }, w: W.fx * BUILD.fxSwap.w * (e.ammoStar && !e.ammoStar.includes(a) ? BUILD.fxLocked : 1) });   // 44절: 칸이 차도 새 탄 효과(고르면 바꾼다)
  for (let j = cands.length - 1; j >= 0; j--) if (!(cands[j].w > 0)) cands.splice(j, 1);
  let first = true;
  const lastPick = e.picks && e.picks.length ? e.picks[e.picks.length - 1] : '';
  const firstOffer = B.pi === (B.pre | 0);   // 이 보스 뒤 첫 카드(유물·총 바꾸기를 먼저 골랐으면 그다음)
  let tagIdx = -1;   // 희귀 보장을 받은 장의 자리(총 바꾸기 카드가 그 자리를 덮지 않게)
  void lastPick;
  while (out.length < count && cands.length) {
    let sum = 0;
    for (const o of cands) sum += o.w;
    let r = rand(g) * sum, j = 0;
    while (j < cands.length - 1 && r >= cands[j].w) { r -= cands[j].w; j++; }
    const c = cands.splice(j, 1)[0].c;
    const rr = rand(gr);   // 자리마다 하나씩 굴린다 — 총 카드도 굴려서 자리가 밀리지 않게
    const useTag = first && firstOffer && c.k !== 'gun';   // 정예·대왕 뒤 첫 카드의 첫 (총이 아닌) 장만 희귀 이상
    if (useTag) { first = false; tagIdx = out.length; }
    c.n = c.k === 'gun' ? 1 + (tag ? 1 : 0) : rarityOf(rr, useTag ? tag : '', e.seg, relicOn(s, 'hoard') ? RELICS.hoard.v : 1);   // 총 카드는 ★ +1(정예·대왕 뒤 +2) — 강화가 없다. 정예·대왕 뒤 첫 카드의 첫 장(총이 아닌)만 희귀 이상(tagRare)
    const id = c.k === 'unit' ? c.u : c.k === 'fx' ? c.a : '';
    if (id && combosBy(s, id).length) c.syn = true;
    out.push(c);
  }
  // 풍요 구간(39.6 ⑤ — 41절): 그 구간 보스 뒤 첫 카드에서 강화가 있는 장 하나는 희귀 이상(굴림은 그대로)
  if (firstOffer && e.mood === 'rich' && MOOD.rich.rare) { const c = out.find((o) => (o.k === 'unit' || o.k === 'fx' || o.k === 'gunlv') && (o.n | 0) < 2); if (c) { c.n = 2; c.rich = 1; } }
  // 전설 보급(27절): 강화가 있는 장(특수병·탄 효과·총 Lv) 하나를 전설로 — 굴림은 그대로(지문이 밀리지 않게), 고르면 보장이 줄어든다(pickCardB)
  if (e.sup && e.sup.legend > 0) { const c = out.find((o) => (o.k === 'unit' || o.k === 'fx' || o.k === 'gunlv') && (o.n | 0) < 3); if (c) { c.n = 3; c.sup = 1; } }
  // 위험한 계약: 이 보스 뒤 첫 카드에만, 마지막 장 자리에
  const curse = rand(g) < BUILD.curse.p;
  if (curse && B.pi === 0 && !B.curse && e.bosses >= BUILD.curse.from && out.length >= 2 && out[out.length - 1].k !== 'spec') out[out.length - 1] = { k: 'curse' };
  return out;
}

function makeOfferB(s) {
  const B = s.endless.bld;
  if (B.rel) { const r = relicOfferB(s); if (r) return r; B.rel = 0; }
  return makeOffer3(s);
}

/* 다시 뽑기: 떠 있는 카드(유물 카드도)를 다른 것으로. 남은 횟수가 없으면 false */
export function rerollCards(s) {
  const B = bldOf(s);
  if (!B || !s.endless.offer || B.rr <= 0) return false;
  if (s.endless.offer[0] && s.endless.offer[0].pend) return false;   // 총 바꾸기 고르기는 다시 뽑지 않는다
  B.rr--; B.rrn++;
  const of = makeOffer(s);
  if (!of.length) { B.rr++; B.rrn--; return false; }
  s.endless.offer = of;
  return true;
}

export const rerollsOf = (s) => { const B = bldOf(s); return B ? B.rr : 0; };

/* 56절: 다시 뽑기를 새로 채울 때의 수(판의 기본 + 재굴림 주사위) · 다음에 새로 채우는 보스 수 */
const rerollBase = (s) => BUILD.reroll + (relicOn(s, 'dice') ? RELICS.dice.n : 0);

export const rerollNext = (s) => (Math.floor(((s.endless && s.endless.bosses) || 0) / BUILD.rerollReset) + 1) * BUILD.rerollReset;

const pickName = (c) => (c.k === 'unit' ? 'unit:' + c.u : c.k === 'fx' ? 'fx:' + c.a : c.k === 'relic' ? 'relic:' + c.r : c.k === 'gunlv' ? 'gunlv:' + c.g : c.k === 'spec' ? 'spec:' + c.u + ':' + c.b : c.k === 'hero' ? 'hero:' + c.h : c.k === 'guard' ? 'guard:' + c.g : c.k);

/* 카드 등급 n(2 희귀·3 전설)이면 대상 id의 강화 하나를 더 쌓는다 */
function enhAdd(B, id, n) {
  if (n < 2 || !ENH[id]) return;
  if (!B.enh) B.enh = {};
  const e = B.enh[id] || (B.enh[id] = { r: 0, l: 0 });
  if (n === 2) e.r++; else e.l++;
}

/* 훈련 교본(24절): 같은 대상을 every번 고를 때마다 한 레벨 더(교본을 쥔 뒤부터 센다 — B.pn) */
function manualPick(s, B, id, more) {
  if (!relicOn(s, 'manual')) return;
  if (!B.pn) B.pn = {};
  B.pn[id] = (B.pn[id] | 0) + 1;
  if (B.pn[id] % RELICS.manual.every) return;
  more();
  emit(s, { t: 'relicUse', id: 'manual', what: id, x: s.squad.x, z: s.squad.z });
}

function pickCardB(s, i, opt) {
  const e = s.endless, B = e.bld, q = s.squad;
  const c = e.offer[clamp(Math.floor(Number(i) || 0), 0, e.offer.length - 1)];
  if (e.sup && e.sup.legend > 0 && e.offer.some((o) => o.sup)) e.sup.legend--;   // 전설 보급은 그 카드를 띄운 묶음에서 쓴 것으로
  s.ev.length = 0;
  e.offer = null;
  const info = cardInfo(s, c);
  const n = Math.max(1, c.n | 0);
  let again = false;
  if (c.k === 'gun') q.tier = Math.min(tierMax(s), q.tier + n);   // 총 ★ +n(상한까지)
  else if (c.k === 'unit') { addSpecial(s, c.u, 'card', q.x, q.z); enhAdd(B, c.u, n); manualPick(s, B, c.u, () => { if ((spLv(q, c.u) || 0) < spLvMax(s)) addSpecial(s, c.u, 'card', q.x, q.z); }); }   // 레벨 +1, 희귀·전설이면 강화(등급은 레벨 수가 아니라 강화)
  else if (c.k === 'fx') { if (fxFull(s, c.a)) { const d = fxDropOf(s, opt && opt.drop); if (d) fxReplace(s, d, c.a); }   // 44절: 칸이 찼으면 opt.drop(없으면 가장 낮은 레벨)과 바꾼다
    if (fxCan(s, c.a)) fxAdd(s, c.a, 'card', q.x, q.z); enhAdd(B, c.a, n); manualPick(s, B, c.a, () => { if (fxCan(s, c.a)) fxAdd(s, c.a, 'card', q.x, q.z); }); }
  else if (c.k === 'curse') { B.curse = BUILD.curse.mul; B.more += BUILD.curse.more; }
  else if (c.k === 'relic') { if (relicCan(e, c.r)) relicAdd(s, c.r); B.rel = 0; B.pre = (B.pre | 0) + 1; again = true; }
  else if (c.k === 'gunlv') { if (!B.gl) B.gl = {}; B.gl[c.g] = info.to; enhAdd(B, c.g, n); manualPick(s, B, c.g, () => { B.gl[c.g] = lvNext(B.gl[c.g]); }); }   // 총 Lv +1, 희귀·전설이면 총 강화
  e.picks.push(pickName(c));
  emit(s, { t: 'card', ...info, x: q.x, z: q.z });
  if (!again && B.more > 0) { B.more--; again = true; }
  if (again) {
    B.pi++; B.rrn = 0;
    const of = makeOffer(s);
    if (of.length) { e.offer = of; emit(s, { t: 'offer', n: of.length, seg: e.seg, more: true }); return true; }
  }
  startSegmentB(s);
  return true;
}

/* 93절 정비(71절 병력 정리 + 51절 자동 보급을 한 번에 — 보스를 잡은 순간, 카드 · 다음 구간 전): 되찾은 마을의 의용군 S(k)(segSupply)가 합류하고,
   그 뒤 적정 병력 T(k) = BUILD.trim.m × B(k)(누구에게나 같다)를 넘으면 T + keep × (n − T)만 남기고 나머지는 그 마을에 남아 정착한다 →
   코인(그 보스의 코인 × log2(n ÷ T) — 보스 코인처럼 bank에). 다음 구간은 min(정비 전 병력, T)로 만든다(trimThreat) — 보급은 예전처럼
   위협 밖의 덤이고, 바뀐 것은 덤까지 T 위로 넘친 몫도 정착한다는 것(예전엔 정리한 뒤에 보급해 다음 구간을 T + S(k)로 시작했다) */
export const trimT = (k) => Math.max(1, Math.round(BUILD.trim.m * segBk(Math.max(1, k))));

function trimB(s) {
  const e = s.endless, q = s.squad;
  if (!e || !e.bld || e.trimAt === e.bosses) return;
  e.trimAt = e.bosses;
  const T = trimT(e.seg), n0 = q.n, add = segSupply(e.seg);
  gain(s, add, q.x, q.z, 'supply');
  const n = q.n;
  let keep = n, coin = 0;
  if (n > T) {
    keep = Math.max(1, Math.round(T + BUILD.trim.keep * (n - T)));
    coin = Math.max(0, Math.round(segCoins(e.seg) * Math.log2(n / T)));
    q.n = keep;
    e.bank += coin;
    s.stats.trimN = (s.stats.trimN || 0) + (n - keep);
    s.stats.trimC = (s.stats.trimC || 0) + coin;
  }
  e.trim = { T, n0, add: n - n0, n, keep, cut: n - keep, coin };
  emit(s, { t: 'rest', seg: e.seg, tag: segInfo(e.seg).tag, ...e.trim, x: q.x, z: q.z });
}

/* 다음 구간을 만드는 병력(개편 판): min(정비 전 병력, 방금 끝난 구간의 T) — 정비의 보급은 빼고, 카드로 바뀐 몫은 더한다 */
const trimThreat = (s) => {
  const e = s.endless, q = s.squad;
  if (!e || !e.bld) return q.n;
  const tr = e.trim, n = tr && tr.add != null && e.trimAt === e.bosses ? Math.max(1, q.n - tr.keep + tr.n0) : q.n;   // 93절: 정비 전(의용군 합류 전) 병력 + 카드로 바뀐 몫 — 보급은 예전처럼 위협 밖의 덤
  return Math.min(n, trimT(e.seg));
};

/* 개편 판의 다음 구간: 계약의 위협 배수로 만들고, 게이트 방패를 채운다(자동 보급은 보스를 잡은 정비에서 — trimB) */
function startSegmentB(s) {
  const e = s.endless, B = e.bld, q = s.squad;
  const old = e.trim && e.trim.add == null ? segSupply(e.seg) : 0;   // 93절 전에 저장한 이어하기(정리만 하고 카드에서 멈춘 판): 예전처럼 여기서 보급
  nextSegment(s);
  B.curse = 0; B.more = 0; B.pi = 0; B.rrn = 0; B.rel = 0; B.pre = 0;
  if (old) gain(s, old, q.x, q.z, 'supply');
  emit(s, { t: 'segGo', n: q.n, x: q.x, z: q.z });   // 다음 구간이 달리기 시작한다(화면: 고른 카드 · 다음 구간 한 줄 — 보급은 정비 'rest'에서 이미)
  e.n0 = q.n;   // 34절 의무병 전설 '응급 수혈'의 기준(이 구간을 시작한 병력)
  crateSync(s);   // 69.2: 상자는 열 때의 상태로(구간 시작의 탄 효과 상자 바꾸기 대신)
  if (e.relics) relicSeg(s);
}

/* 쓰러진 특수병이 돌아온다(보스를 잡은 뒤 — 카드가 뜨기 전): 레벨은 BUILD.spBack 몫(최소 Lv1), 자리·호위 병사가 되면 */
function spBack(s) {
  const B = s.endless.bld, q = s.squad;
  const down = B.down;
  B.down = [];
  for (const d of down) {
    if (q.sp.some((m) => m.k === d.k) || q.sp.length >= spMax(s) || q.n < spEscort(s) * (q.sp.length + 1)) continue;
    const back = relicOn(s, 'pledge') || relicOn(s, 'guard') ? 1 : BUILD.spBack;   // 부활 서약 · 근위대(77절): 제 레벨로
    const lv = Math.max(1, Math.floor(d.lv * back));
    q.sp.push({ id: s.nextId++, k: d.k, cd: 0.6, lv });
    emit(s, { t: 'spGet', k: d.k, via: 'back', lv, x: q.x, z: q.z });
  }
}

const OBS_ON = { obs: true }, FLAME_ON = { flame: true }, OBS_FLAME = { obs: true, flame: true };

/* 구간을 만드는 옵션: 2단계를 연 판만 장애물(4구간부터), 화염병 줄을 연 판만 철창·금색 칸에 화염병. 둘 다 없으면 null(예전 그대로) */
const segOpt = (e) => (e.unl >= 2 ? (e.flame ? OBS_FLAME : OBS_ON) : e.flame ? FLAME_ON : null);

/* 보스가 쓰러진 뒤: 지나간 것을 버리고 다음 구간을 지금 자리 앞에 이어 붙인다(상태가 커지지 않는다) */
function nextSegment(s) {
  const q = s.squad;
  const e = s.endless;
  const nThr = trimThreat(s);   // 71절: 방금 끝난 구간의 T로 막는다(e.seg를 올리기 전)
  e.seg++;
  // 개편 판: 위협 배수 = 계약(curse) × 빌드가 쌓이는 만큼 더 가파른 곡선(BUILD.thr — from구간 뒤로 구간마다 ×step)
  const seg = buildSegment(e.seed, e.seg, e.bld ? nThr : q.n, q.tier, 0, e.bld ? { ...(segOpt(e) || {}), mul: (e.bld.curse > 1 ? e.bld.curse : 1) * bldThreat(e.seg, s.fireLv), fe: bldFe(e.seg, s.fireLv), bk: true, terrain: true, ...(s.learn ? { learn: s.learn } : {}), ...(relicOn(s, 'lucky') ? { luckP: RELICS.lucky.p } : {}), swarm: mutLv(s, 'swarm') ? MUTATIONS.swarm.n[mutLv(s, 'swarm') - 1] : 1, swarmHp: mutLv(s, 'swarm') ? MUTATIONS.swarm.hp[mutLv(s, 'swarm') - 1] : 1 } : segOpt(e));
  if (seg.mood) e.mood = seg.mood; else delete e.mood;   // 구간 성격(39.6)
  const dz = q.z + ENDLESS.lead;
  const off = s.nextId;
  for (const r of seg.rows) { r.id += off; r.z += dz; }
  for (const f of seg.foes) { f.id += off; f.z += dz; if (f.row) f.row += off; }   // 게이트 도둑(46.6)은 노리는 줄 id도
  for (const pr of seg.props) { pr.id += off; if (pr.lg) pr.lg += off; pr.z += dz; }
  for (const w of seg.saws) { w.id += off; w.z += dz; }
  for (const m of seg.marks) m.z += dz;
  if (seg.divs && seg.divs.length) { for (const d of seg.divs) { d.id += off; if (d.wall) d.wall += off; d.z0 += dz; d.z1 += dz; } s.divs = seg.divs; } else delete s.divs;
  if (seg.pads && seg.pads.length) { for (const o of seg.pads) { o.id += off; o.z += dz; } s.pads = seg.pads; } else delete s.pads;   // 가속 발판(46.1)
  if (seg.zones && seg.zones.length) { for (const o of seg.zones) { o.id += off; o.z0 += dz; o.z1 += dz; } s.zones = seg.zones; } else delete s.zones;   // 특별 구간(46.3)
  if (seg.lanes && seg.lanes.length) { for (const l of seg.lanes) { l.id += off; l.z0 += dz; l.z1 += dz; for (const o of l.open) { o[1] += dz; o[2] += dz; } } s.lanes = seg.lanes; } else delete s.lanes;   // 칸막이 구간(22절)
  s.nextId = off + seg.nextId + 1;
  s.rows = seg.rows; s.foes = seg.foes; s.props = seg.props; s.saws = seg.saws; s.marks = seg.marks;
  s.spits = []; s.rockets = [];
  delete s.pools;
  delete s.flames;   // 불 지대(화염병)도 지나간 것과 함께
  delete s.rocks;
  if (seg.fires) for (const o of seg.fires) (s.flames || (s.flames = [])).push({ id: s.nextId++, x: o.x, z: o.z + dz, w: o.w, len: o.len, d: 0, t: 1e9, T: 1e9, lv: 0, src: 'road', road: 1 });   // 78절 길의 불
  if (seg.rocks) s.rocks = seg.rocks.map((o, i) => ({ id: i, x: o.x, z: o.z + dz, st: 0, t: 0 }));   // 78절 낙석
  delete s.mines; delete s.winds;
  if (seg.mines) s.mines = seg.mines.map((o, i) => ({ id: i, x: o.x, z: o.z + dz, alive: true }));   // 81절 지뢰 줄
  if (seg.winds) s.winds = seg.winds.map((o) => ({ z: o.z + dz, len: o.len, v: o.v }));   // 81절 옆바람 판
  s.L = seg.L; s.params = seg.params; s.speed = seg.speed;
  s.arenaZ = seg.arenaZ + dz; s.stopZ = s.arenaZ + 6;
  if (e.mut) mutSeg(s);   // 79절: 길의 불 · 낙석 · 경기장 자리를 깐 뒤(불길 · 톱날 길이 그 위에 더한다)
  s.bossHp = seg.bossHp; s.bossRef = seg.arrive; s.refFire = e.bld ? seg.fireE : ENDLESS.fire; s.refMul = seg.refMul;
  s.boss = null;
  s.phase = 'run';
  e.z0 = q.z;
  e.wait = 0;
  const h = s.hero;
  emit(s, { t: 'segStart', seg: e.seg, L: s.L });
}

/* 무한모드 판이 끝났을 때(전멸·포기) 받는 코인: 적립한 보스 코인 + 처치 10마리당 1 (보급 강화 %) + 상자 코인 */
/* 80절(66.8): 판 시간 이정표(초) — 넘긴 만큼 정산 코인 배수, 처음 넘길 때 알(화면 쪽). s.t는 카드 · 멈춤을 안 센다 */
export const MILESTONE = [{ t: 300, mul: 1.2, eggs: 1 }, { t: 600, mul: 1.5, eggs: 3 }, { t: 1200, mul: 2, eggs: 5, relics: 3 }];

// 87절(66.8): 20분을 처음 넘기면 시작 유물 보급 무료 3번(store endless.rtix)
export const milestoneMul = (s) => { if (!bldOf(s)) return 1; let m = 1; for (const o of MILESTONE) if (s.t >= o.t) m = o.mul; return m; };

/* 80절(66.9): 물리 규칙이 만난 수(판마다 — 'mesh' 이벤트는 그 판에서 처음 한 번씩: 화면이 '갈림!' 같은 글을 띄운다) */
export const MESH_IDS = ['saw', 'chain', 'fuse', 'thaw', 'shatter', 'push'];

export function endlessCoins(s, bonusPct = 0) {
  const e = s.endless;
  if (!e) return 0;
  return Math.round((e.bank + Math.floor(s.stats.kills / 10)) * (1 + bonusPct / 100)) + s.stats.coins;
}

/* 대장의 성(성 특성이 드는 3성 이상만 — 아래는 0) */
const heroStar = (h) => { const n = h ? Math.floor(Number(h.star) || 0) : 0; return n >= STAR_TRAIT.first.star ? Math.min(STAR_TRAIT.quick.star, n) : 0; };

/* ---------- 게임 상태 ---------- */
// Generation and presentation data only. Never stepped. Live combat is exclusively Runtime.
function createModeShell(lv, opt, start, createHero) {
  const s = {
    L: lv.L, rs: lv.seed >>> 0, tick: 0, t: 0,
    phase: 'run', endT: 0, cause: '',
    speed: lv.speed, arenaZ: lv.arenaZ, stopZ: lv.arenaZ + 6,
    fireLv: opt.fire ?? 0,
    params: lv.params,
    squad: {
      x: 0, vx: 0, z: 0, vz: lv.speed, n: start, peak: start, tier: 0, fireAcc: 0, volley: 0, lossAcc: 0, hurtT: -9, lastGain: 0,
      sp: [], pool: 0, healAcc: 0, recent: 0, lossFrac: 0,
    },
    rockets: [],
    hero: createHero(),
    rows: structuredClone(lv.rows),
    foes: structuredClone(lv.foes),
    props: structuredClone(lv.props),
    saws: structuredClone(lv.saws),
    marks: structuredClone(lv.marks || []),
    spits: [],
    bullets: [],
    boss: null,
    bossHp: lv.bossHp,
    bossRef: lv.arrive || lv.params.P,
    refFire: lv.fireE || 0,
    nextId: lv.nextId + 1,
    ev: [],
    stats: { kills: 0, killHp: 0, lost: 0, gained: 0, coins: 0, crates: 0, gates: 0, bossT: 0, spawned: start, healed: 0, spGot: 0, spLost: 0, heroUses: 0, healedAtArena: 0, spUp: 0, flips: 0, dmg: {}, kb: {}, lostBy: {}, death: null, spPk: {}, segs: [], cur: null, mutAt: [], luck: [0, 0, 0, 0], treasure: 0 },   // spPk·segs·cur·mutAt·luck·treasure: 플레이 기록 v2(39.10)   // dmg·kb·lostBy·death: 플레이 기록(32절 — 출처별 피해·처치, 무엇에 잃었나, 전멸한 곳). 해시에 안 든다
  };
  return s;
}

function newGame(lv, opt = {}) {
  const start = opt.start ?? START_N;
  const s = createModeShell(lv, opt, start, () => opt.hero && Object.hasOwn(HEROES,opt.hero.id) ? { id: opt.hero.id, lv: Math.max(1, Math.min(HERO_LV_HARD, opt.hero.lv | 0 || 1)), charge: 0.35, act: 0, T: 0, cd: 0, shot: 0 } : null);
  // 펫(ENDGAME.md 6절): 데려간 판에만 s.pet이 있다 — 펫 전용 난수 흐름(rs)을 따로 써서 판의 난수(s.rs)를 건드리지 않는다.
  // avg(별 기준을 재는 기준 봇용): 확률 대신 기대값으로 고르게 — par가 한 판의 운에 흔들리지 않게
  if (lv.divs && lv.divs.length) s.divs = structuredClone(lv.divs);   // 분리대(무한모드 갈림길 — 없는 판에는 필드도 없다)
  if (lv.lanes && lv.lanes.length) s.lanes = structuredClone(lv.lanes);   // 칸막이 구간(22절 — 개편 판만)
  if (lv.pads && lv.pads.length) s.pads = structuredClone(lv.pads);   // 가속 발판(46.1 — 개편 판만)
  if (lv.zones && lv.zones.length) s.zones = structuredClone(lv.zones);   // 특별 구간(46.3 — 개편 판만)
  // 72절: 2회차부터의 판 — 회차(세계 규칙 physOf), 아는 것(보스 패턴), 길의 것(무한모드 nextSegment와 같게 상태로). 1회차 판에는 필드가 없다
  if (lv.cycle > 1) s.cyc = lv.cycle;
  if (Array.isArray(lv.learn)) s.learn = lv.learn.slice();
  if (lv.fires) for (const o of lv.fires) (s.flames || (s.flames = [])).push({ id: s.nextId++, x: o.x, z: o.z, w: o.w, len: o.len, d: 0, t: 1e9, T: 1e9, lv: 0, src: 'road', road: 1 });   // 78절 길의 불
  if (lv.rocks) s.rocks = lv.rocks.map((o, i) => ({ id: i, x: o.x, z: o.z, st: 0, t: 0 }));   // 78절 낙석
  if (lv.mines) s.mines = lv.mines.map((o, i) => ({ id: i, x: o.x, z: o.z, alive: true }));   // 81절 지뢰 줄
  if (lv.winds) s.winds = lv.winds.map((o) => ({ z: o.z, len: o.len, v: o.v }));   // 81절 옆바람 판
  // 탄종(ARSENAL.md 3절): 고른 판에만 s.ammo가 있다(보통탄이면 없다 — 해시 그대로)
  if (opt.ammo && AMMO[opt.ammo]) s.ammo = opt.ammo;
  // 여러 마리(opt.pets — 서로 다른 펫, PET_TEAM_MAX까지): 첫 마리는 s.pet(예전 그대로), 나머지는 s.pets — 한 마리 판에는 s.pets 필드가 없다(해시 그대로)
  const team = (Array.isArray(opt.pets) ? opt.pets : opt.pet ? [opt.pet] : []).filter((p, i, l) => p && Object.hasOwn(PETS,p.id) && l.findIndex((o) => o && o.id === p.id) === i).slice(0, PET_TEAM_MAX);
  const mkPet = (p) => {
    const o = { id: p.id, lv: Math.max(1, Math.min(PET_MAX_LV, p.lv | 0 || 1)), rs: hash(lv.seed, 'pet', p.id) >>> 0, procs: 0, acc: 0 };
    if (opt.petAvg) o.avg = true;
    return o;
  };
  if (team.length) { s.pet = mkPet(team[0]); if (team.length > 1) s.pets = team.slice(1).map(mkPet); }
  if (s.hero) {
    const h = s.hero;
    // 성 특성(단계 4): 3성 이상인 대장만 필드가 생긴다(없으면 해시 그대로). 3성 '첫 나팔' — 판 시작 게이지
    const st = heroStar(opt.hero);
    if (st) { h.star = st; h.charge = Math.max(h.charge, STAR_TRAIT.first.charge); }
  }
  return s;
}

/* ---------- 밤 행렬 방어전(STORY.md 7.7 · PLAN.md 3.5) — mode 'raid' ----------
   정예 · 대왕 레벨(L5n)이 회차에서 처음 열리는 밤, 그 지역 터줏대감의 행렬이 마을로 온다. 행렬 k(1~12) · 회차 c로 30~45초 판을 만든다.
   - 판은 '기본 수비대'(raidtable.js 줄마다의 n · gun — 그때까지 직접 방어 보상을 수비대에 다 쓴 경우)로 만들고 보정 배수(mul)를 곱한다.
     실제 수비대가 기본보다 크면 그만큼 쉽고, 작으면 어렵다(판은 수비대를 따라 커지지 않는다).
   - s.L = 우두머리 그림의 레벨(그 지역 정예 L10i+5, 마지막 행렬은 L60 대왕) — 렌더러가 지역 그림 · 왕관을 고른다.
     게이트는 캠페인 것(CHUNK.gate), 위협은 방어전 전용(RAID_CHUNK)으로만 만든다 — 캠페인 · 원정의 배치 · 난수는 그대로.
   - 분대 = 수비대: 시작 병력(다친 사람 빼고) · 총(화력 단계) · 방탄(잃는 병사 ÷(1 + armor × 단계)) · 병과 조(저격 · 중화기 · 의무 = 특수병,
     공병 = 앞의 손실을 먼저 받는 아군 바리케이드) · 대장(덱의 대장 — 레벨 · 성과 상관없이 Lv3). 강화 · 탄종 · 지원은 들지 않는다.
   - 상태: s.mode = 'raid', s.raid = { k, c, armor, wall } — 방어전 판에만 있다(캠페인 · 원정 해시 그대로) */
export const RAID = {
  n: 12,
  kinds: ['drill', 'brute', 'rush', 'elite', 'split', 'toxic', 'ambush', 'horde', 'mix', 'mix', 'mix', 'king'],
  // 첫 게이트 줄 → 위협 청크 셋(대왕 넷) → 마지막 게이트 줄(×2 하나) → 우두머리. 30~45초(STORY.md 7.7 — 회차마다 12번이라 짧게)
  plan: {
    drill: ['drill', 'drill', 'drill'],
    brute: ['bruteLine', 'wave', 'bruteLine'],
    rush: ['rush', 'wave', 'rush'],
    elite: ['spit', 'elite', 'elite'],
    split: ['split', 'spit', 'split'],
    toxic: ['toxic', 'spit', 'toxic'],
    ambush: ['ambush', 'wave', 'ambush'],
    horde: ['horde', 'bruteLine', 'horde'],
    king: ['horde', 'ambush', 'toxic', 'elite'],
  },
  mixOf: { 9: 2, 10: 2, 11: 3 },   // 겹침: 앞의 행렬(거구 ~ 큰 무리) 몇을 섞나
  gate: 1.2,               // 게이트 줄이 노리는 골든 패스 성장(줄마다 — 방어전 게이트는 함정 없이 조금 키운다)
  heroLv: 3,               // 대장은 레벨 · 성과 상관없이 Lv3 몫
  gunMax: 10,              // 공용 장비 단계 상한
  armor: 0.05,             // 방탄 한 단계: 잃는 병사 ÷(1 + 0.05 × 단계)
  wall: 0.05,              // 공병조: 아군 바리케이드가 먼저 받는 병사 = 시작 병력 × 0.05 × 등급(2명 이상)
  spLv: [1, 1, 2, 2, 3],   // 병과 조 등급 → 특수병 레벨
  bossM: 0.6, bossKill: 6, bossC: 1.4,   // 우두머리 체력 = 골든 도착 병력 × bossM의 화력 × bossKill초, 닿기까지 bossC × bossKill초
  cycStep: 1.6,            // 표에 없는 회차: 표의 마지막 회차 줄 × cycStep^(넘친 회차 수)
  bossKill2: 4.5,          // 단계 6: 2회차부터는 우두머리 패턴 · 좁은 몸이 들어 우두머리전이 길다 — 기준 시간을 4.5초로
  bossPow: 0.6,            // 단계 6: 우두머리 체력은 보정 배수의 mul^0.6만 따른다(2 · 3회차 판이 45초를 넘지 않게)
  // 단계 6(STORY.md 7.2): 2회차부터 — 판 규칙은 그 회차의 것(physOf · 우두머리 패턴 cycBoss), 그 장까지 배운 적 둘을 졸개 every마리에 하나씩, 변이 mutN개
  learnFoes: ['bomb', 'shield', 'cart', 'leap', 'heal', 'firez', 'mole', 'ice'],
  learnEvery: 6, learnMax: 2,
  muts: ['armor', 'rush', 'tunnel', 'sawroad', 'thieves', 'rollroad', 'minefield', 'fireroad'],   // 판을 만들 때 걸 수 있는 변이(roster.MUTATIONS — 1단계)
  mutN: (c) => (c >= 3 ? 2 : c === 2 ? 1 : 0),   // 2회차 하나 · 순찰(메아리 행렬) 둘
  // 단계 6: 복구 의뢰(STORY.md 7.8 — 마을 안 아주 짧은 판): 게이트 · 졸개 무리 · 게이트, 위협은 그 행렬 판의 fixMul, 우두머리는 짧게
  fix: { plan: ['gate', 'drill', 'gate'], mul: 0.55, bossKill: 4 },
  // 단계 6(STORY.md 7.4): 시설 · 소모품의 판 효과 — newRaid 옵션이 있을 때만(없으면 판 그대로)
  fac: { wall: 0.05, lamp: 0.035, flare: 0.15, guardN: 0.1 },
};

/* 병과 조 → 방어전의 특수병(공병 · 정찰은 특수병이 아니다 — 공병은 바리케이드, 정찰은 화면에서 행렬을 미리 보인다) */
export const RAID_SP = { sniper: 'sniper', heavy: 'rocket', medic: 'medic' };

export const raidK = (k) => clamp(Math.floor(k) || 1, 1, RAID.n);

/* 행렬 k의 경보 레벨(그 레벨이 처음 열리는 밤 — L5k−1 첫 클리어) */
export const raidL = (k) => 5 * raidK(k);

/* 우두머리 그림의 레벨: 경보 레벨이 속한 지역의 정예(L10i+5), 마지막 행렬은 L60 대왕 */
export const raidLook = (k) => (raidK(k) >= RAID.n ? 60 : 10 * Math.floor((raidL(k) - 1) / 10) + 5);

/* 방어전 표(raidtable.js — tools/raidtable.mjs가 만든다). 도구용: 통째로 바꾼다({ sim, rows: { 회차: { 행렬: { n, gun, armor, units, mul } } } }) */
let RAIDT = RAID_TABLE;

/* 행렬 (c, k)의 기본 수비대와 보정 배수. 표에 없는 회차는 표의 마지막 회차 줄 × cycStep^넘친 수, 표가 비면 초안 식 */
export function raidRow(c0, k0) {
  const c = Math.max(1, Math.floor(c0) || 1), k = raidK(k0);
  const T = RAIDT && RAIDT.sim === SIM && RAIDT.rows ? RAIDT.rows : {};
  if (T[c] && T[c][k]) return T[c][k];
  let top = 0;
  for (const key in T) if (+key < c && +key > top && T[key][k]) top = +key;
  if (top) { const r = T[top][k]; return { ...r, mul: (r.mul || 1) * Math.pow(RAID.cycStep, c - top) }; }
  return { n: 10 + 4 * (k - 1) + 30 * (c - 1), gun: Math.min(RAID.gunMax, 1 + Math.floor((k - 1) / 2) + 4 * (c - 1)), armor: Math.min(RAID.gunMax, 1 + Math.floor((k - 1) / 2) + 4 * (c - 1)), units: [], mul: 1 };
}

/* 행렬 k(회차 c)의 위협 청크 순서. 겹침(9~11)은 앞의 행렬 둘 · 셋을 회차마다 정해진 순서로 섞는다(raidMix) */
export function raidMix(k0, c = 1) {
  const k = raidK(k0);
  const kind = RAID.kinds[k - 1];
  if (kind !== 'mix') return [kind];
  return shuffle({ rs: hash(VERSION, 'raidmix', Math.max(1, c | 0), k) }, RAID.kinds.slice(1, 8)).slice(0, RAID.mixOf[k]);
}

export function raidPlan(k0, c = 1) {
  const k = raidK(k0);
  const kinds = raidMix(k, c);
  if (kinds.length === 1) return RAID.plan[kinds[0]].slice();
  const out = [];
  for (let i = 0; out.length < 3; i++) { const pl = RAID.plan[kinds[i % kinds.length]]; out.push(pl[Math.floor(i / kinds.length) % pl.length]); }
  return out;
}

function raidWave(lv, p, ng, foes, cap = LEAK_CAP.wave, len = 46) {
  return { len, ng: Math.max(1, ng - capLeak(foes, ng, p, lv.fireE, cap)) };
}

function raidElite(lv, g, p, z, ng, k) {
  const foes = spawnWave(lv, g, p, z + 26, ng, 0.9, { noBrute: true, noRunner: true });
  const pool = foes.filter((f) => f.kind === 'grunt').sort((a, b) => b.z - a.z || a.id - b.id);
  for (let i = clamp(Math.floor(pool.length / 3), 1, 3); i > 0 && pool.length > 1; i--) setElite(pool.splice((rand(g) * Math.min(4, pool.length)) | 0, 1)[0], k, ng);
  return raidWave(lv, p, ng, foes);
}

const raidBruteHp = (lv, ng) => Math.min(gruntHp(lv, ng) * BRUTE_X, BRUTE_CAP * ng * SOLDIER_HP);

/* 방어전 전용 위협 청크 — (lv, g, p, z, ng) → { len, ng }. 무리마다 골든 패스 손실 상한(capLeak)을 지킨다 */
const RAID_CHUNK = {
  drill(lv, g, p, z, ng) { return raidWave(lv, p, ng, spawnWave(lv, g, p, z + 26, ng, 1, { noBrute: true, noRunner: true })); },
  wave(lv, g, p, z, ng) { return raidWave(lv, p, ng, spawnWave(lv, g, p, z + 26, ng, 0.9, { noBrute: true })); },
  // 거구 좀비의 줄: 셋이 길을 가로질러 선다(사이는 분대보다 좁다 — 하나는 쏴서 뚫어야 한다)
  bruteLine(lv, g, p, z, ng) {
    const foes = [];
    for (let i = 0; i < 3; i++) foes.push(addFoe(lv, g, 'brute', -3.2 + 3.2 * i + U(g, -0.4, 0.4), z + 26 + U(g, 0, 4), raidBruteHp(lv, ng)));
    for (const f of spawnWave(lv, g, p, z + 34, ng, 0.35, { noBrute: true, noRunner: true })) foes.push(f);
    return raidWave(lv, p, ng, foes);
  },
  // 질주 떼: 길 양 가장자리에서 비스듬히 파고든다
  rush(lv, g, p, z, ng) {
    const hp = gruntHp(lv, ng) * 0.55;
    const rn = clamp(Math.round(7 * p.pressure), 4, 12);
    const foes = [];
    for (let i = 0; i < rn; i++) foes.push(addFoe(lv, g, 'runner', (i % 2 ? -1 : 1) * U(g, 4.1, 4.6), z + 18 + i * 1.8, hp));
    for (const f of spawnWave(lv, g, p, z + 30, ng, 0.3, { noBrute: true, noRunner: true })) foes.push(f);
    return raidWave(lv, p, ng, foes);
  },
  // 정예 우두머리(큰 거구) + 독침 엄호 + 졸개
  elite(lv, g, p, z, ng) {
    const D = threatD(lv, ng);
    const foes = [addFoe(lv, g, 'brute', U(g, -1.5, 1.5), z + 34, raidBruteHp(lv, ng))];
    for (const sd of [-1, 1]) addFoe(lv, g, 'spit', sd * U(g, 2.6, 3.6), z + 42 + U(g, -2, 2), 0.5 * D);
    for (const f of spawnWave(lv, g, p, z + 26, ng, 0.5, { noBrute: true, noRunner: true })) foes.push(f);
    const r = raidWave(lv, p, ng, foes, LEAK_CAP.wave, 50);
    return { len: r.len, ng: Math.max(1, r.ng - Math.ceil(ng * 0.03)) };
  },
  spit(lv, g, p, z, ng) { return CHUNK.spit(lv, g, p, z, ng); },
  split(lv, g, p, z, ng) { return raidElite(lv, g, p, z, ng, 'split'); },
  toxic(lv, g, p, z, ng) { return raidElite(lv, g, p, z, ng, 'toxic'); },
  // 매복: 정면은 적고, 옆에서 늦게 파고드는 질주 · 독침
  ambush(lv, g, p, z, ng) {
    const hp = gruntHp(lv, ng) * 0.55;
    const front = spawnWave(lv, g, p, z + 30, ng, 0.35, { noBrute: true, noRunner: true });
    const per = clamp(Math.round(3 * p.pressure), 2, 6);
    for (const sd of [-1, 1]) for (let i = 0; i < per; i++) front.push(addFoe(lv, g, 'runner', sd * U(g, 4.1, 4.6), z + 12 + i * 3 + U(g, -1, 1), hp, { home: 1.7, homeDist: 26, flank: true }));
    for (const sd of [-1, 1]) addFoe(lv, g, 'spit', sd * U(g, 3.2, 3.9), z + 44 + U(g, -2, 2), 0.5 * threatD(lv, ng), { flank: true });
    lv.marks.push({ t: 'surge', z });
    return raidWave(lv, p, ng, front, LEAK_CAP.surge, 50);
  },
  // 큰 무리: 졸개 대군 + 거구
  horde(lv, g, p, z, ng) {
    const foes = spawnWave(lv, g, p, z + 26, ng, 1.5, { noRunner: true, noBrute: true });
    foes.push(addFoe(lv, g, 'brute', U(g, -3, 3), z + 36, raidBruteHp(lv, ng)));
    return raidWave(lv, p, ng, foes, LEAK_CAP.surge);
  },
};

/* 행렬 k · 회차 c의 판(레벨 한 판과 같은 모양의 객체). 같은 (k, c, 표) → 같은 판 */
/* 2회차부터의 행렬(STORY.md 7.2): 그 장까지 배운 적(2회차 — 경보 레벨 앞에서 배운 것, 3회차부터 다) 가운데 둘, 변이 mutN개. 같은 (k, c) → 늘 같다.
   { learn: 아는 것(2회차 — LEARN_IDS 순, 다 알면 null), foes: [적 id], muts: [변이 id] } — 1회차는 null */
export function raidTwist(k0, c0 = 1) {
  const k = raidK(k0), c = Math.max(1, Math.floor(c0) || 1);
  if (c < 2) return null;
  const L = raidL(k);
  const knows = (id) => c > 2 || LEARN[id].L < L;
  const g = { rs: hash(VERSION, 'raidtwist', Math.min(c, 3), k) };
  const foes = shuffle(g, RAID.learnFoes.filter(knows)).slice(0, RAID.learnMax);
  const muts = shuffle(g, RAID.muts.filter((id) => !MUT_NEED[id] || knows(MUT_NEED[id]))).slice(0, RAID.mutN(c));
  return { learn: c > 2 ? null : learnList(LEARN_IDS.filter(knows)), foes, muts };
}

/* 배운 적: 졸개 learnEvery마리에 하나를 차례로 그 적으로(자폭 = 달려오는 몸, 도약 = 체력 ×) */
function raidLearn(lv, ids) {
  if (!ids.length) return;
  let i = 0;
  for (const f of lv.foes) {
    if (f.kind !== 'grunt' || f.elite) continue;
    if (++i % RAID.learnEvery) continue;
    const id = ids[(i / RAID.learnEvery - 1) % ids.length];
    if (id === 'bomb') { const B = FOE2.bomb; Object.assign(f, { kind: 'runner', r: FOE_BASE.runner.r, spd: B.spd, home: B.home, homeDist: FOE_BASE.runner.homeDist, elite: 'bomb' }); f.hp = f.max = Math.max(1, Math.round(f.hp * B.hp)); }
    else if (id === 'leap') { f.elite = 'leap'; f.hp = f.max = Math.max(1, Math.round(f.hp * FOE2.leap.hp)); }
    else f.elite = id === 'heal' ? 'healer' : id;
  }
}

/* 변이(1단계) — 무한모드 mutSeg와 같은 모양을 판을 만들 때 건다 */
function raidMutate(lv, g, ids, n0) {
  const M = MUTATIONS;
  const on = (id) => ids.includes(id);
  if (on('armor') || on('rush') || on('tunnel')) {
    let i = 0;
    for (const f of lv.foes) {
      if (f.kind !== 'grunt' || f.elite) continue;
      i++;
      if (on('armor') && i % M.armor.every[0] === 0) f.elite = 'shield';
      else if (on('rush') && i % M.rush.every[0] === 1) { f.elite = 'leap'; f.hp = f.max = Math.max(1, Math.round(f.hp * FOE2.leap.hp)); }
      else if (on('tunnel') && i % M.tunnel.every[0] === 2) f.elite = 'mole';
    }
  }
  // 방어전은 게이트 줄이 둘뿐이라 변이마다 줄을 새로 고른다(같은 변이 안에서는 겹치지 않게)
  let rows = [];
  const fresh = () => { rows = lv.rows.filter((r) => r.src === 'gate' && r.z > 40 && r.z < lv.arenaZ - 14); return true; };
  const pickRow = () => (rows.length ? rows.splice(Math.floor(rand(g) * rows.length), 1)[0] : null);
  if (on('sawroad') && fresh()) for (let i = 0; i < M.sawroad.n[0]; i++) { const r = pickRow(); if (!r) break; lv.saws.push({ id: lv.nextId++, z: r.z - 7, x: U(g, -ROAD + 0.6, ROAD - 0.6), xa: -ROAD + 0.6, xb: ROAD - 0.6, spd: 5, dir: rand(g) < 0.5 ? 1 : -1, w: 1.1, trap: 1 }); }
  if (on('thieves') && fresh()) for (let i = 0; i < M.thieves.n[0]; i++) {
    const r = pickRow(); if (!r) break;
    let ci = -1; r.cells.forEach((cl, j) => { if (cl.op === 'add' && cl.v > 0 && (ci < 0 || cl.v > r.cells[ci].v)) ci = j; });
    if (ci < 0) continue;
    const cl = r.cells[ci], T = FOE2.thief, hp = Math.max(1, Math.round(dps(n0, 0, lv.fireE || 0) * T.hp));
    lv.foes.push({ id: lv.nextId++, kind: 'grunt', x: (cl.x0 + cl.x1) / 2, z: r.z - T.ahead, hp, max: hp, alive: true, awake: false, hitT: -9, cd: 0, seed: (rand(g) * 1000) | 0, ...FOE_BASE.grunt, spd: 0, home: 0, homeDist: 0, elite: 'thief', row: r.id, ci });
  }
  if (on('rollroad') && fresh()) for (let i = 0; i < M.rollroad.n[0]; i++) { const r = pickRow(); if (!r) break; const x = laneC(Math.floor(rand(g) * 3)); lv.props.push({ id: lv.nextId++, kind: 'drum', x0: x - 0.45, x1: x + 0.45, z: r.z + 8, hp: 5, max: 5, alive: true, hitT: -9, roll: TRAP3.roll.v }); }
  if (on('minefield') && fresh()) for (let i = 0; i < M.minefield.n[0]; i++) {
    const r = pickRow(); if (!r) break;
    const K = TRAP3.mine, z = r.z + 12, gx = -ROAD + K.gap / 2 + 0.2 + rand(g) * (2 * ROAD - K.gap - 0.4);
    for (let x = -ROAD + 0.4; x <= ROAD - 0.4; x += K.step) if (Math.abs(x - gx) > K.gap / 2) (lv.mines || (lv.mines = [])).push({ x, z });
  }
  if (on('fireroad') && fresh()) for (let i = 0; i < M.fireroad.n[0]; i++) { const r = pickRow(); if (!r) break; const side = rand(g) < 0.5 ? -1 : 1; (lv.fires || (lv.fires = [])).push({ x: side * ROAD / 2, z: r.z + 10, w: ROAD, len: TRAP3.fire.len }); }
}

/* 행렬 k · 회차 c의 판. opt.fix = 복구 의뢰(STORY.md 7.8 — 아주 짧은 판)
   RCAP: 판 중 step이 바꾸므로 만들 때마다 그 판의 몸으로 건다(2회차부터 좁은 몸 — buildLevel과 같다). 앞서 돈 판에 따라 판이 달라지지 않게 */
export function buildRaid(k0, c0 = 1, opt = {}) {
  const prev = RCAP;
  RCAP = !(opt && opt.fix) && Math.floor(c0) >= 2 ? BUILD.narrow : R_MAX;
  try { return buildRaid0(k0, c0, opt); } finally { RCAP = prev; }
}

function buildRaid0(k0, c0, opt) {
  const k = raidK(k0), c = Math.max(1, Math.floor(c0) || 1);
  const fix = !!(opt && opt.fix);
  const row = raidRow(c, k);
  const look = raidLook(k);
  const p = levelParams(look);
  p.raid = k;
  p.maxMul = 1;   // 마지막 게이트 줄의 ×2 하나
  p.bossKill = fix ? RAID.fix.bossKill : c >= 2 ? RAID.bossKill2 : RAID.bossKill;
  p.bossWalk = BOSS_WALK_DIST / (RAID.bossC * p.bossKill);
  p.boss = { mode: 'raid', m: RAID.bossM, c: RAID.bossC };
  const tw = fix ? null : raidTwist(k, c);
  const threats = fix ? RAID.fix.plan.slice(1, -1) : raidPlan(k, c);
  const plan = ['gate', ...threats, 'gate'];
  p.chunks = plan.length;
  const n0 = Math.max(1, Math.round(row.n) || 1), FE = clamp(row.gun | 0, 0, RAID.gunMax);
  const mul = (row.mul > 0 ? row.mul : 1) * (fix ? RAID.fix.mul : 1);
  const g = fix ? { rs: hash(VERSION, 'raidfix', c, k) } : { rs: hash(VERSION, 'raid', c, k) };
  const lv = {
    L: look, attempt: 0, seed: fix ? hash(VERSION, 'raidfix-run', c, k) : hash(VERSION, 'raid-run', c, k), speed: p.speed, params: p, tag: p.tag,
    rows: [], foes: [], props: [], saws: [], plan, golden: [], chunks: [], nextId: 1,
    arenaZ: 0, bossHp: 0, par: 0, arrive: 0, helpStart: 0,
    startE: n0, fireE: FE, heroE: null, marks: [], bare: true, raid: { k, c, mul },
  };
  if (fix) lv.raid.fix = 1;
  if (tw) { lv.cycle = c; if (tw.learn) lv.learn = tw.learn; lv.raid.foes = tw.foes; lv.raid.muts = tw.muts; }   // 2회차부터: 그 회차의 판 규칙 · 우두머리 패턴(newGame → s.cyc · s.learn)
  lv.force = new Set();
  const ctx = { mulLeft: p.maxMul, reserve: 1, lessBad: look >= UNLOCK.div ? 1 : 0, late: false, last: false, force: lv.force, hold: [0, 0, 0], rows3: 0, mid3: 0, rows: 0 };
  let z = 34, ng = n0;
  for (let i = 0; i < plan.length; i++) {
    ctx.late = i >= plan.length - 2;
    ctx.last = i === plan.length - 1;
    lv.thr = 1;
    lv.wm = 1;
    lv.gh = p.gruntBase;
    const t = ng * RAID.gate;
    const rowsBefore = lv.rows.length, foesBefore = lv.foes.length;
    const r = plan[i] === 'gate' ? CHUNK.gate(lv, g, p, z, ng, t, ctx) : RAID_CHUNK[plan[i]](lv, g, p, z, ng);
    for (let j = foesBefore; j < lv.foes.length; j++) {
      const f = lv.foes[j];
      if (f.kind === 'brute') f.hp = f.max = Math.max(1, Math.min(f.hp, Math.floor(BRUTE_CAP * ng * SOLDIER_HP)));
    }
    ctx.rows = lv.rows.length;
    lv.chunks.push({ kind: plan[i], z, len: r.len, ng, rows: lv.rows.length - rowsBefore, thr: 1 });
    z += r.len;
    ng = Math.max(1, Math.round(r.ng));
    lv.golden.push(ng);
  }
  lv.arenaZ = z + 12;
  for (const r of lv.rows) for (const cl of r.cells) if (cl.cap0 != null) { cl.cap = cl.cap0; delete cl.cap0; }   // 높인 끝(MAX 칸)은 쓰지 않는다
  if (tw) { raidLearn(lv, tw.foes); raidMutate(lv, { rs: hash(VERSION, 'raidmut', Math.min(c, 3), k) }, tw.muts, n0); }
  if (mul !== 1) {   // 보정 배수: 적 · 벽 · 상자 체력(게이트 숫자는 그대로)
    for (const f of lv.foes) f.hp = f.max = Math.max(1, Math.round(f.hp * mul));
    for (const pr of lv.props) pr.hp = pr.max = Math.max(1, Math.round(pr.max * mul));
  }
  lv.foes.sort((a, b) => a.z - b.z || a.id - b.id);
  delete lv.force;
  delete lv.thr;
  delete lv.wm;
  delete lv.gh;
  const Gn = lv.golden[lv.golden.length - 1] || n0;
  lv.arrive = Gn;
  lv.bossHp = Math.max(30, Math.round(dps(Gn * RAID.bossM, 0, FE) * p.bossKill * bossHitFrac(Gn) * Math.pow(mul, RAID.bossPow) * (fix ? 1 : row.boss || 1)));   // row.boss: 45초를 넘던 칸만(raidtable.mjs)
  lv.missing = [];
  return lv;
}

/* 방어전 한 판의 상태. opt: { k, c, n(나가는 병력 — 다친 사람 빼고), gun, armor(공용 장비 단계), units: [{ cls, grade }](다치지 않은 병과 조), lead: { id }(덱의 대장) } */
/* 단계 6 선택 옵션(STORY.md 7.4 — 없으면 판 그대로): fix(복구 의뢰 판), fire(탄약고 · 탄약 — 화력 +), wall(바리케이드 — 앞의 손실을 먼저 받는 수, 공병조에 더한다),
   lamp(조명등 단계 — 적 · 벽 · 상자 체력 −lamp × 3.5%), medic(의무실 — 의무병 Lv1로 시작), guardN(임시 경비 — 시작 병력 +10%), flare(조명탄 — 우두머리 체력 −15%), armorUp(모래주머니 — 방탄 +) */
export function newRaid(opt = {}) {
  const dr=opt.fixedFront===true&&!opt.fix&&Array.isArray(opt.facilities)&&opt.facilities.some(f=>f&&f.level>0);
  if(dr)opt={...opt,fire:opt.facilityAmmo??0,wall:0,lamp:0,medic:0};
  const lv = buildRaid(opt.k, opt.c, { fix: !!opt.fix });
  const F = RAID.fac;
  const n1 = clamp(Math.floor(Number(opt.n)) || 1, 1, MAX_N);
  const n = opt.guardN ? Math.min(MAX_N, n1 + Math.max(1, Math.round(n1 * F.guardN))) : n1;
  const lead = opt.lead && HEROES[opt.lead.id] ? { id: opt.lead.id, lv: RAID.heroLv } : null;
  const fire = clamp(Math.floor(Number(opt.gun)) || 0, 0, RAID.gunMax) + clamp(Math.floor(Number(opt.fire)) || 0, 0, 5);
  const s = newGame(lv, { start: n, fire, hero: lead });
  s.mode = 'raid';
  s.raid = { k: lv.raid.k, c: lv.raid.c, armor: clamp(Math.floor(Number(opt.armor)) || 0, 0, RAID.gunMax) + clamp(Math.floor(Number(opt.armorUp)) || 0, 0, 5), wall: 0 };
  if (lv.raid.fix) s.raid.fix = 1;
  const lamp = clamp(Math.floor(Number(opt.lamp)) || 0, 0, 3);
  if (lamp) { const m = 1 - F.lamp * lamp; for (const f of s.foes) f.hp = f.max = Math.max(1, Math.round(f.hp * m)); for (const pr of s.props) if (pr.max > 0) pr.hp = pr.max = Math.max(1, Math.round(pr.max * m)); }
  if (opt.flare) s.bossHp = Math.max(30, Math.round(s.bossHp * (1 - F.flare)));
  // 병과 조: 병과마다 가장 높은 등급의 조 하나(저격 → 중화기 → 의무 차례로 SP_MAX까지), 공병은 바리케이드
  const best = {};
  for (const u of Array.isArray(opt.units) ? opt.units : []) {
    if (!u || typeof u !== 'object') continue;
    const gr = clamp(Math.floor(Number(u.grade)) || 1, 1, RAID.spLv.length);
    if (!(best[u.cls] >= gr)) best[u.cls] = gr;
  }
  const spUp = opt.spUp && typeof opt.spUp === 'object' ? opt.spUp : {};   // 망원경 · 예비 탄통: 그 병과 특수병 +1레벨
  for (const cls of Object.keys(RAID_SP)) if (best[cls] && s.squad.sp.length < SP_MAX) s.squad.sp.push({ id: s.nextId++, k: RAID_SP[cls], cd: 0.6, lv: Math.min(spLvMax(s), RAID.spLv[best[cls] - 1] + (spUp[cls] ? 1 : 0)) });
  if (opt.medic && !best.medic && s.squad.sp.length < SP_MAX) s.squad.sp.push({ id: s.nextId++, k: 'medic', cd: 0.6, lv: 1 });
  if (best.engineer) s.raid.wall = Math.max(2, Math.round(n * RAID.wall * best.engineer));
  const wl = clamp(Math.floor(Number(opt.wall)) || 0, 0, 3);
  if (wl) s.raid.wall += Math.max(2, Math.round(n * F.wall * wl));
  if (opt.fixedFront === true && !s.raid.fix) initRaidFront(s, lamp, lv);
  if(dr)s.raid.facilities=resolveFacilityLayout(opt.facilities);
  return s;
}

/* D8: opt-in candidate, stationary world. The legacy raid table remains a
   comparison baseline, not a measured fixed-front difficulty table. */
const RAID_FRONT = Object.freeze({ spawnZ: 36, lineZ: -2 });

// D8: all 36 independently verified candidates (Test B, #117 comment 7506558825).
// Separate from RAID_TABLE: legacy raid/automatic defense must not inherit these.
const RAID_FRONT_TUNE = Object.freeze({
  '1:1': Object.freeze({ wave: 1.23, boss: 1.1 }),
  '1:2': Object.freeze({ wave: 2.2, boss: 1 }),
  '1:3': Object.freeze({ wave: 2, boss: 1 }),
  '1:4': Object.freeze({ wave: 1.487, boss: 1 }),
  '1:5': Object.freeze({ wave: 1.33, boss: 1 }),
  '1:6': Object.freeze({ wave: 2.2, boss: 1 }),
  '1:7': Object.freeze({ wave: 0.975, boss: 1 }),
  '1:8': Object.freeze({ wave: 3.05, boss: 1 }),
  '1:9': Object.freeze({ wave: 2.288, boss: 1 }),
  '1:10': Object.freeze({ wave: 1.538, boss: 1 }),
  '1:11': Object.freeze({ wave: 1.104, boss: 1 }),
  '1:12': Object.freeze({ wave: 2.288, boss: 1 }),
  '2:1': Object.freeze({ wave: 1.937, boss: 1 }),
  '2:2': Object.freeze({ wave: 1.945, boss: 1 }),
  '2:3': Object.freeze({ wave: 1.45, boss: 1.15 }),
  '2:4': Object.freeze({ wave: 1.35, boss: 1 }),
  '2:5': Object.freeze({ wave: 1.276, boss: 1 }),
  '2:6': Object.freeze({ wave: 1.6, boss: 1 }),
  '2:7': Object.freeze({ wave: 1.19, boss: 1 }),
  '2:8': Object.freeze({ wave: 2.218, boss: 1 }),
  '2:9': Object.freeze({ wave: 2.897, boss: 1 }),
  '2:10': Object.freeze({ wave: 1.538, boss: 1 }),
  '2:11': Object.freeze({ wave: 1.246, boss: 1 }),
  '2:12': Object.freeze({ wave: 2.388, boss: 1 }),
  '3:1': Object.freeze({ wave: 1.119, boss: 0.65 }),
  '3:2': Object.freeze({ wave: 1.672, boss: 0.38 }),
  '3:3': Object.freeze({ wave: 1.116, boss: 1 }),
  '3:4': Object.freeze({ wave: 1.122, boss: 1 }),
  '3:5': Object.freeze({ wave: 1.177, boss: 1.3 }),
  '3:6': Object.freeze({ wave: 1.321, boss: 1 }),
  '3:7': Object.freeze({ wave: 1.069, boss: 1 }),
  '3:8': Object.freeze({ wave: 1.785, boss: 1.1 }),
  '3:9': Object.freeze({ wave: 1.538, boss: 1 }),
  '3:10': Object.freeze({ wave: 1.538, boss: 1 }),
  '3:11': Object.freeze({ wave: 1.35, boss: 1 }),
  '3:12': Object.freeze({ wave: 1.735, boss: 0.7 }),
});

function raidFrontTuning(c, k) {
  const key = Math.max(1, Math.floor(c) || 1) + ':' + raidK(k);
  // Offline raidtable.mjs can supply a candidate via the existing useRaid hook.
  const override = raidRow(c, k).front;
  if (override && Number.isFinite(override.wave) && override.wave > 0 &&
      Number.isFinite(override.boss) && override.boss > 0) return { wave: override.wave, boss: override.boss };
  return { ...(RAID_FRONT_TUNE[key] || { wave: 1, boss: 1 }) };
}

function initRaidFront(s, lamp, lv) {
  const first = Math.min(...lv.foes.map(f => f.z)), last = Math.max(...lv.foes.map(f => f.z));
  const bossAt = s.arenaZ / s.speed;
  // Provisional stationary-wave budget, independent of the player's current upgrades.
  // Preserve the lamp/flare reductions and the old wave composition, not the runner HP budget.
  const ref = raidRow(s.raid.c, s.raid.k), refD = dps(ref.n, 0, ref.gun);
  const raw = lv.foes.reduce((n, f) => n + f.hp, 0);
  const p = Math.min(1, Math.max(0, (ref.n - 10) / 161));
  const tune = raidFrontTuning(s.raid.c, s.raid.k);
  const scale = refD * (12 + 18 * p) / Math.max(1, raw) * tune.wave;
  s.bossHp = Math.max(30, Math.round(s.bossHp * refD * (6 + 2 * p) / lv.bossHp * tune.boss));
  s.bossRef = ref.n;
  const pending = s.foes.map((f) => {
    const at = 0.5 + (f.z - first) / Math.max(1, last - first) * (bossAt - 11);
    const hp = Math.max(1, Math.round(f.hp * scale));
    const foe = { ...f, hp, max: hp, z: RAID_FRONT.spawnZ, awake: true, spd: f.kind === 'spit' ? 4 : f.spd + 2 };
    // Gate thieves have no gate to steal from; retain the enemy as a normal advancing grunt.
    if (foe.elite === 'thief') { delete foe.elite; delete foe.row; delete foe.ci; foe.spd = FOE_BASE.grunt.spd + 2; }
    return { at, foe };
  }).sort((a, b) => a.at - b.at || a.foe.id - b.foe.id);
  s.raid.front = { pending, bossAt: s.arenaZ / s.speed, spawnZ: RAID_FRONT.spawnZ, lineZ: RAID_FRONT.lineZ, lamp };
  s.squad.z = 0;
  s.squad.vz = 0;
  s.stopZ = 0;
  // No travelling gates or road traps. Candidate difficulty requires independent calibration.
  s.rows = []; s.foes = []; s.props = []; s.saws = []; s.marks = [];
  delete s.mines; delete s.flames; delete s.rocks; delete s.winds;
}

function emit(s, e) { s.ev.push(e); }

/* 병사를 잃는다. 게이트·톱날이 아닌 손실은 보리 스킬로 줄고, 일부는 회복 풀(의무병·보리)로 간다.
   한 번에 크게 맞거나 내려찍기에 맞으면 가장 늦게 온 특수병이 쓰러진다. */
/* 플레이 기록 v2(39.10): 이번 구간에 잃은 병력·게이트 득실·보스 앞 병력 */
function segAcc(s) { const st = s.stats; return st.cur || (st.cur = { lost: 0, gate: 0, nb: 0 }); }

function logX(s) { const st = s.stats; return st.x || (st.x = { at: {}, dmgT: {}, tl: [], tlN: 0 }); }

function lxWhere(s) { const e = s.endless, ar = s.phase === 'arena'; if (e) return 's' + e.seg + (ar ? 'b' : ''); return ar ? 'boss' : 'z' + Math.floor(Math.max(0, s.squad.z) / 25) * 25; }

function lxAt(s) { const X = logX(s), w = lxWhere(s); const a = X.at[w] || (X.at[w] = { t0: Math.round(s.t * 10) / 10, t1: 0, lost: {}, gain: {}, dmg: {}, kill: 0, hit: {} }); a.t1 = Math.round(s.t * 10) / 10; return a; }

const lxAdd = (m, k, v) => { m[k] = (m[k] || 0) + v; };

/* 이 판에서 그 효과(fx)를 가진 펫(없으면 null). 여러 마리면 첫 마리 s.pet, 그다음 s.pets — 펫마다 제 난수 흐름 */
export const PET_TEAM_MAX = 3;

/* 이 판의 펫 모두(첫 마리부터) */
export const petsOf = (s) => (s && s.pet ? (s.pets ? [s.pet, ...s.pets] : [s.pet]) : []);

/* 그 병과 특수병의 레벨(없으면 0) */
function spLv(q,k){return q.sp.find(o=>o.k===k)?.lv??0;}

/* 병사가 너무 적으면 특수병이 떠난다 */
function escort(s){const q=s.squad;while(q.sp.length && q.n<spEscort(s)*q.sp.length){const m=q.sp.pop();if(s.endless?.bld&&!s.endless.bld.down.some(x=>x.k===m.k))s.endless.bld.down.push({k:m.k,lv:m.lv});}}

/* 특수병 합류. 같은 병과가 이미 있으면 그 특수병의 레벨이 오른다(SIM 9, Lv3까지 — 새 자리·호위 병사는 필요 없다).
   Lv3인 같은 병과·자리 초과·호위 병사 부족이면 병사로 바꿔 준다(spFull.why: 'max' | 'full' | 'escort') */
// Detached G02 roster candidate only. The product applies the resulting loadout through BR commands.
function addSpecial(s,k,via,x,z,mul=0){
  const q=s.squad,m=q.sp.find(o=>o.k===k),cap=spMax(s);
  if(m&&m.lv<spLvMax(s)){m.lv=Math.min(spLvMax(s),lvNext(m.lv));return;}
  if(m||q.sp.length>=cap||q.n<spEscort(s)*(q.sp.length+1)){
    const base=Math.max(5,nice(.12*q.n));
    gain(s,mul?Math.max(1,Math.round(base*mul)):base,x,z,'spFull');return;
  }
  const lv=relicOn(s,'fourth')&&q.sp.length===SP_MAX?RELICS.fourth.lv:labOn(s,'sp2')&&(s.stats.spGot|0)<LAB.spN?LAB.sp:1;
  q.sp.push({id:s.nextId++,k,cd:0,lv});
  s.stats.spGot++;
  clearDownedSpecial(s,k);
}

function gain(s, k, x, z, why) {
  const q = s.squad;
  const before = q.n;
  q.n=Math.min(nMax(s),q.n+k);
  s.stats.gained += q.n - before;
  if (q.n > before) lxAdd(lxAt(s).gain, why || '?', q.n - before);   // 플레이 기록 v3
  q.peak = Math.max(q.peak, q.n);
  emit(s, { t: 'gain', n: q.n - before, why, x: x ?? q.x, z: z ?? q.z });
}

/* 분대 중심이 지나는 칸. 경계 위(출발 자리 x=0 포함)는 왼쪽 칸 — 화면의 칸 강조도 같은 규칙을 쓴다 */
export function pickCell(row,x){let idx=0;for(let i=1;i<row.cells.length;i++)if(x>row.cells[i].x0)idx=i;return idx;}

export const SPIT_R = 1.2;

/* 개편 판 보스가 이 구간에 쓰는 패턴(23절 — 시드·구간으로 정해진다, 숨은 난수 없음): [{ k, up }]. 개편 판이 아니면 [].
   1바퀴(1~5구간)는 BUILD.bossPat.order 순서로 하나씩(1구간 = 내려찍기 — 바탕 그대로), 2바퀴는 같은 순서의 간격 단축판(up 1),
   3바퀴는 범위 확대판(up 2)을 시드로 섞은 순서, 4바퀴부터 둘 다(up 3)를 바퀴마다 섞은 순서. 대왕(6의 배수)은 그 바퀴의 판으로 다섯 다 */
export const bossPats = (s) => (s.endless ? bossPatsAt(s, s.endless.seg) : cycBoss(s).pats);

/* 72절: 캠페인 2회차부터의 보스 패턴 { pats, king } — 보통 · 쉼 레벨은 예전처럼 내려찍기 · 졸개만. 보스 레벨(5의 배수)은
   2회차가 그 레벨에 가르치는 패턴 하나(LEARN boss — 연속 내려찍기 · 드럼통 굴리기 · 불 뿌리기도 한 패턴으로), 대왕 문턱을 배운 뒤의 매우 어려움(10의 배수)은 대왕
   (배운 패턴 다 — 문턱마다 둘씩, 연속을 배웠으면 내려찍기에 간격 강화 비트), 그 밖의 보스 레벨은 배운 패턴 하나를 레벨로 돌려 쓴다(CYC_BOSS.rot).
   3회차부터는 다 안다(가르치는 레벨 없이 섞는다 — 매우 어려움은 늘 대왕) */
const CYC_BOSS = { rot: ['volley', 'charge', 'line', 'wide', 'double', 'drumroll', 'firespray'] };

function cycBoss(s) {
  const none = { pats: [], king: false };
  if (!s || s.endless || !(s.cyc >= 2)) return none;
  const L = s.L, tag = levelTag(L).tag;
  if (tag !== 'hard' && tag !== 'super') return none;
  const teach = s.cyc === 2 ? LEARN_IDS.find((id) => LEARN[id].boss && LEARN[id].L === L) : null;
  if (teach && teach !== 'king') return { pats: [{ k: teach, up: 0 }], king: false };
  if (tag === 'super' && knS(s, 'king')) {
    let sp = BUILD.bossPat.order.filter((k) => k !== 'slam' && knS(s, k)).concat(['drumroll', 'firespray'].filter((k) => knS(s, k)));
    // 대왕을 처음 가르치는 L30은 1바퀴 순서 그대로, 그 뒤는 레벨마다 섞는다(문턱 셋이라 넷까지만 나온다). 4회차부터는 3회차의 순서(배치처럼 — prepareCycle)
    if (!teach) sp = shuffle({ rs: hash(VERSION, 'cycKing', Math.min(s.cyc, 3), L) }, sp);
    return { pats: [{ k: 'slam', up: knS(s, 'double') ? 1 : 0 }, ...sp.map((k) => ({ k, up: 0 }))], king: true };
  }
  const pool = CYC_BOSS.rot.filter((k) => knS(s, k));
  return pool.length ? { pats: [{ k: pool[Math.floor(L / 5) % pool.length], up: 0 }], king: false } : none;
}

export function bossPatsAt(s, k) {
  const e = s.endless;
  if (!e || !e.bld) return [];
  const n = Math.max(1, Math.floor(k));
  const loop = Math.floor((n - 1) / 6), pos = (n - 1) % 6;
  const up = loop === 0 ? 0 : loop === 1 ? 1 : loop === 2 ? 2 : 3;
  const order = loop < 2 ? BUILD.bossPat.order.slice() : shuffle({ rs: hash(VERSION, 'bosspat', e.seed >>> 0, loop) }, BUILD.bossPat.order.slice());
  // 72절: 아는 패턴만(s.learn — 내려찍기는 늘). 안 배운 자리는 내려찍기, 연속 내려찍기(내려찍기의 간격 강화)를 안 배웠으면 그 비트를 뺀다
  const kp = (k) => k === 'slam' || knS(s, k), uk = (k, u) => (k === 'slam' && !knS(s, 'double') ? u & ~1 : u);
  if (pos === 5) {
    if (knS(s, 'king')) return order.filter(kp).map((k) => ({ k, up: uk(k, up) }));
    const sp = order.filter((k) => k !== 'slam' && kp(k)).sort((a, b) => LEARN[b].L - LEARN[a].L)[0] || 'slam';   // 대왕 문턱을 안 배웠으면 대왕 자리 보스는 가장 나중에 배운 패턴 하나
    return [{ k: sp, up: uk(sp, up) }];
  }
  const k0 = kp(order[pos]) ? order[pos] : 'slam';
  const rg = mutLv(s, 'rage');   // 79절 분노한 보스: 패턴을 more개 더(체력 · 간격은 그대로)
  if (rg) { const out = [{ k: k0, up: uk(k0, up) }]; for (let i = 1; i <= order.length && out.length < 1 + MUTATIONS.rage.more[rg - 1]; i++) { const k2 = order[(pos + i) % order.length]; if (k2 !== 'slam' && kp(k2) && !out.some((o) => o.k === k2)) out.push({ k: k2, up }); } return out; }
  return [{ k: k0, up: uk(k0, up) }];
}

/* 81절 지뢰 줄: 밟으면 터진다 — 분대는 줄마다 한 번 hit + 둘레 폭발(규칙 1), 좀비도 밟으면 터지고, 폭발이 닿으면 터진다(blastWorld). 총알은 못 맞힌다 */
/* 83절 셔터: 열린 동안(per초마다 open초 — 위상 p.shut × per) 지나가고 총알도 지나간다 */
export const shutOpen = (s, p) => !!p.shut && ((s.t / TRAP3.shutter.per + p.shut) % 1) < TRAP3.shutter.open / TRAP3.shutter.per;

/* qz = 분대 z(판 중), null이면 레벨 생성용 — 적마다 34m 앞에서 처음 본다고 친다.
   sk(판 중만): 방패 정예에 총알이 드는 몫(shieldMul) — 그 좀비의 체력을 1/sk배로 본다(못 잡는 몫을 넉넉히 — 독침 공정성에도 안전한 쪽). 레벨 생성은 1(방패를 안 본다) */
function foeLeftover(foes, x, R, span, D, vz, qz, sk = 1) {
  let H = 0;
  let hts = 0;
  for (const f of foes) {
    if (!f.alive) continue;
    const dz = qz == null ? 34 : f.z - qz;
    if (dz < 0 || dz > 34) continue;
    const close = vz + f.spd;
    const tc = dz / close;
    const t0 = Math.max(0, (dz - f.homeDist) / close);   // 따라붙기 시작
    const reach = f.home * Math.max(0, tc - t0);
    const dx = Math.abs(x - f.x);
    if (dx - reach >= R + f.r * 0.8) continue;
    const enter = dx <= span ? 0 : t0 + (dx - span) / Math.max(0.1, f.home);
    const tr = Math.max(0, (dz - BULLET_RANGE) / close);
    const hp = sk < 1 && f.elite === 'shield' ? f.hp / sk : f.hp;
    H += hp;
    hts += hp * Math.max(0, tc - Math.max(enter, tr));
  }
  if (H <= 0) return 0;
  return Math.max(0, H - D * 0.85 * (hts / H));
}

/* ---------- 보정 ----------
   레벨마다 기준 봇을 '그 레벨의 기대 강화(EXPECT) + 기대 영웅의 상시 효과'로 돌려 보스 체력·별 기준·지원 병력을 정한다.
   기준 봇이 보정에 실패하면(경기장에 못 가거나 정한 보스를 못 이기면) 다른 시드로 다시 만든다.
   L1~120은 미리 계산한 표(caltable.js)를 쓰고, 그 뒤는 처음 열 때 계산한다. */
const cache = new Map();

const CAL_FIELDS = ['attempt', 'bare', 'bossHp', 'arrive', 'arriveStrong', 'arriveWeak', 'par', 'calTier', 'helpStart', 'Hstar', 'qa'];

export function prepareLevel(L, cycle = 1) {
  const key = Math.max(1, Math.floor(L));
  const c = Math.max(1, Math.floor(cycle) || 1);
  if (c > 1) return prepareCycle(key, c);
  if (cache.has(key)) return cache.get(key);
  const pre = CALT && CALT.sim === SIM && CALT.levels && CALT.levels[key];
  if (pre) {
    const lv = buildLevel(key, pre.attempt, !!pre.bare);
    for (const f of CAL_FIELDS) lv[f] = pre[f];
    cache.set(key, lv);
    return lv;
  }
  // 표 밖 레벨(게임이 처음 열 때): 배치를 RUNTIME_TRIES번까지만 다시 만든다(휴대폰에서 레벨 시작이 늦지 않게)
  throw new RangeError("missing campaign level row: "+key);
}

/* 회차 c(2부터)의 레벨: 회차 표(cyctable.js — 2 · 3 · 4회차)대로. 4회차부터는 회차마다 같은 레벨이라(기대 강화가 최종 상한 30단계 · Lv9에서 멈추고,
   배치 · 대왕 패턴 순서도 3회차의 것 — buildLevel0 · cycBoss) 4회차 표를 쓴다(CYC_TOP). 72절 전에는 4회차부터 레벨을 처음 열 때 그 자리에서
   보정했는데, 72절의 회차 배치는 그 빠른 길(배치 검사의 보스 올리기 없음)에서 서 있기 검사를 자주 못 넘어 배치를 거듭 보정했다(휴대폰에서 몇 초).
   표가 없으면(SIM이 다르면) 예전처럼 그 자리에서 보정한다 — 배치는 cycKeep(4회차부터는 3회차 표의 배치)를 먼저 본다 */
const CYC_TOP = 4;

function prepareCycle(key, c) {
  const ck = `${c}:${key}`;
  if (cache.has(ck)) return cache.get(ck);
  const T = CYCT && CYCT.sim === SIM && CYCT.cycles && CYCT.cycles[Math.min(c, CYC_TOP)];
  const pre = T && T.levels && T.levels[key];
  let lv;
  if (pre) {
    lv = buildLevel(key, pre.attempt, !!pre.bare, c);
    for (const f of CAL_FIELDS) lv[f] = pre[f];
  } else throw new RangeError("missing campaign cycle row: "+c+":"+key);
  cache.set(ck, lv);
  return lv;
}

/* 정면에 선 분대의 총알 중 보스에 맞는 몫(퍼짐 ±(반지름+0.3) 중 ±BOSS_HIT 안) */
const bossHitFrac = (n) => Math.min(1, BOSS_HIT / (radius(n) + 0.3));

// E07 keeps the established stage par/threshold and reward rights. BR-relative tuning is E08/BAL.
export function parFor(lv){ return Math.max(1,lv.par); }

/* 별: 이기면 1개, 기준 병력(par)의 STAR_TWO 이상이면 2개, STAR_THREE 이상이면 3개.
   문턱은 기대 강화의 sloppy0.1이 이긴 판 중 3★ 25-45%, 2★ 이상 60-80%가 되게 bench로 맞췄다(par는 스킬 없는 기준 봇 그대로).
   lv를 주면 그 레벨 태그의 문턱을 쓴다(없으면 일반 레벨 문턱).
   STARS_CYC(72.6): 회차에서는 사람이 남기는 병력이 par에 더 가깝다(집중한 사람이 이긴 판의 남은 병력 / par 중앙값 보통 1회차 0.79 · 3회차 0.91) —
   1회차 문턱이면 3회차 보통 · 쉼에서 이긴 판의 절반 넘게 별 셋이라, 별 셋 문턱만 회차마다 올려 1회차와 비슷한 비율로(2회차 95% · 3회차부터 100%) */
const STARS = {
  '': { two: 0.55, three: 0.9 },
  rest: { two: 0.55, three: 0.9 },
  hard: { two: 0.55, three: 0.9 },
  super: { two: 0.55, three: 0.9 },
};

const STARS_CYC = { 2: 0.95, 3: 1 };

export function starGoals(par, lv) {
  const st = STARS[(lv && (lv.tag ?? (lv.params && lv.params.tag))) || ''] || STARS[''];
  const c = (lv && lv.cycle) || 1;
  const three = c > 1 ? STARS_CYC[Math.min(c, 3)] : st.three;
  return { two: Math.max(2, Math.round(par * st.two)), three: Math.max(3, Math.round(par * three)) };
}

export function starsFor(par, n, won, lv) {
  if (!won) return 0;
  const g = starGoals(par, lv);
  if (n >= g.three) return 3;
  if (n >= g.two) return 2;
  return 1;
}

/* 판이 끝났을 때 받는 코인. 기본 몫에 레벨 태그 배수(levelTag(L).coinMul)를 곱한다 */
export function coinsFor(lv, s, won, stars, bonusPct = 0) {
  const mul = levelTag(lv.L).coinMul;
  const base = (won ? 10 + 2 * lv.L + 5 * stars : Math.floor((10 + 2 * lv.L) * 0.25)) * mul;
  const kills = Math.floor(s.stats.kills / 10);
  const sp = won ? 3 * s.squad.sp.length : 0;   // 살아남은 특수병 1명당 3코인
  return Math.round((base + kills) * (1 + bonusPct / 100)) + s.stats.coins + sp;
}

/* 3패 지원 병력(시작 병력에 더한다): 보정 표의 helpStart(산만한 사람도 대부분 이기지만 늘 이기지는 않게 태그별 HELP_GAIN으로 맞춘 수).
   own = 그 플레이어가 실제로 들고 가는 { start(시작 병력), fire(화력 단계) }를 주면, 기대 강화(EXPECT)보다 모자란 만큼을 병사로 채워 준다(3단계):
   모자란 시작 병력 + 화력 차이를 병력으로 바꾼 몫(화력 ∝ 병력^0.8 × (1 + 5%·화력)). 기대 강화 이상이면 helpStart 그대로.
   지원 판은 별 1개까지(main.js) */
export function supportFor(lv, own) {
  const base = lv && lv.helpStart > 0 ? lv.helpStart : Math.max(5, nice(0.2 * ((lv && lv.arrive) || 30)));
  if (!lv || !own) return base;
  const E = expectLoadout(lv.L, lv.cycle || 1);
  const have = Number.isFinite(own.start) ? own.start : START_N;
  const fire = Number.isFinite(own.fire) ? own.fire : 0;
  const k = Math.max(1, Math.pow((1 + 0.05 * E.fire) / (1 + 0.05 * fire), 1.25));
  const want = (E.start + base) * k - have;
  return Math.max(base, nice(want));
}

/* 보스가 분대에 닿기까지 남은 초(지금 걸음으로). 보스가 없거나 이미 닿았거나 쓰러졌으면 null */
export function bossEta(s) {
  const b = s && s.boss;
  if (!b || b.hp <= 0 || b.clash || s.phase !== 'arena') return null;
  const q = s.squad;
  const reach = q.z + 0.55 * radiusFor(s) + b.r * 0.6;
  const v = b.walk * (b.enraged ? 1.25 : 1);
  if (!(v > 0)) return null;
  return Math.max(0, (b.z - reach) / v);
}

/* 진행률(0~1) — 보스전이면 보스 체력으로 */
export function progress(s) {
  if (s.boss) return 1;
  if (s.raid?.front) return clamp(s.t / s.raid.front.bossAt, 0, 1);
  const z0 = s.endless ? s.endless.z0 : 0;   // 무한모드: 이번 구간의 출발 자리부터
  return clamp((s.squad.z - z0) / (s.arenaZ - z0), 0, 1);
}

/* 충돌 크기 보기(?hitbox=1 또는 __squad.hitbox = true, SIM 8): 시뮬레이션이 실제로 재는 모양을 그대로 돌려준다 — 렌더러는 이것만 그린다.
   땅 위 사각형 { k, x0, x1, z0, z1 }(ell이면 그 안에 든 타원). 분대 몸(squad)과 겹치면 맞는다: 적·톱날(타원)은 옆·앞뒤 모두, 벽·장갑문·상자·철창·드럼통은 분대 앞(z1)이 그 줄(z)에
   닿는 틱에 옆으로 걸쳤는지, 독침은 떨어지는 순간 옆으로 걸쳤는지. 보스: 총알 판(보스 − 1m)의 몸통 띠(bossHit — 이 띠를 지나는 총알만
   피해), 맞붙는 선(bossReach — 분대 앞에 닿으면 길 전체를 짓밟는다). 내려찍기 띠는 늘 맞는 범위(slamZone)로 그린다.
   드럼통의 폭발 반경(blast — 원): 터지면 가운데가 이 안인 좀비가 맞고, 이 원에 닿는 상자·철창은 부서진다(분대는 안 다친다).
   불 지대(fire — 네모, 화염병): 가운데가 이 안인 좀비가 타고, 보스는 몸통 폭(±BOSS_HIT)이 걸치고 발이 이 길이 안이면 탄다(분대·게이트·소품은 안 탄다) */
export function hitShapes(s) {
  const q = s.squad;
  const R = radiusFor(s);
  const H = hitHalf(R);
  const out = [];
  if (q.n > 0) out.push({ k: 'squad', x0: q.x - H, x1: q.x + H, z0: q.z - SQUAD_DEPTH * R, z1: q.z + SQUAD_DEPTH * R });
  if (s.divs) for (const d of s.divs) out.push({ k: 'div', x0: 0, x1: 0, z0: d.z0 + FORK_TAPER, z1: d.z1 });
  for (const f of s.foes) if (f.alive) out.push({ k: 'foe', x0: f.x - FOE_HX * f.r, x1: f.x + FOE_HX * f.r, z0: f.z - f.r, z1: f.z + f.r, ell: true });
  for (const w of s.saws) out.push({ k: 'saw', x0: w.x - w.w / 2, x1: w.x + w.w / 2, z0: w.z - SAW_HD, z1: w.z + SAW_HD, ell: true });
  for (const p of s.props) {
    if (!p.alive || p.passed) continue;
    out.push({ k: p.kind, x0: p.x0, x1: p.x1, z0: p.z, z1: p.z });   // 벽·장갑문(door)·상자·철창·드럼통(drum): 분대 앞이 그 줄에 닿는 틱에 옆으로 걸치면
    if (p.kind === 'drum') { const x = (p.x0 + p.x1) / 2, r = OBSTACLES.drum.r; out.push({ k: 'blast', x0: x - r, x1: x + r, z0: p.z - r, z1: p.z + r, ell: true }); }   // 폭발 반경(가운데가 이 원 안인 좀비·닿는 상자)
  }
  for (const sp of s.spits) out.push({ k: 'spit', x0: sp.x - (sp.r || SPIT_R), x1: sp.x + (sp.r || SPIT_R), z0: sp.z, z1: sp.z });
  if (s.pools) for (const p of s.pools) if (p.t <= 0 && !p.hit) out.push({ k: 'pool', x0: p.x - POOL_R, x1: p.x + POOL_R, z0: p.z - POOL_R, z1: p.z + POOL_R, ell: true });
  // 불 지대(화염병 — 4단계): 가운데가 이 네모 안인 좀비가 탄다(보스는 몸통 폭이 걸치면). 분대는 안 다친다
  if (s.flames) for (const zn of s.flames) out.push({ k: 'fire', x0: zn.x - zn.w / 2, x1: zn.x + zn.w / 2, z0: zn.z - zn.len / 2, z1: zn.z + zn.len / 2 });
  const b = s.boss;
  if (b && b.hp > 0) {
    out.push({ k: 'bossHit', x0: b.x - BOSS_HIT, x1: b.x + BOSS_HIT, z0: b.z - 1, z1: b.z - 1 });
    out.push({ k: 'bossReach', x0: -ROAD, x1: ROAD, z0: b.z - b.r * 0.6, z1: b.z - b.r * 0.6 });
  }
  return out;
}

// G02 temporary owner command: a special that joined again is no longer listed as downed.
function clearDownedSpecial(s,k) { const B=s.endless.bld; B.down=B.down.filter((d) => d.k !== k); }

// G02 temporary owner command; B03 only requests the same synchronous upgrade.
function upgradeBuildGun(s) {
  const B=s.endless.bld;
  if(!B.gl)B.gl={};
  const g=B.gt,lv=lvNext(B.gl[g]||1);
  B.gl[g]=lv;
  return {g,lv};
}

// Temporary G02 transition bridge: ledger and build changes stay outside B04.
/** CD-E07 mode-only policy adapter: input is a detached G02 candidate, never the live BR.
 * Record the existing reward/grade and resolve resting cards. No simulation tick is run. */
export function applyEndlessCratePolicy(s,reward,id){
  s.ev=[];
  const p={id,lg:reward.group,treasure:reward.treasure,reward};
  const q=s.squad,e=s.endless;
  const target=(value)=>['gun','fx','gunlv'].includes(value.type)||value.cr?crateNow(s,{...p,reward:value}):value;
  const grant=n=>gain(s,n,q.x,q.z,'crate');
  const give=r=>{
    if(r.type==='unit'){
      addSpecial(s,r.k,'cage',q.x,q.z,r.mul);
    }else if(r.type==='gun'){
      q.tier=Math.min(tierMax(s),q.tier+1);
    }else if(r.type==='fx'){
      fxAdd(s,r.a,'crate',q.x,q.z);
    }else if(r.type==='gunlv'){
      upgradeBuildGun(s);
    }else if(r.type==='men'){
      grant(r.v);
    }else if(r.type==='coin'){
      s.stats.coins+=r.v;
    }else if(r.type==='lucky'){
      const lucky=relicOn(s,'lucky'),raw=clamp(r.size|0,0,3),size=Math.min(3,raw+(lucky?1:0));
      s.stats.luck[raw]++;
      if(lucky&&raw===3)grant(Math.max(1,Math.round(q.n*RELICS.lucky.big)));
      if(size===0)q.n=Math.max(0,q.n-Math.max(1,Math.round(q.n*LANES.trap)));
      else if(size===1){s.stats.coins+=10+3*e.seg;grant(Math.max(1,Math.round(q.n*.1)));}
      else if(size===2)grant(Math.max(1,Math.round(q.n*.3)));
      else{give(target({type:'gun'}));grant(Math.max(1,Math.round(q.n*(p.lg?LANES.big:.4))));}
      emit(s,{t:'crate',type:'lucky',size,tier:q.tier,x:q.x,z:q.z});
      return;
    }
    emit(s,{t:r.type==='unit'?'cageOpen':'crate',type:r.type,k:r.k,a:r.a,v:r.v,tier:q.tier,x:q.x,z:q.z});
  };
  give(target(reward));
  return s;
}

export function finishEndlessModePolicy(s,b){
  s.ev=[];
  finishEndlessBoss(s,b,true);
  s.endless.wait=0;
  finishEndlessBoss(s,b,false);
  return s;
}

function finishEndlessBoss(s,b,first) {
  const q=s.squad, p=s.params;
      const e = s.endless;
      if (first) {
        e.wait = ENDLESS.wait;
        e.bosses++;
        { const c = segAcc(s); (s.stats.segs || (s.stats.segs = [])).push([e.seg, c.nb, Math.round(b.t * 10) / 10, Math.round(c.lost), Math.round(c.gate)]); s.stats.cur = null; }   // 플레이 기록 v2: 구간마다 [구간, 보스 앞 병력, 보스전 초, 잃은 병력, 게이트 득실]
        if (e.bld && e.fx && e.fx.cure && fx2Val('cure', e.fx.cure).mass && e.cureSeg === e.seg && e.cureN > 0) { const n = Math.round(e.cureN * FX_NEW.cure.boss); if (n > 0) { gain(s, n, b.x, b.z, 'cure'); emit(s, { t: 'cure', n, x: b.x, z: b.z, boss: true }); } }   // 집단 치료(치료 Lv5): 보스를 잡으면 그 구간 치료의 50% 더
        if (e.bld) { const B = e.bld; B.pi = 0; B.rrn = 0; B.more = 0; B.rel = 1; B.pre = 0; if (p.tag === 'super') { B.rr += 1 + (relicOn(s, 'dice') ? RELICS.dice.king : 0); mutRoll(s); } if (e.bosses % BUILD.rerollReset === 0) B.rr = rerollBase(s); }   // 56절: 다시 뽑기는 rerollReset구간마다 새로 채운다(남은 것은 사라진다)
        const coins = segCoins(e.seg);
        e.bank += coins;
        s.stats.bossT += b.t;
        // The live BR owns removal on beginSegment; this candidate contains only G02 policy.
        emit(s, { t: 'bossDead', x: b.x, z: b.z });
        // 74절: 보스전 결과 — 완벽(보스전 동안 한 명도 안 잃음: 그 보스 코인 × BUILD.perfect 더) · 아슬아슬(들어선 병력의 BUILD.close 아래로 줄고도 잡았다 — 붙음 touch는 기록에만)
        let clear = null;
        if (e.bld && e.al0 != null) {
          const lost = Math.max(0, Math.round(s.stats.lost - e.al0)), perfect = lost === 0;
          const close = !perfect && q.n < BUILD.close * (e.an0 || 1);
          const bonus = perfect ? Math.round(coins * BUILD.perfect) : 0;
          e.bank += bonus;
          if (perfect) e.perfect = (e.perfect | 0) + 1;
          if (close) e.close = (e.close | 0) + 1;
          clear = { t: 'bossClear', seg: e.seg, tag: p.tag, secs: Math.round(b.t * 10) / 10, lost, n0: e.an0 | 0, n1: Math.round(q.n), touch: !!b.touch, perfect, close, bonus };
          delete e.al0; delete e.an0;
        }
        emit(s, { t: 'segClear', seg: e.seg, coins, tag: p.tag, ...(clear ? { bonus: clear.bonus } : {}) });
        if (clear) emit(s, clear);
      } else {
        e.wait -= DT;
        if (e.wait <= 0) {
          // 3택 1을 연 판: 카드를 띄우고 고를 때까지 멈춘다(다음 구간은 pickCard가 잇는다)
          if (e.bld) { trimB(s); spBack(s); }   // 93절 정비: 보급 + 정리(카드보다 먼저 — 카드 화면이 정비 결과를 보여 준다)
          if (e.unl >= 1) {
            const offer = makeOffer(s);
            if (offer.length) { e.offer = offer; emit(s, offer[0].k === 'relic' ? { t: 'offer', n: offer.length, seg: e.seg, relic: true } : { t: 'offer', n: offer.length, seg: e.seg }); return; }   // relic: 유물 카드(대왕 보스 뒤)
          }
          if (e.bld) { startSegmentB(s); return; }
          nextSegment(s);
          if (e.fx) fxCrates(s);
          if (e.relics) relicSeg(s);
        }
      }
}
