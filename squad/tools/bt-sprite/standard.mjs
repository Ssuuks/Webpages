/* BT-S03 표준 스프라이트 정의 — 계열마다 프레임 순서(현행 시트 프레임 번호 그대로)·자세·접지·총구.
   그림은 막대·단순 몸통·차체 모양뿐이다(완성 아트가 아니다). 목적은 화상 생성 작가가 캐릭터 아트를 이 표준 위에 입힐 때
   방향·시점·관절 자세·프레임 순서·칸 배치·접지점·총구·실제 크기를 그대로 따르게 하는 것.
   - 시트 이름·프레임 수·칸 크기는 현행 art.js SHEETS에서 읽는다(여기서 새로 정하지 않는다).
   - 프레임 의미(id)는 render.js FRAMES 묶음과 엔진의 프레임 선택 코드에서 온 것이다(bt-sprite.mjs의 현행 추출이 어긋나면 --check가 실패).
   - 색은 그 시트 팔레트의 색만 쓴다(HD 경로의 피격·변형 색 치환이 같은 색표로 맞물린다). */
import { humanoid, face, camera, project, toRect, extent, BUILD, add, mul, lerp } from './rig.mjs';
import { shape } from './vector.mjs';

/* 관절 이름(안내판 뼈대·manifest joints): 캐릭터 기준 좌(L)·우(R) */
export const JOINTS = ['head', 'neck', 'pelvis', 'hipL', 'kneeL', 'ankleL', 'toeL', 'hipR', 'kneeR', 'ankleR', 'toeR', 'shL', 'elL', 'handL', 'shR', 'elR', 'handR'];
export const BONES = [['head', 'neck'], ['neck', 'pelvis'], ['hipL', 'kneeL'], ['kneeL', 'ankleL'], ['ankleL', 'toeL'], ['hipR', 'kneeR'], ['kneeR', 'ankleR'], ['ankleR', 'toeR'], ['shL', 'elL'], ['elL', 'handL'], ['shR', 'elR'], ['elR', 'handR'], ['shL', 'shR'], ['hipL', 'hipR']];
export const PITCH = 30;   // 390×844 기준 분대 위치의 카메라 내려다보는 각(view.js lensOpt: 30.2°) — tools가 --check에서 다시 잰다
const MARGIN = 0.4;        // rect 위·옆 여유(논리 px)

/* 걷기 4박: 접지(한 발 앞) → 지나감(반대발 듦, 몸 1px 위) → 접지(반대발 앞) → 지나감. 화면 왼쪽 발이 1번에서 든다(현행 도트와 같다). */
function stride(k, o) {
  const { st = 0.13, lift = 0.07, back = 0.1, heel = 0.035 } = o;
  // k: 0 = 오른발 앞 접지, 1 = 왼발 듦, 2 = 왼발 앞 접지, 3 = 오른발 듦 (캐릭터 기준 좌우)
  const F = {};
  if (k === 0) { F.R = { at: [0, st] }; F.L = { at: [heel, -back], pitch: -35 }; }
  if (k === 2) { F.L = { at: [0, st] }; F.R = { at: [heel, -back], pitch: -35 }; }
  if (k === 1) { F.R = { at: [0, -0.02] }; F.L = { at: [lift, 0.03], pitch: -15 }; }
  if (k === 3) { F.L = { at: [0, -0.02] }; F.R = { at: [lift, 0.03], pitch: -15 }; }
  return F;
}
/* 화면 왼쪽 발을 1번에서 들게: 후면은 캐릭터 왼발 = 화면 왼쪽, 정면은 캐릭터 오른발 = 화면 왼쪽 */
const gait = (facing, k) => (facing === 'rear' ? k : [2, 3, 0, 1][k]);
const FRONT_STEP = ['contactL', 'passR', 'contactR', 'passL'];   // 정면 걷기 0-3의 실제 자세(캐릭터 기준 좌우 — 화면 왼쪽 = 캐릭터 오른쪽)

const pelvisY = (B, drop = 0) => B.legLen * 0.97 + B.footR - drop;

/* ── 인간형 시트 만들기 ────────────────────────────────────────────
   spec.frames[i] = { id, pose(B, ctx) → pose, extra?(ctx) → { parts3D?, flat?, points? } }
   ctx = { H, cam, B, toScr(rect 점) → 접지 기준 화면 점, rect: {w, h}, muzzle?: rect 점 } */
function humanSheet(spec, geo, pal, info) {
  const cam = camera(spec.facing, PITCH), B = spec.build, s = info.s;
  const col = Object.fromEntries(Object.entries(spec.col).map(([k, v]) => [k, pal[v] || v]));
  const draw = (H, i, lift, final) => {
    const [bw, bh] = geo[i], RW = bw + 2, RH = bh + 2;
    const toScr = ([x, y]) => [x - RW / 2, RH - lift - y];
    const ctx = { H, cam, B, toScr, rect: { w: RW, h: RH }, col, pal, i, muzzle: info.muzzles?.[i] ? [info.muzzles[i][0] + 1.5, info.muzzles[i][1] + 1.5] : null };
    const fr = spec.frames[i];
    const pose = fr.pose(B, ctx);
    const ex = final && fr.extra ? fr.extra(ctx, pose) : {};
    if (ex.hands) pose.hands = { ...pose.hands, ...ex.hands };
    const { parts, J } = humanoid(H, B, pose, col);
    ctx.J = J;
    const more = final && fr.extra2 ? fr.extra2(ctx, pose) : {};
    const all = [...parts, ...(ex.parts || []), ...(more.parts || [])];
    if (spec.facing === 'front' || pose.head?.face) for (const f of face(cam, J, pose.head?.face || 'front', col, H)) all.push(f);
    if (spec.hat) for (const p of spec.hat(ctx, J)) all.push(p);
    const scr = project(cam, all);
    const flats = [...(ex.flat || []), ...(more.flat || [])];
    const joints = {};
    for (const k of JOINTS) if (J[k]) joints[k] = cam.proj(J[k]);
    return { scr: [...scr, ...flats], RW, RH, joints, points: { ...(ex.points || {}), ...(more.points || {}) } };
  };
  // 1차: 몸만 그려 키 H를 어림한다. 2차: 장비까지 다 그려 모든 프레임이 각자 rect 안(위·옆 여유)에 들 때까지 H를 줄이고,
  // 접지점 아래로 내려온 그림(앞으로 내민 발 등)만큼 lift(접지점을 rect 바닥에서 올린 HD 정수 px, 시트 공통)를 둔다.
  let H = Infinity;
  for (let i = 0; i < geo.length; i++) {
    const { scr, RW, RH } = draw(10, i, 0, false);
    const e = extent(scr);
    H = Math.min(H, 10 * (RH - MARGIN) / (e.y1 - Math.min(0, e.y0)), 10 * (RW / 2 - MARGIN) / Math.max(Math.abs(e.x0), Math.abs(e.x1)));
  }
  H *= spec.scale || 1;
  let lift = 0;
  for (let it = 0; it < 60; it++) {
    let lo = 0, ok = true;
    const ds = geo.map((_, i) => draw(H, i, 0, true));
    for (const d of ds) lo = Math.min(lo, extent(d.scr).y0);
    lift = Math.ceil(-lo * s - 1e-9) / s;
    for (const d of ds) { const e = extent(d.scr); if (e.y1 + lift > d.RH - MARGIN / 2 || e.x0 < -d.RW / 2 + 0.15 || e.x1 > d.RW / 2 - 0.15) ok = false; }
    if (ok) break;
    H *= 0.97;
  }
  return geo.map((_, i) => {
    const d = draw(H, i, lift, true);
    const jr = Object.fromEntries(Object.entries(d.joints).map(([k, [x, y]]) => [k, [d.RW / 2 + x, d.RH - lift - y]]));
    return { id: spec.frames[i].id, shapes: toRect(d.scr, d.RW, d.RH, lift), w: d.RW, h: d.RH, lift, points: d.points, joints: jr, H };
  });
}

/* 화면에 놓는 총: 총구 끝 = rect 점 tip, 개머리 = tip + 화면 벡터 back, 깊이는 손 IK용 z(H 비율). 몸 손이 총을 쥔다 */
function gun(ctx, tipRect, backScr, zTip, zStock, r, c, grips = [0.15, 0.55]) {
  const { cam, H, toScr } = ctx;
  const T = toScr(tipRect), S = [T[0] + backScr[0], T[1] + backScr[1]];
  const T3 = cam.unproj(T, zTip * H), S3 = cam.unproj(S, zStock * H);
  const g = (t) => lerp(S3, T3, t);
  const d = (cam.depth(T3) + cam.depth(S3)) / 2;
  return {
    hands: { R: mul(g(grips[0]), 1 / H), L: mul(g(grips[1]), 1 / H) },
    flat: [],
    parts: [{ t: 'cap', a: S3, b: T3, r, c, bias: -0.02 }],
    points: { muzzle: tipRect },
    d,
  };
}

