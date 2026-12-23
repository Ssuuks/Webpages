/* 도트 그림 데이터 — DOM 없음(노드 테스트에서 검사한다).
   격자는 한 글자 = 한 픽셀('.' 투명), 색은 시트마다 팔레트(한 글자 → '#rrggbb').
   큰 그림(거구·톱날·연기)은 같은 픽셀 밀도의 도형 명령(raster.js runOps)으로 그린다.
   영웅(heroines.js)·지역 좀비 옷(foes.js)·지역 땅과 소품(biomes.js)·지역 보스(bosses.js)·무한모드 장애물(obstacles.js)은 따로 모듈에 있고(art.js를 가져오지 않는다) 여기서 SHEETS·BIOME에 펼친다.
   외곽선(1px, 자두색)은 굽는 단계에서 자동으로 붙는다. 세계 스프라이트는 줄이기만 한다(1, 0.75, 0.5 단계). */

import { HEROINE_SHEETS } from './heroines.js';
import { PET_SHEETS, PET_ART } from './pets.js';
import { buildFoeSkins, FOE_ALTS, FOE_SKIN, FOE_BURST } from './foes.js';
import { BIOME_EXTRA, BIOME_PATCH, PROP_SHEETS, PROP_WORLD_H } from './biomes.js';
import { BOSS_SHEETS, BOSS_SKIN, BOSS_CROWN, BOSS_FX, BOSS_TEXT, BOSS_TIER, BOSS_LOOKS } from './bosses.js';
import { OBST_SHEETS, OBST_WORLD_H } from './obstacles.js';
import { HERO64 as EUTTEUM_DOT } from './hero64/eutteum.js';
import { HERO64 as CLICK_DOT } from './hero64/click.js';

export const OUT = '#2B1D2E';

/* 공용 색 램프(모든 지역 공통) */
export const RAMP = {
  outline: OUT,
  white: '#FFFFFF',
  skin: '#FFD2AE',
  blush: '#FF8FA8',
  team: ['#DDF3FF', '#6CC0FF', '#3E8BEA', '#2B5EB8', '#2D3D74'],
  pack: ['#E2AE62', '#A8733C'],
  gun: '#596277',
  zgreen: ['#C9E36A', '#8FD16A', '#5E9E4B'],
  zcloth: ['#9A73D1', '#6A4BA0', '#4A3D6E'],
  danger: ['#FFC2B3', '#FF5D5D', '#E8384F', '#A92644'],
  gold: ['#FFF09A', '#FFD84A', '#FFC93C', '#D08A12'],
  wood: ['#F0C27E', '#C98A4E', '#8E5A30'],
  grey: ['#E8ECF2', '#C9CED6', '#9AA2B0'],
};

/* 게이트·의미 색: 파랑 = 좋음, 빨강 = 나쁨. 땅·연석은 이 색들과 ΔE 20 이상 떨어져야 한다(테스트). */
export const SEMANTIC = {
  good: ['#6CC0FF', '#3E8BEA', '#2B5EB8', '#4FA3FF'],
  bad: ['#FF5D5D', '#E8384F', '#A92644', '#FF6B5B'],
};

/* ---------------- 지역 팔레트 ---------------- */
export const BIOME = {
  desert: {
    terrainArt: 'sand-pass',
    sky: ['#2E2350', '#5B3A6E', '#A0517A', '#E8835A', '#FFB86B'],
    sun: '#FFE7A8', hillF: '#8A5272', hillN: '#5E3A5E',
    ground: '#E6B77C', ground2: '#CF9A62', fog: '#F0A877',
    road: '#4E4A5E', road2: '#57536A', curbA: '#E9A35B', curbB: '#FFF1DE', line: '#F2E6C8',
    shadow: 'rgba(60,20,40,.30)', aim: 'rgba(255,250,230,.07)',
    props: ['cactus', 'rock', 'barrel', 'sign', 'bush'],
  },
  snow: {
    sky: ['#3E4C8C', '#5C6FB0', '#8E9FD6', '#C4CDEB', '#ECEFFA'],
    sun: '#FFFFFF', hillF: '#B7B4D8', hillN: '#8F8BB8',
    ground: '#F4F6FA', ground2: '#DCE0EA', fog: '#E6E8F2',
    road: '#5E6075', road2: '#67697F', curbA: '#FFFFFF', curbB: '#43B8A8', line: '#FFFFFF',
    shadow: 'rgba(50,40,90,.22)', aim: 'rgba(255,255,255,.10)',
    props: ['pine', 'snowman', 'ice', 'pine2', 'drift'],
  },
};
export const BIOME_GROUND_KEYS = ['ground', 'ground2', 'road', 'road2', 'curbA', 'curbB'];

/* ---------------- 캐릭터 팔레트 ---------------- */
const BASE = { K: OUT, W: '#FFFFFF', s: '#FFD2AE', S: '#EDB08C', p: '#FF8FA8', k: '#5A3B2E', g: '#596277', G: '#8A93A6' };
const TEAM = { ...BASE, H: '#DDF3FF', h: '#6CC0FF', b: '#3E8BEA', B: '#2B5EB8', c: '#3567C9', n: '#2D3D74', o: '#E2AE62', O: '#A8733C' };
const TEAM_HURT = { ...TEAM, H: '#FFE4DC', h: '#FF9C8C', b: '#E8606A', B: '#B8405A', c: '#C24A66', n: '#6A2D4A', o: '#FFB4A0', O: '#C06A5A' };
const MEDIC = { ...TEAM, H: '#FFFFFF', h: '#F2F0F7', b: '#D3CFE3', B: '#A8A1C4', X: '#FF5F98', x: '#FF9EC3', z: '#E0709A' };
const SNIPER = { ...TEAM, H: '#E2E0A8', h: '#B5B276', b: '#8C8A52', B: '#6B6A3C', r: '#6B4A3A', o: '#8C8A52', O: '#5E5D34', t: '#7FA040' };
const ROCKET = { ...TEAM, H: '#FFE6C2', h: '#FFA54A', b: '#EE7A26', B: '#B95514', T: '#7FA040', E: '#3E5126', Y: '#FFD84A', F: '#FFF4B0', f: '#FFB347' };
/* 화염병(무한모드 4단계): 그을린 적갈색 방화 두건 뒤통수에 주황 불꽃 무늬(의무병 하트처럼 뒷모습에서 병과가 보이게) + 초록 유리병·흰 심지·불꽃,
   등에는 숯빛 연료 가방(주황 불꽃 무늬). 두건 색은 로켓병의 주황 철모와 ΔE 25 넘게, 옷 색 넷 모두 빨강(나쁨 — 빨간 칸·내려찍기 띠·다친 빛)과
   ΔE 20 넘게(영웅과 같은 규칙, tests/art.mjs) — 불은 병·무늬가 말한다 */
const FLAME = { ...TEAM, H: '#F0A070', h: '#C4683A', b: '#9C4E2C', B: '#6E3524', E: '#3F8A5A', e: '#8FD9A0', w: '#F2E6C8', Y: '#FF7A3C', F: '#FFD84A', f: '#FFF4B0', x: '#4A3D4E', X: '#FF7A3C' };

/* 합친 병사(분대장·중장갑병·전차): 같은 파랑 + 금 장식, 바이저·환기구 빛, 궤도, 배기 연기, 미등 */
const TIER_EXTRA = { y: '#FFD84A', Y: '#FFF09A', d: '#D08A12', v: '#8CF6FF', V: '#E8FFFF', q: '#3B3F55', a: '#E8ECF2', A: '#C9CED6', e: '#FF9F43' };
const TIER = { ...TEAM, ...TIER_EXTRA };
const TIER_HURT = { ...TEAM_HURT, ...TIER_EXTRA, y: '#FFC2A8', Y: '#FFE4DC', d: '#C06A5A', v: '#FFC8C0' };

/* 다친 순간의 붉은 기(병과 고유 색은 그대로 두고 철모·군복만 물들인다) */
const HURT_CLOTH = { c: '#C24A66', n: '#6A2D4A', o: '#FFB4A0', O: '#C06A5A' };
export const PAL = {
  team: TEAM, teamHurt: TEAM_HURT, medic: MEDIC, sniper: SNIPER, rocket: ROCKET, tier: TIER, tierHurt: TIER_HURT,
  medicHurt: { ...MEDIC, ...HURT_CLOTH, H: '#FFE4DC', h: '#FFC8C0', b: '#F0A0A0', B: '#C06A7A' },
  sniperHurt: { ...SNIPER, ...HURT_CLOTH, H: '#FFD8C8', h: '#E8A08A', b: '#C0706A', B: '#8E4A50', o: '#C0706A', O: '#8E4A50' },
  rocketHurt: { ...ROCKET, ...HURT_CLOTH, H: '#FFE0D0', h: '#FF9C7C', b: '#E86A5A', B: '#B8405A' },
  flame: FLAME,
  flameHurt: { ...FLAME, ...HURT_CLOTH, H: '#FFD8CC', h: '#FF9C8C', b: '#E8606A', B: '#B8405A', x: '#8A4A5A' },
};

/* ---------------- 분대 병사(뒷모습, 12×12 → 외곽선 포함 14×14) ---------------- */
const B12 = '............';
const SOL_HEAD = [
  '..hhhhhh....',
  '.hhHHhhhh...',
  'hhHhhhhhhb..',
  'hhhhhhhhbb.g',
  'hhhhhhhbbb.g',
  'sBBBBBBBBs.g',
];
const SOL_BODY = [
  '.cOooooOc..g',
  'ccOooooOcc.g',
  'scOOOOOOcsg.',
  '.nnnnnnnn...',
];
/* 통통 튀는 걸음 4프레임: 닿기(눌림, 다리 1줄) / 지나가기(늘어남, 한 발 듦) */
const LEGS = [
  [B12, null, '..kk..kk....'],
  [null, '..kk..nn....', '......kk....'],
  [B12, null, '..kk..kk....'],
  [null, '..nn..kk....', '..kk........'],
];
const pad = (rows, w) => rows.map((r) => r.padEnd(w, '.'));
function walk(head, body, f, w = 12) {
  const L = LEGS[f];
  const rows = [];
  if (L[0]) rows.push(L[0]);
  rows.push(...head, ...body);
  if (L[1]) rows.push(L[1]);
  rows.push(L[2]);
  return pad(rows, w);
}
function idle2(head, body, w = 12) {
  // 숨쉬기: 몸통 한 줄을 눌러 머리가 1px 내려온다
  return pad([B12, B12, ...head, body[1], body[2], body[3], '..kk..kk....'], w);
}
function crowdFrames(head, body, w) {
  return [0, 1, 2, 3].map((f) => walk(head, body, f, w)).concat([walk(head, body, 0, w), idle2(head, body, w)]);
}

/* 의무병: 흰 철모 + 분홍 하트(빨간 십자 없음), 분홍 구급 가방, 총 없음 */
const MED_HEAD = [
  '..hHHhhh....',
  '.hXXhXXhh...',
  'hHXXXXXhhb..',
  'hhhXXXhhbb..',
  'hhhhXhhbbb..',
  'sBBBBBBBBs..',
];
const MED_BODY = [
  '.cOxxxxOc...',
  'ccOxWWxOcc..',
  'scOxxxxOcs..',
  '.nnnnnnnn...',
];
/* 저격수: 챙 넓은 부시햇 + 어깨 위로 솟은 긴 총열 */
const SNP_HEAD = [
  '...........G',
  '...hhhhh...g',
  '..hHHhhhb..g',
  '..hhhhhhbbGG',
  'BBBBBBBBBBBg',
  '.rrsrrrrsr.g',
];
const SNP_BODY = [
  '.cOooooOc..g',
  'ccOottoOcc.g',
  'scOOOOOOcsg.',
  '.nnnnnnnn...',
];
/* 로켓병: 주황 철모 + 머리 위로 솟은 올리브색 발사관 */
const RKT_HEAD = [
  '..........EE',
  '..hhhhhh..TT',
  '.hhHHhhhh.TT',
  'hhHhhhhhhbTT',
  'hhhhhhhhbbTT',
  'hhhhhhhbbbTT',
  'sBBBBBBBBsTT',
];
const RKT_BODY = [
  '.cOooooOcYTT',
  'ccOooooOccTT',
  'scOOOOOOcs..',
  '.nnnnnnnn...',
];
/* 로켓 쏘기: 웅크리기 → 발사(불꽃) → 회복 */
const RKT_CROUCH = pad([B12, B12, ...RKT_HEAD.slice(0, 6), 'sBBBBBBBBsTT', '.cOooooOcYTT', 'scOOOOOOcs..', '.kkk..kkk...'], 12);
const RKT_FIRE = pad(['.........fFf', '..........F.', ...RKT_HEAD.slice(1, 6), 'sBBBBBBBBsTT', '.cOooooOcYTT', 'scOOOOOOcs..', '.kkk..kkk...'], 12);

/* 화염병(무한모드 4단계 — 다른 특수병과 같은 12칸 격자, 머리 7줄은 로켓병처럼): 적갈색 두건(뒤통수에 불꽃 무늬) + 오른손에 치켜든 불붙은 유리병(초록 병·흰 심지·불꽃),
   등에는 숯빛 연료 가방에 주황 불꽃 무늬. 걷는 동안 병의 불꽃이 두 꼴로 일렁인다(짝·홀 프레임). 던지기: 병을 뒤로 젖혀 웅크리기 → 빈손을 앞으로 뻗기 */
const FLM_FIRE = [['.........YfY', '..hhhhhh..F.'], ['..........Y.', '..hhhhhh.YFY']];   // 병 위 불꽃 두 꼴(0줄·1줄)
const FLM_HEAD = (k) => [
  FLM_FIRE[k][0],
  FLM_FIRE[k][1],
  '.hhHYhhhh.w.',
  'hhHYFYhhhbEE',
  'hhhYFYhhbbEe',
  'hhhYYYhbbbEE',
  'sBBBBBBBBss.',
];
const FLM_BODY = [
  '.cOxxxxOcc..',
  'ccOxXXxOc...',
  'scOOOOOOcs..',
  '.nnnnnnnn...',
];
function flameFrames() {
  const fr = [0, 1, 2, 3].map((f) => walk(FLM_HEAD(f & 1), FLM_BODY, f, 12));
  return fr.concat([walk(FLM_HEAD(0), FLM_BODY, 0, 12), idle2(FLM_HEAD(1), FLM_BODY, 12)]);
}
const FLM_WIND = pad([B12, B12, '..hhhhhh....', '.hhHYhhhh...', 'hhHYFYhhhb.Y', 'hhhYFYhhbbYf', 'hhhYYYhbbbFE', 'sBBBBBBBBsEE', '.cOxxxxOcs..', 'ccOxXXxOcc..', 'scOOOOOOcs..', '.kkk..kkk...'], 12);
const FLM_THROW = pad(['.........f..', '.........F..', '..hhhhhh.s..', '.hhHYhhhhc..', 'hhHYFYhhhc..', 'hhhYFYhhbc..', 'hhhYYYhbbb..', 'sBBBBBBBBs..', '.cOxxxxOc...', 'ccOxXXxOcc..', 'scOOOOOOcs..', '.kkk..kkk...'], 12);

/* ---------------- 합친 병사(대형 단계): 10명 = 분대장, 100명 = 중장갑병, 1000명 = 전차 ----------------
   외곽선 포함 18×18 · 22×22 · 30×22(렌더러 TIER 표와 같다). 뒷모습, 발·궤도는 맨 아래 줄,
   어느 프레임이나 격자 폭 끝까지 채운다(닻 기준 왼쪽·오른쪽 반폭이 같게). 프레임: 걷기 0~3, 서기 4~5.
   muzzles = 프레임마다 총구 끝 칸(격자 좌표, 외곽선 빼고 — 병사 시트와 같은 약속), muzzle = 걷기 1 프레임의 것. */
const blank = (w, h) => Array.from({ length: h }, () => '.'.repeat(w));
const stack = (w, ...parts) => pad([].concat(...parts), w);

/* 분대장(16×16): 금띠 + 금별 철모, 안테나 달린 무전기 배낭, 나무 손잡이 긴 소총 */
const SQ10_TOP = [
  '.Y..............',
  '.g..hhhhh.......',
  '.ghhHHhhhhh....G',
  '.hHHhhyhhhhb...g',
  'hHHhyyYyyhhbb..g',
  'hHhhhyyyhhhbb..g',
  'hhhhhyhyhhbbb.oO',
  'hhhhhhhhhhbbb.oO',
  'yyyyyyyyyyydd.gg',
  'sBBBBBBBBBBBs.gg',
  '.cOoooooooOc..gg',
  'ccOooGoGooOccsoO',
  'scOOOOOOOOOcc.OO',
  '.nnnnnnnnnnn....',
];
const SQ10_LEGS = [
  [true, null, '..kkk...kkk.....'],
  [false, '..kkk...nnn.....', '........kkk.....'],
  [true, null, '..kkk...kkk.....'],
  [false, '..nnn...kkk.....', '..kkk...........'],
];
function sq10Walk(f) {
  const [low, a, b] = SQ10_LEGS[f];
  return stack(16, low ? blank(16, 1) : [], SQ10_TOP, a ? [a] : [], [b]);
}
function sq10Frames() {
  // 숨쉬기: 배낭 윗줄을 눌러 머리가 1px 내려온다(병사와 같은 방식)
  const idle2 = stack(16, blank(16, 2), SQ10_TOP.slice(0, 10), SQ10_TOP.slice(11), ['..kkk...kkk.....']);
  return [0, 1, 2, 3].map(sq10Walk).concat([sq10Walk(0), idle2]);
}

/* 중장갑병(20×20): 금 테두리 큰 어깨 갑옷 + 팔뚝, 금 볏 철모(옆으로 새는 바이저 빛), 등의 동력 상자(빛나는 전지), 오른 어깨 위 개틀링(금 고리) */
const HV_HELM = [
  '..hhyhh..',
  '.hHHyhhh.',
  'hHHhyhhhb',
  'hHhhyhhbb',
  'vhhhyhhbv',
  'vBBBBBBBv',
];
const HV_PAD_L = ['..yyy.', '.yhhhy', 'yhHhhb', 'yhhhbb', 'ybbbbB', '.BBBB.'];
const HV_PAD_R = ['.yyy..', 'yhhhy.', 'hHhhby', 'hhhbby', 'bbbbBy', '.BBBB.'];
const HV_ARM = ['bbB', 'bBB', 'gGg'];
const HV_BACK = [
  '..nnnnn..',
  '..nvVvn..',
  '..nvvvn..',
  '.bnnnnnb.',
  'bbbbbbbbB',
  'yyyyyyyyd',
  '.nnnnnnn.',
];
const HV_GUN = ['.GGG.', 'GgKgG', 'gGgGg', 'gGgGg', 'yyyyd', 'GgggG', 'gGggg', '.ggg.'];
function hvTop() {
  let r = blank(20, 15);
  r = over(r, 4, 8, HV_BACK);
  r = over(r, 1, 12, HV_ARM);
  r = over(r, 13, 12, HV_ARM);
  r = over(r, 0, 6, HV_PAD_L);
  r = over(r, 11, 6, HV_PAD_R);
  r = over(r, 4, 2, HV_HELM);
  r = over(r, 15, 0, HV_GUN);
  return r;
}
const HV_LEGS = [
  [true, ['....bbb...bbb.......', '....hBb...hBb.......', '...nnnn..nnnn.......', '...gggg..gggg.......']],
  [false, ['....bbb...bbb.......', '....hBb...hBb.......', '...nnnn...bBb.......', '...gggg..nnnn.......', '.........gggg.......']],
  [true, ['....bbb...bbb.......', '....hBb...hBb.......', '...nnnn..nnnn.......', '...gggg..gggg.......']],
  [false, ['....bbb...bbb.......', '....hBb...hBb.......', '....bBb..nnnn.......', '...nnnn..gggg.......', '...gggg............']],
];
function hvWalk(f, top = hvTop()) {
  const [low, legs] = HV_LEGS[f];
  return stack(20, low ? blank(20, 1) : [], top, legs);
}
function hvFrames() {
  const top = hvTop();
  const idle2 = stack(20, blank(20, 2), top.slice(0, 11), top.slice(12), HV_LEGS[0][1]);
  return [0, 1, 2, 3].map((f) => hvWalk(f, top)).concat([hvWalk(0, top), idle2]);
}

/* 전차(28×20): 뒤에서 본 꼬마 전차 — 파란 차체, 납작한 포탑(뒤에 흰 별 — 분대장 철모의 금별과 다르게, 위에 해치), 앞(화면 위)으로 뻗은 포신, 포탑 높이까지 솟은 궤도 덮개(앞줄 뒤에 가려도 전차로 보이게), 움직이는 궤도, 배기관 연기, 주황 미등 */
const TK_BARREL = ['gGGg', 'gggg', '.Gg.', '.Gg.', '.Gg.'];
const TK_TURRET = [
  '........gGg.',
  '..hhhhhhBBBh',
  '.hHHhhhhhhhb',
  'hHhhhWhhhhbb',
  'hhhWWWWWhhbb',
  'hhhhWWWhhbbb',
  'bbbbabaabbbB',
  'BBBBBBBBBBBB',
];
const TK_HULL = [
  '.hhhhhhhhhhhhhhhh.',
  'hHhhhhhhhhhhhhhhhb',
  'bbbbbbbbbbbbbbbbbB',
  'beebbbbbbbbbbbbeeB',
  'bbbbbbBBBBBBbbbbbB',
  'BBBBBBBBBBBBBBBBBB',
  '.BBBBBBBBBBBBBBBB.',
];
const TK_PIPE = ['Gg', 'gg', 'gg'];
/* 궤도 발판: 4줄 주기, 걷기 프레임마다 1줄씩 위로 흐른다(뒤에서 보면 바닥에서 위로 감겨 올라간다) */
const TK_CLEAT = ['qGGGGq', 'qggggq', 'qqqqqq', 'qqqqqq'];
function tkTread(ph) {
  const rows = ['.hhhh.', 'hHhhhb', 'BBBBBB'];
  for (let j = 0; j < 9; j++) rows.push(TK_CLEAT[(j + ph) & 3]);
  rows.push('.qqqq.');
  return rows;
}
const TK_PUFF = [[20, 6, ['aa', 'Aa']], [21, 4, ['aa.', 'aaA', '.A.']]];
function tkFrame(ph, dy, puff) {
  let r = blank(28, 20);
  // 포신 → 포탑 → 배기관 → 차체 → 궤도(앞에서 덮는다) → 연기
  r = over(r, 12, dy, TK_BARREL);
  r = over(r, 8, 3 + dy, TK_TURRET);
  r = over(r, 20, 9 + dy, TK_PIPE);
  r = over(r, 5, 11 + dy, TK_HULL);
  r = over(r, 0, 7, tkTread(ph));
  r = over(r, 22, 7, tkTread(ph));
  if (puff) r = over(r, puff[0], puff[1] + dy, puff[2]);
  return r;
}
function tankFrames() {
  const [p0, p1] = TK_PUFF;
  return [tkFrame(0, 1, p0), tkFrame(1, 0, p1), tkFrame(2, 1, p0), tkFrame(3, 0, p1), tkFrame(0, 1, null), tkFrame(0, 0, p0)];
}

/* 앞모습 병사(철창 속 포로·승리용): 손 흔들기 2프레임 + 우는 얼굴(감은 눈 아래 ㅠㅠ 눈물 줄기, 벌린 입).
   모자 5줄 + 얼굴 3줄 + 몸 5줄 = 13줄. 눈은 격자 x 2~3·8~9, y 5줄째(0부터) — 눈물 효과를 붙일 자리 */
