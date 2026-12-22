/* 한눈에 보는 마을의 원화, 건물 누르는 자리, 그림 속 보행 경로.
   제작 좌표는 768×512 검수 격자로 적고 화면에는 원화 비율인 768×432로 투영한다. */
export const SCENE_W = 768;
export const SCENE_H = 432;
const depth = (y) => y * SCENE_H / 512;
const point = ([x, y]) => [x, depth(y)];
const entries = (table, f) => Object.fromEntries(Object.entries(table).map(([id, value]) => [id, f(value)]));

const PATHS = [
  ['outside', 'gate', 'gateCourt', 'square', 'westSquare', 'northWest', 'northSquare', 'hq'],
  ['gateCourt', 'loading', 'depot'],
  ['loading', 'fort'],
  ['westSquare', 'housing', 'lodge', 'upperLane', 'camp', 'northWest'],
  ['square', 'eastSquare', 'northEast', 'northSquare'],
  ['eastSquare', 'forge', 'armory'],
  ['northEast', 'radioLane', 'radio'],
  ['gateCourt', 'guard', 'eastSquare'],
  ['square', 'fire'],
];

function scene(id, buildings, sites, lamps) {
  const points = entries(sites, point);
  const [boardX, boardY] = sites.westSquare;
  const [labX, labY] = sites.northWest;
  buildings.quests = [boardX - 20, boardY - 16, 44, 40];
  buildings.lab = [labX - 66, labY - 45, 66, 56];
  const spots = entries(buildings, ([x, y, w, h]) => ({ x, y: depth(y), w, h: depth(h) }));
  const graph = Object.fromEntries(Object.keys(points).map((key) => [key, []]));
  for (const path of PATHS) {
    for (let i = 1; i < path.length; i++) {
      graph[path[i - 1]].push(path[i]);
      graph[path[i]].push(path[i - 1]);
    }
  }
  return { id, src: `./assets/town/scene-${id}.webp`, points, graph, spots, lamps: lamps.map(point) };
}

