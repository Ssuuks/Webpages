/* 마을 월드(단계 1.6) — 사람이 사는 거점. 판 규칙 · 저장은 건드리지 않고 화면(townview.js)이 넘겨 준 값으로 그리기만 한다.
   표(DOM 없음 — 시험이 읽는다)와 그리기(createTownWorld)를 나눈다. 좌표는 모두 세계 단위(WORLD_W × WORLD_H) — 화면 크기와 상관없고,
   카메라(굴리는 판)가 세계의 한 부분을 보여 준다.
     - 공간: 남쪽 성문에서 굽은 큰길이 광장을 지나 본부 언덕까지. 서쪽 주거(숙소 · 집 · 빨랫줄 · 텃밭 · 연못), 동쪽 군사(훈련장 · 무전탑),
       남동 작업(대장간 · 무기고), 성문 곁 보급창. 성벽 밖은 전쟁의 흔적(웅덩이 · 부서진 차 · 철조망)과, 밤이면 어슬렁대는 좀비.
     - 단계: 천막과 바리케이드(피난 캠프) → 목책 · 오두막 · 흙길(고갯마을) → 돌벽 · 돌집 · 시장 · 돌길(고갯읍) → 강철 보강 · 탐조등 · 큰 광장(고갯성).
     - 사람: 맡은 일이 있는 사람(대장장이 · 훈련병 · 통신병 · 경비 · 짐꾼 · 상인)과 주민(주민 수만큼), 함께하는 동료(뭉치 · 보리 · 나비).
       모두 길(NODES · ROADS)을 따라 걷고, 자리(STATIONS)에서 일한다(망치질 · 허수아비 치기 · 게시판 보기 · 이야기 · 앉아 쉬기 · 집에 들어가기).
     - 때: 출격 날짜(town.js dayPhase)로 낮 → 노을 → 밤 → 새벽. 노을 · 밤엔 창 · 가로등 · 화덕이 켜진다.
   그림: 큰 건물 · 일부 소품은 AI 시트 아틀라스(townart.js), 집 · 천막 · 생활 소품 · 벽은 코드 도트(pix/townprops.js), 동료는 영웅 뒷모습 시트. */
import { SPRITES, ATLAS_SRC } from './townart.js';
import { propRaster, PROPS } from './pix/townprops.js';
import { frameRaster, outline } from './pix/raster.js';
import { HEROINE_SHEETS, OUT as HERO_OUT } from './pix/heroines.js';
import { SHEETS } from './pix/art.js';

export const WORLD_W = 560;
export const WORLD_H = 1000;
export const HORIZON = 150;
export const TIER_ORDER = ['tent', 'wood', 'stone', 'steel'];
export const MAX_FOLK = 14;

/* ---------- 길 ---------- */
export const NODES = {
  out: [280, 1000], gate: [280, 902], m1: [274, 846], m2: [262, 784], m3: [266, 718], ps: [270, 652], pc: [272, 606], pn: [282, 566],
  m4: [294, 506], m5: [300, 452], hq: [300, 408],
  pe: [322, 612], e1: [364, 596], e2: [404, 566], e3: [440, 532], e4: [468, 474], e5: [488, 430], n1: [380, 452],
  w1: [322, 730], w2: [366, 750], w3: [426, 776], w4: [470, 818],
  pw: [224, 612], r1: [184, 598], r2: [148, 580], r3: [106, 516], r4: [86, 458], a1: [236, 504], a2: [176, 494],
  r5: [172, 666], r6: [136, 720], r7: [104, 776], d1: [214, 814], d2: [180, 842],
  y1: [440, 600], y2: [492, 600],
  g1: [330, 868],   // 수비대 막사 문(단계 5)
  f1: [234, 870],   // 방어 시설 문(단계 6)
};
/* 길: 지나는 마디, 너비, 종류(main 큰길 · lane 골목길 · alley 샛길), 생기는 단계 */
export const ROADS = [
  { a: ['out', 'gate', 'm1', 'm2', 'm3', 'ps', 'pc', 'pn', 'm4', 'm5', 'hq'], w: 15, kind: 'main', from: 0 },
  { a: ['pc', 'pe', 'e1', 'e2', 'e3', 'e4', 'e5'], w: 10, kind: 'lane', from: 0 },
  { a: ['m3', 'w1', 'w2', 'w3', 'w4'], w: 10, kind: 'lane', from: 0 },
  { a: ['pc', 'pw', 'r1', 'r2', 'r3', 'r4'], w: 10, kind: 'lane', from: 0 },
  { a: ['m2', 'd1', 'd2'], w: 11, kind: 'lane', from: 0 },
  { a: ['r1', 'r5', 'r6', 'r7'], w: 8, kind: 'alley', from: 0 },
  { a: ['m4', 'a1', 'a2', 'r3'], w: 7, kind: 'alley', from: 0 },
  { a: ['m5', 'n1', 'e4'], w: 7, kind: 'alley', from: 2 },
  { a: ['e2', 'y1', 'y2'], w: 8, kind: 'alley', from: 0 },
  { a: ['m1', 'g1'], w: 8, kind: 'alley', from: 0 },   // 성문 옆 수비대 막사(단계 5)
  { a: ['m1', 'f1'], w: 8, kind: 'alley', from: 0 },   // 성문 서쪽 방어 시설(단계 6)
];
/* 광장(모양은 타원 + 굽을 때 흔들림) */
export const PLAZA = { x: 272, y: 608, rx: 66, ry: 40 };
/* 본부 언덕(평평한 단) · 무전탑 둔덕 */
export const TERRACE = { x0: 206, x1: 394, y0: 296, y1: 414, face: 12 };
export const KNOLL = { x: 494, y: 404, rx: 44, ry: 22 };
/* 성벽(닫힌 다각형 — 성문 자리 gap에서 끊긴다) */
export const WALL = [[262, 900], [196, 896], [122, 884], [62, 850], [32, 780], [24, 670], [26, 550], [34, 430], [50, 316], [88, 244], [168, 214], [280, 204], [392, 212], [474, 236], [522, 292], [538, 410], [540, 548], [534, 686], [514, 796], [462, 866], [380, 894], [298, 900]];
export const GATE = { x: 280, y: 904, w: 36 };

/* ---------- 건물 ---------- */
/* 자리(그림 아래 가운데) · 문(길 마디) */
export const SPOTS = {
  hq: { x: 300, y: 398, door: 'hq' },
  radio: { x: 496, y: 412, door: 'e5' },
  camp: { x: 452, y: 524, door: 'e3' },
  forge: { x: 386, y: 744, door: 'w2' },
  armory: { x: 480, y: 812, door: 'w4' },
  lodge: { x: 128, y: 570, door: 'r2' },
  depot: { x: 168, y: 840, door: 'd2' },
  guard: { x: 382, y: 864, door: 'g1' },   // 수비대 막사(단계 5): 성문 옆 — 밤 행렬이 오는 쪽
  fort: { x: 196, y: 880, door: 'f1' },    // 방어 시설(단계 6): 성문 서쪽 — 안전모의 공작소 · 시설 칸
};
/* 단계마다 모습: [그림, dx, dy, 배율, 뒤집기] — 첫째가 몸채. 'p:'로 시작하면 코드 도트(townprops.js), 아니면 AI 아틀라스 */
const P = (s, dx = 0, dy = 0, k = 1, flip = 0) => [s, dx, dy, k, flip];
export const LOOKS = {
  hq: [
    [P('hq0', 0, 0, 1.0), P('p:tentBig', 58, -2), P('p:pole', -52, -4)],
    [P('hq1', 0, 0, 0.92), P('p:pole', -60, -2), P('p:barrel', 54, 0)],
    [P('hq2', 0, 0, 0.86), P('p:pole', -58, 0), P('p:pole', 58, 0)],
    [P('hq3', 0, 0, 0.84), P('p:pole', -66, 0), P('p:pole', 66, 0)],
  ],
  radio: [[P('radio0', 0, 0, 1.1), P('p:sacks', 22, 2)], [P('radio1', 0, 0, 0.9)], [P('radio2', 0, 0, 0.9), P('p:barrel', -26, 0)], [P('radio3', 0, 0, 0.9)]],
  forge: [
    [P('forge0', 0, 0, 1.05), P('p:woodpile', 46, 2)],
    [P('forge1', 0, 0, 0.92), P('p:woodpile', 50, 2), P('p:barrel', -46, 0)],
    [P('forge2', 0, 0, 0.64), P('p:woodpile', 52, 2), P('p:workbench', -52, 2)],
    [P('forge3', 0, 0, 0.6), P('p:woodpile', 54, 2), P('p:workbench', -54, 2), P('p:barrel', -40, 12)],
  ],
  armory: [[P('lab0', 0, 0, 0.86)], [P('lab1', 0, 0, 0.8)], [P('lab2', 0, 0, 0.7), P('crates', -48, 4, 0.7)], [P('lab3', 0, 0, 0.68), P('crates', -50, 4, 0.7)]],
  camp: [
    [P('p:tentG', 0, 0, 1.6), P('sandbag', 40, 4, 0.7)],
    [P('scaffold', -16, 0, 1.25), P('p:tentG', 26, 2, 1.3), P('p:hay', -46, 6)],
    [P('castle', 0, 0, 0.72), P('sandbag', 44, 8, 0.65)],
    [P('castle', 0, 0, 0.82), P('sandbag', 50, 8, 0.7), P('sandbag', -50, 8, 0.7, 1)],
  ],
  depot: [
    [P('stallR', 0, 0, 1.0), P('p:sacks', 44, 4), P('crates', -46, 4, 0.75)],
    [P('stallR', -10, 0, 1.0), P('p:sacks', 40, 4), P('crates', -52, 4, 0.8), P('p:barrel', 54, -6)],
    [P('post', 0, 0, 0.82), P('crates', 50, 6, 0.75), P('p:sacks', -50, 6)],
    [P('post', 0, 0, 0.9), P('crates', 54, 6, 0.8), P('chest', -54, 6, 0.75), P('crate', 62, -6, 0.6)],
  ],
  guard: [
    [P('p:tentG', 0, 0, 1.6), P('sandbag', -46, 4, 0.5), P('p:towerW', 42, 0, 1.0)],
    [P('p:hut2', 0, 0, 1.55), P('sandbag', -52, 4, 0.55), P('p:towerW', 48, 0, 1.1)],
    [P('p:cottage2', 0, 0, 1.45), P('sandbag', -56, 4, 0.6), P('p:towerS', 52, 0, 1.1), P('p:searchlight', 62, 2)],
    [P('p:cottage2', 0, 0, 1.55), P('sandbag', -58, 4, 0.62), P('p:towerS', 56, 0, 1.2), P('p:searchlight', 68, 2), P('p:barrel', -30, 8)],
  ],
  // 방어 시설(단계 6): 아틀라스 그림이 아직 없어 코드 도트(townprops.js)로 — 망루 · 모래주머니 · 탐조등(art-src/town/NEEDS.md에 주문)
  fort: [
    [P('p:towerW', 0, 0, 1.25), P('sandbag', -34, 4, 0.55), P('p:barrel', 30, 6)],
    [P('p:towerW', 0, 0, 1.4), P('sandbag', -38, 4, 0.6), P('sandbag', 38, 4, 0.6, 1)],
    [P('p:towerS', 0, 0, 1.3), P('sandbag', -40, 4, 0.6), P('p:searchlight', 34, 2)],
    [P('p:towerX', 0, 0, 1.35), P('sandbag', -44, 4, 0.62), P('p:searchlight', 38, 2), P('p:barrel', -26, 10)],
  ],
  lodge: [
    [P('p:tentS', -14, 0, 1.5), P('p:tent', 34, -6, 1.1)],
    [P('house', 0, 0, 0.78), P('p:pot', 36, 4)],
    [P('house', 0, 0, 0.86), P('p:pot', 40, 4), P('p:pot2', -40, 4)],
    [P('house', 0, 0, 0.9), P('p:pot', 44, 4), P('p:pot2', -44, 4), P('lamp', 50, 2, 0.7)],
  ],
};
/* 누르는 자리(그림과 따로): [dx, dy(아래 기준 위로), w, h] — 없으면 몸채 그림 상자의 아래 85% */
export const HITS = {};
/* 굴뚝 · 화덕(연기 · 불빛 나는 자리) — 몸채 그림 상자 비율 [x, y](0~1) */
export const SMOKE = { forge: [[0.3, 0.05], [0.42, 0.04], [0.55, 0.12], [0.36, 0.02]], hq: [[0.62, 0.08], [0.6, 0.12], [0.36, 0.1], [0.36, 0.08]] };
export const FIRE = { forge: [[0.46, 0.78], [0.42, 0.62], [0.68, 0.7], [0.48, 0.66]] };