function frontRows(hat, face, arms) {
  return [...hat, ...face, ...arms];
}
const FRONT_FACE = [
  '.sKKssssKKs.',
  '.sKWssssKWs.',
  '.ppssKKsspp.',
];
const FRONT_SAD = [
  '.sKKssssKKs.',
  '.swwsssswws.',
  '.pwssmmsswp.',
];
const FRONT_ARMS = [
  ['s.cccccc....', '.sccccccs...', '..cccccc.s..', '..nnnnnn....', '..kk..kk....'],
  ['..cccccc..s.', '.scccccccs..', 's.cccccc....', '..nnnnnn....', '..kk..kk....'],
];
const FRONT_ARMS_SAD = ['.sccccccs...', '.scccccccs..', '..cccccc....', '..nnnnnn....', '..kk..kk....'];
const FRONT_HAT = {
  team: ['...hhhhhh...', '..hHHhhhhh..', '.hHhhhhhhhb.', '.hhhhhhhhbb.', '.BBBBBBBBBB.'],
  medic: ['...hHHhhh...', '..hXXhXXhh..', '.hHXXXXXhhb.', '.hhhXXXhhbb.', '.BBBBXBBBBB.'],
  sniper: ['....hhhh....', '...hHHhhb...', '...rrrrrr...', '.hhhhhhhhhb.', 'BBBBBBBBBBBB'],
  rocket: ['.........EE.', '...hhhhhhTT.', '..hHHhhhhTT.', '.hHhhhhhhTT.', '.BBBBBBBBTT.'],
  flame: ['...hhhhhh...', '..hHHhYhhh..', '.hHhhYfYhhb.', '.hhhhYFYhbb.', '.BBBBBBBBBB.'],   // 두건 앞 불꽃 무늬
};
function captive(k) {
  const hat = FRONT_HAT[k];
  const w = 12;
  return [
    pad(frontRows(hat, FRONT_FACE, FRONT_ARMS[0]), w),
    pad(frontRows(hat, FRONT_FACE, FRONT_ARMS[1]), w),
    pad(frontRows(hat, FRONT_SAD, FRONT_ARMS_SAD), w),
  ];
}
const PAL_FRONT = (p) => ({ ...p, w: '#8FD3FF', m: '#7A2E4A' });

/* 격자 겹치기: part의 '.' 아닌 글자를 (x, y)부터 덮어쓴다('_'는 지우기) */
function over(rows, x, y, part) {
  const out = rows.slice();
  part.forEach((pr, j) => {
    const yy = y + j;
    if (yy < 0 || yy >= out.length) return;
    const r = out[yy].split('');
    for (let i = 0; i < pr.length; i++) {
      const xx = x + i;
      if (pr[i] === '.' || xx < 0 || xx >= r.length) continue;
      r[xx] = pr[i] === '_' ? '.' : pr[i];
    }
    out[yy] = r.join('');
  });
  return out;
}

/* ---------------- 좀비(앞모습) ---------------- */
const ZG = { ...BASE, g: '#8FD16A', G: '#5E9E4B', L: '#F2E6C8', u: '#9A73D1', U: '#6A4BA0', l: '#4A3D6E', f: '#3A3348', t: '#FF7F9E', m: '#7A2E4A' };
const ZR = { ...ZG, g: '#C9E36A', G: '#93AE3E', u: '#F28A3A', U: '#C2611F', l: '#3B3B5C', L: '#FFFFFF' };
const ZS = { ...ZG, g: '#B79BE0', G: '#8A6CC0', u: '#5E4590', U: '#4A3570', V: '#B9F25B', v: '#7FC93A', Y: '#F4FFB0' };
const ZB = { ...BASE, g: '#76B358', G: '#4F8A3E', u: '#5E6577', U: '#454B5C', x: '#EDE4CC', l: '#3A3D4A', f: '#2E2A36', L: '#F2E6C8', t: '#FF7F9E' };
const Z_HEAD = [
  '..gggggg..',
  '.ggggLLgg.',
  'gggLLggggg',
  'gWWggggWWg',
  'gWKggggKWg',
  'gppgKKgppg',
  '.ggggtggg.',
];
const Z_BODY = ['gguuuuuugg', '.guUuuuug.', '..uuuuuu..', '..llllll..'];
const Z_LEGS = [
  ['..........', null, '..ff..ff..'],
  [null, '..ff..ll..', '......ff..'],
  ['..........', null, '..ff..ff..'],
  [null, '..ll..ff..', '..ff......'],
];
const shiftRows = (rows, dx) => rows.map((r) => (dx > 0 ? '.'.repeat(dx) + r.slice(0, r.length - dx) : dx < 0 ? r.slice(-dx) + '.'.repeat(-dx) : r));
function zombieWalk(lean = 0) {
  return [0, 1, 2, 3].map((f) => {
    const L = Z_LEGS[f];
    const sway = f === 1 ? 1 : f === 3 ? -1 : 0;
    const rows = [];
    if (L[0]) rows.push(L[0]);
    rows.push(...shiftRows(Z_HEAD, sway + lean), ...shiftRows(Z_BODY, lean > 0 && f & 1 ? 0 : 0));
    if (L[1]) rows.push(L[1]);
    rows.push(L[2]);
    return rows.map((r) => '.' + r + '.');
  });
}
/* 물기 돌진 2프레임: 두 팔을 앞으로, 입을 크게 */
const Z_LUNGE = [
  ['............', '...gggggg...', '..ggggLLgg..', '.gggLLggggg.', '.gWWggggWWg.', '.gWKggggKWg.', '.gpgKKKKgpg.', 'gg.gmmmmg.gg', 'gguuuuuuuugg', '..guUuuug...', '...uuuuuu...', '...llllll...', '...ff..ff...'],
  ['..gggggg....', '.ggggLLgg...', 'gggLLggggg..', 'gWWggggWWg..', 'gWKggggKWg..', 'gpgKKKKgpg..', 'g.gmWWmg.g..', 'gguuuuuugg..', '.guUuuuug...', '..uuuuuu....', '..llllll....', '..ff..ff....', '............'],
];
const SPIT_ROWS = (state) => {
  // state: 0 쉼, 1 배 부풂, 2 볼 부풂(예고1), 3 배 빛남(예고2), 4 입 벌림(발사)
  const cheek = state >= 2;
  const glow = state >= 3;
  const open = state === 4;
  return [
    '...gggggg...',
    '..gggggggg..',
    cheek ? '.gWWggggWWg.' : '.gWWggggWWg.',
    cheek ? '.gWKggggKWg.' : '.gWKggggKWg.',
    cheek ? 'gppggggggppg' : '.gppggggppg.',
    open ? '..ggKVVKgg..' : cheek ? '..gggKKggg..' : '..ggKKKKgg..',
    '.uuuuuuuuuu.',
    state === 1 || glow ? (glow ? 'uVYYYYYYYYVu' : 'uVVVVVVVVVVu') : 'uuVVVVVVVVuu',
    glow ? 'uVYWYYYYYYVu' : state === 1 ? 'uVVWVVVVVVVu' : 'uuVWVVVVVVuu',
    glow ? 'uVYYYYYYYYvu' : state === 1 ? 'uVVVVVVVVVvu' : 'uuVVVVVVVvuu',
    '.uuVVVVVVuu.',
    '..uuuuuuuu..',
    '..ff....ff..',
  ];
};

/* 거구: 같은 픽셀 밀도의 도형 명령 26×31 */
function bruteOps(f) {
  const st = f & 1 ? 1 : 0;
  const lift = f === 1 ? -2 : 0, liftR = f === 3 ? -2 : 0;
  const armL = f === 1 ? -2 : f === 3 ? 1 : 0, armR = f === 3 ? -2 : f === 1 ? 1 : 0;
  const y0 = st;
  return {
    w: 28, h: 31,
    ops: [
      ['rect', 7, 23 + lift, 5, 6, 'l'], ['rect', 6, 28 + lift, 7, 2, 'f'],
      ['rect', 16, 23 + liftR, 5, 6, 'l'], ['rect', 15, 28 + liftR, 7, 2, 'f'],
      ['ell', 14, 16 + y0, 11.5, 9, 'K'],
      ['ell', 14, 16 + y0, 10.5, 8, 'u'],
      ['ell', 14, 19 + y0, 10.5, 5, 'U', ],
      ['ell*', 14, 15 + y0, 10.5, 6.5, 'u'],
      ['ell', 14, 18 + y0, 6.5, 5, 'g'],
      ['rect', 8, 19 + y0, 12, 2, 'L'], ['px', 11, 18 + y0, 'L'], ['px', 16, 21 + y0, 'L'],
      ['ell', 3.5, 17 + y0 + armL, 3.2, 6, 'K'], ['ell', 24.5, 17 + y0 + armR, 3.2, 6, 'K'],
      ['ell', 3.5, 17 + y0 + armL, 2.6, 5.4, 'g'], ['ell', 24.5, 17 + y0 + armR, 2.6, 5.4, 'g'],
      ['ell', 3.5, 23 + y0 + armL, 3.6, 3, 'G'], ['ell', 24.5, 23 + y0 + armR, 3.6, 3, 'G'],
      ['px', 6, 8 + y0, 'x'], ['px', 6, 9 + y0, 'x'], ['px', 7, 9 + y0, 'x'],
      ['px', 10, 7 + y0, 'x'], ['px', 10, 8 + y0, 'x'], ['px', 11, 8 + y0, 'x'],
      ['px', 18, 7 + y0, 'x'], ['px', 18, 8 + y0, 'x'], ['px', 19, 8 + y0, 'x'],
      ['px', 22, 8 + y0, 'x'], ['px', 22, 9 + y0, 'x'], ['px', 23, 9 + y0, 'x'],
      ['ell', 14, 6.5 + y0, 6.2, 5.6, 'K'],
      ['ell', 14, 6.5 + y0, 5.5, 5, 'g'],
      ['rows', 10, 4 + y0, ['WW..WW', 'WK..KW', 'p.KK.p', '...t..']],
      ['rect', 11, 1 + y0, 3, 1, 'L'], ['rect', 13, 2 + y0, 2, 1, 'L'],
    ],
  };
}

/* ---------------- 소품·효과 ---------------- */
const SAW_PAL = { a: '#E8ECF2', b: '#C9CED6', c: '#9AA2B0', d: '#FF5D5D', W: '#FFFFFF', K: OUT };
function sawOps(f) {   // 94절: 날 열 개(끝 밝게 · 뒤 홈 어둡게) · 빨간 위험 칠 띠(장마다 돈다) · 볼트 셋 박힌 굴대. 바깥 지름(이 끝 7.6)은 그대로 — 맞는 폭 시험
  const C = 8.5, ops = [['ell', C, C, 6.6, 6.6, 'c'], ['ell', C, C, 6, 6, 'b'], ['ell*', 7.6, 7.6, 4.6, 4.6, 'a']];
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 + (f * Math.PI) / 20;
    ops.push(['px', C + Math.cos(a) * 7.6, C + Math.sin(a) * 7.6, 'a']);
    ops.push(['px', C + Math.cos(a + 0.2) * 6.9, C + Math.sin(a + 0.2) * 6.9, 'a']);
    ops.push(['px', C + Math.cos(a - 0.25) * 6.5, C + Math.sin(a - 0.25) * 6.5, 'c']);
  }
  for (let i = 0; i < 24; i++) { if ((i >> 1) & 1) continue; const a = (i * Math.PI) / 12 + (f * Math.PI) / 12; ops.push(['px', C + Math.cos(a) * 4.3, C + Math.sin(a) * 4.3, 'd']); }
  ops.push(['ell', C, C, 2.6, 2.6, 'K'], ['ell', C, C, 2, 2, 'c'], ['px', 8, 8, 'W']);
  for (let i = 0; i < 3; i++) { const a = (i * 2 * Math.PI) / 3 + (f * Math.PI) / 6; ops.push(['px', C + Math.cos(a) * 1.4, C + Math.sin(a) * 1.4, 'K']); }
  return { w: 17, h: 17, ops };
}
/* 연기 뭉게: 겹친 동그라미 3~5개(위 왼쪽 하이라이트, 아래 오른쪽 그늘, 가운데 구멍 없음).
   뒤 두 장은 외곽선 없이 바둑판 점으로 흩어지며 사라진다(고리 모양이 아니다). */
/* 뭉게: 가운데 동그라미 + 둘레의 혹들. 마지막 장은 흩어진 조각(고리가 아니게 일부러 고르지 않다) */
const PUFF_RING = [[4.1, 7, 2.6, 4.9, 0.86, 0.2], [3.4, 7, 2.6, 6.2, 0.86, 0.5]];
const PUFF_BLOBS = [[[10, 11.4, 2.7], [6.9, 11.6, 2], [13.1, 11.6, 2], [8.6, 9, 2], [11.7, 9.2, 1.8]]].concat(PUFF_RING.map(([c, n, r, d, sq, rot]) => {
  const B = [[10, 10.5, c]];
  for (let k = 0; k < n; k++) {
    const a = rot + (k * 2 * Math.PI) / n - Math.PI / 2;
    B.push([10 + Math.cos(a) * d, 10.5 + Math.sin(a) * d * sq, r]);
  }
  return B;
})).concat([[[10, 9, 2.6], [4.6, 10.4, 2.1], [15.2, 8.6, 2.3], [7, 4.6, 1.8], [12.6, 15, 1.9], [5.6, 15.4, 1.5], [16, 13.6, 1.5]]]);
function puffRows(i) {
  const B = PUFF_BLOBS[i];
  const inside = (x, y) => B.some(([cx, cy, r]) => Math.hypot(x + 0.5 - cx, y + 0.5 - cy) < r);
  const depth = (x, y) => {
    let f = -1;
    for (const [cx, cy, r] of B) f = Math.max(f, r - Math.hypot(x + 0.5 - cx, y + 0.5 - cy));
    return f;   // 가장자리에서 안쪽으로 몇 픽셀
  };
  const rows = [];
  for (let y = 0; y < 20; y++) {
    let row = '';
    for (let x = 0; x < 20; x++) {
      let ch = '.';
      if (inside(x, y)) {
        const top = !inside(x, y - 1) || (!inside(x - 1, y) && !inside(x - 1, y + 1));
        const bottom = !inside(x, y + 1) || (!inside(x, y + 2) && x >= 9) || (!inside(x + 1, y) && !inside(x + 1, y - 1) && y > 9);
        ch = bottom ? 's' : top ? 'W' : 'a';
        // 위 왼쪽 반짝임(작은 타원)
        if (i < 2) { const [hx, hy, hr, hq] = i ? [7.6, 7.4, 1.9, 1.1] : [8.2, 8.6, 1.2, 0.8]; if (((x + 0.5 - hx) / hr) ** 2 + ((y + 0.5 - hy) / hq) ** 2 < 1) ch = 'W'; }
        if (i === 2) {
          const d = depth(x, y);
          if (d < 1.6 && ((x + y) & 1)) ch = '.';
          else if (d < 0.6) ch = '.';
          if (ch === 's') ch = 'a';
        } else if (i === 3) {
          const d = depth(x, y);
          if ((x + y) & 1 || (d < 0.9 && x & 1)) ch = '.';
          else if (ch === 's') ch = 'a';
        }
      }
      row += ch;
    }
    rows.push(row);
  }
  return rows;
}
const PUFF_PAL = { a: '#F1EAE8', W: '#FFFFFF', s: '#CDC2D3' };

const PROP_PAL = {
  c: '#5FA84E', C: '#9BD67A', d: '#3F7A3A', r: '#B08A66', R: '#D2B08C', Q: '#8A6A4E',
  o: '#C8643A', O: '#E88A5D', q: '#8E4A2E', y: '#FFC93C', Y: '#FFE27A', K: OUT, g: '#596277', b: '#8E5A30', B: '#C98A4E',
  G: '#3E8A6A', H: '#2F6E55', w: '#FFFFFF', W: '#F2F4FA', s: '#DCE0EA', i: '#BFE3EC', I: '#8FC3D2', e: '#FF9F43', t: '#5E3B2E',
};

const ICON_PAL = {
  ...BASE, h: '#F2F0F7', H: '#FFFFFF', b: '#D3CFE3', B: '#A8A1C4', X: '#FF5F98',
  t: '#2F9E95', T: '#DFFBF7', E: '#3E5126', o: '#FFA54A', O: '#FFE6C2', e: '#EE7A26', A: '#7FA040', f: '#FFD84A', F: '#FFF4B0',
  w: '#C98A4E', q: '#8E5A30', y: '#FFC93C', Y: '#FFF09A', d: '#D08A12', j: '#6CC0FF', J: '#DDF3FF', u: '#3E8BEA', U: '#2B5EB8',
  z: '#E8ECF2', Z: '#C9CED6', P: '#FF8FB8', Q: '#FFB0CC', r: '#D94A80', m: '#FFF1DE', M: '#E9B26B', l: '#4FD1C5', L: '#A6F0E6',
  // 탄 효과 아이콘(무한모드 2단계): 탄종 색(roster.AMMO의 color) — 관통 n · 작렬 v · 속사 a · 빙결 i
  n: '#F4F7FF', v: '#FFB347', a: '#FFE38A', i: '#8FD3FF',
  // 유물 아이콘(무한모드 3·5단계): 구리 c·C(과부하 코일) · 진홍 R·D(확성기·심장 — 펫 하트의 분홍과 다르게) · 보라 V·N·x(유물 테두리 — 카드·HUD·나침반 표시)
  c: '#C8692E', C: '#F7B672', R: '#E8384F', D: '#A92644', V: '#9B6BFF', N: '#5B3A9E', x: '#D9C4FF',
  // 글자가 바닥나 숫자 칸(ENDGAME.md 23·24절): 초록 1·2(시너지 고리·독침·행운) · 부식 3(roster AMMO.acid) · 전격 4·5(AMMO.shock) · 치료 6(짙은 분홍)
  1: '#7CE07A', 2: '#3FA65A', 3: '#9BE36B', 4: '#D6CCFF', 5: '#7A5CFF', 6: '#E0507E',
};

/* 화염병의 병·불꽃(던진 병 bottle, 불 지대 불꽃 flick): 유리 초록 · 심지 흰색 · 불꽃 주황 → 노랑 → 흰 노랑 */
const FLAME_FX = { E: '#3F8A5A', e: '#8FD9A0', w: '#F2E6C8', Y: '#FF7A3C', F: '#FFD84A', f: '#FFF4B0', K: OUT };
const FX_PAL = {
  W: '#FFFFFF', y: '#FFB347', Y: '#FFF4B0', o: '#FFD84A', O: '#D08A12', c: '#FFC93C', C: '#FFF09A',
  g: '#7CE07A', G: '#3FA65A', p: '#FF6FA0', P: '#FFB0CC', b: '#8FD3FF', s: '#C9CED6', S: '#9AA2B0', d: '#E6D2B0', D: '#B89A70',
  h: '#6CC0FF', H: '#DDF3FF', B: '#2B5EB8', E: '#3E5126', T: '#7FA040', e: '#FFA54A', f: '#FFF4B0', t: '#4FD1C5', K: OUT,
};

/* ---------------- 시트 목록 ----------------
   frames: 격자(문자열 배열) 또는 { w, h, ops }.   lod: 굽는 축소 단계(1이 원본).
   flash: 흰 실루엣도 굽는다.   alts: 팔레트를 바꾼 변형(이름 → 팔레트 또는 { pal, out }).
   out: 외곽선 색(null이면 없음).   detail: 줄일 때 우선할 색. */
