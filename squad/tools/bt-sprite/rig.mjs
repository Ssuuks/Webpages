/* BT-S03 표준 모션 리그: 3D 관절(높이 y·좌우 x·전진 z, 캐릭터는 늘 +z를 향한다) → 전투 카메라 투영 → 프레임 rect의 도형.
   - 후면(rear, 아군): 카메라가 캐릭터 뒤(-z)에 있다. 화면 x = x, 먼 것 = z가 큰 것. 전진 발은 화면에서 위로(깊이), 등과 뒤통수가 보인다.
   - 정면(front, 적·포로·보스): 카메라가 앞(+z)에 있다. 화면 x = -x(캐릭터의 오른손이 화면 왼쪽), 먼 것 = z가 작은 것. 전진 발은 화면에서 아래로.
   - 내려다보는 각(PITCH): 위로 = y·cos + 깊이·sin. 좌우 반전·회전 복제로 프레임을 만들지 않는다(같은 리그·다른 자세).
   단위: 길이는 몸 높이 H(논리 px)의 비율로 적고, 리그가 논리 px로 바꾼다. */
import { shape } from './vector.mjs';

const D = Math.PI / 180;
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a) => Math.sqrt(dot(a, a));
const norm = (a) => { const l = len(a) || 1; return mul(a, 1 / l); };
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/* 두 마디 IK: 뿌리 A에서 목표 T로, 마디 L1·L2, 굽는 방향 pole → 가운데 관절 */
export function ik(A, T, L1, L2, pole) {
  const dv = sub(T, A);
  let d = len(dv);
  const max = (L1 + L2) * 0.999, min = Math.abs(L1 - L2) + 1e-3;
  const u = norm(dv);
  d = Math.max(min, Math.min(max, d));
  const a = (L1 * L1 + d * d - L2 * L2) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  let v = sub(pole, mul(u, dot(pole, u)));
  v = len(v) < 1e-6 ? [0, 0, 1] : norm(v);
  const mid = add(add(A, mul(u, a)), mul(v, h));
  const end = add(A, mul(u, d));
  return { mid, end };
}

export function camera(facing, pitchDeg) {
  const c = Math.cos(pitchDeg * D), s = Math.sin(pitchDeg * D), rear = facing === 'rear';
  return {
    facing, pitch: pitchDeg,
    /* 3D → 접지점 기준 화면(논리 px, 오른쪽 +x, 위 +up) */
    proj: ([x, y, z]) => [rear ? x : -x, y * c + (rear ? z : -z) * s],
    depth: ([, , z]) => (rear ? z : -z),
    /* 화면 점(sx, up)과 깊이 z → 3D 점(손 목표 등) */
    unproj: ([sx, up], z) => [rear ? sx : -sx, (up - (rear ? z : -z) * s) / c, z],
  };
}

/* 기본 체형(몸 높이 H 비율) — 2.5등신 SD(현행 도트·AP2 대표 SD와 같은 머리 크기) */
export const BUILD = {
  sd: { legLen: 0.34, torso: 0.24, headR: 0.2, sw: 0.16, hw: 0.085, ua: 0.14, fa: 0.13, legR: 0.06, armR: 0.05, bodyR: 0.14, footLen: 0.07, footR: 0.05 },
  heavy: { legLen: 0.27, torso: 0.3, headR: 0.19, sw: 0.22, hw: 0.11, ua: 0.16, fa: 0.15, legR: 0.08, armR: 0.07, bodyR: 0.2, footLen: 0.08, footR: 0.06 },
  brute: { legLen: 0.27, torso: 0.34, headR: 0.15, sw: 0.27, hw: 0.13, ua: 0.2, fa: 0.2, legR: 0.075, armR: 0.085, bodyR: 0.24, footLen: 0.07, footR: 0.06 },
  boss: { legLen: 0.25, torso: 0.36, headR: 0.17, sw: 0.29, hw: 0.14, ua: 0.21, fa: 0.21, legR: 0.08, armR: 0.085, bodyR: 0.27, footLen: 0.07, footR: 0.05 },
};

/* 인간형 한 자세 → 부품(3D) 목록과 관절.
   pose: { pelvis: [x, y, z](H 비율), lean(도, 앞으로 +), side(도, 몸통 옆 기울기), feet: { L: { at: [y, z], x?, pitch }, R }, hands: { L: [x, y, z] | null, R },
           swing: { L, R }(손 목표 없을 때 팔 흔들기 각, 앞으로 +), head: { tilt, face: 'back'|'front'|'look'|'blink'|'shout'|'down' }, body: 'normal'|'lying' } */
