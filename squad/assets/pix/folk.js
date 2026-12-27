/* 밤 행렬에 홀려 따라오는 주민의 걷는 도트(세 사람 × 여덟 걸음, 한 칸 64px).
   승인 원화: art-concepts/bg3-sd-roster-v2/engine-pilots/folk-band-review/manifest.json.
   살구색 피부 · 밝은 민간복 · 손에 든 등불로 좀비와 구분한다. */
export const FOLK_SHEET = './assets/pix/folk-walk.webp';
export const FOLK_LOOKS = 3;
export const FOLK_FRAMES = 8;
export const FOLK_CELL = 64;
/** 칸 안에서 발이 닿는 줄과 머리끝까지의 키(px). */
export const FOLK_FOOT = 62;
export const FOLK_TALL = 52;
export const FOLK_DISPLAY_SCALE = 0.95;
/** 주민의 이동은 정보 전달용 동작이다. 움직임 줄이기는 걸음만 조금 느리게 표시한다. */
export const folkWalkStep = (t,reduce=false) => Math.floor(t*(reduce?6:9));
/** 한 무리의 i번째 사람이 지금 그릴 칸(px). 사람마다 생김새와 걸음이 어긋난다. */
export function folkCell(group, i, step) {
  return { sx: ((step + i * 3) % FOLK_FRAMES) * FOLK_CELL, sy: ((group + i) % FOLK_LOOKS) * FOLK_CELL };
}