export const SHEETS = {
  soldier: { pal: 'team', frames: [
  ["............","..HHhhhh....",".HHHHhhhh...","hhHhhhhhhb..","hhhhhhhhbb.g","hbbhhhbbbb.g","sBBBccBBBs.g",".cOooooOc..g","ccOooooOcc.g","scOOOOOOcsg.",".nnnnnnnn...","..kk..kk...."],
  ["..HHhhhh....",".HHHHhhhh...","hhHhhhhhhb..","hhhhhhhhbb.g","hbbhhhbbbb.g","sBBBBBBBBs.g",".cOooooOc..g","ccOooooOcc.g","scOOOOOOcsg.",".nnnnnnnn...","..kk..nn....","......kk...."],
  ["............","..HHhhhh....",".HHHHhhhh...","hhHhhhhhhb..","hhhhhhhhbb.g","hbbhhhbbbb.g","sBBBccBBBs.g",".cOooooOc..g","ccOooooOcc.g","scOOOOOOcsg.",".nnnnnnnn...","..kk..kk...."],
  ["..Hhhhhh....",".HHHHhhhh...","hhHhhhhhhb..","hhhhhhhhbb.g","hbbhhhbbbb.g","sBBBBBBBBs.g",".cOooooOc..g","ccOooooOcc.g","scOOOOOOcsg.",".nnnnnnnn...","..nn..kk....","..kk........"],
  ["............","..hHHhhh....",".HHHHhhhh...","hhHhhhhhhb..","hhhhhhhhbb.g","hhhbhhhbbb.g","sBBBBBBBBs.g",".cOooooOc..g","ccOooooOcc.g","scOOOOOOcsg.",".nnnnnnnn...","..kk..kk...."],
  ["............","............","..Hhhhhh....",".HHHHhhhh...","hhHhhhhhhb..","hbbhhhbbbb.g","Hhhhhhhbbb.g","sBBBccBBBs.g","ccOooooOcc.g","scOOOOOOcsg.",".nnnnnnnn...","..kk..kk...."]
], alts: { hurt: 'teamHurt' }, muzzle: [11, 3], muzzles: [[11, 4], [11, 3], [11, 4], [11, 3], [11, 4], [11, 5]] },
  medic: { pal: 'medic', frames: [
    ["............","..hHHhhb....",".bXXhXXhb...","hHXXXXXhhb..","bhhXXXhhbB..","bhhhXhhbbb..","sBBbbbBBBs..",".cOxxxxOc...","ccoxWWxOcc..","scoxxxxOcs..",".nnnnnnnn...","..kk..kk...."],
    ["..bHHhhb....",".bXXhXXhh...","hHXXXXXhhb..","bhhXXXhhbb..","bhhhXhhbbb..","sBBBBBBBBs..",".cOxxxxOc...","ccOxWWxOcc..","scOxxxxOcs..",".nnnnnnnn...","..kk..nn....","......kk...."],
    ["............","..bHHhhb....",".bXXhXXhb...","hHXXXXXhhb..","hhhXXXhhbB..","hhhhXhhbbB..","sBBBbbbBBs..",".cOxxxxOc...","ccOxWWxOcc..","scoxxxxocs..",".nnnnnnnn...","..kk..kk...."],
    ["..hHHhhh....",".bXXhXXhh...","hHXXXXXhbb..","bhhXXXhhbb..","bhhhXhhbbb..","sBBBBBBBBs..",".cOxxxxOc...","ccOxWWxOcc..","scOxxxxOcs..",".nnnnnnnn...","..nn..kk....","..kk........"],
    ["............","..hHHhhb....",".hXXhXXhb...","hHXXXXXhhb..","bhhXXXhhbB..","hhhhXhhbbB..","sBBBbbbBBs..",".cOxxxxOc...","ccOxWWxOcc..","scoxxxxocs..",".nnnnnnnn...","..kk..kk...."],
    ["............","............","..hHHhhh....",".bXXhXXhb...","hHXXXXXhhb..","hhhXXXhhbb..","hbbhXhhBbb..","sBBBbbBBBs..","ccOxWWxOcc..","scOxxxxOcs..",".nnnnnnnn...","..kk..kk...."]
  ], alts: { glow: { pal: 'medic', out: '#FF6FA0' }, hurt: 'medicHurt' } },
  sniper: { pal: 'sniper', frames: [
    ["............","...........G","...hhhhh...g","..bHHhhhb..g","..hhhhhhbBGG","BBBBBBBBBBBg",".rrsrrrrsr.g",".cOOOOOOc..g","ccOottoOcc.g","scoOOooOcsg.",".nnnnnnnn...","..kk..kk...."],
    ["...........G","...hhhhh...g","..hHHhhhB..g","..hhhhhhbBGG","BBBBBBBBBBBg",".rrsrrrrsr.g",".cOooooOc..g","ccOOttOOcc.g","scoOOooOcsg.",".nnnnnnnn...","..kk..nn....","......kk...."],
    ["............","...........G","...hhhhh...g","..hHHhhhb..g","..hhhhhhbBGG","BBBBBBBBBBBg",".rrsrrrrsr.g",".cOOOOOOc..g","ccoottoOcc.g","scoOOOOOcsg.",".nnnnnnnn...","..kk..kk...."],
    ["...........G","...hhhhh...g","..hHHhhhB..g","..hhhhhhbBGG","BBBBBBBBBBBg",".rrsrrrrsr.g",".cOooooOc..g","ccOOttOOcc.g","scoOOooOcsg.",".nnnnnnnn...","..nn..kk....","..kk........"],
    ["............","...........G","...hhhhh...g","..bHHhhhb..g","..hhhhhhbBGG","BBBBBBBBBBBg",".rrsrrrrsr.g",".cOOOOOOc..g","ccOottoOcc.g","scoOOooOcsg.",".nnnnnnnn...","..kk..kk...."],
    ["............","............","...........G","...hhhhh...g","..hHHhhhB..g","..hhhhhhbBGG","BBBBBBBBBBBg",".rrsrrrrsr.g","ccOOttoOcc.g","scoOOOOOcsg.",".nnnnnnnn...","..kk..kk...."]
  ], alts: { hurt: 'sniperHurt' }, muzzle: [11, 0] },
  rocket: {
    pal: 'rocket',
    frames: crowdFrames(RKT_HEAD, RKT_BODY, 12).concat([RKT_CROUCH, RKT_FIRE]),
    alts: { hurt: 'rocketHurt' }, muzzle: [10, 0],
  },
  /* 화염병(4단계): 걷기 4 · 서기 2 + 던지기 2(웅크리기 6, 던짐 7 — 렌더러 FRAMES.flame.throw) */
  flame: { pal: 'flame', frames: flameFrames().concat([FLM_WIND, FLM_THROW]), alts: { hurt: 'flameHurt' } },
  sq10: { pal: 'tier', frames: [
    ["................",".Y..............",".g..hhhhh.......",".ghhHHhhhhh....G",".hHHhhyhhhhb...g","bHHhyyYyyhhbb..g","hHhhhyyyhhhbb..g","bhhhhyhyhhbBB.oO","hhbbbbbbbbBBB.oO","yyyyyyyyyyydd.gg","sBbbbBBBBBbBs.gg",".cOoooooooOc..gg","ccoooGoGooOccsoO","scOOOOOOOOOcc.OO",".nnnnnnnnnnn....","..kkk...kkk....."],
    [".Y..............",".g..hhhhh.......",".ghhHHhhhhh....G",".bHHhhyhhhhb...g","hHHhyyYyyhbbb..g","hHhhhyyyhhhbb..g","hhhhhyhyhhbbB.oO","hhbbbbbbbbBBB.oO","yyyyyyyyyyydd.gg","sBBBbBBBBBbbs.gg",".cOoooooooOc..gg","ccOOoGoGooOccsoO","scOOOOOOOOOcc.OO",".nnnnnnnnnnn....","..kkk...nnn.....","........kkk....."],
    ["................",".Y..............",".g..hhhhh.......",".ghhHHhhhhh....G",".hHHhhyhhhhB...g","hHHhyyYyybbbb..g","bHhhhyyyhhhbb..g","bhhhhyhyhhbbB.OO","hhbbbbbhhbBBB.OO","yyyyyyyyyyydd.gg","sBBBBBBBBBBBs.gg",".cOoooooooOc..gg","ccoooGoGooOccsoO","scOOOOOOOOOcc.OO",".nnnnnnnnnnn....","..kkk...kkk....."],
    [".Y..............",".g..hhhhh.......",".ghhHHhhhhh....G",".bHHhhyhhhhb...g","hHHhyyYyyhbbb..g","bHhhhyyyhhhbb..g","hhhhhyhyhhbbb.oO","hhbbbbbbbbBBB.OO","yyyyyyyyyyydd.gg","sBBBbbBBBBBbs.gg",".cOoooooooOc..gg","ccOooGoGooOccsoO","scOOOOOOOOOcc.OO",".nnnnnnnnnnn....","..nnn...kkk.....","..kkk..........."],
    ["................",".Y..............",".g..hhhhh.......",".ghhHHhhhhh....G",".hHHhhyhhhhb...g","bHHhyyYyyhhbb..g","hHhhhyyyhhhbb..g","bhhhhyhyhhbbB.oO","hbbbbbbbbbBBB.oO","yyyyyyyyyyydd.gg","sBbbbBBBBBbbs.gg",".cOoooooooOc..gg","ccoooGoGooOccsoO","scOOOOOOOOOcc.OO",".nnnnnnnnnnn....","..kkk...kkk....."],
    ["................","................",".Y..............",".g..hhhhh.......",".ghhHHhhhhh....G",".hHHhhyhhhhB...g","bHHhyyYyybbbb..g","hHhhhyyyhhhbb..g","bhhhhyhyhhbBB.oO","hhbbhbbbbbbbB.oO","yyyyyyyyyyydd.gg","sBBBBBBBBBBBs.gg","ccOooGoGooOccsoO","scOOOOOOOOOcc.OO",".nnnnnnnnnnn....","..kkk...kkk....."]
  ], alts: { hurt: 'tierHurt' }, muzzle: [15, 2], muzzles: [[15, 3], [15, 2], [15, 3], [15, 2], [15, 3], [15, 4]] },
  sq100: { pal: 'tier', frames: [
    ["....................","................GGG.","...............GgKgG","......hhyhh....gGgGg",".....hHHyhhh...gGgGg","....hHHhyhhhb..yyyyd","....bHbbyhhbB..GgggG","..yyvhbhyhhbvyygGggg",".yhhvBBBBBBBvhbyggg.","yhHhhbnnnnnhHhhby...","yhhhBBnvVvnhbhbby...","ybBbbBnvvvnbbbbBy...",".BbbBBnnnnnbBBbb....",".hbBbbbbbbbbBbBB....",".BBByyyyyyyydhBB....",".gGg.nnnnnnn.gGg....","....hhb...bBb.......","....bBh...hBh.......","...nnnn..nnnn.......","...gggg..gggg......."],
    ["................GGG.","...............GgKgG","......hhyhh....gGgGg",".....hHHyhhh...gGgGg","....hHHhyhhhb..yyyyd","....hHbbyhhbB..GgggG","..yyvhhhyhhbvyygGggg",".yhhvBBBBBBBvhbyggg.","yhHhhhnnnnnhHhbBy...","yhbhBBnvVvnhbhbby...","yhbbBBnvvvnBbBbBy...",".bbbBBnnnnnbBBBB....",".bbBbbbbbbbbBbbB....",".bBbyyyyyyyydhBB....",".gGg.nnnnnnn.gGg....","....bbh...hhb.......","....hBb...bBb.......","...nnnn...bBB.......","...gggg..nnnn.......",".........gggg......."],
    ["....................","................GGG.","...............GgKgG","......hhyhh....gGgGg",".....hHHyhhh...gGgGg","....hHHhybbhB..yyyyd","....hHhbyhhBB..GgggG","..yyvhhhyhhbvyygGggg",".yhhvBbBbbBbvhhyggg.","ybHhhbnnnnnhHhbBy...","yhhhBBnvVvnhhbbby...","yBbbBBnvvvnbbbbBy...",".BBBBbnnnnnbBBBB....",".BbbhhBbhbhbBhbB....",".bBByyyyyyyydBBB....",".gGg.nnnnnnn.gGg....","....BBb...bbb.......","....hBb...hbB.......","...nnnn..nnnn.......","...gggg..gggg......."],
    ["................GGG.","...............GgKgG","......hhyhh....gGgGg",".....hHHyhhh...gGgGg","....hHHhyhhhb..yyyyd","....hHbbyhhbB..GgggG","..yyvhhhyhhhvyygGggg",".yhhvBbbbbbBvhbyggg.","yhHhbBnnnnnhHhhby...","ybhhbbnvVvnhhhbby...","yhhhBBnvvvnBbBbBy...",".bBBBBnnnnnhBBBB....",".bBBbbBbbbbbBbbB....",".bBByyyyyyyydhBB....",".gGg.nnnnnnn.gGg....","....BBh...Bbb.......","....bBb...bBB.......","....bBb..nnnn.......","...nnnn..gggg.......","...gggg............."],
    ["....................","................GGG.","...............GgKgG","......hhyhh....gGgGg",".....hHHyhhh...gGgGg","....hHHhyhhhb..yyyyd","....hHbbyhhbB..GgggG","..yyvhhhyhhhvyygGggg",".yhhvBbBbbbBvhbyggg.","yhHhhhnnnnnhHhhby...","yhhbBBnvVvnbbhbby...","ybBbBBnvvvnBbbbBy...",".BbBBBnnnnnbBBBB....",".BbBbbBbbbbbBbBB....",".BBbyyyyyyyydhBB....",".gGg.nnnnnnn.gGg....","....hhh...bbh.......","....hBB...bBB.......","...nnnn..nnnn.......","...gggg..gggg......."],
    ["....................","....................","................GGG.","...............GgKgG","......hhyhh....gGgGg",".....hHHyhhh...gGgGg","....hHHbyhbhB..yyyyd","....hHbbyhhbB..GgggG","..yyvhhhyhhhvyygGggg",".yhhvBbBbbbBvhbyggg.","yhHhhhnnnnnhHhbBy...","yhbhbbnvVvnbhhbby...","ybhbBBnvvvnhbBbBy...",".bbBbbBbbbbbBbBB....",".BBbyyyyyyyydhBB....",".gGg.nnnnnnn.gGg....","....bbB...bbB.......","....hBb...bBB.......","...nnnn..nnnn.......","...gggg..gggg......."]
  ], alts: { hurt: 'tierHurt' }, muzzle: [17, 0], muzzles: [[17, 1], [17, 0], [17, 1], [17, 0], [17, 1], [17, 2]] },
  sq1000: { pal: 'tier', frames: [
    ["............................","............gGGg............","............gggg............",".............Gg.............",".............Gg.gGg.........","..........hhhhhhBBBh........",".........hHHhhhhhhhB........",".hhhh...hHhhhWhhhhbBaa.hhhh.","hHhhbB..hhhWWWWWhhbbAabHhhhb","BBBBbb..hhhhWWWhhhbb..bbBBBB","qGGGGq..bbbbabaaBBbBGgqGGGGq","qggggq..BbbbbbbbbbbBggqggggq","qqqqqqhhhbhhbbbbbbbhhhqqqqqq","qqqqqqHhhhhhhhhhhhhbbhqqqqqq","qGGGGqbhhBBBbbbbBBhbbbqGGGGq","qggggqeebbbbbbbbBBbbeeqggggq","qqqqqqbbbbhbBBBBbhbbbbqqqqqq","qqqqqqBBBBBBBBBBBBBBBBqqqqqq","qGGGGqBBBBBBBBBBBBBBBBqGGGGq",".qqqq..................qqqq."],
    ["............gGGg............","............gggg............",".............Gg.............",".............Gg.gGg.........","..........bbbhhbBBBh.aa.....",".........hHHhhhhhhhb.aaA....","........hHhhhWhhhhBb..A.....",".hhhh...hhhWWWWWhhbb...hhhh.","hHhhhh..hhhhWWWhhhbb..hHhhhb","BBBBBB..bbhhahaahhbBGgBBBBBB","qggggq..bbBBBBBBBBbbggqggggq","qqqqqqhhhbbbhhhhbbbhhhqqqqqq","qqqqqqHhhhhhhhhhhhhhhhqqqqqq","qGGGGqbbbbbbhhhhbbbbbbqGGGGq","qggggqeebbbbbbbbBBbbeeqggggq","qqqqqqBbbbbBBBBbBBbbbBqqqqqq","qqqqqqBBBBBBbBBbBBBBBBqqqqqq","qGGGGqBBBBBBBBBBBBBBBBqGGGGq","qggggq................qggggq",".qqqq..................qqqq."],
    ["............................","............gGGg............","............gggg............",".............Gg.............",".............Gg.gGg.........","..........hhbbbbBBBh........",".........hHHhhhhhhhb........",".hhhh...hHhhhWhhhhBbaa.hhhh.","hHhhhh..hhbWWWWWhhbbAahHhhhb","BBBBBB..hhhhWWWhhbbb..BBBBBB","qqqqqq..bbhhahaahhbBGgqqqqqq","qqqqqq..bbBBBBBBBBbbggqqqqqq","qGGGGqhhhbbbbbbbbbbhhhqGGGGq","qggggqHhhhhhhhhhhhhhhhqggggq","qqqqqqbbbbBBbbbbbbbbbbqqqqqq","qqqqqqeehhBBhhhhBBbheeqqqqqq","qGGGGqbbbbbBBBBBBBbbbBqGGGGq","qggggqBBBBBBBBBBBBBBBBqggggq","qqqqqqBBBBBBBBBBBBBBBBqqqqqq",".qqqq..................qqqq."],
    ["............gGGg............","............gggg............",".............Gg.............",".............Gg.gGg.........","..........bbhhhhBBBh.aa.....",".........hHHhhhhhhhB.aaA....","........hHhhhWhhhhbb..A.....",".hhhh...hhhWWWWWhhbb...hhhh.","hHhhhh..hhhhWWWhhhbb..hHhhhb","BBBBBB..bbhhahaahhbBGgBBBBBB","qqqqqq..BbbbbbbbbbbBggqqqqqq","qGGGGqhhhbhhhhhhhhbhhhqGGGGq","qggggqHbbhhhbbbbhhhhhhqggggq","qqqqqqhhhhBBbbbbBBhhhbqqqqqq","qqqqqqeebbBBbbbbBBbbeeqqqqqq","qGGGGqbBBBBBbbbBBBBBBBqGGGGq","qggggqBBBBBBBBBBBBBBBBqggggq","qqqqqqBBBBBBBBBBBBBBBBqqqqqq","qqqqqq................qqqqqq",".qqqq..................qqqq."],
    ["............................","............gGGg............","............gggg............",".............Gg.............",".............Gg.gGg.........","..........hhhhhhbbBh........",".........hHHhhhhhhhB........",".hhhh...bHhhhWhhhhbB...hhhh.","hHhhhb..hhhWWWWWhhhb..hHhhhb","BBBBbb..hhhhWWWhhhbb..bbBBBB","qGGGGq..bbBBaBaaBBbBGgqGGGGq","qggggq..bbbbbbbbbbbbggqggggq","qqqqqqhhhbbbbbbbbbbhhhqqqqqq","qqqqqqHbbhhhhhhhhhhbbhqqqqqq","qGGGGqbbbbbbbbbbbbbbbbqGGGGq","qggggqeebbBBbbbbBBbbeeqggggq","qqqqqqbbbbbBBBBBBbbbbBqqqqqq","qqqqqqBBBBBBBBBBBBBBBBqqqqqq","qGGGGqBBBBBBBBBBBBBBBBqGGGGq",".qqqq..................qqqq."],
    ["............gGGg............","............gggg............",".............Gg.............",".............Gg.gGg.........","..........hhhhhhBBBh........",".........bHHhhhhhhbb........","........bHhhhWhhhhbBaa......",".hhhh...bhhWWWWWhhbbAa.hhhh.","hHhhbB..hhhhWWWhhhbb..bHhhhb","BBBBbb..bbhhahaahhbBGgBBBBBB","qGGGGq..BBBBBBBBBBBBggqGGGGq","qggggqbbbhhhhhhhhhhbbbqggggq","qqqqqqHhhbhhbbbbhhbhhhqqqqqq","qqqqqqbbbhhhBBBBhhbbbbqqqqqq","qGGGGqeehhBBbbbbBBhheeqGGGGq","qggggqBbbbBBBBBBBBbbbbqggggq","qqqqqqBBBBBBBBBBBBBBBBqqqqqq","qqqqqqBBBBBBBBBBBBBBBBqqqqqq","qGGGGq................qGGGGq",".qqqq..................qqqq."]
  ], alts: { hurt: 'tierHurt' }, muzzle: [14, 0], muzzles: [[14, 1], [14, 0], [14, 1], [14, 0], [14, 1], [14, 0]] },
  captive_medic: { pal: PAL_FRONT(MEDIC), frames: captive('medic'), lod: [1, 0.75, 0.5] },
  captive_sniper: { pal: PAL_FRONT(SNIPER), frames: captive('sniper'), lod: [1, 0.75, 0.5] },
  captive_rocket: { pal: PAL_FRONT(ROCKET), frames: captive('rocket'), lod: [1, 0.75, 0.5] },
  captive_flame: { pal: PAL_FRONT(FLAME), frames: captive('flame'), lod: [1, 0.75, 0.5] },

  /* 영웅(미소녀): 뒷모습 16×20 · 얼굴 30×30 [0 미소, 1 외침] — pix/heroines.js */
  ...HEROINE_SHEETS,
  /* 펫(뒷모습 두 장 · 얼굴 한 장 · 알) — pix/pets.js */
  ...PET_SHEETS,

  grunt: { pal: ZG, frames: [
  ["............","...gggggg...","..ggggLLgg..",".gggLLggggg.",".GWWggggWWG.",".gWKggggKWg.",".gppgKKgppg.","..ggggtggg..",".gguuuuuugg.","..guUuuuug..","...uuuuUU...","...llllll...","...ff..ff..."],
  ["....ggGggg..","...ggggLLgg.","..gggLLgggG.","..gWWggggWW.","..GWKggggKW.","..gppgKKgpp.","...ggggtggg.",".gguuuuuugg.","..guUuuuug..","...uuuuUU...","...llllll...","...ff..ll...",".......ff..."],
  ["............","...gggGgg...","..ggggLLgg..",".GggLLggggG.",".GWWggggWWG.",".gWKggggKWg.",".gppgKKgppg.","..ggggtggg..",".gguuuuuugg.","..guUuuuug..","...uuuuUU...","...llllll...","...ff..ff..."],
  ["..ggggGg....",".ggggLLgg...",".GgLLggggg..",".WWggggWWg..",".WKggggKWg..",".ppgKKgppG..",".ggggtggg...",".gguuuuuugg.","..guUuuuug..","...uuuuuu...","...llllll...","...ll..ff...","...ff......."],
  ["............","...ggGGgg...","..ggggLLgg..",".gggLLggggg.",".GWWggggWWG.",".GWKggggKWg.",".gpgKKKKgpg.","gg.gmmmmg.gg","gguuuuuuuugg","..guUuuug...","...uuuUuU...","...llllll...","...ff..ff..."],
  ["..ggGGgg....",".ggggLLgg...","gggLLgggGg..","GWWggggWWg..","gWKggggKWg..","gpgKKKKgpg..","g.gmWWmg.g..","gguuuuuugg..",".guUuuuug...","..uuuuuu....","..llllll....","..ff..ff....","............"]
], lod: [1, 0.75, 0.5], flash: true },
  runner: { pal: ZR, frames: zombieWalk(1).concat(Z_LUNGE), lod: [1, 0.75, 0.5], flash: true },
  spit: { pal: ZS, frames: [0, 1, 2, 3, 4].map(SPIT_ROWS), lod: [1, 0.75, 0.5], flash: true },
  brute: { pal: ZB, frames: [0, 1, 2, 3].map(bruteOps), lod: [1, 0.75, 0.5], flash: true },
  /* 보스: 지역마다 하나(사막 'boss' = 우락이, 나머지는 boss_<지역>) + 정예·대왕 왕관 — pix/bosses.js(아래에서 펼친다) */
  boss: BOSS_SHEETS.boss,

  saw: { pal: SAW_PAL, frames: [0, 1, 2, 3].map(sawOps), lod: [1, 0.75, 0.5] },

  cactus: { pal: PROP_PAL, frames: [["........","..cCCd..","..dccd..","ccdCcddd","cccCcdcd","dcdCcdcd","dccCcdcd",".ddccdd.","..dcdd..","..dddd.."]], lod: [1, 0.75, 0.5] },
  rock: { pal: PROP_PAL, frames: [["........","..rRr...",".rRrQr..","QrRQQrr.","QQQQQQQQ"]], lod: [1, 0.75, 0.5] },
  barrel: { pal: PROP_PAL, frames: [[".oooo.","oOOoqq","qqqqqq","oOoqqq","oOOoqq","qqqqqq",".oooo."]], lod: [1, 0.75, 0.5] },
  sign: { pal: PROP_PAL, frames: [["...y...","..yyy..",".yyKyy.","yyyKyyy",".yyyyy.","..yKy..","...y...","...g...","...g...","...g...","...g..."]], lod: [1, 0.75, 0.5] },
  bush: { pal: PROP_PAL, frames: [["....B...","...B.b..",".BbBBBb.","BbBBbBbb",".bbbbbb."]], lod: [1, 0.75, 0.5] },
  pine: { pal: PROP_PAL, frames: [['...W...', '..WGW..', '..GGG..', '.WGGGW.', '.GGHGG.', 'WGGGGGW', 'GGHGGHG', '.GGGGG.', '...t...', '...t...']], lod: [1, 0.75, 0.5] },
  pine2: { pal: PROP_PAL, frames: [['..W..', '.WGW.', '.GGG.', 'WGHGW', 'GGGGG', '..t..', '..t..']], lod: [1, 0.75, 0.5] },
  snowman: { pal: PROP_PAL, frames: [['..ttt..', '..ttt..', '.ttttt.', '.WWWWW.', 'WWKWKWW', 'WWWeWWW', '.WWWWW.', 'eeeeeee', 'WWWKWWs', 'WWWWWWs', 'WWWKWWs', '.WWWWs.']], lod: [1, 0.75, 0.5] },
  ice: { pal: PROP_PAL, frames: [['...ii...', '..iWii..', '.iWiiII.', 'iiiiiIII']], lod: [1, 0.75, 0.5] },
  drift: { pal: PROP_PAL, frames: [['...WWW...', '.WWWWWWs.', 'WWWWWWWss']], lod: [1, 0.75, 0.5] },

  /* 효과 */
  flash: { pal: FX_PAL, frames: [['.y.', 'yWy', '.y.'], ['..y..', '..Y..', 'yYWYy', '..Y..', '..y..']], out: null },
  spark: { pal: FX_PAL, frames: [['W.W', '.W.', 'W.W'], ['Y...Y', '.....', '..W..', '.....', 'Y...Y']], out: null },
  puff: { pal: PUFF_PAL, frames: [0, 1, 2, 3].map(puffRows), lod: [1, 0.5], outFrames: [OUT, OUT, null, null] },
  smoke: { pal: { a: '#C9CED6', b: '#9AA2B0' }, frames: [['.a.', 'aaa', '.b.'], ['..a..', '.aaa.', 'aaaab', '.abb.']], out: null },
  boomfx: { pal: { W: '#FFFFFF', y: '#FFF4B0', o: '#FFB347', r: '#FF7A45' }, frames: [
    { w: 16, h: 16, ops: [['ell', 8, 8, 7, 6, 'o'], ['ell*', 8, 7, 5, 4, 'y'], ['ell*', 8, 7, 2.5, 2, 'W']] },
    { w: 20, h: 20, ops: [['ell', 10, 10, 9, 8, 'r'], ['ell*', 10, 9, 7, 6, 'o'], ['ell*', 10, 9, 4, 3, 'y'], ['clearEll', 10, 11, 3, 2.5]] },
  ], lod: [1, 0.5] },
  coin: { pal: FX_PAL, frames: [['.cc.', 'cCCc', 'cCOc', '.cc.'], ['.c.', 'cCc', 'cCc', '.c.'], ['c', 'C', 'C', 'c'], ['.c.', 'cCc', 'cOc', '.c.']] },
  heart: { pal: FX_PAL, frames: [['pp.pp', 'pPppp', 'ppppp', '.ppp.', '..p..'], ['.p.p.', 'pPppp', '.ppp.', '..p..']] },
  plus: { pal: FX_PAL, frames: [['.g.', 'gWg', '.g.'], ['..g..', '..g..', 'ggWgg', '..g..', '..g..']] },
  star: { pal: FX_PAL, frames: [['..o..', '.oCo.', 'ooCoo', '.o.o.'], ['.o.', 'oCo', '.o.']] },
  tear: { pal: FX_PAL, frames: [['.b', 'bb', 'b.']], out: null },
  helmetBit: { pal: FX_PAL, frames: [['.hhh.', 'hHhhh', 'BBBBB']] },
  rocketShot: { pal: FX_PAL, frames: [['.E.', 'EeE', '.e.', '.e.', 'TeT', '.f.'], ['.E.', 'EeE', '.e.', '.e.', 'TeT', 'fYf']] },
  /* 화염병이 던진 병(날아가며 돈다 — 선 병 · 누운 병)과 불 지대의 불꽃 혀(파편 풀 'flick' — 큰 것 → 작은 것, 꺼질수록 작아진다) */
  bottle: { pal: FLAME_FX, frames: [['.F.', 'YfY', '.w.', '.E.', 'EeE', 'EEE'], ['.....Y', 'EEEwfF', 'eEE.Y.', 'EEE...']] },
  flick: { pal: FLAME_FX, frames: [['.Y.', 'YFY', 'YfY', 'FfF', '.F.'], ['.Y.', 'YFY', 'FfF'], ['Y', 'F']], out: '#7E2A26' },
  glint: { pal: FX_PAL, frames: [['..W..', '..W..', 'WWWWW', '..W..', '..W..'], ['W...W', '.W.W.', '..W..', '.W.W.', 'W...W']], out: null },
  dust: { pal: FX_PAL, frames: [['.dd.', 'dDDd'], ['d..d', '.dd.']], out: null },
  bubble: { pal: { W: '#FFFFFF', K: OUT }, frames: [['.WWWWW.', 'WWWKWWW', 'WWWKWWW', 'WWWKWWW', 'WWWWWWW', 'WWWKWWW', '.WWWWW.', '.W.....']] },
  shard: { pal: FX_PAL, frames: [['hH', 'h.'], ['.h', 'hB']] },
  /* '역전!'(SIM 9 — 빨간 게이트가 쏘여 파랑으로 뒤집힐 때 게이트 위에 뜬다). 게임 화면의 한글은 이 그림 글자 하나뿐(글꼴에는 한글이 없다) */
  flipWord: { pal: { W: '#FFFFFF', H: '#DDF3FF', B: '#8FD3FF' }, out: '#1D3F8A', frames: [[
    '.WWWW.....WW..WWWWWWW...WW..WW',
    'WW..WW....WW..WWWWWWW...WW..WW',
    'WW..WW.WWWWW.....WW.....WW..WW',
    'WW..WW....WW....WWWW.WWWWW..WW',
    'WW..WW....WW...WW..WW...WW..WW',
    '.HHHH..HHHHH..HH....HH..HH..HH',
    '..........HH............HH..HH',
    '..........HH............HH..HH',
    '..............................',
    '.BBBBBBBBBBB...BB.............',
    '.BBBBBBBBBBB...BB.............',
    '..........BB...BBBBBBBBBBB..BB',
    '..........BB...BBBBBBBBBBB..BB',
  ]] },
  /* 큰 부대의 깃발(병력 규모 표시) */
  flag: { pal: { w: '#8E5A30', b: '#3E8BEA', B: '#2B5EB8', H: '#DDF3FF', y: '#FFD84A' }, frames: [
    ['wbbbbbb.', 'wbbyybbb', 'wbyyyybB', 'wbbyybB.', 'wbbBBB..', 'w.......', 'w.......', 'w.......', 'w.......', 'w.......', 'w.......', 'w.......', 'w.......', 'w.......'],
    ['wbbbbb..', 'wbbyybbb', 'wbyyyybb', 'wbbyybBB', 'wBBB.BB.', 'w.......', 'w.......', 'w.......', 'w.......', 'w.......', 'w.......', 'w.......', 'w.......', 'w.......'],
  ] },
};

