/* 마을 그림(PLAN.md 단계 1) — DOM 없는 도트(색은 '#rrggbb'만 — Raster가 읽는 모양). 건물 일곱의 도트 아이콘(마을 단계 넷 — 천막 · 나무 · 돌 · 강철)과 모래 고개 마을 땅.
   땅 · 하늘 색과 소품(선인장 · 바위 · 통 · 표지판 · 덤불)은 모래 고개(art.js BIOME.desert · SHEETS)를 그대로 다시 쓴다.
   캔버스로 옮기는 일은 화면(townview.js)이 atlas.rasterCanvas로 한다 — 아틀라스에 굽지 않아 그리는 중 굽기(lateBakes)와 상관없다. */
import { Raster, frameRaster, outline } from '../../../assets/pix/raster.js';
import { BIOME, SHEETS, OUT } from '../../../assets/pix/art.js';

/* 마을 단계마다 벽 · 지붕 색(천막 → 나무 → 돌 → 강철) */
export const TIERS = {
  tent: { wall: '#EBDDB8', wallS: '#C9A66B', roof: '#E0744F', roofS: '#B24E38', trim: '#8E5A30', door: '#4A3329', win: '#FFE7A8' },
  wood: { wall: '#B98352', wallS: '#8E5E3A', roof: '#C04A32', roofS: '#92351F', trim: '#5E3A22', door: '#3A2A22', win: '#FFE7A8' },
  stone: { wall: '#A3A8B6', wallS: '#7A8090', roof: '#5F7498', roofS: '#465777', trim: '#4A4F5C', door: '#3A2A22', win: '#FFE7A8' },
  steel: { wall: '#8995B2', wallS: '#626E8C', roof: '#3F62A8', roofS: '#2E4682', trim: '#2D3548', door: '#222A3C', win: '#FFE27A' },
};
export const TIER_IDS = Object.keys(TIERS);
export const BUILDING_KINDS = ['hq', 'camp', 'forge', 'depot', 'lodge', 'armory', 'radio'];
export const BUILDING_W = 34;
export const BUILDING_H = 30;

const FLAG_B = '#3E8BEA';
const GOLD = '#FFD84A';
const RED = '#E8505B';

/* 지붕: 삼각 지붕(너비 w, 높이 h, 왼쪽 위 x · 아래 y) — 가운데 줄을 밝게, 오른쪽 반을 어둡게 */
function roofTri(R, cx, y, halfW, h, T) {
  for (let i = 0; i < h; i++) {
    const half = Math.round(halfW * (1 - i / h)) + (i === h - 1 ? 0 : 0);
    const yy = y - h + 1 + i;
    R.rect(cx - half, yy, half * 2 + 1, 1, T.roof);
    R.rect(cx + 1, yy, half, 1, T.roofS);
  }
}
/* 벽 + 오른쪽 그늘 */
function wall(R, x, y, w, h, T) {
  R.rect(x, y, w, h, T.wall);
  R.rect(x + w - 3, y, 3, h, T.wallS);
  R.rect(x, y + h - 1, w, 1, T.wallS);
}
const door = (R, x, y, w, h, T) => { R.rect(x, y, w, h, T.door); R.rect(x, y, w, 1, T.trim); };
const win = (R, x, y, T, w = 3, h = 3) => { R.rect(x, y, w, h, T.win); R.rect(x, y + h, w, 1, T.trim); };
/* 천막 지붕(1단계): 삼각 천막 — 가운데 틈이 문 */
function tent(R, cx, base, halfW, h, T) {
  for (let i = 0; i < h; i++) {
    const half = Math.max(1, Math.round(halfW * (i + 1) / h));
    const yy = base - h + 1 + i;
    R.rect(cx - half, yy, half * 2 + 1, 1, i % 4 === 3 ? T.roofS : T.wall);
    R.rect(cx + 1, yy, half, 1, i % 4 === 3 ? T.roofS : T.wallS);
    R.px(cx, yy, T.wall);
  }
  R.rect(cx - 2, base - 6, 5, 7, T.door);
  R.px(cx, base - 6, T.trim);
  R.rect(cx, base - h, 1, 1, T.trim);
  R.rect(cx, base - h - 2, 1, 2, T.trim);
}
const crate = (R, x, y, T, s = 5) => { R.rect(x, y, s, s, '#C98F55'); R.rect(x, y, s, 1, '#E3B27A'); R.rect(x + 1, y + 1, s - 2, s - 2, '#B07A44'); R.rect(x, y + s - 1, s, 1, '#8E5E3A'); };
const flagAt = (R, x, y) => {
  R.rect(x, y, 1, 9, '#8E5A30');
  R.rect(x + 1, y, 6, 4, FLAG_B);
  R.rect(x + 1, y + 3, 6, 1, '#2B5EB8');
  R.px(x + 3, y + 1, GOLD); R.px(x + 4, y + 1, GOLD); R.px(x + 3, y + 2, GOLD);
};

