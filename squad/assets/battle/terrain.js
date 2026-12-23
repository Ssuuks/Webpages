// B01 terrain geometry/runtime constraints. Layout generation remains a mode owner.
import { ROAD, EDGE } from './geometry.js';
import { clamp } from '../kernel/math.js';
import { DT } from '../kernel/contracts.js';
/* 갈림길(분리대) 상수. nose: 청크 시작부터 코까지, FORK_TAPER: 코에서 완전히 갈릴 때까지(이 사이에 분대 몸이 가운데에서 밀려난다),
   wall: 완전히 갈린 뒤 벽까지, after: 벽 뒤 분리대 끝까지(보상 상자는 벽 7m 뒤), men: 지원병 상자 크기(병력 몫) */
export const FORK_FROM = 2;
/* 지형(ENDGAME.md 18.7 — 빌드 개편 판만, 바퀴 3·4·5부터): 늦게 보이는 길(갈림길 위험한 쪽의 벽·문 숫자가 HIDE_DIST m 안에서야 보인다, 대신 병사 보상 ×HIDE_BONUS),
   촘촘한 함정(쉼 줄이 30 → TIGHT_REST m, 톱날 하나 더), 연속 갈림길(갈림길 바로 뒤에 또 하나). 세 갈래는 분대 몸(반지름 2.4m)이 칸(3.3m)에 안 들어가 넣지 않는다 [수치는 초안] */
export const TERRAIN = { hideFrom: 13, hideP: 0.25, hideDist: 16, hideRef: 14, hideBonus: 1.3, tightFrom: 19, tightRest: 16, chainFrom: 25 };   // 74절: 늦게 보이는 갈림길 hideP 0.5 → 0.25('?'가 너무 잦다)
/* 늦게 보이는 길의 숫자가 보이는 거리(64절): hideDist m는 hideRef m/s에서의 거리 — 더 빠르면 그만큼 멀리(보이는 시간 1.14초 그대로) */
export const hideDistOf = (v) => TERRAIN.hideDist * Math.max(1, (v || 0) / TERRAIN.hideRef);
/* 칸막이 구간(ENDGAME.md 22절 — 개편 판만, 몸이 좁아(BUILD.narrow) 세 칸에 들어간다): 길을 칸막이 둘(LANE_X)로 세 칸으로 나눈다.
   s.lanes = [{ id, k: 'luck'|'maze', z0, z1, open: [[칸막이 번호, za, zb], …] }] — 열린 곳(open)에서만 옆 칸으로 한 칸씩 건넌다. 분대·좀비 모두 칸을 못 넘는다.
   - luck 행운 길(luckFrom구간부터 luckP): 세 칸 모두 가려진 상자(소·중·대가 무작위) — 손해는 없고 무엇이 나올지가 운(18.8)
   - maze 칸막이 미로(mazeFrom구간부터 mazeP): stretch토막, 토막이 바뀌는 곳마다 칸막이 하나에 열린 곳(앞 pre m + open m) — 막힌 칸(벽)·좀비 칸, 늘 이어지는 빈 칸이 있다 */
