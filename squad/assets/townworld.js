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
import { propRaster, decoRaster, PROPS, facilityRaster, FACILITY_ART_IDS } from './pix/townprops.js';
import { frameRaster, outline } from './pix/raster.js';
import { HEROINE_SHEETS, OUT as HERO_OUT } from './pix/heroines.js';
import { SHEETS } from './pix/art.js';
import { MATES as ROSTER_MATES } from './roster.js';
import { SCENE_W, SCENE_H, TOWN_SCENES, sceneStation } from './townscene.js';
import { TOWN_CAST, townCastTile } from './settlementart.js';
import { PATCH } from './patch.js';

// 같은 입구와 일터를 더 얕은 원근에 놓아 이웃한 골목과 지붕을 한 화면에 담는다.
const worldX = (x) => Math.round(x * 1.19);
const worldY = (y) => Math.round(118 + (y - 150) * 0.67);
const point = ([x, y]) => [worldX(x), worldY(y)];
const located = (o) => ({ ...o, x: worldX(o.x), y: worldY(o.y) });
const locations = (entries) => Object.fromEntries(Object.entries(entries).map(([id, o]) => [id, located(o)]));
export const WORLD_W = worldX(560);
export const WORLD_H = worldY(1000);
export const HORIZON = worldY(150);
export const TIER_ORDER = ['tent', 'wood', 'stone', 'steel'];
export const MAX_FOLK = 14;

/* ---------- 길 ---------- */
export const NODES = Object.fromEntries(Object.entries({
  out: [280, 1000], gate: [280, 902], m1: [274, 846], m2: [262, 784], m3: [266, 718], ps: [270, 652], pc: [272, 606], pn: [282, 566],
  m4: [294, 506], m5: [300, 452], hq: [300, 408],
  pe: [322, 612], e1: [364, 596], e2: [404, 566], e3: [440, 532], e4: [468, 474], e5: [488, 430], n1: [380, 452],
  w1: [322, 730], w2: [366, 750], w3: [426, 776], w4: [470, 818],
  pw: [224, 612], r1: [184, 598], r2: [148, 580], r3: [106, 516], r4: [86, 458], a1: [236, 504], a2: [176, 494],
  r5: [172, 666], r6: [136, 720], r7: [104, 776], d1: [214, 814], d2: [180, 842],
  y1: [440, 600], y2: [492, 600],
  g1: [330, 868], f1: [234, 870], unloading: [224, 862],
  market: [218, 694], marketEast: [335, 700], marketYard: [365, 667],
  patrol: [366, 828], patrolEast: [432, 836],
}).map(([id, xy]) => [id, point(xy)]));
/* 길: 지나는 마디, 너비, 종류(main 큰길 · lane 골목길 · alley 샛길), 생기는 단계 */
export const ROADS = [
  { a: ['out', 'gate', 'm1', 'm2', 'm3', 'ps', 'pc', 'pn', 'm4', 'm5', 'hq'], w: 24, kind: 'main', from: 0 },
  { a: ['pc', 'pe', 'e1', 'e2', 'e3', 'e4', 'e5'], w: 14, kind: 'lane', from: 0 },
  { a: ['m3', 'w1', 'w2', 'w3', 'w4'], w: 14, kind: 'lane', from: 0 },
  { a: ['pc', 'pw', 'r1', 'r2', 'r3', 'r4'], w: 14, kind: 'lane', from: 0 },
  { a: ['m2', 'd1', 'd2', 'unloading', 'm1'], w: 14, kind: 'lane', from: 0 },
  { a: ['r1', 'r5', 'r6', 'r7'], w: 8, kind: 'alley', from: 0 },
  { a: ['m4', 'a1', 'a2', 'r3'], w: 7, kind: 'alley', from: 0 },
  { a: ['m5', 'n1', 'e4'], w: 7, kind: 'alley', from: 2 },
  { a: ['e2', 'y1', 'y2'], w: 8, kind: 'alley', from: 0 },
  { a: ['m1', 'g1'], w: 10, kind: 'alley', from: 0 },
  { a: ['m1', 'f1'], w: 8, kind: 'alley', from: 0 },
  { a: ['r5', 'market', 'm3'], w: 13, kind: 'lane', from: 1 },
  { a: ['market', 'ps', 'marketEast', 'marketYard', 'e1'], w: 16, kind: 'lane', from: 2 },
  { a: ['g1', 'patrol', 'patrolEast', 'w4'], w: 12, kind: 'lane', from: 3 },
];
/* 광장(모양은 타원 + 굽을 때 흔들림) */
export const PLAZA = located({ x: 272, y: 608, rx: 70, ry: 32 });
/* 본부 언덕(평평한 단) · 무전탑 둔덕 */
export const TERRACE = { x0: worldX(206), x1: worldX(394), y0: worldY(285), y1: worldY(414), face: 10 };
export const KNOLL = located({ x: 494, y: 404, rx: 42, ry: 18 });
/* 성벽(닫힌 다각형 — 성문 자리 gap에서 끊긴다) */
export const WALL = [[258, 900], [196, 896], [122, 884], [62, 850], [32, 780], [24, 670], [26, 550], [34, 430], [50, 316], [88, 244], [168, 214], [280, 204], [392, 212], [474, 236], [522, 292], [538, 410], [540, 548], [534, 686], [514, 796], [462, 866], [380, 894], [302, 900]].map(point);
export const GATE = located({ x: 280, y: 904, w: 52 });

/* ---------- 건물 ---------- */
/* 자리(그림 아래 가운데) · 문(길 마디) */
export const SPOTS = locations({
  hq: { x: 300, y: 398, door: 'hq' },
  radio: { x: 496, y: 412, door: 'e5' },
  camp: { x: 438, y: 540, door: 'e3' },
  forge: { x: 386, y: 744, door: 'w2' },
  armory: { x: 480, y: 812, door: 'w4' },
  lodge: { x: 128, y: 570, door: 'r2' },
  depot: { x: 168, y: 840, door: 'd2' },
  guard: { x: 350, y: 878, door: 'g1' },
  fort: { x: 196, y: 880, door: 'f1' },
});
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
    [P('camp0'), P('sandbag', 43, 3, 0.66)],
    [P('camp1'), P('p:hay', -48, 5)],
    [P('camp2'), P('sandbag', 47, 7, 0.7)],
    [P('camp3'), P('p:target', 55, 9, 0.8)],
  ],
  depot: [
    [P('depot0'), P('p:sacks', 43, 4)],
    [P('depot1'), P('p:barrel', 48, 5)],
    [P('depot2'), P('crates', 48, 6, 0.65)],
    [P('depot3'), P('p:cartS', 56, 7)],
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
    [P('lodge0'), P('p:pot', 42, 4)],
    [P('lodge1'), P('p:pot', 45, 6)],
    [P('lodge2'), P('p:pot2', 48, 6)],
    [P('lodge3'), P('lamp', 54, 7, 0.57)],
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
  { x: 195, y: 700, need: 140 }, { x: 122, y: 652, need: 200 }, { x: 322, y: 799, need: 260 },
  { x: 76, y: 574, need: 320 }, { x: 140, y: 759, need: 430 },
].map(located);
export const HOUSE_LOOK = [['p:tent', 'p:tentS', 'p:tent'], ['p:hut', 'p:hut2', 'p:hut'], ['p:cottage', 'p:hut2', 'p:shop'], ['p:cottage2', 'p:cottage', 'p:shop']];
/* 놓을 것: s 그림, x · y 자리, k 배율, from · to 단계, flip, glow(가로등 머리), anim, flat(땅에 굽는다) */
export const PLACES = [
  // 성 밖 북쪽: 옛 놀이공원 관람차 · 마른 나무
  { s: 'treeD', x: 40, y: 318, k: 0.65 }, { s: 'treeD', x: 526, y: 305, k: 0.55, flip: 1 },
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
  // 입구 곁 마당과 길에는 그곳에서 쓰는 물건을 놓는다.
  { s: 'furnish3', x: 121, y: 613 }, { s: 'p:laundry0', x: 89, y: 605, anim: 'laundry', to: 0 },
  { s: 'p:workbench', x: 363, y: 755 }, { s: 'p:woodpile', x: 432, y: 752 },
  { s: 'furnish2', x: 184, y: 867, k: 0.82 }, { s: 'lamp', x: 232, y: 878, k: 0.75, glow: 1 },
  { s: 'lamp2', x: 313, y: 902, k: 0.75, glow: 1 }, { s: 'lamp', x: 248, y: 580, k: 0.76, glow: 1, to: 0 },
  { s: 'p:pot', x: 144, y: 607, from: 1 }, { s: 'p:cart', x: 349, y: 680, from: 2 },
  { s: 'furnish1', x: 387, y: 678, k: 0.9, from: 3 }, { s: 'p:bench', x: 406, y: 695, from: 3 },
  { s: 'lamp2', x: 374, y: 838, k: 0.75, glow: 1, from: 3 },
  // 숲의 가장자리, 언덕 받침, 길을 따라 생긴 마당과 쉼터.
  { s: 'verge1', x: 33, y: 494, k: 0.82 }, { s: 'verge1', x: 526, y: 486, k: 0.77, flip: 1 },
  { s: 'verge1', x: 71, y: 345, k: 0.86 }, { s: 'verge1', x: 440, y: 289, k: 0.86 },
  { s: 'verge2', x: 165, y: 607, k: 0.85 }, { s: 'verge2', x: 375, y: 610, k: 0.73, from: 1 },
  { s: 'verge3', x: 226, y: 433, k: 0.94 }, { s: 'verge3', x: 369, y: 428, k: 0.88, flip: 1 },
  { s: 'furnish0', x: 201, y: 534, k: 0.91 }, { s: 'furnish0', x: 394, y: 691, k: 0.74, to: 1 },
  { s: 'furnish0', x: 252, y: 391, k: 0.67, to: 0 }, { s: 'lamp2', x: 330, y: 419, k: 0.65, glow: 1, to: 1 },
  { s: 'furnish2', x: 120, y: 857, k: 0.81 }, { s: 'furnish3', x: 219, y: 564, k: 0.73 },
  { s: 'verge0', x: 73, y: 885, k: 1.1, from: 1 }, { s: 'verge0', x: 501, y: 862, k: 0.98, from: 2, flip: 1 },
  { s: 'furnish1', x: 234, y: 683, k: 0.95, from: 1 }, { s: 'verge2', x: 218, y: 730, from: 2 },
  { s: 'verge1', x: 27, y: 981, k: 1.15 }, { s: 'verge1', x: 538, y: 984, k: 1.13, flip: 1 },
  { s: 'verge3', x: 83, y: 993, k: 1.04 }, { s: 'verge3', x: 477, y: 997, flip: 1 },
  { s: 'verge2', x: 52, y: 943, k: 0.87 }, { s: 'verge2', x: 520, y: 950, k: 0.86 },
].map(located);
/* 광장 가운데: 모닥불 → 곰 인형(놀이공원에서 주워 온 마스코트) → 왕관 곰 동상 → 분수 */
export const CENTER = [{ fire: 1 }, { s: 'bear', k: 0.5, crate: 1 }, { s: 'bearKing', k: 0.66, plinth: 1 }, { s: 'bearKing', k: 0.74, plinth: 1, fountain: 1 }];
/* 연못(나무 단계부터) */
export const POND = located({ x: 58, y: 730, rx: 27, ry: 13, from: 1 });