/* ---------- 마을 풍경(단계 from~to) ---------- */
/* 집 자리: 단계마다 집 모습, 주민 수가 늘면 하나씩 선다(need 명 이상 — 돌 단계부터는 모두) */
export const HOUSES = [
  { x: 66, y: 446, need: 0 }, { x: 184, y: 470, need: 0 }, { x: 240, y: 480, need: 40 }, { x: 64, y: 650, need: 90 },
  { x: 214, y: 712, need: 140 }, { x: 122, y: 652, need: 200 }, { x: 336, y: 846, need: 260 },
];
export const HOUSE_LOOK = [['p:tent', 'p:tentS', 'p:tent'], ['p:hut', 'p:hut2', 'p:hut'], ['p:cottage', 'p:hut2', 'p:shop'], ['p:cottage2', 'p:cottage', 'p:shop']];
/* 놓을 것: s 그림, x · y 자리, k 배율, from · to 단계, flip, glow(가로등 머리), anim, flat(땅에 굽는다) */
export const PLACES = [
  // 성 밖 북쪽: 옛 놀이공원 관람차 · 마른 나무
  { s: 'wheel', x: 110, y: 214, k: 0.72 },
  { s: 'treeD', x: 210, y: 190, k: 0.5, flip: 1 }, { s: 'treeD', x: 430, y: 196, k: 0.55 },
  // 성 안 나무 · 덤불
  { s: 'treeP', x: 48, y: 372, k: 0.62, from: 1 }, { s: 'treeD', x: 48, y: 372, k: 0.6, to: 0 },
  { s: 'treeP', x: 518, y: 680, k: 0.6, from: 2 }, { s: 'treeD', x: 514, y: 680, k: 0.6, to: 1 },
  { s: 'p:bush', x: 410, y: 860, from: 1 }, { s: 'p:bush', x: 40, y: 600, from: 1 }, { s: 'p:bushD', x: 520, y: 600, to: 1 },
  { s: 'p:bush', x: 200, y: 420, from: 2 }, { s: 'p:bush', x: 360, y: 640, from: 2 }, { s: 'p:bushD', x: 380, y: 860, to: 0 },
  // 주거: 빨랫줄 · 텃밭 · 연못 가 · 장작
  { s: 'p:laundry0', x: 98, y: 694, anim: 'laundry' },
  { s: 'p:crops', x: 70, y: 812, from: 1, flat: 1 }, { s: 'p:crops', x: 102, y: 812, from: 1, flat: 1 }, { s: 'p:crops4', x: 70, y: 768, from: 2, flat: 1 },
  { s: 'p:dummy0', x: 120, y: 790, from: 1, k: 0.9 },   // 허수아비
  { s: 'p:woodpile', x: 222, y: 478, from: 1 }, { s: 'p:barrel', x: 92, y: 470, from: 1 }, { s: 'p:pot', x: 200, y: 480, from: 2 },
  { s: 'p:bench', x: 62, y: 520, from: 1 }, { s: 'p:hay', x: 150, y: 790, from: 1 },
  { s: 'p:fireRing', x: 100, y: 600, to: 0, flat: 1 }, { s: 'p:cartW', x: 46, y: 708, to: 0 },
  // 광장 둘레
  { s: 'p:board', x: 340, y: 584 },
  { s: 'p:well', x: 226, y: 590, from: 1 },
  { s: 'stallR', x: 224, y: 664, k: 0.72, from: 1 },
  { s: 'stallB', x: 326, y: 664, k: 0.72, from: 2 },
  { s: 'boothStar', x: 204, y: 566, k: 0.5, from: 3 },
  { s: 'p:bench', x: 312, y: 646, from: 1 }, { s: 'p:bench', x: 238, y: 560, from: 2 },
  { s: 'p:barrel', x: 352, y: 664, from: 2 }, { s: 'p:sacks', x: 196, y: 674, from: 1 },
  { s: 'p:signpost', x: 300, y: 700, from: 1 },
  // 가로등(머리가 빛난다)
  { s: 'lamp', x: 246, y: 636, k: 0.7, from: 1, glow: 1 }, { s: 'lamp2', x: 300, y: 582, k: 0.7, from: 1, glow: 1, flip: 1 },
  { s: 'lamp', x: 248, y: 760, k: 0.7, from: 2, glow: 1 }, { s: 'lamp2', x: 290, y: 850, k: 0.7, from: 2, glow: 1, flip: 1 },
  { s: 'lamp', x: 284, y: 470, k: 0.7, from: 2, glow: 1 }, { s: 'lamp2', x: 346, y: 720, k: 0.7, from: 3, glow: 1, flip: 1 },
  { s: 'lamp', x: 160, y: 610, k: 0.7, from: 3, glow: 1 }, { s: 'lamp2', x: 420, y: 588, k: 0.7, from: 3, glow: 1, flip: 1 },
  // 훈련장
  { s: 'p:dummy0', x: 436, y: 616, anim: 'dummy', id: 'd1' }, { s: 'p:dummy0', x: 468, y: 626, anim: 'dummy', id: 'd2', from: 1 }, { s: 'p:dummy0', x: 500, y: 614, anim: 'dummy', id: 'd3', from: 2 },
  { s: 'p:target', x: 516, y: 578, from: 1 }, { s: 'p:hay', x: 410, y: 646, from: 1 }, { s: 'p:workbench', x: 500, y: 650, from: 2 },
  // 작업 · 보급
  { s: 'p:cart', x: 222, y: 852, from: 1 }, { s: 'p:barrel', x: 126, y: 860 }, { s: 'p:sacks', x: 214, y: 868, from: 2 },
  { s: 'p:tires', x: 430, y: 820, to: 1 }, { s: 'p:barrel', x: 420, y: 790, from: 1 },
  // 본부 언덕: 계단 · 깃발
  { s: 'p:stairsW', x: 300, y: 426, to: 1, flat: 1 }, { s: 'p:stairsS', x: 300, y: 428, from: 2, flat: 1 },
  // 성 밖 남쪽: 전쟁의 흔적
  { s: 'p:crater', x: 70, y: 952, flat: 1 }, { s: 'p:crater', x: 430, y: 968, flat: 1 }, { s: 'p:crater', x: 186, y: 984, flat: 1 }, { s: 'p:crater', x: 360, y: 930, flat: 1, to: 1 },
  { s: 'p:wreck', x: 96, y: 936, flip: 1 }, { s: 'p:wreck', x: 476, y: 952 }, { s: 'p:tires', x: 392, y: 930 }, { s: 'p:deadBush', x: 30, y: 920 }, { s: 'p:deadBush', x: 536, y: 940 },
  { s: 'treeD', x: 540, y: 990, k: 0.5 }, { s: 'treeD', x: 16, y: 996, k: 0.55, flip: 1 },
  { s: 'p:wire', x: 150, y: 920, from: 2 }, { s: 'p:wire', x: 176, y: 920, from: 2 }, { s: 'p:wire', x: 384, y: 920, from: 2 }, { s: 'p:wire', x: 410, y: 920, from: 2 },
  { s: 'p:hedgehog', x: 210, y: 954, from: 2 }, { s: 'p:hedgehog', x: 350, y: 958, from: 2 }, { s: 'p:hedgehog', x: 120, y: 970, from: 3 }, { s: 'p:hedgehog', x: 440, y: 990, from: 3 },
  // 피난 캠프: 바리케이드(벽 대신)
  { s: 'sandbag', x: 252, y: 908, k: 0.7, to: 0 }, { s: 'sandbag', x: 310, y: 908, k: 0.7, flip: 1, to: 0 },
  { s: 'p:wreck', x: 150, y: 892, to: 0 }, { s: 'p:wreck', x: 420, y: 884, flip: 1, to: 0 }, { s: 'fenceBroken', x: 76, y: 860, k: 0.8, to: 0 },
  { s: 'fenceBroken', x: 500, y: 830, k: 0.8, flip: 1, to: 0 }, { s: 'p:tires', x: 360, y: 900, to: 0 }, { s: 'sandbag', x: 40, y: 720, k: 0.6, to: 0 },
  { s: 'p:signpost', x: 330, y: 924, to: 1 },
  // 피난 캠프: 빈자리를 메운 천막 · 화덕 · 고물 더미(사람이 몰려 사는 느낌)
  { s: 'p:tentS', x: 130, y: 380, to: 0 }, { s: 'p:tent', x: 420, y: 340, to: 0, flip: 1 }, { s: 'p:tent', x: 160, y: 566, to: 0 },
  { s: 'p:tentS', x: 470, y: 724, to: 0, flip: 1 }, { s: 'p:tent', x: 452, y: 884, to: 0 }, { s: 'p:tentS', x: 92, y: 760, to: 0 },
  { s: 'p:fireRing', x: 430, y: 372, to: 0, flat: 1 }, { s: 'p:pot', x: 436, y: 370, to: 0 }, { s: 'p:pot2', x: 106, y: 600, to: 0 },
  { s: 'p:laundry1', x: 196, y: 404, to: 0 }, { s: 'p:cartW', x: 474, y: 470, to: 0, flip: 1 }, { s: 'p:sacks', x: 452, y: 478, to: 0 },
  { s: 'sandbag', x: 86, y: 322, k: 0.6, to: 0 }, { s: 'sandbag', x: 478, y: 310, k: 0.6, flip: 1, to: 0 }, { s: 'p:wreck', x: 524, y: 520, to: 0 },
  { s: 'p:palisade', x: 44, y: 470, to: 0 }, { s: 'p:palisade', x: 518, y: 640, to: 0 }, { s: 'p:tires', x: 56, y: 812, to: 0 },
  { s: 'p:barrel', x: 404, y: 530, to: 0 }, { s: 'p:deadBush', x: 160, y: 300, to: 0 }, { s: 'p:deadBush', x: 400, y: 450, to: 0 },
  // 나무 단계부터: 빈 곳에 생활 소품 · 나무
  { s: 'treeP', x: 150, y: 330, k: 0.5, from: 1 }, { s: 'treeP', x: 440, y: 318, k: 0.48, from: 2, flip: 1 }, { s: 'treeP', x: 60, y: 878, k: 0.46, from: 2 },
  { s: 'p:deadBush', x: 440, y: 330, to: 1 }, { s: 'p:bush', x: 130, y: 560, from: 1 }, { s: 'p:bush', x: 486, y: 764, from: 1 }, { s: 'p:bush', x: 418, y: 470, from: 1 },
  { s: 'p:woodpile', x: 468, y: 700, from: 1 }, { s: 'p:bench', x: 436, y: 724, from: 1 }, { s: 'p:barrel', x: 152, y: 612, from: 1 },
  { s: 'p:cartS', x: 444, y: 690, from: 2 }, { s: 'p:sacks', x: 420, y: 704, from: 2 }, { s: 'p:pot2', x: 92, y: 474, from: 1 },
];
/* 광장 가운데: 모닥불 → 곰 인형(놀이공원에서 주워 온 마스코트) → 왕관 곰 동상 → 분수 */
export const CENTER = [{ fire: 1 }, { s: 'bear', k: 0.5, crate: 1 }, { s: 'bearKing', k: 0.66, plinth: 1 }, { s: 'bearKing', k: 0.74, plinth: 1, fountain: 1 }];
/* 연못(나무 단계부터) */
export const POND = { x: 58, y: 730, rx: 24, ry: 12, from: 1 };

