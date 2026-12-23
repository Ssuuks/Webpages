/* 마을 소품 도트(단계 1.6) — DOM 없는 래스터(색은 '#rrggbb'만). 세계 1단위 = 1픽셀 — 아틀라스의 AI 그림(townart.js)과 픽셀 크기가 맞는다.
   빛은 왼쪽 위에서: 윗면 · 왼쪽 면이 밝고 오른쪽 면이 어둡다. 외곽선은 굽는 쪽(옛 마을 지도, 지금은 보관)이 OUT으로 한 번 두른다.
   집 · 천막 · 장작 · 수레 · 빨랫줄 · 우물 · 게시판 · 허수아비 · 표적 · 벤치 · 통 · 화분 · 자루 · 작업대 · 목책 · 돌벽 · 강철벽 ·
   망루 · 탐조등 · 부서진 차 · 철조망 · 대전차 장애물 · 타이어 · 모닥불 자리 · 깃대 · 건초 · 표지판. 이름은 PROPS의 열쇠. */
import { Raster, outline } from './raster.js';

export const OUT = '#241A2C';

/* ---------- 도구 ---------- */
/* 볼록 · 오목 다각형 채우기(짝-홀 규칙, 픽셀 가운데 기준) */
function poly(R, pts, c) {
  let y0 = Infinity, y1 = -Infinity;
  for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
    const yc = y + 0.5;
    const xs = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) xs.push(a[0] + ((yc - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
    }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.ceil(xs[k] - 0.5); x <= Math.floor(xs[k + 1] - 0.5); x++) R.px(x, y, c);
  }
}
/* 이미 칠한 곳에만(음영) */
const shade = (R, x, y, w, h, c) => R.rect(x, y, w, h, c, true);
/* 작은 결정적 난수 */
function rng(seed) { let a = seed >>> 0; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }

/* ---------- 색 ---------- */
const WOOD = { hi: '#B58556', mid: '#8E6440', lo: '#6A4630', dk: '#4A3024' };
const WOOD2 = { hi: '#9C8A6A', mid: '#7C6A50', lo: '#5E4E3A', dk: '#40342A' };   // 바랜 나무
const STONE = { hi: '#B6B0A8', mid: '#948E88', lo: '#726C6A', dk: '#54504E' };
const SLATE = { hi: '#6E7A92', mid: '#56607A', lo: '#424A60', dk: '#30364A' };
const THATCH = { hi: '#C8A860', mid: '#A88848', lo: '#866A36', dk: '#5E4A26' };
const CANVAS = { hi: '#E2D4AE', mid: '#C4B28A', lo: '#9E8C68', dk: '#74664C' };
const OLIVE = { hi: '#8C9460', mid: '#6E7648', lo: '#545A36', dk: '#3C4028' };
const METAL = { hi: '#8E98A6', mid: '#6A7482', lo: '#4E5664', dk: '#363C48' };
const RUST = { hi: '#B0704A', mid: '#8A5236', lo: '#663A28', dk: '#46281E' };
const WIN = '#FFD88A', WIN2 = '#E8A850';
const LEAF = { hi: '#7FA05A', mid: '#5E8044', lo: '#466234' };

