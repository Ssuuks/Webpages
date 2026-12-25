/* 밤 행렬에 홀려 따라오는 주민의 작은 도트(임시 그림 — 아트 납품이 오면 바꾼다). DOM 없음.
   좀비와 헷갈리지 않게: 살구색 피부 · 밝은 옷 · 손에 든 등불. 의미 색(빨강 · 게이트 파랑)은 옷에 쓰지 않는다. */
import { Raster, outline } from './raster.js';

const LOOKS = Object.freeze([
  { hair: '#6B4630', hairHi: '#8C6242', top: '#E7D9B8', topLo: '#BFA98A', leg: '#4E5270' },
  { hair: '#C9C2B8', hairHi: '#E6E0D6', top: '#8FB98A', topLo: '#66906A', leg: '#5A4638' },
  { hair: '#3B2C2A', hairHi: '#5B4643', top: '#D9A05B', topLo: '#AF7A3E', leg: '#3F4A63' },
]);
export const FOLK_LOOKS = LOOKS.length;
export const FOLK_FRAMES = 2;
/** 주민 한 명의 걷는 그림(생김새 look, 걸음 frame). */
export function folkRaster(look, frame) {
  const c = LOOKS[look % LOOKS.length], R = new Raster(16, 20), up = frame ? 1 : 0;
  R.rect(5, 2 + up, 6, 3, c.hair); R.rect(6, 2 + up, 3, 1, c.hairHi);
  R.rect(5, 5 + up, 6, 4, '#F2C9A0'); R.rect(5, 5 + up, 1, 2, c.hair); R.rect(10, 5 + up, 1, 2, c.hair);
  R.px(7, 7 + up, '#3A2A30'); R.px(9, 7 + up, '#3A2A30'); R.rect(6, 8 + up, 4, 1, '#D9A883');
  R.rect(4, 9 + up, 8, 5, c.top); R.rect(4, 12 + up, 8, 2, c.topLo); R.rect(3, 10 + up, 1, 3, c.topLo);
  R.rect(12, 10 + up, 1, 2, '#F2C9A0');
  if (frame) { R.rect(5, 15, 2, 2, c.leg); R.rect(9, 15, 2, 3, c.leg); } else { R.rect(5, 14, 2, 4, c.leg); R.rect(9, 14, 2, 3, c.leg); }
  R.rect(12, 12 + up, 2, 1, '#7A5A34'); R.rect(12, 13 + up, 2, 3, '#FFE9A0'); R.px(12, 14 + up, '#FFF8DC');
  return outline(R, '#241A2C');
}