/* ---------- 사람 ---------- */
/* 일하는 자리: x · y(발), node(가까운 길 마디), face(up · down · left · right), pose, t[최소, 최대 초], from 단계, need(그 건물이 있어야) */
export const STATIONS = {
  anvil: { x: 352, y: 756, node: 'w2', face: 'right', pose: 'hammer', t: [6, 12] },
  logs: { x: 428, y: 762, node: 'w3', face: 'up', pose: 'work', t: [3, 6] },
  bench1: { x: 336, y: 760, node: 'w1', face: 'up', pose: 'work', t: [4, 8], from: 2 },
  train1: { x: 424, y: 618, node: 'y1', face: 'right', pose: 'train', t: [6, 12], dummy: 'd1' },
  train2: { x: 456, y: 628, node: 'y1', face: 'right', pose: 'train', t: [6, 12], dummy: 'd2', from: 1 },
  train3: { x: 488, y: 616, node: 'y2', face: 'right', pose: 'train', t: [6, 12], dummy: 'd3', from: 2 },
  aim: { x: 486, y: 586, node: 'y2', face: 'right', pose: 'aim', t: [4, 8], from: 1 },
  yard: { x: 452, y: 590, node: 'y1', face: 'down', pose: 'speech', t: [5, 9] },
  radio: { x: 480, y: 428, node: 'e5', face: 'up', pose: 'work', t: [6, 12], need: 'radio' },
  board: { x: 340, y: 596, node: 'pc', face: 'up', pose: 'read', t: [3, 6] },
  board2: { x: 326, y: 598, node: 'pc', face: 'up', pose: 'read', t: [3, 6] },
  well: { x: 226, y: 602, node: 'pw', face: 'up', pose: 'work', t: [3, 5], from: 1 },
  talk1: { x: 258, y: 616, node: 'pc', face: 'right', pose: 'talk', t: [5, 10] },
  talk2: { x: 274, y: 618, node: 'pc', face: 'left', pose: 'talk', t: [5, 10] },
  talk3: { x: 296, y: 598, node: 'pc', face: 'right', pose: 'talk', t: [5, 10], from: 1 },
  talk4: { x: 312, y: 600, node: 'pc', face: 'left', pose: 'talk', t: [5, 10], from: 1 },
  fire1: { x: 258, y: 624, node: 'pc', face: 'right', pose: 'sit', t: [6, 12], to: 0 },
  fire2: { x: 288, y: 624, node: 'pc', face: 'left', pose: 'sit', t: [6, 12], to: 0 },
  sit1: { x: 312, y: 646, node: 'ps', face: 'down', pose: 'sit', t: [6, 14], from: 1 },
  sit2: { x: 62, y: 520, node: 'r3', face: 'down', pose: 'sit', t: [6, 14], from: 1 },
  sit3: { x: 238, y: 560, node: 'pn', face: 'down', pose: 'sit', t: [6, 14], from: 2 },
  shop1: { x: 224, y: 682, node: 'ps', face: 'up', pose: 'read', t: [3, 6], from: 1 },
  shop2: { x: 326, y: 682, node: 'ps', face: 'up', pose: 'read', t: [3, 6], from: 2 },
  sell1: { x: 224, y: 648, node: 'ps', face: 'down', pose: 'idle', t: [20, 40], from: 1 },
  sell2: { x: 326, y: 648, node: 'ps', face: 'down', pose: 'idle', t: [20, 40], from: 2 },
  laundry: { x: 92, y: 706, node: 'r6', face: 'up', pose: 'work', t: [4, 8] },
  crops: { x: 90, y: 828, node: 'r7', face: 'up', pose: 'work', t: [5, 10], from: 1 },
  pond: { x: 76, y: 748, node: 'r7', face: 'left', pose: 'idle', t: [4, 8], from: 1 },
  gate1: { x: 258, y: 886, node: 'gate', face: 'down', pose: 'guard', t: [20, 40] },
  gate2: { x: 302, y: 886, node: 'gate', face: 'down', pose: 'guard', t: [20, 40], from: 2 },
  hqg1: { x: 276, y: 420, node: 'hq', face: 'down', pose: 'guard', t: [20, 40], from: 2 },
  hqg2: { x: 324, y: 420, node: 'hq', face: 'down', pose: 'guard', t: [20, 40], from: 3 },
  steps: { x: 300, y: 432, node: 'hq', face: 'down', pose: 'speech', t: [5, 9] },
  depot: { x: 196, y: 852, node: 'd2', face: 'left', pose: 'carry', t: [3, 6] },
  medic: { x: 412, y: 646, node: 'y1', face: 'right', pose: 'idle', t: [5, 9] },
};
/* 집 문 앞(들어가서 잠깐 안 보인다) — HOUSES 순서 */
export const doorOf = (h) => ({ x: h.x - 2, y: h.y + 4, node: nearestNode(h.x, h.y + 6), face: 'up', pose: 'enter', t: [5, 12] });
/* 맡은 일 — 단계 from부터, n명(단계별 [천막, 나무, 돌, 강철]) */
export const ROLES = [
  { id: 'smith', name: '대장장이', kind: ['boy3F', ''], n: [1, 1, 1, 2], st: { anvil: 6, logs: 1, bench1: 2 }, lines: ['쇠는 뜨거울 때 쳐야죠!', '망치 소리 좋죠?', '화력이 또 올랐어요'] },
  { id: 'trainee', name: '훈련병', kind: ['helmF', 'helmB'], n: [1, 2, 3, 3], st: { train1: 4, train2: 4, train3: 4, aim: 2 }, lines: ['하나, 둘! 하나, 둘!', '오늘은 허수아비를 이겼어요', '다음 출격엔 저도!'] },
  { id: 'radio', name: '통신병', kind: ['officerF', ''], n: [1, 1, 1, 1], need: 'radio', st: { radio: 6, board: 1 }, lines: ['…치직… 신호 잡는 중', '먼 데서 누가 부르고 있어요', '오늘도 잡음뿐이에요'] },
  { id: 'guard', name: '경비', kind: ['capF', 'capB'], n: [1, 1, 2, 3], st: { gate1: 4, gate2: 4, hqg1: 3, hqg2: 3 }, lines: ['성문 이상 없음!', '밖은 아직 위험해요', '교대는 언제죠…'] },
  { id: 'porter', name: '짐꾼', kind: ['cap2F', 'cap2B'], n: [0, 1, 1, 2], st: { depot: 3, gate1: 0 }, cart: 1, lines: ['짐 지나가요!', '보급이 들어왔어요'] },
  { id: 'vendor', name: '상인', kind: ['girlF', ''], n: [0, 1, 2, 2], st: { sell1: 4, sell2: 4 }, lines: ['싸게 드려요!', '오늘 들어온 통조림이에요'] },
];
/* 주민 모습(앞 · 뒤)과 그 자리 */
export const FOLK = [['pinkF', 'pinkB'], ['greenF', 'greenB'], ['boyF', ''], ['pink2F', 'pink2B'], ['armorF', 'armorB'], ['boy2F', ''], ['helmF', 'helmB'], ['capF', 'capB']];
export const FOLK_ST = { board: 2, board2: 2, well: 2, talk1: 3, talk2: 3, talk3: 3, talk4: 3, fire1: 3, fire2: 3, sit1: 2, sit2: 2, sit3: 2, shop1: 2, shop2: 2, laundry: 2, crops: 2, pond: 1, house: 4 };
/* 동료(영웅) — 이름표와 자리 */
export const MATES = {
  mungchi: { st: { steps: 4, yard: 3, talk1: 1, board: 1 }, lines: ['다들 집합! …아, 쉬는 시간이구나', '다음 출격, 내가 앞장선다!', '이 마을, 꼭 지킬 거야'] },
  bori: { st: { medic: 3, well: 2, talk3: 2, house: 2 }, lines: ['다친 사람 없죠? 있으면 바로 와요', '물은 끓여 마셔요!', '오늘은 반창고가 남았어요'] },
  nabi: { st: { sit1: 4, aim: 3, sit2: 2 }, lines: ['하암… 깨우지 마', '저 과녁, 너무 가까워', '…자는 거 아니야. 감시 중이야'] },
};
export const LINES = {
  any: ['오늘도 수고했어요!', '지휘관님 오셨다!', '좀비가 줄었대요', '밥은 먹었어요?', '다음 출격도 조심해요'],
  tent: ['천막이라도 따뜻해요', '여기서 다시 시작해요'],
  wood: ['집이 생겼어요!', '나무 냄새가 좋아요'],
  stone: ['돌담이 든든해요', '시장에 물건이 늘었어요'],
  steel: ['이제 성이에요!', '밤에도 무섭지 않아요'],
  night: ['쉿, 다들 자요', '성벽 밖에서 뭔가 움직여요…'],
};
export const folkCount = (pop) => Math.max(2, Math.min(MAX_FOLK, 2 + Math.floor((pop | 0) / 60)));
/* 때마다 색 */
export const PHASE_LOOK = {
  day: { skyT: '#8EC5E8', skyB: '#DCEFF2', tint: '', glow: 0, far: '#8A90B4', near: '#6E7698' },
  dusk: { skyT: '#6E52A0', skyB: '#FFB27A', tint: '#F2BCA8', glow: 0.75, far: '#6A5A92', near: '#54467A' },
  night: { skyT: '#18143A', skyB: '#3E3470', tint: '#7470B0', glow: 1, far: '#2A2450', near: '#221C44' },
  dawn: { skyT: '#9AA6DA', skyB: '#FFD6C8', tint: '#DAD4EE', glow: 0.3, far: '#8A84B0', near: '#6E6896' },
};