/* 건물 하나(kind, tier) → Raster(외곽선 전). 발끝은 맨 아랫줄 가운데 */
export function buildingRaster(kind, tierId) {
  const T = TIERS[tierId] || TIERS.tent;
  const R = new Raster(BUILDING_W, BUILDING_H);
  const base = BUILDING_H - 1;
  const cx = BUILDING_W >> 1;
  const tentTier = tierId === 'tent';
  const shadow = '#C79A66';
  R.ell(cx, base, 15, 2, shadow);
  switch (kind) {
    case 'hq': {
      if (tentTier) { tent(R, cx - 2, base, 11, 16, T); flagAt(R, cx + 10, base - 22); R.rect(cx + 9, base - 8, 7, 8, T.wall); R.rect(cx + 13, base - 8, 3, 8, T.wallS); }
      else {
        wall(R, cx - 11, base - 12, 22, 13, T);
        roofTri(R, cx, base - 12, 13, 8, T);
        door(R, cx - 2, base - 7, 5, 8, T);
        win(R, cx - 9, base - 9, T); win(R, cx + 5, base - 9, T);
        flagAt(R, cx + 8, base - 28);
      }
      break;
    }
    case 'camp': {
      if (tentTier) { tent(R, cx - 3, base, 10, 14, T); }
      else { wall(R, cx - 12, base - 11, 17, 12, T); roofTri(R, cx - 4, base - 11, 10, 7, T); door(R, cx - 7, base - 6, 5, 7, T); win(R, cx - 1, base - 8, T); }
      // 과녁(빨강 · 흰 고리) 허수아비
      R.rect(cx + 11, base - 11, 2, 12, T.trim);
      R.ell(cx + 12, base - 14, 5, 5, '#F2EDE2');
      R.ell(cx + 12, base - 14, 3.4, 3.4, RED);
      R.ell(cx + 12, base - 14, 1.6, 1.6, '#F2EDE2');
      R.px(cx + 12, base - 14, RED);
      break;
    }
    case 'forge': {
      if (tentTier) { tent(R, cx - 3, base, 10, 13, T); }
      else { wall(R, cx - 12, base - 11, 18, 12, T); roofTri(R, cx - 3, base - 11, 10, 6, T); door(R, cx - 8, base - 6, 5, 7, T); }
      // 굴뚝 · 연기 · 화덕 불빛
      R.rect(cx + 1, base - 22, 4, 11, tentTier ? '#7A8090' : T.wallS);
      R.rect(cx + 1, base - 22, 4, 1, T.trim);
      R.ell(cx + 3, base - 25, 2.4, 1.8, '#EEEEF6');
      R.ell(cx + 5, base - 28, 2.8, 2, '#D6D6E4');
      R.rect(cx - 2, base - 8, 4, 3, '#FF9F43'); R.px(cx - 1, base - 8, '#FFE27A');
      // 모루
      R.rect(cx + 9, base - 4, 8, 2, '#4B4F5E'); R.rect(cx + 11, base - 2, 4, 3, '#3A3D4A'); R.rect(cx + 8, base - 5, 3, 1, '#4B4F5E');
      break;
    }
    case 'depot': {
      if (tentTier) { tent(R, cx - 5, base, 10, 13, T); }
      else { wall(R, cx - 14, base - 10, 22, 11, T); roofTri(R, cx - 3, base - 10, 13, 6, T); door(R, cx - 4, base - 6, 6, 7, T); }
      crate(R, cx + 8, base - 5, T); crate(R, cx + 13, base - 5, T); crate(R, cx + 10, base - 10, T);
      // 코인 간판
      R.ell(cx - 9, base - 14, 3, 3, GOLD); R.ell(cx - 9, base - 14, 1.4, 1.4, '#D08A12');
      break;
    }
    case 'lodge': {
      if (tentTier) { tent(R, cx - 7, base, 8, 12, T); tent(R, cx + 6, base, 8, 12, T); }
      else {
        wall(R, cx - 11, base - 12, 22, 13, T);
        roofTri(R, cx, base - 12, 13, 9, T);
        R.rect(cx + 6, base - 25, 3, 7, T.wallS);
        door(R, cx - 2, base - 7, 5, 8, T);
        win(R, cx - 9, base - 9, T); win(R, cx + 5, base - 9, T);
      }
      // 하트 간판
      R.px(cx - 1, base - (tentTier ? 17 : 17), '#FF8FB8'); R.px(cx + 1, base - 17, '#FF8FB8');
      R.rect(cx - 2, base - 16, 5, 2, '#FF8FB8'); R.rect(cx - 1, base - 14, 3, 1, '#E8508A'); R.px(cx, base - 13, '#E8508A');
      break;
    }
    case 'armory': {
      if (tentTier) { tent(R, cx - 3, base, 11, 11, { ...T, wall: '#8E9A66', wallS: '#6E7A4A', roofS: '#6E7A4A' }); }
      else { wall(R, cx - 14, base - 11, 28, 12, { ...T, wall: T.wallS, wallS: T.trim }); R.rect(cx - 14, base - 12, 28, 2, T.roof); R.rect(cx - 14, base - 11, 28, 1, T.roofS); door(R, cx - 3, base - 8, 7, 9, T); }
      // 총알 선반
      for (let i = 0; i < 4; i++) { R.rect(cx + 8 + i * 2, base - 7, 1, 4, GOLD); R.px(cx + 8 + i * 2, base - 8, '#D08A12'); }
      R.rect(cx + 7, base - 3, 8, 1, T.trim);
      break;
    }
    case 'radio': {
      // 철탑: 아랫단 오두막 + 가는 격자 탑 + 접시 + 깜박이는 등
      const top = 3;
      for (let y = top; y <= base - 8; y++) {
        const half = 1 + Math.floor(((y - top) * 6) / (base - 8 - top));
        R.px(cx - half, y, '#8A93A6'); R.px(cx + half, y, '#8A93A6');
        if ((y - top) % 4 === 2) R.rect(cx - half, y, half * 2 + 1, 1, '#B7BDCC');
      }
      R.rect(cx, top - 2, 1, 3, '#B7BDCC');
      R.px(cx, top - 3, RED);
      R.ell(cx + 5, top + 5, 3, 2, '#E8ECF2'); R.ell(cx + 5, top + 5, 1.6, 1, '#9AA2B0');
      if (tentTier) tent(R, cx, base, 7, 8, T);
      else { wall(R, cx - 7, base - 8, 14, 9, T); R.rect(cx - 8, base - 10, 16, 3, T.roof); door(R, cx - 2, base - 5, 4, 6, T); win(R, cx + 3, base - 6, T, 2, 2); }
      break;
    }
    default:
      R.rect(cx - 6, base - 8, 12, 9, T.wall);
  }
  return outline(R, OUT);
}

