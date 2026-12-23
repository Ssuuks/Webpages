// 영웅별 전투 연출(표시 전용). 판정·피해·시간·난수는 건드리지 않는다. 좌표는 월드(m), 크기는 m × 원근 배율.
// 새 영웅은 HERO_FX에 한 항목(basic · cast · skill)을 더한다.
const INK = '#241d24', TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const out = u => 1 - (1 - u) * (1 - u);
const rnd = n => { const v = Math.sin(n * 91.173 + 17.23) * 43758.5453; return v - Math.floor(v); };

/* ---------- 그리기 도구: p = 투영(x,y,z) → {x,y,s} | null ---------- */
function tools(g, p) {
  const fill = (pts, c) => {
    g.fillStyle = c; g.beginPath();
    pts.forEach(([x, y], i) => i ? g.lineTo(Math.round(x), Math.round(y)) : g.moveTo(Math.round(x), Math.round(y)));
    g.closePath(); g.fill();
  };
  const dot = (x, y, r, c, sy = 1) => {
    if (r < .5) return;
    g.fillStyle = c; r = Math.round(r) || 1;
    for (let j = -r; j <= r; j++) { const w = Math.floor(Math.sqrt(r * r - j * j)); g.fillRect(Math.round(x - w), Math.round(y + j * sy), 2 * w + 1, Math.max(1, Math.ceil(sy))); }
  };
  const line = (x1, y1, x2, y2, c, w = 1) => {
    g.strokeStyle = c; g.lineWidth = Math.max(1, w); g.lineCap = 'round';
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
  };
  const oval = (x, y, rx, ry, c, w = 2) => {
    if (rx < 1) return;
    g.strokeStyle = c; g.lineWidth = Math.max(1, w); g.beginPath(); g.ellipse(x, y, rx, Math.max(1, ry), 0, 0, TAU); g.stroke();
  };
  /* 터지는 별: 검은 테두리 → 색 → 흰 속심 */
  const burst = (x, y, r, c, seed = 0, core = '#FFFFFF', spikes = 8) => {
    const star = (k, inner) => Array.from({ length: spikes * 2 }, (_, i) => {
      const a = i * Math.PI / spikes + seed, rr = k * (i % 2 ? inner : .72 + .28 * rnd(i + seed * 7));
      return [x + Math.cos(a) * rr, y + Math.sin(a) * rr * .85];
    });
    fill(star(r + 2, .48), INK); fill(star(r, .42), c); fill(star(r * .55, .5), core);
  };
  const shards = (x, y, R, u, n, c, seed, w = 2) => {
    for (let i = 0; i < n; i++) {
      const a = rnd(i + seed) * TAU, d = R * out(u) * (.5 + .7 * rnd(i * 3 + seed)), len = R * .28 * (1 - u) + 1;
      const xx = x + Math.cos(a) * d, yy = y + Math.sin(a) * d * .75 + R * .5 * u * u;
      line(xx, yy, xx - Math.cos(a) * len, yy - Math.sin(a) * len * .75, c, w);
    }
  };
  /* 땅에 깔리는 부채꼴·원: 월드 좌표로 만들어 원근을 따른다 */
  const fan = (x, z, r0, r1, half, c) => {
    const pts = [];
    for (let i = 0; i <= 10; i++) { const a = -half + 2 * half * i / 10, q = p(x + Math.sin(a) * r1, .1, z + Math.cos(a) * r1); if (q) pts.push([q.x, q.y]); }
    for (let i = 10; i >= 0; i--) { const a = -half + 2 * half * i / 10, q = p(x + Math.sin(a) * r0, .1, z + Math.cos(a) * r0); if (q) pts.push([q.x, q.y]); }
    if (pts.length > 2) fill(pts, c);
  };
  const ground = (x, z, r, c, w = 2) => {
    g.strokeStyle = c; g.lineWidth = w; g.beginPath(); let on = false;
    for (let i = 0; i <= 28; i++) { const a = i / 28 * TAU, q = p(x + Math.cos(a) * r, .05, z + Math.sin(a) * r); if (!q) continue; on ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y); on = true; }
    g.stroke();
  };
  const cracks = (x, z, r, seed, c = '#3a241c') => {
    const o = p(x, .05, z); if (!o) return;
    for (let i = 0; i < 7; i++) {
      let a = i / 7 * TAU + rnd(seed + i), px = o.x, py = o.y;
      for (let k = 1; k <= 3; k++) {
        a += (rnd(seed + i * 5 + k) - .5) * .9;
        const q = p(x + Math.cos(a) * r * k / 3, .05, z + Math.sin(a) * r * k / 3); if (!q) break;
        line(px, py, q.x, q.y, c, 4 - k); px = q.x; py = q.y;
      }
    }
  };
  /* 권투 글러브: (x,y) 주먹 중심, ang = 날아가는 방향 */
  const glove = (x, y, r, ang) => {
    g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(ang + Math.PI / 2);
    const oval2 = (cx, cy, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, TAU); g.fill(); };
    const e = Math.max(2, r * .14);
    fill([[-r * .6 - e, r * .7], [r * .6 + e, r * .7], [r * .55 + e, r * 1.55 + e], [-r * .55 - e, r * 1.55 + e]], INK);
    oval2(0, -r * .08, r + e, r * 1.08 + e, INK); oval2(r * .72, r * .34, r * .44 + e, r * .66 + e, INK);
    fill([[-r * .6, r * .8], [r * .6, r * .8], [r * .55, r * 1.55], [-r * .55, r * 1.55]], '#F4E3C2');
    g.fillStyle = '#D8342C'; g.fillRect(-r * .57, r * 1.08, r * 1.14, r * .18);
    oval2(0, -r * .08, r, r * 1.08, '#C92F29'); oval2(-r * .08, -r * .18, r * .86, r * .9, '#EC4A38');
    oval2(r * .72, r * .34, r * .44, r * .66, '#D93A30');
    line(r * .36, -r * .12, r * .44, r * .78, '#8E1E1C', e);
    oval2(-r * .4, -r * .56, r * .24, r * .3, '#FFC9B8');
    g.restore();
  };
  const word = (text, x, y, size, c) => {
    g.font = `900 ${Math.max(7, Math.round(size))}px system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = Math.max(3, size * .28); g.strokeText(text, x, y); g.fillStyle = c; g.fillText(text, x, y);
  };
  return { g, p, fill, dot, line, oval, burst, shards, fan, ground, cracks, glove, word };
}

/* ---------- 영웅별 연출. add(지속초, (도구, u, 지금 상황) => 그리기, 지연초) ---------- */
const at = (t, e, y = 1) => t.p(e.x, y, e.z);
const HERO_FX = {
  /* 뭉치: 권총 + 돌격 나팔 */
  mungchi: {
    basic(e, add, n) {
      if (e.phase !== 'hit') return;
      add(.3, (t, u) => {
        const q = at(t, e); if (!q) return;
        if (u < .65) t.burst(q.x, q.y, q.s * (1.4 - u), '#FFD84A', n);
        t.shards(q.x, q.y, q.s * 2, u, 9, '#FFF3A6', n);
      });
    },
    cast(add, at0, fx) {
      fx.shake(.45);
      for (let k = 0; k < 3; k++) add(.5, (t, u) => {
        const r = 1 + 5.4 * out(u); t.g.globalAlpha = 1 - u;
        t.fan(at0.x, at0.z, Math.max(0, r - 1.1), r, 1.05, k ? '#FFD84A' : '#FFF3A6');
        t.g.globalAlpha = 1;
      }, k * .12);
      add(.7, (t, u, w) => { const q = t.p(w.hero.x, 2.6 + u * 1.2, w.hero.z + 1); if (q && u < .85) t.word('돌격!', q.x, q.y, q.s * (1.3 + .5 * Math.max(0, .2 - u) * 5), '#FFD84A'); });
    },
  },
  /* 모루: 원투 주먹 · 카운터 */
  fox: {
    basic(e, add, n, fx) {
      if (e.phase === 'instant') {   // 휘두른 궤적: 좌우 번갈아
        const side = n & 1 ? 1 : -1;
        add(.2, (t, u, w) => {
          const x = w.hero.x, z = w.hero.z, a = side * (1.1 - 2.2 * out(u));
          t.g.globalAlpha = 1 - u * .7;
          for (let k = 0; k < 4; k++) { const b = a + side * k * .22; const q0 = t.p(x + Math.sin(b) * 2.1, .9, z + Math.cos(b) * 2.1), q1 = t.p(x + Math.sin(b + side * .22) * 2.1, .9, z + Math.cos(b + side * .22) * 2.1); if (q0 && q1) t.line(q0.x, q0.y, q1.x, q1.y, k ? '#FFC27A' : '#FFFFFF', q0.s * (.55 - k * .12)); }
          const q = t.p(x + Math.sin(a) * 2.1, .9, z + Math.cos(a) * 2.1), o = t.p(x, .9, z);
          if (q && o) t.glove(q.x, q.y, q.s * .48, Math.atan2(q.y - o.y, q.x - o.x));
          t.g.globalAlpha = 1;
        });
        return;
      }
      const side = n & 1 ? 1 : -1;
      add(.3, (t, u, w) => {
        const q = at(t, e), o = t.p(w.hero.x + side * .5, 1, w.hero.z); if (!q || !o) return;
        const k = clamp(u / .28);
        if (u < .65) { const x = o.x + (q.x - o.x) * out(k), y = o.y + (q.y - o.y) * out(k); t.g.globalAlpha = .55; t.line(o.x, o.y, x, y, '#FFD9A0', q.s * .3); t.g.globalAlpha = 1; t.glove(x, y, q.s * .55, Math.atan2(q.y - o.y, q.x - o.x)); }
        if (u > .2) { const v = (u - .2) / .8; if (v < .5) t.burst(q.x, q.y, q.s * (1.35 - v), '#FF9A3C', n); t.shards(q.x, q.y, q.s * 2, v, 8, '#FFF3A6', n); }
      });
      if (n % 3 === 0) fx.shake(.08);
    },
    cast(add, at0, fx) {
      fx.shake(.75); fx.flash(.28, '255,220,170');
      add(.9, (t, u) => { t.g.globalAlpha = u > .5 ? 2 * (1 - u) : 1; t.cracks(at0.x, at0.z + 2.6, 2.8, 5); t.g.globalAlpha = 1; });
      add(.45, (t, u) => { const r = 1 + 3.4 * out(u); t.g.globalAlpha = .85 * (1 - u); t.fan(at0.x, at0.z, Math.max(0, r - 1.3), r, 1.05, '#FFB45A'); t.fan(at0.x, at0.z, Math.max(0, r - .45), r, 1.05, '#FFFFFF'); t.g.globalAlpha = 1; });
      add(.55, (t, u) => {   // 거대 글러브가 부채꼴을 가른다
        const k = out(clamp(u / .25)), q = t.p(at0.x, 1.4, at0.z + .5 + 3.2 * k), o = t.p(at0.x, 1.4, at0.z); if (!q || !o) return;
        if (u > .2) { const v = (u - .2) / .8; if (v < .5) t.burst(q.x, q.y - q.s * .6, q.s * (3.4 - 2 * v), '#FF8A2C', 3, '#FFF6D8', 11); t.shards(q.x, q.y, q.s * 5, v, 18, '#FFE9B0', 9, 3); }
        if (u < .6) t.glove(q.x, q.y, q.s * 1.5, -Math.PI / 2);
      });
      add(.75, (t, u) => { const q = t.p(at0.x, 3.6 + u, at0.z + 3); if (q && u > .1 && u < .85) t.word('카운터!', q.x, q.y, q.s * 1.5, '#FFB45A'); }, .08);
    },
    aura(t, w, time) {   // 카운터 지속: 받아칠 자세
      const q = t.p(w.hero.x, 0, w.hero.z); if (!q) return;
      t.ground(w.hero.x, w.hero.z, 1.25 + .12 * Math.sin(time * 14), '#FF9A3C', 3);
      for (const side of [-1, 1]) t.glove(q.x + side * q.s * .9, q.y - q.s * (1.5 + .12 * Math.sin(time * 9 + side)), q.s * .32, -Math.PI / 2 - side * .4);
    },
  },
  /* 보리: 의무 기관단총 · 회복 */
  bori: {
    basic(e, add, n) {
      if (e.phase !== 'hit') return;
      add(.18, (t, u) => { const q = at(t, e); if (!q) return; const j = (rnd(n) - .5) * q.s; if (u < .5) t.burst(q.x + j, q.y + j * .5, q.s * .65, '#FF6FA0', n, '#FFFFFF', 4); t.shards(q.x + j, q.y, q.s, u, 4, '#FFD0E0', n); });
    },
    cast(add) {
      for (let k = 0; k < 14; k++) add(.8, (t, u, w) => {
        const q = t.p(w.squad.x + (rnd(k) - .5) * 2.4 * (w.R + .6), .4 + 3 * out(u), w.squad.z + (rnd(k + 40) - .5) * w.R * 2); if (!q) return;
        const a = q.s * .42 * (1 - u * .4), b = a * .36; t.g.globalAlpha = u > .7 ? (1 - u) / .3 : 1;
        t.g.fillStyle = INK; t.g.fillRect(q.x - a - 1, q.y - b - 1, 2 * a + 2, 2 * b + 2); t.g.fillRect(q.x - b - 1, q.y - a - 1, 2 * b + 2, 2 * a + 2);
        t.g.fillStyle = k & 1 ? '#8CF0A0' : '#FF86B4'; t.g.fillRect(q.x - a, q.y - b, 2 * a, 2 * b); t.g.fillRect(q.x - b, q.y - a, 2 * b, 2 * a); t.g.globalAlpha = 1;
      }, k * .045);
      add(.7, (t, u, w) => { t.g.globalAlpha = 1 - u; t.ground(w.squad.x, w.squad.z, w.R * .5 + 3 * out(u), '#8CF0A0', 3); t.g.globalAlpha = 1; });
    },
  },
  /* 나비: 저격 */
  nabi: {
    basic(e, add, n) { if (e.phase === 'hit') snipe(add, e, n, 1); },
    skill(e, add, n, fx) { if (e.phase !== 'hit') return; snipe(add, e, n, 1.5); fx.shake(.16); },
  },
  /* 방울: 무전 포격 */
  penguin: {
    basic(e, add, n, fx) {
      if (e.phase !== 'pulse' && e.phase !== 'instant') return;
      shell(add, e, n, 1.55, 1); fx.shake(.1);
    },
    cast(add) { add(.8, (t, u, w) => { for (let k = 0; k < 3; k++) { const v = u * 1.6 - k * .25; if (v <= 0 || v >= 1) continue; const q = t.p(w.hero.x, 2.2, w.hero.z); if (q) { t.g.globalAlpha = 1 - v; t.oval(q.x, q.y, q.s * (.4 + 1.8 * v), q.s * (.4 + 1.8 * v) * .7, '#8FD3FF', 2); t.g.globalAlpha = 1; } } }); },
    skill(e, add, n, fx) { if (e.phase !== 'pulse' && e.phase !== 'instant') return; shell(add, e, n, 2.4, 1.7); fx.shake(.3); },
  },
  /* 쪽지: 석궁 · 서류 */
  cat: {
    basic(e, add, n) {
      if (e.phase !== 'hit') return;
      add(.3, (t, u) => {
        const q = at(t, e); if (!q) return;
        if (u < .45) { t.burst(q.x, q.y, q.s * .75, '#B9B4C8', n, '#FFFFFF', 5); }
        papers(t, q, u, 4, n);
      });
    },
    cast(add) {
      for (let k = 0; k < 24; k++) add(.7, (t, u, w) => {
        const q = t.p(w.squad.x + (rnd(k) - .5) * 6, .5 + 2.5 * Math.sin(u * Math.PI) * rnd(k + 3), w.squad.z + 1 + 16 * out(u) * (.4 + rnd(k + 7))); if (!q) return;
        paper(t, q.x, q.y, q.s * .34, u * 9 + k);
      }, k * .018);
      add(.6, (t, u, w) => { const q = t.p(w.hero.x, 2.8, w.hero.z); if (q && u < .85) t.word('결재!', q.x, q.y, q.s * 1.2, '#FFE070'); });
    },
  },
  /* 이슬: 뿌리 */
  sprite: {
    basic(e, add, n) {
      if (e.phase !== 'instant') return;
      roots(add, e, n, 1.2, 5, .45);
    },
    skill(e, add, n, fx) {
      if (e.phase !== 'instant') return;
      roots(add, e, n, 3.3, 16, 1.2); fx.shake(.55); fx.flash(.14, '170,255,170');
      add(1.2, (t, u) => { t.g.globalAlpha = 1 - u; t.ground(e.x, e.z, 3.3 * out(clamp(u * 4)), '#8FE06A', 3); t.cracks(e.x, e.z, 3, n); t.g.globalAlpha = 1; });
    },
  },
  /* 영차: 스패너 · 노동요 */
  newt: {
    basic(e, add, n, fx) {
      if (e.phase !== 'instant') return;
      const side = n & 1 ? 1 : -1;
      add(.34, (t, u, w) => {
        const x = w.hero.x, z = w.hero.z, a = side * (1.2 - 2.4 * out(clamp(u / .5)));
        const o = t.p(x, 1.1, z), q = t.p(x + Math.sin(a) * 2.8, 1.1, z + Math.cos(a) * 2.8); if (!o || !q) return;
        if (u < .65) spanner(t, o, q);
        t.g.globalAlpha = 1 - u; const r = 1.2 + 3.6 * out(u); t.fan(x, z, Math.max(0, r - .7), r, .87, '#FFB066'); t.g.globalAlpha = 1;
        const m = t.p(x, .2, z + 3); if (m) t.shards(m.x, m.y, m.s * 2.6, u, 10, '#E8C08A', n, 3);
      });
      fx.shake(.12);
    },
    cast(add, at0, fx) {
      fx.shake(.4);
      for (let k = 0; k < 10; k++) add(.9, (t, u, w) => {
        const q = t.p(w.squad.x + (rnd(k) - .5) * 2 * (w.R + 1), 1 + 3.2 * u, w.squad.z + (rnd(k + 9) - .5) * w.R * 2); if (!q || u > .9) return;
        t.word(k & 1 ? '♪' : '♫', q.x + Math.sin(u * 9 + k) * q.s * .3, q.y, q.s * .95, '#FFB24A');
      }, k * .06);
      add(.7, (t, u, w) => { const q = t.p(w.hero.x, 3, w.hero.z); if (q && u < .85) t.word('영차!', q.x, q.y, q.s * 1.5, '#FF8A3C'); });
    },
    aura(t, w, time) {
      t.ground(w.hero.x, w.hero.z, 1.2 + .1 * Math.sin(time * 10), '#FF8A3C', 3);
      for (let k = 0; k < 3; k++) { const v = (time * 1.3 + k / 3) % 1, q = t.p(w.hero.x + (k - 1) * .8, 1.6 + 1.6 * v, w.hero.z); if (q) t.word('♪', q.x, q.y, q.s * .6, '#FFD08A'); }
    },
  },
  /* 짤랑: 침식 덫 · 떨이 세일 */
  puppy: {
    basic(e, add, n) {
      if (e.phase !== 'pulse' && e.phase !== 'instant') return;
      add(.38, (t, u) => {
        t.g.globalAlpha = 1 - u * .6; t.ground(e.x, e.z, 2.5 * (1 - .65 * out(u)), '#FF9FD0', 3); t.g.globalAlpha = 1;
        for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + u * 2.5, r = 2.5 * (1 - out(u) * .85), q = t.p(e.x + Math.cos(a) * r, .5, e.z + Math.sin(a) * r); if (q) coin(t, q, q.s * .26, u * 10 + k); }
        const c = t.p(e.x, .6, e.z); if (c && u > .5 && u < .8) t.burst(c.x, c.y, c.s * .9, '#FF9FD0', n);
      });
    },
    cast(add, at0, fx) {
      fx.flash(.1, '255,200,230');
      for (let k = 0; k < 22; k++) add(.8, (t, u, w) => {
        const fall = clamp(u / .7), q = t.p(w.squad.x + (rnd(k) - .5) * 2.4 * (w.R + 1), 5.5 * (1 - fall * fall) + .3, w.squad.z + (rnd(k + 21) - .5) * w.R * 2.2); if (!q) return;
        t.g.globalAlpha = u > .8 ? (1 - u) / .2 : 1; coin(t, q, q.s * .32, u * 14 + k); t.g.globalAlpha = 1;
      }, k * .022);
      add(.7, (t, u, w) => { const q = t.p(w.hero.x, 3, w.hero.z); if (q && u < .85) t.word('떨이!', q.x, q.y, q.s * 1.3, '#FF9FD0'); });
    },
  },
  /* 으뜸: 충격탄 · 검증 가속 */
  eutteum: {
    basic(e, add, n) {
      if (e.phase !== 'hit') return;
      add(.3, (t, u) => {
        const q = at(t, e); if (!q) return;
        t.g.globalAlpha = 1 - u; t.oval(q.x, q.y, q.s * (.4 + 1.5 * out(u)), q.s * (.3 + 1.1 * out(u)), '#D9CCFF', 3); t.g.globalAlpha = 1;
        if (u < .5) t.burst(q.x, q.y, q.s * (1.1 - u), '#9B7BFF', n);
        for (let k = 0; k < 4; k++) zap(t, q.x, q.y, k * 1.7 + n, q.s * 1.5 * (1 - u * .4), '#D9CCFF', n + Math.floor(u * 8));
      });
    },
    cast(add, at0, fx) {
      fx.shake(.3); fx.flash(.12, '190,160,255');
      add(.6, (t, u, w) => { t.g.globalAlpha = 1 - u; t.ground(w.squad.x, w.squad.z, w.R * .6 + 4 * out(u), '#B8A4E6', 3); t.g.globalAlpha = 1; const q = t.p(w.hero.x, 2, w.hero.z); if (q) for (let k = 0; k < 7; k++) zap(t, q.x, q.y, k * .9, q.s * 3 * out(u), '#D9CCFF', k + Math.floor(u * 14)); });
    },
    aura(t, w, time) {
      for (let k = 0; k < 3; k++) { const seed = Math.floor(time * 12) + k * 13, q = t.p(w.squad.x + (rnd(seed) - .5) * 2 * w.R, .8 + rnd(seed + 1), w.squad.z + (rnd(seed + 2) - .5) * w.R * 2); if (q) zap(t, q.x, q.y, rnd(seed + 3) * TAU, q.s * .8, '#D9CCFF', seed); }
    },
  },
  /* 딸깍: 음파 · 클릭 */
  click: {
    basic(e, add, n) {
      if (e.phase === 'instant') {
        for (let k = 0; k < 2; k++) add(.34, (t, u, w) => { const r = 1 + 9 * out(u); t.g.globalAlpha = .65 * (1 - u); t.fan(w.hero.x, w.hero.z, Math.max(0, r - .5), r, .87, '#E8F4FF'); t.g.globalAlpha = 1; }, k * .09);
        return;
      }
      add(.2, (t, u) => { const q = at(t, e); if (!q) return; t.g.globalAlpha = 1 - u; t.oval(q.x, q.y, q.s * (.3 + u), q.s * (.3 + u), '#BFE0FF', 2); t.g.globalAlpha = 1; if (u < .5) t.burst(q.x, q.y, q.s * .55, '#8FB8E8', n, '#FFFFFF', 4); });
    },
    cast(add, at0, fx) {
      fx.shake(.35); fx.flash(.2, '220,240,255');
      add(.6, (t, u, w) => {
        for (let k = 0; k < 3; k++) { const v = clamp(u * 1.4 - k * .18); if (v > 0 && v < 1) { t.g.globalAlpha = 1 - v; t.ground(w.squad.x, w.squad.z, w.R * .4 + 4.5 * out(v), '#CFE8FF', 3); t.g.globalAlpha = 1; } }
        const q = t.p(w.hero.x, 3.2, w.hero.z); if (q && u < .85) t.word('딸깍!', q.x, q.y, q.s * (1.3 + Math.max(0, .15 - u) * 5), '#FFFFFF');
      });
    },
  },
};

function snipe(add, e, n, k) {
  add(.34, (t, u, w) => {
    const q = at(t, e), o = t.p(w.hero.x, 1.2, w.hero.z); if (!q || !o) return;
    if (u < .5) { t.g.globalAlpha = 1 - u * 2; t.line(o.x, o.y, q.x, q.y, '#4FE0C8', q.s * .34 * k); t.line(o.x, o.y, q.x, q.y, '#FFFFFF', q.s * .12 * k); t.g.globalAlpha = 1; t.burst(q.x, q.y, q.s * (1 + .3 * k - u), '#4FE0C8', n, '#FFFFFF', 6); }
    const r = q.s * (1.9 - out(clamp(u * 3)) * .9) * k;
    t.g.globalAlpha = 1 - u * u; t.oval(q.x, q.y, r, r, '#FF4A5C', 2);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) t.line(q.x + dx * r * .55, q.y + dy * r * .55, q.x + dx * r * 1.35, q.y + dy * r * 1.35, '#FF4A5C', 2);
    t.g.globalAlpha = 1; t.shards(q.x, q.y, q.s * 2 * k, u, 8, '#CFFFF5', n);
  });
}
function shell(add, e, n, radius, k) {
  const x = e.x + (rnd(n) - .5) * radius, z = e.z + (rnd(n + 1) - .5) * radius;
  add(.55, (t, u) => {
    if (u < .22) {
      const v = u / .22, a = t.p(x, 9 * (1 - v) + 1.4, z), b = t.p(x, 9 * (1 - v), z); if (!a || !b) return;
      t.ground(e.x, e.z, radius, '#FF4A3C', 2); t.line(a.x, a.y, b.x, b.y, '#FFB24A', b.s * .3 * k); t.dot(b.x, b.y, b.s * .26 * k + 1, INK); t.dot(b.x, b.y, b.s * .26 * k, '#D8D8E0');
      return;
    }
    const v = (u - .22) / .78, q = t.p(x, .7, z); if (!q) return;
    const r = q.s * radius * .75 * out(clamp(v * 2.5));
    if (v < .55) { t.burst(q.x, q.y, r + 3, '#FF8A2C', n, '#FFF2B0', 10); }
    t.g.globalAlpha = 1 - v;
    for (let i = 0; i < 6; i++) t.dot(q.x + (rnd(n + i) - .5) * r * 2, q.y - rnd(n + i + 6) * r - v * q.s * 1.6, q.s * .5 * k * (.5 + v), v < .35 ? '#FFC266' : '#6E665E');
    t.ground(x, z, radius * out(v), '#FFD08A', 3); t.g.globalAlpha = 1;
    t.shards(q.x, q.y, q.s * radius * 1.6, v, 9, '#FFE9B0', n, 2);
  });
}
function roots(add, e, n, radius, count, dur) {
  for (let i = 0; i < count; i++) {
    const a = i * 2.39996, r = radius * Math.sqrt((i + .5) / count), x = e.x + Math.cos(a) * r, z = e.z + Math.sin(a) * r;
    add(dur, (t, u) => {   // 땅에서 솟아 휘감는 가시 덩굴
      const q = t.p(x, 0, z); if (!q) return;
      const h = q.s * (1.3 + rnd(n + i) * .9) * out(clamp(u * 6)) * (u > .75 ? (1 - u) / .25 : 1), side = rnd(n + i + 2) < .5 ? -1 : 1;
      if (h < 2) return;
      const pts = Array.from({ length: 8 }, (_, k) => { const v = k / 7; return [q.x + side * q.s * (.42 * Math.sin(v * 5.2 + u * 3) * (1 - v * .3) + .45 * v * v), q.y - h * Math.sin(v * 1.9) / Math.sin(1.9)]; });
      for (const [c, extra] of [[INK, 3], ['#7A4E2A', 0]]) for (let k = 0; k < 7; k++) t.line(...pts[k], ...pts[k + 1], c, q.s * .3 * (1 - k / 9) + extra);
      for (let k = 1; k < 7; k += 2) { const [px, py] = pts[k], d = (k & 2 ? 1 : -1) * q.s * .34; t.fill([[px, py - 2], [px + d, py - q.s * .16], [px, py + 2]], '#B6E86A'); }
      t.dot(pts[7][0], pts[7][1], q.s * .12 + 1, '#8FE06A');
      t.shards(q.x, q.y, q.s * .9, clamp(u * 2.5), 4, '#C9A070', n + i);
    }, i * .008);
  }
}
function paper(t, x, y, r, spin) {
  const c = Math.cos(spin), s = Math.sin(spin), pt = (a, b) => [x + a * c - b * s, y + (a * s + b * c) * .8];
  t.fill([pt(-r - 1, -r * .7 - 1), pt(r + 1, -r * .7 - 1), pt(r + 1, r * .7 + 1), pt(-r - 1, r * .7 + 1)], INK);
  t.fill([pt(-r, -r * .7), pt(r, -r * .7), pt(r, r * .7), pt(-r, r * .7)], '#FFF6DA');
}
function papers(t, q, u, count, n) {
  for (let i = 0; i < count; i++) paper(t, q.x + (rnd(n + i) - .5) * q.s * 3 * u, q.y - q.s * (1.4 * u - 2 * u * u) + (rnd(n + i + 4) - .5) * q.s, q.s * .2 * (1 - u * .5), u * 12 + i);
}
function coin(t, q, r, spin) {
  const w = Math.max(.25, Math.abs(Math.cos(spin)));
  t.fill(ellipsePts(q.x, q.y, r * w + 1, r + 1), INK); t.fill(ellipsePts(q.x, q.y, r * w, r), '#FFC93C'); t.fill(ellipsePts(q.x - r * w * .2, q.y - r * .2, r * w * .4, r * .4), '#FFF0A8');
}
const ellipsePts = (x, y, rx, ry) => Array.from({ length: 10 }, (_, i) => [x + Math.cos(i / 10 * TAU) * rx, y + Math.sin(i / 10 * TAU) * ry]);
function spanner(t, o, q) {
  const a = Math.atan2(q.y - o.y, q.x - o.x), r = q.s * .55;
  t.line(o.x, o.y, q.x, q.y, INK, q.s * .42 + 3); t.line(o.x, o.y, q.x, q.y, '#C9D2DC', q.s * .42);
  t.dot(q.x, q.y, r + 2, INK); t.dot(q.x, q.y, r, '#DCE4EE');
  t.fill([[q.x, q.y], [q.x + Math.cos(a - .5) * (r + 3), q.y + Math.sin(a - .5) * (r + 3)], [q.x + Math.cos(a + .5) * (r + 3), q.y + Math.sin(a + .5) * (r + 3)]], INK);
}
function zap(t, x, y, a, len, c, seed) {
  let px = x, py = y;
  for (let k = 1; k <= 3; k++) {
    const d = len * k / 3, j = (rnd(seed + k * 3) - .5) * len * .45;
    const nx = x + Math.cos(a) * d - Math.sin(a) * j, ny = y + Math.sin(a) * d + Math.cos(a) * j;
    t.line(px, py, nx, ny, c, 2); px = nx; py = ny;
  }
}

/** 영웅 연출 재생기. events는 화면 사건, draw는 매 프레임(월드 연출 층). */
/* 저격 명중 표시는 엔진의 실제 충돌 기록만 쓴다 — 빗나가거나 사거리가 끝난 탄은 표시하지 않는다 */
export const isSniperHit = e => e?.t === 'shotHit' && e.source === 'special' && String(e.sourceDef ?? '').split(':').pop() === 'sniper';

/** 영웅 스킬 효과를 모아 두고 시간에 맞춰 그리는 도구를 만든다. */
export function createHeroVfx() {
  const CAP = 90;
  let list = [], count = 0, lastAct = new Map();
  let now = 0, hooks = { shake() {}, flash() {} };
  const add = (dur, paint, delay = 0) => { if (list.length >= CAP) list.shift(); list.push({ born: now + delay, dur, paint }); };
  return {
    reset() { list = []; count = 0; lastAct.clear(); },
    get size() { return list.length; },
    events(s, events, time, fxHooks) {
      now = time; if (fxHooks) hooks = fxHooks;
      const id = s.hero?.id, def = id && HERO_FX[id];
      if (!def) return;
      for (const e of events ?? []) {
        if (e.t === 'heroCast') def.cast?.(add, { x: e.x, z: e.z }, hooks);
        else if (e.t === 'heroBasicVfx' || e.t === 'heroSkillVfx') {
          const paint = e.t === 'heroSkillVfx' ? def.skill : def.basic;
          if (!paint) continue;
          if (e.phase === 'hit') {   // 한 번의 공격이 여럿을 맞혀도 타격 표시는 셋까지
            const key = e.t + ':' + e.act, seen = lastAct.get(key) ?? 0;
            if (e.act !== undefined && seen >= 3) continue;
            lastAct.set(key, seen + 1); if (lastAct.size > 24) lastAct.delete(lastAct.keys().next().value);
          }
          paint(e, add, ++count, hooks);
        }
      }
    },
    draw(g, project, time, world) {
      now = time;
      if (!list.length && !(world.act > 0)) return;
      const t = tools(g, project);
      if (world.cut) t.word = () => {};   // 컷인이 스킬 이름을 보여 주는 동안에는 외침 글자를 겹치지 않는다
      g.save();
      if (world.act > 0) HERO_FX[world.id]?.aura?.(t, world, time);
      list = list.filter(o => time - o.born <= o.dur);
      for (const o of list) if (time >= o.born) { o.paint(t, clamp((time - o.born) / o.dur), world); g.globalAlpha = 1; }
      g.restore();
    },
  };
}
