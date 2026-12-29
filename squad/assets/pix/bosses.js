import {rows as cartV04, palette as cartColors} from './parade-v04.js';
/* 지역 보스 6 + 정예·대왕 왕관 — 그래픽 업그레이드 2. DOM 없음, art.js를 가져오지 않는다(가져오면 순환).
   형식은 art.js 그대로: SHEETS 항목 { pal, frames, lod, flash, alts, detail }, 프레임 = 문자 격자(줄마다 108글자, '.' 투명).
   그림은 아래 작은 붓(canvas)으로 도형(타원·다각형·굵은 선)을 겹쳐 그려 격자로 뽑는다(raster.js와 같은 픽셀 규칙).
   약속(tests/ar-product-rules/boss-art.mjs):
   - 모든 보스: 108×104 격자, 11자세(BOSS_POSE_NAMES 순서 = art.js BOSS_POSES), 발바닥 = 101줄(지금 보스와 같은 닻·그림자 자리),
     몸통(팔 빼고) 반폭 32~36px(y 45~75), 허리띠 줄(74~78)에서 ±26 이상, 60~74줄의 |x−54| ≤ 29는 꽉 차 있다(총알 받는 띠 ±29.25px).
     팔·무기는 거의 ±30 밖. windup = 치는 것(주먹·무기)이 y ≤ 20까지 올라간다(예고). slam = 치는 것이 y ≥ 85.
   - 'rage' 변형(뜨거운 색, 의미 빨강 #FF5D5D·#E8384F와 ΔE 15 이상), 흰 번쩍임(flash), lod [1, .75, .5, .33].
   - 왕관(crown_elite·crown_king)은 BOSS_CROWN[시트][자세] = [dx, dy, 왕관 프레임] 자리에(보스 닻 기준 1배 px) 그리며 보스 상자 안에 있다.
   - 의미 색(빨강, 게이트 파랑 #6CC0FF·#3E8BEA)은 쓰지 않는다. */

const OUT = '#2B1D2E';
export const BOSS_W = 108, BOSS_H = 104;
const CX = 54;          // 가운데(닻) 열
const FOOT = 101;       // 발바닥 줄(지금 보스와 같다: 격자 102·103줄은 비어 있다)

/* ---------------- 도형: { x0, y0, x1, y1, in(x, y) } — 픽셀 가운데(x + 0.5)로 판단(raster.js ell과 같다) ---------------- */
function ell(cx, cy, rx, ry = rx) {
  return {
    x0: Math.floor(cx - rx - 1), y0: Math.floor(cy - ry - 1), x1: Math.ceil(cx + rx + 1), y1: Math.ceil(cy + ry + 1),
    in(x, y) { const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry; return dx * dx + dy * dy <= 1; },
    grow: (t) => ell(cx, cy, rx + t, ry + t),
  };
}
function box(x, y, w, h) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  return { x0: x, y0: y, x1: x + w - 1, y1: y + h - 1, in: (px, py) => px >= x && px < x + w && py >= y && py < y + h };
}
function poly(pts) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [x, y] of pts) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
  return {
    x0: Math.floor(x0) - 1, y0: Math.floor(y0) - 1, x1: Math.ceil(x1) + 1, y1: Math.ceil(y1) + 1,
    in(px, py) {
      const X = px + 0.5, Y = py + 0.5;
      let c = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
        if ((yi > Y) !== (yj > Y) && X < ((xj - xi) * (Y - yi)) / (yj - yi) + xi) c = !c;
      }
      return c;
    },
  };
}
/* 굵은 선(끝이 둥근 막대): 굵기 r0 → r1 */
function cap(ax, ay, bx, by, r0, r1 = r0) {
  const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1e-9, rm = Math.max(r0, r1);
  return {
    x0: Math.floor(Math.min(ax, bx) - rm - 1), y0: Math.floor(Math.min(ay, by) - rm - 1),
    x1: Math.ceil(Math.max(ax, bx) + rm + 1), y1: Math.ceil(Math.max(ay, by) + rm + 1),
    in(px, py) {
      const X = px + 0.5 - ax, Y = py + 0.5 - ay;
      let t = (X * dx + Y * dy) / L2;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const r = r0 + (r1 - r0) * t, ex = X - dx * t, ey = Y - dy * t;
      return ex * ex + ey * ey <= r * r;
    },
    grow: (k) => cap(ax, ay, bx, by, r0 + k, r1 + k),
  };
}
function uni(...ss) {
  return {
    x0: Math.min(...ss.map((s) => s.x0)), y0: Math.min(...ss.map((s) => s.y0)),
    x1: Math.max(...ss.map((s) => s.x1)), y1: Math.max(...ss.map((s) => s.y1)),
    in: (x, y) => ss.some((s) => s.in(x, y)),
  };
}
function cut(a, b) { return { x0: a.x0, y0: a.y0, x1: a.x1, y1: a.y1, in: (x, y) => a.in(x, y) && !b.in(x, y) }; }
/* 털 공: 둘레에 뾰족한 털 n개(길이 len), ph = 털 위상(걷기마다 조금씩 돌려 털이 살랑인다) */
function fuzz(cx, cy, rx, ry, n, len, ph = 0) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2 + ph;
    const k = i & 1 ? 0 : len;
    pts.push([cx + Math.cos(a) * (rx + k), cy + Math.sin(a) * (ry + k)]);
  }
  return poly(pts);
}
/* 각진 돌(팔각형 비슷): 가운데·반지름·모서리 깎기 */
function rock(cx, cy, rx, ry, k = 0.42) {
  const ax = rx * k, ay = ry * k;
  return poly([[cx - rx + ax, cy - ry], [cx + rx - ax, cy - ry], [cx + rx, cy - ry + ay], [cx + rx, cy + ry - ay], [cx + rx - ax, cy + ry], [cx - rx + ax, cy + ry], [cx - rx, cy + ry - ay], [cx - rx, cy - ry + ay]]);
}
/* 점 회전(왕관 기울이기·고깔 비뚤게) */
const rot = (pts, ox, oy, a) => pts.map(([x, y]) => [ox + (x - ox) * Math.cos(a) - (y - oy) * Math.sin(a), oy + (x - ox) * Math.sin(a) + (y - oy) * Math.cos(a)]);

/* ---------------- 붓: 팔레트 글자 격자에 그린다 ----------------
   F(도형, 색) = 새 부분(바깥 1px 테두리 K + 채우기). sh = 지금 부분 안에만 칠하기(음영), rim(dx, dy) = 지금 부분의 가장자리 음영,
   on = 이미 칠한 곳에만, k = 부분이 아닌 선·무늬, under = 빈 곳에만(뒤에 깔기). */
function canvas(W = BOSS_W, H = BOSS_H) {
  const a = new Array(W * H).fill('.');
  const id = new Int32Array(W * H);
  let tag = 0, cur = null;
  const inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  function each(s, fn) {
    const ya = Math.max(0, s.y0), yb = Math.min(H - 1, s.y1), xa = Math.max(0, s.x0), xb = Math.min(W - 1, s.x1);
    for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) if (s.in(x, y)) fn(y * W + x, x, y);
  }
  function ring4(s, fn) {
    const x0 = s.x0 - 1, y0 = s.y0 - 1, w = s.x1 - s.x0 + 3, h = s.y1 - s.y0 + 3;
    const m = new Uint8Array(w * h);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) if (s.in(x0 + x, y0 + y)) m[y * w + x] = 1;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (m[y * w + x]) continue;
        if ((x > 0 && m[y * w + x - 1]) || (x < w - 1 && m[y * w + x + 1]) || (y > 0 && m[(y - 1) * w + x]) || (y < h - 1 && m[(y + 1) * w + x])) {
          const X = x0 + x, Y = y0 + y;
          if (inb(X, Y)) fn(Y * W + X, X, Y);
        }
      }
    }
  }
  const curBox = () => ({ x0: cur.x0 - 2, y0: cur.y0 - 2, x1: cur.x1 + 2, y1: cur.y1 + 2, in: () => true });
  const g = {
    W, H,
    F(s, c, o = 'K') {
      tag++; cur = s;
      if (o) {
        if (s.grow) each(s.grow(1.2), (i) => { a[i] = o; id[i] = 0; });
        else ring4(s, (i) => { a[i] = o; id[i] = 0; });
      }
      each(s, (i) => { a[i] = c; id[i] = tag; });
      return g;
    },
    f(s, c) { tag++; cur = s; each(s, (i) => { a[i] = c; id[i] = tag; }); return g; },
    sh(s, c) { each(s, (i) => { if (id[i] === tag) a[i] = c; }); return g; },
    pat(fn, s = null) { each(s || curBox(), (i, x, y) => { if (id[i] === tag) { const k = fn(x, y, a[i]); if (k) a[i] = k; } }); return g; },
    rim(dx, dy, c) {
      const hit = [];
      each(curBox(), (i, x, y) => {
        if (id[i] !== tag) return;
        const X = x + dx, Y = y + dy;
        if (!inb(X, Y) || id[Y * W + X] !== tag) hit.push(i);
      });
      for (const i of hit) a[i] = c;
      return g;
    },
    on(s, c) { each(s, (i) => { if (a[i] !== '.') a[i] = c; }); return g; },
    /* 지금 부분이 바로 아래 key 색 위에 드리우는 그늘(앞머리 아래 얼굴 등) */
    drop(key, c, dy = 1) {
      const hit = [];
      each(curBox(), (i, x, y) => { if (id[i] === tag && inb(x, y + dy) && a[(y + dy) * W + x] === key && id[(y + dy) * W + x] !== tag) hit.push((y + dy) * W + x); });
      for (const i of hit) a[i] = c;
      return g;
    },
    k(s, c = 'K') { each(s, (i) => { a[i] = c; id[i] = 0; }); return g; },
    clear(s) { each(s, (i) => { a[i] = '.'; id[i] = 0; }); return g; },
    under(s, c) { each(s, (i) => { if (a[i] === '.') { a[i] = c; id[i] = 0; } }); return g; },
    ring(s, c = 'K', every = 1) { let n = 0; ring4(s, (i) => { if (n++ % every === 0) { a[i] = c; id[i] = 0; } }); return g; },
    px(x, y, c) { x = Math.floor(x); y = Math.floor(y); if (inb(x, y)) { const i = y * W + x; a[i] = c === '_' ? '.' : c; id[i] = 0; } return g; },
    line(x0, y0, x1, y1, c = 'K') {
      const n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
      for (let i = 0; i <= n; i++) g.px(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), c);
      return g;
    },
    /* 꺾은선(이음매·바느질): 점 목록 */
    path(pts, c = 'K') { for (let i = 1; i < pts.length; i++) g.line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], c); return g; },
    rows(x, y, rows) { rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') g.px(x + i, y + j, r[i]); }); return g; },
    get: (x, y) => (inb(x, y) ? a[y * W + x] : '.'),
    out() { const rows = []; for (let y = 0; y < H; y++) rows.push(a.slice(y * W, y * W + W).join('')); return rows; },
  };
  return g;
}
const mir = (sd, d) => CX + sd * d;   // 양쪽 대칭 x

/* 공통 눈(동그란 노란 눈 + 성난 눈썹) — 우락이·왕버섯이 쓴다 */
function roundEyes(g, ex, ey, o, { r = 4.5, ry = 4, brow = true, browY = -8 } = {}) {
  if (o.eyes === 'dead') {
    for (const sd of [-1, 1]) g.rows(mir(sd, ex) - 3 + (sd < 0 ? 0 : 1), ey - 3, ['K.....K', '.K...K.', '..K.K..', '...K...', '..K.K..', '.K...K.', 'K.....K']);
    return;
  }
  if (brow) {
    for (const sd of [-1, 1]) {
      const x0 = mir(sd, ex + 7), x1 = mir(sd, ex - 3);
      g.line(x0, ey + browY, x1, ey + browY + 3); g.line(x0, ey + browY + 1, x1, ey + browY + 4); g.line(x0 - sd, ey + browY + 1, x1 - sd, ey + browY + 4);
    }
  }
  for (const sd of [-1, 1]) {
    const x = mir(sd, ex);
    g.F(ell(x, ey, r, ry), 'e');
    g.sh(ell(x - sd * 1 + 0.5, ey + 1, 2.2, 2.6), 'E');
    g.k(ell(x - sd * 1 + 0.5, ey + 1, 1.2, 1.6));
    g.px(x - 2.5, ey - 2.5, 'W');
  }
}

/* ======================================================================
   1. 사막 — 모래 도깨비 우락이: 지금 보스(뿔 달린 초록 도깨비) + 도깨비 방망이(금 돌기), 호랑이 가죽 바지, 금 허리띠, 모래빛 뿔
   ====================================================================== */
const OGRE = {
  K: OUT, W: '#FFFFFF', s: '#8BBF5E', S: '#5E9046', n: '#B5DE7E', m: '#7A4FA8', M: '#5A3780', v: '#9D74CC',
  h: '#EAD3A0', H: '#C29A62', e: '#FFD23F', E: '#FF7A2F', p: '#FF8FA8', f: '#2E2838', F: '#5C5070',
  y: '#FFD84A', Y: '#FFF09A', d: '#B87A16', r: '#5A1E3A', P: '#FF7F9E',
  q: '#F5A23A', Q: '#4A2A1E', u: '#FFC877', b: '#C98A4E', B: '#8E5A30', j: '#F0C27E',
};
const OGRE_RAGE = {
  ...OGRE, s: '#FF9A6B', S: '#D8663E', n: '#FFC8A8', m: '#A8306A', M: '#7A1E52', v: '#D0508A', e: '#FFFFFF', E: '#FFD84A',
};
/* 도깨비 방망이: 손잡이 끝(ax, ay) → 머리(bx, by). 머리 쪽이 굵고, 금 돌기가 외곽 밖으로 튀어나온다 */
function club(g, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy);
  let nx = -dy / L, ny = dx / L;
  if (nx + ny < 0) { nx = -nx; ny = -ny; }
  const r0 = 3, r1 = 8;
  const bumps = [];
  for (const [t, sd] of [[0.56, 1], [0.7, -1], [0.84, 1], [0.97, -1]]) {
    const r = r0 + (r1 - r0) * t;
    bumps.push([ax + dx * t + nx * sd * (r + 0.2), ay + dy * t + ny * sd * (r + 0.2)]);
  }
  bumps.push([bx + (dx / L) * (r1 + 0.2), by + (dy / L) * (r1 + 0.2)]);
  for (const [x, y] of bumps) g.F(ell(x, y, 2.2, 2.2), 'y');
  g.F(cap(ax, ay, bx, by, r0, r1), 'b');
  g.pat((x, y) => { const d = (x + 0.5 - ax) * nx + (y + 0.5 - ay) * ny; return d > 2.6 ? 'B' : d < -3 ? 'j' : null; });
  for (const t of [0.05, 0.15]) g.k(cap(ax + dx * t - nx * 2.6, ay + dy * t - ny * 2.6, ax + dx * t + nx * 2.6, ay + dy * t + ny * 2.6, 0.7), 'B');
  for (const [x, y] of bumps) { g.F(ell(x, y, 1.8, 1.8), 'y'); g.px(x - 1, y - 1, 'Y'); g.px(x + 0.6, y + 0.6, 'd'); }
}
function ogre(o) {
  const g = canvas();
  const bob = o.bob || 0, lL = o.legL || 0, lR = o.legR || 0, dead = o.name === 'dead';
  /* 호랑이 무늬: 다리마다 굵은 쐐기 줄 셋(3px → 2px → 1px), 허리띠 아래에서 가운데 쪽으로 비스듬히 = 앞에서 보면 V자 */
  const tiger = (top) => {
    const S = new Set(), W = [3, 3, 2, 2, 1];
    for (const sd of [-1, 1]) for (const xs of [28, 37, 46]) {
      const x0 = mir(sd, CX - xs);
      W.forEach((w, r) => { const xa = x0 - sd * Math.floor(r / 2); for (let i = 0; i < w; i++) S.add(xa + sd * i + ',' + (top + r)); });
    }
    return (x, y) => (S.has(x + ',' + y) ? 'Q' : null);
  };
  // 다리: 초록 정강이 + 신(바지는 몸통 뒤에 한 벌로)
  for (const [lx, lift] of [[34, lL], [60, lR]]) g.F(box(lx + 1, 86 - lift, 12, 8), 's').rim(3, 0, 'S');
  for (const [fx, lift] of [[40, lL], [68, lR]]) {
    g.F(ell(fx, 96 - lift, 11, 4.5), 'f');
    g.sh(box(fx - 9, 93 - lift, 9, 1), 'F');
  }
  // 방망이 자리(자세마다): [손잡이 끝 x, y, 머리 x, y]
  let cl;
  // 걸을 때는 어깨에 메고, windup은 두 주먹을 번쩍(지금 보스와 같은 예고) + 방망이 머리가 오른쪽 위로 솟는다
  if (dead) cl = [74, 97.5, 97, 92];
  else if (o.arms === 'up') cl = [84, 15 + bob, 97, 43 + bob];   // 오른 주먹에 쥐고 어깨 뒤로 젖힌다(머리 x 92~104, y 18~40)
  else if (o.arms === 'slam') cl = [78, 82, 96, 92];
  else if (o.arms === 'spread') cl = [101, 46 + bob, 97, 12 + bob];
  else cl = [88, 51 + bob, 98, 14 + bob];
  const E2 = (x, y, rx, ry, c) => g.F(ell(x, y, rx, ry), c);
  const fist = (x, y, rx, ry, sd) => { E2(x, y, rx, ry, 'S'); g.sh(ell(x - sd * 3, y - 3, rx * 0.55, ry * 0.45), 'n'); };
  // 팔(몸 뒤) — 오른팔(sd 1)은 방망이를 든다
  const pose = dead ? 'spread' : o.arms;
  for (const sd of [-1, 1]) {
    const fx = (d) => mir(sd, d);
    const holds = sd > 0;
    switch (pose) {
      case 'up':
        E2(fx(32), 38 + bob, 8, 14, 's');
        break;
      case 'slam': E2(fx(36), 64 + bob, 9, 13, 's'); break;
      case 'spread': E2(fx(40), 48 + bob + (dead ? 4 : 0), 12, 8, 's'); break;
      default: {
        if (holds) { E2(fx(37), 55 + bob, 9, 12, 's'); break; }
        const sw = (o.swing || 0) * sd;
        E2(fx(38), 56 + bob + sw, 9, 15, 's');
        fist(fx(41), 75 + bob + sw * 1.5, 11.5, 10, sd);
      }
    }
  }
  // 걷기·외침: 방망이는 어깨 뒤(몸·머리보다 먼저)
  const clubBehind = !dead && (pose === 'down' || pose === 'spread' || pose === 'up');
  if (clubBehind) club(g, ...cl);
  // 몸통: 보라 조끼 + 초록 배, 허리띠 아래는 호랑이 가죽
  const by = 62 + bob;
  g.F(ell(CX, by, 33, 23), 'm');
  g.sh(ell(CX, by + 10, 33, 14), 'M');
  g.sh(ell(CX - 12, by - 10, 14, 7), 'v');
  g.F(ell(CX, by + 3, 16, 13.5), 's');
  g.sh(ell(CX + 4, by + 8, 14, 9), 'S');
  g.sh(ell(CX - 5, by - 2, 6, 4), 'n');
  // 호랑이 가죽 바지: 몸통 아래 + 두 다리를 한 벌로(안쪽 외곽선 없이)
  g.F(uni(cut(ell(CX, by, 33, 23), box(0, 0, 108, 78 + bob)), box(33, 79 - lL, 16, 9), box(59, 79 - lR, 16, 9)), 'q').rim(0, 1, 'u');
  g.pat(tiger(79 + bob));
  // 금 허리띠 + 도깨비 얼굴 버클
  g.k(box(CX - 27, 73 + bob, 54, 6), 'K');
  g.k(box(CX - 26, 74 + bob, 52, 4), 'y');
  g.k(box(CX - 26, 77 + bob, 52, 1), 'd');
  g.k(box(CX - 26, 74 + bob, 52, 1), 'Y');
  for (let i = 0; i < 8; i++) { const x = CX - 23 + i * 6 + (i > 3 ? 4 : 0); g.px(x, 75 + bob, 'd').px(x + 1, 75 + bob, 'd'); }
  g.F(box(CX - 5, 71 + bob, 10, 9), 'y');
  g.rim(1, 1, 'd');
  g.rows(CX - 2, 73 + bob, ['K...K', '.....', '.KKK.']);
  // 머리
  const hy = 30 + bob + (dead ? 3 : 0);
  for (const sd of [-1, 1]) {
    const hx = mir(sd, 18);
    for (const [ox, oy, r, ry] of [[0, -16, 4.5, 6], [3, -22, 3.5, 4], [6, -27, 2.4, 2.4]]) g.F(ell(hx + sd * ox, hy + oy, r, ry), 'h');
    g.k(ell(hx + sd * 2, hy - 15, 2.5, 5), 'H');
    g.k(ell(hx + sd * 4, hy - 21, 1.6, 2.6), 'H');
  }
  for (const sd of [-1, 1]) { g.F(ell(mir(sd, 24), hy + 2, 4, 5), 's'); g.sh(ell(mir(sd, 25), hy + 2, 2, 3), 'S'); }
  g.F(ell(CX, hy, 22, 19), 's');
  g.sh(ell(CX + 6, hy + 9, 19, 10), 'S');
  g.sh(ell(CX - 9, hy - 9, 9, 6), 'n');
  g.k(box(CX - 13, hy - 17, 4, 2), 'n').px(CX - 7, hy - 18, 'n');
  roundEyes(g, 10, hy - 1, o, { r: 4.5, ry: 4, browY: -8 });
  g.k(box(CX - 19, hy + 5, 5, 2), 'p').k(box(CX + 15, hy + 5, 5, 2), 'p');
  if (o.mouth === 'roar') {
    g.F(ell(CX, hy + 11, 9, 6.5), 'r');
    g.sh(ell(CX, hy + 15, 6, 3), 'P');
    g.rows(CX - 8, hy + 5, ['hh............hh', '.hh..........hh.', '.h............h.']);
  } else if (o.mouth === 'open') {
    g.F(ell(CX, hy + 10, 6, 3.5), 'r');
    g.rows(CX - 6, hy + 7, ['hh........hh', '.h........h.']);
  } else {
    g.k(box(CX - 9, hy + 9, 18, 2)).px(CX - 10, hy + 8, 'K').px(CX + 9, hy + 8, 'K');
    g.rows(CX - 8, hy + 7, ['h..............h', 'hh............hh']);
  }
  // 앞: 든 주먹·방망이
  if (pose === 'up') {
    for (const sd of [-1, 1]) { fist(mir(sd, 30), 15 + bob, 12, 10.5, sd); g.rows(mir(sd, 30) - 4, 20 + bob, ['K.K.K.K.K']); }
  } else if (pose === 'slam') {
    fist(mir(-1, 26), 88, 13, 9, -1);
    club(g, ...cl);
    fist(mir(1, 26), 86, 12, 9, 1);
  } else if (pose === 'spread') {
    fist(mir(-1, 46), 36 + bob + (dead ? 8 : 0), 9, 10.5, -1);
    if (dead) { club(g, ...cl); fist(mir(1, 46), 44 + bob, 9, 10.5, 1); }
    else fist(mir(1, 46), 36 + bob, 9, 10.5, 1);
  } else {
    fist(mir(1, 36), 45 + bob, 9.5, 9, 1);
  }
  g.clear(box(0, FOOT + 1, BOSS_W, 3));
  return g.out();
}
const ogreCrown = (o) => [CX, 15 + (o.bob || 0) + (o.name === 'dead' ? 3 : 0), o.name === 'dead' ? 1 : 0];

/* ======================================================================
   2. 눈보라 — 설인 빙수: 둥근 털 뭉치(지그재그 털끝), 연보라 얼굴, 고드름 뿔, 벙어리장갑 손, 머리 위 큰 눈덩이
   ====================================================================== */
const YETI = {
  K: OUT, W: '#FFFFFF', a: '#F4F6FA', b: '#D3D9EA', c: '#A8B0CE', C: '#8A8FB8',
  s: '#B9C8F0', S: '#93A2D6', n: '#DCE6FF', h: '#DDF3FF', H: '#8FC4E0',
  e: '#FFE27A', E: '#E0A030', m: '#8E9CE0', M: '#6A76BC', r: '#3A2A5A', P: '#FF9FC0', p: '#FFB3C8',
  o: '#B4D6F2', O: '#D2E8FA', q: '#9AB8DE',
};
const YETI_RAGE = {
  ...YETI, a: '#FFD8CE', b: '#F4A898', c: '#D88690', C: '#B06A86', s: '#FF96B0', S: '#D86A90', n: '#FFD0DA',
  m: '#E07AA8', M: '#B85488', e: '#FFFFFF', E: '#FFD84A', h: '#FFF4E8', H: '#F0B8A8',
};
/* 벙어리장갑: (ux, uy) = 어깨 → 손 방향. 소매 끝(흰 테)은 손목 쪽(팔이 들어오는 쪽)에 */
function mitten(g, x, y, sd, ux = 0, uy = 1) {
  g.F(ell(x, y, 8.5, 7.5), 'm').rim(2, 2, 'M');
  g.sh(ell(x - 2, y - 3, 3.5, 2), 'n');
  g.F(ell(x - sd * 6.5, y + (uy < 0 ? -2 : -1), 3, 3.5), 'm').rim(1, 1, 'M');
  const cx = x - ux * 6.2, cy = y - uy * 5.6, px = -uy * 6.4, py = ux * 6.4;
  g.F(cap(cx - px, cy - py, cx + px, cy + py, 1.6), 'h').rim(0, 1, 'H');
}
/* 털 팔(굵은 막대 + 바깥 가장자리 지그재그 털): 어깨(ax, ay) → 손(bx, by), sd = 바깥쪽 */
function furCap(ax, ay, bx, by, r0, r1, sd, tooth = 2.2, step = 4.5) {
  const base = cap(ax, ay, bx, by, r0, r1);
  const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  const out = nx * sd > 0 ? 1 : -1;   // 바깥쪽 법선 부호
  return {
    x0: base.x0 - 3, y0: base.y0 - 3, x1: base.x1 + 3, y1: base.y1 + 3,
    in(x, y) {
      if (base.in(x, y)) return true;
      const X = x + 0.5 - ax, Y = y + 0.5 - ay, t = (X * dx + Y * dy) / (L * L);
      if (t < 0.08 || t > 0.86) return false;
      const d = (X * nx + Y * ny) * out, r = r0 + (r1 - r0) * t;
      if (d <= 0) return false;
      const ph = ((t * L) / step) % 1, tri = 1 - Math.abs(ph * 2 - 1);
      return d <= r + tooth * tri;
    },
  };
}
function yeti(o) {
  const g = canvas();
  const bob = o.bob || 0, lL = o.legL || 0, lR = o.legR || 0, dead = o.name === 'dead', f = o.f || 0;
  const pose = dead ? 'dead' : o.arms;
  const by = 57 + bob + (dead ? 3 : 0);
  // 발: 털 많은 큰 발 + 발가락 금
  for (const [fx, lift] of [[39, lL], [69, lR]]) {
    g.F(ell(fx, 87 - lift, 9, 9), 'b');
    g.F(ell(fx, 96 - lift, 12, 4.8), 'b').rim(0, 2, 'c');
    for (const d of [-5, 0, 5]) g.line(fx + d, 98 - lift, fx + d, 100 - lift, 'C');
  }
  // 팔 자리: 어깨 → 손
  const sw = pose === 'down' ? (o.swing || 0) : 0;
  const arm = {
    down: [30, 44 + bob, 41, 70 + bob], up: [29, 48 + bob, 22, 16], slam: [30, 48 + bob, 23, 86],
    spread: [30, 44 + bob, 46, 30 + bob], dead: [30, 48 + bob, 43, 82],
  }[pose];
  const hand = (sd) => [mir(sd, arm[2]), arm[3] + sw * sd * 1.5];
  // 팔(털 막대, 바깥 가장자리는 지그재그 털) — 들어 올린 팔은 몸 앞(아래에서 다시)
  // windup은 팔꿈치를 바깥으로 꺾어(어깨 → 팔꿈치 → 눈덩이 옆) '번쩍 든 팔'로 읽히게
  const joints = (sd) => {
    const [hx, hy] = hand(sd), S = [mir(sd, arm[0]), arm[1]];
    return pose === 'up' ? [S, [mir(sd, 43), 31 + bob], [hx, hy]] : [S, [hx, hy]];
  };
  const armShape = (sd) => { const J = joints(sd), segs = []; for (let i = 1; i < J.length; i++) segs.push(furCap(J[i - 1][0], J[i - 1][1], J[i][0], J[i][1], i === 1 ? 8.5 : 7.5, i === 1 ? 7.5 : 7, sd)); return segs.length > 1 ? uni(...segs) : segs[0]; };
  const furArm = (sd) => {
    const J = joints(sd);
    g.F(armShape(sd), 'a');
    if (pose === 'up') g.rim(-sd * 2, 0, 'b').rim(0, 2, 'b');   // 몸 쪽 2px만 그늘
    else g.rim(sd * 2, 3, 'b').rim(sd, 1, 'c');
    const [A, Bj] = [J[J.length - 2], J[J.length - 1]];
    for (const t of J.length > 2 ? [0.45] : [0.35, 0.62]) g.rows(Math.round(A[0] + (Bj[0] - A[0]) * t) - 2, Math.round(A[1] + (Bj[1] - A[1]) * t), ['b...b', '.b.b.']);
  };
  const dirOf = (sd) => { const J = joints(sd), [A, Bj] = [J[J.length - 2], J[J.length - 1]], L = Math.hypot(Bj[0] - A[0], Bj[1] - A[1]) || 1; return [(Bj[0] - A[0]) / L, (Bj[1] - A[1]) / L]; };
  if (pose !== 'up') for (const sd of [-1, 1]) furArm(sd);
  // 고드름 뿔(몸 뒤에서 솟는다) — 정수리 털과 함께 다른 보스만큼 키가 크다(꼭대기 4줄)
  for (const sd of pose === 'up' ? [] : [-1, 1]) {   // windup: 뿔은 눈덩이 뒤(끝만 삐죽 나오면 눈덩이의 귀처럼 보인다)
    const bx = mir(sd, 15), tx = mir(sd, 21), ty = by - 53;
    g.F(poly([[bx - 6.5, by - 28], [bx + 6.5, by - 28], [tx + 0.6, ty], [tx - 0.6, ty]]), 'h');
    g.pat((x) => ((x + 0.5 - tx) * sd > 0.8 ? 'H' : null));
    g.line(tx - sd * 1, ty + 5, bx - sd * 3, by - 31, 'W');
  }
  // 몸: 털 공(털끝이 걸음마다 조금씩 돈다) + 정수리 털 세 가닥
  const tuft = poly([[CX - 15, by - 31], [CX - 11, by - 45 + (f & 1)], [CX - 6, by - 38], [CX, by - 48], [CX + 6, by - 38], [CX + 11, by - 45 + ((f + 1) & 1)], [CX + 15, by - 31]]);
  g.F(uni(fuzz(CX, by, 33, 38, 26, 3, f * 0.06 + 0.05), tuft), 'a').rim(3, 5, 'b').rim(1, 2, 'c');
  g.path([[CX - 1, by - 44], [CX - 2, by - 39]], 'b').path([[CX - 10, by - 41], [CX - 9, by - 37]], 'b').path([[CX + 10, by - 41], [CX + 9, by - 37]], 'b');
  for (const [x, y] of [[33, 8], [74, 14], [42, 24], [66, 28], [28, 22], [80, -2], [54, 32], [24, 4]]) g.rows(x - 2, by + y, ['b...b', '.b.b.']);
  // 얼굴(연보라 가면) + 앞머리 털(테두리 없이 몸에 이어진다)
  const fy = by - 13;
  g.F(ell(CX, fy, 21, 15.5), 's').rim(2, 3, 'S');
  g.sh(ell(CX - 7, fy - 5, 8, 4), 'n');
  const bang = [[CX - 25, fy - 22], [CX + 25, fy - 22], [CX + 23, fy - 8]];
  for (let i = 10; i >= 0; i--) bang.push([CX - 22 + i * 4.4, fy - 9 + (i & 1 ? 0 : 5) - (i === 5 ? 1 : 0)]);
  bang.push([CX - 23, fy - 8]);
  g.f(poly(bang), 'a');
  g.rim(0, 1, 'b');
  g.drop('s', 'S');
  g.drop('n', 'S');
  // 눈
  const ey = fy - 1;
  if (dead) {
    for (const sd of [-1, 1]) g.rows(mir(sd, 9) - 3 + (sd < 0 ? 0 : 1), ey - 2, ['K...K', '.K.K.', '..K..', '.K.K.', 'K...K']);
  } else {
    for (const sd of [-1, 1]) {
      const x = mir(sd, 9);
      g.F(ell(x, ey, 5, 5), 'W');
      g.sh(ell(x - sd * 0.8, ey + 0.8, 3.4, 3.8), 'e');
      g.sh(ell(x - sd * 0.8, ey + 1.8, 2, 2.4), 'E');
      g.k(ell(x - sd * 0.8, ey + 1.2, 1.2, 1.6));
      g.px(x - 2, ey - 2, 'W').px(x - 1, ey - 2, 'W');
      g.line(mir(sd, 14), ey - 6, mir(sd, 5), ey - 3, 'K');
    }
  }
  // 코 + 볼
  g.F(ell(CX, fy + 4, 3.2, 2.2), 'M');
  g.px(CX - 1, fy + 3, 'm');
  g.k(box(CX - 17, fy + 4, 4, 2), 'p').k(box(CX + 13, fy + 4, 4, 2), 'p');
  // 입(고드름 이)
  const my = fy + 9;
  if (o.mouth === 'roar' && !dead) {
    g.F(ell(CX, my + 1, 10.5, 6.5), 'r');
    g.sh(ell(CX, my + 5, 6, 2.5), 'P');
    for (const dx of [-8, -4, 0, 4]) g.k(poly([[CX + dx - 0.5, my - 5], [CX + dx + 3, my - 5], [CX + dx + 1.2, my + 0.5]]), 'h');
    for (const dx of [-5, 3]) g.k(poly([[CX + dx - 0.5, my + 7], [CX + dx + 3, my + 7], [CX + dx + 1.2, my + 3]]), 'h');
  } else if (o.mouth === 'open' || dead) {
    g.F(ell(CX, my, 7, 4), 'r');
    for (const sd of [-1, 1]) g.k(poly([[mir(sd, 5.5), my - 4], [mir(sd, 2), my - 4], [mir(sd, 3.8), my + 1.5]]), 'h');
    if (dead) g.F(ell(CX + 2, my + 5, 3, 3.5), 'P').k(box(CX + 2, my + 4, 1, 3), 'S');
  } else {
    g.path([[CX - 7, my - 1], [CX - 4, my + 1], [CX + 4, my + 1], [CX + 7, my - 1]]);
    for (const sd of [-1, 1]) g.k(poly([[mir(sd, 5.5), my + 0.5], [mir(sd, 2.5), my + 0.5], [mir(sd, 4), my + 4.5]]), 'h');
  }
  // 앞: 들어 올린 큰 눈덩이(머리 위를 가린다) → 든 팔, 벙어리장갑, 깨진 눈덩이
  if (pose === 'up') {
    // 얼음빛 큰 눈덩이(털과 확 다른 하늘색): 위 밝게, 아래 1/3 그늘, 왼쪽 위 하이라이트 + 반짝이, 털 위에 2px 그림자
    const bY = 18;
    const lump = [];
    for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, k = 1 + (i % 5 === 0 ? 0.05 : i % 5 === 2 ? -0.025 : 0); lump.push([CX + Math.cos(a) * 21.5 * k, bY + Math.sin(a) * 15 * k]); }
    g.F(poly(lump), 'o');
    g.sh(ell(CX - 5, bY - 4, 13, 8.5), 'O');
    g.sh(cut(ell(CX, bY, 23, 16.5), ell(CX - 3, bY - 4, 22, 15.5)), 'q');
    g.sh(ell(CX - 10, bY - 8, 6, 2.4), 'W');
    for (const [x, y] of [[CX + 9, bY - 8], [CX + 16, bY - 3], [CX - 15, bY + 1]]) g.px(x, y, 'W');
    for (const [x, y, w] of [[CX + 3, bY + 1, 3], [CX - 7, bY + 3, 2], [CX + 12, bY + 4, 2]]) g.k(box(x, y, w, 1), 'q');
    for (const dy of [2, 3]) g.drop('a', 'c', dy).drop('b', 'c', dy);
    for (const sd of [-1, 1]) furArm(sd);
  }
  for (const sd of [-1, 1]) { const [hx, hy] = hand(sd); mitten(g, hx, hy + (pose === 'up' ? 0 : 3), sd, ...dirOf(sd)); }
  if (o.name === 'slam') {
    for (const [x, y, rx, ry] of [[CX - 22, 95, 11, 5], [CX, 96, 13, 4.5], [CX + 22, 95, 11, 5], [CX - 38, 84, 4, 3.5], [CX + 38, 82, 4.5, 3.5], [CX - 9, 85, 4, 3], [CX + 12, 86, 3.5, 3]]) {
      g.F(ell(x, y, rx, ry), 'o').rim(2, 2, 'O').rim(1, 1, 'q');
    }
  }
  if (o.mouth === 'roar' && !dead) for (const [x, y] of [[CX - 27, 72], [CX + 27, 70]]) g.rows(x - 2, y - 2, ['..h..', '.hWh.', 'hWWWh', '.hWh.', '..h..']);
  g.clear(box(0, FOOT + 1, BOSS_W, 3));
  return g.out();
}
const yetiCrown = (o) => (o.name === 'windup' ? null : [CX, 19 + (o.bob || 0) + (o.name === 'dead' ? 3 : 0), o.name === 'dead' ? 1 : 0]);

/* ======================================================================
   3. 무너진 도시 — 철거반장 와장창: 높은 공사 고깔 모자, 형광 조끼 + 은색 띠, 각진 몸, 공구 허리띠, 쇠코 장화, 어깨에 멘 H빔
   ====================================================================== */
const CITY = {
  K: OUT, W: '#FFFFFF', s: '#9DB58A', S: '#6E8A60', n: '#C2D6A8',
  o: '#FF8A3D', O: '#C85A26', q: '#FFB070', w: '#FFF1DE',
  v: '#D8EE3A', V: '#A8BC2A', i: '#E8ECF2', I: '#9AA2B0',
  u: '#4A5A7A', U: '#35405A', l: '#6A5A4A', L: '#4E4236', f: '#7A5236', F: '#C9CED6',
  b: '#8E5A30', B: '#6A4024', y: '#FFD84A',
  g: '#B4BCC8', G: '#7A8494', j: '#E2E6EE', t: '#B0643A',
  m: '#5E4A40', M: '#3E3230', e: '#FFD23F', E: '#FF7A2F', r: '#5A1E3A', P: '#FF7F9E', p: '#FF8FA8',
};
/* 분노: 피부는 좀비 그대로(더 독한 연두), 조끼는 경광 주황, 빔은 달아오른 쇠, 반사띠는 크림 — 사람 살색이 되지 않게 */
const CITY_RAGE = {
  ...CITY, s: '#B4CC5A', S: '#7E9640', n: '#DCEE96', v: '#FF9A3C', V: '#D06A20', e: '#FFFFFF', E: '#FFD84A', u: '#6A3A5A', U: '#4E2A44',
  g: '#E0B49A', G: '#B07A62', j: '#FFE0C8', l: '#5A3A4A', L: '#422A36', i: '#FFF1DE', I: '#E0C8A8',
};
/* H빔(옆에서 본 긴 쇠기둥): 왼쪽 위 (x, y), 길이, 9px 높이, 리벳 + 녹 */
function beam(g, x, y, len) {
  g.F(box(x, y, len, 9), 'g');
  g.sh(box(x, y, len, 1), 'j').sh(box(x, y + 2, len, 5), 'G').sh(box(x, y + 7, len, 1), 'g').sh(box(x, y + 8, len, 1), 'G');
  for (let i = x + 4; i < x + len - 3; i += 7) g.px(i, y + 4, 'j').px(i + 1, y + 4, 'K');
  for (const [dx, w] of [[len * 0.22, 4], [len * 0.63, 3], [len * 0.85, 2]]) g.sh(box(x + dx, y + 2 + ((dx | 0) % 3), w, 2), 't');
}
/* 세운 H빔(외칠 때 한 손으로 번쩍): 왼쪽 위 (x, y), 9px 폭, 높이 len */
function beamV(g, x, y, len) {
  g.F(box(x, y, 9, len), 'g');
  g.sh(box(x, y, 1, len), 'j').sh(box(x + 2, y, 5, len), 'G').sh(box(x + 7, y, 1, len), 'g').sh(box(x + 8, y, 1, len), 'G');
  for (let i = y + 4; i < y + len - 3; i += 7) g.px(x + 4, i, 'j').px(x + 4, i + 1, 'K');
  for (const [dy, h] of [[len * 0.3, 4], [len * 0.7, 3]]) g.sh(box(x + 3, y + dy, 2, h), 't');
}
function foreman(o) {
  const g = canvas();
  const bob = o.bob || 0, lL = o.legL || 0, lR = o.legR || 0, dead = o.name === 'dead';
  const pose = dead ? 'dead' : o.arms;
  const pop = o.mouth === 'roar' && !dead ? 4 : 0;
  const bm = { dead: [6, 92, 96], up: [4, 2, 100], slam: [8, 88, 92] }[pose] || [1, 34 + bob, 106];
  const beamBehind = pose === 'down';
  // 외침(부르기): 오른손은 세운 빔을 번쩍, 왼손은 옆으로 주먹 — 걷기(가로 빔)와 실루엣이 확 다르다
  if (pose === 'spread') beamV(g, 91, 3 + bob, 58);
  // 장화 + 바지
  for (const [lx, lift] of [[34, lL], [60, lR]]) {
    g.F(box(lx, 79 - lift, 14, 13), 'l').rim(3, 0, 'L');
    g.F(uni(box(lx - 2, 89 - lift, 18, 8), ell(lx + 7, 97.5 - lift, 10, 3.6)), 'f').rim(0, 2, 'B');
    g.sh(ell(lx + 7, 98.5 - lift, 6, 2.6), 'F');
    g.px(lx + 4, 97 - lift, 'W');
    g.k(box(lx - 1, 91 - lift, 16, 1), 'B');
  }
  if (beamBehind) beam(g, ...bm);
  // 팔: 어깨 → 팔꿈치(파란 소매) → 주먹(살)
  const J = {
    dead: [[32, 52], [44, 66], [44, 82]], up: [[31, 50], [42, 30], [36, 9]], slam: [[31, 52], [42, 68], [30, 88]],
    spread: [[31, 50], [47, 47], [46, 31]], spreadR: [[31, 50], [45, 40], [42, 23]], down: [[31, 50], [45, 58], [40, 37]],
  };
  const sw = pose === 'down' ? (o.swing || 0) : 0;
  const P = (sd) => J[pose === 'spread' && sd > 0 ? 'spreadR' : pose].map(([x, y], k) => [mir(sd, x), y + ((pose === 'slam' || pose === 'dead') && k === 2 ? 0 : bob) + (k === 1 ? sw * sd : 0)]);
  for (const sd of [-1, 1]) {
    const Q = P(sd);
    g.F(cap(Q[0][0], Q[0][1], Q[1][0], Q[1][1], 7.5, 7), 'u').rim(sd, 2, 'U');
    g.F(cap(Q[1][0], Q[1][1], Q[2][0], Q[2][1], 6, 5.5), 's').rim(sd, 1, 'S');
    g.F(ell(Q[1][0], Q[1][1], 6.5, 4), 'u').rim(0, 1, 'U');   // 걷어 올린 소매
  }
  const fists = () => {
    for (const sd of [-1, 1]) {
      const [x, y] = P(sd)[2];
      g.F(rock(x, y, 7.5, 6.5, 0.35), 's').rim(sd * 2, 2, 'S');
      g.sh(box(x - 4, y - 4, 4, 2), 'n');
      g.k(box(x - 5, y + 1, 10, 1), 'S');
    }
  };
  // 몸통: 각진 형광 조끼(가운데 남색 셔츠), 은색 띠 둘
  const ty = bob;
  g.F(poly([[26, 44 + ty], [82, 44 + ty], [88, 50 + ty], [88, 77 + ty], [84, 82 + ty], [24, 82 + ty], [20, 77 + ty], [20, 50 + ty]]), 'v').rim(3, 2, 'V');
  for (const yy of [58, 68]) { g.sh(box(18, yy + ty, 72, 3), 'i'); g.sh(box(18, yy + 2 + ty, 72, 1), 'I'); }
  g.sh(poly([[42, 43 + ty], [66, 43 + ty], [57, 64 + ty], [51, 64 + ty]]), 'u');
  g.sh(poly([[47, 43 + ty], [61, 43 + ty], [55.5, 52 + ty], [52.5, 52 + ty]]), 'U');
  g.line(51, 64 + ty, 42, 44 + ty).line(57, 64 + ty, 66, 44 + ty);
  g.k(box(53, 66 + ty, 2, 8), 'V');
  g.k(box(26, 50 + ty, 9, 5), 'K').k(box(27, 51 + ty, 7, 3), 'w').k(box(28, 52 + ty, 5, 1), 'I');   // 이름표
  // 공구 허리띠(주머니 둘 + 금 버클)
  g.k(box(21, 74 + ty, 66, 6), 'K').k(box(22, 75 + ty, 64, 4), 'b').k(box(22, 78 + ty, 64, 1), 'B');
  g.k(box(51, 74 + ty, 6, 6), 'K').k(box(52, 75 + ty, 4, 4), 'y');
  g.F(box(27, 76 + ty, 9, 7), 'b').rim(1, 1, 'B');
  g.F(box(72, 76 + ty, 9, 7), 'b').rim(1, 1, 'B');
  g.k(box(29, 78 + ty, 5, 1), 'y').k(box(74, 78 + ty, 5, 1), 'y');
  // 머리: 네모난 얼굴, 짙은 콧수염
  const hy = 34 + bob + (dead ? 3 : 0);
  for (const sd of [-1, 1]) { g.F(ell(mir(sd, 19), hy + 1, 3.5, 5), 's'); g.sh(ell(mir(sd, 19), hy + 1, 1.5, 3), 'S'); }
  g.F(poly([[39, hy - 12], [69, hy - 12], [73, hy - 6], [73, hy + 8], [67, hy + 15], [41, hy + 15], [35, hy + 8], [35, hy - 6]]), 's').rim(2, 2, 'S');
  g.sh(box(40, hy - 11, 10, 3), 'n');
  const ey = hy - 1;
  if (dead) {
    for (const sd of [-1, 1]) g.rows(mir(sd, 8) - 2 + (sd < 0 ? 0 : 1), ey - 2, ['K...K', '.K.K.', '..K..', '.K.K.', 'K...K']);
  } else {
    for (const sd of [-1, 1]) {
      const x = mir(sd, 8);
      g.F(ell(x, ey, 3.6, 3), 'W');
      g.sh(ell(x - sd * 0.5, ey + 0.5, 2.2, 2.4), 'e');
      g.k(ell(x - sd * 0.5, ey + 0.8, 1, 1.3));
      g.k(poly([[mir(sd, 14), ey - 6], [mir(sd, 3), ey - 4 + (o.mouth ? 1 : 0)], [mir(sd, 3), ey - 2 + (o.mouth ? 1 : 0)], [mir(sd, 14), ey - 4]]), 'K');
    }
  }
  g.F(ell(CX, hy + 4, 3.5, 3), 's').rim(1, 1, 'S');
  const my = hy + 11;
  if (o.mouth === 'roar' && !dead) {
    g.F(ell(CX, my + 1.5, 9.5, 6), 'r');
    g.sh(ell(CX, my + 5, 6, 2.4), 'P');
    g.k(box(CX - 7, my - 3, 14, 1), 'W');
  } else if (o.mouth === 'open' || dead) {
    g.F(ell(CX, my, 5, 3), 'r');
    g.k(box(CX - 3, my - 2, 6, 1), 'W');
  } else {
    g.k(box(CX - 5, my + 1, 10, 1));
  }
  for (const sd of [-1, 1]) {
    g.F(ell(mir(sd, 5.5), hy + 8, 6, 2.6), 'm').rim(0, 1, 'M');
    g.F(ell(mir(sd, 11), hy + 9, 2.4, 2), 'm');
  }
  g.k(box(CX - 18, hy + 4, 4, 2), 'p').k(box(CX + 15, hy + 4, 4, 2), 'p');
  // 고깔 모자(챙 + 높은 원뿔 + 크림 띠 둘)
  const cy0 = hy - 11;
  const tip = Math.max(2, 3 + bob - pop);   // 뾰족 끝이 격자 위로 잘리지 않게
  let cone = [[51.5, tip], [56.5, tip], [69, cy0 - pop], [39, cy0 - pop]];
  let brim = [[28, cy0 - pop], [80, cy0 - pop], [80, cy0 + 4 - pop], [28, cy0 + 4 - pop]];
  if (dead) { cone = rot(cone, 54, cy0, -0.42).map(([x, y]) => [x - 6, y + 2]); brim = rot(brim, 54, cy0, -0.42).map(([x, y]) => [x - 6, y + 2]); }
  g.F(poly(cone), 'o').rim(3, 0, 'O').rim(-1, 0, 'q');
  const top = Math.min(...cone.map((p) => p[1])), base = cy0 - pop;
  if (!dead) {
    for (const [t0, t1] of [[0.32, 0.47], [0.62, 0.78]]) g.sh(box(0, top + (base - top) * t0, 108, (base - top) * (t1 - t0)), 'w');
    g.pat((x, y, k) => (k === 'w' && x > 58 + (y - top) * 0.3 ? 'i' : null));
  } else {
    g.pat((x, y) => { const v = (x - 54) * Math.sin(0.42) + (y - cy0) * Math.cos(0.42); return (v > -14 && v < -10) || (v > -7 && v < -4) ? 'w' : null; });
  }
  g.F(poly(brim), 'o').rim(0, 2, 'O');
  if (!beamBehind && pose !== 'spread') beam(g, ...bm);
  fists();
  g.clear(box(0, FOOT + 1, BOSS_W, 3));
  return g.out();
}
const cityCrown = (o) => {
  const bob = o.bob || 0, pop = o.mouth === 'roar' && o.name !== 'dead' ? 4 : 0;
  if (o.name === 'dead') return [42, 30 + bob, 1];
  return [CX, 21 + bob - pop, 0];
};

/* ======================================================================
   4. 버섯 숲 — 왕버섯 뽀글이: 아주 넓은 보라 갓(크림 점), 크림 줄기 얼굴, 이끼 수염, 뿌리 덩굴 팔 + 잎 주먹, 뿌리 발가락
   ====================================================================== */
const FOREST = {
  K: OUT, W: '#FFFFFF',
  c: '#9A5ACF', C: '#7A3EA8', d: '#B884E0', D: '#5E2E88', w: '#FFF1DE', x: '#E8D2B0',
  g: '#E8D2B0', G: '#B8946A', s: '#F2DDB8', S: '#D8BC90', n: '#FFF4DE', T: '#B89A70',
  m: '#6FA84A', M: '#4E7E34', v: '#9AD06A', r: '#8E5A30', R: '#6A4024', j: '#B07A4E',
  l: '#7CC85A', L: '#4E9A3A', e: '#FFE27A', E: '#D08A12', o: '#5A2E4A', P: '#FF8FB8', p: '#FF9FC0',
  y: '#F4FFB0', Y: '#C9E36A',
};
/* 분노: 분홍 갓 + 달아오른 살구빛 줄기 + 단풍 든 수염(이끼 → 주황 갈색) */
const FOREST_RAGE = {
  ...FOREST, c: '#E0609A', C: '#B8407A', d: '#FF94C0', D: '#8A2A5E', s: '#FFB08A', S: '#E08A60', n: '#FFD2B8', T: '#B86848',
  m: '#D8902A', M: '#A8601E', v: '#F0B850', e: '#FFFFFF', E: '#FFD84A',
};
function leafFist(g, x, y, sd, big = 1) {
  g.F(fuzz(x, y, 7.5 * big, 6.5 * big, 7, 2.2, sd * 0.4), 'l').rim(sd * 2, 2, 'L');
  g.line(x - 4 * sd, y + 3, x + 3 * sd, y - 3, 'L');
  g.px(x - sd * 1, y + 1, 'L').px(x + sd * 1, y - 2, 'L');
  g.px(x - sd * 3, y - 4, 'v').px(x - sd * 4, y - 3, 'v');
}
function shroom(o) {
  const g = canvas();
  const bob = o.bob || 0, lL = o.legL || 0, lR = o.legR || 0, dead = o.name === 'dead', f = o.f || 0;
  const pose = dead ? 'dead' : o.arms;
  // 뿌리 발: 둥근 뿌리 덩이 + 발가락 셋
  for (const [fx, lift] of [[40, lL], [68, lR]]) {
    g.F(ell(fx, 92 - lift, 10, 7), 'r').rim(2, 2, 'R');
    g.sh(ell(fx - 3, 89 - lift, 4, 2), 'j');
    for (const [dx, ex] of [[-6, -12], [0, -1], [6, 10]]) g.F(cap(fx + dx * 0.6, 95 - lift, fx + ex, 98.8 - lift, 3, 1.8), 'r').rim(1, 1, 'R');
  }
  // 팔: 뿌리 덩굴(어깨 → 팔꿈치 → 주먹)
  const J = {
    dead: [[29, 48], [38, 66], [40, 84]], up: [[30, 46], [50, 28], [44, 11]], slam: [[30, 48], [42, 66], [28, 90]],
    spread: [[30, 46], [44, 50], [49, 36]], down: [[30, 46], [40, 60], [42, 75]],
  }[pose];
  const sw = pose === 'down' ? (o.swing || 0) : 0;
  const ty = bob + (dead ? 2 : 0);
  const pts = (sd) => J.map(([x, y], k) => [mir(sd, x), y + ((pose === 'slam' || pose === 'dead') && k === 2 ? 0 : bob) + (k > 0 ? sw * sd * k * 0.8 : 0)]);
  for (const sd of [-1, 1]) {
    const Q = pts(sd);
    g.F(uni(cap(Q[0][0], Q[0][1], Q[1][0], Q[1][1], 5, 4.4), cap(Q[1][0], Q[1][1], Q[2][0], Q[2][1], 4.4, 4)), 'r').rim(sd, 2, 'R');
    g.pat((x, y) => ((x * 2 + y * 3) % 7 === 0 ? 'R' : (x + y * 2) % 9 === 0 ? 'j' : null));
    g.F(cap(Q[1][0], Q[1][1], Q[1][0] + sd * 5, Q[1][1] - 6, 1.2), 'r');
    g.F(ell(Q[1][0] + sd * 6, Q[1][1] - 8, 2.6, 1.8), 'l');
  }
  // 줄기 몸통(크림) + 갓 그늘
  g.F(uni(poly([[26, 34 + ty], [82, 34 + ty], [87, 60 + ty], [87, 80 + ty], [21, 80 + ty], [21, 60 + ty]]), ell(CX, 80 + ty, 33, 9)), 's').rim(3, 2, 'S').rim(1, 2, 'T');
  g.sh(ell(CX - 19, 66 + ty, 4, 12), 'n');
  g.sh(box(0, 34 + ty, 108, 3), 'S');
  // 이끼 수염(입 아래)
  const bt = 59 + ty;
  const bz = [];
  for (let i = 0; i <= 8; i++) bz.push([CX - 18 + i * 4.5, bt + 12 + (i & 1 ? 0 : 5) - Math.abs(i - 4) * 0.7]);
  g.F(poly([[CX - 15, bt], [CX + 15, bt], [CX + 19, bt + 5], ...bz.reverse(), [CX - 19, bt + 5]]), 'm').rim(1, 2, 'M');
  g.pat((x, y) => (y > bt + 2 && (x + (y >> 2)) % 4 === 0 ? 'M' : y <= bt + 1 && x % 3 === 0 ? 'v' : null));
  // 얼굴(갓 그늘 아래)
  const ey = 45 + ty + (dead ? 3 : 0);
  if (dead) {
    for (const sd of [-1, 1]) g.rows(mir(sd, 10) - 2 + (sd < 0 ? 0 : 1), ey - 1, ['K...K', '.K.K.', '..K..', '.K.K.', 'K...K']);
  } else {
    for (const sd of [-1, 1]) {
      const x = mir(sd, 10);
      g.F(ell(x, ey, 5, 4.5), 'W');
      g.sh(ell(x - sd, ey + 0.6, 3.4, 3.6), 'e');
      g.sh(ell(x - sd, ey + 1.6, 2, 2.2), 'E');
      g.k(ell(x - sd, ey + 1.2, 1.1, 1.5));
      g.px(x - 2.5, ey - 2, 'W').px(x - 1.5, ey - 2, 'W');
      g.line(mir(sd, 16), ey - 6, mir(sd, 5), ey - 4);
      g.line(mir(sd, 16), ey - 7, mir(sd, 6), ey - 5);
    }
  }
  g.k(box(CX - 21, ey + 5, 5, 2), 'p').k(box(CX + 17, ey + 5, 5, 2), 'p');
  const my = ey + 9;
  if (o.mouth === 'roar' && !dead) {
    g.F(ell(CX, my, 7.5, 4.5), 'o');
    g.sh(ell(CX, my + 3, 5, 2), 'P');
    g.k(box(CX - 5, my - 4, 3, 2), 'W').k(box(CX + 3, my - 4, 3, 2), 'W');
  } else if (o.mouth === 'open' || dead) {
    g.F(ell(CX, my - 1, 5, 3), 'o');
    g.k(box(CX - 3, my - 4, 2, 1), 'W').k(box(CX + 2, my - 4, 2, 1), 'W');
  } else {
    g.path([[CX - 7, my - 3], [CX - 4, my - 1], [CX + 4, my - 1], [CX + 7, my - 3]]);
    g.px(CX - 3, my, 'W').px(CX + 3, my, 'W');
  }
  // 갓: 넓은 반구, 크림 점. windup = 뒤로 젖혀 주름이 보인다, dead = 눈 위로 처진다
  const tilt = pose === 'up' ? 1 : 0;
  const cyc = 31 + (pose === 'down' ? (f & 1) : 0) + ty - tilt * 3 + (dead ? 12 : 0);
  const cry = tilt ? 25 : 28;
  if (tilt) { g.F(ell(CX, cyc + 2, 44, 8), 'g'); g.pat((x) => (x % 3 === 0 ? 'G' : null)); }
  g.F(cut(ell(CX, cyc, 48, cry), box(0, cyc + 1, 108, 60)), 'c').rim(3, 3, 'C').rim(0, 1, 'D').rim(-2, -2, 'd');
  for (const [dx, dy, rx, ry] of [[-26, -14, 7, 5], [0, -21, 8, 5], [26, -14, 7, 5], [-13, -5, 4.5, 3.2], [14, -5, 4.5, 3.2], [-40, -4, 3, 2.4], [40, -4, 3, 2.4]]) {
    g.sh(ell(CX + dx, cyc + dy, rx, ry), 'w');
    g.sh(cut(ell(CX + dx, cyc + dy, rx, ry), ell(CX + dx - 1, cyc + dy - 1, rx, ry)), 'x');
  }
  if (o.mouth === 'roar' && !dead) {
    for (const [dx, dy, r] of [[-26, -21, 5], [0, -27, 4.5], [26, -21, 5], [-40, -10, 3.4], [40, -10, 3.4]]) {
      g.F(fuzz(CX + dx, Math.max(r + 1.5, cyc + dy), r, r * 0.8, 6, 1.4, f), 'y').rim(1, 1, 'Y');
    }
  }
  for (const sd of [-1, 1]) { const Q = pts(sd); leafFist(g, Q[2][0], Q[2][1], sd, pose === 'up' ? 0.95 : pose === 'slam' ? 1.05 : 1); }
  if (o.name === 'slam') for (const [x, y] of [[CX - 38, 84], [CX + 38, 84], [CX - 15, 97], [CX + 16, 97]]) g.F(rock(x, y, 3, 2.4), 'R').rim(1, 1, 'K');
  g.clear(box(0, FOOT + 1, BOSS_W, 3));
  return g.out();
}
const shroomCrown = (o) => {
  const dead = o.name === 'dead', tilt = o.arms === 'up' && !dead ? 1 : 0;
  const cyc = 31 + (o.arms === 'down' && !dead ? (o.f & 1) : 0) + (o.bob || 0) + (dead ? 14 : 0) - tilt * 3;
  return [dead ? CX - 4 : CX, cyc - (tilt ? 25 : 28) + 12, dead ? 1 : 0];
};

/* ======================================================================
   5. 용암 협곡 — 용암 거인 화르륵: 각진 현무암 몸(네모 어깨), 빛나는 마그마 이음매·둥근 가슴 핵, 불꽃 왕관, 바위 주먹
   ====================================================================== */
/* m·M = 마그마 이음매·밑빛, f·F·h·H = 불꽃 왕관(분노 때 이음매는 하얗게 달아오르고 불꽃은 한 단계 더 뜨거운 색) */
const LAVA = {
  K: OUT, W: '#FFFFFF', a: '#33252B', b: '#4A3236', c: '#8E6458', d: '#B88A70',
  m: '#FF8A3D', M: '#FFB347', y: '#FFD84A', Y: '#FFF4B0', g: '#8A7A80', G: '#5E5258', e: '#FFF4B0', E: '#FFB347',
  f: '#FF8A3D', F: '#FFB347', h: '#FFD84A', H: '#FFF4B0',
};
const LAVA_RAGE = {
  ...LAVA, a: '#4A2828', b: '#7A3A34', c: '#A85A48', d: '#D88A60', m: '#FFF4B0', M: '#FFFFFF', y: '#FFFFFF', Y: '#FFFFFF', e: '#FFFFFF', E: '#FFF4B0',
  f: '#FFB347', F: '#FFD84A', h: '#FFF4B0', H: '#FFFFFF',
};
/* 각진 바위 + 왼쪽 위 밝은 면 */
function boulder(g, x, y, rx, ry, sd = 1, glow = false) {
  g.F(rock(x, y, rx, ry, 0.42), 'b').rim(sd * 2, 3, 'a');
  g.sh(poly([[x - rx - 1, y - ry * 0.25], [x - rx * 0.5, y - ry - 1], [x + rx * 0.45, y - ry - 1], [x + rx * 0.1, y - ry * 0.3], [x - rx * 0.35, y + ry * 0.15]]), 'c');
  g.sh(poly([[x - rx * 0.55, y - ry - 1], [x + rx * 0.55, y - ry - 1], [x + rx * 0.4, y - ry + 1.5], [x - rx * 0.4, y - ry + 1.5]]), 'd');
  if (glow) g.rim(0, 1, 'm');   // 아래 가장자리 1px 주황 밑빛(어두운 도로와 떨어져 보이게)
}
/* 빛나는 이음매: 2px(아래 K 그늘 + 주황 + 위 밝은 줄) */
function seamLine(g, P, dead) {
  g.path(P.map(([x, y]) => [x, y + 1]), 'K');
  g.path(P, dead ? 'G' : 'm');
  g.path(P.map(([x, y]) => [x, y - 1]), dead ? 'g' : 'M');
}
function golem(o) {
  const g = canvas();
  const bob = o.bob || 0, lL = o.legL || 0, lR = o.legR || 0, dead = o.name === 'dead', f = o.f || 0;
  const pose = dead ? 'dead' : o.arms;
  const ty = bob + (dead ? 3 : 0);
  // 다리·발(각진 덩이)
  for (const [lx, lift] of [[33, lL], [59, lR]]) {
    g.F(poly([[lx, 80 - lift], [lx + 16, 80 - lift], [lx + 17, 92 - lift], [lx - 1, 92 - lift]]), 'b').rim(3, 0, 'a').rim(-2, 0, 'c');
    seamLine(g, [[lx + 3, 86 - lift], [lx + 8, 89 - lift], [lx + 13, 86 - lift]], dead);
    g.F(poly([[lx - 3, 91 - lift], [lx + 19, 91 - lift], [lx + 21, 101 - lift], [lx - 5, 101 - lift]]), 'b').rim(0, 2, 'a');
    g.sh(box(lx - 3, 91 - lift, 22, 2), 'c');
  }
  // 팔: 어깨 → 팔꿈치 → 주먹
  const J = {
    dead: [[34, 48], [44, 64], [44, 82]], up: [[34, 44], [46, 28], [10, 12]], slam: [[34, 48], [40, 66], [11, 89]],
    spread: [[34, 44], [48, 50], [46, 30]], down: [[34, 46], [43, 60], [42, 76]],
  }[pose];
  const sw = pose === 'down' ? (o.swing || 0) : 0;
  const pts = (sd) => J.map(([x, y], k) => [mir(sd, x), y + ((pose === 'slam' || pose === 'dead') && k === 2 ? 0 : ty) + (k > 0 ? sw * sd * k * 0.8 : 0)]);
  for (const sd of [-1, 1]) {
    const Q = pts(sd);
    g.F(uni(cap(Q[0][0], Q[0][1], Q[1][0], Q[1][1], 7, 6.5), cap(Q[1][0], Q[1][1], Q[2][0], Q[2][1], 6.5, 6)), 'b').rim(sd * 2, 2, 'a').rim(-sd, -1, 'c');
    if (!dead) g.rim(0, 1, 'm');
    seamLine(g, [[Q[1][0] - 3, Q[1][1] - 2], [Q[1][0] + 1, Q[1][1] + 1], [Q[1][0] + 4, Q[1][1] - 1]], dead);
  }
  // 몸통: 각진 사다리꼴(어깨 판 밝게) + 이음매 + 가슴 핵
  g.F(poly([[20, 38 + ty], [88, 38 + ty], [91, 47 + ty], [87, 74 + ty], [79, 84 + ty], [29, 84 + ty], [21, 74 + ty], [17, 47 + ty]]), 'b').rim(3, 3, 'a');
  if (!dead) g.rim(0, 1, 'm');
  g.sh(poly([[21, 39 + ty], [87, 39 + ty], [89, 45 + ty], [19, 45 + ty]]), 'c');
  g.sh(box(22, 39 + ty, 64, 1), 'd');
  g.sh(poly([[19, 47 + ty], [42, 47 + ty], [38, 56 + ty], [22, 62 + ty]]), 'c');
  g.sh(poly([[30, 78 + ty], [78, 78 + ty], [76, 83 + ty], [32, 83 + ty]]), 'a');
  const cy = 58 + ty;
  for (const P of [
    [[CX - 9, cy - 3], [CX - 18, cy - 9], [CX - 24, cy - 7], [CX - 31, cy - 13]],
    [[CX + 9, cy - 3], [CX + 17, cy - 10], [CX + 25, cy - 8], [CX + 31, cy - 14]],
    [[CX - 7, cy + 7], [CX - 14, cy + 14], [CX - 12, cy + 19], [CX - 20, cy + 24]],
    [[CX + 7, cy + 7], [CX + 13, cy + 13], [CX + 11, cy + 18], [CX + 18, cy + 24]],
    [[24, 70 + ty], [33, 66 + ty], [39, 70 + ty]], [[84, 70 + ty], [75, 65 + ty], [69, 69 + ty]],
  ]) seamLine(g, P, dead);
  // 가슴 핵(걷기 1·3에 크게, 외칠 때 하얗게)
  const pulse = !dead && (f & 1) && pose === 'down';
  const white = o.mouth === 'roar' && !dead;
  g.F(ell(CX, cy, 10, 9.5), dead ? 'G' : 'm');
  if (!dead) {
    const big = pulse || white;
    g.sh(ell(CX, cy, big ? 8 : 7, big ? 7.5 : 6.5), 'M');
    g.sh(ell(CX - 0.5, cy - 0.5, big ? 5.5 : 4.5, big ? 5 : 4), 'y');
    g.sh(ell(CX - 1, cy - 1, white ? 3.6 : big ? 2.8 : 2, white ? 3.2 : big ? 2.4 : 1.8), white ? 'W' : 'Y');
  } else g.sh(ell(CX - 1, cy - 1, 5, 4.5), 'g');
  // 어깨 바위(각진 견갑)
  for (const sd of [-1, 1]) {
    const x = mir(sd, 35), y = 40 + ty;
    boulder(g, x, y, 12, 9, sd);
    seamLine(g, [[x - sd * 8, y + 5], [x - sd * 3, y + 2], [x - sd, y + 5], [x + sd * 5, y + 1]], dead);
  }
  // 불꽃 왕관(머리 위) — 혀 다섯, 걸음마다 일렁임, 외칠 때 3px 더 높이
  const hy = 32 + ty;
  if (!dead) {
    const fl = (o.mouth === 'roar' ? 3 : 0);
    const H = [10, 16, 21, 15, 10].map((h, i) => h + fl + ((f + i) & 1 ? 1 : -1));
    const base = hy - 8;
    const out = [[CX - 16, base + 2]];
    H.forEach((h, i) => {
      const x = CX - 12 + i * 6;
      out.push([x + (i < 2 ? -1 : i > 2 ? 1 : 0), Math.max(1, base - h)]);
      if (i < 4) out.push([x + 3, base - h * 0.45]);
    });
    out.push([CX + 16, base + 2]);
    g.F(poly(out), 'f');
    const inner = out.map(([x, y]) => [CX + (x - CX) * 0.68, base + 2 + (y - base - 2) * 0.72]);
    g.sh(poly(inner), 'F');
    const core = out.map(([x, y]) => [CX + (x - CX) * 0.4, base + 2 + (y - base - 2) * 0.45]);
    g.sh(poly(core), 'h');
    g.sh(ell(CX, base - 1, 2.5, 3), 'H');
  } else {
    for (const [x, y, r] of [[CX - 6, hy - 14, 2.5], [CX + 4, hy - 18, 3], [CX - 1, hy - 23, 2.2]]) g.F(ell(x, y, r, r * 0.8), 'g');
  }
  // windup: 모은 주먹이 불꽃 왕관을 가리므로 불꽃 혀 셋이 머리 양옆으로 넘실(가장 무서운 순간에 불이 꺼져 보이지 않게)
  if (pose === 'up') {
    for (const sd of [-1, 1]) {
      const fx = (d) => mir(sd, d), b0 = hy + 3, c0 = fx(19);
      const P2 = [[fx(13), b0], [fx(14), hy - 9], [fx(15), hy - 13], [fx(17), hy - 8], [fx(19), hy - 15], [fx(21), hy - 7], [fx(23), hy - 11], [fx(24.5), hy - 4], [fx(24), b0]];
      g.F(poly(P2), 'f');
      g.sh(poly(P2.map(([x, y]) => [c0 + (x - c0) * 0.62, b0 + (y - b0) * 0.62])), 'F');
      g.sh(ell(c0, b0 - 4, 1.8, 3), 'h');
    }
  }
  // 머리: 작은 바위, 무거운 눈두덩 + 빛나는 눈·입
  g.F(poly([[42, hy - 10], [66, hy - 10], [70, hy - 2], [68, hy + 10], [40, hy + 10], [38, hy - 2]]), 'b').rim(2, 2, 'a');
  g.sh(poly([[42, hy - 10], [56, hy - 10], [50, hy - 5], [39, hy - 3]]), 'c');
  g.sh(box(43, hy - 10, 22, 1), 'd');
  g.k(box(39, hy - 4, 30, 3), 'a');
  if (dead) {
    for (const sd of [-1, 1]) g.rows(mir(sd, 7) - 2 + (sd < 0 ? 0 : 1), hy - 1, ['K...K', '.K.K.', '..K..', '.K.K.', 'K...K']);
  } else {
    for (const sd of [-1, 1]) {
      const x0 = Math.min(mir(sd, 2), mir(sd, 12));
      g.k(poly([[x0, hy - 2], [x0 + 11, hy - 2], [x0 + 11 - (sd < 0 ? 0 : 3), hy + 3], [x0 + (sd < 0 ? 3 : 0), hy + 3]]), 'K');
      g.k(box(x0 + 1, hy - 1, 9, 2), 'e');
      g.k(box(x0 + 3, hy - 1, 4, 1), 'W');
    }
  }
  if (o.mouth === 'roar' && !dead) {
    g.k(box(CX - 9, hy + 3, 18, 6), 'K').k(box(CX - 8, hy + 4, 16, 4), 'M').k(box(CX - 6, hy + 5, 12, 2), 'Y');
    for (let x = CX - 7; x < CX + 8; x += 3) g.px(x, hy + 4, 'K').px(x + 1, hy + 7, 'K');
  } else if (o.mouth === 'open' || dead) {
    g.k(box(CX - 6, hy + 4, 12, 4), 'K').k(box(CX - 5, hy + 5, 10, 2), dead ? 'G' : 'M');
  } else {
    seamLine(g, [[CX - 7, hy + 6], [CX - 3, hy + 5], [CX, hy + 7], [CX + 3, hy + 5], [CX + 7, hy + 6]], dead);
  }
  // 바위 주먹(앞)
  for (const sd of [-1, 1]) {
    const [x, y] = pts(sd)[2];
    boulder(g, x, y, 10.5, 9.5, sd, !dead);
    seamLine(g, [[x + 7 * sd, y - 2], [x + 3 * sd, y + 1], [x + 4 * sd, y + 5]], dead);
    for (let k = -1; k <= 1; k++) g.px(x + k * 4, y + 6, 'a');
  }
  if (o.name === 'slam' || o.name === 'stomp1') {
    for (const [x, y, r] of [[CX - 30, 80, 3], [CX + 30, 80, 3], [CX - 20, 74, 2.2], [CX + 21, 73, 2.2], [CX, 76, 2.6], [CX - 38, 92, 2.4], [CX + 39, 92, 2.4]]) g.F(ell(x, y, r, r * 0.85), 'M').sh(ell(x - 0.6, y - 0.6, r * 0.5, r * 0.5), 'Y');
  }
  g.clear(box(0, FOOT + 1, BOSS_W, 3));
  return g.out();
}
const golemCrown = (o) => {
  const ty = (o.bob || 0) + (o.name === 'dead' ? 3 : 0);
  return o.name === 'dead' ? [CX - 3, 24 + ty, 1] : [CX, 25 + ty, 0];
};

/* ======================================================================
   6. 한밤 놀이공원 — 인형탈 곰곰이: 둥근 귀 둘, 캐러멜 털, 단추 눈(하나는 실에 대롱), 바느질 웃음, 하트 배 조각, 분홍 물방울 나비넥타이, 뿅망치
   ====================================================================== */
const PARK = {
  K: OUT, W: '#FFFFFF', s: '#C98A4E', S: '#A86A3A', n: '#E0A868', N: '#8A522C',
  u: '#F0C27E', U: '#D8A060', y: '#FFE27A', Y: '#E8C040', k: '#6A3E22',
  b: '#FF8FD0', B: '#D860A8', e: '#3A2A4A', E: '#7A6A9A', t: '#FFF1DE',
  h: '#FF8FD0', H: '#D860A8', q: '#FFE27A', Q: '#E8B030', j: '#A6F0E6', J: '#5FC0B4',
  z: '#D8DEE6', r: '#3A1E3A', P: '#FF9FC0', p: '#FFB0C8',
};
/* 분노: 털이 화난 장미색으로(캐러멜에서 확 바뀐다), 나비넥타이는 노랑으로 바꿔 털과 섞이지 않게 */
const PARK_RAGE = {
  ...PARK, s: '#E87AA8', S: '#B8507E', n: '#FFB0CC', N: '#8A3A5E', u: '#FFD6E4', U: '#E8A0BC', k: '#6A2448',
  e: '#5A1E3A', E: '#FFFFFF', b: '#FFE27A', B: '#E8B030',
};
/* 뿅망치: 손잡이 끝(ax, ay) → 머리 가운데(bx, by). 머리 = 손잡이에 수직인 굵은 통(가운데 주름 + 노란 마개) */
function toyHammer(g, ax, ay, bx, by, half = 8, r = 6.5) {
  const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, px = -uy, py = ux;
  g.F(cap(ax, ay, bx - ux * r * 0.7, by - uy * r * 0.7, 2.6), 'j').rim(1, 1, 'J');
  const p0 = [bx - px * half, by - py * half], p1 = [bx + px * half, by + py * half];
  g.F(cap(p0[0], p0[1], p1[0], p1[1], r), 'h');
  for (const [cx, cy] of [p0, p1]) g.sh(ell(cx, cy, r + 0.6, r + 0.6), 'q');
  g.sh(cap(bx - px * (half - 3), by - py * (half - 3), bx + px * (half - 3), by + py * (half - 3), r), 'h');
  for (const t of [-3, 0, 3]) g.k(cap(bx + px * t - ux * (r - 1.5), by + py * t - uy * (r - 1.5), bx + px * t + ux * (r - 1.5), by + py * t + uy * (r - 1.5), 0.6), 'H');
  g.rim(ux > 0.5 ? -1 : 1, 2, 'H');
  g.pat((x, y, k) => { const d = (x + 0.5 - bx) * ux + (y + 0.5 - by) * uy; return d < -r + 2.2 && d > -r + 0.8 ? (k === 'q' ? 'W' : 'p') : k === 'q' && d > r - 2.2 ? 'Q' : null; });
}
function heart(cx, cy, s = 1) { return uni(ell(cx - 5.5 * s, cy - 2 * s, 6 * s, 5.5 * s), ell(cx + 5.5 * s, cy - 2 * s, 6 * s, 5.5 * s), poly([[cx - 11 * s, cy], [cx + 11 * s, cy], [cx, cy + 11 * s]])); }
function teddy(o) {
  const g = canvas();
  const bob = o.bob || 0, lL = o.legL || 0, lR = o.legR || 0, dead = o.name === 'dead', f = o.f || 0;
  const pose = dead ? 'dead' : o.arms;
  const ty = bob + (dead ? 3 : 0);
  // 발·다리
  for (const [fx, lift] of [[40, lL], [68, lR]]) {
    g.F(ell(fx, 87 - lift, 9, 9), 's').rim(2, 1, 'S');
    g.F(ell(fx, 96 - lift, 11.5, 4.8), 's').rim(0, 2, 'S');
    g.sh(ell(fx, 96.5 - lift, 5, 2.4), 'u');
  }
  // 뿅망치 자리 [손잡이 끝 x, y, 머리 x, y, 반길이, 굵기]
  const hy0 = 70 + ty + (o.swing || 0) * 1.5;   // 걸을 때 오른손 높이(망치 손잡이가 5~6px 보이게 머리는 손 21px 아래)
  const hm = {
    dead: [84, 84, 80, 94.5, 8, 5.5], up: [93, 38 + ty, 85, 11, 9, 6.8], slam: [72, 64, 72, 94, 11, 6],
    spread: [99, 38 + ty, 90, 11, 7, 6], down: [93, hy0 - 4, 95, Math.min(94, hy0 + 22), 6, 5.5],
  }[pose];
  // 팔: 어깨 → 손
  const A = {
    dead: [[28, 56], [44, 84]], up: [[28, 52], [40, 12]], slam: [[28, 56], [26, 86]], spread: [[28, 52], [46, 30]], down: [[28, 54], [42, 72]],
  }[pose];
  // 오른손(망치를 쥔 손): windup 왼팔은 귀에서 떨어져 바깥 위로 비스듬히(외칠 때 팔처럼), slam은 손을 올려 손잡이가 보이게
  const R = { up: [92, 30 + ty], slam: [72, 70], spread: [99, 30 + ty], down: [94, hy0] };
  const sw = pose === 'down' ? (o.swing || 0) : 0;
  const handAt = (sd) => {
    if (sd > 0 && R[pose]) return R[pose];
    const [x, y] = A[1];
    return [mir(sd, x), y + (pose === 'slam' || pose === 'dead' ? 0 : ty) + sw * sd * 1.5];
  };
  if (pose === 'down') toyHammer(g, ...hm);
  for (const sd of [-1, 1]) {
    const [hx, hy] = handAt(sd);
    g.F(cap(mir(sd, A[0][0]), A[0][1] + ty, hx, hy, 8.5, 8), 's').rim(sd * 2, 2, 'S');
  }
  // 몸통 + 하트 조각(바느질)
  g.F(ell(CX, 71 + ty, 34, 21), 's').rim(3, 3, 'S').rim(-2, -2, 'n');
  g.f(heart(CX, 67 + ty, 1), 'y');
  g.rim(1, 2, 'Y');
  g.ring(heart(CX, 67 + ty, 1), 'k', 2);
  // 머리 + 귀
  const hy = 31 + ty;
  for (const sd of [-1, 1]) {
    g.F(ell(mir(sd, 21), hy - 18, 10, 9.5), 's').rim(sd * 2, 2, 'S');
    g.sh(ell(mir(sd, 21), hy - 17, 5.5, 5), 'u');
  }
  g.F(ell(CX, hy, 27, 20.5), 's').rim(3, 3, 'S').rim(-2, -2, 'n');
  for (let y = hy - 19; y < hy - 10; y += 2) g.px(CX - 1, y, 'N').px(CX, y + 1, 'N').px(CX + 1, y, 'N');
  // 주둥이 + 코 + 바느질 입
  const my = hy + 9;
  g.F(ell(CX, my, 12.5, 8.5), 'u').rim(1, 2, 'U');
  g.rows(CX - 3, my - 7, ['KKKKKK', '.KKKK.', '..KK..']);
  g.px(CX - 2, my - 7, 'E');
  g.line(CX - 0.5, my - 4, CX - 0.5, my - 2, 'k');
  if (o.mouth === 'roar' && !dead) {
    g.F(ell(CX, my + 2.5, 9.5, 5), 'r');
    g.sh(ell(CX, my + 6, 6, 2), 'P');
    for (let x = CX - 8; x <= CX + 8; x += 2) g.px(x, my - 2 + (Math.abs(x - CX) > 6 ? 1 : 0), 'z').px(x + 1, my + 7 - (Math.abs(x - CX) > 6 ? 1 : 0), 'z');
    g.k(box(CX + 10, my + 1, 3, 4), 'z').px(CX + 11, my + 2, 'K');
  } else if (o.mouth === 'open' || dead) {
    g.F(ell(CX, my + 1.5, 6, 3), 'r');
    for (let x = CX - 5; x <= CX + 5; x += 2) g.px(x, my - 1, 'z');
  } else {
    const sm = [[CX - 8, my - 1], [CX - 5, my + 2], [CX, my + 3], [CX + 5, my + 2], [CX + 8, my - 1]];
    g.path(sm, 'k');
    for (const [x, y] of sm.slice(1, 4)) g.px(x, y + 1, 'k');
  }
  // 단추 눈: 왼쪽은 제자리, 오른쪽은 실에 대롱(걸을 때 좌우로)
  const ey = hy - 3;
  const button = (x, y, r) => {
    g.F(ell(x, y, r, r), 'e');
    g.rim(-1, -1, 'E');
    if (o.eyes === 'dead') { g.line(x - 2, y - 2, x + 2, y + 2, 't').line(x - 2, y + 2, x + 2, y - 2, 't'); return; }
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.px(x + dx, y + dy, 'K');
    g.px(x, y, 't');
  };
  button(mir(-1, 11), ey, 5);
  const swing = dead ? 0 : pose === 'down' ? [2, 0, -2, 0][f % 4] : pose === 'spread' ? 3 : pose === 'up' ? -1 : 1;
  const dxE = mir(1, 11) + swing, dyE = ey + 9;
  g.k(ell(mir(1, 11), ey, 3, 3), 'u').ring(ell(mir(1, 11), ey, 3, 3), 'k', 2);   // 단추가 떨어진 자리 = 덧댄 천(구멍이 아니다)
  g.line(mir(1, 11), ey, dxE, dyE - 4, 't');
  button(dxE, dyE, 4.4);
  for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) g.px(mir(sd, 17 - i * 2.2), ey - 9 + i, 'k');
  g.k(box(CX - 22, hy + 4, 5, 2), 'p').k(box(CX + 18, hy + 4, 5, 2), 'p');
  // 나비넥타이(분홍 + 흰 물방울)
  const bty = 52 + ty;
  for (const sd of [-1, 1]) {
    g.F(poly([[CX + sd * 2, bty], [mir(sd, 15), bty - 6], [mir(sd, 16), bty + 7]]), 'b').rim(0, 2, 'B');
    g.px(mir(sd, 10), bty - 1, 'W').px(mir(sd, 12), bty + 3, 'W').px(mir(sd, 7), bty + 2, 'W');
  }
  g.F(ell(CX, bty + 0.5, 3.5, 3.5), 'B');
  // 손(앞)
  const paw = (sd) => { const [hx, hy2] = handAt(sd); g.F(ell(hx, hy2 + 1, 8, 7.5), 's').rim(sd * 2, 2, 'S'); g.sh(ell(hx, hy2 + 4, 4.5, 3), 'u'); };
  if (pose === 'down') { paw(-1); paw(1); } else { paw(-1); if (pose !== 'up' && pose !== 'slam') paw(1); toyHammer(g, ...hm); if (pose === 'up' || pose === 'slam') paw(1); }
  if (o.name === 'slam') for (const [x, y] of [[CX - 2, 80], [CX + 34, 82], [CX + 18, 76]]) g.rows(x - 2, y - 2, ['..q..', '.qWq.', 'qWWWq', '.qWq.', '..q..']);
  if (dead) for (const [x, y, r] of [[CX - 30, 50 + ty, 4], [CX + 22, hy - 22, 3.5], [CX + 26, 64 + ty, 3.5]]) g.F(fuzz(x, y, r, r * 0.85, 6, 1.4), 'W').rim(1, 1, 'z');
  g.clear(box(0, FOOT + 1, BOSS_W, 3));
  return g.out();
}
const teddyCrown = (o) => {
  const ty = (o.bob || 0) + (o.name === 'dead' ? 3 : 0);
  return o.name === 'dead' ? [CX - 4, 17 + ty, 1] : [CX, 15 + ty, 0];
};

/* ---------------- 자세(art.js BOSS_POSES와 같은 이름·순서) ---------------- */
const POSES = [
  { name: 'walk0', arms: 'down', swing: 2, legL: 3, bob: 0, f: 0 },
  { name: 'walk1', arms: 'down', swing: 0, bob: 1, f: 1 },
  { name: 'walk2', arms: 'down', swing: -2, legR: 3, bob: 0, f: 2 },
  { name: 'walk3', arms: 'down', swing: 0, bob: 1, f: 3 },
  { name: 'windup', arms: 'up', mouth: 'open', bob: -1, f: 0 },
  { name: 'slam', arms: 'slam', mouth: 'open', bob: 3, f: 0 },
  { name: 'roar0', arms: 'spread', mouth: 'roar', bob: 0, f: 0 },
  { name: 'roar1', arms: 'spread', mouth: 'roar', bob: -1, f: 1 },
  { name: 'stomp0', arms: 'down', swing: 3, legL: 6, mouth: 'open', bob: -1, f: 0 },
  { name: 'stomp1', arms: 'slam', mouth: 'roar', bob: 2, f: 1 },
  { name: 'dead', arms: 'spread', mouth: 'open', eyes: 'dead', bob: 2, f: 0 },
];

/* 시트: 프레임은 한 장씩 처음 읽을 때 만든다(시작이 느려지지 않게 — 그 지역에 갈 때 아틀라스가 굽는다).
   한 번에 11장을 다 그리지 않는다: 아틀라스는 쉬는 틈에 한 장씩 굽으므로, 판 중에 다음 지역을 구워도 긴 멈춤이 없다 */
function bossSheet(pal, rage, draw, detail) {
  const cache = new Array(POSES.length);
  const frames = [];
  POSES.forEach((o, i) => Object.defineProperty(frames, i, { enumerable: true, get: () => cache[i] || (cache[i] = draw(o)) }));
  return { pal, frames, lod: [1, 0.75, 0.5, 0.33], flash: true, alts: { rage }, detail };
}

/* ---------------- 왕관(정예 = 쇠 가시관 + 지역색 깃털, 대왕 = 금관 + 보석). 프레임 0 = 바로, 1 = 비뚤어짐(쓰러질 때) ---------------- */
/* 정예 테 = 짙은 쇳빛(흰 털·크림 줄무늬 위에서도 보이게) + 위 1px 밝은 줄. 깃털 = 지역색이지만 금·노랑은 대왕 전용이라 쓰지 않는다 */
const ELITE_PAL = { K: OUT, W: '#FFFFFF', i: '#9AA2B0', I: '#6E7586', J: '#4A4F5E', l: '#D4D9E2', p: '#B79BE0', P: '#8A6CC0', q: '#E0D4F6' };
const plume = (c, C, q) => ({ ...ELITE_PAL, p: c, P: C, q });
const CW = 24, CH = 14;
function eliteCrown(tilt) {
  if (tilt) return shear(eliteCrown(false));
  const g = canvas(CW, CH);
  const T = (pts) => pts;
  const P = (x, y) => T([[x, y]])[0];
  // 깃털(왼쪽 뒤에서 솟아 휜다, 지역색) — 안쪽 테두리 없이(아틀라스 외곽선만)
  g.f(uni(...[[3.4, 9.5, 2.3], [2.7, 6.6, 2.5], [3.3, 3.8, 2.3], [5, 1.8, 1.6]].map(([x, y, r]) => { const [px, py] = P(x, y); return ell(px, py, r, r); })), 'p');
  g.rim(1, 1, 'P').rim(-1, -1, 'q');
  // 가시 셋(왼쪽 밝게, 오른쪽 어둡게)
  for (const [x, top, w] of [[12, 1.2, 3.4], [7, 4.2, 2.6], [17, 4.2, 2.6]]) {
    g.f(poly(T([[x - w, 9.6], [x + w, 9.6], [x + 0.6, top], [x - 0.6, top]])), 'I');
    g.rim(1, 0, 'J').rim(-1, 0, 'i');
  }
  // 테: 위 밝은 줄, 아래 그늘, 못, 가운데 지역색 보석
  g.f(poly(T([[3.5, 9], [21.5, 9], [21.5, 13], [3.5, 13]])), 'I');
  g.rim(0, 1, 'J').rim(0, -1, 'l');
  g.path(T([[4, 8.6], [21, 8.6]]).map(([x, y]) => [x, y]), 'K');
  for (const x of [6, 18]) { const [px, py] = P(x, 11); g.px(px, py, 'J').px(px - 1, py - 1, 'W'); }
  { const [px, py] = P(12, 11); g.k(ell(px, py, 2.2, 1.9), 'K'); g.k(ell(px, py, 1.5, 1.2), 'p'); g.px(px - 1, py - 1, 'W'); }
  return g.out();
}
const KING_PAL = { K: OUT, W: '#FFFFFF', y: '#FFD84A', Y: '#FFF09A', d: '#D08A12', g: '#FF8FD0', G: '#D860A8', t: '#A6F0E6', T: '#4FBFB2' };
function kingCrown(tilt) {
  if (tilt) return shear(kingCrown(false));
  const g = canvas(CW, CH);
  const T = (pts) => pts;
  const P = (x, y) => T([[x, y]])[0];
  // 금관: 봉우리 다섯(가운데가 가장 높다) + 띠, 안쪽 테두리 없이
  const tips = [[2, 4], [7, 2.6], [12, 1.4], [17, 2.6], [22, 4]];
  const body = [[1.5, 13], [1.5, 4.6]];
  tips.forEach(([x, y], i) => { if (i) body.push([x - 2.5, 8.2]); body.push([x, y + 0.6]); });
  body.push([22.5, 4.6], [22.5, 13]);
  g.f(uni(poly(T(body)), ...tips.map(([x, y]) => { const [px, py] = P(x, y); return ell(px, py, i2(x) ? 1.9 : 1.5, i2(x) ? 1.9 : 1.5); })), 'y');
  g.rim(1, 1, 'd').rim(-1, -1, 'Y');
  g.sh(poly(T([[1, 9.4], [23, 9.4], [23, 13], [1, 13]])), 'y');
  g.path(T([[2, 9], [22, 9]]), 'd');
  g.path(T([[2, 12], [22, 12]]), 'd');
  { const [px, py] = P(12, 1.4); g.k(ell(px, py, 1.8, 1.8), 'g'); g.px(px - 1, py - 1, 'W'); }
  for (const [x, y] of [[2, 4], [7, 2.6], [17, 2.6], [22, 4]]) { const [px, py] = P(x, y); g.px(px - 1, py - 1, 'W'); }
  { const [px, py] = P(12, 10.6); g.k(ell(px, py, 2.6, 2.1), 'G'); g.k(ell(px - 0.4, py - 0.4, 1.8, 1.4), 'g'); g.px(px - 1, py - 1, 'W'); }
  for (const xx of [6, 18]) { const [px, py] = P(xx, 10.6); g.k(ell(px, py, 1.6, 1.5), 'T'); g.k(ell(px - 0.3, py - 0.3, 1, 1), 't'); }
  return g.out();
}
const i2 = (x) => x === 12;
/* 비뚤어진 왕관(쓰러질 때): 똑바른 격자를 줄마다 밀어 기울인다(돌리면 도트가 깨진다) */
function shear(rows) {
  const w = rows[0].length;
  return rows.map((r, y) => { const d = Math.round((rows.length - 1 - y) * 0.3) - 2; return d > 0 ? ('.'.repeat(d) + r).slice(0, w) : (r.slice(-d) + '.'.repeat(-d)); });
}

/* ======================================================================
   내보내기
   ====================================================================== */
// A41: exact candidate material colors over the original pose mask.
const OGRE_MATERIAL = [",F\"x-C\"z-F#x-S*0.C\"z.Q00/L\"5/R100J&50T#00`%01I*51d\"02H'52Q#53G(54K$54R$64\\$15L\"65Q&65Z'16K$66P'66X\"06Y)17O'67W\"07Z'18Q%68W\"08[$19V\"09[#19j\"1:[\"1:i#1;B#0;i$1<B#0<F\"1<i$1=A%0=F\"1=i%1>A&0>F\"1>h\"0>j$1?B$0?W$3?i\"0@B$0@T(3AD#1AG\"1AR+3BB\"0BD%1BQ+3CC\"0CO)3CY\"2Cc#3DN)3DZ\"2D`'3EL\"3EO'3E[\"2Ea%3FL$3FR#3Fb$3GE\"0GG#1GK#3Gd%2G|%3HE\"0HH\"1HK$3Hb(2Hv$5H}$3I/%0IL#3Ia(2Iu$5I#2J-(0JL#3J`(2Jt$5J$2K,*0KM\"3KQ\"3KS#3K^$2Kb%2Ky$6K~\"3K$2L,(0L5\"1LN\"2LR\"3LT#3L\\'2Lc#2Lx$6L}$3L$2M+'0M5#1MO%2MS\"3MU#3MX,2Mi\"4Mw$6M}$3M#2N+&0N6\"1NQ22Ng&4N|$3N#2O*&0O5$1OS.2Of)4Ot#3Oz&3O#2P*&0P4%1PB)iPW&2Pd)4Ps$3Pw(3P#2Q*%0Q4%1Q@+iQb*4Qs$3Qx%3Q$2R)&0R3&1R?*iRJ#gR`+4Rt#3Ry\"3R$2S)%0S2'1S?(iSG(gS_*4Sv,2T)%0T2&1T>'iTF)gT`(4Tv+2U)%0U2&1U:#4U>&iUE(gUb#4Ux'2V)$0V1&1V9%4V?$iVD(gVR,0Vs\"7W)$0W1&1W9%4WA\"gWD'gWS-0Wt\"7X)$0X1%1X8'4XA)gXU-0Xt\"7X\"0Y)$0Y1%1Y8&4YB'gYa\"0Yt#7Yz'0Z,#1Z1$1Z8%4Z=$7ZO&5ZX%1Zb\"1Zg#7Zt#7Zz'0[,)1[7%4[<'7[N&5[X(1[c\"1[h$7[t$7[z&0[\"1\\,)1\\7#4\\;(7\\M%5\\Z(1\\c\"1\\j$7\\t$7\\z#0\\~&1]2\"1];'7]I#0]S%6]`#1]c#1]m#7]t$7]z#0]}'1^;%7^I#0^Q&6^c#1^o\"7^t$7^z#0^}&1_:$7_A\"8_H#0_P&6_Y(3_i%8_s%7_z\"0_}&1`:\"7`?$8`H#0`L\"1`W-3`i'8`s%7`}%1a=&8aH\"0aL#1aU.3ai#8an$8at$7a}$1b&\"3b;)8bH\"0bL#1bQ,3bb#2bi$8bq\"8b}\"1c%#3c.&5c:*8cC#9cH\"0cK#1cW%3cb%2ci$8cr\"9d%$3d-&5d9)8dD\"9dH\"0dK#1da&2di$8dq%9e$&3e,&5e9'8eD\"9eI\"0eK\"1eT'2e`&2ei$8ep&9f$&3f1%6f>)9fK\"1f[+2fl\"9fp&9g$%3g0&6g=*9gK\"1g](2gl*9h$%3h/&6h<+9h^&2hl)9i$$3i<\"9iq\"9j$$3k$$3k/%3l$$3l0#3m%#3m0\"2n&\"3n.*2o'02p(-2q*)2qc$lrb&ls[#ls`(ltg#kub#kuf%kv^\"kv`#kvc(k{I'c|B-c}@-c~L'a~e'cG,a^-cC.a\\-ch'ac,a_.a","-F\"x.C\"z.F#x.S*0/C\"z/Q000L\"50R101J&51T#01`%02I*52d\"03H'53Q#54G(55K$55R$65\\$16L\"66Q&66Z'17K$67P'67X\"07Y)18O'68W\"08Z'19Q%69W\"09[$1:V\"0:[#1:j\"1;[\"1;i#1<B#0<i$1=B#0=F\"1=i$1>A%0>F\"1>i%1?A&0?F\"1?h\"0?j$1@B$0@W$3@i\"0AB$0AT(3BD#1BG\"1BR+3CB\"0CD%1CQ+3DC\"0DO)3DY\"2Dc#3EN)3EZ\"2E`'3FL\"3FO'3F[\"2Fa%3GL$3GR#3Gb$3HE\"0HG#1HK#3Hd%2H|%3IE\"0IH\"1IK$3Ib(2Iv$5I}$3JL#3Ja(2Ju$5J#2KL#3K`(2Kt$5K$2L/%0LM\"3LQ\"3LS#3L^$2Lb%2Ly$6L~\"3L$2M-(0MN\"2MR\"3MT#3M\\'2Mc#2Mx$6M}$3M$2N,*0NO%2NS\"3NU#3NX,2Ni\"4Nw$6N}$3N#2O,(0O5\"1OQ22Og&4O|$3O#2P+'0P5#1PS.2Pf)4Pt#3Pz&3P#2Q+&0Q4$1QB)iQW&2Qd)4Qs$3Qw(3Q#2R*&0R4%1R@+iRb*4Rs$3Rx%3R$2S*&0S3&1S?*iSJ#gS`+4St#3Sy\"3S$2T*%0T2'1T?(iTG(gT_*4Tv,2U)&0U2&1U>'iUF)gU`(4Uv+2V)%0V2&1V:#4V>&iVE(gVb#4Vx'2W)%0W1&1W9%4W?$iWD(gWR,0Ws\"7X)%0X1&1X9%4XA\"gXD'gXS-0Xt\"7Y)$0Y1%1Y8'4YA)gYU-0Yt\"7Y\"0Z)$0Z1%1Z8&4ZB'gZa\"0Zt#7Zz'0[)$0[1$1[8%4[=$7[O&5[X%1[b\"1[g#7[t#7[z'0\\)$0\\1$1\\7%4\\<'7\\N&5\\X(1\\c\"1\\h$7\\t$7\\z&0\\\"1])$0]1$1]7#4];(7]M%5]Z(1]c\"1]j$7]t$7]z#0]~&1^,#1^1$1^;'7^I#0^S%6^`#1^c#1^m#7^t$7^z#0^}'1_,)1_;%7_I#0_Q&6_c#1_o\"7_t$7_z#0_}&1`,)1`:$7`A\"8`H#0`P&6`Y(3`i%8`s%7`z\"0`}&1a2\"1a:\"7a?$8aH#0aL\"1aW-3ai'8as%7a}%1b=&8bH\"0bL#1bU.3bi#8bn$8bt$7b}$1c;)8cH\"0cL#1cQ,3cb#2ci$8cq\"8c}\"1d:*8dC#9dH\"0dK#1dW%3db%2di$8dr\"9e9)8eD\"9eH\"0eK#1ea&2ei$8eq%9f&\"3f9'8fD\"9fI\"0fK\"1fT'2f`&2fi$8fp&9g%#3g.&5g>)9gK\"1g[+2gl\"9gp&9h%$3h-&5h=*9hK\"1h](2hl*9i$&3i,&5i<+9i^&2il)9j$&3j1&6j<\"9jq\"9k$%3k0&6l$%3l/&6m$$3n$$3o$$3o/%3p$$3p0#3q%#3q0\"2r&\"3r.*2rI$lrc$ls'02sH&lsb#lse#lt(-2u*)2uF\"kuK&kug#kvK%kvb#kvi\"k~I'c~e'cB-c^-c@-c\\-cL'ah'aG,ac,aC.a_.a",",F\"x-C\"z-F#x-S*0.C\"z.Q00/L\"5/R100J&50T#00`%01I*51d\"02H'52Q#53G(54K$54R$64\\$15L\"65Q&65Z'16K$66P'66X\"06Y)17O'67W\"07Z'18Q%68W\"08[$19V\"09[#19j\"1:[\"1:i#1;B#0;i$1<B#0<F\"1<i$1=A%0=F\"1=i%1>A&0>F\"1>h\"0>j$1?B$0?W$3?i\"0@B$0@T(3AD#1AG\"1AR+3BB\"0BD%1BQ+3CC\"0CO)3CY\"2Cc#3DN)3DZ\"2D`'3EL\"3EO'3E[\"2Ea%3FL$3FR#3Fb$3GE\"0GG#1GK#3Gd%2G|%3HE\"0HH\"1HK$3Hb(2Hv$5H}$3IL#3Ia(2Iu$5I#2JL#3J`(2Jt$5J$2KM\"3KQ\"3KS#3K^$2Kb%2Ky$6K~\"3K$2LN\"2LR\"3LT#3L\\'2Lc#2Lx$6L}$3L$2M/%0MO%2MS\"3MU#3MX,2Mi\"4Mw$6M}$3M#2N-(0NQ22Ng&4N|$3N#2O,*0OS.2Of)4Ot#3Oz&3O#2P,(0P4#1PB)iPW&2Pd)4Ps$3Pw(3P#2Q+'0Q4$1Q@+iQb*4Qs$3Qx%3Q$2R+&0R3%1R?*iRJ#gR`+4Rt#3Ry\"3R$2S*&0S2&1S?(iSG(gS_*4Sv,2T*&0T2&1T>'iTF)gT`(4Tv+2U*%0U2&1U:#4U>&iUE(gUb#4Ux'2V)&0V1&1V9%4V?$iVD(gVR,0Vs\"7W)%0W1&1W9%4WA\"gWD'gWS-0Wt\"7X)%0X1%1X8'4XA)gXU-0Xt\"7X\"0Y)%0Y1%1Y8&4YB'gYa\"0Yt#7Yz'0Z)$0Z1$1Z8%4Z=$7ZO&5ZX%1Zb\"1Zg#7Zt#7Zz'0[)$0[1$1[7%4[<'7[N&5[X(1[c\"1[h$7[t$7[z&0[\"1\\)$0\\1$1\\7#4\\;(7\\M%5\\Z(1\\c\"1\\j$7\\t$7\\z#0\\~&1])$0]1$1];'7]I#0]S%6]`#1]c#1]m#7]t$7]z#0]}'1^)$0^1$1^;%7^I#0^Q&6^c#1^o\"7^t$7^z#0^}&1_)$0_1$1_:$7_A\"8_H#0_P&6_Y(3_i%8_s%7_z\"0_}&1`,#1`2#1`:\"7`?$8`H#0`L\"1`W-3`i'8`s%7`}%1a,&1a2#1a=&8aH\"0aL#1aU.3ai#8an$8at$7a}$1b,)1b;)8bH\"0bL#1bQ,3bb#2bi$8bq\"8b}\"1c2\"1c:*8cC#9cH\"0cK#1cW%3cb%2ci$8cr\"9d9)8dD\"9dH\"0dK#1da&2di$8dq%9e9'8eD\"9eI\"0eK\"1eT'2e`&2ei$8ep&9f>)9fK\"1f[+2fl\"9fp&9g=*9gK\"1g](2gl*9h&\"3h<+9h^&2hl)9i%#3i.&5i<\"9iq\"9j%$3j-&5k$&3k,&5l$&3l1&6m$%3m0&6n$%3n/&6o$$3p$$3q$$3q/%3qI$lr$$3r0#3rH&ls%#3s0\"2sC$lsH'lt&\"3t.*2tF\"ktK&ku'02uF#kuK'kv(-2vF%kvL%kw*)2{e'c|^-c}\\-c~I'c~h'aB-cc,a@-c_.aL'aG,aC.a","-F\"x.C\"z.F#x.S*0/C\"z/Q000L\"50R101J&51T#01`%02I*52d\"03H'53Q#54G(55K$55R$65\\$16L\"66Q&66Z'17K$67P'67X\"07Y)18O'68W\"08Z'19Q%69W\"09[$1:V\"0:[#1:j\"1;[\"1;i#1<B#0<i$1=B#0=F\"1=i$1>A%0>F\"1>i%1?A&0?F\"1?h\"0?j$1@B$0@W$3@i\"0AB$0AT(3BD#1BG\"1BR+3CB\"0CD%1CQ+3DC\"0DO)3DY\"2Dc#3EN)3EZ\"2E`'3FL\"3FO'3F[\"2Fa%3GL$3GR#3Gb$3HE\"0HG#1HK#3Hd%2H|%3IE\"0IH\"1IK$3Ib(2Iv$5I}$3JL#3Ja(2Ju$5J#2KL#3K`(2Kt$5K$2L/%0LM\"3LQ\"3LS#3L^$2Lb%2Ly$6L~\"3L$2M-(0MN\"2MR\"3MT#3M\\'2Mc#2Mx$6M}$3M$2N,*0NO%2NS\"3NU#3NX,2Ni\"4Nw$6N}$3N#2O,(0O5\"1OQ22Og&4O|$3O#2P+'0P5#1PS.2Pf)4Pt#3Pz&3P#2Q+&0Q4$1QB)iQW&2Qd)4Qs$3Qw(3Q#2R*&0R4%1R@+iRb*4Rs$3Rx%3R$2S*&0S3&1S?*iSJ#gS`+4St#3Sy\"3S$2T*%0T2'1T?(iTG(gT_*4Tv,2U)&0U2&1U>'iUF)gU`(4Uv+2V)%0V2&1V:#4V>&iVE(gVb#4Vx'2W)%0W1&1W9%4W?$iWD(gWR,0Ws\"7X)%0X1&1X9%4XA\"gXD'gXS-0Xt\"7Y)$0Y1%1Y8'4YA)gYU-0Yt\"7Y\"0Z)$0Z1%1Z8&4ZB'gZa\"0Zt#7Zz'0[)$0[1$1[8%4[=$7[O&5[X%1[b\"1[g#7[t#7[z'0\\)$0\\1$1\\7%4\\<'7\\N&5\\X(1\\c\"1\\h$7\\t$7\\z&0\\\"1])$0]1$1]7#4];(7]M%5]Z(1]c\"1]j$7]t$7]z#0]~&1^,#1^1$1^;'7^I#0^S%6^`#1^c#1^m#7^t$7^z#0^}'1_,)1_;%7_I#0_Q&6_c#1_o\"7_t$7_z#0_}&1`,)1`:$7`A\"8`H#0`P&6`Y(3`i%8`s%7`z\"0`}&1a2\"1a:\"7a?$8aH#0aL\"1aW-3ai'8as%7a}%1b=&8bH\"0bL#1bU.3bi#8bn$8bt$7b}$1c;)8cH\"0cL#1cQ,3cb#2ci$8cq\"8c}\"1d:*8dC#9dH\"0dK#1dW%3db%2di$8dr\"9e9)8eD\"9eH\"0eK#1ea&2ei$8eq%9f&\"3f9'8fD\"9fI\"0fK\"1fT'2f`&2fi$8fp&9g%#3g.&5g>)9gK\"1g[+2gl\"9gp&9h%$3h-&5h=*9hK\"1h](2hl*9i$&3i,&5i<+9i^&2il)9j$&3j1&6j<\"9jq\"9k$%3k0&6l$%3l/&6m$$3n$$3o$$3o/%3p$$3p0#3q%#3q0\"2r&\"3r.*2rI$lrc$ls'02sH&lsb#lse#lt(-2u*)2uF\"kuK&kug#kvK%kvb#kvi\"k~I'c~e'cB-c^-c@-c\\-cL'ah'aG,ac,aC.a_.a","&v%3'v'3(:%5(p%5(w'3)0#3)8'5)n'5)}\"2*/%3*7(5*m(5*}#2+/&3+7&5+>$6+m&5+t$6+}#2,.'3,7$5,<&6,S*0,m$5,r&6,y\"3,}$2-.&3-:(6-Q00-p(6-y#3-}$2..%3.:'6.L\"5.R10.k\"3.p'6.x%3.|%2/.%3/:%6/J&5/T#0/`%0/j$3/p%6/w&3/}$20.$30I*50d\"00j$30v&30}$21.$31H'51Q#51j$31t'31|%22/#32<\"32G(52k#32q'32x\"32|$23/#33K$53R$63\\$13k#33r'33z&240\"34:\"24<\"24L\"64Q&64Z'14l\"34t\"34x\"24z%251125K$65P'65X\"05Y)15m1262.26O'66W\"06Z'16n.274+27Q%67W\"07[$17p+28V\"08[#18j\"19[\"19i#1:B#0:i$1;3%0;B#0;F\"1;i$1;y$t<2&0<A%0<F\"1<i%1<y$t=2'0=A&0=F\"1=h\"0=j$1=y$t>1&0>6\"1>B$0>W$3>i\"0>z\"t>}\"o?1&0?7#1?B$0?U'3?z\"t?}#o@1%0@8#1@D#1@G\"1@X%3@{\"t@~\"oA0&0A9\"1AB\"0AD%1AY#3A{\"tA~\"oA\"AB0%0BC\"0BY\"2Bc#3B|\"tB\"oC0%0C`'3C|\"tC\"oD0%0Da%3D}\"tD\"oE0$0E;#1EK\"3Eb$3Er\"0E}\"tE\"oF0$0F;#1FE\"0FG#1FK#3Fd%2Fs\"0F~\"tF\"oG0$0G:%1GE\"0GH\"1GK$3Gb(2Gp$0G~\"tG\"oG\"wH0$0H:%1HK%3H_\"3Ha(2Hp#0Hs$1H\"tH\"oH\"AH#wI0$0I:%1IL#3I^#3Ia'2Ip#0Is$1I{\"CI\"tI\"oI\"AI$wJ0$0J9&1JL#3Jb%2Jp$0Js%1J#tJ#oJ#wK1#0K8&1KN\"2Kb$2Kq#0Kt$1K\"tK\"oK\"oK#wL1#0L7'1LO%2Lb#2Li\"4Lq#0Lu\"1L$oL\"wM1#0M6'1MQ$2Mg&4Mr\"0M$oN2\"0N5(1Nf)4Nr\"0N#oO2#0O4(1OB)iOd)4Os\"0Ou#1O\"DP4'1P@+iPb*4Pp\"4Pt%1Q4&1Q?*iQJ#gQ`+4Qu%1R5#1R?(iRG(gR_*4Rr\"7S>'iSF)gS`(4T:#4T>&iTE(gTb#4Ts\"7U9%4U?$iUD(gUR,0Us#7V9%4VA\"gVD'gVS-0Vt\"7W8'4WA)gWU-0Wt#7X8&4XB'gXa\"0Xt#7Y8%4Y=$7YO&5YX%1Yb\"1Yg#7Yt#7Z7%4Z<'7ZN&5ZX(1Zc\"1Zh$7Zt$7[7#4[;(7[M%5[Z(1[c\"1[j$7[t$7\\;'7\\I#0\\S%6\\`#1\\c#1\\m#7\\t$7];%7]I#0]Q&6]c#1]o\"7]t$7^:$7^A\"8^H#0^P&6^Y(3^i%8^s%7_:\"7_?$8_H#0_L\"1_W-3_i'8_s%7`=&8`H\"0`L#1`U.3`i#8`n$8`t$7a;)8aH\"0aL#1aQ,3ab#2ai$8aq\"8b:*8bC#9bH\"0bK#1bW%3bb%2bi$8br\"9c9)8cD\"9cH\"0cK#1ca&2ci$8cq%9d9'8dD\"9dI\"0dK\"1dT'2d`&2di$8dp&9e>)9eK\"1e[+2el\"9ep&9f=*9fK\"1f](2fl*9g<+9g^&2gl)9h<\"9hq\"9pI$lpc$lqH&lqb&lrC$lrH'lr[#lr`(lsC$lsG\"lsI#lsN#ks[#ls^)lsh\"ktF#ktK'ktb#ktf%kuF%kuL&ku]#ku`#kuc)kvF&kvL%kv^-k~I'c~e'cB-c^-c@-c\\-cL'ah'aG,ac,aC.a_.a","/F\"x0C\"z0F#x0S*01C\"z1Q002L\"52R103J&53T#03`%04I*54d\"05H'55Q#56G(57K$57R$67\\$18L\"68Q&68Z'19K$69P'69X\"09Y)1:O'6:W\"0:Z'1;Q%6;W\"0;[$1<V\"0<[#1<j\"1=[\"1=i#1>B#0>i$1?B#0?F\"1?i$1@A%0@F\"1@i%1AA&0AF\"1Ah\"0Aj$1BB$0BW$3Bi\"0CB$0CU'3DD#1DG\"1DX%3EB\"0ED%1EY#3FC\"0FY\"2Fc#3G`'3Ha%3IK\"3Ib$3JE\"0JG#1JK#3Jd%2KE\"0KH\"1KK$3Kb(2LK%3L_\"3La(2ML#3M^#3Ma'2NL#3Nb%2ON\"2Ob$2PO%2Pb#2Pi\"4QQ$2Qg&4Rf)4SB)iSd)4T@+iTb*4Tp\"4U?*iUJ#gU`+4V?(iVG(gV_*4Vr\"7W>'iWF)gW`(4X1\"0X:#4X>&iXE(gXb#4Xs\"7Xz$0Y/#0Y9%4Y?$iYD(gYR,0Ys#7Yy'0Z.$0Z9%4ZA\"gZD'gZS-0Zt\"7Zy'0[-%0[8'4[A)g[U-0[t#7[y%0[#1\\-%0\\3#1\\8&4\\B'g\\a\"0\\t#7\\y#0\\\"1],&0]2#1]8%4]=$7]O&5]X%1]b\"1]g#7]t#7]z\"0]#1^,&0^1$1^7%4^<'7^N&5^X(1^c\"1^h$7^t$7^z#0^#1_,%0_1$1_7#4_;(7_M%5_Z(1_c\"1_j$7_t$7_z#0_#1`+&0`1$1`;'7`I#0`S%6``#1`c#1`m#7`t$7`z#0`$1a+%0a1$1a;%7aI#0aQ&6ac#1ao\"7at$7az$0a$1b+%0b1$1b:$7bA\"8bH#0bP&6bY(3bi%8bs%7bz$0b$1c+%0c2#1c:\"7c?$8cH#0cL\"1cW-3ci'8cs%7cz$0c$1d+$0d2#1d=&8dH\"0dL#1dU.3di#8dn$8dt$7dz$0d%1e+$0e2#1e;)8eH\"0eL#1eQ,3eb#2ei$8eq\"8ez$0e%1f+$0f3\"1f:*8fC#9fH\"0fK#1fW%3fb%2fi$8fr\"9fz$0f%1g+$0g4\"1g9)8gD\"9gH\"0gK#1ga&2gi$8gq%9gy%0g~&1h,#0h4\"1h9'8hD\"9hI\"0hK\"1hT'2h`&2hi$8hp&9hy%0h~%1i,#0i5\"1i>)9iK\"1i[+2il*9ix&0i}&1j,#0j4#1j=*9jK\"1j](2jl*9jx%0j}&1k-\"0k3%1k<+9k^&2kl(9kx$0k|&1l-#0l1'1l<\"9lx\"0l|&1m/)1m|%1n/(1n{%1o1%1ps%3qk&5qt&3ri'5s4#3s<(5si%5sy#2t3%3t;(5to%6ty#2u2'3u:'5um'6uu#3uy$2v2'3v@'6vg\"3vl&6vt%3vx%2w1'3w>(6wf$3ws%3wy$2x1&3x=(6xf$3xq&3xy$2y1%3yg#3yl*3yx$2z1%3zg#3zm(3zw%2z#t{2#3{>%3{o#3{u&2{~%t|2#3|?\"3|i12|~$t|\"o}4\"2}=$2}k-2}\"t}$o~432~K%c~m)2~%o6/2I&c^+c#o9)2H%c\\-c\"AN%ah$a#wM&ac*a$wL%a_.a$w","(\"A)\"t)\"A*\"t*\"o*\"A*\"w+\"t+\"o+\"w,F\"x,\"t,#o,\"w-C\"z-F#x-S*0-\"t-\"o-\"w.C\"z.Q00.\"t.\"o/L\"5/R10/\"t/\"o0J&50T#00`%00#t0\"o1I*51d\"01\"t1\"o2H'52Q#52\"t2\"o3G(53\"t3\"o4K$54R$64\\$14\"t4#o5L\"65Q&65Z'15\"o6K$66P'66X\"06Y)16\"o7O'67W\"07Z'18Q%68W\"08[$19V\"09[#19j\"1:[\"1:i#1;B#0;i$1<B#0<F\"1<i$1<#3=A%0=F\"1=i%1=%3>+#5>A&0>F\"1>h\"0>j$1>#5>$3?)%5?B$0?X#3?i\"0?%5?#2@\"#3@)$5@B$0@Z\"3@$5@$2A\"$3A($5A.#6AD#1AG\"1A~$5A#6A$2B\"%3B(#5B-$6BB\"0BD%1B~#5B$6B\"3B$2C\"$3C,$6CC\"0Cc#3C$6C#3C#2D\"$3D+%6Da&3D%6D#3D\"2E\"$3E+#6Ea%3E#6E$3E\"2F\"$3Fb$3F~\"3F%3F\"2G\"$3GE\"0GG#1Gd%2G~#3G&3G\"2H\"$3H+\"2HE\"0HH\"1Hb(2H~#3H&3H#2I\"$3I*$2Ic&2I~#3I$3I$2J##3J)&2Jd$2J\"3J\"3J$2K%+2K3$0Ke\"2Kx$0K,2L%*2L2&0Lv'0L*2M&'2M1&0Mi\"4Mu)0M'2N0'0N6$1Ng&4Nu(0O/'0O5&1Of)4Ot'0P-(0P5&1PB)iPd)4Pt&0Q%#0Q+*0Q4&1Q@+iQb*4Qp\"4Qu$0R$00R3'1R?*iRJ#gR`+4Ru$0S%#0S))0S2'1S?(iSG(gS_*4Sr\"7Sv\"0S$1T+%0T/)1T>'iTF)gT`(4T(1U'11U:#4U>&iUE(gUb#4Us\"7Uw11V(.1V9%4V?$iVD(gVR,0Vs#7Vy.1W+)1W9%4WA\"gWD'gWS-0Wt\"7W{)1X8'4XA)gXU-0Xt#7Y8&4YB'gYa\"0Yt#7Z8%4Z=$7ZO&5ZX%1Zb\"1Zg#7Zt#7[7%4[<'7[N&5[X(1[c\"1[h$7[t$7\\7#4\\;(7\\M%5\\Z(1\\c\"1\\j$7\\t$7];'7]I#0]S%6]`#1]c#1]m#7]t$7^;%7^I#0^Q&6^c#1^o\"7^t$7_:$7_A\"8_H#0_P&6_Y(3_i%8_s%7`:\"7`?$8`H#0`L\"1`W-3`i'8`s%7a=&8aH\"0aL#1aU.3ai#8an$8at$7b;)8bH\"0bL#1bQ,3bb#2bi$8bq\"8c:*8cC#9cH\"0cK#1cW%3cb%2ci$8cr\"9d9)8dD\"9dH\"0dK#1da&2di$8dq%9e9'8eD\"9eI\"0eK\"1eT'2e`&2ei$8ep&9f>)9fK\"1f[+2fl\"9fp&9g=*9gK\"1g](2gl*9h<+9h^&2hl)9i<\"9iq\"9qI$lqc$lrH&lrb&lsC$lsH'ls[#ls`(ltF\"ktK&ktg#kuF#kuK'kub#kuf%kvF%kvL%kv^\"kv`#kvc(k~I'c~e'cB-c^-c@-c\\-cL'ah'aG,ac,aC.a_.a","'\"A(\"t(\"A)\"t)\"o)\"A)\"w*\"t*\"o*\"w+F\"x+\"t+#o+\"w,C\"z,F#x,S*0,\"t,\"o,\"w-C\"z-Q00-\"t-\"o.L\"5.R10.\"t.\"o/J&5/T#0/`%0/#t/\"o0I*50d\"00\"t0\"o1H'51Q#51\"t1\"o2G(52\"t2\"o3K$53R$63\\$13\"t3#o4L\"64Q&64Z'14\"o5K$65P'65X\"05Y)15\"o6O'66W\"06Z'17Q%67W\"07[$18V\"08[#18j\"19[\"19i#1:B#0:i$1;B#0;F\"1;i$1;#3<A%0<F\"1<i%1<%3=+#5=A&0=F\"1=h\"0=j$1=#5=$3>)%5>B$0>X#3>i\"0>%5>#2?\"#3?)$5?B$0?Z\"3?$5?$2@\"$3@($5@.#6@D#1@G\"1@~$5@#6@$2A\"%3A(#5A-$6AB\"0AD%1A~#5A$6A\"3A$2B\"$3B,$6BC\"0Bc#3B$6B#3B#2C\"$3C+%6Ca&3C%6C#3C\"2D\"$3D+#6Da%3D#6D$3D\"2E\"$3Eb$3E~\"3E%3E\"2F\"$3FE\"0FG#1Fd%2F~#3F&3F\"2G\"$3G+\"2GE\"0GH\"1Gb(2G~#3G&3G#2H\"$3H*$2Hc&2H~#3H$3H$2I##3I)&2Id$2I\"3I\"3I$2J%+2J3$0Je\"2Jx$0J,2K%*2K2&0Kv'0K*2L&'2L1&0Li\"4Lu)0L'2M0'0M6$1Mg&4Mu(0N/'0N5&1Nf)4Nt'0O-(0O5&1OB)iOd)4Ot&0P%#0P+*0P4&1P@+iPb*4Pp\"4Pu$0Q$00Q3'1Q?*iQJ#gQ`+4Qu$0R%#0R))0R2'1R?(iRG(gR_*4Rr\"7Rv\"0R$1S+%0S/)1S>'iSF)gS`(4S(1T'11T:#4T>&iTE(gTb#4Ts\"7Tw11U(.1U9%4U?$iUD(gUR,0Us#7Uy.1V+)1V9%4VA\"gVD'gVS-0Vt\"7V{)1W8'4WA)gWU-0Wt#7X8&4XB'gXa\"0Xt#7Y8%4Y=$7YO&5YX%1Yb\"1Yg#7Yt#7Z7%4Z<'7ZN&5ZX(1Zc\"1Zh$7Zt$7[7#4[;(7[M%5[Z(1[c\"1[j$7[t$7\\;'7\\I#0\\S%6\\`#1\\c#1\\m#7\\t$7];%7]I#0]Q&6]c#1]o\"7]t$7^:$7^A\"8^H#0^P&6^Y(3^i%8^s%7_:\"7_?$8_H#0_L\"1_W-3_i'8_s%7`=&8`H\"0`L#1`U.3`i#8`n$8`t$7a;)8aH\"0aL#1aQ,3ab#2ai$8aq\"8b:*8bC#9bH\"0bK#1bW%3bb%2bi$8br\"9c9)8cD\"9cH\"0cK#1ca&2ci$8cq%9d9'8dD\"9dI\"0dK\"1dT'2d`&2di$8dp&9e>)9eK\"1e[+2el\"9ep&9f=*9fK\"1f](2fl*9g<+9g^&2gl)9h<\"9hq\"9pI$lpc$lqH&lqb&lrC$lrH'lr[#lr`(lsC$lsG\"lsI#lsN#ks[#ls^)lsh\"ktF#ktK'ktb#ktf%kuF%kuL&ku]#ku`#kuc)kvF&kvL%kv^-k~I'c~e'cB-c^-c@-c\\-cL'ah'aG,ac,aC.a_.a","+F\"x,C\"z,F#x,S*0-C\"z-Q00.L\"5.R10/J&5/T#0/`%00I*50d\"01H'51Q#52G(53K$53R$63\\$14L\"64Q&64Z'15K$65P'65X\"05Y)16O'66W\"06Z'17Q%67W\"07[$18V\"08[#18j\"19[\"19i#1:B#0:i$1;B#0;F\"1;i$1<A%0<F\"1<i%1=A&0=F\"1=h\"0=j$1>B$0>W$3>i\"0?B$0?U'3@D#1@G\"1@X%3AB\"0AD%1AY#3BC\"0BY\"2Bc#3C`'3Da%3EK\"3Eb$3FE\"0FG#1FK#3Fd%2F|%3G/%0GE\"0GH\"1GK$3Gb(2Gv$5G}$3H-(0HK%3H_\"3Ha(2Hu$5H#2I,*0IL#3I^#3Ia'2It$5I$2J,(0J5\"1JL#3Jb%2Jy$6J~\"3J$2K+'0K5#1KN\"2Kb$2Kx$6K}$3K$2L+&0L6\"1LO%2Lb#2Li\"4Lw$6L}$3L#2M*&0M6#1MQ$2Mg&4M|$3M#2N*&0N5$1Nf)4Nt#3Nz&3N#2O*%0O4%1OB)iOd)4Os$3Ow(3O#2P)&0P4%1P@+iPb*4Ps$3Px%3P$2Q)%0Q3&1Q?*iQJ#gQ`+4Qt#3Qy\"3Q$2R)%0R2'1R?(iRG(gR_*4Rv,2S)%0S2&1S>'iSF)gS`(4Sv+2T)$0T2&1T:#4T>&iTE(gTb#4Tx'2U)$0U1&1U9%4U?$iUD(gUR,0Us\"7V)$0V1&1V9%4VA\"gVD'gVS-0Vt\"7W1%1W8'4WA)gWU-0Wt\"7W\"0X,%1X1%1X8&4XB'gXa\"0Xt#7Xz'0Y,)1Y8%4Y=$7YO&5YX%1Yb\"1Yg#7Yt#7Yz'0Z0%1Z7%4Z<'7ZN&5ZX(1Zc\"1Zh$7Zt$7Zz&0Z\"1[7#4[;(7[M%5[Z(1[c\"1[j$7[t$7[z#0[~&1\\;'7\\I#0\\S%6\\`#1\\c#1\\m#7\\t$7\\z#0\\}'1];%7]I#0]Q&6]c#1]o\"7]t$7]z#0]}&1^:$7^A\"8^H#0^P&6^Y(3^i%8^s%7^z\"0^}&1_:\"7_?$8_H#0_L\"1_W-3_i'8_s%7_}%1`&\"3`.%5`=&8`H\"0`L#1`U.3`i#8`n$8`t$7`}$1a%$3a-&5a;)8aH\"0aL#1aQ,3ab#2ai$8aq\"8a}\"1b%%3b,'5b:*8bC#9bH\"0bK#1bW%3bb%2bi$8br\"9c$'3c,%5c2$6c9)8cD\"9cH\"0cK#1ca&2ci$8cq%9d$&3d0&6d9'8dD\"9dI\"0dK\"1dT'2d`&2di$8dp&9e$%3e/'6e>)9eK\"1e[+2el\"9ep&9f$$3f/&6f=*9fK\"1f](2fl*9g$$3g<+9g^&2gl)9h$$3h<\"9hq\"9i$$3i0#3j%\"3k%#3k/$2l'02m'/2n)+2pc$lqb&lr[#lr`(ls[#ls^)lsh\"ktb#ktf%ku]#ku`#kuc)kv^-kxI'cyB-cz@-c{L'a|G,a}C.a~e'c^-c\\-ch'ac,a_.a",".F\"x/C\"z/F#x/S*00C\"z0Q001L\"51R102J&52T#02`%03I*53d\"04H'54Q#55G(56K$56R$66\\$17L\"67Q&67Z'18K$68P'68X\"08Y)19O'69W\"09Z'1:Q%6:W\"0:[$1;V\"0;[#1;j\"1<[\"1<i#1=B#0=i$1>B#0>F\"1>i$1?A%0?F\"1?i%1@A&0@F\"1@h\"0@j$1AB$0AX#3Ai\"0BB$0BZ\"3CD#1CG\"1DB\"0DD%1EC\"0Ec#3Fa&3Ga%3Hb$3IE\"0IG#1Id%2JE\"0JH\"1Jb(2Kc&2Ld$2Me\"2Oi\"4Pg&4Qf)4RB)iRd)4S@+iSb*4Sp\"4T?*iTJ#gT`+4U?(iUG(gU_*4Ur\"7V>'iVF)gV`(4W1\"0W:#4W>&iWE(gWb#4Ws\"7Wz$0X/#0X9%4X?$iXD(gXR,0Xs#7Xy'0Y.$0Y9%4YA\"gYD'gYS-0Yt\"7Yy'0Z-%0Z8'4ZA)gZU-0Zt#7Zy%0Z#1[-%0[3#1[8&4[B'g[a\"0[t#7[y#0[\"1\\,&0\\2#1\\8%4\\=$7\\O&5\\X%1\\b\"1\\g#7\\t#7\\z\"0\\#1],&0]1$1]7%4]<'7]N&5]X(1]c\"1]h$7]t$7]z#0]#1^,%0^1$1^7#4^;(7^M%5^Z(1^c\"1^j$7^t$7^z#0^#1_+&0_1$1_;'7_I#0_S%6_`#1_c#1_m#7_t$7_z#0_$1`+%0`1$1`;%7`I#0`Q&6`c#1`o\"7`t$7`z$0`$1a+%0a1$1a:$7aA\"8aH#0aP&6aY(3ai%8as%7az$0a$1b+%0b2#1b:\"7b?$8bH#0bL\"1bW-3bi'8bs%7bz$0b$1c+$0c2#1c=&8cH\"0cL#1cU.3ci#8cn$8ct$7cz$0c%1d+$0d2#1d;)8dH\"0dL#1dQ,3db#2di$8dq\"8dz$0d%1e+$0e3\"1e:*8eC#9eH\"0eK#1eW%3eb%2ei$8er\"9ez$0e%1f+$0f4\"1f9)8fD\"9fH\"0fK#1fa&2fi$8fq%9fy%0f~&1g,#0g4\"1g9'8gD\"9gI\"0gK\"1gT'2g`&2gi$8gp&9gy%0g~%1h,#0h5\"1h>)9hK\"1h[+2hl#9hp&9hx&0h}&1i,#0i4#1i=*9iK\"1i](2il*9ix%0i}&1j-\"0j3%1j<+9j^&2jl)9jw%0j|&1k-#0k1'1k<\"9kw#0k|&1l/)1l|%1m/(1m{%1n1%1nz$1ps%3qk&5qt&3ri'5s4#3s<(5si%5sy#2t3%3t;(5to%6ty#2u2'3u:'5um'6uu#3uy$2v2'3v@'6vL#kvg\"3vl&6vt%3vx%2w1'3w>(6wf$3ws%3wy$2x1&3x=(6xf$3xq&3xy$2y1%3yg#3yl*3yx$2z1%3zg#3zm(3zw%2z#t{2#3{>%3{o#3{u&2{~%t|2#3|?\"3|i12|~$t|\"o}4\"2}=$2}k-2}\"t}$o~432~K%c~m)2~%o6/2I&c^+c#o9)2H%c\\-c\"AN%ah$a#wM&ac*a$wL%a_.a$w","1F\"x2C\"z2F#x2S*03C\"z3Q004L\"54R105J&55T#05`%06I*56d\"07H'57Q#58G(59G(59R$6:F'5:Q&6:h\"1;F&5;P'6;X\"0;i\"1<G$5<L\"6<N(6<W$0<[\"1=D\"0=I-6=W%0=\\\"1=j\"1>C$0>I,6>V&0>]\"1>j\"1?C%0?K'6?[%1?`\"1?i#1@B&0@[%1@`$1@i$1AB%0AZ&1Ab#1Ae\"1Ai$1BA&0BH\"1BJ\"1Be#1Bi%1CA&0CG\"1CI$1Cg\"1Cj$1DB$0DH%1DW)3EB$0EG%1EL\"1EU,3Ea#3FD#1FG$1FK\"1FX(3F`&3F#3GB\"0GD(1GY#3Gb\"3Ge\"2G%3H+#5HC\"0HH#1HY\"2He#2H#5H$3I)%5I%5I#2J\"#3J)$5Je\"2J$5J$2K\"$3K($5K.#6KK\"3Ke#2K~$5K#6K$2L\"%3L(#5L-$6LE\"0LG#1LK#3Ld%2L~#5L$6L\"3L$2M\"$3M,$6ME\"0MH\"1MK$3Mb(2M$6M#3M#2N\"$3N+%6NK%3N_\"3Na(2N%6N#3N\"2O\"$3O+#6OL#3O^#3Oa'2O#6O$3O\"2P\"$3PL#3Pb%2P~\"3P%3P\"2Q\"$3QN\"2Qb$2Qi&4Qx\"0Q~#3Q&3Q\"2R\"$3R+\"2RB$iRO%2Rb#2Rh(4Rv$0R~#3R&3R#2S\"$3S*$2S3\"0S@(iSQ$2Sg(4Sp\"4Sv%0S~#3S$3S$2T##3T)&2T7\"1T?*iTf(4Tv&0T\"3T\"3T$2U%+2U7\"1U?(iUG$gUd)4Ur\"7Uv%0U,2V%*2V>'iVF&gVc)4Vw#0V*2W&'2W1\"0W6\"1W:#4W>&iWE'gWc(4Ws\"7Ww\"0W'2X0\"0X9%4X?$iXD(gXT$0Xc&4Xs#7Y/#0Y5\"1Y9%4YA\"gYD'gYU+0Yd$4Yt\"7Yx\"0Z-#0Z8'4ZA)gZX*0Zt#7Zy\"0Z#1[4\"1[8&4[B'g[\\'0[t#7[z)1\\3\"1\\8%4\\=$7\\O&5\\X%1\\b\"1\\g#7\\t#7\\{)1]1#1]7%4]<'7]N&5]X(1]c\"1]h$7]t$7]|(1^7#4^;(7^M%5^Z(1^c\"1^j$7^t$7_;'7_I#0_S%6_`#1_c#1_m#7_t$7`;%7`I#0`Q&6`c#1`o\"7`t$7a:$7aA\"8aH#0aP&6aY(3ai%8as%7b:\"7b?$8bH#0bL\"1bW-3bi'8bs%7c=&8cH\"0cL#1cU.3ci#8cn$8ct$7d;)8dH\"0dL#1dQ,3db#2di$8dq\"8e:*8eC#9eH\"0eK#1eW%3eb%2ei$8er\"9f9)8fD\"9fH\"0fK#1fa&2fi$8fq%9g9'8gD\"9gI\"0gK\"1gT'2g`&2gi$8gp&9h>)9hK\"1h[+2hl\"9hp&9i=*9iK\"1i](2il*9j<+9j^&2jl)9k<\"9kq\"9sI$lsd\"lvK$k~I'cB-c^&c@-c\\(cL'aG,ac$aC.a_'a"];
const OGRE_MATERIAL_NORMAL = {"0":"#9BC875","1":"#76A250","2":"#507A3C","3":"#75A060","4":"#8D68B4","5":"#BFE390","6":"#9ABD6B","7":"#68438F","8":"#715392","9":"#4D2F6D","a":"#272230","c":"#4B4654","g":"#8563AD","i":"#AB87D3","k":"#D08A31","l":"#F6AF56","o":"#AB7542","t":"#D19A67","w":"#794D29","x":"#C7B388","z":"#A58353","A":"#9E714D","C":"#F2CB90","D":"#CCA56B"};
const OGRE_MATERIAL_RAGE = {"0":"#FFA880","1":"#D9835B","2":"#B85735","3":"#DD7B59","4":"#B44D7F","5":"#FFD0B4","6":"#D9AA8F","7":"#8F295A","8":"#8D3E6A","9":"#681A46","a":"#272230","c":"#4B4654","g":"#B14475","i":"#D7699A","k":"#D08A31","l":"#F6AF56","o":"#AB7542","t":"#D19A67","w":"#794D29","x":"#C7B388","z":"#A58353","A":"#9E714D","C":"#F2CB90","D":"#CCA56B"};
function ogreRemaster(pose) {
  const rows = ogre(pose).map(row => row.split(''));
  const data = OGRE_MATERIAL[POSES.indexOf(pose)];
  for (let i = 0; i < data.length; i += 4) {
    const y = data.charCodeAt(i) - 33, x = data.charCodeAt(i + 1) - 33, n = data.charCodeAt(i + 2) - 33;
    for (let j = 0; j < n; j++) rows[y][x + j] = data[i + 3];
  }
  return rows.map(row => row.join(''));
}
// A42–A46: exact-mask material runs from original normal/rage PNGs.
// Keep geometry, tell/detail keys, crown anchors, pose order and lazy cache.
const REGIONAL_BOSS_MATERIAL = {"snow":{"normal":{"":"#E2F5FF","":"#F6F7FB","":"#BCCFD9","":"#CFD1D5","":"#C3D0F2","":"#9DAACC","":"#9EAAE4","":"#7985BE","":"#D9DEED","":"#B3B8C7","":"#BFDCF4","":"#D8EBFB","":"#99B6CE","":"#B3C5D5","":"#564871","":"#31244D","":"#E1EAFF"},"rage":{"":"#FFF6EB","":"#FFDDD5","":"#D9CFC5","":"#D9B8AF","":"#FFA5BB","":"#D98096","":"#E48DB4","":"#BE688F","":"#F6B4A6","":"#CF8F81","":"#BFDCF4","":"#D8EBFB","":"#99B6CE","":"#B3C5D5","":"#564871","":"#31244D","":"#FFD7DF"},"frames":["0b220100000d210100000d360100010e210100000e360200010e470100000f210200000f240100020f340100010f3602000110210200001024010002103504000110460100001124020002112b010001113103000111350400011147010000114a0100021224020002122b02000112300400011235030001123d0300011324010002132a030001132e0100011331080001133e010001134001000113490200021429040001142f0100011432030001143603000114400300011529040001153302000115410100011627060001171f0e0001173f0300011748020001181e0f00011848030001191f0d0001192c01000319480300011a1e0300011a2a0300031a480300011a4b0200031b1e0300011b450300031b4b0200031c1e0300011c450300031c4c0100031d1d0500011d450300031e1d0300011e210100011e310200031e3a0100031e430100031f1d0200011f280200031f300400031f390300031f42030003201d01000120200300032027040003202f06000320390400032041050003204e010003211c01000121200c0003212f0700032138060003213f080003221b01000122210200032226060003222e06000322380600032240060003224f010003231a03000123200200032327030003233003000323390300032341040003234f020003241903000124200100032431010003243a010003244f0200032517050001255002000326130300012617050001261e020003265101000327120400012717050001271c03000328120500012818030001281c030003284d010001285901000329110600012918010001291c0300032922010004294d0200012952010003295801000129590100032a100600012a190100012a1c0300032a220200042a350100042a4d0300012a510300032a580100012a5a0100032b100400012b1c0300032b220300042b360100042b4d0200012b510300032b580200012c0f0400012c140100012c1d0200032c220400042c4d0300012c500400032c580200012d0f0400012d1d0200032d220300042d4d0300012d500400032d590200012d5b0100032e0f0400012e1e0100032e220300042e4d0300012e510300032e590200012e5b0100032f0f0400012f1e0100032f230200042f4d0300012f510300032f5a0100012f5b020003300e040001301f0100033023020004304c0400013052020003305b020003310e050001312f010004313c010005314c0400013153010003315c020003320d040001322c0100043230020004323d010005324b050001325b010001325c020003330e04000133180300033328010005333e010005334b0500013352020003335a030001335d010003340c020001340f02000134180300033428060005343e020005344a050001344f0100033451040003345a030001350c03000135100100013518030003352a060005353402000535490600013550050003355a040001355e010003360b05000136180300013648060001364f060003365b030001365e010003370b05000137100100033718030001374707000137500200033753020003375a040001375e020003380b020001380e01000138110100033818030001384607000138500100033852020003385b030001385f010003390b040001392103000139450700013951020003395b010001395d010001395f0200033a210300013a430800013a510200033a5c0100013a5f0200033b0e0100033b150100013b210300013b2a0100013b410900013b4e0500033b5b0100013b5f0200033c160100013c2b0300013c3e0b00013c510200033c5b0200013c5f0300033d170100013d2a0200013d2d0600013d390e00013d4f0500033d5b0300013d5f0300033e2a0300013e2f1600013e4e0600033e5a0200013e5f0300033f180100013f2d0300033f321000013f4d0700033f5f0300034019010001402d03000340330300014037060001404d060003405e0100034060010003411a010001412d0300034133030001414e040003415d010003415f010003423c0300014248030003424e030003425c0100034307010006433c0300014348030003434e03000344060200064419010001443c0300014448030003444e0300034506040006450c01000645190100014545010001454a010003454d0400034606030006461803000146450100014649010003464b0600034709040007471804000147450100014749030003474d040003480905000748180400014827030003484a010003484c04000349090500074919030001492703000349490600034a190200014a270300034a490400034b1a0100014b420300034b490400034c1a0100014c420300034c490300034d420a00034e430900034e5e0100074f43080003504306000351210300035124020001513c010003514205000352210300035224020001523d010003523f01000352410600035325010001533c0a0003542e020001543c0900035523030003552d0300015534020003553b05000355410100035624030003562c020003562e02000156310100035633060003563a0600035726020003572b05000357320d00035744020008582a07000358320c00035845010008592b090003593502000359400300085a2d0100035a3f0200085b1f0100085b370200085c390100085d490300095e230100095e4b0200095f430100095f450200095f480300085f4c020009604201000960440400096143060009","0c220100000e210100000e360100010f210100000f360200010f4701000010210200001024010002103401000110360200011124010002113504000111460100001224020002123103000112350400011247010000124a0100021324020002132b02000113300400011335030001133d010001133f0100011424010002142a030001142e0200011431080001143e010001144001000114490200021529040001152f010001153203000115360100011540020001162806000116330200011640020001172508000117410100011746010001181f0e00011847030001191e0f000119480300011a1f0a00011a2a0300031a480200011a4a0100031b1f0200011b450300031b4a0300031c1f0200011c450300031c4b0200031d1f0200011d450300031d4b0200031e1e0400011e4c0100031f1e0200011f210100011f310200031f3a0100031f43010003201e0100012028020003203004000320390300032042030003211d01000121220100032127040003212f06000321390400032141050003221c01000122210b0003222f0700032238060003223f080003231a02000123210200032326060003232e06000323380600032340060003234f010003241904000124270300032430030003243903000324410400032450010003251804000125200100032531010003253a01000325500100032618040001261e010003264f030003265601000127130500012719030001271c040003274f040003275504000128120600012819030001281c030003285003000328570200012912040001291a020001291c030003294d01000129510200032a110400012a160100012a1b0100012a1c0300032a220100042a4d0200012a520100032a590200032b100400012b150100012b1c0300032b220200042b350100042b4d0300012b5a0200032c100300012c140100012c1c0300032c220300042c360100042c4d0200012c520100032c590100012c5a0200032d100400012d1d0200032d220400042d4d0300012d520200032d590100012d5b0100032e0f0500012e150100012e1d0200032e220300042e4d0300012e510300032e590200012e5b0200032f0f0400012f160100012f1e0100032f220300042f4d0300012f510400032f590200012f5c010003300f040001301e0100033023020004304d03000130500500033059030001305c010003310e040001311f0100033123020004314c04000131510400033159030001315c020003320e050001322f010004323c010005324c0400013251030003325a020001325d010003330e0400013318030003332c0100043330020004333d010005334b0500013352020003335d010003340d05000134180300033428010005343e010005344b0500013452020003345d020003350d04000135180300033528060005353e020005354a0500013553010003355b010001355d020003360c0500013618030001362a0600053634020005364906000136500100033652020003365b030001365e020003370c05000137180300013748060001374f0100033751040003375b030001375e020003380c0400013818030001384707000138500200033853020003385a050001385f010003390c04000139110100033921020001394607000139500100033952030003395a040001395f0100033a0b0100013a0d0200013a210300013a450700013a4f0500033a5a0500013a5f0200033b0b0200013b0f0100013b210300013b430800013b500400033b5a0100013b5c0200013b5f0200033c0a0400013c0e0200033c2a0100013c410900013c500300033c5b0100013c5d0500033d0b0400013d100100033d2b0300013d3e0b00013d500300033d5c0100033d5e0400033e2a0200013e2d0600013e390e00013e510200033e5d0400033f0e0100033f2d0200033f2f1600013f500300033f5d020003402d0300034032100001404f0400034119010001412d03000341330300014137060001414d060003423c0300014248030003424c070003433c0300014348030003434c0600034417010001443c0300014448030003444d04000345180100014545030001454d03000346180100014645010001464d030003470701000647190100014745010001474d030003480602000648190100014827030003484b010003484d0300034906040006490c01000649190200014927030003494a010003494c0400034a060300064a190300014a270300034a480800034b090400074b190300014b420300034b480700034c090500074c1a0200014c420300034c480500034d090500074d1b0100014d420300034d470500034e1b0100014e470500034f46050003504209000351210300035124020001514109000352220200035224020001524009000353230100035324020001533d010003533f0100035341060003542f010001543b04000354400500035522020003552e020001553a0a00035622030003562d0300015630010003563a06000356410200035724020003572a020003573105000357360300015739070003582806000358310d00035844020008592906000359300d000359430300085a2a0a00035a350100035a3a0200035b320100035b3e0300085c210100085c3d0200085d1f0400085e1f0400085e480100095e4a0200095f240200095f4607000960230400096044010009604904000961230500096143030009","0b220100000d210100000d360100010e210100000e360200010e470100000f210200000f240100020f340100010f3602000110210100001024010002103504000110460100001124020002112b010001113004000111350400011147010000114a0100021224020002122a03000112300400011235030001123d010001123f01000113240100021329040001132e0100011332070001133e010001134001000113490200021428050001142f0100011433020001143603000114400200011527060001154002000116250800011641010001171f0e0001173f0300011746040001181e0d0001182b0200031848030001191f0b0001192a03000319480300011a1f0200011a2a0300031a480300011a4b0200031b1f0200011b450300031b4b0200031c1f0200011c450300031c4c0100031d1f0300011d450300031d4c0100031e1e0200011e210100011e310200031e3a0100031e430100031e4d0100031f1d0200011f280200031f300400031f390300031f42030003201b03000120220100032027040003202f06000320390400032041050003204e010003211c01000121220a0003212f0700032138060003213f080003221a02000122220100032226060003222e06000322380600032240060003231a030001231f0200032327030003233003000323390300032341040003241a020001241d0400032431010003243a0100032450010003251a020001251d020003255101000326140300012618040001261d0300032650020003265603000127130200012717050001271e01000327500400032755040001281301000128150300012819010001281b010001281e010003284d010001284f050003285603000129120200012915040001291c0300032922010004294d02000129500400032957020001295a0100032a110300012a150200012a1c0300032a220200042a350100042a4d0300012a510200032a580100012a5a0200032b110400012b160100012b1c0300032b220300042b360100042b4d0200012b520100032b5a0200032c100500012c160100012c1d0200032c220400042c4d0300012c5b0200032d100500012d170100012d1d0200032d220300042d4d0300012d520100032d5b0200032e100400012e1e0100032e220300042e4d0300012e520200032e5a0100012e5c0100032f0f0400012f1e0100032f230200042f4d0300012f510300032f590300012f5c010003300f040001301f0100033023020004304c04000130510400033059040001305d010003310e040001312f010004313c010005314c04000131500500033159040001315d010003320e040001322c0100043230020004323d010005324b0500013250050003325a030001325e010003330e04000133180300033328010005333e010005334b0500013351030003335a020001335e010003340e04000134180300033428060005343e020005344a0500013451030003345b010001345f010003350d0400013518030003352a060005353402000535490600013552010003355e020003360d050001361803000136480600013652010003365b010001365d020001365f020003370c010001370e02000137180300013747070001375b020001375d040003380c020001380f020001381803000138460700013852020003385e030003390b030001392103000139450700013950040003395e0300033a0b0400013a100100033a210300013a430800013a4f0600033a5f0200033b0b0400013b100100033b210300013b2a0100013b410900013b4e0600033c0a0500013c2b0300013c3e0b00013c4f0500033d0a0400013d2a0200013d2d0600013d390e00013d4f0400033e0a0400013e2a0300013e2f1600013e500300033f0b0300013f2d0300033f321000013f50020003400d010003400f0100034016010001402d030003403303000140370600014050020003410d0500034116020001412d0300034133030001414e040003420f0300034217020001423c0300014248030003424d0600034318010001433c03000143480a00034419010001443c03000144480a00034545010001454b0600034645010001464c0400034745010001474d0200034827030003484c020003490701000649190100014927030003494a0400034a060200064a190100014a270300034a470800034b060400064b0c0100064b1a0100014b420300034b460800034c060300064c1a0200014c420300034c460800034d090400074d1b0100014d420300034d460600034e090500074e460400034f090500074f46040003504009000351210300035124020001514009000352220200035224020001523d010003523f090003532002000353230100035324020001533e0700035421020003542e0200015439020003543c0700035522020003552d0300015530010003553808000355410100035627040003562d0300015631020003563501000356370a000356450200085727050003572f06000357360800035828050003582e0e00035842020008592a010003592e0600035937010003593902000359420100085a300300035c490200095d1f0400085d470100095d490300095e1f0400085e230100095e260100085f2403000960230500096123060009","0c220100000e210100000e360100010f210100000f360200010f470100001021020000102401000210340100011036020001112102000011240100021135040001114601000012210100001224020002123103000112350400011247010000124a0100021324020002132a03000113300400011335030001133d010001133f01000114240200021429040001142e0200011431080001143e0100011440010001144902000215240100021529040001152f01000115320300011536010001154003000116280600011633010001164002000117260700011741010001181f0d0001182c0100031847030001191e0e0001192c01000319480300011a1f0c00011a2b0200031a480300011b1f0200011b450300031b4b0200031c1f0200011c450300031c4c0100031d1e0300011d450300031d4c0100031e1e0400011f1d0300011f210100011f310200031f3a0100031f430100031f4d010003201d0200012028020003203004000320390300032042030003211c02000121220100032127040003212f06000321390400032141050003214e010003221c01000122210b0003222f0700032238060003223f080003224e020003231f01000323210200032326060003232e06000323380600032340060003234e020003241b020001241f0300032427030003243003000324390300032441040003244f020003251a020001251f0200032531010003253a0100032550010003261903000127140100012716060001271f0100032812030001281606000128510100032858010001291203000129160200012919020001291d020003294d010001295102000329570300012a110500012a170200012a1c0300032a220100042a4d0200012a500300032a570200012b100600012b170100012b1c0300032b220200042b350100042b4d0300012b500400032b570300012b5b0100032c100500012c180100012c1c0300032c220300042c360100042c4d0200012c500400032c580200012c5a0200032d100500012d1d0200032d220400042d4d0300012d510300032d590100012d5b0100032e0f0500012e1d0200032e220300042e4d0300012e520100032e5b0200032f0f0400012f1e0100032f220300042f4d0300012f5b020003300f030001301e0100033023020004304d030001305a010001305c010003310e040001311f0100033123020004314c0400013152020003315a020001315c020003320e050001322f010004323c010005324c0400013252030003325a020001325d010003330e0400013318030003332c0100043330020004333d010005334b05000133510400033359040001335d010003340d05000134180300033428010005343e010005344b0500013450050003345a030001345e010003350d04000135180300033528060005353e020005354a050001354f060003355a030001355d020003360c010001360e0300013618030001362a060005363402000536490600013650040003365b030001365e020003370c020001370f020001371803000137480600013751030003375b010001375d010001375e020003380c020001381803000138470700013851010003385c020001385f010003390c030001392102000139460700013952010003395b010001395f0100033a0b0400013a100100033a210300013a450700013a520100033a5b0200013a5f0200033b0b0200013b0e0200013b210300013b430800013b510300033b5c0200013b5f0200033c0a0400013c2a0100013c410900013c500400033c5b0100013c5e0400033d0b0400013d2b0300013d3e0b00013d4f0500033d5f0300033e150100013e2a0200013e2d0600013e390e00013e4e0600033e5e0300033f0e0300033f160100013f2d0200033f2f1600013f4e0600033f5e01000340100200034016020001402d0300034032100001404e0500034117010001412d03000341330300014137060001414f0300034218010001423c0300014248030003424f030003433c0300014348030003434f020003443c0300014448030003444d04000345450300014549010003454c0600034645010001464a070003470701000647450100014749080003480602000648190100014827030003484a020003484d0300034906040006490c01000649190200014927030003494a010003494c0200034a060300064a190300014a270300034a4a0300034b090400074b190300014b420300034b4a0300034c090500074c190300014c420300034c480500034d090500074d1a0200014d420b00034e450800034f45070003504406000351210300035124020001514405000352210300035224020001523c010003523f09000353220200035324020001533d0b0003542f010001543c0b00035521010003552e020001553c0700035626020003562d0300015637030003563c04000356410100035725040003572f010003573101000357350c00035826040003582d06000358340c000358430300085927150003593e01000359420200085a2d0600035a350300035b2f0200035b410100085c3b0200085d1f0300085e1f0400085e230100095e240300085e460100095e480200095e4a0100085f240100095f4704000960230300096045010009604706000961230400096146030009","043703000a053807000a063b04000a073304000b083207000b083d06000c093208000b093d06000c0a3201000b0a3a01000d0a3e01000c0a4002000c0b3202000b0b3a02000d0b3e03000c0c3004000b0c3904000d0c3f02000c0d240100070d260100070d2c09000b0d3904000d0d4001000c0d440200060d4e0200070e2b0b000b0e3805000d0e4f0100070f1f0100060f2b0a000b0f3508000d1011030001102b05000b103003000d103507000d103e02000a10570400011110050001111e020007112d03000b11300b000d113e02000a11490300071157050001120f060001121f020007122f0b000d123d02000a124001000a12480500071256050001130e0800011320020007132e0a000d133c03000a13490300071356050001140c070001142e09000d143b04000a144101000c1455050001145f010001150a090001153905000a153f01000a154102000c1554060001156101000116090a00011614010003162803000a163705000a163f01000a164002000c16540500011708070001170f01000317130100031715010003172614000a173f01000a174002000c175306000118070800011813030003182705000a182c01000c182d0a000a183d04000c1852040001185701000118640100031906060001191201000319140100031916030003192a05000c193b05000c195304000119640200031a060600011a110700031a2a14000c1a530300011a580100011a640200031b050600011b0c0300011b100700031b1f0200011b2b10000c1b4b0100011b550100011b590100011b640300031c050500011c0c0300011c110500031c1f0400011c4a0300011c630400031d050400011d0c0300011d120300031d210200011d490400011d620500031e050300011e090300031e130100031e1f0200031e220200011e480500011e5a0300011e600700031f060200011f090300031f1d0100011f1f0400031f470600011f5a0300011f6006000320060200012009030003201c010001201f06000320470600012058010001205a030001206006000321070100012121020003214a02000121570300012161040003221c01000122200200032256050001226004000323200100032355070001235e06000324080100012455060001245e06000325090100012555050001255e050003260a0100012656030001265e040003270a0100012757010001275a080003280b010001281b0100032822010004285a070003291b010003292202000429350100042951010001295a0600032a1b0200032a220300042a360100042a4f0200012a520100012a5b0500032b1b0200032b230300042b4f0300012b580700032c1b0300032c230200042c4e0300012c580600032d1c0200032d230200042d4e0400012d560100032d580500032e1d0100032e230200042e4e0400012e550800032f240100042f4e0300012f54080003304e03000130530700033113040003312a020005313501000e315108000332140400033228010005322b020005323403000e325107000333160300033328050005333302000e3351050003342a030005343801000f353802000f3548040001363701000f3647060001374607000138450700013917080001392103000139430800013a160100013a180800013a210300013a2a0100013a410900013a4e0400033b160100013b190b00013b2b0300013b3e0b00013b4e0500033c170100013c2a0200013c2d0600013c390e00013c4f0500033d150200013d2a0300013d2f1600013d4e0600033e150400013e2a0300013e321000013e4d0700033f150500013f2d0300033f330300013f370600013f4d0600034015030001401a010001402d0300034033030001404e0400034116020001412d0300034133030001414e0300034216010001423c0300014248030003424e030003433c0300014348030003434e0300034417010001443c030001444a010003444d040003451702000145450100014549010003454b060003461702000146450100014649030003464d04000347180200014745010001474a010003474c0400034818020001482703000348490600034919010001492703000349490400034a270300034a490400034b1a0100014b420300034b490300034c420a00034d420a00034e430800034f43060003503c010003504205000351210300035124020001513d010003513f01000351410600035225010001523c0a00035325020001533c0900035423030003542d0300015434020003543b05000354410100035524030003552c020003552e02000155310100035533060003553a0600035626020003562b05000356320d0003572a07000357320c0003582b09000358350200035840030008592d010003593f0200085a370200085b370300085c210100085c230200085d1f0400085d240200085d450400085e1f0400085e230100095e250200085e440100085e450200095e480300085f240500095f420100095f440400095f48030008602307000960430a000961230800096144050009","0e2201000010210100001036010001112101000011360200011147010000122102000012240100021234010001123602000113210200001324010002133504000113460100001424020002142b010001143103000114350400011447010000144a0100021524020002152b02000115300400011535020001153d0300011624010002162a030001162e0100011631070001163e010001164001000116490200021729040001172f01000117320300011736010001174003000118290400011833020001184101000119270600011a1f0e00011a480200011b1e0f00011b450300031b490100011c1f0d00011c450300031d1e0300011d450300031d4b0200031e1e0300011e4b0200031f1e0300011f4c010003201d050001211d030001212101000121240300032131020003213a0100032143010003214d010003221d02000122240300032228020003223004000322390300032242030003231d01000123200300032327040003232f06000323390400032341050003234e010003241c01000124200c0003242f0700032438060003243f080003251b01000125210200032526060003252e06000325380600032540060003254f010003261a03000126200200032627030003263003000326390300032641040003264f020003271903000127200100032731010003273a010003274f020003281804000128500200032918040001291e02000329510100032a180400012a1c0300032b180300012b1c0300032b4d0100012c180300012c1c0300032c220100042c4d0200012c520100032d140200012d170400012d1c0300032d220200042d350100042d4d0300012d510300032e160500012e1c0300032e220300042e360100042e4d0200012e510300032f140500012f1a0200012f1d0200032f220400042f4d0300012f500400033014040001301d0200033022030004304d030001305004000331140200013117010001311e0100033122030004314d03000131510300033214030001321e0100033223020004324d030001325103000333150200013318030003331f0100033323020004334c040001335202000334150200013418030003344c040001345301000335150200013518030003352a020005353501000e354b050001355301000336150600013628010005362b020005363403000e364b0500013652020003371403000137180300013728050005373302000e374a050001374f010003375104000338140300013818030001382a030005383501000f383801000f384906000138500500033914020001393802000f3948060001394f0600033a140300013a210100013a3701000f3a470700013a500200033a530200033b140200013b210200013b460700013b500100033b520200033c160100013c450700013c510200033d150100013d430800013d510200033e160100013e2a0100013e410900013e510200033f160100013f2b0300013f3e0b00013f510200034017010001402d06000140390e0001404f0500034115020001412d020003412f160001414e060003421504000142321000014248030003424d070003431505000143370800014348030003434d0600034415030001441a010001443c0300014448030003444e04000345160200014545030001454e03000346160100014645030001464e0300034745030001474e03000348170100014827030003484a010003484d040003491702000149270300034949010003494b0600034a170200014a270300034a490300034a4d0400034b180200014b200100034b420300034b4a0100034b4c0400034c180100014c1a0800034c420d00034d1a0900034d260600034d410c00034e1a0a00034e250800034e3b1100034f1b0200034f260800034f3a0c00035027040003503a0a000351390700035239050003533a030003543a0300035533010001553b0200035635010003563c0100035736050003573c0100035836070003593a0300035b1b0a000a5b4709000a5c180a000a5c440a000a5d1708000a5d2e0a000a5d4308000a5e1f08000c5e3603000c5e4803000a5e4b08000c5f1c0a000c5f3603000c5f480a000c601a09000c602c01000c60320a000c604609000c","0b220100000d210100000d360100010e210100000e360200010e470100000f210200000f240100020f340100010f3602000110210200001024010002103504000110460100001124020002112b010001113103000111350400011147010000114a0100021224020002122b02000112300400011235030001123d0300011324010002132a030001132e0100011331080001133e010001134001000113490200021429040001142f0100011432030001143603000114400300011529040001153302000115410100011627060001171f0e0001173f0300011748020001181e0f00011848030001191f0d0001192c01000319480300011a1e0300011a2a0300031a480300011a4b0200031b1e0300011b450300031b4b0200031c1e0300011c450300031c4c0100031c650100061d1d0500011d450300031d650100061e020100061e1d0300011e210100011e310200031e3a0100031e430100031e650100061e660300071f010200061f1d0200011f280200031f300400031f390300031f420300031f670200072001040006201d01000120200300032027040003202f06000320390400032041050003204e01000320630100062067020007210103000621040200072114020001211c01000121200c0003212f0700032138060003213f0800032155030001216801000722040400072213040001221b01000122210200032226060003222e06000322380600032240060003224f01000322550400012263010007226501000623040500072312050001231a03000123200200032327030003233003000323390300032341040003234f02000323540600012363020007240403000724120400012417010001241b01000124200100032431010003243a010003244f030003245504000124590100032511050001255002000325560200012611050001261c010003261e020003265101000326590100032711030001271c030003275a020003281001000128120100012814010001281c030003284d0100012858010003285a010003290f050001291c0300032922010004294d020001295201000329590400032a100400012a1c0300032a220200042a4d0300012a510300032a5a0200032b100200012b1c0300032b220300042b4d0200012b510300032b5b0100032c150100012c1d0200032c220400042c4d0300012c500400032d160100012d1d0200032d220300042d4d0300012d500400032e1e0100032e220300042e250100052e4d0300012e510300032f1e0100032f230200042f4d0300012f51030003301f0100033023020004304c0400013052020003314c040001315301000332160100013228010005324b0500013253010003331502000133180300033328020005334b050001335202000334150300013418030003343601000e343803000e344a050001344f010003345104000335140500013519020003353803000e354906000135500500033614070001363401000f363702000f363901000e363b02000f3648060001364f0600033714070001373002000f373a05000f3747070001375002000337530200033814070001383c02000f38460700013850010003385202000339150200013921030001394507000139510200033a150100013a210300013a430800013a510200033b160100013b210300013b2a0100013b410900013b4e0500033c160100013c2b0300013c3e0b00013c510200033d170100013d2a0200013d2d0300013d3c0b00013d4f0500033e150200013e2a0300013e2f0400013e390c00013e4e0600033f150400013f2d0300033f321000013f4d0700034015050001402d03000340330d0001404d0600034115030001411a010001412d03000341330300014137060001414c0600034216010001423c03000142480900034318010003433c0300014348030003434c04000344170100034419010003443c0300014448030003444d030003451701000145180100034545010001454a010003454d020003461801000146450100014649010003464b040003471801000147450100014749030003474d0200034827030003484a010003484c030003492703000349490500034a1f0100014a270300034a490400034b1e0100014b200100014b420300034b490400034c1a0100014c1d0100014c1f0100014c210100014c420300034c490300034d1e0100014d200100014d420a00034e1f0100014e430900034f43080003504306000351210300035124020001513c010003514205000352210300035224020001523d010003523f01000352410600035325010001533c0a0003542e020001543c0900035523030003552d0300015534020003553b05000355410100035624030003562c020003562e02000156310100035633060003563a0600035726020003572b05000357320d00035744020008582a07000358320c00035845010008592b090003593502000359400300085a2d0100035a3f0200085b370200085c390100085d1f0700085d490300095e1f0400085e230100095e240200085e4b0200095f240100095f270100095f430100095f450200095f480300085f4c02000960230600096042010009604404000961230800096143060009","0a220100000c210100000c360100010d210100000d360200010d470100000e210200000e240100020e340100010e360200010f240100020f350400010f460100001024020002103103000110350400011047010000104a0100021124020002112b02000111300400011135020001113d010001113f0100011224010002122a030001122e0200011231080001123e010001124001000112490200021329040001132f0100011332030001133603000113400200011428060001143302000114360300011440020001152508000115410100011546010001161f0e0001163f0300011647030001171e0f0001173f0300011748020001181f0a0001182a0300031848020001184a010003191f020001192a0300031948020001194a0300031a1f0200011a2a0300031a480300011a4b0200031b1f0200011b450300031b4b0200031b650100061c1e0400011c450300031c4c0100031c650100061d020100061d1e0200011d210100011d310200031d3a0100031d430100031d450300031d650100061d660300071e010200061e1e0100011e280200031e300400031e390300031e420300031e670200071f010400061f1d0100011f220100031f270400031f2f0600031f390400031f410500031f630100061f67020007200103000620040200072014020001201c01000120210b0003202f0700032038060003203f0800032056020001206801000721040400072113040001211a02000121210200032126060003212e06000321380600032140060003214f01000321550400012163010007216501000622040500072212050001221a030001222703000322300300032239030003224104000322500100032255050001226302000723040300072312050001231b01000123200100032331010003233a0100032350010003235504000123590100032411060001241e010003244f04000324540400012511050001251c040003254f040003255503000125590100032611030001261c03000326500300032657010001265a020003271001000127120100012714010001271c030003274d01000127510200032758010003275a010003280f050001281c0300032822010004284d020001285102000328590400032910040001291c0300032922020004294d030001295201000329590300032a100200012a140100012a1c0300032a220300042a4d0200012a520100032a5a0200032b150100012b1d0200032b220400042b4d0300012b520200032b5a0100032c1d0200032c220300042c4d0300012c510300032d1e0100032d220300042d250100052d4d0300012d510400032e1e0100032e230200042e4d0300012e500500032f1f0100032f230200042f4c0400012f51040003304c040001305103000331150200013128010005314b050001315202000332140300013228020005324b050001325202000333140400013318030003333601000e333803000e334a050001335301000334140500013419020003343803000e34490600013450010003345202000335140400013518030003353401000f353702000f353901000e353b02000f3548060001354f010003355104000336150200013618030001363002000f363a05000f36470700013650020003365302000337150100013718030001373c02000f374607000137500100033752030003381502000138180300013845070001384f05000339150200013921030001394308000139500400033a150300013a210300013a2a0100013a410900013a4e0500033b150300013b210300013b2b0300013b3e0b00013b4e0500033c150100013c170200013c2a0200013c2d0300013c3c0b00013c510200033d150200013d2a0300013d2f0400013d390c00013d500300033e150400013e2a0300013e321000013e4f0400033f160100013f190100013f2d0300033f330d00013f4d0600034016010001402d03000340330300014037060001404c0700034116010001412d0300034133030001414c0600034216010001423c03000142480900034317010001433c0300014348030003434c04000344180100014419010003443c030001444d020003451701000145190100014545010001454d02000346180200014645010001464b010003464d0200034745010001474a010003474c03000348270300034848070003492703000349480700034a1f0100014a270300034a480500034b1e0100014b200100014b420300034b470500034c1b0100014c1d0100014c1f0100014c210100014c420300034c470500034d1e0100014d200100014d420300034d460500034e1f0100014e420900034f41090003504009000351230100035124020001513d010003513f010003514106000352230100035224020001523b010003523e010003524005000353220200035324030001533a0a00035422030003542d0300015430010003543a060003544102000354460100085524020003552a020003552d0300015531050003553907000355460100085628060003562e02000156310d0003572906000357300d00035743020008582a0a00035835010003583a0200035932010003593e0300085a3d0200085b370100085c210100085c490100085d1f0400085d490200095e1f0400085e230100095e430100085e490300095f240400095f410100095f430300095f480200085f4a03000960230600096041060009604b02000961230700096142070009","0a220100000c210100000c360100010d210100000d360200010d470100000e210200000e240100020e340100010e360200010f210200000f240100020f350400010f460100001024020002102b010001103103000110350400011047010000104a0100021124020002112b02000111300400011135020001113d0300011224010002122a030001122e0100011231080001123e010001124001000112490200021329040001132f01000113320300011336030001134003000114290400011433020001143603000114410100011527060001161f0e0001163f0300011648020001171e0f0001173f0300011749010001181f0d0001182c0100031848030001191e030001192a0300031948030001194b0200031a1e0300011a2a0300031a480300011a4b0200031b1e0300011b450300031b4c0100031c1d0500011c450300031d1d0300011d210100011d310200031d3a0100031d430100031d450300031e1d0200011e280200031e300400031e390300031e420300031f1d0100011f200300031f270400031f2f0600031f390400031f410500031f4e010003201c01000120200c0003202f0700032038060003203f080003211b01000121210200032126060003212e06000321380600032140060003214f010003221a03000122200200032227030003223003000322390300032241040003224f020003231903000123200100032331010003233a010003234f0200032417050001245002000325130300012517050001251e020003255101000326120400012617050001261c03000327120500012718030001271c030003274d010001275901000328110600012818010001281c0300032822010004284d02000128520100032858010001285901000329100600012919010001291c03000329220200042935010004294d03000129510300032958010001295a0100032a100400012a1c0300032a220300042a360100042a4d0200012a510300032a580200012b0f0400012b140100012b1d0200032b220400042b4d0300012b500400032b580200012c0f0400012c1d0200032c220300042c4d0300012c500400032c590200012c5b0100032d0e0500012d1e0100032d220300042d4d0300012d510300032d590100012d5b0100032e0e0500012e1e0100032e230200042e4d0300012e510300032e5a0100012e5b0200032f0d0500012f1f0100032f230200042f4c0400012f520200032f5b020003300d050001304c0400013053010003305c010003310d040001312a020005313501000e314b0500013153010003315b010001315c020003320e0300013228010005322b020005323403000e324b0500013252020003325a020001325d010003330c020001330f01000133180300033328050005333302000e334a050001334f0100033351040003335a030001340c03000134100100013418030003342a030005343801000f34490600013450050003345a030001345e010003350b0400013518030003353802000f3548060001354f060003355a030001355e010003360b020001360e02000136100100033618030001363701000f364707000136500200033653020003365b020001365d020003370d0200013718030001374607000137500100033752020003375b030001375e020003381803000138450700013851020003385b030001385e020003390f010003392103000139430800013951020003395b010001395f0100033a150100013a210300013a2a0100013a410900013a4e0500033a5b0200013a5f0100033b160100013b210300013b2b0300013b3e0b00013b4e0500033b5b0300013b5f0200033c170100013c2a0200013c2d0600013c390e00013c4f0500033c5a0400013c5f0200033d2a0300013d2f1600013d4e0600033d5a0500013d5f0300033e2a0300013e321000013e4d0700033e5a0300013e5f0300033f190100013f2d0300033f330300013f370600013f4d0600033f5e040003401a010001402d0300034033030001404e040003405d050003412d0300034133030001414e030003415d04000342060300064219010001423c0300014248030003424e030003425c010003425e01000343060600064319020001433c0300014348030003434e0300034406030006440a0100074418040001443c030001444a010003444d0400034509050007451804000145450100014549010003454b0600034609060007461804000146450100014649030003464d040003470806000747180400014745010001474a010003474c0400034818030001482703000348490600034919020001492703000349490400034a270300034a490400034b1a0100014b420300034b490300034c420a00034d420a00034e430800034e5f0100074f430600034f61010007503c010003504205000351210300035124020001513d010003513f01000351410600035225010001523c0a00035325020001533c0900035423030003542d0300015434020003543b05000354410100035524030003552c020003552e02000155310100035533060003553a0600035626020003562b05000356320d0003572a07000357320c0003582b09000358350200035840030008592d010003593f0200085a370200085b370300085d450400085e440100085e450200095e480300085f420100095f440400095f4803000860430a00096144050009","0d220100000f210100000f3601000110210100001036020001104701000011210200001124010002113401000111360200011224010002123504000112460100001324020002133103000113350400011347010000134a0100021424020002142b02000114300400011435030001143d010001143f0100011524010002152a030001152e0200011531070001153e010001154001000115490200021629040001162f010001163203000116360100011640020001172806000117330200011740020001182508000118410100011846010001191f0e000119470300011a1e0f00011a480300011b1f0a00011b450300031b4a0100031c1f0200011c450300031c4a0300031d1f0200011d450300031d4b0200031e1f0200011e4b0200031f1e0400011f4c010003201e02000120210100012031020003203a0100032043010003211e01000121240300032128020003213004000321390300032142030003221d01000122220100032227040003222f06000322390400032241050003231c01000123210b0003232f0700032338060003233f080003241a02000124210200032426060003242e06000324380600032440060003244f010003251904000125270300032530030003253903000325410400032550010003261903000126200100032631010003263a01000326500100032719030001271e010003274f0300032819030001281c040003284f0300032919030001291c03000329500200032a190300012a1c0300032a4d0100012a510100032b170500012b1c0300032b220100042b4d0200012b520100032c150700012c1d0200032c220200042c4d0300012d140800012d1d0200032d220300042d4d0200012d520100032e150400012e1a0200012e1d0200032e220400042e4d0300012e520200032f150300012f1d0200032f220300042f4d0300012f510300033015020001301e01000330220300043025010005304d030001305104000331140100013116020001311e0100033123020004314d030001315005000332140100013216010001321f0100033223020004324c0400013251040003331501000133170100013318030003334c0400013351030003341402000134180300033428010005344b0500013452020003351403000135180300033528020005354b050001355202000336140200013618030001363601000e363803000e364a050001365301000337140300013718030001373803000e37490600013750010003375202000338140200013818030001383401000f383702000f383901000e383b02000f3848060001384f010003385104000339150200013921010001393002000f393a05000f3947070001395002000339530200033a150100013a210200013a3c02000f3a460700013a500100033a520300033b150200013b210300013b450700013b4f0500033c150200013c430800013c500400033d150200013d2a0100013d410900013d500300033e150300013e2b0300013e3e0b00013e500300033f150100013f180100013f2d0300013f3c0b00013f510200034015020001402d010003402f04000140390c0001404d01000340500300034115040001412d0300034132100001414c07000342160100014217010003421901000142340c000142480b0003431801000343370800014348030003434c060003441601000144170100034419010003443c0300014448030003444c040003451701000145180100034545030001454d020003461601000146180100014645030001464d02000347170200014745010001474d02000348170200014827030003484d02000349180100014927030003494b010003494d0300034a1f0100014a270300034a4a0100034a4c0400034b180100014b1e0100014b200100014b420300034b480800034c1a0300034c1e0100034c200100034c210100014c420d00034d1a0400034d1f0100034d210200034d410c00034e1b0400034e200400034e410a00034f410600035040050003513f060003523f050003533e050003542f010001543c070003552f010001553b070003562b010001562e020001563a070003572a010001572c01000157300100035736030001573a06000357450200065819020006581e0100065831050003583603000158390700035918050006592d01000359310d00035a1b0300075a2d0200035a300d00035b1b0400075b2e0600035b350100035b3a0200035b4a0300075c1b0500075c320100035c3e0300085c4b030007","102201000012210100001236010001132101000013360200011347010000142102000014240100021434010001143602000115210200001524010002153504000115460100001624020002162b010001163103000116350400011647010000164a0100021724020002172b02000117300400011735020001173d0300011824010002182a030001182e0100011831070001183e010001184001000118490200021929040001192f0100011932030001193601000119400300011a290400011a330200011a410100011b270600011c1f0e00011c480200011d1e0f00011d450300031d490100011e1f0d00011f1e0300011f4b020003201e030001204b020003211e0300012124030003214c010003221d0500012224030003231d030001232101000123240300032331020003233a0100032343010003234d010003241d0200012427010001242802000324300400032439030003243f060003251d01000125200300032527040003252f06000325390400032541050003254e010003261c01000126200400032626060003262f07000326380600032641060003271b01000127210200032726060003272e06000327380600032740060003274f010003281a03000128200200032827040003283003000328390300032841040003284f0200032919030001292001000329280200032931010003293a0100032942020003294f0200032a180400012a500200032b170500012b1e0200032b240100042b2c0200102b3e0200042b510100032c130300012c170500012c1c0300032c230300042c3d0400042d120500012d180300012d1c0300032d230400042d370200042d3d0400042d4d0100012e120500012e180300012e1c0300032e220500042e360400042e3c0100042e3e0300042e4d0200012e520100032e580100012f110500012f190100012f1c0300032f220400042f350600042f3d0100042f3f0100042f440100052f4d0300012f510300032f580100012f5a0100033010040001301c03000330220400043036050004303e0100043043030005304d02000130510300033058020001305b01000331100300013114010001311d02000331220400043138020004313f0100053141060005314d0300013150040003315802000132100300013214010001321d0200033222030004322c01000532400100053242050005324d03000132500400033259020001325b010003330f04000133150100013318030003331e0100033322030004332b04000533400200053343030005334d03000133510300033359020001335b020003340f0400013418030003341e0100033423020004342a060005343f040005344d0300013451030003345a010001345b020003350f0400013518030003351f0100033523020004352a060005353e050005354c0400013552020003355c010003360e0400013618030001362a050005363d060005364c0400013653010003365c020003370e0500013718030001372a040005373e040005374b050001375b010001375d010003380e04000138180300013828010005382b030005383f020005384b0500013852020003385a030001385d010003390f0300013928050005394a050001394f060003395a030001395e0100033a0d0100013a100100013a2a0300053a490600013a500500033a5a0300013a5e0100033b0c0300013b100100013b480600013b4f0600033b5a0400013b5e0200033c0c0400013c470700013c500200033c530200033c5a0300013c5e0200033d0c0400013d460700013d500100033d520200033d5c0100013d5f0100033e0c0400013e450700013e510200033e5b0100013e5f0100033f0b0400013f430800013f510200033f60010003400b0500014015010001402a01000140410900014051020003405b0200014060010003410a040001410e0100034115020001412b030001413e0b00014151020003415b0300014160020003420a040001420f0100034217010001422d060001423c0b00014248030003424f050003425a04000142610100034309050001430f020003432f060001433b0a00014348030003434e060003435a050001436102000344090500014410010003441801000144321000014448030003444d070003445906000144610200034509040001451901000145370900014545030001454d060003455a04000145610200034608050001461a01000146390600014645030001464e040003465b02000146610300034708040001473b0200014745030001474e030003475a010001475e06000348090300014827030003484e030003485a010001485d070003491101000349160100014927030003494e030003495c010003495e0500034a0b0300034a100300034a160200014a270300034a4a0100034a4d0400034a5c0600034b0d0700034b170200014b420300034b490100034b4b0600034b5d0200034c100400034c180100014c420300034c490300034c4d0400034d190100014d420300034d4a0100034d4c0400034e1b0300014e490600034f1b0300014f49040003501c0200015049040003512103000351240300015149030003520501000652210300035224030001524408000353040200065321030003532403000153430900035404040006540a010006542f010001543c03000354430800035504030006552f010001553c03000355430600035607040007562f010001563c030003564205000357070500075736030001573d010003573f010003574106000358070500075836030001583c0a00035936030001593c0900035a230300035a340200035a3b0500035a410100035b240300035b2c0200035b310100035b330600035b3a0600035b460100085c260200035c2b0500035c320d00035d2a0700035d320c00035e2b0900035e350200035e4d0100095f2d0100035f4b0100095f4d010009"]},"city":{"normal":{"":"#FF9A58","":"#ABBF9A","":"#859A75","":"#DDF056","":"#63718D","":"#B8CA31","":"#3F4D68","":"#794D29","":"#8D6A52","":"#68462E","":"#5A4D3F","":"#8D95A3","":"#68707E","":"#7F7163","":"#D97534"},"rage":{"":"#FF9A58","":"#BFD371","":"#99AD4D","":"#FFA857","":"#7F5671","":"#D98333","":"#5A314D","":"#794D29","":"#8D6A52","":"#68462E","":"#4D313F","":"#BB8D78","":"#966853","":"#715663","":"#D97534"},"frames":["132c1200001d340100011e230300011e340200011f0e0300011f230400011f350200011f5e010001200a010001200d0400012023040001202801000220360200022059020001205d020001210e03000121230400012128010002213601000221450100022158020001215e010001221103000222230400012257030001225e040002230a010001230d0100012311030002232501000123270200022357040001235e040002240f0500022426040002245f020002250c08000225270400022541010001255a0700022613010002262802000229250100022a260100022d080500012d1a0900032d490700032d550100042d5c0600012e070500012e1d0800032e470a00032e5b0700012f090200012f1e0800032f460b00032f5b070001300c040002301d02000530450700033051020005305c0200013063020002310b050002311601000331440700033151030005315c0200013163020002320d020002321503000332420800033251030005325c02000132630200023315040003333003000433410800033351030005335e0700023415040003342b0100053430050004343701000434400800033451030005345f0700023506040004350b0100043515030003352c0100053530080004353f08000335470100053551030005355f06000236050300043618020005362509000536310100043644100005371803000537260800053731010004373702000637420100053744100005380a0300063818020005382706000538310200043836050006384310000539080400063932010004393605000639600400043a320200043a360400063a5f0300043b330100043b350500063c340500063c5f0100063c640300063d350400063d600100063d620400063e161b00033e350300063e3c1500033f151c00033f3b160003404b03000541181c0005413f15000542181b0005423f1400054f1e0100074f4b01000759290600085a2b0200085b250c00095c240100095c2d0400095c430600085d450200085e3f0c00095f3e0100095f47040009","142c1200001e340100011f230300011f34020001200e03000120230400012035020001205e010001210a010001210d0400012123040001212801000221360200022159020001215d020001220e03000122230400012228010002223601000222450100022258020001225e010001231103000223230400012357030001235e040002240a010001240d0100012411030002242501000124270200022457040001245e040002250f0500022526040002255f020002260c08000226270400022641010001265a040002265f020002271301000227280200022a250100022b260100022e080500012e1a0900032e490700032e550100042e5c0600012f080500012f1d0800032f470a00032f5b0700013007040001300c010001301a010005301e08000330460b0003305c0700013107040001310c040002311d02000531450700033151020005315c02000131630200023209020001320c040002321601000332440700033251030005325e070002330c040002331503000333420800033351030005335e070002340a0600023415040003343003000434410800033451030005345f060002350d0200023515040003352b01000535300500043537010004354008000335510300053615030003362c0100053630080004363f0800033651030005371802000537250900053731010004374410000538060400043818030005382608000538310100043837020006384201000538441000053860040004390503000439180200053927060005393102000439360500063943100005395f0300043a320100043a360500063b0a0300063b320200043b360400063b5f0100063b640300063c080400063c330100043c350500063c600100063c620400063d340500063e350400063f161b00033f350300063f3c15000340151c0003403b160003414b03000542181c0005423f15000543181b0005433f140005501e010007504b0100075c290600085c430600085d2b0200085d450200085e250c00095e3f0c00095f240100095f2d0400095f3e0100095f47040009","132c1200001d340100011e230300011e340200011f0e0300011f230400011f350200011f5e010001200a010001200d0400012023040001202801000220360200022059020001205d020001210e03000121230400012128010002213601000221450100022158020001215e010001221103000222230400012257030001225e040002230a010001230d0100012311030002232501000123270200022357040001235e040002240f0500022426040002245f020002250c08000225270400022541010001255a040002255f0200022613010002262802000229250100022a260100022d090400012d1a0900032d490700032d550100042d5c0700012e080500012e1d0800032e470a00032e5c0700012f080500012f1e0800032f460b00033007040001300d030002301d02000530450700033051020005305e0700023107040001310c040002311601000331440700033151030005315e0700023207040001320c0400023215030003324208000332510300053309020001330c0400023315040003333003000433410800033351030005340a010002340c0400023415040003342b0100053430050004343701000434400800033451030005350a0500023515030003352c0100053530080004353f080003354701000535510300053560040004360d0100023618020005362509000536310100043644100005365f030004371803000537260800053731010004373702000637420100053744100005375e01000638180200053827060005383102000438360500063843100005385f0100063864030006390604000439320100043936050006396001000639620400063a050300043a320200043a360400063b330100043b350500063c0a0300063c340500063d080400063d350400063e161b00033e350300063e3c1500033f151c00033f3b160003404b03000541181c0005413f15000542181b0005423f1400054f1e0100074f4b010007552a01000a59430600085a450200085b3f0c00095c290600085c3e0100095c470400095d2b0200085e250c00095f240100095f2d040009","142c1200001e340100011f230300011f34020001200e03000120230400012035020001205e010001210a010001210d0400012123040001212801000221360200022159020001215d020001220e03000122230400012228010002223601000222450100022258020001225e010001231103000223230400012357030001235e040002240a010001240d0100012411030002242501000124270200022457040001245e040002250f0500022526040002255f020002260c08000226270400022641010001265a040002265f020002271301000227280200022a250100022b260100022e080500012e1a0900032e490700032e550100042e5c0600012f080500012f1d0800032f470a00032f5b0700013007040001300c010001301a010005301e08000330460b0003305c0700013107040001310c040002311d02000531450700033151020005315c02000131630200023209020001320c040002321601000332440700033251030005325e070002330c040002331503000333420800033351030005335e070002340a0600023415040003343003000434410800033451030005345f060002350d0200023515040003352b01000535300500043537010004354008000335510300053615030003362c0100053630080004363f0800033651030005371802000537250900053731010004374410000538060400043818030005382608000538310100043837020006384201000538441000053860040004390503000439180200053927060005393102000439360500063943100005395f0300043a320100043a360500063b0a0300063b320200043b360400063b5f0100063b640300063c080400063c330100043c350500063c600100063c620400063d340500063e350400063f161b00033f350300063f3c15000340151c0003403b160003414b03000542181c0005423f15000543181b0005433f140005501e010007504b0100075c290600085c430600085d2b0200085d450200085e250c00095e3f0c00095f240100095f2d0400095f3e0100095f47040009","0212030001025a010001030e01000103110400010355020001035902000104120300010454020001045a0100010515030002052021000b054804000b0553030001055a040002060e010001061101000106150300020653040001065a0400020713050002075b0200020810080002082105000c082805000c082f05000c083605000c083d05000c084402000c084b04000c0856040002085b0200020917010002100c0400011059060001110b0500011158070001120b040001122c1200001258080001130a050001131004000213580200011360020002140c020001140f040002145b070002150f040002155b070002160e050002165b0700021710020002175b0100021a090600041a5d0400041b080300041b0c0400041b5c0300041c0b0100041c0d0400041c340100011d0c0100041d0d0100061d230300011d340200011d610300061e0b0200061e230400011e350200011e5f0400061f230400011f280100021f35020002201401000620230400012028010002203502000220570200042115010006212304000121560300042225010001222702000222560400042313010004231601000623260400022355050004240f04000424130100062414010004242704000224410100012455050004245c010006250d07000425140100062515010004251701000625280200022554050004255b040006260c09000426150400062653060004265b050006270d06000427140500062753050004275a050006280d010004281306000628250100022853050004285a050006290e01000429120700062926010002295304000429590500062a0e0100042a110700062a530300042a590500062b0f0100042b100700062b540200042b580500062c100600062c1a0900032c490700032c580500062d110400062d1d0800032d470a00032d570500062e110300062e1e0800032e460b00032e570500062f120100062f1d0200052f450700032f510200052f58030006301601000330440700033051030005305901000631150300033142080003315103000532150400033230030004324108000332510300053315040003332b01000533300500043337010004334008000333510300053415030003342c0100053430080004343f0800033447010005345103000535180200053525090005353101000435441000053618030005362608000536310100043637020006364201000536441000053718020005372706000537310200043736050006374310000538320100043836050006393202000439360400063a330100043a350500063b340500063c350400063d161b00033d350300063d3c1500033e151c00033e3b1600033f4b03000540181c0005403f15000541181b0005413f1400054e1e0100074e4b010007532405000d533e05000d542a01000a552a01000a562803000a564005000a5c290600085c430600085d2b0200085d450200085e250c00095e3f0c00095f240100095f2d0400095f3e0100095f47040009","162c1200002034010001212303000121340200012223040001223502000123230400012328010002233502000224230400012428010002243502000225230400012625010001262702000227260400022827040002284101000129280200022c250100022d26010002301a0900033049070003311d08000331470a0003321a010005321e08000332460b00033257030004331d0200053345070003335102000533580200043416010003344407000334510300053515030003354208000335510300053615040003363003000436410800033651030005365c0100063715040003372b0100053730050004373701000437400800033751030005375a010004380e0100043815030003382c0100053830080004383f0800033851030005385a020004390d0200043918020005392509000539310100043944100005395a030004395e0100063a0d0200043a180300053a260800053a310100043a370200063a420100053a441000053a5a0300043b0c0300043b180200053b270600053b310200043b360500063b431000053b5a0300043b5f0100063c0b0400043c110100063c320100043c360500063c5d0200063c600100063d0c0300043d100200063d320200043d360400063d5d0400063e0e0100043e100200063e330100043e350500063e5a0100043e5d0400063f0f0300063f340500063f5a030004403504000641161b00034135030006413c15000342151c0003423b1600034321030005440904000444181c0005443f150005445d020004450803000445181b0005453f140005455c030004455f030006460e010006465f040006470d030006475e060006480b040006485e0500064c100100014d0e0400014e0d0500014e5d0100024f0e0200014f110100014f5d010002505d010002521803000152540100015318030001534f020001535302000153560100025419020001544e0200015454010001551b030002554d0300015554040002561b030002564d040001565404000257140100025719050002575502000258150900025850070002591d0100025b0a03000b5b221e000b5b4702000b5b5e01000b5e0c02000c5e2505000c5e2c05000c5e3305000c5e3a05000c5e4104000c5e4902000c5e6002000c","055e01000b065e01000b075e01000b076101000c085e01000b086101000c095e01000b0b6101000c0c6101000c1160010001125b020001125f0200011262010002135a0200011360010001136201000214590300011460040002155904000115600400021661020002175c07000219080300011933040001193d0600011a040100011a070400011a250100011a310400011a3e0500011b080300011b250100011b300500011c0b0300021c240100011c310400011c360500021c440200021d040100011d070100011d0b0300021d240100011d320300011d360400021d440200021e090500021e230300011e330100021e360300021e440200021f060800021f230400011f270200021f340100021f370100021f43030002200d0100022023040001202801000220350200022044020002212304000121280100022135020002214501000222230400012325010001232702000224260400022527040002254101000125600400042628020002265f030004285703000428640300062925010002295605000429620400062a100100042a260100022a550600042b0f0200042b540700042c040600042c0f0100042c540600042d030300042d070400042d120300062d1a0900032d490700032d550300042d5a0300062e060100042e080400042e120300062e1d0800032e470a00032e560100042e590500062f080100062f120200062f1e0800032f460b00032f5806000630060400063012010006301d020005304507000330510200053058060006310f01000631120100063116010003314407000331510300053159040006320e040006321503000332420800033251030005325a020006330e040006331504000333410800033351030005340f0200063415040003342b010005344008000334510300053515030003352c010005353f0800033547010005355103000536180200053625090005363201000436441000053718030005372608000537310600043742010005374410000538180200053827060005383102000438340200043843100005393201000439360100063a320200043a360400063b330100043b350500063c340500063d350400063e161b00033e350300063e3c1500033f151c00033f3b160003404b03000541181c0005413f15000542181b0005423f1400054f1e0100074f4b010007552a01000a5c290600085c430600085d2b0200085d450200085e250c00095e3f0c00095f240100095f2d0400095f3e0100095f47040009","0434020000045e01000b0534020000055e01000b065e01000b066101000c075e01000b076101000c085e01000b0a6101000c0b6101000c1060010001115b020001115f020001125a0200011260010001126201000213590300011360040002145904000114600400021561020002165c07000218080300011833040001183d0600011904010001190704000119250100011931040001193e0500011a080300011a250100011a300500011b0b0300021b240100011b310400011b360500021b440200021c040100011c070100011c0b0300021c240100011c320300011c360400021c440200021d090500021d230300011d330100021d360300021d440200021e060800021e230400011e270200021e340100021e370100021e430300021f0d0100021f230400011f280100021f350200021f44020002202304000120280100022035020002204501000221230400012225010001222702000223260400022427040002244101000124600400042528020002255f030004275703000427640300062825010002285605000428620400062910010004292601000229550600042a0f0200042a540700042b040600042b0f0100042b540600042c030300042c070400042c120300062c1a0900032c490700032c550300042c5a0300062d060100042d080400042d120300062d1d0800032d470a00032d560100042d590500062e080100062e120200062e1e0800032e460b00032e580600062f060400062f120100062f1d0200052f450700032f510200052f58060006300f01000630120100063016010003304407000330510300053059040006310e040006311503000331420800033151030005315a020006320e040006321504000332410800033251030005330f0200063315040003332b010005334008000333510300053415030003342c010005343f080003344701000534510300053518020005352509000535320100043544100005361803000536260800053631060004364201000536441000053718020005372706000537310200043734020004374310000538320100043836010006393202000439360400063a330100043a350500063b340500063c350400063d161b00033d350300063d3c1500033e151c00033e3b1600033f4b03000540181c0005403f15000541181b0005413f1400054e1e0100074e4b010007532405000d533e05000d542a01000a552a01000a562803000a564005000a5c290600085c430600085d2b0200085d450200085e250c00095e3f0c00095f240100095f2d0400095f3e0100095f47040009","122c1200001c340100011d230300011d340200011e0e0300011e230400011e350200011e5e0100011f0a0100011f0d0400011f230400011f280100021f350200021f590200011f5d020001200e03000120110100022023040001202801000220350200022058020001205e010001211103000221230400012157030001215e040002220a010001220d0100012211030002222501000122270200022257040001225e040002230f0500022326040002235f020002240c08000224270400022441010001245a07000225130100022528020002282501000229260100022c080500012c1a0900032c490700032c550100042c5c0600012d090300012d1d0800032d470a00032d5b0700012e1e0800032e460b00032e5b0700012f0b0500022f1d0200052f450700032f510200052f5c0200012f62030002300d020002301601000330440700033051030005305c0200013063020002311503000331420800033151030005315c02000131630200023215040003323003000432410800033251030005325c02000132630200023306040004330b0100043315040003332b0100053330050004333701000433400800033351030005335f0600023405030004340a0100043415030003342c0100053430080004343f08000334470100053451030005345f0700023518020005352509000535310100043544100005355f060002360a030006361803000536260800053631010004363702000636420100053644100005370804000637180200053727060005373102000437360500063743100005383201000438360500063932020004393604000639600400043a330100043a350500063a5f0300043b340500063c350400063c5f0100063c640300063d161b00033d350300063d3c1500033d600100063d620400063e151c00033e3b1600033f4b03000540181c0005403f15000541181b0005413f1400054e1e0100074e4b010007533e05000d5629060008564005000a572b02000858250c00095924010009592d0400095c430600085d450200085e3f0c00095f3e0100095f47040009","1b330400011b3d0600011c250100011c310400011c390300021c3e0500011d250100011d300500011e240100011e310400011e360500021e440200021f240100011f320300011f360400021f440200022023030001203301000220360300022044020002212304000121270200022134010002213701000221430300022223040001222801000222350200022244020002232304000123280100022335020002234501000224230400012525010001252702000226260400022727040002274101000128280200022b250100022c260100022f1a0900032f49070003301d08000330470a0003311a010005311e08000331460b00033157030004321d020005324507000332510200053258020004331601000333440700033351030005341503000334420800033451030005351504000335410800033551030005355c0100063615040003362b01000536400800033651030005365a010004370e0100043715030003372c010005373f0800033751030005375a020004380d0200043818020005382509000538320100043844100005385a030004385e010006390d02000439180300053926080005393106000439420100053944100005395a0300043a0c0300043a180200053a270600053a310200043a340200043a431000053a5a0300043a5f0100063b0b0400043b110100063b320100043b360100063b5d0200063b600100063c0c0300043c100200063c320200043c360400063c5d0400063d0e0100043d100200063d330100043d350500063d5a0100043d5d0400063e0f0300063e340500063e5a0300043f3504000640161b00034035030006403c15000341151c0003413b1600034221030005430904000443181c0005433f150005435d020004440803000444181b0005443f140005445c030004445f030006450e010006455f040006460d030006465e060006470b040006475e0500064c0d0400014d0d0500014d5d0100024e0d0500014e5d0200024f100100024f5d010002514b010007521803000152540100015318030001534f020001535302000153560100025419020001544e0200015454010001551b030002554d0300015554040002561b030002564d040001565404000257140100025719050002575502000258150900025850070002591d0100025b0a03000b5b221e000b5b4702000b5b5e01000b5e0c02000c5e2505000c5e2c05000c5e3305000c5e3a05000c5e4104000c5e4902000c5e6002000c","0b260300000c260500000d260300000d2a02000e0e260100000e2904000e0f2904000e102903000e112901000e12270100001c420100011d3f0400011e3d0600011f3b080001203a09000120430300022136040001213b06000121430300022234070001223c0300012243030002233201000123340800012343030002243102000124350500012443030002253003000125370100012543030002262f0500012636020002264303000227290100012731020001273901000227410500022835010002283b0200022842040002293c03000229430300022a350100022a3f0100022a420100022a440100022b410300022c430100022f1a0700032f260100022f4b050003301d050003304a0700033058010004311a010005311e05000331490800033157040004321d020005324806000332510200053258040004331601000333470700033351030005341503000334460700033451030005350e010004351504000335450700033551030005360d020004361504000336440700033651030005365a010004370c030004371503000337420800033751030005375a020004380b04000438180200053825060005383205000438490b0005385a030004390b040004391101000639180300053926060005393106000439480c0005395a010004395d0400063a0a0500043a100200063a180200053a270600053a310500043a470c00053a5a0200043a5d0500063b0b0400043b0f0300063b320100043b360500063b5a0300043b5d0400063c0d0100043c0f0300063c320200043c360400063c5a0300043d0f0300063d330100043d350500063d5a0300043e100200063e340500063e5a0200043f100100063f350400063f5b01000440161b00034035030006403c150003410704000441151c0003413b160003420603000442210300054261030006430c01000643181c0005433f150005435e070006440b03000644181b0005443f140005445e0800064509040006455f0600064b060700014b5e0500014c0a0300014c620100014d060100014d090100014d0b0200014d5d0200014e0d0300024e5c0200014e630300024f0d0300024f5b0300014f6204000250060100015009010001500d030002505b0400015062040002510b050002511e010007514b01000751630200025208080002525e070002530f0100025f0811000b5f211f000b5f4610000b5f5b06000b603101000c620a02000c620e05000c621505000c621c02000c622305000c622a05000c623105000c623805000c623f05000c624902000c624d05000c625405000c625e02000c626202000c"]},"forest":{"normal":{"":"#A871D6","":"#834DB0","":"#F4E2C2","":"#CEBC9C","":"#9E714D","":"#794D29","":"#83B463","":"#5E8F3F","":"#8ED071","":"#69AA4D","":"#FFF6E3","":"#D9CFBD","":"#F6FFBB","":"#CFD996","":"#714B63","":"#4D273F"},"rage":{"":"#E476A8","":"#BE5283","":"#FFBB9A","":"#D99675","":"#9E714D","":"#794D29","":"#DDA048","":"#B87A24","":"#8ED071","":"#69AA4D","":"#FFD8C2","":"#D9B39C","":"#F6FFBB","":"#CFD996","":"#714B63","":"#4D273F"},"frames":["063f0200000729010000073e0900000824070000083e0b000009210b000009450200000a1f0e00000a3f0100000a460500010b1f0900000b3e0300000b450800010c210400000c3e0400000c450600010d3d0500000d450500010d570100000e3b0700000e450400010e590100000f320100000f390900000f460300010f5b01000010330e000010470100011111030000112401000011340c000011580100001210050000122303000012370600001257030000125e010001130f060000133d0500011357040000135e020001140e0700001427010001143c0700011456050000145f010001150d0700001527020001153c0800011555030000155f020001160d060000161f020000163c0600011653040000165b010001165f020001170e040000171a070000173c040001174e090000175a040001175f020001180f020000181b070000183d030001184f0900001859040001185f02000119110c00011923010001192e110001194908000119570400011a111300011a2e1100011a491200011b121100011b2f0f00011b4a100001261b07000226310500022648050002271a08000227300600022747060002281a08000228320400022847060002291a030002292204000329360400032947030002294e0200032a190400022a220400032a360400032a480200022a4e0200032b190400022b220300032b360300032b4e0200032c190400022c230200032c330100022c370200032c470100022c4e0200032d190400022d240100032d330200022d380100032d470200022d4e0300032e190300022e330300022e470300022e4f0200032f180400022f320400022f460400022f4f0200032f58010004301804000230320400023046040002304f0200033058010004311804000231310500023146020002314f02000331580100043218040002321e01000332310500023244030002324f030003325801000433100100043318030002331d03000333300600023342050002335002000333590200043417040002341d040003342b0500023432030002343f09000234500200033459010004345b0100043517040002351c050003352c06000235400800023549030002355002000335590200043617040002361c05000336250900033634050003363a070003364204000236500200033659010004365c01000537120100053717040002371c04000337260d000337350d00033750030003375c0100053817030002381b05000338270e000338360d00033850030003385a0100043916040002391b0400033950030003395a0100043a160400023a1b0400033a500300033a5a0100043b160400023b1b0400033b500300033c160400023c1b0300033c500300033d160300023d1b0300033d280300063d2c0300063d300700063d380300063d3c0700063d500300033e160300023e1b0300033e270200063e2a0300063e2e0300063e320300063e360300063e3a0300063e3e0300063e430100063e500300033f160300023f1b0300033f260300063f2b0100063f2e0100063f300100063f330100063f360200063f3e0100073f3f0200063f440100073f500300034016030002401b030003402501000640270100064029010006402f01000640350100074037010006403d010007403f01000740450100074050030003410c0200084116030002411b0300034127010006412b01000741330100074135010007413b010007413d010007413f01000741430100074145010007414b0100024150030003415e01000542090600084216030002421b030003422b010007422d010007423301000742350100074237010007423b010007423d010007423f0100074245010007424b0200024250030003425e02000543090600084316030002431b030003432b010007432d010007433301000743350100074337010007433d010007434b0300024350030003435f0100054406030008440a06000844110100094416030002441c020003442c0100074434010007443c010007444b0300024450030003450603000845100300094516030002451c0200034534010007454a04000245500300034606040008460b01000946100300094616030002461c020003462001000a464a04000246500300034707030008470e0500094716030002471d010003472001000a474a0400024750030003480c010008480e0500094816040002481e0100034828010002484302000248490500024850030003485f0300084908020009490c010009490f03000949160400024927030002494204000249480500024950030003495b0700084a090500094a100200094a160300024a2301000b4a270400024a2f0400024a390400024a410600024a480500024a500300034a5a0300084a5e0500084b0d0200094b160300024b2301000b4b260500024b2d0700024b380e00024b490400024b500300034b590300084b5d0200084b600300084b640100094c160300024c260400024c2e0600024c360800024c400600024c4a0300024c4f0400034c590400084c5e0100094c5f0100084c600100094c630200094d160300024d250500024d2f0400024d370600024d410400024d4b0100024d4d0600034d580500084d5d0100094d5f0200094d620300094e160300024e240600024e300200024e380400024e420200024e4c0700034e580500084e5e0200094e610400094f170200024f250400024f390200024f490900034f5b0200084f5d0100094f600400095019010003502603000250460b0003505e0500095119060003512701000251410e0003515d050009521b0b0003523a130003525f020009531e2c00035423220003552a1400035a210100045b210100045b220100055b230100045b2b0300045c230100055c2c0200045c470200045d2e0100055d3d0100045d470200045e2e0300055e3d0100045e3e0100055e3f0100045e460400045f3f0100055f480100045f4a020005604a030005614a030005","083f0200000929010000093e0900000a240700000a3e0b00000b210b00000b450200000c1f0e00000c3f0100000c460500010d1f0900000d3e0300000d450800010e210400000e3e0400000e450600010f3d0500000f450500010f57010000103b07000010450400011059010000113201000011390900001146030001115b01000012330e000012470100011311030000132401000013340c000013580100001410050000142303000014370600001457030000145e010001150f060000153d0500011557040000155e020001160e0700001627010001163c0700011656050000165f010001170d0700001727020001173c0800011755030000175f020001180d060000181f020000183c0600011853040000185b010001185f020001190e040000191a070000193c040001194e090000195a040001195f0200011a0f0200001a1b0700001a3d0300011a4f0900001a590400011a5f0200011b110c00011b230100011b2e1100011b490800011b570400011c111300011c2e1100011c491200011d121100011d2f0f00011d4a100001271b07000227310500022748050002281a08000228300600022847060002291a080002293204000229470600022a1a0300022a220400032a360400032a470300022a4e0200032b190400022b220400032b360400032b480200022b4e0200032c190400022c220300032c360300032c4e0200032d190400022d230200032d330100022d370200032d470100022d4e0200032e190400022e240100032e330200022e380100032e470200022e4e0300032f190300022f330300022f470300022f4f020003301804000230320400023046040002304f020003311804000231320400023146040002314f020003321804000232310500023246020002324f02000332580100043318040002331e01000333310500023344030002334f030003335a0100043418030002341d0300033430060002344205000234500200033459010004345b01000435100100043517040002351d040003352b0500023532030002353f090002355002000335590200043617040002361c050003362c06000236400800023649030002365002000336590100043717040002371c05000337250900033734050003373a07000337420400023750020003375c0100053817040002381c04000338260d000338350d00033850030003385a0100053917030002391b05000339270e000339360d000339500300033a110100053a160400023a1b0400033a500300033b160400023b1b0400033b500300033c160400023c1b0400033c500300033d160400023d1b0300033d500300033e160300023e1b0300033e281c00063e500300033f160300023f1b0300033f270200063f2b0200063f2e0300063f320300063f360300063f3a0300063f3e0300063f430100063f500300033f5c0100054016030002401b030003402501000640270100064029010006402b010006402d0200064031010006403301000640360200064039010006403e010007403f01000640500300034116030002411b030003412501000641270100064129010006412f01000641350100074137010006413d010007413f01000741450100074150030003415e0100054216030002421b03000342270100064229010007422b01000742330100074235010007423b010007423d010007423f01000742430100074245010007424b01000242500300034316030002431b0300034327010006432b010007432d010007433301000743350100074337010007433b010007433d010007433f0100074345010007434b02000243500300034416030002441b030003442c01000744340100074436010007443c010007444b03000244500300034516030002451c020003452c01000745340100074536010007453c010007454b0300024550030003460a0600084616030002461c0200034634010007464a0400024650030003465e04000847090700084716030002471c020003472001000a474a0400024750030003475b0700084807010008480a05000848110100094816030002481d010003482001000a484a0400024850030003485a030008485e0500084907020008490b010008490e01000849110200094916030002491e01000349280100024943020002494905000249500300034959030008495d020008496002000849640100094a070300084a100300094a160300024a270300024a420400024a480500024a500300034a590400084a5e0100094a5f0100084a600100094a630200094b070400084b0c0100094b0e0500094b160300024b2301000b4b270400024b2f0400024b390400024b410600024b480500024b500300034b590400084b5d0100094b5f0200094b620300094c080200084c0e0500094c160400024c2301000b4c260500024c2d0700024c380e00024c490400024c500300034c5a0300084c5e0100094c610400094d090100094d0c0100094d0f0300094d160400024d260400024d2e0600024d360800024d400600024d4a0300024d4f0400034d5b0200084d5d0100094d600400094e090500094e100200094e160300024e250500024e2f0400024e370600024e410400024e4b0100024e4d0600034e5c0100094e5e0500094f0d0200094f160300024f240600024f300200024f380400024f420200024f4c0700034f5f03000950170200025025040002503902000250490900035119010003512603000251460b00035219060003522701000252410e0003531b0b0003533a130003541e2c00035523220003562a1400035c470200045d210100045d2b0200045d3d0100045d470200045e210100045e220100055e230100045e250100055e2a0400045e3d0100045e3f0100045e460400045f230100055f2c0100045f2e0200055f3f0100055f480100045f4a020005602e030005604a030005612e030005614a030005","063f0200000729010000073e0900000824070000083e0b000009210b000009450200000a1f0e00000a3f0100000a460500010b1f0900000b3e0300000b450800010c210400000c3e0400000c450600010d3d0500000d450500010d570100000e3b0700000e450400010e590100000f320100000f390900000f460300010f5b01000010330e000010470100011111030000112401000011340c000011580100001210050000122303000012370600001257030000125e010001130f060000133d0500011357040000135e020001140e0700001427010001143c0700011456050000145f010001150d0700001527020001153c0800011555030000155f020001160d060000161f020000163c0600011653040000165b010001165f020001170e040000171a070000173c040001174e090000175a040001175f020001180f020000181b070000183d030001184f0900001859040001185f02000119110c00011923010001192e110001194908000119570400011a111300011a2e1100011a491200011b121100011b2f0f00011b4a100001261b07000226310500022648050002271a08000227300600022747060002281a08000228320400022847060002291a030002292204000329360400032947030002294e0200032a190400022a220400032a360400032a480200022a4e0200032b190400022b220300032b360300032b4e0200032c190400022c230200032c330100022c370200032c470100022c4e0200032d190400022d240100032d330200022d380100032d470200022d4e0300032e190300022e330300022e470300022e4f0200032f180400022f320400022f460400022f4f0200032f58010004301804000230320400023046040002304f0200033058010004311804000231310500023146020002314f02000331580200043218040002321e01000332310500023244030002324f03000332580100043318030002331d03000333300600023342050002335002000333590100043417040002341d040003342b0500023432030002343f09000234500200033459010004345b0100043517040002351c050003352c0600023540080002354903000235500200033559020004355b0100053617040002361c05000336250900033634050003363a070003364204000236500200033717040002371c04000337260d000337350d00033750030003380f0100043817030002381b05000338270e000338360d000338500300033916040002391b04000339500300033a110100053a160400023a1b0400033a500300033b160400023b1b0400033b500300033c0e0100053c160400023c1b0300033c500300033d0e0100053d160300023d1b0300033d280300063d2c0300063d300700063d380300063d3c0700063d500300033e0e0100053e160300023e1b0300033e270200063e2a0300063e2e0300063e320300063e360300063e3a0300063e3e0300063e430100063e500300033f0f0100053f160300023f1b0300033f260300063f2b0100063f2e0100063f300100063f330100063f360200063f3e0100073f3f0200063f440100073f500300034016030002401b030003402501000640270100064029010006402f01000640350100074037010006403d010007403f01000740450100074050030003410c0100044116030002411b0300034127010006412b01000741330100074135010007413b010007413d010007413f01000741430100074145010007414b01000241500300034160010008420e0100054216030002421b030003422b010007422d010007423301000742350100074237010007423b010007423d010007423f0100074245010007424b0200024250030003425e0400084316030002431b030003432b010007432d010007433301000743350100074337010007433d010007434b0300024350030003435a030008435e0400084416030002441c020003442c0100074434010007443c010007444b0300024450030003445a020008445d0600084516030002451c0200034534010007454a04000245500300034559050008455e01000945620100094616030002461c020003462001000a464a04000246500300034659040008465d010009465e010008465f03000946630200094716030002471d010003472001000a474a04000247500300034759040008475e0200094762030009480a030008480e0100084816030002481e0100034828010002484302000248490500024850030003485a030008485e01000948600400094909050008490f01000849160300024927030002494204000249480500024950030003495b020008495d010009495f0400094a070100084a0a0500084a160300024a2301000b4a270400024a2f0400024a390400024a410600024a480500024a500300034a5c0100094a5e0400094b070200084b0b0100084b0d0200084b110100094b160300024b2301000b4b260500024b2d0700024b380e00024b490400024b500300034b5e0300094c070300084c100300094c160300024c260400024c2e0600024c360800024c400600024c4a0300024c4f0400034d070400084d0c0100094d0e0500094d160300024d250500024d2f0400024d370600024d410400024d4b0100024d4d0600034e080200084e0d0600094e160300024e240600024e300200024e380400024e420200024e4c0700034f090100094f0c0100094f0f0300094f170300024f250400024f390200024f490900035009020009500c02000950100200095019010003502603000250460b0003510a0500095119060003512701000251410e0003521b0b0003523a130003531e2c00035423220003552a1400035a470200045b460400045c2b0200045c480200045d210100045d2b0200045d4a0300055e210100045e220100055e230100045e250100055e2a0400045e4a0300055f230100055f2c0100045f2e020005602e030005612e030005","083f0200000929010000093e0900000a240700000a3e0b00000b210b00000b450200000c1f0e00000c3f0100000c460500010d1f0900000d3e0300000d450800010e210400000e3e0400000e450600010f3d0500000f450500010f57010000103b07000010450400011059010000113201000011390900001146030001115b01000012330e000012470100011311030000132401000013340c000013580100001410050000142303000014370600001457030000145e010001150f060000153d0500011557040000155e020001160e0700001627010001163c0700011656050000165f010001170d0700001727020001173c0800011755030000175f020001180d060000181f020000183c0600011853040000185b010001185f020001190e040000191a070000193c040001194e090000195a040001195f0200011a0f0200001a1b0700001a3d0300011a4f0900001a590400011a5f0200011b110c00011b230100011b2e1100011b490800011b570400011c111300011c2e1100011c491200011d121100011d2f0f00011d4a100001271b07000227310500022748050002281a08000228300600022847060002291a080002293204000229470600022a1a0300022a220400032a360400032a470300022a4e0200032b190400022b220400032b360400032b480200022b4e0200032c190400022c220300032c360300032c4e0200032d190400022d230200032d330100022d370200032d470100022d4e0200032e190400022e240100032e330200022e380100032e470200022e4e0300032f190300022f330300022f470300022f4f020003301804000230320400023046040002304f020003311804000231320400023146040002314f020003321804000232310500023246020002324f02000332580100043318040002331e01000333310500023344030002334f030003335a0100043418030002341d0300033430060002344205000234500200033459010004345b01000435100100043517040002351d040003352b0500023532030002353f090002355002000335590200043617040002361c050003362c06000236400800023649030002365002000336590100043717040002371c05000337250900033734050003373a07000337420400023750020003375c0100053817040002381c04000338260d000338350d00033850030003385a0100053917030002391b05000339270e000339360d000339500300033a110100053a160400023a1b0400033a500300033b160400023b1b0400033b500300033c160400023c1b0400033c500300033d160400023d1b0300033d500300033e160300023e1b0300033e281c00063e500300033f160300023f1b0300033f270200063f2b0200063f2e0300063f320300063f360300063f3a0300063f3e0300063f430100063f500300033f5c0100054016030002401b030003402501000640270100064029010006402b010006402d0200064031010006403301000640360200064039010006403e010007403f01000640500300034116030002411b030003412501000641270100064129010006412f01000641350100074137010006413d010007413f01000741450100074150030003415e0100054216030002421b03000342270100064229010007422b01000742330100074235010007423b010007423d010007423f01000742430100074245010007424b01000242500300034316030002431b0300034327010006432b010007432d010007433301000743350100074337010007433b010007433d010007433f0100074345010007434b02000243500300034416030002441b030003442c01000744340100074436010007443c010007444b03000244500300034516030002451c020003452c01000745340100074536010007453c010007454b0300024550030003460a0600084616030002461c0200034634010007464a0400024650030003465e04000847090700084716030002471c020003472001000a474a0400024750030003475b0700084807010008480a05000848110100094816030002481d010003482001000a484a0400024850030003485a030008485e0500084907020008490b010008490e01000849110200094916030002491e01000349280100024943020002494905000249500300034959030008495d020008496002000849640100094a070300084a100300094a160300024a270300024a420400024a480500024a500300034a590400084a5e0100094a5f0100084a600100094a630200094b070400084b0c0100094b0e0500094b160300024b2301000b4b270400024b2f0400024b390400024b410600024b480500024b500300034b590400084b5d0100094b5f0200094b620300094c080200084c0e0500094c160400024c2301000b4c260500024c2d0700024c380e00024c490400024c500300034c5a0300084c5e0100094c610400094d090100094d0c0100094d0f0300094d160400024d260400024d2e0600024d360800024d400600024d4a0300024d4f0400034d5b0200084d5d0100094d600400094e090500094e100200094e160300024e250500024e2f0400024e370600024e410400024e4b0100024e4d0600034e5c0100094e5e0500094f0d0200094f160300024f240600024f300200024f380400024f420200024f4c0700034f5f03000950170200025025040002503902000250490900035119010003512603000251460b00035219060003522701000252410e0003531b0b0003533a130003541e2c00035523220003562a1400035c470200045d210100045d2b0200045d3d0100045d470200045e210100045e220100055e230100045e250100055e2a0400045e3d0100045e3f0100045e460400045f230100055f2c0100045f2e0200055f3f0100055f480100045f4a020005602e030005604a030005612e030005614a030005","0409020008040c010008046102000805070500080540020000055e05000806080500080628040000063f070000065d020008066004000807050200080709040008070f01000907230b0000073e070000075c020008075f02000807620200080805030008080e02000908220c0000083e0400000845010001085c0300080860010009086201000908650100090906030008090a010009090c04000909220a0000093d0500000945050001095b040008096102000909640200090a070100080a0c0400090a230400000a3b0700000a450400010a5c0400080a600100090a630300090b070100090b0a0100090b0d0300090b230100000b320100000b390900000b460300010b5d0200080b5f0100090b620300090c080400090c0e0100090c330e00000c470100010c610200090d240100000d340c00000d580100000d610200090e230300000e370600000e570300000f120300000f3d0500010f5703000010100600001027010001103c0700011056050000110e0900001127020001113c0800011155030000120d090000121f020000123c0600011253040000125b010001130e060000131a070000133c040001134e090000135a040001140f030000141b070000143d030001144f0900001459040001145f01000115110c00011523010001152e110001154908000115570400011611130001162e11000116491200011712110001172f0f0001174a100001230f010004240f0100042411010004251b010002255701000426110100052613010005261a08000226480500022713020005271a080002273303000227470600022814010005281a03000228200200022832040002284707000229140100052919040002292204000329330300022946050002294e0200032a140100052a190400022a220300032a330100022a360300032a470400022a4e0200032b190400022b230200032b330200022b370200032b470100022b4e0200032c190400022c240100032c380100032c470200022c4e0300032d190300022d470300022d4f0200032e180400022e360100032e460400022e4f0200032f180400022f460400022f4f02000330180400023046020002304f0200033118040002311e0100033144030002314f0300033218030002321d030003324205000232500200033317040002331d040003332b030002333f09000233500200033417040002341c050003342c0300023440080002344903000234500200033517040002351c0500033525090003353e030003354204000235500200033617040002361c04000336260a0003363f03000336500300033717030002371b0500033727080003374003000337500300033816040002381b04000338500300033916040002391b04000339500300033a160400023a1b0400033a500300033b160400023b1b0300033b500300033c160300023c1b0300033c280300063c2c0300063c300700063c380300063c3c0700063c500300033d160300023d1b0300033d260100063d280100063d2a0100063d2c0100063d2e0100063d300100063d320100063d340100063d360100063d380100063d3a0100063d3c0100063d3e0300063d420100063d500300033e160300023e1b0300033e260300063e2a0200063e2e0100063e300100063e330100063e360200063e3a0100063e3e0100073e3f0200063e440100073e500300033f160300023f1b0300033f260100063f280100063f2a0100073f320100073f340100073f3a0100073f3c0100073f3e0100073f420100073f440100073f500300034016030002401b0300034029010007402b01000740330100074035010007403b010007403d010007403f0100074045010007404b01000240500300034116030002411b0300034129010006412b010007412d010007413301000741350100074137010007413b010007413d010007413f010007414b02000241500300034216030002421b030003422b010007422d0100074231010007423301000742350100074237010007423d010007424b03000242500300034316030002431c020003432b01000743330100074335010007433d010007434b03000243500300034416030002441c0200034434010007444a04000244500300034516030002451c020003452001000a454a04000245500300034616030002461d010003462001000a464a04000246500300034716030002471e0100034728010002474302000247490500024750030003481603000248270300024842040002484805000248500300034916030002492301000b4927040002492f04000249390400024941060002494805000249500300034a160300024a2301000b4a260500024a2d0700024a380e00024a490400024a500300034b160300024b260400024b2e0600024b360800024b400600024b4a0300024b4f0400034c160300024c250500024c2f0400024c370600024c410400024c4b0100024c4d0600034d160300024d240600024d300200024d380400024d420200024d4c0700034e170200024e250400024e390200024e490900034f190100034f260300024f460b00035019060003502701000250410e0003511b0b0003513a130003521e2c00035323220003542a1400035a470100045c2b0200045c470200045d210100045d2b0200045d3d0100045d470200045e210100045e220100055e230100045e250100055e2a0400045e3d0100045e3e0100055e3f0100045e410100055e460400045f230100055f2c0100045f2e0200055f3f0100055f480100045f4a020005602e030005604a030005612e030005614a030005","093f0200000a290100000a3e0900000b240700000b3e0b00000c210b00000c450200000d1f0e00000d3f0100000d460500010e1f0900000e3e0300000e450800010f210400000f3e0400000f45060001103d05000010450500011057010000113b07000011450400011159010000123201000012390900001246030001125b01000013330e000013470100011411030000142401000014340c000014580100001510050000152303000015370600001557030000155e010001160f060000163d0500011657040000165e020001170e0700001727010001173c0700011756050000175f010001180d0700001827020001183c0800011855030000185f020001190d060000191f020000193c0600011953040000195b010001195f0200011a0e0400001a1a0700001a3c0400011a4e0900001a5a0400011a5f0200011b0f0200001b1b0700001b3d0300011b4f0900001b590400011b5f0200011c110c00011c230100011c2e1100011c490800011c570400011d111300011d2e1100011d491200011e121100011e2f0f00011e4a100001291b070002293105000229480500022a1a0800022a300600022a470600022b1a0800022b320400022b470600022c1a0300022c220400032c360400032c470300022c4e0200032d190400022d220400032d360400032d480200022d4e0200032e190400022e220300032e360300032e4e0200032f190400022f230200032f330100022f370200032f470100022f4e0200033019040002302401000330380100033047020002304e03000331190300023147030002314f020003321804000232360100033246040002324f02000333180400023346040002334f02000334180400023446020002344f0200033518040002351e0100033544030002354f0300033618030002361d0300033642050002365002000336580100043717040002371d040003372b030002373f09000237500200033817040002381c050003382c03000238400800023849030002385002000338590100043917040002391c0500033925090003393e0300033942040002395002000339590200043a170400023a1c0400033a260a00033a3f0300033a500300033a590100043b170300023b1b0500033b270800033b400300033b500300033c0e0100043c160400023c1b0400033c500300033c5d0100043d160400023d1b0400033d500300033d5a0200043e0d0100043e160400023e1b0400033e500300033e5a0100043f0d0100043f160400023f1b0300033f500300033f5d02000540110100054016030002401b0300034027070006402f0300064033070006403b030006403f0300064050030003405c0100054116030002411b03000341270100064129010006412b010006412d010006412f0100064131010006413301000641350300064139010006413b010006413d010006413f010006414101000641500300034216030002421b03000342270100064229030006422d0200064231010006423301000642360200064239020006423e010007423f01000642420100064250030003425c0100054316030002431b03000343270100064335010007433b010007433d010007433f01000743410100074343010007434501000743500300034416030002441b03000344260100064428010006442c01000744340100074436010007443c010007443e01000744400100074444010007444b01000244500300034516030002451b0300034528010006452a010007452c010007453201000745340100074536010007453a010007453c010007453e0100074544010007454b0200024550030003460f0100044616030002461b030003462c010007463201000746340100074636010007463a010007463c010007463e010007464b03000246500300034716030002471c020003472c01000747340100074736010007473e010007474b0300024750030003480f0200054816030002481c0200034833010007484a0400024850030003490f01000549110100054916030002491c020003492001000a494a04000249500300034a100200054a160300024a1d0100034a2001000a4a4a0400024a500300034b100100054b160300024b1e0100034b280100024b430200024b490500024b500300034c110100054c160200024c270300024c420400024c480500024c4f0400034d190100034d2301000b4d270400024d2f0400024d390400024d410600024d480500024d4d0600034e190200034e2301000b4e260500024e2d0700024e380e00024e470200034e4d0600034f190300034f260400024f2e0600024f360800024f400600024f460400034f4d05000350190100035025050002502f040002503706000250410400025046050003504c05000351240600025130020002513804000251420200025146060003522504000252390200025246040003531a030008532603000253460400035351030008541608000854270100025441080003544d07000855170700085524020003553a0f0003554c09000856140200085618050008561e0300095624240003564c030008565005000856550100095714030008571f02000957261f0003574b03000857560100095814040008581e040009582a140003584b040008585001000958550200095915030008591a010009591d040009594a050008594f010009595102000959540300095a150200085a1c0500095a4a0500085a500100095a530400095b160100095b1d0400095b4d0200085b520500095c170200095c1a0200095c1e0200095c500500095d180500095d4d0100095d4f0500095e1b0300095e2c0200045e510200095f2c020004602e010005612e030005","033401000c043301000c063701000d063f020000071902000c0729010000073601000d073e080000074d02000c081803000c0825060000083e090000084c03000c091901000c091d01000d0924080000093f0100000945020000094d01000c095101000d0a1c03000d0a230a00000a3f0100000a460300010a5003000d0b1c02000d0b230500000b3e0300000b450400010b5002000d0c230300000c3e0400000c450400010d230400000d3d0500000d450400010e230400000e3b0700000e450400010f230300000f320100000f390900000f460300010f5a010001102401000010330e000010470100011059020001112401000011340c000011590100011213010000122303000012370600001314010000133d05000114140100001427010001143c070001145601000015130200001527020001153c08000115550300001613030000161f020000163c06000116530400001713030000171a070000173c040001174e0900001812050000181b070000183d030001184f090000185901000119170600011923010001192e110001194908000119570300011a160e00011a2e1100011a491100011b160d00011b2f0f00011b4a1000011e040500081f030600081f620300082004040008200a010009206103000821040200082107010008210a0200092160030008216402000822050100082209030009226004000822650100092267010009230705000923600400082364010009236602000924040100082407050009246103000824650100092503020008250803000925620200082564010009256701000926060100092609020009261b07000226310500022648050002266301000926650300092706020009271a080002273006000227470600022766020009281a08000228320400022847060002291a030002292204000329360400032947030002294e0200032a190400022a220400032a360400032a480200022a4e0200032b190400022b220300032b360300032b4e0200032c190400022c230200032c370200032c470100022c4e0200032c570100042c590100042d190400022d240100032d350200032d380100032d470200022d4e0300032d580100042d5b0100042e190300022e360200032e470300022e4f0200032f0f0200052f180400022f460400022f4f0200032f5a0200052f5d010005300d04000530180400023046040002304f020003305b02000531180400023146020002314f020003315c0100053218040002321e0100033244030002324f0300033318030002331d030003333503000e334205000233500200033417040002341d040003342a010003343701000e344008000234500200033517040002351c050003352b0100033540080002354903000235500200033617040002361c0500033625080003363902000f3640010003364204000236500200033717040002371c0400033726070003374101000337500300033817030002381b0500033827050003384201000338500300033916040002391b04000339500300033a160400023a1b0400033a500300033b160400023b1b0400033b500300033c160400023c1b0300033c500300033d160300023d1b0300033d280300063d2c0300063d300300063d360100063d380300063d3c0700063d500300033e160300023e1b0300033e270200063e2a0300063e2e0300063e320300063e360300063e3a0300063e3e0300063e430100063e500300033f160300023f1b0300033f260300063f2b0100063f2e0100063f300100063f330100063f360300063f3b0100063f3e0100073f3f0200063f440100073f500300034016030002401b030003402501000640270100064029010006402f01000640350100074037010006403d010007403f010007404501000740500300034116030002411b0300034127010006412b01000741330100074135010007413d010007413f01000741430100074145010007414b01000241500300034216030002421b030003422b010007422d010007423301000742350100074237010007423b010007423d010007423f0100074245010007424b02000242500300034316030002431b030003432b010007432d010007433301000743350100074337010007433d010007434b03000243500300034416030002441c020003442c0100074434010007443c010007444b03000244500300034516030002451c0200034534010007454a04000245500300034616030002461c020003462001000a464a04000246500300034716030002471d010003472001000a474a04000247500300034816030002481e0100034828010002484302000248490500024850030003491603000249270300024942040002494805000249500300034a160300024a2301000b4a270400024a2f0400024a390400024a410600024a480500024a500300034b160300024b2301000b4b260500024b2d0700024b380e00024b490400024b500300034c160300024c260400024c2e0600024c360800024c400600024c4a0300024c4f0400034d160300024d250500024d2f0400024d370600024d410400024d4b0100024d4d0600034e160300024e240600024e300200024e380400024e420200024e4c0700034f170200024f250400024f390200024f490900035019010003502603000250460b00035119060003512701000251410e0003521b0b0003523a130003531e2c00035423220003552a1400035c2b0200045c470200045d210100045d2b0200045d3d0100045d470200045e210100045e220100055e230100045e250100055e2a0400045e3d0100045e3e0100055e3f0100045e460400045f230100055f2c0100045f2e0200055f3f0100055f480100045f4a020005602e030005604a030005612e030005614a030005","033401000c043301000c053f020000061902000c0629010000063701000d063e080000064d02000c071803000c0725060000073601000d073f080000074c03000c0824080000083f0100000845020000091c03000d09230a0000093f0200000946030001095003000d0a1c02000d0a230500000a3e0300000a450400010a5002000d0b230300000b3e0400000b450400010c230400000c3d0500000c450400010d230400000d3b0700000d450400010e230300000e320100000e390900000e460300010e5a0100010f240100000f330e00000f470100010f59020001102401000010340c000010590100011113010000112303000011370600001214010000123d05000113140100001327010001133c070001135601000014130200001427020001143c08000114550300001513030000151f020000153c06000115530400001613030000161a070000163c040001164e0900001712050000171b070000173d030001174f090000175901000118170600011823010001182e1100011849080001185703000119160e0001192e11000119491100011a160d00011a2f0f00011a4a1000011d040500081e030600081e620300081f040400081f0a0100091f6103000820040200082007010008200a0200092060030008206402000821050100082109030009216004000821650100092167010009220705000922600400082264010009226602000923040100082307050009236103000823650100092403020008240803000924620200082464010009246701000925060100092509020009251b07000225310500022548050002256301000925650300092606020009261a080002263006000226470600022666020009271a08000227320400022747060002281a030002282204000328360400032847030002284e0200032919040002292204000329360400032948020002294e0200032a190400022a220300032a360300032a4e0200032b190400022b230200032b370200032b470100022b4e0200032b570300042c0c0100042c100100042c190400022c240100032c350200032c380100032c470200022c4e0300032c570100042c590200042d190300022d360200032d470300022d4f0200032d580100042d5c0100052e0e0100052e180400022e460400022e4f0200032e5b0100052e5d0100052f0f0200052f120100052f180400022f460400022f4f0200032f5a040005300e01000530180400023046020002304f0200033118040002311e0100033144030002314f0300033218030002321d030003323503000e324205000232500200033317040002331d040003332a010003333701000e334008000233500200033417040002341c050003342b0100033440080002344903000234500200033517040002351c0500033525080003353902000f3540010003354204000235500200033617040002361c0400033626070003364101000336500300033717030002371b0500033727050003374201000337500300033816040002381b04000338500300033916040002391b04000339500300033a160400023a1b0400033a500300033b160400023b1b0300033b500300033c160300023c1b0300033c280300063c2c0300063c300300063c360100063c380300063c3c0700063c500300033d160300023d1b0300033d260100063d280100063d2a0100063d2c0100063d2e0100063d300100063d320100063d340100063d360100063d380100063d3a0100063d3c0100063d3e0300063d420100063d500300033e160300023e1b0300033e260300063e2a0200063e2e0100063e300100063e330100063e360300063e3a0200063e3e0100073e3f0200063e440100073e500300033f160300023f1b0300033f260100063f280100063f2a0100073f320100073f340100073f3c0100073f3e0100073f420100073f440100073f500300034016030002401b0300034029010007402b01000740330100074035010007403d010007403f0100074045010007404b01000240500300034116030002411b0300034129010006412b010007412d010007413301000741350100074137010007413b010007413d010007413f010007414b02000241500300034216030002421b030003422b010007422d0100074231010007423301000742350100074237010007423d010007424b03000242500300034316030002431c020003432b01000743330100074335010007433d010007434b03000243500300034416030002441c0200034434010007444a04000244500300034516030002451c020003452001000a454a04000245500300034616030002461d010003462001000a464a04000246500300034716030002471e0100034728010002474302000247490500024750030003481603000248270300024842040002484805000248500300034916030002492301000b4927040002492f04000249390400024941060002494805000249500300034a160300024a2301000b4a260500024a2d0700024a380e00024a490400024a500300034b160300024b260400024b2e0600024b360800024b400600024b4a0300024b4f0400034c160300024c250500024c2f0400024c370600024c410400024c4b0100024c4d0600034d160300024d240600024d300200024d380400024d420200024d4c0700034e170200024e250400024e390200024e490900034f190100034f260300024f460b00035019060003502701000250410e0003511b0b0003513a130003521e2c00035323220003542a1400035a470100045c2b0200045c470200045d210100045d2b0200045d3d0100045d470200045e210100045e220100055e230100045e250100055e2a0400045e3d0100045e3e0100055e3f0100045e410100055e460400045f230100055f2c0100045f2e0200055f3f0100055f480100045f4a020005602e030005604a030005612e030005614a030005","053f0200000629010000063e0900000724070000073e0b000008210b00000845020000091f0e0000093f01000009460500010a1f0900000a3e0300000a450800010b210400000b3e0400000b450600010c3d0500000c450500010c570100000d3b0700000d450400010d590100000e320100000e390900000e460300010e5b0100000f330e00000f470100011011030000102401000010340c000010580100001110050000112303000011370600001157030000115e010001120f060000123d0500011257040000125e020001130e0700001327010001133c0700011356050000135f010001140d0700001427020001143c0800011455030000145f020001150d060000151f020000153c0600011553040000155b010001155f020001160e040000161a070000163c040001164e090000165a040001165f020001170f020000171b070000173d030001174f0900001759040001175f02000118110c00011823010001182e110001184908000118570400011911130001192e11000119491200011a121100011a2f0f00011a4a100001251b07000225310500022548050002261a08000226300600022647060002271a08000227320400022747060002281a030002282204000328360400032847030002284e0200032919040002292204000329360400032948020002294e0200032a190400022a220300032a360300032a4e0200032b190400022b230200032b330100022b370200032b470100022b4e0200032c190400022c240100032c380100032c470200022c4e0300032d190300022d470300022d4f0200032e180400022e360100032e460400022e4f0200032f180400022f460400022f4f0200032f5801000430180400023046020002304f02000330580100043118040002311e0100033144030002314f03000331590100043218030002321d030003324205000232500200033317040002331d040003332b030002333f090002335002000333590200043417040002341c050003342c0300023440080002344903000234500200033459010004345b0100043517040002351c0500033525090003353e0300033542040002355002000335590200043617040002361c04000336260a0003363f03000336500300033659010004365c0100053717030002371b050003372708000337400300033750030003375a010004375c0100053816040002381b04000338500300033916040002391b04000339500300033a160400023a1b0400033a500300033a5a0100043b160400023b1b0300033b500300033c160300023c1b0300033c280300063c2c0300063c300700063c380300063c3c0700063c500300033d160300023d1b0300033d260100063d280100063d2a0100063d2c0100063d2e0100063d300100063d320100063d340100063d360100063d380100063d3a0100063d3c0100063d3e0300063d420100063d500300033e160300023e1b0300033e260300063e2a0200063e2e0100063e300100063e330100063e360200063e3a0100063e3e0100073e3f0200063e440100073e500300033f0a0300083f0e0100083f160300023f1b0300033f260100063f280100063f2a0100073f320100073f340100073f3a0100073f3c0100073f3e0100073f420100073f440100073f500300034009050008400f0100084016030002401b0300034029010007402b01000740330100074035010007403b010007403d010007403f0100074045010007404b01000240500300034107010008410a0500084116030002411b0300034129010006412b010007412d010007413301000741350100074137010007413b010007413d010007413f010007414b0200024150030003415e0100054207020008420b010008420d02000842110100094216030002421b030003422b010007422d0100074231010007423301000742350100074237010007423d010007424b0300024250030003425e020005430703000843100300094316030002431c020003432b01000743330100074335010007433d010007434b0300024350030003435f0100054407040008440c010009440e0500094416030002441c0200034434010007444a04000244500300034508020008450d0600094516030002451c020003452001000a454a04000245500300034609010009460c010009460f0300094616040002461d010003462001000a464a04000246500300034709020009470c02000947100200094716030002471e0100034728010002474302000247490500024750030003480a0500094816030002482703000248420400024848050002485003000348600100084916030002492301000b4927040002492f0400024939040002494106000249480500024950030003495e0400084a160300024a2301000b4a260500024a2d0700024a380e00024a490400024a500300034a5a0300084a5e0400084b160300024b260400024b2e0600024b360800024b400600024b4a0300024b4f0400034b5a0200084b5d0600084c160300024c250500024c2f0400024c370600024c410400024c4b0100024c4d0600034c590500084c5e0100094c620100094d160300024d240600024d300200024d380400024d420200024d4c0700034d590400084d5d0100094d5e0100084d5f0300094d630200094e170200024e250400024e390200024e490900034e590400084e5e0200094e620300094f190100034f260300024f460b00034f5a0300084f5e0100094f600400095019060003502701000250410e0003505b020008505d010009505f040009511b0b0003513a130003515c010009515e040009521e2c0003525e0300095323220003542a1400035a470100045c470200045d3d0100045d470200045e3d0100045e3e0100055e3f0100045e410100055e460400045f3f0100055f480100045f4a020005604a030005614a030005","033401000c043301000c063701000d073601000d083f020000091902000c0929010000093e080000094d02000c0a1803000c0a250600000a3e0900000a4c03000c0b240800000b450200000c1c03000d0c230a00000c3f0100000c460300010c5003000d0d1c02000d0d230500000d3e0300000d450400010d5002000d0e230300000e3e0400000e450400010f230400000f3d0500000f450400011023040000103b07000010450400011123030000113201000011390900001146030001115a010001122401000012330e000012470100011259020001132401000013340c000013590100011413010000142303000014370600001514010000153d05000116140100001627010001163c070001165601000017130200001727020001173c08000117550300001813030000181f020000183c06000118530400001913030000191a070000193c040001194e0900001a120500001a1b0700001a3d0300011a4f0900001a590100011b170600011b230100011b2e1100011b490800011b570300011c160e00011c2e1100011c491100011d160d00011d2f0f00011d4a100001281b07000228310500022848050002291a080002293006000229470600022a1a0800022a320400022a470600022b1a0300022b220400032b360400032b470300022b4e0200032c190400022c220400032c360400032c480200022c4e0200032d190400022d220300032d360300032d4e0200032e190400022e230200032e370200032e470100022e4e0200032f190400022f240100032f350200032f380100032f470200022f4e030003301903000230360200033047030002304f02000331180400023146040002314f02000332180400023246040002324f02000333180400023346020002334f0200033418040002341e0100033444030002344f0300033518030002351d030003353503000e354205000235500200033617040002361d040003362a010003363701000e3640080002365002000336590100043717040002371c050003372b0100033740080002374903000237500200033817040002381c0500033825080003383902000f38400100033842040002385002000338590100043917040002391c040003392607000339410100033950030003395a0100043a170300023a1b0500033a270500033a420100033a500300033a590200043b160400023b1b0400033b500300033c0e0100043c160400023c1b0400033c500300033c5a0100043c5d0100043d160400023d1b0400033d500300033d5a0200043e0d0100043e160400023e1b0300033e500300033e5a0100043e5b0100053e5d0200053f100100053f160300023f1b0300033f270700063f2f0300063f330100063f380200063f3b0300063f3f0300063f430100063f500300033f5c0300054016030002401b03000340270100064029010006402b010006402d010006402f0100064031010006403301000640350300064039010006403b010006403f01000640410100064050030003405c0100054116030002411b030003412501000641270100064129010006412b010006412d0100064131010006413301000641370100064139010006413b010006413d010006413f01000641500300034216030002421b0300034225010006422701000642290100064235010007423b010007423d010007423f0100074243010007424501000742500300034316030002431b03000343270100064329010007432b010007432d0100074331010007433301000743350100074339010007433d010007433f01000743430100074345010007434b01000243500300034416030002441b030003442c01000744340100074436010007443c010007443e0100074444010007444b02000244500300034516030002451b030003452c01000745340100074536010007453c010007453e010007454b03000245500300034616030002461c020003462c01000746340100074636010007463e010007464b03000246500300034716030002471c0200034734010007474a0400024750030003480f0300054816030002481c020003482001000a484a040002485003000349110100054916030002491d010003492001000a494a04000249500300034a100200054a160300024a1e0100034a280100024a430200024a490500024a500300034b100100054b160300024b270300024b420400024b480500024b500300034c110100054c160200024c2301000b4c270400024c2f0400024c390400024c410600024c480500024c4f0400034d190100034d2301000b4d260500024d2d0700024d380e00024d490400024d4d0600034e190200034e260400024e2e0600024e360800024e400600024e470300034e4d0600034f190300034f250500024f2f0400024f370600024f410400024f460500034f4c0600035019010003502406000250300200025038040002504202000250460b000351250400025139020002514606000352260300025246040003531a03000853270100025341090003535103000854160800085423030003543a0f0003544d07000855170700085524240003554c09000856140200085618050008561e0300095625200003564c030008565005000856550100095714030008571f020009572a140003574b03000857560100095814040008581e040009584b040008585001000958550200095915030008591a010009591d040009594a050008594f010009595102000959540300095a150200085a1c0500095a4a0500085a500100095a530400095b160100095b1d0400095b4d0200085b520500095c170200095c1a0200095c1e0200095c500500095d180500095d2b0100045d470100045d4d0100095d4f0500095e1b0300095e2a0400045e3d0100045e3f0100045e460300045e510200095f2c0200045f48020004602e030005612e030005","163f0200001729010000173e0900001824070000183e0b000019210b000019450200001a1f0e00001a3f0100001a460500011b1f0900001b3e0300001b450800011c210400001c3e0400001c450600011d3d0500001d450500011d570100001e3b0700001e450400011e590100001f320100001f390900001f460300011f5b01000020330e000020470100012111030000212401000021340c000021580100002210050000222303000022370600002257030000225e010001230f060000233d0500012357040000235e020001240e0700002427010001243c0700012456050000245f010001250d0700002527020001253c0800012555030000255f020001260d060000261f020000263c0600012653040000265b010001265f020001270e040000271a070000273c040001274e090000275a040001275f020001280f020000281b070000283d030001284f0900002859040001285f02000129110c00012923010001292e110001294908000129570400012a111300012a2e1100012a491200012b121100012b2f0f00012b4a1000013219100002322a010002322e100002323f01000232430c00023318120002332b030002332f100002334003000233440b00023418130002342c010002342e01000234350b0002344101000234430c00023518040002351d020003352d03000335310500033545010002354f0200033618040002361d030003362c010003362e090003364f0300033718030002371d040003372c020003372f04000337500200033817040002381d050003382c0300033830010003384401000238500200033917040002391c050003392c040003394501000239500200033a170400023a1c0400033a260a00033a3c0500033a460100023a500200033a590100043b170400023b1c0400033b270800033b3d0500033b470100023b500300033c170300023c1b0500033c270700033c3e0500033c500300033d160400023d1b0400033d500300033d5a0100043e160400023e1b0400033e500300033f160400023f1b0400033f500300034016040002401b03000340500300034116030002411b0300034127070006412f03000641330100064139010006413b030006413f03000641500300034216030002421b03000342270100064229030006422d030006423103000642350300064239030006423e020006424102000642500300034316030002431b0300034326020006432a020006432d0200064331010006433301000643360200064339030006433e010007433f0100064341010007434201000643500300034416030002441b03000344260100064428010006442c010007442e01000644320100064434010007443a010006443c0100074442010007444401000744500300034516030002451b03000345260100064528010006452c0100074536010007453c010007454001000745420100074544010007454b010002455003000346110100054616030002461b030003462a010007462c010007463201000746340100074636010007463a010007463c010007463e010007464b02000246500300034716030002471b030003472c010007473201000747340100074736010007473a010007473c010007473e010007474b03000247500300034816030002481c020003482b01000748330100074835010007484b03000248500300034916030002491c02000349330100074935010007494a0400024950030003495c0100054a160300024a1c0200034a2001000a4a4a0400024a500300034b160300024b1d0100034b2001000a4b4a0400024b500300034c160300024c1e0100034c280100024c430200024c490500024c500300034d160300024d270300024d420400024d480500024d500300034e0c0600084e170200024e2301000b4e270400024e2f0400024e390400024e410600024e480500024e500300034e5c0400084f0b0700084f180100024f2301000b4f260500024f2d0700024f380e00024f490400024f500300034f590700085009010008500c050008501301000950180100025026040002502e06000250360800025040060002504a030002504f0400035058030008505c0500085109020008510d0100085110010008511302000951180100025125050002512f04000251370600025141040002514b010002514d0600035157030008515b020008515e02000851620100095209030008521203000952180200025224060002523002000252380400025242020002524c0700035257040008525c010009525d010008525e01000952610200095309040008530e010009531005000953180300025325040002533902000253490900035357040008535b010009535d0200095360030009540a0200085410050009541a010002542603000254460b00035458030008545c010009545f040009550b010009550e0100095511030009551c030003552701000255410e00035559020008555b010009555e040009560b0500095612020009561b0b0003563a130003565a010009565c050009570f020009571e2c0003575d0300095823220003592a1400035e210100045e470300045f2c0200045f48020004604c010005612e010005614a030005"]},"lava":{"normal":{"":"#FF9A58","":"#D97534","":"#D9983C","":"#79554B","":"#634F52","":"#9E7A6F","":"#3F2B2E","":"#504449","":"#2B1F25","":"#FFBE61","":"#75686D","":"#756A6F","":"#50464B","":"#9A8D92"},"rage":{"":"#FFBE61","":"#D9983C","":"#D9B83F","":"#8F4D3D","":"#8D5650","":"#B47162","":"#68312C","":"#634646","":"#3F2222","":"#FFDD63","":"#75686D","":"#756A6F","":"#50464B","":"#9A8D92"},"frames":["0d3b0200000e3c01000011410100011239010002123b010002124102000113410200011a2e0100032028020004210b050005211804000421280300042151050005215e010004220a05000522170400042228020004222b0100062250050005225d020004230904000523100100032316050004231d0100062328020004232b020006234f0400052356010003235c0300042409010005240b010005240f0500032416050004241b030006242a040006244f0300052455050003245c0300042461010006250e0500032515050004251b030006252b0400062554050003255b0400042560020006260d0400032615050004261b030006262b0200062653040003265b010004265d02000426600200062716030004271c0200062753020003275f03000628120100042818010004281d0100062858010004285f030006290b0100042919010006291b010006291d0100062922020005295f0300062a1b0300062a210200052a510100062b090100072b220100052b500100062c090100072d0b0100082e0b0300082e3b0a00042f3b0b0004303d080004312c020006322b020006330a0500043316050005335d03000434090800043415080005344b020004344f0200043452020006345c0500043509050004351001000435150900053523010003354c0600043552030006355c0500043609020004360c01000436100100063615030005361b0500033623020003364d0500043653020006365c03000436610200063709030004370c0100063716020005371908000337510100043754010006375c0300043761020006380c01000638180a0003382601000438420200043852030006385d020004386004000639180700033924030004394203000439480300063951040006395e010004395f0500063a180500033a220600043a420400043a480300063a510400063a5b0100043a600400063b190100033b1f0900043b420300043b480300063b510400063b5b0200043b610200063c1d0c00043c290100063c420300043c470100063c510400063c5b0300043d1a0200043d1e0800043d420300043d460400063d510300063d5b0300043e180400043e1e0200063e200300043e410400043e470500063e510300063e5b0300043f1a0300043f410400043f480600063f510300063f5c0200044015010004401b030004401e0400064041040004404e060006405c02000441060300054111020004411301000641410400044150040006415d010004416201000642050300054210040004421401000642150100044241030004425201000642630100064304030005430a010003430f0400044317010004434202000444050100054409030003440f050004443b0200044508040003450e050004453202000445380700044608030003460d06000446330d0004464d020006470c06000447120100064735080004473e010004474c040006480c0600044812020006481b02000448250100064838040004483d0300064845010004484c05000648590400054864030006490b0600044912030006491b0200044924030006492b010004493d0400064945020004494b060006495804000549650200064a0b0100044a0d0300044a110400064a1a0200064a1d0a00064a2d1300064a440100064a480800064a570400054a5d0200034a600100034a660100064b0f0700064b1b0c00064b2d1300064b440200064b480700064b570300054b5d0300034c0e0700064c1b0c00064c2e1100064c450200064c480600064c5c0400034d0e0600064d1a0600064d5b0400034e1a0400064e5a0300034f1c0100064f570100044f5f010004502a0200075056040004505d0300045156020004515a020004515d0300045259030006535905000654590900065b1f1400045c2d0300065c300400045e211200065e3912000460380200066139140006","0f3c01000012390100021339010002133b0100021341020001144102000115420100011b2e0100032128020004220b050005221804000422280300042251050005225e010004230a05000523170400042328020004232b0100062350050005235d020004240904000524100100032416050004241d0100062428020004242b020006244f0400052456010003245c0300042509010005250b010005250f0500032516050004251b030006252a040006254f0300052555050003255c0300042561010006260e0500032615050004261b030006262b0400062654050003265b0400042660020006270d0400032715050004271b030006272b0200062753040003275b010004275d02000427600200062816030004281c0200062853020003285f03000629120100042918010004291d0100062958010004295f0300062a0b0100042a190100062a1b0100062a1d0100062a220200052a5f0300062b1b0300062b210200052b510100062c090100072c220100052c500100062d090100072e0b0100082f0b0300082f3b0a00042f5e010007300c010008303b0b0004313d080004322c020006332b020006340b0400043416050005345d040004350a0700043515080005354b020004354f0200043552020006355c0500043609060004361001000436150900053623010003364c0600043652030006365c050004370905000437100100063715030005371b0500033723020003374d0500043753020006375c030004376102000638090400043816020005381908000338510100043854010006385e010004385f0500063909020004390c01000439180a00033926010004394202000439480300063952030006395f0500063a0a0100043a0c0200063a180700033a240300043a420300043a480300063a510400063a5b0100043a5f0400063b180500033b220600043b420400043b480300063b510400063b5b0300043c190100033c1f0900043c420300043c510400063c5b0300043d1d0c00043d290100063d420300043d470100063d510400063d5b0300043e1a0200043e1e0800043e420300043e460400063e510300063e5e0100063f180400043f200300043f410400043f470500063f510300063f5e020006401a030004404104000440480600064052020006405e020006411b030004411e0400064141040004414e010006415103000642150100044241040004425004000643150100044341030004435201000644140300044442020004450602000545120100044515030004453b020004455a02000545650100064605040005461003000446160100044632020004463807000446590400054704040005470f05000447330d0004474d020006475804000548050100054809030003480f03000448130200044835080004483e010004484c0400064857030005485d0300034908040003490e040004491301000649250100064938040004493d0300064945010004494c0500064957020005495c0400034a080300034a0e0400044a130200064a190100044a240300064a2b0100044a3d0400064a450200044a4b0600064a5c0300034b0d0500044b120300064b1b0c00064b2d1300064b440100064b480800064b5b0300034c0c0600044c120400064c1b0c00064c2d1300064c440200064c480700064c5a0200034d0b0600044d120300064d1b0c00064d2e1100064d450200064d480600064d5e0200044e0b0600044e110400064e1a0600064e560100044e590100044e5c0400044f100500064f1a0400064f58020006500e070006501c0100065059030006510e060006512a02000751590500065161010006522b0100075e1f1200045e3912000460300300066121120006613b120006","0d3b0200000e3c01000011410100011239010002123b010002124102000113410200011a2e0100032028020004210b050005211804000421280300042151050005215e010004220a05000522170400042228020004222b0100062250050005225d020004230904000523100100032316050004231d0100062328020004232b020006234f0400052356010003235c0300042409010005240b010005240f0500032416050004241b030006242a040006244f0300052455050003245c0300042461010006250e0500032515050004251b030006252b0400062554050003255b0400042560020006260d0400032615050004261b030006262b0200062653040003265b010004265d02000426600200062716030004271c0200062753020003275f03000628120100042818010004281d0100062858010004285f030006290b0100042919010006291b010006291d0100062922020005295f0300062a1b0300062a210200052a510100062b090100072b220100052b500100062c090100072d0b0100082e0b0300082e3b0a00042f0c0100082f3b0b0004303d080004312c020006322b020006330c0300043316050005335d040004340a0700043415080005344b020004344f0200043452020006345c050004350a050004351001000435150900053523010003354c0600043552030006355d030004360906000436100100063615030005361b0500033623020003364d0500043653020006365e010004365f05000637090500043716020005371908000337510100043754010006375f050006380805000438180a0003382601000438420200043852030006385c01000438620100063909020004390c01000439180700033924030004394203000439480300063951040006395b0300043a090200043a0c0200063a180500033a220600043a420400043a480300063a510400063b0c0200063b190100033b1f0900043b420300043b480300063b520300063c1d0c00043c290100063c420300043c470100063c520300063d1a0200043d1e0800043d420300043d460400063d520200063e180400043e1e0200063e200300043e410400043e470500063e520200063f090100043f1a0300043f410400043f480600063f520200064008030004401b030004401e0400064041040004404e0600064109020004410d01000441410400044150040006415a0300054165010006420a010004420e0100044215010004424103000442590300054266010006431501000443420200044358030005435e0100034415020004443b0200044457030005445d0300034515030004453202000445380700044557020005455c040003461503000446330d0004464d020006465c030003466101000447150200044735080004473e010004474c040006475b03000348050400054812020006481602000448250100064838040004483d0300064845010004484c0500064904040005490f020004491203000649170100044924030006492b010004493d0400064945020004494b0600064956030004495e0200044a050200054a090200034a0f0300044a120300064a170200044a1a0d00064a2d1300064a440100064a480800064a560200044a590300044a5d0300044b090300034b0e0400044b130300064b1b0c00064b2d1300064b440200064b480700064b590200064c080400034c0e0400044c130200064c190100044c1b0c00064c2e1100064c450200064c480600064c570600064d0d0500044d120300064d1b0500064d580700064e0c0600044e120300064e1a0400064f0c0500044f120300064f1c010006500b0600045011040006502a020007510b010004510d0300045110050006512b010007520f060006530e060006540e0500065b391200045e1f1200045e3b12000660300300066121120006","0f3c01000012390100021339010002133b0100021341020001144102000115420100011b2e0100032128020004220b050005221804000422280300042251050005225e010004230a05000523170400042328020004232b0100062350050005235d020004240904000524100100032416050004241d0100062428020004242b020006244f0400052456010003245c0300042509010005250b010005250f0500032516050004251b030006252a040006254f0300052555050003255c0300042561010006260e0500032615050004261b030006262b0400062654050003265b0400042660020006270d0400032715050004271b030006272b0200062753040003275b010004275d02000427600200062816030004281c0200062853020003285f03000629120100042918010004291d0100062958010004295f0300062a0b0100042a190100062a1b0100062a1d0100062a220200052a5f0300062b1b0300062b210200052b510100062c090100072c220100052c500100062d090100072e0b0100082f0b0300082f3b0a00042f5e010007300c010008303b0b0004313d080004322c020006332b020006340b0400043416050005345d040004350a0700043515080005354b020004354f0200043552020006355c0500043609060004361001000436150900053623010003364c0600043652030006365c050004370905000437100100063715030005371b0500033723020003374d0500043753020006375c030004376102000638090400043816020005381908000338510100043854010006385e010004385f0500063909020004390c01000439180a00033926010004394202000439480300063952030006395f0500063a0a0100043a0c0200063a180700033a240300043a420300043a480300063a510400063a5b0100043a5f0400063b180500033b220600043b420400043b480300063b510400063b5b0300043c190100033c1f0900043c420300043c510400063c5b0300043d1d0c00043d290100063d420300043d470100063d510400063d5b0300043e1a0200043e1e0800043e420300043e460400063e510300063e5e0100063f180400043f200300043f410400043f470500063f510300063f5e020006401a030004404104000440480600064052020006405e020006411b030004411e0400064141040004414e010006415103000642150100044241040004425004000643150100044341030004435201000644140300044442020004450602000545120100044515030004453b020004455a02000545650100064605040005461003000446160100044632020004463807000446590400054704040005470f05000447330d0004474d020006475804000548050100054809030003480f03000448130200044835080004483e010004484c0400064857030005485d0300034908040003490e040004491301000649250100064938040004493d0300064945010004494c0500064957020005495c0400034a080300034a0e0400044a130200064a190100044a240300064a2b0100044a3d0400064a450200044a4b0600064a5c0300034b0d0500044b120300064b1b0c00064b2d1300064b440100064b480800064b5b0300034c0c0600044c120400064c1b0c00064c2d1300064c440200064c480700064c5a0200034d0b0600044d120300064d1b0c00064d2e1100064d450200064d480600064d5e0200044e0b0600044e110400064e1a0600064e560100044e590100044e5c0400044f100500064f1a0400064f58020006500e070006501c0100065059030006510e060006512a02000751590500065161010006522b0100075e1f1200045e3912000460300300066121120006613b120006","0326020005033a0200050425040005043001000404390400050524040005052f030004053804000506250100050629030003062f0500040637030005063d0300030728040003072e0500040737020005073c0400030828030003082e050004083c030003092d050004093b0300030a2c0400040a300100060a310100040a3a0200030b2b0500040b300200060b3e0200040c2b0500040c310200060c390100040c3c0400040c4c0300040d1b0200040d300400060d350500060d4c0500040e180500040e2e0600060e370500060e4c0300040e510300040f160700040f2e0400060f380600060f410100060f4c0300040f530300041014070004101c010004104c03000410550300041111090004111c040006114c0300041158030004120f0a0004121a060006124c030004125a030004130d0b00041319060006134d020004135c030004140a0b00041417070006144e010004145d010006145f03000415080b000415140900061547010000154f010006155d020006156103000416060b000416120a000616460400001650020006165d0400061662010006170905000417100b000617470200001751030006175e080006180b010004180e0a000618480100001854020006185f0200061862040006190d090006192e0100031956010006195c01000619600100061a0d0700061a5d0100061b0f0300061b5e0100061d610100061e5f0200061e620100061f280200041f5f030006200b050005201804000420280300042051050005205f030006210a050005211704000421280200042150050005215d020004215f0300062209040005221001000322160500042228020004222c020006224f0400052256010003225c03000422600200062309010005230b010005230f0500032316050004231b020006232a050006234f0300052355050003235c0300042361010006240e0500032415050004241b030006242b0400062454050003245b0400042460020006250d0400032515050004251b030006252b0300062553040003255b010004255d02000425600200062616030004261c0200062653020003265f03000627120100042718010004271d0100062758010004275f030006280b0100042819010006281b010006281d0100062822020005285f030006291b030006292102000529510100062a090100072a220100052a500100062b090100072c0b0100082d0b0300082d3b0a00042e3b0b00042f3d080004302c020006312b02000632160500053315080005334b020004334f020004335202000634150900053423010003344c06000434520300063515030005351b05000335230200033547010006354d0500043553020006361602000536190800033651010004365401000637180a00033726010004374202000437520300063818070003382403000438420300043851040006391805000339220600043942040004394803000639510400063a190100033a1f0900043a420300043a480300063a510400063b1d0c00043b290100063b420300043b470400063b510400063c150100043c1a0200043c1e0800043c420300043c460400063c510300063d150200043d180400043d1e0200063d200300043d410400043d470500063d510300063e150200043e1a0300043e410400043e480600063e510300063f150200043f1b0300043f1e0400063f410400043f4e060006401502000440410400044050040006411502000441410300044152010006421503000442420200044315030004433b020004441503000444320200044438070004451602000445330d0004454d02000646160200044635080004463e010004464c040006471701000447250100064738040004473d0300064745010004474c05000648170100044824030006482b010004483d0400064845020004484b0600064917020004491a0d0006492d130006494401000649480800064a180100044a1b0c00064a2d1300064a440200064a480700064b1b0c00064b2e1100064b450200064b480600064c1a0600064d1a0400064e1c0100064f2a010007502a0200075e1f1200045e3912000460300300066121120006613b120006","103b020000113c01000014410100011539010002153b010002154102000116410200011c390300061d2e0100032328020004240b050005241804000424280300042451050005245e010004250a0500052512010003251704000425280200042550050005255d020004260904000526100100032616050004261d0100062628020004262c020006264f0400052656010003265c0300042709010005270b010005270f0500032716050004271b030006272a050006274f0300052755050003275c0300042761010006280e0500032815050004281b030006282b040006283f0100062854050003285b0400042860020006290d0400032915050004291b030006292b0300062953040003295b010004295d02000429600200062a160300042a1c0200062a530200032a5f0300062b120100042b180100042b1d0100062b580100042b5f0300062c0b0100042c190100062c1b0100062c1d0100062c220200052c5f0300062d1b0300062d210200052d510100062e090100072e220100052e500100062f09010007300b010008310b030008313b0a0004323b0b0004333d080004342c020006352b0200063616050005370e0300043715080005374b020004374f0200043752020006375c010004380d020004381001000438150900053823010003384c0600043852030006385c010004390d0300043915030005391b05000339230200033948030006394d0500043953020006395c0100043a0d0400043a160200053a190800033a480300063a510100043a540100063a5c0100043b0c0500043b180a00033b260100043b420200043b480300063b520300063b5c0200043b5f0100063c0c0400043c180700033c240300043c420300043c510400063c5b0300043c5f0100063d0c0400043d180500033d220600043d420400043d510400063d5b0300043d5f0100063e0c0400043e190100033e1f0900043e420300043e510400063e5b0300043e5f0100063f0b0400043f1d0c00043f290100063f420300043f470100063f4b0300063f510400063f5b0300043f5f020006400b020004400e010004401a020004401e08000440420300044045050006404b0300064051030006405b010004405e030006410c01000441180200044120030004414103000441450700064151030006415e030006420f0100064219010006424101000442450900064251030006425e0200064319020006431e04000643410100044345040006434e0600064419050006444101000444450300064450040006451903000645410200044544020006455201000646420200044644010006473b0200044814010006482e040006483a050004492f030006493a0300044a2c0100064a300200064a3f0100064b2d0100064b310100064b3c0500064b450100044c2e0100064c3c0400064c450200044d1c0100064d1e0300064d480300064e1c0600064e480400064f1d0500064f48060006501e02000651250200055131020006513b0200055224040005522f0300045232010006523a0400055323040005532e050004533904000554240100055428030003542e0600045438030005543e0300035527040003552d0500045538020005553d0400035627030003562d050004563d030003572c050004573c030003582b0600045831010006583b020003592a0600045931020006593f0200045a2a0600045a300100065a320200065a3a0100045a3d0400045b2d0200045b2f0300065b330200065b360500065c2d0300065c310200065c380500065d2d0600065d390600065d42010006","0e3d0100000f3e0100000f41010001103802000910410200011139010002113b010002114102000112390500021241020001133b020002134102000114420100011602020005160d010004165e0200051701040005170c020004175d0400051801030005180b030004185c04000519010100051905030003190b030004190e010006195b03000519610300031a040400031a0a0400041a0e0300061a2e0100031a5b0200051a600400031b040300031b0a0400041b0f0200061b600300031c090500041c0e0300061c5f0300031d080600041d0e0300061d5e0200031e070600041e0e0300061e5b0100041e620200041f070600041f0d0100061f0f0200061f5a0400041f60040004200c010006200e0300062028010004205d010006210a040006210f010006211804000421280100042151050005215d030006220a05000622170400042228010004222a0100062250050005225d05000622650100062316050004231d0100062328010004232a020006234f04000523560100032416050004241b030006242a020006244f03000524550300032516040004251b030006252b010006255404000326140100062616040004261b030006265304000327130200062717020004271c02000627530200032812010004281501000628170100062818010004281d01000628580100042919010006291b010006291d01000629220200052a030100042a1b0300062a210200052a510100062b030100042b090100072b220100052b500100062c030200042c090100072d030200042d0b0100082e040100042e0b0300082e3b0a00042e660100062f3b0b0004303d080004312c020006322b02000633160500053415080005344b020004344f020004345202000635150900053523010003354c06000435520300063615030005361b0500033623020003364d0500043653020006371602000537190800033751010004375401000638180a0003382601000438420200043852030006391807000339240300043942030004394803000639510400063a180500033a220600043a420400043a480300063a510400063b190100033b1f0900043b420300043b480300063b510400063c1d0c00043c290100063c420300043c470100063c510400063d150100043d1a0200043d1e0800043d420300043d460400063d510300063e150200043e180400043e1e0200063e200300043e410400043e470500063e510300063f150200043f1a0300043f410400043f480600063f510300064015020004401b030004401e0400064041040004404e060006411502000441410400044150040006421502000442410300044252010006431503000443420200044415030004443b020004451503000445320200044538070004461602000446330d0004464d02000647160200044735080004473e010004474c040006481701000448250100064838040004483d0300064845010004484c05000649170100044924030006492b010004493d0400064945020004494b0600064a170200044a1a0d00064a2d1300064a440100064a480800064b180100044b1b0c00064b2d1300064b440200064b480700064c1b0c00064c2e1100064c450200064c480600064d1a0600064e1a0400064f1c010006502a020007512b0100075e1f1200045e3912000460300300066121120006613b120006","0b3c0100000e370100090e410100010f370200090f410200011039030002104102000111390500021141030001123b030002124202000113420100011502020005150d010004155e0200051601040005160c020004165d0400051701030005170b030004175c04000518010100051805030003180b030004180e010006185b03000518610300031904040003190a040004190e030006192e010003195b02000519600400031a040300031a0a0400041a0e0300061a600300031b090500041b0e0300061b5f0300031c080600041c0e0300061c5e0200031d070600041d0e0300061d5b0100041d620200041e070600041e0d0100061e0f0200061e5a0400041e600400041f0c0100061f0e0300061f280100041f5d010006200a040006200f010006201804000420280100042051050005205d030006210a05000621170400042128010004212a0100062150050005215d05000621650100062216050004221d0100062228010004222a020006224f04000522560100032316050004231b030006232a020006234f03000523550300032416040004241b030006242b010006245404000325140100062516040004251b030006255304000326130200062617020004261c02000626530200032712010004271501000627170100062718010004271d01000627580100042819010006281b010006281d01000628220200052903010004291b030006292102000529510100062a030100042a090100072a220100052a500100062b030200042b090100072c030200042c0b0100082d040100042d0b0300082d3b0a00042d660100062e3b0b00042f3d080004302c020006312b02000632160500053315080005334b020004334f020004335202000634150900053423010003344c06000434520300063515030005351b05000335230200033547010006354d0500043553020006361602000536190800033651010004365401000637180a00033726010004374202000437520300063818070003382403000438420300043851040006391805000339220600043942040004394803000639510400063a190100033a1f0900043a420300043a480300063a510400063b1d0c00043b290100063b420300043b470400063b510400063c150100043c1a0200043c1e0800043c420300043c460400063c510300063d150200043d180400043d1e0200063d200300043d410400043d470500063d510300063e150200043e1a0300043e410400043e480600063e510300063f150200043f1b0300043f1e0400063f410400043f4e060006401502000440410400044050040006411502000441410300044152010006421503000442420200044315030004433b020004441503000444320200044438070004451602000445330d0004454d02000646160200044635080004463e010004464c040006471701000447250100064738040004473d0300064745010004474c05000648170100044824030006482b010004483d0400064845020004484b0600064917020004491a0d0006492d130006494401000649480800064a180100044a1b0c00064a2d1300064a440200064a480700064b1b0c00064b2e1100064b450200064b480600064c1a0600064d1a0400064e1c0100064f2a010007502a0200075e1f1200045e3912000460300300066121120006613b120006","0c3b0200000d3c01000010410100011139010002113b01000211410200011241020001192e0100031f28020004200b050005201804000420280300042051050005205e010004210a050005211704000421280200042150050005215d020004220904000522100100032216050004221d0100062228020004222c020006224f0400052256010003225c0300042309010005230b010005230f0500032316050004231b030006232a050006234f0300052355050003235c0300042361010006240e0500032415050004241b030006242b0400062454050003245b0400042460020006250d0400032515050004251b030006252b0300062553040003255b010004255d02000425600200062616030004261c0200062653020003265f03000627120100042718010004271d0100062758010004275f030006280b0100042819010006281b010006281d0100062822020005285f030006291b030006292102000529510100062a090100072a220100052a500100062b090100072c0b0100082d0b0300082d3b0a00042e3b0b00042f3d080004302c020006312b02000632090600043216050005325d03000433090800043315080005334b020004334f0200043352020006335c0400043409040004341001000434150900053423010003344c0600043452030006345c05000435090200043515030005351b05000335230200033547010006354d0500043553020006355c0300043561010006360c0100063616020005361908000336510100043654010006365c030004366102000637180a0003372601000437420200043752030006375c03000437610200063818070003382403000438420300043851040006385d020004386004000639180500033922060004394204000439480300063951040006395e010004395f0500063a190100033a1f0900043a420300043a480300063a510400063a5b0100043a5f0500063b1d0c00043b290100063b420300043b470400063b510400063b5b0200043b620100063c1a0200043c1e0800043c420300043c460400063c510300063c5b0300043d140100043d180400043d1e0200063d200300043d410400043d470500063d510300063d5b0300043e110100043e130100043e1a0300043e410400043e480600063e510300063e5c0200043f050400053f100300043f130200063f1b0300043f1e0400063f410400043f4e0600063f5c0200044004040005400f040004401401000640410400044050040006405c020004406101000641050200054109020003410f040004411401000641170100044141030004415201000641610200064209030003420e050004424202000442620200064308040003430e050004433b020004435f010006440d05000444320200044438070004450c06000445330d0004454d020006460c05000446120100064635080004463e010004464c040006470b0600044711030006471b02000447250100064738040004473d0300064745010004474c050006480b010004480d0300044810050006481b0200044824030006482b010004483d0400064845020004484b060006485a0300054865010006490f060006491a020006491d0a0006492d13000649440100064948080006495903000549660100064a0e0600064a1b0c00064a2d1300064a440200064a480700064a580300054a5e0100034b0e0500064b1b0c00064b2e1100064b450200064b480600064b570300054b5d0300034c1a0600064c570200054c5c0400034d1a0400064d5c0300034d610100044e1c0100064e5b0300035056030004505e02000451560200045159030004515d030004525902000653590400065459060006581f14000459310300045a2d0300065a320200045b211200065e391200045f3802000660380300066139140006","0e3c0100001141010001123801000912410200011339030002134102000114390500021441030001153b030002154202000116420100011b390300061c2e0100032228010004230b050005231804000423280100042351050005235e010004240a050005241201000324170400042428010004242a0100062450050005245d020004250904000525100100032516050004251d0100062528010004252a020006254f0400052556010003255c0300042609010005260b010005260f0500032616050004261b030006262a020006264f0300052655050003265c0300042661010006270e0500032715050004271b030006272b0100062754050003275b0400042760020006280d0400032815050004281b0300062853040003285b010004285d02000428600200062916030004291c0200062953020003295f0300062a120100042a180100042a1d0100062a580100042a5f0300062b0b0100042b190100062b1b0100062b1d0100062b220200052b5f0300062c1b0300062c210200052c510100062d090100072d220100052d500100062e090100072f0b010008300b030008303b0a0004313b0b0004323d080004332c020006342b0200063516050005360e0300043615080005364b020004364f0200043652020006365c010004370d020004371001000437150900053723010003374c0600043752030006375c010004380d0300043815030005381b0500033823020003384d0500043853020006385c010004390d04000439160200053919080003394803000639510100043954010006395c0100043a0c0500043a180a00033a260100043a420200043a480300063a520300063a5c0200043a5f0100063b0c0400043b180700033b240300043b420300043b480300063b510400063b5b0300043b5f0100063c0c0400043c180500033c220600043c420400043c510400063c5b0300043c5f0100063d0c0400043d190100033d1f0900043d420300043d510400063d5b0300043d5f0100063e0b0400043e1d0c00043e290100063e420300043e470100063e510400063e5b0300043e5f0200063f0b0200043f0e0100043f1a0200043f1e0800043f420300043f460400063f4b0300063f510300063f5b0100043f5e030006400c01000440180400044020030004404103000440450700064051030006405e030006410f010006414101000441450900064151030006415e0200064219020006421e04000642410100044245040006424e0600064319050006434101000443450300064350040006441903000644410200044444020006445201000645420100044544010006463b0200044715010004472e04000647390600044816010004482e0500064839040004483e0200044917010004492f0400064939040004493f0100064a2c0100064a300200064a3c0500064a450100044b2b0100044b2d0100064b300200064b3b0600064b450200044c1b0100064c1d0200064c2c0100044c2e0300064c3b0500064c480200064d1c0500064d480300064e1d0300064e480500064f1d0300064f4801000651250200055131020006513b0200055224040005522f0300045232010006523a0400055323040005532e050004533904000554240100055428030003542e0600045438030005543e0300035527040003552d0500045538020005553d0400035627030003562d050004563d030003572c050004573c030003582b0600045831010006583b020003592a0600045931020006593f0200045a2a0600045a300100065a320200065a3a0100045a3d0400045b2d0200045b2f0300065b330200065b360500065c2d0300065c310200065c380500065d2d0600065d390600065d42010006","123a01000a133902000a1f2e01000325280400042536050004260b0500052618040004262803000426370700042651050005265e010004270a0500052717040004272802000427390400042750050005275d020004280904000528100100032816050004281d0100062828020004282c010006282e010006283e020006284f0400052856010003285c0300042909010005290b010005290f0500032916050004291b030006292a050006293d040006294f0300052955050003295c03000429610100062a0e0500032a150500042a1b0300062a2b0400062a3d0400062a540500032a5b0400042a600200062b0d0400032b150500042b1b0300062b2b0300062b3e0200062b530400032b5b0100042b5d0200042b600200062c160300042c1c0200062c530200032c5f0300062d120100042d180100042d1d0100062d580100042d5f0300062e0b0100042e190100062e1b0100062e1d0100062e220200052e5f0300062f1b0300062f210200052f510100063009010007302201000530500100063109010007320b010008330b030008333b0a0004343b0b0004353d080004362c020006372b020006373505000b380c0300043816050005383606000b385d030004390b0600043915080005393705000b394b020004394f0200043952020006395c0400043a0a0700043a150900053a230100033a3c02000c3a480300063a4c0600043a520300063a5c0500043b0a0500043b150300053b1b0500033b230200033b3303000d3b3c02000c3b480300063b4d0500043b530200063b5c0300043b610100063c090600043c120100063c160200053c190800033c3203000d3c3c03000c3c510100043c540100063c5c0300043c620100063d090500043d180a00033d260100043d2d01000b3d3103000d3d3c03000c3d420200043d520300063d5c0300043d620100063e080500043e180700033e240300043e2d01000b3e3603000a3e3c03000c3e420300043e510400063e5c0300043e620200063f080500043f180500033f220600043f2d02000b3f3503000a3f3a01000b3f3d02000c3f420400043f4b0300063f510400063f5d0200043f6202000640080400044019010003401f090004402d03000b403403000a403e01000c4042030004404b03000640510400064060050006410c020006411d0c00044129010006412d03000b413e01000c41420300044147010006414b0300064151040006415b010004415f060006420b040006421a020004421e080004422e02000b423701000b423901000b424203000442460400064251030006425b020004425e0100064260040006430f010006431903000443200300044323010006432e02000b433402000b433a01000b434104000443470500064351030006435e010006441a030004443005000c443b01000b444104000444480600064451030006445e010006451b030004451e040006453006000c4541040004454e060006463208000c464104000446500400064741030004475201000648420200044915010004493b0200044a040200054a0f0100044a150200044a320200044a380700044a5c0200054b030400054b0e0200044b110100044b140400044b330d00044b4d0200064b5b0400054c020400054c0d0300044c120100044c150300044c350800044c3e0100044c4c0400064c5a0400054d030100054d070300034d0d0300044d150300044d250100064d380400044d3d0300064d450100044d4c0500064d590300054d5f0300034e060400034e0c0400044e110300064e160200044e240300064e2b0100044e3d0400064e450200044e4b0600064e590200054e5e0400034f060300034f0c0400044f110300064f170100044f1a0d00064f2d1300064f440100064f480800064f5e030003500b05000450100300065018010004501b0c0006502d13000650440200065048070006505d030003510a0600045110030006511b0c0006512e11000651450200065148060006515c020003520906000452100300065219070006525901000452600200045309060004530f040006531a0400065358040004535e040004540e050006541b020006542c150007544a010007545b010006550c070006555b0300065602010007560c060006562c010008565b0500065663010006572f150008574b03000858040200085e1f1200045e3912000460300300066121120006613b120006"]},"park":{"normal":{"":"#D19A67","":"#AB7542","":"#F2CB90","":"#CCA56B","":"#FFE68D","":"#D9C068","":"#D97AB1","":"#B8528F","":"#FF9FD7","":"#B47F56","":"#B8528F","":"#DD76B4","":"#B2F2EA","":"#8DCCC4","":"#563E56","":"#311A31"},"rage":{"":"#EB8DB4","":"#C5688F","":"#FFDCE8","":"#D9B6C2","":"#FFE68D","":"#D9C068","":"#D97AB1","":"#B8528F","":"#FF9FD7","":"#C26990","":"#C59629","":"#DD76B4","":"#B2F2EA","":"#8DCCC4","":"#563E56","":"#311A31"},"frames":["051f06000005490600000620070000064a0500000722040000074b04000008230300010827020001084f03000109250200010928010001094f0300010a1f0100020a260200010a490300020a500200010b480400020b500100010c480400020d230100030d480300020d4d0200030e210100030e300100000e320100000e390700000e4b0400030f200100030f2e0400000f320100010f330300000f370d00000f4b040003102a090000103401000010380e0000104d01000311280c00001138010000113a0100001144040000122a0600001239010000123b0100001248010000132b030000133a01000013490100011439010000143d010001144a010001153b040001154a020001163a010001163c040001164a0200011739010001173b050001174a02000118200100001839020001183c0200011848020000184a030001192001000019390400011948020000194a0300011a1f0200001a320300011a3a0300011a480200001a4a0300011b1f0300001b330600011b3b0100011b460200011b4a0300011c1f0400001c230100011c340700011c450100001c460200011c490400011d1e0500001d390300011d450200001d470100011d490400011e1e0400001e450300001e490400011f1e0400001f48050001201e04000020250100012048040001211e030000212502000121300200022149020001221e0300002224040001222e0600022238020002231f0100002325030001232d0700022339010002241f0100002425030001242c0800022438030002243c010003251f0200002524040001252b010002252d0500022537040002253c010003261f0200002625020001262b020002262e0200022638020002263b020003271f0200002725020001272b03000227370200032739010002273b02000328200100002826010001282b04000228310200032837030003283b02000329210100002923010001292b030002292f01000329320a00032a220400012a2e0300032a340500032a3c0100032b230500012b2e0300032b330100032b390100032c260100012f170600002f4f0600003015090000304d0900003114080000314c0b00003213070000321a060001324c0600003254020001325701000133120700003319070001334c0500003354020000335801000134110600003418080001344d030000345403000035100600003517060001354e01000035540300003559010001360f0600003616050001370f0500003715050001375a010001380e05000038140500013830020000383b0200003849020000385b010001390d05000039130500013931010000393c03000039480500003a0d0400003a120500013a220200003a3d0100003a3f0200003a470400003a4c0300003a5c0100013b0e0300003b120400013b210500003b340300013b410200003b460500003b4f0100003c0f0100003c110400013c1f0200003c220400003c430800003c5d0100013d100400013d1e0400003d230200003d260200013d2e0500043d390300043d450600003d510100013d5e0100013e110300013e1d0600003e260400013e2d0e00043e470400003e510200013e5d0200013f1c0600003f260300013f2c0800043f350500043f490100003f510200013f5e0100014009070000401b0600004027020001402c0500044033030004403c030005404201000040520200014108080000411a0600004128010001412c04000441330300044137020005413b03000541420200004153010001420a0300004219060000422d020004423608000542420300004248030001430b0100004319050000432d020004433507000543410400004348030001440b0100014418050000442e010004443407000544410400004448030001445a0200004460010001450f01000145170500004533070005454008000045590400004560020001460f02000146170500004632070005463f090000464f0100014658010001465c0100004660030001471002000147180300004731070005473e0a0000474f0200014758010001475d010001475f0400014811010001481902000048270300014832050005483d070000484e0400014857030001485d06000149270300014933030005493c070000494d060001495704000149600200014a270300014a3b0600004a420100004a4c0600014a570400014b3a0700004b420300014b4b0700014b570300014c390700004c420300014c4a0700014c580100014d380700004d420300014d490700014e180100004e1b0300004e360800004e480700014f190100004f1b0300004f370600004f46080001501c02000050380400005044090001511b01000151210300015124030000513902000051420a0001521c03000152210300015224030000523f0b0001531e0600015324030000533c0c00015420080001542d0300005436100001552320000156261a0001572c0e00015e650100065f49030001604b010001605e0100076160010007","061f06000006490600000720070000074a0500000822040000084b04000009230300010927020001094f0300010a250200010a280100010a4f0300010b1f0100020b260200010b490300020b500200010c480400020c500100010d480400020e230100030e480300020e4d0200030f210100030f300100000f320100000f390700000f4b0400031020010003102e0400001032010001103303000010370d0000104b040003112a090000113401000011380e0000114d010003122807000012300400001238010000123a0100001244040000132a0600001339010000133b0100001348010000142b030000143a01000014490100011539010000153d010001154a010001163b040001164a020001173a010001173c040001174a0200011839010001183b0500011848020000184a02000119200100001939020001193c0200011948020000194a0300011a200100001a390400011a480200001a4a0300011b1f0200001b320300011b3a0300011b460200011b4a0300011c1f0300001c330600011c3b0100011c460200011c4a0300011d1f0400001d230100011d340800011d450100001d460200011d490400011e1e0500001e390300011e440300001e490400011f1e0400001f440400001f49040001201e0400002048050001211e04000021250100012148040001221e030000222502000122300200022248030001231e0300002324040001232e0600022348010001241f0100002425030001242d070002251f0100002525030001252c0800022538010002261f0200002624040001262b010002262d0500022637030002271f0200002725020001272b020002272e02000227320100022738020002281f0200002825020001282b0300022837020003283901000229200100002926010001292b040002293102000329370300032a210100002a230100012a2b0300022a2f0100032a320900032b220400012b2e0300032b340500032c230500012c2e0300032c330100032c390100032d260100013017060000304f0600003115090000314d0a00003214080000324c0b00003314060000331a060001334c060000335402000034130600003419070001344c050000345403000035120500003518080001354d030000355403000036110500003617030001361a010000361b020001364e0100003711040000371704000138100400003816040001390f04000039150400013930020000393b0200003949020000395c0100013a0e0400003a140400013a310100003a3c0300003a480500003b0e0300003b140300013b220200003b3d0100003b3f0200003b470400003b4c0300003c0d0400003c120400013c210500003c340300013c410200003c460500003c4f0100003c5d0200013d0c0400003d120300013d1f0200003d220400003d430800003e0d0300003e110300013e1e0400003e230200003e260200013e2e0500043e390300043e450600003f0e0200003f110300013f1d0600003f260400013f2d0e00043f470400004011020001401c0600004026030001402c08000440350500044049010000410f0200014112010001411b0600004127020001412c0500044133030004413c03000541420100004211010001421a0600004228010001422c0400044237020005423b0300054242020000424803000142600100014319060000432d0200044336080005434203000043480300014359020000436002000144090700004419050000442d020004443507000544410400004448030001446003000145080800004518050000452e0100044534070005454107000045500100014558010001455c020001455f040001460a030000460d02000146180400004633070005464008000046500200014656040001465d060001470b010000470c03000147180400004732070005473f090000474f04000147560500014760020001480b01000148100100014817010000481902000048270300014831070005483e070000484e010000484f0500014856050001490f0300014917020000491a01000049270300014932050005493d070000494e05000149570300014a0f0400014a170300004a270300014a330300054a3c0700004a4d0600014a580100014b100300014b180200004b3b0600004b420100004b430200014b4c0600014c110100014c190100004c3a0700004c420300014c4b0700014d390700004d420300014d4a0700014e1b0300004e380700004e490700014f1b0300004f360800004f48070001501b030000503706000050460800015121030001512403000051380400005144090001521b01000152210300015224030000523902000052420a0001531c03000153210300015324030000533f0b0001541e040001542d030000543c0c00015520080001552d0300005536100001562320000157261a0001582c0e00015d650100065f4b0100015f5e010007604b0100016060010007","051f06000005490600000620070000064a0500000722040000074b04000008230300010827020001084f03000109250200010928010001094f0300010a1f0100020a260200010a490300020a500200010b480400020b500100010c480400020d230100030d480300020d4d0200030e210100030e300100000e320100000e390700000e4b0400030f200100030f2e0400000f320100010f330300000f370d00000f4b040003102a090000103401000010380e0000104d01000311280c00001138010000113a0100001144040000122a0600001239010000123b0100001248010000132b030000133a01000013490100011439010000143d010001144a010001153b040001154a020001163a010001163c040001164a0200011739010001173b050001174a02000118200100001839020001183c0200011848020000184a030001192001000019390400011948020000194a0300011a1f0200001a320300011a3a0300011a480200001a4a0300011b1f0300001b330600011b3a0200011b460200011b4a0300011c1f0400001c230100011c340800011c450100001c460200011c490400011d1e0500001d390300011d440300001d470100011d490400011e1e0400001e440400001e490400011f1e0400001f440100001f48050001201e040000202501000120440100002048040001211e0300002125020001213002000221440100002148030001221e0300002224040001222e06000222450100002247020001231f0100002325030001232d0700022346020001241f0100002425030001242c0800022446020001251f0200002524040001252b010002252d05000225370100022547010001261f0200002625020001262b020002262e020002271f0200002725020001272b030002273702000328200100002826010001282b0400022831020003283702000329210100002923010001292b030002292f01000329320700032a220400012a2e0300032a340500032b230500012b2e0300032b330100032b390100032c260100012f170600002f4f0600003015090000304d0a00003115070000314c0c00003214060000321a060001324c060000325402000133130600003319070001334c050000335403000034130400003418080001344d030000345403000035120400003518050001354e01000035540300003611040000361704000137110300003716040001381003000038160300013830020000383b0200003849020000385d010001390f03000039150300013931010000393c03000039480500003a0f0200003a140300013a220200003a3d0100003a3f0200003a470400003a4c0300003b0e0300003b140200013b210500003b340300013b410200003b460500003b4f0200003c0d0300003c120300013c1f0200003c220400003c430800003c510100003d0d0300003d120200013d1e0400003d230200003d260200013d2e0500043d390300043d450600003e0c0400003e120200013e1d0600003e260400013e2d0e00043e470400003e600100013f0c0300003f100100003f110200013f1c0600003f260300013f2c0800043f350500043f490100003f60020001400d02000040100100014012010001401b0600004027020001402c0500044033030004403c030005404201000040590300014060030001410b010000410e0100004110020001411a0600004128010001412c04000441330300044137020005413b0300054142020000415a040001415f040001420f0300014219060000422d02000442360800054242030000424803000142510100014256020001425b080001430f0300014319050000432d0200044335070005434104000043480300014351020001435603000143600200014418050000442e0100044434070005444104000044480300014450040001445604000145180400004533070005454008000045500500014556040001460907000046180400004632070005463f090000464f050001465801000147080700004710010001471701000047190200004731070005473e0a0000474f050001480904000048100200014817020000481a01000048270300014832050005483d070000484e05000149090300004910020001491703000049270300014933030005493c070000494d0600014a0b0100014a100300014a170300004a270300014a3b0600004a420100004a4c0600014b0f0400014b170300004b3a0700004b420300014b4b0700014c0f0400014c170300004c390700004c420300014c4a0700014d100300014d180200004d380700004d420300014d490700014e110100014e190100004e1b0300004e360800004e480700014f1b0300004f370600004f46080001501c02000050380400005044090001511b01000151210300015124030000513902000051420a0001521c03000152210300015224030000523f0b0001531e0600015324030000533c0c00015420080001542d0300005436100001552320000156261a0001572c0e000159650100065b5e0100075c230100015c60010007602f010001","061f06000006490600000720070000074a0500000822040000084b04000009230300010927020001094f0300010a250200010a280100010a4f0300010b1f0100020b260200010b490300020b500200010c480400020c500100010d480400020e230100030e480300020e4d0200030f210100030f300100000f320100000f390700000f4b0400031020010003102e0400001032010001103303000010370d0000104b040003112a090000113401000011380e0000114d010003122807000012300400001238010000123a0100001244040000132a0600001339010000133b0100001348010000142b030000143a01000014490100011539010000153d010001154a010001163b040001164a020001173a010001173c040001174a0200011839010001183b0500011848020000184a02000119200100001939020001193c0200011948020000194a0300011a200100001a390400011a480200001a4a0300011b1f0200001b320300011b3a0300011b460200011b4a0300011c1f0300001c330600011c3b0100011c460200011c4a0300011d1f0400001d230100011d340800011d450100001d460200011d490400011e1e0500001e390300011e440300001e490400011f1e0400001f440400001f49040001201e0400002048050001211e04000021250100012148040001221e030000222502000122300200022248030001231e0300002324040001232e0600022348010001241f0100002425030001242d070002251f0100002525030001252c0800022538010002261f0200002624040001262b010002262d0500022637030002271f0200002725020001272b020002272e02000227320100022738020002281f0200002825020001282b0300022837020003283901000229200100002926010001292b040002293102000329370300032a210100002a230100012a2b0300022a2f0100032a320900032b220400012b2e0300032b340500032c230500012c2e0300032c330100032c390100032d260100013017060000304f0600003115090000314d0a00003214080000324c0b00003314060000331a060001334c060000335402000034130600003419070001344c050000345403000035120500003518080001354d030000355403000036110500003617030001361a010000361b020001364e0100003711040000371704000138100400003816040001390f04000039150400013930020000393b0200003949020000395c0100013a0e0400003a140400013a310100003a3c0300003a480500003b0e0300003b140300013b220200003b3d0100003b3f0200003b470400003b4c0300003c0d0400003c120400013c210500003c340300013c410200003c460500003c4f0100003c5d0200013d0c0400003d120300013d1f0200003d220400003d430800003e0d0300003e110300013e1e0400003e230200003e260200013e2e0500043e390300043e450600003f0e0200003f110300013f1d0600003f260400013f2d0e00043f470400004011020001401c0600004026030001402c08000440350500044049010000410f0200014112010001411b0600004127020001412c0500044133030004413c03000541420100004211010001421a0600004228010001422c0400044237020005423b0300054242020000424803000142600100014319060000432d0200044336080005434203000043480300014359020000436002000144090700004419050000442d020004443507000544410400004448030001446003000145080800004518050000452e0100044534070005454107000045500100014558010001455c020001455f040001460a030000460d02000146180400004633070005464008000046500200014656040001465d060001470b010000470c03000147180400004732070005473f090000474f04000147560500014760020001480b01000148100100014817010000481902000048270300014831070005483e070000484e010000484f0500014856050001490f0300014917020000491a01000049270300014932050005493d070000494e05000149570300014a0f0400014a170300004a270300014a330300054a3c0700004a4d0600014a580100014b100300014b180200004b3b0600004b420100004b430200014b4c0600014c110100014c190100004c3a0700004c420300014c4b0700014d390700004d420300014d4a0700014e1b0300004e380700004e490700014f1b0300004f360800004f48070001501b030000503706000050460800015121030001512403000051380400005144090001521b01000152210300015224030000523902000052420a0001531c03000153210300015324030000533f0b0001541e040001542d030000543c0c00015520080001552d0300005536100001562320000157261a0001582c0e00015d650100065f4b0100015f5e010007604b0100016060010007","041f060000045805000805200700000558060008060b06000006220400000658050008065e020006070a080000072303000107270200010758020008075d030006080c040000081101000008250200010828010001084b020008084e0100080859020008085c040006090d0100000912020001091f0100020926020001094b030008094f010008095b0500060a0d0100010a120300010a4a0400080a590100060a5b0500060b120300010b4a0400080b4f0100060b5a0100060b5c0300060c120300010c230100030c4a0400080c4f0200060d130200010d210100030d300100000d320100000d390700000d4a0100080d4d0400060e140100010e200100030e2e0400000e330300000e370b00000e4d0400060f2a0900000f340100000f380b00000f4d04000610280c00001038010000103a010000104c030006112a06000011300300011139010000113b0100001215010000122b030000123a010000131402000013170100011339010000133d01000114120500001417010001143b04000115100600001517020001153a010001153c040001160d09000016180100011639010001163b050001170d090000171702000117200100001739020001173c020001174a010001180d02000018100400001816030001182001000018390400011848020000184a0200011859050000190d0200001916030001191f0200001932030001193a0300011948020000194a03000119570700001a0e0200001a160300011a1f0300001a330600011a3b0100011a480200001a4a0300011a5a0400001b0e0200001b160300011b1f0400001b230100011b340800011b450100001b460200011b490400011b5d0400011c0e0200001c160300011c1f0400001c390300011c440300001c470100011c490400011c5b0600011d0f0100001d160300011d1e0400001d440400001d490400011d5e0200011e0f0200001e150100001e160300011e1e0400001e440100001e480500011f0f0200001f150200001f170200011f1e0400001f250100011f440100001f48040001200f02000020150200002017020001201e0300002025020001204803000121100200002118010001211e0300002124040001214702000122100200002218010001221f0100002225030001224701000123100200002319010001231f01000023250300012347010001235302000024110100002419010001241f020000242404000124520300002511020000251a010001251f020000252502000125510500002611020000261f0200002625020001262b0100022651050000271102000027200100002726010001272b02000227500500002758010001281202000028210100002823010001282b030002285005000028570300012912020000291d0100012922040001294f05000029570400012a120200002a1d0200012a230500012a4e0600002a560500012b130100002b1e0100012b260100012b4d0600002b560500012c130200002c1e0200012c4d0600002c550500012d130200002d1e0200012d4c0600002d550500012e130200002e1e0200012e4c0500002e550400012f140200002f1e0300012f4b0500002f540500013014020000301c050001304b05000030540400013114020000311a070001314b040000315305000132150100003219080001324b040000325206000133150200003317090001334d0100003351060001341706000134500700013517040001354f070001361802000136500500013730020000373b02000037490200003831010000383c03000038480500003922020000393d010000393f0200003947040000394c0300003a210500003a340300013a410200003a460500003a4f0100003b1f0700003b430800003b4e0100013c1e0400003c230200003c260200013c2e0500043c390300043c450600003c510100013d1c0700003d260400013d2d0e00043d470400003d510200013e1b0700003e260300013e2c0800043e350500043e490100003e510200013f1a0700003f270200013f2c0500043f330300043f3c0300053f420100003f5103000140190700004028010001402c04000440330300044037020005403b030005404202000040510300014119060000412d020004412f01000541330300044136080005414203000041510300014218060000422d02000442350700054241040000424803000142510300014318050000432e01000443340700054341040000434803000143500400014417050000443307000544400500004448030001445004000145170500004532070005453f090000454f05000146170400004631070005463e0a0000464f05000147170400004732050005473d0700004745030000474e050001481703000048270300014833030005483c070000484d06000149170300004927030001493b0600004942010000494c0600014a170300004a270300014a3a0700004a4b0700014b170300004b390700004b420300014b4a0700014c180200004c380700004c420300014c490700014d180200004d360800004d420300014d480700014e190100004e1b0300004e370600004e460800014f1c0200004f380400004f44090001501b010001503902000050420a0001511c03000151210300015124030000513f0b0001521e0600015224030000523c0c000153200800015336100001542320000155261a00015546010009562c0e00015c230100015f2d0300015f49030001602f010001604b010001","081f06000008490600000920070000094a0500000a220400000a4b0400000b230300010b270200010b4f0300010c250200010c280100010c4f0300010d1f0100020d260200010d490300020d500200010e480400020e500100010f4804000210230100031048030002104d0200031121010003113001000011320100001139070000114b0400031220010003122e040000123303000012370d0000124b040003132a040000132f040000133401000013380e0000134d010003142807000014300400001438010000143a0100001444040000152a0600001539010000153b010000153f0300001548010000162b030000163a010000163f01000016490100011739010000173d010001174a010001183b040001184a020001193a010001193c0400011948020000194a0200011a390100011a3b0500011a480200001a4a0200011b200100001b390200011b3c0200011b460200011b4a0300011c200100001c390400011c460200011c4a0300011d1f0200001d320300011d3a0300011d460200011d4a0300011e1f0300001e330600011e3b0100011e4a0300011f1f0400001f230100011f340800011f450100001f49040001201e050000203903000120450200002049040001211e04000021450300002149040001221e0400002248050001231e04000023250100012348040001241e03000024250200012448030001251e03000025240400012538010002261f0100002625030001271f01000027250300012739010002281f0200002824040001291f02000029250200012a1f0200002a250200012a2b0100022b200100002b260100012b2b0200022c210100002c230100012c2b0300022d220400012e230500012f260100013417050000344f0500003516040000351a010001354d0700003615060000364d07000037150200003718020000371a050001373501000a374d0500003754030001381501000038180100003819010001381a010000381b020001384e03000038540300013918030001394f01000039530400013a180200013a520500013b180100013b300200003b3b0200003b520500013c310100003c3c0300003c520400013d170100003d220200003d3d0100003d3f0200003d4c0300003d530200013e160100003e210500003e340300013e4f0100003f1f0200003f22040000401e04000040230200004026020001402e05000440390200044051010001411d0600004126040001412d0e000441460400004151020001421c0600004226030001422c0800044235050004423c01000442480200004251020001431b0600004327020001432c050004433c03000543430300014348030001435103000144190700004428010001442c0400044437020005443b030005444409000144520200014519060000452d02000445360700054545060001454c01000145530100014618060000462d0200044635070005464a0200014718050000472e01000447340700054817050000482701000148330700054917050000492702000149320700054a170400004a270300014a310700054a510100014b170400004b1b0200014b320500054b3d0300004b510100014c170300004c1c0200014c2e0100014c340100054c3c0400004c500100014c520100014d180200004d1e0100014d2f0100014d3b0500004e180100004e1f0100014e300100014e3a0600004e410100014f390700004f40020001503807000050400300015118030000512601000051370700005140030001521803000052370600005240030001531a01000053240100005336010001533c0700015425010000542d03000054340200015437010001543b080001551b01000155200100015525020000552d03000055330400015538010001553a080001561f0400015626020000562d03000056330500015639010001571f050001572502000157320600015820040001582503000158290e0001592101000159270f00015a2c0900015a3e0100085a4503000b5a4e0400085b3c0300085b4404000b5b4e0400085c3b0600085c4403000b5c4a0100075c4d0400085d3b0500085d4406000b5d4d0300085d500500065e3f0300065e4403000b5e4802000b5e4a0100075e500500065f3f0300065f4502000b5f470100075f4a0100075f50040006603e030006604704000760500300066147020007614a0200076247030007","051f060000055e0200080620070000065d0300080722040000075d02000808230300010827020001085f04000609250200010928010001095201000809600300060a1f0100020a260200010a520100080a600200060b480100020b510300080c480100020d230100030d480200020d550100060e210100030e300100000e320100000e390700000e540200060f200100030f2e0400000f320100010f330300000f370d00000f54010006102a090000103401000010380e000011280c00001138010000113a0100001144040000122a0600001239010000123b0100001248010000132b030000133a01000013490100011439010000143d010001144a010001145b02000c153b040001154a020001155c01000c163a010001163c040001164a020001165c01000c165e01000d1739010001173b050001174a020001175c02000c175e01000d18200100001839020001183c0200011848020000184a030001185d01000c185e02000d1905060000192001000019390400011948020000194a030001195d01000c195f01000d1a040900001a1f0200001a320300011a3a0300011a480200001a4a0300011a5d02000c1a5f01000d1a640100001b060400001b0b0300001b1f0300001b330600011b3b0100011b460200011b4a0300011b5e01000c1b5f02000d1c070100001c1f0400001c230100011c340700011c450100001c460200011c490400011c5e01000c1c6001000d1c670100011d070100011d0c0100001d1e0500001d390300011d450200001d470100011d490400011d5e02000c1d6001000d1d670100011e1e0400001e460200001e490400011e5f01000c1e6002000d1f1e0400001f480500011f5f01000c1f6101000d201e04000020250100012048040001205f02000c206101000d211e0300002125020001214a0100012157020000216001000c216102000d221e0300002224040001223a0100022256040000226201000d231f01000023250300012355060000236201000d241f01000024250300012455060000246201000d250f010000251f02000025240400012554060000260e030000261f02000026250200012653060000265c010001270c050000271f0200002725020001273301000e273501000e273701000e273901000e2752060000275a040001280c05000028200100002826010001283605000e2851070000285a050001290c06000029210100002923010001293102000e293802000e2951060000295a0500012a0c0500002a220400012a3501000f2a3701000f2a3901000f2a3b01000f2a3d01000f2a500600002a590600012b0d0100002b230500012b3a04000f2b4f0600002b580600012c260100012c4e0600002c580600012d1e0100012d4d0700002d570600012e1e0100012e4d0600002e560600012f1e0200012f4c0600002f55060001301e020001304c0500003054070001311c050001314b0500003154060001321a070001324b05000032530600013318090001334b04000033520600013417090001344d0100003451070001351607000135500700013616050001364f070001371703000137500500013830020000383b02000038490200003931010000393c03000039480500003a220200003a3d0100003a3f0200003a470400003a4c0300003b210500003b340300013b410200003b460500003b4f0100003c1f0200003c220400003c430800003d1e0400003d230200003d260200013d2e0500043d390300043d450600003d510100013e1c0700003e260400013e2d0e00043e470400003e510200013f1b0700003f260300013f2c0800043f350500043f490100003f51020001401a0700004027020001402c0500044033030004403c0300054042010000405103000141190700004128010001412c04000441330300044137020005413b030005414202000041510300014219060000422d02000442360800054242030000424803000142510300014318060000432d02000443350700054341040000434803000143510300014418050000442e0100044434070005444104000044480300014450040001451705000045330700054540080000455004000146170500004632070005463f090000464f05000147170400004731070005473e0a0000474f050001481704000048270300014832050005483d070000484e050001491703000049270300014933030005493c070000494d0600014a170300004a270300014a3b0600004a420100004a4c0600014b170300004b3a0700004b420300014b4b0700014c170300004c390700004c420300014c4a0700014d180200004d380700004d420300014d490700014e180200004e1b0300004e360800004e480700014f190100004f1b0300004f370600004f46080001501c02000050380400005044090001511b01000151210300015124030000513902000051420a0001521c03000152210300015224030000523f0b0001531e0600015324030000533c0c00015420080001542d0300005436100001552320000156261a0001572c0e00015c230100015f49030001602f010001604b010001","041f06000004490100000520070000055e0200080622040000065d03000807230300010727020001075d02000808250200010828010001085f040006091f0100020926020001095201000809600300060a520100080a600200060b480100020b510300080c230100030c480100020c510100080d210100030d300100000d320100000d390700000d550100060e200100030e2e0400000e330300000e370d00000e540200060f2a0900000f340100000f380e00000f5401000610280c00001038010000103a0100001044040000112a06000011300300011139010000113b0100001148010000122b030000123a01000012490100011339010000133d010001134a010001143b040001144a020001145c01000c153a010001153c040001154a020001155c01000c1639010001163b050001164a020001165c01000c165e01000d17200100001739020001173c020001174a030001175d01000c175e01000d1805060000182001000018390400011848020000184a030001185d01000c185f01000d1904090000191f0200001932030001193a0300011948020000194a030001195d02000c195f01000d19640100001a050500001a0b0300001a1f0300001a330600011a3b0100011a480200001a4a0300011a5e01000c1a5f01000d1a640100001b070100001b1f0400001b230100011b340700011b450100001b460200011b490400011b5e01000c1b6001000d1b660200011c070100011c0c0100001c1e0500001c390300011c450200001c470100011c490400011c5e02000c1c6001000d1c670100011d1e0400001d460200001d490400011d5f01000c1d6002000d1e1e0400001e480500011e5f01000c1e6101000d1f1e0400001f250100011f480400011f5f02000c1f6101000d201e0300002025020001204a0100012057020000206001000c206102000d211e0300002124040001213a0100022156040000216201000d221f01000022250300012255060000226201000d231f01000023250300012355060000236201000d240f010000241f02000024240400012454060000250e030000251f02000025250200012553060000255c010001260c050000261f0200002625020001263301000e263501000e263701000e263901000e2652060000265b030001270c05000027200100002726010001273605000e2751070000275a050001280c06000028210100002823010001283102000e283802000e2851060000285a050001290c0500002922040001293501000f293701000f293901000f293b01000f293d01000f295006000029590600012a0d0100002a230500012a3a04000f2a4f0600002a580600012b260100012b4e0600002b580600012c1e0100012c4d0700002c570600012d1e0100012d4d0600002d560600012e1e0200012e4c0600002e550600012f1e0200012f4c0500002f55060001301c050001304b0500003054060001311a070001314b05000031530600013219080001324b04000032520600013317090001334d0100003351070001341607000134500700013516050001354f070001361703000136500500013730020000373b02000037490200003831010000383c03000038480500003922020000393d010000393f0200003947040000394c0300003a210500003a340300013a410200003a460500003a4f0100003b1f0700003b430800003b4e0100013c1e0400003c230200003c260200013c2e0500043c390300043c450600003c510100013d1c0700003d260400013d2d0e00043d470400003d510200013e1b0700003e260300013e2c0800043e350500043e490100003e510200013f1a0700003f270200013f2c0500043f330300043f3c0300053f420100003f5103000140190700004028010001402c04000440330300044037020005403b030005404202000040510300014119060000412d020004412f01000541330300044136080005414203000041510300014218060000422d02000442350700054241040000424803000142510300014318050000432e01000443340700054341040000434803000143500400014417050000443307000544400500004448030001445004000145170500004532070005453f090000454f05000146170400004631070005463e0a0000464f05000147170400004732050005473d0700004745030000474e050001481703000048270300014833030005483c070000484d06000149170300004927030001493b0600004942010000494c0600014a170300004a270300014a3a0700004a4b0700014b170300004b390700004b420300014b4a0700014c180200004c380700004c420300014c490700014d180200004d360800004d420300014d480700014e190100004e1b0300004e370600004e460800014f1c0200004f380400004f44090001501b010001503902000050420a0001511c03000151210300015124030000513f0b0001521e0600015224030000523c0c000153200800015336100001542320000155261a00015546010009562c0e00015c230100015f2d0300015f49030001602f010001604b010001","041f06000004490600000520070000054a0500000622040000064b04000007230300010727020001074f03000108250200010828010001084f030001091f0100020926020001094903000209500200010a480400020a500100010b480400020c230100030c480300020c4d0200030d210100030d300100000d320100000d390700000d4b0400030e200100030e2e0400000e330300000e370d00000e4b0400030f2a0900000f340100000f380e00000f4d01000310280c00001038010000103a0100001044040000112a06000011300300011139010000113b0100001148010000122b030000123a01000012490100011339010000133d010001134a010001143b040001144a020001153a010001153c040001154a0200011639010001163b050001164a02000117200100001739020001173c020001174a030001182001000018390400011848020000184a030001191f0200001932030001193a0300011948020000194a0300011a1f0300001a330600011a3b0100011a480200001a4a0300011b1f0400001b230100011b340700011b450100001b460200011b490400011c1e0500001c390300011c450200001c470100011c490400011d1e0400001d450300001d490400011e1e0400001e480500011f1e0400001f250100011f48040001201e03000020250200012049020001211e03000021240400012138020002221f01000022250300012239010002231f01000023250300012339020002241f0200002424040001243a010002251f0200002525020001261f0200002625020001262b01000227200100002726010001272b02000228210100002823010001282b03000229220400012a230500012b260100012e170600002e4f0600002f150900002f4d0900003014080000304c0b00003113070000311a060001314c0600003154020001315701000132120700003219070001324c050000325402000133110600003318080001334d0300003354030000335801000134100600003417060001344e01000034540300003459010001350f060000351605000135540300003559010001360e0600003615050001365a010001370d06000037140500013730020000373b0200003749020000375a010001380d05000038130500013831010000383c0300003848050000385b010001390f02000039120500013922020000393d010000393f0200003947040000394c0300003a0c0200003a100100003a110500013a210500003a340300013a410200003a460500003a4f0100003a5c0100013b100500013b1f0700003b430800003b4e0100013c0a0500003c110300013c1e0400003c230200003c260200013c2e0500043c390300043c450600003c510100013c5d0100013d090700003d100100013d1d0600003d260400013d2d0e00043d470400003d510200013d5e0100013e080700003e1c0600003e260300013e2c0800043e350500043e490100003e510200013e5d0200013f070700003f1b0600003f270200013f2c0500043f330300043f3c0300053f420100003f510300013f5d030001400b020000401a0600004028010001402c04000440330300044037020005403b030005404202000040520200014059010000405e010001410b0100014119060000412d020004412f0100054133030004413608000541420300004153010001415a010000420b020001420f0100014219050000422d020004423507000542410400004248030001430f0200014318050000432e010004433407000543410400004348030001435b01000044100200014417050000443307000544400500004448030001445b0200004460010001451101000145180400004532070005453f090000454f01000145590400004560020001460c01000346190200004631070005463e0a0000464f02000146590400004660030001471a0100004732050005473d0700004745030000474e0400014758010001475d010000475f04000148270300014833030005483c070000484d0500014857030001485d010001485f0400014927030001493b0600004942010000494c0600014957040001495c0700014a170100004a270300014a3a0700004a4b0700014a570500014a600200014b170200004b390700004b420300014b4a0700014b570300014c180200004c380700004c420300014c490700014c580100014d180200004d360800004d420300014d480700014e190100004e1b0300004e370600004e460800014f1c0200004f380400004f44090001501b010001503902000050420a0001511c03000151210300015124030000513f0b0001521e0600015224030000523c0c000153200800015336100001542320000155261a00015546010009562c0e00015e650100065f49030001604b010001605e0100076160010007","071f06000007490600000820070000084a0500000922040000094b0400000a230300010a270200010a4f0300010b250200010b280100010b4f0300010c1f0100020c260200010c490300020c500200010d480400020d500100010e480400020f230100030f480300020f4d0200031021010003103001000010320100001039070000104b0400031120010003112e0400001132010001113303000011370d0000114b040003122a040000122f040000123401000012380e0000124d010003132807000013300400001338010000133a0100001344040000142a0600001439010000143b0100001448010000152b030000153a010000153f01000015490100011639010000163d010001164a010001173b040001174a020001183a010001183c0400011848020000184a0200011939010001193b0500011948020000194a0200011a200100001a390200011a3c0200011a480200001a4a0300011b200100001b390400011b460200011b4a0300011c1f0200001c320300011c3a0300011c460200011c4a0300011d1f0300001d330600011d3b0100011d460200011d4a0300011e1f0400001e230100011e340800011e450100001e490400011f1e0500001f390300011f450200001f49040001201e04000020450300002049040001211e0400002148050001221e04000022250100012248040001231e03000023250200012348030001241e0300002424040001251f0100002525030001261f0100002625030001271f0200002724040001281f0200002825020001291f0200002925020001293301000e293501000e293701000e293901000e2a200100002a260100012a3605000e2b210100002b230100012b3803000e2c220400012c3501000f2c3701000f2c3901000f2c3b01000f2c3d01000f2d230500012d3a04000f2e260100013317050000334f0500003416040000341a010001344d07000035150400003519020001354d08000036150200003618020000361a050001363501000a364d0500003654030001371501000037180100003719010001371a010000371b020001374e03000037540300013818030001384f0100003853040001391802000139520500013a180100013a300200003a3b0200003a490100003a520500013b310100003b3c0300003b490400003b520400013c170100003c220200003c3d0100003c3f0200003c4a0100003c4c0300003c530200013d160100003d210500003d340300013d410100003d4f0100003e1f0200003e220400003f1e0400003f230200003f260200013f2e0500043f390300043f51010001401d0600004026040001402d0e00044051020001411c0600004126030001412c080004413505000441480200004151020001421b0600004227020001422c050004423c03000542480100014249010000425103000143190700004328010001432c0400044337020005433b0300054344020001434803000143510300014419060000442d0200044436080005444508000144520200014518060000452d02000445350700054546050001454c01000145530100014618050000462e0100044634070005464a020001471705000047330700054817050000482702000148320700054917040000492703000149310700054a170400004a270300014a320500054a3e0100004a510100014b170300004b1b0200014b330300054b3c0400004b510100014c170300004c1c0200014c3b0500004c500100014d180200004d1e0100014d3a0600004e1f0100014e390700004e400200014f380700004f40020001503608000050400300015119020000512601000051370600005140030001521803000052380400005240030001531a01000053240100005336030001533b080001541b01000054200100015425010000542d03000054340f0001551b01000155200300015525020000552d03000055330f0001561f0500015625010001562d03000056330700015720040001572502000157281000015821020001582701000158290e00015921010001592c0a00015a3e0100085a4503000b5a4e0400085b3c0300085b4404000b5b4e0400085c3b0600085c4403000b5c4a0100075c4d0400085d3b0500085d4406000b5d4d0300085d500500065e3f0300065e4403000b5e4802000b5e4a0100075e500500065f3f0300065f4502000b5f470100075f4a0100075f50040006603e030006604704000760500300066147020007614a0200076247030007","0a1f0600000b200700000c220400000d230300010d270200010e250200010e280100010f1f0100020f26020001122301000313210100031330010000133201000013390700001420010003142e040000143303000014370d0000152a040000152f040000153401000015380e0000154d010003162807000016300400001638010000163a010000163f0300001644040000172a0600001739010000173b010000173f0300001748010000182b030000183a01000018490100011939010000193d010001194a0100011a3b0400011a4a0200011b3a0100011b3c0400011b470100011b4a0200011c390100011c3b0500011c450300011c4a0200011d200100001d390200011d3c0200011d460200011d4a0300011e200100001e390400011e4a0300011f1f0200001f320300011f3a0300011f4a030001201f0300002033060001203b010001204a030001211f0400002123010001213408000121450100002149040001221e050000223903000122440300002249040001231e04000023440400002349040001241e0400002448050001251e04000025250100012548040001261e03000026250200012648030001271e03000027240400012748010001281f01000028250300012830010002291f01000029250300012a1f0200002a240400012b1f0200002b250200012c1f0200002c250200012c2b0100022d200100002d260100012d2b0200022e210100002e230100012e2b0300022f2204000130230500013126010001364f060000374d0a0000384d0a0000394d0500003a4e0300003b4f0100003b590100013c120200003d110200003d300200003d3b0200003e100200003e130200013e160200013e180100003e310100003e3c0300003e5b0100013f100100003f150200013f210300003f3d0100003f3f0200003f470100003f4b010001400f0200004015010001401f070000403403000140410200004046010000404b020001410e0200004114010001411e03000041220400004143040000414b010001415d010001420e0200004213010001421e04000042230200004226020001422e050004423903000442450300004248010001430d0300004313010001431d0600004326040001432d0e0004433c0100044347020000440c03000044100100004412010001441c0600004426030001442c0800044435050004443c02000444480100014449010000444a010001445f010001450c0300004512010001451b0600004527020001452c050004453c03000545420100004545030000460b0400004611010001461a0600004628010001462c0400044637020005463b030005464202000046450300004659010000470a05000047100200014719060000472d0200044736080005474206000047590200004761010001480a050000480f03000148190500004827010001482d02000448350700054841040000485a010000490b040000490f03000149180500004927010001492e01000449340700054941040000495a02000049610200014a090100004a0c0200004a0f0300014a180400004a270100014a330700054a400500004a5a0200004a620100014b0f0300014b180400004b320700054b3f0600004b4f0200014b5a0200004c0d0100014c100200014c170100004c190200004c310700054c3e0700004c4f0300014c5a0300004d100100014d170200004d1a0100004d320500054d3d0700004d440100014d4d0600014d5b0200004e100100014e170300004e1b0300004e330300054e3c0700004e4d0600014e5b0100004f070700004f170300004f1b0300004f3b0600004f420100004f4c0600014f640100015006070000500e0200015017030000501b030000503a070000504b060001505c010000506003000050640200015108030000510e03000151170300005121030001512403000051390700005142050001514a070001515b010000515e02000151640300015209010000520e04000152180200005221030001522403000052380700005240100001525e04000152630400015309010001530e0400015318020000532103000153240300005336080000533f100001535e090001540d0500015419010000542d0300005437060000543d090001544b020001545c010001545e0200015464020001550d040001552d0300005538040000553c080001555d020001560e030001561b010001562d0300005639020000563c070001565d010001570f010001571c0300015736030000573e040001581e0400015836030000583c060001592008000159360b00015a231e00015a490100085b261a00015b470100085b4a0100085c2c0e00015c4a0100085d4d01000b5e3a0200095e4e01000b5e500100075f3b0200095f4f01000b5f50010007603c010009604c01000b6055010006615601000661580100066256020006"]}};
function regionalMaterialBoss(region, pal, rage, draw, detail) {
  const m = REGIONAL_BOSS_MATERIAL[region];
  return bossSheet({ ...pal, ...m.normal }, { ...rage, ...m.rage }, pose => {
    const rows = draw(pose).map(row => row.split(''));
    const data = m.frames[POSES.indexOf(pose)];
    for (let i = 0; i < data.length; i += 10) {
      const y = parseInt(data.slice(i, i + 2), 16), x = parseInt(data.slice(i + 2, i + 4), 16), n = parseInt(data.slice(i + 4, i + 6), 16);
      const key = String.fromCharCode(0xE000 + parseInt(data.slice(i + 6, i + 10), 16));
      for (let j = 0; j < n; j++) rows[y][x + j] = key;
    }
    return rows.map(row => row.join(''));
  }, detail);
}
export const BOSS_SHEETS = {
  boss: bossSheet({ ...OGRE, ...OGRE_MATERIAL_NORMAL }, { ...OGRE_RAGE, ...OGRE_MATERIAL_RAGE }, ogreRemaster, ['K', 'W', 'e', 'E', 'p']),
  boss_snow: regionalMaterialBoss('snow', YETI, YETI_RAGE, yeti, ['K', 'W', 'e', 'E', 'M', 'p']),
  boss_city: regionalMaterialBoss('city', CITY, CITY_RAGE, foreman, ['K', 'W', 'e', 'w', 'p']),
  boss_forest: regionalMaterialBoss('forest', FOREST, FOREST_RAGE, shroom, ['K', 'W', 'e', 'E', 'w', 'p']),
  boss_lava: regionalMaterialBoss('lava', LAVA, LAVA_RAGE, golem, ['K', 'W', 'e', 'Y', 'y']),
  boss_park: regionalMaterialBoss('park', PARK, PARK_RAGE, teddy, ['K', 'W', 'e', 't', 'b', 'p']),
  crown_elite: {
    pal: ELITE_PAL, frames: [eliteCrown(false), eliteCrown(true)], lod: [1, 0.75, 0.5, 0.33],
    alts: {
      desert: plume('#5ED6C0', '#2E9E8E', '#C6F5EC'), snow: plume('#B79BE0', '#8A6CC0', '#E0D4F6'), city: plume('#B8E040', '#7E9A20', '#ECFFB0'),
      forest: plume('#8FD16A', '#5E9E4B', '#C9F5B8'), lava: plume('#E07AD8', '#A84AA8', '#F8C8F0'), park: plume('#7FE0D0', '#3FA89A', '#D0FAF4'),
    },
  },
  crown_king: { pal: KING_PAL, frames: [kingCrown(false), kingCrown(true)], lod: [1, 0.75, 0.5, 0.33] },
};

/* 지역 → 보스 시트(art.js SKIN[bid].boss) */
export const BOSS_SKIN = { desert: 'boss', snow: 'boss_snow', city: 'boss_city', forest: 'boss_forest', lava: 'boss_lava', park: 'boss_park' };

/* 왕관 자리: BOSS_CROWN[시트][자세] = [dx, dy, 왕관 프레임] — 보스 닻(외곽선 포함 그림의 아래 가운데) 기준 1배 px.
   왕관의 닻(아래 가운데)을 여기에 놓는다. 줄인 단계(st)에서는 dx·dy에 그 단계 배율(STEPS4[st])을 곱한다. */
const CROWN_AT = { boss: ogreCrown, boss_snow: yetiCrown, boss_city: cityCrown, boss_forest: shroomCrown, boss_lava: golemCrown, boss_park: teddyCrown };
export const BOSS_CROWN = {};
for (const [k, fn] of Object.entries(CROWN_AT)) {
  // 격자 (gx, gy) = 왕관 아래 가운데 픽셀 → 닻 기준: 외곽선 1px(+1)과 닻 열(55)·줄(105)
  BOSS_CROWN[k] = POSES.map((o) => { const c = fn(o); return c ? [c[0] - 54, c[1] + 1 - 104 + 1, c[2]] : null; });
}

/* 그날 밤의 색: 지역 시트는 그대로 읽고 명암을 남색·보라 계열에 옮긴다.
   눈 두 색만 별도로 밝힌다. 정예와 대왕의 왕관은 기존 덧그림을 쓴다. */
const NIGHT_RAMP = [
  '#211C34', '#2D2746', '#38325A', '#443D6D', '#544982', '#645397',
  '#755EAA', '#896CBB', '#9F7EC9', '#B596DA', '#CBB3E8', '#E8DAF5',
];
function nightPalette(pal) {
  const colors = Object.fromEntries(Object.entries(pal).map(([key, color]) => {
    const value = parseInt(color.slice(1), 16);
    const luminance = 0.2126 * (value >> 16) + 0.7152 * ((value >> 8) & 255) + 0.0722 * (value & 255);
    return [key, NIGHT_RAMP[Math.round(luminance * (NIGHT_RAMP.length - 1) / 255)]];
  }));
  return { ...colors, K: '#191529', e: '#FF82A5', E: '#B7356C' };
}

/* 마지막 퍼레이드 차: 지역 보스와 같은 몸통 폭과 발끝 닻.
   손님과 바퀴 → 꽃수레 → 불꽃·금관 → 줄에 매달린 곰곰이 탈의 순서로 그린다. */
const PARADE_PAL = {
  K: '#22162D', a: '#3C294C', b: '#574173', B: '#927BB5',
  c: '#483259', C: '#C86E9B', d: '#732B55', D: '#AF3C64',
  g: '#886052', G: '#D89952', y: '#FFD478', Y: '#FFF2BF',
  p: '#603589', P: '#A454DE', v: '#D18AFF', V: '#F5CFFF',
  F: '#F68050', o: '#FFC566', r: '#E65A85',
  m: '#92604F', M: '#D99965', n: '#EFC29A', W: '#FFF7E6',
};
function horn(g, x, y, lean) {
  g.F(cap(x - lean * 9, y + 18, x, y + 1, 3.2, 2.3), 'g').rim(-1, 0, 'G');
  g.F(poly([[x - lean * 5, y + 9], [x + lean * 4, y + 7], [x + lean * 8, y - 4], [x - lean * 9, y - 5]]), 'G');
  g.sh(box(x - 12, y - 6, 24, 4), 'y').rim(0, 1, 'g');
  g.F(ell(x - lean * 0.7, y - 3, 8.6, 4.2), 'y');
  g.k(ell(x - lean * 0.7, y - 3.5, 6.6, 2.6), 'a');
  g.k(ell(x, y - 3, 2.8, 1.3), 'V');
}

function paradeCart(stage, pose) {
  const g = canvas();
  const dead = stage === 3;
  const lift = pose === 'windup' ? -5 : pose === 'impact' ? 5 : pose === 'roll1' ? 1 : 0;
  const y = (offset) => offset + lift + (dead ? 4 : 0);
  const flicker = pose === 'roll1' || pose === 'roar' ? 3 : 0;

  for (const side of [-1, 1]) {
    const wheel = CX + side * 27;
    g.F(ell(wheel, 89, 13, 12), 'a').rim(-2, -1, 'B');
    g.k(ell(wheel, 89, 9, 8), 'g');
    g.k(ell(wheel, 89, 7, 6), 'K');
    const spoke = side * (flicker ? 4 : 0);
    g.line(wheel - 6, 89 - spoke, wheel + 6, 89 + spoke, 'G');
    g.line(wheel + spoke, 83, wheel - spoke, 95, 'y');
    g.k(ell(wheel, 89, 2.8, 2.8), 'G').px(wheel - 1, 88, 'Y');
    g.path([[wheel + side * 4, 94], [wheel + side * 9, 101], [wheel + side * 13, 101]], 'B');

    // 웃는 가면을 쓴 손님이 양쪽에서 수레를 민다.
    const guest = CX + side * 40;
    g.F(cap(guest, 85, guest - side * 4, 96, 5, 4), 'b').rim(-side, 0, 'B');
    g.F(ell(guest + side, 81, 5.7, 6), 'n').rim(side, 1, 'm');
    g.px(guest - 1, 80, 'K').px(guest + 2, 80, 'K');
    g.path([[guest - 2, 82], [guest, 84], [guest + 3, 82]], 'd');
  }

  // 축제 장막, 꽃 장식, 전구 얼굴의 법랑판.
  g.F(poly([[20, y(46)], [31, y(38)], [77, y(38)], [88, y(46)], [93, y(78)], [84, y(88)], [24, y(88)], [15, y(78)]]), 'd');
  g.sh(box(12, y(43), 84, 7), 'C').rim(0, 2, 'a');
  g.F(poly([[30, y(50)], [78, y(50)], [86, y(61)], [85, y(75)], [74, y(83)], [34, y(83)], [23, y(75)], [22, y(61)]]), 'G');
  g.rim(-1, -1, 'Y').rim(1, 2, 'g');
  g.F(ell(CX, y(65), 28, 14), 'a').rim(0, -1, 'b');
  for (const x of [23, 33, 43, 54, 65, 75, 85]) {
    const flowerY = y(84 + ((x % 3) - 1));
    g.k(ell(x, flowerY, 4.8, 3.5), 'c');
    g.k(ell(x - 1, flowerY, 3.6, 2.3), x & 1 ? 'C' : 'D');
    g.px(x, flowerY - 1, 'y');
  }
  for (const eyeX of [42, 66]) {
    const eyeY = y(60);
    g.k(ell(eyeX, eyeY, 5.6, 4.6), 'd');
    if (!dead) g.k(ell(eyeX, eyeY, 3.6, 3.2), stage === 2 && flicker ? 'r' : 'y').px(eyeX - 1, eyeY - 1, 'W');
  }
  const bulbs = stage === 0 ? [68, 72, 74, 75, 74, 72, 68]
    : stage === 1 ? [69, 72, 74, 73, 70, 73, 75]
      : [71, 71, 72 + flicker, 72 + flicker, 72 + flicker, 71, 71];
  if (!dead) bulbs.forEach((height, i) => {
    const x = 36 + i * 6;
    g.k(ell(x, y(height), 2.7, 2.5), stage === 1 && (i === 3 || i === 5) ? 'd' : 'y');
  });

  // 스피커가 남은 자리에는 배선과 보라 불티가 드러난다.
  const horns = [[30, 21, -1], [43, 13, -1], [54, 11, 1], [66, 13, 1], [79, 21, 1]];
  horns.forEach(([x, top, lean], i) => {
    if (stage === 0 || (stage === 1 && i > 0 && i < 4) || (stage === 2 && i === 2)) {
      const tip = y(top) - (pose === 'windup' && i === 2 ? 3 : 0);
      horn(g, x, tip, lean);
      g.path([[x, tip - 5], [x + lean * 4, tip - 7 - flicker], [x + lean * 2, tip - 9 - flicker]], 'v');
      g.px(x + lean * 5, tip - 10 - flicker, 'V');
    } else {
      g.path([[CX + (i - 2) * 7, y(42)], [x, y(top + 18)], [x + lean * 4, y(top + 15)]], 'g');
      g.px(x + lean * 5, y(top + 14), 'P');
    }
  });
  for (const side of [-1, 1]) {
    const x = CX + side * 31;
    const tip = y(43 - stage * 4 - flicker);
    g.F(poly([[x - 7, y(55)], [x - 8, tip + 9], [x - 3, tip + 12], [x, tip], [x + 2, tip + 10], [x + 7, tip + 4], [x + 5, y(55)]]), 'P');
    g.sh(box(x - 10, tip, 20, 10), 'v').rim(0, 2, 'p');
    g.k(poly([[x - 5, y(57)], [x + 1, tip + 8], [x + 4, y(57)]]), 'F');
    g.k(poly([[x - 2, y(57)], [x + 1, tip + 12], [x + 2, y(57)]]), 'o');
  }
  // 마지막 외피에는 가운데 줄만 남고, 쓰러질 때에는 탈이 수레 앞을 따라 떨어진다.
  const maskY = dead ? (pose === 'fall' ? 64 : 90) : y(32) + (stage === 2 ? 7 : 0);
  const mx = dead ? (pose === 'fall' ? 62 : 68) : CX;
  if (!dead) {
    g.line(CX, y(12), mx, maskY - 6, 'n');
    if (stage < 2) g.line(43, y(20), mx - 9, maskY + 2, 'y');
    if (stage === 0) g.line(66, y(20), mx + 9, maskY - 1 - flicker, 'y');
    if (stage < 2) g.F(cap(mx + 5, maskY + 2, mx + 12, maskY - 1 - flicker, 2.1), 'M');
  } else g.path([[CX, y(19)], [CX - 2, y(30)], [CX + 2, y(37)]], 'n');
  for (const side of [-1, 1]) g.F(ell(mx + side * 6, maskY - 4, 3.7, 3.3), 'm').rim(-1, -1, 'M');
  g.F(ell(mx, maskY, 7.9, 6.3), 'M').rim(1, 1, 'm');
  g.k(ell(mx, maskY + 2, 4.7, 2.8), 'n');
  g.px(mx - 3, maskY - 1, 'K').px(mx + 3, maskY - 1, 'K').px(mx, maskY + 1, 'a');
  return g.out();
}

const PARADE_POSES = ['roll0', 'roll1', 'windup', 'impact', 'roar'];
const PARADE_FRAME = [0, 1, 0, 1, 2, 3, 4, 4, 2, 3];
// V04 shares the original gilded body. Pose cells replace individual moving
// parts on its native grid. No resampling, including during the wreck sequence.
const FINAL_PAL = { ...cartColors, K:'#280e24', p:'#511635', r:'#96304a', R:'#db5662',
  b:'#74302a', c:'#b35528', g:'#e68937', G:'#ffcc60', Y:'#fff3b4', W:'#fffbea' };
const FINAL_POSES = ['idle','roll0','roll1','roll2','roll3','aim','pair','ready','first','second','finish','recoil'];
const WRECK = ['split','drop','crash','settle','rest'];

function cartStar(g,x,y,r) {
  g.k(poly([[x,y-r],[x+2,y-2],[x+r,y],[x+2,y+2],[x,y+r],[x-2,y+2],[x-r,y],[x-2,y-2]]),'Y')
    .k(ell(x,y,2),'W');
}
function cartBell(g,x,y,r,heat) {
  // A rolled brass lip, recessed bore and a growing light inside the pipe.
  g.F(ell(x,y,r,r-1),'c').rim(-2,-2,'b')
    .f(ell(x,y-1,r-1,r-3),'G').rim(-1,-2,'g')
    .f(ell(x,y,r-4,r-5),'p').rim(1,2,'b')
    .k(ell(x,y+2,r-6,r-8),heat===3?'Y':heat?'g':'c')
    .path([[x-r+3,y-5],[x-r+6,y-8],[x-r+10,y-9]],'Y');
  if(heat) g.k(ell(x,y+2,heat*3,heat*2),'G');
  if(heat>=2) cartStar(g,x,y,heat===3?r+4:r-4);
  if(heat===3) {
    for(const side of [-1,1]) {
      const u=x+side*(r+3);
      g.path([[u,y-9],[u+side*3,y-4],[u+side*4,y+3],[u+side*2,y+8]],'G');
      cartStar(g,u,y+11,4);
    }
  }
}

function cartWheel(g,x,y,r,phase) {
  // Four quarter-steps of the six swept spokes, anchored at the hub.
  g.F(ell(x,y,r),'b').rim(-2,-2,'p').f(ell(x,y,r-3),'p');
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3+phase*Math.PI/12;
    const pt=(angle,d)=>[x+d*Math.cos(angle),y+d*Math.sin(angle)];
    g.F(poly([pt(a,3),pt(a+.2,r-5),pt(a+.62,r-1),pt(a+.94,r-2),pt(a+.56,r-6),pt(a+.55,4)]),'c','b')
      .rim(1,1,'g').path([pt(a+.26,5),pt(a+.35,r-6),pt(a+.74,r-3)],'g')
      .k(ell(...pt(a+.72,r-3),1.5),'G');
  }
  g.F(ell(x,y,5),'g').rim(-1,-2,'c').f(ell(x,y,3),'r').k(ell(x-1,y-1,1.5),'G');
}

function cartDamage(g,stage) {
  if(!stage)return;
  // Break the outboard pipes at their sockets, then tear through the canopy.
  for(const side of [-1,1]){
    const point=([u,v])=>[55+side*u,v];
    const edge=stage===1?[[30,0],[30,23],[35,22],[36,28],[54,34]]:
      [[14,0],[14,21],[20,25],[22,21],[28,31],[30,29],[36,39],[54,42]];
    g.clear(poly([...edge,[54,0]].map(point)));
    const crack=(side<0?[[29,28],[24,34],[28,35],[19,40],[21,45]]:
      [[28,30],[23,37],[26,40],[19,44],[22,47]]).map(point);
    if(stage===2) crack.push(...[[15,51],[19,55],[12,65],[15,73]].map(point));
    g.path(crack.map(([x,y])=>[x+side,y]),'g').path(crack)
      .path(crack.map(([x,y])=>[x-side,y]));
    if(stage===2){
      g.F(poly([[24,37],[34,41],[29,44],[32,49],[23,55],[25,47],[19,45]].map(point)),'p')
        .path([[29,42],[25,45],[27,48],[24,51]].map(point),'R');
    }
  }
}
function cartWreck(g,pose){
  const mask = ['11110001111','11111111111','01111111110','01111111110',
    '00111111100','00111111100','00111111110','01111111100',
    '01111111000','01111111000','00000111000','00000111000'];
  const i=WRECK.indexOf(pose);
  // The axle snaps, the two halves part and fall behind the loose wheels.
  const [gap,dy,maskX,maskY]=[[2,3,54,37],[7,18,57,51],[12,42,63,74],[15,55,66,86],[16,61,68,90]][i];
  for(const side of [-1,1]){
    for(let y=22;y<=82&&y+dy<=FOOT;y++){
      const seam=54+Math.round(3*Math.sin(y*.35));
      for(let x=9;x<96;x++){
        const edge=(x-seam)*side;
        if(edge<=0 || y<24+Math.abs(x-54)*.33+3*Math.sin(x*.6))continue;
        const ink=mask[y-31]?.[x-50]==='1' ? cartV04[y][44+x%5] : cartV04[y][x];
        if(ink!=='.')g.px(x+side*gap,y+dy,edge<3?'K':edge===3?'g':ink);
      }
    }
    // Splintered gilt trim along each torn roof.
    const trim=[[3,30],[8,24],[11,30],[19,27],[24,35],[29,32],[32,39],[20,35],[10,37]];
    g.F(poly(trim.map(([u,v])=>[54+side*(gap+u),v+dy])),'r').rim(1,2,'g');
    const x=54+side*(24+gap);
    const y=[82,77,86,90,93][i];
    cartWheel(g,x,y,Math.min(FOOT-y,side<0?18:14),i*side);
    if(i<4)cartStar(g,54+side*(12+i*8),[44,32,56,78][i],6-i);
  }
  if(i>=2){
    g.F(poly([[26,101],[33,91],[44,94],[49,85],[55,96],[77,91],[85,101]]),'p').rim(1,2,'r');
    g.rows(33,88,cartV04.slice(64,76).map(row=>row.slice(46,67)));
  }
  // The centre trumpet comes loose behind the falling mask.
  const bellY=[14,26,49,72,87][i];
  g.F(poly([[50,bellY],[61,bellY],[55,bellY+14],[48,bellY+16]]),'b').rim(2,0,'g');
  cartBell(g,57-i*4,bellY,12,0);
  mask.forEach((row,y)=>{
    for(let x=0;x<row.length;x++)if(row[x]==='1')g.px(maskX+x,maskY+y,cartV04[31+y][50+x]);
  });
  g.clear(box(0,FOOT+1,BOSS_W,2));
  return g.out();
}

/** V04의 바퀴·리본·나팔·턱과 체력별 외피를 원본 격자에 그린다. */
function finalCart(stage,pose) {
  if(!stage && pose==='idle')return cartV04;
  const g=canvas();
  if(stage===3)return cartWreck(g,pose);
  g.rows(0,0,cartV04);
  cartDamage(g,stage);
  if(pose==='idle')return g.out();
  if(pose.startsWith('roll')){
    const phase=Number(pose.at(-1));
    cartWheel(g,31,81,18,phase);
    cartWheel(g,85,87,13,phase);
    // Ribbon tails trail the wheel, independently of the chassis.
    const sway=[0,-5,0,5][phase];
    g.F(poly([[54,72],[61,74],[63+sway,88],[70+sway,97],[60+sway,92],[57+sway,97]]),'r')
      .rim(2,1,'R').path([[59,78],[61+sway,88],[66+sway,93]],'G');
    return g.out();
  }
  const [left,right,jaw]={
    aim:[1,0,2],pair:[1,1,4],ready:[2,1,5],first:[3,1,11],
    second:[0,2,6],finish:[0,3,13],recoil:[0,0,3],
  }[pose];
  // Independent valves: the second bell stays armed through the first blast.
  for(const [x,side,heat] of [[32,-1,left],[77,1,right]]){
    if(!heat)continue;
    const u=x+side*(heat*3),y=[0,22,18,26][heat];
    g.F(poly([[x-5,35],[u-7,y],[u+6,y],[x+5,36]]),'c').rim(2,0,'G');
    cartBell(g,u,y,10+heat*2,heat);
  }
  // Separate the illuminated upper teeth from the hinged lower jaw.
  g.F(poly([[33,54],[47,59],[62,59],[80,51],[71,59+jaw],[55,63+jaw],[42,61+jaw]]),'K')
    .rim(-1,-2,'r');
  for(let i=-4;i<=4;i++){
    const x=56+i*5,y=59-Math.floor(i*i*.39);
    g.F(box(x-2,y,4,3),'G','b').rim(1,1,'Y');
    if(jaw>5)g.k(box(x-1,y+jaw,3,2),'g');
  }
  g.F(poly([[61,46],[73,49],[65,53],[62,52]]),'G').rim(1,1,'Y');
  if(jaw>8)cartStar(g,66,50,7);
  return g.out();
}
function cartFrames(stages, draw, poses=PARADE_POSES) {
  const frames=[];
  for(const stage of stages) for(const pose of stage===3?WRECK:poses){
    let frame;
    Object.defineProperty(frames,frames.length,{enumerable:true,get:()=>frame ||= draw(stage,pose)});
  }
  return frames;
}
export const FESTIVAL_CART = 'boss_parade_v01';
export const PARADE_BOSS = 'boss_parade';
export const BOSS_LOOKS = Object.fromEntries(Object.values(BOSS_SKIN).map((name) => {
  const { frames, pal, lod, detail } = BOSS_SHEETS[name];
  return [name + '_night', { frames, pal: nightPalette(pal), lod, detail }];
}));
BOSS_LOOKS[PARADE_BOSS] = { frames: cartFrames([0,1,2,3],finalCart,FINAL_POSES), pal:FINAL_PAL, lod:[1,0.75,0.5,0.33], flash:true };
BOSS_LOOKS[FESTIVAL_CART] = { frames: cartFrames([0],paradeCart), pal: PARADE_PAL, lod: [1, 0.75, 0.5, 0.33], flash: true, detail: ['K', 'Y', 'y', 'v', 'W'] };

/** 이 판의 보스가 쓰는 겉모습 이름(기본이면 빈 글자). */
export function bossLookOf(s, bid) {
  if (s.endless) return '';
  const def=s.boss?.def??s.bossId;
  if(def==='bboss:park'&&s.cyc===2)return '';
  if(def==='bboss:parade')return FESTIVAL_CART;
  if(def==='bboss:last-parade')return PARADE_BOSS;
  if (s.cyc === 2 && !s.mapId && s.L === 60 && s.mode !== 'raid') return PARADE_BOSS;
  if (s.cyc === 2 || (s.cyc > 2 && s.L === 60)) return BOSS_SKIN[bid] + '_night';
  return '';
}

/** 첫 퍼레이드 차는 V01의 다섯 자세를 쓴다. */
export function paradeFrame(pose) { return PARADE_FRAME[pose]; }

/** 결전 수레의 두 조준선과 실제 발동 신호로 자세를 고른다. */
export function finalParadeFrame(s,b,fallTime,reduced=false) {
  const stride=FINAL_POSES.length;
  if(b.hp<=0){
    const i=reduced?WRECK.length-1:[.14,.31,.48,.66].filter(t=>fallTime>=t).length;
    return 3*stride+i;
  }
  const hp=b.hp/b.max, stage=hp<.2?2:hp<=.5?1:0;
  const frame=name=>stage*stride+FINAL_POSES.indexOf(name);
  const pat=b.patternRoles?.indexOf('double');
  // A single line is either the opening aim or the last 0.6s of the follow-up.
  const warnings=(s.newTelegraphs??[]).filter(t=>t.source==='boss' && t.pat===pat && t.kind==='strike');
  const firedUntil=s.bossPatternFired?.[pat]??-Infinity;
  // The same pattern slot fires twice. Only the first hit leaves a pending line.
  if(firedUntil>s.t){
    if(warnings.length)return frame('first');
    return frame(firedUntil-s.t>.15?'finish':'recoil');
  }
  if(warnings.length>1){
    const left=Math.min(...warnings.map(t=>t.judgeAt))-s.t;
    return frame(left<=.48?'ready':'pair');
  }
  if(warnings.length)return frame(warnings[0].judgeAt-s.t<=.6+1e-8?'second':'aim');
  return stage*stride+(reduced||b.stun>0?0:1+(s.t*8|0)%4);
}

/* 등급(core.js levelTag: hard = 5의 배수, super = 10의 배수) */
export const BOSS_TIER = {
  hard: { prefix: '정예', crown: 'crown_elite', sparks: 4, sparkCol: null, band: null },
  super: { prefix: '대왕', crown: 'crown_king', sparks: 8, sparkCol: ['#FFF09A', '#FFD84A', '#FFFFFF'], band: '#FFD84A' },
};

/* 효과 색(render.js): dust = 내려찍기·짓밟기·등장 먼지, ring = 내려찍기 고리, roar = 부르기 고리, enrage = 분노 터짐,
   steam = 분노 중 머리 위 김({ c, spr }), death = 쓰러질 때 터짐, shard = 내려찍기 때 같이 튀는 조각 그림(없으면 null),
   band = 이름 띠 색, spark = 정예 기운 반짝이 색. 빨강(내려찍기 경고·피격 번쩍임)은 의미 색이라 어디서나 그대로. 게이트 파랑은 쓰지 않는다 */
export const BOSS_FX = {
  desert: {
    dust: ['#E6D2B0', '#B89A70'], ring: '#FFF1DE', roar: '#FFD84A', enrage: ['#FFFFFF', '#E8ECF2', '#C9CED6'],
    steam: { c: '#F4F6FA', spr: 'smoke' }, death: ['#8FD16A', '#5E9E4B', '#C9E36A', '#FFF09A', '#FFD84A', '#D08A12'], shard: null,
    band: '#7A4FA8', spark: ['#5ED6C0', '#C6F5EC'],
  },
  snow: {
    dust: ['#FFFFFF', '#DCE0EA', '#BFE3EC'], ring: '#DDF3FF', roar: '#DDF3FF', enrage: ['#FFFFFF', '#DDF3FF', '#BFE3EC'],
    steam: { c: '#DDF3FF', spr: null }, death: ['#FFFFFF', '#DDF3FF', '#BFE3EC', '#9FD0E8', '#B9C8F0'], shard: 'shard',
    band: '#8E9CE0', spark: ['#B79BE0', '#E0D4F6'],
  },
  city: {
    dust: ['#C9CED6', '#9AA2B0', '#F2C230'], ring: '#F2C230', roar: '#F2C230', enrage: ['#FFF4B0', '#F2C230', '#C9CED6'],
    steam: { c: '#F4F6FA', spr: 'smoke' }, death: ['#C9CED6', '#9AA2B0', '#F2C230', '#FF8A3D', '#FFF1DE'], shard: null,
    band: '#E0A020', spark: ['#B8E040', '#ECFFB0'],
  },
  forest: {
    dust: ['#C9E36A', '#B79BE0', '#F4FFB0'], ring: '#F4FFB0', roar: '#C9E36A', enrage: ['#F4FFB0', '#C9E36A', '#B79BE0'],
    steam: { c: '#F4FFB0', spr: null }, death: ['#C9E36A', '#B79BE0', '#F4FFB0', '#9A5ACF', '#8FD16A'], shard: null,
    band: '#6FA84A', spark: ['#8FD16A', '#C9F5B8'],
  },
  lava: {
    dust: ['#FFB347', '#FFD84A', '#6A5A62'], ring: '#FFB347', roar: '#FFD84A', enrage: ['#FFF4B0', '#FFD84A', '#FFB347'],
    steam: { c: '#FFB347', spr: null }, death: ['#FFB347', '#FFD84A', '#FFF4B0', '#6A5A62', '#94746C'], shard: null,
    band: '#E0702A', spark: ['#E07AD8', '#F8C8F0'],
  },
  park: {
    dust: ['#FF8FD0', '#FFE27A', '#A6F0E6', '#FFFFFF'], ring: '#FF8FD0', roar: '#FFE27A', enrage: ['#FFFFFF', '#FF8FD0', '#FFE27A'],
    steam: { c: '#FFFFFF', spr: null }, death: ['#FF8FD0', '#FFE27A', '#A6F0E6', '#FFFFFF', '#C98A4E'], shard: null,
    band: '#D860A8', spark: ['#7FE0D0', '#D0FAF4'],
  },
};
