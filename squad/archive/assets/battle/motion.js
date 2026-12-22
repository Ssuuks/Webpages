// B01 motion; mode-specific behavior injected synchronously.
import { DT } from '../../../assets/kernel/contracts.js';
import { clamp } from '../../../assets/kernel/math.js';
import { EDGE, ACCEL, VMAX, slamZone, SLAM_STOP, hitHalf } from '../../../assets/battle/geometry.js';
import { MARK_AHEAD, LANE_X, laneAt, laneCell, laneBounds, divAt, divPad, runV, padsUpdate } from '../../../assets/battle/terrain.js';
/** Scale is called after vx is updated, before x changes. */
export function moveLateral(q, input, R, boss, lateralScale) {
  const tx = input && input.tx != null ? clamp(input.tx, -EDGE, EDGE) : null;
  if (tx != null) {
    const want = clamp((tx - q.x) * 12, -16, 16);
    q.vx = want;
  } else {
    const dir = input ? input.dir | 0 : 0;
    if (dir) q.vx = clamp(q.vx + dir * ACCEL * DT, -VMAX, VMAX);
    else q.vx = Math.abs(q.vx) <= 100 * DT ? 0 : q.vx - Math.sign(q.vx) * 100 * DT;
    if (dir && Math.sign(q.vx) !== dir && q.vx !== 0) q.vx += dir * 60 * DT;   // 방향 전환은 더 빠르게
  }
  const xPrev = q.x;
  q.x += q.vx * DT * lateralScale();
  // 보스전 내려찍기 예고 중(3단계, F2): 맞는 범위(빨간 띠) 밖에 있던 분대는 그 가장자리에서 멈춘다 — 밖에서 안으로 걸어 들어가지 않는다.
  // 꾹 누르기로 피한 뒤 보스 쪽으로 되돌아오다 넘쳐 다시 맞는 일을 막는다. 안에 있던 분대가 빠져나가는 것은 막지 않는다
  if (boss && boss.slam && boss.hp > 0) {
    const zn = slamZone(boss.slam, R);
    if (xPrev < zn.x0 && q.x >= zn.x0) { q.x = zn.x0 - SLAM_STOP; q.vx = Math.min(0, q.vx); }
    else if (xPrev > zn.x1 && q.x <= zn.x1) { q.x = zn.x1 + SLAM_STOP; q.vx = Math.max(0, q.vx); }
  }
  if (q.x < -EDGE) { q.x = -EDGE; if (q.vx < 0) q.vx = 0; }
  if (q.x > EDGE) { q.x = EDGE; if (q.vx > 0) q.vx = 0; }
  return xPrev;
}
export function constrainTerrain(s, xPrev, R, ports) {
  const q = s.squad;
  // 분리대(갈림길): 코를 지나면 제 쪽에 갇힌다 — 몸이 가운데에서 차츰 밀려나 FORK_TAPER m 뒤에는 통째로 제 쪽에 있다
  if (s.divs && s.phase === 'run') {
    for (const d of s.divs) {
      if (d.seen || q.z + MARK_AHEAD < d.z0) continue;
      d.seen = 1;   // 갈림길 45m 앞 알림(한 번). 나침반(유물)이 있으면 위험한 쪽 보상 상자의 속(reward)도 — 화면은 forkPeek로 벽 위에 띄운다
      const ev = { t: 'fork', z: d.z0, risk: d.risk, kind: d.kind || 'wall' };
      if (d.hidden) ev.hidden = true;
      if (d.pad) ev.pad = true;   // 46.5: 위험한 쪽에 가속 발판
      const pk = ports.forkPeek(d);
      if (pk) ev.reward = { ...pk.reward };
      ports.emit(ev);
    }
    const dv = divAt(s);
    if (dv) {
      const side = xPrev > 0 || (xPrev === 0 && q.vx > 0) ? 1 : -1;
      const pad = Math.min(EDGE, divPad(dv, q.z + runV(s) * DT, R));   // 이 틱에 나아간 자리 기준(전진은 바로 아래)
      if (side * q.x < pad) {
        if (ports.crossing(side * q.vx < -0.5)) q.x = -side * pad;   // 사다리(24절): 밀고 있으면 구간마다 한 번 반대쪽으로 넘어간다
        else { q.x = side * pad; if (side * q.vx < 0) q.vx = 0; }
      }
    }
  }

  // 칸막이 구간(22절): 45m 앞 알림, 안에서는 제 칸에 갇힌다(열린 곳에서만 옆 칸으로)
  if (s.lanes && s.phase === 'run') {
    for (const l of s.lanes) if (!l.seen && q.z + MARK_AHEAD >= l.z0) { l.seen = 1; ports.emit({ t: 'lanes', k: l.k, z: l.z0 }); }
    const zn = q.z + runV(s) * DT, l = laneAt(s, zn);
    if (l) {
      const c = laneCell(xPrev);
      const [lo, hi] = laneBounds(l, c, zn, hitHalf(R) + 0.05);
      if (q.x < lo) { if (c > 0 && ports.crossing(q.vx < -0.5)) q.x = LANE_X[c - 1] - hitHalf(R) - 0.15; else { q.x = lo; if (q.vx < 0) q.vx = 0; } }   // 사다리: 옆 칸으로 넘어간다
      if (q.x > hi) { if (c < 2 && ports.crossing(q.vx > 0.5)) q.x = LANE_X[c] + hitHalf(R) + 0.15; else { q.x = hi; if (q.vx > 0) q.vx = 0; } }
    }
  }
}
export function advanceMotion(s, ports) {
  const q = s.squad;
  /* 전진 — D8 직접 방어전은 시간에 따라 적만 전진한다. */
  if (ports.front()) return;
  if (s.phase === 'run') {
    const zPrev = q.z;
    q.vz = runV(s);
    q.z += q.vz * DT;
    if (s.pads) padsUpdate(s, zPrev, (_s, event) => ports.emit(event));   // 가속 발판(46.1 — 개편 판만)
    if (q.boost && q.z >= q.boost.z1) { q.boost = null; ports.emit({ t: 'boostEnd', x: q.x, z: q.z }); }
    if (q.z >= s.arenaZ) ports.enterArena();
  } else if (s.phase === 'arena') {
    const left = s.stopZ - q.z;
    q.vz = left > 0 ? Math.min(s.speed, Math.max(1.5, left * 2.2)) : 0;
    q.z = Math.min(s.stopZ, q.z + q.vz * DT);
  }
}