/* ── 계열 정의 ───────────────────────────────────────────────────── */
const REAR = 'rear', FRONT = 'front';

/* 후면 소총병(분대 1·10·100인): 걷기 0-3, 대기 4-5. 총구 = art.js muzzles[fr] 칸 가운데 */
function rifleman({ build, col, gunR = 0.5, gunBack = [-0.8, -4.6], hat }) {
  const walkPose = (k) => (B, ctx) => {
    const bob = k === 1 || k === 3 ? 1 / ctx.H : 0;
    return { pelvis: [0, pelvisY(B, 0.02) + bob, 0.01], lean: 8, feet: stride(gait(REAR, k), { st: 0.1, back: 0.08 }) };
  };
  const idlePose = (dy) => (B, ctx) => ({ pelvis: [0, pelvisY(B) - dy / ctx.H, 0], lean: 3, feet: { L: { at: [0, 0] }, R: { at: [0, 0] } } });
  const withGun = (ctx) => {
    const g = gun(ctx, ctx.muzzle, [gunBack[0] * ctx.H / 12, gunBack[1] * ctx.H / 12], 0.42, 0.02, gunR, ctx.col.gun);
    return g;
  };
  return {
    facing: REAR, build, col, hat,
    frames: [
      { id: 'walk_contactR', pose: walkPose(0), extra: withGun },
      { id: 'walk_passL', pose: walkPose(1), extra: withGun },
      { id: 'walk_contactL', pose: walkPose(2), extra: withGun },
      { id: 'walk_passR', pose: walkPose(3), extra: withGun },
      { id: 'idle_up', pose: idlePose(0), extra: withGun },
      { id: 'idle_down', pose: idlePose(1), extra: withGun },
    ],
  };
}

/* 헬멧(후면: 뒤통수를 덮는 반구) */
const helmet = (key, k2) => (ctx, J) => [
  { t: 'sph', p: add(J.head, [0, J.R * 0.25, -0.05 * J.R]), r: J.R * 1.02, c: ctx.col[key] || ctx.pal[key], bias: 0.031 },
  ...(k2 ? [{ t: 'cap', a: add(J.head, [-J.R * 0.9, J.R * 0.05, -J.R * 0.3]), b: add(J.head, [J.R * 0.9, J.R * 0.05, -J.R * 0.3]), r: J.R * 0.16, c: ctx.col[k2] || ctx.pal[k2], bias: 0.032 }] : []),
];

/* 배낭·발사관 같은 등 장비(후면에서 몸통보다 앞 = 카메라 쪽, z < 0) */
const backpack = (key, w = 0.11, h = 0.13) => (ctx, J) => [
  { t: 'cap', a: add(J.chest, [0, -h * ctx.H * 0.5, -0.12 * ctx.H]), b: add(J.chest, [0, h * ctx.H * 0.3, -0.12 * ctx.H]), r: w * ctx.H, c: ctx.col[key], bias: -0.05 },
];

/* 로켓병: 0-5 = 소총병 걸음·대기(발사관을 어깨에), 6 = 발사(버팀 자세·후폭풍), 7 = 반동(움츠림). 6·7번 칸은 현행처럼 키가 1·2 px 작다 */
function rocketeer(col) {
  const tube = (ctx, J, recoil = 0) => {
    const sh = J.shR, a = add(sh, [0.02 * ctx.H, 0.05 * ctx.H, -0.25 * ctx.H - recoil]), b = add(sh, [0.02 * ctx.H, 0.08 * ctx.H, 0.32 * ctx.H - recoil]);
    return [{ t: 'cap', a, b, r: 0.075 * ctx.H, c: ctx.col.gun, bias: -0.03 }, { t: 'sph', p: b, r: 0.06 * ctx.H, c: ctx.col.tip, bias: -0.031 }];
  };
  const hands = (J, H) => ({ R: mul(add(J.shR, [0.0, -0.05 * H, 0.06 * H]), 1 / H), L: mul(add(J.shR, [-0.04 * H, -0.02 * H, 0.18 * H]), 1 / H) });
  const base = rifleman({ build: BUILD.sd, col });
  const walk = base.frames.map((f) => ({ id: f.id, pose: f.pose, extra2: (ctx) => ({ parts: tube(ctx, ctx.J) }) }));
  for (const f of walk) { const p = f.pose; f.pose = (B, ctx) => ({ ...p(B, ctx), hands: { R: [0.17, 0.62, 0.05], L: [0.12, 0.66, 0.16] } }); }
  return {
    facing: REAR, build: BUILD.sd, col, hat: helmet('helm'),
    frames: [
      ...walk,
      { id: 'fire_brace', pose: (B) => ({ pelvis: [0, pelvisY(B, 0.07), -0.02], lean: 14, feet: { L: { at: [0, 0.1], x: -0.13 }, R: { at: [0, -0.12], x: 0.13 } }, hands: { R: [0.17, 0.6, 0.04], L: [0.12, 0.64, 0.16] } }),
        extra2: (ctx) => ({ parts: [...tube(ctx, ctx.J), { t: 'sph', p: add(ctx.J.shR, [0.02 * ctx.H, 0.04 * ctx.H, -0.36 * ctx.H]), r: 0.1 * ctx.H, c: ctx.col.blast, bias: -0.06 }], points: { fx: 'back' } }) },
      { id: 'fire_recoil', pose: (B) => ({ pelvis: [0, pelvisY(B, 0.12), -0.05], lean: 4, feet: { L: { at: [0, 0.08], x: -0.13 }, R: { at: [0, -0.12], x: 0.13 } }, hands: { R: [0.17, 0.52, 0.0], L: [0.12, 0.56, 0.12] } }),
        extra2: (ctx) => ({ parts: tube(ctx, ctx.J, 0.06 * ctx.H) }) },
    ],
  };
}

/* 화염병 투척병: 0-5 = 걸음·대기(오른손에 병), 6 = 뒤로 젖힘(병이 머리 뒤), 7 = 던짐(팔 앞으로 뻗음, 손 빔) */
function thrower(col) {
  const base = rifleman({ build: BUILD.sd, col });
  const bottle = (ctx, at) => [{ t: 'cap', a: at, b: add(at, [0, 0.12 * ctx.H, 0]), r: 0.05 * ctx.H, c: ctx.col.bottle, bias: -0.04 }, { t: 'sph', p: add(at, [0, 0.15 * ctx.H, 0]), r: 0.035 * ctx.H, c: ctx.col.fire, bias: -0.041 }];
  const walk = base.frames.map((f, k) => ({ id: f.id, pose: (B, ctx) => ({ ...f.pose(B, ctx), swing: { L: k === 0 || k === 4 ? 0 : k === 2 ? 25 : 10, R: 15 } }), extra2: (ctx) => ({ parts: bottle(ctx, ctx.J.handR) }) }));
  return {
    facing: REAR, build: BUILD.sd, col, hat: helmet('helm'),
    frames: [
      ...walk,
      { id: 'throw_windup', pose: (B) => ({ pelvis: [0, pelvisY(B, 0.05), -0.03], lean: -8, side: -6, feet: { L: { at: [0, 0.1], x: -0.11 }, R: { at: [0, -0.1], x: 0.12 } }, hands: { R: [0.12, 0.98, -0.12] }, swing: { L: 40 } }),
        extra2: (ctx) => ({ parts: bottle(ctx, ctx.J.handR) }) },
      { id: 'throw_release', pose: (B) => ({ pelvis: [0, pelvisY(B, 0.06), 0.03], lean: 18, side: 5, feet: { L: { at: [0, 0.12], x: -0.11 }, R: { at: [0.03, -0.1], x: 0.12, pitch: -30 } }, hands: { R: [0.06, 0.78, 0.36] }, swing: { L: -25 } }),
        extra2: (ctx) => ({ points: { fx: ctx.J.handR } }) },
    ],
  };
}