/* ---------- 집(세 면: 앞 박공 · 오른쪽 벽 · 지붕 옆면) ---------- */
/* fw 앞 너비 · sw 옆 깊이(위로 sw/2) · wh 벽 높이 · rh 박공 높이 · W 벽 재질 · F 지붕 재질 · o: { plank, stone, chimney, door, win, lamp, sign } */
function house(fw, sw, wh, rh, W, F, o = {}) {
  const lift = Math.round(sw / 2);
  const w = fw + sw + 3, h = wh + rh + lift + 4 + (o.chimney ? 4 : 0);
  const R = new Raster(w, h);
  const bx = 1, by = h - 1;   // 앞 왼쪽 아래
  const top = by - wh + 1;     // 벽 위
  // 오른쪽 벽(어둡게)
  poly(R, [[bx + fw, top], [bx + fw + sw, top - lift], [bx + fw + sw, by - lift + 1], [bx + fw, by + 1]], W.lo);
  // 앞벽
  R.rect(bx, top, fw, wh, W.mid);
  // 재질 무늬
  if (o.stone) {
    const r = rng(fw * 7 + wh);
    for (let y = top + 1; y < by; y += 3) {
      const off = ((y - top) / 3) % 2 ? 2 : 0;
      for (let x = bx + off; x < bx + fw; x += 5) { R.px(x, y + 2, W.dk); R.rect(x + 1, y, 3, 1, r() < 0.4 ? W.hi : W.mid); }
      R.rect(bx, y + 2, fw, 1, W.lo);
    }
    for (let y = top + 1; y < by - lift; y += 3) for (let x = bx + fw + 1; x < bx + fw + sw; x += 4) R.px(x, y + Math.round((bx + fw - x) / 2) + 2, W.dk);
  } else {
    for (let x = bx + 2; x < bx + fw; x += 3) R.rect(x, top, 1, wh, W.lo);
    R.rect(bx, top, 1, wh, W.hi);
    for (let x = bx + fw + 2; x < bx + fw + sw; x += 3) R.line(x, top - Math.round((x - bx - fw) / 2) + 1, x, by - Math.round((x - bx - fw) / 2), W.dk);
  }
  R.rect(bx, by, fw, 1, W.dk);
  // 지붕 옆면(평행사변형) — 앞 박공 꼭대기에서 오른쪽 뒤로
  const ax = bx + Math.floor(fw / 2), ay = top - rh;
  const eave = top + 1;
  poly(R, [[ax, ay], [ax + sw, ay - lift], [bx + fw + 2 + sw, eave - lift], [bx + fw + 2, eave]], F.mid);
  // 지붕 줄(기와 · 이엉)
  for (let k = 2; k < rh + 3; k += 2) {
    const t = k / (rh + 2);
    const x0 = ax + (bx + fw + 2 - ax) * t, y0 = ay + (eave - ay) * t;
    R.line(Math.round(x0), Math.round(y0), Math.round(x0 + sw), Math.round(y0 - lift), F.lo, true);
  }
  R.line(ax, ay, ax + sw, ay - lift, F.hi);   // 용마루
  R.line(ax + 1, ay + 1, bx + fw + 2, eave, F.dk);
  // 앞 박공(삼각) + 처마
  poly(R, [[ax + 0.5, ay], [bx - 1, eave + 0.5], [bx + fw + 2, eave + 0.5]], F.lo);
  poly(R, [[ax + 0.5, ay + 2], [bx + 2, top + 0.5], [bx + fw - 1, top + 0.5]], o.stone ? W.hi : W.mid);
  if (!o.stone) for (let x = bx + 3; x < bx + fw - 2; x += 3) R.line(x, top, x, Math.round(ay + 2 + Math.abs(x - ax) * (rh / (fw / 2))), W.lo, true);
  R.line(ax, ay, bx - 1, eave, F.hi);
  // 박공 창(동그란 · 네모)
  if (rh >= 7) { R.rect(ax - 1, top - Math.round(rh / 2), 3, 2, o.lit === false ? '#3A3040' : WIN2); }
  // 문
  if (o.door !== false) {
    const dw = Math.max(4, Math.round(fw / 4)), dh = Math.min(wh - 2, Math.round(wh * 0.7));
    const dx = bx + Math.round(fw * 0.5 - dw / 2) + (o.doorX || 0);
    R.rect(dx - 1, by - dh, dw + 2, dh + 1, WOOD.dk);
    R.rect(dx, by - dh + 1, dw, dh, W === WOOD || W === WOOD2 ? '#5A3A26' : WOOD.lo);
    R.rect(dx + 1, by - dh + 1, 1, dh - 1, WOOD.mid);
    R.px(dx + dw - 2, by - Math.round(dh / 2), '#E8C060');
  }
  // 창(앞 · 옆)
  if (o.win !== false) {
    const wy = top + Math.max(2, Math.round(wh * 0.25));
    if (fw >= 18) {
      for (const wx of [bx + 2, bx + fw - 6]) { R.rect(wx - 1, wy - 1, 6, 6, WOOD.dk); R.rect(wx, wy, 4, 4, WIN); R.rect(wx, wy + 2, 4, 1, WIN2); R.rect(wx + 2, wy, 1, 4, WOOD.dk); }
    }
    const sx = bx + fw + Math.round(sw / 2) - 2, sy = wy - Math.round(sw / 4);
    R.rect(sx - 1, sy - 1, 5, 6, WOOD.dk); R.rect(sx, sy, 3, 4, WIN); R.rect(sx, sy + 2, 3, 1, WIN2);
  }
  // 굴뚝
  if (o.chimney) {
    const cx = ax + Math.round(sw * 0.6), cy = ay - Math.round(lift * 0.6) - 1;
    R.rect(cx, cy - 4, 4, 7, STONE.mid); R.rect(cx + 3, cy - 4, 1, 7, STONE.lo); R.rect(cx - 1, cy - 5, 6, 2, STONE.dk); R.rect(cx, cy - 5, 4, 1, STONE.hi);
  }
  // 등(문 옆)
  if (o.lamp) { const lx = bx + 1, ly = by - Math.round(wh * 0.75); R.rect(lx, ly, 2, 3, '#FFE08A'); R.px(lx, ly - 1, METAL.dk); R.px(lx + 1, ly - 1, METAL.dk); }
  // 간판
  if (o.sign) { const sx = bx - 1, sy = top + 1; R.rect(sx, sy, 5, 4, WOOD.hi); R.rect(sx, sy + 3, 5, 1, WOOD.lo); R.px(sx + 2, sy + 1, o.sign); R.px(sx + 2, sy + 2, o.sign); }
  return R;
}

/* ---------- 천막 ---------- */
function tent(len, C = CANVAS, stripe = null) {
  const fw = 16, lift = Math.round(len / 2);
  const w = fw + len + 4, h = 16 + lift + 3;
  const R = new Raster(w, h);
  const by = h - 1, ax = 1 + fw / 2, ay = by - 14;
  // 옆 지붕(오른쪽 뒤로)
  poly(R, [[ax, ay], [ax + len, ay - lift], [fw + 1 + len, by - lift + 0.5], [fw + 1, by + 0.5]], C.lo);
  for (let k = 3; k < 14; k += 3) {
    const t = k / 14;
    const x0 = ax + (fw + 1 - ax) * t, y0 = ay + (by - ay) * t;
    R.line(Math.round(x0), Math.round(y0), Math.round(x0 + len), Math.round(y0 - lift), C.dk, true);
  }
  if (stripe) for (let k = 0; k < len; k += 6) poly(R, [[ax + k, ay - k / 2], [ax + k + 3, ay - (k + 3) / 2], [fw + 4 + k, by - (k + 3) / 2], [fw + 1 + k, by - k / 2]], stripe);
  R.line(ax, ay, ax + len, ay - lift, C.hi);
  // 앞 삼각
  poly(R, [[ax + 0.5, ay], [0.5, by + 0.5], [fw + 1.5, by + 0.5]], C.mid);
  R.line(ax, ay, 1, by, C.hi);
  // 입구(어둡게 · 젖힌 자락)
  poly(R, [[ax + 0.5, ay + 5], [ax - 3, by + 0.5], [ax + 4, by + 0.5]], '#3A2C30');
  R.line(ax, ay + 5, ax - 3, by, C.hi);
  R.line(ax + 1, ay + 5, ax + 4, by, C.lo);
  // 장대 · 줄
  R.rect(ax, ay - 3, 1, 3, WOOD.dk);
  R.line(ax, ay - 1, ax - 6, by - 2, '#5A4A3A');
  return R;
}
/* 큰 지휘 천막(본부 1단계 옆 · 텃밭 창고) */
const tentBig = () => tent(22, OLIVE, null);

