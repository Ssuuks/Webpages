/* 밤 행렬에 홀려 따라오는 주민의 걷는 도트. 그림은 tools/folk-sheet.py가 만든다(세 사람 × 여덟 걸음, 한 칸 64px).
   좀비와 헷갈리지 않게 살구색 피부 · 여민 옷 · 손에 든 등불로 그리고, 군복 색과 의미 색(빨강 · 게이트 파랑)은 쓰지 않는다. */
export const FOLK_SHEET = './assets/pix/folk-walk.webp';
export const FOLK_LOOKS = 3;
export const FOLK_FRAMES = 8;
export const FOLK_CELL = 64;
/** 칸 안에서 발이 닿는 줄과 머리끝까지의 키(px). */
export const FOLK_FOOT = 62;
export const FOLK_TALL = 52;
/** 한 무리의 i번째 사람이 지금 그릴 칸(px). 사람마다 생김새와 걸음이 어긋난다. */
export function folkCell(group, i, step) {
  return { sx: ((step + i * 3) % FOLK_FRAMES) * FOLK_CELL, sy: ((group + i) % FOLK_LOOKS) * FOLK_CELL };
}