/* 전차(분대 1000인): 후면에서 본 차체·궤도·포탑. 걷기 0-3 = 궤도 무늬가 한 칸씩 위로(앞으로 감), 1·3번 차체 1px 위; 대기 4-5 = 엔진 떨림(5번 1px 위). 포구 = muzzles */
function tank(geo, pal, info) {
  const c = (k) => pal[k];
  return geo.map(([bw, bh], i) => {
    const RW = bw + 2, RH = bh + 2, bob = i === 1 || i === 3 || i === 5 ? 1 : 0;
    const m = [info.muzzles[i][0] + 1.5, info.muzzles[i][1] + 1.5];
    const out = [];
    const L = 2.2, R = RW - 2.2, bot = RH - 0.6;
    // 궤도(양옆, 위로 갈수록 멀다 = 화면 위)
    for (const x0 of [L, R - 5.2]) {
      out.push(shape.poly([[x0, bot], [x0 + 5.2, bot], [x0 + 5.2, bot - 13.5], [x0, bot - 13.5]], c('q')));
      const ph = i < 4 ? i : 0;
      for (let k = -1; k < 6; k++) { const y = bot - 1.2 - k * 2.5 - ph * 0.625 * 1; if (y < bot - 13.2 || y > bot - 0.4) continue; out.push(shape.cap([x0 + 0.6, y], [x0 + 4.6, y], 0.38, c('G'))); }
    }
    // 차체(위 판 + 뒷판) — 몸통이 1px 덜컹인다
    const hb = bot - 1.4 - bob, ht = bot - 12.5 - bob;
    out.push(shape.poly([[L + 3.2, hb], [R - 3.2, hb], [R - 3.6, ht], [L + 3.6, ht]], c('b')));
    out.push(shape.poly([[L + 3.2, hb], [R - 3.2, hb], [R - 3.2, hb - 3.2], [L + 3.2, hb - 3.2]], c('B')));
    out.push(shape.cap([L + 5, hb - 1.6], [R - 5, hb - 1.6], 0.45, c('n')));
    // 포탑·포신(포구 끝 = muzzles 칸 가운데)
    const tc = [RW / 2, ht + 5.8];
    out.push(shape.ell(tc, 5.2, 3.6, c('c')));
    out.push(shape.cap([m[0], tc[1] - 1.5], m, 0.95, c('g')));
    out.push(shape.circ(m, 0.9, c('G')));
    out.push(shape.circ([tc[0] - 2, tc[1] + 0.6], 0.9, c('y')));
    return { id: ['tread_0', 'tread_1', 'tread_2', 'tread_3', 'idle_0', 'idle_1'][i], shapes: out, w: RW, h: RH, lift: 0, points: { muzzle: m } };
  });
}

/* 장갑차(분대 100 = 사용자 채택 AP2 「기계화보병: 6륜 장갑차」): 후면에서 본 차체·바퀴 3쌍·원격 사수 기관총.
   현행 소비는 그대로 — 6칸(20×20), 걷기 0-3 · 대기 4-5, fps 8/2, 총구 = muzzles(오른쪽 위).
   걷기 0-3 = 바퀴 홈 무늬가 한 칸씩 돈다(같은 쪽 세 바퀴가 같은 위상), 1·3번 차체 1px 위(서스펜션);
   대기 4-5 = 엔진 떨림(5번 1px 위). 바퀴 맨 아래가 접지선 — 사람처럼 발을 들지 않는다(들림 0).
   색은 참조용(부대 팔레트 회색조) — 채택 디자인의 올리브 채색을 강제하지 않는다. */
function apc(geo, pal, info) {
  const c = (k) => pal[k];
  return geo.map(([bw, bh], i) => {
    const RW = bw + 2, RH = bh + 2, bob = i === 1 || i === 3 || i === 5 ? 1 : 0;
    const m = [info.muzzles[i][0] + 1.5, info.muzzles[i][1] + 1.5];
    const out = [];
    const bot = RH - 0.6, ph = i < 4 ? i : 0;
    // 바퀴(양옆 3개씩, 먼 바퀴가 화면 위) — 먼 것부터 그린다. 바퀴는 땅에 붙어 있어 차체처럼 덜컹이지 않는다.
    const rows = [11.4, 6.8, 2.2], rx = 1.9, ry = 2.2;
    for (const dy of rows) for (const x of [3.3, RW - 3.3]) {
      const cy = bot - dy;
      out.push(shape.ell([x, cy], rx, ry, c('K')));
      for (const k of [0, 0.5]) {   // 홈 두 줄이 위상 1/4씩 아래로(뒤에서 보면 앞으로 굴러 홈이 아래로 지나간다)
        const t = (k + ph * 0.125) % 1, y = cy - ry + 0.5 + t * (2 * ry - 1);
        out.push(shape.cap([x - rx + 0.6, y], [x + rx - 0.6, y], 0.32, c('G')));
      }
    }
    // 차체: 아래 = 뒷문 판, 위 = 지붕(멀수록 좁다), 앞 경사판
    const hb = bot - 1.6 - bob, ht = bot - 15.2 - bob, L = 4.6, R = RW - 4.6;
    out.push(shape.poly([[L, hb], [R, hb], [R - 0.6, ht + 1.4], [L + 0.6, ht + 1.4]], c('g')));
    out.push(shape.poly([[L + 0.6, ht + 1.4], [R - 0.6, ht + 1.4], [R - 1.6, ht], [L + 1.6, ht]], c('G')));
    out.push(shape.poly([[L, hb], [R, hb], [R, hb - 4.2], [L, hb - 4.2]], c('q')));
    out.push(shape.cap([RW / 2, hb - 0.6], [RW / 2, hb - 3.6], 0.3, c('G')));   // 뒷문 가운데 선
    out.push(shape.cap([L + 1.2, hb - 2.1], [RW / 2 - 1.2, hb - 2.1], 0.35, c('A')));   // 손잡이
    // 원격 사수 기관총: 지붕 오른쪽 받침 → 포구(muzzles 칸 가운데)
    const tc = [m[0] - 1.8, ht + 4.6];
    out.push(shape.ell(tc, 2.2, 1.6, c('n')));
    out.push(shape.cap(tc, m, 0.7, c('K')));
    out.push(shape.circ(m, 0.75, c('G')));
    return { id: ['wheel_0', 'wheel_1', 'wheel_2', 'wheel_3', 'idle_0', 'idle_1'][i], shapes: out, w: RW, h: RH, lift: 0, points: { muzzle: m } };
  });
}

/* 영웅(후면): 0-3 걸음 A, 4-7 걸음 B(같은 발 자세·목도리 끝이 반대로 나부낌), 8-9 대기, 10 쓰러짐(앉아 고개 숙임, 칸이 낮다), 11-12 스킬(팔 올림·내밀기), 13 뒤돌아봄, 14 뒤돌아봄 눈 감음 */
function hero(col) {
  const B = BUILD.sd;
  const scarf = (k) => (ctx) => {
    const J = ctx.J, a = add(J.neck, [0.05 * ctx.H, -0.02 * ctx.H, -0.1 * ctx.H]);
    const sway = k ? 0.08 : -0.08;
    const b = add(a, [(0.06 + sway) * ctx.H, -0.09 * ctx.H, -0.1 * ctx.H]);
    const c2 = add(b, [(0.04 + sway * 1.5) * ctx.H, -0.06 * ctx.H, -0.04 * ctx.H]);
    return { parts: [{ t: 'cap', a, b, r: 0.032 * ctx.H, c: ctx.col.scarf, bias: -0.06 }, { t: 'cap', a: b, b: c2, r: 0.028 * ctx.H, c: ctx.col.scarf, bias: -0.06 }] };
  };
  const walk = (k, ph) => ({ id: `walk${ph ? 'B' : 'A'}_${['contactR', 'passL', 'contactL', 'passR'][k]}`,
    pose: (B, ctx) => ({ pelvis: [0, pelvisY(B, 0.02) + (k & 1 ? 1 / ctx.H : 0), 0], lean: 6, feet: stride(gait(REAR, k), {}), swing: { L: [30, 0, -30, 0][k], R: [-30, 0, 30, 0][k] } }),
    extra2: scarf(ph ^ (k & 1)) });
  const stand = (dy, face) => (B, ctx) => ({ pelvis: [0, pelvisY(B) - dy / ctx.H, 0], feet: { L: { at: [0, 0] }, R: { at: [0, 0] } }, swing: { L: -6, R: -6 }, head: { face } });
  return {
    facing: REAR, build: B, col, hat: (ctx, J) => [{ t: 'sph', p: add(J.head, [0, J.R * 0.12, -0.12 * J.R]), r: J.R * 0.97, c: ctx.col.hair, bias: 0.031 }],
    frames: [
      walk(0, 0), walk(1, 0), walk(2, 0), walk(3, 0), walk(0, 1), walk(1, 1), walk(2, 1), walk(3, 1),
      { id: 'idle_up', pose: stand(0), extra2: scarf(0) },
      { id: 'idle_down', pose: stand(1), extra2: scarf(1) },
      { id: 'ko_sit', pose: (B) => ({ pelvis: [0, B.bodyR * 0.8, -0.02], lean: 30, feet: { L: { at: [0, 0.22], x: -0.1 }, R: { at: [0, 0.2], x: 0.12 } }, swing: { L: 10, R: 10 }, head: { tilt: 25 } }) },
      { id: 'cast_raise', pose: (B) => ({ pelvis: [0, pelvisY(B, 0.03), 0], lean: -4, feet: { L: { at: [0, 0.05], x: -0.12 }, R: { at: [0, -0.05], x: 0.12 } }, hands: { R: [0.16, 1.02, 0.1] }, swing: { L: -10 } }),
        extra2: (ctx) => ({ parts: [{ t: 'sph', p: add(ctx.J.handR, [0, 0.06 * ctx.H, 0]), r: 0.09 * ctx.H, c: ctx.col.magic, bias: -0.2 }], points: { fx: ctx.J.handR } }) },
      { id: 'cast_thrust', pose: (B) => ({ pelvis: [0, pelvisY(B, 0.05), 0.02], lean: 14, feet: { L: { at: [0, 0.1], x: -0.12 }, R: { at: [0.02, -0.08], x: 0.12, pitch: -20 } }, hands: { R: [0.08, 0.66, 0.42] }, swing: { L: -20 } }),
        extra2: (ctx) => ({ parts: [{ t: 'sph', p: add(ctx.J.handR, [0, 0, 0.06 * ctx.H]), r: 0.11 * ctx.H, c: ctx.col.magic, bias: -0.2 }] }) },
      { id: 'look', pose: stand(0, 'look'), extra2: scarf(0) },
      { id: 'look_blink', pose: stand(0, 'blink'), extra2: scarf(0) },
    ],
  };
}