/* ---------- 사람 ---------- */
/* 일하는 자리: x · y(발), node(가까운 길 마디), face(up · down · left · right), pose, t[최소, 최대 초], from 단계, need(그 건물이 있어야) */
export const STATIONS = locations({
  anvil: { x: 352, y: 756, node: 'w2', face: 'right', pose: 'hammer', t: [6, 12] },
  logs: { x: 428, y: 762, node: 'w3', face: 'up', pose: 'work', t: [3, 6] },
  bench1: { x: 336, y: 760, node: 'w1', face: 'up', pose: 'work', t: [4, 8], from: 2 },
  train1: { x: 424, y: 618, node: 'y1', face: 'right', pose: 'train', t: [6, 12], dummy: 'd1' },
  train2: { x: 456, y: 628, node: 'y1', face: 'right', pose: 'train', t: [6, 12], dummy: 'd2', from: 1 },
  train3: { x: 488, y: 616, node: 'y2', face: 'right', pose: 'train', t: [6, 12], dummy: 'd3', from: 2 },
  aim: { x: 486, y: 586, node: 'y2', face: 'right', pose: 'aim', t: [4, 8], from: 1 },
  yard: { x: 452, y: 590, node: 'y1', face: 'down', pose: 'speech', t: [5, 9] },
  radio: { x: 480, y: 428, node: 'e5', face: 'up', pose: 'signal', t: [6, 12], need: 'radio' },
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
  loading: { x: 222, y: 862, node: 'unloading', face: 'left', pose: 'carry', t: [2, 4] },
  lodgeBench: { x: 121, y: 616, node: 'r2', face: 'down', pose: 'sit', t: [5, 9] },
  marketYard: { x: 388, y: 685, node: 'marketYard', face: 'down', pose: 'carry', t: [5, 9], from: 2 },
  patrol: { x: 370, y: 831, node: 'patrol', face: 'down', pose: 'guard', t: [8, 14], from: 3 },
});
/* 집 문 앞(들어가서 잠깐 안 보인다) — HOUSES 순서 */
export const doorOf = (h, graph = graphOf(0)) => ({ x: h.x - 2, y: h.y + 4, node: nearestNode(h.x, h.y + 6, graph), face: 'up', pose: 'enter', t: [5, 12] });
/* 맡은 일 — 단계 from부터, n명(단계별 [천막, 나무, 돌, 강철]) */
export const ROLES = [
  { id: 'smith', name: '대장장이', kind: ['boy3F', ''], n: [1, 1, 1, 2], st: { anvil: 6, logs: 1, bench1: 2 }, lines: ['쇠는 뜨거울 때 쳐야죠!', '망치 소리 좋죠?', '화력이 또 올랐어요'] },
  { id: 'trainee', name: '훈련병', kind: ['helmF', 'helmB'], n: [1, 2, 3, 3], st: { train1: 4, train2: 4, train3: 4, aim: 2 }, lines: ['하나, 둘! 하나, 둘!', '오늘은 허수아비를 이겼어요', '다음 출격엔 저도!'] },
  { id: 'radio', name: '통신병', kind: ['officerF', ''], n: [1, 1, 1, 1], need: 'radio', st: { radio: 6, board: 1 }, lines: ['…치직… 신호 잡는 중', '먼 데서 누가 부르고 있어요', '오늘도 잡음뿐이에요'] },
  { id: 'guard', name: '경비', kind: ['capF', 'capB'], n: [1, 1, 2, 3], st: { gate1: 4, gate2: 4, hqg1: 3, hqg2: 3, patrol: 3 }, lines: ['성문 이상 없음!', '밖은 아직 위험해요', '교대는 언제죠…'] },
  { id: 'porter', name: '짐꾼', kind: ['cap2F', 'cap2B'], n: [1, 1, 1, 2], st: { depot: 5, loading: 4, marketYard: 2 }, cart: 1, lines: ['짐 지나가요!', '보급이 들어왔어요'] },
  { id: 'vendor', name: '상인', kind: ['girlF', ''], n: [0, 1, 2, 2], st: { sell1: 4, sell2: 4 }, lines: ['싸게 드려요!', '오늘 들어온 통조림이에요'] },
];
/* 주민 모습(앞 · 뒤)과 그 자리 */
export const FOLK = [['pinkF', 'pinkB'], ['greenF', 'greenB'], ['boyF', ''], ['pink2F', 'pink2B'], ['armorF', 'armorB'], ['boy2F', ''], ['helmF', 'helmB'], ['capF', 'capB']];
export const FOLK_ST = { board: 2, board2: 2, well: 2, talk1: 3, talk2: 3, talk3: 3, talk4: 3, fire1: 3, fire2: 3, sit1: 2, sit2: 2, sit3: 2, shop1: 2, shop2: 2, laundry: 2, crops: 2, pond: 1, house: 4 };
/* 동료(영웅) — 이름표와 자리 */
export const MATES = {
  mungchi: { st: { steps: 4, yard: 3, talk1: 1, board: 1 }, lines: ['다들 집합! …아, 쉬는 시간이구나', '다음 출격, 내가 앞장선다!', '이 마을, 꼭 지킬 거야'] },
  bori: { st: { medic: 3, well: 2, talk3: 2, house: 2 }, lines: ['다친 사람 없죠? 있으면 바로 와요', '물은 끓여 마셔요!', '오늘은 반창고가 남았어요'] },
  nabi: { st: { lodgeBench: 2, sit1: 4, aim: 3, sit2: 2 }, lines: ['하암… 깨우지 마', '저 과녁, 너무 가까워', '…자는 거 아니야. 감시 중이야'] },
  fox: { st: { train1: 4, yard: 2, lodgeBench: 2 }, lines: ['준비운동부터 해요.', '끝나면 따뜻한 거 먹고 가요.'] },
  penguin: { st: { radio: 6, board: 3, talk2: 1 }, lines: ['오늘도 응답 대기 중이에요.', '잡음 사이로 목소리가 들렸어요.'] },
  cat: { st: { board: 4, board2: 3, steps: 1 }, lines: ['구조 기록을 정리하고 있어요.', '이름이 빠졌으면 꼭 말해 줘요.'] },
  sprite: { st: { crops: 4, pond: 3, fire1: 2, lodgeBench: 2 }, lines: ['잎이 한 장 더 났어요.', '여긴 바람이 조용하네요.'] },
  newt: { st: { anvil: 3, bench1: 4, logs: 3 }, lines: ['공구는 쓰고 나면 제자리에!', '오늘은 이쪽부터 손볼게요.'] },
  puppy: { st: { shop1: 4, marketYard: 3, loading: 3 }, lines: ['어서 와요, 단골님!', '오늘 장터에 사람 많겠는데요?'] },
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
export function nearestNode(x, y, graph, points = NODES) {
  let best = null, bd = Infinity;
  for (const [id, [nx, ny]] of Object.entries(points)) {
    if (graph && !graph[id].length) continue;
    const d = (nx - x) ** 2 + (ny - y) ** 2;
    if (d < bd) { bd = d; best = id; }
  }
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
export function route(G, from, to, points = NODES) {
  if (from === to) return [from];
  const dist = { [from]: 0 }, prev = {}, open = new Set([from]);
  const len = (a, b) => Math.hypot(points[a][0] - points[b][0], points[a][1] - points[b][1]);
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
export function curve(ids, step = 3, points = NODES) {
  const pts = ids.map((id) => points[id]);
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
export const WALL_TOWERS = [[50, 316], [522, 292], [62, 850], [514, 796]].map(point);

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/* ---------- 땅 굽기(1단위 = 1픽셀, 단계 × 때마다) ---------- */
const GROUND = [
  { in: ['#776355', '#8B7263', '#5F504C'], road: ['#9C806D', '#6C534D'], plaza: ['#9A826F', '#70584F'] },   // 천막: 밟힌 흙
  { in: ['#626452', '#747457', '#50543D'], road: ['#9A8058', '#76623F'], plaza: ['#A08A62', '#7C6848'] },   // 나무: 풀 · 흙길
  { in: ['#595D52', '#6D7059', '#494D43'], road: ['#9A948A', '#6E6862'], plaza: ['#A39C92', '#7A736A'] },   // 돌: 돌길
  { in: ['#585C50', '#6A7057', '#444C43'], road: ['#A29C94', '#706A64'], plaza: ['#ADA69C', '#7E776E'] },   // 강철: 넓은 돌바닥
];
const WASTE = ['#49404E', '#574D56', '#393240'];
const DISTANT_LAND = './assets/town/ridge.webp';
export function bakeGround(ti, phase, texture) {
  const W = WORLD_W, H = WORLD_H;
  const G = GROUND[ti];
  const L = PHASE_LOOK[phase] || PHASE_LOOK.day;
  const buf = new Uint8ClampedArray(W * H * 4);
  const put = (x, y, c) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 4; buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; buf[i + 3] = 255; };
  const R = rng(97 + ti * 13);
  const detail = (c, kind, x, y, amount = 0.28) => {
    if (!texture) return c;
    const k = (((y & 127) + (kind >> 1) * 128) * 256 + (x & 127) + (kind & 1) * 128) * 4;
    const grain = (texture[k] + texture[k + 1] + texture[k + 2]) / 3;
    const shift = (grain - 116) * amount;
    return [c[0] + shift, c[1] + shift, c[2] + shift];
  };
  // 하늘
  const st = hex(L.skyT), sb = hex(L.skyB);
  for (let y = 0; y < HORIZON + 15; y++) {
    const t = y / (HORIZON + 12), band = Math.floor(t * 8) / 8, nb = Math.min(1, band + 1 / 8);
    for (let x = 0; x < W; x++) put(x, y, mix(st, sb, (t - band) * 8 > (((x + y) & 1) ? 0.66 : 0.33) ? nb : band));
  }
  // 먼 산 · 무너진 도시
  const far = hex(L.far), near = hex(L.near);
  for (let x = 0; x < W; x++) {
    const m = HORIZON - 30 - Math.round(Math.sin(x * 0.011) * 14 + Math.sin(x * 0.037) * 6);
    for (let y = m; y < HORIZON + 15; y++) put(x, y, mix(far, sb, 0.35));
  }
  for (const [col, top] of [[far, 0], [near, 1]]) {
    let x = -4;
    while (x < W) {
      const bw = 8 + Math.floor(R() * 18), bh = Math.floor(R() * 32) + (top ? 6 : 12);
      const y0 = HORIZON + 4 - bh - (top ? 0 : 6), broken = R() < 0.5;
      for (let xx = x; xx < x + bw; xx++) { const cut = broken ? Math.floor(Math.abs(Math.sin(xx * 1.7)) * 6) : 0; for (let yy = Math.floor(y0 + cut); yy < HORIZON + 15; yy++) put(xx, yy, col); }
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
      const inside = pointInWall(x, y);
      const pal = inside ? gin : gout;
      const c = n > 0.65 ? pal[1] : n < 0.34 ? pal[2] : pal[0];
      put(x, y, detail(c, inside ? (ti ? 1 : 0) : 3, x, y, inside ? 0.40 : 0.26));
    }
  }
  for (let x = 0; x < W; x++) { const e = edge(x); put(x, e, gin[2]); put(x, e + 1, mix(gin[2], far, 0.4)); }
  // 풀 포기 · 자갈
  const tuft = (x, y, c) => { put(x, y, c); put(x - 1, y - 1, c); put(x + 1, y - 1, c); put(x - 1, y - 2, c); put(x + 2, y - 2, c); };
  const flowers = [hex('#E8D27A'), hex('#E89AA8'), hex('#F4F0E4'), hex('#9CC0E8')];
  for (let i = 0; i < 900; i++) {
    const x = 2 + Math.floor(R() * (W - 4)), y = HORIZON + 14 + Math.floor(R() * (H - HORIZON - 16));
    const inside = pointInWall(x, y);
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
    for (let y = T.y0 - 2; y <= T.y1 + 2; y++) if (terr(x, y)) { put(x, y, detail(mix(terrTop, [255, 230, 191], noise(x * 1.6, y * 1.6) * 0.1), ti > 1 ? 2 : 0, x, y, 0.39)); bottom = y; }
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
  yard(worldX(466), worldY(612), 63, 25);
  yard(worldX(374), worldY(753), 57, 19);
  yard(worldX(193), worldY(844), 56, 24);
  yard(worldX(122), worldY(606), 49, 17);
  if (ti >= 1) yard(worldX(227), worldY(679), 31, 18);
  if (ti >= 2) yard(worldX(351), worldY(682), ti === 3 ? 66 : 44, 21);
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
      if (ti === 0 && r.kind !== 'main' && noise(cx * 1.7, cy * 1.7) < 0.35) continue;   // 피난 캠프: 끊긴 발자국 길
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
          put(px, py, detail(texture ? rc : ((px + row * 3) % 7 === 0 || py % 4 === 0) ? rd : rc, 2, px, py, 0.53));
        } else put(px, py, detail(mix(rc, rd, noise(px * 2.5, py * 2.5) * 0.55), 0, px, py, 0.42));
      }
    }
  }
  // 광장
  const pc = hex(G.plaza[0]), pd = hex(G.plaza[1]);
  for (let y = PLAZA.y - PLAZA.ry - 4; y <= PLAZA.y + PLAZA.ry + 4; y++) for (let x = PLAZA.x - PLAZA.rx - 4; x <= PLAZA.x + PLAZA.rx + 4; x++) {
    const e = ((x - PLAZA.x) / PLAZA.rx) ** 2 + ((y - PLAZA.y) / PLAZA.ry) ** 2 + (noise(x * 2, y * 2) - 0.5) * 0.25;
    if (e > 1) continue;
    if (e > 0.88) { put(x, y, pd); continue; }
    if (ti < 2) { put(x, y, detail(mix(pc, pd, noise(x * 5, y * 5) * 0.44), 0, x, y, 0.36)); continue; }
    if (texture) { put(x, y, detail(pc, 2, x, y, 0.54)); continue; }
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
const VISITOR_ANCHORS = {
  plaza: ['square', 13, 13], lodge: ['housing', 8, 7], depot: ['loading', 18, 11],
  forge: ['eastSquare', -20, 5], camp: ['upperLane', -3, -8], hq: ['northSquare', 0, 15],
};

/* A58: deterministic scene-only placement. Keep small ornaments clear of
   building hit rectangles, graph roads, existing lamps and each other.
   A crowded old save keeps all items; only ornaments with a clear visual
   position are drawn. No position is written to the save. */
const LIFE_ART = {
  diner: ['stallR', 'westSquare'], ice: ['stallB', 'eastSquare'],
  works: ['p:workbench', 'loading'], tea: ['p:shop', 'housing'],
  spa: ['p:well', 'northWest'], gift: ['boothStar', 'northEast'],
};
export function layoutTownDecor(scene, placed = {}, shops = []) {
  const out = [], omitted = [];
  const buildings = Object.values(scene.spots);
  const roads = Object.entries(scene.graph).flatMap(([a, links]) => links.filter(b => a < b).map(b => [scene.points[a], scene.points[b]]));
  const dist = (x, y, a, b) => {
    const dx = b[0]-a[0], dy = b[1]-a[1], t = Math.max(0, Math.min(1, ((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy || 1)));
    return Math.hypot(x-a[0]-t*dx, y-a[1]-t*dy);
  };
  const overlaps = (a,b) => a.x < b.x+b.w && a.x+a.w > b.x && a.y < b.y+b.h && a.y+a.h > b.y;
  function tryPlace(item, center, w, h, maxR) {
    // Test nearest candidate rings first; stable ordering makes a render
    // of identical state independent of animation time and random state.
    for (let rad=18; rad<=maxR; rad+=9) for (let i=0;i<16;i++) {
      const theta = Math.PI*2*i/16, x = Math.round(center[0]+rad*Math.cos(theta)), y = Math.round(center[1]+rad*.65*Math.sin(theta));
      const box = {x:x-w/2-2,y:y-h-2,w:w+4,h:h+4};
      if (box.x<8 || box.y<8 || box.x+box.w>SCENE_W-8 || box.y+box.h>SCENE_H-8) continue;
      if (buildings.some(b=>overlaps(box,b)) || out.some(o=>overlaps(box,o.box))) continue;
      if (scene.lamps.some(p=>Math.hypot(x-p[0],y-p[1])<14)) continue;
      if (roads.some(([a,b])=>dist(x,y,a,b)<w/2+8 || dist(x,y-h/2,a,b)<w/2+6)) continue;
      out.push({...item,x,y,w,h,box}); return;
    }
    omitted.push(item.id);
  }
  // Larger life-facility markers first. The same existing facilities are
  // illustrated at every tier; their size and level reflect engine lifeInfo.
  for (const shop of shops) {
    const def = LIFE_ART[shop.id];
    if (!def || (!shop.lv && !shop.scar)) continue;
    const [sprite,node] = def, [sw,sh] = sizeOf(sprite);
    if (!sw || !sh || !scene.points[node]) continue;
    const k = Math.min(22/sw,24/sh);
    tryPlace({id:shop.id,kind:'life',sprite,k,lv:shop.lv,scar:!!shop.scar},scene.points[node],sw*k,sh*k,144);
  }
  for (const [bid, items] of Object.entries(placed)) {
    const spot = scene.spots[bid], center = bid==='plaza' ? scene.points.square : spot ? [spot.x+spot.w/2,spot.y+spot.h] : null;
    if (!center) continue;
    for (const id of items) {
      const rr = decoRaster(id);
      if (!rr) { omitted.push(id); continue; }
      const k = Math.min(12/rr.w,16/rr.h);
      tryPlace({id,kind:'deco',k,building:bid},center,rr.w*k,rr.h*k,132);
    }
  }
  return { items:out.sort((a,b)=>a.y-b.y), omitted };
}

export function createTownWorld({ host, onOpen, onVisit }) {
  const wrap = document.createElement('div');
  wrap.className = 'tw-wrap';
  const spots = document.createElement('div');
  spots.className = 'tw-spots';
  spots.setAttribute('role', 'group');
  spots.setAttribute('aria-label', '마을 건물과 동료');
  const people = document.createElement('div');
  people.className = 'tw-people';
  const speech = document.createElement('div');
  speech.className = 'tw-speech';
  speech.setAttribute('role', 'status');
  speech.hidden = true;
  people.append(speech);
  wrap.append(spots, people);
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
  const vista = new Image();
  vista.decoding = 'async';
  vista.onload = () => { dirty = true; if (active) kick(); };
  vista.src = DISTANT_LAND;
  const cast = new Image();
  cast.decoding = 'async';
  cast.onload = () => { dirty = true; if (active) kick(); };
  cast.src = TOWN_CAST;

  const btns = new Map();
  const visitors = new Map();
  let st = { ti: 0, phase: 'day', pop: 0, locked: {}, mates: [], visits: [], visitDay: -1, placed: {}, shops: [] };
  let decorations = {items:[], omitted:[]};
  let G = graphOf(0), points = NODES;
  let scene = null, plate = null, overview = false, fallbackRoads = null;
  const plates = new Map();
  async function fetchPlate(image, url, seedCache) {
    const cache = seedCache ? await window.caches?.open(`squad-v${PATCH.ver}`).catch(() => null) : null;
    const hit = await cache?.match(url).catch(() => null);
    const response = hit || await fetch(url);
    if (!response.ok) throw new Error('마을 원화를 받지 못했어요');
    if (!hit && cache) await cache.put(url, response.clone()).catch(() => {});
    image.src = URL.createObjectURL(await response.blob());
  }
  function loadPlate(next, retry = false) {
    if (plates.has(next.id)) return plates.get(next.id);
    const image = new Image();
    image.decoding = 'async';
    const release = () => { if (image.src.startsWith('blob:')) URL.revokeObjectURL(image.src); };
    const failed = () => { release(); plates.delete(next.id); };
    image.onload = () => {
      release();
      if (scene === next) { dirty = true; if (active) kick(); }
    };
    image.onerror = failed;
    plates.set(next.id, image);

    const worker = location.protocol === 'https:' && navigator.serviceWorker;
    // 처음 설치할 때 받은 원화를 같은 캐시에 담는다. 실패를 재시도할 때는
    // 브라우저에 남은 실패 이미지 대신 새 응답으로 원화를 연다.
    if ((worker && !worker.controller) || retry) {
      fetchPlate(image, new URL(next.src, location.href).href, worker && !worker.controller).catch(failed);
    } else image.src = next.src;
    return image;
  }
  function useScene(next) {
    releasePair();
    scene = next;
    fallbackRoads = null;
    points = next.points;
    G = next.graph;
    cameraMode = '';
    agents = [];
    zombies = [];
    plate = loadPlate(next);
  }
  window.addEventListener('online', () => {
    if (scene && !plates.has(scene.id)) plate = loadPlate(scene, true);
  });
  let scale = 1, dpr = 1, padT = 0;
  let active = false, wantActive = false, raf = 0, last = 0, dirty = true, cameraMode = '';
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const R = rng(4242);
  let agents = [], zombies = [], parts = [], bubble = null;
  let clock = 0;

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
  function defenseCanvas(id,lv) {
    const key='defense:'+id+':'+lv;
    if(!cache.has(key)){const rr=facilityRaster(id,lv);cache.set(key,rr?rasterToCanvas(rr):null);}
    return cache.get(key);
  }
  function defenseItems() {
    if(!scene || st.locked.fort) return [];
    const [gx,gy]=scene.points.gate;
    // Fixed display anchors along either flank of gate; no storage or player placement.
    const offsets={barricade:[-52,14],tower:[-100,-12],lamp:[-33,-10],bell:[-137,15],magazine:[100,-12],infirmary:[137,15],mg_tower:[-82,30],mortar:[82,30]};
    return (st.defenseFacilities||[]).filter(f=>FACILITY_ART_IDS.includes(f.id)).map(f=>{
      const [dx,dy]=offsets[f.id],x=gx+dx,y=Math.min(SCENE_H-3,gy+dy);
      return {...f,x,y,w:34,h:50,kind:'defense'};
    });
  }
  // Diagnostics distinguish ownership from the actually painted viewport. Never report offscreen tiles as drawn.
  let defenseDrawn=[], defenseView=null;
  function drawDefenseFacility(o) {
    defenseDrawn.push(o.id);
    shadow(o.x,o.y,26,.28);
    canvasDraw(defenseCanvas(o.id,o.level),o.x,o.y,.8,0,o.active?1:.48);
    g.fillStyle=o.active?'#FFD88A':'#C77DFF';
    for(let i=0;i<o.level;i++)g.fillRect(Math.round(o.x-5+i*4),Math.round(o.y-43),3,3);
  }
  function decorationCanvas(id) {
    const key = 'deco:' + id;
    if (!cache.has(key)) { const rr = decoRaster(id); cache.set(key, rr ? rasterToCanvas(rr) : null); }
    return cache.get(key);
  }
  function drawDecoration(o) {
    shadow(o.x,o.y,o.w*.85,.28);
    if (o.kind==='deco') canvasDraw(decorationCanvas(o.id),o.x,o.y,o.k);
    else {
      draw(o.sprite,o.x,o.y,o.k,0,o.scar ? .48 : 1);
      // Small level lights, not another interactive facility or economy.
      g.fillStyle='#241A2C'; g.fillRect(Math.round(o.x-7),Math.round(o.y-o.h-5),14,5);
      if (o.scar) { g.fillStyle='#C77DFF'; g.fillRect(Math.round(o.x-5),Math.round(o.y-o.h-4),10,3); }
      else for (let i=0;i<o.lv;i++) { g.fillStyle='#FFD88A'; g.fillRect(Math.round(o.x-5+i*4),Math.round(o.y-o.h-4),3,3); }
    }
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
      el.addEventListener('click', (e) => { if (dragMoved && e.detail) { e.preventDefault(); return; } onOpen(b); });
      spots.appendChild(el);
      btns.set(b.id, el);
    }
  }
  function syncVisitors() {
    for (const [id, item] of visitors) {
      if (st.visits.some((v) => v.id === id)) continue;
      item.button.remove();
      visitors.delete(id);
    }
    for (const visit of st.visits) {
      const { id, spot, location, tapped } = visit;
      const name = ROSTER_MATES[id].name;
      if (!visitors.has(id)) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'tw-visitor';
        button.dataset.visitor = id;
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          if (!dragMoved || !event.detail) onVisit(id);
        });
        spots.append(button);
        visitors.set(id, { button, actor: { role: 'mate', mate: id, visit: true, state: 'act', stn: { pose: 'idle' }, face: 'down', alpha: 1 } });
      }
      const item = visitors.get(id);
      item.spot = spot;
      item.button.textContent = (tapped ? '✓ ' : '… ') + name;
      item.button.classList.toggle('talked', tapped);
      item.button.setAttribute('aria-label', `${tapped ? '대화 다시 보기' : '이야기하기'} · ${name} · ${location}`);
    }
  }
  function place() {
    const layout = scene || TOWN_SCENES[st.ti];
    for (const [id, el] of btns) {
      const h = layout.spots[id];
      el.style.left = (h.x * scale) + 'px';
      el.style.top = (h.y * scale) + 'px';
      el.style.width = Math.max(44, h.w * scale) + 'px';
      el.style.height = Math.max(44, h.h * scale) + 'px';
    }
    const counts = new Map();
    for (const { spot } of visitors.values()) counts.set(spot, (counts.get(spot) || 0) + 1);
    const placed = new Set();
    for (const { spot, button, actor } of visitors.values()) {
      const [node, dx, dy] = VISITOR_ANCHORS[spot] || VISITOR_ANCHORS.plaza;
      const [x, y] = scene.points[node];
      const spread = counts.get(spot) > 1 ? (placed.has(spot) ? 22 : -22) : 0;
      placed.add(spot);
      actor.x = x + dx + spread;
      actor.y = y + dy;
      button.style.left = Math.round(actor.x * scale) + 'px';
      button.style.top = Math.round(actor.y * scale) + 'px';
      button.style.height = Math.max(44, Math.round(25 * scale + 20)) + 'px';
    }
  }
  function fitTags() {
    const hr = host.getBoundingClientRect();
    if (!hr.width) return;
    for (const el of btns.values()) {
      const tag = el.querySelector('.tw-tag');
      tag.style.setProperty('--dx', '0px');
      const hit = el.getBoundingClientRect();
      const center = (hit.left + hit.right) / 2;
      const hidden = center < hr.left + 12 || center > hr.right - 12;
      el.classList.toggle('label-offscreen', hidden);
      if (hidden) continue;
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
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    const wide = w >= 680 && w >= h;
    const mode = wide ? 'wide' : 'portrait';
    const changed = cameraMode !== mode;
    const x = cameraMode && !changed ? (host.scrollLeft + w / 2) / scale : PLAZA.x;
    const y = cameraMode && !changed ? (host.scrollTop + h / 2 - padT) / scale : PLAZA.y - 50;
    scale = overview ? Math.min(w / SCENE_W, h / SCENE_H) :
      wide ? Math.max(w / SCENE_W, h / SCENE_H) : Math.max(w / 360, h / (SCENE_H + 42));
    padT = Math.max(0, (h - SCENE_H * scale) * 0.43);
    wrap.style.width = Math.round(SCENE_W * scale) + 'px';
    wrap.style.height = Math.round(SCENE_H * scale) + 'px';
    wrap.style.margin = `${Math.round(padT)}px auto 0`;
    if (wide) {
      host.scrollLeft = Math.max(0, (SCENE_W * scale - w) / 2);
      host.scrollTop = Math.max(0, (SCENE_H * scale - h) * 0.46);
    } else {
      host.scrollLeft = Math.max(0, (changed && scene ? scene.points.square[0] : x) * scale - w / 2);
      host.scrollTop = changed ? 0 : Math.max(0, y * scale + padT - h / 2);
    }
    cameraMode = mode;
    dpr = Math.min(2, (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1);
    const bw = Math.round(sr.width * dpr), bh = Math.round(sr.height * dpr);
    if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; }
    place();
    dirty = true;
  }
  if (typeof ResizeObserver === 'function') new ResizeObserver(() => { resize(); if (active) frame(performance.now()); fitTags(); }).observe(host);
  host.addEventListener('scroll', () => { fitTags(); dirty = true; if (!raf) frame(performance.now()); }, { passive: true });
  let drag = null, dragMoved = false;
  host.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    dragMoved = false;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, sl: host.scrollLeft, st: host.scrollTop };
  });
  // 스크롤은 포인터로 직접 처리한다. 브라우저 제스처가 다음 탭을 삼키지 않게 한다.
  host.addEventListener('touchmove', (event) => {
    if (drag && event.touches.length === 1 && event.cancelable) event.preventDefault();
  }, { passive: false });
  window.addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 6) dragMoved = true;
    if (!dragMoved) return;
    host.scrollLeft = drag.sl - dx;
    host.scrollTop = drag.st - dy;
  });
  function releaseDrag(event) {
    if (drag?.id === event.pointerId) drag = null;
  }
  window.addEventListener('pointerup', releaseDrag);
  window.addEventListener('pointercancel', releaseDrag);

  /* ---------- 사람 ---------- */
  // BR7: view-only duties; names match the BR8 representative manifest.
  const duties = {
    bori: {medic:6,board2:3,well:3,lodgeBench:2,talk1:1,house:1},
    penguin: {radio:6,board:5,board2:3,talk2:2,fire1:1,lodgeBench:1,house:1},
    fox: {train1:6,train2:4,yard:3,fire2:3,lodgeBench:2,talk1:1,house:1},
  };
  let pair = null, pairNext = 0;
  const rest = k => /^(house|lodgeBench|sit|fire|talk)/.test(k);
  const safe = k => /^(house|lodgeBench|sit|gate)/.test(k);
  function stationsFor(map) {
    const out = [];
    for (const [k, w] of Object.entries(map)) {
      if (!w) continue;
      if (k === 'house') { out.push({key:k,w}); continue; }
      const s = STATIONS[k];
      if (!s || !tierOk(s, st.ti)) continue;
      const f = st.life?.facilities?.[s.need];
      if (s.need && (st.locked[s.need] || f?.locked || f?.scar)) continue;
      out.push({key:k,w});
    }
    return out;
  }
  function options(a) {
    const representative = st.ti <= 1 && duties[a.mate];
    const map = st.alarm && a.mate ? {house:3,lodgeBench:3,sit1:2,sit2:2,gate1:1}
      : representative || a.st;
    return stationsFor(map).map(o => ({...o,w:o.w * (!representative || st.alarm ? 1 :
      st.phase === 'night' ? (rest(o.key) ? 5 : o.key === 'radio' ? 1 : .12) :
      st.phase === 'dusk' ? (rest(o.key) || o.key === 'yard' ? 4 : .8) :
      st.phase === 'dawn' ? (rest(o.key) ? 2 : 1) : (rest(o.key) ? .6 : 2))}));
  }
  function free(key,a) {
    return !agents.some(b=>b!==a && (b.goal===key || b.at===key));
  }
  function pick(a) {
    const opts = options(a).filter(o=>free(o.key,a));
    const next = opts.filter(o=>o.key!==a.goal && o.key!==a.lastDuty);
    const pool = next.length ? next : opts;
    let r=R()*pool.reduce((n,o)=>n+o.w,0);
    for(const o of pool){r-=o.w;if(r<=0)return o.key;}
    return pool[0]?.key || null;
  }
  function stationOf(a,key) {
    const base = key==='house' ? {face:'up',pose:'enter',t:[5,12]} : STATIONS[key];
    const S=sceneStation(scene,key,base,a.home);
    if(st.ti<=1 && !st.alarm && duties[a.mate]){
      const action = a.mate==='bori' ? {medic:a.lastAction==='bandage'?'offerWater':'bandage',well:'offerWater',board2:'research'} :
        a.mate==='penguin' ? {radio:'receive',board:'writeLog',board2:'writeLog'} :
        {train1:'punch',train2:'punch',yard:'serveMeal',fire2:'serveMeal'};
      S.lifeAction=action[key] || null;
      if(S.lifeAction==='serveMeal') S.pose='work';
      if(S.lifeAction==='bandage'||S.lifeAction==='offerWater') S.pose='work';
    }
    return S;
  }
  function plan(a,key) {
    if(!free(key,a))return null;
    const S=stationOf(a,key), from=a.anchor || nearestNode(a.x,a.y,G,points);
    if(!points[from] || !points[S.node])return null;
    const nodes=route(G,from,S.node,points);
    if(!nodes || nodes.some((n,i)=>!points[n] || (i && !G[nodes[i-1]]?.includes(n))))return null;
    return {S,path:[...nodes.map(n=>[...points[n],n]),[S.x,S.y,null]]};
  }
  function startPath(a,key,p) {
    a.goal=key;a.stn=p.S;a.path=p.path;a.state='walk';a.alpha=1;
    a.depart=[a.x,a.y];
  }
  function idle(a) {
    a.path=[];a.goal=a.at||null;a.stn={pose:'idle',face:a.face,t:[2,4]};a.state='act';a.t=2+R()*2;a.alpha=1;
  }
  function send(a) {
    const key=pick(a), p=key && plan(a,key);
    if(!p){idle(a);return;}
    startPath(a,key,p);
  }
  function spawn(def) {
    const a={...def,state:'act',t:3,path:[],flip:R()<.5,back:false,step:R()*4,alpha:1,goal:null,at:null};
    const key=options(a).find(o=>o.key!=='house'&&free(o.key,a))?.key;
    if(key){
      a.goal=key;a.stn=stationOf(a,key);a.x=a.stn.x;a.y=a.stn.y;a.anchor=a.stn.node;arrive(a);
    }else{
      // When workstations are full, wait on an existing graph node, never
      // claim a duplicate station or invent a shortcut through buildings.
      const ns=Object.keys(points).filter(n=>G[n]?.length);
      const n=ns.find(n=>agents.every(b=>Math.hypot(b.x-points[n][0],b.y-points[n][1])>10))||ns[agents.length%ns.length];
      a.anchor=n;[a.x,a.y]=points[n];idle(a);
    }
    return a;
  }
  function releasePair() {
    if(!pair)return;
    for(const a of pair.actors){a.pair=false;idle(a);}
    pair=null;pairNext=clock+24+R()*12;
  }
  function tickPair() {
    if(pair){
      if(st.alarm || st.ti>1 || pair.actors.some(a=>!agents.includes(a)||visitors.has(a.mate)) || clock>pair.deadline){releasePair();return;}
      if(!pair.until && pair.actors.every(a=>a.state==='act'&&a.at===a.goal)){
        for(const a of pair.actors){a.stn={...a.stn,pose:'talk',lifeAction:null};}
        pair.until=clock+4;
      }
      if(pair.until && clock>=pair.until)releasePair();
      return;
    }
    if(st.alarm||st.ti>1||reduce||clock<pairNext)return;
    pairNext=clock+5;
    const candidates=agents.filter(a=>duties[a.mate]&&a.state==='act'&&a.at&&a.alpha>.9&&!visitors.has(a.mate));
    const pairs=[['bori','fox'],['bori','penguin'],['fox','penguin']];
    const available=pairs.filter(ids=>ids.every(id=>candidates.some(a=>a.mate===id)));
    if(!available.length)return;
    const ids=available[Math.floor(R()*available.length)];
    const actors=ids.map(id=>candidates.find(a=>a.mate===id));
    if(actors.some(a=>!a))return;
    const slots=st.ti===1 ? [['talk1','talk2'],['talk3','talk4']] : [['talk1','talk2']];
    let keys,plans;
    for(const choice of slots){const ps=actors.map((a,i)=>plan(a,choice[i]));if(ps.every(Boolean)){keys=choice;plans=ps;break;}}
    if(!plans)return;
    // Reserve both destinations synchronously before either actor advances.
    let travel=0;
    for(let i=0;i<2;i++){
      const a=actors[i],p=plans[i];let x=a.x,y=a.y,d=0;
      for(const q of p.path){d+=Math.hypot(q[0]-x,q[1]-y);[x,y]=q;}
      travel=Math.max(travel,d/(a.speed||14));
    }
    pair={actors,deadline:clock+travel+12,until:0};
    actors.forEach((a,i)=>{a.pair=true;startPath(a,keys[i],plans[i]);});
  }
  function syncAgents() {
    const want = [];
    for (const r of ROLES) {
      if (r.need && st.locked[r.need]) continue;
      const n = r.n[st.ti] | 0;
      for (let i = 0; i < n; i++) want.push({ key: r.id + i, role: r.id, name: r.name, kind: r.kind, st: r.st, lines: r.lines, cart: r.cart, speed: r.id === 'porter' ? 19 : 14 });
    }
    for (const id of st.mates) { const M = MATES[id]; if (M && !visitors.has(id)) want.push({ key: 'mate:' + id, role: 'mate', mate: id, st: M.st, lines: M.lines, speed: 14, home: 0 }); }
    const nf = folkCount(st.pop);
    for (let i = 0; i < nf; i++) want.push({ key: 'folk' + i, role: 'folk', kind: FOLK[i % FOLK.length], st: FOLK_ST, speed: 9 + (i % 3) * 2, home: i });
    const keep = new Map(agents.map((a) => [a.key, a]));
    agents = want.filter(def=>keep.has(def.key)).map(def=>Object.assign(keep.get(def.key),def));
    if(pair && pair.actors.some(a=>!agents.includes(a)))releasePair();
    for(const def of want) if(!keep.has(def.key))agents.push(spawn(def));
    for(const a of agents) if(a.goal && (!stationsFor({[a.goal]:1}).length || (st.alarm&&a.mate&&!safe(a.goal))))idle(a);
    // 밤의 좀비(성 밖 남쪽)
    const nz = st.alarm ? 5 + st.ti : st.phase === 'night' ? 3 + st.ti : st.phase === 'dusk' ? 1 : 0;
    while (zombies.length < nz) {
      const edge = [scene.points.outside[0] - 45, scene.points.outside[1]];
      const range = 90;
      zombies.push({ x: edge[0] + R() * range, y: edge[1] + R() * 17, min: edge[0], range, tx: edge[0] + R() * range, t: R() * 3, f: R() * 4 });
    }
    zombies.length = nz;
  }
  function stepAgents(dt) {
    tickPair();
    for (const a of agents) {
      if (a.state === 'act') {
        if(a.pair)continue;
        a.t -= dt;
        if (a.stn && a.stn.pose === 'enter') a.alpha = Math.max(0, a.alpha - dt * 2);
        if (a.stn?.pose === 'train' && Math.floor(clock * 1.6) !== a.beat) {
          a.beat = Math.floor(clock * 1.6);
          sparks(a.x + 9, a.y - 7);
        }
        if (a.stn && a.stn.pose === 'hammer' && Math.floor(clock * 1.8) !== a.beat) { a.beat = Math.floor(clock * 1.8); sparks(a.x + (a.flip ? -8 : 8), a.y - 6); }
        if (a.t <= 0) { a.alpha = 1; send(a); }
        continue;
      }
      if (a.state !== 'walk') continue;
      const tgt = a.path[0];
      if (!tgt) { arrive(a); continue; }
      const dx = tgt[0] - a.x, dy = tgt[1] - a.y, d = Math.hypot(dx, dy);
      const v = (a.speed || 10) * dt;
      if (d <= v) { a.x = tgt[0]; a.y = tgt[1]; if(tgt[2])a.anchor=tgt[2]; a.path.shift(); if (!a.path.length) arrive(a); continue; }
      a.x += (dx / d) * v; a.y += (dy / d) * v;
      if(a.at && a.depart && Math.hypot(a.x-a.depart[0],a.y-a.depart[1])>5)a.at=null;
      if (Math.abs(dx) > 0.3) a.flip = dx < 0;
      a.face = Math.abs(dy) > Math.abs(dx) * 0.72 ? (dy < 0 ? 'up' : 'down') : (dx < 0 ? 'left' : 'right');
      a.step += dt * 7;
    }
    for (const z of zombies) {
      if (z.t > 0) { z.t -= dt; continue; }
      const dx = z.tx - z.x;
      if (Math.abs(dx) < 1) { z.tx = z.min + R() * z.range; z.t = 1 + R() * 4; continue; }
      z.x += Math.sign(dx) * 4 * dt; z.f += dt * 5;
    }
    for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt; p.life -= dt; }
    parts = parts.filter((p) => p.life > 0);
  }
  function arrive(a) {
    a.state = 'act';
    const S = a.stn;
    a.at=a.goal; if(S.node)a.anchor=S.node; a.lastDuty=a.goal; a.lastAction=S.lifeAction||a.lastAction;
    if(a.pair)S.pose='idle';
    a.t = S.t[0] + R() * (S.t[1] - S.t[0]);
    a.face = S.face || 'down';
    if (S.face === 'left') a.flip = true; else if (S.face === 'right') a.flip = false;
  }
  function sparks(x, y) {
    if (reduce || parts.length > 140) return;
    for (let i = 0; i < 5; i++) parts.push({ kind: 'spark', x, y, vx: (R() - 0.5) * 40, vy: -20 - R() * 30, g: 90, life: 0.35 + R() * 0.3 });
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
  // 앞·뒤 시트에서 몸통과 발을 나눠 만든 보행 프레임. 이동 중에도 발 끝을 월드 좌표에 둔다.
  const citizenFrames = new Map();
  const stride = [0, 1, 0, -1];
  function citizenFrame(name, side, frame, seated, source = art, rect = SPRITES[name]) {
    const key = [name, side, frame, seated].join(':');
    if (citizenFrames.has(key)) return citizenFrames.get(key);
    if (!rect || !source.naturalWidth) return null;
    const [sx, sy, sw, sh] = rect;
    const c = document.createElement('canvas');
    c.width = sw + 8;
    c.height = sh + 4;
    const ctx = c.getContext('2d');
    const feet = Math.round(sh * 0.21);
    const split = Math.floor(sw / 2);
    const bodyWidth = side ? Math.round(sw * 0.82) : sw;
    const bodyX = Math.round((c.width - bodyWidth) / 2);
    const bodyHeight = sh - feet;
    const swing = stride[frame] * 2;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(source, sx, sy, sw, bodyHeight, bodyX, seated ? feet - 1 : 0, bodyWidth, bodyHeight);
    for (const [sourceX, sourceWidth, sign] of [[0, split, 1], [split, sw - split, -1]]) {
      const destWidth = Math.round(sourceWidth * bodyWidth / sw);
      ctx.drawImage(source, sx + sourceX, sy + bodyHeight, sourceWidth, feet,
        bodyX + Math.round(sourceX * bodyWidth / sw) + (side ? swing * sign : 0),
        bodyHeight + (seated ? 2 : swing * sign), destWidth, seated ? Math.round(feet * 0.72) : feet);
    }
    citizenFrames.set(key, c);
    return c;
  }

  function drawTool(a, pose, t, dir) {
    if (pose !== 'hammer' && pose !== 'train' && pose !== 'signal') return;
    const strike = !reduce && t * (pose === 'hammer' ? 1.8 : 1.6) % 1 < 0.28;
    const x = a.x + dir * 6;
    const y = a.y - 12;
    g.save();
    g.translate(x, y);
    g.scale(dir, 1);
    g.strokeStyle = '#483039';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(strike ? 8 : 4, strike ? 4 : -7);
    g.stroke();
    g.strokeStyle = pose === 'signal' ? '#96dad7' : pose === 'hammer' ? '#e7af71' : '#cf8e62';
    g.lineWidth = 1.5;
    g.stroke();
    if (pose === 'hammer') {
      g.fillStyle = '#d3b7ae';
      g.fillRect(strike ? 7 : 3, strike ? 2 : -9, 5, 3);
    }
    g.restore();
  }

  function drawAgent(a, t) {
    if (a.alpha <= 0.01) return;
    const pose = a.state === 'act' ? a.stn?.pose : 'walk';
    const face = a.face || 'down';
    const side = face === 'left' || face === 'right';
    const flip = face === 'left';
    const dir = flip ? -1 : 1;
    const step = pose === 'walk' && !reduce ? Math.floor(a.step) % 4 : 0;
    shadow(a.x, a.y, 12, 0.38 * a.alpha);
    const castTile = a.mate && townCastTile(a.mate);
    if (castTile && cast.naturalWidth && face !== 'up') {
      const frame = citizenFrame('cast:' + a.mate, side, step, pose === 'sit', cast, castTile);
      canvasDraw(frame, a.x, a.y + 1, 0.265, flip, a.alpha);
    } else if (a.role === 'mate') {
      const front = face !== 'up';
      const f = pose === 'walk' ? step + (front ? 4 : 0) : pose === 'speech' && !reduce ? 11 + (Math.floor(t * 3) % 2) : front ? 9 : 8;
      const c = heroCanvas(a.mate, f);
      if (side) {
        g.save(); g.translate(a.x, a.y); g.scale(0.84, 1);
        canvasDraw(c, 0, pose === 'sit' ? 1 : 0, 1.05, flip, a.alpha);
        g.restore();
      } else canvasDraw(c, a.x, a.y + (pose === 'sit' ? 2 : 0), 1.05, 0, a.alpha);
    } else {
      const name = face === 'up' && a.kind[1] ? a.kind[1] : a.kind[0];
      canvasDraw(citizenFrame(name, side, step, pose === 'sit'), a.x, a.y + 2, 0.54, flip, a.alpha);
    }
    drawTool(a, pose, t, dir);
    // BR8 adapter point: existing props only until the reviewed atlas is merged.
    if(a.state==='act' && !st.alarm && st.ti<=1){
      const prop={bandage:'bottle',offerWater:'bottle',research:'board',writeLog:'board',serveMeal:'cauldron'}[a.stn?.lifeAction];
      if(prop)draw('p:'+prop,a.x+dir*9,a.y-7,.52);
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
  }
  function icon(x, y, s) {
    g.fillStyle = '#FFF6E8'; g.strokeStyle = '#2A2244'; g.lineWidth = 0.8;
    g.beginPath(); g.ellipse(x, y, 5, 3.6, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#2A2244'; g.font = '700 6px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y + 0.3); g.textAlign = 'left';
  }
  function drawSpeech(view, t) {
    if (bubble) {
      const a = bubble.a;
      const here = a.visit ? visitors.get(a.mate)?.actor === a : agents.includes(a);
      if (t > bubble.until || !here) bubble = null;
    }
    speech.hidden = !bubble;
    if (bubble) {
      const { a, text } = bubble;
      speech.classList.toggle('tw-visit-speech', !!a.visit);
      if (speech.textContent !== text) speech.textContent = text;
      const half = (speech.offsetWidth / 2 + 5) / scale;
      const x = Math.max(view.x0 + half, Math.min(view.x1 - half, a.x));
      const y = a.y - (a.visit ? Math.max(25 + 26 / scale, 50 / scale) : 31);
      speech.style.transform = `translate(${Math.round(x * scale)}px,${Math.round(y * scale)}px) translate(-50%, -100%)`;
    }
  }

  /* 단계 6: 침식 흔적(보랏빛 덩굴) · 고친 자리(판자 · 반창고) · 잠든 주민(Zzz) — 건물 몸채 위에 */
  function drawFortMarks(t) {
    if (st.locked.fort || !st.fort) return;
    const { fixed, scar, sleep } = st.fort;
    if (!fixed && !scar && !sleep) return;
    const spot = scene.spots.fort;
    const x = spot.x + spot.w / 2;
    const y = spot.y + spot.h * 0.75;
    const w = spot.w * 0.6;
    const r = rng(129);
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
      const bob = reduce || st.low ? 0 : Math.sin(t * 1.6) * 2;
      g.fillStyle = '#E9D8FF';
      const z = (zx, zy, s) => { g.fillRect(zx, zy, s, 1); g.fillRect(zx + s - 1 - Math.floor(s / 2), zy + Math.floor(s / 2), 1, 1); g.fillRect(zx, zy + s - 1, s, 1); };
      z(Math.round(x + w * 0.32), Math.round(y - 30 + bob), 4); z(Math.round(x + w * 0.4), Math.round(y - 38 + bob), 5);
    }
  }

  function drawFallback() {
    const night = st.phase === 'night';
    g.fillStyle = night ? '#28233b' : '#554347';
    g.fillRect(0, 0, SCENE_W, SCENE_H);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    if (!fallbackRoads) {
      fallbackRoads = new Path2D();
      for (const [from, neighbours] of Object.entries(scene.graph)) {
        for (const to of neighbours) {
          if (from >= to) continue;
          fallbackRoads.moveTo(...scene.points[from]);
          fallbackRoads.lineTo(...scene.points[to]);
        }
      }
    }
    g.lineWidth = 18;
    g.strokeStyle = night ? '#594656' : '#805f54';
    g.stroke(fallbackRoads);
    g.lineWidth = 11;
    g.strokeStyle = night ? '#806272' : '#ab8468';
    g.stroke(fallbackRoads);
    for (const [id, spot] of Object.entries(scene.spots)) {
      if (id === 'quests' || id === 'lab') continue;
      const [sprite] = lookOf(id, st.ti)[0];
      const [w, h] = sizeOf(sprite);
      if (!w || !h) continue;
      const x = spot.x + spot.w / 2;
      const y = spot.y + spot.h * 0.93;
      const k = Math.min((spot.w * 0.86) / w, (spot.h * 0.93) / h);
      shadow(x, y, w * k * 0.9, 0.38);
      draw(sprite, x, y, k, 0, st.locked[id] ? 0.62 : 1);
    }
  }

  function paintScene(t, cr, ox, oy) {
    g.resetTransform();
    g.fillStyle = '#201724';
    g.fillRect(0, 0, cv.width, cv.height);
    const leavesEdges = !plate?.naturalWidth || ox > 0 || oy > 0 || ox + SCENE_W * scale < cr.width - 1 || oy + SCENE_H * scale < cr.height - 1;
    if (leavesEdges && vista.naturalWidth) {
      g.filter = 'brightness(0.48)';
      g.drawImage(vista, 0, 0, cv.width, cv.height);
      g.filter = 'none';
    }
    g.setTransform(scale * dpr, 0, 0, scale * dpr, ox * dpr, oy * dpr);
    if (plate?.naturalWidth) {
      g.imageSmoothingEnabled = true;
      g.filter = st.phase === 'night' ? 'brightness(0.66) saturate(0.84)' :
        st.phase === 'dawn' ? 'brightness(1.05) saturate(0.81)' : 'none';
      g.drawImage(plate, 0, 0, SCENE_W, SCENE_H);
      g.filter = 'none';
    } else drawFallback();
    const board = scene.spots.quests;
    if (!st.locked.quests) draw('p:board', board.x + board.w / 2, board.y + board.h, 1.35);
    const lab = scene.spots.lab;
    if (!st.locked.lab) draw('lab2', lab.x + lab.w / 2, lab.y + lab.h, 0.56);
    drawFortMarks(t);
    const view = { x0: -ox / scale, y0: -oy / scale, x1: (cr.width - ox) / scale, y1: (cr.height - oy) / scale };
    defenseDrawn=[]; defenseView={...view,overview,scale};
    const castOnStreet = agents.map(actor=>({actor,y:actor.y}));
    for (const { actor } of visitors.values()) castOnStreet.push({actor,y:actor.y});
    for (const item of decorations.items) castOnStreet.push({item,y:item.y});
    for (const item of defenseItems()) castOnStreet.push({item,y:item.y});
    for (const {actor:a,item:o} of castOnStreet.sort((p,q)=>p.y-q.y)) {
      if (a && a.x > view.x0 - 35 && a.x < view.x1 + 35 && a.y > view.y0 && a.y < view.y1 + 25) drawAgent(a,t);
      if (o && o.x+o.w/2>=view.x0 && o.x-o.w/2<=view.x1 && o.y>=view.y0 && o.y-o.h-5<=view.y1) (o.kind==='defense'?drawDefenseFacility(o):drawDecoration(o));
    }
    for (const z of zombies) canvasDraw(zombieCanvas(Math.floor(z.f) % 4), z.x, z.y, 0.87, z.x > z.tx, 0.78);
    const glow = (x, y, radius, color) => {
      const rad = g.createRadialGradient(x, y, 0, x, y, radius);
      rad.addColorStop(0, color);
      rad.addColorStop(1, 'transparent');
      g.fillStyle = rad;
      g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    };
    const flicker = reduce || st.low ? 0.13 : 0.13 + Math.sin(t * 6) * 0.05;
    g.globalCompositeOperation = 'screen';
    for (const [x,y] of scene.lamps) glow(x, y, 18, `rgba(255,165,76,${flicker})`);
    if (st.alarm) {
      const [x,y] = scene.points.gate;
      glow(x, y, 78, `rgba(213,83,166,${0.19 + flicker * 0.7})`);
      glow(x - 37, y - 19, 21, 'rgba(255,89,135,0.45)');
      glow(x + 44, y - 17, 21, 'rgba(255,89,135,0.45)');
    }
    if (!st.ti) {
      const [x,y] = scene.points.fire;
      glow(x, y - 23, 37, `rgba(255,143,60,${flicker * 1.55})`);
    }
    for (const p of parts) if (p.kind === 'spark') {
      g.fillStyle = `rgba(255,201,105,${Math.min(1, p.life * 4)})`;
      g.fillRect(p.x, p.y, 1.2, 1.2);
    }
    g.globalCompositeOperation = 'source-over';
    drawSpeech(view, t);
    dirty = false;
  }

  /* 화면 한 장: 캔버스는 화면에 붙어 있고, 세계는 굴린 만큼 옮겨 그린다 */
  function frame(now) {
    if (!cv.width) return;
    const t = now / 1000;
    const cr = cv.getBoundingClientRect(), wr = wrap.getBoundingClientRect();
    if (!cr.width) return;
    const ox = wr.left - cr.left, oy = wr.top - cr.top;
    if (scene) paintScene(t, cr, ox, oy);
  }

  function loop(now) {
    raf = 0;
    if (!active) return;
    const dt = Math.min(0.1, (now - (last || now)) / 1000);
    if (now - last >= (st.low ? 66 : 45) || dirty) {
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
    if (best.role === 'mate') text = `${ROSTER_MATES[best.mate]?.name || best.mate}\n${best.lines[Math.floor(R() * best.lines.length)]}`;
    else if (best.lines) text = `${best.name}\n${best.lines[Math.floor(R() * best.lines.length)]}`;
    else { const pool = [...LINES.any, ...(LINES[TIER_ORDER[st.ti]] || []), ...(st.phase === 'night' ? LINES.night : [])]; text = pool[Math.floor(R() * pool.length)]; }
    bubble = { a: best, text, until: performance.now() / 1000 + 3 };
    if (best.pair) releasePair();
    if (best.state === 'walk') { idle(best); best.face = 'down'; }
    else best.t = Math.max(best.t, 3);
    kick();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { releasePair(); active = false; } else if (wantActive) { active = true; kick(); } });

  const api = {
    buttons: btns,
    setButtons: makeButtons,
    setOverview(on) {
      overview = on;
      wrap.classList.toggle('tw-overview', on);
      if (bubble?.a.visit) bubble = null;
      cameraMode = '';
      resize();
      fitTags();
      kick();
    },
    // Presentation only: focus the already present actor, never spawn/teleport
    // or invoke a visitor reward. A failed visual cue must leave its receipt pending.
    focusMate(id, text) {
      if (!active || st.alarm || !artOk || !cv.width || !host.clientWidth) return false;
      const a = visitors.get(id)?.actor || agents.find(x=>x.mate===id);
      if (!a || a.alpha < .5 || a.stn?.pose === 'enter') return false;
      host.scrollLeft = a.x * scale - host.clientWidth / 2;
      host.scrollTop = a.y * scale + padT - host.clientHeight / 2;
      const cr = cv.getBoundingClientRect(), wr = wrap.getBoundingClientRect();
      const x = a.x * scale + wr.left, y = a.y * scale + wr.top;
      if (!cr.width || !cr.height || x < cr.left || x > cr.right || y < cr.top || y > cr.bottom) return false;
      bubble = {a,text:[text,a.lines?.[0]].filter(Boolean).join('\n'),until:performance.now()/1000+5};
      dirty = true; frame(performance.now()); kick();
      return true;
    },
    focusVisitor(id) {
      const item = visitors.get(id);
      if (!item) return;
      host.scrollLeft = item.actor.x * scale - host.clientWidth / 2;
      host.scrollTop = item.actor.y * scale + padT - host.clientHeight / 2;
      item.button.focus({ preventScroll: true });
      dirty = true;
      kick();
    },
    sayVisitor(id, text) {
      const a = visitors.get(id)?.actor;
      if (!a) return;
      bubble = { a, text, until: performance.now() / 1000 + 7 };
      dirty = true;
      kick();
    },
    /* s: 마을 상태와 오늘 정해진 방문자 */
    update(s) {
      if (st.visitDay !== s.visitDay && bubble?.a.visit) bubble = null;
      if(s.alarm || s.ti!==st.ti || s.phase!==st.phase) releasePair();
      st = { ...st, ...s };
      const next = TOWN_SCENES[st.ti];
      if (next !== scene) useScene(next);
      decorations = layoutTownDecor(scene,st.placed,st.shops);
      syncVisitors();
      syncAgents();
      resize();
      frame(performance.now());
      fitTags();
    },
    setActive(on) {
      if(!on)releasePair();
      if (on && !wantActive && scene && navigator.onLine && !plates.has(scene.id)) plate = loadPlate(scene, true);
      if (!on && bubble?.a.visit) bubble = null;
      wantActive = !!on;
      active = wantActive && !document.hidden;
      if (active) { resize(); fitTags(); kick(); }
    },
    get artReady() { return artOk && !!plate?.naturalWidth; },
    get sceneReady() { return !!plate?.naturalWidth; },
    get defenseFacilities() { return {items:defenseItems().map(o=>({...o})),drawn:[...defenseDrawn],view:defenseView?{...defenseView}:null}; },
    get decorations() { return {items:decorations.items.map(o=>({...o,box:{...o.box}})),omitted:[...decorations.omitted]}; },
    /* 시험 · 점검용: 지금 사람들 */
    get agents() { return agents.map((a) => ({ role: a.role, mate: a.mate, x: Math.round(a.x), y: Math.round(a.y), state: a.state, goal: a.goal, at:a.at, anchor:a.anchor, action:a.stn?.lifeAction||null, pair:!!a.pair })); },
  };
  if (typeof window !== 'undefined') window.__townWorld = api;
  return api;
}
export const PROP_NAMES = Object.keys(PROPS);
