/* 무한모드 2단계 장애물 도트(단계 해금 기획서 4절): 폭발 드럼통(선 통 · 굴러오는 누운 통) · 낙석 바위 · 지뢰 · 방패 정예의 방패.
   art.js를 가져오지 않는 그림 모듈 — SHEETS·WORLD_H에 펼쳐 부팅 때 함께 굽는다(작다). 장갑문·폭발 반경·잔해는 렌더러가 도형으로 그린다(실제 폭 그대로).
   - 드럼통: 빨간 통 + 노란 위험 마름모(길가 소품 'barrel'의 주황 통과 한눈에 다르게). 그린 폭(13px)이 맞는 폭(core OBST.drum.w — x0~x1 0.9m)에 맞는 키(WORLD_H.drum).
     둘째 장은 마름모만 밝다 — 천천히 깜박여 '쏠 것'으로 눈에 띄게(터질 것처럼 불붙은 모양은 아니다: 쏘거나 닿아야 터진다).
   - 방패: 졸개 몸 앞(카메라 쪽 — 좀비는 분대를 보고 온다)에 드는 철판 방패, 테두리는 정예 표식 색(청록 OBSTACLES.shield.color).
     몸(졸개 격자 8~12줄)과 턱까지만 가리는 키(6줄) — 눈(4~5줄)이 방패 위로 보여 '방패 든 좀비'로 읽힌다(얼굴까지 덮으면 청록 판때기만 보인다). 자리는 render.js shieldAt */
const K = '#2B1D2E';
const DRUM_PAL = { r: '#E8384F', R: '#FF6B5B', d: '#A92644', D: '#6E1A33', w: '#FFC2B3', g: '#C9CED6', G: '#596277', y: '#FFD84A', K };
const drum = (lit) => [
  '...ddddddd...',
  '.dRRRRRRRRRd.',
  'dRRwRRRRgGRRd',
  'dRRRRRRRRRRRd',
  'DDDDDDDDDDDDD',
  'rRwrrrrrrrrdd',
  'DDDDDDDDDDDDD',
  'rRrrrryrrrrdd',
  'rRrrryKyrrrdd',
  'rRrryKKKyrrdd',
  'rRrrryKyrrrdd',
  'rRrrrryrrrrdd',
  'DDDDDDDDDDDDD',
  'rRrrrrrrrrrdd',
  '.ddddddddddd.',
].map((row) => (lit ? row.replace(/y/g, 'Y') : row));

/* 94절 굴러오는 드럼통(prop.roll): 옆으로 누운 통을 앞에서 본 꼴 — 13×9(누운 통의 지름 0.6m, 폭은 선 통과 같은 0.87m).
   양 끝은 회색 뚜껑 테두리(옆으로 누웠다는 표시), 세로 띠 둘은 통의 테(선 통의 가로 테가 누운 것), 가운데 칸의 노란 위험 띠가
   네 장에 걸쳐 한 줄씩 아래로 흘러 '이쪽으로 구른다'(굴러온 거리로 장을 고른다 — render.js). 하얀 빛 한 점은 돌지 않는다(빛은 그대로) */
const ROLL_SHADE = ['d', 'R', 'R', 'r', 'r', 'r', 'd', 'd', 'D'];
const ROLL_HOOP = { R: 'd', r: 'D', d: 'D', D: 'K' };
const drumRoll = (f) => ROLL_SHADE.map((c, y) => {
  const hoop = ROLL_HOOP[c], end = c === 'R' || c === 'r' ? 'g' : 'G';
  const band = (y - f + 8) % 4 === 0;   // 위험 띠(4줄마다 하나 — 장마다 한 줄 아래로)
  const yl = c === 'd' || c === 'D' ? 'o' : 'y';   // 그늘진 아래쪽은 어두운 노랑
  const mid = band ? (y === 0 || y === 8 ? yl.repeat(5) : yl + yl + 'K' + yl + yl) : c.repeat(5);
  let row = end + c + c + hoop + mid + hoop + c + c + end;
  if (y === 2) row = row.slice(0, 1) + 'w' + row.slice(2);   // 돌지 않는 빛
  if (y === 0 || y === 8) row = '.' + row.slice(1, 12) + '.';
  return row;
});

/* 94절 낙석(TRAP3.rock — 반지름 1.2m): 금 간 큰 바위, 22×15(그린 폭 ≈ 1.5m). 위 왼쪽 빛, 아래 오른쪽 그늘, 금 두 줄.
   그림자 예고(st 1)의 끝에 하늘에서 떨어지고(render.js), 떨어진 뒤(st 2)에는 길에 남는다 */
