// What the drawing tests measure with: colour distance, the meaning colours a field must not look like,
// and the frame order of the boss sheets.
import { rgb } from '../../assets/pix/raster.js';
/* sRGB 색 → L*a*b* */
export function lab(h) {
  const [r8, g8, b8] = rgb(h);
  const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  const r = lin(r8), g = lin(g8), b = lin(b8);
  const X = (r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047;
  const Y = r * 0.2126 + g * 0.7152 + b * 0.0722;
  const Z = (r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}
/* 두 색이 얼마나 달라 보이나(ΔE 76) */
export function deltaE(a, b) {
  const A = lab(a), B = lab(b);
  return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]);
}
/* 게이트 · 의미 색: 파랑 = 좋음, 빨강 = 나쁨. 땅 · 연석은 이 색들과 ΔE 20 이상 떨어져야 한다. */
export const SEMANTIC = {
  good: ['#6CC0FF', '#3E8BEA', '#2B5EB8', '#4FA3FF'],
  bad: ['#FF5D5D', '#E8384F', '#A92644', '#FF6B5B'],
};
export const BIOME_GROUND_KEYS = ['ground', 'ground2', 'road', 'road2', 'curbA', 'curbB'];
export const BOSS_POSE_NAMES = ['walk0', 'walk1', 'walk2', 'walk3', 'windup', 'slam', 'roar0', 'roar1', 'stomp0', 'stomp1', 'dead'];
