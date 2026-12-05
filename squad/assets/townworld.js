/* 마을 장면(단계 1.5) — 카드 칸 대신 둘러보는 마을. 그림은 assets/town/atlas.webp(다른 AI가 그린 시트를 tools/townart.py가 오린 것),
   땅 · 하늘 · 광장은 코드로 굽는다. 판 규칙 · 저장은 건드리지 않고 화면(townview.js)이 넘겨 준 값으로 그리기만 한다.
     - 건물 일곱은 자리가 정해져 있고, 마을 단계(천막 → 나무 → 돌 → 강철)마다 모습(LOOKS)이 바뀐다.
     - 장식(DECOR)은 마을이 자라면 하나씩 선다(from = 단계 번호 0~3).
     - 주민 도트는 주민 수만큼(최대 MAX_NPC) 광장 · 건물 앞을 오간다. 누르면 한 마디.
     - 때(낮 · 노을 · 밤 · 새벽)는 출격 날짜(town.js dayPhase)로 — 노을 · 밤엔 가로등 · 창이 켜진다.
   위 표(WORLD · SPOTS · LOOKS · DECOR)는 DOM 없이 읽힌다(시험이 이름을 맞춘다). 그리는 일은 createTownWorld만 한다. */
import { SPRITES, ATLAS_SRC } from './townart.js';

export const WORLD_W = 400;
export const WORLD_H = 660;
export const TIER_ORDER = ['tent', 'wood', 'stone', 'steel'];
export const PLAZA = { x: 200, y: 350, rx: 92, ry: 50 };
export const HORIZON = 112;
export const MAX_NPC = 12;