/* 포로(정면): 0-1 손 흔들기(오른손 높이 좌우), 2 풀 죽음(고개 숙임·팔 늘어짐) */
function captive(col) {
  const st = (B) => ({ pelvis: [0, pelvisY(B), 0], feet: { L: { at: [0, 0] }, R: { at: [0, 0] } } });
  return {
    facing: FRONT, build: BUILD.sd, col, hat: (ctx, J) => [{ t: 'sph', p: add(J.head, [0, J.R * 0.35, -0.2 * J.R]), r: J.R * 0.95, c: ctx.col.hair, bias: 0.05 }],
    frames: [
      { id: 'wave_left', pose: (B) => ({ ...st(B), hands: { R: [-0.05, 1.04, 0.05] }, swing: { L: 0 } }) },
      { id: 'wave_right', pose: (B) => ({ ...st(B), hands: { R: [0.22, 1.0, 0.05] }, swing: { L: 0 } }) },
      { id: 'sad', pose: (B, ctx) => ({ ...st(B), pelvis: [0, pelvisY(B) - 1 / ctx.H, 0], lean: 10, swing: { L: 0, R: 0 }, head: { tilt: 25, face: 'down' } }) },
    ],
  };
}

/* 앞으로 오는 좀비(정면): 0-3 걷기(팔 앞으로), 4 달려들기 준비(웅크림), 5 달려듦(두 발 공중·팔 뻗음). 대기 = 0·2번을 쓴다(엔진) */
function shambler(col, o = {}) {
  const { lean = 10, st = 0.11, arms = 70, pump = false } = o;
  const walk = (k) => ({ id: `walk_${FRONT_STEP[k]}`,
    pose: (B, ctx) => ({ pelvis: [0, pelvisY(B, 0.02) + (k & 1 ? 1 / ctx.H : 0), 0], lean, feet: stride(gait(FRONT, k), { st, back: st * 0.8 }),
      swing: pump ? { L: [40, 0, -40, 0][gait(FRONT, k)], R: [-40, 0, 40, 0][gait(FRONT, k)] } : { L: arms + (k & 1 ? 5 : -5), R: arms - (k & 1 ? 5 : -5) } }) });
  return {
    facing: FRONT, build: BUILD.sd, col,
    frames: [walk(0), walk(1), walk(2), walk(3),
      { id: 'lunge_crouch', pose: (B) => ({ pelvis: [0, pelvisY(B, 0.1), -0.03], lean: 28, feet: { L: { at: [0, 0.06], x: -0.12 }, R: { at: [0, -0.08], x: 0.12 } }, swing: { L: -20, R: -20 }, head: { face: 'front' } }) },
      { id: 'lunge_leap', pose: (B) => ({ pelvis: [0, pelvisY(B) + 0.1, 0.05], lean: 35, feet: { L: { at: [0.1, -0.05], pitch: -40 }, R: { at: [0.06, -0.12], pitch: -40 } }, swing: { L: 95, R: 95 }, head: { face: 'shout' } }) },
    ],
  };
}

/* 독침 좀비(정면): 0-1 대기(숨), 2 젖힘(예고 시작), 3 부풂, 4 뱉음(앞에 독 덩어리) */
function spitter(col) {
  const st = (B, d = 0) => ({ pelvis: [0, pelvisY(B) - d, 0], feet: { L: { at: [0, 0] }, R: { at: [0, 0] } } });
  const cheeks = (r) => (ctx) => ({ parts: [{ t: 'sph', p: add(ctx.J.head, [0, -0.35 * ctx.J.R, 0.7 * ctx.J.R]), r: r * ctx.J.R, c: ctx.col.venom, bias: -1.5 }] });
  return {
    facing: FRONT, build: BUILD.sd, col,
    frames: [
      { id: 'idle_up', pose: (B) => ({ ...st(B), swing: { L: 10, R: 10 } }) },
      { id: 'idle_down', pose: (B, ctx) => ({ ...st(B, 1 / ctx.H), swing: { L: 5, R: 5 } }) },
      { id: 'tell_lean', pose: (B) => ({ ...st(B, 0.02), lean: -14, swing: { L: -15, R: -15 }, head: { tilt: -20 } }) },
      { id: 'tell_puff', pose: (B) => ({ ...st(B, 0.02), lean: -8, swing: { L: -25, R: -25 } }), extra2: cheeks(0.42) },
      { id: 'tell_spit', pose: (B) => ({ ...st(B, 0.04), lean: 20, swing: { L: 20, R: 20 }, head: { face: 'shout' } }),
        extra2: (ctx) => { const p = add(ctx.J.head, [0, -0.5 * ctx.J.R, 1.8 * ctx.J.R]); return { parts: [{ t: 'sph', p, r: 0.3 * ctx.J.R, c: ctx.col.venom, bias: -2 }], points: { fx: p } }; } },
    ],
  };
}

/* 거구(정면, s=1): 0-3 묵직한 걸음(작은 보폭·몸 1px 내려앉음), 1번은 두 팔을 들어 돌진 자세로도 쓴다(엔진 lunge = [1]) */
function brute(col) {
  const walk = (k) => ({ id: ['walk_contactL', 'walk_passR_armsUp', 'walk_contactR', 'walk_passL'][k],
    pose: (B, ctx) => ({ pelvis: [0, pelvisY(B, 0.02) - (k & 1 ? 1 / ctx.H : 0), 0], lean: 10, feet: stride(gait(FRONT, k), { st: 0.08, back: 0.06, lift: 0.05 }),
      ...(k === 1 ? { hands: { L: [-0.32, 0.95, 0.12], R: [0.32, 0.95, 0.12] } } : { swing: { L: [-15, 0, 15, 0][k], R: [15, 0, -15, 0][k] } }) }) });
  return { facing: FRONT, build: BUILD.brute, col, frames: [walk(0), walk(1), walk(2), walk(3)] };
}

