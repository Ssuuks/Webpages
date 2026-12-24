// 영웅 타격 연출용 도트 그림판(표시 전용). 효과의 한 장면 한 장면을 정수 픽셀·고정 색 단계로 한 번 구워 두고,
// 전투 중에는 구워 둔 그림을 우선 쓴다. 확대·투명도로 움직임을 흉내 내지 않고, 장면마다 모양이 실제로 달라진다.
import {mkCanvas} from './atlas.js';
import {FX_CLIPS, FX_RAMPS} from './hero-fx-clips.js';

export const rnd = n => { const v = Math.sin(n * 91.173 + 17.23) * 43758.5453; return v - Math.floor(v); };
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

/* 화소를 실제로 쓸 수 있는 화면인지. 서버나 시험용 빈 캔버스에서는 굽지도 그리지도 않는다 */
function canPaint() {
  if (typeof document === 'undefined') return false;
  try { return mkCanvas(1, 1).getContext('2d').createImageData(1, 1).data?.length === 4; } catch { return false; }
}
const hues = new Map();
/* '#rrggbb'를 색 단계로 펼친다(얻은 것마다 색이 다른 파워업용) */
const hueRamp = c => { if (!hues.has(c)) { const to = (z, k) => '#' + rgb(c).map((a, i) => Math.round(a + (z[i] - a) * k).toString(16).padStart(2, '0')).join(''), D = [18, 10, 20], W = [255, 255, 255]; hues.set(c, [to(D, .82), to(D, .6), to(D, .35), to(D, .12), c, to(W, .35), to(W, .7), '#ffffff', ...FX_RAMPS.fox.slice(8)]); } return hues.get(c); };