/* 건물 자리(그림 아래 가운데 = 땅에 닿는 곳) */
export const SPOTS = {
  hq: { x: 200, y: 226 },
  radio: { x: 358, y: 200 },
  camp: { x: 72, y: 322 },
  forge: { x: 328, y: 364 },
  lodge: { x: 80, y: 474 },
  armory: { x: 322, y: 494 },
  depot: { x: 200, y: 580 },
};
/* 건물의 모습: [그림, dx, dy, 배율, 뒤집기] — 첫째가 몸채(누르는 자리 · 이름표가 여기에 붙는다). 단계 번호 0~3 */
const P = (s, dx = 0, dy = 0, k = 1, flip = 0) => [s, dx, dy, k, flip];
export const LOOKS = {
  hq: [[P('hq0', 0, 0, 1.1)], [P('hq1', 0, 0, 0.95)], [P('hq2', 0, 0, 0.85)], [P('hq3', 0, 0, 0.86)]],
  radio: [[P('radio0', 0, 0, 1.15)], [P('radio1', 0, 0, 0.95)], [P('radio2', 0, 0, 0.95)], [P('radio3', 0, 0, 0.95)]],
  forge: [[P('forge0', 0, 0, 1.15)], [P('forge1', 0, 0, 0.95)], [P('forge2', 0, 0, 0.66)], [P('forge3', 0, 0, 0.6)]],
  armory: [[P('lab0', 0, 0, 0.95)], [P('lab1', 0, 0, 0.85)], [P('lab2', 0, 0, 0.72)], [P('lab3', 0, 0, 0.7)]],
  camp: [
    [P('scaffold', 0, 0, 1.25), P('sandbag', 34, 4, 0.85), P('bench', -34, 2, 0.85)],
    [P('scaffold', -10, 0, 1.3), P('bench', 30, -2, 0.9), P('sandbag', 6, 8, 0.9), P('crate', -42, 6, 0.7)],
    [P('castle', 0, 0, 0.7), P('sandbag', 38, 8, 0.7)],
    [P('castle', 0, 0, 0.84), P('sandbag', 46, 8, 0.75), P('sandbag', -46, 8, 0.75, 1)],
  ],
  depot: [
    [P('stallR', 0, 0, 1.05), P('crates', 44, 6, 0.8)],
    [P('stallR', -14, 0, 1.05), P('stallB', 38, 8, 0.85), P('crates', -54, 6, 0.8)],
    [P('post', 0, 0, 0.8), P('crates', 46, 6, 0.75)],
    [P('post', 0, 0, 0.9), P('crates', 52, 6, 0.8), P('chest', -52, 6, 0.75), P('crate', 60, -6, 0.6)],
  ],
  lodge: [
    [P('house', 0, 0, 0.78)],
    [P('house', 0, 0, 0.84), P('crate', 44, 6, 0.65)],
    [P('house', 0, 0, 0.9), P('bench', 48, 6, 0.6)],
    [P('house', 0, 0, 0.9), P('bench', 50, 6, 0.65), P('lamp', -52, 4, 0.8)],
  ],
};
/* 마을이 자라며 서는 장식(from = 단계 번호부터) */
export const DECOR = [
  { s: 'wheel', x: 56, y: 190, k: 0.7, from: 0 },
  { s: 'treeD', x: 384, y: 300, k: 0.6, from: 0 },
  { s: 'treeD', x: 22, y: 570, k: 0.72, from: 0, flip: 1 },
  { s: 'sandbag', x: 150, y: 640, k: 0.8, from: 0, to: 1 },
  { s: 'sandbag', x: 250, y: 640, k: 0.8, from: 0, to: 1, flip: 1 },
  { s: 'fenceBroken', x: 42, y: 640, k: 1, from: 0, to: 0 },
  { s: 'fenceBroken', x: 358, y: 640, k: 1, from: 0, to: 0, flip: 1 },
  { s: 'fence', x: 42, y: 640, k: 1, from: 1 },
  { s: 'fence', x: 104, y: 640, k: 1, from: 1 },
  { s: 'fence', x: 296, y: 640, k: 1, from: 1 },
  { s: 'fence', x: 358, y: 640, k: 1, from: 1 },
  { s: 'gate', x: 200, y: 646, k: 1, from: 2 },
  { s: 'lamp', x: 124, y: 328, k: 0.9, from: 1, glow: 1 },
  { s: 'lamp2', x: 276, y: 328, k: 0.9, from: 1, glow: 1, flip: 1 },
  { s: 'lamp', x: 136, y: 412, k: 0.9, from: 2, glow: 1 },
  { s: 'lamp2', x: 264, y: 412, k: 0.9, from: 2, glow: 1, flip: 1 },
  { s: 'lamp', x: 150, y: 640, k: 0.95, from: 2, glow: 1 },
  { s: 'lamp2', x: 250, y: 640, k: 0.95, from: 2, glow: 1, flip: 1 },
  { s: 'treeP', x: 26, y: 404, k: 0.8, from: 2 },
  { s: 'treeP', x: 380, y: 430, k: 0.74, from: 2, flip: 1 },
  { s: 'watch', x: 378, y: 612, k: 0.5, from: 2 },
  { s: 'stallB', x: 104, y: 588, k: 0.62, from: 2 },
  { s: 'boothStar', x: 292, y: 598, k: 0.55, from: 3 },
  { s: 'boothSkull', x: 108, y: 404, k: 0.5, from: 3 },
  { s: 'treeP', x: 236, y: 140, k: 0.55, from: 3, flip: 1 },
];
/* 광장 가운데: 모닥불(천막) → 곰 인형 → 왕관 곰 동상(받침) → 분수 위 동상 */
export const CENTER = [{ fire: 1 }, { s: 'bear', k: 0.62 }, { s: 'bearKing', k: 0.82, plinth: 1 }, { s: 'bearKing', k: 0.95, plinth: 1, fountain: 1 }];
/* 주민: [앞, 뒤(없으면 앞)] */
export const FOLK = [['pinkF', 'pinkB'], ['helmF', 'helmB'], ['capF', 'capB'], ['greenF', 'greenB'], ['boyF', ''], ['armorF', 'armorB'], ['pink2F', 'pink2B'], ['boy2F', ''], ['cap2F', 'cap2B'], ['girlF', ''], ['boy3F', ''], ['officerF', '']];
export const npcCount = (pop) => Math.max(2, Math.min(MAX_NPC, 2 + Math.floor((pop | 0) / 70)));
export const LINES = {
  any: ['오늘도 수고했어요!', '지휘관님 오셨다!', '좀비가 줄었대요', '밥은 먹었어요?', '다음 출격도 조심해요'],
  tent: ['천막이라도 따뜻해요', '여기서 다시 시작해요'],
  wood: ['집이 생겼어요!', '나무 냄새가 좋아요'],
  stone: ['돌담이 든든해요', '광장에 동상이 섰어요'],
  steel: ['이제 성이에요!', '밤에도 무섭지 않아요'],
  night: ['쉿, 다들 자요', '별이 많이 보여요'],
};
/* 때마다 색(하늘 위 · 아래, 덮는 색(곱하기), 불빛 세기) */
export const PHASE_LOOK = {
  day: { skyT: '#8EC5E8', skyB: '#DCEFF2', tint: '', glow: 0 },
  dusk: { skyT: '#7B5BA8', skyB: '#FFB27A', tint: '#F2B6A6', glow: 0.7 },
  night: { skyT: '#1C1840', skyB: '#4A3C78', tint: '#7C76B6', glow: 1 },
  dawn: { skyT: '#9AA6DA', skyB: '#FFD6C8', tint: '#D9D2EE', glow: 0.25 },
};