/* 보스(정면, s=1): 0-3 걷기, 4 내려찍기 준비(두 팔 머리 위), 5 내려찍기(웅크려 주먹이 땅), 6-7 포효(팔 벌림·고개 듦, 두 박), 8 발 구르기 듦, 9 구름, 10 쓰러짐 */
function boss(col, build = BUILD.boss) {
  const walk = (k) => ({ id: `walk_${FRONT_STEP[k]}`,
    pose: (B, ctx) => ({ pelvis: [0, pelvisY(B, 0.02) + (k & 1 ? 1 / ctx.H : 0), 0], lean: 6, feet: stride(gait(FRONT, k), { st: 0.08, back: 0.06, lift: 0.05 }), swing: { L: [-20, 0, 20, 0][k] + 10, R: [20, 0, -20, 0][k] + 10 } }) });
  const wide = { L: { at: [0, 0.02], x: -0.2 }, R: { at: [0, 0.02], x: 0.2 } };
  return {
    facing: FRONT, build, col,
    frames: [walk(0), walk(1), walk(2), walk(3),
      { id: 'windup', pose: (B) => ({ pelvis: [0, pelvisY(B, 0.02), -0.02], lean: -10, feet: wide, hands: { L: [-0.12, 1.08, -0.05], R: [0.12, 1.08, -0.05] }, head: { face: 'shout' } }) },
      { id: 'slam', pose: (B) => ({ pelvis: [0, pelvisY(B, 0.1), 0.02], lean: 30, feet: wide, hands: { L: [-0.18, 0.04, 0.14], R: [0.18, 0.04, 0.14] } }),
        extra2: (ctx) => ({ points: { fx: lerp(ctx.J.handL, ctx.J.handR, 0.5) } }) },
      { id: 'roar_0', pose: (B) => ({ pelvis: [0, pelvisY(B), 0], lean: -8, feet: wide, hands: { L: [-0.4, 0.8, 0.04], R: [0.4, 0.8, 0.04] }, head: { tilt: -15, face: 'shout' } }) },
      { id: 'roar_1', pose: (B, ctx) => ({ pelvis: [0, pelvisY(B) - 1 / ctx.H, 0], lean: -12, feet: wide, hands: { L: [-0.41, 0.9, 0.02], R: [0.41, 0.9, 0.02] }, head: { tilt: -22, face: 'shout' } }) },
      { id: 'stomp_up', pose: (B) => ({ pelvis: [0, pelvisY(B, 0.02), 0], lean: -4, side: -5, feet: { L: { at: [0, 0], x: -0.16 }, R: { at: [0.22, 0.06], x: 0.18 } }, swing: { L: 30, R: 40 } }) },
      { id: 'stomp_down', pose: (B) => ({ pelvis: [0, pelvisY(B, 0.07), 0], lean: 10, feet: { L: { at: [0, 0], x: -0.18 }, R: { at: [0, 0.04], x: 0.2 } }, swing: { L: -10, R: -10 } }) },
      { id: 'dead', pose: (B) => ({ pelvis: [0, B.bodyR * 0.75, -0.05], lean: -35, feet: { L: { at: [0, 0.12], x: -0.2 }, R: { at: [0, 0.1], x: 0.22 } }, swing: { L: -60, R: -60 }, head: { tilt: -40, face: 'blink' } }) },
    ],
  };
}

/* ── 오브젝트·VFX: 카메라 정면(접지 기준) 평면 도형 ───────────────── */
const C = (pal, k) => pal[k];
function flatSheet(geo, ids, fn, s) {
  return geo.map(([bw, bh], i) => { const RW = bw + 2, RH = bh + 2; const { shapes, points = {} } = fn(i, RW, RH); return { id: ids[i], shapes, w: RW, h: RH, lift: 0, points }; });
}
const ring = (cx, cy, r, n, a0, f) => Array.from({ length: n }, (_, k) => f(cx + r * Math.cos(a0 + (2 * Math.PI * k) / n), cy + r * Math.sin(a0 + (2 * Math.PI * k) / n), k));

const OBJECTS = {
  /* 톱날: 이 8개, 한 프레임에 11.25°씩 돈다(4프레임 = 이 반 칸 → 30fps에서 끊김 없이 돈다). 회전 = 그림을 새로 그린다(엔진이 돌리지 않는다) */
  saw: (geo, pal) => flatSheet(geo, ['rot_0', 'rot_1', 'rot_2', 'rot_3'], (i, W, H) => {
    const c = [W / 2, H / 2 - 0.1], R = W / 2 - 0.6, a0 = (i * 11.25 * Math.PI) / 180, out = [];
    out.push(...ring(c[0], c[1], R * 0.86, 8, a0, (x, y, k) => shape.poly([[c[0] + (x - c[0]) * 0.78 - (y - c[1]) * 0.28, c[1] + (y - c[1]) * 0.78 + (x - c[0]) * 0.28], [c[0] + (x - c[0]) * 1.17, c[1] + (y - c[1]) * 1.17], [c[0] + (x - c[0]) * 0.78 + (y - c[1]) * 0.28, c[1] + (y - c[1]) * 0.78 - (x - c[0]) * 0.28]], C(pal, 'b'))));
    out.push(shape.circ(c, R * 0.8, C(pal, 'a')), shape.circ(c, R * 0.42, C(pal, 'c')));
    out.push(shape.cap([c[0] + R * 0.6 * Math.cos(a0), c[1] + R * 0.6 * Math.sin(a0)], [c[0] + R * 0.6 * Math.cos(a0 + Math.PI), c[1] + R * 0.6 * Math.sin(a0 + Math.PI)], 0.45, C(pal, 'b')));
    out.push(shape.circ(c, R * 0.18, C(pal, 'd')));
    return { shapes: out, points: { center: c } };
  }),
  /* 폭발 드럼통: 서 있는 통, 0 = 경고등 켬, 1 = 끔(엔진이 2.5fps로 번갈아) */
  drum: (geo, pal) => flatSheet(geo, ['lit_on', 'lit_off'], (i, W, H) => {
    const x0 = 1.2, x1 = W - 1.2, top = 2.4, bot = H - 0.5, out = [];
    out.push(shape.ell([W / 2, bot - 1.2], (x1 - x0) / 2, 1.3, C(pal, 'd')));
    out.push(shape.poly([[x0, top + 1.2], [x1, top + 1.2], [x1, bot - 1.2], [x0, bot - 1.2]], C(pal, 'r')));
    out.push(shape.poly([[x0, top + 1.2], [x0 + 2, top + 1.2], [x0 + 2, bot - 1.2], [x0, bot - 1.2]], C(pal, 'R')));
    for (const y of [top + 4.2, bot - 4.2]) out.push(shape.cap([x0 + 0.3, y], [x1 - 0.3, y], 0.45, C(pal, 'D')));
    out.push(shape.ell([W / 2, top + 1.2], (x1 - x0) / 2, 1.2, C(pal, 'g')));
    out.push(shape.circ([W / 2, top + 1.0], 1.1, C(pal, i ? 'G' : 'y')));
    if (!i) out.push(shape.circ([W / 2, top + 0.6], 0.55, C(pal, 'Y')));
    return { shapes: out, points: { light: [W / 2, top + 1.0] } };
  }),
  /* 굴러오는 통: 누운 통(카메라 쪽으로 굴러온다), 띠가 한 프레임에 한 줄씩 아래로(엔진: 굴러온 거리 0.1m마다 다음 프레임) */
  drumRoll: (geo, pal) => flatSheet(geo, ['roll_0', 'roll_1', 'roll_2', 'roll_3'], (i, W, H) => {
    const x0 = 0.8, x1 = W - 0.8, top = 0.8, bot = H - 0.4, out = [];
    out.push(shape.poly([[x0 + 1, top], [x1 - 1, top], [x1, top + 1.2], [x1, bot - 1.2], [x1 - 1, bot], [x0 + 1, bot], [x0, bot - 1.2], [x0, top + 1.2]], C(pal, 'r')));
    out.push(shape.poly([[x0, top + 1.2], [x0 + 1.6, top + 0.6], [x0 + 1.6, bot - 0.6], [x0, bot - 1.2]], C(pal, 'g')));
    out.push(shape.poly([[x1, top + 1.2], [x1 - 1.6, top + 0.6], [x1 - 1.6, bot - 0.6], [x1, bot - 1.2]], C(pal, 'g')));
    for (let k = -1; k < 3; k++) { const y = top + 1 + ((k * 4 + i * 1 + 8) % 8) * (bot - top - 2) / 8 + 0.5; if (y > top + 0.6 && y < bot - 0.6) out.push(shape.cap([x0 + 1.9, y], [x1 - 1.9, y], 0.5, C(pal, 'D'))); }
    out.push(shape.cap([x0 + 2.2, top + 1.4], [x1 - 2.2, top + 1.4], 0.4, C(pal, 'R')));
    return { shapes: out };
  }),
  /* 지뢰: 납작한 원판 + 뇌관, 0 = 불 켬, 1 = 끔 */
  landmine: (geo, pal) => flatSheet(geo, ['lit_on', 'lit_off'], (i, W, H) => {
    const out = [shape.ell([W / 2, H - 1.9], W / 2 - 0.6, 1.5, C(pal, 'G')), shape.ell([W / 2, H - 2.6], W / 2 - 1.6, 1.2, C(pal, 'g')), shape.circ([W / 2, H - 3.4], 1.05, C(pal, i ? 'r' : 'R'))];
    if (!i) out.push(shape.circ([W / 2 - 0.3, H - 3.8], 0.4, C(pal, 'W')));
    return { shapes: out, points: { light: [W / 2, H - 3.4] } };
  }),
};

