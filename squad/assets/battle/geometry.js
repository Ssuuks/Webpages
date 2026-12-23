// B01 collision/motion primitives, extracted from pinned main core.js.
export const ROAD = 5;            // 도로 반폭
export const EDGE = 4.4;          // 분대 중심이 갈 수 있는 끝
export const SOLDIER_HP = 10;     // 부딪히면 남은 체력 10마다 병사 1명을 잃는다
export const MAX_N = 9999;
/* 충돌 크기(SIM 8): 분대가 실제로 맞는 몸은 그린 무리(가장자리 병사 그림 끝 = 반지름 R, 앞뒤 ±SQUAD_DEPTH·R)보다
   옆으로 CONTACT_GRACE m 안쪽(hitHalf) — 화면에서 스치기만 한 것(2px 안팎)은 안 맞는다. 적·톱날·독침·벽·상자·철창이 모두 이 몸으로 잰다.
   봇·레벨 생성·독침 공정성(spitEscape)은 그린 크기(R)로 판단한다(사람이 보고 피하는 크기 — 은혜는 덤) */
export const CONTACT_GRACE = 0.12;
export const SQUAD_DEPTH = 0.55;
/** Main hero follows the squad center, just outside its front/rear edge. No extra collision body. */
export const heroDepthOffset = (formation, R) => formation === 'front' ? SQUAD_DEPTH * R + 1.5 : formation === 'rear' ? -(SQUAD_DEPTH * R + 0.8) : 0;
/* 병사 한 명(R = radius(1) = 0.53)은 그림 한 장이 전부라 그 그림의 반폭(가장 작게 그리는 화면에서 0.35m)까지만 — 셋 이하일 때만 걸린다 */
export const SOLO_HALF = 0.34;
/** 부대 반지름을 실제로 맞는 가로 반폭으로 바꾼다(가장자리는 봐준다). */
export const hitHalf = (R) => Math.min(R - CONTACT_GRACE, SOLO_HALF + 1.5 * (R - 0.53));
/* 분대 몸(옆 ±hx, 앞뒤 ±hz 네모)과 땅 위 타원(가운데에서 dx·dz 떨어진, 반지름 a·b — 좀비·톱날의 발밑, 그림자 크기)이 겹치나.
   네모와 타원이 겹치는 것과 똑같다(모서리는 둥글다 — 좀비가 분대 모서리를 비스듬히 지나갈 때 그림이 닿아야 문다) */
export function touches(dx, dz, hx, hz, a, b) {
  const ex = Math.max(0, Math.abs(dx) - hx) / a;
  const ez = Math.max(0, Math.abs(dz) - hz) / b;
  return ex * ex + ez * ez < 1;
}
/* 내려찍기는 분대의 몸(반지름 R) 기준: 중심이 빨간 구역에서 SLAM_EDGE·R 안쪽이면 맞는다(큰 분대는 더 멀리 비켜야 한다) */
export const SLAM_EDGE = 0.4;
/* 한 손 조작(좌우 누르기)으로 x를 d m 옮기는 데 걸리는 초 — 서 있다가 가속 80m/s², 최고 11m/s(step의 이동 상수와 같다).
   공정성 규칙(P14): 한 칸 넘게 움직여야 피하는 예고는 moveTime + REACT_FAR 이상, 옆 칸 회피 예고도 WARN_MIN 이상 */
export const ACCEL = 80;
export const VMAX = 11;
export const REACT_FAR = 0.45;
export const WARN_MIN = 0.7;
/** 부대가 옆으로 d만큼 가는 데 걸리는 시간. */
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
export const R_MAX = 2.4;
/** 병력 수에 따른 부대 반지름(cap이 상한). */
export function radiusWithCap(n, cap) { return Math.min(cap, 0.35 + 0.18 * Math.sqrt(Math.max(1, n))); }
