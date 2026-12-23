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
/* 작은 결정적 난수 */
function rng(seed) { let a = seed >>> 0; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }

/* ---------- 색 ---------- */
const WOOD = { hi: '#B58556', mid: '#8E6440', lo: '#6A4630', dk: '#4A3024' };
const WOOD2 = { hi: '#9C8A6A', mid: '#7C6A50', lo: '#5E4E3A', dk: '#40342A' };   // 바랜 나무
const STONE = { hi: '#B6B0A8', mid: '#948E88', lo: '#726C6A', dk: '#54504E' };
const THATCH = { hi: '#C8A860', mid: '#A88848', lo: '#866A36', dk: '#5E4A26' };
const CANVAS = { hi: '#E2D4AE', mid: '#C4B28A', lo: '#9E8C68', dk: '#74664C' };
const METAL = { hi: '#8E98A6', mid: '#6A7482', lo: '#4E5664', dk: '#363C48' };
const WIN = '#FFD88A', WIN2 = '#E8A850';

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

/* ---------- 작은 소품 ---------- */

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


/* DR7: shared, bounded pixel-art facility tiles. UI only; no simulation values. */
export const FACILITY_ART_IDS = ['barricade','tower','lamp','bell','magazine','infirmary','mg_tower','mortar'];
/** 방어시설의 레벨별 도트 그림을 만든다. */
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