/* 빈터(아직 짓지 않은 자리): 말뚝 넷과 줄, 작은 표지판 */
export function lotRaster(tierId) {
  const T = TIERS[tierId] || TIERS.tent;
  const R = new Raster(BUILDING_W, BUILDING_H);
  const base = BUILDING_H - 1;
  const cx = BUILDING_W >> 1;
  R.ell(cx, base - 2, 13, 4, '#C79A66');
  for (const x of [cx - 10, cx + 10]) for (const y of [base - 5, base - 1]) { R.rect(x, y - 3, 1, 4, T.trim); R.px(x, y - 3, '#F2E6C8'); }
  for (let x = cx - 9; x < cx + 10; x += 2) { R.px(x, base - 7, '#F2E6C8'); R.px(x, base - 3, '#F2E6C8'); }
  R.rect(cx - 1, base - 12, 1, 6, T.trim);
  R.rect(cx - 3, base - 14, 6, 3, '#E9C98A'); R.px(cx - 2, base - 13, T.trim); R.px(cx, base - 13, T.trim);
  return outline(R, OUT);
}

/* ---------- 땅 ---------- */
/* 작은 난수(마을마다 같은 모양) */
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const SCENE_PROPS = ['cactus', 'rock', 'barrel', 'sign', 'bush'];
/* 모래 고개 마을 땅: 하늘 띠 5겹 + 해 + 먼 · 가까운 모래 언덕 + 모래 땅(두 빛 얼룩) + 소품. 세로 한 장 — W×H 도트 */
export function sceneRaster(W = 96, H = 208, seed = 7) {
  const B = BIOME.desert;
  const R = new Raster(W, H);
  const rnd = rng(seed);
  const horizon = Math.round(H * 0.3);
  // 하늘(위 → 아래 다섯 띠, 경계는 바둑판으로 섞는다)
  const bands = B.sky;
  for (let y = 0; y < horizon; y++) {
    const f = (y / horizon) * (bands.length - 0.001);
    const i = Math.floor(f);
    const frac = f - i;
    for (let x = 0; x < W; x++) {
      const up = frac > 0.78 && (x + y) % 2 === 0 ? 1 : 0;
      R.px(x, y, bands[Math.min(bands.length - 1, i + up)]);
    }
  }
  // 해
  const sx = Math.round(W * 0.74), sy = Math.round(horizon * 0.7);
  R.ell(sx, sy, 6, 6, B.sun);
  // 모래 언덕 두 겹
  const hill = (base, amp, f1, f2, ph, col) => {
    for (let x = 0; x < W; x++) {
      const top = Math.round(base - amp * (0.6 * Math.sin(x / f1 + ph) + 0.4 * Math.sin(x / f2 + ph * 2.1)));
      for (let y = top; y < horizon + 12; y++) R.px(x, y, col);
    }
  };
  hill(horizon - 4, 7, 8.5, 3.9, 0.6, B.hillN);
  hill(horizon + 2, 6, 6.8, 3.1, 2.4, B.hillF);
  // 땅(언덕 아래부터) — 두 빛 얼룩 + 바둑 결
  for (let y = horizon + 8; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const blot = Math.sin(x * 0.31 + y * 0.17) + Math.sin(x * 0.11 - y * 0.23);
      R.px(x, y, blot > 0.9 ? B.ground2 : ((x >> 1) + (y >> 1)) % 7 === 0 && rnd() < 0.5 ? B.ground2 : B.ground);
    }
  }
  // 언덕 끝 둔덕 가장자리가 땅과 이어지게 한 줄 안개
  for (let x = 0; x < W; x++) R.px(x, horizon + 8, B.fog);
  // 소품(바위 · 선인장 …) — 위쪽 땅에는 작게 아래에는 드문드문
  const props = [];
  for (let k = 0; k < 18; k++) {
    const name = SCENE_PROPS[Math.floor(rnd() * SCENE_PROPS.length)];
    const x = Math.floor(rnd() * W);
    const y = horizon + 14 + Math.floor(rnd() * (H - horizon - 20));
    props.push({ name, x, y });
  }
  props.sort((a, b) => a.y - b.y);
  for (const p of props) {
    const sh = SHEETS[p.name];
    if (!sh) continue;
    const pr = outline(frameRaster(sh.frames[0], sh.pal), OUT);
    R.ell(p.x + (pr.w >> 1), p.y + pr.h - 1, pr.w * 0.45, 1.3, '#B98A5C');
    for (let j = 0; j < pr.h; j++) for (let i = 0; i < pr.w; i++) { const c = pr.a[j * pr.w + i]; if (c) R.px(p.x + i, p.y + j, c); }
  }
  return R;
}
