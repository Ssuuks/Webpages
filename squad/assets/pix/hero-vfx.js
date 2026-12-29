// 영웅별 전투 연출(표시 전용). 판정·피해·시간·난수는 건드리지 않는다. 좌표는 월드(m), 크기는 m × 원근 배율.
// 새 영웅은 HERO_FX에 한 항목(basic · cast · skill)을, 색과 장면은 hero-fx-clips.js에 더한다.
import {createFxSheets, DENSITY, rnd, clamp as within} from './hero-fx-sheet.js';
import {FX_RAMPS} from './hero-fx-clips.js';
const INK = '#241d24', TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => within(v, a, b);
const out = u => 1 - (1 - u) * (1 - u);

/* ---------- 그리기 도구: p = 투영(x,y,z) → {x,y,s} | null ---------- */
function tools(g, p, fx) {
  const word = (text, x, y, size, c, face = 'system-ui') => {
    g.font = `900 ${Math.max(7, Math.round(size))}px ${face},sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = Math.max(3, size * .28); g.strokeText(text, x, y); g.fillStyle = c; g.fillText(text, x, y);
  };
  /* 영웅·좀비 도트와 같은 촘촘함으로 그린다: 1칸을 셋으로 나눈 좌표에서 정수로 찍는다 */
  const fine = draw => (...a) => { g.save(); g.scale(1 / DENSITY, 1 / DENSITY); draw(...a); g.restore(); };
  const pf = (x, y, z) => { const q = p(x, y, z); return q && { x: q.x * DENSITY, y: q.y * DENSITY, s: q.s * DENSITY }; };
  /* 주먹이 지나간 잔상: 가로줄마다 색이 끊기는 뾰족한 띠. 시작(손)은 가늘고 끝(주먹)은 굵다 */
  const streak = fine((x0, y0, x1, y1, w, late = false, C = ['#b32d2b', '#fa7a2c', '#ffe27a', '#fffbe6'], thin = .12) => {
    x0 *= DENSITY; y0 *= DENSITY; x1 *= DENSITY; y1 *= DENSITY; w *= DENSITY;
    const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0))), a = Math.atan2(y1 - y0, x1 - x0), flat = Math.abs(Math.cos(a)) > .75;
    for (let i = 0; i < n; i++) {
      const u = i / n; if (late && (u < .35 || Math.floor(i / 6) % 4 === 0)) continue;
      const x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u, k = w * (thin + (1 - thin) * u * u);
      for (const [m, c] of late ? [[1, C[0]], [.45, C[1]]] : [[1, C[0]], [.78, C[1]], [.5, C[2]], [.22, C[3]]]) {
        const r = Math.round(k * m); if (r < 1) continue; g.fillStyle = c;
        flat ? g.fillRect(Math.round(x), Math.round(y - r / 2), 2, r) : g.fillRect(Math.round(x - r / 2), Math.round(y), r, 2);
      }
    }
  });
  /* 튀어 오른 아스팔트 조각: 모난 덩어리에 밝은 윗면. 떨어져 한 번 튕긴다 */
  const rocks = fine((x, z, sec, n) => {
    for (let i = 0; i < n; i++) {
      const side = (i + .5) / n * 2 - 1, b = side * 1.25, v = 2.4 + 4.4 * rnd(i * 7 + 1), up = 4.5 + 4.5 * rnd(i * 5), T = up / 11, s = sec < T * 2 ? sec : T * 2 + Math.min(sec - T * 2, T * .5);
      const y = sec < T * 2 ? up * sec - 11 * sec * sec : Math.max(0, up * .28 * (sec - T * 2) - 11 * (sec - T * 2) ** 2);
      if (sec > T * 2.5 + .1 && (i + Math.floor(sec * 24)) & 1) continue;
      const q = pf(x + Math.sin(b) * (.5 + v * s), y, z + Math.cos(b) * v * s * .6); if (!q) continue;
      const r = [2, 2, 3, 4, 5, 7][Math.floor(rnd(i * 11) * 6)], X = Math.round(q.x), Y = Math.round(q.y), turnd = (i + Math.floor(sec * 14)) & 1;
      const w = turnd ? r + 1 : r, h = turnd ? r : r + 1;
      g.fillStyle = '#17151b'; g.fillRect(X - w - 1, Y - h + 1, 2 * w + 3, 2 * h - 1); g.fillRect(X - w + 1, Y - h - 1, 2 * w - 1, 2 * h + 3); g.fillRect(X - w, Y - h, 2 * w + 1, 2 * h + 1);
      g.fillStyle = '#434a54'; g.fillRect(X - w + 1, Y - h + 1, 2 * w - 1, 2 * h - 1);
      g.fillStyle = '#8792a0'; g.fillRect(X - w + 1, Y - h + 1, Math.max(1, 2 * w - 2), Math.max(1, h - 1));
      if (r > 2) { g.fillStyle = '#b9c3cc'; g.fillRect(X - w + 1, Y - h + 1, w, 2); }
    }
  });
  /* 갈라진 아스팔트: 앞으로 뻗는 가는 틈과 잔가지, 틈 옆 밝은 모서리. 뒤로 갈수록 끝에서부터 닫힌다 */
  const gash = fine((x, z, r, u, seed) => {
    const len = u < .12 ? .5 + u * 4.2 : u > .55 ? 1 - (u - .55) / .45 : 1;
    const seg = (wx, wz, nx, nz, w) => {
      const q0 = pf(wx, .02, wz), q1 = pf(nx, .02, nz); if (!q0 || !q1) return;
      const m = Math.max(1, Math.round(Math.max(Math.abs(q1.x - q0.x), Math.abs(q1.y - q0.y))));
      for (const [c, dy, h] of [['#7f8c98', w, 1], ['#1c1a20', 0, w]]) { g.fillStyle = c; for (let j = 0; j <= m; j++) g.fillRect(Math.round(q0.x + (q1.x - q0.x) * j / m), Math.round(q0.y + (q1.y - q0.y) * j / m) + dy, w > 2 ? 3 : 2, h); }
    };
    for (let i = 0; i < 5; i++) {
      let a = -1.2 + i * .6 + (rnd(seed + i) - .5) * .3, wx = x + Math.sin(a) * .3, wz = z + Math.cos(a) * .3;
      for (let k = 0; k < 5; k++) {
        a += (k & 1 ? 1 : -1) * (.35 + .5 * rnd(seed + i * 5 + k)) * (i & 1 ? 1 : -1);
        const step = r / 5 * (.7 + .6 * rnd(seed + i + k * 3)), nx = wx + Math.sin(a) * step, nz = wz + Math.cos(a) * step;
        if ((k + .5) / 5 > len) break;
        seg(wx, wz, nx, nz, 5 - k);
        if (k === 2 || k === 3 && i & 1) { const c = a + (i & 1 ? 1.1 : -1.1); seg(nx, nz, nx + Math.sin(c) * step * .8, nz + Math.cos(c) * step * .8, 2); }
        wx = nx; wz = nz;
      }
    }
  });
  /* 땅을 밀고 나가는 물결 앞머리: 원근을 따르는 도트 토막. gap = 끊긴 비율, bars ≥ 0이면 음량 막대처럼 높이가 뛴다 */
  const front = fine((x, z, r, half, ramp, h, seed, gap = 0, bars = -1) => {
    const C = FX_RAMPS[ramp], c = pf(x, 0, z + (half > 3 ? 0 : r)); if (!c) return;
    const B = bars >= 0 ? 7 : 3, n = Math.min(320, Math.ceil(2 * half * r * c.s / B)), beat = Math.floor(bars * 24), cells = [];
    for (let i = 0; i < n; i++) {
      const v = (i + .5) / n * 2 - 1, a = v * half, k = Math.floor(i / (bars >= 0 ? 1 : 9)) + seed * 13; if (rnd(k) < gap) continue;
      const q = pf(x + Math.sin(a) * r, 0, z + Math.cos(a) * r); if (!q) continue;
      const edge = half > 3 ? 1 : Math.sqrt(1 - v * v * .96), j = i / 9 + seed, swell = .8 + .2 * Math.sin(j * 2.1) + .14 * Math.sin(j * 5.3 + 1);
      cells.push([Math.round(q.x), Math.round(q.y), Math.max(2, Math.round(q.s * h * edge * (bars >= 0 ? .35 + 1.1 * rnd(k + beat * 7) : swell)))]);
    }
    const W = bars >= 0 ? B - 2 : B + 2;   // 외곽을 먼저 다 깔고 속을 채워야 이어진 덩어리로 보인다
    g.fillStyle = C[0]; for (const [X, Y, H] of cells) g.fillRect(X - 1, Y - H - 1, W + 2, H + 3);
    for (const [c1, k0, k1] of [[C[2], 0, 1], [C[3], 0, .8], [C[4], .02, .6], [C[6], .04, .38], [C[7], .04, .2]]) { g.fillStyle = c1; for (const [X, Y, H] of cells) g.fillRect(X, Y - H + Math.floor(H * k0), W, Math.max(1, Math.round(H * (k1 - k0)))); }
  });
  /* 큰 물건을 휘두른 자국: 허리 높이의 초승달. a0 → a1로 갈수록 굵고 밝다 */
  const swipe = fine((x, z, r, a0, a1, y, ramp, late) => {
    const C = FX_RAMPS[ramp], n = Math.ceil(Math.abs(a1 - a0) * r * 24);
    for (let i = 0; i < n; i++) {
      const u = i / n, a = a0 + (a1 - a0) * u; if (late && rnd(Math.floor(i / 7)) < .45) continue;
      const q = pf(x + Math.sin(a) * r, y, z + Math.cos(a) * r), o = pf(x + Math.sin(a) * r * (1 - .42 * u), y, z + Math.cos(a) * r * (1 - .42 * u)); if (!q || !o) continue;
      const m = Math.max(1, Math.round(Math.hypot(o.x - q.x, o.y - q.y) / 3)); for (let j = 0; j <= m; j++) { const e = j / m + (1 - u) * .7; g.fillStyle = C[e < .22 ? 7 : e < .5 ? 5 : e < .85 ? 4 : e < 1.2 ? 3 : 2]; g.fillRect(Math.round(q.x + (o.x - q.x) * j / m), Math.round(q.y + (o.y - q.y) * j / m), 3, 3); }
    }
  });
  /* 두 점을 잇는 번개 */
  const arcTo = fine((x0, y0, x1, y1, ramp, seed) => {
    const C = FX_RAMPS[ramp]; let px = x0 * DENSITY, py = y0 * DENSITY; const ax = px, ay = py, dx = x1 * DENSITY - px, dy = y1 * DENSITY - py, L = Math.hypot(dx, dy) || 1, n = Math.max(3, Math.round(L / 16)), pts = [];
    for (let k = 1; k <= n; k++) { const j = k === n ? 0 : (rnd(seed + k * 3) - .5) * 22, x = ax + dx * k / n - dy / L * j, y = ay + dy * k / n + dx / L * j, m = Math.ceil(Math.max(Math.abs(x - px), Math.abs(y - py))); for (let i = 0; i <= m; i++) pts.push([Math.round(px + (x - px) * i / (m || 1)), Math.round(py + (y - py) * i / (m || 1))]); px = x; py = y; }
    g.fillStyle = C[2]; for (const [x, y] of pts) g.fillRect(x - 2, y - 2, 5, 5); g.fillStyle = C[7]; for (const [x, y] of pts) g.fillRect(x - 1, y - 1, 2, 2);
  });
  return { g, p, fx, word, streak, rocks, gash, front, swipe, arcTo };
}

/* ---------- 영웅별 연출. add(지속초, (도구, u, 지금 상황, 지난 초) => 그리기, 지연초) ----------
   sheet: 공용 빛기둥·고리 대신 자기 연출만 쓴다 · reach: 평타가 닿는 거리(m) */
const at = (t, e, y = 1) => t.p(e.x, y, e.z);
/* 권투 자세의 주먹 자리(왼쪽 −1 · 오른쪽 1)와, 거기서 표적을 보는 각도(0 = 화면 위) */
const fist = (t, w, side) => t.p(w.hero.x + side * .36, .86, w.hero.z);
const heading = (o, q) => clamp(Math.atan2(q.x - o.x, o.y - q.y), -1.2, 1.2);
/* 탄 한 발이 박힌 자리: 쏜 쪽에서 본 방향으로 터진다 */
const bulletHit = (add, e, n, ramp, k, clip = 'shot') => add(.32, (t, u, w, sec) => { const q = at(t, e), o = t.p(w.hero.x, 1, w.hero.z); if (q && o) t.fx.play(t.g, ramp, clip, sec, q.x + (rnd(n) - .5) * q.s * .25, q.y - q.s * .1 * rnd(n + 1), q.s * k, heading(o, q), n % 3); });
/* 외침 글자: 컷인이 이름을 보여 주는 동안에는 나오지 않는다 */
const shout = (add, text, c, delay = .1) => add(.6, (t, u, w) => { const q = t.p(w.hero.x, 3.6 + .3 * out(u), w.hero.z + 1.4); if (q && u < .92) t.word(text, q.x, q.y, q.s * (1.05 + 3 * Math.max(0, .15 - u)), c, 'Jua'); }, delay);
/* 앞으로 달리는 물결 하나 */
const wave = (add, at0, ramp, o) => add(o.T, (t, u, w, sec) => t.front(at0.x, at0.z, o.from + (o.to - o.from) * out(u), o.half, ramp, (o.h ?? .5) * (1 - u * .5), o.seed ?? 1, u < .35 ? (o.gap ?? .06) : (o.gap ?? .06) + (u - .35) * 1.25, o.bars ? sec : -1), o.delay ?? 0);
/** 영웅 id별 타격·스킬 연출. 미리 구울 장면은 이 연출을 그대로 돌려 보며 모으므로 따로 적지 않는다. 새 영웅은 여기 한 벌을 더한다. */
export const HERO_FX = {
  /* 뭉치: 권총 + 돌격 확성기 */
  mungchi: {
    sheet: true,
    basic(e, add, n, fx) { if (e.phase === 'hit') { fx.recoil(e, .8); bulletHit(add, e, n, 'mungchi', 1.25); } },
    cast(add, at0, fx) {
      fx.later(.05, () => { fx.shake(.25); fx.push(at0, 6, .8); });
      add(.25, (t, u, w, sec) => { const q = t.p(w.hero.x + .3, 1.5, w.hero.z + .2); if (q) t.fx.play(t.g, 'mungchi', 'clang', sec, q.x, q.y, q.s * 1.2, 0, 0); });
      for (let k = 0; k < 3; k++) {   // 확성기 소리 세 번: 길을 따라 밀고 나간다
        wave(add, at0, 'mungchi', { from: .9, to: 16 - k * 2, half: .95, T: .6, h: .5 - k * .07, seed: k * 5 + 1, delay: .03 + k * .11 });
        for (let i = 0; i < 4; i++) { const b = (i / 1.5 - 1) * .85, r = 2.8 + k * 1.3; add(.4, (t, u, w, sec) => { const q = t.p(at0.x + Math.sin(b) * r, 0, at0.z + Math.cos(b) * r); if (q) t.fx.play(t.g, 'mungchi', 'dust', sec, q.x, q.y, q.s, 0, (i + k) % 3); }, .14 + k * .11); }
      }
      shout(add, '돌격!', '#ffdc68');
    },
  },
  /* 모루: 원투 주먹 · 카운터 — 도트 그림판(hero-fx-sheet.js)으로 그리는 첫 영웅 */
  fox: {
    sheet: true,   // 공용 빛기둥·고리 대신 자기 연출만 쓴다
    reach: 9,      // 모루의 전방 충격파 사거리
    basic(e, add, n, fx) {
      const side = n & 1 ? 1 : -1, heavy = fx.act % 3 === 0;
      if (e.phase === 'instant') { fx.strike(side); return; }
      if (e.phase !== 'hit') return;
      fx.recoil(e, heavy ? 1.5 : 1);
      if (fx.nth) { add(.2, (t, u, w, sec) => { const q = at(t, e, .95), o = fist(t, w, side); if (q && o) t.fx.play(t.g, 'fox', 'graze', sec, q.x, q.y, q.s, heading(o, q), n & 1); }, .033 * fx.nth); return; }
      const arm = fx.arm;
      add(.4, (t, u, w, sec) => {
        const q = at(t, e, .95), o = fist(t, w, arm); if (!q || !o) return;
        const a = heading(o, q), S = q.s * (heavy ? 1.3 : 1);
        // 가까운 적은 직접 주먹, 먼 적은 주먹 충격파: 장갑이 떠서 날아가지 않는다.
        if (Math.hypot(e.x-w.hero.x,e.z-w.hero.z)>5) {
          if(sec<.12)t.streak(o.x,o.y,q.x,q.y,q.s*(sec<.067?.26:.1),sec>=.067);
          t.fx.play(t.g,'fox','punch',sec-.034,q.x,q.y-q.s*.1,S,a,n%3);
          return;
        }
        // 먼지는 발밑, 주먹은 두 장면 만에 닿고 눌렸다가 바로 거둔다
        const d = t.p(e.x, 0, e.z); if (d) t.fx.play(t.g, 'fox', 'dust', sec - .06, d.x + arm * d.s * .35, d.y, d.s * .8, 0, n % 3);
        if (sec < .034) { t.streak(o.x, o.y, o.x + (q.x - o.x) * .6, o.y + (q.y - o.y) * .6, q.s * .3); t.fx.glove(t.g, o.x + (q.x - o.x) * .62, o.y + (q.y - o.y) * .62, q.s * .62, arm > 0); return; }
        if (sec < .1) t.streak(o.x, o.y, q.x, q.y, q.s * (sec < .067 ? .34 : .16), sec >= .067);
        t.fx.play(t.g, 'fox', 'punch', sec - .034, q.x, q.y - q.s * .1, S, a, n % 3);
        if (sec < .1) t.fx.glove(t.g, q.x - Math.sin(a) * q.s * .25, q.y + Math.cos(a) * q.s * .25, q.s * .72, arm > 0, sec < .067 ? .22 : 0, sec < .05);
      });
      if (heavy) fx.shake(.1);
    },
    cast(add, at0, fx) {
      const R = 9;
      fx.strike(1, .3);
      add(.1, (t, u, w, sec) => { const o = fist(t, w, 1); if (o) t.fx.play(t.g, 'fox', 'gather', sec, o.x, o.y, o.s * 1.5, 0, 1); });
      add(1.1, (t, u) => t.gash(at0.x, at0.z + 2.9, 3.2, u, 5), .17);
      // 충격이 땅을 훑고 나간다: 부채꼴로 달리는 먼지 벽
      for (let k = 0; k < 4; k++) for (let i = 0; i < 3 + k; i++) {
        const b = ((i + .5) / (3 + k) * 2 - 1) * 1.05 + (rnd(i + k * 9) - .5) * .12, r = 2.9 + k * (R - 2.7) / 3;
        add(.42, (t, u, w, sec) => { const q = t.p(at0.x + Math.sin(b) * r, 0, at0.z + Math.cos(b) * r); if (q) t.fx.play(t.g, 'fox', 'dust', sec, q.x, q.y, q.s * (1.15 - k * .08), 0, (i + k) % 3); }, .18 + k * .045);
      }
      add(.95, (t, u, w, sec) => t.rocks(at0.x, at0.z + 3, sec, 18), .18);
      add(.17, (t, u, w, sec) => {   // 큰 주먹이 앞으로 내질러진다
        const o = fist(t, w, 1), z = [1.1, 2.5, 3.1, 3.1, 3.1][Math.floor(sec / .034)] ?? 3.1, q = t.p(at0.x, 1.2, at0.z + z); if (!q || !o) return;
        if (sec < .1) t.fx.play(t.g, 'fox', 'comet', sec, q.x, q.y, q.s * (sec < .034 ? .8 : 1.1), 0, 0);
        t.fx.glove(t.g, q.x, q.y + q.s * .1, q.s * 1.35, true, sec > .068 && sec < .11 ? .22 : 0, sec > .068 && sec < .1);
      }, .1);
      add(.4, (t, u, w, sec) => { const q = t.p(at0.x, 1.3, at0.z + 3.4); if (q) t.fx.play(t.g, 'fox', 'smash', sec, q.x, q.y, q.s, 0, 2); }, .168);
      add(.55, (t, u, w) => { const q = t.p(w.hero.x, 4.1 + .3 * out(u), w.hero.z + 2.4); if (q && u < .9) t.word('카운터!', q.x, q.y, q.s * (1.05 + .5 * Math.max(0, .15 - u) * 6), '#FFE27A', 'Jua'); }, .32);   // 컷인이 이름을 보여 주면 나오지 않는다
      fx.later(.17, () => { fx.shake(.45); fx.flash(.1, '255,236,205'); fx.push(at0, R); });
    },
    aura(t, w, time) {   // 카운터 지속: 두 주먹에 불길이 붙고 발밑에서 먼지가 인다
      for (const side of [-1, 1]) { const q = fist(t, w, side); if (q) t.fx.play(t.g, 'fox', 'ember', time + side * .11 + 1, q.x, q.y, q.s, 0, side > 0 ? 1 : 0); }
      const k = Math.floor(time * 3), q = t.p(w.hero.x + (rnd(k) - .5) * 1.1, 0, w.hero.z - .1); if (q) t.fx.play(t.g, 'fox', 'dust', time * 3 % 1 * .4, q.x, q.y, q.s * .6, 0, k % 3);
    },
  },
  /* 보리: 의무 기관단총 · 회복 */
  bori: {
    sheet: true,
    basic(e, add, n, fx) { if (e.phase === 'hit') { fx.recoil(e, .4); bulletHit(add, e, n, 'bori', .85); } },
    cast(add) {
      add(.55, (t, u, w) => t.front(w.squad.x, w.squad.z, w.R * .5 + 3.2 * out(u), Math.PI, 'heal', .34 * (1 - u * .5), 3, .1 + u * .8));
      for (let k = 0; k < 18; k++) add(.38, (t, u, w, sec) => {   // 병사 머리 위로 하나씩 톡톡
        const q = t.p(w.squad.x + (rnd(k) - .5) * 2.2 * (w.R + .4), 1.5 + 1.1 * out(u), w.squad.z + (rnd(k + 40) - .5) * w.R * 2); if (q) t.fx.play(t.g, k & 1 ? 'heal' : 'bori', 'cross', sec, q.x, q.y, q.s * (k % 3 ? .55 : .8), 0, 0);
      }, .04 + k * .032);
    },
  },
  /* 나비: 저격 */
  nabi: {
    sheet: true,
    basic(e, add, n, fx) { if (e.phase === 'hit') { fx.recoil(e, 1.3); snipe(add, e, n, 1.15); } },
    skill(e, add, n, fx) { if (e.phase !== 'hit') return; fx.recoil(e, 1.8); snipe(add, e, n, 1.5); fx.shake(.1); },
    cast(add) { add(.24, (t, u, w, sec) => { const q = t.p(w.hero.x, 1.1, w.hero.z + .4); if (q) t.fx.play(t.g, 'nabi', 'gather', sec, q.x, q.y, q.s * 1.3, 0, 0); }); },
  },
  /* 방울: 무전 포격 */
  penguin: {
    sheet: true,
    basic(e, add, n, fx) { if (e.phase === 'pulse' || e.phase === 'instant') { shell(add, e, n, 1.15, 1.1); fx.later(.1, () => { fx.shake(.12); fx.blow(e, 1.7, 1.1); }); } },
    cast(add) { for (let k = 0; k < 2; k++) add(.33, (t, u, w, sec) => { const q = t.p(w.hero.x, 2.1, w.hero.z); if (q) t.fx.play(t.g, 'radio', 'signal', sec, q.x, q.y, q.s, 0, 0); }, k * .3); },
    skill(e, add, n, fx) { if (e.phase === 'pulse' || e.phase === 'instant') { shell(add, e, n, 1.75, 1.35); fx.later(.1, () => { fx.shake(.28); fx.blow(e, 2.6, 1.8); }); } },
  },
  /* 쪽지: 석궁 · 서류 */
  cat: {
    sheet: true,
    basic(e, add, n, fx) {
      if (e.phase !== 'hit') return; fx.recoil(e, .7); bulletHit(add, e, n, 'cat', 1);
      if (fx.nth) return;
      for (let k = 0; k < 3; k++) add(.5, (t, u, w, sec) => { const q = t.p(e.x + (rnd(n + k) - .5) * 2.2 * out(u), 1 + 2.2 * u - 3 * u * u + .5 * rnd(k), e.z + .3); if (q && !(u > .8 && Math.floor(sec * 30) & 1)) t.fx.play(t.g, 'paper', 'paper', sec + k * .13, q.x, q.y, q.s * .85, 0, k & 1); }, .03);
    },
    cast(add, at0, fx) {
      let z = 0; const spot = w => z ||= w.squad.z + w.R + 3.4;   // 도장은 부대 앞 빈 길에 찍는다
      add(.9, (t, u, w, sec) => { spot(w); const q = t.p(at0.x, 0, z); if (q) t.fx.play(t.g, 'seal', 'seal', sec, q.x, q.y, q.s * 1.15, 0, 1); }, .1);   // 쾅, 결재 도장
      for (let k = 0; k < 6; k++) add(.4, (t, u, w, sec) => { const b = k / 6 * TAU, q = t.p(at0.x + Math.cos(b) * 2, 0, spot(w) + Math.sin(b) * 1.6); if (q) t.fx.play(t.g, 'cat', 'dust', sec, q.x, q.y, q.s * .8, 0, k % 3); }, .14);
      for (let k = 0; k < 15; k++) add(.75, (t, u, w, sec) => {   // 도장 바람에 서류가 앞으로 날아간다
        const a = (rnd(k) - .5) * 2.2, r = 1 + (5 + 7 * rnd(k + 7)) * out(u), q = t.p(at0.x + Math.sin(a) * r * .55, .6 + 2.6 * Math.sin(u * Math.PI) * (.4 + rnd(k + 3)), spot(w) + r * .9 - .6);
        if (q && !(u > .85 && Math.floor(sec * 30) & 1)) t.fx.play(t.g, 'paper', 'paper', sec + k * .07, q.x, q.y, q.s, 0, k & 1);
      }, .12 + k * .008);
      fx.later(.142, () => fx.shake(.3)); shout(add, '결재!', '#fbe3b4', .2);
    },
  },
  /* 이슬: 뿌리 */
  sprite: {
    sheet: true,
    basic(e, add, n, fx) { if (e.phase === 'instant') { roots(add, e, n, 1, 4, .95); fx.blow(e, 1.3, .7); } },
    skill(e, add, n, fx) {
      if (e.phase !== 'instant') return;
      add(1.1, (t, u) => t.gash(e.x, e.z - 1.2, 3.2, u, n)); roots(add, e, n, 2.9, 11, 1.35);
      fx.later(.05, () => { fx.shake(.4); fx.blow(e, 3.4, 1.2); });
    },
  },
  /* 영차: 스패너 · 노동요 */
  newt: {
    sheet: true, reach: 10,
    // The ready swing has no impact / shake / target cue and consumes no
    // combat cooldown. The real, full strike replaces it on the exact hit tick.
    ready(t, w, time) {
      const u = (time % 1.6) / 1.6, a = .72 * Math.sin(u * TAU);
      const {x,z} = w.hero, o = t.p(x,1.15,z);
      const q = t.p(x + Math.sin(a) * 1.35, 1.15 + .55 * Math.cos(u * TAU), z + Math.cos(a) * 1.35);
      if (q && o) t.fx.play(t.g,'steel','spanner',.01,q.x,q.y,q.s*.95,Math.atan2(q.x-o.x,o.y-q.y),0);
    },
    basic(e, add, n, fx) {
      if (e.phase === 'hit') { const k = fx.nth ? .8 : 1.05; fx.recoil(e, 1.4, .06); add(.3, (t, u, w, sec) => { const q = at(t, e), o = t.p(w.hero.x, 1, w.hero.z); if (q && o) t.fx.play(t.g, 'newt', 'clang', sec, q.x, q.y, q.s * k, heading(o, q), n % 3); }, .06 + fx.nth * .03); return; }
      if (e.phase !== 'instant') return;
      const side = n & 1 ? 1 : -1, x0 = e.x, z0 = e.z;
      add(.2, (t, u, w, sec) => {   // 한 번에 크게 휘두른다: 처음 두 장면에 거의 다 돌고, 끝에서 멈칫
        const x = w.hero.x, z = w.hero.z, k = Math.min(4, Math.floor(sec / .034)), a = side * [-1.15, -.35, .6, 1.05, 1.15][k], q = t.p(x + Math.sin(a) * 2.5, .9, z + Math.cos(a) * 2.5), o = t.p(x, .9, z); if (!q || !o) return;
        if (k < 4) t.swipe(x, z, 2.7, side * [-1.3, -1.2, -.5, .5][k], a, .85, 'newt', k > 2);
        t.fx.play(t.g, 'steel', 'spanner', .01, q.x, q.y, q.s * 1.25, Math.atan2(q.x - o.x, o.y - q.y), 0);
      });
      wave(add, { x: x0, z: z0 }, 'newt', { from: 2, to: 10, half: 1.22, T: .34, h: .4, seed: n % 7, gap: .2, delay: .07 });
      for (let i = 0; i < 4; i++) { const b = (i / 1.5 - 1) * .75; add(.38, (t, u, w, sec) => { const q = t.p(x0 + Math.sin(b) * 3.6, 0, z0 + Math.cos(b) * 3.6); if (q) t.fx.play(t.g, 'newt', 'dust', sec, q.x, q.y, q.s * .95, 0, i % 3); }, .1); }
      fx.later(.07, () => fx.shake(.14));
    },
    cast(add, at0, fx) {
      add(.4, (t, u, w, sec) => { const q = t.p(at0.x, .3, at0.z + 1.4); if (q) t.fx.play(t.g, 'newt', 'smash', sec, q.x, q.y, q.s * .75, 0, 0); }, .06);
      add(.12, (t, u, w) => { const q = t.p(at0.x + .2, u < .5 ? 2.6 : .5, at0.z + 1.3); if (q) t.fx.play(t.g, 'steel', 'spanner', .01, q.x, q.y, q.s * 1.25, u < .5 ? .4 : 2.8, 0); });
      add(.8, (t, u, w, sec) => t.rocks(at0.x, at0.z + 1.4, sec, 10), .07); add(.55, (t, u, w) => t.front(w.squad.x, w.squad.z, w.R * .5 + 3.4 * out(u), Math.PI, 'newt', .4 * (1 - u * .5), 5, .1 + u * .8), .07);
      for (let k = 0; k < 8; k++) add(.8, (t, u, w, sec) => { const q = t.p(w.squad.x + (rnd(k) - .5) * 2 * (w.R + 1), 1.4 + 2.4 * out(u), w.squad.z + (rnd(k + 9) - .5) * w.R * 2); if (q && !(u > .82 && Math.floor(sec * 30) & 1)) t.fx.play(t.g, 'newt', 'note', sec, q.x, q.y, q.s * .9, 0, k & 1); }, .12 + k * .07);
      fx.later(.07, () => { fx.shake(.35); fx.push(at0, 4, 1); }); shout(add, '영차!', '#ffb95a', .15);
    },
    aura(t, w, time) {   // 노동요 박자: 한 박에 한 번 발을 구르고 음표가 튄다
      const beat = time / .5, k = Math.floor(beat), u = beat - k, d = t.p(w.hero.x + (k & 1 ? .5 : -.5), 0, w.hero.z); if (d) t.fx.play(t.g, 'newt', 'dust', u * .5, d.x, d.y, d.s * .7, 0, k % 3);
      const q = t.p(w.hero.x + (k & 1 ? .95 : -.95), 1.9 + 1.1 * out(u), w.hero.z); if (q && u < .85) t.fx.play(t.g, 'newt', 'note', time, q.x, q.y, q.s * .75, 0, k & 1);
    },
  },
  /* 짤랑: 침식 덫 · 떨이 세일 */
  puppy: {
    sheet: true,
    basic(e, add, n, fx) {
      if (e.phase !== 'pulse' && e.phase !== 'instant') return;
      add(.34, (t, u, w, sec) => { const q = t.p(e.x, .1, e.z); if (q) t.fx.play(t.g, 'puppy', 'snare', sec, q.x, q.y, q.s, 0, n & 1); });
      for (let k = 0; k < 6; k++) add(.3, (t, u, w, sec) => {   // 미끼 동전이 빨려 들다가 이빨이 물리는 순간 튄다
        const a = k / 6 * TAU + n, i = u < .3 ? u / .3 : 1, r = u < .3 ? 2.2 * (1 - i * i * .85) : .35 + 1.5 * (u - .3), y = u < .3 ? .4 : .4 + 5 * (u - .3) - 7 * (u - .3) ** 2, q = t.p(e.x + Math.cos(a + i) * r, Math.max(.1, y), e.z + Math.sin(a + i) * r);
        if (q && !(u > .85 && Math.floor(sec * 30) & 1)) t.fx.play(t.g, 'coin', 'coin', sec * 1.6 + k * .05, q.x, q.y, q.s * .95, 0, 0);
      });
      fx.later(.084, () => fx.pull(e, 2.6, 1.4));
    },
    cast(add, at0, fx) {
      for (let k = 0; k < 20; k++) add(.85, (t, u, w, sec) => {   // 동전 비: 떨어져 두 번 튕긴다
        const f = sec / .34, y = f < 1 ? 5.5 * (1 - f * f) : f < 1.75 ? 1.5 * (1 - ((f - 1.375) / .375) ** 2) : f < 2.2 ? .5 * (1 - ((f - 1.975) / .225) ** 2) : 0;
        const q = t.p(w.squad.x + (rnd(k) - .5) * 2.4 * (w.R + 1) + (f > 1 ? (rnd(k + 5) - .5) * (f - 1) : 0), y + .2, w.squad.z + (rnd(k + 21) - .5) * w.R * 2.2); if (!q || u > .85 && Math.floor(sec * 30) & 1) return;
        t.fx.play(t.g, 'coin', 'coin', f > 2.2 ? 0 : sec + k * .05, q.x, q.y, q.s * .95, 0, 0);
        if (f > 1 && f < 1.5) { const g = t.p(w.squad.x + (rnd(k) - .5) * 2.4 * (w.R + 1), .2, w.squad.z + (rnd(k + 21) - .5) * w.R * 2.2); if (g) t.fx.play(t.g, 'mungchi', 'clang', sec - .34, g.x, g.y, g.s * .5, 0, 0); }
      }, k * .025);
      shout(add, '떨이!', '#ff8fd0');
    },
  },
  /* 으뜸: 충격탄 · 검증 가속 */
  eutteum: {
    sheet: true,
    basic(e, add, n, fx) { if (e.phase !== 'hit') return; const k = fx.nth ? .8 : 1; fx.recoil(e, 1.3, .034); add(.24, (t, u, w, sec) => { const q = at(t, e); if (q) t.fx.play(t.g, 'eutteum', 'jolt', sec, q.x, q.y, q.s * k, 0, n % 3); }); },
    cast(add, at0, fx) {
      add(.24, (t, u, w, sec) => { const q = t.p(w.hero.x, 1.2, w.hero.z); if (q) t.fx.play(t.g, 'eutteum', 'jolt', sec, q.x, q.y, q.s * 1.7, 0, 0); });
      for (let k = 0; k < 9; k++) add(.16, (t, u, w, sec) => { const a = t.p(w.hero.x, 1.2, w.hero.z), q = t.p(w.squad.x + (rnd(k) - .5) * 2 * (w.R + .3), .7, w.squad.z + (rnd(k + 5) - .5) * w.R * 2); if (a && q) { t.arcTo(a.x, a.y, q.x, q.y, 'eutteum', k * 7 + Math.floor(sec / .042)); t.fx.play(t.g, 'eutteum', 'crackle', sec, q.x, q.y, q.s, 0, k % 3); } }, .05 + k * .04);
      fx.later(.03, () => fx.shake(.25));
    },
    aura(t, w, time) { for (let k = 0; k < 3; k++) { const c = Math.floor(time * 5 + k / 3), u = time * 5 + k / 3 - c, q = u < .6 && t.p(w.squad.x + (rnd(c * 3 + k) - .5) * 2 * w.R, .9, w.squad.z + (rnd(c * 5 + k) - .5) * w.R * 2); if (q) t.fx.play(t.g, 'eutteum', 'crackle', u * .2, q.x, q.y, q.s, 0, (c + k) % 3); } },
  },
  /* 딸깍: 음파 · 클릭 — 물결이 음량 막대처럼 오르내린다 */
  click: {
    sheet: true,
    basic(e, add, n, fx) {
      if (e.phase === 'instant') { for (let k = 0; k < 2; k++) wave(add, { x: e.x, z: e.z }, 'click', { from: 1.2, to: 11, half: .85, T: .4, h: .85 - k * .3, seed: n + k * 3, delay: k * .09, bars: true }); return; }
      if (e.phase !== 'hit') return; const k = fx.nth ? .8 : 1; fx.recoil(e, 1, .05);
      add(.2, (t, u, w, sec) => { const q = at(t, e); if (q) t.fx.play(t.g, 'click', 'glitch', sec, q.x, q.y, q.s * k, 0, n % 3); }, .04 + fx.nth * .025);
    },
    cast(add, at0, fx) {
      add(.25, (t, u, w, sec) => { const q = t.p(w.hero.x, 1.4, w.hero.z); if (q) t.fx.play(t.g, 'click', 'clang', sec, q.x, q.y, q.s * 1.3, 0, 0); });
      for (let k = 0; k < 3; k++) add(.45, (t, u, w, sec) => t.front(w.squad.x, w.squad.z, w.R * .5 + 4.2 * out(u), Math.PI, 'click', (.7 - k * .15) * (1 - u * .5), k * 9, u < .4 ? .08 : u, sec), .04 + k * .12);
      fx.later(.04, () => fx.shake(.25)); shout(add, '딸깍!', '#f3faff');
    },
  },
};

function snipe(add, e, n, k) {
  add(.36, (t, u, w, sec) => {
    const q = at(t, e), o = t.p(w.hero.x, 1.1, w.hero.z + .4); if (!q || !o) return;
    if (sec < .11) t.streak(o.x, o.y, q.x, q.y, q.s * (sec < .034 ? .3 : .16) * k, sec >= .05, ['#0f4f58', '#35c2b8', '#b4fbf0', '#ffffff'], .55);
    t.fx.play(t.g, 'nabi', 'pierce', sec, q.x, q.y, q.s * k, heading(o, q), n % 3);
  });
}
function shell(add, e, n, k, size) {
  const x = e.x + (rnd(n) - .5) * .8 * k, z = e.z + (rnd(n + 1) - .5) * .8 * k;
  add(.62, (t, u, w, sec) => {
    if (sec < .1) {   // 두세 장면 만에 꽂힌다
      const v = Math.floor(sec / .034) / 3, a = t.p(x, 8 * (1 - v), z), b = t.p(x, 8 * (1 - v) + 3, z); if (!a || !b) return;
      t.streak(b.x, b.y, a.x, a.y, a.s * .22 * size, false, ['#716b67', '#ff9a34', '#ffec9c', '#ffffff']); t.fx.play(t.g, 'steel', 'shell', .01, a.x, a.y, a.s * size, 0, 0); return;
    }
    const q = t.p(x, .25, z); if (q) t.fx.play(t.g, 'penguin', 'blast', sec - .1, q.x, q.y, q.s * k, 0, n % 3);
  });
  if (k > 1.4) add(.6, (t, u, w, sec) => t.rocks(x, z, sec, 7), .1);
}
function roots(add, e, n, radius, count, k) {
  const spots = Array.from({ length: count }, (_, i) => { const a = i * 2.39996 + n, r = radius * Math.sqrt((i + .35) / count); return [e.x + Math.cos(a) * r, e.z + Math.sin(a) * r * .8, i]; }).sort((a, b) => b[1] - a[1]);   // 먼 것부터
  for (const [x, z, i] of spots) add(.56, (t, u, w, sec) => { const q = t.p(x, 0, z); if (q) t.fx.play(t.g, 'sprite', 'vine', sec, q.x, q.y, q.s * k, 0, (i + n) % 3 + (k > 1.2 ? 3 * (i & 1) : 0)); }, .016 * i);
}

/** 영웅 연출 재생기. events는 화면 사건, draw는 매 프레임(월드 연출 층). */
/* 저격 명중 표시는 엔진의 실제 충돌 기록만 쓴다 — 빗나가거나 사거리가 끝난 탄은 표시하지 않는다 */
export const isSniperHit = e => e?.t === 'shotHit' && e.source === 'special' && String(e.sourceDef ?? '').split(':').pop() === 'sniper';

/** 영웅 스킬 효과를 모아 두고 시간에 맞춰 그리는 도구를 만든다. */
/* 전투에서 나올 장면 모으기: 영웅의 평타·스킬 연출을 거리·방향·순서를 바꿔 가며 그리지 않고 돌려 본다.
   처음 0.12초는 주먹처럼 장면마다 그림이 달라 촘촘히 본다. projects = 카메라마다의 투영(평소·보스전). 목록을 손으로 적지 않아 연출을 고쳐도 어긋나지 않는다 */
function rehearse(id, projects, rec) {
  const def = HERO_FX[id]; if (!def) return;
  const none = () => {}, g = new Proxy({}, { get: () => none, set: () => true }), runs = [];
  const fx = { act: 0, nth: 0, arm: 1, shake: none, flash: none, later: none, recoil: none, blow: none, pull: none, push: none, strike(side) { fx.arm = side; } };
  const add = (dur, paint) => runs.push([dur, paint]), hero = { x: 0, z: 2 };
  const flush = (project, aura = false) => {
    const t = { ...tools(g, project, rec), word: none, streak: none, rocks: none, gash: none, front: none, swipe: none, arcTo: none };
    for (const R of [1.2, 2.4]) { const w = { id, act: 1, R, squad: { x: 0, z: 0 }, hero }; for (const [dur, paint] of runs) for (let sec = .001; sec < dur; sec += sec < .12 ? .016 : .06) paint(t, clamp(sec / dur), w, sec); if (aura) for (let i = 0; i < 12; i++) def.aura?.(t, w, i * .09); }
    runs.length = 0;
  };
  for (const project of projects) {   // 한 거리씩 토막 내어, 준비하는 동안에도 화면이 멈추지 않게 한다
    for (let z = 2.5; z <= 2 + (def.reach ?? 20); z += 1.5) for (const x of [-3, -.8, 0, .8, 3]) rec.plan.push(() => { for (let n = 0; n < 6; n++) {
      fx.act = n; fx.nth = 0; fx.arm = n & 1 ? 1 : -1; const e = { x, z };
      for (const paint of [def.basic, def.skill]) if (paint) { paint({ ...e, phase: 'instant' }, add, n, fx); paint({ ...e, phase: 'pulse' }, add, n, fx); for (fx.nth = 0; fx.nth < 3; fx.nth++) paint({ ...e, phase: 'hit' }, add, n, fx); fx.nth = 0; }
    } flush(project); });
    rec.plan.push(() => { def.cast?.(add, { x: 0, z: 2 }, fx); flush(project, true); });
  }
}
export function createHeroVfx(sheets = createFxSheets()) {
  const CAP = 90;
  let list = [], count = 0, acts = 0, lastAct = new Map(), pending = [], struck = null;
  const jolts = new Map();
  let now = 0, newtStrikeAt = -Infinity, hooks = { shake() {}, flash() {} }, foes = [];
  const add = (dur, paint, delay = 0) => { if (list.length >= CAP) list.shift(); list.push({ born: now + delay, dur, paint }); };
  const jolt = (f, dx, dy, k, delay = .034) => { if (jolts.size > 64) jolts.delete(jolts.keys().next().value); jolts.set(f.id, { at: now + delay, dx, dy, k }); };
  const fx = {
    act: 0, nth: 0, arm: 1,
    shake: a => hooks.shake(a), flash: (a, c) => hooks.flash(a, c), later: (sec, run) => pending.push({ at: now + sec, run }),
    strike(side, dur = .13) { fx.arm = side; struck = { side, at: now, dur }; },
    recoil(e, k, delay) { let best = null, d = .7; for (const f of foes) { const v = Math.hypot(f.x - e.x, f.z - e.z); if (v < d) { d = v; best = f; } } if (best) jolt(best, fx.arm * -.35, -1, k, delay); },
    /* 폭발: 가운데에서 바깥으로, 덫: 바깥에서 가운데로 */
    blow(o, r, k) { for (const f of foes) { const x = f.x - o.x, z = f.z - o.z, d = Math.hypot(x, z); if (d < r + .5) jolt(f, x / (d || 1), -z / (d || 1), k * (1.2 - d / (r + 1)), 0); } },
    pull(o, r, k) { for (const f of foes) { const x = f.x - o.x, z = f.z - o.z, d = Math.hypot(x, z); if (d < r + .5) jolt(f, -x / (d || 1), z / (d || 1), k, 0); } },
    push(o, r, k = 1) { for (const f of foes) { const x = f.x - o.x, z = f.z - o.z, d = Math.hypot(x, z); if (z > 0 && d < r + 1) jolt(f, x / (d || 1), -z / (d || 1), (2.4 - d / r) * k, d * .012); } },
  };
  return {
    reset() { list = []; count = acts = 0; lastAct.clear(); pending = []; jolts.clear(); struck = null; newtStrikeAt = -Infinity; },
    get size() { return list.length; },
    /** 이 영웅의 연출에 쓰이는 장면을 rec(그림판의 rehearsal)에 모은다. */
    rehearse: (id, projects, rec) => rehearse(id, projects, rec),
    /** 이 영웅이 스킬 연출을 통째로 직접 그리는지(공용 빛기둥·고리를 겹치지 않게). */
    ownsCast: id => !!HERO_FX[id]?.sheet,
    /** 지금 내지르는 주먹 쪽(왼쪽 −1 · 오른쪽 1 · 없으면 0). 영웅의 기존 걷기 그림에서 그 주먹이 나온 장면을 고를 때 쓴다. */
    strike: time => struck && time - struck.at >= 0 && time - struck.at < struck.dur ? struck.side : 0,
    /** 맞은 적의 몸이 밀렸다 돌아오는 그림만의 흔들림(m). 판정 좌표는 그대로다. */
    joltOf(id, time) {
      const j = jolts.get(id); if (!j) return null;
      const t = time - j.at; if (t < 0) return null; if (t > .2) { jolts.delete(id); return null; }
      const v = (t < .05 ? 1 : Math.pow(1 - (t - .05) / .15, 2)) * .22 * j.k; return { x: j.dx * v, y: j.dy * v };
    },
    events(s, events, time, fxHooks) {
      now = time; if (fxHooks) hooks = fxHooks; foes = s.foes ?? [];
      const id = s.hero?.id, def = id && HERO_FX[id];
      if (!def) return;
      for (const e of events ?? []) {
        if (e.t === 'heroCast') def.cast?.(add, { x: e.x, z: e.z }, fx);
        else if (e.t === 'heroBasicVfx' || e.t === 'heroSkillVfx') {
          const paint = e.t === 'heroSkillVfx' ? def.skill : def.basic;
          if (!paint) continue;
          if (id === 'newt' && e.t === 'heroBasicVfx' && e.phase === 'instant') newtStrikeAt = time;
          fx.nth = 0;
          if (e.phase === 'hit') {   // 한 번의 공격이 여럿을 맞혀도 타격 표시는 셋까지
            const key = e.t + ':' + e.act, seen = lastAct.get(key) ?? 0;
            if (e.act !== undefined && seen >= 3) continue;
            fx.nth = seen; if (!seen) fx.act = ++acts;
            lastAct.set(key, seen + 1); if (lastAct.size > 24) lastAct.delete(lastAct.keys().next().value);
          }
          paint(e, add, ++count, fx);
        }
      }
    },
    draw(g, project, time, world) {
      now = time;
      if (pending.length) { const due = pending.filter(o => time >= o.at); pending = pending.filter(o => time < o.at); for (const o of due) o.run(); }
      const ready = world.id === 'newt' && world.live === true && !(world.act > 0) && !world.cut && time-newtStrikeAt >= .22;
      if (!list.length && !(world.act > 0) && !ready) return;
      const t = tools(g, project, sheets);
      if (world.cut) t.word = () => {};   // 컷인이 스킬 이름을 보여 주는 동안에는 외침 글자를 겹치지 않는다
      g.save(); g.imageSmoothingEnabled = false;
      if (world.act > 0) HERO_FX[world.id]?.aura?.(t, world, time);
      else if (ready) HERO_FX.newt.ready(t, world, time);
      list = list.filter(o => time - o.born <= o.dur);
      for (const o of list) if (time >= o.born) { o.paint(t, clamp((time - o.born) / o.dur), world, time - o.born); g.globalAlpha = 1; }
      g.restore();
    },
  };
}