/* HUD·DOM 아이콘(9×9 안팎) — 게이트 칸 아이콘도 같은 그림을 쓴다 */
export const ICONS = {
  medic: ['..hHHhh..', '.hXXhXXh.', 'hHXXXXXhb', 'hhhXXXhhb', 'hhhhXhhbb', 'BBBBBBBBB', '.sssssss.', '.sKsssKs.', '..sssss..'],
  sniper: ['..ttttt..', '.tTTKTTt.', 'tTTTKTTTt', 'tTTTTTTTt', 'tKKTKTKKt', 'tTTTTTTTt', 'tTTTKTTTt', '.tTTKTTt.', '..ttttt..'],
  rocket: ['....E....', '...EoE...', '...oOo...', '...oOo...', '...oOo...', '..AoOoA..', '.AA.o.AA.', '....f....', '...fFf...'],
  /* 화염병(4단계): 심지에 불붙은 초록 유리병(무한모드 화면만 — 카드·HUD 칩·일시정지 목록·철창 표시) */
  flame: ['....e....', '...eoe...', '..eofoe..', '..efFfe..', '...MmM...', '...EAE...', '..EAAAE..', '.EALAAAE.', '.EEEEEEE.'],
  gun: ['.........z', '.ZZZZZZZZZ', 'wwwwgggggg', 'www.gK....', 'ww..gg....', 'w.........'],
  men: ['..jjjjj..', '.jJJjjjj.', 'jJjjjjjju', 'UUUUUUUUU', '.sssssss.', '.sKsssKs.', '.pssKssp.', '..sssss..'],
  coin: ['..yyy..', '.yYYYy.', 'yYYdYYy', 'yYYdYYy', 'yYYdYYy', '.yYYYd.', '..ddd..'],
  star: ['....y....', '...yYy...', '...yYy...', 'yyyyYyyyy', '.yYYYYYd.', '..yYYYd..', '..yYdYd..', '.yyd.dyy.', '.d.....d.'],
  skull: ['..zzzzz..', '.zzzzzzz.', 'zzzzzzzzz', 'zKKzzzKKz', 'zKKzzzKKz', 'zzzzKzzzz', '.zzzzzzz.', '..zKzKz..', '..zzzzz..'],
  heart: ['.PP.PP.', 'PQPPPPr', 'PPPPPPr', '.PPPPr.', '..PPr..', '...r...'],
  shield: ['.jjjjjjj.', 'jJJjjjjju', 'jJjjjjjju', 'jjjjjjjju', '.jjjjjju.', '..jjjju..', '...juu...'],
  /* 어려움 배지(DOM) — 글꼴마다 🔥 모양이 달라 도트로 */
  fire: ['....e....', '...ee..e.', '..eoe..e.', '..eoee.ee', '.eoooeeoe', '.eofooooe', 'eoffFfooe', 'eofFFFfoe', '.eofFfoe.'],
  /* 열쇠 상자 표시(어려운 레벨의 꼭 필요한 보급, prop.key) */
  key: ['.yyy......', 'yYYYy.....', 'yY.Yyyyyyy', 'yY.YYYYYYy', 'yYYYdddydy', '.ddd...d.d'],
  /* 탄 효과(무한모드 2단계 — 카드·탄종 상자 위·HUD 칩): 게임 속 총알 모양 그대로(ARSENAL.md 8절) 탄종 색으로. 9×9 정사각(DOM 칸이 정사각) */
  fx_pierce: ['....H....', '...nHn...', '...nHn...', '...nHn...', '...nHZ...', '...nHZ...', '...nnZ...', '....n....', '....Z....'],
  fx_burst: ['.........', '...vvv...', '..vOOvv..', '.vOOvvve.', '.vOvvvve.', '.vvvvvee.', '..vveee..', '...eee...', '.........'],
  fx_rapid: ['..Y...Y..', '.aYa.aYa.', '.aaa.aaa.', '.aaa.aaa.', '.ddd.ddd.', '..y...y..', '..y...y..', '..y...y..', '.........'],
  fx_frost: ['....J....', '...JJi...', '..JJiii..', '.JJiiiiu.', 'JJiiWiiuu', '.iiiiiuu.', '..iiiuu..', '...iuu...', '....u....'],
  /* 유물(무한모드 3·5단계 — 유물 카드·HUD 줄·일시정지 목록·나침반 표시): relic_<roster RELIC_IDS>. 9×9 정사각, 실루엣이 서로 다르다(tests/art.mjs).
     나침반 = 금테 둥근 판에 빨간 바늘 · 주사위 = 빨간 눈 다섯 개 흰 주사위 · 확성기 = 오른쪽으로 벌어진 빨간 나팔과 소리 · 코일 = 구리 감개에 번개 ·
     넷째 자리 = 병사 머리 넷(넷째가 금빛) · 서약 = 빨간 밀랍 도장이 찍힌 두루마리 · 가방 = 알이 고개 내민 자루 · 탄낭 = 총알 셋 꽂힌 초록 주머니 ·
     방패막 = 청록 방패(가운데 흰 별빛) */
  relic_compass: ['...ddd...', '.ddyyydd.', '.dyJRJyd.', 'dyJJRJJyd', 'dyJJKJJyd', 'dyJJgJJyd', '.dyJgJyd.', '.ddyyydd.', '...ddd...'],
  relic_dice: ['..hhhhhh.', '.hHHHHHHb', 'hHRHHHRHb', 'hHHHHHHHb', 'hHHHRHHHb', 'hHHHHHHHb', 'hHRHHHRHb', '.bHHHHHb.', '..bbbbb..'],
  relic_megaphone: ['......D..', '....DRD.W', '..DRRRD..', 'ggDRWRDW.', 'ggDRRRD..', '..DRRRDW.', '....DRD..', '..k...D.W', '..k......'],
  relic_coil: ['..gGGGg..', '.cCCCCCc.', '.qqqYqqq.', '.cCCYYCc.', '.qqqqYqq.', '.cCCCYCc.', '.qqqYqqq.', '.cCCYCCc.', '..gGGGg..'],
  relic_fourth: ['.jj...jj.', 'jJJj.jJJj', 'jjjj.jjjj', '.uu...uu.', '.........', '.jj...yy.', 'jJJj.yYYy', 'jjjj.yyyy', '.uu...dd.'],
  relic_pledge: ['.MMMMMMM.', 'MmmmmmmmM', '.mkkkkkm.', '.mmmmmmm.', '.mkkkkmm.', '.mmmmmmm.', '.mmmRmmm.', 'MmmRRRmmM', '.MMMRMMM.'],
  relic_bag: ['...mmm...', '..mWmmM..', '..kkkkk..', '.wwwkwww.', 'wwwwwwwqw', 'wwwwwwwqw', 'wwwwwwqqw', '.wwwwqqq.', '..qqqqq..'],
  relic_pouch: ['.Y..Y..Y.', '.f..f..f.', '.d..d..d.', 'EEEEEEEEE', 'EAAAAAAAE', 'EAAAyAAAE', 'EAAAAAAAE', 'EAAAAAAAE', '.EEEEEEE.'],
  relic_ward: ['.ttttttt.', 'tLLLLLllt', 'tLlllllTt', 'tLllWllTt', 'tLlWWWlTt', '.tlllllt.', '.tllllTt.', '..tlllt..', '...ttt...'],
  /* 24절 새 유물: 전리품 자루 = 카드 두 장 꽂힌 자루 · 황금 조준경 = 금테 조준 십자 · 공명기 = 초록 울림의 소리굽쇠 · 진격 북 = 북채 둘 진홍 북 ·
     폭약 배낭 = 심지 붙은 다이너마이트 묶음 · 사다리 = 나무 사다리 · 행운의 동전 = 네잎 금화 · 훈련 교본 = 보라 표지 책 */
  relic_loot: ['.hHh.hHh.', '.hHh.hHh.', '..q...q..', '.wwwwwww.', 'wwwwqwwww', 'wwwqqqwww', 'wwwwqwwww', 'wwwwwwwww', '.wwwwwww.'],
  relic_scope: ['...yyy...', '.yy.R.yy.', '.y..R..y.', 'y...R...y', 'yRRRRRRRy', 'y...R...y', '.y..R..y.', '.yy.R.yy.', '...yyy...'],
  relic_resonator: ['1.uU.Uu.1', '1.uU.Uu.1', '.1uU.Uu1.', '..uU.Uu..', '..uUUUu..', '...uUu...', '....U....', '...uUu...', '..uuuuu..'],
  relic_drum: ['.k.....k.', '..k...k..', '.RRRRRRR.', 'RhhhhhhhR', 'RyRyRyRyR', 'RRyRyRyRR', 'RyRyRyRyR', 'RhhhhhhhR', '.RRRRRRR.'],
  relic_charge: ['......Y..', '.....fY..', '....k....', '.RRkRRR..', 'RRRRRRRR.', 'RhRRhRRh.', 'RRRRRRRR.', 'kkkkkkkk.', 'RRRRRRRR.'],
  relic_ladder: ['.w.....w.', '.wwwwwww.', '.w.....w.', '.w.....w.', '.wwwwwww.', '.w.....w.', '.w.....w.', '.wwwwwww.', '.w.....w.'],
  relic_lucky: ['...yyy...', '.yY111Yy.', 'yY11211Yd', 'y1121211d', 'y2222222d', 'y1121211d', 'yY11211Yd', '.yYY2YYd.', '...ddd...'],
  /* 77절 새 유물: 근위대 = 금빛 투구 · 보물 자루 = 금테 보물 상자 · 냉각 코일 = 얼음 결정 · 화약 전문가 = 심지 붙은 화약통 · 철갑탄 = 끝이 뾰족한 탄두 */
  relic_guard: ['..ddddd..', '.dyyyyyd.', 'dyyyyyyyd', 'dyRRRRRyd', 'dyyyyyyyd', 'ddddddddd', '.d.d.d.d.', '.d.d.d.d.', '.ddddddd.'],
  relic_hoard: ['.........', '.yyyyyyy.', 'yYYYYYYYy', 'yYRYYYRYy', 'yyyyKyyyy', 'yhhhhhhhy', 'yhhhhhhhy', 'yhhhhhhhy', '.yyyyyyy.'],
  relic_cryo: ['....c....', '.c..c..c.', '..c.c.c..', '..ccCcc..', 'cccCWCccc', '..ccCcc..', '..c.c.c..', '.c..c..c.', '....c....'],
  relic_powder: ['....Y....', '...fY....', '....k....', '..hhhhh..', '.hRRRRRh.', 'hRRRRRRRh', 'hhhhhhhhh', 'hRRRRRRRh', '.hhhhhhh.'],
  relic_ap: ['....G....', '...GGG...', '...GGG...', '..gGGGg..', '..ggggg..', '..qqqqq..', '..qqqqq..', '..qqqqq..', '..kkkkk..'],
  relic_manual: ['.NNNNNNN.', 'NVVVVVVxN', 'NVhhhhVxN', 'NVVVVVVxN', 'NVhhhVVxN', 'NVVVVVVxN', 'NVVVVVVxN', 'NVVVVVVxN', '.NNNNNNN.'],
  /* 24절 새 탄(카드·상자·HUD 칩): 전격 = 번개 · 부식 = 산 방울 · 소멸(cure) = 조준 표식. 가장 많은 색이 탄 색(roster AMMO의 color) */
  fx_shock: ['....444..', '...445...', '..444....', '.4444444.', '....454..', '...444...', '..444....', '.445.....', '.4.......'],
  fx_acid: ['....3....', '...333...', '...333...', '..33333..', '.3333332.', '.3W33332.', '.3333322.', '..33222..', '...222...'],
  fx_cure: ['....P....', '..PPPPP..', '.P..P..P.', '.P.....P.', 'PPP.W.PPP', '.P.....P.', '.P..P..P.', '..PPPPP..', '....P....'],
  /* 시너지 배지(23.6 — 테두리 대신): 맞물린 초록 고리 둘 */
  link: ['.........', '.111.....', '1...1....', '1..22222.', '1..2.1..2', '.1112...2', '....2...2', '.....222.', '.........'],
  /* 보스 패턴(23.5 — 보스 막대 이름 옆): 내려찍기 = 띠에 꽂히는 화살 · 독침 = 떨어지는 방울과 고리 · 장벽 = 빈틈 하나 남긴 머리 줄 ·
     돌진 = 겹화살 · 넓은 내려찍기 = 두 칸 띠와 초록 안전 칸 */
  pat_slam: ['...RRR...', '...RRR...', '...RRR...', '.RRRRRRR.', '..RRRRR..', '...RRR...', '....R....', 'DDDDDDDDD', 'DDDDDDDDD'],
  pat_volley: ['....2....', '...212...', '...222...', '....2....', '.........', '..11111..', '.1.....1.', '.1.....1.', '..11111..'],
  pat_line: ['.........', 'zz.zz..zz', 'zK.zK..zK', 'zz.zz..zz', 'gg.gg..gg', 'gg.gg..gg', '.........', '.........', '.........'],
  pat_charge: ['R...R....', '.R...R...', '..R...R..', '...R...R.', '....R...R', '...R...R.', '..R...R..', '.R...R...', 'R...R....'],
  pat_wide: ['RR.RR..1.', 'RR.RR..1.', 'RR.RR..1.', 'RR.RR..1.', 'RR.RR..1.', 'RR.RR..1.', 'RR.RR..1.', 'DD.DD..1.', 'DD.DD..1.'],
  /* 보스 대결: 점호 = 보초 두 줄 · 분신 = 진짜와 흐린 둘 · 벽 = 금 간 가운데 · 불통 · 껴안기 = 뛰어내리는 자리 · 이하 대왕 연속기 */
  pat_rollcall: ['.z..z..z.', 'zzzzzzzzz', '.z..z..z.', '.........', '.z..z..z.', 'zzzzzzzzz', '.z..z..z.', '.........', '....1....'],
  pat_split: ['...RRR...', '...RRR...', '...RRR...', '.........', 'gg.RRR.gg', 'gg.RRR.gg', 'gg.RRR.gg', 'gg.....gg', 'gg.....gg'],
  pat_wall: ['ddd1.1ddd', 'ddd.11ddd', 'ddd1.1ddd', 'ddd11.ddd', '.........', '.R..R..R.', '.R..R..R.', 'RRRRRRRRR', '.R..R..R.'],
  pat_throw: ['......R..', '.....RRR.', '....RRRRR', '.....RRR.', '......R..', '...RR....', '..RR.....', '.RR......', 'RR.......'],
  pat_march: ['......DDD', '......DDD', '.....W...', '....W....', '...W.....', '.........', 'RRR.RRR..', 'WWW.WWW..', 'RRR.RRR..'],
  pat_snowball: ['...JJJ...', '.JWWJJJ..', '.WWJJJJj.', 'JWJJJJJjj', 'JJJJJjJjj', 'JJJJJJjjj', '.JJjJjjj.', '..jjjjj..', '...jjj...'],
  pat_hug: ['..RRRRR..', '.R.....R.', 'R.......R', '.....R...', '....RRR..', '...R.R.R.', '.....R...', '.DDDDDDD.', 'DDDDDDDDD'],
  pat_corner: ['RRR......', 'RRR...R..', 'RRR..RR..', 'RRR.RRRRR', 'RRR.RRRRR', 'RRR..RR..', 'RRR...R..', 'RRR......', 'DDD......'],
  pat_patrol: ['..1......', '.111.....', '..1......', '.........', 'RR.RR.1..', 'RR.RR.11.', 'RR.RR.111', 'RR.RR.11.', 'DD.DD.1..'],
  pat_rewind: ['..RRRR...', '.R....R..', 'R......R.', 'R......R.', '...1...R.', '..11..R..', '.1111R...', '..11.....', '...1.....'],
  pat_forget: ['RR.RR....', 'RR.RR....', '.........', 'R..R.....', 'RR..R....', '.........', '.R.......', '....R....', '1.1.1.1.1'],
  pat_overwork: ['R........', 'R........', 'RR.R.....', 'RR.R.....', 'RR.RR.R..', 'RR.RR.R..', 'RR.RR.RR.', 'DD.DD.DDR', 'DD.DD.DDD'],
  pat_spotlight: ['....1....', '...111...', '...111...', '..11111..', '..11111..', '.1111111.', '.1111111.', '111111111', '.........'],
};
export const ICON_PAL_EXPORT = ICON_PAL;

/* 병과·영웅 → 시트. 화염병(flame)은 무한모드 4단계 판에만 나온다(캠페인 화면은 UNITS[k].endless를 뺀다) */
export const UNIT_ART = { medic: 'medic', sniper: 'sniper', rocket: 'rocket', flame: 'flame' };
export const CAPTIVE_ART = { medic: 'captive_medic', sniper: 'captive_sniper', rocket: 'captive_rocket', flame: 'captive_flame' };
// Legacy fallback and canvas portrait are derived from the same approved dot, never another hero.
const sampleDot=(frame,w,h,x,y,step)=>Array.from({length:h},(_,i)=>
  Array.from({length:w},(_,j)=>frame[y+i*step]?.[x+j*step]??'.').join(''));
for(const dot of [EUTTEUM_DOT,CLICK_DOT]){
  SHEETS[dot.sheet]={pal:dot.palette,frames:dot.slots.map(slot=>sampleDot(dot.art[slot],22,22,0,0,3))};
  SHEETS['face_'+dot.heroId]={pal:dot.palette,frames:[sampleDot(dot.art.down,30,30,17,2,1)]};
}
export const HERO_ART = {
  mungchi: { back: 'hero_mungchi', portrait: 'face_mungchi', color: '#FF9F43', dark: '#B4561A' },
  bori: { back: 'hero_bori', portrait: 'face_bori', color: '#FF8FB8', dark: '#B03C70', band: '#D9558F' },   // band: 스킬 컷인 띠
  nabi: { back: 'hero_nabi', portrait: 'face_nabi', color: '#4FD1C5', dark: '#1F7A72' },
  /* 단계 4: 고개 길의 여섯(색 = roster.js HEROES[id].color, dark = 이름표 · 컷인 그늘) */
  fox: { back: 'hero_fox', portrait: 'face_fox', color: '#E8B86A', dark: '#8A5E2A' },
  penguin: { back: 'hero_penguin', portrait: 'face_penguin', color: '#8FD3FF', dark: '#2B5E9A' },
  cat: { back: 'hero_cat', portrait: 'face_cat', color: '#B9B4C8', dark: '#625C74' },
  sprite: { back: 'hero_sprite', portrait: 'face_sprite', color: '#FF7A8A', dark: '#5E2248', band: '#B84A7E' },
  newt: { back: 'hero_newt', portrait: 'face_newt', color: '#FF8A3C', dark: '#A84E12' },
  puppy: { back: 'hero_puppy', portrait: 'face_puppy', color: '#FF9FD0', dark: '#B04A86', band: '#E070AE' },
  eutteum: { back: 'hero_eutteum', portrait: 'face_eutteum', color: '#B8A4E6', dark: '#564675' },
  click: { back: 'hero_click', portrait: 'face_click', color: '#B8C4D6', dark: '#536783' },
};