export const LANE_X = [-ROAD / 3, ROAD / 3];
export const laneC = (i) => ((i | 0) - 1) * (2 * ROAD) / 3;   // 84절: 칸 i(0 · 1 · 2)의 가운데(LANE_X는 칸 경계)
export const LANES = { vRef: 14, luckFrom: 13, luckP: 0.2, mazeFrom: 9, mazeP: 0.4, luckLen: 48, mazeLen: 84, stretch: 4, pre: 1, open: 3, both: false, wallP: 0.75, trap: 0.3, big: 0.6, foeN: [4, 7] };   // 59절: 열린 곳(초록)을 거의 없게 — 토막이 바뀌는 곳마다 빈 칸 쪽 칸막이 하나만(both false), 앞 1m + 3m = 4m(칸막이 길이의 43 → 7%, 초당 14m로 0.29초 — 미리 칸막이에 붙어 있어야 건넌다) · 51절: 토막이 바뀌는 곳마다 칸막이 둘 다(both) 열리고 열린 곳이 7 → 10m(앞 2m부터 12m) — 좌우로 막힌 칸막이를 줄였다(열린 몫 16 → 43%)   // 39.4: 행운 길 34 → 48m(들어가며 고르고 오래 간다) · 39.6: 꽝(trap — 병력 −15%) · 대는 병력 +60% · 49절: 꽝 −15 → −30%, 미로 좀비 칸 foeN마리(3~5 → 4~6)
/* 게이트 몰이(39.5 — 개편 판만): rushFrom구간부터 rushP로 보스 앞 몰이 전에 한 번. 게이트 n줄이 gap m 간격으로(45절: 11 → 7 → 3.5m, 줄은 모두 세 칸 — 끝 칸에서 반대쪽 끝 칸까지(5m)는 손가락 끌기(초당 16m)로도 0.31초라 달리는 동안(6구간 초당 12m) 3.75m — 한 줄 사이에 끝에서 끝으로는 못 간다, 옆 칸까지만) — 쏴서 올리는 덧셈 칸이 많고, 큰 + 줄 하나(51절 전 ×2)·÷2 줄 하나.
   숫자는 그 구간 기준 병력(bkScale)으로, 굴림은 따로(hash — 다른 청크의 배치가 밀리지 않게). 골든 값은 늘리지 않는다(잘 고르면 앞서 나가고, 못 고르면 뒤처진다)
   51절: 몰이의 ×2 줄은 큰 + 줄(jack — 기준 병력의 몫)로 — ×는 앞선 병력일수록 크게 불어나(덧셈 칸은 기준 병력이라 그대로) 한 번만 지나도 판이 뻥튀기됐다
   미로 게이트(39.5): 미로 토막 끝마다 칸마다 게이트 — 빈 칸 = 작은 +, 좀비 칸 뒤·벽 뒤 = 큰 +(마지막 토막은 더 큰 + — 51절 전 ×2), 벽 칸 몇은 벽 대신 ÷2 */
export const RUSH = { from: 6, p: 0.3, n: [10, 14], gap: 7, boost: 2.5, blue3: 0.2, red3: 0.2, add: [0.2, 0.45], sub: [0.2, 0.4], jack: [0.8, 1.1], mazeAdd: 0.15, mazeBig: 0.4, mazeEnd: 0.8, mazeDiv: 0.6 };   // 49절: 미로 벽 자리의 ÷2 몫 0.4 → 0.6(빌드와 상관없는 페널티 — 벽·좀비 체력을 올리면 총을 덜 키운 빌드만 크게 졌다) · 46.2: 간격 3.5 → 7m + 들머리 길 전체 가속 발판 ×boost — 줄 사이 시간(0.29초)은 같고, 앞 줄 판이 뒷줄 숫자를 안 가린다
/* 가속 발판(46.1 — 개편 판만): 분대 몸 가운데가 판의 x 범위 안에서 판 줄을 지나면 앞으로 달리는 속도 ×mul, len m 동안. 옆 빠르기는 그대로.
   gaunt·fork·spit·wave: 함정 길(가속 톱날)·갈림길 위험한 쪽·독침 앞·무리 앞에 놓는 판의 배수 · 열리는 구간 · 몫 · 길이 */