/* 한 단계의 건물 모습 · 몸채 사각형(세계 단위) */
export function lookOf(id, tierIdx) {
  const L = LOOKS[id];
  return L ? L[Math.max(0, Math.min(L.length - 1, tierIdx))] : [];
}
export function boxOf(id, tierIdx) {
  const sp = SPOTS[id];
  const [s, dx, dy, k] = lookOf(id, tierIdx)[0];
  const S = SPRITES[s];
  const w = S[4] * k, h = S[5] * k;
  return { x: sp.x + dx - w / 2, y: sp.y + dy - h, w, h };
}

/* 작은 결정적 난수(그림이 매번 같게) */
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

/* ---------- 땅 굽기(세계 1단위 = 1픽셀 · 단계 × 때마다 한 장) ---------- */
const GROUND = [
  { base: '#7A6648', hi: '#84704F', lo: '#6E5B40', dirt: '#A08A62', dirtD: '#7C6848', flower: '' },          // 천막: 흙먼지
  { base: '#5A6A40', hi: '#637349', lo: '#505F39', dirt: '#957A56', dirtD: '#73603F', flower: '#E0C060' },  // 나무: 풀
  { base: '#566A42', hi: '#60764A', lo: '#4C5F3A', dirt: '#8A8478', dirtD: '#6C665C', flower: '#C890E0' },  // 돌: 풀 · 꽃
  { base: '#52683F', hi: '#5C7448', lo: '#485D38', dirt: '#8E8A80', dirtD: '#6A6660', flower: '#E890C0' },  // 강철
];
export function bakeGround(tierIdx, phase) {
  const W = WORLD_W, H = WORLD_H;
  const G = GROUND[tierIdx];
  const L = PHASE_LOOK[phase] || PHASE_LOOK.day;
  const buf = new Uint8ClampedArray(W * H * 4);
  const put = (x, y, c) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 4; buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; buf[i + 3] = 255; };
  const R = rng(97 + tierIdx * 13);
  // 하늘(4픽셀 띠 + 체크 디더)
  const st = hex(L.skyT), sb = hex(L.skyB);
  for (let y = 0; y < HORIZON + 10; y++) {
    const t = y / (HORIZON + 10);
    const band = Math.floor(t * 8) / 8, nb = Math.min(1, band + 1 / 8);
    for (let x = 0; x < W; x++) {
      const f = (t - band) * 8 > (((x + y) & 1) ? 0.66 : 0.33) ? nb : band;
      put(x, y, [st[0] + (sb[0] - st[0]) * f, st[1] + (sb[1] - st[1]) * f, st[2] + (sb[2] - st[2]) * f]);
    }
  }
  // 무너진 도시(먼 실루엣)
  const far = phase === 'day' ? hex('#8A90B4') : phase === 'night' ? hex('#2A2450') : hex('#6A5A92');
  const near = phase === 'day' ? hex('#6E7698') : phase === 'night' ? hex('#221C44') : hex('#54467A');
  for (const [col, top, step] of [[far, 58, 9], [near, 74, 13]]) {
    let x = -4;
    while (x < W) {
      const bw = 8 + Math.floor(R() * step * 1.6);
      const bh = Math.floor(R() * 34) + (col === far ? 10 : 6);
      const y0 = HORIZON + 2 - bh - (top - 58) * 0.3;
      const broken = R() < 0.5;
      for (let xx = x; xx < x + bw; xx++) {
        const cut = broken ? Math.floor(Math.abs(Math.sin(xx * 1.7)) * 6) : 0;
        for (let yy = Math.floor(y0 + cut); yy < HORIZON + 10; yy++) put(xx, yy, col);
      }
      // 창(빈 구멍)
      if (bw > 10) for (let yy = Math.floor(y0) + 5; yy < HORIZON - 2; yy += 6) for (let xx = x + 2; xx < x + bw - 2; xx += 4) if (R() < 0.35) put(xx, yy, phase === 'night' && R() < 0.3 ? [255, 214, 120] : st);
      x += bw + Math.floor(R() * 4);
    }
  }
  // 땅: 부드러운 얼룩(값 노이즈)을 세 단으로 — 체크 디더로 경계만 섞는다
  const gb = hex(G.base), gh = hex(G.hi), gl = hex(G.lo);
  const edge = (x) => HORIZON + Math.round(Math.sin(x * 0.07) * 3 + Math.sin(x * 0.19) * 2);
  const CELL = 22, gw = Math.ceil(W / CELL) + 2, gh2 = Math.ceil(H / CELL) + 2;
  const grid = Array.from({ length: gw * gh2 }, () => R());
  const noise = (x, y) => {
    const fx = x / CELL, fy = y / CELL, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const a = grid[iy * gw + ix], b = grid[iy * gw + ix + 1], c = grid[(iy + 1) * gw + ix], d = grid[(iy + 1) * gw + ix + 1];
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (y < edge(x)) continue;
      const n = noise(x, y) + ((((x >> 1) + (y >> 1)) & 1) ? 0.035 : -0.035);
      put(x, y, n > 0.66 ? gh : n < 0.3 ? gl : gb);
    }
  }
  for (let x = 0; x < W; x++) { const e = edge(x); put(x, e, gl); put(x, e + 1, gl); }   // 땅 끝선
  // 풀 포기(ʌ) · 자갈 · 꽃
  const tuft = (x, y, c) => { put(x, y, c); put(x - 1, y - 1, c); put(x + 1, y - 1, c); put(x - 1, y - 2, c); put(x + 2, y - 2, c); };
  for (let i = 0; i < 90; i++) {
    const x = 2 + Math.floor(R() * (W - 4)), y = HORIZON + 10 + Math.floor(R() * (H - HORIZON - 12));
    tuft(x, y, R() < 0.5 ? gh : gl);
  }
  for (let i = 0; i < 40; i++) {
    const x = Math.floor(R() * W), y = HORIZON + 10 + Math.floor(R() * (H - HORIZON - 12));
    put(x, y, hex(G.dirtD)); put(x + 1, y, hex(G.dirtD)); put(x, y - 1, hex(G.dirt));
  }
  if (G.flower) {
    const fc = hex(G.flower);
    for (let i = 0; i < 40 + tierIdx * 25; i++) {
      const x = Math.floor(R() * W), y = HORIZON + 8 + Math.floor(R() * (H - HORIZON - 8));
      put(x, y, fc); put(x + 1, y - 1, fc); put(x, y - 2, fc); put(x - 1, y - 1, fc); put(x, y - 1, [255, 240, 200]);
    }
  }
  // 길(광장에서 건물마다 · 성문으로)
  const dc = hex(G.dirt), dd = hex(G.dirtD);
  const stone = tierIdx >= 2;
  const painted = new Uint8Array(W * H);
  const road = (x0, y0, x1, y1, w) => {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
    for (let i = 0; i <= n; i++) {
      const cx = x0 + ((x1 - x0) * i) / n, cy = y0 + ((y1 - y0) * i) / n;
      for (let yy = -w / 2; yy <= w / 2; yy++) for (let xx = -w; xx <= w; xx++) {
        const e = (xx * xx) / (w * w) + (yy * yy * 4) / (w * w);
        if (e > 1) continue;
        const px = Math.round(cx + xx), py = Math.round(cy + yy);
        if (e > 0.72) { if (!painted[py * W + px]) put(px, py, dd); continue; }
        painted[py * W + px] = 1;
        const mortar = stone && ((px + ((py >> 2) & 1) * 4) % 8 === 0 || (py & 3) === 0);
        put(px, py, mortar ? dd : dc);
      }
    }
  };
  for (const id of Object.keys(SPOTS)) {
    const s = SPOTS[id];
    road(PLAZA.x, PLAZA.y, s.x, s.y + 2, stone ? 12 : 9);
  }
  road(PLAZA.x, PLAZA.y, 200, H, stone ? 16 : 11);
  // 광장(천막 · 나무: 다진 흙 · 돌부터: 마름모 돌바닥)
  const pc = stone ? hex(tierIdx === 3 ? '#A49C92' : '#9A9286') : dc;
  const pd = stone ? hex(tierIdx === 3 ? '#7E766E' : '#787064') : dd;
  const pl = stone ? hex('#B8B0A4') : hex(G.dirt);
  for (let y = PLAZA.y - PLAZA.ry - 1; y <= PLAZA.y + PLAZA.ry + 1; y++) {
    for (let x = PLAZA.x - PLAZA.rx - 1; x <= PLAZA.x + PLAZA.rx + 1; x++) {
      const e = ((x - PLAZA.x) / PLAZA.rx) ** 2 + ((y - PLAZA.y) / PLAZA.ry) ** 2;
      if (e > 1) continue;
      if (e > 0.9) { put(x, y, pd); continue; }
      if (!stone) { put(x, y, noise(x * 3, y * 3) > 0.7 ? pd : pc); continue; }
      const u = (x - PLAZA.x) / 12 + (y - PLAZA.y) / 6, v = (x - PLAZA.x) / 12 - (y - PLAZA.y) / 6;
      const fu = u - Math.floor(u), fv = v - Math.floor(v);
      if (fu < 0.09 || fv < 0.09) { put(x, y, pd); continue; }
      const h = (Math.floor(u) * 31 + Math.floor(v) * 17) & 7;
      put(x, y, h === 0 ? pl : h === 1 ? pd : pc);
    }
  }
  return { w: W, h: H, data: buf };
}

