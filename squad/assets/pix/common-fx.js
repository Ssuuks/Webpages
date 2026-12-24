// 공용 전투 효과(표시 전용): 총알 피격·쓰러짐·폭발·회복·합류·보스 피격과 파워업 솟구침을 도트 장면으로 그린다.
// 영웅 연출과 같은 그림판을 쓴다. 어떤 일이 일어났는지는 bg3-vfx-binding.js와 render.js가 정하고, 여기서는 그림만 고른다.
import { createFxSheets, rnd, clamp } from './hero-fx-sheet.js';

const TAU = Math.PI * 2;
const near = s => clamp(s || 12, 6, 24);                 // 1m의 화면 칸 수. 먼 적의 효과는 작게, 바로 앞은 너무 크지 않게
const pickV = seed => Math.abs(Math.round(seed || 0)) % 3;
const mix = (c, z, k) => '#' + [1, 3, 5].map(i => { const a = parseInt(c.slice(i, i + 2), 16), b = parseInt(z.slice(i, i + 2), 16); return Math.round(a + (b - a) * k).toString(16).padStart(2, '0'); }).join('');

/* 신호 → 장면. (p: 그리기, s: 1m의 화면 칸, r: 보스 몸에 맞춘 반지름, o: 옵션) */
const LOOK = {
  hit: (p, s, r, o) => p('lead', 'chip', r ?? s * .64, 0, 0, 0, pickV(o.seed)),
  armorHit: (p, s, r, o) => p('metal', 'clang', r ?? s * .5, 0, 0, 0, pickV(o.seed)),
  heavyHit: (p, s, r, o) => p('lead', 'graze', r ?? s * .9, 0, 0, 0, pickV(o.seed)),
  snipeHit: (p, s, r, o) => p('nabi', 'lance', r ? r * 1.1 : s * .9, 0, 0, 0, pickV(o.seed)),
  bossImpact: (p, s, r, o) => p('lead', 'punch', (r ?? s) * (o.heavy ? 1.15 : .9), 0, 0, 0, pickV(o.seed)),
  explosion: (p, s, r, o) => p('fire', 'blast', r ?? s * clamp((o.scale ?? .45) * 2, .6, 1.5), 0, 0, 0, pickV(o.seed)),
  death: (p, s, r, o) => p('lead', 'poof', s * .68, 0, 0, 0, pickV(o.seed)),
  dustHit: (p, s, r, o) => p('lead', 'poof', s * .7, 0, 0, 0, pickV(o.seed)),
  heal: (p, s) => { for (let i = 0; i < 5; i++) p('heal', 'cross', s * .62, Math.sin(i * 2.4) * s * 1.5, -s * (.4 + .32 * i), i * .07, 0); },
  reinforce: (p, s) => { for (const i of [-1, 0, 1]) { p('lead', 'dust', s * .8, i * s * 1.1, 0, 0, i + 1); p('mungchi', 'rise', s * .7, i * s * 1.1, -s * (i ? 1.2 : 1.8), .05 + .05 * Math.abs(i), 0); } },
};
const LAST = { hit: .16, armorHit: .23, heavyHit: .17, snipeHit: .3, bossImpact: .33, explosion: .48, death: .32, dustHit: .32, heal: .67, reinforce: .43 };