const star = (c, r0, r1, n, a0, col) => shape.poly(Array.from({ length: n * 2 }, (_, k) => { const r = k & 1 ? r0 : r1, a = a0 + (Math.PI * k) / n; return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]; }), col);
const FX = {
  /* 총구 불꽃: 0 = 작은 불(3), 1 = 큰 불(5). 엔진이 프레임마다 번갈아 그린다 */
  flash: (geo, pal) => flatSheet(geo, ['small', 'big'], (i, W, H) => ({ shapes: [star([W / 2, H / 2], i ? 0.9 : 0.6, W / 2 - 0.4, 4, -Math.PI / 2, C(pal, 'Y')), shape.circ([W / 2, H / 2], i ? 0.9 : 0.6, C(pal, 'W'))], points: { center: [W / 2, H / 2] } })),
  /* 맞은 불티: 0 = 작은 별, 1 = 큰 별(45° 돌림) */
  spark: (geo, pal) => flatSheet(geo, ['small', 'big'], (i, W, H) => ({ shapes: [star([W / 2, H / 2], 0.5, W / 2 - 0.3, 4, i ? -Math.PI / 4 : -Math.PI / 2, C(pal, 'o')), shape.circ([W / 2, H / 2], 0.6, C(pal, 'W'))] })),
  /* 연기 뭉치: 0→3 커지며 흩어진다(덩이 수 줄어듦) */
  puff: (geo, pal) => flatSheet(geo, ['0', '1', '2', '3'], (i, W, H) => {
    const c = [W / 2, H / 2 + 1], r = [3.4, 5.2, 6.4, 7][i], n = [5, 5, 4, 3][i], br = [2.6, 2.9, 2.4, 1.8][i];
    return { shapes: [...ring(c[0], c[1], r * 0.55, n, i * 0.4, (x, y) => shape.circ([x, y], br, C(pal, 's'))), ...ring(c[0], c[1] - 0.6, r * 0.45, n, i * 0.4 + 0.3, (x, y) => shape.circ([x, y], br * 0.7, C(pal, 'a')))] };
  }),
  /* 폭발: 0 = 섬광(작은 원), 1 = 불덩이(큰 원·바깥 불꽃) */
  boomfx: (geo, pal) => flatSheet(geo, ['flash', 'fireball'], (i, W, H) => {
    const c = [W / 2, H / 2];
    return { shapes: i ? [star(c, W / 2 - 3, W / 2 - 0.5, 8, 0.2, C(pal, 'r')), shape.circ(c, W / 2 - 3, C(pal, 'o')), shape.circ([c[0] - 1, c[1] - 1], W / 2 - 6, C(pal, 'y'))]
      : [star(c, W / 2 - 4, W / 2 - 0.8, 6, 0, C(pal, 'o')), shape.circ(c, W / 2 - 4, C(pal, 'y')), shape.circ(c, W / 2 - 6.5, C(pal, 'W'))] };
  }),
  /* 동전 돌기: 칸 폭이 4·3·1·3(현행) — 정면·비스듬·옆·비스듬 */
  coin: (geo, pal) => flatSheet(geo, ['face', 'turn_a', 'edge', 'turn_b'], (i, W, H) => ({ shapes: [shape.ell([W / 2, H / 2], Math.max(0.5, W / 2 - 0.6), H / 2 - 0.6, C(pal, i === 2 ? 'O' : 'o')), ...(i === 0 ? [shape.ell([W / 2 - 0.2, H / 2 - 0.3], 0.6, 1, C(pal, 'C'))] : [])] })),
  /* 작은 연기 알갱이: 0 = 작음, 1 = 큼 */
  smoke: (geo, pal) => flatSheet(geo, ['small', 'big'], (i, W, H) => ({ shapes: i ? [shape.circ([W / 2 - 0.8, H / 2 + 0.3], 1.5, C(pal, 'b')), shape.circ([W / 2 + 0.8, H / 2 - 0.2], 1.4, C(pal, 'a'))] : [shape.circ([W / 2, H / 2], 1.4, C(pal, 'a'))] })),
};

/* 평면 도형을 점 함수 f로 옮긴다(원·타원은 다각형으로 바꿔서) — 왕관 1번(비뚤어짐)처럼 그림 전체를 기울일 때 */
const toPoly = (sh, n = 24) => sh.t === 'circ' ? toPoly({ t: 'ell', p: sh.p, rx: sh.r, ry: sh.r, c: sh.c }, n)
  : sh.t === 'ell' ? shape.poly(Array.from({ length: n }, (_, k) => [sh.p[0] + sh.rx * Math.cos((2 * Math.PI * k) / n), sh.p[1] + sh.ry * Math.sin((2 * Math.PI * k) / n)]), sh.c) : sh;
const mapShapes = (shapes, f) => shapes.map((sh) => { const q = toPoly(sh); return q.t === 'poly' ? shape.poly(q.pts.map(f), q.c) : shape.cap(f(q.a), f(q.b), q.r, q.c); });
/* 왕관 비뚤어짐 = art.js shear와 같은 방향·양: 줄마다 위는 오른쪽, 아래는 왼쪽으로 민다(돌리지 않는다) */
const shearOf = (H) => ([x, y]) => [x + 0.3 * (H - 1.5 - y) - 2, y];

/* ── 왕관(보스 머리 위, 정면 평면). 0 = 바로, 1 = 비뚤어짐(쓰러질 때 BOSS_CROWN이 고른다). 접지점 = 테 아래 가운데 ── */
const CROWN = {
  /* 정예(hard 보스): 쇠 가시관 + 왼쪽 뒤로 솟아 휜 지역색 깃털(색은 alts가 바꾼다) + 가운데 지역색 보석 */
  elite: (geo, pal) => flatSheet(geo, ['upright', 'tilted'], (i, W, H) => {
    const out = [], col = (k) => C(pal, k);
    const plume = [[4.4, 10.5, 2.3], [3.7, 7.6, 2.5], [4.3, 4.8, 2.3], [6, 2.8, 1.6]];
    for (const [x, y, r] of plume) out.push(shape.circ([x + 0.5, y + 0.5], r, col('P')));
    for (const [x, y, r] of plume) out.push(shape.circ([x, y], r, col('p')));
    for (const [x, y, r] of plume.slice(1)) out.push(shape.circ([x - 0.7, y - 0.7], r * 0.4, col('q')));
    for (const [x, top, w] of [[13, 2.2, 3.4], [8, 5.2, 2.6], [18, 5.2, 2.6]]) {
      out.push(shape.poly([[x - w, 10.6], [x + w, 10.6], [x + 0.6, top], [x - 0.6, top]], col('I')));
      out.push(shape.poly([[x + w * 0.35, 10.6], [x + w, 10.6], [x + 0.6, top]], col('J')));
      out.push(shape.poly([[x - w, 10.6], [x - w + 0.9, 10.6], [x - 0.2, top + 0.6], [x - 0.6, top]], col('i')));
    }
    out.push(shape.poly([[4.5, 10], [22.5, 10], [22.5, 14], [4.5, 14]], col('I')));
    out.push(shape.poly([[4.5, 10], [22.5, 10], [22.5, 10.9], [4.5, 10.9]], col('l')));
    out.push(shape.poly([[4.5, 13.1], [22.5, 13.1], [22.5, 14], [4.5, 14]], col('J')));
    for (const x of [7, 19]) out.push(shape.circ([x, 12], 0.7, col('J')));
    out.push(shape.ell([13, 12], 2.2, 1.9, col('K')), shape.ell([13, 12], 1.5, 1.2, col('p')), shape.circ([12.4, 11.4], 0.45, col('W')));
    return { shapes: i ? mapShapes(out, shearOf(H)) : out, points: { head: [W / 2, H - 2] } };
  }),
  /* 대왕(super 보스): 금관 봉우리 다섯(가운데가 가장 높다) + 띠 보석 셋 + 꼭대기 분홍 보석 */
  king: (geo, pal) => flatSheet(geo, ['upright', 'tilted'], (i, W, H) => {
    const out = [], col = (k) => C(pal, k);
    const tips = [[3, 5], [8, 3.6], [13, 2.4], [18, 3.6], [23, 5]];
    const body = [[2.5, 14], [2.5, 5.6]];
    tips.forEach(([x, y], k) => { if (k) body.push([x - 2.5, 9.2]); body.push([x, y + 0.6]); });
    body.push([23.5, 5.6], [23.5, 14]);
    out.push(shape.poly(body.map(([x, y]) => [x + 0.5, y + 0.4]), col('d')));
    out.push(shape.poly(body, col('y')));
    for (const [x, y] of tips) out.push(shape.circ([x, y], x === 13 ? 1.9 : 1.5, col('y')));
    for (const [x, y] of tips) out.push(shape.circ([x - 0.5, y - 0.5], 0.45, col('Y')));
    out.push(shape.poly([[2, 10.4], [24, 10.4], [24, 14], [2, 14]], col('y')));
    out.push(shape.cap([3, 10.2], [23, 10.2], 0.4, col('d')), shape.cap([3, 13.2], [23, 13.2], 0.4, col('d')));
    out.push(shape.circ([13, 2.4], 1.4, col('g')), shape.circ([12.5, 1.9], 0.45, col('W')));
    out.push(shape.ell([13, 11.6], 2.6, 2.1, col('G')), shape.ell([12.6, 11.2], 1.8, 1.4, col('g')), shape.circ([12.2, 10.9], 0.45, col('W')));
    for (const x of [7, 19]) out.push(shape.ell([x, 11.6], 1.6, 1.5, col('T')), shape.circ([x - 0.3, 11.3], 1, col('t')));
    return { shapes: i ? mapShapes(out, shearOf(H)) : out, points: { head: [W / 2, H - 2] } };
  }),
};