const ROCK_PAL = { a: '#E2D8D0', b: '#B8ACA6', c: '#8A7F86', d: '#5E5560', K: '#3A3240' };
const boulder = { w: 22, h: 15, ops: [
  ['ell', 7, 8.5, 6.5, 5.5, 'c'], ['ell', 14, 7.5, 7.5, 6.5, 'c'], ['ell', 11, 10.5, 10.5, 4.3, 'c'],
  ['ell*', 15, 12, 9, 3.6, 'd'], ['ell*', 19, 9, 3, 5, 'd'],
  ['ell*', 8, 5.5, 5, 3, 'b'], ['ell*', 13, 3.5, 4, 2, 'b'], ['px', 6, 4, 'a'], ['px', 7, 4, 'a'], ['px', 12, 2, 'a'], ['px', 5, 5, 'a'],
  ['line', 12, 3, 10, 7, 'K'], ['line', 10, 7, 13, 11, 'K'], ['line', 13, 11, 12, 13, 'K'], ['line', 5, 9, 7, 11, 'd'], ['line', 16, 6, 18, 8, 'd'],
] };
/* 94절 지뢰(TRAP3.mine): 납작한 쇠 원판(옆 줄무늬 테) + 가운데 뇌관. [0] 빨간 불이 켜짐, [1] 꺼짐 — 깜박인다. 11×5 */
const MINE_PAL = { p: '#2E3138', g: '#8A909C', W: '#C9CED6', G: '#5A606C', R: '#FF5A36', r: '#7A2A20' };
const mine = (lit) => [
  '...pRRRp...',
  '..ggggggg..',
  '.gWgggggggG',
  'GGgGgGgGgGG',
  '.GGGGGGGGG.',
].map((row) => (lit ? row : row.replace(/R/g, 'r')));

const SHIELD_PAL = { t: '#3FE0D0', T: '#1F8F86', Z: '#9AA2B0', z: '#E8ECF2', G: '#596277', K };

export const OBST_SHEETS = {
  /* 폭발 드럼통(prop.kind 'drum'): 13×15 → 외곽선 15×17. [0] 보통, [1] 위험 마름모가 밝다 */
  drum: { pal: { ...DRUM_PAL, Y: '#FFF09A' }, frames: [drum(false), drum(true)], lod: [1, 0.75, 0.5], flash: true, detail: ['y', 'Y', 'K'] },
  /* 94절 굴러오는 드럼통: 13×9 → 외곽선 15×11, 네 장(위험 띠가 한 줄씩 아래로) */
  drumRoll: { pal: { ...DRUM_PAL, o: '#C2922A' }, frames: [0, 1, 2, 3].map(drumRoll), lod: [1, 0.75, 0.5], flash: true, detail: ['y', 'K', 'w'] },
  /* 94절 낙석 바위: 22×15 → 외곽선 24×17 */
  boulder: { pal: ROCK_PAL, frames: [boulder], lod: [1, 0.75, 0.5], detail: ['K', 'a'] },
  /* 94절 지뢰: 11×5 → 외곽선 13×7, 두 장(불 켜짐 · 꺼짐) */
  landmine: { pal: MINE_PAL, frames: [mine(true), mine(false)], lod: [1, 0.75, 0.5], detail: ['R', 'r', 'p'] },
  /* 방패 정예(foe.elite 'shield')의 방패: 7×6 → 외곽선 9×8. 청록 테두리, 철판(왼쪽 위 빛), 가운데 청록 세로 띠(멀리서 줄여도 남는 표식), 아래가 뾰족한 방패꼴 */
  riotShield: { pal: SHIELD_PAL, frames: [[
    'ttttttt',
    'tzZTZZt',
    'tZZTZZt',
    'tZZTZGt',
    '.tZTGt.',
    '..ttt..',
  ]], lod: [1, 0.75, 0.5], flash: true, detail: ['t', 'T'] },
};
/* 세계 키(m — 축소 단계 고르기): 드럼통 1.0m(그린 폭 13px = 0.87m ≈ 맞는 폭 0.9m, 분대 앞 5m쯤에서 원래 크기). 방패는 든 좀비의 축소 단계를 따른다 */
export const OBST_WORLD_H = { drum: 1.0, drumRoll: 0.6, boulder: 1.0, landmine: 0.33 };   // 94절: 누운 통은 지름 0.6m(9줄 — 선 통과 같은 1px = 0.067m)