export function humanoid(H, build, pose, col) {
  const B = build, P = mul(pose.pelvis, H);
  const lean = (pose.lean || 0) * D, side = (pose.side || 0) * D;
  const up = [Math.sin(side), Math.cos(lean) * Math.cos(side), Math.sin(lean) * Math.cos(side)];
  const neck = add(P, mul(up, B.torso * H));
  const chest = add(P, mul(up, B.torso * H * 0.72));
  const headC = add(neck, mul(norm(add(up, [0, 0, (pose.head?.tilt || 0) / 60])), B.headR * H * 0.92));
  const J = { pelvis: P, neck, chest, head: headC };
  const parts = [];
  const legs = {}, arms = {};
  for (const sd of ['L', 'R']) {
    const sx = sd === 'R' ? 1 : -1;
    const hip = add(P, [sx * B.hw * H, -B.legR * H * 0.3, 0]);
    const f = pose.feet[sd];   // at = [높이, 전진 z](H 비율), x = 좌우(생략하면 엉덩이 폭)
    const ankleT = [(f.x ?? sx * B.hw) * H, (f.at[0] + B.footR) * H, f.at[1] * H];
    const L1 = B.legLen * H * 0.5, L2 = B.legLen * H * 0.5;
    const { mid: knee, end: ankle } = ik(hip, ankleT, L1, L2, [sx * 0.15, 0, 1]);
    const p = (f.pitch || 0) * D;
    const toe = add(ankle, [0, -Math.sin(p) * B.footLen * H, Math.cos(p) * B.footLen * H]);
    legs[sd] = { hip, knee, ankle, toe };
    J['hip' + sd] = hip; J['knee' + sd] = knee; J['ankle' + sd] = ankle; J['toe' + sd] = toe;
    const shoulder = add(chest, [sx * B.sw * H * Math.cos(side), -sx * B.sw * H * Math.sin(side), 0]);
    let hand = pose.hands?.[sd];
    if (hand) hand = mul(hand, H);
    else {
      const a = (pose.swing?.[sd] || 0) * D, reach = (B.ua + B.fa) * H * 0.92;
      hand = add(shoulder, [sx * 0.03 * H, -Math.cos(a) * reach, Math.sin(a) * reach]);
    }
    const { mid: elbow, end: wrist } = ik(shoulder, hand, B.ua * H, B.fa * H, [sx * 0.5, -0.3, -0.6]);
    arms[sd] = { shoulder, elbow, hand: wrist };
    J['sh' + sd] = shoulder; J['el' + sd] = elbow; J['hand' + sd] = wrist;
  }
  const cap = (a, b, r, c, bias = 0) => parts.push({ t: 'cap', a, b, r, c, bias });
  for (const sd of ['L', 'R']) {
    const g = legs[sd], c = col['leg' + sd] || col.leg;
    cap(g.hip, g.knee, B.legR * H, c);
    cap(g.knee, g.ankle, B.legR * H * 0.92, c);
    cap(g.ankle, g.toe, B.footR * H, col.foot || c, -0.01);
  }
  cap(add(P, mul(up, B.bodyR * H * 0.55)), chest, B.bodyR * H, col.torso, 0.02);
  cap(J.hipL, J.hipR, B.legR * H * 1.25, col.hips || col.legL || col.leg, 0.018);
  cap(J.shL, J.shR, B.armR * H * 1.3, col.torso, 0.015);
  for (const sd of ['L', 'R']) {
    const g = arms[sd], c = col['arm' + sd] || col.arm || col.torso;
    cap(g.shoulder, g.elbow, B.armR * H, c);
    cap(g.elbow, g.hand, B.armR * H * 0.9, c);
    parts.push({ t: 'sph', p: g.hand, r: B.armR * H * 1.15, c: col.hand || col.skin, bias: -0.005 });
  }
  parts.push({ t: 'sph', p: headC, r: B.headR * H, c: col.head || col.skin, bias: 0.03, head: true });
  J.R = B.headR * H;
  return { parts, J };
}

