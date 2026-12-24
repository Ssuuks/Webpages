// 영웅 타격 연출의 색 단계와 장면 묶음(표시 전용). 새 영웅은 색 단계 한 줄과 필요한 장면만 더하면 된다.
const rnd = n => { const v = Math.sin(n * 91.173 + 17.23) * 43758.5453; return v - Math.floor(v); };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const TAU = Math.PI * 2;

/* 색 단계: 0 빈칸 · 1 외곽 · 2~8 식은 불꽃 → 흰 속심 · 9~12 먼지(어두움 → 밝음) */
const DUST = ['#5d5a5c', '#7d766f', '#a3988a', '#c8bca6'], SMOKE = ['#2e2c31', '#4b484a', '#716b67', '#9b938b'];
export const FX_RAMPS = Object.freeze({
  fox: ['#2a0e10', '#6a1a1c', '#b32d2b', '#e7443b', '#fa7a2c', '#ffb03a', '#ffe27a', '#fffbe6', ...DUST],
  mungchi: ['#2b1408', '#6e3412', '#b85e16', '#e8902a', '#ffbe3a', '#ffdc68', '#fff0a8', '#fffdf0', ...DUST],
  bori: ['#3a0d22', '#7a1f45', '#c23a6b', '#f0588a', '#ff86ad', '#ffb3cb', '#ffdbe6', '#fffafc', ...DUST],
  heal: ['#10301f', '#1c5a3a', '#2f9c5c', '#55cf7c', '#8cf0a0', '#bdf8c4', '#e2ffe4', '#ffffff', ...DUST],
  nabi: ['#08242a', '#0f4f58', '#1c8a90', '#35c2b8', '#7ff0e2', '#b4fbf0', '#dcfffa', '#ffffff', ...DUST],
  penguin: ['#26100c', '#6a1f16', '#b53a1e', '#ea6424', '#ff9a34', '#ffc655', '#ffec9c', '#fffdf0', ...SMOKE],
  radio: ['#0f1b30', '#25406b', '#3a6ba8', '#5c9bdc', '#8fd3ff', '#bfe8ff', '#e2f6ff', '#ffffff', ...SMOKE],
  cat: ['#2c2118', '#6b4a2c', '#a87542', '#d6a05c', '#f0c987', '#fbe3b4', '#fff4d8', '#ffffff', ...DUST],
  sprite: ['#1d120b', '#4a2c17', '#75492a', '#a06c3a', '#3f7a2c', '#6fb43a', '#b6e86a', '#fbffe8', '#3a2a1e', '#5c4430', '#836446', '#ab8a62'],
  newt: ['#24140a', '#7a3b14', '#c8641e', '#f2912e', '#ffb95a', '#ffdc94', '#fff2d0', '#ffffff', ...DUST],
  puppy: ['#250a24', '#5c1c52', '#9c3384', '#dc5ab4', '#ff8fd0', '#ffbfe4', '#ffe3f3', '#ffffff', ...DUST],
  eutteum: ['#170c2e', '#3c2372', '#6b46c0', '#9b7bff', '#c3aeff', '#ddd1ff', '#f1ecff', '#ffffff', ...DUST],
  click: ['#101a30', '#2c4a7a', '#4f7fc0', '#8fb8e8', '#bfe0ff', '#dcefff', '#f3faff', '#ffffff', ...DUST],
  /* 공용: 납탄 불꽃 · 쇳불꽃 · 화약 폭발 · 흙먼지 */
  lead: ['#2b1810', '#6b3b1c', '#b4692a', '#e09a3c', '#f6c35a', '#ffe08a', '#fff4c4', '#ffffff', ...DUST],
  metal: ['#151b26', '#3a4a60', '#6b84a0', '#9fb9cf', '#c9dcea', '#e6f1f8', '#f8fcff', '#ffffff', ...DUST],
  fire: ['#26100c', '#6a1f16', '#b53a1e', '#ea6424', '#ff9a34', '#ffc655', '#ffec9c', '#fffdf0', ...SMOKE],
  /* 물건: 색 번호를 재질로 쓴다 */
  coin: ['#3a1f06', '#a8620f', '#e39a1c', '#ffc93c', '#ffe68a', '#fffbe0'],
  paper: ['#3b3038', '#b9a98c', '#e6d8bc', '#fff8e6', '#8d8aa0', '#d5402f'],
  steel: ['#1b1712', '#4c5560', '#7d8996', '#b7c3cf', '#eef4f8', '#8c3420', '#c9562f'],
  seal: ['#5a1010', '#a81f1c', '#e03a2e', '#ff7a5c'],
});