/* 애니메이션 표(프레임 번호, 초당 프레임) */
export const ANIM = {
  soldier: { walk: { f: [0, 1, 2, 3], fps: 10 }, idle: { f: [4, 5], fps: 2 } },
  sq10: { walk: { f: [0, 1, 2, 3], fps: 10 }, idle: { f: [4, 5], fps: 2 } },
  sq100: { walk: { f: [0, 1, 2, 3], fps: 8 }, idle: { f: [4, 5], fps: 2 } },
  sq1000: { walk: { f: [0, 1, 2, 3], fps: 8 }, idle: { f: [4, 5], fps: 3 } },
  medic: { walk: { f: [0, 1, 2, 3], fps: 10 }, idle: { f: [4, 5], fps: 2 } },
  sniper: { walk: { f: [0, 1, 2, 3], fps: 10 }, idle: { f: [4, 5], fps: 2 } },
  rocket: { walk: { f: [0, 1, 2, 3], fps: 10 }, idle: { f: [4, 5], fps: 2 }, fire: { f: [6, 7, 0], fps: 9 } },
  flame: { walk: { f: [0, 1, 2, 3], fps: 10 }, idle: { f: [4, 5], fps: 2 }, throw: { f: [6, 7, 0], fps: 9 } },
  hero: { walk: { f: [0, 1, 2, 3], fps: 9 }, flutter: { f: [0, 4], fps: 4 }, idle: { f: [8, 9], fps: 2 }, ko: { f: [10] }, act: { f: [11, 12], fps: 6 }, look: { f: [13, 14] } },
  captive: { wave: { f: [0, 1], fps: 4 }, sad: { f: [2] } },
  grunt: { walk: { f: [0, 1, 2, 3], fps: 7 }, lunge: { f: [4, 5], fps: 12 } },
  runner: { walk: { f: [0, 1, 2, 3], fps: 12 }, lunge: { f: [4, 5], fps: 12 } },
  spit: { idle: { f: [0, 1], fps: 3 }, tell: { f: [2, 3, 4] } },
  brute: { walk: { f: [0, 1, 2, 3], fps: 5 } },
  boss: { walk: { f: [0, 1, 2, 3], fps: 4 }, windup: { f: [4] }, slam: { f: [5] }, roar: { f: [6, 7], fps: 8 }, stomp: { f: [8, 9], fps: 6 }, dead: { f: [10] } },
  saw: { spin: { f: [0, 1, 2, 3], fps: 30 } },
  puff: { pop: { f: [0, 1, 2, 3], fps: 12 } },
  coin: { spin: { f: [0, 1, 2, 3], fps: 10 } },
};
/* 보스 자세 11장(이 순서가 약속: render.js FRAMES.boss·ANIM.boss, 여섯 지역 보스가 모두 같다 — tests/bosses.mjs가 bosses.js와 맞춰 본다) */
export const BOSS_POSE_NAMES = ['walk0', 'walk1', 'walk2', 'walk3', 'windup', 'slam', 'roar0', 'roar1', 'stomp0', 'stomp1', 'dead'];

/* ---------------- 숫자 글꼴(게임 화면 안의 글자는 숫자·기호뿐) ---------------- */
export const FONT = {
  /* 5×7, 2px 획 */
  big: {
    '0': ['.###.', '##.##', '##.##', '##.##', '##.##', '##.##', '.###.'],
    '1': ['.##', '###', '.##', '.##', '.##', '.##', '.##'],
    '2': ['.###.', '##.##', '...##', '..##.', '.##..', '##...', '#####'],
    '3': ['####.', '...##', '...##', '.###.', '...##', '...##', '####.'],
    '4': ['##.##', '##.##', '##.##', '#####', '...##', '...##', '...##'],
    '5': ['#####', '##...', '####.', '...##', '...##', '##.##', '.###.'],
    '6': ['.###.', '##...', '####.', '##.##', '##.##', '##.##', '.###.'],
    '7': ['#####', '...##', '..##.', '..##.', '.##..', '.##..', '.##..'],
    '8': ['.###.', '##.##', '##.##', '.###.', '##.##', '##.##', '.###.'],
    '9': ['.###.', '##.##', '##.##', '.####', '...##', '...##', '.###.'],
    '+': ['.....', '..#..', '..#..', '#####', '..#..', '..#..', '.....'],
    '-': ['.....', '.....', '.....', '#####', '.....', '.....', '.....'],
    'x': ['.....', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '.....'],
    '/': ['.....', '..#..', '.....', '#####', '.....', '..#..', '.....'],
    '>': ['.....', '.#...', '..#..', '...#.', '..#..', '.#...', '.....'],
    '=': ['.....', '.....', '#####', '.....', '#####', '.....', '.....'],
    '!': ['##', '##', '##', '##', '..', '##', '##'],
    'M': ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
    'A': ['.###.', '##.##', '##.##', '#####', '##.##', '##.##', '##.##'],
    'X': ['##.##', '##.##', '.###.', '.###.', '.###.', '##.##', '##.##'],
    'L': ['##...', '##...', '##...', '##...', '##...', '##...', '#####'],   // 'Lv2'(특수병 레벨, SIM 9)
    'v': ['.....', '.....', '##.##', '##.##', '##.##', '.###.', '..#..'],
    ' ': ['..', '..', '..', '..', '..', '..', '..'],
  },
  /* 1배로 쓸 때의 굵은 기호 */
  thick: {
    '+': ['......', '..##..', '..##..', '######', '######', '..##..', '..##..'],
    '-': ['......', '......', '......', '######', '######', '......', '......'],
    'x': ['......', '##..##', '.####.', '..##..', '.####.', '##..##', '......'],
    '/': ['......', '..##..', '......', '######', '......', '..##..', '......'],
  },
  /* 3×5 */
  small: {
    '0': ['###', '#.#', '#.#', '#.#', '###'], '1': ['.#', '##', '.#', '.#', '.#'], '2': ['###', '..#', '###', '#..', '###'],
    '3': ['###', '..#', '.##', '..#', '###'], '4': ['#.#', '#.#', '###', '..#', '..#'], '5': ['###', '#..', '###', '..#', '###'],
    '6': ['###', '#..', '###', '#.#', '###'], '7': ['###', '..#', '.#.', '.#.', '.#.'], '8': ['###', '#.#', '###', '#.#', '###'],
    '9': ['###', '#.#', '###', '..#', '###'], '+': ['...', '.#.', '###', '.#.', '...'], '-': ['...', '...', '###', '...', '...'],
    'x': ['...', '#.#', '.#.', '#.#', '...'], '/': ['.#.', '...', '###', '...', '.#.'], '>': ['#..', '.#.', '..#', '.#.', '#..'],
    '=': ['...', '###', '...', '###', '...'], '!': ['#', '#', '#', '.', '#'], ' ': ['.', '.', '.', '.', '.'],
    'M': ['#.#', '###', '###', '#.#', '#.#'], 'A': ['###', '#.#', '###', '#.#', '#.#'], 'X': ['#.#', '#.#', '.#.', '#.#', '#.#'],
    'L': ['#..', '#..', '#..', '#..', '###'], 'v': ['...', '#.#', '#.#', '#.#', '.#.'],
  },
};

/* 세계 크기(월드 단위 높이) — 축소 단계 고르기용.
   졸개·질주는 그린 폭(외곽선 포함 12px)이 총알 받는 폭 ±(r + 0.12)과 같아지는 키(0.54·13/6, 0.48·13/6) — 쏘는 거리(6~25m)에서
   0.75 단계로 작게 그려진 채 오래 남지 않게(망원 카메라라 그 거리의 배율이 커서, 1.05·0.95면 멀리 있는 좀비가 총알 맞는 폭보다 작게 보였다) */
export const WORLD_H = {
  grunt: 1.17, runner: 1.04, spit: 1.25, brute: 2.1, boss: 6.4, saw: 1.6,
  captive: 1.0, cactus: 2.2, sign: 2.2, pine: 2.4, pine2: 1.6, snowman: 1.9, rock: 0.9, barrel: 1.0, bush: 0.8, ice: 0.8, drift: 0.6,
};

/* ---------------- 지역(그래픽 업그레이드 2): 지역별 좀비 옷·소품·땅 ---------------- */
Object.assign(SHEETS, buildFoeSkins(SHEETS), PROP_SHEETS);
for (const k of Object.keys(FOE_ALTS)) SHEETS[k].alts = { ...(SHEETS[k].alts || {}), ...FOE_ALTS[k] };
Object.assign(WORLD_H, PROP_WORLD_H);
/* 무한모드 2단계 장애물(폭발 드럼통·방패 정예의 방패 — pix/obstacles.js): 사막 시트처럼 부팅 때 굽는다(작다) */
Object.assign(SHEETS, OBST_SHEETS);
Object.assign(WORLD_H, OBST_WORLD_H);
for (const k of Object.keys(BIOME_PATCH)) Object.assign(BIOME[k], BIOME_PATCH[k]);
Object.assign(BIOME, BIOME_EXTRA);
/* 지역 → 종류 → 시트(보스는 아래에서 SKIN[bid].boss를 더한다). 시트가 없으면 기본 종류 이름 */
export const SKIN = FOE_SKIN;
export const skinOf = (kind, bid) => (SKIN[bid] && SKIN[bid][kind]) || kind;
/* 지역 기본 그림과 별도 페이지를 쓰는 회차 보스 — renderer.prepBiome이 쉬는 틈에 굽는다 */
export function biomeSheets(bid) {
  if (Object.hasOwn(BOSS_LOOKS, bid)) return [bid];
  const out = Object.values(SKIN[bid] || {});
  for (const p of (BIOME[bid] && BIOME[bid].props) || []) out.push(p);
  for (const p of (BIOME[bid] && BIOME[bid].btProps) || []) out.push(p);
  return out.filter((n, i) => SHEETS[n] && out.indexOf(n) === i);
}
export { FOE_BURST };

/* ---------------- 지역 보스(그래픽 업그레이드 2): 지역마다 다른 보스 + 정예·대왕 왕관 ---------------- */
Object.assign(SHEETS, BOSS_SHEETS, BOSS_LOOKS);
for (const [bid, sheet] of Object.entries(BOSS_SKIN)) if (sheet !== 'boss') (SKIN[bid] || (SKIN[bid] = {})).boss = sheet;
/* 사막(기본) 밖의 지역에서만 쓰는 시트(좀비 옷·보스·길가 소품) — 부팅 때 굽지 않는다(보스 하나 ≈ 0.75M px, 여섯을 다 구우면 페이지 다섯 장).
   renderer.prepBiome(bid)가 그 지역에 가기 전에 쉬는 틈에 굽고, 그리는 쪽은 아직 없으면 기본 시트로 그린다 */
/* AP-BT 전투 도트 슬롯(BT-HD03) — 그림 칸만 만든다(전투 정체·행동·판정은 그대로). 그림은 assets/pix/hd-sheets.js의 HD 원본으로 굽고,
   원본이 없으면 정예는 졸개 그림, 빈 칸(필드·시설)은 그리지 않고 예전 그림을 쓴다(render.js). */
const btBlank = (w, h) => ({ pal: { x: '#2B1D2E' }, frames: [Array.from({ length: h }, (_, y) => (y === h - 1 ? 'x' : '.').repeat(w))] });   // 칸 크기만(바닥 그림자 한 줄)
for (const kind of ['shield', 'ice', 'healer', 'officer', 'cannon', 'bomb', 'cart', 'toxic', 'split', 'mycelium', 'firez', 'mole', 'thief']) {
  SHEETS['bt_foe_' + kind] = { ...SHEETS.grunt, alts: {}, flash: true };
}
// 벽·문·셔터·철창·상자·보상 상자: 기존 투영 면에 맞춰 그린다(논리 칸 = 원본 칸의 절반, 외곽선 전)
for (const [key, w, h] of [['wall', 18, 12], ['door', 18, 13], ['shutter', 18, 13], ['cage', 14, 15], ['crate', 13, 11], ['reward_crate', 13, 11]]) SHEETS['bt_field_' + key] = btBlank(w, h);
// 방어 시설 1단계(논리 32×32)
for (const id of ['barricade', 'tower', 'lamp', 'bell', 'magazine', 'infirmary', 'mg_tower', 'mortar']) SHEETS['bt_fac_' + id] = btBlank(30, 30);
// 지역 길가 소품(P02~P06): 앞 세 칸 자리에 AP-BT 소품 — HD 원본이 구워졌을 때만 바꿔 그리고, 아니면 예전 소품(render.js scenery)
for (const region of ['snow', 'city', 'forest', 'lava', 'park']) {
  BIOME[region].btProps = [0, 1, 2].map((i) => {
    const name = 'bt_env_' + region + '_' + i;
    SHEETS[name] = { ...(i === 0 ? btBlank(38, 12) : btBlank(22, 24)), lod: [1, 0.75, 0.5] };
    WORLD_H[name] = i === 0 ? 0.65 : i === 1 ? 2.1 : 1.35;
    return name;
  });
}

const DESERT_SHEETS = biomeSheets('desert');
export const BIOME_ONLY = new Set(Object.keys(BIOME).filter((b) => b !== 'desert').flatMap((b) => biomeSheets(b)).filter((n) => !DESERT_SHEETS.includes(n)));
/* 지역 시트 → 그 지역(아틀라스 묶음 — 오래 안 간 지역을 비울 때 그 지역 그림만 빠지게, createBiomeCache). 시트 하나는 한 지역에만 쓴다(tests/art.mjs) */
export const BIOME_GROUP = new Map();
for (const b of Object.keys(BIOME)) if (b !== 'desert') for (const n of biomeSheets(b)) if (BIOME_ONLY.has(n) && !BIOME_GROUP.has(n)) BIOME_GROUP.set(n, b);
for (const name of Object.keys(BOSS_LOOKS)) {
  BIOME_ONLY.add(name);
  BIOME_GROUP.set(name, name);
}
export { BOSS_SKIN, BOSS_CROWN, BOSS_FX, BOSS_TEXT, BOSS_TIER, PET_ART };