/* ---------- 표 읽기(DOM 없음) ---------- */
export const tierOk = (o, ti) => !(o.from !== undefined && ti < o.from) && !(o.to !== undefined && ti > o.to);
export function lookOf(id, ti) { const L = LOOKS[id]; return L ? L[Math.max(0, Math.min(L.length - 1, ti))] : []; }
/* 그림 크기(세계 단위) — 아틀라스는 표에서, 코드 도트는 래스터 크기(외곽선 포함) */
const propSize = new Map();
export function sizeOf(name) {
  if (name.startsWith('p:')) {
    const n = name.slice(2);
    if (!propSize.has(n)) { const R = propRaster(n); propSize.set(n, R ? [R.w, R.h] : [0, 0]); }
    return propSize.get(n);
  }
  const S = SPRITES[name];
  return S ? [S[4], S[5]] : [0, 0];
}
export function boxOf(id, ti) {
  const sp = SPOTS[id];
  const [s, dx, dy, k] = lookOf(id, ti)[0];
  const [w0, h0] = sizeOf(s);
  const w = w0 * k, h = h0 * k;
  return { x: sp.x + dx - w / 2, y: sp.y + dy - h, w, h };
}
export function hitOf(id, ti) {
  const sp = SPOTS[id];
  if (HITS[id]) { const [dx, dy, w, h] = HITS[id]; return { x: sp.x + dx - w / 2, y: sp.y - dy - h, w, h }; }
  const b = boxOf(id, ti);
  const w = Math.max(56, b.w), h = Math.max(48, b.h * 0.85);   // 가는 그림(망루 등)도 손가락으로 누르기 쉽게
  return { x: b.x + b.w / 2 - w / 2, y: b.y + b.h - h, w, h };
}
export function nearestNode(x, y) {
  let best = null, bd = Infinity;
  for (const [id, [nx, ny]] of Object.entries(NODES)) { const d = (nx - x) ** 2 + (ny - y) ** 2; if (d < bd) { bd = d; best = id; } }
  return best;
}
/* 길 그래프(그 단계에 난 길만) */
export function graphOf(ti) {
  const G = {};
  for (const id of Object.keys(NODES)) G[id] = [];
  for (const r of ROADS) {
    if (!tierOk(r, ti)) continue;
    for (let i = 0; i + 1 < r.a.length; i++) { G[r.a[i]].push(r.a[i + 1]); G[r.a[i + 1]].push(r.a[i]); }
  }
  return G;
}
/* 가장 짧은 길(마디 수가 적고 거리가 짧은 — 다익스트라) */
export function route(G, from, to) {
  if (from === to) return [from];
  const dist = { [from]: 0 }, prev = {}, open = new Set([from]);
  const len = (a, b) => Math.hypot(NODES[a][0] - NODES[b][0], NODES[a][1] - NODES[b][1]);
  while (open.size) {
    let u = null;
    for (const n of open) if (u === null || dist[n] < dist[u]) u = n;
    open.delete(u);
    if (u === to) break;
    for (const v of G[u] || []) {
      const d = dist[u] + len(u, v);
      if (dist[v] === undefined || d < dist[v]) { dist[v] = d; prev[v] = u; open.add(v); }
    }
  }
  if (dist[to] === undefined) return null;
  const path = [to];
  while (path[0] !== from) path.unshift(prev[path[0]]);
  return path;
}
export function pointInWall(x, y) {
  let inside = false;
  for (let i = 0, j = WALL.length - 1; i < WALL.length; j = i++) {
    const [xi, yi] = WALL[i], [xj, yj] = WALL[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
/* 굽은 길: 마디를 지나는 캣멀-롬 곡선 위 점들 */
export function curve(ids, step = 3) {
  const pts = ids.map((id) => NODES[id]);
  const out = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  out.push(pts[pts.length - 1].slice());
  return out;
}
/* 성벽을 따라 놓는 칸(간격 step) — 성문 자리는 건너뛴다 */
export function wallSlots(step) {
  const out = [];
  for (let i = 0; i + 1 < WALL.length; i++) {
    const [x0, y0] = WALL[i], [x1, y1] = WALL[i + 1];
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / step));
    for (let k = 0; k < n; k++) out.push([x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n]);
  }
  return out;
}
export const WALL_TOWERS = [[50, 316], [522, 292], [62, 850], [514, 796]];

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/* ---------- 땅 굽기(1단위 = 1픽셀, 단계 × 때마다) ---------- */
const GROUND = [
  { in: ['#7E6A4C', '#8A7656', '#70603F'], road: ['#A08A62', '#806C4C'], plaza: ['#9C8660', '#7E6A4A'] },   // 천막: 밟힌 흙
  { in: ['#5C6C42', '#66764A', '#50603A'], road: ['#9A8058', '#76623F'], plaza: ['#A08A62', '#7C6848'] },   // 나무: 풀 · 흙길
  { in: ['#56693F', '#617649', '#4A5D37'], road: ['#9A948A', '#6E6862'], plaza: ['#A39C92', '#7A736A'] },   // 돌: 돌길
  { in: ['#52673D', '#5D7347', '#465A35'], road: ['#A29C94', '#706A64'], plaza: ['#ADA69C', '#7E776E'] },   // 강철: 넓은 돌바닥
];
const WASTE = ['#5E554C', '#685E54', '#544B44'];
export function bakeGround(ti, phase) {
  const W = WORLD_W, H = WORLD_H;
  const G = GROUND[ti];
  const L = PHASE_LOOK[phase] || PHASE_LOOK.day;
  const buf = new Uint8ClampedArray(W * H * 4);
  const put = (x, y, c) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 4; buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; buf[i + 3] = 255; };
  const R = rng(97 + ti * 13);
  // 하늘
  const st = hex(L.skyT), sb = hex(L.skyB);
  for (let y = 0; y < HORIZON + 12; y++) {
    const t = y / (HORIZON + 12), band = Math.floor(t * 8) / 8, nb = Math.min(1, band + 1 / 8);
    for (let x = 0; x < W; x++) put(x, y, mix(st, sb, (t - band) * 8 > (((x + y) & 1) ? 0.66 : 0.33) ? nb : band));
  }
  // 먼 산 · 무너진 도시
  const far = hex(L.far), near = hex(L.near);
  for (let x = 0; x < W; x++) {
    const m = HORIZON - 30 - Math.round(Math.sin(x * 0.011) * 14 + Math.sin(x * 0.037) * 6);
    for (let y = m; y < HORIZON + 12; y++) put(x, y, mix(far, sb, 0.35));
  }
  for (const [col, top] of [[far, 0], [near, 1]]) {
    let x = -4;
    while (x < W) {
      const bw = 8 + Math.floor(R() * 18), bh = Math.floor(R() * 32) + (top ? 6 : 12);
      const y0 = HORIZON + 4 - bh - (top ? 0 : 6), broken = R() < 0.5;
      for (let xx = x; xx < x + bw; xx++) { const cut = broken ? Math.floor(Math.abs(Math.sin(xx * 1.7)) * 6) : 0; for (let yy = Math.floor(y0 + cut); yy < HORIZON + 12; yy++) put(xx, yy, col); }
      if (bw > 10) for (let yy = Math.floor(y0) + 5; yy < HORIZON; yy += 6) for (let xx = x + 2; xx < x + bw - 2; xx += 4) if (R() < 0.3) put(xx, yy, phase === 'night' && R() < 0.25 ? [255, 210, 120] : mix(col, st, 0.5));
      x += bw + Math.floor(R() * 5);
    }
  }
  // 땅: 성 안은 풀 · 흙(단계 색), 밖은 잿빛 황무지. 경계는 얼룩으로 섞는다
  const CELL = 20, gw = Math.ceil(W / CELL) + 2, gh = Math.ceil(H / CELL) + 2;
  const grid = Array.from({ length: gw * gh }, () => R());
  const noise = (x, y) => {
    const fx = x / CELL, fy = y / CELL, tx = fx - Math.floor(fx), ty = fy - Math.floor(fy);
    const ix = ((Math.floor(fx) % (gw - 1)) + gw - 1) % (gw - 1), iy = ((Math.floor(fy) % (gh - 1)) + gh - 1) % (gh - 1);   // 격자를 되풀이(배율을 키워 불러도 넘치지 않게)
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const a = grid[iy * gw + ix], b = grid[iy * gw + ix + 1], c = grid[(iy + 1) * gw + ix], d = grid[(iy + 1) * gw + ix + 1];
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
  const gin = G.in.map(hex), gout = WASTE.map(hex);
  const edge = (x) => HORIZON + 8 + Math.round(Math.sin(x * 0.05) * 3 + Math.sin(x * 0.17) * 2);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (y < edge(x)) continue;
      const n = noise(x, y) * 0.55 + noise(x * 3.7 + 31, y * 3.7 + 17) * 0.45 + ((((x >> 1) + (y >> 1)) & 1) ? 0.035 : -0.035);
      const inside = pointInWall(x, y) || (ti === 0 && Math.hypot((x - 280) / 250, (y - 600) / 330) < 1);
      const pal = inside ? gin : gout;
      put(x, y, n > 0.64 ? pal[1] : n < 0.36 ? pal[2] : pal[0]);
    }
  }
  for (let x = 0; x < W; x++) { const e = edge(x); put(x, e, gin[2]); put(x, e + 1, mix(gin[2], far, 0.4)); }
  // 풀 포기 · 자갈
  const tuft = (x, y, c) => { put(x, y, c); put(x - 1, y - 1, c); put(x + 1, y - 1, c); put(x - 1, y - 2, c); put(x + 2, y - 2, c); };
  const flowers = [hex('#E8D27A'), hex('#E89AA8'), hex('#F4F0E4'), hex('#9CC0E8')];
  for (let i = 0; i < 900; i++) {
    const x = 2 + Math.floor(R() * (W - 4)), y = HORIZON + 14 + Math.floor(R() * (H - HORIZON - 16));
    const inside = pointInWall(x, y) || (ti === 0 && Math.hypot((x - 280) / 250, (y - 600) / 330) < 1);
    if (inside && ti >= 1 && R() < 0.12) { put(x, y, flowers[Math.floor(R() * (ti >= 3 ? 4 : 2))]); put(x, y + 1, gin[2]); continue; }
    if (!inside && R() < 0.2) { put(x, y, hex('#8A8178')); put(x + 1, y, hex('#6E655C')); put(x, y + 1, hex('#4A423C')); continue; }   // 자갈
    tuft(x, y, inside ? (R() < 0.5 ? gin[1] : gin[2]) : gout[R() < 0.5 ? 1 : 2]);
  }
  // 본부 언덕(평평한 단 + 앞 절벽)
  const T = TERRACE;
  const terrTop = mix(gin[0], [150, 140, 120], ti >= 2 ? 0.15 : 0);
  const face = ti >= 2 ? [hex('#8C867E'), hex('#6E6862'), hex('#58534E')] : [hex('#7A6248'), hex('#644E3A'), hex('#4E3C2E')];
  const terr = (x, y) => { const rx = (T.x1 - T.x0) / 2, ry = (T.y1 - T.y0) / 2, cx = (T.x0 + T.x1) / 2, cy = (T.y0 + T.y1) / 2; return ((x - cx) / rx) ** 4 + ((y - cy) / ry) ** 4 <= 1; };
  for (let x = T.x0 - 2; x <= T.x1 + 2; x++) {
    let bottom = -1;
    for (let y = T.y0 - 2; y <= T.y1 + 2; y++) if (terr(x, y)) { put(x, y, noise(x * 2, y * 2) > 0.62 ? mix(terrTop, [255, 255, 255], 0.06) : terrTop); bottom = y; }
    if (bottom < 0) continue;
    for (let fy = 1; fy <= T.face; fy++) {
      const y = bottom + fy, row = Math.floor(fy / 4);
      put(x, y, ti >= 2 ? (((x + row * 3) % 8 === 0 || fy % 4 === 0) ? face[2] : face[0]) : (fy < 2 ? face[0] : fy % 3 === 0 ? face[2] : face[1]));
    }
  }
  // 무전탑 둔덕
  for (let y = KNOLL.y - KNOLL.ry - 2; y <= KNOLL.y + KNOLL.ry + 6; y++) for (let x = KNOLL.x - KNOLL.rx - 2; x <= KNOLL.x + KNOLL.rx + 2; x++) {
    const e = ((x - KNOLL.x) / KNOLL.rx) ** 2 + ((y - KNOLL.y) / KNOLL.ry) ** 2;
    const e2 = ((x - KNOLL.x) / KNOLL.rx) ** 2 + ((y - 5 - KNOLL.y) / KNOLL.ry) ** 2;
    if (e <= 1) put(x, y, mix(gin[1], [255, 255, 230], e < 0.4 ? 0.08 : 0));
    else if (e2 <= 1) put(x, y, gin[2]);
  }
  // 연못
  if (tierOk(POND, ti)) {
    const water = phase === 'night' ? hex('#2E3E6A') : hex('#4E86B8'), wl = hex('#8CC0E8');
    for (let y = POND.y - POND.ry - 3; y <= POND.y + POND.ry + 3; y++) for (let x = POND.x - POND.rx - 3; x <= POND.x + POND.rx + 3; x++) {
      const e = ((x - POND.x) / POND.rx) ** 2 + ((y - POND.y) / POND.ry) ** 2 + Math.sin(x * 0.4 + y) * 0.06;
      if (e <= 1) put(x, y, e < 0.25 && (x + y) % 5 === 0 ? wl : water);
      else if (e <= 1.35) put(x, y, hex('#7A6A52'));
    }
  }
  // 훈련장 · 보급창 앞 · 대장간 앞: 다진 흙
  const yard = (cx, cy, rx, ry) => { for (let y = cy - ry; y <= cy + ry; y++) for (let x = cx - rx; x <= cx + rx; x++) { const e = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + (noise(x * 3, y * 3) - 0.5) * 0.5; if (e <= 1) put(x, y, e > 0.85 ? hex(G.road[1]) : mix(hex(G.road[0]), gin[0], 0.25)); } };
  yard(466, 612, 62, 34); yard(374, 760, 44, 18); yard(196, 852, 46, 18);
  // 길
  const rc = hex(G.road[0]), rd = hex(G.road[1]);
  const painted = new Uint8Array(W * H);
  for (const r of ROADS) {
    if (!tierOk(r, ti)) continue;
    const pts = curve(r.a, 2);
    const w = r.w * (ti === 0 ? 0.7 : 1);
    const stone = (ti >= 2 && r.kind === 'main') || ti === 3;
    for (let i = 0; i < pts.length; i++) {
      const [cx, cy] = pts[i];
      if (ti === 0 && noise(cx * 1.7, cy * 1.7) < 0.28) continue;   // 피난 캠프: 끊긴 발자국 길
      const half = w / 2;
      for (let yy = -half; yy <= half; yy++) for (let xx = -half; xx <= half; xx++) {
        const e = (xx * xx + yy * yy) / (half * half);
        if (e > 1) continue;
        const px = Math.round(cx + xx), py = Math.round(cy + yy);
        if (px < 0 || py < 0 || px >= W || py >= H) continue;
        if (e > 0.7) { if (!painted[py * W + px]) put(px, py, rd); continue; }
        painted[py * W + px] = 1;
        if (stone) {
          const row = Math.floor(py / 4);
          put(px, py, ((px + row * 3) % 7 === 0 || py % 4 === 0) ? rd : ((px * 7 + row * 13) % 11 === 0 ? mix(rc, [255, 255, 255], 0.12) : rc));
        } else put(px, py, noise(px * 4, py * 4) > 0.72 ? rd : rc);
      }
    }
  }
  // 광장
  const pc = hex(G.plaza[0]), pd = hex(G.plaza[1]);
  for (let y = PLAZA.y - PLAZA.ry - 4; y <= PLAZA.y + PLAZA.ry + 4; y++) for (let x = PLAZA.x - PLAZA.rx - 4; x <= PLAZA.x + PLAZA.rx + 4; x++) {
    const e = ((x - PLAZA.x) / PLAZA.rx) ** 2 + ((y - PLAZA.y) / PLAZA.ry) ** 2 + (noise(x * 2, y * 2) - 0.5) * 0.25;
    if (e > 1) continue;
    if (e > 0.88) { put(x, y, pd); continue; }
    if (ti < 2) { put(x, y, noise(x * 5, y * 5) > 0.7 ? pd : pc); continue; }
    const u = (x - PLAZA.x) / (ti === 3 ? 14 : 10) + (y - PLAZA.y) / 7, v = (x - PLAZA.x) / (ti === 3 ? 14 : 10) - (y - PLAZA.y) / 7;
    const fu = u - Math.floor(u), fv = v - Math.floor(v);
    if (fu < 0.08 || fv < 0.08) { put(x, y, pd); continue; }
    const h = (Math.floor(u) * 31 + Math.floor(v) * 17) & 7;
    put(x, y, h === 0 ? mix(pc, [255, 255, 255], 0.14) : h === 1 ? mix(pc, pd, 0.5) : pc);
  }
  // 땅에 붙은 소품(웅덩이 · 텃밭 · 계단 · 모닥불 자리)
  for (const o of PLACES) {
    if (!o.flat || !tierOk(o, ti) || !o.s.startsWith('p:')) continue;
    const Rr = propRaster(o.s.slice(2));
    if (!Rr) continue;
    const x0 = Math.round(o.x - Rr.w / 2), y0 = Math.round(o.y - Rr.h);
    for (let j = 0; j < Rr.h; j++) for (let i = 0; i < Rr.w; i++) { const c = Rr.a[j * Rr.w + i]; if (c) put(x0 + i, y0 + j, hex(c)); }
  }
  return { w: W, h: H, data: buf };
}