/** 색 번호로 칠하는 작은 도트판. 겹치면 더 뜨거운 색이 남는다. */
export class HeatRaster {
  constructor(w, h, ox, oy) { this.w = w; this.h = h; this.ox = ox; this.oy = oy; this.px = new Uint8Array(w * h); }
  put(x, y, c) {
    x = Math.round(x + this.ox); y = Math.round(y + this.oy);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h || c < 1) return;
    const i = y * this.w + x, o = this.px[i]; if (!o || o > 8 && c <= 8 || c > o && c <= 8) this.px[i] = c;
  }
  /* 겹침 규칙 없이 그대로 덮어 칠한다(물건 도트용) */
  set(x, y, c) { x = Math.round(x + this.ox); y = Math.round(y + this.oy); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.px[y * this.w + x] = c; }
  /* 모양 함수로 칠한다: f(x, y) → 색 번호(0 = 비움) */
  shape(rx, ry, f, cx = 0, cy = 0) { for (let y = -Math.ceil(ry); y <= ry; y++) for (let x = -Math.ceil(rx); x <= rx; x++) { const c = f(x, y); if (c) this.set(cx + x, cy + y, c); } }
  /* 꺾이는 번개. 가지가 하나씩 갈라진다 */
  bolt(x0, y0, x1, y1, w, hot, cool, seed, depth = 1) {
    const n = 6, dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy); let px = x0, py = y0;
    for (let k = 1; k <= n; k++) {
      const u = k / n, j = k === n ? 0 : (rnd(seed + k * 7) - .5) * L * .34, x = x0 + dx * u - dy / L * j, y = y0 + dy * u + dx / L * j, m = Math.ceil(Math.hypot(x - px, y - py)) + 1, t = Math.max(.6, w * (1 - u * .7));
      for (let i = 0; i <= m; i++) for (let q = -t; q <= t; q += .5) for (const [a, b] of Math.abs(dx) > Math.abs(dy) ? [[0, q]] : [[q, 0]]) this.put(px + (x - px) * i / m + a, py + (y - py) * i / m + b, Math.round(hot + (cool - hot) * u - 2 * Math.abs(q) / (t + .5)));
      if (depth && (k === 2 || k === 4)) this.bolt(x, y, x + dx * .32 - dy * (rnd(seed + k) - .5) * .9, y + dy * .32 + dx * (rnd(seed + k) - .5) * .9, w * .55, hot - 1, cool, seed + k * 31, depth - 1);
      px = x; py = y;
    }
  }
  /* 끝이 뾰족한 빛살: 각도 a(0 = 위), 안쪽 r0에서 바깥 r1까지, fat 지점에서 가장 굵다 */
  ray(a, r0, r1, w, hot, cool, fat = .3, cx = 0, cy = 0) {
    const sx = Math.sin(a), sy = -Math.cos(a), L = r1 - r0; if (L <= 0) return;
    for (let r = r0; r <= r1; r += .5) {
      const u = (r - r0) / L, half = w * (u < fat ? .35 + .65 * u / fat : Math.pow(1 - (u - fat) / (1 - fat), .8));
      for (let q = -half; q <= half; q += .5) this.put(cx + sx * r - sy * q, cy + sy * r + sx * q, Math.round(hot + (cool - hot) * u - 1.6 * Math.abs(q) / Math.max(.8, half)));
    }
  }
  /* 울퉁불퉁한 덩어리 */
  blob(cx, cy, rx, ry, hot, cool, seed = 0, rough = .18) {
    const m = Math.ceil(Math.max(rx, ry) * (1 + rough)) + 1;
    for (let y = -m; y <= m; y++) for (let x = -m; x <= m; x++) {
      const e = Math.sqrt((x / rx) ** 2 + (y / ry) ** 2); if (e > 1 + rough * 1.2) continue;   // 확실히 바깥이면 각도를 재지 않는다
      const a = Math.atan2(y, x), k = 1 + rough * Math.sin(a * 5 + seed) * .6 + rough * Math.sin(a * 3 - seed * 2.1) * .6, d = e / k; if (d <= 1) this.put(cx + x, cy + y, Math.round(hot + (cool - hot) * d * d));
    }
  }
  /* 끝으로 갈수록 얇아지는 압력 호. torn = 조각마다 굵기가 다르게 찢어진다, gap = 비는 비율 */
  arc(R, thick, a, half, hot, cool, torn = 0, gap = 0, cx = 0, cy = 0, sy = 1) {
    const n = Math.ceil(R * half * 2.4) + 4;
    for (let i = 0; i <= n; i++) {
      const v = i / n * 2 - 1, b = a + v * half, w = torn ? .5 + rnd(Math.floor((v + 1) * half * 4.2) + torn) * .9 : 1, t = thick * Math.pow(1 - v * v, .7) * w;
      if (torn && w < .5 + gap) continue;
      for (let k = torn ? thick * (w - 1) * -.6 : 0; k <= t; k += .5) this.put(cx + Math.sin(b) * (R - k), cy - Math.cos(b) * (R - k) * sy, Math.round(hot + (cool - hot) * Math.max(Math.abs(v), k / Math.max(1, t))));
    }
  }
  /* 먼지 뭉치: 넓은 밝은 면과 아래쪽 그늘 두 단. 가장자리는 울퉁불퉁하게 */
  puff(cx, cy, r, seed = 0, dim = 0) {
    const m = Math.ceil(r * 1.2);
    for (let y = -m; y <= m; y++) for (let x = -m; x <= m; x++) {
      const e = Math.sqrt(x * x + 1.44 * y * y) / r; if (e > 1.22) continue;
      const a = Math.atan2(y, x), d = e / ((1 + .13 * Math.sin(a * 4 + seed) + .08 * Math.sin(a * 7 - seed))); if (d > 1) continue;
      this.put(cx + x, cy + y, clamp(y / r > .38 - .12 * Math.cos(x / r * 4) ? 10 : -y / r > .3 + .18 * Math.cos(x / r * 5 + seed) ? 12 : 11, 9, 12 - dim));
    }
  }
  bit(x, y, s, c, c2 = c) { for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) this.put(x + i, y + j, j === s - 1 && s > 1 ? c2 : c); }
  /* 덩어리째 뜯겨 나가며 사라진다. c = 뜯기는 덩어리의 칸 수 */
  erode(k, seed, c = 4) {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const i = y * this.w + x; if (this.px[i] && rnd(Math.floor((x + (Math.floor(y / c) & 1) * (c >> 1)) / c) * 3.7 + Math.floor(y / c) * 57.3 + seed) < k) this.px[i] = 0;
    }
  }
  cool(n) { for (let i = 0; i < this.px.length; i++) { const c = this.px[i]; if (c > 1 && c < 9) this.px[i] = Math.max(2, c - n); } }
  outline(c = 1) {
    const { w, h, px } = this, src = px.slice();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (src[i]) continue;
      if (x && src[i - 1] || x < w - 1 && src[i + 1] || y && src[i - w] || y < h - 1 && src[i + w]) px[i] = c;
    }
  }
  /* 색을 입혀 캔버스로 굽는다. 빈 둘레는 잘라 내어 휴대폰 메모리를 아낀다 */
  bake(ramp) {
    let x0 = this.w, y0 = this.h, x1 = -1, y1 = -1;
    for (let y = 0, i = 0; y < this.h; y++) for (let x = 0; x < this.w; x++, i++) if (this.px[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
    if (x1 < 0) x0 = y0 = x1 = y1 = 0;
    const w = x1 - x0 + 1, h = y1 - y0 + 1, c = mkCanvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), pal = Uint32Array.from(ramp, c => { const [r, q, b] = rgb(c); return (255 << 24 | b << 16 | q << 8 | r) >>> 0; }), d = new Uint32Array(im.data.buffer);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = this.px[(y + y0) * this.w + x + x0]; if (k) d[y * w + x] = pal[k - 1]; }
    g.putImageData(im, 0, 0);
    return { cv: c, ox: this.ox - x0, oy: this.oy - y0 };
  }
}