/* ---------- 그리기 ---------- */
export function createTownWorld({ host, onOpen, onNpc }) {
  const wrap = document.createElement('div');
  wrap.className = 'tw-wrap';
  const cv = document.createElement('canvas');
  cv.className = 'tw-canvas';
  cv.setAttribute('aria-hidden', 'true');
  const spots = document.createElement('div');
  spots.className = 'tw-spots';
  spots.setAttribute('role', 'group');
  spots.setAttribute('aria-label', '마을 건물');
  wrap.append(cv, spots);
  host.textContent = '';
  host.appendChild(wrap);
  const g = cv.getContext('2d');

  const art = new Image();
  let artOk = false;
  art.decoding = 'async';
  art.onload = () => { artOk = true; dirty = true; place(); draw(performance.now()); };
  art.src = ATLAS_SRC;

  const btns = new Map();
  let st = { tierIdx: 0, phase: 'day', pop: 0, flags: {}, labels: {}, dots: {}, locked: {} };
  let groundKey = '';
  let groundCv = null;
  let scale = 1, dpr = 1;
  let active = false, raf = 0, last = 0, dirty = true, centered = false;
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let folk = [];
  let bubble = null;   // { npc, text, until }
  let fallback = null; // 그림을 못 불러오면 건물 도트(pix/town.js) — townview가 넣어 준다

  function makeButtons(buildings) {
    spots.textContent = '';
    for (const b of buildings) {
      const el = document.createElement('button');
      el.className = 'tw-spot';
      el.dataset.b = b.id;
      el.innerHTML = '<span class="tw-tag"><b class="tw-name"></b><small class="tw-sub"></small><i class="nudge" hidden></i></span>';
      el.querySelector('.tw-name').textContent = b.name;
      el.addEventListener('click', () => onOpen(b));
      spots.appendChild(el);
      btns.set(b.id, el);
    }
  }
  /* 누르는 자리 · 이름표를 지금 단계의 몸채에 맞춘다 */
  function place() {
    for (const [id, el] of btns) {
      const bx = boxOf(id, st.tierIdx);
      const pad = 4;
      el.style.left = ((bx.x - pad) / WORLD_W) * 100 + '%';
      el.style.top = ((bx.y + bx.h * 0.12) / WORLD_H) * 100 + '%';
      el.style.width = ((bx.w + pad * 2) / WORLD_W) * 100 + '%';
      el.style.height = ((bx.h * 0.88 + pad) / WORLD_H) * 100 + '%';
    }
  }
  /* 이름표가 화면 밖으로 나가면 안으로 당긴다(글 길이가 바뀔 때마다 — 보이는 동안만 잴 수 있다) */
  function fitTags() {
    const hr = wrap.getBoundingClientRect();
    if (!hr.width) return;
    for (const el of btns.values()) {
      const tag = el.querySelector('.tw-tag');
      tag.style.setProperty('--dx', '0px');
      const r = tag.getBoundingClientRect();
      const dx = Math.max(0, hr.left + 4 - r.left) - Math.max(0, r.right - (hr.right - 4));
      if (dx) tag.style.setProperty('--dx', Math.round(dx) + 'px');
    }
  }
  function resize() {
    const w = Math.max(1, wrap.clientWidth);
    dpr = Math.min(2, (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1);
    scale = w / WORLD_W;
    const h = Math.round(w * WORLD_H / WORLD_W);
    wrap.style.height = h + 'px';
    const bw = Math.round(w * dpr), bh = Math.round(h * dpr);
    if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; dirty = true; }
  }
  if (typeof ResizeObserver === 'function') new ResizeObserver(() => { resize(); draw(performance.now()); fitTags(); }).observe(host);

  function ground() {
    const key = st.tierIdx + ':' + st.phase;
    if (key === groundKey && groundCv) return groundCv;
    const G = bakeGround(st.tierIdx, st.phase);
    const c = document.createElement('canvas');
    c.width = G.w; c.height = G.h;
    c.getContext('2d').putImageData(new ImageData(G.data, G.w, G.h), 0, 0);
    groundCv = c; groundKey = key;
    return c;
  }

  /* 주민: 광장 안의 점 · 건물 앞을 오간다 */
  const R = rng(4242);
  function plazaPoint() {
    const a = R() * Math.PI * 2, r = Math.sqrt(R()) * 0.86;
    return { x: PLAZA.x + Math.cos(a) * PLAZA.rx * r, y: PLAZA.y + Math.sin(a) * PLAZA.ry * r + 6 };
  }
  function doorPoint() {
    const ids = Object.keys(SPOTS).filter((id) => !(id === 'radio' && st.locked.radio));
    const s = SPOTS[ids[Math.floor(R() * ids.length)]];
    return { x: s.x + (R() - 0.5) * 20, y: s.y + 8 };
  }
  function syncFolk() {
    const n = npcCount(st.pop);
    while (folk.length < n) {
      const p = plazaPoint();
      folk.push({ kind: FOLK[folk.length % FOLK.length], x: p.x, y: p.y, tx: p.x, ty: p.y, wait: R() * 3, flip: R() < 0.5, back: false, step: R() });
    }
    folk.length = n;
  }
  function stepFolk(dt) {
    for (const f of folk) {
      if (f.wait > 0) { f.wait -= dt; continue; }
      const dx = f.tx - f.x, dy = f.ty - f.y;
      const d = Math.hypot(dx, dy);
      if (d < 0.8) {
        f.wait = 1 + R() * 4;
        const p = R() < 0.72 ? plazaPoint() : doorPoint();
        f.tx = p.x; f.ty = p.y;
        continue;
      }
      const v = 11 * dt;
      f.x += (dx / d) * Math.min(v, d);
      f.y += (dy / d) * Math.min(v, d);
      if (Math.abs(dx) > 0.5) f.flip = dx < 0;
      f.back = dy < -Math.abs(dx) * 0.6;
      f.step += dt * 4;
    }
  }

  function sprite(name, x, y, k = 1, flip = 0, alpha = 1) {
    const S = SPRITES[name];
    if (!S || !artOk) return;
    const w = S[4] * k, h = S[5] * k;
    g.globalAlpha = alpha;
    if (flip) {
      g.save(); g.translate(x, 0); g.scale(-1, 1);
      g.drawImage(art, S[0], S[1], S[2], S[3], -w / 2, y - h, w, h);
      g.restore();
    } else g.drawImage(art, S[0], S[1], S[2], S[3], x - w / 2, y - h, w, h);
    g.globalAlpha = 1;
  }
  function fire(x, y, t) {
    g.fillStyle = '#5A3A22'; g.fillRect(x - 7, y - 2, 14, 3);
    const f = Math.sin(t * 9) * 1.5;
    g.fillStyle = '#E8603A'; g.beginPath(); g.moveTo(x - 6, y - 2); g.lineTo(x, y - 15 - f); g.lineTo(x + 6, y - 2); g.fill();
    g.fillStyle = '#FFD84A'; g.beginPath(); g.moveTo(x - 3, y - 2); g.lineTo(x, y - 9 + f); g.lineTo(x + 3, y - 2); g.fill();
  }
  function plinth(x, y, fountain) {
    if (fountain) {
      g.fillStyle = '#6C665C'; g.beginPath(); g.ellipse(x, y, 34, 14, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#4E8EC8'; g.beginPath(); g.ellipse(x, y - 1, 29, 11, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#8CC4F0'; g.beginPath(); g.ellipse(x - 8, y - 3, 10, 3, 0, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = '#7E766E'; g.fillRect(x - 13, y - 12, 26, 12);
    g.fillStyle = '#A49C92'; g.fillRect(x - 13, y - 12, 26, 3);
    g.fillStyle = '#5E5850'; g.fillRect(x - 13, y - 1, 26, 1);
  }

  /* 그릴 것을 아래(y) 순으로 모은다 */
  function drawables(t) {
    const out = [];
    const ti = st.tierIdx;
    for (const dc of DECOR) {
      if (ti < dc.from || (dc.to !== undefined && ti > dc.to)) continue;
      out.push({ y: dc.y, f: () => sprite(dc.s, dc.x, dc.y, dc.k, dc.flip) });
    }
    for (const id of Object.keys(SPOTS)) {
      const sp = SPOTS[id];
      const locked = !!st.locked[id];
      for (const [s, dx, dy, k, flip] of lookOf(id, ti)) {
        out.push({ y: sp.y + dy, f: () => {
          if (!artOk && fallback) { fallback(g, id, sp.x, sp.y); return; }
          sprite(s, sp.x + dx, sp.y + dy, k, flip, locked ? 0.45 : 1);
        } });
      }
    }
    const C = CENTER[ti];
    out.push({ y: PLAZA.y + 2, f: () => {
      if (C.fire) { fire(PLAZA.x, PLAZA.y + 2, t); return; }
      if (C.plinth) plinth(PLAZA.x, PLAZA.y + 2, C.fountain);
      sprite(C.s, PLAZA.x, PLAZA.y + 2 - (C.plinth ? 11 : 0), C.k);
    } });
    for (const f of folk) {
      const bob = !reduce && f.wait <= 0 ? (Math.floor(f.step) % 2) : 0;
      const name = f.back && f.kind[1] ? f.kind[1] : f.kind[0];
      out.push({ y: f.y, f: () => {
        g.fillStyle = 'rgba(20,14,30,0.28)'; g.beginPath(); g.ellipse(f.x, f.y, 5, 1.8, 0, 0, Math.PI * 2); g.fill();
        sprite(name, f.x, f.y - bob, 1, f.flip);
      } });
    }
    out.sort((a, b) => a.y - b.y);
    return out;
  }
  /* 불빛(노을 · 밤): 가로등 머리 · 건물 창 · 모닥불 */
  function glows(t) {
    const L = PHASE_LOOK[st.phase];
    if (!L.glow) return;
    const ti = st.tierIdx;
    g.globalCompositeOperation = 'lighter';
    const glow = (x, y, r, a, col = '255,196,110') => {
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(${col},${a})`);
      gr.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    };
    const flick = reduce ? 1 : 0.92 + Math.sin(t * 7.3) * 0.04 + Math.sin(t * 13.1) * 0.04;
    for (const dc of DECOR) {
      if (!dc.glow || ti < dc.from || (dc.to !== undefined && ti > dc.to)) continue;
      const S = SPRITES[dc.s]; if (!S) continue;
      const w = S[4] * dc.k, h = S[5] * dc.k;
      const lx = dc.x + (dc.flip ? -1 : 1) * (w * 0.1);
      glow(lx, dc.y - h * 0.8, 17, 0.38 * L.glow * flick);
    }
    for (const id of Object.keys(SPOTS)) {
      if (st.locked[id]) continue;
      const bx = boxOf(id, ti);
      glow(bx.x + bx.w / 2, bx.y + bx.h * 0.62, bx.w * 0.42, 0.12 * L.glow);
    }
    if (CENTER[ti].fire) glow(PLAZA.x, PLAZA.y - 4, 42, 0.55 * L.glow * flick, '255,150,70');
    if (ti >= 2 && !st.locked.radio) {
      const bx = boxOf('radio', ti);
      const on = reduce || Math.sin(t * 3) > -0.2;
      if (on) glow(bx.x + bx.w / 2, bx.y + 4, 14, 0.7 * L.glow, ti === 3 ? '255,240,180' : '255,80,70');
    }
    g.globalCompositeOperation = 'source-over';
  }
  function stars(t) {
    if (st.phase !== 'night') return;
    const r = rng(7);
    g.fillStyle = '#FFF6E0';
    for (let i = 0; i < 40; i++) {
      const x = r() * WORLD_W, y = r() * (HORIZON - 40);
      const tw = reduce ? 1 : 0.5 + 0.5 * Math.sin(t * 2 + i);
      g.globalAlpha = 0.4 + 0.6 * tw;
      g.fillRect(x, y, 1, 1);
    }
    g.globalAlpha = 1;
  }
  function drawBubble(t) {
    if (!bubble) return;
    if (t > bubble.until || !folk.includes(bubble.npc)) { bubble = null; return; }
    const f = bubble.npc;
    g.font = '700 9px "Gowun Dodum", system-ui, sans-serif';
    const tw = g.measureText(bubble.text).width;
    const w = tw + 12, h = 16;
    const x = Math.max(4, Math.min(WORLD_W - w - 4, f.x - w / 2)), y = f.y - 44;
    g.fillStyle = '#FFF6E8'; g.strokeStyle = '#2A2244'; g.lineWidth = 1.2;
    g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, 6) : g.rect(x, y, w, h); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(f.x - 3, y + h); g.lineTo(f.x, y + h + 5); g.lineTo(f.x + 3, y + h); g.fill();
    g.fillStyle = '#2A2244'; g.textBaseline = 'middle'; g.fillText(bubble.text, x + 6, y + h / 2 + 0.5);
  }

  function draw(now) {
    if (!cv.width) return;
    const t = now / 1000;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.imageSmoothingEnabled = false;
    g.drawImage(ground(), 0, 0, cv.width, cv.height);
    g.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    for (const d of drawables(t)) d.f();
    const L = PHASE_LOOK[st.phase];
    if (L.tint) {
      g.globalCompositeOperation = 'multiply';
      g.fillStyle = L.tint; g.fillRect(0, 0, WORLD_W, WORLD_H);
      g.globalCompositeOperation = 'source-over';
    }
    stars(t);
    glows(t);
    drawBubble(t);
    dirty = false;
  }
  function loop(now) {
    raf = 0;
    if (!active) return;
    const dt = Math.min(0.1, (now - (last || now)) / 1000);
    if (now - last >= 48 || dirty) {   // 초당 스무 번쯤이면 걷는 도트에 넉넉하다
      last = now;
      if (!reduce) stepFolk(dt);
      draw(now);
    }
    if (!reduce || bubble) raf = requestAnimationFrame(loop);
  }
  /* 처음 보일 때 광장이 가운데 오게(한 번만 — 그 뒤엔 사람이 굴린 자리를 지킨다) */
  function center() {
    if (centered || host.clientHeight <= 0) return;
    centered = true;
    host.scrollTop = Math.max(0, (PLAZA.y - 50) * scale - host.clientHeight / 2);   // 본부 · 광장이 함께 보이게
  }
  function kick() {
    if (active && !raf) { last = 0; raf = requestAnimationFrame(loop); }
  }
  cv.addEventListener('pointerup', (e) => {
    const r = cv.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * WORLD_W, y = ((e.clientY - r.top) / r.height) * WORLD_H;
    let best = null, bd = 14;
    for (const f of folk) { const d = Math.hypot(f.x - x, f.y - 12 - y); if (d < bd) { bd = d; best = f; } }
    if (!best) return;
    const pool = [...LINES.any, ...(LINES[TIER_ORDER[st.tierIdx]] || []), ...(st.phase === 'night' ? LINES.night : [])];
    bubble = { npc: best, text: pool[Math.floor(R() * pool.length)], until: performance.now() / 1000 + 2.6 };
    best.wait = Math.max(best.wait, 2.6);
    if (onNpc) onNpc();
    kick();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { active = false; } else if (wantActive) { active = true; kick(); } });
  let wantActive = false;

  return {
    buttons: btns,
    setButtons: makeButtons,
    setFallback(fn) { fallback = fn; },
    /* s: { tierIdx, phase, pop, locked: { id: true } } */
    update(s) {
      const tierChanged = s.tierIdx !== st.tierIdx;
      st = { ...st, ...s };
      syncFolk();
      if (tierChanged || !centered) place();
      resize();
      dirty = true;
      draw(performance.now());
      center();
      fitTags();
    },
    setActive(on) {
      wantActive = !!on;
      active = wantActive && !document.hidden;
      if (active) { resize(); center(); fitTags(); kick(); }
    },
    get artReady() { return artOk; },
  };
}
