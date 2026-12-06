Warning: truncated output (original token count: 130828)
Total output lines: 7446

import { HEROES, UNITS, heroVal, unitVal, synergyOf, SP_LV_MAX, heroEff, heroCapC, HERO_LV_HARD, CAPS, FIN, finFireLv, PETS, petP, PET_MAX_LV , AMMO, AMMO_IDS, AMMO_IDS2, FX_NEW, fxK, FX_SLOTS, FX_BASE_LV, fxVal, COMBOS, COMBO_IDS, RELICS, RELIC_IDS, MUTATIONS, MUT_IDS, MUT_MAX_LV, FOG_X, FX_HEAT, EGG, OBSTACLES, OBSTACLE_IDS, BUILD, fx2Val, SP_EVO, SP_EVO2, awk, FX_FREEZE, ENH, enhStr, legK, FX_CHAIN, COMBO_IDS2, comboV, BOSS_PAT, BOSS_PAT_IDS, BOSS_PAT_UPTEXT, BOSS_KNOCK, FROST_BOSS, FX_BOSS, SUPPLY, BOSS_FLOOR, GUNS, GUN_IDS, gunVal, HORN, lvNext, RELIC_CUT, RELIC_REGION, LEARN, LEARN_IDS, MUT_NEED, learnAtLevel, RES, STAR_TRAIT } from './roster.js';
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

export const DT = 1 / 60;
/* 물리 규칙(개편 판만 — ENDGAME.md 66.3 · 66.4 · 72절): 1 blast 폭발은 둘레 모든 것(벽 ×wall · 장갑문 · 드럼통 연쇄 · 상자 · 철창(연다) · 보스 — 추가 피해 예산), push 살아남은 좀비를 밀기(m),
   near 드럼통 폭발이 반경 안 분대에(병력 몫 — 자폭 좀비와 같이), 2 fire 불 → 드럼통(fuse초 심지), A melt 불이 느려짐 · 얼어붙음을 지운다, B shatter 얼어붙은 좀비는 폭발 ×.
   3 saw 톱날이 좀비도 벤다(sawBite 처음 · sawRate 초당 — 그 좀비 최대 체력의 몫, 73절) — 배치: 함정 길 '톱날 울타리'(GAUNT 'fence') · sawHorde 무리 앞 반쪽 톱날,
   4 밀린 좀비(폭발 · 나팔)와 뛰어내린 도약 좀비가 드럼통에 닿으면 터진다(pushT — 73절), 5 snipe 저격수 · 나비 저격에도 탄 효과(처음 맞힌 적에게, 실제로 준 피해만큼 — 74절). 짝 세기는 roster COMBO_V2(66.5) */
/* 78절(67.2 첫 묶음 — 개편 판 지형만): 구조로 더하는 함정 · 적. 수치는 [초안]
   roll 굴러오는 드럼통(from구간부터 구간마다 p, two구간부터 둘 · v m/s로 분대 쪽 · near m 안에서 구르기 시작)
   cart 수레 좀비(from구간부터 무리마다 p — 등의 드럼통: 쓰러지거나 닿으면 드럼통 폭발)
   fire 길의 불(from구간부터 구간마다 n개 · 폭 w · 길이 len — 분대 처음 hit + 닿아 있는 동안 rate/초, 좀비 초당 최대 체력의 foe)
   rock 낙석(from구간부터 구간마다 p · 한 줄에 n개 엇갈려 — 분대가 warn초 앞에 오면 그림자, warn초 뒤 떨어진다: 분대 hit · 좀비 깔림(거구 brute) · 드럼통 터짐) */
export const TRAP3 = {
  roll: { from: 5, p: 0.3, two: 13, v: 5, near: 46 },
  cart: { from: 7, p: 0.25 },
  fire: { from: 8, n: 2, w: 2.4, len: 5, hit: 0.05, rate: 0.2, foe: 1 },
  rock: { from: 13, p: 0.5, n: 3, r: 1.2, warn: 1, hit: 0.1, brute: 0.5 },
  // 81절(67.2 둘째 · 셋째 묶음): 치유 좀비 · 불 좀비 · 지뢰 줄 · 옆바람 판 · 대포 좀비 · 얼음 좀비 · 겹침
  heal: { from: 11, r: 3, v: 0.15 },
  firez: { from: 14, p: 0.25, every: 0.6, w: 1.4, len: 1.6, T: 2 },
  mine: { from: 17, p: 0.5, gap: 2.8, step: 1.1, r: 2, hit: 0.08 },
  wind: { from: 19, p: 0.4, v: 4, len: 18 },
  cannon: { from: 20, n: 1, ahead: 35, cd: 2.5, T: 1.2, r: 2, hit: 0.1 },
  ice: { from: 23, gun: 0.7, slow: 1.5, r: 1.5 },
  overlap: { from: 22, kinds: ['fireDrum', 'mineHorde', 'windSaw', 'shutterCart', 'rockThief'], horde: 6 },   // 84절 · 86절: 낙석 + 도둑(도둑은 서 있다 — 가장 좋은 칸 앞 자리에 돌이 떨어진다)
  // 83절(67.2 남은 것): 셔터 · 땅굴 좀비 · 보스 드럼통 굴리기 · 불 뿌리기
  shutter: { from: 15, p: 0.5, per: 3, open: 1.2, hp: 1 },
  mole: { from: 16, p: 0.4, rise: 6, warn: 0.9, r: 1.2, hit: 0.05 },   // 85절(warnprobe): 들썩임 0.6 → 0.9초 — 들썩임만 보고도 P14(옆으로 3.5m · 0.84초)
  bossRoll: { from: 13, n: 3, cd: 7, first: 3 },
  bossFire: { from: 18, cd: 8, first: 5, warn: 0.9, T: 4, w: 2.4, len: 6 },   // 85절(warnprobe): 예고 0.8 → 0.9초(남는 몫 +0.05초뿐이었다)
};
export const PHYS = { blast: 1, wall: 1.5, push: 0.8, near: 0.03, fire: 1, fuse: 1, melt: 1, saw: 1, sawBite: 0.5, sawRate: 1.5, sawHorde: { from: 7, p: 0.25, ahead: 6 }, snipe: 1, shatter: 2 };
/* 72절(B1): 아는 길의 것(roster.LEARN — 2회차에서 깬 레벨이 가르친 것). 구간 · 레벨을 만드는 동안만 걸린다(buildSegment가 걸었다 푼다).
   null = 다 안다(예전 그대로 — 개편 판 지문 · 시험 주소 · 2회차를 다 깬 저장). 안 배운 것은 굴림은 그대로 하고 놓지만 않는다(같은 난수 줄에서 나머지가 같게) —
   다만 청크 하나가 통째로 빠지는 것(갈림길 · 함정 길 · 칸막이 · 행운 길 · 몰이)은 그 뒤 배치가 달라진다 */
let LEARN_ON = null;
const kn = (id) => !LEARN_ON || !!LEARN_ON[id];
/* 72절(72.2 C): 2회차 레벨이 가르치는 것(learnAtLevel) — 그 굴림은 늘 나온다(tp). 캠페인 2회차 레벨을 만드는 동안만 걸린다(buildLevel) — 무한모드는 늘 null(굴림 그대로) */
let TEACH = null;
const tp = (id, p) => (TEACH === id ? 1 : p);
/* 아는 것 목록(배열 · { id: true } 둘 다 받는다) → LEARN_IDS 순 배열. 다 알거나 없으면 null */
export function learnList(x) {
  if (!x || typeof x !== 'object') return null;
  const l = LEARN_IDS.filter((id) => (Array.isArray(x) ? x.includes(id) : !!x[id]));
  return l.length === LEARN_IDS.length ? null : l;
}
const learnSet = (l) => { const o = {}; for (const id of l) o[id] = true; return o; };
/* 판 안(보스 패턴 · 변이 · 보스의 길의 것): s.learn = 아는 것의 id 배열(LEARN_IDS 순 — 다 알면 필드가 없다) */
const knS = (s, id) => !(s && s.learn) || s.learn.includes(id);
/* 72절: 개편 판의 세계 규칙(물리 규칙 1~4 · 반대 규칙 A · B · 길의 것의 동작 · 좁은 몸 · 톱날의 한 입)을 켜는 판 — 무한모드 개편 판과 캠페인 2회차부터(s.cyc).
   빌드의 것(카드 · 탄 효과 · 유물 · 상자 · 영웅 · 보스 체력 · 빠르기 곡선)은 그대로 bldOf가 맡는다. 1회차는 예전 규칙 그대로(지문) */
export const physOf = (s) => !!(s && ((s.endless && s.endless.bld) || s.cyc >= 2));
export const ROAD = 5;            // 도로 반폭
export const EDGE = 4.4;          // 분대 중심이 갈 수 있는 끝
export const SOLDIER_HP = 10;     // 부딪히면 남은 체력 10마다 병사 1명을 잃는다
export const MAX_N = 9999;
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
export const VOLLEY_HZ = 10;
export const BULLET_SPEED = 48;
export const BULLET_RANGE = 30;
export const WEAPON = [1, 1.35, 1.7, 2.1, 2.5, 2.8, 3.1, 3.4, 3.7, 4];   // 무기 단계 0~3(캠페인·보통 판), 넷째 값은 과부하 코일(무한모드 유물). 개편 판은 이것이 총 ★1~10(ENDGAME.md 18.3 — ★마다 약 +30%: 다섯째 값 뒤는 +0.3씩) [초안]
export const TIER_MAX = 3;        // 보통 판의 무기 단계 상한(유물이 올리면 tierMax(s))
/* 총 ★(개편 판 — 무기 단계 tier = ★ − 1): 상자와 카드가 모두 ★를 올린다. 상한은 ★5(바퀴 1~3), 19구간(바퀴 4)부터 ★10. 과부하 코일이면 +1 */
export const STAR = { cap: 5, capLate: 10, lateFrom: 13 };   // 총 ★ 상한: ★5 → lateFrom구간부터 ★10(예전 19 — ENDGAME.md 20절)
export const THREAT_TIER = 3;     // 무한모드 위협 식(buildSegment)이 보는 무기 단계 상한 — 코일의 넷째 단계는 위협에 안 들어가 오래 남는 이득이다
export const WAKE = 45;           // 이 거리 안에 들어온 적이 다가오기 시작
export const BOSS_GAP = 28;       // 보스가 나타나는 거리
export const VERSION = 'squad-v1';   // 레벨 배치의 소금 — 바꾸지 않는다(바꾸면 모든 레벨이 달라진다)
export const SIM = 11;               // 규칙이 바뀌면 올린다(이어하기 스냅숏·보정 표는 같은 SIM에서만 쓴다)
/* SIM 11(배치의 벽 검사): 시뮬레이션 규칙은 그대로이고 보정이 배치를 고르는 기준만 늘었다 — 일반·쉼 레벨은 사람 흉내 봇이 경기장까지 가야 한다(WALL).
   무리·지킨 줄·몰이가 가까이 몰린 배치(L43·44·47 …)는 보스 체력을 아무리 맞춰도 달리기에서 사람 봇이 절반 넘게 죽는 '벽'이었다. 표의 배치가 몇 곳 바뀐다 */
/* SIM 9(파고들기): 빨간(−) 덧셈 칸의 끝(cap)이 같은 줄 파랑 칸의 끝보다 높다(RED_OVER) — 오르는 빠르기는 그대로라 기대 강화로는 끝까지 못 올리고,
   화력 강화·뭉치(쏘아 올리기·스킬)·그 칸 앞에 서서 몰아 쏘기가 있어야 닿는다. 같은 특수병을 또 구하면 그 특수병의 레벨이 오른다(Lv3까지) */
/* 보스: 피하기에 대가가 있게 — 좌우로 천천히 따라오고(초당 m), 총알은 가운데 ±BOSS_HIT m 안만 맞고, 첫 내려찍기는 빨리 온다 */
export const BOSS_TRACK = 0.6;
export const BOSS_HIT = 1.8;      // 몸통(팔 안쪽 — 보라 옷·허리띠·다리 폭). 그 밖의 총알은 보스 옆(팔 아래)으로 지나간다 — 화면은 보스 뒤로 그린다
/* 충돌 크기(SIM 8): 분대가 실제로 맞는 몸은 그린 무리(가장자리 병사 그림 끝 = 반지름 R, 앞뒤 ±SQUAD_DEPTH·R)보다
   옆으로 CONTACT_GRACE m 안쪽(hitHalf) — 화면에서 스치기만 한 것(2px 안팎)은 안 맞는다. 적·톱날·독침·벽·상자·철창이 모두 이 몸으로 잰다.
   봇·레벨 생성·독침 공정성(spitEscape)은 그린 크기(R)로 판단한다(사람이 보고 피하는 크기 — 은혜는 덤) */
export const CONTACT_GRACE = 0.12;
export const SQUAD_DEPTH = 0.55;
/* 병사 한 명(R = radius(1) = 0.53)은 그림 한 장이 전부라 그 그림의 반폭(가장 작게 그리는 화면에서 0.35m)까지만 — 셋 이하일 때만 걸린다 */
export const SOLO_HALF = 0.34;
export const hitHalf = (R) => Math.min(R - CONTACT_GRACE, SOLO_HALF + 1.5 * (R - 0.53));
/* 분대 몸(옆 ±hx, 앞뒤 ±hz 네모)과 땅 위 타원(가운데에서 dx·dz 떨어진, 반지름 a·b — 좀비·톱날의 발밑, 그림자 크기)이 겹치나.
   네모와 타원이 겹치는 것과 똑같다(모서리는 둥글다 — 좀비가 분대 모서리를 비스듬히 지나갈 때 그림이 닿아야 문다) */