/** 공용 효과 그림판. render.js가 하나 만들어 bg3-vfx-binding.js의 world와 폭발·파워업 그리기에 넘긴다. */
export function createCommonFx(sheets = createFxSheets()) {
  /* 파워업 빛: 반투명 사각 기둥 대신, 분대 둘레에서 굵기가 다른 빛줄기가 차례로 솟았다 끊어진다. 네 단계 색만 쓴다 */
  function surge(g, x, y, s, R, sec, dur, color, big = false, soft = false) {
    const u = sec / dur; if (u < 0 || u >= 1) return;
    const tone = [mix(color, '#120a14', .72), color, mix(color, '#ffffff', .5), '#ffffff'], n = soft ? 6 : big ? 14 : 9, top = (big ? 6.5 : 4.5) * s, W = (R + .55) * s;
    const box = (c, bx, by, w, h) => { if (h > .34) { g.fillStyle = tone[c]; g.fillRect(Math.round(bx * 3) / 3, Math.round(by * 3) / 3, w, Math.round(h * 3) / 3); } };
    const ring = Math.min(1, u * 2.6);
    if (ring < 1) for (let i = 0; i < 26; i++) {   // 바닥에서 퍼지는 고리: 갈수록 이가 빠진다
      if (rnd(i * 3.7) < ring * .8 - .1) continue;
      const b = i / 26 * TAU, q = W * (.7 + .75 * ring), h = ring < .4 ? 2 : 1; box(0, x + Math.cos(b) * q - 2, y + Math.sin(b) * q * .4 - 1, 4, h + 1.4); box(ring < .5 ? 3 : 2, x + Math.cos(b) * q - 1.5, y + Math.sin(b) * q * .4 - .6, 3, h);
    }
    for (let i = 0; i < n; i++) {
      const b = i / n * TAU + .4, d = rnd(i * 5.3) * .3, t = (u - d) / (1 - d) * 1.25; if (t <= 0 || t >= 1) continue;
      const px = x + Math.cos(b) * W, py = y + Math.sin(b) * W * .4, h = top * (.45 + .55 * rnd(i * 2.9)), head = h * (1 - Math.pow(1 - t, 2.4)), tail = h * Math.pow(t, 2.2), L = head - tail, w = (i % 3 ? 1.34 : 2) + (big && i % 3 === 0 ? .67 : 0), back = Math.sin(b) < 0 ? 1 : 0;
      // 위아래 끝이 가늘어지는 빛살: 가는 심 → 굵은 허리. 바깥 어두운 선은 허리에만
      const c = back ? 1 : 2, m = Math.min(L * .3, s * .9);
      box(0, px - w / 2 - .34, py - head + m, w + .67, L - m * 2); box(c, px - .34, py - head, .67, L); box(c, px - w / 2, py - head + m, w, L - m * 2); if (!back) box(3, px - .34, py - head + m * .5, .67, (L - m) * .6);
      if (t > .3) box(2, px - .67, py - head - (2 + 5 * t), 1.33, 1.33);   // 줄기 끝에서 떨어져 나간 빛 알갱이
    }
    if (!soft) for (const side of [-1, 1]) for (let i = 0; i < (big ? 3 : 2); i++) sheets.play(g, color, 'rise', sec - .06 - i * .12, x + side * (R + 1.15) * s, y - (1.2 + i * 1.25) * s, s * .8);
  }
  return {
    /** 이 신호를 도트 장면으로 그렸으면 true. 모르는 신호는 false를 돌려 원래 그림이 나오게 한다. */
    paint(g, key, x, y, sec, s, o = {}, radius) {
      const look = LOOK[key]; if (!look) return false;
      look((ramp, clip, S, dx, dy, delay, v) => sheets.play(g, ramp, clip, sec - delay, x + dx, y + dy, S, 0, v), near(s), radius, o); return true;
    },
    /** 신호가 화면에 남는 시간(초). */
    seconds: key => LAST[key] ?? 0,
    surge,
    /** 전투에서 나올 공용 장면을 rec(그림판의 rehearsal)에 모은다. scales = 1m의 화면 칸 수들, keys = 신호 이름, radii = 보스 몸·폭발 반경처럼 거리와 따로 정해지는 크기, variants = 모양 변형 수. */
    rehearse(rec, keys, scales, radii = [undefined], variants = 3) {
      for (const key of keys) for (const s of scales) for (const r of radii) for (let seed = 0; seed < variants; seed++) for (const heavy of [false, true])
        LOOK[key]((ramp, clip, S, dx, dy, delay, v) => rec.play(null, ramp, clip, 0, 0, 0, S, 0, v), near(s), r, { seed, heavy });
    },
  };
}