/* ---------- 작은 소품 ---------- */
function woodpile() {
  const R = new Raster(20, 12);
  R.rect(1, 9, 18, 2, WOOD.dk);
  const rows = [[2, 8, 6], [5, 5, 5], [8, 2, 3]];
  for (const [x0, y, n] of rows) for (let i = 0; i < n; i++) {
    const x = x0 + i * 3 - (n - rows[0][2] ? 0 : 0);
    R.ell(x + 1, y + 1, 1.6, 1.6, WOOD.lo); R.px(x + 1, y + 1, WOOD.hi); R.px(x, y, '#C89A68');
  }
  R.rect(15, 4, 3, 7, WOOD.mid); R.rect(15, 4, 1, 7, WOOD.hi);   // 세운 통나무
  return R;
}
function cart(load = 'crate') {
  const R = new Raster(28, 18);
  // 바닥 · 옆판
  R.rect(3, 7, 20, 6, WOOD.mid); R.rect(3, 7, 20, 1, WOOD.hi); R.rect(3, 12, 20, 1, WOOD.dk);
  for (let x = 7; x < 23; x += 5) R.rect(x, 8, 1, 4, WOOD.lo);
  R.line(23, 9, 27, 7, WOOD.dk);   // 손잡이
  R.line(23, 10, 27, 8, WOOD.lo);
  // 짐
  if (load === 'crate') { R.rect(5, 2, 7, 5, '#B07A44'); R.rect(5, 2, 7, 1, '#D8A468'); R.line(5, 2, 11, 6, '#8E5E3A'); R.rect(12, 3, 6, 4, '#9A6A3A'); R.rect(12, 3, 6, 1, '#C08850'); }
  else if (load === 'sack') { R.ell(8, 5, 4, 3, CANVAS.mid); R.ell(14, 5, 4, 3, CANVAS.lo); R.px(7, 3, CANVAS.hi); R.px(13, 3, CANVAS.mid); }
  else if (load === 'wood') { for (let i = 0; i < 5; i++) { R.rect(4, 3 + i % 2, 15, 2, i % 2 ? WOOD.lo : WOOD.mid); R.px(4, 3 + i % 2, '#C89A68'); } }
  // 바퀴
  for (const wx of [7, 18]) { R.ell(wx, 13, 3.6, 3.6, WOOD.dk); R.ell(wx, 13, 2.4, 2.4, WOOD.mid); R.px(wx, 13, WOOD.dk); R.px(wx - 1, 11, WOOD.hi); }
  return R;
}
function laundry(frame = 0) {
  const R = new Raster(40, 24);
  R.rect(1, 4, 2, 20, WOOD.lo); R.rect(1, 4, 1, 20, WOOD.hi);
  R.rect(37, 2, 2, 22, WOOD.lo); R.rect(37, 2, 1, 22, WOOD.hi);
  const sag = (x) => 5 + Math.round(Math.sin(((x - 2) / 36) * Math.PI) * 3) - Math.round((x - 2) / 18);
  for (let x = 2; x <= 37; x++) R.px(x, sag(x), '#D8D0C0');
  const cloth = [[6, '#D86A6A', 7, 8, '#A84A4A'], [15, '#E8E0D0', 6, 10, '#B8B0A0'], [23, '#6A8ED8', 7, 7, '#4A6AA8'], [31, '#E8C060', 4, 6, '#B89040']];
  for (const [x, c, w, hh, cd] of cloth) {
    const y = sag(x + Math.floor(w / 2)) + 1;
    const sw = frame ? 1 : 0;
    poly(R, [[x, y], [x + w, y], [x + w + sw, y + hh], [x + sw, y + hh]], c);
    R.rect(x, y, w, 1, '#FFFFFF', true);
    R.line(x + sw, y + hh - 1, x + w + sw, y + hh - 1, cd, true);
    R.rect(x + w - 1 + sw, y + 1, 1, hh - 1, cd, true);
  }
  return R;
}
function well(roof = true) {
  const R = new Raster(24, 28);
  // 돌 원통
  R.ell(12, 18, 10, 4, STONE.lo); R.rect(2, 18, 21, 7, STONE.mid); R.ell(12, 25, 10, 3, STONE.mid);
  for (let x = 3; x < 22; x += 4) R.rect(x, 19, 1, 6, STONE.lo, true);
  R.rect(2, 21, 21, 1, STONE.lo, true);
  R.ell(12, 18, 10, 3.6, STONE.hi); R.ell(12, 18, 8, 2.6, '#2A3040'); R.ell(11, 18, 5, 1.4, '#3E5A7A');
  if (roof) {
    R.rect(3, 5, 2, 14, WOOD.lo); R.rect(19, 5, 2, 14, WOOD.lo); R.rect(3, 5, 1, 14, WOOD.hi);
    poly(R, [[12, 0], [0, 7], [24, 7]], WOOD.mid); R.line(12, 0, 0, 7, WOOD.hi); R.rect(0, 7, 24, 1, WOOD.dk);
    for (let x = 3; x < 22; x += 3) R.line(x, 7, 12, 1, WOOD.lo, true);
    R.rect(5, 10, 14, 1, WOOD.dk); R.rect(11, 11, 1, 4, '#C8B898'); R.rect(10, 14, 3, 3, WOOD.lo);
  }
  return R;
}
function board() {
  const R = new Raster(22, 24);
  R.rect(3, 8, 2, 16, WOOD.lo); R.rect(17, 8, 2, 16, WOOD.lo);
  R.rect(1, 6, 20, 12, WOOD.dk); R.rect(2, 7, 18, 10, WOOD.mid);
  for (let y = 9; y < 17; y += 3) R.rect(2, y, 18, 1, WOOD.lo);
  const notes = [[3, 8, '#F0E8D8', 5, 6], [9, 9, '#F4D88A', 4, 5], [14, 8, '#F0E8D8', 5, 7], [10, 13, '#E89A8A', 3, 3]];
  for (const [x, y, c, w, h] of notes) { R.rect(x, y, w, h, c); R.rect(x + 1, y + 2, w - 2, 1, '#9A8A7A'); R.px(x + Math.floor(w / 2), y, '#C83A3A'); }
  poly(R, [[11, 0], [-0.5, 6.5], [22.5, 6.5]], RUST.mid); R.line(11, 0, 0, 6, RUST.hi); R.rect(0, 6, 22, 1, RUST.dk);
  return R;
}
function dummy(frame = 0) {
  const R = new Raster(14, 24);
  const lean = frame ? 2 : 0;
  R.rect(6, 12, 2, 12, WOOD.lo); R.rect(2, 22, 10, 2, WOOD.dk);
  R.line(2 + lean, 10, 12 + lean, 10, WOOD.mid);
  R.ell(7 + lean, 13, 4, 5, THATCH.mid); R.rect(4 + lean, 12, 7, 1, THATCH.lo); R.px(5 + lean, 11, THATCH.hi); R.px(6 + lean, 10, THATCH.hi);
  R.ell(7 + lean, 5, 3.2, 3.4, CANVAS.mid); R.px(6 + lean, 4, CANVAS.hi); R.px(8 + lean, 5, '#3A2C30'); R.px(6 + lean, 5, '#3A2C30');
  R.rect(5 + lean, 13, 5, 1, '#C83A3A');   // 과녁 띠
  return R;
}
function target() {
  const R = new Raster(16, 22);
  R.line(4, 21, 7, 8, WOOD.lo); R.line(12, 21, 9, 8, WOOD.lo); R.line(8, 21, 8, 12, WOOD.dk);
  R.ell(8, 8, 7, 7, '#E8E0D0'); R.ell(8, 8, 5.2, 5.2, '#C83A3A'); R.ell(8, 8, 3.4, 3.4, '#E8E0D0'); R.ell(8, 8, 1.6, 1.6, '#C83A3A');
  R.px(10, 6, '#3A2C30'); R.line(10, 6, 13, 4, WOOD.hi);
  return R;
}
function bench() {
  const R = new Raster(20, 9);
  R.rect(0, 2, 20, 2, WOOD.mid); R.rect(0, 2, 20, 1, WOOD.hi); R.rect(0, 4, 20, 1, WOOD.dk);
  R.rect(2, 5, 2, 4, WOOD.lo); R.rect(16, 5, 2, 4, WOOD.lo);
  return R;
}
function barrel() {
  const R = new Raster(10, 12);
  R.rect(1, 2, 8, 9, WOOD.mid); R.rect(0, 4, 10, 5, WOOD.mid); R.rect(1, 2, 2, 9, WOOD.hi); R.rect(7, 2, 2, 9, WOOD.lo);
  R.rect(0, 3, 10, 1, METAL.lo); R.rect(0, 8, 10, 1, METAL.lo);
  R.ell(5, 2, 4, 1.4, WOOD.lo); R.rect(3, 1, 4, 1, WOOD.dk);
  return R;
}
function pot(c = '#D86A8A') {
  const R = new Raster(9, 10);
  R.rect(2, 6, 5, 4, RUST.mid); R.rect(1, 5, 7, 2, RUST.hi); R.rect(6, 6, 1, 4, RUST.lo);
  R.ell(4, 3, 3.6, 2.6, LEAF.mid); R.px(3, 2, LEAF.hi); R.px(2, 3, c); R.px(5, 1, c); R.px(6, 3, c); R.px(4, 3, '#FFF0B0');
  return R;
}
function sacks() {
  const R = new Raster(16, 10);
  R.ell(4, 6, 4, 3.5, CANVAS.lo); R.ell(11, 6, 4.2, 3.5, CANVAS.mid); R.ell(8, 3, 3.6, 2.8, CANVAS.mid);
  R.px(7, 1, CANVAS.hi); R.px(10, 4, CANVAS.hi); R.px(3, 4, CANVAS.mid); R.rect(8, 1, 1, 1, '#8A6A4A');
  return R;
}
function workbench() {
  const R = new Raster(22, 14);
  R.rect(1, 4, 20, 3, WOOD.mid); R.rect(1, 4, 20, 1, WOOD.hi); R.rect(1, 6, 20, 1, WOOD.dk);
  R.rect(2, 7, 2, 7, WOOD.lo); R.rect(18, 7, 2, 7, WOOD.lo); R.rect(2, 11, 18, 1, WOOD.lo);
  R.rect(4, 2, 6, 2, METAL.mid); R.rect(4, 2, 6, 1, METAL.hi);   // 쇠막대
  R.line(13, 3, 17, 1, WOOD.dk); R.rect(16, 0, 3, 2, METAL.lo);  // 망치
  return R;
}
function hay() {
  const R = new Raster(18, 13);
  R.ell(9, 8, 8.5, 5, THATCH.mid); R.ell(8, 6, 6, 3.5, THATCH.hi);
  for (let x = 2; x < 17; x += 3) R.line(x, 9, x + 1, 12, THATCH.lo, true);
  R.rect(2, 8, 15, 1, THATCH.dk, true);
  return R;
}
function signpost() {
  const R = new Raster(16, 20);
  R.rect(7, 4, 2, 16, WOOD.lo); R.rect(7, 4, 1, 16, WOOD.hi);
  poly(R, [[1, 4], [12, 4], [15, 6.5], [12, 9], [1, 9]], WOOD.mid); R.rect(1, 4, 11, 1, WOOD.hi);
  R.rect(3, 6, 7, 1, '#3A2C30');
  poly(R, [[3, 11], [14, 11], [14, 15], [3, 15], [0, 13]], WOOD2.mid); R.rect(5, 13, 7, 1, '#3A2C30');
  return R;
}
function tires() {
  const R = new Raster(14, 9);
  for (const [x, y] of [[4, 6], [10, 6], [7, 3]]) { R.ell(x, y, 3.6, 2.6, '#2E2A30'); R.ell(x, y, 1.6, 1, '#4A4450'); R.px(x - 2, y - 1, '#5A5460'); }
  return R;
}
function fireRing() {
  const R = new Raster(16, 8);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; R.ell(8 + Math.cos(a) * 6, 4 + Math.sin(a) * 2.6, 1.3, 1.1, i % 3 ? STONE.mid : STONE.lo); }
  R.line(4, 4, 11, 3, WOOD.lo); R.line(5, 2, 11, 5, WOOD.dk); R.ell(8, 4, 2, 1, '#5A2A1E');
  return R;
}
function pole(c = '#3E62A8') {
  const R = new Raster(12, 30);
  R.rect(1, 2, 2, 28, METAL.lo); R.rect(1, 2, 1, 28, METAL.hi); R.rect(0, 0, 4, 2, '#E8C060');
  R.rect(3, 3, 8, 6, c); R.rect(3, 8, 8, 1, SLATE.dk); R.px(6, 5, '#FFD84A'); R.px(7, 5, '#FFD84A'); R.px(6, 6, '#FFD84A');
  return R;
}
function crops(n = 3) {
  const R = new Raster(30, 10 + n * 4);
  for (let r = 0; r < n; r++) {
    const y = 4 + r * 5;
    R.rect(0, y + 2, 30, 2, '#5E4632'); R.rect(0, y + 4, 30, 1, '#4A3626');
    for (let x = 2; x < 29; x += 4) { R.rect(x, y, 2, 3, LEAF.mid); R.px(x, y, LEAF.hi); R.px(x + 1, y + 2, LEAF.lo); if ((x + r) % 3 === 0) R.px(x + 1, y - 1, '#E8A040'); }
  }
  return R;
}