/* ---------- 장면 묶음: 이름 → 장면별 (밀리초, 그리기). S = 1m의 픽셀 수, a = 때린 방향, v = 변형 번호 ---------- */
const RAYS = [[-1.92, .95, .9], [-1.12, .72, .7], [-.52, 1.12, .9], [.06, 1.38, 1.15], [.62, .98, .85], [1.22, .78, .7], [1.86, 1.02, .95], [2.75, .42, .6], [-2.6, .46, .6]];
const star = (r, S, a, v, r0, r1, w, hot, cool, fat) => RAYS.forEach(([b, len, fatk], i) => {
  const j = .84 + .32 * rnd(i * 7 + v * 13), t = (rnd(i * 5 + v * 31) - .5) * .3;
  r.ray(a + b + t, r0 * S * len, r1 * S * len * j, w * S * fatk, hot, cool, fat);
});
const embers = (r, S, a, v, t, n, spread, speed, c, big = 2) => {   // 날아가는 쪽으로 길쭉한 불똥, 뒤로 갈수록 식고 떨어진다
  for (let i = 0; i < n; i++) {
    const b = a + (rnd(i * 3 + v * 17) - .5) * spread, s = speed * S * (.4 + .8 * rnd(i * 11 + v)), life = .6 + .5 * rnd(i * 23 + v);
    if (t > life) continue;
    const k = t / life, e = 1 - Math.pow(1 - t, 2.2), x = Math.sin(b) * s * e * .55, y = -Math.cos(b) * s * e * .5 + 1.1 * S * t * t, len = Math.max(0, (1 - k) * S * .16);
    for (let q = 0; q <= len; q++) r.bit(x - Math.sin(b) * q, y + Math.cos(b) * q, q > len * .5 ? 1 : k < .55 ? big : Math.max(1, big - 1), clamp(Math.round(c - 3 * k - 2 * q / (len + 1)), 4, 8), 4);
  }
};
const lobes = (r, S, a, v, R, d, n, hot, cool) => {   // 타격점에 남아 뒤집히는 불덩이
  for (let i = 0; i < n; i++) { const b = i * 2.4 + v, q = d * S * (.5 + .6 * rnd(i + v)); r.blob(Math.sin(b) * q + Math.sin(a) * S * d * .4, -Math.cos(b) * q * .8 - Math.cos(a) * S * d * .4, R * S * (.7 + .5 * rnd(i * 5 + v)), R * S * (.6 + .5 * rnd(i * 7 + v)), hot, cool, i + v, .3); }
};
export const FX_CLIPS = Object.freeze({
  /* 주먹 타격 불꽃: 눌림 → 터짐 → 찢어짐 → 파편 */
  punch: { box: 1.95, frames: [
    [33, (r, S, a, v) => { r.ray(a - 1.57, 0, S * .92, S * .085, 8, 6, .2); r.ray(a + 1.57, 0, S * .92, S * .085, 8, 6, .2); r.blob(0, 0, S * .34, S * .24, 8, 7, v); r.outline(); }],
    [33, (r, S, a, v) => { star(r, S, a, v, 0, 1.05, .15, 8, 5, .34); r.blob(0, 0, S * .36, S * .34, 8, 7, v, .3); r.outline(); }],
    [33, (r, S, a, v) => { star(r, S, a, v, .3, 1.32, .1, 7, 4, .3); r.arc(S * .66, S * .2, a, 1.7, 8, 5, v + 1, .1); lobes(r, S, a, v, .15, .22, 5, 7, 4); embers(r, S, a, v, .2, 14, 3, 3.4, 8, 3); r.outline(); }],
    [50, (r, S, a, v) => { star(r, S, a, v, .82, 1.42, .06, 6, 4, .5); r.arc(S * .95, S * .13, a, 1.25, 6, 4, v + 2, .3); lobes(r, S, a, v, .15, .34, 6, 6, 3); r.outline(); r.erode(.1, v); embers(r, S, a, v, .34, 16, 3, 3.4, 8, 3); }],
    [50, (r, S, a, v) => { lobes(r, S, a, v, .1, .44, 6, 3, 2); r.erode(.42, v); embers(r, S, a, v, .5, 16, 3, 3.4, 8, 2); }],
    [66, (r, S, a, v) => { embers(r, S, a, v, .68, 16, 3, 3.4, 7, 2); }],
    [66, (r, S, a, v) => { embers(r, S, a, v, .86, 16, 3, 3.4, 6, 1); }],
  ] },
  /* 옆 적에게 튄 작은 타격 */
  graze: { box: 1, frames: [
    [33, (r, S, a, v) => { star(r, S * .55, a, v, 0, 1, .15, 8, 6, .3); r.blob(0, 0, S * .16, S * .16, 8, 7, v); r.outline(); }],
    [33, (r, S, a, v) => { star(r, S * .6, a, v, .4, 1.25, .1, 7, 4, .3); r.outline(); }],
    [50, (r, S, a, v) => { star(r, S * .6, a, v, .95, 1.35, .06, 5, 3, .5); embers(r, S * .7, a, v, .4, 6, 2.6, 2.6, 7); }],
    [50, (r, S, a, v) => { embers(r, S * .7, a, v, .65, 6, 2.6, 2.6, 5, 1); }],
  ] },
  /* 총알 한 발이 박힌 자리(공용): 눌린 섬광 → 쏜 쪽으로 되튀는 갈래 → 떨어지는 파편. v마다 튀는 쪽이 다르다 */
  chip: { box: 1.1, frames: [
    [33, (r, S, a, v) => { const b = (rnd(v * 7) - .5) * .9; r.ray(b + 1.57, 0, S * .5, S * .09, 8, 6, .2); r.ray(b - 1.57, 0, S * .5, S * .09, 8, 6, .2); r.blob(0, 0, S * .24, S * .2, 8, 7, v); r.outline(); }],
    [33, (r, S, a, v) => { for (let i = 0; i < 5; i++) r.ray(Math.PI + (i / 2 - 1) * 1.5 + (rnd(i + v * 5) - .5) * .5, S * .06, S * (.42 + .42 * rnd(i * 3 + v)), S * .09, 8, 4, .3); r.blob(0, 0, S * .15, S * .14, 8, 7, v, .3); r.outline(); }],
    [42, (r, S, a, v) => { for (let i = 0; i < 5; i++) { const b = Math.PI + (i / 2 - 1) * 1.6 + (rnd(i + v * 5) - .5) * .5, d = S * (.5 + .35 * rnd(i * 3 + v)); r.bit(Math.sin(b) * d, -Math.cos(b) * d * .8, i & 1 ? 3 : 2, 7 - (i & 1), 4); } }],
    [50, (r, S, a, v) => { for (let i = 0; i < 4; i++) { const b = Math.PI + (i / 1.5 - 1) * 1.6 + (rnd(i + v * 5) - .5) * .5, d = S * (.66 + .4 * rnd(i * 3 + v)); r.bit(Math.sin(b) * d, -Math.cos(b) * d * .6 + S * .16, 2, 5, 3); } }],
  ] },
  /* 쓰러진 자리(공용): 흙먼지가 사방으로 밀려나며 구멍이 난다 */
  poof: { box: 1.3, frames: [0, 1, 2, 3, 4].map(k => [[42, 50, 58, 75, 91][k], (r, S, a, v) => {
    const g = [.22, .5, .72, .86, .95][k];
    for (let i = 0; i < 7; i++) { const b = i * .898 + v, d = S * g * (.7 + .5 * rnd(i * 3 + v)); r.puff(Math.sin(b) * d, -Math.cos(b) * d * .5 - S * .1 * k, S * [.2, .25, .23, .18, .12][k] * (.7 + .6 * rnd(i * 5 + v)), i + v, k > 2 ? 1 : 0); }
    if (!k) { r.blob(0, 0, S * .3, S * .22, 8, 7, v, .2); r.outline(); }
    if (k > 1) r.erode([0, 0, .16, .45, .72][k], v * 5 + 1, 5);
  }]) },
  /* 위로 솟는 갈매기표(공용): 강화·합류 */
  rise: { box: .7, frames: [0, 1, 2, 3, 4].map(k => [[42, 42, 100, 66, 66][k], (r, S, a, v) => {
    const W = S * [.22, .46, .42, .42, .42][k], t = S * .16;
    r.shape(W, S * .6, (x, y) => { const d = y + S * .16 - Math.abs(x) * .8; return d >= 0 && d < t ? k === 1 ? 8 : d < t * .34 ? 7 : d < t * .7 ? 6 : 5 : 0; });
    r.outline(); r.outline(); if (k > 2) r.erode([.35, .72][k - 3], v, 4);
  }]) },
  /* 먼지 한 뭉치: 낮게 깔려 부풀고, 구멍이 나고, 흩어진다 */
  dust: { box: .85, frames: [0, 1, 2, 3, 4].map(k => [[42, 58, 75, 91, 100][k], (r, S, a, v) => {
    const g = [.5, .85, 1.1, 1.25, 1.35][k];
    for (let i = 0; i < 6; i++) { const x = (i / 5 - .5) * S * .95 * g, y = -S * .13 * g * (1 - Math.abs(i / 2.5 - 1)) - S * .05 * k * rnd(i + 3 + v); r.puff(x, y, S * [.13, .19, .2, .16, .1][k] * (.75 + .5 * rnd(i * 3 + v)), i * 2 + v, k > 2 ? 1 : 0); }
    if (k > 1) r.erode([0, 0, .14, .42, .7][k], v * 9 + 1, 5);
  }]) },
  /* 큰 주먹 폭발(스킬) */
  smash: { box: 3.4, frames: [
    [33, (r, S, a, v) => { r.ray(a - 1.57, 0, S * 2.7, S * .13, 8, 6, .15); r.ray(a + 1.57, 0, S * 2.7, S * .13, 8, 6, .15); r.blob(0, 0, S * .95, S * .5, 8, 7, v, .2); r.outline(); r.outline(); }],
    [50, (r, S, a, v) => { star(r, S * 2, a, v, 0, 1.1, .13, 8, 4, .36); star(r, S * 1.35, a + .33, v + 3, 0, 1, .16, 8, 6, .36); r.blob(0, 0, S * .85, S * .75, 8, 7, v, .3); r.outline(); r.outline(); }],
    [40, (r, S, a, v) => { star(r, S * 2, a, v, .34, 1.32, .09, 7, 3, .3); lobes(r, S, a, v, .5, .62, 9, 8, 4); r.blob(0, 0, S * .5, S * .42, 8, 7, v, .3); embers(r, S * 1.7, a, v, .2, 26, 3.6, 3.6, 8, 4); r.outline(); r.outline(); }],
    [50, (r, S, a, v) => { star(r, S * 2, a, v, .85, 1.42, .055, 6, 3, .5); lobes(r, S, a, v, .42, .95, 10, 6, 3); r.outline(); r.erode(.12, v, 7); embers(r, S * 1.7, a, v, .33, 30, 3.6, 3.6, 8, 4); }],
    [60, (r, S, a, v) => { lobes(r, S, a, v, .36, 1.2, 10, 4, 2); r.outline(); r.erode(.42, v, 8); embers(r, S * 1.7, a, v, .48, 30, 3.6, 3.6, 8, 3); }],
    [70, (r, S, a, v) => { lobes(r, S, a, v, .24, 1.35, 10, 3, 2); r.erode(.66, v, 7); embers(r, S * 1.7, a, v, .66, 30, 3.6, 3.6, 7, 3); }],
    [80, (r, S, a, v) => { embers(r, S * 1.7, a, v, .84, 30, 3.6, 3.6, 6, 2); }],
  ] },
  /* 주먹을 감싼 불꽃 꼬리: 머리는 둥글고 뒤로 여러 갈래로 찢어진다. 원점 = 주먹 */
  comet: { box: 2.1, loop: true, frames: [0, 1, 2].map(k => [33, (r, S, a, v) => {
    for (const [w, L, hot, cool, j] of [[.74, 1.85, 4, 2, 0], [.6, 1.5, 6, 4, 2], [.42, 1.1, 8, 6, 5]]) {
      r.blob(0, -S * .08, S * w, S * w * .92, hot, cool + 1, k + j, .08);
      for (let i = 0; i < 5; i++) { const x = (i / 2 - 1) * w * .72, len = L * (1 - Math.abs(i / 2 - 1) * .45) * (.72 + .5 * rnd(i * 7 + k * 13 + j)); r.ray(Math.PI + (i / 2 - 1) * -.12 + (rnd(i + k * 5 + j) - .5) * .16, 0, S * len, S * w * .42, hot, cool, .2, S * x, 0); }
    }
    r.outline(); r.outline();
  }]) },
  /* 주먹에 힘이 모인다 */
  gather: { box: 1.3, frames: [0, 1, 2].map(k => [33, (r, S, a, v) => {
    for (let i = 0; i < 9; i++) { const b = i * .7 + rnd(i + v) * .5, d = S * [1.2, .8, .42][k] * (.7 + .4 * rnd(i * 3)); r.ray(b, d * .45, d, S * .05, 8, 4, .15); }
    r.blob(0, 0, S * [.1, .17, .26][k], S * [.1, .17, .26][k], 8, 6, v);
    if (k === 2) r.outline();
  }]) },
  /* 카운터 동안 주먹에 붙은 불길(되풀이) */
  ember: { box: .62, loop: true, frames: [0, 1, 2, 3].map(k => [83, (r, S) => {
    for (let i = 0; i < 5; i++) { const u = ((k / 4 + i * .23) % 1), x = Math.sin(i * 2.4 + k) * S * .11 * (1 - u); r.blob(x, -u * S * .42, S * .13 * (1 - u) + .6, S * .16 * (1 - u) + .6, 8 - Math.round(5 * u), 5 - Math.round(3 * u), i + k, .3); }
    r.outline();
  }]) },
  /* 탄 한 발: 앞으로 뚫고 나가는 좁은 불꽃(권총·기관단총·석궁) */
  shot: { box: 1.35, frames: [
    [33, (r, S, a, v) => { r.ray(a, -S * .1, S * .95, S * .13, 8, 5, .2); r.ray(a + 1.9, 0, S * .4, S * .08, 8, 6, .3); r.ray(a - 1.9, 0, S * .4, S * .08, 8, 6, .3); r.blob(0, 0, S * .24, S * .22, 8, 7, v, .25); r.outline(); }],
    [33, (r, S, a, v) => { for (let i = 0; i < 6; i++) r.ray(a + (i / 2.5 - 1) * 1.05 + (rnd(i + v * 5) - .5) * .3, S * .1, S * (.62 + .55 * rnd(i * 3 + v)), S * .085, 8, 4, .3); r.blob(0, 0, S * .2, S * .2, 8, 6, v + 1, .3); r.outline(); }],
    [42, (r, S, a, v) => { for (let i = 0; i < 6; i++) r.ray(a + (i / 2.5 - 1) * 1.15 + (rnd(i + v * 5) - .5) * .3, S * .5, S * (.85 + .4 * rnd(i * 3 + v)), S * .05, 6, 4, .5); r.outline(); embers(r, S, a, v, .3, 7, 1.9, 2.8, 8, 2); }],
    [50, (r, S, a, v) => { embers(r, S, a, v, .5, 8, 1.9, 2.8, 7, 2); }],
    [58, (r, S, a, v) => { embers(r, S, a, v, .75, 8, 1.9, 2.8, 6, 1); }],
  ] },
  /* 저격 관통: 긴 창 하나 → 나비 날개로 벌어지고 → 가루 */
  pierce: { box: 1.9, frames: [
    [33, (r, S, a, v) => { r.ray(a, -S * .9, S * 1.8, S * .1, 8, 6, .35); r.blob(0, 0, S * .2, S * .2, 8, 8, v); r.outline(); }],
    [33, (r, S, a, v) => { r.ray(a, -S * .3, S * 1.7, S * .07, 8, 5, .2); r.ray(a + 1.57, 0, S * .85, S * .06, 8, 5, .2); r.ray(a - 1.57, 0, S * .85, S * .06, 8, 5, .2); r.blob(0, 0, S * .3, S * .3, 8, 7, v, .15); r.outline(); }],
    ...[0, 1, 2].map(k => [[50, 58, 58][k], (r, S, a, v) => {
      const g = [.8, 1.12, 1.3][k];
      for (const [b, L, w] of [[-.95, .82, .3], [.95, .82, .3], [-2.05, .52, .2], [2.05, .52, .2]]) {
        const A = a + b, cx = Math.sin(A) * S * L * .62 * g, cy = -Math.cos(A) * S * L * .62 * g, R = S * L * .5 * g, W = S * w * g;
        r.shape(R + 2, R + 2, (x, y) => { const u = x * Math.sin(A) - y * Math.cos(A), q = x * Math.cos(A) + y * Math.sin(A), d = Math.hypot(u / R, q / (W * (1 + .5 * u / R))); return d > 1 ? 0 : d > .78 ? 7 - k : d > .5 ? (k ? 0 : 5) : k > 1 ? 0 : d < .24 ? 6 : k ? 4 : 5; }, cx, cy);
      }
      if (k < 2) r.outline(); if (k) r.erode([0, .2, .55][k], v, 5); embers(r, S, a, v, .3 + k * .18, 9, 2.6, 2.6, 8, 2);
    }]),
    [66, (r, S, a, v) => { embers(r, S, a, v, .85, 11, 3, 2.8, 7, 2); }],
  ] },
  /* 저격 명중(공용): 긴 창 → 옆으로 벌어진 십자 → 뒤로 뚫고 나간 파편 */
  lance: { box: 1.95, frames: [
    [33, (r, S, a, v) => { r.ray(a, -S * .8, S * 1.8, S * .1, 8, 6, .35); r.blob(0, 0, S * .22, S * .22, 8, 8, v); r.outline(); }],
    [42, (r, S, a, v) => { r.ray(a, -S * .3, S * 1.75, S * .08, 8, 5, .2); r.ray(a + 1.57, 0, S * .9, S * .07, 8, 5, .2); r.ray(a - 1.57, 0, S * .9, S * .07, 8, 5, .2); r.blob(0, 0, S * .32, S * .32, 8, 7, v, .15); r.outline(); }],
    ...[0, 1].map(k => [[50, 66][k], (r, S, a, v) => { for (let i = 0; i < 6; i++) r.ray(a + (i / 2.5 - 1) * .62, S * [.6, 1.15][k] * (.8 + .4 * rnd(i + v)), S * [1.35, 1.6][k] * (.8 + .35 * rnd(i * 3 + v)), S * [.07, .045][k], 7 - k, 4, .5); if (!k) r.blob(0, 0, S * .18, S * .18, 6, 4, v, .4); r.outline(); embers(r, S, a, v, .25 + k * .25, 9, 1.6, 3, 8, 2); }]),
    [75, (r, S, a, v) => { embers(r, S, a, v, .75, 10, 1.6, 3, 7, 1); }],
  ] },
  /* 포탄 폭발: 땅에 붙어 옆으로 퍼진 섬광 → 솟는 불기둥 → 뒤집히는 연기 */
  blast: { box: 1.75, frames: [
    [33, (r, S, a, v) => { r.ray(-1.57, 0, S * 1.45, S * .16, 8, 6, .15); r.ray(1.57, 0, S * 1.45, S * .16, 8, 6, .15); r.blob(0, -S * .1, S * .6, S * .34, 8, 7, v, .2); r.outline(); }],
    [42, (r, S, a, v) => { for (let i = 0; i < 9; i++) r.ray((i / 4 - 1) * 1.4 + (rnd(i + v) - .5) * .2, 0, S * (1 + .55 * rnd(i * 3 + v)) * (1.1 - .35 * Math.abs(i / 4 - 1)), S * .17, 8, 4, .35); r.blob(0, -S * .22, S * .55, S * .42, 8, 7, v, .3); r.outline(); r.outline(); }],
    ...[0, 1, 2, 3].map(k => [[58, 75, 75, 83][k], (r, S, a, v) => {
      const rise = [.2, .42, .62, .8][k], g = [.72, .92, 1, 1][k];
      if (k) for (let i = 0; i < 7; i++) { const b = i * 2.4 + v; r.puff(Math.sin(b) * S * .55 * g, -S * rise * 1.15 - Math.cos(b) * S * .34 * g, S * (.24 + .12 * rnd(i + v)) * (k > 2 ? .8 : 1), i + v, k > 1 ? 1 : 0); }
      if (k < 3) for (let i = 0; i < 8; i++) { const b = i * 2.4 + v + 1, d = S * .5 * g; r.blob(Math.sin(b) * d, -S * rise * .8 - Math.cos(b) * d * .55, S * [.38, .34, .22][k], S * [.34, .31, .2][k], [8, 7, 5][k], [5, 3, 2][k], i + v, .3); }
      if (k < 2) r.outline(); if (k > 1) r.erode([0, 0, .16, .5][k], v, 6); embers(r, S * 1.2, 0, v, .25 + k * .17, 14, 3, 3.4, 8, 3);
    }]),
    [100, (r, S, a, v) => { for (let i = 0; i < 6; i++) { const b = i * 2.4 + v; r.puff(Math.sin(b) * S * .6, -S - Math.cos(b) * S * .3, S * .2, i + v, 2); } r.erode(.72, v, 6); }],
  ] },
  /* 스패너가 부딪힌 쇳소리: 네 갈래 날카로운 섬광 + 튀는 너트 */
  clang: { box: 1.5, frames: [
    [33, (r, S, a, v) => { for (let i = 0; i < 4; i++) r.ray(a + .5 + i * 1.571, 0, S * (i & 1 ? .75 : 1.25), S * .1, 8, 6, .16); r.blob(0, 0, S * .3, S * .3, 8, 7, v); r.outline(); }],
    [33, (r, S, a, v) => { for (let i = 0; i < 8; i++) r.ray(a + .5 + i * .785, S * .08, S * (i & 1 ? .7 : 1.3), S * .11, 8, 4, .3); r.blob(0, 0, S * .34, S * .32, 8, 6, v, .3); r.outline(); }],
    [42, (r, S, a, v) => { for (let i = 0; i < 8; i++) r.ray(a + .5 + i * .785, S * .55, S * (i & 1 ? .85 : 1.4), S * .06, 6, 3, .4); r.outline(); embers(r, S, a, v, .28, 12, 3.4, 3.2, 8, 3); }],
    [50, (r, S, a, v) => { embers(r, S, a, v, .46, 14, 3.4, 3.2, 8, 3); }], [66, (r, S, a, v) => { embers(r, S, a, v, .72, 14, 3.4, 3.2, 6, 2); }],
  ] },
  /* 전격탄: 한 점으로 오므라들었다가 가지 번개로 터진다. 장면마다 번개 길이 다르다 */
  jolt: { box: 1.7, frames: [
    [33, (r, S, a, v) => { for (let i = 0; i < 8; i++) r.ray(i * .785 + v, S * .35, S * .95, S * .05, 5, 7, .85); r.blob(0, 0, S * .2, S * .2, 8, 8, v); r.outline(); }],
    ...[0, 1, 2, 3].map(k => [[42, 42, 50, 58][k], (r, S, a, v) => {
      const n = [7, 6, 5, 3][k];
      for (let i = 0; i < n; i++) { const b = i / n * TAU + v + k * .5, L = S * [1.05, 1.35, 1.45, 1.35][k] * (.75 + .4 * rnd(i + k * 5 + v)), s = k > 1 ? L * [0, 0, .4, .65][k] : 0; r.bolt(Math.sin(b) * s, -Math.cos(b) * s, Math.sin(b) * L, -Math.cos(b) * L, S * [.075, .055, .035, .02][k], [8, 8, 7, 5][k], [5, 5, 4, 3][k], i * 13 + k * 57 + v * 7, k < 2 ? 1 : 0); }
      if (k < 2) { r.blob(0, 0, S * [.34, .22][k], S * [.32, .2][k], 8, 6, v + k, .35); r.outline(); }
    }]),
  ] },
  /* 부대 몸에 붙어 튀는 잔전기(되풀이) */
  crackle: { box: .9, loop: true, frames: [0, 1, 2].map(k => [50, (r, S, a, v) => { for (let i = 0; i < 2; i++) { const b = i * 2.6 + k * 1.9 + v; r.bolt(-Math.sin(b) * S * .35, Math.cos(b) * S * .3, Math.sin(b) * S * .6, -Math.cos(b) * S * .6, S * .035, 8, 5, k * 19 + i * 7 + v, 0); } r.outline(); }]) },
  /* 음파에 맞은 자리: 깨진 화면처럼 가로로 어긋난 네모 조각 */
  glitch: { box: 1.15, frames: [0, 1, 2, 3].map(k => [[33, 42, 50, 58][k], (r, S, a, v) => {
    const n = [5, 9, 8, 5][k];
    for (let i = 0; i < n; i++) {
      const y = (i / (n - 1 || 1) - .5) * S * [.7, 1.3, 1.5, 1.6][k], off = (rnd(i * 5 + k * 11 + v) - .5) * S * [.3, .9, 1.4, 1.7][k], w = S * [.75, .6, .34, .16][k] * (.5 + .9 * rnd(i * 3 + k + v)), h = Math.max(2, S * [.09, .1, .07, .05][k]);
      for (let q = 0; q < h; q++) for (let x = -w / 2; x < w / 2; x++) r.put(off + x, y + q, k < 2 ? (q < h * .4 ? 8 : 6) : q < h * .5 ? 6 : 4);
    }
    if (!k) r.blob(0, 0, S * .3, S * .3, 8, 7, v); if (k < 3) r.outline();
  }]) },
  /* 가시 덩굴: 흙을 뚫고 솟아 휘감고, 버티다가, 말라 부서진다 */
  vine: { box: 2, frames: [0, 1, 2, 3, 4, 5, 6].map(k => [[42, 42, 58, 110, 110, 90, 90][k], (r, S, a, v) => {
    const H = S * (1.15 + .5 * rnd(v * 3)) * [.34, .78, 1.1, 1, 1.03, 1, .96][k], side = v & 1 ? -1 : 1, sway = [0, .05, .3, .1, .22, .15, .1][k], n = Math.ceil(H * 2.2), dry = k > 4;
    const at = u => { const c = u < .62 ? 0 : (u - .62) / .38; return [side * S * (.2 * Math.sin(u * 4.4 + sway) + .5 * u * u - .55 * c * c * c), -H * (u - .62 * c * c)]; };   // 끝이 안으로 말린다
    for (let i = 0; i <= n; i++) {
      const u = i / n, [x, y] = at(u), t = S * .1 * Math.pow(1 - u, .7) + 1.2;
      for (let q = -t; q <= t; q++) for (let j = 0; j < 2; j++) { const e = q / t; r.set(x + q, y + j, e < -.4 ? 4 : e < .35 ? 3 : 2); }
    }
    for (let i = 1; i < 8; i++) {
      const u = i / 9, [x, y] = at(u), d = i & 1 ? 1 : -1, L = S * .19 * (1.1 - u * .5);
      if (i % 3) for (let q = 0; q < L; q++) { const w = (1 - q / L) * S * .05; for (let j = -w; j <= w; j++) r.set(x + d * (S * .07 + q * .85), y - q * .5 + j, q > L * .55 ? 8 : 4); }   // 가시
      else if (k > 1 && !dry) for (let q = 0; q <= L * 1.7; q++) { const w = Math.sin(q / (L * 1.7) * Math.PI) * L * .42; for (let j = -w; j <= w; j++) r.set(x + d * q, y - q * .45 + j, Math.abs(j) < 1 ? 5 : j < 0 ? 7 : 6); }   // 잎
    }
    if (k > 1 && !dry && v > 2) { const [x, y] = at(.62), R = S * .11; for (let i = 0; i < 5; i++) r.shape(R, R, (p, q) => Math.hypot(p, q) <= R * .85 ? 8 : 0, x + Math.sin(i * 1.257) * R, y - Math.cos(i * 1.257) * R); r.shape(R, R, (p, q) => Math.hypot(p, q) <= R * .6 ? 4 : 0, x, y); }   // 큰 기술에만 흰 꽃
    r.outline(); if (dry) r.erode([.35, .75][k - 5], v, 5);
    if (k < 6) for (let i = 0; i < 5; i++) r.puff((i / 2 - 1) * S * .3 * [.7, 1, 1.15, 1.1, 1.05, 1][k], -S * .02 * (i & 1), S * .12 * [1.1, 1.2, 1, .9, .9, .7][k], i + v, k > 3 ? 1 : 0);   // 뚫린 흙
    if (k < 3) for (let i = 0; i < 9; i++) { const b = (rnd(i + v * 5) - .5) * 2.4, d = S * [.45, .8, 1][k] * (.5 + .7 * rnd(i * 3)); r.bit(Math.sin(b) * d, -Math.cos(b) * d * .9 + S * .25 * k * k * .3, 3 - (k > 1), 11, 9); }
  }]) },
  /* 침식 덫: 바닥 이빨이 벌어져 있다가 한순간에 물린다 */
  snare: { box: 2.6, frames: [0, 1, 2, 3, 4, 5].map(k => [[42, 42, 42, 58, 66, 75][k], (r, S, a, v) => {
    const R = S * [2.15, 1.8, 1.15, 1.05, 1, .95][k], n = 13;
    if (k < 5) for (let i = 0; i < n; i++) {
      const b = i / n * TAU, x = Math.cos(b) * R, y = Math.sin(b) * R * .42, L = S * [.42, .5, .72, .62, .5][k], lean = k > 1 ? -.62 : .22;
      for (let q = 0; q <= L; q++) { const u = q / L, w = S * .13 * (1 - u); for (let j = -w; j <= w; j++) r.put(x + Math.cos(b) * lean * q + j, y - q * .95 + Math.sin(b) * lean * q * .4, u > .72 ? 8 : j < -w * .2 ? 5 : j > w * .5 ? 3 : 4); }
    }
    if (k < 3) r.arc(R, S * .1, 0, Math.PI, 6, 6, v + 1, .12, 0, 0, .42);
    if (k > 1 && k < 5) { star(r, S * [0, 0, 1, 1.15, 1.1][k], 0, v, [0, 0, 0, .4, .9][k], [0, 0, .95, 1.3, 1.4][k], [0, 0, .15, .09, .05][k], [0, 0, 8, 7, 6][k], 4, .3); if (k === 2) r.blob(0, -S * .2, S * .42, S * .3, 8, 7, v, .3); }
    r.outline(); if (k > 3) r.erode([.35, .7][k - 4], v, 6); if (k > 1) embers(r, S * 1.3, 0, v, .2 + (k - 2) * .18, 14, 4, 3, 8, 3);
  }]) },
  /* 무전 신호: 안테나에서 한 칸씩 켜지는 세 겹 호 */
  signal: { box: 1.7, frames: [0, 1, 2, 3, 4].map(k => [66, (r, S, a, v) => { for (let i = 0; i < 3; i++) if (k >= i && k < i + 3) for (const d of [-1, 1]) r.arc(S * (.55 + i * .42), S * .13, d * 1.05, .5, k === i ? 8 : 6, k === i ? 6 : 4); if (k < 3) r.blob(0, 0, S * .13, S * .13, 8, 7); r.outline(); if (k > 2) r.erode(.3, k, 5); }]) },
  /* 회복 십자: 톡 튀어나와 반짝이고 가루가 된다 */
  cross: { box: .62, frames: [0, 1, 2, 3, 4, 5].map(k => [[42, 50, 90, 60, 60, 80][k], (r, S, a, v) => {
    const A = S * [.2, .46, .38, .38, .38, .36][k], b = A * .36;
    r.shape(A, A, (x, y) => Math.abs(x) <= b || Math.abs(y) <= b ? (k < 2 ? 8 : [3, 4].includes(k) && Math.abs(x + y - (k - 3.5) * A) < A * .22 ? 8 : (x <= -b + 1 && Math.abs(y) > b || y <= -A + 2 || y <= -b + 1 && Math.abs(x) > b) ? 6 : (y >= A - 2 || x >= b - 1 && Math.abs(y) > b || y >= b - 1 && Math.abs(x) > b) ? 3 : 5) : 0);
    r.outline(); r.outline(); if (k === 5) r.erode(.6, v, 4);
  }]) },
  /* 음표: 박자에 맞춰 통통 */
  note: { box: .7, loop: true, frames: [0, 1].map(k => [150, (r, S, a, v) => {
    const t = k ? .12 : -.12, h = S * .62, R = S * .15, put = (x, y, c) => r.set(x + t * -y, y, c), stem = (x) => { for (let y = 0; y <= h; y++) for (let q = 0; q < S * .07; q++) put(x + q, -y + S * .2, 5); };
    const head = x => r.shape(R * 1.3, R, (p, q) => Math.hypot(p / (R * 1.25), q / (R * .9)) <= 1 ? (q < -R * .2 ? 7 : p > R * .3 ? 4 : 5) : 0, x + t * -S * .2, S * .2);
    if (v) { head(-S * .27); head(S * .2); stem(-S * .15); stem(S * .32); for (let x = -S * .15; x < S * .39; x++) for (let y = 0; y < S * .15; y++) put(x, -h + S * .2 + y - x * .12, y < 2 ? 7 : 5); }
    else { head(-S * .1); stem(S * .03); for (let q = 0; q < S * .3; q++) for (let y = 0; y < S * .14; y++) put(S * .06 + q, -h + S * .2 + y + q * .6, y < 2 ? 7 : 5); }
    r.outline(); r.outline();
  }]) },
  /* 동전: 여섯 장으로 도는 한 바퀴 */
  coin: { box: .36, loop: true, frames: [1, .78, .4, .12, .4, .78].map((c, k) => [50, (r, S) => {
    const R = S * .26, W = Math.max(1.5, R * c), T = (1 - c) * R * .28 * (k > 3 ? -1 : 1);
    r.shape(R + 2, R + 1, (x, y) => Math.hypot(x / W, y / R) <= 1 ? 2 : 0, T, 0);
    r.shape(R + 1, R + 1, (x, y) => { const d = Math.hypot(x / W, y / R); return d > 1 ? 0 : d > .78 ? (-x / W - y / R > .5 ? 5 : 3) : c > .3 && Math.abs(x) < W * .16 && Math.abs(y) < R * .45 ? 2 : -x / W - y / R > .62 ? 6 : 4; });
    r.outline();
  }]) },
  /* 서류 한 장: 펄럭이며 뒤집힌다. 앞면에만 글줄과 도장 */
  paper: { box: .42, loop: true, frames: [0, 1, 2, 3, 4, 5].map(k => [66, (r, S, a, v) => {
    const f = k / 6 * TAU, w = S * .21, h = S * .28, tilt = .5 * Math.sin(f + v), sq = Math.max(.16, Math.abs(Math.cos(f))), front = Math.cos(f) > 0, c = Math.cos(tilt), s = Math.sin(tilt);
    r.shape(S * .4, S * .4, (x, y) => { const p = (x * c + y * s) / w, q = (-x * s + y * c) / (h * sq); if (Math.abs(p) > 1 || Math.abs(q) > 1) return 0; if (!front) return q > .2 ? 2 : 3; if (p > .2 && q > .35 && p < .8 && q < .85 && sq > .5) return 6; return Math.abs(q + .55) < .1 && Math.abs(p) < .7 || Math.abs(q + .1) < .1 && Math.abs(p) < .7 ? 5 : p < -.8 ? 3 : 4; });
    r.outline();
  }]) },
  /* 스패너: 방향마다 새로 깎는다(그림을 돌리면 도트가 뭉개진다). 원점 = 머리 */
  spanner: { box: 1.75, turn: .4, frames: [[999, (r, S, a) => {
    const sx = Math.sin(a), sy = -Math.cos(a), R = S * .34, L = S * 1.55;
    r.shape(L + R, L + R, (x, y) => {
      const u = x * sx + y * sy, q = x * -sy + y * sx, lit = q < 0;   // u: 머리 쪽 +, q: 옆
      const d = Math.hypot(u, q); if (d < R) { if (u > R * .05 && Math.abs(q) < R * .34) return 0; return d > R * .8 ? (lit ? 5 : 2) : lit ? 4 : 3; }
      if (u < 0 && u > -L && Math.abs(q) < S * (u < -L * .62 ? .115 : .085)) return u < -L * .62 ? (lit ? 7 : 6) : Math.abs(q) < S * .02 ? 2 : lit ? 5 : 3;
      return 0;
    });
    r.outline(); r.outline();
  }]] },
  /* 박격포탄: 아래로 꽂히는 작은 포탄 */
  shell: { box: .5, frames: [[999, (r, S) => { const w = S * .13, h = S * .3; r.shape(w * 1.8, h * 1.3, (x, y) => { const u = y / h; if (u < -.62 && u > -1.1) return Math.abs(x) < w * 1.4 && Math.abs(x) > w * .35 ? 2 : 0; const k = w * Math.sqrt(Math.max(0, 1 - Math.max(0, u) ** 2)); return u >= -.7 && u <= 1 && Math.abs(x) <= k ? (u > -.1 && u < .12 ? 7 : x < -w * .25 ? 5 : x > w * .4 ? 2 : 3) : 0; }); r.outline(); }]] },
  /* 결재 도장: 쾅 찍히고, 잉크가 튀고, 마른다 */
  seal: { box: 1.5, frames: [0, 1, 2, 3, 4].map(k => [[42, 42, 240, 80, 80][k], (r, S, a, v) => {
    const R = S * [1.25, .84, .92, .92, .92][k], sq = .62, worn = (x, y) => rnd(Math.floor(x / 4) * 3.1 + Math.floor(y / 4) * 17.7) < .1;
    r.shape(R, R, (x, y) => {
      y /= sq; const d = Math.hypot(x, y) / R; if (d > 1 || worn(x, y)) return 0; const u = x / R, w = y / R, tick = u < -.08 ? Math.abs(w - .18 - (u + .08) * 1.05) : Math.abs(w - .18 + (u + .08) * 1.25);
      return d > .84 || d > .7 && d < .75 || tick < .15 && u > -.46 && u < .5 ? (k < 2 ? 4 : 3) : 0;
    });
    if (k < 2) r.outline(2); if (k > 0 && k < 3) for (let i = 0; i < 12; i++) { const b = i * .524 + v, d = R * (1.12 + .3 * rnd(i)) * (k > 1 ? 1.1 : 1); r.bit(Math.cos(b) * d, Math.sin(b) * d * sq, 2 + (i % 3 === 0), 3, 2); }
    if (k > 2) r.erode([.35, .72][k - 3], v, 5);
  }]) },
});