/* 정본(모루)의 권투 장갑을 뒤에서 본 도트. o 외곽 · d 그늘 · r 기본 · h 밝은 면 · w 반사 · c/t 손목 붕대 */
const GLOVE = [
  '.....oooooo.....', '...oohhhhrroo...', '..ohhwwhhrrrdo..', '..ohwwhhhrrrdo..', '.ohhwhhhrrrrddo.', '.ohhhhhrrrrrddoo',
  '.ohhhhrrrrrrdorr', '.orhhrrrrrrddorr', '.orrrrrrrrrddord', '..orrrrrrrddoodo', '..odrrrrrddddoo.', '...oddddddddo...', '...occcccctto...', '...orrrrrrddo...', '...occcccctto...', '....oooooooo....',
];
const GLOVE_PAL = { o: '#1b0906', d: '#8a2322', r: '#c93a33', h: '#ee5a45', w: '#ffc9b0', c: '#fbefea', t: '#caa8a0' };

/* 큰 장갑(스킬): 같은 생김새를 화면 픽셀 크기로 새로 깎는다 — 작은 도트를 늘리면 주변 그림과 픽셀 크기가 어긋난다 */
const BIG_PAL = ['#1b0906', '#5c1818', '#8a2322', '#b73334', '#d5402f', '#ee5a45', '#ff9a7c', '#ffe3d2', '#caa8a0', '#fbefea'];
const BIG_HOT = ['#2a0e10', '#b32d2b', '#e7443b', '#fa7a2c', '#ffb03a', '#ffd25a', '#ffe27a', '#fffbe6', '#ffb03a', '#fffbe6'];
function bigGlove(W, H, flip, hot) {
  const c = mkCanvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), pal = (hot ? BIG_HOT : BIG_PAL).map(rgb), on = new Uint8Array(W * H);
  const ball = (x, y, cx, cy, rx, ry) => 1 - Math.hypot((x - cx) / rx, (y - cy) / ry);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = (flip ? W - 1 - i : i) / (W - 1) * 2 - 1, y = j / (H - 1) * 2 - 1; let k = 0;
    const cuff = y > .42 && y < .97 && Math.abs(x + .1) < .46 + .05 * y, body = Math.max(ball(x, y, -.12, -.3, .8, .66), ball(x, y, -.12, .02, .7, .6)), thumb = ball(x, y, .66, .06, .3, .4);
    if (cuff) k = (y > .6 && y < .78 ? (x > .12 ? 3 : 4) : x > .12 ? 9 : 10);
    if (body > 0) { const lit = -(x + .12) * .62 - (y + .22) * .78, dith = (i + j & 1) * .05; const v = lit + dith - .5 * Math.max(0, .3 - ball(x, y, -.2, -.36, .8, .74)); k = v > .34 ? 6 : v > -.1 ? 5 : v > -.42 ? 4 : v > -.72 ? 3 : 2; if (ball(x, y, -.46, -.6, .17, .1) > 0) k = 8; if (ball(x, y, -.12, -.3, .8, .66) < .055 && y > .1) k = 2; if (Math.abs(x - .36 - y * .05) < .035 && y > -.36 && y < .4) k = 2; }
    if (thumb > 0) { const v = -(x - .66) * 1.2 - (y - .06) * 1.1; k = thumb < .16 && x < .62 ? 2 : v > .22 ? 6 : v > -.05 ? 5 : v > -.25 ? 4 : 3; }
    on[j * W + i] = k;
  }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {   // 바깥 두 픽셀은 짙은 외곽
    let k = on[j * W + i]; if (!k) continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]].some(([a, b]) => { const u = i + a, v = j + b; return u < 0 || v < 0 || u >= W || v >= H || !on[v * W + u]; })) k = 1;
    const p = pal[k - 1]; im.data.set([p[0], p[1], p[2], 255], (j * W + i) * 4);
  }
  g.putImageData(im, 0, 0); return { cv: c };
}