/* ---------- 울타리 · 벽(길이를 따라 이어 붙이는 한 칸) ---------- */
function palisade() {
  const R = new Raster(10, 24);
  for (let i = 0; i < 3; i++) {
    const x = i * 3 + 1, top = 2 + (i % 2) * 2;
    R.rect(x, top + 2, 3, 22 - top - 2, i % 2 ? WOOD.lo : WOOD.mid); R.rect(x, top + 2, 1, 20 - top, WOOD.hi);
    R.px(x + 1, top, WOOD.mid); R.rect(x, top + 1, 3, 1, WOOD.mid);
  }
  R.rect(0, 9, 10, 2, WOOD.dk); R.rect(0, 17, 10, 2, WOOD.dk);
  return R;
}
function stoneWall(steel = false) {
  const R = new Raster(14, 26);
  R.rect(0, 6, 14, 20, STONE.mid);
  for (let y = 8; y < 26; y += 4) { R.rect(0, y, 14, 1, STONE.lo); const o = (y / 4) % 2 ? 3 : 7; R.rect(o, y - 3, 1, 3, STONE.lo); R.rect(o - 3, y - 3, 2, 1, STONE.hi); }
  R.rect(0, 3, 5, 4, STONE.mid); R.rect(9, 3, 5, 4, STONE.mid); R.rect(0, 3, 5, 1, STONE.hi); R.rect(9, 3, 5, 1, STONE.hi);   // 총안
  R.rect(0, 6, 14, 1, STONE.hi);
  if (steel) { R.rect(0, 12, 14, 3, METAL.mid); R.rect(0, 12, 14, 1, METAL.hi); for (let x = 1; x < 14; x += 4) R.px(x, 13, METAL.dk); R.rect(0, 3, 14, 1, METAL.lo); }
  return R;
}
function wallTower(steel = false) {
  const R = new Raster(26, 48);
  R.rect(3, 12, 20, 36, STONE.mid); R.rect(18, 12, 5, 36, STONE.lo); R.rect(3, 12, 2, 36, STONE.hi);
  for (let y = 16; y < 48; y += 5) R.rect(3, y, 20, 1, STONE.lo, true);
  R.rect(1, 6, 24, 7, STONE.mid); R.rect(1, 6, 24, 1, STONE.hi);
  for (let x = 1; x < 25; x += 5) R.rect(x, 2, 3, 5, STONE.mid), R.rect(x, 2, 3, 1, STONE.hi);
  R.rect(11, 20, 4, 6, '#2A2430'); R.rect(12, 21, 2, 4, WIN2);
  if (steel) { R.rect(3, 30, 20, 3, METAL.mid); R.rect(3, 30, 20, 1, METAL.hi); R.rect(9, 0, 8, 3, METAL.dk); R.rect(10, -1, 6, 2, '#FFF0C0'); }
  return R;
}
function woodTower() {
  const R = new Raster(26, 50);
  for (const x of [4, 20]) { R.rect(x, 14, 2, 36, WOOD.lo); R.rect(x, 14, 1, 36, WOOD.hi); }
  R.line(5, 24, 21, 40, WOOD.dk); R.line(21, 24, 5, 40, WOOD.dk); R.rect(4, 32, 18, 1, WOOD.dk);
  R.rect(1, 12, 24, 3, WOOD.mid); R.rect(1, 12, 24, 1, WOOD.hi);
  for (let x = 2; x < 24; x += 3) R.rect(x, 6, 2, 6, WOOD.mid), R.px(x, 6, WOOD.hi);
  poly(R, [[13, 0], [0, 6], [26, 6]], THATCH.mid); R.line(13, 0, 0, 6, THATCH.hi); R.rect(0, 6, 26, 1, THATCH.dk);
  return R;
}
function searchlight() {
  const R = new Raster(14, 22);
  R.rect(6, 10, 2, 12, METAL.lo); R.rect(2, 20, 10, 2, METAL.dk);
  R.ell(7, 7, 5, 4, METAL.mid); R.ell(6, 6, 3, 2, METAL.hi); R.ell(9, 8, 2.4, 2.4, '#FFF4C8'); R.px(9, 8, '#FFFFFF');
  return R;
}
function wreck() {
  const R = new Raster(38, 20);
  poly(R, [[2, 10], [8, 4], [24, 3], [32, 8], [36, 10], [36, 16], [2, 16]], RUST.mid);
  R.rect(2, 10, 34, 2, RUST.hi); R.rect(2, 15, 34, 1, RUST.dk);
  poly(R, [[10, 5], [22, 4.5], [27, 9], [9, 9.5]], '#2E3440'); R.line(15, 5, 13, 9, '#5A6470');   // 깨진 창
  for (const x of [9, 29]) { R.ell(x, 16, 3.4, 3.2, '#2A2628'); R.px(x, 16, '#4A4448'); }
  R.px(18, 12, RUST.dk); R.px(24, 13, RUST.dk); R.rect(31, 11, 4, 2, '#D8C060');   // 녹 · 전조등
  R.rect(26, 2, 3, 2, '#5A5A5A');   // 연기 자국
  return R;
}
function wire() {
  const R = new Raster(26, 9);
  for (const x of [1, 24]) R.rect(x, 1, 1, 8, WOOD.lo);
  for (let x = 1; x < 25; x++) { const y = 4 + Math.round(Math.sin(x * 1.3) * 2.4); R.px(x, y, METAL.hi); if (x % 3 === 0) { R.px(x, y - 1, METAL.mid); R.px(x, y + 1, METAL.mid); } }
  return R;
}
function hedgehog() {
  const R = new Raster(16, 12);
  R.line(1, 11, 14, 1, METAL.lo); R.line(2, 11, 15, 1, METAL.mid);
  R.line(1, 1, 14, 11, METAL.lo); R.line(2, 1, 15, 11, METAL.hi);
  R.line(8, 0, 8, 11, METAL.dk);
  return R;
}
function crater() {
  const R = new Raster(26, 10);
  R.ell(13, 5, 12.5, 4.5, '#4A3E36'); R.ell(13, 5.4, 9.5, 3.2, '#2E2622'); R.ell(11, 4, 5, 1.4, '#3A302A');
  for (const [x, y] of [[2, 3], [23, 6], [6, 8], [19, 1]]) R.px(x, y, '#6A5A4A');
  return R;
}
function deadBush() {
  const R = new Raster(12, 10);
  R.line(6, 9, 6, 3, WOOD.dk); R.line(6, 6, 2, 2, WOOD.dk); R.line(6, 5, 10, 1, WOOD.dk); R.line(4, 4, 3, 0, WOOD.lo); R.line(8, 3, 11, 4, WOOD.lo);
  return R;
}
function bush(c = LEAF) {
  const R = new Raster(16, 11);
  R.ell(8, 7, 7.5, 4, c.lo); R.ell(6, 5, 5, 3.4, c.mid); R.ell(10, 5, 4.4, 3, c.mid); R.ell(6, 4, 2.6, 1.8, c.hi); R.px(11, 4, c.hi);
  return R;
}
function stairs(w = 26, steps = 4, M = STONE) {
  const R = new Raster(w, steps * 3 + 1);
  for (let i = 0; i < steps; i++) { R.rect(0, i * 3, w, 3, i % 2 ? M.mid : M.mid); R.rect(0, i * 3, w, 1, M.hi); R.rect(0, i * 3 + 2, w, 1, M.lo); }
  R.rect(0, 0, 2, steps * 3, M.lo); R.rect(w - 2, 0, 2, steps * 3, M.dk);
  return R;
}