/* 머리 위 장식·얼굴(카메라 쪽에서만 보인다) — 화면 도형으로 바로 */
export function face(cam, J, kind, col, H) {
  const out = [], R = J.R, c = J.head;
  const toward = cam.facing === 'rear' ? -1 : 1;   // 카메라 쪽 z 방향
  const show = kind === 'front' || kind === 'look' || kind === 'blink' || kind === 'shout' || kind === 'down';
  if (!show) return out;
  const fz = kind === 'look' || kind === 'blink' ? toward : cam.facing === 'front' ? 1 : -1;
  const dy = kind === 'down' ? -0.3 : 0.05;
  const look = cam.facing === 'rear' && (kind === 'look' || kind === 'blink');   // 후면 뒤돌아봄: 고개를 오른쪽 어깨 너머로 — 얼굴이 옆으로 보인다
  const yUp = cam.facing === 'rear' ? 0.45 : 0.4;   // 카메라 쪽(깊이)으로 나온 만큼 화면에서 내려가니 위로 보정
  for (const sx of [-1, 1]) {
    const e = look ? add(c, [(0.45 + sx * 0.25) * R, 0.35 * R, -0.75 * R]) : add(c, [sx * 0.42 * R, (dy + yUp) * R, fz * 0.85 * R]);
    if (kind === 'blink') out.push({ t: 'cap', a: add(e, [-0.14 * R, 0, 0]), b: add(e, [0.14 * R, 0, 0]), r: 0.07 * R, c: col.eye, bias: -1 });
    else out.push({ t: 'sph', p: e, r: 0.16 * R, c: col.eye, bias: -1 });
  }
  if (kind === 'shout') out.push({ t: 'sph', p: add(c, [0, -0.05 * R, fz * 0.85 * R]), r: 0.22 * R, c: col.mouth || col.eye, bias: -1 });
  return out;
}

/* 부품(3D)을 투영해 먼 것부터 쌓은 화면 도형(접지점 기준 좌표: x 오른쪽, y 위) */
export function project(cam, parts) {
  const items = parts.map((p, i) => {
    let s, d;
    if (p.t === 'cap') { s = { t: 'cap', a: cam.proj(p.a), b: cam.proj(p.b), r: p.r }; d = (cam.depth(p.a) + cam.depth(p.b)) / 2; }
    else if (p.t === 'sph') { s = { t: 'circ', p: cam.proj(p.p), r: p.r }; d = cam.depth(p.p); }
    else if (p.t === 'poly3') { s = { t: 'poly', pts: p.pts.map(cam.proj) }; d = p.pts.reduce((n, q) => n + cam.depth(q), 0) / p.pts.length; }
    else if (p.t === 'flat') { s = { ...p.s }; d = p.d; }   // 이미 화면 도형
    else throw new Error('part ' + p.t);
    s.c = p.c;
    return { s, d: d + (p.bias || 0) * 1, i };
  });
  items.sort((a, b) => b.d - a.d || a.i - b.i);
  return items.map((x) => x.s);
}

/* 접지점 기준 화면 도형 → rect 좌표(왼쪽 위 원점, 아래 +). anchor = rect 아래 가운데 + 깊이 보정(lift: 위로 올릴 px) */
export function toRect(shapes, RW, RH, lift = 0) {
  const ax = RW / 2, ay = RH - lift;
  const P = ([x, y]) => [ax + x, ay - y];
  return shapes.map((s) => {
    if (s.t === 'cap') return shape.cap(P(s.a), P(s.b), s.r, s.c);
    if (s.t === 'circ') return shape.circ(P(s.p), s.r, s.c);
    if (s.t === 'ell') return shape.ell(P(s.p), s.rx, s.ry, s.c);
    if (s.t === 'poly') return shape.poly(s.pts.map(P), s.c);
    throw new Error(s.t);
  });
}

/* 도형의 화면 범위(접지점 기준, y 위 +) */
export function extent(shapes) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  const pt = (x, y, r = 0) => { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); };
  for (const s of shapes) {
    if (s.t === 'cap') { pt(...s.a, s.r); pt(...s.b, s.r); }
    else if (s.t === 'circ') pt(...s.p, s.r);
    else if (s.t === 'ell') { pt(s.p[0], s.p[1]); x0 = Math.min(x0, s.p[0] - s.rx); x1 = Math.max(x1, s.p[0] + s.rx); y0 = Math.min(y0, s.p[1] - s.ry); y1 = Math.max(y1, s.p[1] + s.ry); }
    else if (s.t === 'poly') for (const q of s.pts) pt(...q);
  }
  return { x0, x1, y0, y1 };
}
export { add, sub, mul, lerp, norm, len };