export function touches(dx, dz, hx, hz, a, b) {
  const ex = Math.max(0, Math.abs(dx) - hx) / a;
  const ez = Math.max(0, Math.abs(dz) - hz) / b;
  return ex * ex + ez * ez < 1;
}
export const BOSS_FIRST_SLAM = 1.2;
export const SLAM_HIT = 0.25;   // 내려찍기에 맞으면 병력의 이만큼(예고를 보고 피하면 0)
export const SLAM_OTHER = 0.1;  // 내려찍기가 분대가 없는 칸을 노리는 확률(나머지는 분대가 선 칸 — 가만히 서 있으면 맞는다)
/* 내려찍기는 분대의 몸(반지름 R) 기준: 중심이 빨간 구역에서 SLAM_EDGE·R 안쪽이면 맞는다(큰 분대는 더 멀리 비켜야 한다) */
export const SLAM_EDGE = 0.4;
export const BOSS_WALK_DIST = BOSS_GAP - 2.5;   // 나타나는 거리 − 닿는 거리(대략). 걷는 속도 = 이 거리 / (c × bossKill)
/* 한 손 조작(좌우 누르기)으로 x를 d m 옮기는 데 걸리는 초 — 서 있다가 가속 80m/s², 최고 11m/s(step의 이동 상수와 같다).
   공정성 규칙(P14): 한 칸 넘게 움직여야 피하는 예고는 moveTime + REACT_FAR 이상, 옆 칸 회피 예고도 WARN_MIN 이상 */
export const ACCEL = 80;
export const VMAX = 11;
export const REACT_FAR = 0.45;
export const WARN_MIN = 0.7;
export function moveTime(d) {
  const a = Math.abs(d);
  const d1 = (VMAX * VMAX) / (2 * ACCEL);
  return a <= d1 ? Math.sqrt((2 * a) / ACCEL) : VMAX / ACCEL + (a - d1) / VMAX;
}
/* 지금 vx m/s로 움직이는 분대가 x를 d m(부호 있음) 옮기는 데 걸리는 초 — 반대로 가고 있으면 먼저 멈춘다(방향 전환 가속 ACCEL+60) */
export const TURN = ACCEL + 60;
export function moveTimeFrom(d, vx = 0) {
  if (!vx || Math.sign(vx) === Math.sign(d) || d === 0) {
    // 같은 쪽으로 이미 움직이는 중: 서 있을 때보다 빠르거나 같다(보수적으로 서 있을 때 값)
    return moveTime(d);
  }
  const v = Math.abs(vx);
  return v / TURN + moveTime(Math.abs(d) + (v * v) / (2 * TURN));
}
/* 공정한 예고 시간: 안전한 곳까지 d m를 움직여야 하고 칸 너비가 laneW m일 때 — 옆 칸이면 WARN_MIN, 한 칸 넘게면 moveTime(d) + REACT_FAR.
   turn = 반대쪽으로 움직이던 분대가 멈추고 돌아서는 데 더 드는 초(fairWarnFrom이 더한다) */
export function fairWarn(d, laneW) {
  if (d <= 0) return 0;
  return d > laneW ? Math.max(WARN_MIN, moveTime(d) + REACT_FAR) : WARN_MIN;
}
/* 내려찍기 구역이 맞히는 범위: 분대 중심이 [x0 − SLAM_EDGE·R, x1 + SLAM_EDGE·R] 안이면 맞는다. 화면도 이 범위를 빨갛게 그린다(길 밖은 자른다) */
export function slamZone(slam, R) {
  return { x0: Math.max(-ROAD, slam.x0 - SLAM_EDGE * R), x1: Math.min(ROAD, slam.x1 + SLAM_EDGE * R) };
}
/* 예고 중인 내려찍기의 맞는 범위 밖에 있던 분대가 멈추는 자리(가장자리에서 이만큼 밖) */
export const SLAM_STOP = 0.02;
/* 내려찍기 구역 [x0, x1]을 피하려면 분대 중심이 움직여야 하는 거리(맞는 자리가 아니면 0). 길 끝을 넘는 쪽으로는 못 간다 */
export function slamDodgeDist(x, R, x0, x1) {
  const a = x0 - SLAM_EDGE * R;
  const b = x1 + SLAM_EDGE * R;
  if (x < a || x > b) return 0;
  const left = a - 0.01 >= -EDGE ? x - (a - 0.01) : Infinity;
  const right = b + 0.01 <= EDGE ? b + 0.01 - x : Infinity;
  return Math.min(left, right);
}
/* 움직이는 분대의 공정한 내려찍기 예고(P14, 3단계): 양쪽 출구마다 '반대로 가던 속도를 멈추는 시간 + 그 사이 밀린 거리'를 더해 가장 짧은 쪽 */
export function slamFairWarn(x, vx, R, x0, x1, laneW) {
  const a = x0 - SLAM_EDGE * R;
  const b = x1 + SLAM_EDGE * R;
  if (x < a || x > b) return 0;
  let best = Infinity;
  for (const [ok, d] of [[a - 0.01 >= -EDGE, -(x - (a - 0.01))], [b + 0.01 <= EDGE, b + 0.01 - x]]) {
    if (!ok) continue;
    const away = vx && Math.sign(vx) !== Math.sign(d);
    const v = Math.abs(vx);
    const turn = away ? v / TURN : 0;
    const extra = away ? (v * v) / (2 * TURN) : 0;
    best = Math.min(best, fairWarn(Math.abs(d) + extra, laneW) + turn);
  }
  return best === Infinity ? WARN_MIN : best;
}

/* 메커닉이 처음 나오는 레벨 */
export const UNLOCK = {
  mul: 2, shoot: 2, wall: 3, summon: 3, hero: 3, crate: 4, runner: 4, spit: 5, cage: 5, medic: 5, saw: 6, brute: 7, div: 8,
  recruit: 9, sniper: 9, triple: 10, mul3: 10, rocket: 13,
  toxic: 11, split: 21,   // 정예 좀비(SIM 10): 둘째·셋째 지역의 첫 레벨
};

/* 특수병과 수치(이름·소개·레벨별 수치는 roster.js — 여기 SP의 share·every·dmg·r은 Lv1 값) */
export const SP_MAX = 3;      // 분대에 최대 3명
export const SP_ESCORT = 4;   // 병사가 특수병 수 × 4보다 적으면 가장 늦게 온 특수병이 떠난다
export { SP_LV_MAX };         // 같은 병과를 또 구하면 Lv2·Lv3(SIM 9) — 그 뒤로는 병사로(캠페인)
/* 특수병 레벨 상한: 캠페인은 SP_LV_MAX(3), 무한모드는 없다(Lv4부터는 roster.js의 over 규칙 — unitVal). LV_SANE: 저장을 읽을 때만 쓰는 울타리 */
export const LV_SANE = 999;
/* 카드 강화(roster.ENH): 대상 id의 희귀('r')·전설('l') 강화를 몇 번 뽑았나 */
export const enhN = (s, id, kind) => { const B = s && s.endless && s.endless.bld; const e = B && B.enh && B.enh[id]; return e ? e[kind] | 0 : 0; };
const enhV = (s, id, kind) => { const n = enhN(s, id, kind); return n ? enhStr(n) : 0; };   // 강화 배수(없으면 0)
const legKs = () => 1;   // 34절: 전설 강화는 더 이상 핵심 수치를 키우지 않는다(새 규칙 — legOn·legK2). 부르는 자리는 그대로 1
/* 34절 전설 강화: 켜졌나 · 세기(한 장 1, 두 장 1.5, 세 장 2) */
const legOn = (s, id) => !!bldOf(s) && enhN(s, id, 'l') > 0;
const legK2 = (s, id) => enhStr(enhN(s, id, 'l'));
const frostArmor = (s) => Math.min(ENH.frost.legend.max, ENH.frost.legend.v * legK2(s, 'frost'));   // 61절 빙결 전설 '얼음 갑옷': 느려진 좀비에게 잃는 병사를 덜어 내는 몫(한 장 50% · 두 장 75%에서 멈춘다)
/* 총 Lv 카드가 나올 수 있나: 각성 전에는 Lv5가 상한(탄과 같다) */
export const gunLvCan = (s) => { const B = s && s.endless && s.endless.bld; if (!B || !B.gt) return false; const lv = (B.gl && B.gl[B.gt]) || 1; return awakeOn(s) || lv < BUILD.evo; };
/* 개편 판의 총(ENDGAME.md 21절): { id, lv, v } — v는 그 총 Lv의 사격 규칙(roster.gunVal) + 총 강화(희귀·전설). 개편 판이 아니면 null(예전 총 그대로) */
export function gunOf(s) {
  const B = s && s.endless && s.endless.bld;
  if (!B) return null;
  const id = GUNS[B.gt] ? B.gt : 'rifle', lv = (B.gl && B.gl[id]) || 1;
  const v = { ...gunVal(id, lv) };
  const r = enhV(s, id, 'r'), ln = enhN(s, id, 'l'), lk = legK(ln);
  if (id === 'rifle') {
    if (r) v.hz = Math.round(v.hz * (1 + (ENH.rifle.rare.v - 1) * r) * 1000) / 1000;
    void ln; void lk;   // 34절: 소총 전설은 '집중 사격'(hitFoe)
  } else if (id === 'shotgun') {
    if (r) { v.spread += ENH.shotgun.rare.v * r; v.pel *= 1 + (ENH.shotgun.rare.pel - 1) * r; }
    // 34절: 산탄총 전설은 '밀쳐내기'(총알이 좀비를 맞힐 때)
  } else {
    if (r) v.aim += ENH.marksman.rare.v * r;
    // 34절: 저격총 전설은 '처형'(hitFoe)
  }
  return { id, lv, v };
}
export const awakeOn = (s) => !!(s && s.endless && s.endless.bld && s.endless.seg >= BUILD.awakeFrom);   // 각성·숙련이 열렸나(첫 대왕 뒤부터 — BUILD.awakeFrom)
export const spLvMax = (s) => (s && s.endless ? (s.endless.bld && !awakeOn(s) ? BUILD.evo : LV_SANE) : SP_LV_MAX);   // 개편 판의 특수병은 각성이 열리기 전 Lv5가 상한, 그 뒤는 끝없음(숙련)   // 개편 판의 특수병은 Lv5(고유 능력)가 상한 — 각성은 4단계
export const SP = {
  medic: { share: unitVal('medic', 'share', 1) },
  sniper: { every: unitVal('sniper', 'every', 1), dmg: unitVal('sniper', 'dmg', 1), near: 2, far: 36 },
  rocket: { every: unitVal('rocket', 'every', 1), dmg: 0.6, r: unitVal('rocket', 'r', 1), speed: 30, near: 8, far: 30 },
  // 화염병(단계 해금 4단계 — 화염병 줄을 연 무한모드 판에만, SP_KINDS 밖): near~far m 앞에서 지대(폭 × 길이) 안 체력 합이 min·D 넘는 가장 큰 무리
  // (로켓병과 같은 고르기 — crowdAt), 보스전에서는 보스 발밑. 레벨별 간격·크기·유지·초당 피해는 roster.js UNITS.flame.lv
  flame: { every: unitVal('flame', 'every', 1), dmg: unitVal('flame', 'dmg', 1), w: unitVal('flame', 'w', 1), len: unitVal('flame', 'len', 1), T: unitVal('flame', 'T', 1), near: 8, far: 20, min: 0.3 },
};
/* 회복 풀로 가는 몫의 상한(의무병 + 보리). SIM 9: 0.8 → 0.9 — 의무병 Lv2·Lv3과 보리 짝 효과가 쌓일 자리(Lv1 의무병 + 보리 Lv5 = 0.78은 그대로) */
export const SHARE_MAX = 0.9;
/* 캠페인·화염병 줄을 안 연 판의 병과(이 순서 그대로 — 철창·금색 칸·카드의 병과 뽑기가 이 목록의 길이·차례로 고른다. 늘리면 캠페인 배치와 앞 단계 지문이 바뀐다).
   SP_FLAME: 화염병 줄(4단계)을 연 무한모드 판의 병과 — 판마다 spKindsOf(s) */
export const SP_KINDS = ['medic', 'sniper', 'rocket'];
export const SP_FLAME = [...SP_KINDS, 'flame'];
export const BONUS_CAP = 0.1;
export const NABI_CAP = 0.02;   // 나비 레벨 1당 보스전 추가 피해 한도
export const SP_LV_CAP = 0.02;  // 저격수·로켓병·화염병의 레벨 1당(Lv1 위로) 보스전 추가 피해 한도(SIM 9 — 레벨 오른 특수병이 보스전에서도 세게)
const has = (L, m) => L >= UNLOCK[m];