/* 한 장으로 굽는 표: 이름 → () => Raster (외곽선은 OUTLINE에 든 것만) */
export const PROPS = {
  hut: () => house(20, 14, 13, 9, WOOD, THATCH, { chimney: false }),
  hut2: () => house(22, 16, 14, 10, WOOD2, THATCH, { chimney: true, lamp: true }),
  cottage: () => house(24, 16, 15, 11, STONE, SLATE, { stone: true, chimney: true }),
  cottage2: () => house(26, 18, 17, 12, STONE, SLATE, { stone: true, chimney: true, lamp: true }),
  shop: () => house(26, 16, 15, 10, WOOD, RUST, { chimney: false, sign: '#E8C060', lamp: true }),
  tent: () => tent(16, CANVAS),
  tentG: () => tent(18, OLIVE),
  tentS: () => tent(16, CANVAS, '#B85A4A'),
  tentBig,
  woodpile, cart: () => cart('crate'), cartS: () => cart('sack'), cartW: () => cart('wood'),
  laundry0: () => laundry(0), laundry1: () => laundry(1),
  well: () => well(true), board, dummy0: () => dummy(0), dummy1: () => dummy(1), target, bench, barrel, pot: () => pot(), pot2: () => pot('#E8C060'),
  sacks, workbench, hay, signpost, tires, fireRing, pole: () => pole(), crops: () => crops(3), crops4: () => crops(4),
  palisade, wallS: () => stoneWall(false), wallX: () => stoneWall(true), towerS: () => wallTower(false), towerX: () => wallTower(true), towerW: woodTower,
  searchlight, wreck, wire, hedgehog, crater, deadBush, bush: () => bush(), bushD: () => bush({ hi: '#8A8A5A', mid: '#6A6A44', lo: '#4E4E34' }),
  stairsS: () => stairs(30, 4, STONE), stairsW: () => stairs(26, 3, WOOD),
};
/* 외곽선을 두르지 않는 것(땅에 붙은 무늬) */
export const FLAT = new Set(['crater', 'crops', 'crops4', 'fireRing', 'stairsS', 'stairsW']);
export function propRaster(name) {
  const f = PROPS[name];
  if (!f) return null;
  const R = f();
  return FLAT.has(name) ? R : outline(R, OUT);
}