/* ── 작은 효과(입자·상태 표시, 정면 평면). 엔진은 1번 프레임만 쓰는 시트도 있다(FR.one·FR.star) — 두 칸 모두 같은 그림의 큰·작은 판 ── */
const SMALL = {
  /* 하트(보리 영웅 기술·사람으로 돌아옴): 0 = 큰 하트, 1 = 작은 하트 */
  heart: (geo, pal) => flatSheet(geo, ['big', 'small'], (i, W, H) => {
    const [r, y, d, tip] = i ? [1.2, 2.6, 0.9, H - 0.8] : [1.55, 2.9, 1, H - 0.8];
    return { shapes: [shape.circ([W / 2 - d, y], r, C(pal, 'p')), shape.circ([W / 2 + d, y], r, C(pal, 'p')), shape.poly([[W / 2 - d - r * 0.95, y + 0.5], [W / 2 + d + r * 0.95, y + 0.5], [W / 2, tip]], C(pal, 'p')), shape.circ([W / 2 - d - 0.3, y - 0.4], r * 0.36, C(pal, 'P'))] };
  }),
  /* 별(영웅 준비·환호·금 탄환 입자): 0 = 다섯 꼭지(넓은 칸), 1 = 네 꼭지(작은 칸, 엔진이 입자로 쓰는 칸) */
  star: (geo, pal) => flatSheet(geo, ['five', 'four'], (i, W, H) => {
    const c = i ? [W / 2, H / 2] : [W / 2, H / 2 + 0.25];
    return { shapes: i ? [star(c, 0.8, 2.05, 4, -Math.PI / 2, C(pal, 'o')), shape.circ(c, 0.55, C(pal, 'C'))]
      : [star(c, 1.1, 2.6, 5, -Math.PI / 2, C(pal, 'o')), shape.circ(c, 0.75, C(pal, 'C'))], points: { center: c } };
  }),
  /* 반짝임(맞음·나비 총구·준비): 0 = 십자, 1 = 엑스. 외곽선 없음(시트 out:null) */
  glint: (geo, pal) => flatSheet(geo, ['plus', 'cross'], (i, W, H) => {
    const c = [W / 2, H / 2], r = W / 2 - 0.9, k = r * 0.78;
    return { shapes: i ? [shape.cap([c[0] - k, c[1] - k], [c[0] + k, c[1] + k], 0.45, C(pal, 'W')), shape.cap([c[0] - k, c[1] + k], [c[0] + k, c[1] - k], 0.45, C(pal, 'W'))]
      : [shape.cap([c[0], c[1] - r], [c[0], c[1] + r], 0.45, C(pal, 'W')), shape.cap([c[0] - r, c[1]], [c[0] + r, c[1]], 0.45, C(pal, 'W')), shape.circ(c, 0.75, C(pal, 'W'))], points: { center: c } };
  }),
  /* 먼지(발밑·보스 등장): 0 = 땅에 붙은 더미, 1 = 양옆으로 흩어짐. 외곽선 없음 */
  dust: (geo, pal) => flatSheet(geo, ['mound', 'spread'], (i, W, H) => ({
    shapes: i ? [shape.circ([1.5, 1.7], 0.62, C(pal, 'd')), shape.circ([W - 1.5, 1.7], 0.62, C(pal, 'd')), shape.ell([W / 2, H - 1.1], 1.05, 0.55, C(pal, 'd'))]
      : [shape.ell([W / 2, H - 1.05], W / 2 - 0.9, 1.05, C(pal, 'd')), shape.ell([W / 2, H - 0.9], W / 2 - 1.6, 0.5, C(pal, 'D'))],
  })),
  /* 깃발(분대 200명 이상, 엔진 3fps로 0↔1): 왼쪽 깃대(접지 = 깃대 밑) + 물결치는 천 두 위상, 노란 마름모 무늬 */
  flag: (geo, pal) => flatSheet(geo, ['wave_a', 'wave_b'], (i, W, H) => {
    const ph = i ? Math.PI * 0.75 : 0, x0 = 1.9, x1 = W - 1.1, n = 8;
    const xs = Array.from({ length: n + 1 }, (_, k) => x0 + ((x1 - x0) * k) / n);
    const wv = (x) => 0.55 * Math.sin(ph + (x - x0) * 1.1);
    const top = xs.map((x) => [x, 1.3 + wv(x)]), bot = xs.map((x) => [x, 6.2 + wv(x) - (x - x0) * 0.18]).reverse();
    const shade = xs.filter((x) => Math.sin(ph + (x - x0) * 1.1) < -0.2);
    const out = [shape.poly([...top, ...bot], C(pal, 'b'))];
    for (const x of shade) out.push(shape.poly([[x - 0.45, 1.5 + wv(x)], [x + 0.45, 1.5 + wv(x)], [x + 0.45, 6 + wv(x) - (x - x0) * 0.18], [x - 0.45, 6 + wv(x) - (x - x0) * 0.18]], C(pal, 'B')));
    const ex = x0 + 2.8;
    { const ey = 3.7 + wv(ex); out.push(shape.poly([[ex, ey - 1.5], [ex + 1.5, ey], [ex, ey + 1.5], [ex - 1.5, ey]], C(pal, 'y'))); }
    out.push(shape.cap([1.4, 0.9], [1.4, H - 1], 0.5, C(pal, 'w')));
    return { shapes: out, points: { pole: [1.4, H - 1] } };
  }),
};