/* ---------- 난수 ---------- */
export function hash(...xs) {
  let h = 2166136261 >>> 0;
  for (const x of xs) {
    const s = String(x);
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    h ^= 0x9e; h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}
export function rand(o) {
  o.rs = (o.rs + 0x6D2B79F5) >>> 0;
  let t = o.rs;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const U = (o, a, b) => a + (b - a) * rand(o);
const chance = (o, p) => rand(o) < p;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/* ---------- 공통 수식 ---------- */
export function dps(n, tier = 0, fireLv = 0) {
  if (n <= 0) return 0;
  return 6 * Math.pow(n, 0.8) * WEAPON[clamp(tier, 0, WEAPON.length - 1)] * (1 + 0.05 * fireLv);   // 캠페인 단계는 3을 넘지 않는다(값 그대로)
}
/* 몸 반지름 상한: 보통 2.4m, 개편 판은 BUILD.narrow(세 칸 길 — 갈림 벽·세 칸 게이트·세 칸 내려찍기 — 한 칸(3.3m)에 몸이 들어가게, ENDGAME.md 20.2).
   step·buildSegment·botTarget이 그 판에 맞춰 정한다(화면은 마지막 step의 값을 쓴다) */
const R_MAX = 2.4;
let RCAP = R_MAX;
export const radiusCap = () => RCAP;
const capFor = (s) => (physOf(s) ? BUILD.narrow : R_MAX);   // 72절: 2회차부터도(칸막이 · 세 칸 길)
export function radius(n) { return Math.min(RCAP, 0.35 + 0.18 * Math.sqrt(Math.max(1, n))); }
export function volleySize(n) { return Math.min(12, 2 + Math.floor(Math.sqrt(Math.max(1, n)))); }

/* 보기 좋은 숫자로 반올림 */
export function nice(x) {
  const a = Math.abs(x);
  const s = x < 0 ? -1 : 1;
  let r;
  if (a < 20) r = Math.round(a);
  else if (a < 100) r = Math.round(a / 5) * 5;
  else if (a < 1000) r = Math.round(a / 10) * 10;
  else r = Math.round(a / 50) * 50;
  return s * r;
}

/* 게이트 연산. 결과가 0 이하면 전멸(덧셈만 가능, 나눗셈은 올림이라 0이 되지 않는다) */
export function applyOp(n, op, v, max = NCAP) {
  let r;
  if (op === 'add' || op === 'unit') r = n + v;
  else if (op === 'mul') r = n * v;
  else r = Math.ceil(n / v);
  return Math.min(max, r);
}
export function cellLabel(c) {
  if (c.op === 'add' || c.op === 'unit') return (c.v >= 0 ? '+' : '−') + fmtN(Math.abs(c.v));
  if (c.op === 'mul') return '×' + c.v;
  return '÷' + c.v;
}
/* 게이트가 이로운지(파랑) 해로운지(빨강) — 숫자만으로 정한다 */
export function cellGood(c) {
  if (c.op === 'unit') return 1;
  if (c.op === 'add') return c.v > 0 ? 1 : c.v < 0 ? -1 : 0;
  if (c.op === 'mul') return c.v > 1 ? 1 : 0;
  return -1;
}
/* 접촉 비용: 남은 체력 10마다 병사 1명 */
export const contactCost = (hp) => Math.max(1, Math.ceil(hp / SOLDIER_HP));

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
export const TAG_FULL_FROM = 15;
export const HARD_CHUNKS = 0.5;   // 어려움·매우 어려움(L15+)의 청크 수 배수
/* 판 중 위협 배수(적·벽·상자·철창 체력).
   SIM 8: 어려움 1.2 → 1.25 — 스치기가 안 물어 집중한 사람이 어려운 판(L15+)의 달리기에서 덜 죽었다(경기장 전 실패 35 → 29%, 스킬 안 누르는 사람 승률 +9%p).
   SIM 7의 승률·경기장 전 실패에 맞춘다(매우 어려움은 그대로 맞았다) */
const TAG_THREAT = { '': 1, hard: 1.25, super: 1.5, rest: 0.55 };
/* 2단계(P08): 무리 수 배수(태그), 졸개 체력(D의 몫 — 어려운 태그는 더 단단하다), 무리 압력 상한 */
const TAG_WAVE = { '': 1, hard: 1.2, super: 1.5, rest: 0.55 };
export const GRUNT_HP = { onboard: 0.15, early: 0.18, normal: 0.19, hard: 0.27 };
const gruntHpOf = (l, hardish) => (hardish ? GRUNT_HP.hard : l <= 4 ? GRUNT_HP.onboard : l <= 10 ? GRUNT_HP.early : GRUNT_HP.normal);
export const PRESSURE_MAX = 1.8;
export const BRUTE_X = 5;   // 거구 체력 = 졸개 × BRUTE_X
/* 단, 그대로 부딪혀도 골든 패스 병력의 이만큼까지만 잃게(작은 분대가 거구 하나에 몰살되지 않게).
   SIM 8: 0.4 → 0.55 — SIM 7 거구 접촉 손실의 반 넘게(53%)가 그림 끝에서 0.12m 안쪽 스치기였다(CONTACT_GRACE로 이제 안 문다).
   스친 것 대신 제대로 맞은 거구가 더 아프게 해 판 중 긴장(낙폭)을 SIM 7과 같게 둔다 */
export const BRUTE_CAP = 0.55;
/* P10: 못 부순 상자·철창에 부딪히면 남은 체력의 이만큼(10마다 1명)을 잃는다 */
export const CRATE_HIT = { normal: 0.25, hard: 0.5 };
/* 화면에 한꺼번에 보이는 좀비 수 상한(360×640에서 읽히게): 40m 구간 안 FOE_CAP마리. 넘치면 수를 줄이고 체력을 몰아 준다 */
export const FOE_CAP = 34;
export const FOE_WIN = 40;

/* 보스 정하는 법(레벨 태그·구간별). 상수는 tools/bench.mjs로 difficulty_targets 구간에 맞췄다.
   mode 'ref': 체력 = dps(m × 기준 병력, 기대 화력) × bossKill — 상자·특수병 없이 기준 병력으로 깰 수 있는지 보정에서 확인한다.
   mode 'pop'(어려움·매우 어려움): 사람 흉내 봇 무리(POP)를 경기장까지 돌려 각자 이길 수 있는 가장 큰 체력을 잰 뒤, 무리의 승률이
   band에 가장 가깝게 되는 체력. 단 H*(기준 봇이 기대 강화·영웅, 스킬 자동, 상자·특수병을 다 써서 도착 병력의 10%를 남기고 이기는
   가장 큰 체력)를 넘지 않는다 — 기준 봇은 늘 이긴다. 상자·철창을 쓰지 않으면 어려울 수 있다(일반 레벨은 없이도 깬다).
   qaKeep('ref'만): 배치 검사에 걸리면(서 있기만 해도 이기면) 보스를 조금씩 세게 하되, 사람 흉내 무리의 산만한 사람(sl3)이 이만큼은 이기는 데까지만.
   c: 보스가 분대에 닿기까지 c × bossKill 초(격앙 전 걸음 기준) */
export const BOSS_SPEC = {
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
export function bossSpecFor(L, tag = levelTag(L).tag) {
  const l = Math.max(1, Math.floor(L));
  if (tag === 'super') return BOSS_SPEC[l < TAG_FULL_FROM ? 'super10' : 'super'];
  if (tag === 'hard') return BOSS_SPEC[l < TAG_FULL_FROM ? 'hard5' : 'hard'];
  if (tag === 'rest') return BOSS_SPEC.rest;
  if (l <= 4) return BOSS_SPEC.onboard;
  return BOSS_SPEC[l <= 10 ? 'early' : 'normal'];
}

/* ---------- 레벨 기준값 ---------- */
export function levelParams(L) {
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
/* 도구용: 보정 표를 통째로 바꾼다({ sim, expect, levels }). 캐시도 비운다 */
export function useCal(t) { CALT = t || { sim: -1, levels: {} }; cache.clear(); parCache.clear(); for (const k in ratioCache) delete ratioCache[k]; }
export const calTable = () => CALT;
/* 회차 표(cyctable.js — 2회차부터의 L1~60 보정 결과). 도구용: 통째로 바꾼다({ sim, cycles: { 2: { levels } } }) */
let CYCT = CYC;
export function useCyc(t) { CYCT = t || { sim: -1, cycles: {} }; cache.clear(); parCache.clear(); }
export const cycTable = () => CYCT;
const heroCapAt = (L, c = 1) => (c > 1 ? heroCapC(c, L) : Math.min(5, 2 + Math.floor((Math.max(1, L) - 1) / 10)));   // roster.heroCap(C)과 같다
function draftExpect(l) {
  const u = Math.min(10, Math.floor((l - 1) / 5));
  return { start: u, fire: u, coin: u, hero: l >= UNLOCK.hero ? 'mungchi' : '', heroLv: l >= UNLOCK.hero ? Math.max(1, heroCapAt(l) - 1) : 0 };
}
/* 회차 c(2부터)의 기대 강화 = 1회차 EXPECT + 10·(c−1)단계, 영웅 +2·(c−1)레벨(ENDGAME.md 4절) — 앞 회차에서 다 올린 레벨(5 + 2·(c−2)) 아래로는 보지 않는다.
   회차의 값 곡선(store.upgCost)이 1회차의 걸음을 되풀이하게 되어 있어 강화가 붙는 순서도 1회차와 같다고 본다.
   57절: 최종 상한(강화 CAPS.upgFinal · 영웅 CAPS.heroFinal) 위로는 보지 않는다 — 2·3회차는 그대로(3회차 L60이 30 · Lv9), 4회차부터는 최종 상한 그대로 */
export const CYCLE_UPG = 10;
export const CYCLE_HERO = 2;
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
export function expectLoadout(L, c = 1) {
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
export const TRAP_FROM = 8;     // ×3(L10 전에는 ×2) 바로 뒤 ÷2 함정
export const SURGE_FROM = 5;    // 마지막 게이트 앞 몰이 청크
export const JACK_FROM = 4;     // 빨강 잭팟 줄
export const THINK_FROM = 5;    // 생각 줄(×2 대 +a, 겉보기 ±15%)
export const CRISIS_LEVELS = [3, 4];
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
export const PUMP_T = 3.2;
export const PUMP_RISE = 0.4;
export const CAP_BLUE = 0.35;
export const CAP_RED = 0.6;
export const RED_OVER = 0.25;
export const RED_OVER_MIN = 4;
/* 무한모드 구간을 만드는 동안만 1보다 작다(buildSegment가 걸었다 푼다): 덧셈 칸의 이득(+a, 쏘아 올리는 몫, 지원병 상자)을 이 배수로 줄여
   한 구간의 순성장을 묶는다(ENDLESS.gk). 캠페인 생성에서는 늘 1 — x·1 = x라 배치·숫자가 그대로다 */
let GK = 1;
const G = (x) => x * GK;
const blueCapOf = (ng) => Math.max(GK < 1 ? 2 : 6, nice(G(ng * CAP_BLUE)));
export function makeCell(op, v, ng, x0, x1, fire = 0, o = {}) {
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
/* SIM 9(파고들기) 마무리: 높인 빨간 칸은 빨리 오른다(c.fast배, RED_FAST_MIN~RED_FAST_MAX) — 대신 정말 닿는 칸에만 남긴다.
   레벨을 다 만든 뒤 칸마다 '앞 줄을 지나면 그 칸 앞에 서서 몰아 쏘기(기대 강화, 영웅 없음)'를 실제로 돌려 보고(focusPass),
   지날 때 값이 같은 줄 파란 칸의 끝을 RED_WIN만큼 넘게 하는 가장 작은 배수(0.5 단위)를 그 칸의 빠르기로 삼는다 —
   기대 강화로 몰아 쏘면 파랑보다 조금 낫고, 끝(MAX)까지는 화력 강화·뭉치·스킬이 있어야 닿는다.
   RED_FAST_MAX배로도 못 넘는 깊은 빨간 칸과 L1~RED_FROM−1(첫 안내 레벨)은 SIM 8 그대로(끝·빠르기 모두) — 화면의 MAX 표시가 거짓말이 되지 않게.
   레벨 배치(골든 패스·고정 위치 할당량)는 이 전에 끝나 SIM 8과 같다 */
export const RED_FROM = 5;
export const RED_FAST_MIN = 2;
export const RED_FAST_MAX = 4;
export const redWin = (blue, ng) => blue + Math.max(2, Math.ceil(0.05 * ng));
function redFast(lv) {
  const cand = [];
  lv.rows.forEach((r, i) => r.cells.forEach((c, j) => { if (c.cap0 != null) cand.push([i, j]); }));
  const off = (c) => { c.cap = c.cap0; delete c.cap0; };
  if (!cand.length) return;
  if (lv.L < RED_FROM) { for (const [i, j] of cand) off(lv.rows[i].cells[j]); return; }
  const co = expectLoadout(lv.L, lv.cycle || 1);
  for (const [i, j] of cand) {
    const row = lv.rows[i];
    const c = row.cells[j];
    const need = redWin(Math.max(...row.cells.filter((d) => d.op === 'add' && d.v0 > 0).map((d) => d.cap)), row.ng);
    const step0 = c.step;
    const at = (f) => { c.step = step0 / f; const v = focusPass(lv, co, i, j); return v != null && v >= need ? v : null; };
    const top = at(RED_FAST_MAX);
    if (top == null) { c.step = step0; off(c); continue; }
    // 오르는 몫은 배수에 거의 비례 — 넘는 데 드는 배수를 어림하고(0.5 단위로 올림) 확인, 모자라면 한 칸씩 올린다
    const rise = Math.max(1, (top - c.v0) / RED_FAST_MAX);
    let f = Math.min(RED_FAST_MAX, Math.max(RED_FAST_MIN, Math.ceil(((need - c.v0) / rise) * 2) / 2));
    while (f < RED_FAST_MAX && at(f) == null) f += 0.5;
    c.fast = f;
    c.step = step0 / f;
  }
}
/* 몰아 쏘기 한 번: 그 줄의 기준 병력(골든 패스 ng, 기대 강화, 영웅 없음)이 앞 줄(i−1)을 막 지나(사거리 30m보다 멀면 30m 앞에서) 칸 (i, j) 가운데에 서서
   쏘며 다가간다 — 그 사이의 적·소품·톱날만 남긴다(총알을 막고 분대를 문다). 그 칸을 지날 때의 값(못 지나거나 다른 칸이면 null) */
export function focusPass(lv, co, i, j) {
  const row = lv.rows[i];
  const c = row.cells[j];
  const z0 = Math.max(i > 0 ? lv.rows[i - 1].z + 0.5 : 0, row.z - BULLET_RANGE);
  const near = (z) => z > z0 && z < row.z + 2;
  const s = newGame({ ...lv, rows: [row], foes: lv.foes.filter((f) => near(f.z)), props: lv.props.filter((p) => near(p.z)), saws: lv.saws.filter((w) => near(w.z)), marks: [] },
    { start: row.ng, fire: co.fire });
  const q = s.squad;
  const cx = (c.x0 + c.x1) / 2;
  q.z = z0;
  q.x = cx;
  const id = s.rows[0].id;
  const max = Math.ceil((row.z - z0 + 4) / Math.max(1, lv.speed) / DT);
  while (s.phase === 'run' && s.tick < max) {
    step(s, steer(s, cx));
    for (const e of s.ev) if (e.t === 'gate' && e.row === id) return e.x >= c.x0 - 1e-6 && e.x <= c.x1 + 1e-6 ? e.v : null;
  }
  return null;
}

/* 레벨 생성 중 위협 체력의 기준 화력: 골든 패스 병력 × 기대 화력 × 그 청크의 태그 배수 */
/* 첫 레벨들(L1~4)은 위협을 골든 패스의 ONBOARD_REF배 병력 기준으로 — 뒤처진 초보도 살아남게 */
export const ONBOARD_REF = 0.75;
const threatD = (lv, ng) => dps(lv.L <= 4 ? ng * ONBOARD_REF : ng, 0, lv.fireE || 0) * (lv.thr || 1);
/* 다가오는 동안 쏠 수 있는 초: 총알이 닿는 30m를 분대(그리고 다가오는 적)가 좁히는 시간 */
const approachT = (p, foeSpd = 0) => (BULLET_RANGE - 2) / (p.speed + foeSpd);

/* 기준 플레이(골든 패스)가 이 칸을 고르면 몇 명이 되나 — 덧셈 칸은 2.4초쯤 쏴서 올린다고 본다(칸마다 오르는 빠르기대로) */
function goldenValue(n, c) {
  const v = c.op === 'add' ? Math.min(c.cap, c.v + Math.floor(0.75 * (c.rise ?? G(PUMP_RISE)) * n)) : c.v;
  return applyOp(n, c.op, v);
}

/* 좀비가 맞는 몸: 땅 위 타원 — 옆으로 ±FOE_HX·r(그 거리에서 그린 그림 폭 — 졸개 0.34m, 거구 0.76m), 앞뒤 ±r(그림자). 총알은 ±(r + 0.12)(멀리서 그린 크기) */
export const FOE_HX = 0.8;
/* 톱날이 맞는 몸: 땅 위 타원 — 옆으로 ±w.w/2(그린 날 폭), 앞뒤 ±SAW_HD */
export const SAW_HD = 0.35;
/* 톱날 피해(49절 — 개편 판만): 톱날마다 처음 닿는 순간 병력의 bite 몫을 한 번에 잃고, 닿아 있는 동안 초당 flat + rate × 병력.
   캠페인·앞 단계 판은 예전 그대로 초당 4 + 0.35 × 병력(보정표·지문이 그 규칙으로 잰 값) */
export const SAW2 = { bite: 0.08, flat: 6, rate: 0.55 };
export const FOE_BASE = {
  grunt: { r: 0.42, spd: 3.2, home: 0.9, homeDist: 24 },
  runner: { r: 0.36, spd: 6.2, home: 2.8, homeDist: 26 },
  brute: { r: 0.95, spd: 1.6, home: 0.5, homeDist: 20 },
  spit: { r: 0.5, spd: 0, home: 0, homeDist: 0 },
};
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
export const LEAK_K = 1.35;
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
export const LEAK_CAP = { wave: 0.3, surge: 0.4 };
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
  // 어려운 판을 쉽게 넘지 …100828 tokens truncated…? 40;
  if (s.phase === 'arena' && s.boss) return bossDodge(s, R);
  const D = dps(q.n, q.tier, s.fireLv);
  const vz = Math.max(1, q.vz);
  const span = R + 0.3;
  const cover = (x, x0, x1) => overlap(x - span, x + span, x0, x1) / (2 * span);
  const hitK = crateHitOf(s.params);
  let hasFoes = false;
  for (const f of s.foes) if (f.alive && f.z > q.z && f.z - q.z < 34) { hasFoes = true; break; }
  // 후보 자리: 고정 후보 + 지금 자리 + 톱날·독침을 막 비켜서는 자리
  const cands = CANDS.slice();
  cands.push(clamp(q.x, -EDGE, EDGE));
  for (const w of s.saws) {
    const dz = w.z - q.z;
    if (dz < -1 || dz > 16) continue;
    const sx = sawAt(w, Math.max(0, dz / vz));
    const gap = R + w.w / 2 + 0.35;
    cands.push(clamp(sx - gap, -EDGE, EDGE), clamp(sx + gap, -EDGE, EDGE));
  }
  for (const sp of s.spits) {
    if (sp.t > 0.95) continue;
    const gap = R + (sp.shell ? sp.r : 1.2) + 0.3;   // 81절 포탄은 반경 r
    cands.push(clamp(sp.x - gap, -EDGE, EDGE), clamp(sp.x + gap, -EDGE, EDGE));
  }
  const mines = s.mines ? s.mines.filter((m) => m.alive && m.z > q.z - 1 && m.z - q.z < 30) : null;   // 81절 지뢰 줄: 줄마다 가장 넓은 틈의 가운데
  if (mines && mines.length) {
    const rows = new Map();
    for (const m of mines) { const k = Math.round(m.z); (rows.get(k) || rows.set(k, []).get(k)).push(m.x); }
    for (const xs of rows.values()) {
      xs.sort((a, b) => a - b);
      const ps = [-EDGE - 1, ...xs, EDGE + 1];
      let bi = 0; for (let i = 1; i < ps.length - 1; i++) if (ps[i + 1] - ps[i] > ps[bi + 1] - ps[bi]) bi = i;
      cands.push(clamp((ps[bi] + ps[bi + 1]) / 2, -EDGE, EDGE));
    }
  }
  const moles = s.foes.filter((f) => f.alive && f.elite === 'mole' && !f.up && f.z > q.z && f.z - q.z < 24);   // 83절 땅굴 좀비: 흙더미 줄에서 비킨다
  for (const f of moles) { const gp = hitHalf(R) + TRAP3.mole.r + 0.3; cands.push(clamp(f.x - gp, -EDGE, EDGE), clamp(f.x + gp, -EDGE, EDGE)); }
  const roads = s.flames ? s.flames.filter((zn) => zn.road && zn.z + zn.len / 2 > q.z - 1 && zn.z - q.z < 30) : null;   // 78절 길의 불 · 낙석: 비킬 자리
  if (roads) for (const zn of roads) cands.push(clamp(zn.x - zn.w / 2 - R - 0.3, -EDGE, EDGE), clamp(zn.x + zn.w / 2 + R + 0.3, -EDGE, EDGE));
  const rocks = s.rocks ? s.rocks.filter((o) => o.st < 2 && o.z > q.z - 1 && o.z - q.z < 30) : null;
  if (rocks) for (const o of rocks) cands.push(clamp(o.x - TRAP3.rock.r - R - 0.3, -EDGE, EDGE), clamp(o.x + TRAP3.rock.r + R + 0.3, -EDGE, EDGE));
  const pools = s.pools || null;
  if (pools) for (const pl of pools) {
    if (pl.hit || pl.z < q.z - 1 || pl.z - q.z > 34) continue;
    const gap = R + POOL_R + 0.3;
    cands.push(clamp(pl.x - gap, -EDGE, EDGE), clamp(pl.x + gap, -EDGE, EDGE));
  }
  // 톱날 한 번 스치는 손실(띠를 지나는 시간 동안 초당 4 + 0.35n의 대부분 — 개편 판은 처음 닿는 한 입 + 초당 SAW2, 49절)
  const sawCost = physOf(s)
    ? q.n * SAW2.bite + (SAW2.flat + SAW2.rate * q.n) * ((2 * (0.55 * R + 0.35)) / vz) * 0.8 + 1
    : (4 + 0.35 * q.n) * ((2 * (0.55 * R + 0.35)) / vz) * 0.8 + 1;
  // 2단계 장애물: 장갑문에 들어가는 총알 몫, 앞에 있는 폭발 드럼통(보상은 없다 — 옆 상자를 같이 쏘면 상자째 터진다. 개편 판은 60절부터 못 터뜨리고 닿으면 벽처럼 남은 체력만큼 잃는다)
  const dk = doorMul(s), bldDrum = physOf(s);
  const drums = [];
  for (const p of s.props) if (p.kind === 'drum' && p.alive && !p.passed && p.z > q.z - 1 && p.z - q.z < 40) drums.push(p);
  let row = null;
  for (const r of s.rows) if (!r.done && r.z > q.z && r.z - q.z < sight) { if (!row || r.z < row.z) row = r; }
  const horizon = row ? row.z : q.z + 34;
  let best = -Infinity;
  let bestX = q.x;
  for (let ci = 0; ci < cands.length; ci++) {
    const x = cands[ci];
    const travel = Math.abs(x - q.x) / 10 + 0.15;
    let val = -Math.abs(x - q.x) * 0.02;
    if (row) {
      const tReach = (row.z - q.z) / vz;
      // 제때 못 가면 지금 칸을 지나게 된다
      const at = travel < tReach ? x : q.x;
      const c = row.cells[pickCell(row, at)];
      let v = c.v;
      if (c.op === 'add' && opt.pump !== false) {
        const shoot = Math.max(0, tReach - travel - 0.2);
        v = Math.min(c.cap, c.v + Math.floor((D * cover(at, c.x0, c.x1) * shoot / c.step) * 0.9));
      }
      const after = applyOp(q.n, c.op, v, nMax(s));
      val += after <= 0 ? -q.n * 2 : after - q.n;
      if (c.op === 'unit' && opt.specials !== false) val += spWorth(s, c.k);
    }
    // 벽·상자·철창: 그 자리에서 쏴서 못 부수면 남은 만큼 잃는다(상자·철창은 crateHit만큼 — P10, 모든 봇이 장애물로 본다).
    // 부술 수 있으면 보상: 보통 상자는 상자를 챙기는 봇만, 앞에 게이트 줄이 보이지 않을 때. 열쇠 상자(p.key)는 누구나(opt.keys=false가 아니면)
    for (const p of s.props) {
      if (!p.alive || p.passed || p.z < q.z || p.z > horizon + 0.5 || p.z - q.z > 34 || (p.kind === 'drum' && !bldDrum)) continue;
      const t = (p.z - q.z) / vz;
      const shot = D * cover(x, p.x0, p.x1) * Math.max(0, t - travel) * 0.85;
      const ov = overlap(x - R, x + R, p.x0, p.x1) / (2 * R);
      const left = p.kind === 'door' ? p.hp - shot * dk : p.hp - shot;
      if (p.kind === 'wall' || p.kind === 'door' || p.kind === 'drum') {
        if (ov > 0 && left > 0) val -= contactCost(left) * Math.min(1, ov * 2) + 1;
        continue;
      }
      if (left > 0) {
        if (ov > 0) val -= contactCost(left * hitK) * Math.min(1, ov * 2) + 0.5;
        continue;
      }
      if (row && !p.key) continue;
      if (drums.length && drums.some((d) => cover(x, d.x0, d.x1) > 0 && blastReach(d, p))) continue;   // 이 자리의 총알이 옆 드럼통도 터뜨린다 — 상자째 잃는다
      const r = p.reward;
      if (r.type === 'unit') { if (opt.specials !== false) val += spWorth(s, r.k); }
      else if (opt.crates !== false || (p.key && opt.keys !== false)) val += crateWorth(s, p);
    }
    // 톱날: 지나가는 순간 톱날이 있을 자리(오가는 움직임을 그대로 앞질러 본다)
    for (const w of s.saws) {
      const dz = w.z - q.z;
      if (dz < -0.5 || dz > 16) continue;
      const tw = Math.max(0, dz / vz);
      const at = travel < tw ? x : q.x;
      if (Math.abs(sawAt(w, tw) - at) < R + w.w / 2 + 0.25) val -= sawCost;
    }
    // 독침: 떨어질 때까지 비켜설 수 있으면 그 자리, 아니면 지금 자리가 맞는다
    for (const sp of s.spits) {
      if (sp.t > 0.95) continue;
      const at = moveTime(x - q.x) + 0.05 < sp.t ? x : q.x;
      const sr = sp.shell ? sp.r : 1.2;
      const ov = overlap(at - R, at + R, sp.x - sr, sp.x + sr) / (2 * R);
      if (ov > 0) val -= Math.ceil((sp.shell ? TRAP3.cannon.hit : 0.3) * ov * q.n) + 1;
    }
    for (const f of moles) { const ta = Math.max(0, (f.z - q.z - TRAP3.mole.rise) / vz); const at = moveTime(x - q.x) + 0.05 < ta + TRAP3.mole.warn ? x : q.x; if (Math.abs(at - f.x) < hitHalf(R) + TRAP3.mole.r) val -= q.n * TRAP3.mole.hit + 1; }
    if (mines) for (const m of mines) { const ta = Math.max(0, (m.z - q.z) / vz); const at = moveTime(x - q.x) + 0.05 < ta ? x : q.x; if (Math.abs(at - m.x) < hitHalf(R)) { val -= q.n * TRAP3.mine.hit + 1; break; } }   // 81절 지뢰
    // 78절 길의 불 · 낙석: 그 자리가 불 위 · 돌 아래면 그 몫
    if (roads) for (const zn of roads) { const ta = Math.max(0, (zn.z - zn.len / 2 - q.z) / vz); const at = moveTime(x - q.x) + 0.05 < ta ? x : q.x; if (Math.abs(at - zn.x) < zn.w / 2 + R * 0.6) val -= q.n * (TRAP3.fire.hit + TRAP3.fire.rate * zn.len / vz) + 1; }
    if (rocks) for (const o of rocks) { const ta = Math.max(0, (o.z - q.z) / vz); const at = moveTime(x - q.x) + 0.05 < ta ? x : q.x; if (Math.abs(at - o.x) < TRAP3.rock.r + R) val -= q.n * TRAP3.rock.hit + 1; }
    // 오염 웅덩이: 닿을 때 해로운(예고가 끝났고 아직 남아 있는) 웅덩이를 그 자리에서 밟게 되나
    if (pools) for (const pl of pools) {
      if (pl.hit || pl.z < q.z - 1 || pl.z - q.z > 34) continue;
      const ta = Math.max(0, (pl.z - q.z - R) / vz);
      if (ta < pl.t - 0.05 || ta > Math.max(0, pl.t) + pl.life) continue;
      const at = moveTime(x - q.x) + 0.05 < ta ? x : q.x;
      const ov = overlap(at - R, at + R, pl.x - POOL_R, pl.x + POOL_R) / (2 * R);
      if (ov > 0) val -= Math.ceil(POOL_HIT * ov * q.n) + 1;
    }
    // 무리: 이 자리에 닿을 적(다가오는 동안 옆으로 따라붙는 만큼 포함) 중 쏴서 못 잡는 만큼.
    // 총알은 분대 폭(±span) 앞으로만 나가므로, 옆에서 파고드는 적은 폭 안에 들어온 뒤에야 맞는다
    if (hasFoes) val -= hordeCost(s, x, R, span, D, vz) / SOLDIER_HP;
    if (val > best + 1e-9) { best = val; bestX = x; }
  }
  let tx = bestX;
  // 다음 줄의 칸 경계에 서지 않는다 — 고른 칸 쪽으로 비켜 선다(경계 위 x는 왼쪽 칸이다)
  if (row) {
    const want = pickCell(row, tx);
    for (let i = 1; i < row.cells.length; i++) {
      const x0 = row.cells[i].x0;
      if (Math.abs(tx - x0) < 0.4) tx = want >= i ? x0 + 0.4 : x0 - 0.4;
    }
  }
  return clamp(tx, -EDGE, EDGE);
}

/* 보스전: 보스 정면(총알이 맞는 곳)에 서고, 내려찍기 예고가 뜨면 구역 밖으로. 비켜설 곳이 둘이면 제때 닿는 곳 중 보스에 가까운 쪽 */
function bossDodge(s, R) {
  const q = s.squad;
  const b = s.boss;
  let tx = clamp(b.x, -EDGE, EDGE);
  // 93절: 돌진의 띠도 내려찍기처럼 피한다(남은 초 = 겨누기 + 들이받기)
  const band = b.slam || (b.dash && { x0: b.dash.x0, x1: b.dash.x1, t: b.dash.go ? b.dash.t : b.dash.t + BOSS_PAT.charge.dash });
  if (band) {
    const pad = 0.4 + SLAM_EDGE * R;
    const inZone = (x) => x >= band.x0 - pad && x <= band.x1 + pad;
    if (inZone(q.x) || inZone(tx)) {
      const cands = [band.x0 - pad - 0.3, band.x1 + pad + 0.3].filter((x) => x >= -EDGE && x <= EDGE);
      const late = (x) => (moveTime(x - q.x) + 0.1 > band.t ? 100 : 0);
      cands.sort((a, c) => late(a) + Math.abs(a - b.x) * 0.5 + Math.abs(a - q.x) * 0.3 - (late(c) + Math.abs(c - b.x) * 0.5 + Math.abs(c - q.x) * 0.3));
      if (cands.length) tx = cands[0];
    }
  }
  // 개편 판 보스의 좀비 장벽(23절): 가까운 줄(9m 안)이 앞을 막으면 빈틈으로(내려찍기 · 돌진 예고가 없을 때만 — 예고가 먼저)
  if (b.pat && !band) {
    let rz = Infinity;
    for (const f of s.foes) if (f.alive && f.line && f.z > q.z && f.z - q.z < 9 && f.z < rz) rz = f.z;
    if (rz < Infinity) {
      const row = s.foes.filter((f) => f.alive && f.line && Math.abs(f.z - rz) < 1.2);
      const clear = (x) => row.reduce((m, f) => Math.min(m, Math.abs(f.x - x)), Infinity);
      if (clear(tx) < hitHalf(R) + 0.6) {
        let best = tx, bc = -1;
        for (let x = -EDGE; x <= EDGE + 1e-9; x += 0.25) { const c = clear(x) - Math.abs(x - q.x) * 0.05; if (c > bc) { bc = c; best = x; } }
        if (clear(best) > hitHalf(R) + 0.3) tx = best;
      }
    }
  }
  // 개편 판 보스의 독침 세례: 떨어질 자리(±SPIT_R, 범위 강화면 sp.r)에 걸치면 가까운 옆으로 비켜선다(내려찍기 구역은 피해서)
  if (b.pat && s.spits.length) {
    const H = hitHalf(R) + 0.3;
    const bad = (x) => s.spits.some((sp) => sp.t > 0 && Math.abs(sp.x - x) < H + (sp.r || SPIT_R)) || (band && x >= band.x0 - SLAM_EDGE * R - 0.4 && x <= band.x1 + SLAM_EDGE * R + 0.4);
    if (bad(tx)) {
      let best = tx, bd = Infinity;
      for (let dx = 0.5; dx <= 2 * EDGE; dx += 0.5) for (const x of [q.x - dx, q.x + dx]) if (x >= -EDGE && x <= EDGE && !bad(x) && Math.abs(x - q.x) < bd) { bd = Math.abs(x - q.x); best = x; }
      tx = best;
    }
  }
  return tx;
}

export function botInput(s, opt) {
  const inp = steer(s, botTarget(s, opt));
  inp.skill = heroWants(s);
  return inp;
}

/* 분대가 x에 서 있으면 닿을 적들의 '쏴서 못 잡는 체력'(봇 판단용). 적마다: 닿기까지 tc초, 따라붙기는 homeDist 안에서부터 초당 home m,
   총알 폭 안에 든 뒤로 사거리 안에서 맞는다. 닿을 적의 체력 합 − 화력 × 0.85 × (그 적들이 맞는 평균 초) */
function hordeCost(s, x, R, span, D, vz) {
  return foeLeftover(s.foes, x, R, span, D, vz, s.squad.z, shieldMul(s));
}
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
/* 톱날이 t초 뒤 있을 x(xa~xb를 spd로 오간다) */
export function sawAt(w, t) {
  const L = w.xb - w.xa;
  if (!(L > 0)) return w.xa;
  const per = 2 * L;
  let u = (w.x - w.xa) + w.dir * w.spd * t;
  u = ((u % per) + per) % per;
  return w.xa + (u <= L ? u : per - u);
}
/* 상자 보상이 병사 몇 명 몫인가(봇 판단용). 열쇠 상자는 다음 난관을 넘게 해 주므로 더 크게 본다 */
export const KEY_WORTH = 0.25;
export function crateWorth(s, p) {
  const q = s.squad;
  const r = p.reward;
  const v = r.type === 'gun' ? (q.tier < tierMax(s) ? q.n * 0.25 + 3 : 2) : r.type === 'men' ? r.v : r.type === 'fx' ? (fxCan(s, r.a) ? 3 + q.n * FX_WORTH : 2) : r.type === 'gunlv' ? 3 + q.n * FX_WORTH : 2;   // 69.2: 총 Lv 상자는 탄 효과만큼
  return v + (p.key ? KEY_WORTH * q.n : 0);
}
/* 특수병 한 명이 병사 몇 명 몫인가(봇 판단용). 이미 있는 병과의 레벨 올리기는 합류의 SP_UP_WORTH배(SIM 9) —
   단 SIM 8에서 같은 병과가 바뀌던 병사 몫보다 낮게 보지는 않는다(봇의 길이 SIM 8보다 나빠지지 않게) */
const SP_WORTH = { medic: 0.1, sniper: 0.09, rocket: 0.12, flame: 0.1 };   // 화염병(4단계 판만)은 초안 — 밸런스 때 잰다
export const SP_UP_WORTH = 0.6;
export function spWorth(s, k) {
  const q = s.squad;
  const lv = spLv(q, k);
  const men = Math.max(5, nice(0.12 * q.n));
  if (lv && lv < spLvMax(s)) return Math.max(men, 3 + q.n * SP_WORTH[k] * SP_UP_WORTH);
  if (lv || q.sp.length >= spMax(s) || q.n < spEscort(s) * (q.sp.length + 1)) return men;
  return 3 + q.n * SP_WORTH[k];
}

/* ---------- 보정 ----------
   레벨마다 기준 봇을 '그 레벨의 기대 강화(EXPECT) + 기대 영웅의 상시 효과'로 돌려 보스 체력·별 기준·지원 병력을 정한다.
   기준 봇이 보정에 실패하면(경기장에 못 가거나 정한 보스를 못 이기면) 다른 시드로 다시 만든다.
   L1~120은 미리 계산한 표(caltable.js)를 쓰고, 그 뒤는 처음 열 때 계산한다. */
const cache = new Map();
export const CAL_FIELDS = ['attempt', 'bare', 'bossHp', 'arrive', 'arriveStrong', 'arriveWeak', 'par', 'calTier', 'helpStart', 'Hstar', 'qa'];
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
  const lv = calibrateLevel(key, RUNTIME_TRIES);
  cache.set(key, lv);
  return lv;
}
/* 회차 c(2부터)의 레벨: 회차 표(cyctable.js — 2 · 3 · 4회차)대로. 4회차부터는 회차마다 같은 레벨이라(기대 강화가 최종 상한 30단계 · Lv9에서 멈추고,
   배치 · 대왕 패턴 순서도 3회차의 것 — buildLevel0 · cycBoss) 4회차 표를 쓴다(CYC_TOP). 72절 전에는 4회차부터 레벨을 처음 열 때 그 자리에서
   보정했는데, 72절의 회차 배치는 그 빠른 길(배치 검사의 보스 올리기 없음)에서 서 있기 검사를 자주 못 넘어 배치를 거듭 보정했다(휴대폰에서 몇 초).
   표가 없으면(SIM이 다르면) 예전처럼 그 자리에서 보정한다 — 배치는 cycKeep(4회차부터는 3회차 표의 배치)를 먼저 본다 */
export const CYC_TOP = 4;
export function cycKeep(key, c) {
  const t = c > 3 && CYCT && CYCT.sim === SIM && CYCT.cycles && CYCT.cycles[3];
  const e = t && t.levels && t.levels[key];
  return e ? e.attempt : keepAttempt(key);
}
function prepareCycle(key, c) {
  const ck = `${c}:${key}`;
  if (cache.has(ck)) return cache.get(ck);
  const T = CYCT && CYCT.sim === SIM && CYCT.cycles && CYCT.cycles[Math.min(c, CYC_TOP)];
  const pre = T && T.levels && T.levels[key];
  let lv;
  if (pre) {
    lv = buildLevel(key, pre.attempt, !!pre.bare, c);
    for (const f of CAL_FIELDS) lv[f] = pre[f];
  } else lv = calibrateLevel(key, RUNTIME_TRIES, cycKeep(key, c), c, true);
  cache.set(ck, lv);
  return lv;
}

/* 보정 표를 쓰지 않고 실제로 보정한다(표 만들기·검증·표 밖 레벨용). tries = 배치를 몇 번까지 다시 만드나(표는 8, 그 자리에서는 RUNTIME_TRIES).
   배치 검사를 끝까지 못 넘으면 처음 보정된 배치(lv.qa = false).
   keep(SIM 8): 먼저 볼 배치 — 보정 표에 이미 적힌 배치(keepAttempt). 규칙(SIM)을 바꿔도 그 배치가 새 규칙의 보정·배치 검사를 넘으면 그대로 써서,
   판정만 고쳤는데 플레이어가 알던 레벨이 통째로 다른 배치로 바뀌지 않게 한다. 못 넘으면 0번 배치부터 다시 고른다. 표 밖 레벨(그 자리 보정)은 없음 */
export const CAL_TRIES = 8;
export const RUNTIME_TRIES = 4;
/* 72.7: 처음 tries개 배치 중 서 있기 검사를 넘긴 것이 모두 벽이면(벽 검사가 막았다) 배치를 이만큼 더 본다 — 벽 검사를 하는 보정(표 만들기)만.
   2회차 L56(쉼)은 쉬운 배치일수록 서 있기만 해도 이겨 검사를 넘긴 배치가 어려운 길(함정 길 둘 · 가속 몰이)뿐이었고, 그중 '가장 나은 벽'이 골라져
   산만한 사람이 경기장 전에 무너졌다(집중한 사람 72% · 산만한 사람 41% — 다른 쉼 레벨은 91% · 75% 넘게). 끝까지 없으면 예전처럼 가장 나은 벽 */
export const WALL_TRIES = 8;
/* 표에 적힌 배치(어느 SIM의 표든 — 도구는 CALT.keep으로 이전 표의 배치를 넘긴다) */
export function keepAttempt(key) {
  const k = CALT && CALT.keep ? CALT.keep[key] : CALT && CALT.levels && CALT.levels[key] ? CALT.levels[key].attempt : null;
  return Number.isInteger(k) && k >= 0 ? k : null;
}
export function calibrateLevel(key, tries = CAL_TRIES, keep = keepAttempt(key), cycle = 1, fast = false) {
  let lv = null;
  let firstOk = null;
  // 3패 지원 병력은 끝에 고른 배치에서만 잰다(보스 체력과 상관없어 결과는 같고, 배치 검사에서 떨어진 배치에 판 한 번씩을 덜 돈다)
  const help = new Map();
  // 표에 적힌 배치는 먼저 본다 — 72.7의 더 본 배치(tries 위)도(그 자리 보정은 벽 검사를 하지 않아 tries까지만)
  const order = keep != null && keep < tries + (fast ? 0 : WALL_TRIES) ? [keep] : [];
  for (let a = 0; a < tries; a++) if (a !== keep) order.push(a);
  const lastTry = order[order.length - 1];   // 'pop' 보정(어려움 · 매우 어려움)만 쓴다 — 벽 검사가 없어 72.7로 배치를 더 보지 않는다
  let done = false;
  let more = false;
  // 그 자리 보정(표 밖 레벨 — keep 없음)은 bare로 다시 보정하기를 한 번까지만(휴대폰에서 레벨 시작이 늦어지지 않게 — 보정은 많아야 tries + 1번)
  let bareLeft = keep == null || fast ? 1 : Infinity;
  // SIM 11: 서 있기 검사는 넘겼지만 벽 검사를 못 넘은 배치(가장 나은 것이 끝내 다른 배치가 없을 때의 대안)
  const walls = [];
  for (let i = 0; i < order.length; i++) {
    const attempt = order[i];
    // SIM 9: 먼저 새 규칙 그대로. 보정은 됐는데 서 있기만 해도 이기면(MAX 칸이 한 자리에 선 분대를 도운 곳)
    // 같은 배치를 SIM 8처럼(bare) 다시 보정한다 — 레벨이 통째로 바뀌거나 보스가 세지는 것보다 그 레벨만 MAX 칸을 빼는 쪽이 낫다
    let hasMax = false;
    for (const bare of [false, true]) {
      // MAX 칸이 없는 배치는 bare와 병과만 다르다 — SIM 8처럼 바로 qaBoost(다시 보정하지 않는다)
      if (bare && (!hasMax || bareLeft-- <= 0)) break;
      lv = buildLevel(key, attempt, bare, cycle);
      if (fast) lv.fast = true;
      if (!bare) hasMax = lv.rows.some((r) => r.cells.some((c) => c.cap0 != null));
      const cal = calibrate(lv, { last: attempt === lastTry });
      if (!cal.ok) { lv.failed = true; break; }   // 보정이 안 되는 배치는 bare로도 다시 보지 않는다(서 있기와 상관없는 실패)
      Object.assign(lv, cal.lv);
      help.set(lv, cal.help);
      // 배치 검사: 한 자리에 서 있기만 해서는 이기지 못해야 한다. 못 넘으면 SIM 8처럼(bare), 그래도 못 넘으면 보스를 조금 세게(qaBoost),
      // 그래도 안 되면 다른 배치로. 끝까지 못 넘으면 처음 보정된 배치를 쓴다(lv.qa = false — 테스트가 어느 레벨인지 본다)
      if (!firstOk) firstOk = lv;
      if (standStillLoses(lv) || ((bare || !hasMax || bareLeft <= 0) && key <= POP_MAX && !fast && qaBoost(lv))) {
        // SIM 11: 벽 검사 — 사람 흉내 봇이 경기장까지 가야 한다. 못 가면 다른 배치로(벽은 MAX 칸과 상관없어 bare로 다시 보지 않는다)
        const wall = wallCheck(lv);
        if (!wall || wall.ok) { lv.qa = true; done = true; break; }
        lv.qa = true;
        lv.wall = wall;
        walls.push(lv);
        break;
      }
      lv.qa = false;
    }
    if (done) break;
    // 72.7: 서 있기 검사를 넘긴 배치가 모두 벽이었으면 배치를 WALL_TRIES개 더 본다(한 번만 — 벽 검사를 하는 보정에서만 walls가 찬다)
    if (i === order.length - 1 && walls.length && !more) { more = true; for (let a = tries; a < tries + WALL_TRIES; a++) if (a !== keep) order.push(a); }
  }
  // 모든 배치가 벽이면(보정·서 있기 검사는 넘긴 것 중) 경기장 도달률이 가장 나은 배치
  if (!done && walls.length) lv = walls.reduce((best, x) => (x.wall.score > best.wall.score ? x : best));
  else if (!done && firstOk) lv = firstOk;
  if (lv.failed) {
    // 끝까지 실패하면 추정치로 보스를 약하게 둔다
    lv.arrive = Math.max(START_N, lv.golden[lv.golden.length - 1] || START_N);
    lv.arriveStrong = lv.arriveWeak = lv.arrive;
    lv.bossHp = Math.round(dps(lv.arrive, 0, lv.fireE || 0) * lv.params.bossKill * 0.6);
    lv.par = Math.max(1, Math.round(lv.arrive * 0.5));
    lv.calTier = 0;
    lv.Hstar = 0;
    lv.helpStart = Math.max(5, nice(0.2 * lv.arrive));
  } else lv.helpStart = help.get(lv)();
  return lv;
}

const maxTicksOf = (lv) => Math.ceil((lv.arenaZ / lv.speed + 60) / DT);
/* 배치 검사(P03의 뒷받침): 판 내내 한 자리(QA_XS)에 서 있는 분대가 — 기대 강화로도, 그 진행에서 살 수 있는 최대 강화로도 — 이기면 안 된다.
   L1은 튜토리얼(둘째 줄부터 오른쪽이 정답)이라 뺀다 */
export const QA_XS = [-4.4, -2.5, 0, 2.5, 4.4];
export function capLoadout(L, c = 1) {
  const u = upgCap(L, c);
  return { start: START_N + 2 * u, fire: u, hero: c > 1 || L >= UNLOCK.hero ? { id: 'mungchi', lv: heroCapAt(L, c) } : null };
}
/* 서 있기만 해도 이기는 배치('ref' 보스): 보스 체력을 ×QA_MULS 차례로 올려 다시 보정해 본다. 산만한 사람(sl3)이 qaKeep 아래로
   떨어지거나 기준 봇이 못 이기면 그만둔다(원래 값으로 되돌림) */
const QA_MULS = [1.1, 1.2, 1.32, 1.45, 1.6];
/* 보스를 올릴 때 산만한 사람 무리의 '이길 수 있는 체력'에 두는 여유 — 보정 표본에 맞춰 너무 올리지 않게(새 표본에서는 승률이 내려간다) */
const QA_MARGIN = 1.1;
const QA_POP_K = 24;   // 배치 검사에서 보스를 올릴 때 보는 산만한 사람 판 수
function qaBoost(lv) {
  const spec = lv.params.boss;
  if (spec.mode !== 'ref' || !spec.qaKeep) return false;
  const keep = {};
  for (const f of CAL_FIELDS) keep[f] = lv[f];
  const sl3 = popCaps(lv, expectLoadout(lv.L, lv.cycle || 1), maxTicksOf(lv), ['sl3'], QA_POP_K).sl3;
  for (const mul of QA_MULS) {
    const cal = calibrate(lv, { hpMul: mul });
    if (!cal.ok || sl3.filter((c) => c >= cal.lv.bossHp * QA_MARGIN).length < spec.qaKeep * sl3.length) break;
    Object.assign(lv, cal.lv);
    if (standStillLoses(lv)) return true;
  }
  Object.assign(lv, keep);
  return false;
}
export function standStillLoses(lv) {
  if (lv.L <= 1) return true;
  const maxTicks = maxTicksOf(lv);
  // 그 자리에서 보정하는 레벨(L > POP_MAX)은 휴대폰에서도 빠르게: 기대 강화로, 가장 자주 이기는 자리(±2.5, 0)만
  const fast = lv.L > POP_MAX || !!lv.fast;
  const cy = lv.cycle || 1;
  for (const co of fast ? [expectLoadout(lv.L, cy)] : [expectLoadout(lv.L, cy), capLoadout(lv.L, cy)]) {
    for (const x of fast ? [-2.5, 0, 2.5] : QA_XS) {
      const s = runTo(newGame(lv, co), (t) => { const inp = steer(t, x); inp.skill = heroWants(t); return inp; }, maxTicks);
      if (s.phase === 'won') return false;
    }
  }
  return true;
}
/* 배치의 벽 검사(SIM 11): 사람 흉내 봇이 달리기에서 죽지 않고 경기장까지 가는 비율(보스 체력과 상관없다 — 달리기만 돈다).
   무리·지킨 줄·몰이가 가까이 몰린 배치는 집중한 사람(on)의 도달률이 20~70%까지 떨어졌다(L43·44·47·58·49·27 — 같은 판을 기준 봇은 늘 넘고, 보스 체력으로는 못 고친다).
   임계값은 SIM 10 표 L5~60(레벨마다 64판)의 도달률 분포에서 벽과 보통 사이의 빈 틈(일반: 73% ↔ 88%, 쉼: 67% ↔ 84%)에 둔다 —
   on 집중한 사람, sl3 산만한 사람(산만한 사람은 원래 더 못 가므로 낮게). 어려움·매우 어려움은 경기장 전 실패가 목표라(L15+ 30% 이상) 보지 않는다.
   L5~POP_MAX의 일반·쉼 레벨 — 1회차와 회차 표(2·3·4회차: 72절부터 무한모드의 길의 것이 섞여 1회차 배치와 다르다 — 그 회차의 기대 강화로 잰다).
   그 자리에서 보정하는 레벨(1회차 L121+ · 회차 표가 없을 때)은 휴대폰에서 느려지지 않게 건너뛴다(4회차부터는 4회차 표 — CYC_TOP) */
export const WALL = { normal: { on: 0.82, sl3: 0.45 }, rest: { on: 0.9, sl3: 0.78 } };
export const WALL_FROM = 5;
export const WALL_K = 48;
/* 사람 흉내 무리(on·sl3)가 경기장에 닿는 비율 { on, sl3 } — 시드는 보정(popCaps)과 따로 쓴다 */
export function reachRates(lv, co, K = WALL_K, maxTicks = maxTicksOf(lv)) {
  const out = {};
  for (const t of POP) {
    if (t.id !== 'on' && t.id !== 'sl3') continue;
    let n = 0;
    for (let j = 0; j < K; j++) {
      const pol = humanBot(hash(VERSION, 'wall', lv.L, lv.attempt, t.id, j), t.err, t.skill, t);
      if (runTo(newGame(lv, co), pol, maxTicks, true).phase === 'arena') n++;
    }
    out[t.id] = n / K;
  }
  return out;
}
/* 벽 검사 대상이 아니면 null, 아니면 { ok, score, on, sl3 } — score = 임계값 대비 가장 모자란 비율(1 이상이면 통과) */
export function wallCheck(lv) {
  if (lv.L < WALL_FROM || lv.L > POP_MAX || lv.fast) return null;
  const th = WALL[lv.params.tag || 'normal'];
  if (!th) return null;
  const r = reachRates(lv, expectLoadout(lv.L, lv.cycle || 1));
  const score = Math.min(r.on / th.on, r.sl3 / th.sl3);
  return { ok: score >= 1, score, on: r.on, sl3: r.sl3 };
}
const WEAK = { pump: false, crates: false, specials: false };
/* 봇 정책: 기준 봇(스킬 on/off), 약한 기준(쏘아 올리기·상자·특수병 모름, 스킬 끔) */
const polStrong = (skill) => (s) => { const inp = steer(s, botTarget(s)); inp.skill = skill ? heroWants(s) : false; return inp; };
const polWeak = (s) => ({ ...steer(s, botTarget(s, WEAK)), skill: false });
function runTo(s, pol, maxTicks, arenaOnly) {
  while ((s.phase === 'run' || (!arenaOnly && s.phase === 'arena')) && s.tick < maxTicks) step(s, pol(s));
  return s;
}
/* 경기장 입장 상태에서 보스 체력만 바꿔 끝까지 */
function fightFrom(a, pol, hp, maxTicks, mod) {
  const s = structuredClone(a);
  s.boss.hp = s.boss.max = hp;
  if (mod) mod(s);
  while (s.phase === 'arena' && s.tick < maxTicks) step(s, pol(s));
  return s;
}

/* 3패 지원: 시작 병력에 더하면 '약한 기준'의 도착 병력이 HELP_GAIN만큼 늘어나는 수(×게이트를 거치며 불어나는 몫을 뺀다).
   지원 판은 별 1개까지(main.js) */
export const HELP_GAIN = { '': 0.85, rest: 0.4, hard: 1.9, super: 3.0 };   // 2단계: 판 중 실패가 늘어 1단계(0.6·0.25·1.5·0.7)보다 크게. 3단계: 매우 어려움 1.0 → 3.0(지원 받은 산만한 사람 72~75% → 85~95%)
function helpFor(lv, co, w, maxTicks) {
  const gain = HELP_GAIN[lv.tag || ''] ?? 0.25;
  const arr0 = w.squad.n;
  // 약한 기준이 지난 칸들의 곱(시작 병력 1명이 도착 때 몇 명이 되나)
  let M = 1;
  for (const r of w.rows) {
    if (!r.done || r.chosen < 0) continue;
    const c = r.cells[r.chosen];
    if (c.op === 'mul') M *= c.v; else if (c.op === 'div') M /= c.v;
  }
  let h = Math.max(5, Math.round((gain * arr0) / Math.max(1, M)));
  const t = runTo(newGame(lv, { ...co, start: co.start + h }), polWeak, maxTicks, true);
  if (t.phase === 'arena' && arr0 > 0) {
    const got = t.squad.n / arr0 - 1;
    if (got > 0.01) h = clamp(Math.round((h * gain) / got), Math.ceil(h / 3), h * 3);
    else h *= 3;
  }
  return Math.max(5, nice(h));
}

/* ---------- 사람 흉내 무리(어려움·매우 어려움 보스 체력) ----------
   humanBot: tests/bots.mjs의 sloppy와 같은 규칙(같은 시드면 같은 입력 — 테스트로 확인) — 0.3초(18틱) 늦은 반응, 게이트를 쏴서 올리는
   효과·상자를 모르고 겉보기 숫자로 고르며, 1초마다 err 확률로 0.5~1.15초 동안 엉뚱한 곳으로 간다. skill이면 heroWants 규칙으로 스킬.
   상태는 f.st(평범한 객체), f.clone()으로 그 자리부터 복제한다. */
function nextRnd(st) {
  st.a = (st.a + 0x6D2B79F5) >>> 0;
  let t = st.a;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export function humanBot(seed, err = 0.1, skill = false, opt = {}) {
  const st = { a: seed >>> 0, hist: [], wrongUntil: -1, wrongX: 0 };
  const lag = opt.lag || 18;
  // opt.pump: 덧셈 칸을 쏘면 오르는 것을 아는 사람(L1 안내 '쏘면 숫자가 올라가요'를 따르는 사람) — 상자는 여전히 모른다
  const bo = opt.full ? undefined : { pump: !!opt.pump, crates: false };
  const f = (s) => {
    st.hist.push(botTarget(s, bo));
    if (st.hist.length > 40) st.hist.splice(0, st.hist.length - 20);
    let tx = st.hist.length > lag ? st.hist[st.hist.length - 1 - lag] : 0;
    if (s.tick % 60 === 0 && nextRnd(st) < err) { st.wrongUntil = s.tick + 30 + Math.floor(nextRnd(st) * 40); st.wrongX = (nextRnd(st) * 2 - 1) * 4; }
    if (s.tick < st.wrongUntil) tx = st.wrongX;
    const inp = steer(s, tx);
    if (skill) inp.skill = heroWants(s);
    return inp;
  };
  f.st = st;
  f.clone = () => { const g = humanBot(seed, err, skill, opt); Object.assign(g.st, structuredClone(st)); return g; };
  return f;
}
/* 무리: on 집중한 사람(스킬 씀), off 집중했지만 스킬을 안 누르는 사람, sl3 산만한 사람, pump 집중했고 덧셈 칸을 쏘아 올리는 사람
   (3단계 — 게임이 L1부터 가르치는 것을 쓰는 사람도 구간에 들게). 종류마다 POP_K판.
   (숙련자 expert를 넣어 보았지만 체력이 H*를 넘을 수 없어 — 기준 봇은 늘 이긴다 — 숙련자 승률은 거의 그대로였다) */
export const POP = [
  { id: 'on', err: 0.1, skill: true, w: 1.5 },
  { id: 'off', err: 0.1, skill: false, w: 0.6 },
  { id: 'sl3', err: 0.3, skill: true, w: 0.5 },
  { id: 'pump', err: 0.1, skill: true, pump: true, w: 1 },
];
/* 무리가 원하는 체력이 H*의 POP_OVER배를 넘으면(기준 봇이 사람 흉내보다 크게 못한 배치) 다른 배치로 다시 만든다 */
export const POP_OVER = 1.08;
/* 3단계: 24 → 48(표본이 작으면 보정 표본에 맞춘 체력이 새 표본에서 10~20%p 쉽게 나왔다) */
export const POP_K = 48;
export const POP_MAX = 120;   // 여기까지는 무리로 맞춘다(caltable.js). 그 뒤는 H* × popRatio
/* 무리 한 판씩: 경기장까지 돈 뒤, 이 사람이 이길 수 있는 가장 큰 보스 체력(이분 탐색 7번, 기하 평균) */
export function popCaps(lv, co, maxTicks = maxTicksOf(lv), ids = null, K = POP_K) {
  const out = {};
  for (const t of POP) {
    if (ids && !ids.includes(t.id)) continue;
    out[t.id] = [];
    for (let j = 0; j < K; j++) {
      const pol = humanBot(hash(VERSION, 'cal', lv.L, lv.attempt, t.id, j), t.err, t.skill, t);
      const a = runTo(newGame(lv, co), pol, maxTicks, true);
      if (a.phase !== 'arena') { out[t.id].push(0); continue; }
      const base = dps(a.squad.n, a.squad.tier, a.fireLv) * lv.params.bossKill;
      const wins = (h) => fightFrom(a, pol.clone(), Math.max(1, Math.round(h)), maxTicks).phase === 'won';
      let lo = 0.3;
      let hi = 3;
      if (!wins(base * lo)) { out[t.id].push(0); continue; }
      if (wins(base * hi)) lo = hi;
      else for (let i = 0; i < 7; i++) { const mid = Math.sqrt(lo * hi); if (wins(base * mid)) lo = mid; else hi = mid; }
      out[t.id].push(Math.round(base * lo));
    }
  }
  return out;
}
/* 무리의 '이길 수 있는 체력'들 → 승률이 band에 가장 가까운 체력. 체력 h에서 이기는 사람 = cap ≥ h.
   cap 사이 구간마다 벌점(구간 밖으로 벗어난 만큼의 제곱 × 가중치)을 매기고, 벌점이 가장 작은 구간들 중 가운데 구간의 기하 중점 */
export function popPick(caps, band) {
  const all = [...new Set(Object.values(caps).flat().filter((c) => c > 0))].sort((a, b) => a - b);
  if (!all.length) return 0;
  const score = (h) => {
    let sc = 0;
    for (const t of POP) {
      const a = caps[t.id];
      const b = band[t.id];
      if (!a || !a.length || !b) continue;
      const win = a.filter((c) => c >= h).length / a.length;
      const d = win < b[0] ? b[0] - win : win > b[1] ? win - b[1] : 0;
      sc += ((band.w && band.w[t.id]) ?? t.w) * d * d;
    }
    return sc;
  };
  // 구간 k: (all[k-1], all[k]] — 그 안의 h에서 이기는 사람은 cap ≥ all[k]. 마지막 구간(all[m-1], ∞)은 아무도 못 이긴다
  const mids = all.map((u, k) => (k ? Math.sqrt(all[k - 1] * u) : u * 0.9));
  mids.push(all[all.length - 1] * 1.1);
  const ups = [...all, Infinity];
  let best = Infinity;
  let pick = [];
  ups.forEach((u, k) => {
    const sc = score(u === Infinity ? Infinity : u);
    if (sc < best - 1e-12) { best = sc; pick = [k]; } else if (Math.abs(sc - best) <= 1e-12) pick.push(k);
  });
  return { h: mids[pick[Math.floor((pick.length - 1) / 2)]], score: best };
}
export function popHp(lv, co, band, maxTicks) {
  return popPick(popCaps(lv, co, maxTicks), band);
}
/* L(POP_MAX+1)부터: 표(caltable.js)에서 같은 태그 레벨들(L61~POP_MAX)의 '체력 / H*' 중앙값. 표가 없으면 기본값 */
const POP_RATIO0 = { hard: 0.85, super: 0.9 };
const ratioCache = {};
export function popRatio(tag) {
  if (ratioCache[tag] != null) return ratioCache[tag];
  const T = CALT && CALT.sim === SIM && CALT.levels;
  const r = [];
  if (T) for (const k in T) if (+k > 60 && +k <= POP_MAX && levelTag(+k).tag === tag && T[k].Hstar > 0) r.push(T[k].bossHp / T[k].Hstar);
  r.sort((a, b) => a - b);
  ratioCache[tag] = r.length >= 3 ? r[Math.floor(r.length / 2)] : POP_RATIO0[tag] ?? 0.9;
  return ratioCache[tag];
}

/* 정면에 선 분대의 총알 중 보스에 맞는 몫(퍼짐 ±(반지름+0.3) 중 ±BOSS_HIT 안) */
export const bossHitFrac = (n) => Math.min(1, BOSS_HIT / (radius(n) + 0.3));
/* H*는 '이기면서 도착 병력의 H_KEEP 이상을 남기는' 가장 큰 체력 — 병사 한두 명으로 겨우 이기는 판을 기준으로 삼지 않게(별 기준이 무너지지 않게) */
export const H_KEEP = 0.1;
/* 어려운 레벨의 별 기준: 스킬 없는 기준 봇이 도착 병력의 PAR_KEEP 이상 남기고 이기면 그 수, 아니면(겨우 이기거나 지면) 스킬을 쓴 쪽 */
export const PAR_KEEP = 0.25;

/* 72절: 2회차부터의 레벨은 무한모드의 길의 것(칸막이 미로 · 가속 몰이 · 함정 길 …)이 섞여, 앞을 다 보고 늦지 않는 기준 봇이 사람 흉내 봇보다
   2~6배 많이 경기장에 데려가는 배치가 있다(미로의 열린 곳 · 몰이의 줄을 0.3초 늦은 손은 놓친다 — 1회차 배치에서는 1.2~1.3배). 기준 병력(보스 체력 ·
   졸개 체력의 바탕)을 집중한 사람(on — err 0.1, 0.3초 늦은 손) k판의 도착 병력 중앙값(낮은 쪽)의 mul배로 막는다. 경기장 전에 무너진 판은 0.
   1회차는 쓰지 않는다(보정 표 · 지문 그대로). 그 자리 보정(4회차부터)은 판 수를 줄인다(kFast) */
export const CAMP_HUMAN = { mul: 1.5, k: 8, kFast: 3 };
const HUMAN_ARR = new WeakMap();   // 같은 배치는 한 번만(배치 검사의 qaBoost가 보스 체력만 바꿔 다시 보정한다)
function humanArrive(lv, co, maxTicks, K) {
  if (HUMAN_ARR.has(lv)) return HUMAN_ARR.get(lv);
  const a = [];
  for (let j = 0; j < K; j++) {
    const s = runTo(newGame(lv, co), humanBot(hash(VERSION, 'campHuman', lv.L, lv.attempt, lv.cycle || 1, j), 0.1, true), maxTicks, true);
    a.push(s.phase === 'arena' ? s.squad.n : 0);
  }
  a.sort((x, y) => x - y);
  HUMAN_ARR.set(lv, a[(a.length - 1) >> 1]);
  return HUMAN_ARR.get(lv);
}
export function calibrate(lv, opt = {}) {
  const maxTicks = maxTicksOf(lv);
  const co = expectLoadout(lv.L, lv.cycle || 1);
  const spec = lv.params.boss;
  const fire = co.fire;
  const kill = lv.params.bossKill;
  // 약한 기준: 게이트를 쏴서 올릴 줄 모르고 상자·특수병도 안 챙기는(그래도 피하기는 하는) 플레이
  const w = runTo(newGame(lv, co), polWeak, maxTicks, true);
  if (w.phase !== 'arena') return { ok: false };
  // 기준 봇(스킬 끔 — 스킬을 안 누르는 사람 기준)
  const s = runTo(newGame(lv, co), polStrong(false), maxTicks, true);
  if (s.phase !== 'arena') return { ok: false };
  const arrive = s.squad.n;
  // 기준 병력: 의무병이 되살린 몫은 빼고, 약한 기준의 두 배를 넘지 않게(쏘아 올리기·상자에 기대는 레벨).
  // 72절: 2회차부터는 집중한 사람 무리의 도착 병력(중앙값)의 CAMP_HUMAN배도 넘지 않게(칸막이 미로 · 몰이 · 함정 길 — 앞을 다 보는 봇만 크게 데려가는 곳)
  let ref = Math.max(co.start, Math.min(arrive - s.stats.healedAtArena, 2 * w.squad.n));
  if ((lv.cycle || 1) > 1) ref = Math.max(co.start, Math.min(ref, Math.round(CAMP_HUMAN.mul * humanArrive(lv, co, maxTicks, lv.fast ? CAMP_HUMAN.kFast : CAMP_HUMAN.k))));
  // 보스가 부르는 졸개의 체력은 기준 병력(lv.arrive)을 따른다 — 보정의 싸움도 실제 판과 같게
  lv.arrive = ref;
  s.bossRef = ref;
  let hp;
  let par;
  let Hstar = 0;
  if (spec.mode === 'pop') {
    // H*: 스킬·상자·특수병을 다 쓰는 기준 봇이 도착 병력의 10%를 남기고 이기는 가장 큰 체력(이분 탐색 10번) — 보스 체력의 상한
    const sk = runTo(newGame(lv, co), polStrong(true), maxTicks, true);
    if (sk.phase !== 'arena') return { ok: false };
    sk.bossRef = ref;
    const base = dps(sk.squad.n, 0, fire) * kill;
    const keep = Math.max(1, Math.ceil(H_KEEP * sk.squad.n));
    const wins = (h) => { const t = fightFrom(sk, polStrong(true), Math.round(h), maxTicks); return t.phase === 'won' && t.squad.n >= keep; };
    let lo = 0.3;
    let hi = 6;
    if (!wins(base * lo)) return { ok: false };
    if (wins(base * hi)) lo = hi;
    else for (let i = 0; i < 10; i++) { const mid = (lo + hi) / 2; if (wins(base * mid)) lo = mid; else hi = mid; }
    Hstar = Math.round(base * lo);
    // L1~POP_MAX: 사람 흉내 무리로 맞춘 체력. 그 뒤(그 자리에서 보정하는 레벨)는 표의 같은 태그 레벨들의 '체력 / H*' 중앙값을 곱한다
    const pop = lv.L <= POP_MAX && !lv.fast ? popHp(lv, co, spec.band, maxTicks) : { h: Hstar * popRatio(lv.tag), score: 0 };
    const want = pop.h;
    if (want > Hstar * POP_OVER && !opt.last) return { ok: false };
    hp = Math.max(30, Math.round(Math.min(want, Hstar)));
    // 이기는지 다시 확인(이분 탐색은 단조가 아닐 수 있다)
    let won = null;
    for (let i = 0; i < 12; i++) {
      const t = fightFrom(sk, polStrong(true), hp, maxTicks);
      if (t.phase === 'won' && t.squad.n >= keep) { won = t; break; }
      hp = Math.round(hp * 0.96);
    }
    if (!won) return { ok: false };
    // 별 기준: 스킬을 안 쓴 기준 봇 — 지거나 겨우 이기면(도착 병력의 PAR_KEEP 아래) 스킬을 쓴 쪽
    const t = fightFrom(s, polStrong(false), hp, maxTicks);
    par = t.phase === 'won' && t.squad.n >= Math.ceil(PAR_KEEP * s.squad.n) ? t.squad.n : won.squad.n;
  } else {
    // m은 '정면에 선 기준 병력이 bossKill초 동안 주는 피해'의 배수
    hp = Math.max(30, Math.round(dps(ref * spec.m, 0, fire) * kill * bossHitFrac(ref) * (opt.hpMul || 1)));
    // 상자·특수병 없이도: 무기 단계 0, 특수병 없이, 기준 병력으로 시작해 이길 수 있어야 한다 — 못 이기면 이길 때까지 조금씩 낮춘다
    const noHelp = (x) => {
      x.squad.n = Math.min(x.squad.n, ref); x.squad.peak = x.squad.n; x.squad.tier = 0; x.squad.sp = []; x.squad.pool = 0; x.rockets = [];
    };
    let wonBare = false;
    for (let i = 0; i < 16 && !wonBare; i++) {
      if (fightFrom(s, polStrong(false), hp, maxTicks, noHelp).phase === 'won') wonBare = true;
      else hp = Math.max(30, Math.round(hp * 0.95));
    }
    if (!wonBare) return { ok: false };
    const t = fightFrom(s, polStrong(false), hp, maxTicks);
    if (t.phase !== 'won') return { ok: false };
    par = t.squad.n;
  }
  // 3패 지원 병력(helpStart)은 경기장 앞까지만 돌아 보스 체력과 상관없다 — 고른 배치에서만 재게 함수로 넘긴다(calibrateLevel)
  return { ok: true, lv: { bossHp: hp, arrive: ref, arriveStrong: arrive, arriveWeak: w.squad.n, par, calTier: s.squad.tier, Hstar }, help: () => helpFor(lv, co, w, maxTicks) };
}

/* 별 기준 병력: 기준 봇이 '그 플레이어의 강화와 출격 영웅'을 달고 돌았을 때 남기는 병력.
   영웅은 상시 효과만 — 스킬은 쓰지 않는다(스킬을 안 누르는 사람이 영웅 때문에 별을 덜 받지 않게).
   스킬 없이 지는 판(어려운 레벨에서 강화가 모자랄 때)은 스킬을 쓴 결과, 그래도 지면 그 레벨의 기준(lv.par).
   강화·영웅은 이기기 쉽게 해 주지만 별은 실력으로. */
const parCache = new Map();
const sameHero = (a, b) => (!a && !b) || (a && b && a.id === b.id && (a.lv | 0) === (b.lv | 0) && heroStar(a) === heroStar(b));
export function parFor(lv, start = START_N, fire = 0, hero = null, pet = null, ammo = '') {
  const E = expectLoadout(lv.L, lv.cycle || 1);
  if (pet && !PETS[pet.id]) pet = null;
  if (!AMMO[ammo]) ammo = '';
  if (start === E.start && fire === E.fire && sameHero(hero, E.hero) && !pet && !ammo) return lv.par;
  const key = `${lv.cycle || 1}:${lv.L}:${lv.attempt}:${start}:${fire}:${hero ? hero.id + hero.lv + (heroStar(hero) ? '*' + heroStar(hero) : '') : '-'}:${pet ? pet.id + pet.lv : '-'}:${ammo}`;   // 단계 4: 대장의 성(성 특성 — 3성 이상만 키가 바뀐다)
  if (parCache.has(key)) return parCache.get(key);
  const maxTicks = maxTicksOf(lv);
  let par = lv.par;
  // 펫은 기대값으로(petAvg) — 펫 때문에 별이 쉬워지지 않게, 그렇다고 par가 한 판의 운에 흔들리지도 않게
  const a = runTo(newGame(lv, { start, fire, hero, pet, petAvg: true, ammo }), polStrong(false), maxTicks);
  if (a.phase === 'won') par = a.squad.n;
  else if (hero) {
    const b = runTo(newGame(lv, { start, fire, hero, pet, petAvg: true, ammo }), polStrong(true), maxTicks);
    if (b.phase === 'won') par = b.squad.n;
  }
  par = Math.max(1, par);
  parCache.set(key, par);
  return par;
}

/* 별: 이기면 1개, 기준 병력(par)의 STAR_TWO 이상이면 2개, STAR_THREE 이상이면 3개.
   문턱은 기대 강화의 sloppy0.1이 이긴 판 중 3★ 25-45%, 2★ 이상 60-80%가 되게 bench로 맞췄다(par는 스킬 없는 기준 봇 그대로).
   lv를 주면 그 레벨 태그의 문턱을 쓴다(없으면 일반 레벨 문턱).
   STARS_CYC(72.6): 회차에서는 사람이 남기는 병력이 par에 더 가깝다(집중한 사람이 이긴 판의 남은 병력 / par 중앙값 보통 1회차 0.79 · 3회차 0.91) —
   1회차 문턱이면 3회차 보통 · 쉼에서 이긴 판의 절반 넘게 별 셋이라, 별 셋 문턱만 회차마다 올려 1회차와 비슷한 비율로(2회차 95% · 3회차부터 100%) */
export const STARS = {
  '': { two: 0.55, three: 0.9 },
  rest: { two: 0.55, three: 0.9 },
  hard: { two: 0.55, three: 0.9 },
  super: { two: 0.55, three: 0.9 },
};
export const STARS_CYC = { 2: 0.95, 3: 1 };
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
  const reach = q.z + 0.55 * radius(q.n) + b.r * 0.6;
  const v = b.walk * (b.enraged ? 1.25 : 1);
  if (!(v > 0)) return null;
  return Math.max(0, (b.z - reach) / v);
}

/* 진행률(0~1) — 보스전이면 보스 체력으로 */
export function progress(s) {
  if (s.boss) return 1;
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
  const R = radius(q.n);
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

/* 상태 해시 — 결정성 테스트용 */
export function stateHash(s) {
  const q = s.squad;
  let h = hash(s.tick, q.n, q.x.toFixed(6), q.z.toFixed(6), s.phase);
  for (const f of s.foes) if (f.alive) h = hash(h, f.id, f.hp.toFixed(4), f.x.toFixed(4), f.z.toFixed(4));
  for (const r of s.rows) for (const c of r.cells) h = hash(h, c.v, c.acc.toFixed(4));
  if (s.boss) h = hash(h, s.boss.hp.toFixed(4), s.boss.z.toFixed(4));
  for (const m of q.sp) h = hash(h, m.k, m.cd.toFixed(4), m.lv || 1);
  h = hash(h, q.pool.toFixed(4), q.recent.toFixed(4), q.healAcc.toFixed(4), q.lossFrac.toFixed(4));
  if (q.fogAcc) h = hash(h, 'fog', q.fogAcc.toFixed(4));
  if (q.heat) h = hash(h, 'heat', q.heat.toFixed(3));
  if (s.endless && s.endless.mut && s.endless.mut.length) h = hash(h, 'mut', s.endless.mut.join(','));
  if (s.endless && s.endless.medicAt !== undefined) h = hash(h, 'medicAt', s.endless.medicAt);
  if (s.endless && s.endless.fin) h = hash(h, 'fin', s.endless.fin.fire, s.endless.fin.def, s.fireLv.toFixed(4));   // 57.7: 산 판에만
  if (s.boss) h = hash(h, s.boss.bonus.toFixed(4));
  for (const rk of s.rockets) h = hash(h, rk.x.toFixed(4), rk.z.toFixed(4), rk.t.toFixed(4));
  if (s.hero) h = hash(h, s.hero.charge.toFixed(4), s.hero.act.toFixed(4), s.hero.cd.toFixed(4), s.hero.shot.toFixed(4));
  if (s.hero && s.hero.star) h = hash(h, 'star', s.hero.star);   // 성 특성(3성 이상인 대장만 — 없으면 해시 그대로)
  // 3단계: 2단계 상태도(상자·열쇠·벽, 몰이 알림, 톱날, 무기 단계·속도, 독침, 총알, 줄 고른 칸, 난수, 코인)
  h = hash(h, s.rs >>> 0, q.tier, q.vx.toFixed(4), s.stats.coins, s.stats.lost, s.nextId);
  for (const p of s.props) h = hash(h, p.id, p.alive ? 1 : 0, p.passed ? 1 : 0, p.hp.toFixed(3));
  for (const m of s.marks) h = hash(h, m.z, m.done ? 1 : 0);
  for (const w of s.saws) h = hash(h, w.id, w.x.toFixed(4), w.dir);
  for (const r of s.rows) h = hash(h, r.id, r.done ? 1 : 0, r.chosen);
  for (const sp of s.spits) h = hash(h, sp.id, sp.x.toFixed(4), sp.t.toFixed(4));
  h = hash(h, s.bullets.length);
  for (const b of s.bullets) h = hash(h, b.x.toFixed(3), b.z.toFixed(3));
  if (s.boss) h = hash(h, s.boss.x.toFixed(4), s.boss.slam ? s.boss.slam.t.toFixed(4) : -1, s.boss.slamCd.toFixed(4), s.boss.summonCd.toFixed(4));
  // 펫(안 데려간 판에는 없다 — 해시 그대로)
  if (s.pet) h = hash(h, s.pet.id, s.pet.lv, s.pet.rs >>> 0, s.pet.procs, s.pet.acc.toFixed(4), s.pet.double ? 1 : 0);
  if (s.endless && s.endless.bld) for (const p of [s.pet, ...(s.pets || [])]) if (p && p.cdT) h = hash(h, 'cheerCd', p.cdT.toFixed(4));   // 불도롱뇽이 쉬는 동안(무한모드)
  if (s.pets) for (const p of s.pets) h = hash(h, p.id, p.lv, p.rs >>> 0, p.procs, p.acc.toFixed(4), p.double ? 1 : 0);
  if (s.res) for (const id of Object.keys(s.res).sort()) h = hash(h, 'res', id, s.res[id]);   // 공명(원정 판에만 — 없으면 해시 그대로)
  // 탄종(보통탄 판에는 없다 — 해시 그대로)
  if (s.ammo) { h = hash(h, s.ammo); for (const f of s.foes) if (f.alive && f.slowT > s.t) h = hash(h, f.id, f.slowT.toFixed(4)); }
  // 무한모드(캠페인 판에는 없다 — 해시 그대로)
  if (s.divs) for (const d of s.divs) h = hash(h, d.id, d.z0.toFixed(3), d.z1.toFixed(3), d.risk);
  if (s.lanes) for (const l of s.lanes) h = hash(h, 'lane', l.id, l.k, l.z0.toFixed(3), l.z1.toFixed(3), l.open.map((o) => o.map((v) => +(+v).toFixed(3)).join(':')).join(','));
  if (s.pools) for (const p of s.pools) h = hash(h, p.id, p.x.toFixed(4), p.z.toFixed(4), p.t.toFixed(4), p.life.toFixed(4), p.hit);
  // 불 지대(화염병 줄을 연 판에 화염병이 놓은 동안만 필드가 있다 — 없는 판은 해시 그대로)
  if (s.flames) for (const zn of s.flames) h = hash(h, 'fire', zn.id, zn.x.toFixed(4), zn.z.toFixed(4), zn.w.toFixed(4), zn.len.toFixed(4), zn.t.toFixed(4), zn.d.toFixed(4));
  if (s.endless) { const e = s.endless; h = hash(h, e.seed, e.seg, e.bosses, e.bank, e.wait.toFixed(4), e.z0.toFixed(4), s.L, s.arenaZ.toFixed(4), (s.refMul || 1).toFixed(6)); }
  // 보스 뒤 3택 1(연 판에만 필드가 있다 — 안 연 판은 해시 그대로)
  if (s.endless && s.endless.unl != null) { const e = s.endless; h = hash(h, e.unl, e.ammo.join(','), e.picks.join(','), e.offer ? e.offer.map((c) => c.k + (c.u || c.a || c.r || '') + (c.syn ? '*' : '')).join(',') : '-'); }
  // 빌드 개편(연 판에만)
  if (s.endless && s.endless.bld) {
    const B = s.endless.bld, of = s.endless.offer;
    if (B.enh) h = hash(h, 'enh', Object.keys(ENH).map((k) => (B.enh[k] ? B.enh[k].r + ':' + B.enh[k].l : '-')).join(','));
    if (B.gt) h = hash(h, 'gun', B.gt, GUN_IDS.map((g) => (B.gl && B.gl[g]) | 0).join(','), B.gp || '-');
    h = hash(h, 'bld', B.gun, B.chg, B.dur, B.shield, B.armor, B.shieldLeft, B.rr, B.rrn, B.pi, B.more, B.curse, B.rel, '', B.down.map((d) => d.k + d.lv).join(','),
      of ? of.map((c) => (c.b || c.h || c.g || '') + (c.n || 0)).join(',') : '-');
  }
  // 2단계(탄 효과 — 연 판에만): 효과 레벨(AMMO_IDS 순서), 탄종 상자 내용물, 출격 탄종이 없을 때의 빙결
  const fx = fxOf(s);
  if (fx) {
    h = hash(h, AMMO_IDS.map((a) => fx[a] | 0).join(''));
    const nw = AMMO_IDS2.filter((a) => !AMMO_IDS.includes(a)).map((a) => fx[a] | 0).join('');   // 24절 새 탄(가진 판만 — 예전 지문 그대로)
    if (/[1-9]/.test(nw)) h = hash(h, nw);
    for (const p of s.props) if (p.reward && p.reward.type === 'fx') h = hash(h, p.id, p.reward.a);
    if (!s.ammo && fx.frost) for (const f of s.foes) if (f.alive && f.slowT > s.t) h = hash(h, f.id, f.slowT.toFixed(4));
    // 장애물(4구간부터): 장갑문·드럼통(소품 종류), 방패 정예, 알린 장애물 종류
    for (const p of s.props) if (p.kind === 'door' || p.kind === 'drum') h = hash(h, p.id, p.kind);
    for (const f of s.foes) if (f.alive && f.elite === 'shield') h = hash(h, f.id, 'shield');
    if (s.endless.obsSeen) h = hash(h, 'obs', s.endless.obsSeen.join(','));
  }
  if (s.endless && s.endless.flame) h = hash(h, 'flame');
  if (s.endless && s.endless.relicsOpen) h = hash(h, 'relics', s.endless.relicsOpen.join(','));
  if (s.endless && s.endless.dawn) h = hash(h, 'dawn');   // 8-E2(넘긴 판에만)
  // 3단계 유물(연 판에만): 얻은 것·쓴 것, 최고 병력(화면의 위기 신호 문턱), 방패막이 막은 구간, 유물이 바꾼 상자 병력·덧셈 칸 빠르기
  if (s.endless && s.endless.relics) {
    const e = s.endless;
    h = hash(h, e.relics.join(','), e.spent.join(','), q.peak);
    if (e.wardAt !== undefined) h = hash(h, 'ward', e.wardAt, e.wardId);
    if (e.relics.length) {
      for (const p of s.props) if (p.reward && (p.reward.type === 'men' || p.reward.mul)) h = hash(h, p.id, p.reward.v | 0, p.reward.mul || 0);
      for (const r of s.rows) for (const c of r.cells) if (c.op === 'add') h = hash(h, c.step.toFixed(6));
    }
  }
  if (s.raid) h = hash(h, 'raid', s.raid.k, s.raid.c, s.raid.armor, s.raid.wall);
  if (s.raid && s.raid.fix) h = hash(h, 'fix');   // 복구 의뢰 판(단계 6 — 있을 때만)   // 방어전(mode 'raid' 판에만 — 없으면 해시 그대로)
  return h;
}