// A58: small placed keepsakes. Existing props are reused where the named object
// matches; the remaining items have deliberately small, distinct code-dot motifs.
// No asset fetch or new atlas page is required.
const DECO_FORMS = {
  desert: ['signpost','cactus','chime','fountain','gem'],
  snow: ['pole','snowman','lantern','laundry0','bottle'],
  city: ['signpost','signal','cone','bench','clock'],
  forest: ['signpost','mushroom','bottle','swing','lantern'],
  lava: ['fireRing','gem','cairn','fountain','gem'],
  park: ['ticket','horse','balloon','wheel','garland'],
  mate: { mungchi:'horn', bori:'pot', nabi:'cushion', fox:'cauldron', penguin:'antenna', cat:'board', sprite:'tea', newt:'drum', puppy:'shelf' },
  rec: { p:'shield', a:'pole', f:'trophy' },
  gold: { statue:'statue', gate:'gate', lamp:'lantern' },
  shop: { bench:'bench', flower:'pot2', fence:'palisade', flag:'garland', lamp:'lantern', well:'well' },
};
const DECO_TINT = { desert:'#D7AC67', snow:'#A7D7EA', city:'#E89B65', forest:'#8CBF80', lava:'#D47B5D', park:'#C3A3DD', mate:'#D8AE86', rec:'#C4B6DA', gold:'#F2CE70', shop:'#E0C38F' };
export function decoRaster(id) {
  const split = typeof id === 'string' ? id.indexOf('_') : -1;
  if (split < 0) return null;
  const group = id.slice(0, split), part = id.slice(split + 1), table = DECO_FORMS[group];
  if (!table) return null;
  const idx = ['base','s1','s2','s3','sp'].indexOf(part);
  const form = Array.isArray(table) ? table[idx] : table[part];
  if (!form) return null;
  if (PROPS[form]) return propRaster(form);
  const R = new Raster(16, 19), a = DECO_TINT[group], d = '#735748', l = '#F8E4BE', m = '#A68B6D', g = '#729B75', b = '#6C9CB5';
  const q = (x,y,w,h,c=a) => R.rect(x,y,w,h,c);
  const e = (x,y,rx,ry,c=a) => R.ell(x,y,rx,ry,c);
  const line = (x,y,X,Y,c=d) => R.line(x,y,X,Y,c);
  const base = () => { q(3,16,10,2,d); q(4,15,8,1,m); };
  switch (form) {
    case 'cactus': q(5,12,6,5,d); q(6,3,4,10,g); q(3,6,3,4,g); q(10,8,3,3,g); q(7,3,1,9,l); break;
    case 'chime': q(3,3,10,2,d); q(4,5,1,7,l); q(7,5,1,9,a); q(10,5,1,6,l); q(5,14,6,2,a); break;
    case 'fountain': e(8,15,7,3,d); e(8,14,6,2,b); q(7,6,2,8,m); e(8,7,4,2,b); q(7,3,2,4,l); break;
    case 'gem': poly(R,[[3,13],[5,5],[10,3],[14,10],[11,16],[5,16]],a); poly(R,[[5,5],[10,3],[9,10],[3,13]],l); base(); break;
    case 'snowman': e(8,13,5,4,l); e(8,7,3.5,3,l); q(5,3,6,2,d); q(6,1,4,3,d); q(7,6,1,1,d); q(9,7,3,1,a); q(4,10,8,1,b); break;
    case 'lantern': q(7,3,2,13,d); q(4,5,8,2,d); q(5,7,6,5,a); q(6,8,3,3,l); q(4,12,8,1,d); base(); break;
    case 'bottle': q(6,3,4,3,d); q(5,6,6,3,b); e(8,12,5,5,a); q(5,9,1,5,l); base(); break;
    case 'signal': q(7,4,2,12,d); q(5,3,6,9,d); q(6,4,4,2,'#D88572'); q(6,7,4,2,l); q(6,10,4,1,g); base(); break;
    case 'cone': poly(R,[[8,3],[13,16],[3,16]],a); q(5,11,6,2,l); base(); break;
    case 'clock': q(7,8,2,8,d); e(8,6,5,5,d); e(8,6,4,4,l); line(8,6,8,3); line(8,6,10,7); base(); break;
    case 'mushroom': q(7,9,3,7,l); e(8,7,6,4,a); q(5,5,2,1,l); q(10,7,1,1,l); base(); break;
    case 'swing': line(3,16,5,3); line(13,16,11,3); q(4,3,8,2,d); q(6,5,1,8,m); q(10,5,1,8,m); q(6,13,5,2,a); break;
    case 'cairn': e(8,15,6,2,d); e(8,11,4.5,3,m); e(8,6,3,2.5,a); q(7,4,2,1,l); break;
    case 'ticket': q(3,4,10,11,a); q(4,5,8,2,l); q(5,9,6,1,d); q(5,12,4,1,d); base(); break;
    case 'horse': q(7,3,2,13,d); q(4,9,7,4,a); q(10,5,3,5,a); q(12,4,1,2,l); q(4,13,2,3,a); q(9,12,2,4,a); base(); break;
    case 'balloon': e(5,5,3,4,a); e(11,6,3,4,l); line(5,9,8,16); line(11,10,8,16); base(); break;
    case 'wheel': e(8,8,7,7,d); e(8,8,6,6,a); e(8,8,4,4,null); line(2,8,14,8); line(8,2,8,14); line(8,9,4,16); line(8,9,12,16); base(); break;
    case 'garland': q(2,4,1,13,d); q(13,4,1,13,d); line(2,5,8,8); line(8,8,13,5); q(4,6,2,3,a); q(7,8,2,3,l); q(10,6,2,3,b); break;
    case 'horn': q(6,9,3,7,d); poly(R,[[4,6],[13,3],[13,12],[4,9]],a); q(12,4,1,7,l); base(); break;
    case 'cushion': e(8,14,7,3,d); e(8,12,6,4,a); q(5,10,5,1,l); break;
    case 'cauldron': e(8,12,6,4,d); e(8,9,5,2,m); q(2,9,2,2,d); q(12,9,2,2,d); q(5,16,6,1,d); break;
    case 'antenna': q(7,5,2,11,d); line(2,6,13,6,m); line(4,3,11,9,m); line(4,9,11,3,m); q(7,4,2,2,a); base(); break;
    case 'tea': q(2,10,12,3,m); q(3,13,2,4,d); q(11,13,2,4,d); q(5,6,4,4,a); q(9,7,2,2,l); q(6,5,2,1,l); break;
    case 'drum': e(8,7,6,3,l); q(2,7,12,8,a); e(8,15,6,2,d); line(3,8,6,14,l); line(9,8,12,14,l); break;
    case 'shelf': q(2,3,12,14,d); q(3,4,10,5,m); q(3,11,10,4,m); q(4,5,3,4,a); q(9,6,3,3,l); q(5,12,5,2,b); break;
    case 'shield': poly(R,[[3,4],[13,4],[12,11],[8,15],[4,11]],a); q(7,5,2,8,l); q(5,8,6,2,l); base(); break;
    case 'trophy': e(8,6,4,5,a); q(2,3,2,5,l); q(12,3,2,5,l); q(7,10,2,6,a); base(); break;
    case 'statue': e(8,5,4,4,a); q(4,8,8,6,a); q(3,9,2,4,l); q(7,2,2,3,l); q(4,14,8,2,d); base(); break;
    case 'gate': q(2,5,3,12,a); q(11,5,3,12,a); q(2,3,12,3,l); q(5,6,6,2,a); break;
    default: return null;
  }
  return outline(R, OUT);
}