export const TOWN_SCENES = [
  scene('tent', {
    hq: [308, 100, 182, 104], camp: [103, 91, 151, 61], lodge: [46, 170, 175, 69],
    depot: [85, 292, 181, 61], forge: [542, 166, 130, 87], armory: [653, 223, 108, 59],
    radio: [520, 46, 93, 105], guard: [466, 285, 151, 72], fort: [146, 354, 122, 64],
  }, {
    outside: [382, 491], gate: [373, 429], gateCourt: [375, 350], square: [404, 293], westSquare: [316, 270],
    northWest: [327, 231], northSquare: [410, 229], hq: [409, 213], loading: [291, 348], depot: [205, 365], fort: [254, 376],
    housing: [250, 261], lodge: [175, 245], upperLane: [245, 207], camp: [191, 159],
    eastSquare: [511, 272], northEast: [492, 229], forge: [626, 267], armory: [700, 285],
    radioLane: [519, 189], radio: [555, 157], guard: [486, 320], fire: [416, 279],
  }, [[301, 409], [445, 409], [411, 187], [632, 235], [476, 324], [205, 319]]),
  scene('wood', {
    hq: [288, 83, 187, 105], camp: [118, 103, 124, 59], lodge: [79, 176, 148, 84],
    depot: [81, 286, 186, 93], forge: [514, 173, 121, 93], armory: [626, 229, 122, 64],
    radio: [505, 39, 79, 113], guard: [437, 290, 159, 83], fort: [116, 380, 140, 69],
  }, {
    outside: [374, 495], gate: [360, 432], gateCourt: [362, 346], square: [391, 305], westSquare: [309, 274],
    northWest: [319, 218], northSquare: [399, 215], hq: [396, 196], loading: [273, 370], depot: [193, 376], fort: [246, 391],
    housing: [241, 265], lodge: [185, 255], upperLane: [249, 208], camp: [187, 156],
    eastSquare: [517, 279], northEast: [492, 221], forge: [586, 267], armory: [677, 291],
    radioLane: [506, 187], radio: [549, 156], guard: [505, 293], fire: [388, 287],
  }, [[312, 424], [411, 421], [403, 179], [588, 243], [503, 345], [206, 349]]),
  scene('stone', {
    hq: [353, 98, 139, 101], camp: [133, 103, 127, 65], lodge: [50, 157, 149, 79],
    depot: [100, 286, 147, 91], forge: [553, 173, 127, 100], armory: [641, 239, 113, 71],
    radio: [547, 67, 88, 86], guard: [471, 312, 161, 75], fort: [111, 378, 132, 63],
  }, {
    outside: [342, 501], gate: [350, 452], gateCourt: [361, 368], square: [397, 327], westSquare: [303, 302],
    northWest: [312, 242], northSquare: [450, 226], hq: [444, 199], loading: [280, 369], depot: [202, 375], fort: [235, 398],
    housing: [239, 267], lodge: [149, 239], upperLane: [238, 206], camp: [208, 162],
    eastSquare: [508, 303], northEast: [500, 256], forge: [600, 272], armory: [693, 310],
    radioLane: [549, 204], radio: [571, 153], guard: [528, 317], fire: [397, 304],
  }, [[276, 453], [397, 459], [423, 179], [603, 243], [490, 380], [194, 362]]),
  scene('steel', {
    hq: [340, 92, 147, 105], camp: [102, 96, 144, 73], lodge: [33, 146, 173, 90],
    depot: [86, 252, 156, 99], forge: [553, 157, 124, 103], armory: [647, 219, 103, 75],
    radio: [543, 52, 88, 95], guard: [459, 303, 122, 79], fort: [116, 352, 131, 69],
  }, {
    outside: [315, 493], gate: [318, 448], gateCourt: [358, 348], square: [404, 310], westSquare: [307, 281],
    northWest: [303, 235], northSquare: [443, 225], hq: [417, 200], loading: [265, 327], depot: [192, 346], fort: [235, 369],
    housing: [221, 253], lodge: [145, 237], upperLane: [230, 202], camp: [187, 160],
    eastSquare: [522, 290], northEast: [491, 241], forge: [603, 275], armory: [682, 299],
    radioLane: [540, 190], radio: [571, 146], guard: [505, 311], fire: [403, 293],
  }, [[269, 403], [375, 417], [411, 176], [605, 234], [478, 343], [172, 309]]),
];

const DUTIES = {
  anvil: ['forge', 1, 1], logs: ['forge', 24, 3], bench1: ['forge', -19, 6],
  train1: ['camp', -12, 1], train2: ['camp', 0, 5], train3: ['camp', 14, 0], aim: ['camp', 22, 5], yard: ['camp', -24, 4],
  radio: ['radio', 0, 0], board: ['westSquare', -6, 0], board2: ['westSquare', 8, 1],
  well: ['westSquare', 13, 8], talk1: ['square', -19, 5], talk2: ['square', -5, 5],
  talk3: ['square', 9, 3], talk4: ['square', 23, 3], fire1: ['fire', -19, 0], fire2: ['fire', 19, 0],
  sit1: ['eastSquare', -9, 6], sit2: ['housing', -9, 9], sit3: ['northWest', 8, 6],
  shop1: ['westSquare', -20, 16], shop2: ['eastSquare', 13, -6], sell1: ['westSquare', -17, 13], sell2: ['eastSquare', 18, -10],
  laundry: ['lodge', -14, 5], crops: ['housing', -11, 9], pond: ['housing', 10, -3],
  gate1: ['gateCourt', -23, -9], gate2: ['gateCourt', 19, -9], hqg1: ['hq', -13, 6], hqg2: ['hq', 16, 6],
  steps: ['northSquare', 1, -3], depot: ['depot', 0, 0], loading: ['loading', 0, 0],
  medic: ['housing', 14, 8], lodgeBench: ['lodge', 10, 9], marketYard: ['eastSquare', -9, 12],
  patrol: ['guard', 10, 4],
};

export function sceneStation(layout, key, action, home = 0) {
  const [node, dx, dy] = key === 'house' ? ['lodge', (home % 3 - 1) * 8, 2] : DUTIES[key];
  const [x, y] = layout.points[node];
  return { ...action, node, x: x + dx, y: y + depth(dy) };
}