/* ── 표준 목록(현행 시트 이름 → 계열·적용 범위) ───────────────────── */
export const STANDARD = [
  { sheet: 'soldier', family: 'rear-humanoid-rifle', facing: REAR, make: () => rifleman({ build: BUILD.sd, col: { torso: 'b', legL: 'n', legR: 'c', hips: 'n', armL: 'B', armR: 'h', hand: 's', skin: 's', head: 'k', foot: 'k', gun: 'g', helm: 'g' }, hat: helmet('helm') }),
    appliesTo: 'tier 1(분대 1인)', motions: ['walk', 'idle', 'shoot(muzzle)'] },
  { sheet: 'sq10', family: 'rear-humanoid-rifle', facing: REAR, make: () => rifleman({ build: BUILD.sd, col: { torso: 'b', legL: 'n', legR: 'c', hips: 'n', armL: 'B', armR: 'h', hand: 's', skin: 's', head: 'k', foot: 'k', gun: 'q', helm: 'y' }, gunR: 0.6, gunBack: [-0.9, -5.2], hat: helmet('helm', 'd') }),
    appliesTo: 'tier 10', motions: ['walk', 'idle', 'shoot(muzzle)'] },
  { sheet: 'sq100', family: 'rear-vehicle-wheeled', facing: REAR, vehicle: apc, appliesTo: 'tier 100(기계화보병 = 6륜 장갑차, AP2 채택)', motions: ['drive(wheels)', 'idle(engine)', 'shoot(muzzle)'] },
  { sheet: 'sq1000', family: 'rear-vehicle', facing: REAR, vehicle: tank, appliesTo: 'tier 1000(전차)', motions: ['drive(tread)', 'idle(engine)', 'shoot(muzzle)'] },
  { sheet: 'rocket', family: 'rear-humanoid-special-fire', facing: REAR, make: () => rocketeer({ torso: 'b', legL: 'n', legR: 'c', hips: 'n', armL: 'B', armR: 'h', hand: 's', skin: 's', head: 'k', foot: 'k', gun: 'T', tip: 'E', blast: 'F', helm: 'B' }),
    appliesTo: 'rocket 특수병(분대 특수병 걷기·대기 + 발사 2박)', motions: ['walk', 'idle', 'fire', 'recoil'] },
  { sheet: 'flame', family: 'rear-humanoid-special-throw', facing: REAR, make: () => thrower({ torso: 'b', legL: 'n', legR: 'c', hips: 'n', armL: 'B', armR: 'h', hand: 's', skin: 's', head: 'k', foot: 'k', bottle: 'E', fire: 'Y', helm: 'B' }),
    appliesTo: 'flame 특수병', motions: ['walk', 'idle', 'throw'] },
  { sheet: 'hero_mungchi', family: 'rear-hero', facing: REAR, make: () => hero({ torso: 'T', legL: 'F', legR: 'C', hips: 'F', armL: 'S', armR: 'M', hand: 'L', skin: 'L', head: 'L', foot: 'K', hair: 'D', scarf: 'B', eye: 'K', magic: 'H' }),
    appliesTo: 'hero_* 9종 전부(같은 15프레임 계약)', motions: ['walk A/B', 'idle', 'ko', 'cast', 'look', 'blink'] },
  { sheet: 'captive_medic', family: 'front-captive', facing: FRONT, make: () => captive({ torso: 'h', legL: 'n', legR: 'c', hips: 'n', armL: 'b', armR: 'B', hand: 's', skin: 's', head: 's', foot: 'k', hair: 'k', eye: 'K', mouth: 'm' }),
    appliesTo: 'captive_* 4종', motions: ['wave', 'sad'] },
  { sheet: 'grunt', family: 'front-humanoid-walk', facing: FRONT, make: () => shambler({ torso: 'u', legL: 'l', legR: 'U', hips: 'l', armL: 'G', armR: 'g', hand: 'g', skin: 'g', head: 'g', foot: 'f', eye: 'K', mouth: 'm' }),
    appliesTo: 'grunt + 지역 스킨 + bt_foe_* 정예(대포·손수레 정예 제외)', motions: ['walk', 'idle(0,2)', 'lunge'] },
  { sheet: 'runner', family: 'front-humanoid-fast', facing: FRONT, make: () => shambler({ torso: 'u', legL: 'l', legR: 'U', hips: 'l', armL: 'G', armR: 'g', hand: 'g', skin: 'g', head: 'g', foot: 'f', eye: 'K', mouth: 'm' }, { lean: 22, st: 0.16, pump: true }),
    appliesTo: 'runner + 지역 스킨', motions: ['run', 'idle(0,2)', 'lunge'] },
  { sheet: 'spit', family: 'front-ranged-tell', facing: FRONT, make: () => spitter({ torso: 'u', legL: 'l', legR: 'U', hips: 'l', armL: 'G', armR: 'g', hand: 'g', skin: 'g', head: 'g', foot: 'f', eye: 'K', mouth: 'm', venom: 'V' }),
    appliesTo: 'spit + 지역 스킨 + bt_foe_cannon(0-4)', motions: ['idle', 'tell(원거리 예고)'] },
  { sheet: 'brute', family: 'front-large', facing: FRONT, scale: 1, make: () => brute({ torso: 'u', legL: 'l', legR: 'U', hips: 'l', armL: 'G', armR: 'g', hand: 'G', skin: 'g', head: 'g', foot: 'f', eye: 'K', mouth: 'K' }),
    appliesTo: 'brute + 지역 스킨', motions: ['walk', 'lunge(1)'] },
  { sheet: 'boss', family: 'front-boss', facing: FRONT, make: () => boss({ torso: 'm', legL: 'M', legR: 'v', hips: 'M', armL: 'S', armR: 'n', hand: 'S', skin: 's', head: 's', foot: 'f', eye: 'K', mouth: 'f' }),
    appliesTo: '지역 보스 6종(BOSS_SKIN)', motions: ['walk', 'windup', 'slam', 'roar', 'stomp', 'dead'] },
  /* 중간보스(1회차 bboss:mid-* 6종): 제품 시트가 아직 없다(render.js가 거구 시트로 임시로 그린다 — "final six midboss sheets belong to BT-S").
     가상 표준: 칸·프레임은 보스 계약(FR.boss 11칸, 자세 의미 같음), 몸은 거구 비례·거구 팔레트, 칸은 보스(108×104)의 5.2/6.4 = 88×85 — 화면에서 보스보다 한 단 작게 보인다 */
  { sheet: 'midboss', family: 'front-midboss', facing: FRONT, scale: 1, virtual: { pal: 'brute', clips: 'boss', geo: Array.from({ length: 11 }, () => [88, 85]) },
    make: () => boss({ torso: 'u', legL: 'l', legR: 'U', hips: 'l', armL: 'G', armR: 'g', hand: 'G', skin: 'g', head: 'g', foot: 'f', eye: 'K', mouth: 'K' }, BUILD.brute),
    appliesTo: '중간보스 6종(bboss:mid-*, 1회차 보스 판 중 지역 끝·이름 붙은 판 밖) — 제품 시트 없음', motions: ['walk', 'windup', 'slam', 'roar', 'stomp', 'dead'] },
  { sheet: 'crown_elite', family: 'crown', facing: 'flat', flat: CROWN.elite, appliesTo: '정예 보스 왕관(hard, 지역색 깃털 alts)', motions: ['upright', 'tilted(쓰러짐)'] },
  { sheet: 'crown_king', family: 'crown', facing: 'flat', flat: CROWN.king, appliesTo: '대왕 보스 왕관(super, 지역 끝 왕)', motions: ['upright', 'tilted(쓰러짐)'] },
  { sheet: 'heart', family: 'vfx', facing: 'flat', flat: SMALL.heart, appliesTo: '하트 입자(보리 기술·구출)', motions: ['size'] },
  { sheet: 'star', family: 'vfx', facing: 'flat', flat: SMALL.star, appliesTo: '별 입자(영웅 준비·환호·금 탄환)', motions: ['size'] },
  { sheet: 'glint', family: 'vfx', facing: 'flat', flat: SMALL.glint, appliesTo: '반짝임(나비 총구·문 맞음·준비)', motions: ['flicker'] },
  { sheet: 'dust', family: 'vfx', facing: 'flat', flat: SMALL.dust, appliesTo: '먼지(발밑·보스 등장)', motions: ['spread'] },
  { sheet: 'flag', family: 'vfx', facing: 'flat', flat: SMALL.flag, fps: 3, appliesTo: '분대 깃발(200명 이상)', motions: ['wave'] },
  { sheet: 'saw', family: 'object-rotate', facing: 'flat', flat: OBJECTS.saw, appliesTo: '톱날 함정', motions: ['rotate'] },
  { sheet: 'drum', family: 'object-state', facing: 'flat', flat: OBJECTS.drum, appliesTo: '폭발 드럼통(서 있음)', motions: ['lit blink'] },
  { sheet: 'drumRoll', family: 'object-roll', facing: 'flat', flat: OBJECTS.drumRoll, appliesTo: '굴러오는 통', motions: ['roll'] },
  { sheet: 'landmine', family: 'object-state', facing: 'flat', flat: OBJECTS.landmine, appliesTo: '지뢰', motions: ['lit blink'] },
  { sheet: 'flash', family: 'vfx', facing: 'flat', flat: FX.flash, appliesTo: '총구 불꽃', motions: ['flicker'] },
  { sheet: 'spark', family: 'vfx', facing: 'flat', flat: FX.spark, appliesTo: '맞은 불티', motions: ['flicker'] },
  { sheet: 'puff', family: 'vfx', facing: 'flat', flat: FX.puff, appliesTo: '연기 뭉치', motions: ['expand'] },
  { sheet: 'boomfx', family: 'vfx', facing: 'flat', flat: FX.boomfx, appliesTo: '폭발', motions: ['burst'] },
  { sheet: 'coin', family: 'vfx', facing: 'flat', flat: FX.coin, appliesTo: '동전', motions: ['spin'] },
  { sheet: 'smoke', family: 'vfx', facing: 'flat', flat: FX.smoke, appliesTo: '연기 알갱이', motions: ['size'] },
];

/* 표준 한 시트 → 프레임 목록 { id, shapes(rect 논리 좌표), w, h(논리 rect = 기존 칸 + 2), lift, points } */
export function buildStandard(def, geo, pal, info) {
  if (def.vehicle) return def.vehicle(geo, pal, info);
  if (def.flat) return def.flat(geo, pal, info);
  const spec = def.make();
  if (spec.frames.length !== geo.length) throw new Error(`${def.sheet}: 표준 ${spec.frames.length}프레임 ≠ 시트 ${geo.length}프레임`);
  return humanSheet(spec, geo, pal, info);
}