/* 전투 화면의 1칸 = 영웅·좀비 도트 3픽셀. 효과도 같은 촘촘함으로 구워야 몸과 한 그림으로 보인다 */
export const DENSITY = 3;
const snap = v => Math.round(v * DENSITY) / DENSITY;
const same = (a, b) => Math.abs(a - b) < 1e-6;
/* 그림 크기(m의 화소 수)는 이 단계로만 굽는다. 이웃끼리 약 15%라 거리에 따라 커지는 느낌은 남고, 구울 장면 수는 정해진다 */
const SIZES = [12, 15, 18, 21, 24, 28, 32, 37, 42, 48, 55, 63, 72, 84, 96, 112, 130, 150];
const size = s => SIZES.reduce((b, v) => Math.abs(v - s) < Math.abs(b - s) ? v : b);
const later = f => setTimeout(f, 0);

/** 도트 장면 그림판. 출격 준비 때 prepare로 미리 굽고, 전투 중에는 구워 둔 것만 꺼내 그린다.
    빠진 장면은 가장 가까운 크기로 대신하고, 그마저 없을 때만 한 프레임에 하나까지 굽는다. maxBytes = 구운 그림의 메모리 상한. */
export function createFxSheets(maxBytes = 24e6) {
  const cache = new Map(), kin = new Map(), able = canPaint();
  let bytes = 0, budget = 1, baked = 0, missed = 0, run = 0, live = false;
  const drop = key => { const e = cache.get(key), f = kin.get(e.kin); cache.delete(key); bytes -= e.bytes; if (f) { f.delete(key); if (!f.size) kin.delete(e.kin); } };
  const store = (key, group, S, img) => {
    const e = { ...img, S, kin: group, bytes: img.cv.width * img.cv.height * 4 };
    cache.set(key, e); bytes += e.bytes; baked++;
    if (group) { if (!kin.has(group)) kin.set(group, new Map()); kin.get(group).set(key, e); }
    while (bytes > maxBytes && cache.size > 1) drop(cache.keys().next().value);
    return e;
  };
  const touch = key => { const e = cache.get(key); if (e) { cache.delete(key); cache.set(key, e); } return e; };
  /* 부른 값 → 실제로 굽는 장면. 방향은 약 34도 단위, 왼쪽은 오른쪽 그림을 뒤집어 쓴다(물건은 clip.turn으로 따로 정한다) */
  function spec(ramp, name, k, S, a, v) {
    const clip = FX_CLIPS[name], flip = !clip.turn && a < -.3, step = clip.turn ?? .6, A = Math.round((flip ? -a : a) / step) * step || 0;
    S = size(S * DENSITY); return { ramp, name, k, S, a: A, v, flip, group: `${ramp}|${name}|${k}`, key: `${ramp}|${name}|${k}|${S}|${A.toFixed(1)}|${v}` };
  }
  function bake(j) {
    const have = touch(j.key); if (have) return have;
    if (j.glove) return store(j.key, j.group, j.S, { cv: paintGlove(j.W, j.H, j.flip, j.hot) });
    const clip = FX_CLIPS[j.name], m = Math.ceil(clip.box * j.S) + 2, r = new HeatRaster(m * 2 + 1, m * 2 + 1, m, m);
    clip.frames[j.k][1](r, j.S, j.a, j.v); return store(j.key, j.group, j.S, r.bake(FX_RAMPS[j.ramp] ?? hueRamp(j.ramp)));
  }
  /* 전투 중에 꺼내기: 있으면 그것, 없으면 같은 장면의 가까운 크기, 그것도 없으면 이번 프레임 몫이 남았을 때만 굽는다 */
  function take(j) {
    const e = touch(j.key); if (e) return e;
    missed++;
    let best = null, d = .45;
    for (const o of kin.get(j.group)?.values() ?? []) { const v = Math.max(Math.abs(Math.log(o.S / j.S)), j.glove ? Math.abs(Math.log(o.cv.height / j.H)) : 0); if (v < d) { d = v; best = o; } }
    if (best) return best;
    if (budget < 1) return null;
    budget--; return bake(j);
  }
  /* 지난 시간(초)의 장면 번호. 끝났으면 -1 */
  function at(name, sec) {
    const { frames, loop } = FX_CLIPS[name]; let ms = sec * 1000; if (ms < 0) return -1;
    if (loop) ms %= frames.reduce((n, f) => n + f[0], 0);
    for (let k = 0; k < frames.length; k++) { ms -= frames[k][0]; if (ms < 0) return k; }
    return -1;
  }
  const seconds = name => FX_CLIPS[name].frames.reduce((n, f) => n + f[0], 0) / 1000;
  function play(g, ramp, name, sec, x, y, S, a = 0, v = 0) {
    const k = at(name, sec); if (k < 0 || !able) return false;
    const j = spec(ramp, name, k, S, a, v), f = take(j); if (!f) return false;
    const W = f.cv.width / DENSITY, H = f.cv.height / DENSITY, X = snap(x), Y = snap(y) - f.oy / DENSITY;
    if (j.flip) { g.save(); g.translate(X, 0); g.scale(-1, 1); g.drawImage(f.cv, -f.ox / DENSITY, Y, W, H); g.restore(); }
    else g.drawImage(f.cv, X - f.ox / DENSITY, Y, W, H);
    return true;
  }
  /* 장갑: 크기는 장면과 같은 단계로만. squash = 맞닿아 눌린 순간, hot = 달아오른 색 */
  function gloveSpec(px, flip, squash, hot) { const n = size(px * DENSITY), W = n, H = Math.max(6, Math.round(n * (1 - squash))); return { glove: true, W, H, S: W, flip, hot, group: `glove|${flip}|${hot}`, key: `glove|${W}|${H}|${flip}|${hot}` }; }
  function glove(g, x, y, px, flip = false, squash = 0, hot = false) {
    if (!able) return;
    const j = gloveSpec(px, flip, squash, hot), f = take(j);
    // 처음 보는 장갑까지 공용 생성 몫을 지킨다. 몫이 없고 대체 장면도 없으면
    // 한 프레임만 정본의 작은 도트로 바로 그려 주먹이 사라지지 않게 한다.
    if (!f) { drawGloveFallback(g, j, x, y); return; }
    const c = f.cv, W = c.width / DENSITY, H = c.height / DENSITY;
    g.drawImage(c, snap(x - W / 2), snap(y - H / 2), W, H);
  }
  /** 실제 연출 코드를 그리지 않고 한 번 돌려 보며 쓸 장면을 모으는 가짜 그림판. plan = 아직 돌려 보지 않은 토막들, jobs = 모인 장면. 통째로 prepare에 넘긴다. */
  function rehearsal() {
    const jobs = new Map();
    return { jobs, plan: [], seconds,
      play(g, ramp, name, sec, x, y, S, a = 0, v = 0) { for (let k = 0; k < FX_CLIPS[name].frames.length; k++) { const j = spec(ramp, name, k, S, a, v); if (jobs.has(j.key)) return true; jobs.set(j.key, j); } return true; },
      glove(g, x, y, px, flip = false, squash = 0, hot = false) { const j = gloveSpec(px, flip, squash, hot); jobs.set(j.key, j); } };
  }
  /* 한 장면 굽는 데 걸릴 시간 어림(ms): 지금까지 잰 화소당 시간으로 셈한다 */
  let area = 1, spent = 0;
  const areaOf = j => j.glove ? j.W * j.H : (FX_CLIPS[j.name].box * j.S * 2) ** 2, cost = j => areaOf(j) * spent / area;
  /** 장면을 미리 굽는다. 다 구우면 끝나는 약속을 돌려준다. 새로 부르면 앞의 남은 일은 그만둔다.
      기본은 6ms씩 끊어 굽는다(출격 준비 화면). quiet거나 전투가 이미 흐르면 쉬는 틈에 들어갈 만한 장면만 구워 전투 프레임을 밀지 않는다. */
  function prepare({ plan, jobs }, quiet = false) {
    if (!able) return Promise.resolve(0);
    if (!quiet) live = false;   // 출격 준비 화면이면 앞 판의 흐름은 끝난 것이다. 전투가 다시 흐르면 frame이 되돌린다
    const mine = quiet ? run : ++run, calm = () => quiet || live; let list = null, n = 0;
    return new Promise(done => {
      const rest = () => calm() && typeof requestIdleCallback === 'function' ? requestIdleCallback(step) : later(() => step(null));
      const step = idle => {
        const from = Date.now(), room = () => !calm() ? 6 - (Date.now() - from) : idle ? idle.timeRemaining() - 3 : 3 - (Date.now() - from);
        while (mine === run) {
          if (plan.length) { if (room() < .01) return void rest(); plan.shift()(); continue; }
          if (!list) { list = [...jobs.values()].filter(j => !touch(j.key)); n = list.length; }
          if (!list.length) break;
          if (room() < (calm() ? cost(list[0]) : .01)) { if (calm()) list.push(list.shift()); return void rest(); }
          const j = list.shift(), t = performance.now(); bake(j); spent += performance.now() - t; area += areaOf(j);
        }
        done(n);
      };
      calm() ? rest() : step(null);
    });
  }
  return { play, glove, seconds, prepare, rehearsal, able,
    /** 새 프레임. 전투 중에 새로 구울 수 있는 몫을 하나로 되돌린다. moving = 전투가 흐르는 중(남은 준비도 쉬는 틈으로 미룬다). */
    frame(moving = false) { budget = 1; live = moving; },
    /** 시험·측정용: 구운 수, 전투 중 빠진 수, 메모리. */
    stats: () => ({ size: cache.size, bytes, baked, missed }), clear() { cache.clear(); kin.clear(); bytes = 0; run++; } };
}
const HOT_GLOVE_PAL = { ...GLOVE_PAL, d: '#e7443b', r: '#fa7a2c', h: '#ffe27a', w: '#fffbe6', c: '#fffbe6', t: '#ffb03a' };
/* 생성 몫이 소진된 순간에도 모루 장갑이 보이도록 작은 정본 도트를 직접 그린다. */
function drawGloveFallback(g, j, x, y) {
  const ox = snap(x - j.W / DENSITY / 2), oy = snap(y - j.H / DENSITY / 2), pal = j.hot ? HOT_GLOVE_PAL : GLOVE_PAL;
  g.save();
  for (let row = 0; row < 16; row++) {
    const top = Math.round(row * j.H / 16), bottom = Math.round((row + 1) * j.H / 16);
    if (bottom === top) continue;
    for (let col = 0; col < 16;) {
      const ch = GLOVE[row][j.flip ? 15 - col : col]; let end = col + 1;
      while (end < 16 && GLOVE[row][j.flip ? 15 - end : end] === ch) end++;
      const left = Math.round(col * j.W / 16), right = Math.round(end * j.W / 16); col = end;
      if (ch === '.' || right === left) continue;
      g.fillStyle = pal[ch]; g.fillRect(ox + left / DENSITY, oy + top / DENSITY, (right - left) / DENSITY, (bottom - top) / DENSITY);
    }
  }
  g.restore();
}
function paintGlove(W, H, flip, hot) {
  if (W >= 30) return bigGlove(W, H, flip, hot).cv;
  const cv = mkCanvas(W, H), q = cv.getContext('2d');
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const ch = GLOVE[Math.min(15, Math.floor((j + .5) * 16 / H))][Math.min(15, Math.floor((flip ? W - 1 - i + .5 : i + .5) * 16 / W))];
    if (ch === '.') continue; q.fillStyle = (hot ? HOT_GLOVE_PAL : GLOVE_PAL)[ch]; q.fillRect(i, j, 1, 1);
  }
  return cv;
}