// A01–A48 remaining compatible candidate materials, projected into original logical frames.
// Keep dimensions, alpha, world height, frame timing, variant keys, anchors and LOD unchanged.
const REMASTER_MATERIAL = {
  "hero_bori": {"frames":[[[12,6,"B"],[0,10,"h"],[5,4,"h"],[1,7,"b"],[14,11,"B"],[3,6,"B"],[13,7,"b"],[15,9,"b"],[15,10,"h"],[4,6,"b"],[11,4,"B"],[4,4,"b"],[2,6,"b"],[1,10,"h"],[9,5,"H"],[7,6,"H"],[10,5,"H"],[7,5,"H"],[11,6,"h"],[4,7,"h"]],[[10,3,"b"],[14,10,"B"],[10,4,"b"],[15,9,"h"],[10,6,"B"],[5,4,"b"],[0,9,"h"],[4,6,"B"],[11,6,"B"],[13,6,"b"],[2,5,"b"],[4,4,"b"],[1,8,"h"],[11,5,"h"],[9,3,"H"],[8,5,"H"],[12,6,"h"]],[[5,6,"b"],[15,9,"b"],[14,11,"B"],[0,9,"b"],[1,8,"h"],[15,10,"h"],[1,11,"B"],[0,10,"h"],[14,8,"b"],[11,7,"B"],[5,5,"b"],[9,4,"b"],[3,7,"B"],[1,10,"B"],[7,6,"H"],[8,7,"H"],[6,5,"H"],[10,6,"H"],[14,9,"h"],[11,6,"h"]],[[2,6,"h"],[13,5,"b"],[2,5,"b"],[0,9,"h"],[14,10,"B"],[13,6,"b"],[14,9,"B"],[10,3,"b"],[0,8,"b"],[1,10,"B"],[5,4,"b"],[8,5,"H"],[7,4,"H"],[13,7,"h"],[12,5,"h"],[9,3,"H"],[11,5,"h"],[4,6,"h"],[4,5,"H"]],[[12,6,"B"],[14,11,"B"],[5,5,"b"],[1,7,"b"],[3,6,"B"],[13,7,"b"],[15,9,"b"],[2,7,"h"],[2,6,"b"],[9,4,"b"],[8,4,"h"],[7,4,"h"],[5,7,"b"],[2,11,"B"],[7,6,"H"],[9,5,"H"],[7,5,"H"],[11,6,"h"],[11,5,"h"],[4,7,"h"]],[[10,3,"b"],[13,11,"B"],[14,10,"B"],[10,4,"b"],[9,4,"b"],[10,6,"B"],[2,11,"B"],[4,4,"b"],[4,6,"B"],[11,6,"B"],[13,6,"b"],[2,5,"b"],[9,5,"b"],[6,5,"H"],[1,8,"h"],[11,5,"h"]],[[4,4,"b"],[2,12,"B"],[13,12,"B"],[15,9,"b"],[1,11,"B"],[14,11,"B"],[5,4,"h"],[0,9,"b"],[1,8,"h"],[11,4,"B"],[14,8,"b"],[7,4,"h"],[9,4,"b"],[3,7,"B"],[7,6,"H"],[9,6,"H"],[14,9,"h"],[11,6,"h"],[3,6,"h"],[5,6,"H"],[4,6,"H"],[10,4,"H"]],[[13,6,"b"],[2,6,"h"],[2,5,"b"],[5,3,"h"],[13,11,"B"],[4,5,"b"],[4,3,"b"],[13,10,"B"],[14,10,"B"],[1,10,"B"],[5,4,"b"],[0,8,"b"],[9,4,"H"],[6,5,"H"],[10,5,"H"],[7,5,"H"],[12,5,"h"],[4,6,"h"],[11,5,"h"],[3,5,"h"]],[[1,11,"B"],[15,9,"b"],[4,5,"b"],[0,9,"b"],[12,7,"B"],[15,10,"h"],[1,8,"h"],[14,8,"b"],[11,7,"B"],[14,11,"B"],[0,10,"h"],[14,10,"B"],[4,7,"B"],[1,10,"B"],[8,6,"H"],[7,5,"H"],[8,5,"H"],[10,4,"H"],[6,5,"H"],[4,6,"H"]],[[14,8,"b"],[1,8,"h"],[13,12,"B"],[4,4,"b"],[1,11,"B"],[5,4,"h"],[2,12,"B"],[10,6,"b"],[10,5,"b"],[0,9,"b"],[2,7,"h"],[11,4,"B"],[9,4,"b"],[4,6,"b"],[15,9,"b"],[8,5,"H"],[2,8,"h"],[1,9,"h"],[6,5,"H"],[11,6,"h"],[4,7,"h"]],[],[[4,4,"b"],[4,7,"B"],[11,6,"B"],[5,5,"b"],[1,10,"B"],[0,9,"b"],[11,7,"B"],[12,6,"B"],[4,6,"b"],[6,5,"H"],[9,5,"H"],[14,8,"H"],[4,5,"H"],[2,6,"H"]],[[1,7,"b"],[1,11,"B"],[2,6,"b"],[4,4,"b"],[12,7,"B"],[10,6,"b"],[11,5,"B"],[9,5,"b"],[5,6,"b"],[1,10,"h"],[2,8,"B"],[2,12,"B"],[6,6,"H"],[9,6,"H"],[3,7,"h"]],[[1,11,"B"],[15,9,"b"],[4,5,"b"],[0,9,"b"],[12,7,"B"],[15,10,"h"],[1,8,"h"],[14,8,"b"],[14,11,"B"],[0,10,"h"],[14,10,"B"],[4,7,"B"],[8,5,"H"],[1,9,"h"],[10,4,"H"],[6,5,"H"],[4,6,"H"],[13,7,"H"]],[[1,11,"B"],[15,9,"b"],[4,5,"b"],[0,9,"b"],[12,7,"B"],[15,10,"h"],[1,8,"h"],[14,8,"b"],[14,11,"B"],[0,10,"h"],[14,10,"B"],[4,7,"B"],[1,9,"h"],[10,4,"H"],[6,5,"H"],[4,6,"H"],[13,7,"H"],[13,6,"H"]]],"pal":{}},
  "hero_nabi": {"frames":[[[7,8,"B"],[6,7,"b"],[4,3,"b"],[10,7,"B"],[9,9,"b"],[6,13,"b"],[10,12,"b"],[7,12,"b"],[9,14,"B"],[6,14,"B"],[11,5,"B"],[10,8,"B"],[8,7,"b"],[10,13,"b"],[5,2,"b"],[11,12,"b"],[8,6,"b"],[9,7,"b"],[11,11,"b"],[7,11,"b"],[8,14,"b"],[4,11,"H"],[4,13,"H"],[8,5,"H"],[4,4,"H"],[6,8,"H"],[10,4,"H"],[8,2,"H"],[7,2,"H"],[9,3,"H"],[6,4,"H"],[10,3,"H"]],[[9,13,"B"],[9,14,"B"],[6,14,"B"],[6,12,"b"],[4,2,"b"],[10,11,"b"],[8,13,"b"],[5,6,"b"],[11,11,"b"],[8,6,"b"],[11,4,"B"],[5,12,"b"],[7,14,"b"],[10,7,"B"],[6,8,"b"],[7,13,"b"],[8,5,"b"],[5,13,"b"],[5,1,"b"],[6,4,"b"],[11,7,"B"],[8,10,"b"],[8,4,"H"],[4,3,"H"],[4,6,"H"],[7,4,"H"],[10,3,"H"],[8,1,"H"],[10,2,"H"],[4,5,"H"],[7,1,"H"],[9,2,"H"]],[[7,8,"B"],[6,7,"b"],[4,3,"b"],[10,7,"B"],[9,9,"b"],[6,13,"b"],[10,12,"b"],[7,12,"b"],[9,14,"B"],[6,14,"B"],[11,5,"B"],[10,8,"B"],[8,7,"b"],[10,13,"b"],[5,2,"b"],[11,12,"b"],[8,6,"b"],[9,7,"b"],[11,11,"b"],[7,11,"b"],[8,14,"b"],[4,11,"H"],[4,13,"H"],[8,5,"H"],[4,4,"H"],[6,8,"H"],[10,4,"H"],[8,2,"H"],[7,2,"H"],[9,3,"H"],[6,4,"H"],[10,3,"H"]],[[9,13,"B"],[9,14,"B"],[6,14,"B"],[6,12,"b"],[4,2,"b"],[10,11,"b"],[8,13,"b"],[5,6,"b"],[11,11,"b"],[8,6,"b"],[11,4,"B"],[5,12,"b"],[7,14,"b"],[10,7,"B"],[6,8,"b"],[7,13,"b"],[8,5,"b"],[5,13,"b"],[5,1,"b"],[6,4,"b"],[11,7,"B"],[8,10,"b"],[8,4,"H"],[4,3,"H"],[4,6,"H"],[7,4,"H"],[10,3,"H"],[8,1,"H"],[10,2,"H"],[4,5,"H"],[7,1,"H"],[9,2,"H"]],[[8,8,"b"],[6,7,"b"],[4,5,"b"],[9,9,"b"],[11,3,"B"],[11,13,"b"],[11,12,"b"],[10,2,"b"],[8,14,"b"],[8,13,"b"],[7,11,"b"],[5,13,"b"],[7,14,"B"],[9,7,"b"],[6,12,"b"],[11,8,"B"],[11,14,"b"],[9,14,"b"],[5,14,"b"],[7,8,"B"],[6,14,"b"],[9,5,"b"],[7,12,"H"],[11,4,"h"],[5,2,"H"],[6,8,"H"],[4,11,"H"],[6,2,"H"],[10,4,"H"],[9,2,"H"],[4,3,"H"]],[[4,4,"b"],[11,13,"b"],[8,13,"b"],[6,10,"b"],[11,2,"B"],[9,14,"B"],[5,6,"b"],[6,12,"b"],[10,13,"B"],[10,1,"b"],[7,5,"b"],[5,12,"b"],[7,13,"B"],[6,8,"b"],[8,10,"b"],[7,7,"B"],[9,12,"b"],[10,6,"B"],[6,4,"b"],[9,8,"b"],[9,4,"b"],[5,1,"H"],[4,6,"H"],[6,1,"H"],[10,3,"H"],[7,4,"H"],[9,1,"H"],[8,1,"H"],[7,1,"H"],[9,2,"H"],[4,10,"H"],[6,3,"H"]],[[7,8,"B"],[4,3,"b"],[10,7,"B"],[9,5,"b"],[7,12,"b"],[10,13,"b"],[5,14,"b"],[11,5,"B"],[5,2,"b"],[6,13,"b"],[10,8,"B"],[6,7,"b"],[8,14,"b"],[9,14,"b"],[8,7,"b"],[9,13,"b"],[11,12,"b"],[8,6,"b"],[5,6,"b"],[11,11,"b"],[7,11,"b"],[11,8,"B"],[10,14,"h"],[4,4,"H"],[6,4,"H"],[4,8,"H"],[10,4,"H"],[8,2,"H"],[7,2,"H"],[9,2,"H"],[9,3,"H"],[10,3,"H"]],[[4,7,"b"],[6,4,"b"],[9,13,"b"],[5,12,"b"],[4,2,"b"],[11,13,"b"],[6,8,"b"],[5,6,"b"],[11,11,"b"],[5,5,"b"],[8,6,"b"],[11,4,"B"],[10,7,"B"],[5,1,"b"],[10,12,"b"],[8,5,"b"],[6,12,"b"],[11,7,"B"],[8,10,"b"],[8,13,"b"],[9,8,"b"],[4,12,"b"],[11,5,"h"],[10,1,"H"],[4,3,"H"],[6,3,"H"],[6,5,"H"],[7,4,"H"],[10,3,"H"],[8,1,"H"],[7,7,"h"]],[[7,8,"B"],[6,7,"b"],[4,3,"b"],[10,7,"B"],[9,9,"b"],[6,13,"b"],[10,12,"b"],[7,12,"b"],[9,14,"B"],[6,14,"B"],[11,5,"B"],[10,8,"B"],[8,7,"b"],[10,13,"b"],[5,2,"b"],[11,12,"b"],[8,6,"b"],[9,7,"b"],[11,11,"b"],[7,11,"b"],[8,14,"b"],[4,11,"H"],[4,13,"H"],[8,5,"H"],[4,4,"H"],[6,8,"H"],[10,4,"H"],[8,2,"H"],[7,2,"H"],[9,3,"H"],[6,4,"H"],[10,3,"H"]],[[5,6,"b"],[8,6,"b"],[6,7,"b"],[4,12,"b"],[4,3,"b"],[11,11,"b"],[10,7,"B"],[10,8,"B"],[9,9,"b"],[11,14,"b"],[6,13,"b"],[11,12,"b"],[9,14,"b"],[6,14,"b"],[11,5,"B"],[6,12,"b"],[8,7,"b"],[10,13,"b"],[7,8,"B"],[9,7,"b"],[7,12,"b"],[8,14,"b"],[5,2,"H"],[4,8,"H"],[9,6,"H"],[4,13,"H"],[11,4,"h"],[8,5,"H"],[4,4,"H"],[4,11,"H"],[10,4,"H"],[11,3,"h"]],[],[[4,5,"b"],[10,6,"B"],[4,14,"b"],[6,9,"b"],[9,7,"b"],[10,2,"b"],[9,5,"b"],[5,7,"b"],[8,13,"b"],[5,13,"b"],[5,8,"b"],[7,11,"b"],[7,7,"B"],[11,14,"b"],[11,8,"B"],[10,11,"b"],[10,13,"b"],[11,13,"b"],[4,6,"b"],[8,14,"b"],[7,14,"b"],[6,14,"B"],[11,6,"h"],[10,4,"H"],[4,11,"H"],[6,2,"H"],[7,5,"H"],[4,8,"H"],[5,11,"H"],[9,2,"H"],[4,3,"H"]],[[10,7,"B"],[4,6,"b"],[7,11,"b"],[8,11,"b"],[5,8,"b"],[5,13,"b"],[9,15,"B"],[10,8,"B"],[8,13,"b"],[10,3,"b"],[6,15,"B"],[6,6,"b"],[11,14,"b"],[4,8,"b"],[11,8,"B"],[10,11,"b"],[10,13,"b"],[11,13,"b"],[8,14,"b"],[4,7,"b"],[5,3,"H"],[7,6,"H"],[9,5,"H"],[6,3,"H"],[4,5,"H"],[9,3,"H"],[4,4,"H"],[8,3,"H"],[5,5,"H"]],[[7,8,"B"],[6,7,"b"],[4,3,"b"],[9,9,"b"],[6,13,"b"],[10,12,"b"],[7,12,"b"],[9,14,"B"],[6,14,"B"],[8,7,"b"],[10,13,"b"],[5,2,"b"],[11,12,"b"],[8,6,"b"],[11,11,"b"],[7,11,"b"],[8,14,"b"],[11,7,"B"],[7,14,"b"],[9,13,"b"],[4,11,"H"],[4,13,"H"],[8,5,"H"],[4,4,"H"],[6,8,"H"],[8,2,"H"],[7,2,"H"],[9,3,"H"]],[[7,8,"B"],[6,7,"b"],[4,3,"b"],[9,9,"b"],[6,13,"b"],[10,12,"b"],[7,12,"b"],[9,14,"B"],[6,14,"B"],[8,7,"b"],[10,13,"b"],[5,2,"b"],[11,12,"b"],[8,6,"b"],[11,11,"b"],[7,11,"b"],[8,14,"b"],[7,14,"b"],[9,13,"b"],[4,12,"b"],[4,13,"H"],[8,5,"H"],[4,4,"H"],[6,8,"H"],[11,3,"h"],[8,2,"H"],[7,2,"H"],[9,3,"H"]]],"pal":{}},
  "hero_fox": {"frames":[[[6,4,"b"],[8,1,"b"],[11,2,"B"],[7,1,"b"],[9,6,"b"],[5,7,"B"],[9,4,"b"],[10,5,"b"],[7,6,"H"],[4,6,"h"],[6,6,"H"],[9,2,"H"],[9,7,"h"]],[[4,3,"b"],[8,0,"b"],[11,1,"B"],[7,0,"b"],[9,5,"b"],[6,3,"b"],[9,3,"b"],[5,6,"B"],[7,5,"H"],[6,6,"h"],[5,3,"H"],[4,5,"h"],[9,1,"H"]],[[6,4,"b"],[8,1,"b"],[11,2,"B"],[7,1,"b"],[9,6,"b"],[5,7,"B"],[9,4,"b"],[10,5,"b"],[7,6,"H"],[4,6,"h"],[6,6,"H"],[9,2,"H"],[9,7,"h"]],[[4,3,"b"],[8,0,"b"],[11,1,"B"],[7,0,"b"],[9,5,"b"],[6,3,"b"],[9,3,"b"],[5,6,"B"],[7,5,"H"],[6,6,"h"],[5,3,"H"],[4,5,"h"],[9,1,"H"]],[[7,1,"b"],[11,2,"B"],[8,1,"b"],[7,2,"b"],[9,6,"b"],[5,7,"B"],[8,5,"b"],[9,4,"b"],[10,7,"B"],[4,6,"h"],[6,6,"H"],[9,2,"H"],[4,4,"H"]],[[7,0,"b"],[11,1,"B"],[8,0,"b"],[7,1,"b"],[9,5,"b"],[8,4,"b"],[9,3,"b"],[5,6,"B"],[8,6,"b"],[6,5,"H"],[4,5,"h"],[9,1,"H"],[9,6,"h"]],[[11,2,"B"],[8,1,"b"],[9,1,"b"],[8,2,"b"],[9,6,"b"],[10,5,"b"],[10,6,"B"],[10,4,"b"],[9,4,"b"],[6,6,"H"],[10,2,"H"],[10,7,"h"]],[[11,1,"B"],[8,0,"b"],[9,0,"b"],[8,1,"b"],[4,3,"b"],[9,5,"b"],[9,3,"b"],[10,4,"b"],[10,5,"B"],[10,1,"H"],[6,3,"H"],[5,6,"h"],[10,6,"h"]],[[6,4,"b"],[8,1,"b"],[11,2,"B"],[7,1,"b"],[9,6,"b"],[5,7,"B"],[9,4,"b"],[10,5,"b"],[7,6,"H"],[4,6,"h"],[6,6,"H"],[9,2,"H"],[9,7,"h"]],[[6,4,"b"],[8,1,"b"],[11,2,"B"],[7,1,"b"],[9,6,"b"],[5,7,"B"],[10,5,"b"],[9,4,"b"],[7,6,"H"],[4,6,"h"],[7,5,"H"],[6,6,"H"],[9,7,"h"]],[],[[6,4,"b"],[8,1,"b"],[7,1,"b"],[9,6,"b"],[9,4,"b"],[8,5,"b"],[8,2,"b"],[10,7,"B"],[10,5,"H"],[6,6,"H"],[9,7,"h"]],[[4,2,"b"],[7,1,"b"],[10,2,"b"],[10,4,"b"],[10,5,"b"],[10,6,"B"],[8,1,"b"],[5,6,"b"],[8,7,"b"],[9,4,"b"],[4,5,"H"],[11,4,"h"],[11,5,"h"],[11,6,"h"]],[[6,4,"b"],[8,1,"b"],[11,2,"B"],[7,1,"b"],[5,7,"B"],[9,4,"b"],[8,5,"b"],[7,6,"H"],[6,6,"H"],[9,2,"H"]],[[6,4,"b"],[8,1,"b"],[11,2,"B"],[7,1,"b"],[5,7,"B"],[9,4,"b"],[8,5,"b"],[7,6,"H"],[6,6,"H"],[9,2,"H"]]],"pal":{}},
  "hero_penguin": {"frames":[[[4,6,"b"],[11,6,"B"],[6,6,"b"],[6,7,"b"],[7,6,"H"]],[[4,5,"b"],[11,5,"B"],[6,5,"b"],[9,5,"b"],[10,5,"H"]],[[4,6,"b"],[11,6,"B"],[6,6,"b"],[6,7,"b"],[7,6,"H"]],[[4,5,"b"],[11,5,"B"],[6,5,"b"],[9,5,"b"],[10,5,"H"]],[[4,6,"b"],[10,7,"B"],[6,6,"b"],[9,7,"b"],[7,6,"H"]],[[4,5,"b"],[11,5,"B"],[6,5,"b"],[8,6,"H"],[7,5,"H"]],[],[],[[4,6,"b"],[11,6,"B"],[6,6,"b"],[6,7,"b"],[7,6,"H"]],[[4,6,"b"],[10,7,"B"],[6,7,"b"],[6,6,"b"],[8,6,"H"]],[],[[11,6,"B"],[9,7,"b"],[8,7,"b"],[6,6,"b"],[7,7,"H"]],[[4,6,"b"],[11,6,"B"],[6,7,"b"],[9,6,"b"],[7,6,"H"]],[[4,6,"b"],[6,6,"b"],[6,7,"b"],[7,7,"H"]],[[4,6,"b"],[6,6,"b"],[6,7,"b"],[7,7,"H"]]],"pal":{}},
  "hero_cat": {"frames":[[[11,2,"B"],[8,1,"b"],[7,1,"b"],[6,1,"b"],[10,7,"B"],[5,7,"B"],[8,7,"B"],[9,5,"b"],[5,6,"b"],[6,2,"h"],[6,5,"b"],[9,2,"b"],[7,2,"H"],[8,3,"H"],[9,3,"H"],[6,3,"H"],[8,2,"H"],[10,2,"H"],[10,3,"H"]],[[11,1,"B"],[8,0,"b"],[7,0,"b"],[6,0,"b"],[6,6,"B"],[11,5,"B"],[5,5,"b"],[9,4,"b"],[6,1,"h"],[6,4,"b"],[9,1,"b"],[11,4,"B"],[6,2,"H"],[7,1,"H"],[7,2,"H"],[10,2,"H"],[8,1,"H"],[10,1,"H"],[9,3,"H"]],[[11,2,"B"],[8,1,"b"],[7,1,"b"],[6,1,"b"],[10,7,"B"],[5,7,"B"],[8,7,"B"],[9,5,"b"],[5,6,"b"],[6,2,"h"],[6,5,"b"],[9,2,"b"],[7,2,"H"],[8,3,"H"],[9,3,"H"],[6,3,"H"],[8,2,"H"],[10,2,"H"],[10,3,"H"]],[[11,1,"B"],[8,0,"b"],[7,0,"b"],[6,0,"b"],[6,6,"B"],[11,5,"B"],[5,5,"b"],[9,4,"b"],[6,1,"h"],[6,4,"b"],[9,1,"b"],[11,4,"B"],[6,2,"H"],[7,1,"H"],[7,2,"H"],[10,2,"H"],[8,1,"H"],[10,1,"H"],[9,3,"H"]],[[11,2,"B"],[7,1,"b"],[8,1,"b"],[5,1,"b"],[6,1,"b"],[6,6,"b"],[8,7,"B"],[5,6,"b"],[4,6,"b"],[6,7,"B"],[7,7,"B"],[4,2,"H"],[7,3,"H"],[8,3,"H"],[9,2,"H"],[7,2,"H"],[10,2,"H"],[5,4,"H"]],[[11,1,"B"],[7,0,"b"],[8,0,"b"],[5,0,"b"],[6,0,"b"],[10,6,"B"],[8,6,"B"],[6,6,"B"],[6,5,"b"],[4,5,"b"],[10,2,"b"],[7,2,"H"],[9,2,"H"],[7,1,"H"],[9,1,"H"],[10,1,"H"],[9,3,"H"],[7,3,"H"]],[[6,1,"b"],[9,1,"b"],[7,1,"b"],[8,1,"b"],[9,6,"b"],[11,6,"B"],[5,6,"b"],[10,2,"b"],[4,7,"B"],[8,7,"B"],[7,7,"B"],[4,6,"b"],[10,3,"H"],[6,3,"H"],[8,3,"H"],[8,2,"H"],[9,2,"H"],[8,4,"H"]],[[6,0,"b"],[9,0,"b"],[7,0,"b"],[8,0,"b"],[5,6,"B"],[8,6,"B"],[5,5,"b"],[10,1,"b"],[7,6,"B"],[9,5,"b"],[6,6,"B"],[8,1,"H"],[10,2,"H"],[8,2,"H"],[9,1,"H"],[10,3,"H"],[8,3,"H"],[7,3,"H"]],[[11,2,"B"],[8,1,"b"],[7,1,"b"],[6,1,"b"],[10,7,"B"],[5,7,"B"],[8,7,"B"],[9,5,"b"],[5,6,"b"],[6,2,"h"],[6,5,"b"],[9,2,"b"],[7,2,"H"],[8,3,"H"],[9,3,"H"],[6,3,"H"],[8,2,"H"],[10,2,"H"],[10,3,"H"]],[[11,2,"B"],[8,1,"b"],[7,1,"b"],[6,1,"b"],[10,7,"B"],[5,7,"B"],[9,5,"b"],[8,7,"B"],[5,6,"b"],[6,2,"h"],[9,2,"b"],[7,2,"H"],[8,3,"H"],[9,3,"H"],[6,3,"H"],[8,2,"H"],[10,2,"H"],[10,3,"H"],[8,4,"H"]],[],[[6,7,"B"],[10,7,"B"],[5,6,"b"],[4,2,"b"],[4,3,"b"],[4,4,"b"],[4,5,"b"],[9,7,"B"],[11,6,"B"],[10,6,"b"],[9,6,"b"],[10,3,"H"],[5,4,"H"],[6,4,"H"],[7,4,"H"],[8,4,"H"]],[[4,2,"b"],[5,2,"h"],[7,2,"b"],[8,2,"b"],[9,2,"b"],[10,2,"b"],[11,2,"B"],[9,6,"b"],[10,7,"B"],[6,6,"b"],[6,7,"B"],[4,3,"H"],[4,4,"H"],[4,5,"H"],[5,5,"H"],[6,5,"H"],[11,5,"h"]],[[11,2,"B"],[8,1,"b"],[7,1,"b"],[6,1,"b"],[5,7,"B"],[9,5,"b"],[5,6,"b"],[6,2,"h"],[6,5,"b"],[9,2,"b"],[7,7,"B"],[7,2,"H"],[8,3,"H"],[9,3,"H"],[6,3,"H"],[8,2,"H"],[10,2,"H"]],[[11,2,"B"],[8,1,"b"],[7,1,"b"],[6,1,"b"],[5,7,"B"],[9,5,"b"],[5,6,"b"],[6,2,"h"],[6,5,"b"],[9,2,"b"],[7,7,"B"],[7,2,"H"],[8,3,"H"],[9,3,"H"],[6,3,"H"],[8,2,"H"],[10,2,"H"]]],"pal":{}},
  "hero_sprite": {"frames":[[[7,1,"b"],[4,2,"b"],[7,13,"B"],[6,1,"b"],[10,1,"b"],[8,11,"b"],[7,6,"b"],[8,7,"b"],[9,7,"b"],[6,7,"b"],[8,14,"b"],[6,2,"h"],[7,7,"b"],[5,6,"b"],[8,6,"b"],[5,7,"B"],[10,2,"H"],[7,2,"H"],[9,4,"H"],[8,2,"H"],[9,5,"H"],[9,2,"H"],[11,2,"h"],[4,6,"h"]],[[7,8,"b"],[7,0,"b"],[4,1,"b"],[8,14,"B"],[7,11,"b"],[6,0,"b"],[10,0,"b"],[8,6,"b"],[6,1,"h"],[9,5,"b"],[7,5,"b"],[7,6,"b"],[7,14,"B"],[10,3,"b"],[5,6,"B"],[8,9,"b"],[4,3,"H"],[8,11,"h"],[9,4,"H"],[9,1,"H"],[11,1,"h"],[8,10,"H"],[7,9,"H"],[4,2,"H"],[8,0,"H"]],[[7,1,"b"],[4,2,"b"],[7,13,"B"],[6,1,"b"],[10,1,"b"],[8,11,"b"],[7,6,"b"],[8,7,"b"],[9,7,"b"],[6,7,"b"],[8,14,"b"],[6,2,"h"],[7,7,"b"],[5,6,"b"],[8,6,"b"],[5,7,"B"],[10,2,"H"],[7,2,"H"],[9,4,"H"],[8,2,"H"],[9,5,"H"],[9,2,"H"],[11,2,"h"],[4,6,"h"]],[[7,8,"b"],[7,0,"b"],[4,1,"b"],[8,14,"B"],[7,11,"b"],[6,0,"b"],[10,0,"b"],[8,6,"b"],[6,1,"h"],[9,5,"b"],[7,5,"b"],[7,6,"b"],[7,14,"B"],[10,3,"b"],[5,6,"B"],[8,9,"b"],[4,3,"H"],[8,11,"h"],[9,4,"H"],[9,1,"H"],[11,1,"h"],[8,10,"H"],[7,9,"H"],[4,2,"H"],[8,0,"H"]],[[4,2,"b"],[8,13,"B"],[6,1,"b"],[9,11,"b"],[5,1,"b"],[9,9,"B"],[9,10,"b"],[9,13,"b"],[7,7,"b"],[9,7,"b"],[8,9,"b"],[6,7,"b"],[8,6,"b"],[8,11,"B"],[10,5,"B"],[6,5,"b"],[10,2,"H"],[8,5,"H"],[7,2,"H"],[8,4,"H"],[6,3,"H"],[8,2,"H"],[9,12,"h"]],[[6,0,"b"],[5,0,"b"],[9,11,"B"],[5,6,"B"],[8,7,"b"],[9,6,"b"],[6,6,"b"],[4,5,"B"],[10,4,"B"],[6,4,"b"],[8,14,"B"],[8,5,"b"],[6,5,"b"],[9,8,"B"],[9,4,"b"],[8,2,"H"],[6,2,"H"],[8,1,"H"],[10,1,"H"],[8,11,"H"],[9,9,"H"],[9,12,"H"],[9,0,"H"],[4,1,"H"]],[[8,13,"B"],[7,1,"b"],[9,11,"b"],[8,11,"B"],[7,6,"b"],[8,7,"b"],[9,7,"b"],[7,7,"b"],[6,7,"b"],[5,6,"b"],[8,6,"b"],[9,10,"b"],[9,9,"B"],[5,7,"B"],[9,2,"b"],[8,2,"H"],[9,4,"H"],[9,12,"h"],[7,2,"H"],[9,5,"H"],[6,3,"H"],[4,5,"H"],[4,4,"H"]],[[8,11,"b"],[7,0,"b"],[9,13,"b"],[4,5,"B"],[8,6,"b"],[9,5,"b"],[7,5,"b"],[9,1,"b"],[7,6,"b"],[10,3,"b"],[5,6,"B"],[8,9,"b"],[8,5,"b"],[10,4,"B"],[11,3,"B"],[9,10,"b"],[7,1,"H"],[9,4,"H"],[9,11,"h"],[8,10,"h"],[4,4,"H"],[4,3,"H"],[4,2,"H"],[10,0,"H"]],[[7,1,"b"],[4,2,"b"],[7,13,"B"],[6,1,"b"],[10,1,"b"],[8,11,"b"],[7,6,"b"],[8,7,"b"],[9,7,"b"],[6,7,"b"],[8,14,"b"],[6,2,"h"],[7,7,"b"],[5,6,"b"],[8,6,"b"],[5,7,"B"],[10,2,"H"],[7,2,"H"],[9,4,"H"],[8,2,"H"],[9,5,"H"],[9,2,"H"],[11,2,"h"],[4,6,"h"]],[[9,13,"b"],[7,1,"b"],[4,2,"b"],[6,1,"b"],[10,1,"b"],[7,6,"b"],[8,10,"b"],[8,7,"b"],[9,7,"b"],[6,7,"b"],[8,14,"B"],[6,2,"h"],[7,7,"b"],[5,6,"b"],[8,6,"b"],[9,9,"B"],[10,2,"H"],[7,2,"H"],[9,4,"H"],[8,2,"H"],[8,5,"H"],[9,12,"h"],[11,2,"h"],[4,6,"h"]],[],[[5,2,"h"],[6,7,"b"],[5,7,"B"],[8,11,"b"],[7,13,"B"],[7,7,"b"],[8,14,"b"],[11,5,"B"],[8,7,"b"],[10,6,"B"],[8,8,"b"],[6,6,"b"],[5,6,"b"],[9,3,"H"],[8,4,"H"],[6,5,"H"],[8,3,"H"],[8,5,"H"],[10,4,"H"]],[[5,1,"b"],[4,6,"B"],[7,8,"b"],[5,6,"b"],[8,8,"b"],[6,7,"b"],[8,7,"b"],[5,7,"B"],[9,6,"b"],[8,14,"b"],[8,10,"b"],[5,5,"b"],[7,9,"b"],[7,10,"H"],[7,12,"H"],[7,13,"h"],[5,4,"H"],[11,2,"h"]],[[7,1,"b"],[4,2,"b"],[7,13,"B"],[6,1,"b"],[10,1,"b"],[8,11,"b"],[7,6,"b"],[8,7,"b"],[6,7,"b"],[8,14,"b"],[6,2,"h"],[7,7,"b"],[5,6,"b"],[8,6,"b"],[5,7,"B"],[6,4,"b"],[7,2,"H"],[9,4,"H"],[8,2,"H"],[9,5,"H"],[9,2,"H"],[11,2,"h"],[6,3,"H"]],[[7,1,"b"],[4,2,"b"],[7,13,"B"],[6,1,"b"],[10,1,"b"],[8,11,"b"],[7,6,"b"],[8,7,"b"],[6,7,"b"],[8,14,"b"],[6,2,"h"],[7,7,"b"],[5,6,"b"],[8,6,"b"],[5,7,"B"],[6,4,"b"],[7,2,"H"],[9,4,"H"],[8,2,"H"],[9,5,"H"],[9,2,"H"],[11,2,"h"],[6,3,"H"]]],"pal":{}},
  "hero_newt": {"frames":[[[9,5,"b"],[14,6,"B"],[8,5,"b"],[2,4,"b"],[7,4,"b"],[7,6,"b"],[8,6,"b"],[9,6,"B"],[9,4,"b"],[8,4,"b"],[4,4,"b"],[6,6,"b"],[3,6,"H"],[5,7,"h"],[6,7,"H"],[9,7,"h"]],[[4,5,"B"],[9,4,"b"],[8,4,"b"],[12,5,"B"],[11,5,"b"],[14,5,"B"],[5,5,"b"],[4,3,"b"],[10,3,"b"],[6,3,"h"],[12,3,"B"],[3,5,"b"],[3,4,"H"],[7,5,"H"],[8,3,"H"],[4,4,"H"],[5,4,"H"]],[[9,5,"b"],[14,6,"B"],[8,5,"b"],[2,4,"b"],[7,4,"b"],[7,6,"b"],[8,6,"b"],[9,6,"B"],[9,4,"b"],[8,4,"b"],[4,4,"b"],[6,6,"b"],[3,6,"H"],[5,7,"h"],[6,7,"H"],[9,7,"h"]],[[4,5,"B"],[9,4,"b"],[8,4,"b"],[12,5,"B"],[11,5,"b"],[14,5,"B"],[5,5,"b"],[4,3,"b"],[10,3,"b"],[6,3,"h"],[12,3,"B"],[3,5,"b"],[3,4,"H"],[7,5,"H"],[8,3,"H"],[4,4,"H"],[5,4,"H"]],[[14,6,"B"],[8,5,"b"],[7,5,"b"],[8,6,"b"],[7,4,"b"],[8,4,"b"],[7,6,"b"],[9,6,"B"],[9,4,"b"],[6,6,"b"],[6,4,"h"],[12,4,"B"],[11,7,"h"],[9,5,"H"],[6,5,"H"],[3,5,"H"],[12,5,"H"]],[[8,4,"b"],[7,4,"b"],[3,3,"b"],[11,5,"b"],[4,5,"B"],[1,4,"b"],[5,5,"b"],[14,5,"B"],[10,5,"b"],[10,3,"b"],[12,3,"B"],[5,3,"h"],[7,5,"H"],[3,4,"H"],[8,5,"H"],[9,5,"h"],[7,3,"H"]],[[8,5,"b"],[9,5,"b"],[8,6,"b"],[9,6,"B"],[7,6,"b"],[8,4,"b"],[9,4,"b"],[10,6,"b"],[6,6,"b"],[7,4,"b"],[4,4,"b"],[10,7,"H"],[9,7,"h"]],[[8,4,"b"],[9,4,"b"],[5,5,"b"],[2,3,"b"],[11,5,"b"],[12,5,"B"],[12,3,"B"],[6,3,"h"],[4,3,"b"],[3,5,"b"],[11,3,"b"],[6,4,"H"],[9,5,"h"],[8,3,"H"],[4,4,"H"],[5,4,"H"]],[[9,5,"b"],[14,6,"B"],[8,5,"b"],[2,4,"b"],[7,4,"b"],[7,6,"b"],[8,6,"b"],[9,6,"B"],[9,4,"b"],[8,4,"b"],[4,4,"b"],[6,6,"b"],[3,6,"H"],[5,7,"h"],[6,7,"H"],[9,7,"h"]],[[14,6,"B"],[2,4,"b"],[7,4,"b"],[7,6,"b"],[8,6,"b"],[9,6,"B"],[9,4,"b"],[8,4,"b"],[4,4,"b"],[6,6,"b"],[12,4,"B"],[6,4,"h"],[5,7,"h"],[6,7,"H"],[10,5,"H"],[6,5,"H"],[9,5,"H"]],[],[[11,5,"b"],[10,6,"b"],[4,6,"B"],[5,5,"b"],[10,4,"b"],[1,5,"b"],[11,6,"b"],[11,7,"B"],[9,4,"H"],[5,6,"H"],[8,4,"H"]],[[7,6,"b"],[8,6,"b"],[6,6,"b"],[2,4,"b"],[5,4,"h"],[7,4,"b"],[8,4,"b"],[9,4,"b"],[10,4,"b"],[13,5,"B"],[1,6,"B"],[11,7,"B"]],[[9,5,"b"],[14,6,"B"],[8,5,"b"],[2,4,"b"],[7,4,"b"],[7,6,"b"],[8,6,"b"],[9,6,"B"],[9,4,"b"],[8,4,"b"],[3,6,"H"],[5,7,"h"],[6,7,"H"]],[[9,5,"b"],[14,6,"B"],[8,5,"b"],[2,4,"b"],[7,4,"b"],[7,6,"b"],[8,6,"b"],[9,6,"B"],[9,4,"b"],[8,4,"b"],[3,6,"H"],[5,7,"h"],[6,7,"H"]]],"pal":{}},
  "hero_puppy": {"frames":[[[5,7,"b"],[11,7,"B"],[8,7,"b"],[6,5,"b"],[14,5,"b"],[9,5,"b"],[1,7,"h"],[2,5,"b"],[10,7,"B"],[8,5,"b"],[12,6,"B"],[7,5,"b"],[13,5,"H"],[4,6,"H"],[10,5,"H"],[5,5,"H"],[4,5,"H"]],[[1,7,"b"],[1,5,"b"],[14,5,"b"],[14,7,"b"],[6,4,"b"],[14,4,"b"],[9,4,"b"],[2,4,"b"],[8,4,"b"],[3,5,"B"],[7,4,"b"],[1,6,"h"],[10,6,"h"],[5,6,"H"],[6,5,"H"],[9,5,"H"],[11,4,"h"]],[[5,7,"b"],[11,7,"B"],[8,7,"b"],[6,5,"b"],[14,5,"b"],[9,5,"b"],[1,7,"h"],[2,5,"b"],[10,7,"B"],[8,5,"b"],[12,6,"B"],[7,5,"b"],[13,5,"H"],[4,6,"H"],[10,5,"H"],[5,5,"H"],[4,5,"H"]],[[1,7,"b"],[1,5,"b"],[14,5,"b"],[14,7,"b"],[6,4,"b"],[14,4,"b"],[9,4,"b"],[2,4,"b"],[8,4,"b"],[3,5,"B"],[7,4,"b"],[1,6,"h"],[10,6,"h"],[5,6,"H"],[6,5,"H"],[9,5,"H"],[11,4,"h"]],[[14,5,"b"],[4,7,"B"],[1,7,"h"],[8,5,"b"],[7,5,"b"],[3,6,"B"],[7,7,"b"],[12,6,"B"],[1,6,"b"],[5,5,"b"],[13,5,"H"],[2,5,"H"],[10,5,"H"],[4,5,"H"],[5,6,"H"],[9,6,"H"],[4,6,"H"]],[[1,7,"b"],[1,5,"b"],[14,5,"b"],[14,7,"b"],[14,4,"b"],[8,4,"b"],[1,4,"b"],[7,4,"b"],[5,4,"b"],[1,6,"h"],[11,6,"B"],[6,4,"b"],[9,4,"b"],[10,6,"h"],[11,5,"h"],[9,6,"H"],[6,5,"H"],[5,5,"H"]],[[8,5,"b"],[4,5,"b"],[5,7,"b"],[14,5,"b"],[1,7,"h"],[2,5,"b"],[9,5,"b"],[7,5,"b"],[1,6,"b"],[6,5,"b"],[11,7,"B"],[6,7,"b"],[7,6,"H"],[12,6,"h"],[4,6,"H"],[4,4,"H"],[11,5,"h"]],[[1,7,"b"],[8,4,"b"],[1,5,"b"],[14,5,"b"],[14,7,"b"],[4,4,"b"],[14,4,"b"],[2,4,"b"],[9,4,"b"],[3,5,"B"],[7,4,"b"],[6,4,"b"],[4,5,"H"],[12,5,"h"],[6,6,"H"],[10,6,"h"]],[[5,7,"b"],[11,7,"B"],[8,7,"b"],[6,5,"b"],[14,5,"b"],[9,5,"b"],[1,7,"h"],[2,5,"b"],[10,7,"B"],[8,5,"b"],[12,6,"B"],[7,5,"b"],[13,5,"H"],[4,6,"H"],[10,5,"H"],[5,5,"H"],[4,5,"H"]],[[5,7,"b"],[11,7,"B"],[8,7,"b"],[8,5,"b"],[14,5,"b"],[7,5,"b"],[1,7,"h"],[10,7,"B"],[12,6,"B"],[1,6,"b"],[14,7,"b"],[4,6,"H"],[7,7,"H"],[4,5,"H"],[6,6,"H"],[5,5,"H"],[5,6,"H"]],[],[[4,4,"b"],[9,4,"b"],[8,4,"b"],[1,7,"h"],[1,5,"b"],[11,4,"B"],[0,8,"B"],[1,6,"b"],[6,6,"b"],[10,5,"b"],[7,7,"b"],[9,7,"H"],[7,4,"H"],[4,7,"h"],[4,5,"H"],[12,6,"h"]],[[6,6,"b"],[1,6,"b"],[5,6,"b"],[9,7,"b"],[2,5,"b"],[10,6,"B"],[9,6,"b"],[1,8,"b"],[11,6,"B"],[12,6,"B"],[9,5,"H"],[7,6,"H"],[8,7,"H"]],[[5,7,"b"],[8,7,"b"],[6,5,"b"],[14,5,"b"],[9,5,"b"],[1,7,"h"],[2,5,"b"],[8,5,"b"],[7,5,"b"],[1,6,"b"],[14,7,"b"],[9,6,"H"],[9,7,"H"],[13,6,"H"]],[[5,7,"b"],[8,7,"b"],[6,5,"b"],[14,5,"b"],[9,5,"b"],[1,7,"h"],[2,5,"b"],[8,5,"b"],[7,5,"b"],[1,6,"b"],[14,7,"b"],[9,6,"H"],[9,7,"H"],[13,6,"H"]]],"pal":{}},
  "saw": {"frames":[[[6,1,""],[7,1,""],[10,1,""],[11,2,""],[3,3,""],[6,3,""],[7,3,""],[9,3,""],[10,3,""],[11,3,""],[2,4,""],[5,4,""],[9,4,""],[11,4,""],[12,4,""],[14,4,""],[3,5,""],[7,5,""],[8,5,""],[9,5,""],[10,5,""],[13,5,""],[14,5,""],[4,6,""],[6,6,""],[10,6,""],[11,6,""],[13,6,""],[1,7,""],[3,7,""],[5,7,""],[11,7,""],[12,7,""],[13,7,""],[0,8,""],[2,8,""],[3,8,""],[5,8,""],[11,8,""],[14,8,""],[16,8,""],[3,9,""],[5,9,""],[11,9,""],[13,9,""],[15,9,""],[3,10,""],[4,10,""],[5,10,""],[6,10,""],[10,10,""],[13,10,""],[2,11,""],[3,11,""],[4,11,""],[6,11,""],[7,11,""],[8,11,""],[9,11,""],[10,11,""],[13,11,""],[2,12,""],[4,12,""],[5,12,""],[8,12,""],[11,12,""],[12,12,""],[14,12,""],[5,13,""],[6,13,""],[7,13,""],[8,13,""],[9,13,""],[10,13,""],[13,13,""],[5,14,""],[6,15,""],[9,15,""],[10,15,""]],[[7,0,""],[8,1,""],[11,1,""],[4,2,""],[8,2,""],[3,3,""],[5,3,""],[7,3,""],[8,3,""],[9,3,""],[10,3,""],[11,3,""],[12,3,""],[6,4,""],[10,4,""],[11,4,""],[12,4,""],[3,5,""],[4,5,""],[7,5,""],[8,5,""],[9,5,""],[10,5,""],[12,5,""],[13,5,""],[15,5,""],[2,6,""],[3,6,""],[6,6,""],[10,6,""],[11,6,""],[13,6,""],[15,6,""],[0,7,""],[3,7,""],[5,7,""],[11,7,""],[13,7,""],[2,8,""],[5,8,""],[7,8,""],[11,8,""],[12,8,""],[14,8,""],[3,9,""],[4,9,""],[5,9,""],[11,9,""],[13,9,""],[16,9,""],[1,10,""],[3,10,""],[5,10,""],[6,10,""],[10,10,""],[11,10,""],[13,10,""],[14,10,""],[1,11,""],[3,11,""],[4,11,""],[6,11,""],[7,11,""],[8,11,""],[9,11,""],[13,11,""],[4,12,""],[7,12,""],[12,12,""],[4,13,""],[5,13,""],[6,13,""],[7,13,""],[9,13,""],[10,13,""],[11,13,""],[13,13,""],[8,14,""],[12,14,""],[5,15,""],[8,15,""],[9,16,""]],[[8,0,""],[9,1,""],[4,2,""],[5,2,""],[8,2,""],[12,2,""],[5,3,""],[8,3,""],[9,3,""],[10,3,""],[11,3,""],[13,3,""],[5,4,""],[7,4,""],[10,4,""],[11,4,""],[12,4,""],[2,5,""],[3,5,""],[4,5,""],[7,5,""],[8,5,""],[9,5,""],[11,5,""],[12,5,""],[1,6,""],[3,6,""],[6,6,""],[10,6,""],[11,6,""],[13,6,""],[15,6,""],[5,7,""],[8,7,""],[11,7,""],[13,7,""],[15,7,""],[4,8,""],[5,8,""],[11,8,""],[13,8,""],[1,9,""],[3,9,""],[5,9,""],[11,9,""],[12,9,""],[13,9,""],[1,10,""],[3,10,""],[6,10,""],[10,10,""],[11,10,""],[13,10,""],[15,10,""],[4,11,""],[5,11,""],[6,11,""],[7,11,""],[8,11,""],[9,11,""],[10,11,""],[13,11,""],[14,11,""],[4,12,""],[6,12,""],[12,12,""],[3,13,""],[5,13,""],[6,13,""],[7,13,""],[9,13,""],[10,13,""],[11,13,""],[4,14,""],[8,14,""],[11,14,""],[12,14,""],[7,15,""],[8,16,""]],[[9,0,""],[5,1,""],[6,1,""],[8,2,""],[10,2,""],[5,3,""],[6,3,""],[9,3,""],[10,3,""],[11,3,""],[13,3,""],[3,4,""],[5,4,""],[8,4,""],[11,4,""],[12,4,""],[14,4,""],[1,5,""],[3,5,""],[4,5,""],[7,5,""],[8,5,""],[9,5,""],[11,5,""],[13,5,""],[6,6,""],[10,6,""],[11,6,""],[12,6,""],[13,6,""],[4,7,""],[5,7,""],[11,7,""],[13,7,""],[16,7,""],[1,8,""],[2,8,""],[3,8,""],[5,8,""],[11,8,""],[14,8,""],[15,8,""],[0,9,""],[3,9,""],[5,9,""],[11,9,""],[13,9,""],[3,10,""],[4,10,""],[6,10,""],[10,10,""],[11,10,""],[13,10,""],[3,11,""],[4,11,""],[5,11,""],[6,11,""],[7,11,""],[8,11,""],[9,11,""],[10,11,""],[13,11,""],[15,11,""],[2,12,""],[4,12,""],[5,12,""],[9,12,""],[12,12,""],[13,12,""],[3,13,""],[5,13,""],[6,13,""],[7,13,""],[9,13,""],[10,13,""],[11,13,""],[6,14,""],[8,14,""],[10,15,""],[11,15,""],[7,16,""]]],"pal":{"":"#E0E4EA","":"#C4C8D0","":"#DFE3E9","":"#C2C6CE","":"#949CAA"}},
  "drum": {"frames":[[[3,2,""],[8,2,""],[9,2,""],[2,5,""]],[[3,2,""],[8,2,""],[9,2,""],[2,5,""]]],"pal":{"":"#F6BDAF","":"#C4C8D0","":"#5C6477"}},
  "drumRoll": {"frames":[[[0,1,""],[12,1,""],[0,2,""],[12,2,""],[0,3,""],[12,3,""],[0,4,""],[12,4,""],[0,5,""],[12,5,""],[0,6,""],[12,6,""],[0,7,""],[12,7,""]],[[0,1,""],[12,1,""],[0,2,""],[12,2,""],[0,3,""],[12,3,""],[0,4,""],[12,4,""],[0,5,""],[12,5,""],[0,6,""],[12,6,""],[0,7,""],[12,7,""]],[[0,1,""],[12,1,""],[0,2,""],[12,2,""],[0,3,""],[12,3,""],[0,4,""],[12,4,""],[0,5,""],[12,5,""],[0,6,""],[12,6,""],[0,7,""],[12,7,""]],[[0,1,""],[12,1,""],[0,2,""],[12,2,""],[0,3,""],[12,3,""],[0,4,""],[12,4,""],[0,5,""],[12,5,""],[0,6,""],[12,6,""],[0,7,""],[12,7,""]]],"pal":{"":"#C4C8D0","":"#5C6477"}},
  "boulder": {"frames":[[[17,2,""],[11,3,""],[17,3,""],[18,3,""],[5,4,""],[11,4,""],[14,4,""],[15,4,""],[16,4,""],[17,4,""],[18,4,""],[4,5,""],[10,5,""],[13,5,""],[14,5,""],[15,5,""],[16,5,""],[17,5,""],[1,6,""],[2,6,""],[10,6,""],[13,6,""],[15,6,""],[16,6,""],[1,7,""],[5,7,""],[6,7,""],[7,7,""],[8,7,""],[9,7,""],[12,7,""],[13,7,""],[14,7,""],[15,7,""],[16,7,""],[4,8,""],[6,8,""],[7,8,""],[8,8,""],[13,8,""],[14,8,""],[15,8,""],[1,9,""],[4,9,""],[7,9,""],[8,9,""],[9,9,""],[10,9,""],[13,9,""],[6,10,""],[7,10,""],[8,10,""],[5,11,""],[6,11,""],[14,11,""],[5,12,""],[14,12,""],[4,13,""],[5,13,""],[13,13,""]]],"pal":{"":"#8E848A","":"#B1A6A0","":"#857A81","":"#645B66"}},
  "landmine": {"frames":[[[3,1,""],[4,1,""],[5,1,""],[6,1,""],[7,1,""],[5,2,""],[7,2,""],[9,3,""]],[[3,1,""],[4,1,""],[5,1,""],[6,1,""],[7,1,""],[5,2,""],[7,2,""],[9,3,""]]],"pal":{"":"#8E94A0","":"#858B96","":"#606671"}},
  "riotShield": {"frames":[[[1,1,""],[2,2,""],[5,2,""],[2,3,""],[5,3,""],[4,4,""]]],"pal":{"":"#E0E4EA","":"#949CAA","":"#5C6477"}},
  "puff": {"frames":[[[9,8,""],[11,8,""],[12,9,""],[12,10,""],[14,10,""],[9,11,""],[10,11,""],[11,11,""],[12,11,""],[13,11,""],[14,11,""],[5,12,""],[6,12,""],[7,12,""],[8,12,""],[14,12,""],[6,13,""],[7,13,""],[8,13,""],[9,13,""],[10,13,""],[11,13,""],[12,13,""],[13,13,""]],[[12,5,""],[6,6,""],[12,6,""],[5,7,""],[15,7,""],[15,8,""],[16,8,""],[15,9,""],[16,9,""],[15,10,""],[15,11,""],[16,11,""],[3,12,""],[4,12,""],[14,12,""],[15,12,""],[16,12,""],[4,13,""],[5,13,""],[13,13,""],[16,13,""],[6,14,""],[7,14,""],[8,14,""],[9,14,""],[10,14,""],[11,14,""],[12,14,""],[14,14,""],[15,14,""],[5,15,""],[6,15,""],[7,15,""],[8,15,""],[13,15,""],[9,16,""],[10,16,""],[11,16,""],[12,16,""]],[[6,4,""],[8,4,""],[12,4,""],[9,5,""],[11,5,""],[13,5,""],[6,6,""],[8,6,""],[12,6,""],[14,6,""],[7,7,""],[13,7,""],[2,8,""],[4,8,""],[8,8,""],[10,8,""],[16,8,""],[3,9,""],[5,9,""],[7,9,""],[11,9,""],[15,9,""],[17,9,""],[4,10,""],[8,10,""],[12,10,""],[16,10,""],[7,11,""],[9,11,""],[11,11,""],[4,12,""],[8,12,""],[10,12,""],[14,12,""],[3,13,""],[5,13,""],[13,13,""],[15,13,""],[4,14,""],[6,14,""],[8,14,""],[10,14,""],[14,14,""],[16,14,""],[5,15,""],[11,15,""],[13,15,""],[15,15,""],[8,16,""],[10,16,""],[9,17,""]],[[6,4,""],[9,7,""],[15,7,""],[8,8,""],[10,8,""],[12,8,""],[14,8,""],[16,8,""],[9,9,""],[11,9,""],[15,9,""],[4,10,""],[6,10,""],[8,10,""],[10,10,""],[14,10,""],[16,12,""],[15,13,""],[6,14,""],[12,14,""],[16,14,""],[5,15,""],[6,16,""],[12,16,""]]],"pal":{"":"#EAE4E2","":"#EAE3E1","":"#C8BECE","":"#C7BCCD"}},
  "boomfx": {"frames":[[[5,2,""],[6,2,""],[7,2,""],[8,2,""],[9,2,""],[10,2,""],[3,3,""],[4,3,""],[5,3,""],[10,3,""],[11,3,""],[12,3,""],[2,4,""],[3,4,""],[12,4,""],[13,4,""],[2,5,""],[13,5,""],[1,6,""],[2,6,""],[13,6,""],[14,6,""],[1,7,""],[2,7,""],[13,7,""],[14,7,""],[1,8,""],[2,8,""],[13,8,""],[14,8,""],[1,9,""],[3,9,""],[12,9,""],[14,9,""],[2,10,""],[4,10,""],[5,10,""],[10,10,""],[11,10,""],[13,10,""],[2,11,""],[6,11,""],[7,11,""],[8,11,""],[9,11,""],[13,11,""],[3,12,""],[4,12,""],[11,12,""],[12,12,""],[5,13,""],[6,13,""],[7,13,""],[8,13,""],[9,13,""],[10,13,""]],[[7,2,""],[8,2,""],[9,2,""],[10,2,""],[11,2,""],[12,2,""],[5,3,""],[6,3,""],[7,3,""],[8,3,""],[9,3,""],[10,3,""],[11,3,""],[12,3,""],[13,3,""],[14,3,""],[3,4,""],[4,4,""],[5,4,""],[6,4,""],[13,4,""],[14,4,""],[15,4,""],[16,4,""],[3,5,""],[4,5,""],[8,5,""],[9,5,""],[10,5,""],[11,5,""],[15,5,""],[16,5,""],[2,6,""],[3,6,""],[4,6,""],[7,6,""],[12,6,""],[15,6,""],[16,6,""],[17,6,""],[1,7,""],[2,7,""],[3,7,""],[6,7,""],[13,7,""],[16,7,""],[17,7,""],[18,7,""],[1,8,""],[2,8,""],[3,8,""],[5,8,""],[14,8,""],[16,8,""],[17,8,""],[18,8,""],[1,9,""],[2,9,""],[3,9,""],[5,9,""],[14,9,""],[16,9,""],[17,9,""],[18,9,""],[1,10,""],[2,10,""],[3,10,""],[6,10,""],[13,10,""],[16,10,""],[17,10,""],[18,10,""],[1,11,""],[3,11,""],[4,11,""],[6,11,""],[13,11,""],[15,11,""],[16,11,""],[18,11,""],[1,12,""],[3,12,""],[4,12,""],[7,12,""],[12,12,""],[15,12,""],[16,12,""],[18,12,""],[2,13,""],[4,13,""],[5,13,""],[6,13,""],[8,13,""],[9,13,""],[10,13,""],[11,13,""],[13,13,""],[14,13,""],[15,13,""],[17,13,""],[3,14,""],[5,14,""],[6,14,""],[7,14,""],[8,14,""],[9,14,""],[10,14,""],[11,14,""],[12,14,""],[13,14,""],[14,14,""],[16,14,""],[3,15,""],[4,15,""],[7,15,""],[8,15,""],[9,15,""],[10,15,""],[11,15,""],[12,15,""],[15,15,""],[16,15,""],[5,16,""],[6,16,""],[13,16,""],[14,16,""],[7,17,""],[8,17,""],[9,17,""],[10,17,""],[11,17,""],[12,17,""]]],"pal":{"":"#FFB54D","":"#F7B04A","":"#F7AE45","":"#F77A49","":"#FF7E4B","":"#F77643"}},
  "rocketShot": {"frames":[[[1,0,""],[0,1,""],[1,1,""],[2,1,""],[1,2,""],[1,3,""],[1,4,""]],[[1,0,""],[0,1,""],[1,1,""],[2,1,""],[1,2,""],[1,3,""],[1,4,""]]],"pal":{"":"#42542B","":"#F7A34D"}},
  "bottle": {"frames":[[[1,2,""],[1,3,""],[0,4,""],[1,4,""],[2,4,""],[0,5,""],[1,5,""],[2,5,""]],[[0,1,""],[1,1,""],[2,1,""],[3,1,""],[0,2,""],[1,2,""],[2,2,""],[0,3,""],[1,3,""],[2,3,""]]],"pal":{"":"#EBE0C4","":"#43895C","":"#8ED49E","":"#3D8657","":"#458E5F"}},
  "flame": {"frames":[[[4,10,"o"],[5,10,"o"]],[[2,7,"o"],[6,9,"o"],[5,9,"o"],[1,9,"n"],[0,8,"n"]],[[6,10,"o"],[5,10,"o"]],[[6,9,"o"],[5,9,"o"],[1,9,"n"],[1,7,"n"],[5,10,"c"]],[[6,10,"o"],[5,10,"o"],[0,9,"n"],[8,8,"n"]],[[6,10,"o"],[5,10,"o"]],[],[]],"pal":{}},
  "captive_sniper": {"frames":[[[2,8,"n"],[3,9,"n"],[3,10,"n"],[4,10,"n"],[5,10,"n"],[6,10,"n"]],[[3,9,"n"],[8,9,"n"],[3,10,"n"],[4,10,"n"],[5,10,"n"],[6,10,"n"],[7,10,"n"]],[[4,8,"n"],[7,8,"n"],[2,10,"n"],[3,10,"n"],[4,10,"n"],[5,10,"n"],[6,10,"n"]]],"pal":{}},
  "captive_rocket": {"frames":[[[2,8,"n"],[4,8,"n"],[6,8,"n"],[7,9,"n"],[3,10,"n"],[7,10,"n"]],[[4,8,"n"],[6,8,"n"],[3,9,"n"],[3,10,"n"],[7,10,"n"]],[[2,8,"n"],[4,8,"n"],[6,8,"n"],[2,10,"n"],[3,10,"n"],[7,10,"n"]]],"pal":{}},
  "captive_flame": {"frames":[[[2,8,"n"],[4,8,"n"],[6,8,"n"],[7,9,"n"],[3,10,"n"],[7,10,"n"]],[[4,8,"n"],[6,8,"n"],[3,9,"n"],[3,10,"n"],[7,10,"n"]],[[2,8,"n"],[4,9,"n"],[7,9,"n"],[2,10,"n"],[3,10,"n"]]],"pal":{}},
  "rocket": {"frames":[[[2,8,"o"],[7,8,"o"]],[[3,8,"O"],[6,7,"O"],[4,7,"O"],[6,9,"o"],[2,8,"o"],[7,8,"o"],[0,8,"n"],[5,10,"c"]],[[3,9,"O"],[7,9,"o"],[4,10,"o"],[3,10,"o"]],[[3,8,"O"],[1,9,"n"],[8,8,"n"]],[[6,8,"O"],[6,9,"O"],[5,9,"O"],[2,9,"o"],[6,10,"o"],[3,10,"o"]],[[5,9,"O"],[7,9,"o"],[6,10,"o"]],[[4,9,"O"]],[[4,8,"O"]]],"pal":{}},
  "captive_medic": {"frames":[[[5,10,"n"],[6,10,"n"],[3,10,"n"],[3,8,"n"],[7,10,"n"]],[[4,10,"n"],[7,10,"n"],[2,10,"n"],[5,10,"n"],[6,10,"n"]],[[5,10,"n"],[6,10,"n"],[3,10,"n"],[5,9,"n"],[6,9,"n"]]],"pal":{}},
  "runner": {"frames":[[[4,8,"U"],[4,10,"U"],[8,8,"U"],[5,9,"U"]],[[6,7,"U"],[6,8,"U"],[6,9,"U"],[4,9,"U"]],[[5,9,"U"],[7,8,"U"]],[[7,8,"U"],[3,7,"U"],[7,7,"U"]],[[3,10,"U"],[4,8,"U"],[5,9,"U"],[7,8,"U"]],[[2,8,"U"],[7,8,"U"],[3,9,"U"]]],"pal":{}},
  "spit": {"frames":[[[10,7,"U"],[2,10,"U"],[8,6,"U"]],[[7,6,"U"],[9,6,"U"],[5,6,"U"]],[[1,8,"U"],[1,9,"U"],[11,8,"U"],[11,7,"U"]],[[8,6,"U"],[0,8,"U"],[10,6,"U"]],[[11,7,"U"],[0,7,"U"],[1,6,"U"]]],"pal":{}},
  "brute": {"frames":[[[21,19,"U"],[20,15,"U"],[7,18,"U"],[20,18,"U"],[7,16,"U"],[7,21,"u"],[7,20,"u"],[6,20,"u"]],[[11,13,"U"],[7,16,"U"],[17,13,"U"],[7,18,"U"],[9,24,"u"],[11,24,"u"],[10,23,"u"]],[[7,15,"U"],[7,17,"U"],[21,19,"U"],[7,16,"U"],[17,13,"U"],[8,14,"U"],[6,20,"u"]],[[20,20,"U"],[10,13,"U"],[17,13,"U"],[20,16,"U"],[7,18,"U"],[6,13,"U"],[20,19,"U"],[5,13,"U"],[9,23,"u"],[9,24,"u"],[8,23,"u"],[7,23,"u"]]],"pal":{}},
  "grunt_snow": {"frames":[[[4,10,"U"],[5,9,"U"]],[[4,9,"U"],[6,9,"U"]],[[4,10,"U"],[3,10,"U"]],[[8,9,"U"]],[[6,10,"U"],[8,10,"U"]],[[4,9,"U"],[5,9,"U"]]],"pal":{}},
  "runner_snow": {"frames":[[[4,10,"U"],[4,8,"U"]],[[8,7,"U"],[7,9,"U"],[6,8,"u"]],[[7,8,"U"],[4,10,"U"],[7,9,"u"]],[[7,9,"U"],[6,7,"U"],[4,9,"U"],[6,8,"u"]],[[3,10,"U"],[6,8,"U"],[6,10,"U"]],[[2,7,"U"],[5,9,"U"]]],"pal":{}},
  "spit_snow": {"frames":[[[10,7,"U"],[2,10,"U"]],[[9,6,"U"],[11,8,"U"]],[[1,8,"U"],[1,9,"U"],[11,8,"U"]],[[8,6,"U"],[0,8,"U"]],[[11,7,"U"],[0,7,"U"]]],"pal":{}},
  "brute_snow": {"frames":[[[7,19,"U"],[20,19,"U"],[19,17,"u"],[20,15,"u"],[8,17,"u"],[20,16,"u"],[8,18,"u"],[19,16,"u"],[7,13,"u"],[19,13,"u"],[20,13,"u"],[8,14,"u"],[8,15,"u"]],[[14,13,"U"],[20,20,"U"],[15,13,"U"],[13,13,"U"],[7,16,"u"],[20,17,"u"],[19,17,"u"],[20,18,"u"],[19,18,"u"],[19,14,"u"]],[[6,14,"U"],[21,14,"U"],[20,19,"U"],[7,16,"u"],[20,16,"u"],[19,16,"u"],[20,17,"u"],[19,17,"u"],[19,13,"u"],[19,14,"u"],[20,14,"u"],[7,15,"u"]],[[14,13,"U"],[13,13,"U"],[15,13,"U"],[20,20,"U"],[20,13,"U"],[9,14,"U"],[19,17,"u"],[19,18,"u"],[8,16,"u"],[7,17,"u"],[19,14,"u"],[8,17,"u"],[8,18,"u"]]],"pal":{}},
  "grunt_city": {"frames":[[[8,9,"U"],[4,10,"U"],[3,8,"U"]],[[4,9,"U"],[7,8,"U"]],[[4,8,"U"],[8,9,"U"],[4,10,"U"]],[[8,9,"U"],[8,7,"U"]],[[8,8,"U"],[3,8,"U"],[7,9,"U"],[7,8,"U"]],[[4,9,"U"],[2,7,"U"],[6,9,"U"]]],"pal":{}},
  "runner_city": {"frames":[[[4,9,"U"],[5,10,"u"]],[[8,7,"U"],[3,8,"U"],[7,8,"U"],[6,9,"u"]],[[7,8,"U"],[5,9,"U"],[5,10,"u"]],[[3,8,"U"],[8,7,"U"]],[[4,9,"U"],[5,9,"U"],[1,6,"U"],[5,8,"u"]],[[2,8,"U"],[2,7,"U"],[7,8,"U"],[4,7,"u"]]],"pal":{}},
  "spit_city": {"frames":[[[10,7,"U"],[2,10,"U"],[8,6,"U"]],[[7,6,"U"],[9,6,"U"],[11,8,"U"]],[[1,8,"U"],[1,9,"U"],[11,8,"U"],[11,7,"U"]],[[8,6,"U"],[0,8,"U"],[10,6,"U"]],[[11,7,"U"],[0,7,"U"],[1,6,"U"]]],"pal":{}},
  "brute_city": {"frames":[[[7,18,"U"],[7,16,"U"],[7,19,"U"],[20,14,"U"],[7,17,"U"],[20,17,"U"],[6,20,"u"]],[[7,18,"U"],[14,13,"U"],[20,20,"U"],[15,13,"U"],[13,13,"U"],[20,16,"U"],[20,15,"U"],[8,15,"U"],[20,14,"U"],[7,17,"U"]],[[7,14,"U"],[6,14,"U"],[20,15,"U"],[6,20,"u"]],[[14,13,"U"],[7,16,"U"],[20,18,"U"],[13,13,"U"],[15,13,"U"],[20,20,"U"],[8,15,"U"],[20,13,"U"],[19,15,"U"],[8,22,"u"]]],"pal":{}},
  "grunt_forest": {"frames":[[[8,9,"U"],[4,10,"U"],[3,8,"U"]],[[4,9,"U"],[4,10,"U"],[7,9,"U"]],[[4,8,"U"],[8,9,"U"],[4,10,"U"]],[[4,10,"U"],[8,10,"U"],[8,9,"U"]],[[8,8,"U"],[3,8,"U"],[7,9,"U"],[6,10,"U"]],[[5,9,"U"],[2,7,"U"],[6,9,"U"],[7,7,"U"]]],"pal":{}},
  "runner_forest": {"frames":[[[4,10,"U"]],[[3,8,"U"]],[[5,9,"U"]],[[3,8,"U"],[4,9,"U"]],[[5,10,"U"],[5,9,"U"]],[[2,8,"U"],[7,8,"U"]]],"pal":{}},
  "spit_forest": {"frames":[[[10,7,"U"],[8,6,"U"]],[[7,6,"U"],[9,6,"U"],[5,6,"U"]],[[1,8,"U"],[1,9,"U"],[11,8,"U"],[11,7,"U"]],[[8,6,"U"],[0,8,"U"],[10,6,"U"]],[[11,7,"U"],[1,6,"U"],[8,6,"U"]]],"pal":{}},
  "brute_forest": {"frames":[[[7,18,"U"],[7,16,"U"],[7,19,"U"],[20,14,"U"],[7,17,"U"],[20,17,"U"],[19,13,"u"],[7,21,"u"],[7,20,"u"],[6,20,"u"]],[[7,18,"U"],[14,13,"U"],[20,20,"U"],[15,13,"U"],[13,13,"U"],[20,16,"U"],[20,15,"U"],[8,15,"U"],[20,14,"U"],[19,14,"u"],[12,24,"u"],[9,23,"u"],[10,23,"u"],[19,13,"u"],[8,13,"u"]],[[7,14,"U"],[20,15,"U"],[19,13,"u"],[18,23,"u"],[7,21,"u"],[17,23,"u"],[6,20,"u"]],[[14,13,"U"],[7,16,"U"],[20,18,"U"],[13,13,"U"],[15,13,"U"],[20,20,"U"],[8,15,"U"],[19,15,"U"],[9,14,"U"],[11,24,"u"],[8,22,"u"],[9,23,"u"],[8,13,"u"],[8,23,"u"],[10,23,"u"],[19,13,"u"]]],"pal":{}},
  "grunt_lava": {"frames":[[[8,9,"U"],[4,10,"U"],[3,8,"U"],[7,10,"U"]],[[4,9,"U"],[7,9,"U"],[6,9,"U"],[7,8,"U"]],[[4,8,"U"],[8,9,"U"],[4,10,"U"],[3,10,"U"]],[[8,9,"U"],[6,9,"U"],[8,7,"U"],[7,9,"U"]],[[8,8,"U"],[3,8,"U"],[7,9,"U"],[6,10,"U"],[7,8,"U"]],[[4,9,"U"],[5,9,"U"],[2,7,"U"],[6,9,"U"]]],"pal":{}},
  "runner_lava": {"frames":[[[4,10,"U"],[4,8,"U"]],[[8,7,"U"],[3,8,"U"],[7,8,"U"],[7,9,"U"]],[],[[7,9,"U"],[6,7,"U"],[3,8,"U"],[4,9,"U"]],[[5,9,"U"],[3,10,"U"],[6,8,"U"]],[[2,8,"U"],[2,7,"U"],[7,8,"U"],[7,7,"U"]]],"pal":{}},
  "spit_lava": {"frames":[[[6,6,"U"],[5,6,"U"],[9,6,"U"]],[[8,6,"U"]],[[10,7,"U"],[10,6,"U"],[8,6,"U"]],[[5,6,"U"],[7,6,"U"]],[[7,6,"U"],[9,6,"U"]]],"pal":{}},
  "brute_lava": {"frames":[[[7,19,"U"],[21,19,"U"],[7,18,"U"],[7,21,"u"],[6,20,"u"],[7,20,"u"]],[[7,18,"U"],[20,16,"U"],[20,20,"U"],[11,13,"U"],[17,13,"U"],[10,13,"U"],[8,15,"U"],[19,15,"U"],[7,16,"U"],[12,24,"u"],[9,23,"u"],[10,23,"u"]],[[21,19,"U"],[20,15,"U"],[7,21,"u"],[7,22,"u"],[6,20,"u"]],[[10,13,"U"],[11,13,"U"],[17,13,"U"],[20,18,"U"],[7,17,"U"],[8,15,"U"],[8,14,"U"],[20,15,"U"],[11,24,"u"],[9,23,"u"],[8,23,"u"],[10,23,"u"]]],"pal":{}},
  "grunt_park": {"frames":[[[8,9,"U"],[3,8,"U"],[7,10,"U"]],[[7,8,"U"],[3,7,"U"],[7,9,"U"]],[[8,9,"U"],[3,10,"U"],[7,9,"U"]],[[6,9,"U"],[7,9,"U"],[8,8,"U"]],[[3,8,"U"],[7,9,"U"],[6,10,"U"],[7,8,"U"]],[[4,9,"U"],[5,9,"U"],[2,7,"U"]]],"pal":{}},
  "runner_park": {"frames":[[[7,10,"U"],[5,8,"U"]],[[3,8,"U"],[7,8,"U"],[7,9,"U"]],[[7,8,"U"],[5,9,"U"]],[[7,9,"U"],[3,8,"U"],[5,9,"U"]],[[5,10,"U"],[5,9,"U"]],[[2,8,"U"],[2,7,"U"]]],"pal":{}},
  "spit_park": {"frames":[[[10,7,"U"],[2,10,"U"]],[],[[1,8,"U"],[1,9,"U"],[11,8,"U"]],[[0,8,"U"],[10,6,"U"]],[[11,7,"U"],[0,7,"U"]]],"pal":{}},
  "brute_park": {"frames":[[[7,19,"U"],[7,14,"U"],[21,19,"U"],[7,18,"U"],[7,21,"u"],[6,20,"u"],[7,20,"u"]],[[7,18,"U"],[20,16,"U"],[20,20,"U"],[11,13,"U"],[17,13,"U"],[10,13,"U"],[8,15,"U"],[19,15,"U"]],[[21,19,"U"],[20,15,"U"],[6,20,"u"]],[[10,13,"U"],[11,13,"U"],[17,13,"U"],[20,18,"U"],[7,17,"U"],[8,15,"U"],[20,15,"U"],[6,13,"U"]]],"pal":{}},
  "pine": {"frames":[[[4,3,"H"],[3,1,"H"],[3,2,"H"],[2,3,"H"],[3,3,"H"],[1,4,"H"],[4,4,"H"],[1,5,"H"],[4,5,"H"],[1,6,"H"],[5,6,"G"]]],"pal":{}},
  "pine2": {"frames":[[[2,1,"H"],[2,2,"H"],[1,3,"H"],[1,4,"H"]]],"pal":{}},
  "ice": {"frames":[[[3,0,"s"],[2,1,"s"],[1,2,"s"]]],"pal":{}},
  "car": {"frames":[[[3,3,"A"],[4,3,"A"],[5,3,"A"],[6,3,"A"],[7,3,"A"],[8,3,"A"],[9,3,"A"],[10,3,"A"],[11,3,"A"],[12,3,"A"],[1,4,"A"],[5,4,"A"],[2,4,"r"],[4,4,"e"],[11,1,"g"]]],"pal":{}},
  "lamp": {"frames":[[[3,11,"h"],[3,18,"h"]]],"pal":{}},
  "rubble": {"frames":[[[1,5,"C"],[11,5,"c"],[2,5,"c"],[3,5,"c"],[5,5,"c"],[6,5,"c"],[10,3,"r"],[2,0,"o"],[9,0,"o"],[9,2,"e"]]],"pal":{}},
  "bin": {"frames":[[[6,1,"b"],[1,2,"b"],[2,2,"b"],[3,2,"b"],[4,2,"b"],[5,2,"b"],[1,3,"b"],[3,3,"b"],[4,3,"b"],[1,4,"b"],[2,1,"c"],[2,3,"c"]]],"pal":{}},
  "shroom": {"frames":[[[1,2,"O"],[0,3,"O"],[0,4,"O"],[4,0,"O"],[5,0,"O"],[6,0,"O"],[7,0,"O"],[2,1,"O"],[3,1,"O"],[8,1,"O"],[3,6,"C"],[5,6,"C"],[6,6,"C"],[7,6,"C"],[8,6,"C"],[4,7,"C"],[5,7,"C"]]],"pal":{}},
  "shroom2": {"frames":[[[9,7,"d"]]],"pal":{}},
  "fern": {"frames":[[[9,6,"d"],[10,7,"d"],[2,6,"d"],[8,6,"d"],[4,7,"d"],[6,7,"d"],[5,1,"G"],[3,2,"G"],[5,2,"G"],[7,2,"G"],[3,3,"G"]]],"pal":{}},
  "log": {"frames":[[[2,1,"B"],[5,1,"B"],[8,1,"B"],[2,2,"B"],[3,2,"B"],[4,2,"B"],[5,2,"B"],[7,2,"B"],[8,2,"B"],[9,2,"B"],[1,3,"B"],[2,3,"B"]]],"pal":{}},
  "stump": {"frames":[[[2,4,"B"],[3,4,"B"],[4,4,"B"],[6,4,"B"],[1,5,"B"],[3,5,"B"],[4,5,"B"]]],"pal":{}},
  "lavarock": {"frames":[[[8,2,"q"],[9,3,"q"],[9,4,"q"],[1,2,"o"],[0,3,"o"],[0,4,"o"],[0,5,"o"],[3,0,"o"],[4,0,"o"],[6,0,"o"],[3,1,"P"],[4,1,"P"],[6,1,"y"],[5,2,"y"]]],"pal":{}},
  "vent": {"frames":[[[2,4,"o"],[4,4,"o"],[6,4,"o"],[6,5,"o"],[1,6,"o"],[2,6,"o"],[6,6,"o"],[3,4,"P"],[3,1,"S"],[4,1,"S"]]],"pal":{}},
  "spike": {"frames":[[[6,8,"r"],[6,9,"r"],[3,3,"r"],[3,4,"r"],[3,5,"r"],[3,6,"r"],[3,2,"u"],[2,3,"u"],[2,4,"u"],[2,5,"u"],[2,6,"u"],[3,10,"y"]]],"pal":{}},
  "pool": {"frames":[[[4,0,"r"],[5,0,"r"],[6,0,"r"],[7,0,"r"],[8,0,"r"],[9,0,"r"],[10,0,"r"],[11,0,"r"],[4,1,"y"],[5,1,"y"],[6,1,"y"],[8,1,"y"],[9,1,"y"],[10,1,"y"],[2,2,"y"]]],"pal":{}},
  "deadtree": {"frames":[[[8,13,"u"],[4,12,"u"],[6,12,"u"],[5,13,"u"],[8,2,"u"],[8,5,"u"],[7,6,"u"],[7,12,"u"]]],"pal":{}},
  "balloon": {"frames":[[[4,12,"m"],[7,5,"m"],[6,6,"m"],[2,3,"M"],[2,4,"M"],[3,4,"M"],[1,5,"M"],[2,5,"M"],[3,5,"M"],[4,5,"M"],[5,7,"s"],[2,8,"s"],[2,16,"k"],[4,16,"k"]]],"pal":{}},
  "lamp2": {"frames":[[[5,0,"g"],[2,1,"g"],[3,1,"g"],[4,1,"g"],[6,1,"g"],[7,1,"g"],[8,1,"g"],[1,1,"g"],[0,2,"g"]]],"pal":{}},
  "popcorn": {"frames":[[[8,3,"m"],[8,4,"m"],[8,5,"m"]]],"pal":{}},
  "teddy": {"frames":[[[6,9,"B"],[3,8,"B"],[4,8,"B"],[2,9,"B"],[5,9,"B"],[7,1,"B"],[6,2,"B"],[6,3,"B"],[6,4,"B"],[7,7,"B"],[6,8,"B"],[1,9,"B"]]],"pal":{}},
};
for (const [name, patch] of Object.entries(REMASTER_MATERIAL)) {
  const sh = SHEETS[name];
  if (Object.keys(patch.pal).length) sh.pal = { ...(typeof sh.pal === 'string' ? PAL[sh.pal] : sh.pal), ...patch.pal };
  sh.frames = sh.frames.map((fr, i) => {
    const edits = patch.frames[i];
    if (!edits.length) return fr;
    if (!Array.isArray(fr)) return { ...fr, ops: [...fr.ops, ...edits.map(([x,y,k]) => ['px',x,y,k])] };
    const rows = fr.map(row => row.split(''));
    for (const [x,y,k] of edits) rows[y][x] = k;
    return rows.map(row => row.join(''));
  });
}