export const PAD = {
  gaunt: 1.7, gauntLen: 32,
  fork: { mul: 1.6, from: 4, p: 0.35, len: 16 },   // 64절: 갈림길 10 → 4 · 독침 8 → 3 · 무리 12 → 5구간(2·3구간에도 피할 것)
  spit: { mul: 1.5, from: 3, p: 0.4, len: 30 },
  wave: { mul: 1.5, from: 5, p: 0.25, len: 22 },
  gate: { mul: 1.4, from: 3, p: 0.3, before: 20, len: 22 },   // 64절 게이트 앞 가속: 구간마다 p로 세 칸 게이트 줄 하나 — before m 앞부터 길 전체 발판(len m — 줄을 지나도록). 숫자는 발판 전에 보이니 미리 자리를 잡는다
  vMax: 35,   // 64절: 발판 위 달리는 속도의 끝(m/s — 뒤 구간 속도가 1.4배를 넘어도 몰이 줄 사이 0.2초)
  early: { to: 6, mul: 1.3 },   // 64절: to구간까지는 독침 · 갈림길 · 무리 · 게이트 앞 발판의 배수를 mul까지(손이 익기 전)
};
export const laneCell = (x) => (x < LANE_X[0] ? 0 : x < LANE_X[1] ? 1 : 2);
const laneOpen = (l, di, z) => l.open.some((o) => o[0] === di && z >= o[1] && z <= o[2]);
/** 이 거리(z)에 걸린 칸막이 길을 찾는다(없으면 null). */
export function laneAt(s, z) { if (!s.lanes) return null; for (const l of s.lanes) if (z >= l.z0 && z <= l.z1) return l; return null; }
/* 칸 c에서 몸(반폭 pad)이 갈 수 있는 x 범위: 닫힌 칸막이 쪽은 칸막이 − pad(입구·열린 곳이 끝난 뒤 FORK_TAPER m에 걸쳐 0 → pad), 열린 쪽은 길 끝까지 */
export function laneBounds(l, c, z, pad) {
  const tp = (di) => { let from = l.z0; for (const o of l.open) if (o[0] === di && o[2] <= z && o[2] > from) from = o[2]; return pad * clamp((z - from) / FORK_TAPER, 0, 1); };
  const lo = c === 0 || laneOpen(l, c - 1, z) ? -EDGE : LANE_X[c - 1] + tp(c - 1);
  const hi = c === 2 || laneOpen(l, c, z) ? EDGE : LANE_X[c] - tp(c);
  return [lo, Math.max(lo, hi)];
}
export const FORK_TAPER = 8;
export const FORK = { nose: 22, wall: 26, after: 14, men: 0.15, safe: 0.3, tail: 16 };
export const FORK_WALL = [0.85, 1.0];
/* 갈림길의 위험한 쪽 패턴: 'wall'(벽) · 'horde'(차선을 메운 좀비 떼 — 거구 하나 + 분열 좀비 + 졸개). FORK_HORDE_P: 떼가 나올 몫(3구간부터 — 첫 갈림길은 벽),
   FORK_HORDE: 떼의 체력 합 = 벽 체력 식 × 이 범위(다가오는 적은 벽보다 쏠 시간이 짧다) */
export const FORK_HORDE_FROM = 3;
export const FORK_HORDE_P = 0.5;
export const FORK_HORDE = [0.6, 0.75];
/* 분대가 지금 갇힌(또는 lead m 안에 들어설) 분리대 */
export function divAt(s, lead = 0) {
  if (!s.divs) return null;
  const z = s.squad.z;
  for (const d of s.divs) if (z + lead >= d.z0 && z <= d.z1) return d;
  return null;
}
/* 분리대 안에서 분대 중심이 가운데에서 떨어져 있어야 하는 거리: 코에서 0, FORK_TAPER m 뒤부터 분대 반지름 R(몸이 통째로 제 쪽에) */
export const divPad = (d, z, R) => R * clamp((z - d.z0) / FORK_TAPER, 0, 1);
/* 앞으로 달리는 속도: 가속 발판(46.1)을 밟았으면 ×mul(옆 빠르기는 그대로) */
export const runV = (s) => s.speed * (s.squad.boost ? s.squad.boost.mul : 1);
/* 가속 발판: 이 틱에 판 줄(z)을 지났고 분대 몸 가운데가 판의 x 범위 안이면 len m 동안 ×mul(겹치면 큰 배수, 같으면 더 긴 쪽) */
export function padsUpdate(s, z0, emit) {
  const q = s.squad;
  for (const o of s.pads) {
    if (o.z <= z0 || o.z > q.z || q.x < o.x0 || q.x > o.x1) continue;
    const z1 = o.z + o.len, b = q.boost;
    const mul = Math.max(1, Math.min(o.mul, PAD.vMax / s.speed));   // 64절: 발판으로 빨라져도 PAD.vMax m/s까지(몰이 ×2.5는 14m/s 기준 35m/s — 줄 사이 0.2초)
    if (b && (mul < b.mul || (mul === b.mul && z1 <= b.z1))) continue;
    q.boost = { z1, mul };
    emit(s, { t: 'boost', mul, len: o.len, x: q.x, z: o.z, full: o.x1 - o.x0 > 2 * ROAD });
  }
}
export const MARK_AHEAD = 45;
export function applyWinds(s, pushFoe) {
  const q = s.squad;
  for (const w of s.winds) {
    if (q.z >= w.z && q.z <= w.z + w.len) q.x = clamp(q.x + w.v * DT, -EDGE, EDGE);
    for (const f of s.foes) if (f.alive && f.z >= w.z && f.z <= w.z + w.len) pushFoe(f, w.v * DT);
  }
  s.winds = s.winds.filter((w) => w.z + w.len > q.z - 10);
  if (!s.winds.length) delete s.winds;
}