/* DR7: shared, bounded pixel-art facility tiles. UI only; no simulation values. */
export const FACILITY_ART_IDS = ['barricade','tower','lamp','bell','magazine','infirmary','mg_tower','mortar'];
export const FACILITY_ART_LABEL = {barricade:'벽',tower:'감시',lamp:'조명',bell:'종',magazine:'탄약',infirmary:'의무',mg_tower:'기관총',mortar:'박격포'};
export function facilityRaster(id, level=1) {
  const lv=Math.max(1,Math.min(3,level|0)), R=new Raster(32,48);
  const m=[WOOD,STONE,METAL][lv-1], dark='#241A2C', gold='#F5CC75', white='#F1E8D6', red='#C65350';
  const copy=(src,x,y)=>{if(!src)return;for(let j=0;j<src.h;j++)for(let i=0;i<src.w;i++){const c=src.a[j*src.w+i];if(c)R.px(x+i,y+j,c);}};
  const base=()=>{R.rect(3,43,26,4,m.lo);R.rect(4,42,24,2,m.hi);};
  const crate=(x,y)=>{R.rect(x,y,9,8,WOOD.mid);R.rect(x,y,9,1,WOOD.hi);R.rect(x,y+7,9,1,WOOD.dk);R.line(x,y,x+8,y+7,WOOD.lo);};
  if(id==='barricade'){
    const tile=lv===1?palisade():stoneWall(lv===3);
    copy(tile,2,47-tile.h);copy(tile,16,47-tile.h);
    if(lv===3){R.rect(2,32,28,3,METAL.hi);R.rect(2,40,28,2,METAL.lo);}
  }else if(id==='tower'){
    const tile=lv===1?woodTower():wallTower(lv===3);copy(tile,3,48-tile.h);if(lv>=2)R.rect(12,8,8,2,gold);
  }else if(id==='lamp'){
    base();R.rect(14,21-lv*3,4,22+lv*3,m.mid);R.rect(14,21-lv*3,1,22+lv*3,m.hi);
    for(let k=0;k<lv;k++){const x=lv===1?16:9+k*7;R.rect(x-4,14-lv*2,8,7,m.lo);R.ell(x,17-lv*2,3,2.5,white);R.px(x,16-lv*2,'#FFFFFF');}
  }else if(id==='bell'){
    base();R.rect(5,15,4,28,m.mid);R.rect(23,15,4,28,m.mid);R.rect(4,13,24,4,m.lo);R.rect(4,13,24,1,m.hi);
    R.ell(16,26,7+lv,8,gold);R.rect(8-lv,32,16+lv*2,3,'#A97535');R.rect(15,35,3,4,gold);
    if(lv>1){R.rect(3,9,26,4,m.hi);R.rect(12,6,8,3,m.mid);}
  }else if(id==='magazine'){
    base();R.rect(4,25-lv*3,24,17+lv*3,m.mid);R.rect(4,25-lv*3,24,3,m.hi);R.rect(6,28-lv*3,20,13+lv*3,m.lo);
    crate(7,34);crate(17,34);if(lv>=2)crate(12,25);if(lv===3)R.rect(4,26,24,2,METAL.hi);
  }else if(id==='infirmary'){
    base();const tile=lv===1?tent(18,CANVAS):house(20,10,14+lv*2,8,m,CANVAS,{door:true});
    copy(tile,Math.floor((32-tile.w)/2),43-tile.h);R.rect(10,26,12,11,white);R.rect(14,27,4,9,red);R.rect(11,30,10,3,red);
  }else if(id==='mg_tower'){
    base();R.rect(6,29,20,13,m.mid);R.rect(6,29,20,2,m.hi);R.rect(10,23,12,8,METAL.lo);R.rect(10,23,12,2,METAL.hi);
    for(let k=0;k<lv;k++){const x=16+4*k-2*(lv-1);R.rect(x-1,10,3,17,METAL.lo);R.rect(x-1,10,1,16,METAL.hi);R.rect(x-2,9,5,3,dark);}
    if(lv>=2){R.rect(4,26,5,11,m.lo);R.rect(23,26,5,11,m.lo);}if(lv===3)R.rect(6,37,20,3,METAL.hi);
  }else if(id==='mortar'){
    base();R.ell(16,38,12,5,m.lo);R.ell(16,37,10,4,m.mid);
    R.line(7,38,15,20,m.hi);R.line(25,38,18,20,m.hi);
    R.rect(12,9-lv,8,25+lv,METAL.lo);R.rect(12,9-lv,2,25+lv,METAL.hi);R.ell(16,9-lv,5,2,METAL.hi);R.ell(16,9-lv,3,1,dark);
    if(lv>=2)R.rect(10,20,12,3,m.hi);if(lv===3){crate(2,35);crate(22,35);}
  }else return null;
  return outline(R, OUT);
}