/* ---------- 그리기 ---------- */
export function createTownWorld({ host, onOpen }) {
  const wrap = document.createElement('div');
  wrap.className = 'tw-wrap';
  const spots = document.createElement('div');
  spots.className = 'tw-spots';
  spots.setAttribute('role', 'group');
  spots.setAttribute('aria-label', '마을 건물');
  wrap.appendChild(spots);
  host.textContent = '';
  host.appendChild(wrap);
  const cv = document.createElement('canvas');
  cv.className = 'tw-canvas';
  cv.setAttribute('aria-hidden', 'true');
  host.parentNode.insertBefore(cv, host);
  const g = cv.getContext('2d');

  const art = new Image();
  let artOk = false;
  art.decoding = 'async';
  art.onload = () => { artOk = true; dirty = true; place(); frame(performance.now()); };
  art.src = ATLAS_SRC;

  const btns = new Map();
  let st = { ti: 0, phase: 'day', pop: 0, locked: {}, mates: [] };
  let G = graphOf(0);
  let groundKey = '', groundCv = null;
  let scale = 1, dpr = 1, padT = 0, padB = 0;
  let active = false, wantActive = false, raf = 0, last = 0, dirty = true, centered = false;
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const R = rng(4242);
  let fallback = null;
  let agents = [], zombies = [], parts = [], bubble = null;
  let clock = 0;
  const dummyHit = {};

  /* ---------- 그림 캐시(코드 도트 · 동료 · 좀비) ---------- */
  const cache = new Map();
  function rasterToCanvas(Rr) {
    const c = document.createElement('canvas');
    c.width = Rr.w; c.height = Rr.h;
    const x = c.getContext('2d');
    const img = x.createImageData(Rr.w, Rr.h);
    for (let i = 0; i < Rr.a.length; i++) { const col = Rr.a[i]; if (!col) continue; const [r, gg, b] = hex(col); img.data[i * 4] = r; img.data[i * 4 + 1] = gg; img.data[i * 4 + 2] = b; img.data[i * 4 + 3] = 255; }
    x.putImageData(img, 0, 0);
    return c;
  }
  function propCanvas(n) {
    const k = 'p:' + n;
    if (!cache.has(k)) { const Rr = propRaster(n); cache.set(k, Rr ? rasterToCanvas(Rr) : null); }
    return cache.get(k);
  }
  function heroCanvas(id, f) {
    const k = 'h:' + id + ':' + f;
    if (!cache.has(k)) {
      const sh = HEROINE_SHEETS['hero_' + id];
      cache.set(k, sh ? rasterToCanvas(outline(frameRaster(sh.frames[f], sh.pal), HERO_OUT)) : null);
    }
    return cache.get(k);
  }
  function zombieCanvas(f) {
    const k = 'z:' + f;
    if (!cache.has(k)) { const Z = SHEETS.grunt; cache.set(k, Z ? rasterToCanvas(outline(frameRaster(Z.frames[f], Z.pal), '#241A2C')) : null); }
    return cache.get(k);
  }

  /* ---------- 단추(건물을 누르는 자리 · 이름표) ---------- */
  function makeButtons(buildings) {
    spots.textContent = '';
    for (const b of buildings) {
      const el = document.createElement('button');
      el.className = 'tw-spot';
      el.dataset.b = b.id;
      el.innerHTML = '<span class="tw-tag"><b class="tw-name"></b><small class="tw-sub"></small><i class="nudge" hidden></i></span>';
      el.querySelector('.tw-name').textContent = b.name;
      el.addEventListener('click', (e) => { if (dragMoved) { e.preventDefault(); return; } onOpen(b); });
      spots.appendChild(el);
      btns.set(b.id, el);
    }
  }
  function place() {
    for (const [id, el] of btns) {
      const h = hitOf(id, st.ti);
      el.style.left = (h.x * scale) + 'px';
      el.style.top = (h.y * scale) + 'px';
      el.style.width = (h.w * scale) + 'px';
      el.style.height = (h.h * scale) + 'px';
    }
  }
  function fitTags() {
    const hr = host.getBoundingClientRect();
    if (!hr.width) return;
    for (const el of btns.values()) {
      const tag = el.querySelector('.tw-tag');
      tag.style.setProperty('--dx', '0px');
      const r = tag.getBoundingClientRect();
      const dx = Math.max(0, hr.left + 4 - r.left) - Math.max(0, r.right - (hr.right - 4));
      if (dx) tag.style.setProperty('--dx', Math.round(dx) + 'px');
    }
  }

  /* ---------- 카메라: 세계를 굴리는 판(host)과 그 뒤의 캔버스 ---------- */
  function resize() {
    const scr = host.parentNode;
    const sr = scr.getBoundingClientRect();
    if (!sr.width) return;
    const head = scr.querySelector('.town-head'), strip = scr.querySelector('.town-strip');
    padT = head ? Math.max(0, head.getBoundingClientRect().bottom - sr.top - 34) : 0;
    padB = strip ? Math.max(0, sr.bottom - strip.getBoundingClientRect().top + 4) : 0;
    const w = host.clientWidth;
    scale = Math.max(Math.min(w / 400, 2), w / WORLD_W);
    wrap.style.width = Math.round(WORLD_W * scale) + 'px';
    wrap.style.height = Math.round(WORLD_H * scale) + 'px';
    wrap.style.margin = `${Math.round(padT)}px 0 ${Math.round(padB)}px`;
    dpr = Math.min(2, (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1);
    const bw = Math.round(sr.width * dpr), bh = Math.round(sr.height * dpr);
    if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; }
    place();
    dirty = true;
  }
  if (typeof ResizeObserver === 'function') new ResizeObserver(() => { resize(); center(); frame(performance.now()); fitTags(); }).observe(host);
  function center() {
    if (centered || host.clientHeight <= 0) return;
    centered = true;
    const visH = host.clientHeight - padT - padB;
    host.scrollTop = Math.max(0, 560 * scale + padT - padT - visH / 2);
    host.scrollLeft = Math.max(0, (300 * scale) - host.clientWidth / 2);
  }
  host.addEventListener('scroll', () => { dirty = true; if (!raf) frame(performance.now()); }, { passive: true });
  // 마우스로 끌어 둘러보기(손가락은 판이 스스로 굴린다)
  let drag = null, dragMoved = false;
  host.addEventListener('pointerdown', (e) => {
    dragMoved = false;
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, sl: host.scrollLeft, st: host.scrollTop };
  });
  window.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 5) dragMoved = true;
    if (dragMoved) { host.scrollLeft = drag.sl - dx; host.scrollTop = drag.st - dy; }
  });
  window.addEventListener('pointerup', () => { drag = null; setTimeout(() => { dragMoved = false; }, 0); });

  function ground() {
    const key = st.ti + ':' + st.phase;
    if (key === groundKey && groundCv) return groundCv;
    const B = bakeGround(st.ti, st.phase);
    const c = document.createElement('canvas');
    c.width = B.w; c.height = B.h;
    c.getContext('2d').putImageData(new ImageData(B.data, B.w, B.h), 0, 0);
    groundCv = c; groundKey = key;
    return c;
  }

  /* ---------- 사람 ---------- */
  function stationsFor(map) {
    const out = [];
    for (const [k, w] of Object.entries(map)) {
      if (k === 'house') { out.push({ key: 'house', w }); continue; }
      const s = STATIONS[k];
      if (!s || !tierOk(s, st.ti) || !w) continue;
      if (s.need && st.locked[s.need]) continue;
      out.push({ key: k, w });
    }
    return out;
  }
  const houseList = () => HOUSES.filter((h, i) => i < 3 || st.ti >= 2 || st.pop >= h.need);
  function pick(a) {
    const opts = stationsFor(a.st);
    const free = opts.filter((o) => o.key === 'house' || o.key === a.at || !agents.some((b) => b !== a && b.goal === o.key));
    const pool = free.length ? free : opts;
    let sum = 0; for (const o of pool) sum += o.w;
    let r = R() * sum;
    for (const o of pool) { r -= o.w; if (r <= 0) return o.key; }
    return pool.length ? pool[0].key : null;
  }
  function stationOf(a, key) {
    if (key === 'house') { const hs = houseList(); const h = hs[a.home % hs.length]; return doorOf(h); }
    return STATIONS[key];
  }
  function send(a) {
    const key = pick(a);
    if (!key) { a.state = 'act'; a.t = 3; return; }
    const S = stationOf(a, key);
    a.goal = key; a.stn = S;
    const from = nearestNode(a.x, a.y);
    const path = route(G, from, S.node) || [S.node];
    a.path = path.map((id) => NODES[id].slice());
    a.path.push([S.x, S.y]);
    // 첫 마디가 등 뒤면 건너뛴다
    if (a.path.length > 2) { const [x0, y0] = a.path[0], [x1, y1] = a.path[1]; if (Math.hypot(x1 - a.x, y1 - a.y) < Math.hypot(x1 - x0, y1 - y0)) a.path.shift(); }
    a.state = 'walk';
  }
  function spawn(def) {
    const a = { ...def, state: 'act', t: R() * 4, path: [], flip: R() < 0.5, back: false, step: R() * 4, alpha: 1, goal: null };
    const key = pick(a) || 'board';
    a.goal = key; a.stn = stationOf(a, key);
    a.x = a.stn.x + (R() - 0.5) * 6; a.y = a.stn.y + (R() - 0.5) * 4;
    if (a.stn.pose === 'enter') a.stn = STATIONS.board;
    arrive(a);
    a.t *= R();
    return a;
  }
  function syncAgents() {
    const want = [];
    for (const r of ROLES) {
      if (r.need && st.locked[r.need]) continue;
      const n = r.n[st.ti] | 0;
      for (let i = 0; i < n; i++) want.push({ key: r.id + i, role: r.id, name: r.name, kind: r.kind, st: r.st, lines: r.lines, cart: r.cart, speed: 12 });
    }
    for (const id of st.mates) { const M = MATES[id]; if (M) want.push({ key: 'mate:' + id, role: 'mate', mate: id, st: M.st, lines: M.lines, speed: 14, home: 0 }); }
    const nf = folkCount(st.pop);
    for (let i = 0; i < nf; i++) want.push({ key: 'folk' + i, role: 'folk', kind: FOLK[i % FOLK.length], st: FOLK_ST, speed: 9 + (i % 3) * 2, home: i });
    const keep = new Map(agents.map((a) => [a.key, a]));
    agents = want.map((w) => { const old = keep.get(w.key); return old ? Object.assign(old, w) : spawn(w); });
    // 밤의 좀비(성 밖 남쪽)
    const nz = st.phase === 'night' ? 3 + st.ti : st.phase === 'dusk' ? 1 : 0;
    while (zombies.length < nz) zombies.push({ x: 30 + R() * 500, y: 950 + R() * 46, tx: 30 + R() * 500, t: R() * 3, f: R() * 4 });
    zombies.length = nz;
  }
  function stepAgents(dt) {
    for (const a of agents) {
      if (a.state === 'act') {
        a.t -= dt;
        if (a.stn && a.stn.pose === 'enter') a.alpha = Math.max(0, a.alpha - dt * 2);
        if (a.stn && a.stn.pose === 'train' && Math.floor(clock * 1.6) !== a.beat) { a.beat = Math.floor(clock * 1.6); if (a.stn.dummy) dummyHit[a.stn.dummy] = clock; }
        if (a.stn && a.stn.pose === 'hammer' && Math.floor(clock * 1.8) !== a.beat) { a.beat = Math.floor(clock * 1.8); sparks(a.x + (a.flip ? -8 : 8), a.y - 6); }
        if (a.t <= 0) { a.alpha = 1; send(a); }
        continue;
      }
      if (a.state !== 'walk') continue;
      const tgt = a.path[0];
      if (!tgt) { arrive(a); continue; }
      const dx = tgt[0] - a.x, dy = tgt[1] - a.y, d = Math.hypot(dx, dy);
      const v = (a.speed || 10) * dt;
      if (d <= v) { a.x = tgt[0]; a.y = tgt[1]; a.path.shift(); if (!a.path.length) arrive(a); continue; }
      a.x += (dx / d) * v; a.y += (dy / d) * v;
      if (Math.abs(dx) > 0.3) a.flip = dx < 0;
      a.back = dy < -Math.abs(dx) * 0.7;
      a.step += dt * 7;
    }
    for (const z of zombies) {
      if (z.t > 0) { z.t -= dt; continue; }
      const dx = z.tx - z.x;
      if (Math.abs(dx) < 1) { z.tx = 30 + R() * 500; z.t = 1 + R() * 4; continue; }
      z.x += Math.sign(dx) * 4 * dt; z.f += dt * 5;
    }
    for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt; p.life -= dt; }
    parts = parts.filter((p) => p.life > 0);
  }
  function arrive(a) {
    a.state = 'act';
    const S = a.stn;
    a.t = S.t[0] + R() * (S.t[1] - S.t[0]);
    a.back = S.face === 'up';
    if (S.face === 'left') a.flip = true; else if (S.face === 'right') a.flip = false;
  }
  function sparks(x, y) {
    if (reduce || parts.length > 140) return;
    for (let i = 0; i < 5; i++) parts.push({ kind: 'spark', x, y, vx: (R() - 0.5) * 40, vy: -20 - R() * 30, g: 90, life: 0.35 + R() * 0.3 });
  }
  function smoke(x, y, big) {
    if (reduce || parts.length > 140) return;
    parts.push({ kind: 'smoke', x: x + (R() - 0.5) * 2, y, vx: 3 + R() * 3, vy: -8 - R() * 5, life: 2.4 + R(), r0: big ? 2.5 : 1.6 });
  }

  /* ---------- 한 장 그리기 ---------- */
  function atlasDraw(name, x, y, k = 1, flip = 0, alpha = 1) {
    const S = SPRITES[name];
    if (!S || !artOk) return;
    const w = S[4] * k, h = S[5] * k;
    g.globalAlpha = alpha;
    if (flip) { g.save(); g.translate(x, 0); g.scale(-1, 1); g.drawImage(art, S[0], S[1], S[2], S[3], -w / 2, y - h, w, h); g.restore(); }
    else g.drawImage(art, S[0], S[1], S[2], S[3], x - w / 2, y - h, w, h);
    g.globalAlpha = 1;
  }
  function canvasDraw(c, x, y, k = 1, flip = 0, alpha = 1) {
    if (!c) return;
    const w = c.width * k, h = c.height * k;
    g.globalAlpha = alpha;
    const smooth = g.imageSmoothingEnabled;
    g.imageSmoothingEnabled = false;
    if (flip) { g.save(); g.translate(x, 0); g.scale(-1, 1); g.drawImage(c, -w / 2, y - h, w, h); g.restore(); }
    else g.drawImage(c, Math.round(x - w / 2), Math.round(y - h), w, h);
    g.imageSmoothingEnabled = smooth;
    g.globalAlpha = 1;
  }
  function draw(name, x, y, k = 1, flip = 0, alpha = 1) {
    if (name.startsWith('p:')) {
      let n = name.slice(2);
      canvasDraw(propCanvas(n), x, y, k, flip, alpha);
    } else atlasDraw(name, x, y, k, flip, alpha);
  }
  function shadow(x, y, w, a = 0.22) {
    g.fillStyle = `rgba(24,16,32,${a})`;
    g.beginPath(); g.ellipse(x, y - 1, w / 2, Math.max(2, w / 7), 0, 0, Math.PI * 2); g.fill();
  }
  function flame(x, y, t, s = 1) {
    const f = Math.sin(t * 9) * 1.5;
    g.fillStyle = '#E8603A'; g.beginPath(); g.moveTo(x - 6 * s, y); g.lineTo(x, y - (14 + f) * s); g.lineTo(x + 6 * s, y); g.fill();
    g.fillStyle = '#FFD84A'; g.beginPath(); g.moveTo(x - 3 * s, y); g.lineTo(x, y - (8 - f) * s); g.lineTo(x + 3 * s, y); g.fill();
  }
  function plinth(x, y, fountain, t) {
    if (fountain) {
      g.fillStyle = '#6C665C'; g.beginPath(); g.ellipse(x, y, 30, 12, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#4E8EC8'; g.beginPath(); g.ellipse(x, y - 1, 26, 9.5, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#8CC4F0';
      for (let i = 0; i < 3; i++) { const a = t * 0.8 + i * 2.1; g.fillRect(x + Math.cos(a) * 16, y - 1 + Math.sin(a) * 5, 4, 1); }
    }
    g.fillStyle = '#7E766E'; g.fillRect(x - 12, y - 11, 24, 11);
    g.fillStyle = '#A49C92'; g.fillRect(x - 12, y - 11, 24, 3);
    g.fillStyle = '#5E5850'; g.fillRect(x - 12, y - 1, 24, 1);
  }
  function bunting(x0, y0, x1, y1, t) {
    g.strokeStyle = '#5A4A3A'; g.lineWidth = 0.6;
    g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + 8, x1, y1); g.stroke();
    const cols = ['#D86A6A', '#E8C060', '#6A8ED8', '#7FB86A'];
    for (let i = 1; i < 12; i++) {
      const u = i / 12, x = (1 - u) * (1 - u) * x0 + 2 * u * (1 - u) * (x0 + x1) / 2 + u * u * x1;
      const y = (1 - u) * (1 - u) * y0 + 2 * u * (1 - u) * ((y0 + y1) / 2 + 8) + u * u * y1;
      const sw = reduce ? 0 : Math.sin(t * 3 + i) * 0.8;
      g.fillStyle = cols[i % 4]; g.beginPath(); g.moveTo(x - 2, y); g.lineTo(x + 2, y); g.lineTo(x + sw, y + 4); g.fill();
    }
  }

  /* 사람 한 명 */
  function drawAgent(a, t) {
    if (a.alpha <= 0.01) return;
    const S = a.stn || {};
    const acting = a.state === 'act';
    const pose = acting ? S.pose : 'walk';
    let ox = 0, oy = 0;
    if (pose === 'walk' && !reduce) oy = Math.floor(a.step) % 2;
    if (pose === 'hammer' && !reduce) oy = (Math.floor(t * 3.6) % 2) ? 1 : 0;
    if (pose === 'train' && !reduce) ox = (Math.floor(t * 3.2) % 2) ? 2 : 0;
    if (pose === 'work' && !reduce) oy = (Math.floor(t * 2) % 2);
    if (pose === 'sit') oy = 3;
    const dir = a.flip ? -1 : 1;
    shadow(a.x, a.y, 10, 0.25 * a.alpha);
    if (a.role === 'mate') {
      const f = pose === 'walk' ? Math.floor(a.step) % 4 : pose === 'sit' ? 8 : (pose === 'speech' && !reduce) ? 11 + (Math.floor(t * 2) % 2) : 8 + (Math.floor(t * 1.5) % 2);
      canvasDraw(heroCanvas(a.mate, f), a.x + ox * dir, a.y + oy, 1, a.flip ? 1 : 0, a.alpha);
    } else {
      const name = a.back && a.kind[1] ? a.kind[1] : a.kind[0];
      atlasDraw(name, a.x + ox * dir, a.y + oy, 0.8, a.flip ? 1 : 0, a.alpha);
    }
    // 수레 · 짐
    if (a.cart && pose === 'walk') draw('p:cart', a.x + dir * 16, a.y + 1, 0.85, a.flip ? 1 : 0);
    if (pose === 'carry') draw('crate', a.x, a.y - 18, 0.45);
    // 머리 위 표시
    const hy = a.y - 26;
    if (pose === 'talk' && !reduce && agents.some((b) => b !== a && b.state === 'act' && b.stn && b.stn.pose === 'talk' && Math.hypot(b.x - a.x, b.y - a.y) < 26)) {
      const on = Math.floor(t * 0.8 + (a.x % 3)) % 2 === 0;
      if (on) icon(a.x + 4, hy, '…');
    }
    if (pose === 'speech' && !reduce && Math.floor(t * 0.7) % 3 === 0) icon(a.x + 4, hy, '!');
    if (pose === 'sit' && a.mate === 'nabi' && !reduce) { g.fillStyle = '#E8F0FF'; g.font = '700 6px sans-serif'; const z = (t * 0.8) % 1; g.globalAlpha = 1 - z; g.fillText('z', a.x + 6 + z * 4, hy + 6 - z * 8); g.globalAlpha = 1; }
    if (a.role === 'mate') nameTag(a.x, a.y + 3, MATE_NAME[a.mate] || a.mate);
  }
  const MATE_NAME = { mungchi: '뭉치', bori: '보리', nabi: '나비' };
  function icon(x, y, s) {
    g.fillStyle = '#FFF6E8'; g.strokeStyle = '#2A2244'; g.lineWidth = 0.8;
    g.beginPath(); g.ellipse(x, y, 5, 3.6, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#2A2244'; g.font = '700 6px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y + 0.3); g.textAlign = 'left';
  }
  function nameTag(x, y, s) {
    g.font = '700 6.5px "Gowun Dodum", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'top';
    g.lineWidth = 2; g.strokeStyle = 'rgba(20,14,34,0.85)'; g.strokeText(s, x, y);
    g.fillStyle = '#FFE7A8'; g.fillText(s, x, y); g.textAlign = 'left';
  }

  /* 아래(y) 순으로 모은다 — 보이는 곳만 */
  function drawables(t, view) {
    const out = [];
    const ti = st.ti;
    const vis = (x, y, w = 160, h = 240) => x + w / 2 >= view.x0 && x - w / 2 <= view.x1 && y >= view.y0 && y - h <= view.y1;
    for (const o of PLACES) {
      if (o.flat || !tierOk(o, ti) || !vis(o.x, o.y)) continue;
      let s = o.s;
      if (o.anim === 'laundry') s = 'p:laundry' + (reduce ? 0 : Math.floor(t * 1.6) % 2);
      if (o.anim === 'dummy') s = 'p:dummy' + (dummyHit[o.id] && t - dummyHit[o.id] < 0.25 ? 1 : 0);
      out.push({ y: o.y, f: () => { const [w] = sizeOf(s); shadow(o.x, o.y, w * (o.k || 1) * 0.8, 0.16); draw(s, o.x, o.y, o.k || 1, o.flip); } });
    }
    houseList().forEach((h, i) => {
      if (!vis(h.x, h.y)) return;
      const look = HOUSE_LOOK[ti][i % HOUSE_LOOK[ti].length];
      out.push({ y: h.y, f: () => { const [w] = sizeOf(look); shadow(h.x, h.y, w, 0.2); draw(look, h.x, h.y, 1, i % 2 && ti === 0 ? 1 : 0); } });
    });
    for (const id of Object.keys(SPOTS)) {
      const sp = SPOTS[id];
      const locked = !!st.locked[id];
      lookOf(id, ti).forEach(([s, dx, dy, k, flip], i) => {
        if (!vis(sp.x + dx, sp.y + dy, 200, 260)) return;
        out.push({ y: sp.y + dy - (i ? 0 : 0.5), f: () => {
          if (!artOk && fallback && i === 0 && !s.startsWith('p:')) { fallback(g, id, sp.x, sp.y); return; }
          const [w] = sizeOf(s);
          if (i === 0) shadow(sp.x + dx, sp.y + dy, w * k * 0.9, 0.24);
          draw(s, sp.x + dx, sp.y + dy, k, flip, locked ? 0.5 : 1);
          if (i === 0 && !locked) marks(id, sp.x + dx, sp.y + dy, w * k, t);
        } });
      });
    }
    // 성벽 · 망루 · 성문
    if (ti >= 1) {
      const seg = ti === 1 ? 'p:palisade' : ti === 2 ? 'p:wallS' : 'p:wallX';
      const step = ti === 1 ? 8 : 12;
      for (const [x, y] of wallSlots(step)) if (vis(x, y, 20, 30)) out.push({ y, f: () => draw(seg, x, y + 2) });
      const tower = ti === 1 ? 'p:towerW' : ti === 2 ? 'p:towerS' : 'p:towerX';
      for (const [x, y] of WALL_TOWERS) out.push({ y: y + 1, f: () => draw(tower, x, y + 4) });
      for (const x of [GATE.x - GATE.w / 2 - 6, GATE.x + GATE.w / 2 + 6]) out.push({ y: GATE.y + 1, f: () => draw(tower, x, GATE.y + 4, 0.9) });
      if (ti === 3) for (const [x, y] of [[GATE.x - 24, GATE.y - 40], [GATE.x + 24, GATE.y - 40]]) out.push({ y: GATE.y + 2, f: () => draw('p:searchlight', x, y, 0.8) });
    }
    // 광장 가운데
    const C = CENTER[ti];
    out.push({ y: PLAZA.y + 2, f: () => {
      if (C.fire) { draw('p:fireRing', PLAZA.x, PLAZA.y + 4); flame(PLAZA.x, PLAZA.y + 1, t); return; }
      if (C.plinth) plinth(PLAZA.x, PLAZA.y + 2, C.fountain, t);
      if (C.crate) draw('crate', PLAZA.x, PLAZA.y + 2, 0.5);
      atlasDraw(C.s, PLAZA.x, PLAZA.y + 2 - (C.plinth ? 10 : C.crate ? 12 : 0), C.k);
    } });
    for (const a of agents) if (vis(a.x, a.y, 30, 40)) out.push({ y: a.y, f: () => drawAgent(a, t) });
    for (const z of zombies) out.push({ y: z.y, f: () => { const c = zombieCanvas(Math.floor(z.f) % 4); if (c) { g.globalAlpha = 0.85; canvasDraw(c, z.x, z.y, 1, 0, 0.85); g.globalAlpha = 1; } } });
    out.sort((p, q) => p.y - q.y);
    return out;
  }
  /* 단계 6: 침식 흔적(보랏빛 덩굴) · 고친 자리(판자 · 반창고) · 잠든 주민(Zzz) — 건물 몸채 위에 */
  function marks(id, x, y, w, t) {
    const fixed = st.fixed && st.fixed[id], scar = st.scar && st.scar[id], sleep = st.sleep && st.sleep[id];
    if (!fixed && !scar && !sleep) return;
    const r = rng(id.length * 31 + 5);
    if (fixed) {   // 판자 두 장 · 반창고
      g.fillStyle = '#B98A55'; g.fillRect(Math.round(x - w * 0.3), Math.round(y - 14), 10, 3); g.fillRect(Math.round(x - w * 0.3) + 2, Math.round(y - 19), 10, 3);
      g.fillStyle = '#5A3D22'; g.fillRect(Math.round(x - w * 0.3) + 1, Math.round(y - 13), 1, 1); g.fillRect(Math.round(x - w * 0.3) + 8, Math.round(y - 18), 1, 1);
      g.fillStyle = '#F4D7B5'; g.fillRect(Math.round(x + w * 0.22), Math.round(y - 26), 7, 3); g.fillStyle = '#E8A0A0'; g.fillRect(Math.round(x + w * 0.22) + 3, Math.round(y - 26), 1, 3);
    }
    if (scar) {   // 땅에서 감아 오르는 덩굴 다섯 줄기 + 잎
      for (let i = 0; i < 5; i++) {
        let px = x - w * 0.42 + r() * w * 0.84, py = y;
        const hgt = 18 + r() * 26;
        for (let j = 0; j < hgt; j += 2) {
          px += Math.sin((j + i * 7) * 0.35) * 0.9;
          g.fillStyle = j % 6 === 0 ? '#C77DFF' : '#7B2FBE';
          g.fillRect(Math.round(px), Math.round(py - j), 2, 2);
          if (j % 8 === 4) { g.fillStyle = '#A35BE0'; g.fillRect(Math.round(px) + (i % 2 ? 2 : -3), Math.round(py - j), 3, 2); }
        }
      }
    }
    if (sleep) {   // 문 앞 Zzz
      const bob = reduce ? 0 : Math.sin(t * 1.6) * 2;
      g.fillStyle = '#E9D8FF';
      const z = (zx, zy, s) => { g.fillRect(zx, zy, s, 1); g.fillRect(zx + s - 1 - Math.floor(s / 2), zy + Math.floor(s / 2), 1, 1); g.fillRect(zx, zy + s - 1, s, 1); };
      z(Math.round(x + w * 0.32), Math.round(y - 30 + bob), 4); z(Math.round(x + w * 0.4), Math.round(y - 38 + bob), 5);
    }
  }
  /* 불빛 · 연기 · 불똥 · 탐조등 */
  function effects(t) {
    const L = PHASE_LOOK[st.phase];
    const ti = st.ti;
    // 연기(굴뚝) — 낮에도
    if (!reduce && Math.floor(t * 3) !== effects.tick) {
      effects.tick = Math.floor(t * 3);
      for (const id of Object.keys(SMOKE)) {
        if (st.locked[id]) continue;
        const b = boxOf(id, ti), p = SMOKE[id][ti];
        if (p) smoke(b.x + b.w * p[0], b.y + b.h * p[1], id === 'forge');
      }
      if (ti >= 1) houseList().forEach((h, i) => { if (i % 2 === 0 && R() < 0.5) smoke(h.x + 6, h.y - 40, false); });
      if (CENTER[ti].fire) smoke(PLAZA.x, PLAZA.y - 12, false);
    }
    for (const p of parts) {
      if (p.kind === 'smoke') {
        const u = 1 - p.life / 3.2;
        g.fillStyle = `rgba(${st.phase === 'night' ? '90,86,110' : '200,196,200'},${Math.max(0, 0.45 * (1 - u))})`;
        g.beginPath(); g.arc(p.x, p.y, p.r0 + u * 5, 0, Math.PI * 2); g.fill();
      }
    }
    if (L.tint) {
      g.globalCompositeOperation = 'multiply';
      g.fillStyle = L.tint; g.fillRect(-50, -50, WORLD_W + 100, WORLD_H + 100);
      g.globalCompositeOperation = 'source-over';
    }
    if (st.phase === 'night') {
      const r = rng(7);
      g.fillStyle = '#FFF6E0';
      for (let i = 0; i < 60; i++) { const x = r() * WORLD_W, y = r() * (HORIZON - 40); g.globalAlpha = 0.4 + 0.6 * (reduce ? 1 : 0.5 + 0.5 * Math.sin(t * 2 + i)); g.fillRect(x, y, 1, 1); }
      g.globalAlpha = 1;
    }
    g.globalCompositeOperation = 'lighter';
    const glow = (x, y, r, a, col = '255,196,110') => {
      if (a <= 0) return;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    };
    const flick = reduce ? 1 : 0.9 + Math.sin(t * 7.3) * 0.05 + Math.sin(t * 13.1) * 0.05;
    // 화덕(낮에도 조금)
    if (FIRE.forge[ti]) { const b = boxOf('forge', ti), p = FIRE.forge[ti]; glow(b.x + b.w * p[0], b.y + b.h * p[1], 22, (0.25 + 0.5 * L.glow) * flick, '255,130,60'); }
    if (CENTER[ti].fire) glow(PLAZA.x, PLAZA.y - 4, 40, (0.2 + 0.5 * L.glow) * flick, '255,150,70');
    for (const p of parts) if (p.kind === 'spark') { g.fillStyle = `rgba(255,${180 + Math.floor(R() * 60)},90,${Math.min(1, p.life * 3)})`; g.fillRect(p.x, p.y, 1, 1); }
    if (L.glow) {
      for (const o of PLACES) {
        if (!o.glow || !tierOk(o, ti)) continue;
        const [w, h] = sizeOf(o.s); const k = o.k || 1;
        glow(o.x + (o.flip ? -1 : 1) * w * k * 0.1, o.y - h * k * 0.8, 16, 0.4 * L.glow * flick);
      }
      for (const id of Object.keys(SPOTS)) { if (st.locked[id]) continue; const b = boxOf(id, ti); glow(b.x + b.w / 2, b.y + b.h * 0.62, b.w * 0.4, 0.1 * L.glow); }
      houseList().forEach((h) => glow(h.x, h.y - 12, 18, 0.14 * L.glow));
      if (ti === 3 && st.phase === 'night') {
        for (const [x, side] of [[GATE.x - 24, -1], [GATE.x + 24, 1]]) {
          const a = (reduce ? 0.3 : Math.sin(t * 0.5 + (side > 0 ? 1.5 : 0)) * 0.6) + Math.PI / 2 + side * 0.25;
          const y = GATE.y - 46;
          const gr = g.createLinearGradient(x, y, x + Math.cos(a) * 110, y + Math.sin(a) * 110);
          gr.addColorStop(0, 'rgba(255,250,210,0.35)'); gr.addColorStop(1, 'rgba(255,250,210,0)');
          g.fillStyle = gr; g.beginPath(); g.moveTo(x, y);
          g.lineTo(x + Math.cos(a - 0.16) * 110, y + Math.sin(a - 0.16) * 110); g.lineTo(x + Math.cos(a + 0.16) * 110, y + Math.sin(a + 0.16) * 110); g.fill();
        }
      }
    }
    // 무전탑 신호
    if (!st.locked.radio && ti >= 1) {
      const b = boxOf('radio', ti);
      const on = reduce || Math.sin(t * 3) > -0.2;
      if (on) glow(b.x + b.w / 2, b.y + 4, 10, 0.45 + 0.4 * L.glow, ti === 3 ? '255,240,180' : '255,80,70');
      if (!reduce) for (let i = 0; i < 2; i++) {
        const u = ((t * 0.5 + i * 0.5) % 1);
        g.strokeStyle = `rgba(160,230,255,${0.5 * (1 - u)})`; g.lineWidth = 1;
        g.beginPath(); g.ellipse(b.x + b.w / 2, b.y + 6, 6 + u * 26, 3 + u * 12, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
      }
    }
    g.globalCompositeOperation = 'source-over';
    // 깃발 줄(광장 — 돌 단계부터)
    if (ti >= 2) bunting(PLAZA.x - 62, PLAZA.y - 26, PLAZA.x + 62, PLAZA.y - 30, t);
    if (ti >= 3) bunting(PLAZA.x - 50, PLAZA.y + 30, PLAZA.x + 54, PLAZA.y + 26, t + 1);
  }
  function drawBubble(t) {
    if (!bubble) return;
    if (t > bubble.until || !agents.includes(bubble.a)) { bubble = null; return; }
    const a = bubble.a;
    g.font = '700 8px "Gowun Dodum", system-ui, sans-serif';
    const lines = bubble.text.split('\n');
    const tw = Math.max(...lines.map((s) => g.measureText(s).width));
    const w = tw + 10, h = 12 * lines.length + 3;
    const x = Math.max(4, Math.min(WORLD_W - w - 4, a.x - w / 2)), y = a.y - 34 - h;
    g.fillStyle = '#FFF6E8'; g.strokeStyle = '#2A2244'; g.lineWidth = 1;
    g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, 5); else g.rect(x, y, w, h); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(a.x - 3, y + h); g.lineTo(a.x, y + h + 5); g.lineTo(a.x + 3, y + h); g.fill();
    g.textBaseline = 'top';
    lines.forEach((s, i) => { g.fillStyle = i === 0 && lines.length > 1 ? '#B4561A' : '#2A2244'; g.fillText(s, x + 5, y + 2.5 + i * 12); });
  }

  /* 화면 한 장: 캔버스는 화면에 붙어 있고, 세계는 굴린 만큼 옮겨 그린다 */
  function frame(now) {
    if (!cv.width) return;
    const t = now / 1000;
    const cr = cv.getBoundingClientRect(), wr = wrap.getBoundingClientRect();
    if (!cr.width) return;
    const ox = wr.left - cr.left, oy = wr.top - cr.top;
    const L = PHASE_LOOK[st.phase];
    g.setTransform(1, 0, 0, 1, 0, 0);
    // 세계 밖: 위는 하늘색, 아래는 황무지
    const gr = g.createLinearGradient(0, 0, 0, cv.height);
    gr.addColorStop(0, L.skyT); gr.addColorStop(0.5, L.skyB); gr.addColorStop(0.51, '#4E463E'); gr.addColorStop(1, '#3A342E');
    g.fillStyle = gr; g.fillRect(0, 0, cv.width, cv.height);
    g.setTransform(scale * dpr, 0, 0, scale * dpr, ox * dpr, oy * dpr);
    g.imageSmoothingEnabled = false;
    g.drawImage(ground(), 0, 0);
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    const view = { x0: -ox / scale, y0: -oy / scale, x1: (cr.width - ox) / scale, y1: (cr.height - oy) / scale };
    for (const d of drawables(t, view)) d.f();
    effects(t);
    drawBubble(t);
    dirty = false;
  }
  function loop(now) {
    raf = 0;
    if (!active) return;
    const dt = Math.min(0.1, (now - (last || now)) / 1000);
    if (now - last >= 45 || dirty) {
      last = now;
      clock = now / 1000;
      if (!reduce) stepAgents(dt);
      frame(now);
    }
    if (!reduce || bubble) raf = requestAnimationFrame(loop);
  }
  function kick() { if (active && !raf) { last = 0; raf = requestAnimationFrame(loop); } }

  // 사람을 누르면 한 마디(동료는 이름과 함께)
  host.addEventListener('click', (e) => {
    if (dragMoved || e.target.closest('.tw-spot')) return;
    const wr = wrap.getBoundingClientRect();
    const x = (e.clientX - wr.left) / scale, y = (e.clientY - wr.top) / scale;
    let best = null, bd = 16;
    for (const a of agents) { if (a.alpha < 0.5) continue; const d = Math.hypot(a.x - x, a.y - 10 - y); if (d < bd) { bd = d; best = a; } }
    if (!best) return;
    let text;
    if (best.role === 'mate') text = `${MATE_NAME[best.mate]}\n${best.lines[Math.floor(R() * best.lines.length)]}`;
    else if (best.lines) text = `${best.name}\n${best.lines[Math.floor(R() * best.lines.length)]}`;
    else { const pool = [...LINES.any, ...(LINES[TIER_ORDER[st.ti]] || []), ...(st.phase === 'night' ? LINES.night : [])]; text = pool[Math.floor(R() * pool.length)]; }
    bubble = { a: best, text, until: performance.now() / 1000 + 3 };
    if (best.state === 'walk') { best.state = 'act'; best.stn = { pose: 'idle', t: [3, 3], face: 'down' }; best.t = 3; best.back = false; }
    else best.t = Math.max(best.t, 3);
    kick();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) active = false; else if (wantActive) { active = true; kick(); } });

  const api = {
    buttons: btns,
    setButtons: makeButtons,
    setFallback(fn) { fallback = fn; },
    /* s: { ti, phase, pop, locked: { radio: true }, mates: ['mungchi', ...] } */
    update(s) {
      const tierChanged = s.ti !== st.ti;
      st = { ...st, ...s };
      if (tierChanged || !G) G = graphOf(st.ti);
      syncAgents();
      if (tierChanged) for (const a of agents) { a.state = 'act'; a.t = R(); }
      resize();
      center();
      frame(performance.now());
      fitTags();
    },
    setActive(on) {
      wantActive = !!on;
      active = wantActive && !document.hidden;
      if (active) { resize(); center(); fitTags(); kick(); }
    },
    get artReady() { return artOk; },
    /* 시험 · 점검용: 지금 사람들 */
    get agents() { return agents.map((a) => ({ role: a.role, mate: a.mate, x: Math.round(a.x), y: Math.round(a.y), state: a.state, goal: a.goal })); },
  };
  if (typeof window !== 'undefined') window.__townWorld = api;
  return api;
}
export const PROP_NAMES = Object.keys(PROPS);
