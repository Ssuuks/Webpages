import {deviceMotionQuery, deviceMotionReduced} from './motion-preference.js';
import {productImage, productImageByPath} from './product-image-art.generated.js';
import {bossChargePose} from './battle/campaign-view.js';
import {TROOP_PROMOTION_TRIAL,troopPromotionTier} from './battle/growth.js';
import {telegraphOutline,visibleTelegraph,telegraphFill,judgedAt} from './battle/telegraph-view.js';
import {PRODUCT_VFX_API,productVfxActive,productProjectileVfxAllowed} from './pix/bg3-vfx-binding.js';
import {createHeroVfx,isSniperHit} from './pix/hero-vfx.js';
import {createCommonFx} from './pix/common-fx.js';
import {createFxSheets} from './pix/hero-fx-sheet.js';
/* 화면 그리기(도트) — 시뮬레이션 상태를 읽기만 한다(상태에 아무것도 쓰지 않는다).
   가로 약 190px의 논리 좌표를 유지하고 일반 품질은 2배 실제 버퍼에, 저사양은 1배 버퍼에 그린다.
   이펙트(파편·떠오르는 숫자·흔들림)와 렌더러 전용 상태(축소 단계·번쩍임 제한)는 모두 여기서만 산다. */
import { makeView, fitView, project, P } from './view.js';
import { TRAP3, shutOpen, FORK_TAPER, LANE_X, ROAD, radius, cellGood, applyOp, pickCell, BULLET_SPEED, DT, slamZone, SPIT_R, POOL_R, SQUAD_DEPTH, hitShapes, levelTag, liveBossTag, fxCan, doorMul, shieldMul, mutLv, mutRaw, laneAt, relicOn, hideDistOf, forkPeek, tierMax, nMax, radiusCap, enhN } from './core.js';
import { HEROES, PETS, biomeOf, bossNameOf, OBSTACLES, unitVal, FOG_X } from './roster.js';
import {isMidBossDef} from './c1.js';
import { gateAlts } from './insight.js';
import { BIOME, HERO_ART, UNIT_ART, CAPTIVE_ART, OUT, WORLD_H, SHEETS, ICONS, PAL, skinOf, FOE_BURST, BOSS_SKIN, BOSS_FX, BOSS_TIER, BIOME_ONLY, BIOME_GROUP, biomeSheets } from './pix/art.js';
import { FESTIVAL_CART, PARADE_BOSS, bossLookOf, finalParadeFrame, paradeFrame } from './pix/bosses.js';
import { createAtlas, createBiomeCache, pickStep, mkCanvas, rasterCanvas, sourceRaster, combatIconRaster } from './pix/atlas.js';
import { createHDSource } from './pix/hd.js';
import { createFont, opText, compactTexts, shortN } from './pix/font.js';
import { createGround } from './pix/ground.js';
import { createFieldScenery, drawFieldArt } from './pix/bg3-field-scenery.js';
import { createFieldArt, cageHeadBadge, cageCaptiveRect, fieldSawFallbackPose } from './pix/bg3-field-art.js';
import { SPECIAL_ART, SPECIAL_CAPTIVE_SHEET, specialArt, CAGE_HEAD_CELL, CAGE_HEAD_IMAGE } from './pix/bg3-cage-heads.generated.js';
import { Raster, frameRaster, outline } from './pix/raster.js';
import { SQUAD_FLARE } from './catalog/battle-facilities.js';
import { facilityRaster, FACILITY_ART_IDS } from './pix/townprops.js';
import { folkCell, folkWalkStep, FOLK_SHEET, FOLK_CELL, FOLK_FOOT, FOLK_TALL, FOLK_DISPLAY_SCALE } from './pix/folk.js';
import { ATLAS_SRC as TOWN_ATLAS, SPRITES as TOWN_SPRITES } from './townart.js';
import { RAID_BACKDROP, RAID_GATES, raidGateTile, PORTRAITS_SRC } from './settlementart.js';

// Some canvas engines have no drawing filter. Tint in a fresh transparent
// scratch buffer at native buffer density so the road never enters the mask.
export function drawCrateHit(ctx, paint, x, y, w, h, density, scratch) {
  if (typeof ctx.filter === 'string') {
    ctx.save();
    try {
      ctx.filter = 'brightness(1.5)';
      if (ctx.filter === 'brightness(1.5)') return paint(ctx, x, y);
    } finally { ctx.restore(); }
  }
  const c=scratch(), pw=w*density, ph=h*density;
  if (c.width !== pw) c.width=pw;
  if (c.height !== ph) c.height=ph;
  const g=c.getContext('2d',{willReadFrequently:true});
  g.setTransform(density,0,0,density,0,0);
  g.clearRect(0,0,w,h);
  g.imageSmoothingEnabled=false;
  if (!paint(g,0,0)) return false;
  try {
    const img=g.getImageData(0,0,pw,ph), a=img.data;
    for (let i=0;i<a.length;i+=4) if (a[i+3]) {
      a[i]*=1.5; a[i+1]*=1.5; a[i+2]*=1.5;
    }
    g.putImageData(img,0,0);
  } catch {
    // Keep a visible, alpha-masked flash if readback is blocked.
    g.save(); g.globalCompositeOperation='source-atop';
    g.fillStyle='rgba(255,255,255,.35)'; g.fillRect(0,0,w,h); g.restore();
  }
  ctx.drawImage(c,x,y,w,h);
  return true;
}

// Presentation-only idle loops: use the first three held poses on an ordinary atlas,
// or the eight walk-only poses when a dedicated gait is loaded. Never use a release pose for idle.
// The conductor's shared march clock selects the authored walk / drum pose.
export function nativeBandPose(march, t, reduced=false, frozen=false) {
  if(march?.halt)return {look:'band-drum',frame:frozen?1:(Math.floor(t*(reduced?8:12))&7)};
  return {look:'band',frame:frozen||!march?0:(Math.floor(march.stride*8+1e-6)&7)};
}
export function nativeFoeIdleFrame(t, seed=0, walkOnly=false, reduced=false) {
  if (reduced) return 0;
  const i=(Math.floor(t*(walkOnly?6:4)+seed)) & (walkOnly?7:3);
  return walkOnly?i:(i===3?1:i);
}
/** 보스가 쓰는 도트 그림의 보스 ID(다른 보스의 모습을 빌리면 그 보스). */
export const bossArtId = (b) => (b?.look ? 'bboss:' + b.look : b?.def);
/** 보스 도트에서 치려고 드는 칸과 내려친 칸. 중간보스는 4·5번, 지역 보스는 3·4번이다. */
export const bossActFrames = (def) => (isMidBossDef(def) ? { windup: 4, blow: 5 } : { windup: 3, blow: 4 });
/** How much a duel boss grows as it walks up: 1 at its own line, 1.55 in the squad's face. Camera distances in metres. */
export function bossNearScale(squadDist, bossDist) {
  return squadDist > 0 && bossDist > 0 ? Math.max(1, Math.min(1.55, squadDist / bossDist / 0.56)) : 1;
}
// Planted breathing accompanies the boss pose, including a long wind-up. Real stun,
// recovery, flight and charge poses retain their exact shape (and no extra motion in reduced mode).
export function bossIdleBreath(t,b,{active=true,reduced=false,charge=false}={}) {
  if(!active||reduced||charge||b.hp<=0||b.dead||b.decoy||b.stun>0||b.rest>0||b.air!=null||b.dash?.go)return 0;
  return Math.sin(t*Math.PI*2*1.25)*.055;
}
/* 화면 배치: 분대는 화면 높이 약 77~80%, 짧은 화면/보스/방어전은 별도 안전 배치. 영웅과 하단 버튼 간격은 실제 제품 검수.
   카메라는 분대 24m 뒤(망원) — 분대를 아래에 두고 앞을 멀리·크게 본다(390×844에서 40m 앞 게이트 폭 25px), 분대 자리의 도트 크기는 그대로.
   far = 그리는 끝(카메라 깊이 m): 분대 앞 160m쯤까지 — 도로가 화면 17~18% 높이(지평선 바로 아래)까지 이어지고, 그 끝의 배율(px/m)은 예전 카메라의 끝(115)과 비슷하다.
   낮은 품질은 farLow(분대 앞 130m쯤 — 그릴 물건이 조금 적게) */
const FIT = { at: 0.70, up: 20, back: 24, minHz: 0.075, far: 180, farLow: 150 };
const RAID_GROUND = {
  sky: ['#1b1730', '#352646', '#684363'],
  sun: '#efd0a3', hillF: '#47344e', hillN: '#39283d', moon: true, stars: true,
  ground: '#493944', ground2: '#382d3c', fog: '#523c56',
  road: '#574951', road2: '#625156', curbA: '#7f645e', curbB: '#493640',
  crack: '#46363e', line: '#7d6660',
};
const STEPS3 = [1, 0.75, 0.5];
const STEPS4 = [1, 0.75, 0.5, 0.33];
// Render-only continuous scale. Keep the old contact/full-size cap, not the LOD steps.
export function projectedScale(want, min = 0.33) { return Math.max(min, Math.min(1, want)); }
const biomeGroup = (n) => BIOME_GROUP.get(n) || '';   // 지역 시트 → 그 지역(아틀라스 묶음), 나머지는 ''(늘 남는 공용 페이지)
/* 무기 단계 색. 다섯째(4단계)는 과부하 코일(무한모드 유물)로만 닿는다 — 전기 보라(총알 옆에 튀는 불꽃, drawBullets). core WEAPON과 같은 길이(tests/ar-product-rules/art.mjs) */
export const WTIER = ['#FFE38A', '#FFB347', '#7FE8FF', '#FF7AD9', '#B98CFF', '#7CFF8A', '#FF5A5A', '#FFFFFF', '#3F7BFF', '#2BE8B0'];   // 총 ★1~10(개편 판)
const SPARK4 = '#F2E8FF';   // 4단계 총알 옆 전기 불꽃
/* 유물(무한모드 3·5단계)의 색: 보라 테두리 + 금빛 — 카드(index.html .pick-card.relic)·HUD 줄·나침반 표시가 같은 짝 */
export const RELIC_COL = '#9B6BFF', RELIC_GOLD = '#FFD84A';
const GOLD_BULLET = '#FFD84A';
// 병종 등장 강화 중인 본대 탄(단계별): 흰 머리 + 금빛 몸 + 주황 테두리(탄마다 갈라져 보이게). 피해·수·궤적은 그대로
const BOOST_SHOT = Object.freeze([null, {len:1.2,rim:'#D9641A',glow:'#FFB52E'}, {len:1.35,rim:'#D24A12',glow:'#FFA01F'}, {len:1.5,rim:'#C2300C',glow:'#FF8A1C'}]);
const FORM_N_MAX = 9999;     // 대형으로 그리는 병력의 끝(전차 9대 몫) — 그 위는 숫자만 커진다
const AMMO_COL = { pierce: '#F4F7FF', burst: '#FFB347', rapid: '#FFF4B0', frost: '#8FD3FF', shock: '#D6CCFF', acid: '#9BE36B', cure: '#FF8FB8' };   // 탄종 머리 색(roster.AMMO와 같은 id)
const GUN_COL = { shotgun: '#FF8A5B', marksman: '#7FE3FF', rifle: '#FFE38A' };   // 총 종류(21절) 색 — roster.GUNS와 같은 id
/* 총알 모양을 고를 탄종: 출격 탄종(s.ammo — 대신 쪽까지 진 탄), 없으면 무한모드 2단계 판의 탄 효과 중 가장 높은 레벨(같으면 위 순서).
   카드·상자로 얻은 효과도 모양으로 알린다(관통을 얻으면 바늘). 효과가 없는 판은 '' — 예전 그대로 */
export function shotAmmo(s) {
  if (AMMO_COL[s.ammo]) return s.ammo;
  const fx = s.endless && s.endless.fx;
  let best = '', lv = 0;
  if (fx) for (const a in AMMO_COL) if ((fx[a] | 0) > lv) { lv = fx[a] | 0; best = a; }
  return best;
}
const SKILL_LINE = { mungchi: '#FFD84A', bori: '#FF8FB8', nabi: '#7FF0E2', fox: '#FFB070', penguin: '#BFE8FF', cat: '#E6E0F4', sprite: '#F0A8C8', newt: '#FFC040', puppy: '#FFC8E8' };   // 스킬 중 화면 가장자리 속도선
/* 충돌 크기 보기(?hitbox=1)의 색 — core.hitShapes가 돌려주는 모양 종류(k)마다 하나(tests/ar-product-rules/art.mjs가 장애물이 있는 판의 모든 k를 본다).
   분대(하늘색) · 적·톱날(분홍 타원) · 벽·장갑문·상자·철창(주황 선 — 분대 앞 끝이 닿는 순간 옆으로 겹치면) · 드럼통(빨간 선 — 닿으면 터진다, 분대는 안 다친다) ·
   폭발 반경(주황 원 — 가운데가 이 안인 좀비가 맞고, 이 원에 닿는 상자·철창이 부서진다) · 독침(연두) · 웅덩이(연보라) · 보스 몸통(노랑)·맞붙는 선(빨강) ·
   불 지대(진주황 네모 — 화염병, 가운데가 이 안인 좀비가 탄다) */
export const HB_COL = {
  squad: '#4FF3FF', foe: '#FF4FD8', saw: '#FF4FD8', wall: '#FFB347', door: '#FFB347', crate: '#FFB347', cage: '#FFB347', drum: '#FF6B5B', blast: '#FF9A3D',
  spit: '#C8FF5A', pool: '#D9A6FF', bossHit: '#FFE34F', bossReach: '#FF5D5D', div: '#FFFFFF', fire: '#FF7A3C',
};
/* 불 지대(화염병 — 무한모드 4단계)의 바닥 타일: 한 변 FIRE_TILE m의 바둑판(그린 네모 = core hitShapes 'fire' = 타는 네모, tests/ar-product-rules/art.mjs).
   타일은 열기를 따라 일렁이고, 테두리는 밝은 선(뭉치 돌격 나팔로 넓어진 지대는 금빛 — 짝 효과가 보이게). 놓인 뒤 FIRE_IGNITE초 동안 던진 병이 날아가며 불이 차오른다 */
export const FIRE_TILE = 0.5, FIRE_IGNITE = 0.3;
const GLASS_COL = ['#8FD9A0', '#3F8A5A'];   // 깨진 병 조각(art.js 화염병의 초록 유리)
const FIRE_COL = { deep: '#C8361E', lo: '#FF7A3C', hi: '#FFB347', edge: '#FFE3B8', horn: '#FFD84A', ember: ['#FF7A3C', '#FFD84A', '#FFF4B0'], ash: ['#3A2A2A', '#5E3B2E', '#FF7A3C', '#FFD84A'] };
/* 94절: 함정 불(길의 불 · 불길 변이 · 불 좀비 자취 · 보스 불 뿌리기 — zn.road)은 용암 — 검은 껍질 판 사이로 붉게 빛나는 금, 천천히 숨 쉬는 녹은 웅덩이,
   검붉은 테두리, 부글거림과 연기. 내 화염병 불(주황 불길 · 흰 테두리)과 한눈에 갈린다. 타는 범위는 같은 네모(fireTiles) */
const LAVA_COL = { glow: '#C42A16', flow: '#FF6A1A', crust: ['#2A1712', '#3B2219', '#4D2C1E'], hot: '#FFB02E', core: '#FFE88A', rim: '#5A0E08', line: '#FFC04A', bub: ['#FF9A2E', '#FFD25A', '#FFF0A0'] };
/* 불 지대 하나의 바닥 타일(순수 함수 — 테스트가 그린 네모를 맞춰 본다): 지대 네모를 FIRE_TILE 칸으로 자른 [x0, x1, z0, z1, 짝홀]을 out에 채운다.
   끝 칸은 지대 가장자리에서 잘린다(폭 2.6m처럼 칸으로 나누어떨어지지 않아도 그린 끝 = 타는 끝) */
export function fireTiles(zn, out = []) {
  out.length = 0;
  const x0 = zn.x - zn.w / 2, x1 = zn.x + zn.w / 2, z0 = zn.z - zn.len / 2, z1 = zn.z + zn.len / 2;
  const nx = Math.max(1, Math.ceil(zn.w / FIRE_TILE - 1e-9)), nz = Math.max(1, Math.ceil(zn.len / FIRE_TILE - 1e-9));
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    out.push([x0 + i * FIRE_TILE, Math.min(x1, x0 + (i + 1) * FIRE_TILE), z0 + j * FIRE_TILE, Math.min(z1, z0 + (j + 1) * FIRE_TILE), (i + j) & 1]);
  }
  return out;
}
/* 폭발 드럼통(prop.kind 'drum')의 폭발 반경 — 땅 위 원의 꼭짓점 n개(x, z를 번갈아 out에). 가운데 = 드럼통 가운데, 반지름 = OBSTACLES.drum.r:
   core의 drumBlast(가운데가 이 안인 좀비)·blastReach(이 원에 닿는 상자·철창)·hitShapes 'blast'와 같은 원이다(그린 원 = 맞는 원, 테스트) */
export function blastRing(p, n = 24, out = []) {
  const x = (p.x0 + p.x1) / 2, r = OBSTACLES.drum.r;
  out.length = 0;
  for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI; out.push(x + r * Math.cos(a), p.z + r * Math.sin(a)); }
  return out;
}
/* 방패 정예의 방패 자리(원래 크기 픽셀, 좀비 발끝 닻에서): 졸개 프레임마다 — 걷기 1·3, 달려듦 5는 몸이 1px 위(5는 왼쪽으로도 1px).
   아래로 1px(dy 1) = 방패가 몸보다 카메라 쪽(앞)이라 땅에 닿는 자리가 조금 아래 — 턱까지만 가려 눈·볼이 방패 위로 보인다(tests/ar-product-rules/art.mjs) */
const SHIELD_DX = [-1, -1, -1, -1, -1, -2], SHIELD_DY = [1, 0, 1, 0, 1, 0];
export function shieldAt(fr, k = 1) {
  const i = fr >= 0 && fr < SHIELD_DX.length ? fr : 0;
  return { dx: Math.round(SHIELD_DX[i] * k), dy: Math.round(SHIELD_DY[i] * k) };
}
/* 나침반(유물)이 갈림길 상자 위에 띄우는 내용물(그린 것이 받는 것 — 지금 상태로 core.openCrate가 줄 것): 무기 '+1'(상한 tierMax 아래일 때) ·
   탄 효과 총알(core.fxCan) · 철창의 특수병 · 병사 '+n'(지원병 상자 — 나침반 배수가 든 숫자) · 코인 '+n'. 얻을 수 없게 된 무기·탄종 상자는 병사 아이콘만
   (병력에 따라 숫자가 바뀐다). 글자 색은 미리 구운 짝(GLYPH_PAIRS)만. out에 채워 돌려준다(매 프레임 새 객체 없이) */
export function peekOf(s, p, out = {}) {
  const r = (p && p.reward) || {}, t = r.type;
  out.text = ''; out.fill = '#DDF3FF'; out.out = PANEL.good.out;
  if (t === 'unit') out.icon = ICONS[r.k] ? r.k : 'men';
  else if (t === 'gun' && (s.squad.tier | 0) < tierMax(s)) { out.icon = 'gun'; out.text = '+1'; out.fill = '#FFE38A'; out.out = OUT; }
  else if (t === 'fx' && fxCan(s, r.a) && AMMO_COL[r.a]) out.icon = 'fx_' + r.a;
  else if (t === 'gunlv') { out.icon = 'gun'; out.text = 'Lv'; out.fill = '#FFE38A'; out.out = OUT; }
  else if (t === 'coin') { out.icon = 'coin'; out.text = '+' + r.v; out.fill = '#FFE38A'; out.out = OUT; }
  else { out.icon = 'men'; if (t === 'men' && r.v) out.text = '+' + r.v; }
  return out;
}
/* 벽·장갑문의 그린 높이·두께(m — 폭은 둘 다 x0~x1 그대로). 장갑문은 벽보다 높고 두껍다(같은 자리의 셋째 패턴이 더 단단해 보이게, tests/ar-product-rules/art.mjs) */
export const WALL_H = 1.45, DOOR_H = 1.75, DOOR_D = 0.5;
const PANEL = {
  good: { hex: '#3E8BEA', line: '#BFE2FF', out: '#1D3F8A', arrow: '#DDF3FF' },
  bad: { hex: '#E8384F', line: '#FFC2B3', out: '#6E1A33', arrow: '#FFD0C4' },
  mul: { hex: '#259957', line: '#B7F4CA', out: '#154A2D', arrow: '#D3FFE1', skin: 'gate-mul' },
  div: { hex: '#E1BE32', line: '#FFF2A1', out: '#624B13', arrow: '#FFF2A1', skin: 'gate-div' },
  zero: { hex: '#9696AF', line: '#E0E0EA', out: '#3A3550', arrow: null },
  unit: { hex: '#FFC43C', line: '#FFF09A', out: '#6E4208', arrow: null, hi: '#FFE9A0' },
};
// Arithmetic colors match the title mark. Evaluation and warnings still use cellGood.
export function gatePanelStyle(c) {
  if (c.op === 'unit') return PANEL.unit;
  if (c.op === 'mul') return PANEL.mul;
  if (c.op === 'div') return PANEL.div;
  const g = cellGood(c);
  return g > 0 ? PANEL.good : g < 0 ? PANEL.bad : PANEL.zero;
}
/* 화면에 쓰는 글자 색 조합 전부(쉬는 틈에 미리 굽는다 — 그리는 중에 아틀라스에 굽지 않게, T1) */
export const GLYPH_PAIRS = [
  ['#FFFFFF', OUT], ['#FFFFFF', PANEL.good.out], ['#FFFFFF', PANEL.bad.out], ['#FFFFFF', PANEL.zero.out], ['#FFFFFF', PANEL.unit.out], ['#FFFFFF', PANEL.mul.out], ['#FFFFFF', PANEL.div.out],
  ['#FFF09A', PANEL.unit.out], ['#FFF09A', OUT], ['#DDF3FF', PANEL.good.out], ['#FFD0C4', PANEL.bad.out], ['#FFC2B3', PANEL.bad.out],
  ['#C9F5B8', '#1E5A2E'], ['#FFE38A', OUT], ['#FFE08A', OUT], ['#FFFFFF', '', ['tight']], [PANEL.unit.out, '', ['tight']],
  ['#FFE4EF', '#B03C70'],   // 치료탄(24절) 합류 숫자
  ['#D8FFC8', '#1E5A2E'], ['#FF5E7A', OUT], // squad special count and stolen gate indicator
];

/* 버퍼 크기 규칙(순수 함수): 폰 비율 기둥 폭 / K 가 190px(160~220)에 가장 가까운 정수 K.
   버퍼는 화면을 덮고, CSS 크기가 정수 px가 되도록 한두 칸 넓힌다(소수 DPR에서 1px 이음새가 생기지 않게, T2).
   VW·VH = 실제로 보이는 버퍼 크기(소수) — 도로는 여기 가운데에 둔다. */
export function pickBuffer(w, h, ratio) {
  const dpr = ratio || 1;
  const col = Math.min(w, h * 0.62);
  const devW = Math.round(w * dpr), devH = Math.round(h * dpr), devCol = col * dpr;
  let K = 1, be = Infinity;
  for (let k = 1; k <= 12; k++) {
    const bw = Math.ceil(devCol / k);
    const e = Math.abs(bw - 190) + (bw < 160 || bw > 220 ? 1000 : 0);
    if (e < be) { be = e; K = k; }
  }
  const per = K / dpr;
  const intCss = (n) => {
    for (let i = 0; i < 64; i++) { const c = (n + i) * per; if (Math.abs(c - Math.round(c)) < 1e-3) return n + i; }
    return n;
  };
  const BW = intCss(Math.max(1, Math.ceil(devW / K)));
  const BH = intCss(Math.max(1, Math.ceil(devH / K)));
  return { K, BW, BH, cssPer: per, cssW: Math.round(BW * per), cssH: Math.round(BH * per), VW: devW / K, VH: devH / K, col };
}

/* 화면 해상도만 분리한다. 카메라·대형·조작·atlas anchor는 기존 논리 px 그대로. */
// Render-only, deterministic phase; no new product module or save dependency.
export function advanceFireFrame(animation,stride,id,moving) {
  if (!moving) return animation.idle;
  const groups = animation.phaseGroups === 3 ? 3 : 4;
  const group = ((id % groups) + groups) % groups;
  const phase = Math.round(group * 8 / groups);
  return ((Math.floor(stride*animation.fps)+phase)%8+8)%8;
}
/* 걷기(사용자 요청 2026-12-19): 본대 걷는 병사는 총구 불꽃처럼 4묶음으로 걸음 위상을 나누고(같은 묶음은 같은 칸),
   걷는 동안 병사·특수병·영웅이 들썩인다. 8칸 걷기 한 바퀴(두 걸음)에서 발이 닿는 칸(0·4)은 그대로, 다리를 가장 든 칸(2·6)이 가장 높다.
   높이 단위 = HD3 도트(실제 픽셀, 논리 1/3칸). 접지 그림자는 땅에 그대로 둔다. 표시 전용 — 판정·대형·저장 무관 */
export const BODY_WALK = Object.freeze({ fps: 10, phaseGroups: 4, idle: 0 });
export const WALK_BOB_DOTS = 2;
// 표시 전용(사용자 결정 2026-12-22): 살아 있는 부대는 서 있어도 언제나 걷는다. 보스 유무·병종(차량)·기기의
// '애니메이션 줄이기'로 멈추지 않는다. 끝난 판만 제외(승리는 따로 뛰는 연출).
export function squadMarch(phase,troops) {
  return troops>0 && phase!=='won' && phase!=='lost' && phase!=='aborted';
}
const WALK_BOB = [0, 0.5, 1, 0.5, 0, 0.5, 1, 0.5];
export function walkBobDots(frame, amp = WALK_BOB_DOTS) { return Math.round(WALK_BOB[((frame % 8) + 8) % 8] * amp); }
export function isMungchiBasicProjectile(shot) {
  return shot.source==='hero' && (shot.visualKey==='pistolShot' ||
    (!shot.visualKey && shot.sourceDef==='bhero:mungchi' && shot.ability?.endsWith(':basic-mungchi')));
}
export function drawMungchiTracer(ctx,x,y) {
  ctx.fillStyle=OUT; ctx.fillRect(x-1,y-1,4,8);
  ctx.fillStyle='#65D8FF'; ctx.fillRect(x,y,2,6);
  ctx.fillStyle='#F4FDFF'; ctx.fillRect(x,y,2,2);
}
// Screen-space count: one fixed row, independent of formation depth and boss
// camera. It stays right beside the squad and changes side only when that side
// has no room left on screen.
export function squadCountBadge(out, bounds, viewW, floor, w, h, tierH, extra, cssPer, skill, raid = false) {
  if (!(cssPer>0 && viewW>0 && floor>0)) return false;
  const gap=Math.ceil(6/cssPer), pad=Math.ceil(6/cssPer), avoid=Math.ceil(8/cssPer);
  // Reserve the largest pill/tier and recovery tag even when they are absent.
  // Its row does not bounce with countPop, tier changes or growing ranks.
  // The fixed defence camera places the body higher than the runner camera.
  // A little extra room on tall logical viewports clears the barricade feet;
  // short views stay above the rear facilities. No dependence on troop count.
  const y=clamp(Math.round(raid ? floor*.63-11+clamp((floor-320)*.1-2,-2,8) : floor*.78-11),pad+5,Math.max(pad+5,Math.floor(floor)-pad-22-Math.ceil(18/cssPer)));
  const left=Number.isFinite(bounds.left)?bounds.left:viewW/2;
  const right=Number.isFinite(bounds.right)?bounds.right:viewW/2;
  const limits=side=>[pad+(side<0?extra:0),viewW-pad-w-(side>0?extra:0)];
  const clear=(x,side)=>{
    const [min,max]=limits(side);
    const x0=x-(side<0?extra:0),x1=x+w+(side>0?extra:0);
    return x>=min && x<=max && (!skill ||
      x1+avoid<=skill.left/cssPer || x0-avoid>=skill.right/cssPer ||
      y+h+avoid+3<=skill.top/cssPer || y-tierH-avoid>=skill.bottom/cssPer);
  };
  const prev=out.side===-1||out.side===1?out.side:0;
  const desired=side=>side<0?Math.floor(left-gap-w):Math.ceil(right+gap);
  // Walking sprites widen and narrow the squad by a pixel or two every step.
  // Within this slack the pill stands still; beyond it the squad carries it.
  const slack=Math.ceil(6/cssPer);
  const beside=side=>{
    const x=desired(side);
    if(side!==prev||!Number.isFinite(out.x))return x;
    return side<0?clamp(out.x,x-slack,x):clamp(out.x,x,x+slack);
  };
  const order=prev?[prev,-prev]:[-1,1];
  for(const side of order){
    const x=beside(side);
    if(clear(x,side)){Object.assign(out,{x,y,side});return true;}
  }
  // Both outside-body lanes may be unavailable: keep the prior side and
  // use its on-screen edge; only a real HUD obstruction can force a swap.
  for(const side of order){
    const [min,max]=limits(side);
    if(max<min)continue;
    const x=side<0?min:max;
    if(clear(x,side)){Object.assign(out,{x,y,side});return true;}
  }
  // Extremely narrow or obstructed view: keep the number on-screen.
  // The skill control takes precedence if a horizontal gap is available.
  const side=prev||-1,[min,max]=limits(side);
  let x=clamp(prev?out.x:desired(side),min,Math.max(min,max));
  if(skill){
    const before=Math.floor(skill.left/cssPer-avoid-w-(side>0?extra:0));
    const after=Math.ceil(skill.right/cssPer+avoid+(side<0?extra:0));
    if(clear(before,side))x=before;
    else if(clear(after,side))x=after;
  }
  Object.assign(out,{x,y,side});
  return true;
}

// Keep only the part of the drawn target that is not covered by later foe
// sprites. Completely hidden targets have no honest spotlight.
export function visibleFoeGuideBox(rects,id,viewW,viewH){
  const at=rects.findIndex(r=>r.id===id);if(at<0)return null;
  const a=rects[at],area=r=>Math.max(0,r.right-r.left)*Math.max(0,r.bottom-r.top);
  let pieces=[{left:Math.max(0,a.left),right:Math.min(viewW,a.right),top:Math.max(0,a.top),bottom:Math.min(viewH,a.bottom)}];
  for(const b of rects.slice(at+1)){
    pieces=pieces.flatMap(r=>{
      const l=Math.max(r.left,b.left),t=Math.max(r.top,b.top),q=Math.min(r.right,b.right),d=Math.min(r.bottom,b.bottom);
      if(l>=q||t>=d)return [r];
      return [{...r,bottom:t},{...r,top:d},{...r,top:t,bottom:d,right:l},{...r,top:t,bottom:d,left:q}];
    }).filter(r=>r.right-r.left>8&&r.bottom-r.top>8).sort((a,b)=>area(b)-area(a)).slice(0,16);
    if(!pieces.length)return null;
  }
  return pieces.filter(r=>r.right-r.left>8&&r.bottom-r.top>8).sort((a,b)=>area(b)-area(a))[0]??null;
}

// The taught foe can stand behind another one while a sibling is in plain view.
// Point at whichever foe of the same kind shows the most, and at all of it once a third is clear.
export function clearestFoeGuideBox(rects,id,viewW,viewH){
  const elite=rects.find(r=>r.id===id)?.elite;if(!elite)return null;
  let best=null,size=0;
  for(const r of rects){
    if(r.elite!==elite)continue;
    const box=visibleFoeGuideBox(rects,r.id,viewW,viewH),n=box?(box.right-box.left)*(box.bottom-box.top):0;
    if(n<=size)continue;
    const whole={left:Math.max(0,r.left),right:Math.min(viewW,r.right),top:Math.max(0,r.top),bottom:Math.min(viewH,r.bottom)};
    best=n*3>=(whole.right-whole.left)*(whole.bottom-whole.top)?whole:box;size=n;
  }
  return best;
}

export function battlePixelScale(quality) { return quality === 'low' ? 1 : 2; }
export function groundPixelView(view, scale, out = {}) {
  Object.assign(out, view);
  for (const key of ['w', 'h', 'col', 'cx', 'cy', 'F', 'horizon', 'shakeX', 'shakeY']) out[key] = view[key] * scale;
  return out;
}

/* 카메라 맞춤(순수 함수). 러너 분대 위치만 77~80%로 내리고 기존 렌즈 각도·거리·배율 유지. 방어전은 기존 70% 기준(T4).
   달리기 카메라가 이미 24m 뒤라(망원) 보스전에 더 빠지는 거리는 3m — 많이 빠지면 무리가 더 납작해져 줄이 겹친다 */
export function lensOpt(w, h, dolly = 0, raid = false) {
  const col = Math.min(w, h * 0.62);
  const at = raid ? 0.70 : 0.77 + 0.03 * clamp((h - 320) / 102, 0, 1);
  // Preserve the pre-443 lens geometry. Lower the squad through the principal point only.
  const up = clamp(((FIT.at - FIT.minHz) * h * 0.93) / (0.09 * col), 9.5, FIT.up);
  // 짧은 버퍼(360x640·가로 화면)일수록 덜 빠지고, 지평선 하한을 풀어 분대가 아래로 밀려나지 않게
  const short = clamp((400 - h) / 100, 0, 1);
  return {
    at: at - (0.05 + 0.04 * short) * dolly, up, back: FIT.back, minHz: FIT.minHz * (1 - 0.85 * dolly),
    extraBack: 3 - short, extraUp: 3 - short, far: FIT.far,
  };
}

/* 피격 번쩍임 제한: 같은 대상은 gap초에 한 번, dur초 동안(초당 1/gap회 이하 — 보스 0.5초, 좀비 0.34초) */
export function createFlashLimiter(gap = 0.34, dur = 0.034) {
  const m = new Map();
  return {
    on(key, hitT, simT, time, reduce) {
      const f = m.get(key);
      if (reduce) return false;
      if (simT - hitT > 0.05) return f !== undefined && time < f.until;
      if (f === undefined) { m.set(key, { last: time, until: time + dur }); return true; }
      if (time - f.last >= gap) { f.last = time; f.until = time + dur; }
      return time < f.until;
    },
    clear() { m.clear(); },
    get size() { return m.size; },
  };
}

/* 길가 소품 자리(순수 함수): 9u마다 양쪽에 하나. 해시는 부호 없는 32비트라 >>> 로 민다(V1: >> 는 음수가 나와 도로 위에 놓였다) */
export const SCENERY_STEP = 9;
export const sceneryHash = (z, side) => hashInt(z * 7 + (side > 0 ? 3 : 11));
export const sceneryX = (h, side) => side * (6.4 + ((h >>> 3) % 34) / 10);
export const sceneryZ = (h, z) => z + ((h >>> 8) % 50) / 10;

/* 렌더러가 쓰는 프레임 번호(시트 길이와 맞는지 tests/ar-product-rules/art.mjs가 검사한다) */
const SKINS = (kind) => ['snow', 'city', 'forest', 'lava', 'park'].map((b) => skinOf(kind, b)).filter((n) => n !== kind);
const ALT3 = ['', 'a', 'b'];   // 무리 변형(f.seed % 3, 그림만)
export const FRAMES = {
  tier: { sheets: ['soldier', 'sq10', 'sq100', 'sq1000'], walk: [0, 1, 2, 3], idle: [4, 5] },
  special: { sheets: 'unit', walk: [0, 1, 2, 3], idle: [4, 5], hit: [4] },
  rocket: { sheets: ['rocket'], fire: [6, 7] },
  flame: { sheets: ['flame'], throw: [6, 7] },
  flick: { sheets: ['flick'], f: [0, 1, 2] },
  hero: { sheets: 'hero', walk: [0, 1, 2, 3, 4, 5, 6, 7], idle: [8, 9], ko: [10], cast: [11, 12], look: [13], blink: [14] },
  captive: { sheets: 'captive', wave: [0, 1], sad: [2] },
  foe: { sheets: ['grunt', 'runner', ...SKINS('grunt'), ...SKINS('runner')], walk: [0, 1, 2, 3], idle: [0, 2], lunge: [4, 5] },
  brute: { sheets: ['brute', ...SKINS('brute')], walk: [0, 1, 2, 3], lunge: [1] },
  spit: { sheets: ['spit', ...SKINS('spit')], idle: [0, 1], tell: [2, 3, 4] },
  boss: { sheets: Object.values(BOSS_SKIN), walk: [0, 1, 2, 3], windup: [4], slam: [5], roar: [6, 7], stomp: [8, 9], dead: [10] },
  fx2: { sheets: ['flash', 'spark', 'glint', 'boomfx', 'flag', 'rocketShot', 'smoke', 'bottle'], f: [0, 1] },
  fx4: { sheets: ['saw', 'puff', 'coin'], f: [0, 1, 2, 3] },
  one: { sheets: ['bubble', 'tear', 'helmetBit', 'plus', 'heart', 'dust', 'riotShield'], f: [0] },
  drum: { sheets: ['drum'], lit: [0, 1] },
  star: { sheets: ['star'], f: [1] },
};
const FR = FRAMES;
const FX_COL = {
  green: ['#8FD16A', '#5E9E4B', '#C9E36A'], purple: ['#B79BE0', '#8A6CC0', '#B9F25B'],
  wood: ['#F0C27E', '#C98A4E', '#8E5A30'], stone: ['#C9CED6', '#9AA2B0', '#FFC93C'], iron: ['#8A93A6', '#596277', '#C9CED6'],
  blood: ['#FF8FA8', '#E8607A'], gold: ['#FFF09A', '#FFD84A', '#D08A12'], dust: ['#E6D2B0', '#B89A70'], snowDust: ['#FFFFFF', '#DCE0EA'],
  confetti: ['#FFD84A', '#6CC0FF', '#FF8FB8', '#8FD16A', '#FFFFFF'], good: ['#6CC0FF', '#DDF3FF', '#3E8BEA'], bad: ['#FF8A7A', '#FFC2B3', '#E8384F'],
  unit: ['#FFD84A', '#FFF09A', '#D08A12'], boom: ['#FFF4B0', '#FFB347', '#FF7A45', '#9AA2B0'], heal: ['#7CE07A', '#C9F5B8'],
  drum: ['#E8384F', '#A92644', '#FFD84A', '#6E1A33'], charred: ['#8E5A30', '#5E3B2E', '#3A2A2A', '#FFB347'],
};
/* 정예 좀비(무한모드) 표식 색: 오염 = 보라(독침의 연두와 다르게), 분열 = 주황, 방패(2단계 장애물) = 청록(roster OBSTACLES.shield.color) */
/* 정예 색: 색표에 없는 정예(장교·균사·두더지 등)는 가까운 정예 색을 빌린다 */
const eliteColor = (id) => ELITE_COL[id] || ELITE_COL[({ officer: 'shield', mycelium: 'toxic', mole: 'cart' })[id]] || ELITE_COL.toxic;
const ELITE_COL = {
  toxic: { ring: '#B26BFF', glow: 'rgba(178,107,255,.35)', hi: '#F1DCFF', burst: ['#B26BFF', '#6B2FB8', '#F1DCFF'] },
  split: { ring: '#FF9A3D', glow: 'rgba(255,154,61,.32)', hi: '#FFE3B8', burst: ['#FF9A3D', '#FFD84A', '#E8607A'] },
  shield: { ring: OBSTACLES.shield.color, glow: 'rgba(63,224,208,.30)', hi: '#D8FFF9', burst: [OBSTACLES.shield.color, '#9AA2B0', '#E8ECF2'] },
  // 46.6 새 적: 자폭 = 붉은 주황(드럼통 색 — 터진다), 도약 = 노랑, 게이트 도둑 = 분홍(게이트 파랑·빨강과 안 겹치게)
  bomb: { ring: '#FF5A36', glow: 'rgba(255,90,54,.34)', hi: '#FFE2B0', burst: ['#FF5A36', '#FFD84A', '#3A2A2A'] },
  leap: { ring: '#FFE14D', glow: 'rgba(255,225,77,.30)', hi: '#FFFBD6', burst: ['#FFE14D', '#FFB347', '#FFFBD6'] },
  thief: { ring: '#FF6FD8', glow: 'rgba(255,111,216,.32)', hi: '#FFE0F6', burst: ['#FF6FD8', '#B03C90', '#FFE0F6'] },
  cart: { ring: '#FF6B5B', glow: 'rgba(255,107,91,.32)', hi: '#FFD0C4', burst: ['#FF6B5B', '#FFB347', '#3A2A2A'] },   // 78절 수레 좀비(등 드럼통 — 드럼통 색)
  // 81절: 치유 = 연두 십자, 불 = 주황 불꽃, 대포 = 회색 포신(포탄 고리는 빨강), 얼음 = 하늘빛 마름모
  healer: { ring: '#7DFF8A', glow: 'rgba(125,255,138,.30)', hi: '#E6FFE9', burst: ['#7DFF8A', '#2FB84A', '#E6FFE9'] },
  firez: { ring: '#FF8A1F', glow: 'rgba(255,138,31,.36)', hi: '#FFE9A8', burst: ['#FF8A1F', '#FFD84A', '#B8341C'] },
  cannon: { ring: '#C9CED8', glow: 'rgba(201,206,216,.28)', hi: '#FFFFFF', burst: ['#C9CED8', '#5A606C', '#FF5A36'] },
  ice: { ring: '#8FD3FF', glow: 'rgba(143,211,255,.34)', hi: '#FFFFFF', burst: ['#8FD3FF', '#E8F6FF', '#4A8FD0'] },
};
/* 가속 발판(46.1) 색: 판 = 짙은 호박색, 셰브런 = 노랑(흐르는 빛), 가속 길 가장자리 점선 */
const PAD_COL = { base: '#7A4A12', chev: '#FFC83D', hot: '#FFF4B0', edge: '#FFB347' };
const MAX_PARTS = 320;

function hashInt(n) {
  let h = (n | 0) * 2654435761;
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519);
  h ^= h >>> 13;
  return h >>> 0;
}
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// BR 바닥 위험 영역은 실제 월드 원을 투영한다. 고정 화면 타원은 앞뒤 반경이 어긋난다.
function traceBattleGroundCircle(ctx, view, x, z, radius) {
  const points = [];
  for (let i = 0; i < 40; i++) {
    const a = i * Math.PI / 20;
    if (!project(view, x + radius * Math.cos(a), 0.02, z + radius * Math.sin(a))) return null;
    points.push([P.x, P.y]);
  }
  ctx.beginPath();
  points.forEach(([x, y], i) => i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y));
  ctx.closePath();
  return points;
}
/** Irregular, deterministic interior pigment; never expands the actual hazard radius. */
function traceBattleGroundPatch(ctx, view, x, z, radius, id, scale=1, phase=null) {
  const points=[];
  for(let i=0;i<20;i++){
    const a=i*Math.PI/10;
    const h=hashInt((id|0)*131+i*173);
    const grain=(h&255)/255;
    const r=radius*scale*(phase===null?.76+.24*grain:.76+.16*grain+.08*Math.cos(phase-3*a));
    if(!project(view,x+r*Math.cos(a),.02,z+r*Math.sin(a)))return null;
    points.push([P.x,P.y]);
  }
  ctx.beginPath();
  points.forEach(([px,py],i)=>i?ctx.lineTo(px,py):ctx.moveTo(px,py));
  ctx.closePath();
  return points;
}
export function drawBattleToxicPool(ctx, view, pl, time, lag, fieldArt, reduce=false) {
  const radius = pl.radius ?? POOL_R, id=pl.id|0;
  ctx.save();
  try {
    if (pl.t > 0) {
      const k = clamp(1 - (pl.t - lag) / (pl.T || 1), 0, 1);
      if (k > 0 && traceBattleGroundCircle(ctx, view, pl.x, pl.z, radius * k)) {
        ctx.fillStyle = '#B26BFF'; ctx.globalAlpha = pl.hit ? 0.12 : 0.18 + 0.2 * k; ctx.fill();
      }
      if (traceBattleGroundCircle(ctx, view, pl.x, pl.z, radius)) {
        ctx.strokeStyle = !reduce&&(((time * 10) | 0) & 1) ? '#F1DCFF' : '#B26BFF';
        ctx.globalAlpha = pl.hit ? 0.35 : 1; ctx.lineWidth = 1; ctx.stroke();
      }
      return;
    }
    const outer = traceBattleGroundCircle(ctx, view, pl.x, pl.z, radius);
    if (!outer) return;
    ctx.fillStyle = '#41234F'; ctx.globalAlpha = .92; ctx.fill();
    if (traceBattleGroundPatch(ctx,view,pl.x,pl.z,radius,id,.88)) {
      ctx.fillStyle='#8240BA'; ctx.globalAlpha=.87;ctx.fill();
    }
    if (traceBattleGroundPatch(ctx,view,pl.x-radius*.13,pl.z+radius*.08,radius,id+19,.49)) {
      ctx.fillStyle='#AB66DE';ctx.globalAlpha=.7;ctx.fill();
    }
    // Surface texture and reflective scum stay inside the exact world-circle.
    ctx.beginPath();
    outer.forEach(([x, y], i) => i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y));
    ctx.closePath();
    if (fieldArt.has('zone-poison')) {
      const xs = outer.map(p => p[0]), ys = outer.map(p => p[1]);
      const x0 = Math.min(...xs), y0 = Math.min(...ys), x1 = Math.max(...xs), y1 = Math.max(...ys);
      if (x1 > x0 && y1 > y0) {
        ctx.save();
        try {
          ctx.clip(); ctx.globalAlpha = .28;
          fieldArt.fill(ctx, 'zone-poison', x0, y0, x1 - x0, y1 - y0);
        } finally { ctx.restore(); }
      }
    }
    ctx.globalAlpha = 1; ctx.strokeStyle = '#E5C8FF'; ctx.lineWidth = 1; ctx.stroke();
    if (!pl.hit) for (let i=0;i<3;i++){
      const angle=(id%7)*.37+i*2.0944,r=radius*(.32+i*.13);
      if(!project(view,pl.x+Math.cos(angle)*r,.02,pl.z+Math.sin(angle)*r))continue;
      const u=reduce?.35:(time*1.4+i*.37+(id%7)*.13)%1;
      const size=Math.max(2,Math.min(5, Math.round(P.s*.11)));
      const px=Math.round(P.x-size/2),py=Math.round(P.y-u*size*.9);
      ctx.fillStyle='#552376';ctx.fillRect(px,py,size,size);
      ctx.fillStyle='#C687F3';ctx.fillRect(px+1,py+1,Math.max(1,size-2),Math.max(1,size-2));
      ctx.fillStyle='#F1DCFF';ctx.fillRect(px,py,1,1);
    }
  } finally { ctx.restore(); }
}
// Build each flame from horizontal pixel bands. Wind bends the tips more
// than the roots, with a delayed wave as heat rises through the flame.
function drawBattleFireTongues(ctx, view, area, elapsed, reduce, hostile) {
  const {x,z,radius}=area, id=Number.isFinite(area.id)?area.id:0;
  const death=hostile&&area.kind==='fire-death';
  const rect=radius==null;
  const count=rect?Math.min(reduce?6:14,Math.ceil(area.w*area.len)):death?(reduce?6:10):(reduce?5:8);
  const age=reduce?0:elapsed;
  const colors=hostile?['#6A1C10','#F94F28','#FFAC37','#FFE384']:['#82411B','#FA892E','#FFD162','#FFF3B6'];
  const wind=Math.sin(age*4+id)*.13;
  for(let i=0;i<count;i++){
    if(rect){
      const px=x+area.w*((i*.618+.5)%1-.5)*.84, pz=z+area.len*(.5-(i+.5)/count)*.84;
      if(!project(view,px,.02,pz))continue;
    }else{
      const angle=(id%17)*.37+i*Math.PI*2/count, r=radius*(i%3===0?.28:.74);
      if(!project(view,x+Math.cos(angle)*r,.02,z+Math.sin(angle)*r))continue;
    }
    const sx=Math.round(P.x),sy=Math.round(P.y);
    const phase=age*(8+i%4)+i*2.4+id;
    const size=Math.max(10,Math.min(27,P.s*((death?.83:hostile?.72:.50)+(i%3)*.12)));
    const h=Math.round(size*(.96+.19*Math.sin(phase)+.11*Math.sin(phase*1.63)));
    const width=size*(.31+.04*Math.cos(phase));
    for(let j=0;j<12;j++){
      const u=j/12, bottom=sy-Math.round(h*u), top=sy-Math.round(h*(j+1)/12);
      if(bottom===top)continue;
      const wave=Math.sin(phase-6*u);
      const mid=sx+Math.round(size*u*(wind+.19*wave));
      const half=width*(1-u)*(.7+.56*Math.sin(4*u)+.12*wave);
      for(let layer=0;layer<4;layer++){
        const span=Math.round(half-layer*size*.065);
        if(span<0)break;
        ctx.fillStyle=colors[layer];
        ctx.fillRect(mid-span,top,span*2+1,bottom-top);
      }
    }
    if(!reduce){
      const lift=(age*1.65+i*.618)%1;
      const d=lift<.55?2:1;
      ctx.fillStyle=colors[lift<.65?3:2];
      ctx.fillRect(sx+Math.round(size*(wind*lift+.16*Math.sin(phase*.5))),sy-Math.round(size*(.7+lift*.85)),d,d);
    }
  }
}
// Boss damage labels rise steadily on the center line instead of overlapping jitter.
export const bossDamageY = (anchorY,age) => anchorY - 12 - 42*age;
// Static, inward-pointing teeth near the hostile danger rim. All vertices
// are within the real world-circle, including the warning and reduced mode.
function drawEnemyFireRim(ctx,view,x,z,radius){
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4, pts=[];
    for(const [r,t] of [[.99,-.15],[.65,0],[.99,.15]]){
      if(!project(view,x+radius*r*Math.cos(a+t),.02,z+radius*r*Math.sin(a+t)))break;
      pts.push([P.x,P.y]);
    }
    if(pts.length!==3)continue;
    ctx.beginPath();ctx.moveTo(...pts[0]);ctx.lineTo(...pts[1]);ctx.lineTo(...pts[2]);ctx.closePath();
    ctx.fillStyle='#35141C';ctx.globalAlpha=.96;ctx.fill();
    ctx.strokeStyle='#FFAA88';ctx.globalAlpha=1;ctx.lineWidth=1;ctx.stroke();
  }
}
/** 불 좀비의 발자국과 사망 불: 실제 피해 원의 시작·종료를 그대로 표시한다.
 * 저사양에서도 위험 범위와 불꽃은 남기고, 아군 화염병 던지기 이벤트는 만들지 않는다. */
export function drawBattleEnemyFire(ctx, view, area, now, reduce=false) {
  if (now < area.from-area.warning || now > area.until) return;
  const {x,z,radius,from,warning}=area, active=now>=from;
  const progress=active?1:clamp(1-(from-now)/Math.max(warning,1e-6),0,1);
  ctx.save();
  try {
    if (!traceBattleGroundCircle(ctx,view,x,z,radius)) return;
    const death=area.kind==='fire-death';
    ctx.fillStyle=active?(death?'#61291C':'#AA2B1D'):'#E84226';
    ctx.globalAlpha=active?.84:.34+.2*progress; ctx.fill();
    ctx.strokeStyle=active?'#FF7347':'#FF5A36';ctx.globalAlpha=1;ctx.lineWidth=2;ctx.stroke();
    if (!active) {drawEnemyFireRim(ctx,view,x,z,radius);return;}
    if (traceBattleGroundPatch(ctx,view,x,z,radius,area.id,.87,reduce?0:(now-from)*6)) {
      ctx.fillStyle=death?'#D64321':FIRE_COL.lo;ctx.globalAlpha=reduce?.8:.74+.12*Math.cos((now-from)*Math.PI*4);ctx.fill();
    }
    if (traceBattleGroundPatch(ctx,view,x,z,radius,(area.id|0)+17,death?.56:.42,reduce?0:(now-from)*-8)) {
      ctx.fillStyle=death?'#FFD16A':'#FFBE53';ctx.globalAlpha=.64;ctx.fill();
    }
    ctx.globalAlpha=1;
    drawBattleFireTongues(ctx,view,area,now-from,reduce,true);
    drawEnemyFireRim(ctx,view,x,z,radius);
  } finally {ctx.restore();}
}
/** 아군 화염병은 차분한 청록 바닥, 밝은 금·크림색 가장자리와 낮은 불꽃으로 구별한다. 범위·수명은 BR의 실제 원이다. */
export function drawBattleAllyFire(ctx, view, area, now, reduce=false) {
  if (now < area.from || now > area.until) return;
  const {x,z,radius,from}=area;
  ctx.save();
  try {
    if (!traceBattleGroundCircle(ctx,view,x,z,radius)) return;
    ctx.fillStyle='#20575C';ctx.globalAlpha=.72;ctx.fill();
    ctx.strokeStyle='#FFF0BA';ctx.globalAlpha=1;ctx.lineWidth=2;ctx.stroke();
    if (traceBattleGroundPatch(ctx,view,x,z,radius,area.id,.77,reduce?0:(now-from)*6)) {
      ctx.fillStyle='#8A8751';ctx.globalAlpha=reduce?.62:.56+.1*Math.cos((now-from)*Math.PI*3);ctx.fill();
    }
    ctx.globalAlpha=1;
    drawBattleFireTongues(ctx,view,area,now-from,reduce,false);
  } finally {ctx.restore();}
}

/** Draw a clipped convex floor polygon with integer scanlines, like groundQuad.
 * Coordinates are caller-owned world positions inside a real hazard zone. */
function lavaFloorPoly(ctx,view,points){
  const near=view.camZ+1.5;
  if(points.every(([,z])=>z<=near))return;
  const p=[];
  for(const [x,z] of points){
    if(!project(view,x,.02,Math.max(z,near)))return;
    p.push([P.x,P.y]);
  }
  const lo=Math.max(0,Math.round(Math.min(...p.map(v=>v[1])))),hi=Math.min(view.h,Math.round(Math.max(...p.map(v=>v[1]))));
  for(let y=lo;y<hi;y++){
    const at=y+.5, xs=[];
    for(let i=0;i<p.length;i++){
      const [a,b]=p[i],[c,d]=p[(i+1)%p.length];
      if((b<=at&&d>at)||(d<=at&&b>at))xs.push(a+(c-a)*(at-b)/(d-b));
    }
    if(xs.length<2)continue;
    const l=Math.max(0,Math.round(Math.min(...xs))),r=Math.min(view.w,Math.round(Math.max(...xs)));
    if(r>l)ctx.fillRect(l,y,r-l,1);
  }
}
// Zone shapes are static and bounded. Cache only the geometry, never the heat
// phase or a canvas. Jittered nearest-site cells avoid the artificial tile grid.
const lavaCellCache=new Map();
function lavaCells(w,len,id){
  const key=w+':'+len+':'+id;
  if(lavaCellCache.has(key))return lavaCellCache.get(key);
  const nx=Math.max(1,Math.min(10,Math.round(w/1.15))),nz=Math.max(1,Math.min(10,Math.round(len/1.35)));
  const sites=[];
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const h=hashInt(id*131+i*17+j*7919);
    sites.push({h,x:(i+.16+(h&31)*.68/31)*w/nx,z:(j+.16+((h>>>5)&31)*.68/31)*len/nz});
  }
  const cells=sites.map(a=>{
    let points=[[0,0],[w,0],[w,len],[0,len]];
    for(const b of sites){
      if(a===b)continue;
      const dx=b.x-a.x,dz=b.z-a.z,k=(dx*dx+dz*dz)*.5;
      const d=([x,z])=>(x-a.x)*dx+(z-a.z)*dz-k;
      const next=[];
      for(let i=0;i<points.length;i++){
        const p=points[i],q=points[(i+1)%points.length],pd=d(p),qd=d(q);
        if(pd<=0)next.push(p);
        if((pd<=0)!==(qd<=0)){
          const t=pd/(pd-qd);next.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);
        }
      }
      points=next;
    }
    return {...a,points};
  });
  if(lavaCellCache.size>=32)lavaCellCache.delete(lavaCellCache.keys().next().value);
  lavaCellCache.set(key,cells);
  return cells;
}
/** Volcanic crust, crooked glowing fissures and molten pockets; the hostile
 * lava floor never uses the same texture as the friendly flame. No judgement
 * changes: every floor polygon is contained in the original zone rectangle. */
export function drawBattleLavaFloor(ctx,view,zn,time,reduce=false){
  if(!(zn.w>0&&zn.len>0&&zn.t>0))return;
  const {x,z,w,len}=zn, x0=x-w/2,x1=x+w/2,z0=z-len/2,z1=z+len/2;
  if(z1<view.camZ+1.6)return;
  const id=Number.isFinite(zn.id)?zn.id:0, phase=reduce?0:time,fade=clamp(zn.t/.5,0,1);
  const breathe=.5+.5*Math.sin(phase*2.2+id*1.7);
  const poly=(pts,col,alpha=1)=>{ctx.fillStyle=col;ctx.globalAlpha=alpha;lavaFloorPoly(ctx,view,pts);};
  const quad=(a,b,c,d,col,alpha)=>{if(b>a&&d>c)poly([[a,c],[b,c],[b,d],[a,d]],col,alpha);};
  ctx.save();
  try{
    quad(x0,x1,z0,z1,'#B63216',(.9+.1*breathe)*fade);
    // The flowing ground peeks through irregular fissures between several
    // polygonal obsidian plates. All paths are clipped to the original zone.
    for(const {h,x:cx,z:cz,points} of lavaCells(w,len,id)){
      if(points.length<3)continue;
      // Advect the hot front along the bed. Drift toward a cell vertex
      // by convex interpolation, keeping every layer inside its own cell.
      const flow=phase*3+cz*1.7+cx*.8;
      const surge=.5+.5*Math.sin(flow+.6*Math.sin(phase*2+cx));
      const corner=points[h%points.length], drift=.48*surge;
      const ax=cx+(corner[0]-cx)*drift, az=cz+(corner[1]-cz)*drift;
      const at=([px,pz],s=1)=>[x0+ax+(px-ax)*s,z0+az+(pz-az)*s];
      const shape=s=>points.map(p=>at(p,s)),heat=.5+.5*Math.sin(phase*2.4+(h&63));
      // Deep red cooling bed, orange fissures and hot yellow molten pockets.
      poly(shape(1),surge>.78?'#FFB32F':surge>.36?'#FF741C':'#D44113',fade);
      if(h%5===0){
        poly(shape(.72+.24*surge),'#FF7B21',(.78+.22*heat)*fade);
        poly(shape(.36+.34*surge),'#FFBF41',(.7+.3*heat)*fade);
        poly(shape(.1+.28*surge),'#FFECB0',(.5+.4*heat)*fade);
      }else{
        const shrink=.83+((h>>>8)&3)*.025-.24*surge;
        poly(shape(shrink+.06),'#B13C1B',fade);
        poly(shape(shrink),LAVA_COL.crust[1+(h%2)],fade);
        // Lit rock bevel, chosen from the far edge of each asymmetrical cell.
        for(let i=0;i<points.length;i++){
          const p=points[i],q=points[(i+1)%points.length];
          if((p[1]+q[1])*.5<cz+.025)continue;
          poly([at(p,shrink),at(q,shrink),at(q,shrink*.86),at(p,shrink*.86)],'#64402E',.92*fade);
        }
        // Small internal cracks branch toward actual cell corners, not in
        // repeated horizontal/vertical grid lines.
        if((h>>>12)%3!==0){
          const a=points[h%points.length],b=points[(h+2)%points.length],c=points[(h+3)%points.length];
          poly([at(a,.54),at(b,.16),at(c,.58),at(c,.47),at(b,.07),at(a,.46)],'#D6531F',fade);
          poly([at(a,.51),at(b,.15),at(c,.43),at(b,.10)],'#FF9B2E',(.42+.50*heat)*fade);
        }
        if((h>>>20)%4===0){
          const p=points[h%points.length],b=points[(h+1)%points.length],c=points[(h+2)%points.length];
          poly([at(p,.12),at(b,.08),at(c,.12),at(p,.19)],'#FFF09A',(.65+.32*heat)*fade);
        }
      }
    }
    // Strong, dark rock rim with a hot inset stripe: the drawn outer boundary
    // and the actual damaging rectangle are the same, even at reduced quality.
    const e=Math.min(.12,w/4,len/4),stripe=Math.min(.09,e);
    for(const [a,b,c,d] of [[x0,x1,z0,z0+e],[x0,x1,z1-e,z1],[x0,x0+e,z0,z1],[x1-e,x1,z0,z1]])
      quad(a,b,c,d,'#48180C',Math.max(.8,fade));
    for(const [a,b,c,d] of [[x0+e,x1-e,z0+e,z0+e+stripe],[x0+e,x1-e,z1-e-stripe,z1-e],[x0+e,x0+e+stripe,z0+e,z1-e],[x1-e-stripe,x1-e,z0+e,z1-e]])
      quad(a,b,c,d,'#FFAC43',.93);
  }finally{ctx.restore();}
}



/* 분대 대형(SIM 8 충돌 크기 + 합친 병사): 그린 무리 = 시뮬레이션의 분대 몸 — 줄마다 왼쪽 끝 그림의 왼쪽 가장자리가 −R, 오른쪽 끝이 +R,
   맨 앞줄 발이 +(SQUAD_DEPTH·R − FORM_IN), 맨 뒷줄 발이 −(SQUAD_DEPTH·R − FORM_IN). 옆 끝 그림들은 위아래로 이어져(틈 없이) 몸 옆을 덮는다.
   병력이 많으면 10·100·1000명을 한 장으로 합쳐 그린다(TIER) — 205명 = 100 한 장 + 10 열 장 + 병사 다섯(셀 수 있게).
   큰 단계가 앞줄(먼 쪽, 화면 위)에, 작은 단계가 뒷줄(영웅 쪽)에 — 단체 사진처럼 큰 그림이 작은 그림 뒤에 가리지 않는다.
   모두 순수 함수(병력·화면 배율만으로 정해진다 — tests/ar-product-rules/art.mjs가 검사한다). 그리기 상태(합치기·나누기 움직임)는 렌더러 안에 있다. */
// BG3 user-approved visual scale; never feed this into battleRadius or squad counts.
export const TROOP_ART_SCALE = 1.5;
export const FORM_IN = 0.08;
/* 합친 병사 단계 — 그림 크기(외곽선 포함 px)는 art.js 시트와의 약속(tests/ar-product-rules/art.mjs가 spriteBox로 검사한다). 닻은 아래 가운데 */
export const TIER = [
  { worth: 1, sheet: 'soldier', w: 14, h: 14, halfL: 7, halfR: 7, fps: 10, idleFps: 2 },
  { worth: 10, sheet: 'sq10', w: 18, h: 18, halfL: 9, halfR: 9, fps: 10, idleFps: 2 },
  { worth: 100, sheet: 'sq100', w: 22, h: 22, halfL: 11, halfR: 11, fps: 8, idleFps: 2 },
  { worth: 1000, sheet: 'sq1000', w: 30, h: 22, halfL: 15, halfR: 15, fps: 8, idleFps: 3 },
];
/* 채우기 기준(그림 폭 합 ÷ (줄 수 m0 × 몸 폭 W)): 모자라면(min 미만이거나 줄마다 두 장이 안 되면) 큰 단계부터 열 장으로 쪼개되 max를 넘지 않게.
   자릿수 그대로가 hard를 넘으면 낮은 단계부터 over까지 덜 그린다(어림 — 숫자 말풍선이 정확한 수). 이어 갈 때(nextComp)는 low~keep까지 봐준다(머뭇거림).
   rowH = 줄 간격 상한(px, 병사 키 14px보다 조금 작게 — 옆 끝 그림이 위아래로 틈 없이 이어진다). slack = 병사가 10 + slack명이 되어야 합친다(오가도 깜빡이지 않게) */
export const FORM_LIM = { min: 0.8, low: 0.7, max: 1.35, hard: 1.45, over: 1.2, keep: 1.65, rowH: 13.5, slack: 3 };
/* 60명 넘는 무리(몸 반지름 R3 이상)는 화면에서 납작해도 3줄 이상 — 2줄 자리(2W)에는 병사 아홉 + 10명 묶음 여섯(69명 = 15장)이 keep 안에 들지 않는다.
   100명 미만은 정확히 그려야 해서 69명은 그 15장뿐이라, 70명이 되면 열 명을 억지로 합치고 69명이면 다시 나눠 한 명 오갈 때마다 깜빡였다
   (망원 카메라·작은 화면 — 360×640에서 무리 깊이가 rowH 바로 아래). 예전 카메라에서는 60명부터 늘 3줄이었다 */
const R3 = radius(60) - 1e-9;
export const compSum = (c) => c[0] + 10 * c[1] + 100 * c[2] + 1000 * c[3];
export const compCount = (c) => c[0] + c[1] + c[2] + c[3];
export const compWidth = (c) => c[0] * TIER[0].w + c[1] * TIER[1].w + c[2] * TIER[2].w + c[3] * TIER[3].w;
/* 자릿수 그대로 나누기: 205 → [5, 0, 2, 0] (병사, 10, 100, 1000) */
export function greedyComp(n) {
  n = Math.max(0, Math.floor(n));
  return [n % 10, Math.floor(n / 10) % 10, Math.floor(n / 100) % 10, Math.floor(n / 1000)];
}
/* 대형 자리 크기(px): W = 옆 폭(2R), S = 맨 앞줄 발 ~ 맨 뒷줄 발의 화면 높이 = D·(vf + vb).
   ppm = 분대 자리의 m당 px(옆), vf·vb = 분대 가운데에서 앞(먼 쪽)·뒤(가까운 쪽)로 깊이 1m의 화면 높이(원근 — 뒤가 조금 크다),
   pb = 맨 뒷줄 깊이(−D)의 m당 px(없으면 ppm). m0 = 줄 간격이 rowH 이하가 되는 가장 적은 줄 수(2 이상, 60명부터 3 이상) — 채우기 기준의 줄 수 */
export function formGeom(R, ppm, vf, vb, pb) {
  const D = Math.max(0, SQUAD_DEPTH * R - FORM_IN);
  const f = vf > 0 ? vf : ppm * 0.6, b = vb > 0 ? vb : f;
  const S = D * (f + b);
  const m0 = Math.max(R >= Math.min(R3, radiusCap() - 1e-9) ? 3 : 2, 1 + Math.ceil(S / FORM_LIM.rowH - 1e-9));   // 개편 판은 몸이 좁아(radiusCap) 큰 무리도 R3에 못 닿는다 — 상한에 닿으면 3줄
  return { R, ppm, vf: f, vb: b, pb: pb > 0 ? pb : ppm, D, W: 2 * R * ppm, S, m0 };
}
/* 그림 수 하한: 줄마다 두 장 이상(한 장으로는 양옆 끝, 특히 앞 모서리에 닿지 못한다 — 큰 좀비는 모서리에서 문다). 셋뿐이면(3명) V자: 앞 가운데 하나, 뒤 둘
   (10명 넘는 V자는 몸이 넓어 앞 모서리가 빈다 — 12명 = 10 하나 + 병사 둘은 모서리에서 무는 좀비와 1px 떨어진다) */
export const needFor = (m) => 2 * m;
const capOf = (g) => g.m0 * g.W;
/* 성기면(lo 미만·줄마다 두 장이 안 되면) 쪼갠다: max를 넘지 않는 가장 큰 단계 하나를 열 장으로. 없는데 장 수가 모자라면 가장 작은 단계를 그래도 쪼갠다.
   strict(이어 가기)면 곧 다시 합쳐야 할 쪼개기(brittle)는 하지 않고 조금 성긴 채로 둔다 */
function fillUp(c, g, lo = FORM_LIM.min, strict = false) {
  const cap = capOf(g), L = FORM_LIM;
  for (let guard = 0; guard < 40; guard++) {
    const w = compWidth(c), N = compCount(c), need = needFor(g.m0);
    if (N >= need && w >= lo * cap) return c;
    // max 안에 드는 가장 큰 단계 — 다만 병사를 다 잃은 뒤 다음 나누기가 넘치는 것(1200 = 100×12: 한 명만 잃어도 100이 10으로, 10이 병사로)은 다음 단계를 먼저 본다
    // 아주 성기면(low 미만) hard까지 넘쳐도 쪼갠다(빈 줄보다 낫다). 병사가 10 + slack명 넘게 되는 쪼개기는(장 수가 모자랄 때 말고) 하지 않는다 — 곧 다시 합칠 것
    const hi = (w < L.low * cap ? L.hard : L.max) * cap;
    let t = 0, first = 0;
    // (이어 가기는 가장 작은 단계부터 — 덜 바뀌게)
    for (let i = 1; i < TIER.length && !t; i++) {
      const k = strict ? i : TIER.length - i;
      if (!c[k] || w + 10 * TIER[k - 1].w - TIER[k].w > hi || (!strict && k === 1 && c[0] + 10 >= 10 + L.slack && N >= need)) continue;
      if (!first) first = k;
      c[k]--; c[k - 1] += 10;
      if (!brittle(c, g)) t = k;
      c[k]++; c[k - 1] -= 10;
    }
    if (!t && !(strict && N >= need)) t = first;
    if (t < 1) {
      if (N >= need) return c;   // 더 쪼개면 너무 빽빽 — 조금 성긴 채로
      t = 1;
      while (t < TIER.length && !c[t]) t++;
      if (t >= TIER.length) return c;
    }
    c[t]--; c[t - 1] += 10;
    if (strict && N >= need) return c;
  }
  return c;
}
/* 병사를 다 잃고 한 명 더 잃으면(가장 작은 합친 병사를 줄줄이 나눠) keep을 넘는가 — 그때 나누기 하나가 합치기까지 부르지 않게 */
function brittle(c, g) {
  const d = c.slice();
  d[0] = -1;
  while (d[0] < 0) {
    let t = 1;
    while (t < TIER.length && !d[t]) t++;
    if (t >= TIER.length) return false;
    d[t]--; d[t - 1] += 10;
  }
  return compWidth(d) > FORM_LIM.keep * capOf(g);
}
/* 구성(순수 함수): 10명 미만은 병사 그대로. 자릿수 그대로(205 → 100 둘 + 병사 다섯)에서 채우기(FILL: 100 하나를 10 열로 → 100 + 10×10 + 5),
   자릿수 그대로가 hard를 넘으면 낮은 단계부터 덜 그린다(OVERFLOW, 0장은 없다). 결과 [병사, 10, 100, 1000] */
export function composeSquad(n, g) {
  n = Math.max(0, Math.floor(n));
  if (n < 10) return [n, 0, 0, 0];
  const c = greedyComp(n), cap = capOf(g), L = FORM_LIM;
  if (n >= 100 && compWidth(c) > L.hard * cap) {
    // 낮은 단계부터 한 장씩 빼 나가며 over 안에 든 것들 가운데 줄이 가장 깔끔한 것(그림 한 장당 비용 + 어림한 몫) — min 아래로 내려가면 그만
    let best = null, bs = Infinity;
    for (let t = 0; t < TIER.length;) {
      if (!c[t] || compCount(c) <= 1) { t++; continue; }
      c[t]--;
      const w = compWidth(c), N = compCount(c);
      if (w > L.over * cap || N < needFor(g.m0)) continue;
      const sc = formArrange(c, g).cost / N + 6 * (1 - compSum(c) / n);
      if (sc < bs) { bs = sc; best = c.slice(); }
      if (w < L.min * cap) break;
    }
    if (best) return best;
    return c;
  }
  return fillUp(c, g);
}
/* 이어 가기(머뭇거림 — 한 명씩 늘고 줄 때 합치기·나누기는 많아야 한 번, 늘 n이 움직인 쪽으로): 이전 구성에서 병사만 더하고 뺀다.
   잃을 때(n이 줄면)는 나누기만 — 병사가 모자라면 가장 작은 합친 병사 하나를 나누고(줄줄이 — 큰 그림 하나가 풀린다), 아주 성기면(low 미만) 하나 쪼갠다.
   얻을 때는 합치기만 — 10 + slack명이 되면(빽빽하면 11명, 넘치면 10명부터) 열 명을 하나로(합친 뒤가 min 이상이고 slack명 잃어도 되돌지 않을 때만, steady).
   더 못 합치는데 넘치면 새 병사를 그리지 않는다(어림 — 그린 합이 n을 거슬러 줄지 않게).
   어림 구성은: 얻을 때 처음부터 짠 것이 더 많고(정확하면 병사를 다 잃고 다음 나누기까지 버틸 때만 — brittle 아님: 잃는 흐름에 한 명 아물었다고
   정확하게 따라잡았다가 곧 다시 어림으로 떨어지지 않게) 또는 어림이 n의 0.9 아래면 바꾸고,
   잃을 때 어림 합이 n 이하면 그대로, 넘으면 그만큼 빼서 정확하게. 큰 변화(게이트 — 10명 넘게)는 처음부터. prevN = 이전 병력 */
export function nextComp(prev, prevN, n, g) {
  n = Math.max(0, Math.floor(n));
  if (n < 10) return [n, 0, 0, 0];
  if (!prev || prevN < 10 || Math.abs(n - prevN) > 9) return composeSquad(n, g);
  const L = FORM_LIM, cap = capOf(g), NT = TIER.length, need = needFor(g.m0), s = compSum(prev);
  const fits = (c) => compCount(c) >= need && compWidth(c) <= L.keep * cap;
  if (s !== prevN) {
    // 어림 구성
    if (n > prevN) {
      const f = composeSquad(n, g), fs = compSum(f);
      if (fs > s && (s < 0.9 * n || (fs === n && !brittle(f, g) && towards(prev, f, 1)))) return f;
      return fits(prev) ? prev.slice() : f;
    }
    if (n === prevN) {
      // 배율만 바뀜(보스전 카메라): 아직 쓸 만하면 그대로
      const f = composeSquad(n, g);
      return fits(prev) && compWidth(prev) >= L.low * cap && s >= 0.9 * compSum(f) ? prev.slice() : f;
    }
    if (s <= n) return fits(prev) ? prev.slice() : composeSquad(n, g);
    // 어림 합보다 적어졌다: 그만큼 빼서 정확하게(아래 잃을 때와 같이)
    prevN = s;
  }
  const c = prev.slice();
  if (n === prevN) {
    // 배율만 바뀜: 아직 쓸 만하면 그대로, 넘치면 합치고 성기면 쪼갠다
    if (fits(c) && compWidth(c) >= L.low * cap) return c;
    for (let t = 0; t < NT - 1 && compWidth(c) > L.keep * cap; t++) if (c[t] >= 10 && compCount(c) - 9 >= need) { c[t] -= 10; c[t + 1]++; }
    fillUp(c, g, L.low, true);
    return fits(c) ? c : composeSquad(n, g);
  }
  c[0] += n - prevN;
  if (n < prevN) {
    let ops = 0;
    while (c[0] < 0) {
      let t = 1;
      while (t < NT && !c[t]) t++;
      if (t >= NT) return composeSquad(n, g);
      c[t]--; c[t - 1] += 10;
      ops = 1;   // (줄줄이 나누기도 큰 그림 하나가 풀리는 한 번)
    }
    if (!ops) fillUp(c, g, L.low, true);
    if (compCount(c) < need) fillUp(c, g);
    if (fits(c)) return c;
    // 넘친다(병사 몇 명이 큰 그림 하나를 풀었다): 처음부터 짠 것이 합치기 없이 되면 그것, 아니면 낮은 단계부터 빼서(어림) — 그림이 빠지거나 나뉠 뿐
    const f = composeSquad(n, g);
    if (n < 100 || towards(prev, f, -1)) return f;
    for (let t = 0; t < NT && compWidth(c) > L.max * cap; t++) while (c[t] && compWidth(c) > L.max * cap && compCount(c) > need) c[t]--;
    return fits(c) && compSum(c) >= 0.9 * compSum(f) ? c : f;
  }
  // 얻을 때: 합치기 하나(가장 작은 단계부터 — 10 + slack명, 빽빽하면 11명), 그래도 넘치면 더(10명부터 — 큰 무리는 한 명 잃어도 되돌지 않는 것만)
  const merge = (t, force) => {
    if (c[t] < 10 || compCount(c) - 9 < need) return false;
    if (!force && !(c[t] >= 10 + L.slack || (c[t] >= 11 && compWidth(c) > L.max * cap))) return false;
    c[t] -= 10; c[t + 1]++;
    if ((force && n < 100) || ((force || compWidth(c) >= L.min * cap) && steady(c, g, force ? 1 : L.slack))) return true;
    c[t] += 10; c[t + 1]--;
    return false;
  };
  for (let t = 0; t < NT - 1; t++) if (merge(t, false)) break;
  for (let t = 0; t < NT - 1 && compWidth(c) > L.keep * cap; t++) if (merge(t, true)) t = -1;
  if (compCount(c) < need) fillUp(c, g);
  if (fits(c)) return c;
  // 넘친다: 새 병사는 그리지 않는다(어림 — 그린 합이 그대로, 한 명 잃으면 다시 정확)
  return n >= 100 && fits(prev) ? prev.slice() : composeSquad(n, g);
}
/* 구성 a → b가 한쪽으로만 바뀌는가: dir < 0이면 나누기·빼기만(큰 단계에서 작은 단계로), dir > 0이면 합치기·더하기만 */
function towards(a, b, dir) {
  const s3 = a[3] - b[3], s2 = a[2] - b[2] + 10 * s3, s1 = a[1] - b[1] + 10 * s2;
  return dir < 0 ? s1 >= 0 && s2 >= 0 && s3 >= 0 : s1 <= 0 && s2 <= 0 && s3 <= 0;
}
/* k명 잃어도 나누기가 일어나지 않는가(병사가 k명 넘게 있고, 장 수·채우기가 버틴다) — 합친 직후 몇 명 잃었다고 바로 되돌지 않게
   (잃는 흐름에 한 명 아물었다고 합쳤다가 곧 다시 나누지 않게: 보통 합치기는 slack명, 넘쳐서 하는 합치기는 한 명) */
function steady(c, g, k) {
  return c[0] >= k && compCount(c) - k >= needFor(g.m0) && compWidth(c) - k * TIER[0].w >= FORM_LIM.low * capOf(g);
}

/* 줄 나누기: 큰 단계부터 늘어놓은 것(ts)을 앞줄부터 m줄로 자른다(DP — 줄 비용 합이 가장 작게). 줄마다 두 장 이상(셋뿐이면 V자 — 앞줄 한 장).
   줄 비용: 그림마다 가린 몫(옆 이웃 + 뒷줄), 빈틈(큰 그림 사이 구멍으로 작은 그림이 보이면 크게), 단계가 섞일수록, 좌우가 어긋나면 크다.
   m은 m0 ~ m0+2 가운데(빽빽한 작은 무리는 줄을 늘린다) */
function seqOf(comp) {
  const ts = [];
  for (let t = TIER.length - 1; t >= 0; t--) for (let i = 0; i < comp[t]; i++) ts.push(t);
  return ts;
}
/* 줄 안 자리: 큰 단계가 가운데(대장 자리), 나머지는 가운데에서 바깥으로 번갈아. 짝수 줄의 가운데 두 자리는 줄마다 왼쪽·오른쪽을 번갈아 먼저(한쪽으로 쏠려 보이지 않게) */
function rowOrder(grp, r) {
  const k = grp.length, c = (k - 1) / 2, idx = [];
  for (let j = 0; j < k; j++) idx.push(j);
  idx.sort((a, b) => Math.abs(a - c) - Math.abs(b - c) || (r & 1 ? b - a : a - b));
  const row = new Array(k);
  for (let j = 0; j < k; j++) row[idx[j]] = grp[j];
  return row;
}
/* 줄 비용 표 준비(O(1)로 재게): 폭 누적합, 단계가 바뀌는 자리 */
function costPrep(ts, W) {
  const N = ts.length, pre = new Float64Array(N + 1), chg = [];
  for (let i = 0; i < N; i++) { pre[i + 1] = pre[i] + TIER[ts[i]].w; if (i && ts[i] !== ts[i - 1]) chg.push(i); }
  return { ts, W, pre, chg };
}
function rowCost(cp, a, b, v, last) {
  const ts = cp.ts, k = b - a, sum = cp.pre[b] - cp.pre[a], wa = sum / k;
  // 그림마다 가린 몫: 옆(안쪽 이웃이 위에 그려진다 — 가운데 하나만 빼고) + 아래(뒷줄 그림이 솟아 덮는다, 줄 간격 v)
  const o = k > 1 ? (sum - cp.W) / (k - 1) : 0;
  const hh = Math.max(0, o) / wa;
  const hv = last ? 0 : Math.max(0, TIER[ts[b]].h - v) / TIER[ts[a]].h;
  const hid = 1 - (1 - hh) * (1 - hv);
  let cost = (k - 1) * (hid / 0.35) ** 2 + (hv / 0.35) ** 2;
  // 빈틈(줄이 성기다): 이웃 사이 틈이 그림 폭의 반을 넘으면 크게. 틈으로 뒷줄의 작은 그림이 보이면 더(양옆만 크고 안은 작아 보인다)
  if (o < 0) {
    const gp = -o / wa;
    cost += (k - 1) * ((gp / 0.7) ** 2 + 20 * Math.max(0, gp - 0.5) ** 2) * (last ? 1 : 1 + 2 * Math.max(0, ts[a] - ts[b]));
    if (!last && ts[a] > ts[b] && gp > 0.35) cost += 50;   // 큰 그림 사이 구멍으로 작은 그림 — 거의 하지 않는다
  }
  if (k === 1) cost += 2;
  if (ts[a] !== ts[b - 1]) {
    cost += 1.0 * (ts[a] - ts[b - 1]);
    // 가운데부터 둘씩 양옆에 놓으니, 단계가 짝 한가운데서 바뀌면 좌우가 어긋난다(홀수 줄은 짝수 자리, 짝수 줄은 홀수 자리)
    for (const q of cp.chg) if (q > a && q < b && ((q - a) & 1) === (k & 1 ? 0 : 1)) { cost += 8; break; }
  }
  return cost;
}
function splitBest(cp, m, S) {
  const N = cp.ts.length, v = m > 1 ? S / (m - 1) : 0;
  // best[r·(N+1) + i] = 앞에서 r줄로 ts[0..i)를 나눈 가장 작은 비용
  const best = new Float64Array((m + 1) * (N + 1)).fill(Infinity), from = new Int16Array((m + 1) * (N + 1)).fill(-1);
  best[0] = 0;
  for (let r = 1; r <= m; r++) {
    const minK = r === 1 && N === 3 ? 1 : 2, base = (r - 1) * (N + 1), cur = r * (N + 1);
    for (let i = 0; i < N; i++) {
      const b0 = best[base + i];
      if (b0 === Infinity) continue;
      for (let j = r === m ? N : i + minK; j <= N; j++) {
        if (N - j < 2 * (m - r)) break;
        const c = b0 + rowCost(cp, i, j, v, r === m);
        if (c < best[cur + j] - 1e-12) { best[cur + j] = c; from[cur + j] = i; }
      }
    }
  }
  const tot = best[m * (N + 1) + N];
  if (tot === Infinity) return null;
  const sizes = [];
  for (let r = m, j = N; r > 0; r--) { const i = from[r * (N + 1) + j]; sizes.unshift(j - i); j = i; }
  return { sizes, cost: tot };
}
function sizesCost(cp, sizes, S) {
  const m = sizes.length, v = m > 1 ? S / (m - 1) : 0;
  let c = 0, i = 0;
  for (let r = 0; r < m; r++) {
    if (sizes[r] < (r || cp.ts.length !== 3 ? 2 : 1)) return Infinity;
    c += rowCost(cp, i, i + sizes[r], v, r === m - 1); i += sizes[r];
  }
  return i === cp.ts.length ? c : Infinity;
}
/* 구성 → 줄 배치 { rows: [[단계, …] 앞줄부터], sizes, key, cost }. prev(이전 배치)가 같은 구성이고 아직 쓸 만하면(비용 차이 0.3 안) 그대로 —
   화면 배율이 조금씩 바뀌어도(보스전 카메라) 줄이 들썩이지 않게 */
export function formArrange(comp, g, prev) {
  const ts = seqOf(comp), N = ts.length, ck = comp.join(',');
  if (N === 0) return { rows: [], sizes: [], key: ck + '|', cost: 0, comp: ck };
  if (N <= 2) return { rows: [ts.slice()], sizes: [N], key: ck + '|' + N, cost: 0, comp: ck };
  const cp = costPrep(ts, g.W);
  let best = null;
  for (let m = g.m0; m <= g.m0 + 2; m++) {
    if (N < (N === 3 ? 3 : needFor(m))) break;
    const sp = splitBest(cp, m, g.S);
    if (!sp) continue;
    const cost = sp.cost + 0.15 * (m - g.m0);
    if (!best || cost < best.cost - 1e-9) best = { sizes: sp.sizes, cost };
  }
  if (!best) best = { sizes: [N], cost: 99 };   // (없는 경우 — 안전하게 한 줄)
  if (prev && prev.comp === ck && prev.sizes && prev.sizes.length >= g.m0 && prev.sizes.length <= g.m0 + 2) {
    const pc = sizesCost(cp, prev.sizes, g.S) + 0.15 * (prev.sizes.length - g.m0);
    if (pc <= best.cost + 0.3) best = { sizes: prev.sizes, cost: pc };
  }
  const rows = [];
  for (let r = 0, i = 0; r < best.sizes.length; i += best.sizes[r++]) rows.push(rowOrder(ts.slice(i, i + best.sizes[r]), r));
  return { rows, sizes: best.sizes, key: ck + '|' + best.sizes.join('.'), cost: best.cost, comp: ck };
}
/* 줄 안 가운데 자리(px, 분대 가운데 기준): 양 끝 그림이 ±W/2에 닿고 겹침(또는 틈)은 고르게. 결과 = 이웃 겹침(px) */
function rowXs(row, W, out) {
  const k = row.length;
  if (k === 1) { out[0] = 0; return 0; }
  let sum = 0;
  for (const t of row) sum += TIER[t].w;
  const o = (sum - W) / (k - 1);
  let x = -W / 2 + TIER[row[0]].halfL;
  out[0] = x;
  for (let j = 1; j < k; j++) { x += TIER[row[j - 1]].halfR + TIER[row[j]].halfL - o; out[j] = x; }
  return o;
}
const FORM_XS = [], FORM_YS = new Float64Array(64), FORM_GAP = new Float64Array(64);
/* 줄 높이(px, 맨 앞줄 발 0 ~ 맨 뒷줄 발 S): 고르게. 다만 전차 줄 바로 뒤(가까운 쪽)가 전차 없는 줄이면 그 사이를 TANK_GAP까지 더 띄운다 —
   줄 간격 13px이면 뒷줄 그림이 전차 키(22px)의 40%를 덮어 몸통·궤도가 숨고 별 단 돔만 남는다(분대장 철모처럼 보인다). 1/3쯤만 가리게.
   뒷줄 옆 끝 그림 키보다는 작게(옆이 위아래로 이어지게), 다른 줄 간격은 고른 것의 0.75배까지만 줄인다 */
export const TANK_GAP = 16;
const hasTank = (row) => row.indexOf(3) >= 0;
function rowYs(rows, S) {
  const m = rows.length, ys = FORM_YS, gap = FORM_GAP, v = m > 1 ? S / (m - 1) : 0;
  ys[0] = 0;
  if (m < 2) return ys;
  let nT = 0, sumT = 0;
  for (let r = 0; r + 1 < m; r++) {
    gap[r] = 0;
    if (!hasTank(rows[r]) || hasTank(rows[r + 1])) continue;
    const nx = rows[r + 1], edge = Math.min(TIER[nx[0]].h, TIER[nx[nx.length - 1]].h) - 1;
    gap[r] = Math.max(v, Math.min(TANK_GAP, edge));
    nT++;
  }
  if (nT && nT < m - 1) {
    const lim = (S - (m - 1 - nT) * 0.75 * v) / nT;
    for (let r = 0; r + 1 < m; r++) if (gap[r]) { gap[r] = Math.max(v, Math.min(gap[r], lim)); sumT += gap[r]; }
  } else nT = 0;
  const gO = nT ? (S - sumT) / (m - 1 - nT) : v;
  for (let r = 1; r < m; r++) ys[r] = ys[r - 1] + (nT && gap[r - 1] ? gap[r - 1] : gO);
  ys[m - 1] = S;
  return ys;
}
/* 깊이 z(분대 기준, z ≤ 0)의 m당 px — 1/px는 깊이에 대해 곧은 줄(바늘구멍 사진기) */
const ppmAt = (g, z) => (g.D > 0 && z < 0 ? 1 / (1 / g.ppm + (z / -g.D) * (1 / g.pb - 1 / g.ppm)) : g.ppm);
/* 뒷줄 옆 끝을 맞출 몸 끝(px): 단계 t 그림 키 1/4 높이의 깊이에서 잰 R */
const edgeAt = (g, z, t) => g.R * ppmAt(g, Math.min(0, z + TIER[t].h / (4 * g.vb)));
/* 자리(m, 분대 가운데 기준) — 정확한 배율로 매 프레임 다시 잰다. 줄은 화면에서 고르게(원근: 앞쪽 vf, 뒤쪽 vb). out[i] = { t, x, z, r, j }.
   가운데보다 뒤(가까운 쪽) 줄은 원근으로 화면에서 넓어지는데, 키 큰 그림(중장갑·전차)은 머리가 가운데 깊이까지 솟는다 — 그 줄의 옆 끝은 그림 키 1/4 높이의
   깊이에서 잰 몸 끝(R·그 깊이의 배율)에 맞춘다: 옆 한가운데서 무는 좀비가 그림 머리에 너무 깊이 파묻히지 않고(5px 안), 뒤 모서리도 비지 않게(tests/ar-product-rules/art.mjs) */
export function formPositions(arr, g, out = []) {
  if (arr.loose) return bg3LoosePositions(arr, g, out);
  if (arr.crowd) return crowdPositions(arr, g, out);
  const rows = arr.rows, m = rows.length, xs = FORM_XS, ys = rowYs(rows, g.S);
  let n = 0;
  for (let r = 0; r < m; r++) {
    const row = rows[r];
    rowXs(row, g.W, xs);
    let z = 0;
    if (m > 1) {
      const y = ys[r] - g.D * g.vf;   // 분대 가운데 기준 화면 아래쪽(+)
      z = y <= 0 ? -y / g.vf : -y / g.vb;
      if (r === 0) z = g.D;
      if (r === m - 1) z = -g.D;
    }
    let kL = 1 / g.ppm, kR = kL;
    if (z < 0 && row.length > 1) {
      const pr = ppmAt(g, z), half = g.W / 2;
      const hl = TIER[row[0]].halfL, hr = TIER[row[row.length - 1]].halfR;
      kL = (edgeAt(g, z, row[0]) - hl) / (half - hl) / pr;
      kR = (edgeAt(g, z, row[row.length - 1]) - hr) / (half - hr) / pr;
    }
    for (let j = 0; j < row.length; j++) {
      const o = out[n] || (out[n] = { t: 0, x: 0, z: 0, r: 0, j: 0 });
      o.t = row[j]; o.x = xs[j] * (xs[j] < 0 ? kL : kR); o.z = z; o.r = r; o.j = j; o.scale = 1;
      // Keep the legacy plan exact for defense and small squads. Crowd staggering lives only in crowdPositions.
      n++;
    }
  }
  out.length = n;
  return out;
}
/* Runner crowd presentation: keep the visual slot count independent of camera/quality.
   The legacy weighted composition remains authoritative for bullet appearance.
   Crowd slots are silhouettes, NOT additive troop values: ordinary escorts can
   coexist with a main-sized rank even when the visual sum exceeds n. HUD remains exact.
   Rows are ordered far (screen top) to near (screen bottom); the near row is the
   readable front, the penultimate row is a rank showcase, the rear packs densely. */
/* 병종 등장 강화(본대 일시 화력)가 켜져 있으면 그 항목(남은 시간·단계) — 엔진이 준 값을 읽기만 한다 */
/* 산탄 한 사격이 어느 쪽에서 터졌는지: 부채꼴은 바깥으로만 벌어지므로 탄의 진행 방향(dx)이 쏜 쪽을 그대로 담는다.
   지금 분대 자리와 견주면 낮은 프레임에서 옆으로 움직일 때 좌우가 뒤집힌다. 돌려주는 값은 분대 중심 기준 -1·0·1 */
export const shotgunSide = (dxSum, n) => (n > 0 && Math.abs(dxSum / n) > .004 ? Math.sign(dxSum) : 0);
// 산탄 탄알의 색: 병종 등장 강화와 금탄은 본대의 다른 탄처럼 금빛이 먼저고, 그다음이 탄종
export const shotgunTracerLook = ({ammo, gold, boost}) => ({
  trail: boost || gold ? GOLD_BULLET : (ammo ? AMMO_COL[ammo] : null) ?? '#f59a37',
  head: boost ? '#FFFFFF' : '#fff9d5', rim: boost?.rim ?? null, len: boost?.len ?? 1,
});
/** 지금 켜져 있는 병사 강화 효과(없으면 null). */
export const troopBoost = (s) => ((s.phase === 'run' || s.phase === 'arena') && s.timedMods?.find((m) => m.promotion && m.left > 0)) || null;
export function crowdArrange(n, g, artScale = 1, promotionRanks = false) {
  n = Math.max(0, Math.floor(n));
  const baseCap = Math.min(43, Math.max(12, 12 + Math.floor(g.R * 13)));
  const cap = Math.max(12, Math.floor(baseCap / artScale));
  const count = Math.min(n, cap, 12 + Math.ceil(Math.max(0, n - 12) * .45 / artScale));
  // Restore main-like growth cues BEFORE the crowd fills. Slot count stays unchanged.
  const c = [count, 0, 0, 0];
  for (const [t, cost, fraction] of [[3,1000,.07],[2,100,.17],[1,10,.32]]) {
    const eligible = !promotionRanks || n >= TROOP_PROMOTION_TRIAL[t-1].threshold;
    const slots = Math.floor(count * fraction);
    c[t] = eligible ? Math.min(promotionRanks?Math.max(1,slots):slots, Math.floor(n / (promotionRanks?TROOP_PROMOTION_TRIAL[t-1].threshold:cost))) : 0;
    c[0] -= c[t];
  }
  const ranks=seqOf([0,c[1],c[2],c[3]]);
  const foot=Array(c[0]).fill(0), front=[], showcase=[];
  // Use a fixed reference width (320px phone logical projection) for row roles.
  // Count, tier, and row topology do not fluctuate as the boss lens moves.
  const frontCount=Math.min(count,Math.max(2,Math.min(5,Math.floor((2*g.R*14.4+2)/(14*artScale)))));
  const featured=ranks.length?ranks.shift():null;
  const footCount=Math.min(foot.length,frontCount-(featured===null?0:1));
  for(let i=0;i<footCount;i++)front.push(foot.pop());
  if(featured!==null) front.splice(front.length>1?1:front.length,0,featured);
  const showcaseCount=Math.min(ranks.length,Math.max(2,frontCount-1));
  for(let i=0;i<showcaseCount;i++)showcase.push(ranks.shift());
  // Protect the front two rows from crowding. All additional troops go into rear rows.
  const rear=[...ranks,...foot], rearRows=Math.max(1,Math.min(5,Math.ceil(rear.length/Math.max(1,Math.floor(9/artScale)))));
  const rows=[];
  for(let r=0,i=0;r<rearRows;r++){
    const k=Math.floor(rear.length/rearRows)+(r<rear.length%rearRows?1:0);
    if(k){rows.push(rowOrder(rear.slice(i,i+k),r));i+=k;}
  }
  if(showcase.length)rows.push(rowOrder(showcase,rows.length));
  if(front.length)rows.push(front);
  const sizes=rows.map(row=>row.length),ck=c.join(',');
  return {crowd:true,comp:ck,count,cap,scale:1,artScale,rows,sizes,frontCount:front.length,
    showcaseCount:showcase.length,key:'crowd:'+ck+'|'+rows.map(row=>row.join('.')).join('/'),cost:0};
}
function crowdPositions(arr,g,out) {
  const m=arr.rows.length, hasShow=arr.showcaseCount>0, artScale=arr.artScale??1;
  const rearCount=m-1-(hasShow?1:0);
  let n=0;
  // Reserve the near depth for readable rows rather than dividing it equally.
  // Ground anchors stay inside the legacy collision footprint.
  for(let r=0;r<m;r++){
    const row=arr.rows[r], k=row.length, isFront=r===m-1, isShow=hasShow&&r===m-2;
    const u=isFront?1:isShow?.53:rearCount<=1?0:(r/(rearCount-1))*(hasShow?.30:.50);
    const y=g.S*u-g.D*g.vf;
    const z=m<=1?0:r===0?g.D:isFront?-g.D:y<=0?-y/g.vf:-y/g.vb;
    const pr=g.D>0?1/(1/g.ppm+(z/-g.D)*(1/g.pb-1/g.ppm)):g.ppm;
    const left=-Math.max(0,g.R-TIER[row[0]].halfL*artScale/pr);
    const right=Math.max(0,g.R-TIER[row[k-1]].halfR*artScale/pr);
    const step=k>1?(right-left)/(k-1):0;
    for(let j=0;j<k;j++){
      const p=out[n]||(out[n]={t:0,x:0,z:0,r:0,j:0,scale:1});
      // Dense rows stagger; front row remains evenly spaced. A lone showcased rank
      // uses a side lane rather than hiding directly behind the featured center rank.
      const stagger=!isFront&&k>2?(r%2?1:-1)*step*.30*Math.sin(Math.PI*j/(k-1)):0;
      const solo=isShow?Math.max(0,g.R-TIER[row[j]].halfR*artScale/pr)*.85:0;
      p.t=row[j];p.x=k>1?left+step*j+stagger:solo;p.z=z;p.r=r;p.j=j;p.scale=1;
      n++;
    }
  }
  out.length=n;return out;
}
/* HD3 on-screen body only: keep the established loose columns and show at most
   three rows without packing more sprites shoulder-to-shoulder. The battle
   still uses the full troop count, collision footprint and fixed hero/special slots. */
const BG3_BODY_ROWS = 3;
/* 차량(트랙터·전차)이 있는 V3 부대: 전차가 앞장서고 트랙터가 뒤따르며, 차량 사이사이와 뒤를 병사가 채운다.
   줄마다 지금 화면에 실제로 투영된 폭으로 채운다: 차량끼리는 겹치지 않고, 이웃한 병사는 어깨(PACK_SHOULDER)까지만 겹친다.
   둘이 못 서는 좁은 화면(320px 보스전)에서는 그 줄에 차량을 한 대만 세운다. 크기는 native actor 8프레임 불투명 영역(논리 px).
   표시 전용 — 병력·탄 구성·판정 폭은 읽거나 바꾸지 않는다 */
export const BODY_ART_W = Object.freeze([9.7, 9.7, 15.7, 20]);
export const BODY_ART_H = Object.freeze([18, 18, 19.3, 24.7]);
export const PACK_SHOULDER = 4.5;
const PACK_SNUG = 2.2;   // 줄을 더 채울 때 이웃끼리 허용하는 겹침(px)
/* widths: 앞줄부터 줄마다 실제 폭(px) */
export function packVehicleRows(c, widths) {
  const left = c.slice(), rows = [], foot0 = BODY_ART_W[0];
  for (let r = 0; r < BG3_BODY_ROWS; r++) {
    const last = r === BG3_BODY_ROWS - 1, cars = [], foot = [], width = widths[r];
    let sum = 0;
    const over = (k) => (sum + k * foot0 - width) / Math.max(1, cars.length + k - 1);   // 병사 k명이 설 때 이웃끼리 겹치는 폭
    // 전차는 앞줄에만: 좁아서 못 선 전차가 트랙터 뒤로 밀려나지 않게 한다
    if (!last) for (let t = r ? 2 : 3; t >= 2; t--) while (left[t] > 0 && cars.length < 2) {
      const w = BODY_ART_W[t];
      // 둘째 차량은 1px 더 남을 때만: 직전 줄 구성을 1px까지 지켜도(bg3LooseArrange) 두 차량이 겹치지 않는다
      if (sum + w + cars.length > width || (cars.length && (sum + w + foot0 - width) / 2 > PACK_SHOULDER)) break;
      cars.push(t); left[t]--; sum += w;
    }
    // 차량 둘 사이에는 병사를 세운다(앞줄 1명, 둘째 줄은 들어가면 2명). 마지막 줄은 여섯까지 어깨를 맞댄다
    const between = cars.length > 1 ? r + 1 : last ? 6 : 1;
    // 앞줄은 기관총병부터. 마지막 줄에는 두 병종을 섞어 둘 다 보이게 한다
    while (left[0] + left[1] > 0) {
      const t = left[1] > 0 && (!last || left[0] === 0 || foot.length % 2) ? 1 : left[0] > 0 ? 0 : 1;
      if (over(foot.length + 1) > (foot.length < between ? PACK_SHOULDER : PACK_SNUG)) break;
      foot.push(t); left[t]--;
    }
    // 차량은 바깥 자리: 둘이면 양 끝, 하나면 줄마다 번갈아 — 가운데는 대장·보병 자리
    const row = cars.length > 1 ? [cars[0], ...foot, cars[1]] : cars.length ? (r & 1 ? [...foot, cars[0]] : [cars[0], ...foot]) : foot;
    if (row.length) rows.push(row);
  }
  return rows;
}
/* 줄 사이를 병사로 메워 부대가 한 덩어리로 보이게 한다: 선두 차량 바로 뒤 넷, 둘째 줄 뒤 셋을 가운데부터 고르게.
   두 줄의 가운데 깊이에 선다. 줄을 다 채우고 남은 병력 몫 안에서만. 실제로 그릴지는 fillerShown이 화면 간격으로 정한다 */
const PACK_FILL = [4, 3];
const FILL_STEP = BODY_ART_W[0] * .8;
export function packFillers(rows, c) {
  const left = c.slice(), fill = [];
  for (const row of rows) for (const t of row) left[t]--;
  for (let r = 0; r + 1 < rows.length; r++) for (let j = 0; j < PACK_FILL[r]; j++) {
    const t = left[1] > 0 && (r === 0 || left[0] <= 0) ? 1 : 0;
    if (left[t] <= 0) return fill;
    fill.push({ t, r, j, o: j - (PACK_FILL[r] - 1) / 2 }); left[t]--;
  }
  return fill;
}
/* 줄 사이 병사를 그릴지: 이웃한 두 줄의 실제 화면 간격으로 정한다(평균 간격이 아니다).
   up = 앞줄 발끝까지, down = 뒷줄 발끝까지(px). cars = 앞줄 차량 [{x, t}](px). was = 직전에 그렸는가(경계에서 깜빡이지 않게 여유를 둔다).
   - 뒷줄이 바로 붙어 있으면 머리끝만 나오니 뺀다
   - 어깨보다 깊이 겹치는 앞 차량의 몸을 1/3 넘게 가리면 뺀다 */
export function fillerShown(x, up, down, cars, was = false) {
  if (down < (was ? 5.5 : 6.5)) return false;
  for (const v of cars) {
    if ((BODY_ART_W[0] + BODY_ART_W[v.t]) / 2 - Math.abs(x - v.x) <= PACK_SHOULDER) continue;
    if (BODY_ART_H[0] - up > BODY_ART_H[v.t] * (was ? .36 : .33)) return false;
  }
  return true;
}
/* 줄마다 실제 투영 폭(px, 앞줄부터) */
const packWidths = g => Array.from({ length: BG3_BODY_ROWS }, (_, r) => {
  const d = g.D * g.vf - r * g.S / (BG3_BODY_ROWS - 1);
  return 2 * g.R * bg3PPM(g, d >= 0 ? d / g.vf : d / g.vb);
});
export function bg3LooseArrange(n,g,comp,artScale=1,promotionRanks=false,prev=null) {
  const crowd=n>12?crowdArrange(n,g,artScale,promotionRanks):null;
  const c=crowd?crowd.comp.split(',').map(Number):comp;
  if(crowd&&promotionRanks&&c[2]+c[3]>0){
    // 보스 카메라가 천천히 빠지는 동안 경계에서 자리가 왔다 갔다 하지 않게, 폭이 1px 안에서만 다르면 직전 줄 구성을 지킨다.
    const widths=packWidths(g),same=x=>x.map(row=>row.join('.')).join('/')===prev.rowKey;
    let rows=packVehicleRows(c,widths);
    if(prev?.packed&&prev.source===crowd.comp&&!same(rows))for(const d of [-.5,.5,-1,1]){
      const near=packVehicleRows(c,widths.map(w=>w+d));
      if(same(near)){rows=near;break;}
    }
    const kept=[0,0,0,0];
    const fill=packFillers(rows,c);
    for(const row of rows)for(const t of row)kept[t]++;
    for(const f of fill)kept[f.t]++;
    const ck=kept.join(','),count=compCount(kept);
    return {crowd:true,loose:true,packed:true,source:crowd.comp,rowKey:rows.map(r=>r.join('.')).join('/'),comp:ck,count,cap:count,scale:1,artScale,columns:Math.max(...rows.map(r=>r.length)),rows,fill,
      sizes:rows.map(r=>r.length),key:'bg3-pack:'+ck+'|'+rows.map(r=>r.join('.')).join('/')+'|'+fill.map(f=>f.t+'@'+f.r+'.'+f.j).join('/'),cost:0};
  }
  const originalCount=compCount(c),columns=Math.max(1,Math.ceil(Math.sqrt(originalCount))),rows=[];
  const limit=columns*BG3_BODY_ROWS;
  if(crowd&&originalCount>limit){
    // Trim decorative infantry first, but keep some silhouettes in the near row.
    // If ranks alone exceed the budget, retain larger tiers ahead of gunners.
    const infantry=Math.min(c[0],Math.ceil(columns/2));
    let rankRoom=limit-infantry;
    for(let t=TIER.length-1;t>=1;t--){
      c[t]=Math.min(c[t],rankRoom);
      rankRoom-=c[t];
    }
    c[0]=infantry+rankRoom;
  }
  const ts=seqOf(c),count=ts.length;
  // Redistribute the short final row so a lone soldier never forms a tail.
  const depth=Math.ceil(count/columns);
  for(let r=0,i=0;r<depth;r++){
    const k=Math.floor(count/depth)+(r<count%depth?1:0);
    rows.push(rowOrder(ts.slice(i,i+k),r));i+=k;
  }
  const ck=c.join(',');
  return {crowd:true,loose:true,comp:ck,count,cap:crowd?Math.min(crowd.cap,limit):count,scale:1,artScale,columns,rows,
    sizes:rows.map(r=>r.length),key:'bg3-loose:'+ck+'|'+rows.map(r=>r.join('.')).join('/'),cost:0};
}
// Hold the leading row and widen only in screen depth. When the visible bottom
// HUD covers part of the road, compress the expansion rather than existing depth.
export function bg3FormationDepthScale(frontY, rearY, limitY) {
  const depth = rearY - frontY;
  return depth > 0 ? clamp((limitY - frontY) / depth, 1, 3.8) : 1;
}
// Taper only the added depth: first gaps are wider, rear gaps tighter, and the
// front/rear endpoints stay at the uniform layout's positions.
export function bg3FormationFootY(y, frontY, rearY, scale) {
  if (scale === 1 || y <= frontY) return y;
  const depth = rearY-frontY;
  if (depth <= 0) return y;
  const distance = y-frontY, t = clamp(distance/depth,0,1);
  const expanded = y+(scale-1)*distance*(1+.45*(1-t));
  // Fade/remap can briefly leave a soldier beyond the new rear row. Never add
  // space below the expanded rear edge, and never pull an old soldier forward.
  return Math.min(expanded,Math.max(y,frontY+depth*scale));
}
function bg3LoosePositions(arr,g,out) {
  const m=arr.rows.length,columns=arr.columns,stepY=m>1?g.S/(m-1):g.S;
  let n=0;
  for(let r=0;r<m;r++){
    const row=arr.rows[r],k=row.length;
    const y=m>1?r*stepY:g.D*g.vf;
    const z=y<=g.D*g.vf?(g.D*g.vf-y)/g.vf:(g.D*g.vf-y)/g.vb;
    const pr=bg3PPM(g,z);
    if(arr.packed){
      // 양 끝 그림을 몸 폭에 맞추고 그 사이 틈(좁은 화면에서는 겹침)을 고르게 나눈다.
      let sum=0;
      for(const t of row)sum+=BODY_ART_W[t];
      const W=2*g.R*pr,gap=k>1?(W-sum)/(k-1):0;
      let x=k>1?-W/2:-sum/2;
      for(let j=0;j<k;j++){
        const p=out[n]||(out[n]={}),w=BODY_ART_W[row[j]],car=row[j]>=2;
        p.t=row[j];p.x=(x+w/2)/pr;p.z=z;p.r=r;p.j=j;p.scale=1;
        p.stepX=w/pr;p.stepY=stepY;p.solo=false;p.artScale=1;p.keep=true;p.fill=false;p.half=w/2;p.jx=car?0:.12;p.jy=car?.06:.26;
        x+=w+gap;n++;
      }
      continue;
    }
    let half=0;
    for(const t of row)half=Math.max(half,TIER[t].halfL,TIER[t].halfR);
    half*= (arr.artScale??1)/pr;
    const span=Math.max(0,g.R-half);
    const stepX=columns>1?2*span/(columns-1):0;
    for(let j=0;j<k;j++){
      const p=out[n]||(out[n]={});
      p.t=row[j];p.x=(j-(k-1)/2)*stepX;p.z=z;p.r=r;p.j=j;p.scale=1;
      p.stepX=stepX;p.stepY=stepY;p.solo=arr.count<=1;p.artScale=arr.artScale??1;
      // 어깨가 닿는 줄은 옆 흔들림을 줄여 둘이 한 몸으로 붙지 않게 한다(앞뒤 흔들림은 그대로).
      p.keep=false;p.fill=false;p.half=0;p.jx=stepX*pr<BODY_ART_W[0]*p.artScale?.16:.46;p.jy=.46;
      n++;
    }
  }
  if(arr.packed)for(const f of arr.fill){
    const y=(f.r+.5)*stepY,d=g.D*g.vf-y,p=out[n]||(out[n]={});
    p.t=f.t;p.x=f.o*FILL_STEP/g.ppm;p.fill=true;p.z=d>=0?d/g.vf:d/g.vb;p.r=f.r+.5;p.j=f.j;p.scale=1;
    p.stepX=BODY_ART_W[0]/g.ppm;p.stepY=stepY;p.solo=false;p.artScale=1;p.keep=true;p.half=BODY_ART_W[f.t]/2;p.jx=.12;p.jy=.16;n++;
  }
  out.length=n;return out;
}
function bg3PPM(g,z) {
  return g.D>0?1/(1/g.ppm+(z/-g.D)*(1/g.pb-1/g.ppm)):g.ppm;
}
/* Fixed per-unit noise: up to +/- 0.23 of one grid step (less where shoulders already touch), independent of depth-sort order.
   Clamp the ground anchor and the sprite side edges to the existing footprint.
   Jitter uses no RNG state, timer, or camera-dependent hash. */
export function bg3LooseTarget(p,g,id,out={}) {
  if(p.solo){out.x=p.x;out.z=p.z;return out;}
  const nx=(hashInt(id*2+17)/4294967296-.5)*(p.jx??.46);
  const ny=(hashInt(id*2+18)/4294967296-.5)*(p.jy??.46);
  const y0=g.D*g.vf-p.z*(p.z>=0?g.vf:g.vb);
  const y=clamp(y0+ny*p.stepY,0,g.S),d=g.D*g.vf-y;
  const z=d>=0?d/g.vf:d/g.vb,pr=bg3PPM(g,z);
  const artScale=p.artScale??1;
  const left=-Math.max(0,g.R-(p.half||TIER[p.t].halfL*artScale)/pr),right=Math.max(0,g.R-(p.half||TIER[p.t].halfR*artScale)/pr);
  out.x=clamp(p.x+nx*p.stepX,left,right);out.z=z;return out;
}
// Reserve one presentation-only slot directly behind a forward hero in dense formations.
export function heroClearSlot(positions, n, hero) {
  if (n < 50 || !(hero?.offsetZ > 0) || !positions.length) return -1;
  let front = -Infinity;
  for (const p of positions) front = Math.max(front, p.z);
  let best = -1, center = Infinity;
  for (let i = 0; i < positions.length; i++) {
    const p = positions[i];
    if (p.z < front - 1e-7 || p.keep) continue;   // 차량이 있는 부대는 비우지 않는다: 대장은 앞줄보다 앞에 서서 발끝만 겹친다
    const d = Math.abs(p.x);
    if (d < center - 1e-7 || (Math.abs(d-center) <= 1e-7 && best >= 0 && p.t < positions[best].t)) {
      best = i; center = d;
    }
  }
  return best;
}
/* 특수병 자리: 무리 맨 뒤 바로 뒤 양쪽(분대 폭 안), 셋째는 왼쪽 자리 한 줄 뒤(영웅과 안 겹치게). 영웅은 그 뒤 가운데 */
export function slotPos(q, i, R, qx) {
  const back = q.z - SQUAD_DEPTH * R - 0.35;
  const side = 0.55 * R + 0.4;
  if (i === 0) return { x: qx - side, z: back };
  if (i === 1) return { x: qx + side, z: back };
  if (i === 3) return { x: qx + side, z: back - 0.75 };   // 넷째 자리(무한모드 유물 — 화염병이 있는 판에서만 찬다): 셋째의 오른쪽
  return { x: qx - side, z: back - 0.75 };
}
// Stable visual lanes only. L2 still emits from the actual squad source; never
// use these positions in runtime targeting, attribution or casualties.
const SPECIAL_ROW = Object.freeze({flame:[.98,.45],rocket:[.66,1.12],medic:[.92,-.29],sniper:[.82,-.96]});
// 차량이 줄 바깥에 서는 부대(packed)에서는 특수병을 왼쪽 옆줄로 한 걸음 빼 전차 뒤에 묻히지 않게 한다(표시만).
const SPECIAL_SIDE_GAP = 0.42;
export function bg3SpecialSlotPos(q, i, R, qx, kind = q.sp?.[i]?.k, packed = false) {
  const lane = SPECIAL_ROW[kind];
  if (!lane) return slotPos(q, i, R, qx);
  if (packed) return {x:qx-R-SPECIAL_SIDE_GAP,z:q.z+lane[1]*Math.max(.9,R)};
  const [left, depth] = lane;
  // Stagger both pairs on the left shoulder, not outside the formation.
  return {x:qx-left*R,z:q.z+depth*Math.max(.9,R)};
}
// BG3 helper consumes only a newly projected real basic projectile from the lead hero.
export function bg3NewHeroShots(bullets, heroId, priorIds) {
  const ids=new Set(); let fired=0;
  for(const b of bullets){
    if(b.source!=='hero'||b.ability!=='l2ability:ally-basic-'+heroId)continue;
    ids.add(b.id);
    if(!priorIds.has(b.id))fired++;
  }
  return {ids,fired};
}
// Projected engine offset is the source of truth; legacy/title previews retain their old rear position.
export const heroZ = (q, R, h) => q.z + (Number.isFinite(h?.offsetZ) ? h.offsetZ : -R - 0.7);
// Keep support leads on the left of the rear row, with the same longitudinal
// attack origin as before. Legacy and fixed defense keep the central draw lane.
export const bg3HeroDrawX = (qx, R, h) => h?.offsetZ < 0 ? qx - .46 * R : qx;
export const bg3HeroDrawZ = (q, R, h) => h?.offsetZ < 0
  ? Math.min(heroZ(q, R, h), q.z - SQUAD_DEPTH * R - .36) - .9
  : heroZ(q, R, h);
// Anchor the visible rear lead to the drawn body (which can have its own
// stretched depth), then keep the lead's feet out of the fixed HUD.
export function bg3RearHeroFootY(preferredY, bodyRearY, hudTopY, cssPer) {
  if (!Number.isFinite(bodyRearY) || !(cssPer > 0)) return preferredY;
  return Math.min(hudTopY - 7/cssPer, Math.max(preferredY,bodyRearY + 24/cssPer));
}
// Rear escorts share a single ordered row, moving with the formation.
// Clamp the entire row as one group near the edge or fixed skill control;
// never search individual alternate positions (which caused teleporting).
export function supportEscortSlots(count,cx,foot,viewW,floor,cssPer,skill=null,cell=22,spriteTop=24,spriteBottom=2) {
  if (!(count>0&&cssPer>0&&Number.isFinite(cx)&&Number.isFinite(foot))) return [];
  const gap=3,pad=2,clearance=Math.max(gap,Math.ceil(6/cssPer));
  const rowWidth=count*cell+(count-1)*gap;
  const bottomLimit=Math.floor(floor-Math.max(spriteBottom+1,7/cssPer));
  let y=Math.floor(Math.min(bottomLimit,foot)),min=pad,max=viewW-pad-rowWidth,factor=1;
  if(skill){
    // Prefer a permanently clean rear band below the full live skill
    // rectangle (button, toggle and labels), not merely below its centre.
    const below=Math.ceil(skill.bottom+clearance+spriteTop);
    if(below<=bottomLimit)y=Math.max(y,below);
    else {
      // No vertical clearance: reserve one horizontal lane for the entire
      // row, including the widest/most asymmetric art's full footprint.
      const lanes=[
        [pad,Math.min(viewW-pad,Math.floor(skill.left-clearance))],
        [Math.max(pad,Math.ceil(skill.right+clearance)),viewW-pad],
      ].filter(([l,r])=>r>l).sort((a,b)=>(b[1]-b[0])-(a[1]-a[0]));
      if(lanes.length){
        const [l,r]=lanes[0];
        factor=Math.min(1,(r-l)/rowWidth);
        min=l;max=r-rowWidth*factor;
      }else{
        // Full-width overlay: place the row entirely above it rather than
        // drawing sprites under a control.
        y=Math.min(y,Math.floor(skill.top-clearance-spriteBottom));
      }
    }
  }
  const width=rowWidth*factor,half=cell*factor/2;
  const x0=clamp(Math.round(cx-width/2),min,Math.max(min,max));
  return Array.from({length:count},(_,i)=>({x:x0+half+i*(cell+gap)*factor,y,factor}));
}
/* 총구 불꽃 차례(순수 함수): 차례 ph(0, 1, 2…)인 그림이 60Hz 프레임 f60에 쏘는가 — 주기 period마다 한 번, 차례가 이어진 그림들은
   서로 다른 프레임에 쏜다(한 프레임에 많아야 ⌈쏘는 수/주기⌉). 낮은 품질(low)은 짝수 프레임만, 그림마다 주기 두 배로 한 번(모두 쏜다) */
// Visual origin only: attach the first visible body tracer to a real front-row
// muzzle, then converge to its existing BR trajectory. No simulation input.
export function bodyTracerOrigin(muzzles,x,y,z,ppm,near) {
  let anchor=null;
  for(const m of muzzles) if(!anchor||Math.abs(m.x-x)<Math.abs(anchor.x-x)) anchor=m;
  const scale=Math.max(1,ppm);
  return {rank:anchor?.t??0,z,dx:near&&anchor?(anchor.x-x)/scale:0,
    dy:near&&anchor?(anchor.y-1-y)/scale:0,anchored:!!(near&&anchor)};
}
export function bodyTracerPoint(origin,x,y,z,ppm) {
  const blend=origin.anchored?clamp(1-Math.max(0,z-origin.z)/5,0,1):0;
  return {x:Math.round(x+origin.dx*ppm*blend),y:Math.round(y+origin.dy*ppm*blend),blend};
}
// 총구에서 출발한 탄 그림이 실제 줄로 모이는 정도(m). 총구에서 lean, LEAN_REACH부터는 0 — 반대편으로 넘어가지 않는다.
export const LEAN_REACH = 24;
export function muzzleLean(lean, travelled) {
  return lean * clamp(1 - Math.max(0, travelled) / LEAN_REACH, 0, 1);
}
/* 탄을 겹쳐 그리는 순서: 본대(0) → 특수병(1) → 영웅(2). 시설 탄은 본대와 같은 층 */
export const shotLayer = (b) => b.source === 'hero' ? 2 : b.source === 'special' ? 1 : 0;
/* 한 탄은 한 프레임에 한 구간에서만 그린다: behind = 보스 뒤, launch = 부대보다 먼저(갓 나간 본대 탄), air = 부대 다음.
   특수병·영웅 탄은 늘 air라 가까이에서도 본대 탄 위에 남는다 */
export const shotPass = (b, z, plane, shotPlane) => z > plane ? 'behind' : shotLayer(b) === 0 && z < shotPlane ? 'launch' : 'air';
export function muzzleOn(f60, ph, period, low) {
  if (low) return (f60 & 1) === 0 && (((f60 >> 1) + ph) % period) === 0;
  return ((f60 + ph) % period) === 0;
}

/** 전투 화면 전체를 캔버스에 그리는 도구를 만든다. */
export function createRenderer(cvs, opt = {}) {
  const ctx = cvs.getContext('2d', { alpha: false });
  const nativeHD3=opt.bg3Native===true||opt.bg3Pilot===true;
  const productVfx=opt.productVfx===true&&!opt.bg3Pilot;
  const vfxApi=opt.bg3Vfx??(productVfx?PRODUCT_VFX_API:null);
  const fxSheets=createFxSheets();   // 영웅·공용 효과가 함께 쓰는 도트 장면 창고(메모리 상한 하나)
  const commonFx=vfxApi?createCommonFx(fxSheets):null;   // 공용 피격·폭발·파워업 도트 장면. 저사양(bg3Fx 없음)은 원래 그림을 쓴다
  const vfxBinding=vfxApi?.createVfxBinding(undefined,{heroSheet:true,sheet:commonFx})??null;
  let bg3Fx=opt.bg3Pilot?vfxBinding:null;
  let bg3Muzzles=0,productVfxCost=0;
  const heroVfx=createHeroVfx(fxSheets);
  function selectVfx(s){
    if(!productVfx)return;
    const active=productVfxActive(s,quality)?vfxBinding:null;
    if(active!==bg3Fx){vfxBinding?.reset();bg3Fx=active;}
  }
  /* 병종별 탄(표시 전용). 적 탄(자홍)·예고(빨강)·저격(하늘)·독침(연두)과 겹치지 않는 색만 쓴다.
     보병 = 노란 짧은 탄 · 기관총 = 주황 긴 예광탄 · 트랙터 = 민트 쌍발탄(흰색은 차선과 헷갈린다) · 전차 = 포탄 */
  const BODY_SHOT=Object.freeze([
    {body:'#FFE05A',head:'#FFF3A6',tail:'#D98A2B',len:1,w:1},
    {body:'#FF8A1C',head:'#FFF0B8',tail:'#E8501C',len:1.9,w:2},
    {body:'#5CF5A8',head:'#EFFFF4',tail:'#1FA873',len:1.25,w:2,twin:true},
  ]);
  const bg3Anchors=new Map(),bodyFrontMuzzles=[],bodyTracerOrigins=new Map();
  let shotFrame=0,bodyTracersDrawn=0,bodyTracersAnchored=0,bossDamageAnchor=null;
  const view = makeView();
  const screen = { w: 0, h: 0, col: 0 };
  /* BT-HD01 전투 HD 원본(pix/hd-sheets.js — 납품 SSOT의 승인 binding에서 생성): 고화질에서 2배 원본을 줄이지 않고 논리 크기로 찍는다.
     ?hd=0 이면 끈다(예전 도트만 — 개발용 비교). 원본이 없거나 못 불러도 그 시트만 예전 도트 */
  const hdParam = (() => { try { return typeof location !== 'undefined' ? new URLSearchParams(location.search).get('hd') : null; } catch { return null; } })();
  // opt.hdSource: 개발 검수(Test Lab ?std=1 — BT-S03 표준 스프라이트를 실제 전투에 겹쳐 본다)만 쓴다. 제품은 넘기지 않아 늘 아래 기본 원본
  const hdSrc = opt.hdSource || createHDSource(undefined, { enabled: hdParam !== '0' });
  const previewBoss = opt.bg3Pilot ? opt.previewBoss || {} : {};
  const pixelGrid = opt.pixelGrid || null;
  const actorArtScale = pixelGrid ? 1 : TROOP_ART_SCALE;
  const nativeGroup = name => pixelGrid?.regionOf?.(name) || biomeGroup(name);
  const pixelShown = new Set();
  const pixelReady = (name) => name && atlas.isHD(name) ? name : null;
  const specialPixel = (kind) => pixelReady(pixelGrid?.army[
    specialArt(kind)?.world.id ?? (kind === 'mg' ? 'machine-gunner' : '')]);
  const foePixel = (kind) => pixelReady(pixelGrid?.foes[kind]);
  const foeLook = (look) => look ? pixelReady(pixelGrid?.foeLooks?.[look]) : null;
  const notePixel = (name) => { if (name) pixelShown.add(name); };
  const previewAliases = Object.fromEntries(Object.values(previewBoss).map(({sheet,base})=>[sheet,base]));
  if((bg3Fx||productVfx)&&hdSrc.get('bg3_shotgun_soldier'))previewAliases.bg3_shotgun_soldier='soldier';
  const shape=pixelGrid?.layout??Object.fromEntries(Object.entries(pixelGrid?.sheets||{}).map(([name,s])=>[name,{cell:s.frames[0][2],n:s.frames.length,s:s.s}]));
  const nativeGrid=Object.fromEntries(Object.entries(shape).map(([name,src])=>{
    const w=src.cell/src.s-2,h=w;
    const logical=Array.from({length:h},(_,y)=>y===h-1?'x'+'.'.repeat(w-1):'.'.repeat(w));
    return [name,{pal:{x:'#241d24'},frames:Array.from({length:src.n},()=>logical),flash:true}];
  }));
  const specialIcons = new Map();
  const atlas = createAtlas({ groupOf: nativeGroup, hd: hdSrc, previewAliases, nativeGrid,
    specialIcon: kind => specialIcons.get(specialArt(kind)?.kind) });   // 지역 시트는 지역마다 제 페이지에(오래 안 간 지역을 통째로 비운다)
  // Optional Test Lab skin only; cached once, never changes gate geometry or labels.
  const gateRail = opt.gateRail ? atlas.rasterRec('lab:gate-rail',opt.gateRail,true) : null;
  const labFacilities = opt.labFacilityRasters ? new Map(Object.entries(opt.labFacilityRasters()).map(([key,raster]) =>
    [key,atlas.rasterRec('lab:facility:'+key,()=>raster,true)])) : null;
  const facilityArt = new Map();
  for(const id of FACILITY_ART_IDS) for(let lv=1;lv<=3;lv++){
    const key=id+':'+lv;
    facilityArt.set(key,atlas.rasterRec('facility:'+key,()=>facilityRaster(id,lv),true));
  }
  atlas.flush();
  const font = createFont(atlas);
  const ground = createGround();
  let BW = 0, BH = 0, VW = 0, VH = 0, K = 1, dpr = 1, cssPer = 1, cssW = 0, cssH = 0;
  const foeGuideRects=[];let trackFoeGuide=false;
  function foeGuideBox(id){return clearestFoeGuideBox(foeGuideRects,id,cssW,cssH);}
  let liveHud=false,bossHudAnchor=null,countHudAnchor=null;   // countHudAnchor: 부대 숫자 칸의 CSS 자리(되살릴 병력을 그 밑에 붙인다)
  /** 길 위의 자리(가운데 x·z, 폭 w, 키 h — m)가 지금 화면에서 차지하는 네모(CSS px). 카메라 밖이면 null. */
  function screenBox({x,z,w=1,h=1}){
    if(!project(view,x-w/2,0,z))return null;
    const left=P.x*cssPer,bottom=P.y*cssPer;
    if(!project(view,x+w/2,0,z))return null;
    const right=P.x*cssPer;
    return project(view,x,h,z)?{left,right,top:P.y*cssPer,bottom}:null;
  }
  function setLiveHud(on){const next=!!on;if(next!==liveHud){liveHud=next;bossHudAnchor=null;dirty=true;}}
  let img = null, u32 = null, pixelScale = 1;
  const groundView = makeView();
  let quality = 'high';
  let shakeOn = true;
  let preview = false;
  let frozenSet = false;
  let cardOn = false;
  let hudCss = null;
  let dirty = true;
  const fieldScenery = nativeHD3 ? createFieldScenery(() => { dirty = true; }) : null;
  const fieldSceneDrawn = new Set(), fieldFacilityDrawn = new Set();
  // Load the one head sheet for field badges and small HUD/gate/reward icons.
  const cageHeadArt = typeof Image === 'function' ? new Image() : null;
  let roleHeadsReady = false;
  const headReady = new Promise(resolve => {
    if (!cageHeadArt) { resolve(false); return; }
    cageHeadArt.decoding = 'async';
    cageHeadArt.onerror = () => resolve(false);
    cageHeadArt.onload = () => {
      if (cageHeadArt.naturalWidth !== Object.keys(SPECIAL_ART).length*CAGE_HEAD_CELL ||
          cageHeadArt.naturalHeight !== CAGE_HEAD_CELL) { resolve(false); return; }
      roleHeadsReady = true;
      try {
        const scratch = mkCanvas(9,9), g = scratch.getContext('2d',{willReadFrequently:true});
        g.imageSmoothingEnabled = true;
        for (const id of Object.keys(SPECIAL_ART)) {
          const art = specialArt(id), raster = new Raster(9,9);
          g.clearRect(0,0,9,9);
          g.drawImage(cageHeadArt,art.head.x,0,CAGE_HEAD_CELL,CAGE_HEAD_CELL,0,0,9,9);
          const rgba = g.getImageData(0,0,9,9).data;
          for (let i=0;i<81;i++) {
            const j=i*4;
            if (rgba[j+3] >= 70) raster.a[i] = '#'+((1<<24)|(rgba[j]<<16)|(rgba[j+1]<<8)|rgba[j+2]).toString(16).slice(1);
          }
          if (raster.count()) specialIcons.set(art.kind,outline(raster,OUT));
        }
        scratch.width = scratch.height = 1;
      } catch { /* Invalid canvas read must not block battle or leave a loading promise. */ }
      dirty = true;
      resolve(true);
    };
    const src = productImageByPath('assets/battle-art/env/' + CAGE_HEAD_IMAGE);
    if (!src) { resolve(false); return; }
    cageHeadArt.src = new URL(src, new URL('../', import.meta.url)).href;
  });
  const captiveArt = typeof Image === 'function' ? new Image() : null;
  if (captiveArt) {
    captiveArt.decoding = 'async';
    captiveArt.onload = () => { dirty = true; };
    const src = productImageByPath(SPECIAL_CAPTIVE_SHEET.path);
    if (src) captiveArt.src = new URL(src, new URL('../', import.meta.url)).href;
  }
  const fieldArt = createFieldArt(nativeHD3 && hdParam !== '0' && opt.bg3FieldArt !== false, () => { dirty = true; });
  /* 움직임 줄이기: 켜고 끄는 것을 바로 따른다(T10) */
  let reduce = false, nativeReduce = false, ignoreDeviceMotion = false;
  function refreshDeviceMotion() {
    reduce = deviceMotionReduced(ignoreDeviceMotion, nativeReduce);
    if (reduce) trauma = 0;
    dirty = true;
  }
  function setDeviceMotionOverride(ignore) {
    ignoreDeviceMotion = ignore === true;
    refreshDeviceMotion();
  }
  try {
    const mq = deviceMotionQuery();
    if (mq) {
      nativeReduce = !!mq.matches;
      reduce = deviceMotionReduced(ignoreDeviceMotion, nativeReduce);
      const onMq = e => { nativeReduce = !!e.matches; refreshDeviceMotion(); };
      if (mq.addEventListener) mq.addEventListener('change', onMq); else if (mq.addListener) mq.addListener(onMq);
    }
  } catch { /* 없는 환경 */ }
  const RENDERING = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('image-rendering', 'pixelated') ? 'pixelated'
    : typeof CSS !== 'undefined' && CSS.supports && CSS.supports('image-rendering', 'crisp-edges') ? 'crisp-edges' : '-webkit-optimize-contrast';

  /* 굽기는 모두 쉬는 틈에(부팅 중 긴 작업 없이). 글자·아이콘(닫힌 집합)을 먼저, 그다음 자주 쓰는 시트, 나머지.
     준비(ready)가 끝난 뒤에는 그리는 중에 아틀라스에 굽는 일이 없다(T1·T7). */
  // Reuse the existing painted front portraits (same 3x3 order as settlementart).
  // Downsample once to the established 32x32 face cell, including the 1px border.
  // No new image requests in a battle frame, no changes to the simulation.
  const paintedFaces = new Map();
  const portraitReady = new Promise((resolve) => {
    if (typeof Image !== 'function') { resolve(false); return; }
    const image = new Image();
    image.onload = () => {
      try {
        const ids = ['mungchi', 'bori', 'nabi', 'fox', 'penguin', 'cat', 'sprite', 'newt', 'puppy'];
        if (image.naturalWidth !== 576 || image.naturalHeight !== 576) { resolve(false); return; }
        ids.forEach((id, slot) => {
          const c = mkCanvas(32, 32), g = c.getContext('2d');
          g.fillStyle = OUT; g.fillRect(0, 0, 32, 32);
          g.imageSmoothingEnabled = true;
          g.imageSmoothingQuality = 'high';
          g.drawImage(image, (slot % 3) * 192, Math.floor(slot / 3) * 192, 192, 192, 1, 1, 30, 30);
          paintedFaces.set(id, { img: c, sx: 0, sy: 0, w: 32, h: 32 });
        });
        dirty = true;
        resolve(true);
      } catch { paintedFaces.clear(); resolve(false); }
    };
    image.onerror = () => resolve(false);
    image.src = PORTRAITS_SRC;
  });
  function faceRecord(id, art, frame = 0) {
    return paintedFaces.get(id) || atlas.get(art.portrait, frame);
  }
  let readyResolve;
  const ready = new Promise((r) => { readyResolve = r; });
  {
    const first = ['soldier', 'sq10', 'sq100', 'sq1000', 'grunt', 'flash', 'spark', 'puff', 'coin', 'runner', 'flag'];
    const tasks = [
      ...font.prebakeTasks(GLYPH_PAIRS),
      () => { for (const k of Object.keys(ICONS)) atlas.icon(k); },
      ...first,
      ...Object.keys(SHEETS).filter((n) => !first.includes(n) && !BIOME_ONLY.has(n)),
      ...Object.keys(previewAliases),
      ...(pixelGrid?.lazy ? pixelGrid.boot() : Object.keys(nativeGrid)),
    ];
    // HD 원본(작은 PNG 몇 장, 오프라인 캐시)을 먼저 받아 처음부터 HD로 굽는다 — 늦으면(HD_WAIT) 예전 도트로 굽고, 다 오면 그 시트만 쉬는 틈에 다시 굽는다
    const hdBoot = hdSrc.load(hdSrc.boot());
    const HD_WAIT = 1500;
    Promise.race([hdBoot, new Promise((r) => setTimeout(r, HD_WAIT))]).then(() => {
      atlas.bakeIdle(tasks, () => { portraitReady.then(() => { readyResolve(true); idleAfterReady(); }); });
    });
    Promise.all([hdBoot, ready]).then(([names]) => { if (names.length) atlas.refresh(names, () => { dirty = true; }); });
  }
  ensureJua();
  /* 지역 시트(좀비 옷·보스·길가 소품)는 그 지역에 가기 전에 쉬는 틈에 굽는다(부팅 때 여섯 보스를 다 굽지 않게 — 보스 하나 ≈ 0.75M px).
     부를 곳: 시작(이어 할 레벨), 레벨 카드(prepareRun), 이긴 결과 화면(다음 레벨). 한 지역씩 차례로(두 굽기가 한 틈을 나눠 먹지 않게).
     그리는 쪽은 아직 없으면 기본 시트로 그리거나(좀비·보스) 비워 둔다(소품) — 그리는 중에는 굽지 않는다(lateBakes = 0).
     오래 안 간 지역 비우기(무한모드는 구간마다 지역이 바뀌어 30구간이면 여섯 지역을 다섯 번 돈다): 지역 그림은 BIOME_KEEP개만 들고, 새 지역을 굽기 직전에
     가장 오래 안 쓴 지역(지금 그리는 지역은 빼고)을 통째로 비운다(createBiomeCache — 페이지 ≤ 공용 3장 + BIOME_KEEP장, 예전에는 다 돌면 8장).
     셋: 지금 지역 + 미리 굽는 다음 지역 + 하나 더(이어하기가 다음·지금 지역을 차례로 부를 때 아직 앞 판 지역을 그리고 있어도 다음 지역이 밀려나지 않게) */
  const BIOME_KEEP = 3;
  const biomeCache = createBiomeCache(atlas, BIOME_KEEP, { ready, sheetsOf: bid=>[...biomeSheets(bid),...(pixelGrid?.byBiome?.(bid)??[])], groupOf: nativeGroup, now: () => curBid, before: (names) => Promise.race([hdSrc.load(names), new Promise((r) => setTimeout(r, 1500))]) });   // 원본이 멈춰도 지역 굽기를 막지 않는다
  let touchedBid = '';
  /* 지역 원경·중경·도로 판(AP-BT P02~P06): 그 지역을 처음 준비하거나 그릴 때 한 번 받아 땅에 건넨다. 오기 전·못 받으면 예전 지형 */
  const envAsked = new Map(), envReady = new Map();
  let farPilot = null, farPilotAsked = false;
  function wantFarPilot(b) {
    if (nativeHD3 || b.terrainArt !== 'sand-pass' || farPilotAsked || typeof Image !== 'function') return;
    farPilotAsked = true;
    const img = new Image(); img.decoding = 'async';
    img.onload = () => { farPilot = img; dirty = true; };
    const src = productImage('product.assets.town.story-p01-pass');
    if (src) img.src = src;
  }
  function drawFarPilot(b) {
    if (!farPilot || b.terrainArt !== 'sand-pass' || !atlas.hdOn || quality === 'low') return;
    const horizon = Math.max(0, Math.min(BH, view.horizon + view.shakeY));
    if (horizon < 8) return;
    const im = farPilot, sw = im.naturalWidth * 0.90, sh = Math.min(im.naturalHeight * 0.40, sw * horizon / BW);
    if (!(sw > 0 && sh > 0)) return;
    const x = im.naturalWidth * 0.05 + clamp(camX * im.naturalWidth * 0.004, -im.naturalWidth * 0.045, im.naturalWidth * 0.045);
    ctx.save(); ctx.globalAlpha = 0.85; ctx.imageSmoothingEnabled = true;
    ctx.drawImage(im, x, 0, sw, sh, 0, 0, BW, horizon);
    const fade = ctx.createLinearGradient(0, horizon * 0.82, 0, horizon);
    fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(1, b.fog);
    ctx.globalAlpha = 1; ctx.fillStyle = fade; ctx.fillRect(0, horizon * 0.82, BW, horizon * 0.18); ctx.restore();
  }
  function wantEnv(b) {
    const k = b && b.terrainArt;
    if (!k || !hdSrc.hasEnv(k)) return;
    if (!envAsked.has(k)) envAsked.set(k, hdSrc.loadEnv(k).then((env) => { if (!env) return; envReady.set(k, env); if (atlas.hdOn) ground.setEnv(k, env); dirty = true; }));
    return envAsked.get(k);
  }
  let nativeCommon=null;
  const prepBiome = (bid) => {
    wantEnv(BIOME[bid]);
    if(pixelGrid?.lazy&&!nativeCommon)nativeCommon=Promise.all([ready,hdSrc.load([...pixelGrid.common(),...(pixelGrid.walks?.()??[]),...(pixelGrid.looks?.()??[])])])
      .then(([,names])=>{if(names.length)atlas.bakeIdle(names,()=>{dirty=true;},true);});
    const prepared=biomeCache.prep(bid);
    // A slow first request may pass the biome deadline. Once its scoped atlas
    // exists, refresh the fallback cells without baking other regions again.
    const pendingNative=pixelGrid?.byBiome?.(bid);
    if(pendingNative?.length)Promise.all([prepared,hdSrc.load(pendingNative)])
      .then(([,names])=>{if(names.length&&atlas.groups().includes(bid))atlas.refresh(names,()=>{dirty=true});});
    return prepared;
  };
  const prepBoss = (bid, sortie) => {
    const look = bossLookOf(sortie, bid);
    if (look) return biomeCache.prep(look);
  };

  /* 이 판의 첫 장면에 필요한 그림(지역 시트·지형 판·길가 원화·방어전 배경)이 다 준비되면 끝난다. 실패는 기존 대체 그림으로 두고 기다리지 않는다.
     새 목록이 아니라 렌더러가 이미 하는 준비를 모아 돌려준다. 대장 컷인은 첫 장면에 안 나와 받기만 시작한다 */
  /* 이 판에서 나올 타격·폭발 장면을 출격 전에 굽는다. 첫 교전에 필요한 것(대장 연출·총알 피격·쓰러짐·폭발)만 기다리고,
     보스전 카메라 크기와 드문 효과는 그 뒤 쉬는 틈에 굽는다. 같은 판을 다시 부르면 하던 준비를 돌려준다. quiet = 전투 프레임을 밀지 않는 틈에만 */
  let fxT = 0, fxPrep = { key: '', done: Promise.resolve(0) };
  function prepareFx(s, quiet = false) {
    if (!commonFx || !fxSheets.able || !BW || !productVfxActive(s, quality) && !opt.bg3Pilot) return Promise.resolve(0);
    const key = [s.hero?.id, VW, VH, s.mode === 'raid'].join();
    if (fxPrep.key === key) return fxPrep.done;
    const cam = (extra) => {
      const v = makeView(); fitView(v, VW, VH, ROAD, extra, lensOpt(VW, VH, extra, s.mode === 'raid')); v.camZ = -v.back;
      return (x, y, z) => project(v, x, y, z) ? { x: P.x, y: P.y, s: P.s } : null;
    };
    const near = cam(0), far = cam(1), at = (p, zs) => zs.map(z => p(0, 0, z)?.s).filter(Boolean), first = fxSheets.rehearsal(), rest = fxSheets.rehearsal();
    if (s.hero?.id) { heroVfx.rehearse(s.hero.id, [near], first); heroVfx.rehearse(s.hero.id, [far], rest); }
    commonFx.rehearse(first, ['hit', 'death'], at(near, [2, 5, 9, 14, 20]));
    const boom = at(near, [3, 8, 15]); commonFx.rehearse(first, ['explosion'], boom.slice(0, 1), boom.flatMap(m => [m * 0.8, m * 1.4]), 2);
    commonFx.rehearse(rest, ['hit', 'death', 'heavyHit', 'dustHit', 'armorHit', 'snipeHit', 'heal', 'reinforce'], at(near, [0, 6, 14]).concat(at(far, [6])), undefined, 2);
    commonFx.rehearse(rest, ['bossImpact', 'snipeHit'], [12], [11, 18], 2); commonFx.rehearse(rest, ['explosion'], [12], [24], 1);
    const done = fxSheets.prepare(first, quiet);
    done.then(() => { if (fxPrep.key === key) fxSheets.prepare(rest, true); });
    fxPrep = { key, done };
    return done;
  }

  function prepareEntryArt(s, waitFx = true) {
    if (!s) return Promise.resolve([]);
    const bid = Object.hasOwn(BIOME, s.mapId) ? s.mapId : biomeOf(s.L || 1).id;
    const bio = BIOME[bid] || BIOME.desert;
    const tasks = [ready, prepBiome(bid), nativeCommon, wantEnv(bio), atlas.hdOn ? fieldScenery?.prepRegion(bio.terrainArt) : null];
    if (s.hero?.id) cutImage(s.hero.id);
    const effects = prepareFx(s); if (waitFx) tasks.push(effects);
    if (s.mode === 'raid') for (const img of [raidAtlas, raidSky, paintedGates]) if (img?.src) tasks.push(img.decode?.());
    return Promise.allSettled(tasks);
  }

  /* 프레임 상태 */
  const teleSeen = new Map(), teleHits = [];   // 예고 첫 본 시각 · 맞는 순간 번쩍임(drawBattleTelegraphs)
  let teleT = -1;
  let time = 0, prevTime = 0, f60 = 0, camX = 0, dolly = 0, fitted = -1, trauma = 0;
  let raidLens = false, runStride = 0, arenaMarch = false;
  let flashA = 0, flashRGB = '255,255,255', flashCss = 'rgb(255,255,255)';
  let shownN = 0, countPop = 0, countTint = 0, lastN = -1, pillA = 1;
  let lastS = null, lastT = -1, stillFor = 0;
  let dashLanded = null;
  let hurtAt = -9, bossImpactT = -9, roarT = -9, bossIntroT = -9, bossDeath = null, enrageT = -9;
  // 지원 솜씨의 표시 상태만 보관한다. fx는 roster에서 동료 id와 일대일 대응한다.
  const supportByFx = new Map(Object.entries(PETS).map(([id, p]) => [p.fx, id]));
  const supportAt = new Map();
  let surgeT = -9;   // 몰이 알림(core 'surge' 이벤트): 화면 양옆에서 안쪽을 가리키는 붉은 화살표가 잠깐 깜박인다
  let stompT = -9;     // 보스 짓밟기(길 전체 땅 흔들림 표시)
  let hitboxOn = false; // 충돌 크기 보기(?hitbox=1, __squad.hitbox)
  let bg3HeroFire = {id:null,ids:new Set(),shotTick:-Infinity,shots:0,visible:false};
  let castT = -9, castId = '', castRun = false, castArena = false, healT = -9, rocketT = -9, snipeT = -9, readyT = -9;
  let flameT = -9;     // 화염병이 병을 던진 때(core 'flame' 이벤트 — 던지기 자세)
  const fireTileBuf = [];   // 불 지대 바닥 타일(fireTiles, 재사용)
  let healSum = 0, healShown = -9, groundMs = 0, putMs = 0, drawMs = 0, hurtSeed = 0;
  let previewBossFrame = null;
  let cut = null;        // 컷인 { t, id }
  /* BT-B 고화질 컷인: 채택 Clean 원화의 상반신 파생(assets/battle-art/cutin-<id>.webp, tools/bt-cutins.py)을 덧캔버스에 기기 해상도로.
     그 판 대장의 것만 판이 시작될 때 불러 둔다. 못 불렀거나 아직이면 예전 도트/초상 얼굴 그대로(판정·시간·입력 무관) */
  const CUTIN_IDS = new Set(['mungchi', 'fox', 'bori', 'penguin', 'nabi', 'cat', 'sprite', 'newt', 'puppy']);
  const cutArt = new Map();
  function cutImage(id) {
    if (!CUTIN_IDS.has(id) || typeof Image === 'undefined') return null;
    let r = cutArt.get(id);
    if (!r) {
      r = { img: new Image(), ok: false };
      r.img.decoding = 'async';
      r.img.onload = () => { r.ok = r.img.naturalWidth > 0; };
      r.img.onerror = () => { r.ok = false; };
      const src = productImage(`product.assets.battle-art.cutin-${id}`);
      if (src) r.img.src = src;
      cutArt.set(id, r);
    }
    return r.ok ? r.img : null;
  }
  let bossCut = null;    // 보스 등장 띠 { t, boss: { def, look } }
  let tagL = -1, tagCycle = 1, tagOutsideCampaign = false, tagMap = '', bossTag = '', shownBossDef = null, bossBandOf = null, bossTitle = null, bossTitleKey = '';   // 이 레벨의 보스 등급과 미리 그린 이름 띠
  let lookNext = 3;
  const SPAWN_CAP = 160;
  let spawnBudget = SPAWN_CAP;   // 그리기 한 번(+그 뒤 이벤트)에 새로 띄우는 파편 수 상한 — 폭발이 한꺼번에 터져도 프레임이 튀지 않게(V5)
  const sq = { x: 0, z: 0, vz: 0, vx: 0, n: 0, tier: 0, sp: [], pool: 0 };   // 그리는 순간의 분대(보간)
  /* 렌더러 전용 축소 단계(시뮬 객체에 쓰지 않는다). 종류마다 숫자 키 Map(문자열 키를 매 프레임 만들지 않게) */
  const lodScen = new Map(), lodFoe = new Map(), lodSaw = new Map(), lodDrum = new Map(), lodRock = new Map(), lodMine = new Map();
  let lodBoss;
  const flashFoe = createFlashLimiter(0.34, 0.034);   // 좀비: 초당 3회 이하
  const cues=[]; let volleyHeard=0,bossKick=0,hitBody=null,chipT=-9;
  const flashBoss = createFlashLimiter(0.34, 0.05);   // 보스: 초당 3회 이하, 반투명 덧칠
  const hitSeen = new Map();
  const shieldSeen = new Map();   // 방패 정예 id → 마지막으로 본 hitT(막힌 총알 불똥)
  /* 폭발에 휩쓸려 부서진 상자·철창의 잔해(crateLost): 그 자리 땅에 그을린 판자·휜 창살이 분대가 지나갈 때까지 남는다(무엇을 잃었는지 보이게) */
  const wrecks = [];
  for (let i = 0; i < 6; i++) wrecks.push({ on: false, x0: 0, x1: 0, z: 0, kind: 'crate', seed: 0 });
  let lastBlast = null;           // 마지막 폭발 { x, z, t } — 같은 묶음의 'kill' by 'drum'이 가운데에서 바깥으로 튕겨 나간다
  const tickAt = new Map();
  const bruteStep = new Map();
  const spSeen = new Map();    // 특수병 id → { born, fx, fz }
  const pendingGet = [];       // 아직 분대 목록에서 못 찾은 합류 이벤트
  const pill = { on: false, x0: 0, y0: 0, x1: 0, y1: 0 };   // 이번 프레임 숫자 말풍선 자리(떠오르는 숫자가 피해 간다, V4)
  const selLbl = { on: false, x0: 0, y0: 0, x1: 0, y1: 0 }; // 고른 게이트 칸 숫자 자리(말풍선이 더 흐려진다, V7)
  const labelCache = { add: new Map(), unit: new Map(), mul: new Map(), div: new Map() };
  const mtx = typeof DOMMatrix === 'function' ? new DOMMatrix() : null;   // 무늬 위치(프레임마다 새로 만들지 않는다)

  /* 효과 풀 — 파편은 빈 칸 목록(free list)으로 O(1)에 꺼내고, 살아 있는 것만 돈다 */
  const parts = [];
  for (let i = 0; i < MAX_PARTS; i++) parts.push({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1, c: '#fff', size: 1, g: 9, spr: null });
  const pFree = new Int16Array(MAX_PARTS), pLive = new Int16Array(MAX_PARTS);
  let nFree = 0, nLive = 0;
  for (let i = MAX_PARTS - 1; i >= 0; i--) pFree[nFree++] = i;
  const fxs = [];
  for (let i = 0; i < 72; i++) fxs.push({ on: false });
  // 짧은 연타는 부호별로 합산한다. 같은 자리에 여러 숫자를 겹쳐 띄우지 않는다.
  const lostTroops = {n:0, at:-1}, returnedTroops = {n:0, at:-1};
  function addTroopsLabel(label,n) {
    if(time-label.at >= .5){label.n=0;label.at=time;}
    label.n+=n;
  }
  const floats = [];
  for (let i = 0; i < 18; i++) floats.push({ on: false });
  /* 역전(SIM 9): 빨간 게이트가 파랑으로 뒤집힌 칸 — 칸이 하얗게 번쩍이고(FLIP_FLASH초) 위에 '역전!'이 튀어 올랐다 사라진다(FLIP_T초) */
  const FLIP_T = 0.95, FLIP_FLASH = 0.22;
  const flips = [];
  for (let i = 0; i < 4; i++) flips.push({ on: false, t: 0, x: 0, z: 0, row: -1, x0: 0 });
  const spUpAt = new Map();   // 특수병 id → 레벨 오른 시각(별이 잠깐 크게 반짝인다)
  const spBig = new Map();    // 특수병 id → 레벨이 오른 뒤 첫 발은 크게(바뀐 것이 바로 보이게)
  /* 로켓 Lv3 폭발 자리의 그을음(땅 위 어두운 타원, SCORCH_T초 동안 옅어진다) */
  const SCORCH_T = 0.8;
  const scorches = [];
  for (let i = 0; i < 4; i++) scorches.push({ on: false, x: 0, z: 0, r: 1, t: 0, T: SCORCH_T });   // T: 남는 초(드럼통 폭발은 더 오래)
  let splashT = -9;           // 작렬탄 고리를 마지막으로 그린 때
  let zapT = -9, cureT = -9, cureSum = 0;   // 24절: 전격 사슬 불꽃·치료 숫자를 마지막으로 그린 때(너무 잦지 않게), 모아 둔 치료 수
  let waveFront = 0;          // 맨 앞줄의 z(분대 기준 m)
  let waveT = -9;             // 좋은 게이트를 지난 때(분대가 앞줄부터 물결처럼 통 튄다)
  let bossHpSeen = -1, bossDmgAcc = 0, bossDmgT = 0, bossMark = 4, bossMax = 0;   // 보스 피해 숫자(모아서)·체력 75·25% 파편
  const maxTexts = new Map(); // 빨간 칸 끝(cap) → ['MAX+45', '+45'](값마다 한 번만 만든다)
  const flies = [];
  for (let i = 0; i < 24; i++) flies.push({ on: false });
  const tracers = [];
  for (let i = 0; i < 24; i++) tracers.push({ on: false });
  const rings = [];
  for (let i = 0; i < 16; i++) rings.push({ on: false });
  let curBid = 'desert';
  const bfx = () => BOSS_FX[curBid] || BOSS_FX.desert;   // 지역 보스 효과 색(내려찍기 먼지·고리·외침·분노·김·쓰러짐)
  const fxAura = () => bfx().band || '#7A4FA8';          // 보스 뒤 기운 빛(이름 띠와 같은 보스 색)
  const flakes = [];
  for (let i = 0; i < 40; i++) flakes.push({ x: Math.random(), y: Math.random(), v: 0.5 + Math.random(), p: Math.random() * 6 });

  /* 분대 그림 단위(합친 병사 포함): { id, t 단계, slot 자리 번호, x·z 분대 기준 m, born 떨어져 내림, pop 합쳐져 나타남, hop 나뉘어 튀어나옴 } */
  const units = [];
  const fading = [];     // 사라지는 중인 그림(합쳐지며 빨려 감 'merge' / 나뉘기 직전 'split')
  const fTarget = {};
  const fPos = [];       // 이번 프레임 자리(formPositions, 재사용)
  let depthFrontY = 0, depthRearY = 0, depthScale = 1, depthHudTop = null;
  function setFormationHudTop(top) {
    if (top !== depthHudTop) { depthHudTop = top; dirty = true; }
  }
  const badgeBody={left:Infinity,right:-Infinity,front:Infinity,rear:-Infinity};
  const badgePos={x:0,y:0,side:0};
  const escortDrawn=[], leapDrawn=[];
  let escortRearY=-Infinity;
  const vehicleBox={ax:0,w:0};
  function noteBadgeActor(x, r, foot) {
    const left = x - r.ax;
    badgeBody.left = Math.min(badgeBody.left,left);
    badgeBody.right = Math.max(badgeBody.right,left + r.w);
    if (foot!==undefined) {
      badgeBody.front = Math.min(badgeBody.front,foot);
      badgeBody.rear = Math.max(badgeBody.rear,foot);
    }
  }
  function bodyDrawY(y) {
    return bg3FormationFootY(y,depthFrontY,depthRearY,depthScale);
  }
  // 줄 사이 병사: 이번 프레임에 실제로 그려질 줄 발끝(rowFoot)으로 하나씩 정한다(fillerShown)
  const rowFoot = [], fillOff = new Set();
  const unitHidden = (u) => u.slot === clearHeroSlot || fillOff.has(u.slot);
  function selectFillers(qx) {
    rowFoot.length = 0;
    if (!fArr?.packed) { fillOff.clear(); return; }
    const footAt = z => project(view, qx, 0, sq.z + z) ? bodyDrawY(P.y) : NaN;
    for (const p of fPos) if (!p.fill && rowFoot[p.r] === undefined) rowFoot[p.r] = footAt(p.z);
    for (let i = 0; i < fPos.length; i++) {
      const p = fPos[i];
      if (!p.fill) continue;
      const r = Math.floor(p.r), y = footAt(p.z);
      const cars = fPos.filter(v => !v.fill && v.r === r && v.t >= 2).map(v => (project(view, qx + v.x, 0, sq.z + v.z), { x: P.x, t: v.t }));
      project(view, qx + p.x, 0, sq.z + p.z);
      if (fillerShown(P.x, y - rowFoot[r], rowFoot[r + 1] - y, cars, !fillOff.has(i))) fillOff.delete(i); else fillOff.add(i);
    }
    for (const i of fillOff) if (!fPos[i]?.fill) fillOff.delete(i);
  }
  let clearHeroSlot = -1; // visual vacancy only; no battle or formation state changes
  let fComp = null, fArr = null, fGeo = null, fN = -1, formS = null, unitId = 0, pendingLoss = 0, formPlans = 0;
  let firePeriod = 5, hurtMod = 11;
  /* 총알 모양을 나누는 몫: 합친 병사 단계(병사 · 분대장 · 중장갑 · 전차)가 병력에서 차지하는 누적 몫 — shotCum[t] 아래면 단계 t의 모양.
     shotShare[3] = 전차 몫(포탄 터짐). 총알은 시뮬레이션에서 분대 폭에 고르게 나가므로 그림과 묶지 않고 몫대로만 나눈다 */
  const shotCum = [1, 1, 1, 1], shotShare = [1, 0, 0, 0];
  const TIER_MEN = [1, 10, 100, 1000];
  const EMPTY_COMP = [0, 0, 0, 0];
  const MERGE_T = 0.3, SPLIT_T = 0.16;

  /* 그리기 목록(재사용). 깊이 정렬은 정수 키(깊이 1/64u 단위 + 넣은 순서)를 Int32Array에서 정렬한다 —
     비교 함수 없이, 프레임마다 쓰레기 없이(T6). 같은 깊이는 넣은 순서대로 그린다. */
  const MAX_ITEMS = 1000;
  const items = [];
  for (let i = 0; i < MAX_ITEMS; i++) items.push({ z: 0, k: 0, o: null, i: 0, x: 0 });
  let nItems = 0;
  const sortKeys = new Int32Array(MAX_ITEMS);
  function push(z, k, o, i = 0, x = 0) {
    if (nItems >= MAX_ITEMS) return;
    const it = items[nItems++];
    it.z = z; it.k = k; it.o = o; it.i = i; it.x = x;
  }
  /* 먼 것부터(깊이 내림차순)로 정렬된 개수를 돌려준다. sortKeys[j] & 1023 = items 번호 */
  function sortItems() {
    const n = nItems, z0 = view.camZ - 24;
    for (let i = 0; i < n; i++) {
      let q = Math.round((items[i].z - z0) * 64);
      if (q < 0) q = 0; else if (q > 0x1FFFF) q = 0x1FFFF;
      // 깊이를 뒤집은 키(먼 것이 작다)로 오름차순 정렬 → 먼 것부터, 같은 깊이는 넣은 순서대로
      sortKeys[i] = ((0x1FFFF - q) << 10) | i;
    }
    sortKeys.subarray(0, n).sort();
    return n;
  }

  /* 무늬 */
  const stripeTile = mkCanvas(6, 6);
  { const g = stripeTile.getContext('2d'); g.fillStyle = 'rgba(255,255,255,.22)'; for (let i = 0; i < 6; i++) g.fillRect(i, 5 - i, 2, 1); }
  const stripe = ctx.createPattern(stripeTile, 'repeat');
  const hazTile = mkCanvas(8, 8);
  { const g = hazTile.getContext('2d'); g.fillStyle = '#FFC93C'; g.fillRect(0, 0, 8, 8); g.fillStyle = OUT; for (let i = 0; i < 8; i++) { g.fillRect((i + 4) % 8, 7 - i, 3, 1); g.fillRect(((i + 4) % 8) - 8, 7 - i, 3, 1); } }
  const hazard = ctx.createPattern(hazTile, 'repeat');

  /* ---------- 크기 ---------- */
  function resize(w, h, ratio) {
    cssW = w; cssH = h;
    dpr = ratio || 1;
    const b = pickBuffer(w, h, dpr);
    K = b.K; BW = b.BW; BH = b.BH; VW = b.VW; VH = b.VH;
    cssPer = b.cssPer;
    resizeSurface();
    // CSS 크기와 논리 좌표는 그대로(일반 품질의 실제 픽셀 배율은 K/2).
    cvs.style.width = b.cssW + 'px';
    cvs.style.height = b.cssH + 'px';
    cvs.style.imageRendering = RENDERING;
    fitted = -1;
    layout();
    screen.w = w; screen.h = h; screen.col = b.col;
    if (ov) { sizeOverlay(); idle(renderTitles); }
    dirty = true;
  }
  /* 들썩임 도트 → 논리 px(위로 음수). 3배 화면은 도트 그대로, 그보다 거친 화면은 가장 가까운 실제 픽셀로 */
  function bobY(dots) { return dots ? -Math.round(dots * pixelScale / 3) / pixelScale : 0; }
  function resizeSurface() {
    pixelScale = nativeHD3 && quality !== 'low' ? 3 : battlePixelScale(quality);
    cvs.width = BW * pixelScale;
    cvs.height = BH * pixelScale;
    ctx.setTransform(pixelScale, 0, 0, pixelScale, 0, 0);
    ctx.imageSmoothingEnabled = false;
    atlas.setDensity(pixelScale);   // HD 칸은 밀도 2 이상(고화질)에서만, 저화질은 같은 원본에서 만든 1× 칸
    img = ctx.createImageData(cvs.width, cvs.height);
    u32 = new Uint32Array(img.data.buffer);
  }
  function layout() {
    if (!BW) return;
    // 보이는 영역(VW×VH) 기준으로 맞춘다 — 버퍼가 정수 CSS 크기 때문에 조금 넓어져도 도로는 화면 가운데
    const o = lensOpt(VW, VH, dolly, raidLens);
    if (quality === 'low') o.far = FIT.farLow;
    fitView(view, VW, VH, ROAD, dolly, o);
    fitted = dolly;
  }

  function setQuality(q) {
    const next = q === 'low' ? 'low' : 'high';
    if (next === quality) return;
    quality = next;
    if (BW && BH) resizeSurface();
    fitted = -1; dirty = true;
  }
  function setShake(on) { shakeOn = !!on; if (!on) trauma = 0; }
  /* 개발용 비교(BT-HD04): 끄면 HD가 있는 시트를 예전 도트로 다시 굽고, 켜면 HD로 되돌린다. __squad.hd */
  function setHD(on) {
    fieldArt.setEnabled(on);
    atlas.setHD(on, () => { dirty = true; }); dirty = true;
    for (const [k, env] of envReady) ground.setEnv(k, on ? env : null);   // 개발용 끄개: 지역 판도 예전 지형으로
  }
  function setPreview(on) { preview = !!on; dirty = true; }
  function setFrozen(on) { frozenSet = !!on; dirty = true; }
  function setBossBand(fn) { bossBandOf = typeof fn === 'function' ? fn : null; bossTitleKey = ''; if (tagL > 0) idle(renderBossTitle); }
  /* 레벨 카드가 떠 있는 동안: 숫자 말풍선·떠오르는 숫자를 그리지 않는다(카드 글자와 겹치지 않게, V6) */
  function setCard(on) { cardOn = !!on; dirty = true; }
  let supportFaceTop = null;   // CSS 좌표. 없으면 컷인 띠 바로 아래
  function setSupportFaceTop(y) { supportFaceTop = y; }
  function setHudTarget(x, y) { hudCss = x == null ? null : { x, y }; }

  let raidGate = 0, raidEntry = null, raidAtlas = null, raidSky = null, paintedGates = null;
  let flares = [], crewDrawn = 0, wallFx = new Map();
  let raidFacilities = {}, raidFacilityDrawn = [], facilityFx=[], facilityEvents=0, facilityStates=[], facilityOwnedDrawn=[], facilityEventTypes={};
  function setRaidGate(tier, facilities = {}) {
    raidGate = clamp(tier | 0, 0, 3);
    // Display-only snapshot of actual active owned facilities, never infer ownership from combat wall/armor.
    raidFacilities = Object.fromEntries(Object.entries(facilities).filter(([,lv]) => Number.isInteger(lv) && lv > 0 && lv <= 3));
    raidFacilityDrawn = [];
    if (raidAtlas || typeof Image === 'undefined') return;
    raidAtlas = new Image();
    raidAtlas.decoding = 'async';
    raidAtlas.onload = () => { dirty = true; };
    raidAtlas.src = TOWN_ATLAS;
    raidSky = new Image();
    raidSky.decoding = 'async';
    raidSky.onload = () => { dirty = true; };
    raidSky.src = RAID_BACKDROP;
    paintedGates = new Image();
    paintedGates.decoding = 'async';
    paintedGates.onload = () => { dirty = true; };
    paintedGates.src = RAID_GATES;
  }

  function reset() {
    bossHudAnchor=null;
    vfxBinding?.reset();heroVfx.reset();spMarks.length=0;spHealed=null;bg3Anchors.clear();bodyFrontMuzzles.length=0;bodyTracerOrigins.clear();launchOrigins.clear();bossDamageAnchor=null;
    raidEntry = null;
    flares = []; crewDrawn = 0; wallFx.clear(); raidFacilities = {}; raidFacilityDrawn = []; facilityFx=[]; facilityEvents=0; facilityStates=[]; facilityOwnedDrawn=[]; facilityEventTypes={};
    for (const p of parts) p.on = false;
    nFree = 0; nLive = 0; spawnBudget = SPAWN_CAP;
    for (let i = MAX_PARTS - 1; i >= 0; i--) pFree[nFree++] = i;
    for (const f of fxs) f.on = false;
    lostTroops.at=returnedTroops.at=-1;
    for (const f of floats) f.on = false;
    for (const f of flies) f.on = false;
    for (const t of tracers) t.on = false;
    for (const r of rings) r.on = false;
    trauma = 0; flashA = 0; camX = 0; units.length = 0; fading.length = 0; fComp = null; fArr = null; fGeo = null; fN = -1; formS = null; pendingLoss = 0; lastN = -1; countTint = 0; countPop = 0; shownN = 0; pillA = 1; badgePos.side=0;
    dolly = 0; raidLens = false; runStride = 0; arenaMarch = false; layout();   // 보스전 렌즈를 되돌린다(R1)
    dashLanded = null;
    hurtAt = -9; bossImpactT = -9; roarT = -9; bossIntroT = -9; bossDeath = null; enrageT = -9; surgeT = -9; stompT = -9;
    bg3HeroFire = {id:null,ids:new Set(),shotTick:-Infinity,shots:0,visible:false};
    castT = -9; castRun = false; castArena = false; healT = -9; rocketT = -9; snipeT = -9; readyT = -9; healSum = 0; healShown = -9; flameT = -9;
    cut = null; bossCut = null; supportAt.clear(); clearOverlay();
    lodScen.clear(); lodFoe.clear(); lodSaw.clear(); lodBoss = undefined;
    teleSeen.clear(); teleHits.length = 0; teleT = -1;
    bossKick=0;hitBody=null; flashFoe.clear(); flashBoss.clear(); hitSeen.clear(); tickAt.clear(); bruteStep.clear(); spSeen.clear(); pendingGet.length = 0;
    for (const f of flips) f.on = false;
    spUpAt.clear(); spBig.clear();
    for (const c of scorches) c.on = false;
    for (const w of wrecks) w.on = false;
    lodDrum.clear(); lodRock.clear(); lodMine.clear(); shieldSeen.clear(); lastBlast = null;
    waveT = -9; bossHpSeen = -1; bossDmgAcc = 0; bossDmgT = 0; bossMark = 4; bossMax = 0;
    lastS = null; stillFor = 0; dirty = true;
    for (const g of surges) g.on = false;
    for (const c of cracks) c.on = false;
    warnT = -9;
    fallen.length=0; helms.length=0; cues.length=0; marks.clear(); breathT = -9; knockT = -9;
  }

  /* ---------- 효과 ---------- */
  const lowFx = () => quality === 'low';
  let partSkip = 0;
  function part(x, y, z, vx, vy, vz, life, c, size = 1, g = 9, spr = null) {
    if (lowFx() && (partSkip++ & 1)) return;
    if (!nFree || spawnBudget <= 0) return;
    spawnBudget--;
    const idx = pFree[--nFree];
    const p = parts[idx];
    p.on = true; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.life = life; p.max = life; p.c = c; p.size = size; p.g = g; p.spr = spr;
    pLive[nLive++] = idx;
  }
  function burst(x, y, z, n, colors, speed = 3, up = 3, life = 0.55) {
    if (typeof colors === 'string') colors = [colors];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283;
      const v = speed * (0.4 + Math.random() * 0.8);
      part(x, y, z, Math.cos(a) * v, up * (0.5 + Math.random()), Math.sin(a) * v, life * (0.7 + Math.random() * 0.6), colors[i % colors.length], Math.random() < 0.3 ? 2 : 1);
    }
  }
  function fx(kind, x, y, z, dur, o = null) {
    let slot = null;
    for (const f of fxs) if (!f.on) { slot = f; break; }
    if (!slot) return null;
    slot.on = true; slot.kind = kind; slot.x = x; slot.y = y; slot.z = z; slot.t = 0; slot.dur = slot.dur0 = dur; slot.seed = 0; slot.r = 0;
    if (kind === 'boom' && bg3Fx) slot.dur = commonFx.seconds('explosion');   // 도트 폭발은 장면이 끝까지 나온다. dur는 크기로만 쓴다
    slot.k = null; slot.n = 0; slot.vx = 0; slot.vz = 0; slot.sheet = null; slot.step = 0; slot.col = null; slot.x0 = 0; slot.x1 = 0; slot.shield = false;
    if (o) Object.assign(slot, o);
    return slot;
  }
  const BIG_NUM = /^[+-]\d{5,}$/;
  function float(x, y, z, text, fill, o = {}) {
    let slot = floats[0];
    for (const f of floats) { if (!f.on) { slot = f; break; } if (f.life < slot.life) slot = f; }
    if (typeof text === 'string' && BIG_NUM.test(text)) text = text[0] + shortN(+text.slice(1));   // 무한모드의 큰 수(+123456 → +123k)
    slot.on = true; slot.x = x; slot.y = y; slot.z = z; slot.text = text; slot.fill = fill; slot.out = o.out || OUT;
    slot.scale = o.scale || 1; slot.life = o.life || 1; slot.max = slot.life; slot.vz = o.vz || 0; slot.icon = o.icon || null; slot.rise = o.rise ?? 1.4;
    slot.pill = !!o.pill; slot.nativeLabel = !!o.nativeLabel; slot.alpha = o.alpha ?? 1; slot.bossDamage=!!o.bossDamage; slot.bossDx=o.bossDx??0; slot.punch=!!o.punch;
  }
  function ring(x, z, r0, r1, dur, c, o = {}) {
    for (const r of rings) if (!r.on) { Object.assign(r, { on: true, x, z, r0, r1, t: 0, dur, c, follow: o.follow || false, thick: o.thick || 1 }); return; }
  }
  /* w: 굵기(1~3px), core: 가운데 밝은 심 색(없으면 한 색), 굵은 선은 끝날 무렵 가늘어진다 */
  function tracer(x0, y0, z0, x1, y1, z1, c, dur = 0.08, w = 1, core = null) {
    for (const t of tracers) if (!t.on) { Object.assign(t, { on: true, x0, y0, z0, x1, y1, z1, c, t: 0, dur, w, core }); return; }
  }
  function shake(a) { if (shakeOn && !reduce) trauma = Math.min(1, trauma + a); }

  /* ---------- 빛(더하기 합성) — 고사양에서만. 부드러운 번짐 대신 네 겹 계단 타원(도트에 맞게), 색·크기마다 한 번 만들어 둔다 ---------- */
  const glowCache = new Map();
  const glowQ = (r) => { r = Math.max(2, Math.min(128, r)); return r < 32 ? (r + 1) & ~1 : (r + 3) & ~3; };
  function glowSprite(col, rx, ry) {
    const key = col + '|' + rx + '|' + ry;
    let c = glowCache.get(key);
    if (c) return c;
    if (glowCache.size > 200) glowCache.clear();
    c = mkCanvas(rx * 2, ry * 2);
    const g = c.getContext('2d');
    g.fillStyle = col;
    for (let i = 0; i < 4; i++) {
      const k = 1 - i * 0.23, ex = rx * k, ey = ry * k;
      g.globalAlpha = 0.13 + i * 0.05;
      for (let y = Math.ceil(ry - ey); y < ry + ey; y++) {
        const v = (y + 0.5 - ry) / ey;
        const hw = Math.round(ex * Math.sqrt(Math.max(0, 1 - v * v)));
        if (hw > 0) g.fillRect(rx - hw, y, hw * 2, 1);
      }
    }
    glowCache.set(key, c);
    return c;
  }
  function glow(px, py, rx, ry, col, a = 1) {
    if (quality === 'low' || !(a > 0.02) || typeof document === 'undefined') return;
    rx = glowQ(Math.round(rx)); ry = glowQ(Math.round(ry));
    const c = glowSprite(col, rx, ry);
    const ga = ctx.globalAlpha;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.min(1, a) * ga;
    ctx.drawImage(c, Math.round(px) - rx, Math.round(py) - ry);
    ctx.globalAlpha = ga;
    ctx.globalCompositeOperation = 'source-over';
  }
  /* 빛기둥: 가운데가 밝은 세 겹 세로 띠(더하기 합성) */
  function beam(px, yTop, yBot, w, col, a) {
    if (quality === 'low' || !(a > 0.02)) return;
    yTop = Math.max(0, Math.round(yTop)); yBot = Math.round(yBot);
    if (yBot <= yTop) return;
    const ga = ctx.globalAlpha;
    ctx.fillStyle = col;
    // 밝은 땅(눈·모래)에서는 더하기 합성이 하얗게 묻힌다 — 먼저 제 색을 옅게 덮고, 그 위에 빛을 더한다
    ctx.globalAlpha = Math.min(1, a * 0.3) * ga;
    ctx.fillRect(Math.round(px - w / 2), yTop, Math.max(1, Math.round(w)), yBot - yTop);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const ww = Math.max(1, Math.round(w * (1 - i * 0.32)));
      ctx.globalAlpha = Math.min(1, a * (0.12 + i * 0.08)) * ga;
      ctx.fillRect(Math.round(px - ww / 2), yTop, ww, yBot - yTop);
    }
    ctx.globalAlpha = ga;
    ctx.globalCompositeOperation = 'source-over';
  }
  /* 파워업 솟구침: 무기 강화·탄 효과·유물·카드·시너지·스킬을 얻는 순간 분대에서 빛기둥이 솟고 양옆으로 갈매기표(^)가 줄지어 올라간다.
     big(무기 단계·유물·스킬)은 더 굵고 길다. 색 = 얻은 것의 색(무기 단계 색·탄종 색·유물 보라 …) */
  const SURGE_T = 0.9;
  const surges = [];
  for (let i = 0; i < 4; i++) surges.push({ on: false, t: 0, col: '#FFFFFF', big: false });
  function powerSurge(col, big = false, softSkill = false) {
    let sl = surges[0];
    for (const g of surges) { if (!g.on) { sl = g; break; } if (g.t > sl.t) sl = g; }
    sl.on = true; sl.t = 0; sl.col = col; sl.big = !!big; sl.softSkill=softSkill;
  }
  function drawSurges(dt, R) {
    for (const g of surges) {
      if (!g.on) continue;
      g.t += dt;
      const u = g.t / SURGE_T;
      if (u >= 1) { g.on = false; continue; }
      if (!project(view, sq.x, 0, sq.z)) continue;
      const px = P.x, py = P.y, ps = P.s;
      if (bg3Fx) { commonFx.surge(ctx, px, py, ps, R, g.t, SURGE_T, g.col, g.big, g.softSkill); continue; }
      const env = u < 0.12 ? u / 0.12 : 1 - (u - 0.12) / 0.88;     // 확 켜졌다가 천천히 가늘어진다
      const w = (1.3 * R + (g.big ? 1.2 : 0.5)) * ps * (0.25 + 0.75 * env);
      const top=py-(g.softSkill?6:g.big?14:9)*ps;
      beam(px,top,py+1,w,g.col,(g.softSkill?.36:.8)*env);
      beam(px,top,py+1,Math.max(1,w*.12),'#FFFFFF',(g.softSkill?.22:.5)*env);
      glow(px, py, (R + 1.6) * ps, (R + 1.6) * ps * 0.4, g.col, 0.8 * env);
      // 갈매기표: 양옆에서 세 개씩(큰 것은 네 개) 위로
      ctx.fillStyle = g.col;
      const nCh = g.big ? 4 : 3, ox = Math.round((R + 0.7) * ps);
      for (let i = 0; i < nCh; i++) {
        const cu = u * 1.5 - i * 0.14;
        if (cu <= 0 || cu >= 1) continue;
        const y = Math.round(py - 1 * ps - cu * 5.5 * ps);
        ctx.globalAlpha = cu > 0.6 ? (1 - cu) / 0.4 : 1;
        for (const sx of [-1, 1]) {
          const x = px + sx * ox;
          ctx.fillRect(Math.round(x), y, 1, 2);
          ctx.fillRect(Math.round(x) - 1, y + 1, 1, 2); ctx.fillRect(Math.round(x) + 1, y + 1, 1, 2);
          ctx.fillRect(Math.round(x) - 2, y + 2, 1, 2); ctx.fillRect(Math.round(x) + 2, y + 2, 1, 2);
        }
      }
      ctx.globalAlpha = 1;
    }
  }
  /* 땅 금: 보스가 내려찍거나 내려앉은 자리에서 사방으로 갈라진 짙은 금(CRACK_T초 동안 옅어진다) */
  const CRACK_T = 2.2;
  const cracks = [];
  for (let i = 0; i < 4; i++) cracks.push({ on: false, x: 0, z: 0, r: 2, t: 0, seed: 0 });
  function crackAt(x, z, r) {
    let c = cracks[0];
    for (const k of cracks) { if (!k.on) { c = k; break; } if (k.t > c.t) c = k; }
    c.on = true; c.x = x; c.z = z; c.r = r; c.t = 0; c.seed = (Math.random() * 97) | 0;
  }
  function drawCracks(dt) {
    for (const c of cracks) {
      if (!c.on) continue;
      c.t += dt;
      if (c.t >= CRACK_T) { c.on = false; continue; }
      const grow = Math.min(1, c.t / 0.12);
      ctx.globalAlpha = 0.6 * (1 - c.t / CRACK_T);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * 6.283 + ((c.seed + i * 13) % 10) * 0.05;
        const len = c.r * grow * (0.55 + ((c.seed * (i + 3)) % 9) / 18);
        let x0 = c.x, z0 = c.z;
        // 두 마디로 꺾인 금
        for (let k = 1; k <= 2; k++) {
          const ja = a + (k === 2 ? (((c.seed + i * 5) % 7) - 3) * 0.12 : 0);
          const x1 = c.x + Math.cos(ja) * len * (k / 2), z1 = c.z + Math.sin(ja) * len * (k / 2);
          if (!project(view, x0, 0.02, z0)) break;
          const ax = P.x, ay = P.y;
          if (!project(view, x1, 0.02, z1)) break;
          ctx.fillStyle = '#1A1210';
          pline(ax, ay, P.x, P.y);
          if (k === 1) { ctx.fillStyle = '#3A2A2E'; pline(ax, ay + 1, P.x, P.y + 1); }
          x0 = x1; z0 = z1;
        }
      }
      ctx.globalAlpha = 1;
    }
  }
  /* 가장자리 음영: 화면 네 귀퉁이가 살짝 어둡다(고사양만). 띠가 보이지 않게 4×4 바이어 무늬로 점점 촘촘해진다 — 하늘 그러데이션과 같은 도트 방식.
     보이는 크기가 바뀔 때만 다시 만든다. 보스전에는 한 겹 더(strong) */
  const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  let vig = null, vigKey = '';
  function vignette(strong) {
    if (quality === 'low' || typeof document === 'undefined') return;
    const W = Math.ceil(VW), H = Math.ceil(VH);
    const key = W + '|' + H;
    if (key !== vigKey) {
      vigKey = key;
      vig = mkCanvas(W, H);
      const g = vig.getContext('2d');
      const im = g.createImageData(W, H), d = im.data;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const dx = (x + 0.5 - W / 2) / (W / 2), dy = (y + 0.5 - H / 2) / (H / 2);
        const r = Math.sqrt(dx * dx + dy * dy) / 1.414;       // 0 가운데 … 1 귀퉁이
        const k = (r - 0.66) / 0.34;                           // 0 … 1(귀퉁이)
        if (k <= 0 || k * 0.8 <= (BAYER4[(y & 3) * 4 + (x & 3)] + 0.5) / 16) continue;
        const i = (y * W + x) * 4;
        d[i] = 26; d[i + 1] = 14; d[i + 2] = 40; d[i + 3] = 44;
      }
      g.putImageData(im, 0, 0);
    }
    ctx.drawImage(vig, 0, 0);
    if (strong > 0.02) { ctx.globalAlpha = Math.min(1, strong); ctx.drawImage(vig, 0, 0); ctx.globalAlpha = 1; }
  }
  /* 보스 등장 경고 띠: 이름 띠 위아래로 노랑·검정 빗금 테이프가 서로 반대쪽으로 흐른다(WARN_T초). 화면도 두 번 붉게 숨 쉰다(움직임 줄이기면 붉은 숨 없이) */
  const WARN_T = 1.7;
  let warnT = -9;
  function drawWarn() {
    const t = time - warnT;
    if (t < 0 || t >= WARN_T) return;
    const k = Math.min(1, t / 0.15, (WARN_T - t) / 0.2);
    const { hh, y0 } = band();
    const W = Math.ceil(VW) + 2, th = 6;
    if (!reduce) {
      ctx.fillStyle = '#E8384F';
      ctx.globalAlpha = 0.16 * k * Math.abs(Math.sin(t * 6.283 / 0.52));
      ctx.fillRect(0, 0, BW, BH);
    }
    ctx.globalAlpha = k;
    for (let side = 0; side < 2; side++) {
      const y = side ? y0 + hh + 1 : y0 - th - 1;
      const off = Math.floor(t * 70) * (side ? -1 : 1);
      ctx.fillStyle = '#FFD84A';
      ctx.fillRect(0, y, W, th);
      ctx.fillStyle = OUT;
      ctx.fillRect(0, y - 1, W, 1); ctx.fillRect(0, y + th, W, 1);
      for (let x = -16 + (((off % 12) + 12) % 12); x < W + 8; x += 12) for (let r = 0; r < th; r++) ctx.fillRect(x + r, y + r, 6, 1);
    }
    ctx.globalAlpha = 1;
  }
  /* 빛살: 가운데에서 사방으로 뻗는 1px 선 n개(더하기 합성) — 보스가 쓰러질 때 */
  function rays(px, py, n, r0, r1, rot, col, a) {
    if (!(a > 0.02)) return;
    const add = quality !== 'low';
    if (add) ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = col;
    ctx.globalAlpha = Math.min(1, a);
    for (let i = 0; i < n; i++) {
      const an = rot + (i / n) * 6.283, cx = Math.cos(an), sy = Math.sin(an) * 0.8;
      pline(px + cx * r0, py + sy * r0, px + cx * r1, py + sy * r1);
      if (i & 1) pline(px + cx * r0 + 1, py + sy * r0, px + cx * r1 + 1, py + sy * r1);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
  /* 몰이 알림: 화면 양옆 가장자리에 붉은 띠 + 안쪽을 가리키는 화살표 셋(4번 깜박, 줄이기 설정이면 덜 밝게). 글자는 DOM 알림(main.js)이 띄운다 */
  const SURGE_CUE = 1.8;
  function drawSurgeCue(t) {
    const W = Math.floor(VW), Hh = Math.floor(VH);
    const on = ((t * 5) | 0) % 2 === 0;
    const fade = Math.min(1, (SURGE_CUE - t) / 0.4);
    ctx.fillStyle = '#E8384F';
    ctx.globalAlpha = (on ? 0.34 : 0.16) * fade * (reduce ? 0.5 : 1);
    ctx.fillRect(0, 0, 4, Hh); ctx.fillRect(W - 4, 0, 4, Hh);
    ctx.globalAlpha = (on ? 0.95 : 0.55) * fade;
    const a = 7, cy = Math.round(Hh * 0.38);
    for (let i = 0; i < 3; i++) {
      const y = cy + (i - 1) * 14;
      for (const [x0, d] of [[6 + ((t * 18) % 6), 1], [W - 7 - ((t * 18) % 6), -1]]) {
        ctx.fillStyle = '#A92644';
        pline(x0, y - a + 1, x0 + d * a, y + 1); pline(x0 + d * a, y + 1, x0, y + a + 1);
        ctx.fillStyle = '#FFD0C4';
        pline(x0, y - a, x0 + d * a, y); pline(x0 + d * a, y, x0, y + a);
      }
    }
    ctx.globalAlpha = 1;
  }
  function screenFlash(a, rgb) { if (reduce) a *= 0.25; if (a > flashA) { flashA = a; if (rgb !== flashRGB) { flashRGB = rgb; flashCss = 'rgb(' + rgb + ')'; } } }

  /* 유령 숫자: 게이트를 지난 뒤 0.6초 동안, 고르지 않은 칸으로 갔으면 몇 명이었는지 흐리게(다른 칸 하나가 20% 이상 나았을 때만).
     분대와 같은 깊이에서 그 칸 자리에 뜨고 분대를 따라간다. 가장 좋았던 칸은 파랑, 나머지는 더 흐린 흰색 */
  function ghosts(s, e, q) {
    const row = s.rows && s.rows.find((r) => r.id === e.row);
    const g = gateAlts(row, e);
    if (!g || !g.worth) return;
    for (const a of g.alts) {
      float(a.x, 2.1, q.z, '=' + a.n, a.best ? '#DDF3FF' : '#FFFFFF', { out: a.best ? PANEL.good.out : OUT, life: 0.6, vz: q.vz, rise: 0.4, alpha: a.best ? 0.72 : 0.5 });
    }
  }

  /* 코인이 HUD로 날아갈 자리(버퍼 픽셀) */
  function hudTarget() {
    let x = null, y = null;
    if (hudCss) { x = hudCss.x; y = hudCss.y; } else if (typeof document !== 'undefined') {
      const el = document.getElementById('hudCoins');
      if (el && el.offsetParent !== null) { const r = el.getBoundingClientRect(); x = r.left + 10; y = r.top + r.height / 2; }
    }
    if (x == null) return { x: VW - 30, y: 16 };
    const cr = cvs.getBoundingClientRect ? cvs.getBoundingClientRect() : { left: 0, top: 0 };
    return { x: (x - cr.left) / cssPer, y: (y - cr.top) / cssPer };
  }
  function coinFly(x, y, z, n) {
    if (!project(view, x, y, z)) return;
    const sx = P.x, sy = P.y;
    const tg = hudTarget();
    let k = 0;
    for (const f of flies) {
      if (f.on) continue;
      Object.assign(f, { on: true, sx: sx + (Math.random() - 0.5) * 10, sy: sy + (Math.random() - 0.5) * 6, tx: tg.x, ty: tg.y, t: -k * 0.06, dur: 0.6 });
      if (++k >= Math.min(8, n)) break;
    }
  }

  /* ---------- 시뮬레이션 이벤트 → 효과 ---------- */
  // Fixed defense and legacy renderer keep their existing geometry.
  function specialSlot(s, q, i, R, qx, kind) {
    return nativeHD3 && s.mode !== 'raid' ? bg3SpecialSlotPos(q, i, R, qx, kind, !!fArr?.packed) : slotPos(q, i, R, qx);
  }
  const heroDrawX = (s, qx, R, h = s.hero) => nativeHD3 && s.mode !== 'raid' ? bg3HeroDrawX(qx, R, h) : qx;
  const heroDrawZ = (s, q, R, h = s.hero) => nativeHD3 && s.mode !== 'raid' ? bg3HeroDrawZ(q, R, h) : heroZ(q, R, h);
  // 표시에서만 정해지는 소리 신호(포탄 발사·명중 등). 읽으면 비운다.
  function takeCues(){return cues.splice(0);}
  const pushCue=c=>{if(cues.length>=32)cues.shift();cues.push(c);};   // 소리를 듣지 않는 화면(Test Lab)에서 쌓이지 않게
  function events(s, ev) {
    selectVfx(s);bg3Fx?.consume(s,ev,time);
    if(bg3Fx)heroVfx.events(s,ev,time,{shake,flash:screenFlash});
    for(const c of bg3Fx?.takeCues?.()??[]){
      pushCue(c);
      if(c.t==='shellHit'||c.t==='rocketHit'){
        const big=c.t==='shellHit';shake(big?.42:.36);if(c.boss)bossKick=Math.max(bossKick,1.25);
        if(!lowFx()){burst(c.x,c.boss?2.4:.6,c.z-.8,big?16:12,bfx().dust,6,5,.7);ring(c.x,c.z,.5,big?4.2:3.4,.3,'#FFE0A0',{thick:2});}
        crackAt(c.x,c.z-.3,big?2.4:1.8);
      }else if(c.t==='snipeHit'&&c.boss)bossKick=Math.max(bossKick,1);
    }
    if((opt.bg3Pilot||nativeHD3&&bg3Fx) && s.hero?.id){
      const id=s.hero.id, same=bg3HeroFire.id===id;
      const {ids,fired}=bg3NewHeroShots(s.bullets,id,same?bg3HeroFire.ids:new Set());
      bg3HeroFire={id,ids,shotTick:fired?s.tick:same?bg3HeroFire.shotTick:-Infinity,
        shots:(same?bg3HeroFire.shots:0)+fired,visible:false};
    }
    const q = s.squad;
    const R = radius(Math.max(1, q.n));
    const sp = q.sp || [];
    for (const e of ev) {
      if(s.raid?.facilities && typeof e.t==='string' && e.t.startsWith('fac_') && FACILITY_ART_IDS.includes(e.id)){
        facilityEvents++; facilityEventTypes[e.t]=(facilityEventTypes[e.t]||0)+1;
        if(facilityFx.length>=64)facilityFx.shift();
        facilityFx.push({...e,drawTick:s.tick});
        continue;
      }
      switch (e.t) {
        case 'gate': {
          const good = e.after >= e.before;
          const isUnit = e.op === 'unit';
          const text = opText({ op: e.op, v: e.v });
          // 말풍선 바로 위에 뜬다(화면에서 말풍선 위 6px 이상 — drawFloats가 맞춘다, V4)
          float(q.x, 3.3 + 0.3 * R, q.z, text, isUnit ? '#FFF09A' : good ? '#DDF3FF' : '#FFD0C4', { scale: 2, life: 1.0, vz: q.vz, out: isUnit ? PANEL.unit.out : good ? PANEL.good.out : PANEL.bad.out, rise: 0.8, pill: true });
          const cols = isUnit ? FX_COL.unit : good ? FX_COL.good : FX_COL.bad;
          for (let i = 0; i < 20; i++) part(e.x + (Math.random() - 0.5) * 3, 0.4 + Math.random() * 2.2, e.z, (Math.random() - 0.5) * 6, 1 + Math.random() * 4, -1 - Math.random() * 3, 0.5 + Math.random() * 0.3, cols[i % 3], Math.random() < 0.4 ? 2 : 1);
          countPop = 1;
          if (!good) { screenFlash(0.22, '232,56,79'); shake(0.25); }
          else if (e.after > e.before && !reduce) waveT = time;
          ghosts(s, e, q);
          break;
        }
        case 'troopPromotion': {
          const tier=troopPromotionTier(e.threshold)?.rank ?? 1;
          const blue='#90DEFF',gold='#FFE29A',ink=tier===1?blue:gold;
          if(!reduce){
            screenFlash(.12+tier*.04,'255,214,110');shake(.10+tier*.06);
            ring(e.x,e.z,.3,R+2.2+tier*.5,.55,GOLD_BULLET,{follow:'sq',thick:3});
          }
          ring(e.x,e.z,Math.max(.3,R*.36),R+.65+tier*.13,.48,ink,{follow:'sq',thick:2});
          if(!reduce){
            ring(e.x,e.z,Math.max(.2,R*.21),R+.34+tier*.10,.65,tier===1?gold:blue,{follow:'sq',thick:1});
            if(tier>=2&&!lowFx())ring(e.x,e.z,R*.72,R+1.20,.30,'#F3FBFF',{follow:'sq',thick:1});
            const dots=lowFx()?9:10+tier*6;
            for(let i=0;i<dots;i++){
              const a=i*2.39996323, bend=.9+(i%4)*.29;
              part(e.x+Math.cos(a)*R*.36,.25+(i%3)*.14,e.z+Math.sin(a)*R*.28,
                Math.cos(a)*bend*(1+tier*.28),3.1+(i%5)*.42,q.vz+Math.sin(a)*bend,
                .32+(i%4)*.075,i%3===0?gold:i%3===1?blue:'#F3FBFF',i%4===0?2:1,8);
            }
          }
          float(q.x,2.1+.3*R,q.z,`${e.name} 등장! 화력 +${e.pct}%`,ink,{life:1.6,vz:q.vz,rise:.42,pill:true,nativeLabel:true});
          break;
        }
        case 'tick': tickAt.set(e.row, time); if (Math.random() < 0.5) fx('spark', e.x, 1.2 + Math.random(), e.z, 0.07); break;
        case 'gain':
          countTint = 1;
          if (e.why === 'crate') float(e.x, 2.4, e.z, '+' + e.n, '#DDF3FF', { icon: 'men', out: PANEL.good.out });
          break;
        case 'recovered': addTroopsLabel(returnedTroops,e.n); break;
        case 'loss': {
          countTint = -1;
          // 붉은 기는 눈에 띄는 손실에만, 0.4초에 한 번(작은 손실이 이어져도 부대가 계속 빨갛지 않게)
          if (e.n >= Math.max(2, q.n * 0.02) && time - hurtAt > 0.4) { hurtAt = time; hurtSeed = (hurtSeed + 3) % 11; }
          // 못 부순 상자·철창에 부딪혀 잃은 병사: 상자 자리에 병사 아이콘과 '-n'(F4 — 무엇 때문에 잃었는지 보이게)
          if (e.cause === 'crate') float(e.x, 2.3, e.z, '-' + e.n, '#FFC2B3', { icon: 'men', out: PANEL.bad.out, life: 1.2 });
          else if (e.cause !== 'gate') addTroopsLabel(lostTroops,e.n);
          if (e.n >= Math.max(5, q.n * 0.08)) shake(0.18);
          // 쓰러진 병사: 연기 + 철모가 튀어 오른다 — 다음 그리기에서 빠진 그림 자리에(빠진 그림이 없으면 몇 군데)
          pendingLoss += e.n;
          break;
        }
        case 'duelBreak':   // 보스가 데려온 큰 몸이 부서졌다: 불통은 폭발, 분신은 연기, 벽은 돌가루
          if (e.what === 'hot-drum' || e.what === 'hot-coal') { fx('boom', e.x, 0.9, e.z, 0.5); burst(e.x, 0.8, e.z, 12, FX_COL.boom, 4, 5, 0.6); ring(e.x, e.z, 0.5, 6, 0.4, '#FFB347', { thick: 2 }); shake(0.3); }
          else if (e.what === 'snowball') { burst(e.x, 0.9, e.z, 22, ['#FFFFFF', '#DCEBFA', '#A9C6E8'], 5, 5, 0.7); fx('puff', e.x, 0.9, e.z, 0.7); ring(e.x, e.z, 0.4, 3, 0.3, '#DCEBFA', { thick: 2 }); shake(0.22); }
          else if (e.what === 'decoy') { fx('puff', e.x, 2, e.z, 0.7); fx('puff', e.x, 0.8, e.z, 0.6); burst(e.x, 1.5, e.z, 14, FX_COL.purple, 3, 3); }
          else { burst(e.x, 1, e.z, 20, FX_COL.dust, 5, 5, 0.8); fx('puff', e.x, 0.8, e.z, 0.6); shake(0.3); }
          break;
        case 'duelRecoil': fx('boom', e.x, 2.4, e.z - 0.5, 0.6); shake(0.35); break;   // 되받은 불통이 보스를 때렸다
        case 'kill': {
          if(e.explosive)break; // the actual blast provides the death presentation
          const big = e.kind === 'brute', air=e.airY??0;
          if ((big || e.elite) && !reduce && !lowFx()) {
            ring(e.x, e.z, 0.22, big ? 1.8 : 1.25, 0.24, s.mode === 'raid' ? '#D7A5DC' : '#F4D2A3', { thick: 1 });
          }
          fx('puff', e.x, (big ? 0.9 : 0.5)+air, e.z, big ? 0.4 : 0.3, { step: big ? 0 : 1 });
          const kc = e.elite ? eliteColor(e.elite).burst : e.kind === 'spit' ? FX_COL.purple : FOE_BURST[curBid] || FX_COL.green;
          if (e.by === 'drum' && lastBlast) {
            // 드럼통 폭발: 폭발 가운데에서 바깥으로 날아간다(위로 높이, 멀리)
            const dx = e.x - lastBlast.x, dz = e.z - lastBlast.z, d = Math.max(0.3, Math.hypot(dx, dz));
            for (let i = 0; i < (big ? 12 : 8); i++) part(e.x, (big ? 1.1 : 0.7) + Math.random() * 0.4, e.z, (dx / d) * (3 + Math.random() * 4) + (Math.random() - 0.5), 4 + Math.random() * 4, (dz / d) * (3 + Math.random() * 4) + (Math.random() - 0.5), 0.75 + Math.random() * 0.3, kc[i % kc.length], Math.random() < 0.4 ? 2 : 1);
          } else if (e.by === 'sniper' || e.by === 'hero') {
            // 저격: 맞은 쪽 반대로(먼 쪽으로) 길게 튕겨 나간다
            for (let i = 0; i < (big ? 12 : 7); i++) part(e.x + (Math.random() - 0.5) * 0.3, (big ? 1.2 : 0.7) + Math.random() * 0.4, e.z, (Math.random() - 0.5) * 1.6, 1 + Math.random() * 2, 7 + Math.random() * 7, 0.5 + Math.random() * 0.25, kc[i % kc.length], Math.random() < 0.3 ? 2 : 1);
          } else if (e.by === 'rocket') {
            // 로켓: 위로 솟았다 떨어진다
            burst(e.x, big ? 1.2 : 0.7, e.z, big ? 16 : 9, kc, 2.2, 7.5, 0.85);
          } else if (e.by === 'flame') {
            // 불 지대(화염병): 그을린 재와 불씨가 낮게 흩어지고 연기 한 줄기가 오른다(튀어 나가지 않고 그 자리에서 타 버린다)
            burst(e.x, big ? 0.9 : 0.5, e.z, big ? 12 : 7, FIRE_COL.ash, 1.4, 2.2, 0.7);
            part(e.x, big ? 1.2 : 0.8, e.z, (Math.random() - 0.5) * 0.3, 0.9, 0, 0.8, '#9AA2B0', 1, -0.6, 'smoke');
          } else {
            burst(e.x, (big ? 1.2 : 0.7)+air, e.z, big ? 14 : 7, kc, big ? 3.5 : 2.5, 3);
            // 전차 포탄 몫: 총으로 잡은 자리에 작은 터짐(전차가 차지하는 병력 몫만큼)
            if (shotShare[3] > 0 && Math.random() < shotShare[3]) { fx('boom', e.x, 0.7, e.z, 0.18); burst(e.x, 0.7, e.z, 5, FX_COL.boom, 3, 3, 0.4); }
          }
          if (big) shake(0.15);
          break;
        }
        case 'bite': {
          const fk = e.kind === 'runner' ? 'runner' : e.kind === 'brute' ? 'brute' : 'grunt';
          const sk = skinOf(fk, curBid);
          // 문 좀비의 무리 변형(a·b)을 이어 쓴다 — 방금 죽은 그 좀비(같은 종류·자리)를 찾는다, 없으면 기본 색
          let alt = '', shield = false, nativeFoe = e.elite || fk;
          for (const g of s.foes) if (g.kind === e.kind && g.x === e.x && g.z === e.z) { alt = ALT3[g.seed % 3]; shield = g.elite === 'shield'; nativeFoe = g.elite || fk; break; }
          fx('lunge', e.x, 0, e.z, 0.14, { sheet: atlas.has(sk) ? sk : fk, foe: fk, nativeFoe, alt, shield });
          burst(e.x, 0.7, e.z, 5, FX_COL.blood, 2, 2.5);
          break;
        }
        case 'wallBreak':
          if (e.kind === 'door') {
            // 장갑문이 뚫렸다: 두 짝이 털썩 주저앉고(doorDrop) 쇳조각·불꽃·먼지 — 벽보다 묵직하게
            const d = s.props.find((p) => p.kind === 'door' && p.z === e.z && Math.abs((p.x0 + p.x1) / 2 - e.x) < 0.01);
            if (d) fx('doorDrop', e.x, 0, e.z, 0.4, { x0: d.x0, x1: d.x1 });
            burst(e.x, 1, e.z, 30, FX_COL.iron, 5.5, 5, 0.8);
            burst(e.x, 1.2, e.z, 10, ['#FFF4B0', '#FFB347'], 4, 4, 0.4);
            fx('puff', e.x, 0.5, e.z, 0.4);
            shake(0.4);
            break;
          }
          burst(e.x, 0.9, e.z, 26, FX_COL.stone, 5, 5, 0.7);
          fx('puff', e.x, 0.7, e.z, 0.35);
          shake(0.3);
          break;
        case 'sawBite':   // 49절 톱날에 처음 닿았다: 쇳불꽃 + 핏방울, 붉은 번쩍임·흔들림(한 입에 크게 잃는다)
          burst(e.x, 0.6, e.z, 16, ['#FFF4B0', '#FFB347', '#DDE3EA'], 6, 4, 0.45);
          burst(q.x, 0.8, q.z, 10, FX_COL.blood, 3, 3);
          screenFlash(0.22, '232,56,79');
          shake(0.35);
          break;
        case 'rockFall':   // 78절 낙석: 흙먼지 + 흔들림
          burst(e.x, 0.4, e.z, 18, ['#8A7F86', '#C9B8A8', '#5A4A50'], 5, 4, 0.5);
          shake(0.25);
          break;
        case 'fireHit':   // 78절 길의 불에 닿았다
          burst(e.x, 0.8, e.z, 10, ['#FF9A3D', '#FFD84A', '#E8384F'], 3, 3, 0.4);
          screenFlash(0.12, '255,120,60');
          break;
        case 'sawFoe':   // 73절 규칙 3: 톱날에 갈린 좀비 — 쇳불꽃 + 초록 파편
          burst(e.x, 0.6, e.z, 12, ['#FFF4B0', '#9BE36B', '#5FBF3A'], 5, 3.5, 0.4);
          break;
        case 'drumHit':   // 60절 드럼통에 닿아 터졌다(개편 판): 폭발은 'blast'가 그리고, 여기는 분대가 다친 것 — 핏방울 · 붉은 번쩍임
          burst(q.x, 0.8, q.z, 12, FX_COL.blood, 3, 3);
          screenFlash(0.3, '232,56,79');
          shake(0.5);
          break;
        case 'wallCrash':
          burst(e.x, 0.9, e.z, 22, e.kind === 'door' ? FX_COL.iron : FX_COL.stone, 4, 4, 0.7);
          burst(q.x, 0.8, q.z, 10, FX_COL.blood, 3, 3);
          screenFlash(0.28, '232,56,79');
          shake(0.45);
          break;
        case 'crate': {
          burst(e.x, 1, e.z, 22, FX_COL.wood, 5, 5, 0.7);
          fx('puff', e.x, 0.8, e.z, 0.3);
          if (e.type === 'lucky' && !(e.size > 0)) {   // 39.6 꽝: 초록 독가스가 피어오른다
            float(e.x, 2.6, e.z, '-', '#FF5E7A', { life: 1.4 });
            for (let k = 0; k < 14; k++) part(e.x + (Math.random() - 0.5) * 1.6, 0.6 + Math.random(), e.z, (Math.random() - 0.5) * 2, 1 + Math.random() * 2, q.vz || 0, 1.2, '#8FE36B', 3, -1);
            fx('puff', e.x, 0.8, e.z, 0.6, { step: 1 });
          } else if (e.type === 'lucky') {   // 행운 상자(22절): 소·중·대 크기만큼 별이 튄다
            const col = e.size >= 3 ? '#FF9F43' : e.size === 2 ? '#6CC0FF' : '#9AA0AE';   // 등급 색(ENDGAME.md 23.6): 소 = 일반 회색 · 중 = 희귀 파랑 · 대 = 전설 주황
            float(e.x, 2.6, e.z, '+'.repeat(Math.max(1, Math.min(3, e.size | 0))), '#FFE38A', { life: 1.4 });   // 글꼴에 한글이 없다 — + ++ +++
            for (let k = 0; k < 6 * e.size; k++) part(e.x + (Math.random() - 0.5) * 1.6, 1 + Math.random(), e.z, (Math.random() - 0.5) * 3, 3 + Math.random() * 3, q.vz || 0, 0.9, col, 1, 3, 'star');
            if (e.size >= 3) { screenFlash(0.2, '255,159,67'); powerSurge(WTIER[e.tier | 0] || col, true); }
          }
          if (e.type === 'gun') {
            // 무기 강화: 새 단계 색 빛기둥이 분대에서 솟고(powerSurge), 상자 자리에서 별이 튄다
            const tc = WTIER[e.tier | 0] || WTIER[1];
            float(e.x, 2.6, e.z, '+1', '#FFE38A', { icon: 'gun', life: 1.2 }); screenFlash(0.16, '255,220,120');
            powerSurge(tc, true);
            fx('glow', e.x, 1, e.z, 0.4, { col: tc, r: 3.2 });
            ring(q.x, q.z, 0.3, R + 1.6, 0.45, tc, { follow: 'sq', thick: 2 });
            for (let k = 0; k < 8; k++) part(e.x + (Math.random() - 0.5) * 1.6, 1 + Math.random(), e.z, (Math.random() - 0.5) * 3, 3 + Math.random() * 3, q.vz || 0, 0.9, tc, 1, 3, 'star');
          }
          else if (e.type === 'fx') {
            // 탄종 상자: 그 탄 효과의 레벨('Lv2')과 탄종 색 불꽃(글자는 DOM 알림). 글자 색은 특수병 레벨 업과 같은 짝 — 미리 구운 글자만 쓴다
            const col = AMMO_COL[e.a] || '#FFFFFF';
            float(e.x, 2.6, e.z, 'Lv' + e.lv, '#FFF09A', { icon: AMMO_COL[e.a] ? 'fx_' + e.a : null, out: PANEL.unit.out, life: 1.3 });
            burst(e.x, 1.2, e.z, 16, [col, '#FFFFFF', col], 3.5, 4, 0.6);
            ring(e.x, e.z, 0.2, 1.6, 0.35, col);
            powerSurge(col);
            fx('glow', e.x, 1, e.z, 0.35, { col, r: 2.6 });
            screenFlash(0.14, '255,220,120');
          }
          else if (e.type === 'gunlv') {   // 69.2: ★ · 탄 효과가 끝난 뒤의 무기 상자 — 총 Lv +1
            float(e.x, 2.6, e.z, 'Lv' + e.lv, '#FFF09A', { icon: 'gun', out: PANEL.unit.out, life: 1.3 });
            powerSurge('#FFE38A');
            for (let k = 0; k < 8; k++) part(e.x + (Math.random() - 0.5) * 1.6, 1 + Math.random(), e.z, (Math.random() - 0.5) * 3, 3 + Math.random() * 3, q.vz || 0, 0.9, '#FFE38A', 1, 3, 'star');
          }
          else if (e.type === 'men') {
            // BR's committed receipt has the real gain; legacy crates still use their existing gain event.
            if(Number.isSafeInteger(e.troops)&&e.troops>0){
              countTint=1;countPop=1;
              float(q.x,3.3+.3*R,q.z,'+'+e.troops,'#DDF3FF',{icon:'men',out:PANEL.good.out,scale:2,life:1.0,vz:q.vz,rise:.8,pill:true});
            }
          }
          else { float(e.x, 2.6, e.z, '+' + e.v, '#FFE38A', { icon: 'coin', life: 1.2 }); coinFly(e.x, 1.2, e.z, Math.ceil(e.v / 5)); }
          break;
        }
        case 'crateMiss':
          burst(e.x, 0.8, e.z, 12, FX_COL.wood, 3, 3);
          break;
        case 'cageOpen':
          burst(e.x, 1, e.z, 18, FX_COL.iron, 4.5, 4, 0.7);
          fx('puff', e.x, 0.8, e.z, 0.3);
          break;
        case 'cageMiss':
          burst(e.x, 1, e.z, 14, FX_COL.iron, 3, 3);
          fx('sadCaptive', e.x, 0, e.z, 1.3, { k: e.k || 'medic' });
          break;
        case 'spitFire': burst(e.x, 1.2, e.z, 4, FX_COL.purple, 1.2, 2); break;
        case 'pool':   // 오염 좀비가 터졌다: 보라 물방울이 솟는다(웅덩이는 drawGround가 그린다)
          burst(e.x, 0.6, e.z, 16, ELITE_COL.toxic.burst, 3, 4.5, 0.7);
          break;
        case 'poolHit':
          burst(e.x, 0.3, e.z, 14, ELITE_COL.toxic.burst, 3.5, 3);
          screenFlash(0.18, '190,120,255'); shake(0.25);
          break;
        case 'bomb': {   // 46.6 자폭 좀비가 터졌다: 붉은 펑 + 반경 고리(닿아서 터졌으면 붉은 번쩍임·흔들림)
          const br = e.r || 2.2;
          fx('boom', e.x, 0.8, e.z, 0.4);
          fx('glow', e.x, 0.8, e.z, 0.35, { col: '#FF5A36', r: br * 1.3 });
          ring(e.x, e.z, 0.3, br, 0.35, '#FFE2B0', { thick: 2 });
          burst(e.x, 0.9, e.z, 22, ELITE_COL.bomb.burst, 6, 5, 0.65);
          if (e.touch || e.near) { screenFlash(0.24, '255,80,50'); shake(0.45); } else shake(0.18);
          break;
        }
        case 'horn': {   // 46.7 뭉치 돌격 나팔 충격파: 금빛 고리 셋이 앞으로 번지고 밀려난 자리에 먼지
          for (let i = 0; i < 3; i++) ring(e.x, e.z + 2 + i * 4, 0.5, e.w + i * 0.6, 0.35 + i * 0.08, i ? GOLD_BULLET : '#FFF4B0', { thick: i ? 1 : 2 });
          burst(e.x, 0.4, e.z + 3, 18, [GOLD_BULLET, '#FFF4B0', '#E6D2B0'], 6, 2.5, 0.5);
          shake(0.3);
          break;
        }
        case 'leapWarn': burst(e.x, 0.2, e.z, 6, ELITE_COL.leap.burst, 1.5, 1.5, 0.4); break;
        case 'leap': burst(e.x, 0.2, e.z, 10, ['#E6D2B0', '#FFE14D'], 3, 2.5, 0.5); break;
        case 'drain': if (!lowFx() && Math.random() < 0.35) part(e.x + (Math.random() - 0.5) * 0.6, 1.2 + Math.random() * 0.5, e.z + 0.6, 0, 1.2, 0, 0.4, ELITE_COL.thief.ring, 1, -0.5); break;
        case 'boost':   // 46.1 가속 발판을 밟았다: 발밑에 노란 고리가 앞으로 번진다
          ring(e.x, q.z, 0.4, 2.4, 0.3, PAD_COL.chev, { follow: 'sq', thick: 2 });
          burst(e.x, 0.3, q.z + 1, 12, [PAD_COL.chev, PAD_COL.hot, '#FFFFFF'], 4, 2, 0.4);
          shake(0.12);
          break;
        case 'split':   // 분열 좀비가 갈라졌다: 주황 고리가 번진다
          burst(e.x, 0.6, e.z, 10, ELITE_COL.split.burst, 4, 3);
          ring(e.x, e.z, 0.3, 1.4, 0.3, ELITE_COL.split.ring);
          break;
        case 'foeCannonFire':
          pushCue({t:'tankFire'});
          burst(e.x,1.3,e.z,7,['#FFE2B0','#FF8A1F','#77717A'],2.5,2,.45);
          break;
        case 'foeCannonImpact':
          pushCue({t:'shellHit'});
          burst(e.x,.3,e.z,18,['#FFE2B0','#FF8A1F','#6E5555'],5,4,.65);
          ring(e.x,e.z,.2,2,.35,'#FF9A45',{thick:2});
          crackAt(e.x,e.z,2);
          if(e.hit){screenFlash(.18,'255,80,50');shake(.28);}
          break;
        case 'spitHit':
          burst(e.x, 0.3, e.z, 14, ['#B9F25B', '#7FC93A', '#F4FFB0'], 3.5, 3);
          if (e.hit) { screenFlash(0.18, '170,255,90'); shake(0.25); }
          break;
        case 'slam':
          bossImpactT = time;
          burst((e.x0 + e.x1) / 2, 0.3, q.z + 3, 26, bfx().dust, 7, 4);
          ring((e.x0 + e.x1) / 2, q.z + 3, 0.5, 4.5, 0.4, bfx().ring, { thick: 2 });
          if (bfx().shard) for (let i = 0; i < 8; i++) part((e.x0 + e.x1) / 2 + (Math.random() - 0.5) * 3, 0.6, q.z + 3, (Math.random() - 0.5) * 6, 3 + Math.random() * 3, (Math.random() - 0.5) * 2, 0.8, '#DDF3FF', 1, 9, bfx().shard);
          shake(0.6);
          // 내려찍은 자리: 땅이 갈라지고(drawCracks) 먼지 기둥이 솟고 번쩍인다
          crackAt((e.x0 + e.x1) / 2, q.z + 3, 3.4);
          fx('glow', (e.x0 + e.x1) / 2, 0.4, q.z + 3, 0.3, { col: bfx().ring, r: 4.5 });
          for (let i = 0; i < 6; i++) part(e.x0 + Math.random() * (e.x1 - e.x0), 0.3, q.z + 3 + (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 0.6, 2.5 + Math.random() * 2, 0, 0.9, bfx().dust[i % bfx().dust.length], 1, -0.4, 'smoke');
          if (e.hit) screenFlash(0.3, '232,56,79');
          break;
        case 'surge': surgeT = time; break;
        case 'clash': shake(0.3); break;
        case 'bossChargeWarn':   // 돌진 숨 고르기: 보스 발밑에 붉은 고리(개편 판 보스 패턴)
          if (s.boss) { ring(s.boss.x, s.boss.z, 0.5, 4, e.warn || 0.8, '#FF7A45', { thick: 2 }); fx('glow', s.boss.x, 2, s.boss.z - 0.5, e.warn || 0.8, { k: 'warn', col: '#FF5A3C', r: 5 }); }
          break;
        case 'bossCharge':   // 돌진: 먼지와 흔들림
          shake(0.25);
          if (s.boss) burst(s.boss.x, 0.2, s.boss.z, 12, bfx().dust, 4, 2);
          break;
        case 'bossRam':   // 93절: 돌진이 끝났다 — 받히면 큰 흔들림 · 붉은 번쩍임, 비키면 미끄러진 먼지 자국
          if (e.hit) { shake(0.5); screenFlash(0.35, '255,122,69'); burst(e.x, 0.4, e.z + 1, 22, bfx().dust, 6, 3, 0.7); crackAt(e.x, e.z + 1.2, 3.2); }
          else { shake(0.2); burst(e.x, 0.2, e.z, 14, bfx().dust, 4, 2); for (let i = 0; i < 4; i++) part(e.x + (Math.random() - 0.5) * 2.4, 0.2, e.z - 0.5, (Math.random() - 0.5) * 1.2, 1 + Math.random(), 1.5 + Math.random(), 0.6, FX_COL.dust[0], 2, 0, 'dust'); }
          break;
        case 'stomp':
          stompT = time;   // 짓밟기는 길 전체를 흔든다(SIM: 옆 위치와 상관없이 맞는다) — 보스 발에서 분대까지 땅이 번쩍인다
          shake(0.3);
          burst(q.x, 0.4, q.z + R * 0.6, 10, FX_COL.blood, 4, 3);
          if (s.boss) burst(s.boss.x, 0.2, s.boss.z, 10, bfx().dust, 4, 2);
          break;
        case 'boss':
          bossDeath = null;   // 무한모드: 앞 구간 보스의 쓰러지는 연출이 남아 새 보스를 가리지 않게
          bossIntroT = time;
          warnT = time;
          if (!cut) bossCut = { t: 0, boss: { def: s.boss?.def, look: s.boss?.look } };
          shake(0.4);
          break;
        case 'summon':
          roarT = time;
          if (s.boss) ring(s.boss.x, s.boss.z, 1, 7, 0.6, bfx().roar, { thick: 2 });
          shake(0.2);
          break;
        case 'enrage':
          enrageT = time;
          if (s.boss) burst(s.boss.x, 4, s.boss.z, 20, bfx().enrage, 3, 4, 0.9);
          if (s.boss) {
            // 분노: 붉은 충격파 두 겹이 길을 따라 번지고 보스 발밑이 갈라진다
            ring(s.boss.x, s.boss.z, 1, 9, 0.55, '#FF7A45', { thick: 2 });
            ring(s.boss.x, s.boss.z, 0.5, 6, 0.4, '#FFE0B0');
            crackAt(s.boss.x, s.boss.z - 0.5, 4);
            fx('glow', s.boss.x, 3, s.boss.z - 0.5, 0.5, { col: '#FF5A3C', r: 7 });
            shake(0.4);
          }
          screenFlash(0.15, '255,140,90');
          break;
        case 'bossHit': {
          bossKick=Math.min(1,Math.max(bossKick,.35+.65*e.k));
          if(!lowFx()&&time-chipT>.09){ chipT=time; // 몸에서 튀는 조각: 화면 앞쪽으로 떨어진다
            const cs=bfx().dust, m=2+Math.round(3*e.k);
            for(let i=0;i<m;i++)part(e.x+(Math.random()-.5)*2.6,2+Math.random()*2.6,e.z-.8,(Math.random()-.5)*7,2.5+Math.random()*3.5,-2-Math.random()*4,.55+Math.random()*.3,i%3?cs[i%cs.length]:'#FFF1C2',i%2?2:1,14);
          }
          break;
        }
        case 'bossBreak': // 체력 75·50·25%: 크게 한 번 휘청인다
          bossKick=1.7;
          fx('boom',e.x-.9,2.2,e.z-1,.34);fx('boom',e.x+1,3.6,e.z-1,.30);
          fx('glow',e.x,2.8,e.z-1,.32,{col:'#FFE0A0',r:6});
          ring(e.x,e.z,.8,6.5,.42,'#FFF1C2',{thick:2});
          burst(e.x,2.6,e.z-.8,lowFx()?8:26,bfx().dust,6.5,5.5,.8);
          crackAt(e.x,e.z-.4,3.2);shake(.62);screenFlash(.14,'255,240,205');
          break;
        case 'bossRetreat':
          bossDeath = { t0: time, retreat: true };
          break;
        case 'bossDead':
          bossDeath = { t0: time, x: e.x, z: e.z, n: 0 };
          fx('glow', e.x, 3, e.z - 0.5, 0.5, { col: '#FFFFFF', r: 7 });
          screenFlash(0.5, '255,255,255');
          shake(0.8);
          break;
        case 'pet':
          // 기존 솜씨 FX를 그대로 두고 발동한 인간 동료 얼굴만 잠깐 표시한다.
          if (supportByFx.has(e.fx)) supportAt.set(supportByFx.get(e.fx), time);
          if (e.fx === 'block') ring(e.x, e.z, 0.3, 1.6, 0.3, '#7CE07A', { thick: 2 });
          else if (e.fx === 'cheer') part(e.x, 1.2, e.z, 0, 2.2, 0, 0.6, '#FFD84A', 1, 0, 'star');
          else if (e.fx === 'coin') burst(e.x, 2, e.z, 16, FX_COL.gold, 4, 4);
          else if (Math.random() < 0.5) fx('spark', q.x + (Math.random() - 0.5) * 2 * R, 1.3, q.z + R * 0.5, 0.09);
          break;
        case 'relic': {
          // 유물을 얻었다(대왕 보스 뒤): 보라·금빛 고리 둘과 위로 솟는 별, 유물 아이콘(글자는 DOM 알림 — 'card' 이벤트가 같은 틱에 온다)
          const cx = e.x ?? q.x, cz = e.z ?? q.z;
          ring(cx, cz, 0.3, R + 1.8, 0.6, RELIC_COL, { follow: 'sq', thick: 2 });
          ring(cx, cz, 0.2, R + 0.9, 0.45, RELIC_GOLD, { follow: 'sq', thick: 2 });
          for (let k = 0; k < 10; k++) part(cx + (Math.random() - 0.5) * 2 * R, 1 + Math.random(), cz, (Math.random() - 0.5) * 1.5, 2.5 + Math.random() * 2, q.vz || 0, 0.9, RELIC_GOLD, 1, 0, 'star');
          burst(cx, 1.4, cz, 16, [RELIC_COL, '#D9C4FF', RELIC_GOLD], 3, 4, 0.7);
          if (ICONS['relic_' + e.id]) float(cx, 2.7, cz, '', '#FFFFFF', { icon: 'relic_' + e.id, life: 1.4, vz: q.vz });
          powerSurge(RELIC_COL, true);
          screenFlash(0.16, '170,130,255');
          break;
        }
        case 'relicUse': {
          // 방패막(유물)이 톱날·독침의 피해를 막았다: 분대를 따라 번지는 청록 고리 둘, 튀는 불꽃, 위로 뜨는 방패 아이콘(글자 풀이는 DOM 알림 — main.js)
          const cx = e.x ?? q.x, cz = e.z ?? q.z;
          ring(cx, cz, 0.2, 3.6, 0.55, '#4FD1C5', { follow: 'sq', thick: 2 });
          ring(cx, cz, 0.1, 1.8, 0.4, '#FFFFFF', { follow: 'sq' });
          burst(cx, 1.2, cz, 14, ['#4FD1C5', '#A6F0E6', '#FFFFFF'], 4, 4, 0.6);
          if (ICONS['relic_' + e.id]) float(cx, 2.7, cz, '', '#FFFFFF', { icon: 'relic_' + e.id, life: 1.2, vz: q.vz });
          screenFlash(0.1, '79,209,197');
          break;
        }
        case 'card': {
          // 무한모드 보스 뒤 3택 1에서 고른 카드: 분대 발밑에 금빛 고리와 작은 반짝임(글자는 DOM 알림). 특수병은 spGet·spUp이 숫자를 띄운다.
          // 유물 카드는 'relic' 이벤트가 그린다
          if (e.k === 'relic') break;
          const cx = e.x ?? q.x, cz = e.z ?? q.z;
          const col = e.k === 'ammo' || e.k === 'fx' ? AMMO_COL[e.a] || '#FFFFFF' : e.k === 'men' ? '#6CC0FF' : '#FFD84A';
          ring(cx, cz, 0.3, R + 1.2, 0.45, col, { follow: 'sq', thick: 2 });
          powerSurge(e.k === 'gun' ? WTIER[sq.tier | 0] || col : col, e.k === 'gun');
          burst(cx, 1.4, cz, 14, [col, '#FFFFFF', '#FFD84A'], 3, 4, 0.6);
          if (e.k === 'men') float(cx, 2.4, cz, '+' + (e.to - e.from), '#DDF3FF', { icon: 'men', out: PANEL.good.out, life: 1.2, vz: q.vz });
          else if (e.k === 'gun') float(cx, 2.6, cz, '+1', '#FFE38A', { icon: 'gun', life: 1.2, vz: q.vz });
          else if (e.k === 'fx' && AMMO_COL[e.a]) float(cx, 2.6, cz, 'Lv' + e.to, '#FFF09A', { icon: 'fx_' + e.a, out: PANEL.unit.out, life: 1.3, vz: q.vz });
          screenFlash(0.12, '255,220,120');
          break;
        }
        case 'combo':
          // 시너지가 켜졌다(무한모드 2단계): 분대를 따라가는 금빛 두 겹 고리와 별 — 이름·글은 DOM 알림
          ring(e.x ?? q.x, e.z ?? q.z, 0.4, R + 2, 0.6, '#FFD84A', { follow: 'sq', thick: 2 });
          ring(e.x ?? q.x, e.z ?? q.z, 0.2, R + 1, 0.45, '#FFFFFF', { follow: 'sq' });
          for (let k = 0; k < 8; k++) part(q.x + (Math.random() - 0.5) * 2 * R, 1.2, q.z, (Math.random() - 0.5) * 2, 2 + Math.random() * 1.5, q.vz, 0.7, '#FFD84A', 1, 0, 'star');
          powerSurge('#FFD84A');
          screenFlash(0.16, '255,216,74');
          break;
        case 'segClear':   // 무한모드: 보스를 잡고 다음 구간으로(승리 색종이만 — 판은 이어진다)
        case 'win':
          for (let i = 0; i < 60; i++) part(q.x + (Math.random() - 0.5) * 8, 5 + Math.random() * 3, q.z + 5 + Math.random() * 8, (Math.random() - 0.5) * 3, Math.random() * 2, (Math.random() - 0.5) * 2, 2.4, FX_COL.confetti[i % 5], 1, 2.5);
          break;
        case 'lose':
          screenFlash(0.45, '200,30,50');
          shake(0.5);
          break;
        case 'breach': {   // 적이 부대에 닿지 않고 방어선을 넘었다
          const z = s.raid.front.lineZ;
          float(e.x, 1.6, z, '돌파', '#FFB4A8', { life: 0.9, nativeLabel: true });   // 한글은 비트맵 글꼴에 없다
          ring(e.x, z, 0.3, 1.8, 0.4, '#FF6B5E', { thick: 2 });
          screenFlash(0.1, '200,30,50');
          break;
        }
        // 분대가 한 일(방어전)
        case 'crewBlock': case 'wallHit': {   // 적이 바리케이드를 뜯는 동안 조각이 튀고, 가끔 한 번 적는다(남은 양은 막대가 보인다)
          const key = e.t, last = wallFx.get(key) ?? { chip: -9, text: -9 };
          if (s.t < last.chip) last.chip = last.text = -9;   // 새 판
          if (s.t - last.chip >= 0.2) { last.chip = s.t; burst(e.x, 0.8, e.z, 4, ['#C89551', '#8A5B2E', '#F1D8A0'], 3, 3); }
          if (s.t - last.text >= 2.5) { last.text = s.t; float(e.x, 1.9, e.z, '길 막는 중', '#BFF3D2', { life: 1, rise: 0.8, nativeLabel: true }); }
          wallFx.set(key, last);
          break;
        }
        case 'crewBreak':
          float(e.x, 2.8, e.z, '바리케이드 부서짐', '#FFB4A8', { life: 1.2, rise: 0.4, nativeLabel: true });
          for (const dx of [-3, 0, 3]) burst(e.x + dx, 0.8, e.z, 10, ['#C89551', '#8A5B2E', '#F1D8A0'], 4, 4);
          break;
        case 'crewBuild':
          float(e.x, 2.8, e.z, '바리케이드 다시 세움', '#FFE49A', { life: 1.2, rise: 0.4, nativeLabel: true });
          break;
        case 'crewFlare':
          if (flares.length < 4) flares.push({ x: e.hitX, z: e.hitZ, secs: e.secs, t0: s.t });
          float(q.x, 3.2 + 0.3 * R, q.z, '조명탄', '#FFE49A', { life: 0.9, rise: 0.5, nativeLabel: true });
          break;
        case 'folkJoin':
          countTint = 1;
          float(e.x, 2.4, e.z, '+' + e.n, '#DDF3FF', { icon: 'men', out: PANEL.good.out, life: 1.1 });
          ring(e.x, e.z, 0.3, 1.6, 0.35, '#FFE9A0');
          break;
        case 'spGet':
          pendingGet.push({ k: e.k, x: e.x ?? q.x, z: e.z ?? q.z, t: time });
          float(e.x ?? q.x, 2.4, e.z ?? q.z, '+1', '#FFF09A', { icon: e.k, out: PANEL.unit.out, life: 1.1 });
          break;
        case 'spFull':
          float(e.x ?? q.x, 2.4, e.z ?? q.z, '+' + e.n, '#DDF3FF', { icon: 'men', out: PANEL.good.out, life: 1.1 });
          break;
        case 'spUp': {
          // 같은 특수병을 또 구했다(SIM 9): 'Lv2' + 그 특수병 자리에서 금빛 반짝임(별은 drawSpecial이 크게)
          spUpAt.set(e.id, time); spBig.set(e.id, 1);
          float(e.x ?? q.x, 2.4, e.z ?? q.z, 'Lv' + e.lv, '#FFF09A', { icon: e.k, out: PANEL.unit.out, life: 1.3 });
          const i = sp.findIndex((m) => m.id === e.id);
          if (i >= 0) { const pos = specialSlot(s, q, i, R, q.x); burst(pos.x, 1.1, pos.z, 16, FX_COL.gold, 3, 4); ring(pos.x, pos.z, 0.2, 1.4, 0.35, '#FFD84A'); fx('glow', pos.x, 1, pos.z, 0.4, { col: '#FFD84A', r: 1.8 }); }
          screenFlash(0.12, '255,220,120');
          break;
        }
        case 'flip': {
          // 역전(SIM 9): 칸 번쩍임·'역전!' 글자(drawRow·drawFlips) + 파란 불꽃
          let slot = flips[0];
          for (const f of flips) { if (!f.on) { slot = f; break; } if (f.t > slot.t) slot = f; }
          slot.on = true; slot.t = 0; slot.x = e.x; slot.z = e.z; slot.row = e.row; slot.x0 = e.x0;
          burst(e.x, 1.6, e.z, 26, FX_COL.good, 4.5, 4.5, 0.7);
          ring(e.x, e.z, 0.4, 2.6, 0.35, '#6CC0FF', { thick: 2 });
          screenFlash(0.1, '108,192,255');
          break;
        }
        case 'capped':
          float(e.x, 3.6, e.z, 'MAX', '#FFF09A', { out: PANEL.unit.out, life: 0.9, rise: 1 });
          burst(e.x, 2.6, e.z, 14, FX_COL.gold, 3, 3);
          break;
        case 'spLose': {
          const i = Math.min(2, sp.length);
          const pos = specialSlot(s, q, i, R, q.x, e.k);
          if (e.cause === 'escort') fx('spRun', pos.x, 0, pos.z, 1.5, { k: e.k, vx: pos.x < q.x ? -2.2 : 2.2, vz: -3 });
          else { fx('spHit', pos.x, 0, pos.z, 0.75, { k: e.k }); burst(pos.x, 0.8, pos.z, 6, FX_COL.gold, 2, 3); }
          break;
        }
        case 'snipe': {
          snipeT = time;
          let x0 = q.x, z0 = q.z, y0 = 1.1;
          if (e.src === 'hero') { x0 = heroDrawX(s, q.x, R) + 0.22; z0 = heroDrawZ(s, q, R); y0 = 1.25; }   // 나비 총구(스킬 장: 머리 오른쪽 위 총열 끝)
          let lv = 1, big = 0;
          // 꿰뚫는 저격(관통 + 저격수 시너지): 첫 표적에서 일직선 뒤 표적까지 이어진 선 — 총구 반짝임·굵은 첫 발은 앞 발이 이미 냈다
          if (e.thru) {
            const i = sp.findIndex((m) => m.k === 'sniper');
            lv = i >= 0 ? sp[i].lv || 1 : 1;
            tracer(e.x0, 0.7, e.z0, e.x1, 0.7, e.z1, lv >= 3 ? '#7FE8FF' : '#F4F7FF', 0.12, lv >= 2 ? 2 : 1, '#FFFFFF');
            fx('spark', e.x1, 0.7, e.z1, 0.1);
            break;
          }
          if (e.src !== 'hero') {
            const i = sp.findIndex((m) => m.k === 'sniper');
            if (i >= 0) { const p = specialSlot(s, q, i, R, q.x); x0 = p.x; z0 = p.z; y0 = 1.2; lv = sp[i].lv || 1; if (spBig.get(sp[i].id)) { spBig.delete(sp[i].id); big = 1; } }
          }
          // 저격수 레벨: Lv1 가는 선 → Lv2 굵은 선(흰 심)·착탄 고리 → Lv3 레일 빔(청록, 오래 남는다)·관통 파편. 나비가 짝이면 나비 색이 섞인다
          const pair = e.src !== 'hero' && s.hero && s.hero.id === 'nabi';
          if (e.src === 'hero') tracer(x0, y0, z0, e.x1, 0.7, e.z1, '#7FF0E2', 0.1);
          else if (lv <= 1) tracer(x0, y0, z0, e.x1, 0.7, e.z1, pair ? '#C8F5C8' : '#FFF4B0', 0.08, 1 + big);
          else if (lv === 2) tracer(x0, y0, z0, e.x1, 0.7, e.z1, pair ? '#A6F0D2' : '#FFD84A', 0.12, 2 + big, '#FFFFFF');
          else tracer(x0, y0, z0, e.x1, 0.7, e.z1, '#7FE8FF', 0.18, 3, '#FFFFFF');
          fx('glint', x0, y0 + 0.1, z0, lv >= 3 ? 0.2 : 0.12);
          if (lv >= 3) fx('glint', x0, y0 + 0.5, z0, 0.14);
          fx('spark', e.x1, 0.7, e.z1, 0.1);
          if (lv >= 2 && e.src !== 'hero') ring(e.x1, e.z1, 0.1, lv >= 3 ? 0.9 : 0.6, 0.2, lv >= 3 ? '#7FE8FF' : '#FFF4B0');
          if (lv >= 3 && e.src !== 'hero') for (let k = 0; k < 6; k++) part(e.x1, 0.7, e.z1, (Math.random() - 0.5) * 1.5, 0.8 + Math.random() * 1.5, 6 + Math.random() * 6, 0.35, k & 1 ? '#DDF3FF' : '#7FE8FF', 1, 6);
          break;
        }
        case 'rocket': {
          rocketT = time;
          const i = sp.findIndex((m) => m.k === 'rocket');
          const p = i >= 0 ? specialSlot(s, q, i, R, q.x) : { x: q.x, z: q.z };
          if (i >= 0 && (sp[i].lv || 1) >= 2) for (let k = 0; k < 5; k++) part(p.x + (Math.random() - 0.5) * 0.3, 0.9, p.z - 0.3, (Math.random() - 0.5) * 1.2, 0.5 + Math.random(), -2 - Math.random() * 2, 0.3, k & 1 ? '#FFB347' : '#FF7A3C', 1, 0);
          for (let k = 0; k < 6; k++) part(p.x + (Math.random() - 0.5) * 0.4, 0.9, p.z - 0.3, (Math.random() - 0.5) * 1.5, 0.8 + Math.random(), -1.5 - Math.random() * 1.5, 0.5, '#C9CED6', 1, 0, 'smoke');
          break;
        }
        case 'flame': {
          // 화염병이 불 지대를 깔았다: 화염병 자리에서 병이 포물선으로 날아가(FIRE_IGNITE초) 깨지며 불이 번진다. 지대는 core가 이미 놓았다 —
          // 바닥 네모(타는 범위)는 이 틱부터 그리고(drawFire), 병이 닿을 때까지 불꽃이 차오른다
          flameT = time;
          const i = sp.findIndex((m) => m.k === 'flame');
          const p = i >= 0 ? specialSlot(s, q, i, R, q.x) : { x: e.x0, z: e.z0 };
          fx('bottle', p.x + 0.3, 1.5, p.z, FIRE_IGNITE, { tx: e.x, tz: e.z });
          break;
        }
        case 'boom': {
          // 폭발 고리는 실제 반경(e.r)까지만 — 로켓병 레벨(반경 2.2 · 2.6 · 3.0m)이 높을수록 파편이 많고, Lv3은 충격파 고리 하나 더 + 바닥 그을음
          const br = e.r || 2.2, blv = br >= 2.9 ? 3 : br >= 2.5 ? 2 : 1;
          // 잦은 로켓(높은 레벨·쌍발)은 화면을 덮지 않게: 0.35초 안에 또 터지거나 쌍발의 둘째면 빛·흔들림 없이 작은 펑과 고리만(33절)
          const busy = time - boomT < 0.35 || e.small;
          if (!busy) boomT = time;
          fx('boom', e.x, 0.8, e.z, busy ? 0.24 : blv >= 3 ? 0.4 : 0.32, busy ? null : { r: br * 0.62 });
          if (!busy && !bg3Fx) fx('glow', e.x, 0.8, e.z, 0.24, { col: '#FFB347', r: Math.min(3.2, br * 1.1) });
          ring(e.x, e.z, 0.3, br, 0.35, '#FFF4B0', { thick: busy ? 1 : 2 });
          burst(e.x, 0.8, e.z, busy ? 6 : blv === 1 ? 16 : blv === 2 ? 22 : 26, FX_COL.boom, blv >= 3 ? 6 : 5, 4, 0.6);
          if (busy) break;
          if (blv >= 3) {
            ring(e.x, e.z, br * 0.45, br, 0.5, '#FFFFFF');
            let c = scorches[0];
            for (const k of scorches) { if (!k.on) { c = k; break; } if (k.t > c.t) c = k; }
            c.on = true; c.x = e.x; c.z = e.z; c.r = br * 0.55; c.t = 0; c.T = SCORCH_T;
          }
          shake(blv >= 3 ? 0.2 : 0.12);
          break;
        }
        case 'blast': {
          // 폭발 드럼통(무한모드 2단계): 큰 펑 셋 + 실제 반경(e.r)까지 번지는 불꽃 고리 두 겹 + 빨간 통 조각 + 오래 남는 그을음. 폭발은 분대를 안 다친다(붉은 번쩍임 없이 주황 — 닿아서 다친 몫은 'drumHit')
          const br = e.r || OBSTACLES.drum.r;
          lastBlast = { x: e.x, z: e.z, t: time };
          fx('boom', e.x, 0.9, e.z, 0.45, { r: Math.min(2.2, br * 0.62) });
          if (!bg3Fx) fx('glow', e.x, 0.9, e.z, 0.4, { col: '#FF9A4A', r: br * 1.4 });
          fx('boom', e.x - br * 0.3, 0.6, e.z + br * 0.15, 0.36);
          fx('boom', e.x + br * 0.3, 1.3, e.z - br * 0.1, 0.4);
          ring(e.x, e.z, 0.3, br, 0.4, '#FFF4B0', { thick: 2 });
          ring(e.x, e.z, br * 0.5, br, 0.6, '#FF7A45');
          burst(e.x, 1, e.z, 30, FX_COL.boom, 6.5, 6, 0.75);
          burst(e.x, 0.8, e.z, 10, FX_COL.drum, 5, 8, 0.95);
          for (let k = 0; k < 5; k++) part(e.x + (Math.random() - 0.5) * br, 0.6, e.z + (Math.random() - 0.5) * br, (Math.random() - 0.5), 1.4 + Math.random(), (Math.random() - 0.5), 0.9, '#9AA2B0', 1, -0.5, 'smoke');
          let c = scorches[0];
          for (const k of scorches) { if (!k.on) { c = k; break; } if (k.t > c.t) c = k; }
          c.on = true; c.x = e.x; c.z = e.z; c.r = br * 0.6; c.t = 0; c.T = 2.5;
          screenFlash(e.by === 'chain' ? 0.14 : 0.22, '255,150,80');
          shake(e.by === 'chain' ? 0.25 : 0.4);
          break;
        }
        case 'luckSeal':   // 39.4: 셋 중 하나 — 다른 칸 상자가 열려 이 상자는 잠겼다(잔해로)
        case 'crateLost': {
          // 폭발에 휩쓸려 내용물째 부서진 상자·철창: 그을린 파편 + 그 자리에 잔해(분대가 지나갈 때까지). 철창의 포로는 울며 달아난다(합류 없음)
          const cage = e.kind === 'cage';
          burst(e.x, 1, e.z, 22, cage ? FX_COL.iron : FX_COL.charred, 5, 6, 0.8);
          fx('puff', e.x, 0.6, e.z, 0.45, { step: 1 });
          if (cage && e.reward && e.reward.k) fx('spRun', e.x, 0, e.z, 1.5, { k: e.reward.k, vx: e.x < 0 ? -2.4 : 2.4, vz: -1.2 });
          const src = s.props.find((p) => (p.kind === 'crate' || p.kind === 'cage') && !p.alive && p.z === e.z && Math.abs((p.x0 + p.x1) / 2 - e.x) < 0.01);
          let w = wrecks[0];
          for (const k of wrecks) { if (!k.on) { w = k; break; } if (k.z < w.z) w = k; }
          w.on = true; w.kind = cage ? 'cage' : 'crate'; w.z = e.z; w.seed = (Math.abs(Math.round(e.z * 7 + e.x * 13)) % 97) | 0;
          w.x0 = src ? src.x0 : e.x - 0.8; w.x1 = src ? src.x1 : e.x + 0.8;
          break;
        }
        case 'heal': {
          // 회복은 틱마다 조금씩 오므로 모아서 0.5초에 한 번만 보여 준다
          healSum += e.n;
          if (time - healShown < 0.5) break;
          healShown = time;
          healT = time;
          const m = Math.min(6, Math.max(2, healSum));
          for (let i = 0; i < m; i++) part(q.x + (Math.random() - 0.5) * R * 2, 0.6 + Math.random(), q.z + (Math.random() - 0.5) * R, 0, 2 + Math.random() * 1.5, 0, 0.8, '#7CE07A', 1, 0, 'plus');
          // 의무병 Lv2+: 의무병 자리에서 초록 방울이 포물선으로 분대에 날아든다. Lv3: 분대 발밑에 초록 고리가 한 번 번진다
          const mi = sp.findIndex((u) => u.k === 'medic');
          const mlv = mi >= 0 ? sp[mi].lv || 1 : 0;
          if (mlv >= 2) {
            const mp = specialSlot(s, q, mi, R, q.x), T = 0.4;
            for (let i = 0; i < (mlv >= 3 ? 5 : 3); i++) {
              const tx = q.x + (Math.random() - 0.5) * R * 1.6, tz = q.z + (Math.random() - 0.3) * R;
              part(mp.x, 1.2, mp.z, (tx - mp.x) / T, 9 * T * 0.5 + 0.6, (tz - mp.z) / T + (q.vz || 0), T, '#7CE07A', 1, 9, 'plus');
            }
            if (mlv >= 3) ring(q.x, q.z, 0.4, R + 0.6, 0.45, '#7CE07A', { follow: 'sq' });
          }
          float(q.x + R + 0.5, 1.8, q.z, '+' + healSum, '#C9F5B8', { out: '#1E5A2E', life: 0.8, vz: q.vz });
          healSum = 0;
          break;
        }
        // 관통: 뚫고 나간 총알이 앞 좀비에서 뒤 좀비까지 흰 꼬리를 남기고, 뒤에서 불꽃(초당 20번까지)
        case 'pierce':
          if (time - pierceT > 0.05) { pierceT = time; tracer(e.x, 0.75, e.z0, e.x, 0.75, e.z1, '#F4F7FF', 0.1, 2, '#FFFFFF'); fx('spark', e.x, 0.7, e.z1, 0.08); }
          break;
        // 24절 새 탄: 전격 사슬(점 사이 보라 불꽃 — 초당 15번까지) · 뇌운 벼락 · 부식 웅덩이·녹아내림 · 치료(분홍 하트·숫자) · 야전 병원
        case 'zap':
          if (time - zapT > 0.066) {
            zapT = time;
            const P = e.pts || [];
            for (let i = 2; i + 1 < P.length; i += 2) for (let k = 0; k < 3; k++) { const u = Math.random(); part(P[i - 2] + (P[i] - P[i - 2]) * u + (Math.random() - 0.5) * 0.3, 0.8 + Math.random() * 0.4, P[i - 1] + (P[i + 1] - P[i - 1]) * u, 0, 0.5, 0, 0.18, k ? '#D6CCFF' : '#FFFFFF', 1, 0); }
          }
          break;
        case 'bolt': ring(e.x, e.z, 0.2, e.r, 0.35, '#D6CCFF', { thick: 2 }); burst(e.x, 1.2, e.z, 10, ['#FFFFFF', '#D6CCFF', '#7A5CFF'], 4, 6, 0.4); screenFlash(0.08, '214,204,255'); break;
        case 'acidPool': ring(e.x, e.z, e.r * 0.6, e.r, e.T, '#9BE36B'); break;
        case 'melt': burst(e.x, 0.8, e.z, 8, ['#9BE36B', '#3FA65A', '#E8FFB0'], 2.5, 3, 0.5); break;
        case 'cure':
          cureSum += e.n | 0;
          if (time - cureT > 0.35 || e.boss) { cureT = time; float(e.x, 1.8, e.z, '+' + cureSum, '#FFE4EF', { out: '#B03C70', life: 0.8, vz: q.vz }); part(e.x, 1.2, e.z, 0, 2, q.vz || 0, 0.7, '#FF8FB8', 1, 0, 'heart'); cureSum = 0; if (!lowFx()) fx('rescue', e.x, 0, e.z, 0.6); }   // 94절: 사람으로 돌아온 이가 분대로 달려가 합류(분홍 빛 · 하트)
          break;
        case 'field': ring(q.x, q.z, 0.4, R + 1.2, 0.5, '#FF8FB8', { follow: 'sq', thick: 2 }); break;
        case 'rwall': ring(e.x, e.z, 0.3, R + 0.8, 0.4, '#C9A46A', { thick: e.left ? 2 : 3 }); if (!e.left) burst(e.x, 0.6, e.z, 8, '#A8865A', 3, 3, 0.45); break;   // 방어전 공병조 바리케이드(단계 5): 앞의 손실을 받을 때 모래빛 고리, 무너지면 흙먼지
        case 'splash':
          // 작렬탄: 실제 둘레(e.r)만큼의 작은 고리(초당 12번까지만 그린다). 블랙홀(34절 전설)이면 바깥에서 안으로 말려 드는 보라 고리
          if (time - splashT > 0.08) { splashT = time; ring(e.x, e.z, 0.15, e.r, 0.18, '#FFB347'); burst(e.x, 0.6, e.z, 3, FX_COL.boom, 2.5, 2.5, 0.3); if (e.pull) ring(e.x, e.z, e.pull, 0.2, 0.3, '#B26BFF', { thick: 2 }); }
          break;
        case 'heroReady': readyT = time; break;
        // 34절 전설 그림(글자 없이): 도탄 = 벽에서 좀비로 튀는 흰 꼬리, 전염 = 초록 고리 + 방울, 블랙홀 = 안으로 말려 드는 보라 고리
        case 'ricochet': if (time - pierceT > 0.03) { pierceT = time; tracer(e.x0, 0.9, e.z0, e.x1, 0.75, e.z1, '#F4F7FF', 0.12, 2, '#FFFFFF'); fx('spark', e.x1, 0.75, e.z1, 0.08); } break;
        case 'acidSpread': ring(e.x, e.z, 0.3, e.r, 0.4, '#9BE36B', { thick: 2 }); burst(e.x, 0.6, e.z, 8, ['#9BE36B', '#3FA65A', '#E8FFB0'], 3, 2, 0.45); break;
        // 얼음 폭탄(빙결 — 희귀 강화·넘침): 느려진 좀비가 터진다 — 얼음 조각과 하늘빛 고리(강화가 겹칠수록 크게)
        case 'shatter': {
          const k = 1 + 0.5 * Math.max(0, (e.k | 0) - 1);
          ring(e.x, e.z, 0.2, e.r, 0.3, '#BFE8FF', { thick: k > 1 ? 2 : 1 });
          burst(e.x, 0.8, e.z, Math.round(8 * k), ['#FFFFFF', '#BFE8FF', '#8FD3FF'], 3.5, 3.5, 0.45);
          break;
        }
        // 사기 충전(저격수 희귀 강화): 저격으로 잡은 자리에서 별빛이 영웅에게 날아간다
        case 'morale': {
          if (lowFx()) break;
          const hz = heroDrawZ(s, q, R), T = 0.45, n = 3 + 2 * Math.max(0, (e.k | 0) - 1);
          for (let i = 0; i < n; i++) part(e.x + (Math.random() - 0.5) * 0.4, 1.2, e.z, (heroDrawX(s, q.x, R) - e.x) / T, 9 * T * 0.5 + 0.8, (hz - e.z) / T + (q.vz || 0), T, i & 1 ? '#7FF0E2' : GOLD_BULLET, 1, 9, 'star');
          break;
        }
        // 불굴 보급(27절)·마지막 응급: 전멸 직전에 되살아났다 — 금빛 기둥 고리와 별
        case 'revive': {
          ring(q.x, q.z, 0.3, R + 3, 0.6, '#FFD84A', { follow: 'sq', thick: 2 });
          ring(q.x, q.z, 0.2, R + 1.5, 0.45, '#FFFFFF', { follow: 'sq' });
          for (let i = 0; i < 14; i++) part(q.x + (Math.random() - 0.5) * 2 * R, 0.3, q.z + (Math.random() - 0.5) * R, (Math.random() - 0.5) * 1.5, 3 + Math.random() * 2, q.vz || 0, 0.9, i & 1 ? '#FFD84A' : '#FFFFFF', 1, 2, 'star');
          screenFlash(0.25, '255,232,150');
          break;
        }
        // 숨 돌리기(의무병 희귀 강화): 특수병이 잠깐 하얗게 반짝
        case 'breath': breathT = time; break;
        // 넉백(개편 판 보스): 붙은 보스를 쏴서 밀어냈다 — 충격파 고리·먼지·짧은 흔들림
        case 'bossBlock':   // 42절: 숨 고르는 동안 보스를 세게 쏴서 돌진을 막았다 — 넉백과 같은 충격파 + 금빛 고리
          ring(e.x, e.z, 0.5, 3.5, 0.5, GOLD_BULLET, { thick: 3 });
        // falls through
        case 'bossKnock': {
          knockT = time;
          ring(e.x, q.z + R, 0.5, 4.5, 0.4, '#FFFFFF', { thick: 2 });
          ring(e.x, q.z + R, 0.3, 3, 0.3, GOLD_BULLET);
          burst(e.x, 0.4, e.z - 1, 16, FX_COL.dust, 5, 3, 0.6);
          for (let i = 0; i < 5; i++) part(e.x + (Math.random() - 0.5) * 3, 0.2, e.z - 1, (Math.random() - 0.5) * 1.5, 1 + Math.random(), 2 + Math.random() * 2, 0.7, FX_COL.dust[0], 2, 0, 'dust');
          shake(0.3); screenFlash(0.12, '255,255,255');
          break;
        }
        case 'shotHit':
          if (bg3Fx && isSniperHit(e)) {
            spMarks.push({ x: e.x, z: e.z, at: time });
            burst(e.x, 1.8+(e.airY??0), e.z, 9, ['#FFFFFF', '#7FE3FF'], 6, 4, 0.35);
          }
          break;
        case 'heroCast': {
          castT = time; castId = e.id;
          const arena = !!s.boss;
          if (!castRun || (arena && !castArena)) { cut = { t: 0, id: e.id }; castRun = true; if (arena) castArena = true; }
          const hz = heroDrawZ(s, q, R);
          if (bg3Fx && heroVfx.ownsCast(e.id)) break;   // 자기 연출을 통째로 그리는 영웅은 공용 빛기둥·고리를 겹치지 않는다
          powerSurge(SKILL_LINE[e.id] || '#FFFFFF', true, !!bg3Fx || e.id==='mungchi');   // 영웅별 타격 연출이 나올 때만 옅은 기둥(가리지 않게). VFX 끔·저사양은 예전 그대로
          ring(q.x, q.z, 0.4, R + 2.2, 0.5, SKILL_LINE[e.id] || '#FFFFFF', { follow: 'sq', thick: 2 });
          if (e.id === 'bori') for (let i = 0; i < 10; i++) part(q.x + (Math.random() - 0.5) * 2 * R, 0.8 + Math.random(), q.z + (Math.random() - 0.5) * R, (Math.random() - 0.5) * 2, 2 + Math.random() * 2, 0, 1.1, '#FF6FA0', 1, 0, 'heart');
          if (e.id === 'mungchi') ring(q.x, hz, 0.5, 4, 0.5, '#FFD84A', { follow: true, thick: 2 });
          if (e.id === 'nabi') fx('glint', heroDrawX(s, q.x, R) + 0.22, 1.3, hz, 0.25);   // 총구
          break;
        }
        /* 단계 4 고개 길 대장의 솜씨(판 안 글 없음 — 고리 · 반짝임만, 숫자는 늘 뜨는 +n · 피해 글자가 맡는다) */
        case 'counter': ring(e.x, e.z, 0.2, 1.4, 0.25, '#FFB070', { thick: 2 }); burst(e.x, 1, e.z, 6, ['#FFB070', '#FFFFFF'], 2, 3); break;   // 모루 카운터: 튕겨 낸 자리
        case 'shells': ring(e.x, e.z, 0.4, 4.2, e.T || 1, '#BFE8FF', { thick: 1 }); break;   // 방울 포격 요청: 떨어질 자리 표시
        case 'paper': for (let k = 0; k < 6; k++) part(q.x + (Math.random() - 0.5) * 2, 1.4, q.z + 1, (Math.random() - 0.5) * 2, 2 + Math.random() * 2, 3, 0.8, k & 1 ? '#FFE070' : '#FFFFFF', 1, 0); break;   // 쪽지 일정 당기기: 종이가 앞 게이트로
        case 'sale': burst(e.x, 1.5, e.z, 12, FX_COL.gold, 3, 4); break;   // 짤랑 떨이 세일: 앞에 놓인 할인 상자
        case 'rope': ring(q.x, q.z, 0.3, R + 1, 0.3, '#D9B27A', { follow: 'sq', thick: 2 }); break;   // 이슬 끌어올려: 길의 것을 막았다
        case 'song': part(q.x, 1.6, q.z, 0, 2, 0, 0.8, '#FFC040', 1, 0, 'star'); break;   // 영차 노동요: 특수병을 붙잡았다
        default:
      }
    }
  }

  /* ---------- 그리기 도우미(모두 정수 픽셀, 경로 채우기 없이 줄 단위) ---------- */
  function trap(axL, axR, ay, bxL, bxR, by) {   // a = 아랫변, b = 윗변
    const y0 = Math.round(by), y1 = Math.round(ay);
    for (let y = y0; y < y1; y++) {
      const t = y1 === y0 ? 0 : (y + 0.5 - by) / (ay - by);
      const l = Math.round(bxL + (axL - bxL) * t), r = Math.round(bxR + (axR - bxR) * t);
      if (r > l) ctx.fillRect(l, y, r - l, 1);
    }
  }
  function trapLine(axL, axR, ay, bxL, bxR, by, w = 1) {
    const y0 = Math.round(by), y1 = Math.round(ay);
    ctx.fillRect(Math.round(bxL), y0, Math.max(1, Math.round(bxR) - Math.round(bxL)), w);
    ctx.fillRect(Math.round(axL), y1 - w, Math.max(1, Math.round(axR) - Math.round(axL)), w);
    for (let y = y0; y < y1; y++) {
      const t = (y + 0.5 - by) / Math.max(0.001, ay - by);
      ctx.fillRect(Math.round(bxL + (axL - bxL) * t), y, w, 1);
      ctx.fillRect(Math.round(bxR + (axR - bxR) * t) - w, y, w, 1);
    }
  }
  function ellipse(cx, cy, rx, ry, pathOnly = false) {
    cx = Math.round(cx); cy = Math.round(cy);
    for (let y = Math.round(-ry); y <= Math.round(ry); y++) {
      const v = (y + 0.5) / ry;
      if (v * v > 1) continue;
      const hw = rx * Math.sqrt(1 - v * v);
      const l = Math.round(cx - hw), r = Math.round(cx + hw);
      if (r > l) {
        if (pathOnly) ctx.rect(l, cy + y, r - l, 1);
        else ctx.fillRect(l, cy + y, r - l, 1);
      }
    }
  }
  function ellRing(cx, cy, rx, ry, th = 1) {
    cx = Math.round(cx); cy = Math.round(cy);
    const iry = Math.max(0.1, ry - th), irx = Math.max(0.1, rx - th);
    for (let y = Math.round(-ry); y <= Math.round(ry); y++) {
      const v = (y + 0.5) / ry;
      if (v * v > 1) continue;
      const hw = rx * Math.sqrt(1 - v * v);
      const vi = (y + 0.5) / iry;
      const ihw = vi * vi < 1 ? irx * Math.sqrt(1 - vi * vi) : 0;
      const l = Math.round(cx - hw), il = Math.round(cx - ihw);
      const r = Math.round(cx + hw), ir = Math.round(cx + ihw);
      if (ihw <= 0) { if (r > l) ctx.fillRect(l, cy + y, r - l, 1); continue; }
      if (il > l) ctx.fillRect(l, cy + y, il - l, 1);
      if (r > ir) ctx.fillRect(ir, cy + y, r - ir, 1);
    }
  }
  function pline(x0, y0, x1, y1) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = x1 - x0, dy = y1 - y0;
    const n = Math.max(Math.abs(dx), Math.abs(dy), 1);
    // 같은 줄에서 이어지는 픽셀은 한 번에
    let rx = x0, ry = y0, rl = 1;
    for (let i = 1; i <= n; i++) {
      const x = Math.round(x0 + (dx * i) / n), y = Math.round(y0 + (dy * i) / n);
      if (y === ry && x === rx + rl) { rl++; continue; }
      if (y === ry && x === rx - 1) { rx = x; rl++; continue; }
      ctx.fillRect(rx, ry, rl, 1);
      rx = x; ry = y; rl = 1;
    }
    ctx.fillRect(rx, ry, rl, 1);
  }
  const face = { ax: 0, ay: 0, bx: 0, by: 0, cx: 0, cy: 0, dx: 0, dy: 0, s: 0, d: 0 };
  /* AP-BT 필드 그림(벽·문·셔터·철창·상자·보상 상자): 기존 투영 범위(윗면 꼭대기 ~ 앞면 바닥)에 맞춰 그린다. 판정·크기는 그대로. 그림이 없으면 false.
     그림은 바탕 면 대신이다 — 금·자국·숫자·포로는 그 위에 그린다. 맞는 순간은 앞면을 밝게 덮는다(예전 그림의 밝아지는 면과 같은 뜻) */
  let crateHitScratch;
  const paintFieldSprite = (dst,key,dx,dy,w,h) => fieldArt.fill(dst,key,dx,dy,w,h) || atlas.fill(dst, 'bt_field_' + (key === 'lucky' ? 'reward_crate' : key), 0, dx, dy, w, h);
  const fieldSprite = (key, top, hit, silhouette = false) => {
    const x = Math.round(face.ax), y = Math.round(top.ty), w = Math.max(1, Math.round(face.bx - face.ax)), h = Math.max(1, Math.round(face.ay - top.ty));
    const drawn = hit && silhouette ? drawCrateHit(ctx,(dst,dx,dy)=>paintFieldSprite(dst,key,dx,dy,w,h),x,y,w,h,pixelScale,()=>crateHitScratch??=mkCanvas(1,1)) : paintFieldSprite(ctx,key,x,y,w,h);
    if (drawn && hit && !silhouette) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x, Math.round(face.dy), w, Math.max(1, Math.round(face.ay - face.dy))); }
    return drawn;
  };
  function vface(x0, x1, y0, y1, z) {
    if (!project(view, x0, y0, z)) return false;
    face.ax = P.x; face.ay = P.y; face.s = P.s; face.d = P.d;
    project(view, x1, y0, z); face.bx = P.x; face.by = P.y;
    project(view, x1, y1, z); face.cx = P.x; face.cy = P.y;
    project(view, x0, y1, z); face.dx = P.x; face.dy = P.y;
    return true;
  }
  function groundQuad(x0, x1, z0, z1, y = 0) {
    z0 = Math.max(z0, view.camZ + 1.5);
    if (z1 <= z0) return false;
    if (!project(view, x0, y, z0)) return false;
    const aL = P.x, ay = P.y;
    project(view, x1, y, z0);
    const aR = P.x;
    if (!project(view, x0, y, z1)) return false;
    const bL = P.x, by = P.y;
    project(view, x1, y, z1);
    trap(aL, aR, ay, bL, P.x, by);
    return true;
  }
  /* 보스 예고 띠(내려찍기 · 93절 돌진): 칸 [x0, x1]을 분대 뒤 3.5m ~ 보스 발까지. 빨갛게(주황) 그리는 범위 = 실제로 맞는 범위
     (core.slamZone: 칸 ± SLAM_EDGE·분대 반지름 — 분대 중심이 그 안이면 맞는다). 칸 자체는 조금 더 진하게: 칸 밖으로 번진 띠는 '분대 몸이 걸리는 만큼'이다.
     k: 예고가 찬 몫(분대 쪽에서 보스 쪽으로 진하게 차오른다) · go: 들이받는 중(띠 전체가 밝게 번쩍) */
  const BAND_COL = { slam: { fill: '#E8384F', edge: '#FFB3BC', arDark: '#A92644', ar: '#FFE0D8' }, charge: { fill: '#FF8A2A', edge: '#FFD9A8', arDark: '#A8521C', ar: '#FFF1D8' } };
  function laneBand(q, b, band, k, C, go = false) {
    const pulse = (((time * (go ? 12 : 4)) | 0) & 1) ? 0.06 : 0;
    const zn = slamZone(band, radius(q.n));
    ctx.fillStyle = C.fill;
    ctx.globalAlpha = (go ? 0.42 : 0.26) + pulse;
    groundQuad(zn.x0, zn.x1, q.z - 3.5, b.z - 0.5, 0.02);
    ctx.globalAlpha = 0.1;
    groundQuad(Math.max(zn.x0, band.x0 + 0.1), Math.min(zn.x1, band.x1 - 0.1), q.z - 3.5, b.z - 0.5, 0.021);
    ctx.globalAlpha = 0.5;
    groundQuad(zn.x0, zn.x1, q.z - 3.5, q.z - 3.5 + (b.z - q.z + 3) * k, 0.03);
    ctx.globalAlpha = 1;
    // 맞는 범위의 가장자리: 밝은 선(분대 중심이 이 선 밖이면 안전)
    for (let inward = -1; inward <= 1; inward += 2) {
      const xe = inward > 0 ? zn.x0 : zn.x1;
      if (Math.abs(xe) >= ROAD - 0.05) continue;
      const dark = xe + inward * 0.24, light = xe + inward * 0.12;
      ctx.fillStyle = OUT;
      groundQuad(Math.min(xe, dark), Math.max(xe, dark), q.z - 3.5, b.z - 0.5, 0.035);
      ctx.fillStyle = C.edge;
      groundQuad(Math.min(xe, light), Math.max(xe, light), q.z - 3.5, b.z - 0.5, 0.036);
    }
    // 분대 쪽으로 행진하는 아래 화살표: 2px 두께의 V(팔 ~1.3u, 깊이 1.1u — 화면에서 납작해지지 않게) + 짙은 그림자 줄(V14). 돌진은 세 배 빠르게
    const xm = (band.x0 + band.x1) / 2, sp = C === BAND_COL.charge ? 18 : 6;
    for (let i = 0; i < 6; i++) {
      const zz = q.z - 2 + ((((i * 3 - time * sp) % 18) + 18) % 18);
      if (zz > b.z - 1.7 || !project(view, xm, 0.04, zz)) continue;
      const tx = P.x, ty = P.y;
      project(view, xm - 0.65, 0.04, zz + 1.1);
      const lx = P.x, ly = P.y;
      project(view, xm + 0.65, 0.04, zz + 1.1);
      const rx = P.x, ry = P.y;
      ctx.fillStyle = C.arDark;
      pline(lx, ly + 2, tx, ty + 2); pline(tx, ty + 2, rx, ry + 2);
      ctx.fillStyle = C.ar;
      pline(lx, ly, tx, ty); pline(tx, ty, rx, ry);
      pline(lx, ly + 1, tx, ty + 1); pline(tx, ty + 1, rx, ry + 1);
    }
  }
  /* 먼 곳에서 나타날 때는 단계적으로(안개 끝 far에 맞춘다 — far의 86·92·98%). 기둥·판·숫자에 같은 값(R6) */
  function fadeIn(d) { const f = view.far; return d > f * 0.98 ? 0 : d > f * 0.92 ? 0.34 : d > f * 0.86 ? 0.67 : 1; }
  function lodStep(map, key, want, steps) {
    const prev = map.get(key);
    const st = pickStep(Math.min(1, want), prev, steps);
    if (st !== prev) map.set(key, st);
    return st;
  }
  /* 시각 time 기준 hz 박자가 이번 프레임에 몇 번 지났나(프레임 수가 아니라 시간으로 세는 생성 빈도, T8) */
  function beats(hz) { return Math.floor(time * hz) - Math.floor(prevTime * hz); }
  function shadowAt(x, z, rx, col) {
    if (!project(view, x, 0, z)) return;
    ctx.fillStyle = col;
    ellipse(P.x, P.y, Math.max(2, rx * P.s), Math.max(1, rx * P.s * 0.36));
  }
  function drawIconText(icon, text, cx, cy, fill, out, scale = 1) {
    const ic = icon ? atlas.icon(icon) : null;
    const tw = text ? font.measure(text, 'big', scale) : 0;
    const w = (ic ? ic.w + 1 : 0) + tw;
    let x = Math.round(cx - w / 2);
    if (ic) { atlas.blit(ctx, ic, x, Math.round(cy - ic.h / 2)); x += ic.w + 1; }
    if (text) font.draw(ctx, text, x + tw / 2, cy, { fill, out, scale });
  }

  /* ---------- 배경 소품 ---------- */
  function scenery(bio) {
    if (atlas.hdOn) fieldScenery?.prepRegion(bio.terrainArt);
    const step = SCENERY_STEP;
    const props = bio.props;
    for (let z = Math.floor((view.camZ + 4) / step) * step; z < view.camZ + view.zFar; z += step) {
      for (let side = -1; side <= 1; side += 2) {
        const h = sceneryHash(z, side), k = h % props.length, bt = bio.btProps && bio.btProps[k];
        const name = bt && atlas.isHD(bt) ? bt : props[k];   // AP-BT 소품은 HD로 구워졌을 때만(아니면 예전 소품)
        // HD3 지역 소품은 절차 아틀라스 굽기와 독립적으로 쓴다. 둘 다 없으면 기존처럼 비운다.
        if (atlas.has(name) || (atlas.hdOn && fieldScenery?.scene(bio.terrainArt, name))) push(sceneryZ(h, z), 10, name, z * 2 + (side > 0 ? 1 : 0), sceneryX(h, side));
      }
    }
  }
  function drawScenery(kind, key, x, z, region) {
    if (!project(view, x, 0, z)) return;
    const a = fadeIn(P.d);
    if (!a) return;
    const sh = atlas.has(kind) ? atlas.sheet(kind) : null;
    const source = SHEETS[kind].frames[0];
    const r0 = sh?.frames[0][0] || (Array.isArray(source)
      ? { w: Math.max(...source.map(row=>row.length))+2, h:source.length+2 }
      : { w:source.w+2, h:source.h+2 });
    const want = (P.s * (WORLD_H[kind] || 1)) / (r0.h - 2);
    if (want < 0.3) return;
    const st = lodStep(lodScen, key, want, STEPS3);
    if (a < 1) ctx.globalAlpha = a;
    const k = STEPS3[st];
    const ref = sh ? sh.frames[0][Math.min(st,sh.frames[0].length-1)]
      : { w:Math.round((r0.w-2)*k)+2, h:Math.round((r0.h-2)*k)+2 };
    const art = atlas.hdOn && fieldScenery?.scene(region, kind);
    if (drawFieldArt(ctx, art, P.x, P.y, ref.w, ref.h)) fieldSceneDrawn.add(kind);
    else if(sh) atlas.draw(ctx, kind, 0, P.x, P.y, st);
    if (a < 1) ctx.globalAlpha = 1;
  }

  /* ---------- 게이트 ---------- */
  // Keep the two imminent readable rows above projectile VFX (nearest last).
  let foregroundGate=null,nextForegroundGate=null;
  const gateLabels=[], wallLabels=[];
  function drawRow(s, row) {
    const q = s.squad;
    const dz = row.z - q.z;
    const near = dz < 20 && dz > 0;
    const idx = pickCell(row, q.x);
    const H = row.kind === 'rush' ? 1.3 : 2.7;   // 46.2 가속 몰이: 판을 낮게(1.3m) — 7m 간격에서 앞 줄 판이 뒷줄 숫자를 안 가린다(앞 줄이 60m 앞일 때부터)
    const c0 = row.cells[0], cN = row.cells[row.cells.length - 1];
    if (!vface(c0.x0 - 0.17, cN.x1 + 0.17, H, H + 0.4, row.z)) return;
    const a = fadeIn(face.d);
    if (!a) return;
    const beamY = face.dy;   // 윗 띠의 위 끝(빨간 칸의 MAX 표가 그 위에 붙는다)
    ctx.globalAlpha = a;
    // 윗 띠 + 깜빡이는 전구(쫓아가는 무늬, 번쩍임 아님)
    ctx.fillStyle = '#3A3550';
    trap(face.ax, face.bx, face.ay, face.dx, face.cx, face.dy);
    const barH = face.ay - face.dy;
    if (barH >= 2) {
      if (barH >= 3 && (fieldArt.has('gate-rail') || (gateRail && curBid==='desert' && !lowFx()))) {
        const x = Math.min(face.ax,face.dx), w = Math.max(face.bx,face.cx) - x;
        if (w > 0) {
          // Only the existing beam interior is painted. All indicators stay in front.
          ctx.save();
          ctx.beginPath(); ctx.moveTo(face.ax,face.ay); ctx.lineTo(face.bx,face.ay);
          ctx.lineTo(face.cx,face.dy); ctx.lineTo(face.dx,face.dy); ctx.closePath(); ctx.clip();
          if(!fieldArt.fill(ctx,'gate-rail',x,face.dy,w,barH) && gateRail && curBid === 'desert' && !lowFx()){
            ctx.drawImage(gateRail.img,gateRail.sx,gateRail.sy,gateRail.w,gateRail.h,x,face.dy,w,barH);
          }
          ctx.restore();
        }
      }
      const n = Math.max(2, Math.floor((face.bx - face.ax) / 4));
      const yb = Math.round((face.ay + face.dy) / 2) - 1;
      for (let i = 0; i < n; i++) {
        ctx.fillStyle = ((i + ((time * 5) | 0)) % 3) ? '#8A6A3A' : '#FFE27A';
        ctx.fillRect(Math.round(face.ax + 2 + (i * (face.bx - face.ax - 4)) / (n - 1)), yb, 1, 1);
      }
    }
    // 기둥
    ctx.fillStyle = '#3A3550';
    const post = (px) => { if (vface(px - 0.13, px + 0.13, 0, H + 0.2, row.z)) trap(face.ax, Math.max(face.bx, face.ax + 1), face.ay, face.dx, Math.max(face.cx, face.dx + 1), face.dy); };
    post(c0.x0);
    for (const c of row.cells) post(c.x1);
    const bump = time - (tickAt.get(row.id) ?? -9) < 0.06 ? 1 : 0;
    for (let i = 0; i < row.cells.length; i++) {
      const c = row.cells[i];
      const st = gatePanelStyle(c);
      const unit = st === PANEL.unit;
      const sel = near && i === idx;
      const dim = near && i !== idx;
      if (!vface(c.x0 + 0.15, c.x1 - 0.15, 0.12, H, row.z)) continue;
      const pumped = s.t - c.hitT < 0.15;
      // 금색(특수병) 판은 거의 불투명하게 — 아스팔트가 비쳐 탁해지지 않게(V10)
      const farA = dz > 45 ? 0.9 : unit ? 0.92 : 0.55;
      const pa = sel ? (unit ? 0.96 : 0.8) : dim ? (unit ? 0.72 : 0.38) : pumped ? Math.min(0.96, farA + 0.15) : farA;
      ctx.fillStyle = st.hex;
      ctx.globalAlpha = a * pa;
      trap(face.ax, face.bx, face.ay, face.dx, face.cx, face.dy);
      const pw = face.bx - face.ax, ph = face.ay - face.dy;
      const flipArt=flipOf(row.id,c);
      const gateArtKey=st.skin || (unit?'gate-unit':st===PANEL.bad?'gate-bad':st===PANEL.good?'gate-good':'gate-zero');
      if(pw>11&&ph>9&&fieldArt.has(gateArtKey)){
        const x=Math.min(face.ax,face.dx), gw=Math.max(face.bx,face.cx)-x;
        ctx.save();ctx.beginPath();ctx.moveTo(face.ax,face.ay);ctx.lineTo(face.bx,face.ay);
        ctx.lineTo(face.cx,face.dy);ctx.lineTo(face.dx,face.dy);ctx.closePath();ctx.clip();
        // Keep code-owned state color, arithmetic, negative stripes, border and fog readable above the blank plate.
        ctx.globalAlpha=a*pa*0.66;
        fieldArt.fill(ctx,gateArtKey,x,face.dy,gw,ph);
        if((flipArt&&flipArt.t<FLIP_FLASH)||pumped){
          ctx.globalAlpha=a*pa*0.34;
          fieldArt.fill(ctx,flipArt&&flipArt.t<FLIP_FLASH?'gate-flipped':'gate-pumped',x,face.dy,gw,ph);
        }
        ctx.restore();
      }
      if (unit && ph > 6) {
        // 위쪽 밝은 띠(세로 그라데이션 느낌) + 가끔 지나가는 반짝임
        const t = 0.42;
        ctx.fillStyle = st.hi;
        ctx.globalAlpha = a * pa * 0.7;
        trap(face.dx + (face.ax - face.dx) * t, face.cx + (face.bx - face.cx) * t, face.dy + (face.ay - face.dy) * t, face.dx, face.cx, face.dy);
        const u = (time * 0.8 + c.x0 * 0.13) % 1.6;
        if (u < 1 && pw > 10 && ph > 12) {
          const sx = Math.round(face.dx + 2 + u * (face.cx - face.dx - 4)), sy = Math.round(face.dy + 3);
          ctx.globalAlpha = a;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(sx - 1, sy, 3, 1); ctx.fillRect(sx, sy - 1, 1, 3);
        }
      }
      ctx.globalAlpha = a;
      if (!unit && cellGood(c) < 0) {
        if (mtx) { mtx.e = Math.round(face.dx); mtx.f = Math.round(face.dy); stripe.setTransform(mtx); }
        ctx.fillStyle = stripe;
        trap(face.ax, face.bx, face.ay, face.dx, face.cx, face.dy);
      }
      if (pw > 14 && ph > 10) { ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(Math.round(face.dx + 2), Math.round(face.dy + 2), Math.max(2, (pw * 0.22) | 0), 1); }
      // 역전 번쩍임: 방금 0을 넘어 파랑이 된 칸이 하얗게 빛났다가 가라앉는다
      const fl = flipOf(row.id, c);
      if (fl && fl.t < FLIP_FLASH) {
        ctx.fillStyle = '#FFFFFF';
        ctx.globalAlpha = a * 0.85 * (1 - fl.t / FLIP_FLASH);
        trap(face.ax, face.bx, face.ay, face.dx, face.cx, face.dy);
        ctx.globalAlpha = a;
      }
      // 뭉치 돌격 나팔 중 쏘아 올리는 칸: 칸 전체가 금빛으로 빛난다. 얼마나 찼는지는 보이지 않는다(고점을 알 수 없어야 한다, 사용자 결정 2026-12-25)
      if (pumped && c.op === 'add' && s.hero && s.hero.id === 'mungchi' && s.hero.act > 0 && !(s.endless && s.endless.bld)) {   // 46.7: 개편 판 나팔은 게이트에 안 든다
        ctx.fillStyle = GOLD_BULLET; ctx.globalAlpha = a * 0.45;
        trap(face.ax, face.bx, face.ay, face.dx, face.cx, face.dy);
        ctx.globalAlpha = a;
        if (!lowFx() && Math.random() < 0.3) part((c.x0 + c.x1) / 2 + (Math.random() - 0.5) * (c.x1 - c.x0) * 0.7, 0.4 + Math.random() * H * 0.6, row.z, 0, 1.4, 0, 0.5, GOLD_BULLET, 1, -0.3, 'star');
      }
      ctx.fillStyle = sel ? '#FFFFFF' : pumped ? (s.hero && s.hero.id === 'mungchi' && s.hero.act > 0 && c.op === 'add' && !(s.endless && s.endless.bld) ? GOLD_BULLET : '#FFFFFF') : st.line;
      trapLine(face.ax, face.bx, face.ay, face.dx, face.cx, face.dy, sel ? 2 : 1);
      const mx = (face.ax + face.bx) / 2, my = (face.ay + face.dy) / 2 - bump;
      if(row===foregroundGate||(nativeHD3&&s.mode!=='raid'&&row===nextForegroundGate&&ph>=11))gateLabels.push({c,st,mx,my,pw,ph,sel:row===foregroundGate&&sel,a});
      else cellLabel(c, st, mx, my, pw, ph, sel);
      // 파고들기(SIM 9)의 'MAX+끝' 표는 그리지 않는다(사용자 판단: 너무 노골적 — 어느 빨간 칸이 빨리 오르는지는 쏴 보고 알아낸다). 규칙은 그대로
      void maxTag; void beamY;
      if (preview && c.op && dz < 40 && dz > 0 && ph > 16) {
        const r = c.previewTick===s.tick&&Number.isFinite(c.previewN)
          ? c.previewN : Math.max(0, applyOp(q.n, c.op, c.v, nMax(s)));
        const t = '=' + shortN(r);
        if (font.measure(t, 'small') <= pw - 2) font.draw(ctx, t, mx, face.ay + 5, { size: 'small', fill: '#FFFFFF', out: st.out });
      }
    }
    ctx.globalAlpha = 1;
  }
  /* 빨간 칸의 끝 표: 칸 폭(기둥까지)에 들어갈 때만, 윗 띠 위에 칸 색 테두리의 작은 표로. 다 오르면 금빛 'MAX' */
  function maxText(cap) {
    let t = maxTexts.get(cap);
    if (t === undefined) {
      const n = '+' + (cap >= 1000 ? Math.floor(cap / 1000) + 'k' : cap);
      t = ['MAX' + n, n];   // 한 줄 'MAX+45', 두 줄일 때 아랫줄 '+45'
      if (maxTexts.size > 500) maxTexts.clear();
      maxTexts.set(cap, t);
    }
    return t;
  }
  function maxTag(c, st, mx, y, pw) {
    const done = c.v >= c.cap;
    const tt = done ? null : maxText(c.cap);
    let t = done ? 'MAX' : tt[0];
    let t2 = null;
    // 큰 글꼴이 들어가면 큰 글꼴(작은 글꼴의 M은 H와 헷갈린다), 아니면 작은 글꼴, 그것도 안 들어가면 작은 글꼴 두 줄('MAX' / '+45'),
    // 그것도 안 들어가면(먼 줄) 그리지 않는다. 표(글자 + 4px)는 칸 폭 안에 — 세 칸 줄에 빨간 칸이 둘이면 표가 나란히 서도 붙지 않게
    let size = 'big';
    let w = font.measure(t, 'big');
    if (w + 4 > pw) { size = 'small'; w = font.measure(t, 'small'); }
    if (w + 4 > pw && tt) { t = 'MAX'; t2 = tt[1]; w = Math.max(font.measure(t, 'small'), font.measure(t2, 'small')); }
    if (w + 4 > pw || w < 1) return;
    const h = font.height(size);
    const hh = t2 ? 2 * h + 1 : h;
    const x0 = Math.round(mx - w / 2) - 1, y0 = Math.round(y) - hh - 3;
    ctx.fillStyle = done ? '#FFD84A' : st.line;
    ctx.fillRect(x0 - 1, y0 - 1, w + 4, hh + 2);
    ctx.fillStyle = done ? PANEL.unit.out : st.out;
    ctx.fillRect(x0, y0, w + 2, hh);
    tagOpt.size = size;
    tagOpt.fill = done ? '#FFF09A' : '#FFFFFF';
    tagOpt.out = done ? PANEL.unit.out : st.out;
    font.draw(ctx, t, mx, y0 + h / 2, tagOpt);
    if (t2) font.draw(ctx, t2, mx, y0 + h + 1 + h / 2, tagOpt);
  }
  const tagOpt = { size: 'small', scale: 1, fill: '#FFFFFF', out: OUT };   // 매 프레임 새 객체를 만들지 않게
  /* 이 칸에 걸린 역전 효과(없으면 null) */
  function flipOf(rowId, c) {
    for (const f of flips) if (f.on && f.row === rowId && f.x0 === c.x0) return f;
    return null;
  }
  /* '역전!' 그림 글자: 뒤집힌 칸 윗 띠(그 위 MAX 표까지) 위에서 두 배로 튀어나왔다가(FLIP_POP초) 제 크기로 떠오르며 사라진다 */
  const FLIP_POP = 0.3;
  function drawFlips(dt, show) {
    for (const f of flips) {
      if (!f.on) continue;
      f.t += dt;
      if (f.t >= FLIP_T) { f.on = false; continue; }
      if (!show || !project(view, f.x, 3.1, f.z)) continue;   // 윗 띠 위 끝(H + 0.4)
      const r = atlas.get('flipWord', 0);
      const sc = f.t < 0.04 || f.t >= FLIP_POP ? 1 : 2;
      const by = P.y - 16 - Math.round(12 * f.t);
      ctx.globalAlpha = f.t > FLIP_T - 0.25 ? (FLIP_T - f.t) / 0.25 : 1;
      ctx.drawImage(r.img, r.sx, r.sy, r.w, r.h, Math.round(P.x - (r.w * sc) / 2), Math.round(by - r.h * sc), r.w * sc, r.h * sc);
      ctx.globalAlpha = 1;
    }
  }
  /* 특수병 레벨 별: 머리 위에 Lv만큼(Lv2 둘, Lv3 셋). 방금 오른 별은 잠깐 크게, Lv3은 가끔 반짝인다 */
  function lvStars(x, y, lv, fresh) {
    for (let i = 0; i < lv; i++) {
      const sx = Math.round(x + (i - (lv - 1) / 2) * 5), sy = Math.round(y);
      const big = fresh && ((f60 >> 2) & 1);
      ctx.fillStyle = OUT;
      ctx.fillRect(sx - 2, sy - 1, 5, 3); ctx.fillRect(sx - 1, sy - 2, 3, 5);
      if (big) { ctx.fillRect(sx - 3, sy, 7, 1); ctx.fillRect(sx, sy - 3, 1, 7); }
      ctx.fillStyle = '#FFD84A';
      ctx.fillRect(sx - 1, sy, 3, 1); ctx.fillRect(sx, sy - 1, 1, 3);
      if (big) { ctx.fillRect(sx - 2, sy, 5, 1); ctx.fillRect(sx, sy - 2, 1, 5); }
      ctx.fillStyle = lv >= 3 && ((f60 + i * 13) % 40) < 6 ? '#FFFFFF' : '#FFF4B0';
      ctx.fillRect(sx, sy, 1, 1);
    }
  }
  /* 칸 글자 후보(부호가 있는 값 → 폭이 좁을 때 부호 없는 값), 값마다 한 번만 만든다 */
  function labelTexts(c) {
    const m = labelCache[c.op] || labelCache.add;
    let t = m.get(c.v);
    if (t === undefined) {
      t = compactTexts(c, []);
      if (c.op === 'add' && c.v > 0) {
        t.sort((a, b) => Number(b.startsWith('+')) - Number(a.startsWith('+')));
      }
      if (m.size > 3000) m.clear();
      m.set(c.v, t);
    }
    return t;
  }
  function markSel(sel, x0, y0, x1, y1) {
    if (!sel) return;
    selLbl.on = true; selLbl.x0 = x0; selLbl.y0 = y0; selLbl.x1 = x1; selLbl.y1 = y1;
  }
  /* 칸 숫자: 판 폭에 맞는 가장 큰 글꼴. 좁으면 작은 글꼴과 축약 숫자로 부호를 살린다.
     그래도 안 되면 ▲/▼만(먼 3칸 게이트가 빈 판으로 보이지 않게, V3·T3). 옆 칸 숫자와는 겹치지 않는다(R5) */
  function cellLabel(c, st, mx, my, pw, ph, sel) {
    const texts = labelTexts(c);
    const txt = texts[0];
    const room = pw - 4;
    if (c.op === 'unit') {
      const ic = atlas.icon(c.k || 'medic');
      const fw = ic.w + 2;
      const tw1 = font.measure(txt, 'big', 1), tw2 = font.measure(txt, 'big', 2);
      if (ph >= 38 && room >= 44 && room >= Math.max(fw, tw2)) {
        unitIcon(ic, mx, my - 10);
        font.draw(ctx, txt, mx, my + 9, { scale: 2, fill: '#FFFFFF', out: st.out });
        markSel(sel, mx - tw2 / 2, my - 10 - ic.h / 2 - 2, mx + tw2 / 2, my + 18);
      } else if (room >= 44 && room >= fw + tw2 + 2 && ph >= 22) {
        unitIcon(ic, mx - (tw2 + 2) / 2, my);
        font.draw(ctx, txt, mx + (fw + 2) / 2, my, { scale: 2, fill: '#FFFFFF', out: st.out });
        markSel(sel, mx - (fw + tw2 + 2) / 2, my - 9, mx + (fw + tw2 + 2) / 2, my + 9);
      } else if (ph >= 30 && room >= Math.max(fw, tw1)) {
        unitIcon(ic, mx, my - 6);
        font.draw(ctx, txt, mx, my + 8, { fill: '#FFFFFF', out: st.out });
        markSel(sel, mx - Math.max(fw, tw1) / 2, my - 6 - ic.h / 2 - 2, mx + Math.max(fw, tw1) / 2, my + 13);
      } else if (room >= fw + tw1 + 1 && ph >= 13) {
        unitIcon(ic, mx - (tw1 + 1) / 2, my);
        font.draw(ctx, txt, mx + (fw + 1) / 2, my, { fill: '#FFFFFF', out: st.out });
        markSel(sel, mx - (fw + tw1 + 1) / 2, my - 7, mx + (fw + tw1 + 1) / 2, my + 7);
      } else if (room >= fw + font.measure(txt, 'small') + 1 && ph >= 13) {
        // 아이콘 + 작은 숫자(먼 세 갈래 줄에서도 '+N'이 보이게)
        const sw = font.measure(txt, 'small');
        unitIcon(ic, mx - (sw + 1) / 2, my);
        font.draw(ctx, txt, mx + (fw + 1) / 2, my, { size: 'small', fill: '#FFFFFF', out: st.out });
        markSel(sel, mx - (fw + sw + 1) / 2, my - 7, mx + (fw + sw + 1) / 2, my + 7);
      } else if (tw1 <= room && ph >= 11) font.draw(ctx, txt, mx, my, { fill: '#FFFFFF', out: st.out });   // 금색 판이 이미 '특수병'이라 숫자가 먼저
      else if (font.measure(txt, 'small') <= room + 2 && ph >= 7) font.draw(ctx, txt, mx, my, { size: 'small', fill: '#FFFFFF', out: st.out });
      else if (room >= fw && ph >= 13) unitIcon(ic, mx, my);
      // 좁은 금색 판: 흰 글자 + 갈색 외곽선, 더 좁으면 외곽선 없는 갈색 글자(노랑 위 노랑은 안 읽힌다)
      else if (font.measure(txt, 'small') <= pw + 2 && ph >= 7) font.draw(ctx, txt, mx, my, { size: 'small', fill: '#FFFFFF', out: st.out });
      else if (font.measure(txt, 'tight') <= pw && ph >= 5) font.draw(ctx, txt, mx, my, { size: 'tight', fill: st.out });
      else if (pw >= 4) { ctx.fillStyle = st.out; ctx.fillRect(Math.round(mx) - 1, Math.round(my), 3, 1); ctx.fillRect(Math.round(mx), Math.round(my) - 1, 1, 3); }
      return;
    }
    let size = '', scale = 1, t = txt;
    if (room >= 44 && ph >= 26 && font.measure(txt, 'big', 2) <= room) { size = 'big'; scale = 2; }
    for (const candidate of texts) {
      if (size) break;
      if (room >= 15 && font.measure(candidate, 'big') <= room) size = 'big';
      else if (room >= 15 && font.measure(candidate, 'slim') <= room) size = 'slim';
      else if (ph >= 7 && font.measure(candidate, 'small') <= pw) size = 'small';
      else if (ph >= 5 && font.measure(candidate, 'tight') <= pw) size = 'tight';
      if (size) t = candidate;
    }
    if (size) {
      const lw = font.measure(t, size, scale), lh = font.height(size, scale);
      // BT-B (2026-12-14 사용자 결정): 큰 숫자 뒤의 별도 사각 배경은 그리지 않는다 — 판 색·글자 외곽선만
      font.draw(ctx, t, mx, my, { size, scale, fill: '#FFFFFF', out: st.out });
      const arw = st.arrow && cellGood(c) !== 0 && (size === 'big' || size === 'slim') && ph > 22;
      if (arw) arrow(mx, my - (scale === 2 ? 14 : 9), cellGood(c) > 0);
      markSel(sel, mx - lw / 2, my - lh / 2 - (arw ? 6 : 0), mx + lw / 2, my + lh / 2);
      return;
    }
    // 마지막 수단: 판이 비지 않게 ▲/▼(회색 판은 '=')
    if (st.arrow && cellGood(c) !== 0 && pw >= 4) arrowMark(mx, my, cellGood(c) > 0, pw >= 7);
    else if (pw >= 4) font.draw(ctx, '=', mx, my, { size: 'tight', fill: '#FFFFFF' });
  }
  /* 외곽선 두른 5×3 화살표(아주 좁으면 외곽선 없이) */
  function arrowMark(x, y, up, outlined) {
    const ax = Math.round(x), ay = Math.round(y) - 1;
    if (outlined) {
      ctx.fillStyle = OUT;
      if (up) { ctx.fillRect(ax - 1, ay - 1, 3, 1); ctx.fillRect(ax - 2, ay, 5, 1); ctx.fillRect(ax - 3, ay + 1, 7, 3); }
      else { ctx.fillRect(ax - 3, ay - 1, 7, 3); ctx.fillRect(ax - 2, ay + 2, 5, 1); ctx.fillRect(ax - 1, ay + 3, 3, 1); }
    }
    arrow(ax, ay, up);
  }
  function unitIcon(ic, cx, cy) {
    const x = Math.round(cx - ic.w / 2), y = Math.round(cy - ic.h / 2);
    ctx.fillStyle = OUT; ctx.fillRect(x - 2, y - 2, ic.w + 4, ic.h + 4);
    ctx.fillStyle = '#FFD84A'; ctx.fillRect(x - 1, y - 1, ic.w + 2, ic.h + 2);
    ctx.fillStyle = '#FFF4D0'; ctx.fillRect(x, y, ic.w, ic.h);
    atlas.blit(ctx, ic, x, y);
  }
  function arrow(x, y, up) {
    x = Math.round(x); y = Math.round(y);
    ctx.fillStyle = up ? '#DDF3FF' : '#FFD0C4';
    if (up) { ctx.fillRect(x, y, 1, 1); ctx.fillRect(x - 1, y + 1, 3, 1); ctx.fillRect(x - 2, y + 2, 5, 1); }
    else { ctx.fillRect(x - 2, y, 5, 1); ctx.fillRect(x - 1, y + 1, 3, 1); ctx.fillRect(x, y + 2, 1, 1); }
  }

  /* ---------- 벽·상자·철창 ---------- */
  function boxFaces(p, H, depth = 0.35) {
    const z0 = p.z - depth, z1 = p.z + depth;
    if (!project(view, p.x0, H, z1)) return null;
    const tL = P.x, ty = P.y;
    project(view, p.x1, H, z1);
    const tR = P.x;
    if (!vface(p.x0, p.x1, 0, H, z0)) return null;
    return { tL, tR, ty };
  }
  function propSparks(p, key, s = null, H = 0) {
    const prev = hitSeen.get(key);
    if (prev !== p.hitT) {
      hitSeen.set(key, p.hitT);
      if (prev !== undefined && Math.random() < 0.5) fx('spark', p.x0 + Math.random() * (p.x1 - p.x0), 0.5 + Math.random() * 0.9, p.z - 0.4, 0.07);
      if (prev !== undefined && s) { if (H) addMark(s, p, H); else chips(p); }
    }
  }
  /* ---------- 맞은 자리 흔적(글자 없이 그림으로 — 무엇이 얼마나 드는지) ----------
     벽·장갑문: 맞을 때마다 자국이 남는다(벽마다 MARK_MAX개를 돌려 쓴다). 자국 모양 = 지금 가진 탄 효과 중 하나(관통 = 빛이 새는 구멍, 작렬 = 그을음,
     전격 = 보라 지직, 부식 = 흘러내리는 초록, 빙결 = 서리). 체력이 25·50·75% 줄 때마다 금이 늘고 부스러기가 튄다(단계가 오른 순간). 같은 강화를 겹칠수록 더 크고 잦다 */
  const marks = new Map();   // prop id → { list: [{ u, v, k, t, seed, x, y, z, pop }], stage }
  const MARK_MAX = 12;
  let breathT = -9, knockT = -9, pierceT = -9, boomT = -9;
  const MARK_FX = ['pierce', 'burst', 'shock', 'acid', 'frost'];
  /* 지금 총알에 실린 탄 효과(무한모드 2단계 = 가진 효과 전부, 캠페인 = 출격 탄종) 중 자국으로 보일 것 */
  function bulletFx(s) {
    const fx = s.endless && s.endless.fx;
    const out = [];
    if (fx) { for (const k of MARK_FX) if (fx[k]) out.push(k); }
    else if (MARK_FX.includes(s.ammo)) out.push(s.ammo);
    return out;
  }
  const enhK = (s, id) => 1 + 0.5 * Math.max(0, enhN(s, id, 'r') + enhN(s, id, 'l') - 1) * (enhN(s, id, 'r') + enhN(s, id, 'l') > 0 ? 1 : 0);   // 강화 겹친 만큼 그림 세기(1, 1.5, 2…)
  function markOf(p) { let m = marks.get(p.id); if (!m) { m = { list: [], stage: 0 }; marks.set(p.id, m); } return m; }
  function addMark(s, p, H) {
    const fxs = bulletFx(s);
    const m = markOf(p);
    const k = fxs.length && Math.random() < 0.75 ? fxs[(Math.random() * fxs.length) | 0] : 'hole';
    if (Math.random() > (k === 'hole' ? 0.45 : 0.7)) return;
    const u = 0.08 + Math.random() * 0.84, v = 0.12 + Math.random() * 0.78;
    const o = { u, v, k, t: time, seed: (Math.random() * 1000) | 0, x: p.x0 + u * (p.x1 - p.x0), y: v * H, z: p.z - (p.kind === 'door' ? DOOR_D : 0.35) - 0.05, pop: 0, big: enhK(s, k) };
    if (k === 'pierce' && enhN(s, 'pierce', 'r')) o.pop = time + 0.3;   // 희귀 강화 '터지는 총알': 박힌 자국이 조금 뒤 펑
    if (m.list.length >= MARK_MAX) m.list.shift();
    m.list.push(o);
    if (lowFx()) return;
    // 맞는 순간의 효과 불똥(그 효과 색)
    if (k === 'shock') for (let i = 0; i < 2; i++) part(o.x, o.y, o.z, (Math.random() - 0.5) * 3, 1 + Math.random() * 2, -1.5, 0.2, i ? '#D6CCFF' : '#FFFFFF', 1, 0);
    else if (k === 'acid') part(o.x, o.y, o.z, 0, -0.3, -0.2, 0.6, '#9BE36B', 1, 4);
    else if (k === 'frost') part(o.x, o.y, o.z, (Math.random() - 0.5), 0.8, -1, 0.35, '#FFFFFF', 1, 1);
    else if (k === 'burst') burst(o.x, o.y, o.z, 2, FX_COL.boom, 1.5, 1.5, 0.25);
  }
  /* 상자·철창·드럼통: 맞으면 판자 조각이 튄다(자국은 금방 부서져서 남기지 않는다) */
  function chips(p) {
    if (lowFx() || Math.random() < 0.4) return;
    const x = p.x0 + Math.random() * (p.x1 - p.x0);
    part(x, 0.6 + Math.random() * 0.9, p.z - 0.4, (Math.random() - 0.5) * 3, 1.5 + Math.random() * 2, -1.5 - Math.random() * 2, 0.4, FX_COL.wood[(Math.random() * 3) | 0], 1, 9);
  }
  /* 체력 단계(0~3) — 오른 순간 부스러기·먼지 */
  function propStage(p, cols) {
    const m = markOf(p);
    const dmg = 1 - p.hp / p.max;
    const st = dmg >= 0.75 ? 3 : dmg >= 0.5 ? 2 : dmg >= 0.25 ? 1 : 0;
    if (st > m.stage) {
      m.stage = st;
      const x = (p.x0 + p.x1) / 2, z = p.z - 0.4;
      burst(x, 1.2, z, 6 + st * 3, cols, 3, 3, 0.55);
      part(x, 0.2, z, 0, 0.5, 0, 0.6, FX_COL.dust[0], 2, 0, 'dust');
      if (st === 3) shake(0.05);
    }
    return st;
  }
  /* 앞면(face.ax~bx, ay~dy)에 자국 그리기 */
  function drawMarks(p, w, h) {
    const m = marks.get(p.id);
    if (!m || !m.list.length || h < 6) return;
    const sc = Math.max(1, Math.round(h / 22));
    for (const o of m.list) {
      const x = Math.round(face.ax + o.u * w), y = Math.round(face.ay - o.v * h);
      const age = time - o.t, b = o.big > 1.2 ? 1 : 0;
      const d = sc + b;
      if (o.pop && time >= o.pop) {
        o.pop = 0;
        if (!lowFx()) { burst(o.x, o.y, o.z, 4 + 2 * b, ['#FFF4B0', '#FFB347', '#F4F7FF'], 2.2, 2, 0.3); fx('spark', o.x, o.y, o.z, 0.08); }
      }
      switch (o.k) {
        case 'pierce': {
          // 빛이 새는 구멍: 검은 구멍 가운데 흰 점, 막 뚫린 동안 하얀 번짐
          ctx.fillStyle = '#2B2F3A'; ctx.fillRect(x - d, y - d, 2 * d + 1, 2 * d + 1);
          ctx.fillStyle = '#F4F7FF'; ctx.fillRect(x, y, d, d);
          if (age < 1.2 && !lowFx()) glow(x, y, (3 + 2 * b) * sc, (3 + 2 * b) * sc, '#F4F7FF', 0.7 * (1 - age / 1.2));
          break;
        }
        case 'burst': {
          // 그을음: 넓적한 검은 자국, 막 터진 동안 주황 테
          ctx.fillStyle = '#4A3A36'; ctx.fillRect(x - 2 * d, y - d, 4 * d + 1, 2 * d + 1);
          ctx.fillStyle = '#2B1D2E'; ctx.fillRect(x - d, y - (d >> 1), 2 * d + 1, d + 1);
          if (age < 0.5) { ctx.fillStyle = '#FFB347'; ctx.fillRect(x - 2 * d, y + d, 4 * d + 1, 1); ctx.fillRect(x - 2 * d, y - d - 1, 4 * d + 1, 1); }
          break;
        }
        case 'shock': {
          ctx.fillStyle = '#4B3A8C'; ctx.fillRect(x - d, y - d, 2 * d + 1, 2 * d + 1);
          if (age < 0.6 + 0.3 * b) {
            // 지직: 자국에서 벽면을 타고 퍼지는 보라 번개(프레임마다 모양이 바뀐다)
            ctx.fillStyle = (f60 & 1) ? '#FFFFFF' : '#B9A6FF';
            let cx = x, cy = y;
            const n = 3 + b;
            for (let i = 0; i < n; i++) {
              const nx = cx + ((o.seed + i * 7 + f60) % 5) - 2 + (i & 1 ? 3 : -3) * sc, ny = cy + (((o.seed >> 1) + i * 3 + f60) % 5) - 2;
              pline(cx, cy, nx, ny); cx = nx; cy = ny;
            }
          }
          break;
        }
        case 'acid': {
          // 부식: 초록 얼룩이 아래로 흘러내린다(시간이 갈수록 길게, 3초 뒤 옅어진다)
          const len = Math.min(6 + 3 * b, age * 7) * sc, fade = age > 3 ? Math.max(0.35, 1 - (age - 3) / 3) : 1;
          ctx.globalAlpha *= fade;
          ctx.fillStyle = '#3FA65A'; ctx.fillRect(x - d, y - d, 2 * d + 1, 2 * d);
          ctx.fillStyle = '#9BE36B'; ctx.fillRect(x, y, Math.max(1, d), Math.round(len));
          if (len > 3) { ctx.fillStyle = '#E8FFB0'; ctx.fillRect(x, y + Math.round(len) - 1, Math.max(1, d), 1); }
          ctx.globalAlpha /= fade;
          break;
        }
        case 'frost': {
          // 서리: 하늘빛 꽃 모양 + 흰 점
          ctx.fillStyle = '#BFE8FF'; ctx.fillRect(x - d - 1, y, 2 * d + 3, 1 + b); ctx.fillRect(x, y - d - 1, 1 + b, 2 * d + 3);
          ctx.fillStyle = '#FFFFFF'; ctx.fillRect(x, y, 1 + b, 1 + b);
          break;
        }
        default: {
          // 총알 자국: 작은 검은 점 + 아래 밝은 테
          ctx.fillStyle = '#3A3F4D'; ctx.fillRect(x, y, d + 1, d + 1);
          ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillRect(x, y + d + 1, d + 1, 1);
        }
      }
    }
  }
  /* 늦게 보이는 길(지형 — 갈림길 위험한 쪽 벽·문): 분대가 TERRAIN.hideDist m 안에 들어서야 숫자가 보인다. 나침반(유물)이면 처음부터 보인다 */
  const hideNum = (s, p) => p.hide === true && p.z - s.squad.z > hideDistOf(s.speed) && !relicOn(s, 'compass');   // 64절: 빠르면 그만큼 멀리서
  function drawWall(s, p) {
    const top = boxFaces(p, WALL_H);
    if (!top) return;
    const a = fadeIn(face.d);
    if (!a) return;
    ctx.globalAlpha = a;
    propSparks(p, p.id, s, WALL_H);
    const hit = s.t - p.hitT < 0.1;
    const w = face.bx - face.ax, h = face.ay - face.dy;
    // Keep the projected legacy box only as the missing-art fallback.
    const hasArt = fieldSprite('wall', top, hit, true);
    if (!hasArt) {
      ctx.fillStyle = '#C9CED6';
      trap(face.dx, face.cx, face.dy, top.tL, top.tR, top.ty);
      ctx.fillStyle = hit ? '#B7BEC9' : '#9AA2B0';
      trap(face.ax, face.bx, face.ay, face.dx, face.cx, face.dy);
      if (mtx) { mtx.e = Math.round(face.ax); mtx.f = 0; hazard.setTransform(mtx); }
      ctx.fillStyle = hazard;
      const by = face.ay - h * 0.6, bh = Math.max(2, Math.round(h * 0.22));
      ctx.fillRect(Math.round(face.ax), Math.round(by - bh), Math.round(w), bh);
    }
    // 금(체력 25·50·75% 줄 때마다 한 갈래씩 — 오른 순간 부스러기) + 맞은 자리 자국
    const stg = propStage(p, FX_COL.stone);
    if (stg && h > 8) {
      ctx.fillStyle = '#5E6577';
      pline(face.ax + w * 0.3, face.ay - 1, face.ax + w * 0.38, face.ay - h * 0.5);
      pline(face.ax + w * 0.38, face.ay - h * 0.5, face.ax + w * 0.32, face.dy + 1);
      if (stg >= 2) { pline(face.ax + w * 0.72, face.ay - 1, face.ax + w * 0.64, face.ay - h * 0.6); pline(face.ax + w * 0.64, face.ay - h * 0.6, face.ax + w * 0.76, face.dy + 1); pline(face.ax + w * 0.38, face.ay - h * 0.5, face.ax + w * 0.5, face.ay - h * 0.42); }
      if (stg >= 3) {
        pline(face.ax + w * 0.52, face.dy + 1, face.ax + w * 0.56, face.ay - h * 0.45); pline(face.ax + w * 0.56, face.ay - h * 0.45, face.ax + w * 0.5, face.ay - 1);
        // 윗모서리가 떨어져 나간 자리(어두운 이 빠짐) + 가끔 먼지
        ctx.fillStyle = '#6E7586';
        const nw = Math.max(2, Math.round(w * 0.1)), nh = Math.max(1, Math.round(h * 0.12));
        ctx.fillRect(Math.round(face.dx + w * 0.18), Math.round(face.dy), nw, nh); ctx.fillRect(Math.round(face.dx + w * 0.66), Math.round(face.dy), Math.round(nw * 1.4), Math.max(1, nh - 1));
        if (!lowFx() && Math.random() < 0.04) part(p.x0 + Math.random() * (p.x1 - p.x0), WALL_H, p.z - 0.4, 0, -0.5, -0.3, 0.6, FX_COL.dust[0], 1, 6);
      }
    }
    drawMarks(p, w, h);
    if (!hasArt) {
      ctx.fillStyle = OUT;
      trapLine(face.ax, face.bx, face.ay, face.dx, face.cx, face.dy, 1);
    }
    // The rapid demolition rows are read by their opening, not as damage targets.
    if (s.boss?.counter?.kind==='barrage' && String(p.id).startsWith('duel:')) { ctx.globalAlpha=1; return; }
    const mx = (face.ax + face.bx) / 2;
    const t = hideNum(s, p) ? '?' : String(Math.max(1, Math.ceil(p.hp)));
    // 탄과 불꽃이 숫자를 덮지 않게 게이트와 같은 단계에서 그린다.
    const size = h > 14 && font.measure(t, 'big') <= w - 2 ? 'big' : 'small';
    const width = font.measure(t, size);
    if (width <= w - 2) wallLabels.push({t, size, x:mx, y:face.ay-h*.42, width, a, bar:t==='?'?0:Math.min(Math.round(w)-4,Math.max(width,14)), left:clamp(p.hp/p.max,0,1)});
    if (p.key === true) keyMark(mx, top.ty, w, crateIcon(p.reward, false));
    ctx.globalAlpha = 1;
  }
  /* 탄종 상자(무한모드 2단계, reward { type: 'fx', a })는 무기 아이콘 대신 그 탄 효과의 총알 — 무기 상자로 읽히지 않게.
     그새 얻을 수 없게 됐으면(앞 상자로 칸이 찼다 — core도 병사를 준다) 병사 아이콘: 그린 것이 받는 것 */
  function crateIcon(r, fxOk, p) { const t = r && r.type; return t === 'coin' ? 'coin' : t === 'men' ? 'men' : t === 'lucky' ? (p && luckOpen(p) ? 'men' : 'star') : t === 'fx' ? (fxOk && AMMO_COL[r.a] ? 'fx_' + r.a : 'men') : 'gun'; }   // 행운 상자(22절)는 별 — 속은 열어야 안다
  /* 74절: 미로 좀비 칸 뒤 작은 상자(소 — 늘 병력 +10% · 코인)는 '?' 대신 체력 숫자와 병력 그림 — 속이 정해진 상자에 '?'를 달지 않는다(미로 끝 보물 · 행운 길은 그대로 '?') */
  const luckOpen = (p) => !!(p.mazeBox && !p.treasure && p.reward && (p.reward.size | 0) === 1);
  function drawCrate(s, p) {
    const top = boxFaces(p, 1.7);
    if (!top) return;
    const a = fadeIn(face.d);
    if (!a) return;
    ctx.globalAlpha = a;
    propSparks(p, p.id, s);
    const hit = s.t - p.hitT < 0.1;
    const jit = hit && !reduce ? ((f60 & 2) ? 1 : -1) : 0;   // 맞는 동안 1px 흔들린다
    if (jit) ctx.translate(jit, 0);
    const w = face.bx - face.ax, h = face.ay - face.dy;
    const skin = p.reward?.type === 'lucky' ? 'lucky' : p.reward?.type && p.reward.type !== 'men' ? 'reward_crate' : 'crate';
    // Transparent sprite corners (also during hit flash) must show the road, not the legacy box.
    if (!fieldSprite(skin, top, hit, true)) {
      ctx.fillStyle = '#F0C27E';
      trap(face.dx, face.cx, face.dy, top.tL, top.tR, top.ty);
      ctx.fillStyle = hit ? '#DDA066' : '#C98A4E';
      trap(face.ax, face.bx, face.ay, face.dx, face.cx, face.dy);
      ctx.fillStyle = '#8E5A30';
      for (let i = 1; i < 4; i++) ctx.fillRect(Math.round(face.ax), Math.round(face.ay - (h * i) / 4), Math.round(w), 1);
      ctx.fillStyle = '#FFE08A';
      ctx.fillRect(Math.round(face.dx), Math.round(face.dy), Math.round(face.cx - face.dx), 1);
      ctx.fillStyle = OUT;
      trapLine(face.ax, face.bx, face.ay, face.dx, face.cx, face.dy, 1);
    }
    const mx = (face.ax + face.bx) / 2, my = face.ay - h / 2;
    const fxOk = !!(p.reward && p.reward.type === 'fx' && fxCan(s, p.reward.a));
    // 파워업 상자(무기 · 탄 효과)는 위로 빛기둥이 선다 — 멀리서도 '저 상자가 강화'가 보인다. 가까우면 별이 피어오른다
    const rt = p.reward && p.reward.type, pw = fxOk ? AMMO_COL[p.reward.a] : (!rt || rt === 'gun') && (sq.tier | 0) < tierMax(s) ? WTIER[Math.min(WTIER.length - 1, (sq.tier | 0) + 1)] : rt === 'gunlv' ? '#FFE38A' : p.treasure ? '#FFD84A' : null;   // 미로 끝 보물(28절): 금빛 빛기둥   // 다른 총 상자(21.8): 그 총 색 빛기둥
    if (pw) {
      const bw = Math.max(2, (face.bx - face.ax) * 0.55), bh = Math.max(6, (face.ay - top.ty) * 3.2), flick = 0.75 + 0.25 * Math.sin(time * 5 + p.id);
      beam(mx, top.ty - bh, top.ty, bw, pw, flick);
      glow(mx, top.ty, bw * 1.3, Math.max(2, bw * 0.5), pw, 0.6 * flick);
      if (face.d < 34 && !lowFx()) for (let k = beats(3); k > 0; k--) part((p.x0 + p.x1) / 2 + (Math.random() - 0.5) * 1.2, 1.8, p.z, (Math.random() - 0.5) * 0.4, 1.6 + Math.random(), 0, 0.8, pw, 1, -0.3, 'star');
    }
    const ic = atlas.icon(crateIcon(p.reward, fxOk, p));
    if (h >= ic.h + 4 && w >= ic.w + 4) {
      ctx.fillStyle = 'rgba(43,29,46,.35)';
      ctx.fillRect(Math.round(mx - ic.w / 2) - 1, Math.round(my - ic.h / 2) - 1, ic.w + 2, ic.h + 2);
      atlas.blit(ctx, ic, Math.round(mx - ic.w / 2), Math.round(my - ic.h / 2));
    }
    const lucky = p.reward && p.reward.type === 'lucky' && !luckOpen(p);   // 행운 상자(22절): 숫자 대신 '?'(소·중·대는 열어야 안다) — 74절: 미로의 작은 상자는 숫자
    const t = lucky ? '?' : String(Math.max(1, Math.ceil(p.hp)));
    const big = h > 16;
    font.draw(ctx, t, mx, top.ty - (big ? 6 : 4), { size: big ? 'big' : 'small', fill: lucky ? '#FFFFFF' : '#FFE08A' });   // 구워 둔 색 짝(GLYPH_PAIRS)만
    let yTop = top.ty - (big ? 6 : 4) - font.height(big ? 'big' : 'small') / 2;
    // 꼭 깨야 하는 보급 상자(prop.key): 금테 안에 내용물 — 탄종 상자는 그 탄 효과 표시가 금테를 두른다(표시는 하나만)
    if (p.key === true && !fxOk) yTop = keyMark(mx, yTop, w, crateIcon(p.reward, false));
    // 탄종 상자: 내용물(탄 효과)이 상자 위에 떠 있다 — 부수기 전에 보고 고른다(숨은 난수 없음)
    if (fxOk) fxMark(mx, yTop, w, p.reward.a, p.key === true);
    if (jit) ctx.translate(-jit, 0);
    ctx.globalAlpha = 1;
  }
  /* 탄종 상자 내용물 표시: 탄종 색 테두리 안에 그 탄 효과의 총알(글자 없이), 열쇠 표시와 같은 통통 — 멀리서도 '무엇이 든 상자'인지 */
  function fxMark(cx, yTop, w, a, must = false) {
    const col = must ? '#FFD84A' : AMMO_COL[a];
    if (w < 4 || !col) return;
    const ic = atlas.icon('fx_' + a);
    const bob = ((time * 3 + 1) | 0) & 1;   // 열쇠와 반 박자 어긋나게(겹쳐 있어도 따로 보이게)
    const x = Math.round(cx - ic.w / 2), y = Math.round(yTop - ic.h - 4 - bob);
    ctx.fillStyle = OUT; ctx.fillRect(x - 2, y - 2, ic.w + 4, ic.h + 4);
    ctx.fillStyle = col; ctx.fillRect(x - 1, y - 1, ic.w + 2, ic.h + 2);
    ctx.fillStyle = '#2B1D2E'; ctx.fillRect(x, y, ic.w, ic.h);
    atlas.blit(ctx, ic, x, y);
    ctx.fillStyle = OUT; ctx.fillRect(Math.round(cx) - 2, y + ic.h + 2, 5, 1); ctx.fillRect(Math.round(cx) - 1, y + ic.h + 3, 3, 1);
    ctx.fillStyle = col; ctx.fillRect(Math.round(cx) - 1, y + ic.h + 2, 3, 1); ctx.fillRect(Math.round(cx), y + ic.h + 3, 1, 1);
  }
  /* 나침반(유물 — 무한모드 3단계): 갈림길 위험한 쪽 보상 상자의 내용물. 갈림길 알림(코 45m 앞 — core.forkPeek가 상자를 돌려주는 동안)부터
     상자 자리 위 PEEK_H m에 보라 테두리 표시로 떠 있다 — 벽에 가려도 보이게 모든 소품 다음에 그린다. 무엇을 그리는지는 모듈의 peekOf.
     분대가 상자 PEEK_NEAR m 안에 오면 끈다(벽 앞 — 그때는 상자 자신의 아이콘·숫자가 보인다) */
  const PEEK_H = 2.6, PEEK_NEAR = 9;
  const peek = { icon: '', text: '', fill: '', out: '' };
  function drawPeeks(s) {
    for (const d of s.divs) {
      const p = forkPeek(s, d);
      if (!p || p.z - sq.z < PEEK_NEAR || p.z > view.camZ + view.zFar) continue;
      const cx = (p.x0 + p.x1) / 2;
      if (!project(view, cx, PEEK_H, p.z)) continue;
      const k = peekOf(s, p, peek);
      const ic = atlas.icon(k.icon);
      const tw = k.text ? font.measure(k.text, 'small') : 0;
      const w = ic.w + (tw ? tw + 1 : 0), h = ic.h;
      const bob = ((time * 3 + 2) | 0) & 1;
      const x = Math.round(P.x - w / 2), y = Math.round(P.y - h - 4 - bob);
      ctx.fillStyle = OUT; ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
      ctx.fillStyle = RELIC_COL; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
      ctx.fillStyle = '#2B1D2E'; ctx.fillRect(x, y, w, h);
      atlas.blit(ctx, ic, x, y);
      if (tw) font.draw(ctx, k.text, x + ic.w + 1 + tw / 2, y + h / 2, { size: 'small', fill: k.fill, out: k.out });
      // 아래로 뾰족한 꼬리(어느 상자인지 — 열쇠 표시와 같은 꼴, 보라)
      const mx = Math.round(P.x);
      ctx.fillStyle = OUT; ctx.fillRect(mx - 2, y + h + 2, 5, 1); ctx.fillRect(mx - 1, y + h + 3, 3, 1);
      ctx.fillStyle = RELIC_COL; ctx.fillRect(mx - 1, y + h + 2, 3, 1); ctx.fillRect(mx, y + h + 3, 1, 1);
    }
  }
  /* 꼭 깨야 하는 보급 상자 표시(prop.key): 체력 숫자 위에 금테 두른 내용물(무기 강화면 총, 지원병이면 병사)이 살짝 통통 —
     멀리서도 '이건 꼭 깨야 한다'와 '무엇이 들었나'가 함께 보이게. 예전에는 열쇠 그림이었는데 열쇠로 여는 것이 없어 헷갈렸다(사용자 판단).
     돌려주는 값: 표시 맨 위 */
  function keyMark(cx, yTop, w, icon = 'gun') {
    if (w < 5) return yTop;
    const ic = atlas.icon(icon);
    const bob = ((time * 3) | 0) & 1;
    const x = Math.round(cx - ic.w / 2), y = Math.round(yTop - ic.h - 4 - bob);
    ctx.fillStyle = OUT; ctx.fillRect(x - 2, y - 2, ic.w + 4, ic.h + 4);
    ctx.fillStyle = '#FFD84A'; ctx.fillRect(x - 1, y - 1, ic.w + 2, ic.h + 2);
    ctx.fillStyle = '#5A3B2E'; ctx.fillRect(x, y, ic.w, ic.h);
    atlas.blit(ctx, ic, x, y);
    // 아래로 뾰족한 꼬리(어느 상자인지)
    ctx.fillStyle = OUT; ctx.fillRect(Math.round(cx) - 2, y + ic.h + 2, 5, 1); ctx.fillRect(Math.round(cx) - 1, y + ic.h + 3, 3, 1);
    ctx.fillStyle = '#FFD84A'; ctx.fillRect(Math.round(cx) - 1, y + ic.h + 2, 3, 1); ctx.fillRect(Math.round(cx), y + ic.h + 3, 1, 1);
    return y - 2;
  }
  function drawCageHead(kind, cx, hpTop, z) {
    const rec = specialArt(kind)?.head;
    if (!rec || !roleHeadsReady) return hpTop;
    // The role badge sits beside the road, so it never covers the gate numbers behind the cage.
    const {y, w, h} = cageHeadBadge(cx, hpTop, CAGE_HEAD_CELL, CAGE_HEAD_CELL, cssPer, 30);
    const side = cx < BW / 2 ? -1 : 1;
    project(view, side * ROAD, 0, z);
    const x = Math.round(Math.max(3, Math.min(BW - w - 3, side < 0 ? P.x - w - 4 : P.x + 4)));
    // Speech-bubble tail toward the cage, drawn first so the frame covers its base.
    const mx = x + w / 2, my = y + h / 2, dx = cx - mx, dy = hpTop - my, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
    const edge = (w / 2 + 1) / Math.max(Math.abs(ux), Math.abs(uy)), bx = mx + ux * (edge - 1), by = my + uy * (edge - 1);
    const tail = (l, hw) => { ctx.beginPath(); ctx.moveTo(bx - uy * hw, by + ux * hw); ctx.lineTo(bx + ux * l, by + uy * l); ctx.lineTo(bx + uy * hw, by - ux * hw); ctx.closePath(); ctx.fill(); };
    const tl = Math.max(5, Math.round(w * 0.3)), th = Math.max(2.5, w * 0.16);
    ctx.fillStyle = OUT; tail(tl + 2, th + 1.5);
    ctx.fillStyle = '#8BD7E2'; tail(tl, th);
    ctx.fillStyle = OUT;
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = '#8BD7E2';
    ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = '#20263B';
    ctx.fillRect(x, y, w, h);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(cageHeadArt, rec.x, 0, CAGE_HEAD_CELL, CAGE_HEAD_CELL, x, y, w, h);
    ctx.restore();
    return hpTop;
  }
  function drawCage(s, p) {
    const top = boxFaces(p, 1.8, 0.4);
    if (!top) return;
    const a = fadeIn(face.d);
    if (!a) return;
    ctx.globalAlpha = a;
    propSparks(p, p.id, s);
    const w = face.bx - face.ax, h = face.ay - face.dy;
    // 바닥판
    ctx.fillStyle = '#596277';
    ctx.fillRect(Math.round(face.ax), Math.round(face.ay) - Math.max(1, Math.round(h * 0.07)), Math.round(w), Math.max(1, Math.round(h * 0.07)));
    // An existing front sprite lives behind the bars; the separate head badge identifies its role.
    const kind = p.reward?.type === 'unit' ? p.reward.k : null;
    const body = specialArt(kind)?.captive;
    const hasCaptive = body && captiveArt?.naturalWidth === SPECIAL_CAPTIVE_SHEET.width
      && captiveArt.naturalHeight === SPECIAL_CAPTIVE_SHEET.height;
    const pos = hasCaptive ? cageCaptiveRect(face.ax,face.dy,w,h) : null;
    const hit = s.t - p.hitT < 0.1;
    const nativeCage = fieldArt.has('cage');
    // The legacy sheet is opaque. Paint it as the backdrop if the native alpha cage is unavailable.
    let art = !nativeCage && fieldSprite('cage',top,hit,true);
    if (pos) ctx.drawImage(captiveArt,...body,...pos);
    if (nativeCage) {
      if (pos && !hit) {
        // Keep the roof, sides and floor opaque; ease only the bars over the captive.
        ctx.save();
        ctx.beginPath();
        ctx.rect(Math.floor(face.ax)-1,Math.floor(top.ty)-1,Math.ceil(w)+3,Math.ceil(face.ay-top.ty)+3);
        ctx.rect(...pos);
        ctx.clip('evenodd');
        art = fieldSprite('cage',top,false,true);
        ctx.restore();
        if (art) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(...pos);
          ctx.clip();
          ctx.globalAlpha *= .72;
          fieldSprite('cage',top,false,true);
          ctx.restore();
        }
      } else art = fieldSprite('cage',top,hit,true);
    }
    // 창살(AP-BT 철창 그림이 있으면 그 그림)
    if (!art) {
      const hit = s.t - p.hitT < 0.1;
      ctx.fillStyle = hit ? '#B7BEC9' : '#8A93A6';
      trap(face.dx, face.cx, face.dy, top.tL, top.tR, top.ty);
      const n = Math.max(3, Math.min(7, Math.round(w / 5)));
      for (let i = 0; i <= n; i++) {
        const bx = Math.round(face.ax + (i * (w - 1)) / n);
        ctx.fillStyle = OUT; ctx.fillRect(bx - (i === 0 ? 0 : 1), Math.round(face.dy), i === 0 || i === n ? 2 : 2, Math.round(h));
        ctx.fillStyle = hit ? '#E8ECF2' : '#C9CED6'; ctx.fillRect(bx, Math.round(face.dy), 1, Math.round(h));
      }
      ctx.fillStyle = OUT;
      ctx.fillRect(Math.round(face.dx), Math.round(face.dy), Math.round(w), 1);
      ctx.fillRect(Math.round(face.ax), Math.round(face.ay) - 1, Math.round(w), 1);
    }
    if (!p.passed) {
      const cx = (face.ax + face.bx) / 2;
      const size = h > 16 ? 'big' : 'small';
      const hpY = top.ty - (h > 16 ? 6 : 4);
      font.draw(ctx, String(Math.max(1, Math.ceil(p.hp))), cx, hpY, {size, fill: '#FFF09A'});
      let above = hpY - Math.ceil(font.height(size) / 2);
      if (kind) above = drawCageHead(kind, cx, above, p.z);
      if (p.key === true) keyMark(cx, above, w, 'key');
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- 무한모드 2단계 장애물(단계 해금 기획서 4절 — 2단계를 연 판의 4구간부터) ---------- */
  /* 장갑문(prop.kind 'door' — 갈림길 위험한 쪽의 셋째 패턴): 벽보다 높고 두꺼운 쇳빛 문. 리벳 박힌 문틀·가운데 이음매·아래 경고 띠, 숫자는 벽처럼 체력(p.hp).
     폭은 벽처럼 x0~x1 그대로(boxFaces — 그린 폭 = 맞는 폭). 이 판의 총알이 덜 들면(doorMul < 1 — 보통 총알) 맞을 때 하얀 불똥이 카메라 쪽으로 튕기고,
     잘 들면(관통·작렬 효과) 주황 불꽃이 튄다 — 숫자가 천천히 주는 까닭이 보이게(배수 숫자는 글꼴에 '.'이 없어 DOM 안내가 맡는다) */
  function doorSparks(s, p) {
    const prev = hitSeen.get(p.id);
    if (prev === p.hitT) return;
    hitSeen.set(p.id, p.hitT);
    if (prev === undefined || Math.random() >= 0.6) return;
    const x = p.x0 + 0.2 + Math.random() * (p.x1 - p.x0 - 0.4), y = 0.35 + Math.random() * (DOOR_H - 0.6), z = p.z - DOOR_D - 0.05;
    if (doorMul(s) < 1) {
      fx('glint', x, y, z, 0.06);
      for (let i = 0; i < 2; i++) part(x, y, z, (Math.random() - 0.5) * 4, 1.5 + Math.random() * 2.5, -3 - Math.random() * 4, 0.28, i ? '#FFFFFF' : '#C9CED6');
    } else {
      fx('spark', x, y, z, 0.08);
      burst(x, y, z, 3, ['#FFB347', '#FF7A45', '#FFF4B0'], 2.5, 2.5, 0.35);
    }
  }
  function drawDoor(s, p) {
    const shutter = p.kind === 'shutter' || p.shut != null;
    if (shutter) {   // BR projection already provides the exact authoritative open flag.
      const S = TRAP3.shutter, u = ((s.t / S.per + (p.shut ?? 0)) % 1) * S.per;
      const open = p.kind === 'shutter' ? p.open : shutOpen(s,p);
      const soon = p.shut != null && !open && u > S.per - 0.6;
      if (open || soon) { ctx.fillStyle = open ? '#7DFF8A' : '#FFE14D'; ctx.globalAlpha = open ? 0.45 : (((time * 10) | 0) & 1 ? 0.4 : 0.15); groundQuad(p.x0, p.x1, p.z - 1.2, p.z + 0.4, 0.02); ctx.globalAlpha = 1; }
      if (open) return;
    }
    const top = boxFaces(p, DOOR_H, DOOR_D);
    if (!top) return;
    const a = fadeIn(face.d);
    if (!a) return;
    ctx.globalAlpha = a;
    doorSparks(s, p);
    if (hitSeen.get('m' + p.id) !== p.hitT) { const pr = hitSeen.get('m' + p.id); hitSeen.set('m' + p.id, p.hitT); if (pr !== undefined) addMark(s, p, DOOR_H); }
    const hit = s.t - p.hitT < 0.1;
    ctx.fillStyle = '#8A93A6';
    trap(face.dx, face.cx, face.dy, top.tL, top.tR, top.ty);
    ctx.fillStyle = hit ? '#7C8494' : '#596277';
    trap(face.ax, face.bx, face.ay, face.dx, face.cx, face.dy);
    const w = face.bx - face.ax, h = face.ay - face.dy;
    const X0 = Math.round(face.ax), Y0 = Math.round(face.dy), W = Math.max(1, Math.round(w)), HH = Math.max(1, Math.round(h));
    const post = Math.max(1, Math.round(w * 0.08)), lint = Math.max(1, Math.round(h * 0.15)), kick = Math.max(1, Math.round(h * 0.16));
    const mx = (face.ax + face.bx) / 2;
    if (!fieldSprite(shutter ? 'shutter' : 'door', top, hit)) {
      // 문틀: 양옆 기둥·위 상인방(짙은 쇠), 상인방에 리벳(밝은 점)
      ctx.fillStyle = '#3B3F55';
      ctx.fillRect(X0, Y0, post, HH); ctx.fillRect(X0 + W - post, Y0, post, HH); ctx.fillRect(X0, Y0, W, lint);
      if (lint >= 3 && W >= 10) {
        ctx.fillStyle = '#C9CED6';
        const n = Math.max(2, Math.round(W / 5));
        for (let i = 0; i < n; i++) ctx.fillRect(Math.round(X0 + post + ((W - 2 * post - 1) * (i + 0.5)) / n), Y0 + (lint >> 1), 1, 1);
      }
      // 아래 발판: 경고 띠(벽과 같은 무늬 — 위험한 쪽의 막는 물건)
      if (mtx) { mtx.e = X0; mtx.f = 0; hazard.setTransform(mtx); }
      ctx.fillStyle = hazard;
      ctx.fillRect(X0 + post, Y0 + HH - kick, W - 2 * post, kick);
      // 가운데 이음매(두 짝 문)와 판마다 빗장 볼트
      ctx.fillStyle = OUT;
      if (HH > lint + kick + 2) ctx.fillRect(Math.round(mx), Y0 + lint, 1, HH - lint - kick);
      if (W >= 12 && HH >= 14) {
        ctx.fillStyle = '#9AA2B0';
        const by = Y0 + lint + Math.round((HH - lint - kick) * 0.78);
        ctx.fillRect(Math.round(X0 + W * 0.27) - 1, by, 2, 2); ctx.fillRect(Math.round(X0 + W * 0.73) - 1, by, 2, 2);
      }
    }
    // 체력 단계(오른 순간 쇳조각) + 맞은 자리 자국(탄 효과 모양). 마지막 단계면 문짝 귀퉁이가 벌어져 가끔 불똥
    const stg = propStage(p, FX_COL.iron);
    drawMarks(p, w, h);
    if (stg >= 3 && W >= 10 && HH >= 10) {
      ctx.fillStyle = '#2A2E3A'; pline(Math.round(mx), Y0 + lint, Math.round(mx) + Math.max(2, (W * 0.12) | 0), Y0 + HH - kick);
      if (!lowFx() && Math.random() < 0.05) fx('spark', (p.x0 + p.x1) / 2, DOOR_H * (0.3 + Math.random() * 0.5), p.z - DOOR_D - 0.05, 0.06);
    }
    // 맞은 자국: 체력이 줄면 움푹 팬 탄흔, 많이 줄면 귀퉁이가 휘고 달아오른다
    const dmg = 1 - p.hp / p.max;
    if (dmg > 0.3 && W >= 8 && HH >= 8) {
      const n = dmg > 0.65 ? 6 : 3;
      for (let i = 0; i < n; i++) {
        const u = ((p.id * 37 + i * 53) % 89) / 89, v = ((p.id * 13 + i * 71) % 61) / 61;
        const dx = Math.round(X0 + post + 1 + u * (W - 2 * post - 3)), dy = Math.round(Y0 + lint + 1 + v * (HH - lint - kick - 3));
        ctx.fillStyle = '#C9CED6'; ctx.fillRect(dx, dy, 1, 1);
        ctx.fillStyle = '#2A2E3A'; ctx.fillRect(dx, dy + 1, 1, 1);
      }
      if (dmg > 0.65 && W >= 12) {
        ctx.fillStyle = OUT; pline(X0 + W - post - 4, Y0 + lint, X0 + W - post - 1, Y0 + lint + 3);
        ctx.fillStyle = '#FF9F43'; ctx.fillRect(X0 + W - post - 2, Y0 + lint + 1, 1, 1);
      }
    }
    ctx.fillStyle = OUT;
    trapLine(face.ax, face.bx, face.ay, face.dx, face.cx, face.dy, 1);
    // 체력 숫자(벽과 같은 규칙: 큰 글꼴이 들어가면 크게) — 문 가운데
    const t = hideNum(s, p) ? '?' : String(Math.max(1, Math.ceil(p.hp)));
    const big = h > 14 && font.measure(t, 'big') <= w - 2 * post - 1;
    if (big || font.measure(t, 'small') <= w) font.draw(ctx, t, mx, Y0 + lint + (HH - lint - kick) * 0.45, { size: big ? 'big' : 'small' });
    ctx.globalAlpha = 1;
  }
  /* 장갑문이 부서질 때: 두 짝이 땅으로 털썩 주저앉는다(0.4초) — 그리기만, 문 자리(x0~x1)는 시뮬레이션 소품에서 찾는다 */
  function doorDrop(f, u) {
    const H = DOOR_H * (1 - u) * (1 - u);
    if (H < 0.05) return;
    const top = boxFaces(f, H, DOOR_D);
    if (!top) return;
    ctx.globalAlpha = 1 - u * 0.5;
    if(fieldSprite('door',top,false)){ctx.globalAlpha=1;return;}
    ctx.fillStyle = '#8A93A6'; trap(face.dx, face.cx, face.dy, top.tL, top.tR, top.ty);
    ctx.fillStyle = '#596277'; trap(face.ax, face.bx, face.ay, face.dx, face.cx, face.dy);
    const mx = (face.ax + face.bx) / 2;
    ctx.fillStyle = OUT;
    trapLine(face.ax, face.bx, face.ay, face.dx, face.cx, face.dy, 1);
    ctx.fillRect(Math.round(mx), Math.round(face.dy), 1, Math.max(1, Math.round(face.ay - face.dy)));
    ctx.globalAlpha = 1;
  }

  /* 폭발 드럼통(prop.kind 'drum'): 빨간 통 도트(pix/obstacles.js), 위에 체력 숫자(상자처럼 — 작게, 연한 빨강). 쏘거나 닿으면 터진다 */
  function drawDrum(s, p, bio) {
    const x = (p.x0 + p.x1) / 2;
    if (!project(view, x, 0, p.z)) return;
    const a = fadeIn(P.d);
    if (!a) return;
    const rolls = p.roll || p.kind === 'roll';
    const key = rolls ? 'drumRoll' : 'drum';   // 94절: 굴러오는 통은 누운 통
    const sh = atlas.sheet(key);
    const want = (P.s * WORLD_H[key]) / (sh.frames[0][0].h - 2);
    const st = lodStep(lodDrum, p.id, want, STEPS3);
    const rolling = rolls && !p.passed && p.z - s.squad.z < TRAP3.roll.near && p.z > s.squad.z - 4;   // core가 굴리는 범위와 같다
    const px = P.x, py = P.y - (rolling && (((-p.z / 0.2) | 0) & 1) ? 1 : 0);   // 구르면 1px씩 덜컹
    ctx.fillStyle = bio.shadow;
    ellipse(px, py, Math.max(2, 0.55 * P.s), Math.max(1, 0.2 * P.s));
    if (a < 1) ctx.globalAlpha = a;
    const white = flashFoe.on(p.id, p.hitT, s.t, time, reduce);
    if (hitSeen.get('d' + p.id) !== p.hitT) { const pr = hitSeen.get('d' + p.id); hitSeen.set('d' + p.id, p.hitT); if (pr !== undefined && !lowFx() && Math.random() < 0.5) part(x + (Math.random() - 0.5) * 0.6, 0.8, p.z - 0.3, (Math.random() - 0.5) * 3, 2, -1.5, 0.3, Math.random() < 0.5 ? '#FFD84A' : '#FFFFFF', 1, 9); }
    // 체력이 40% 아래면 연기가 피어오르고, 20% 아래면 불씨까지 — '곧 터진다'
    if (!p.passed && p.hp < p.max * 0.4 && !lowFx() && Math.random() < (p.hp < p.max * 0.2 ? 0.35 : 0.15)) {
      part(x + (Math.random() - 0.5) * 0.4, WORLD_H.drum * 0.95, p.z, (Math.random() - 0.5) * 0.3, 0.9 + Math.random() * 0.5, 0, 0.9, p.hp < p.max * 0.2 ? '#6E6E78' : '#9AA2B0', 1, -0.4, 'smoke');
      if (p.hp < p.max * 0.2 && Math.random() < 0.4) part(x, WORLD_H.drum * 0.9, p.z, (Math.random() - 0.5) * 0.6, 1.4, 0, 0.4, '#FFB347', 1, -0.5);
    }
    if (rolling && !lowFx() && Math.random() < 0.5) part(x + (Math.random() - 0.5) * 0.7, 0.05, p.z + 0.35, (Math.random() - 0.5) * 0.8, 0.6 + Math.random() * 0.6, 0.8, 0.45, Math.random() < 0.5 ? '#B9A88E' : '#8E806C', 1, 3);   // 뒤로 이는 흙먼지
    const fr = rolls ? ((Math.floor(-p.z / 0.1) % 4) + 4) % 4 : ((time * 2.5 + p.id * 0.37) | 0) & 1;   // 굴러온 거리 0.1m마다 띠가 한 줄 아래로
    const rr = fieldArt.sprite(ctx,rolls?'roll':'drum',px,py,Math.max(2,P.s*(rolls?1.25:1)),Math.max(1,P.s*WORLD_H[key]),white)
      || atlas.draw(ctx, key, fr, px, py, 0, white ? 'white' : '', projectedScale(want, 0.5));
    if (!p.passed) {
      const t = String(Math.max(1, Math.ceil(p.hp))), ty = Math.round(py) - rr.ay - 4;
      // 옆 상자·철창 숫자와 겹치면 통 몸 가운데에(통이 숫자보다 크면), 아직 작으면 접는다(drumLabelClash)
      const clash = drumLabelClash(s, p, px, ty, font.measure(t, 'small'));
      if (!clash || rr.h >= font.height('small') + 4) font.draw(ctx, t, px, clash ? Math.round(py - rr.ay / 2) : ty, { size: 'small', fill: '#FFD0C4', out: PANEL.bad.out });
    }
    ctx.globalAlpha = 1;
  }
  /* 드럼통은 때로 상자·철창 바로 옆에 놓인다(쏘면 상자를 잃는 고민). 위에 띄운 두 체력 숫자가 겹쳐 상자 숫자가 가려졌다 —
     겹치면 드럼통 숫자를 내린다(얻을지 말지 정하는 상자 숫자가 먼저). 상자 숫자는 큰 글꼴 폭으로 넉넉히 잰다 */
  function drumLabelClash(s, p, px, ty, tw) {
    const fh = font.height('big');
    for (const o of s.props) {
      if (o === p || !o.alive || o.passed || (o.kind !== 'crate' && o.kind !== 'cage') || Math.abs(o.z - p.z) > 1.5) continue;
      if (!project(view, (o.x0 + o.x1) / 2, o.kind === 'cage' ? 1.8 : 1.7, o.z)) continue;
      const ow = font.measure(String(Math.max(1, Math.ceil(o.hp))), 'big');
      if (Math.abs(P.x - px) < (tw + ow) / 2 + 2 && Math.abs(P.y - 6 - ty) < fh + 1) return true;
    }
    return false;
  }
  /* 폭발 반경(바닥, 실제 크기 — blastRing = core가 재는 원): 옅은 주황으로 채우고 주황·노랑 점선 테두리가 천천히 돈다.
     원 안에 좀비가 있으면 더 진하게 깜박인다(지금 쏘면 맞는다 — 노릴 때). 원에 걸친 상자·철창은 터지면 함께 부서진다(그 위로 테두리가 지나간다) */
  const RING_N = 28, RING_B = 10;
  const ringPts = [];
  function drawBlastZone(s, p) {
    const cx = (p.x0 + p.x1) / 2, r = OBSTACLES.drum.r;
    const zN = view.camZ + 1.6;
    if (p.z + r < zN || p.z - r > view.camZ + view.zFar) return;
    if (!project(view, cx, 0, Math.max(p.z, zN))) return;
    const a = fadeIn(P.d);
    if (!a) return;
    let hot = false;
    for (const f of s.foes) if (f.alive && (f.x - cx) * (f.x - cx) + (f.z - p.z) * (f.z - p.z) <= r * r) { hot = true; break; }
    const blink = hot && !reduce && (((time * 5) | 0) & 1);   // 움직임 줄이기면 깜박이지 않고 진하게만
    // 안: 깊이 띠(가까운 변·먼 변에서 원의 반폭)로 채운다
    ctx.fillStyle = '#FF7A45';
    ctx.globalAlpha = a * (hot ? (blink ? 0.24 : 0.17) : 0.1);
    for (let k = 0; k < RING_B; k++) {
      const za = p.z - r + (2 * r * k) / RING_B, zb = za + (2 * r) / RING_B;
      if (zb <= zN) continue;
      const z0 = Math.max(za, zN);
      const ha = Math.sqrt(Math.max(0, r * r - (z0 - p.z) * (z0 - p.z))), hb = Math.sqrt(Math.max(0, r * r - (zb - p.z) * (zb - p.z)));
      if (!project(view, cx - ha, 0.015, z0)) continue;
      const aL = P.x, ay = P.y;
      project(view, cx + ha, 0.015, z0);
      const aR = P.x;
      if (!project(view, cx - hb, 0.015, zb)) continue;
      const bL = P.x, by = P.y;
      project(view, cx + hb, 0.015, zb);
      trap(aL, aR, ay, bL, P.x, by);
    }
    // 테두리: 점선(두 색이 번갈아 돈다)
    ctx.globalAlpha = a;
    blastRing(p, RING_N, ringPts);
    const off = reduce ? 0 : (time * 3) | 0;
    for (let i = 0; i < RING_N; i++) {
      const j = (i + 1) % RING_N;
      const z0 = ringPts[2 * i + 1], z1 = ringPts[2 * j + 1];
      if (z0 < zN || z1 < zN) continue;
      if (!project(view, ringPts[2 * i], 0.03, z0)) continue;
      const x0 = P.x, y0 = P.y;
      if (!project(view, ringPts[2 * j], 0.03, z1)) continue;
      ctx.fillStyle = (i + off) & 1 ? (blink ? '#FFF4B0' : '#FFD84A') : '#FF5D3A';
      pline(x0, y0, P.x, P.y);
    }
    ctx.globalAlpha = 1;
  }
  /* 폭발에 부서진 상자·철창의 잔해(crateLost): 그을린 땅 + 부러진 판자 토막(상자) · 휜 창살 토막(철창) — 원래 폭(x0~x1) 그대로 */
  function drawWreck(w) {
    if (!project(view, (w.x0 + w.x1) / 2, 0, w.z)) return;
    const a = fadeIn(P.d);
    if (!a) return;
    ctx.globalAlpha = a * 0.55;
    ctx.fillStyle = '#1A1210';
    ellipse(P.x, P.y, ((w.x1 - w.x0) / 2 + 0.25) * P.s, Math.max(1, 0.32 * P.s));
    ctx.globalAlpha = a;
    const cage = w.kind === 'cage';
    const n = Math.max(3, Math.min(7, Math.round((w.x1 - w.x0) * 2.2)));
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, hh = 0.12 + (((w.seed + i * 7) % 5) / 5) * (cage ? 0.6 : 0.4);
      const x = w.x0 + u * (w.x1 - w.x0), dz = (((w.seed + i * 3) % 3) - 1) * 0.12;
      if (!vface(x - (cage ? 0.04 : 0.13), x + (cage ? 0.04 : 0.13), 0, hh, w.z + dz)) continue;
      ctx.fillStyle = cage ? (i & 1 ? '#596277' : '#8A93A6') : i & 1 ? '#5E3B2E' : '#8E5A30';
      trap(face.ax, Math.max(face.bx, face.ax + 1), face.ay, face.dx + (cage ? ((i & 1) ? 1 : -1) : 0), Math.max(face.cx, face.dx + 1) + (cage ? ((i & 1) ? 1 : -1) : 0), face.dy);
      if (!cage) { ctx.fillStyle = '#3A2A2A'; ctx.fillRect(Math.round(face.dx), Math.round(face.dy), Math.max(1, Math.round(face.cx - face.dx)), 1); }
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- 톱날 ---------- */
  function drawSaw(s, w, lag) {
    const x = clamp(w.x - w.dir * w.spd * lag, w.xa, w.xb);
    if (project(view, w.xa - 0.5, 0.02, w.z)) {
      const ax = P.x, ay = P.y;
      project(view, w.xb + 0.5, 0.02, w.z);
      const railX=Math.round(ax),railY=Math.round(ay),railW=Math.max(1,Math.round(P.x-ax)),railH=Math.max(2,Math.round(P.s*.14));
      ctx.fillStyle='#302C38';ctx.fillRect(railX,railY-1,railW,railH);
      ctx.fillStyle='#827C85';ctx.fillRect(railX,railY-1,railW,1);
    }
    if (!project(view, x, 0, w.z)) return;
    const a = fadeIn(P.d);
    if (!a) return;
    const want = (P.s * 1.6) / 15;
    const st = lodStep(lodSaw, w.id, want, STEPS3);
    ctx.fillStyle = '#3A3550';
    ctx.fillRect(Math.round(P.x) - 1, Math.round(P.y - P.s * 0.7), 2, Math.round(P.s * 0.7));
    if (a < 1) ctx.globalAlpha = a;
    const sawY=P.y-Math.round(P.s*0.15);
    if(!fieldArt.saw(ctx,P.x,sawY,Math.max(2,P.s*1.4),time,reduce)){
      atlas.draw(ctx, 'saw', fieldSawFallbackPose(time,reduce), P.x, sawY, 0, '', projectedScale(want, 0.5));
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- 좀비 ---------- */
  /* 행진 악대: 졸개 몸에 깃털 모자와 배에 멘 북. 북채는 걷는 동안 들고, 멈추는 박자에 내려친다 */
  function drawBandGear(x, y, rr, f) {
    const u = Math.max(1, Math.round(rr.h / 26)), cx = Math.round(x), top = Math.round(y - rr.h) + 3 * u, dy = Math.round(y - rr.h * 0.54), hit = !!f.march?.halt;
    const box = (c, a, b, w, h) => { ctx.fillStyle = c; ctx.fillRect(cx + a * u, b, w * u, h * u); };
    box(OUT, -4, top - 3 * u, 8, 6); box('#C8323F', -3, top - 2 * u, 6, 4); box('#FFD84A', -3, top + u, 6, 1);   // 모자
    box('#FFFFFF', 0, top - 6 * u, 2, 4); box('#F2C9D6', 1, top - 7 * u, 2, 2);                                       // 깃털
    box(OUT, -5, dy - u, 10, 7); box('#C8323F', -4, dy, 8, 5); box('#FFFFFF', -4, dy, 8, 1); box('#FFD84A', -4, dy + 4 * u, 8, 1);   // 북(다리는 가리지 않는다)
    for (const i of [-3, 0, 2]) box('#FFD84A', i, dy + u, 1, 3);
    const k = hit ? 0 : 3; box('#F0C27E', -6, dy - (1 + k) * u, 4, 1); box('#F0C27E', 2, dy - (1 + k) * u, 4, 1);         // 북채: 멈추는 박자에 둘 다 내려친다
  }
  /* 설인의 눈덩이: 구를수록 커지는 몸(f.r)을 화면 도트 크기 그대로 굽는다. 움푹한 자국은 공 표면의 점이라 앞으로 구르는 것이 보인다 */
  const snowCache = new Map(), SNOW_TURNS = 12, SNOW_TONES = ['#FFFFFF', '#DCEBFA', '#A9C6E8', '#7C9FCC'];
  /* 빠른 던지기: 지역마다 던지는 것이 다르다. 눈덩이 · 석탄과 같은 공을 작게, 색만 바꿔 쓴다 */
  const THROWN = { snow: 'snow', 'mid-yeti': 'snow', lava: 'coal', 'mid-coal': 'coal', city: 'brick', 'mid-demolition': 'brick', forest: 'spore', 'mid-mycelium': 'spore', park: 'candy', 'mid-conductor': 'candy' };
  const THROW_TONES = { snow: SNOW_TONES, rock: ['#E9CFA0', '#C9A56E', '#977348', '#6B4E33'], brick: ['#D9DEE8', '#A9B1C2', '#79829A', '#525A72'], spore: ['#E8FFB8', '#A6DB62', '#5F9A45', '#3B6A3A'], candy: ['#FFE3F0', '#FF9CC6', '#D9609A', '#93407A'] };
  const THROW_TRAIL = { snow: '#FFFFFF', coal: '#FFB347', rock: '#E9CFA0', brick: '#C6CCDA', spore: '#C8FF8A', candy: '#FFC4DE' }, THROW_WIND = 0.24;
  const SNOW_DENTS = [[0.1, 0.2], [0.55, 1.5], [-0.5, 2.4], [0.25, 3.4], [-0.3, 4.3], [0.6, 5.0], [-0.65, 5.6]];
  /* 석탄: 공 위의 열네 면(보로노이)이 각각 제 밝기를 갖고, 면 사이 틈이 달아올라 빛난다. 테두리도 면을 따라 각진다 */
  const COAL_FACES = Array.from({ length: 14 }, (_, i) => { const y = 1 - (i + 0.5) / 7, k = Math.sqrt(1 - y * y), a = i * 2.39996; return [y, Math.cos(a) * k, Math.sin(a) * k]; });
  function coalSprite(R, turn) {
    const key = 'coal' + R + ':' + turn, hit = snowCache.get(key);
    if (hit) return hit;
    const cv = document.createElement('canvas'), w = cv.width = cv.height = R * 2 + 3, g = cv.getContext('2d'), c = R + 1, a = turn / SNOW_TURNS * Math.PI * 2, C = Math.cos(a), S = Math.sin(a);
    const faces = COAL_FACES.map(([x, y, z]) => [x, y * C + z * S, z * C - y * S]), px = [];
    const at = (x, y) => {   // 면 둘까지의 가까움 — 가장 가까운 면이 중심에서 멀수록 테두리가 들어간다
      const nx = (x - c) / R, ny = (y - c) / R, d = nx * nx + ny * ny; if (d > 1) return null;
      const nz = Math.sqrt(1 - d); let one = -2, two = -2, id = 0;
      faces.forEach((f, i) => { const v = f[0] * nx + f[1] * ny + f[2] * nz; if (v > one) { two = one; one = v; id = i; } else if (v > two) two = v; });
      return d > (0.8 + 0.2 * one) ** 2 * 1.0 ? null : { one, gap: one - two, id, nz };
    };
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) px.push(at(x, y));
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
      const p = px[y * w + x], edge = p && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => !px[(y + j) * w + x + i]);
      if (!p) continue;
      const f = faces[p.id], lit = -0.45 * f[0] - 0.65 * f[1] + 0.6 * f[2];
      g.fillStyle = edge ? OUT : p.gap < 0.045 ? '#FFD27A' : p.gap < 0.1 ? '#F0682E' : lit > 0.55 ? '#7A6A72' : lit > 0.1 ? '#544852' : '#3A3040';
      g.fillRect(x, y, 1, 1);
    }
    if (snowCache.size > 400) snowCache.clear();
    snowCache.set(key, cv);
    return cv;
  }
  function snowballSprite(R, turn, tones = SNOW_TONES, tag = '') {
    const key = tag + R + ':' + turn, hit = snowCache.get(key);
    if (hit) return hit;
    const cv = document.createElement('canvas'), w = cv.width = cv.height = R * 2 + 3, g = cv.getContext('2d'), c = R + 1, spin = turn / SNOW_TURNS * Math.PI * 2;
    const dents = SNOW_DENTS.map(([x, a]) => { const k = Math.sqrt(1 - x * x); return [x, -Math.cos(a + spin) * k, Math.sin(a + spin) * k]; }).filter(p => p[2] > 0);
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
      const nx = (x - c) / R, ny = (y - c) / R, d = nx * nx + ny * ny;
      if (d > (1 + 1.2 / R) ** 2) continue;
      if (d > 1) { g.fillStyle = OUT; g.fillRect(x, y, 1, 1); continue; }
      const nz = Math.sqrt(1 - d), lit = -0.45 * nx - 0.65 * ny + 0.61 * nz;
      let tone = lit > 0.62 ? 0 : lit > 0.18 ? 1 : lit > -0.25 ? 2 : 3;
      const near = Math.max(...dents.map(p => p[0] * nx + p[1] * ny + p[2] * nz), -1);
      if (near > 0.955) tone = Math.min(3, tone + 1); else if (near > 0.925 && tone) tone--;
      g.fillStyle = tones[tone]; g.fillRect(x, y, 1, 1);
    }
    if (snowCache.size > 400) snowCache.clear();
    snowCache.set(key, cv);
    return cv;
  }
  function drawSnowball(s, f, bio) {
    if (!project(view, f.x, 0, f.z)) return;
    const a = fadeIn(P.d);
    if (!a) return;
    const R = Math.max(3, Math.round(f.r * P.s)), turn = ((Math.floor(-f.z / Math.max(0.3, f.r) / (Math.PI * 2) * SNOW_TURNS) % SNOW_TURNS) + SNOW_TURNS) % SNOW_TURNS;
    const cv = f.look === 'coal' ? coalSprite(R, turn) : snowballSprite(R, turn), x = Math.round(P.x) - R - 1, y = Math.round(P.y) - R * 2;
    if (a < 1) ctx.globalAlpha = a;
    ctx.fillStyle = bio.shadow; ellipse(P.x, P.y, R * 1.1, Math.max(2, R * 0.36));
    // 지나온 자리의 눌린 눈 · 석탄은 불티
    ctx.fillStyle = f.look === 'coal' ? '#FFB347' : 'rgba(255,255,255,.7)';
    for (let i = 0; i < 4; i++) { const k = ((s.t * 5 + i * 0.27) % 1); ctx.fillRect(Math.round(P.x + (i % 2 ? 1 : -1) * R * (0.7 + k * 0.6)), Math.round(P.y - k * R * 0.6), 2, 2); }
    const white = flashFoe.on(f.id, f.hitT, s.t, time, reduce);
    if (white) { ctx.save(); ctx.filter = 'brightness(1.25)'; }
    ctx.drawImage(cv, x, y);
    if (white) ctx.restore();
    // 부수는 목표라 맞기 전부터 체력바를 보인다(불통과 같은 막대)
    const bw = Math.max(12, Math.round(R * 1.5));
    foeBars.push(Math.round(P.x - bw / 2), y - 5, bw, Math.max(1, Math.round(bw * clamp(f.hp / f.max, 0, 1))), a);
    ctx.globalAlpha = 1;
  }
  function drawFoe(s, f, lag, bio) {
    if (f.elite === 'mole' && !f.up) {   // 83절 땅굴 좀비: 땅속 흙더미(들썩이면 흔들린다)
      if (!project(view, f.x, 0, f.z)) return;
      const sh = f.riseT != null ? (((time * 20) | 0) & 1 ? 1 : -1) : !reduce && (s.phase==='run'||s.phase==='arena') ? (nativeFoeIdleFrame(s.t,f.seed)===2?1:0) : 0, rx = Math.max(3, 0.6 * P.s), ry = Math.max(2, 0.3 * P.s);
      ctx.fillStyle = OUT; ellipse(P.x + sh, P.y - ry * 0.4, rx + 1, ry + 1);
      ctx.fillStyle = '#7A5A3A'; ellipse(P.x + sh, P.y - ry * 0.5, rx, ry);
      ctx.fillStyle = '#A07A50'; ctx.fillRect(Math.round(P.x + sh - rx * 0.3), Math.round(P.y - ry), 2, 1);
      return;
    }
    if (f.look === 'snowball' || f.look === 'coal') { drawSnowball(s, f, bio); return; }
    const moving = f.kind !== 'spit' && f.awake && f.lp !== 1 && f.lp !== 2;   // 도약 좀비(46.6)는 웅크리기·뛰기 동안 걸음을 앞질러 그리지 않는다
    const approachingSpit = !!s.raid?.front && f.kind === 'spit' && f.spd > 0;
    const z = moving || approachingSpit ? f.z + f.spd * lag : f.z;
    const hop = f.lp === 2 ? (f.lpLift ?? Math.sin(Math.PI * clamp((s.t - f.lpT) / (f.lpDuration ?? .35), 0, 1)) * 2) : 0;   // 뛰는 동안 포물선
    if (hop > 0 && project(view, f.x, 0, z)) { ctx.fillStyle = bio.shadow; ellipse(P.x, P.y, Math.max(2, f.r * P.s), Math.max(1, f.r * 0.36 * P.s)); }
    const jolt = bg3Fx && !reduce ? heroVfx.joltOf(f.id, time) : null;   // 영웅 주먹에 맞은 몸이 밀렸다 돌아온다(그림만)
    if (!project(view, f.x + (jolt?.x ?? 0), hop, z - (jolt?.y ?? 0))) return;
    const a = fadeIn(P.d) * (s.raid?.front ? clamp((s.raid.front.spawnZ - z) / 5, 0, 1) : 1);
    if (!a) return;
    const sk = skinOf(f.kind, curBid);
    // AP-BT: 정예는 제 그림(bt_foe_<정예>), 졸개·러너는 새 그림이 있으면 지역 옷보다 새 그림. 그 지역 시트를 아직 굽지 않았으면 기본(그리는 중에는 굽지 않는다)
    const specialKey = f.elite ? 'bt_foe_' + f.elite : '';
    const previewSpecial = opt.bg3CommonEnemies?.includes(specialKey);
    const special = specialKey && f.kind !== 'brute' && (!previewSpecial || curBid === 'snow') && atlas.isHD(specialKey) ? specialKey : '';   // 거구는 몸이 커서 별도 길이 시트를 유지한다
    const sharedCandidate = opt.bg3CommonEnemies?.includes(f.kind);
    const useDefaultHD = (!sharedCandidate || curBid === 'desert') && atlas.isHD(f.kind);
    // BR intentionally does not project legacy `awake`. Only candidate pose clocks use BR speed;
    // coordinates, hit timing, warning rings and existing VFX are unchanged.
    const candidateAdvance = ((sharedCandidate && useDefaultHD && !f.elite) || (previewSpecial && special)) && f.spd > 0 &&
      (s.phase === 'run' || s.phase === 'arena') && z > s.squad.z + f.r;
    const sheet = special || (useDefaultHD ? f.kind : atlas.has(sk) ? sk : f.kind);
    const sh = atlas.sheet(sheet);
    const want = (P.s * (WORLD_H[f.kind] || 1.05)) / (sh.frames[0][0].h - 2);
    const st = lodStep(lodFoe, f.id, want, STEPS3);
    let fr;
    if (f.kind === 'spit') {
      const dzq = f.z - s.squad.z;
      const armed = s.phase === 'run' && dzq < 32 && dzq > 6;
      const T = FR.spit.tell;
      if (Number.isFinite(f.spitAge) && f.spitAge < 0.27) fr = T[2];
      else if (armed && f.cd < 0.35) fr = f.cd < 0.12 ? T[2] : f.cd < 0.23 ? T[1] : T[0];
      else if (armed && f.cd > 2.25) fr = T[2];   // 방금 쐈다
      else fr = FR.spit.idle[((time * 3 + f.seed) | 0) & 1];
    } else if (moving || candidateAdvance) {
      const fps = f.kind === 'runner' ? 12 : f.kind === 'brute' ? 5 : 7;
      fr = FR.foe.walk[(((candidateAdvance ? s.t : time) * fps + f.seed) | 0) & 3];
    } else fr = !reduce&&(s.phase==='run'||s.phase==='arena') ? FR.foe.walk[((s.t * 4 + f.seed)|0)&3] : FR.foe.idle[0];
    const pxs = P.x, pys = P.y, ps = P.s;
    ctx.fillStyle = bio.shadow;
    if (!hop) ellipse(pxs, pys, Math.max(2, f.r * 1.1 * ps), Math.max(1, f.r * 0.4 * ps));
    if (a < 1) ctx.globalAlpha = a;
    // 질주 좀비 속도선
    if (f.kind === 'runner' && moving && st === 0) {
      ctx.fillStyle = 'rgba(255,255,255,.55)';
      const sx = Math.round(pxs), sy = Math.round(pys);
      for (let i = 0; i < 3; i++) ctx.fillRect(sx - 5 + i * 4 + ((f.seed + i) & 1), sy - 22 - ((time * 40 + i * 5) % 6 | 0), 1, 3);
    }
    // 불 지대 안(화염병): 틱마다 맞으니(core hitFoe) 흰 번쩍임 대신 몸에 일렁이는 불꽃 — 아래(rr 뒤)에서 그린다
    const burning = !!s.flames && inFireAt(s, f.x, f.z);
    let white = burning ? false : flashFoe.on(f.id, f.hitT, s.t, time, reduce);
    // 방패 정예: 정면 총알이 방패에 막히는 판(shieldMul < 1 — 관통 효과가 없다)이면 번쩍임은 몸 대신 방패에(막힌 것이 보이게)
    const shieldUp = f.elite === 'shield' && shieldMul(s) < 1;
    const shieldWhite = shieldUp && white;
    if (shieldWhite) white = false;   // 새 그림도 몸은 번쩍이지 않는다(막힌 총알은 불똥으로)
    const tell = f.kind === 'spit' && (fr === FR.spit.tell[0] || fr === FR.spit.tell[1]);
    if (tell) { ctx.fillStyle = '#B9F25B'; ellRing(pxs, pys, Math.max(4, f.r * 1.6 * ps), Math.max(2, f.r * 0.6 * ps), 1); }
    if (f.elite && f.elite !== 'rolling-drum') {
      // 정예 좀비: 발밑에 맥동하는 색 고리(오염 = 보라, 분열 = 주황) — 멀리서도 졸개와 가려 보이게
      const ec = eliteColor(f.elite);
      const pu = 1 + 0.18 * (((time * 4 + f.seed) | 0) & 1);
      ctx.fillStyle = ec.glow; ellipse(pxs, pys, Math.max(3, f.r * 1.5 * ps * pu), Math.max(1.5, f.r * 0.55 * ps * pu));
      ctx.fillStyle = ec.ring; ellRing(pxs, pys, Math.max(4, f.r * 1.7 * ps * pu), Math.max(2, f.r * 0.62 * ps * pu), 1);
    }
    const scale = projectedScale(want, 0.5);
    const isRollingDrum=f.elite==='rolling-drum';
    const rollingArt=isRollingDrum
      ?fieldArt.sprite(ctx,'rolling-drum',pxs,pys,Math.max(2,f.r*2.5*ps),Math.max(2,ps),white)
        || atlas.draw(ctx,'drumRoll',Math.abs((f.z*10)|0)%4,pxs,pys,0,white?'white':'',projectedScale(want,0.5))
      :null;
    const basePxFoe = !isRollingDrum && foePixel(f.elite||f.kind);
    // A living foe can step in place. Keep the walk-only art for ordinary grunts/runners
    // and retain the original sheet during a tell, recoil or leap.
    const liveFoe=s.phase==='run'||s.phase==='arena';
    const spitFiring=f.kind==='spit'&&Number.isFinite(f.spitAge)&&f.spitAge<.27;
    const nativeWalkPose=!f.elite&&!f.lp&&!tell&&!spitFiring&&liveFoe&&(f.spd>0||f.march||!reduce);
    const walkArt=nativeWalkPose?pixelReady(pixelGrid?.foeWalks?.[f.kind]):null;
    const bandPose=f.look==='band'?nativeBandPose(f.march,s.t,reduce,!liveFoe):null;
    const bandArt=bandPose?foeLook(bandPose.look):null;
    const lookArt=bandPose?bandArt:foeLook(f.look);
    const pxFoe=lookArt||walkArt||basePxFoe;
    notePixel(pxFoe);
    // Action and the synchronized conductor march always outrank incidental animation.
    // Only the sprite cell changes; no change to the foe's position, hit or next attack.
    const nativeFoeFrame = bandArt ? bandPose.frame : spitFiring ? 4 : tell ? (fr===FR.spit.tell[0]?2:4) : f.lp ? (f.lp===1?2:6)
      : f.march ? (2 + Math.floor(f.march.stride * 4 + 1e-6)) & 7
      : f.spd>0&&liveFoe?((s.t*10+f.seed)|0)&7:liveFoe?nativeFoeIdleFrame(s.t,f.seed,!!walkArt&&!lookArt,reduce):0;
    // Native HD3 is authored at display scale 1; legacy fallbacks keep their projected sizing.
    const spitRecoil = Number.isFinite(f.spitAge) && f.spitAge < .27 ? 1-f.spitAge/.27 : 0;
    if (spitRecoil && !reduce) {
      ctx.save();
      ctx.translate(pxs,pys);ctx.scale(1+.16*spitRecoil,1-.24*spitRecoil);ctx.translate(-pxs,-pys);
    }
    const rr = rollingArt || (pxFoe ? atlas.draw(ctx,pxFoe,spitRecoil?4:nativeFoeFrame,pxs,pys,0,white?'white':'',1)
      : atlas.draw(ctx, sheet, fr, pxs, pys, 0, white ? 'white' : ALT3[f.seed % 3], scale));
    if(trackFoeGuide&&a>.2){
      // The actual atlas rectangle, not the physical metre box, follows
      // the painted sprite and the elite marker above its head.
      const x=Math.round(pxs),y=Math.round(pys);
      foeGuideRects.push({id:f.id,elite:f.elite,left:(x-rr.ax)*cssPer,right:(x-rr.ax+rr.w)*cssPer,top:(y-rr.ay-(f.elite?7:0))*cssPer,bottom:(y-rr.ay+rr.h)*cssPer});
    }
    if (f.elite==='leap' && f.lp) leapDrawn.push({id:f.id,tick:s.tick,phase:f.lp,frame:nativeFoeFrame,sheet:pxFoe||sheet,x:f.x,z,lift:hop,px:pxs,py:pys});
    if (spitRecoil && !reduce) ctx.restore();
    if (spitRecoil) {
      const r=Math.max(1,Math.round(ps*.12)), y=pys-rr.h*.66;
      ctx.fillStyle=OUT;ellipse(pxs,y,r+1,r+1);
      ctx.fillStyle='#B9F25B';ellipse(pxs,y,r,r);
      ctx.fillStyle='#F4FFB0';ctx.fillRect(Math.round(pxs),Math.round(y),1,1);
    }
    if (f.look === 'band' && !bandArt) drawBandGear(pxs, pys, rr, f); // fallback only while authored art is unavailable
    if (burning && st < 2) {
      // 타는 좀비: 몸 아래쪽에 불꽃 혀 두 개가 엇갈려 일렁인다(가까운 단계만 — 먼 것은 바닥 불꽃으로 충분하다)
      const ph = ((time * 8 + f.seed) | 0) & 1, hh = Math.round(rr.h * 0.35);
      atlas.draw(ctx, 'flick', ph, pxs - 2, pys - hh + 2);
      atlas.draw(ctx, 'flick', 1 - ph, pxs + 3, pys - hh + 4);
    }
    if (f.elite === 'shield') {
      // 방패: 몸 앞(카메라 쪽)에 든 철판 — 눈·볼은 방패 위로 보인다. 걸음에 맞춰 몸과 함께 1px 흔들리고(shieldAt), 막힌 총알은 방패에서 하얀 불똥으로 튄다
      // 방패 정예 새 그림은 방패를 이미 들고 있다 — 철판은 겹쳐 그리지 않고 불똥만
      if (!special && !pxFoe) {
        const at = shieldAt(fr, scale);
        atlas.draw(ctx, 'riotShield', 0, pxs + at.dx, pys + at.dy, 0, shieldWhite ? 'white' : '', scale);
      }
      const prev = shieldSeen.get(f.id);
      if (prev !== f.hitT) {
        shieldSeen.set(f.id, f.hitT);
        if (prev !== undefined && shieldUp && st < 2 && Math.random() < 0.4) fx('glint', f.x + (Math.random() - 0.5) * 0.5, 0.5 + Math.random() * 0.4, z - 0.3, 0.05);
      }
    }
    if (f.elite && !isRollingDrum) {
      // 머리 위 표식: 오염 = 보라 방울이 보글보글, 분열 = 주황 두 점이 벌어졌다 모인다, 방패 = 청록 방패꼴
      const ec = eliteColor(f.elite);
      const hx = Math.round(pxs), hy = Math.round(pys) - rr.ay - 4, ph = ((time * 6 + f.seed) | 0) & 3;
      if (f.elite === 'shield') {
        ctx.fillStyle = OUT; ctx.fillRect(hx - 2, hy - 2, 5, 4); ctx.fillRect(hx - 1, hy + 2, 3, 1);
        ctx.fillStyle = ec.ring; ctx.fillRect(hx - 1, hy - 1, 3, 2); ctx.fillRect(hx, hy + 1, 1, 1);
        ctx.fillStyle = ec.hi; ctx.fillRect(hx - 1, hy - 1, 1, 1);
      } else if (f.elite === 'toxic') {
        ctx.fillStyle = OUT; ctx.fillRect(hx - 2, hy - 2, 5, 5);
        ctx.fillStyle = ec.ring; ctx.fillRect(hx - 1, hy - 1, 3, 3);
        ctx.fillStyle = ec.hi; ctx.fillRect(hx - 1, hy - 1, 1, 1);
        ctx.fillStyle = ec.ring; ctx.fillRect(hx - 3 + ph * 2, hy - 4 - (ph & 1), 1, 1);
      } else if (f.elite === 'healer') {
        ctx.fillStyle = OUT; ctx.fillRect(hx - 2, hy - 3, 5, 7); ctx.fillRect(hx - 3, hy - 2, 7, 5);
        ctx.fillStyle = ec.ring; ctx.fillRect(hx, hy - 2, 1, 5); ctx.fillRect(hx - 2, hy, 5, 1);
      } else if (f.elite === 'firez') {
        ctx.fillStyle = OUT; ctx.fillRect(hx - 2, hy - 3 - (ph & 1), 5, 6 + (ph & 1));
        ctx.fillStyle = ec.ring; ctx.fillRect(hx - 1, hy - 2 - (ph & 1), 3, 4 + (ph & 1));
        ctx.fillStyle = '#FFD84A'; ctx.fillRect(hx, hy, 1, 1);
      } else if (f.elite === 'cannon') {
        ctx.fillStyle = OUT; ctx.fillRect(hx - 3, hy - 2, 7, 5);
        ctx.fillStyle = ec.ring; ctx.fillRect(hx - 2, hy - 1, 5, 3);
        ctx.fillStyle = '#3A2A2A'; ctx.fillRect(hx + 1, hy - 1, 2, 2);
      } else if (f.elite === 'ice') {
        ctx.fillStyle = OUT; ctx.fillRect(hx - 1, hy - 3, 3, 7); ctx.fillRect(hx - 3, hy - 1, 7, 3);
        ctx.fillStyle = ec.ring; ctx.fillRect(hx, hy - 2, 1, 5); ctx.fillRect(hx - 2, hy, 5, 1);
        ctx.fillStyle = ec.hi; ctx.fillRect(hx, hy - 1, 1, 1);
      } else if (f.elite === 'cart') {
        // 78절 수레 좀비: 머리 위 작은 빨간 드럼통(세로 줄무늬)
        ctx.fillStyle = OUT; ctx.fillRect(hx - 3, hy - 3, 7, 6);
        ctx.fillStyle = ec.ring; ctx.fillRect(hx - 2, hy - 2, 5, 4);
        ctx.fillStyle = '#3A2A2A'; ctx.fillRect(hx, hy - 2, 1, 4);
        ctx.fillStyle = ec.hi; ctx.fillRect(hx - 2, hy - 2, 1, 1);
      } else if (f.elite === 'bomb') {
        // 자폭: 둥근 폭탄 + 깜박이는 심지 불꽃(가까울수록 빨리)
        const fast = f.z - s.squad.z < 12 ? 16 : 6;
        ctx.fillStyle = OUT; ctx.fillRect(hx - 3, hy - 2, 6, 5); ctx.fillRect(hx - 2, hy - 3, 4, 7);
        ctx.fillStyle = '#3A2A2A'; ctx.fillRect(hx - 2, hy - 1, 4, 3); ctx.fillRect(hx - 1, hy - 2, 2, 5);
        ctx.fillStyle = ec.hi; ctx.fillRect(hx - 1, hy - 1, 1, 1);
        ctx.fillStyle = OUT; ctx.fillRect(hx + 1, hy - 5, 1, 2);
        if (((time * fast) | 0) & 1) { ctx.fillStyle = '#FFD84A'; ctx.fillRect(hx + 1, hy - 6, 2, 2); ctx.fillStyle = ec.ring; ctx.fillRect(hx + 2, hy - 7, 1, 1); }
      } else if (f.elite === 'leap') {
        // 도약: 위로 꺾인 화살(^) — 웅크리는 동안은 빠르게 깜박인다(곧 뛴다)
        const warn = f.lp === 1;
        if (!warn || (((time * 14) | 0) & 1)) {
          ctx.fillStyle = OUT; ctx.fillRect(hx - 3, hy, 7, 2); ctx.fillRect(hx - 2, hy - 2, 5, 2); ctx.fillRect(hx - 1, hy - 3, 3, 1);
          ctx.fillStyle = warn ? '#FFFFFF' : ec.ring; ctx.fillRect(hx - 2, hy, 1, 1); ctx.fillRect(hx + 2, hy, 1, 1); ctx.fillRect(hx - 1, hy - 1, 1, 1); ctx.fillRect(hx + 1, hy - 1, 1, 1); ctx.fillRect(hx, hy - 2, 1, 1);
        }
      } else if (f.elite === 'thief') {
        // 게이트 도둑: 분홍 빨대(머리 위에서 노리는 칸 쪽으로)
        ctx.fillStyle = OUT; ctx.fillRect(hx - 1, hy - 4, 3, 6);
        ctx.fillStyle = ec.ring; ctx.fillRect(hx, hy - 3, 1, 4);
        ctx.fillStyle = ec.hi; ctx.fillRect(hx, hy - 4 + (ph & 1), 1, 1);
      } else {
        const d = ph === 0 ? 1 : ph === 2 ? 3 : 2;
        ctx.fillStyle = OUT; ctx.fillRect(hx - d - 2, hy - 2, 4, 4); ctx.fillRect(hx + d - 1, hy - 2, 4, 4);
        ctx.fillStyle = ec.ring; ctx.fillRect(hx - d - 1, hy - 1, 2, 2); ctx.fillRect(hx + d, hy - 1, 2, 2);
      }
    }
    if (f.elite === 'thief' && f.row) {
      // 게이트 도둑(46.6): 노리는 칸 아래쪽까지 분홍 점선 — 빨아 먹는 동안 점이 칸에서 도둑 쪽으로 흐른다
      const row = s.rows.find((r) => r.id === f.row), c = row && !row.done ? row.cells[f.ci] : null;
      if (c) {
        const x0 = Math.round(pxs), y0 = Math.round(pys) - Math.round(rr.ay * 0.6);
        if (project(view, (c.x0 + c.x1) / 2, 0.5, row.z)) {
          const x1 = P.x, y1 = P.y, n = 9, on = s.t - (f.drainT ?? -9) < 0.2, ph = (time * 4) % 1;
          ctx.fillStyle = ELITE_COL.thief.ring;
          for (let i = 0; i <= n; i++) {
            const u = on ? ((i / n + ph) % 1) : i / n;
            if (!on && (i & 1)) continue;
            ctx.fillRect(Math.round(x1 + (x0 - x1) * u), Math.round(y1 + (y0 - y1) * u), on ? 2 : 1, on ? 2 : 1);
          }
        }
      }
    }
    if (f.slowT > s.t) {
      // 빙결탄에 맞아 느려진 동안: 발밑 하늘빛 고리 + 머리 위 서리 두 점
      const fx0 = Math.round(pxs), fy0 = Math.round(pys);
      ctx.fillStyle = '#8FD3FF'; ellRing(pxs, pys, Math.max(3, f.r * 1.3 * ps), Math.max(1.5, f.r * 0.5 * ps), 1);
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(fx0 - 2 + ((f60 >> 2) & 1) * 3, fy0 - rr.ay - 1, 1, 1); ctx.fillRect(fx0 + 1 - ((f60 >> 2) & 1) * 2, fy0 - rr.ay + 2, 1, 1);
    }
    if (f.stunT > s.t) {
      // 34절 전격 전설 '감전': 멈춘 동안 머리 위 노랑·보라 지직(프레임마다 모양이 바뀐다)
      const hx = Math.round(pxs), hy = Math.round(pys) - rr.ay - 3;
      ctx.fillStyle = (f60 & 2) ? '#FFF09A' : '#B9A6FF';
      pline(hx - 3, hy, hx - 1, hy - 2 - (f60 & 1)); pline(hx - 1, hy - 2, hx + 1, hy); pline(hx + 1, hy, hx + 3, hy - 2 + (f60 & 1));
    }
    if (f.markT > s.t) {
      // 34절 저격수 전설 '약점 표시': 몸에 붉은 조준선(네 귀퉁이)
      const cx = Math.round(pxs), cy = Math.round(pys - rr.ay / 2), w = Math.max(4, Math.round(rr.w * 0.45)), h = Math.max(4, Math.round(rr.ay * 0.55));
      ctx.fillStyle = (f60 & 4) ? '#FF5D5D' : '#FFFFFF';
      ctx.fillRect(cx - w, cy - h, 3, 1); ctx.fillRect(cx - w, cy - h, 1, 3); ctx.fillRect(cx + w - 2, cy - h, 3, 1); ctx.fillRect(cx + w, cy - h, 1, 3);
      ctx.fillRect(cx - w, cy + h, 3, 1); ctx.fillRect(cx - w, cy + h - 2, 1, 3); ctx.fillRect(cx + w - 2, cy + h, 3, 1); ctx.fillRect(cx + w, cy + h - 2, 1, 3);
    }
    if (f.acid > 0 && f.acT > s.t && st < 2) {
      // 부식이 쌓인 동안: 몸에서 초록 방울이 떨어지고(겹이 많을수록 잦다) 발밑에 초록 얼룩
      const fx0 = Math.round(pxs), fy0 = Math.round(pys), n = Math.min(3, f.acid);
      ctx.fillStyle = '#3FA65A'; ctx.fillRect(fx0 - 2, fy0, 5, 1);
      ctx.fillStyle = '#9BE36B';
      for (let i = 0; i < n; i++) { const ph = ((time * 3 + f.seed * 0.13 + i * 0.37) % 1); ctx.fillRect(fx0 - 3 + ((f.seed + i * 3) % 7), Math.round(fy0 - rr.ay * (0.7 - 0.7 * ph)), 1, 2); }
    }
    if (tell && (((time * 12) | 0) & 1)) {
      // 독침 예고: 머리 위 연두 반짝임(멀리서도 보이게)
      const hx = Math.round(pxs), hy = Math.round(pys) - rr.ay - 4;
      ctx.fillStyle = OUT; ctx.fillRect(hx - 2, hy - 1, 5, 3); ctx.fillRect(hx - 1, hy - 2, 3, 5);
      ctx.fillStyle = '#B9F25B'; ctx.fillRect(hx - 1, hy, 3, 1); ctx.fillRect(hx, hy - 1, 1, 3);
    }
    // 거구 발걸음 먼지
    if (f.kind === 'brute' && moving) {
      const prev = bruteStep.get(f.id);
      if (prev !== fr && (fr === 0 || fr === 2)) part(f.x + (fr ? 0.4 : -0.4), 0.05, z, 0, 0.6, 0, 0.35, '#E6D2B0', 2, 0, 'dust');
      bruteStep.set(f.id, fr);
    }
    // 거구·독침·정예의 체력바: 맞기 전부터 보인다. 앞의 적에 가리지 않게 모아 두었다가 다 그린 뒤 얹는다
    if (f.kind === 'brute' || f.kind === 'spit' || f.elite) {
      const r = atlas.get(sheet, fr, st);
      const bw = Math.max(8, Math.round(r.w * 0.7));
      foeBars.push(Math.round(pxs - bw / 2), Math.round(pys) - r.ay - (f.elite ? 9 : 4), bw, Math.max(1, Math.round((bw * clamp(f.hp / f.max, 0, 1)))), ctx.globalAlpha);
    }
    ctx.globalAlpha = 1;
  }
  function healthBar(x, y, w, filled) {
    ctx.fillStyle = OUT; ctx.fillRect(x - 1, y, w + 2, 3);
    ctx.fillStyle = '#FF5D5D'; ctx.fillRect(x, y + 1, filled, 1);
  }
  const foeBars = [];   // x, y, 너비, 찬 너비, 투명도
  function drawFoeBars() {
    for (let i = 0; i < foeBars.length; i += 5) {
      const x = foeBars[i], y = foeBars[i + 1], w = foeBars[i + 2];
      ctx.globalAlpha = foeBars[i + 4];
      healthBar(x, y, w, foeBars[i + 3]);
    }
    foeBars.length = 0; ctx.globalAlpha = 1;
  }

  /* ---------- 보스 ---------- */
  function bossFrame(s, b) {
    const B = FR.boss;
    if (b.hp <= 0) return B.dead[0];
    if (time - bossImpactT < 0.28) return B.slam[0];
    if (b.slam) return B.windup[0];
    if (b.dash && !b.dash.go) return B.roar[((time * 8) | 0) & 1];   // 93절: 돌진을 겨누는 동안 씩씩거린다
    if (b.dash && b.dash.go) return B.walk[((time * 16) | 0) & 3];   // 들이받는 중: 네 배 빠른 걸음
    if (time - roarT < 0.9) return B.roar[((time * 8) | 0) & 1];
    if (b.clash) return B.stomp[((time * 6) | 0) & 1];
    return B.walk[((time * 4 * (b.enraged ? 1.25 : 1)) | 0) & 3];
  }
  function bossBody(s, base) {
    const look = bossLookOf(s, curBid);
    return look && atlas.has(look) ? look : base;
  }
  function previewBodyOf(def) {
    const cand = Object.hasOwn(previewBoss,def) ? previewBoss[def] : null;
    return cand && atlas.isHD(cand.sheet) ? cand : null;
  }
  /* 보스 몸 그림: 길에 선 보스와 등장 띠가 이 하나로 고른다(따로 고르면 띠에만 옛 그림이 남는다).
     px = 지금 도트 시트(있으면 이것만 그린다), body = 도트를 아직 못 받았을 때의 예전 시트 */
  function bossArt(s, b) {
    const mid = isMidBossDef(b?.def), base = mid ? 'brute' : 'boss';
    const skin = skinOf(base, curBid), bs = atlas.has(skin) ? skin : base;
    const candidate = previewBodyOf(b?.def);
    const body = candidate?.sheet || (mid ? bs : bossBody(s, bs));
    return { mid, bs, candidate, body, parade: body === PARADE_BOSS || body === FESTIVAL_CART, px: candidate ? null : pixelReady(pixelGrid?.bosses[bossArtId(b)]) };
  }
  function previewBossPose(s,b,roles) {
    const P = FR.boss;
    if (b.hp <= 0) return P.dead[0];
    // These are already the authoritative display snapshot's warning/fired states.
    // Only art follows them; no new hit, timing or damage event is fired.
    const releases = r=>r==='slam'||r==='double';
    if (roles.some((r,i)=>releases(r) && s.bossPatternFired?.[i] > s.t)) return P.slam[0];
    const warnings = (s.newTelegraphs || []).filter(t=>t.source==='boss' && t.at>s.t);
    if (warnings.some(t=>releases(roles[t.pat]))) return P.windup[0];
    if (warnings.some(t=>t.kind==='summon'||t.kind==='charge')) return P.roar[(s.t*8|0)&1];
    if (b.stun > 0) return P.walk[0];
    return P.walk[(s.t*4|0)&3];
  }
  /* 보스 대결 자세(엔진 boss.duel 사실만 읽는다): 드러누움(빈틈) · 뛰어오름 · 휘두르기 예비/타격. 대결이 없는 보스는 null = 기존 자세 */
  function duelFrame(s, b) {
    if (b.rest === undefined) return null;
    if (b.hp <= 0) return null;
    if (b.rest > 0) return 6;
    if (b.air !== null) return 3;
    const { windup, blow } = bossActFrames(b.def);
    if (b.counter?.kind === 'barrage') {
      if (b.counter.theme) return b.counter.progress>.7 ? windup : b.counter.progress<.16 ? blow : 0;
      if (b.counter.progress < .18) return blow;
      if (b.counter.next !== null && b.counter.progress > .7) return windup;
    }
    if (b.swing !== null) return b.swing > 0.95 ? blow : b.swing < 0.5 ? windup : 0;
    if (!b.decoy && (s.newTelegraphs ?? []).some((t) => t.source === 'boss' && !t.quick)) return windup;
    const toss = b.decoy ? null : (s.newTelegraphs ?? []).find((t) => t.quick), at = toss && teleSeen.get(teleKey(toss));   // 던지기: 들고, 뿌리고, 바로 다시 걷는다
    if (at) { const u = (s.t - at.t0) / Math.max(DT, judgedAt(toss) - at.t0); if (u < THROW_WIND) return windup; if (u < THROW_WIND + 0.2) return blow; }
    if (!b.decoy && (s.bossPatternFired ?? []).some((t, i) => t > s.t && b.patternRoles?.[i] !== 'jab')) return blow;
    return [0, 1, 2, 7][((s.t * 8) | 0) & 3];
  }
  function drawBoss(s, b, lag, bio, chargePose) {
    const walking = b.hp > 0 && !b.clash && !(b.stun > 0) && !b.dash;   // 넉백으로 비틀거리는 동안 · 돌진(겨누기 · 들이받기 — 93절) 중에는 걸음으로 앞당겨 그리지 않는다
    let z = walking ? b.z + b.walk * (b.enraged ? 1.25 : 1) * lag : b.z;
    let x = b.x;
    if (chargePose) {
      const m=s.bossCharge;
      x=chargePose.x; z=chargePose.z;
      // A restrained skid trail over actual world-space samples, not a new danger lane.
      if (!lowFx()) {
        ctx.save();
        for (let i=1; i<=5; i++) {
          const t=chargePose.progress-i*.1;
          if(t<0 || !project(view,m.fromX+(m.toX-m.fromX)*t,0.02,m.fromZ+(m.toZ-m.fromZ)*t)) continue;
          ctx.fillStyle='#DEC092';ctx.globalAlpha=(.32-i*.035)*(1-chargePose.settle);
          ellipse(P.x,P.y,Math.max(2,P.s*(.7+i*.15)),Math.max(1,P.s*.25));
        }
        ctx.restore();
      }
      if (!chargePose.travelling && dashLanded !== m) {
        dashLanded=m;
        ring(m.toX,m.toZ,.35,3.8,.27,bfx().dust[0],{thick:1});
        if (!lowFx()) burst(m.toX,.1,m.toZ,9,bfx().dust,3,2,.33);
      }
    }
    if (bossDeath) {
      const t = time - bossDeath.t0;
      if (t > 1.15) return;
      if (bossDeath.retreat) {
        if (!reduce) z += 36 * t * t;
      } else if (t < 0.8 && (f60 & 2)) x += 0.12;
    }
    if (!project(view, x, 0, z)) return;
    const interrupt = b.chargeInterrupt ?? b.push ?? (b.dash && !b.dash.go ? {need:b.dash.need,damage:b.dash.hp0-b.hp} : null);
    if (interrupt?.need > 0) {   // Draw only the available charge interrupt window.
      const u = clamp(interrupt.damage / interrupt.need,0,1);
      const N = 28, d = Math.max(2, Math.round(P.s * 0.22)), cx = P.x, cy = P.y, rx = P.s * 2.4, ry = P.s * 0.8;   // 도트 고리(그림 결에 맞게 사각 점)
      for (let i = 0; i < N; i++) {
        const a = -Math.PI / 2 + (Math.PI * 2 * i) / N;
        ctx.fillStyle = i / N < u ? (u >= 1 ? '#FFFFFF' : '#FFE38A') : 'rgba(14,10,26,0.55)';
        ctx.fillRect(Math.round(cx + Math.cos(a) * rx - d / 2), Math.round(cy + Math.sin(a) * ry - d / 2), d, d);
      }
    }
    const { mid, bs, candidate, body, parade, px: pxBoss } = bossArt(s, b);
    const sh = atlas.sheet(body);
    const want = (P.s * (mid?5.2:6.4)) / (sh.frames[0][0].h - 2);
    const st = pickStep(Math.min(1, want), lodBoss, STEPS4);
    lodBoss = st;
    const px = P.x;
    let py = P.y;
    if (chargePose) py -= Math.round(chargePose.lift * P.s);
    if (b.air != null) py -= Math.round(Math.sin(Math.PI * clamp(b.air, 0, 1)) * 2.6 * P.s);
    const it = b.decoy ? -1 : time - bossIntroT;
    if (it >= 0 && it < 0.35) py -= Math.round((1 - it / 0.35) ** 2 * 60);
    else if (it >= 0.35 && it < 0.4 && bossIntroT > 0) {
      burst(b.x, 0.2, b.z, 18, bfx().dust, 6, 3); bossIntroT = -9; shake(0.35);
      // 내려앉은 자리: 충격파 고리 + 땅 금 + 번쩍임
      ring(b.x, b.z, 0.8, 8, 0.55, bfx().ring, { thick: 2 });
      crackAt(b.x, b.z - 0.4, 4.2);
      fx('glow', b.x, 0.5, b.z - 0.5, 0.35, { col: bfx().ring, r: 6 });
    }
    ctx.fillStyle = bio.shadow;
    ellipse(px, P.y, 2.6 * P.s, 2.6 * P.s * 0.34);
    // 기운: 보스 뒤로 지역 색 빛이 숨 쉰다. 분노하면 붉고 크게, 발밑도 달아오르고 불티가 오른다(초당 10번)
    if (b.hp > 0 && !b.decoy) {
      const rg = b.enraged, ac = rg ? '#FF5A3C' : fxAura(), pu = 0.5 + 0.5 * Math.sin(time * (rg ? 7 : 3));
      glow(px, py - 3.1 * P.s, (rg ? 4.2 : 3.6) * P.s, (rg ? 4.4 : 3.8) * P.s, ac, (rg ? 0.5 : 0.34) + 0.12 * pu);
      if (rg) {
        glow(px, P.y, 3.6 * P.s, 1.2 * P.s, '#FF7A45', 0.45 + 0.15 * pu);
        if (!lowFx()) for (let k = beats(10); k > 0; k--) part(b.x + (Math.random() - 0.5) * 5.5, 0.1, z + (Math.random() - 0.5) * 1.5, (Math.random() - 0.5) * 0.5, 2 + Math.random() * 2.5, 0, 0.9, k & 1 ? '#FFB347' : '#FF5A3C', 1, -0.6);
      }
    } else if (bossDeath && !bossDeath.retreat && !reduce) {
      // 쓰러지는 중: 몸에서 빛살이 뻗어 나온다(길어지고 천천히 돈다), 마지막 터짐 직전에 가장 밝다
      const t = time - bossDeath.t0, k = Math.min(1, t / 1.0);
      rays(px, py - 3 * P.s, 10, 1.2 * P.s, (2.5 + 9 * k) * P.s, time * 0.9, '#FFF4B0', 0.35 + 0.5 * k);
      glow(px, py - 3 * P.s, (2.5 + 3 * k) * P.s, (2.5 + 3 * k) * P.s, '#FFFFFF', 0.3 + 0.5 * k);
    }
    const fr = chargePose?.travelling ? FR.boss.walk[((s.t*20)|0)&3] : chargePose ? FR.boss.slam[0]
      : candidate && !mid ? previewBossPose(s,b,candidate.roles) : bossFrame(s,b);
    // 피격: 흰 실루엣을 반투명(72%)으로 덧칠, 0.34초에 한 번. 쓰러질 때의 두 번 번쩍임도 움직임 줄이기면 끈다(T10)
    const dt0 = bossDeath ? time - bossDeath.t0 : 9;
    const spriteFrame = mid ? (fr < 4 ? fr : 1) : body === PARADE_BOSS ? finalParadeFrame(s,b,dt0,reduce) : parade ? paradeFrame(fr) : fr;
    if (opt.bg3Pilot && candidate) previewBossFrame = {def:b.def,sheet:body,frame:spriteFrame};
    const white = b.hp > 0 ? flashBoss.on(b.decoy ? -1000 - b.id : -1, b.hitT, s.t, time, reduce) : !reduce && !!bossDeath && !bossDeath.retreat && (dt0 < 0.05 || (dt0 > 0.4 && dt0 < 0.45));
    const scale = projectedScale(want);
    // A loaded HD3 boss keeps its identity in every state. Until authored
    // action poses arrive, use planted/held frames and collapse the same
    // body around its foot anchor; all telegraphs and combat events stay intact.
    notePixel(pxBoss);
    const heldBoss = fr>=4 || !walking || b.slam;
    const duelPose = duelFrame(s, b);
    const nativeBossFrame = bossDeath?.retreat && !reduce ? ((dt0*12)|0)&7 : b.hp<=0 ? 0 : duelPose !== null && !chargePose ? duelPose : chargePose?.travelling ? ((s.t*20)|0)&7 : chargePose ? 0 : b.dash?.go ? ((s.t*16)|0)&7
      : heldBoss ? (fr===5?4:fr===4?2:0) : ((s.t*8)|0)&7;
    const bossSource=pxBoss?hdSrc.get(pxBoss):null;
    // Do not normalize native art against legacy sheets or ink height. Preserve pose and planted feet.
    // A boss that walks up to the squad must look close: duel bosses grow with the projection past their arena size.
    // The gap to the squad counts too, so coming closer is visible on a small phone (full size from about 19 m away).
    const nativeBossScale = b.rest === undefined ? 1 : Math.max(clamp(P.s / 17, 1, 1.9), bossNearScale(s.squad.z - view.camZ, z - view.camZ));
    const footOffset = bossSource?.inkBottom?.[nativeBossFrame] ?? 0;
    const nativeBossY = py - footOffset*nativeBossScale;
    const collapse = !reduce&&b.hp<=0&&bossDeath&&!bossDeath.retreat ? Math.max(.36,1-Math.max(0,(dt0-.16)/.85)*.64) : (chargePose?.squash ?? 1);
    // Animate the held body around the same foot anchor; the hit/attack pose is unchanged.
    const breath=bossIdleBreath(s.t,b,{active:s.phase==='run'||s.phase==='arena',reduced:reduce,charge:!!chargePose});
    const scaleY=collapse*(1+breath), scaleX=1-breath*.45;
    const paintBossBody = (paint,native=true) => {
      const kick=native&&b.hp>0&&!reduce&&!b.decoy?bossKick:0;
      const sy=native?scaleY:1+breath;
      if(kick>.04 || sy!==1 || scaleX!==1){
        ctx.save();ctx.translate(px,Math.round(py)-(kick>.04?Math.round(kick*1.6):0));
        ctx.scale(scaleX*(kick>.04?1+.055*kick:1),sy*(kick>.04?1-.075*kick:1));
        ctx.translate(-px,-Math.round(py));paint();ctx.restore();
      }else paint();
    };
    const paintNativeBoss = variant => paintBossBody(()=>atlas.draw(ctx,pxBoss,nativeBossFrame,px,nativeBossY,0,variant,nativeBossScale));
    if(pxBoss) {
      paintNativeBoss('');
      const crown=bossSource?.inkTop?.[nativeBossFrame];
      if(Number.isFinite(crown)&&b.hp>0&&!b.decoy){const h=Math.max(12,(-crown*nativeBossScale+footOffset)*scaleY);hitBody={x:px,foot:py,h,half:h*.52*scaleX};}
      if(Number.isFinite(crown)&&!b.decoy)bossDamageAnchor={x:px,y:py+(nativeBossY+crown*nativeBossScale-py)*scaleY};
    }
    else if(breath)paintBossBody(()=>atlas.draw(ctx, body, spriteFrame, px, py, 0, body === bs && b.enraged ? 'rage' : '', scale),false);
    else atlas.draw(ctx, body, spriteFrame, px, py, 0, body === bs && b.enraged ? 'rage' : '', scale);
    // Read-only screen anchor from the exact interpolated boss draw (including shake).
    if(liveHud&&b.hp>0&&!b.dead&&!b.decoy){const x=px*cssPer,y=py*cssPer;
      if(x>=0&&x<=cssW&&y>=0&&y<=cssH)bossHudAnchor={x:Math.round(clamp(x,Math.min(90,cssW/2),Math.max(cssW-90,cssW/2))),y:Math.round(clamp(y+8,0,Math.max(0,cssH-54))),...(pxBoss&&bossDamageAnchor?{top:Math.round(bossDamageAnchor.y*cssPer)}:{})};
    }
    if (white) {
      const ga = ctx.globalAlpha;
      ctx.globalAlpha = ga * 0.72;
      if(pxBoss) paintNativeBoss('white');
      else if(breath)paintBossBody(()=>atlas.draw(ctx, (parade || candidate ? body : bs), spriteFrame, px, py, 0, 'white', scale),false);
      else atlas.draw(ctx, (parade || candidate ? body : bs), spriteFrame, px, py, 0, 'white', scale);
      ctx.globalAlpha = ga;
    }
    // 정예·대왕은 왕관 없이 기운 반짝이만 유지한다.
    const tier = parade || mid ? null : BOSS_TIER[bossTag];
    if (tier) {
      if (b.hp > 0) {
        const sc = tier.sparkCol || bfx().spark;
        for (let k = beats(tier.sparks); k > 0; k--) part(b.x + (Math.random() - 0.5) * 3.4, 1 + Math.random() * 5, z, (Math.random() - 0.5) * 0.4, 0.8 + Math.random(), 0, 0.7, sc[k & 1], 1, -1);
      }
    }
    // 넉백으로 비틀거리는 동안: 머리 위에 별 셋이 돈다
    if ((b.stun > 0 || b.rest > 0) && b.hp > 0) {
      const hy = py - 6.6 * P.s, rx = 1.6 * P.s, ry = 0.5 * P.s;
      for (let i = 0; i < 3; i++) {
        const an = time * 7 + (i * 6.283) / 3, sx = Math.round(px + Math.cos(an) * rx), sy = Math.round(hy + Math.sin(an) * ry);
        ctx.fillStyle = OUT; ctx.fillRect(sx - 2, sy - 1, 5, 3); ctx.fillRect(sx - 1, sy - 2, 3, 5);
        ctx.fillStyle = i ? '#FFD84A' : '#FFFFFF'; ctx.fillRect(sx - 1, sy, 3, 1); ctx.fillRect(sx, sy - 1, 1, 3);
      }
    }
    // 분노: 머리에서 김(초당 12번, 화면 주사율과 상관없이)
    if (b.enraged && b.hp > 0) for (let k = beats(12); k > 0; k--) part(b.x + (Math.random() - 0.5) * 2.5, 6.2, z, (Math.random() - 0.5) * 0.6, 1.5, 0, 0.7, bfx().steam.c, 1, -1, bfx().steam.spr);
    // 쓰러지는 중: 연기 연쇄 + 코인 비
    if (bossDeath && !bossDeath.retreat) {
      const t = time - bossDeath.t0;
      const want2 = Math.floor(t / 0.11);
      while (bossDeath.n < Math.min(9, want2)) {
        bossDeath.n++;
        fx('puff', b.x + (Math.random() - 0.5) * 4, 1 + Math.random() * 4.5, z - 0.5, 0.35, { step: 0 });
        if (bossDeath.n % 2) for (let i = 0; i < 4; i++) part(b.x + (Math.random() - 0.5) * 3, 4 + Math.random() * 2, z, (Math.random() - 0.5) * 5, 3 + Math.random() * 3, -2 - Math.random() * 2, 1.2, '#FFD84A', 1, 9, 'coin');
      }
      if (t > 1 && bossDeath.n < 10) {
        bossDeath.n = 10; fx('puff', b.x, 2.5, z - 0.5, 0.45); burst(b.x, 3, z, 40, bfx().death, 8, 6, 1);
        // 마지막 터짐: 큰 펑 셋 + 흰 번쩍임 + 충격파 두 겹 + 코인 분수
        fx('boom', b.x, 3, z - 0.5, 0.45); fx('boom', b.x - 1.4, 1.6, z - 0.5, 0.4); fx('boom', b.x + 1.3, 4.2, z - 0.5, 0.4);
        fx('glow', b.x, 3, z - 0.5, 0.6, { col: '#FFF4B0', r: 11 });
        ring(b.x, b.z, 1, 10, 0.6, '#FFFFFF', { thick: 2 });
        ring(b.x, b.z, 0.5, 7, 0.75, bfx().ring, { thick: 2 });
        for (let i = 0; i < 18; i++) part(b.x + (Math.random() - 0.5) * 2, 2.5 + Math.random() * 2, z, (Math.random() - 0.5) * 9, 5 + Math.random() * 5, -1 - Math.random() * 4, 1.4, '#FFD84A', 1, 9, 'coin');
        screenFlash(0.45, '255,244,200');
        shake(0.6);
      }
    }
  }

  /* ---------- 분대 ---------- */
  /* 그림 단위마다 이름표(id)가 있어 병력이 조금 바뀌어도 제자리에 남고, 목표 자리로 미끄러진다(분대 기준 좌표라 달려도 뒤처지지 않는다).
     구성이 바뀌면(remap) 단계마다 가까운 것끼리 짝짓고, 남는 것으로 합치기(작은 것들이 새 자리로 모여 펑 → 큰 것이 톡 나타난다)·
     나누기(큰 것이 펑 → 작은 것들이 그 자리에서 튀어나와 흩어진다)·더하기(떨어져 내림)·빼기(연기 + 철모)를 고른다 */
  function updateFormation(s, dt, qx) {
    const q = sq;   // 카메라와 같은 시간축의 분대(R4)
    const R = s.battleRadius ?? radius(Math.max(1, q.n));
    if (s !== formS) { units.length = 0; fading.length = 0; fComp = null; fArr = null; fGeo = null; fN = -1; formS = s; }
    // 배율: 분대 자리의 m당 px(옆)와, 앞뒤 끝까지의 화면 높이(원근 — 앞·뒤 따로)
    let ppm = 17, vf = 10, vb = 10, pb = 0;
    const D = Math.max(0.05, SQUAD_DEPTH * R - FORM_IN);
    if (project(view, qx, 0, q.z)) {
      ppm = P.s;
      const y0 = P.y;
      if (project(view, qx, 0, q.z + D)) vf = Math.max(1, (y0 - P.y) / D);
      if (project(view, qx, 0, q.z - D)) { vb = Math.max(1, (P.y - y0) / D); pb = P.s; }
    }
    const n = Math.min(FORM_N_MAX, Math.max(0, q.n));   // 그리는 병사는 9999명 몫까지(무한모드는 상한이 없다 — 머리 위 숫자가 진짜 병력)
    // 병력·배율이 바뀔 때만 다시 짠다(프레임마다 쓰레기 없이)
    if (n !== fN || !fGeo || Math.abs(ppm - fGeo.ppm) > 0.01 || Math.abs(vf - fGeo.vf) > 0.01 || Math.abs(vb - fGeo.vb) > 0.01 || R !== fGeo.R) {
      const g = formGeom(R, ppm, vf, vb, pb);
      formPlans++;
      const comp = n <= 0 ? EMPTY_COMP : fComp ? nextComp(fComp, fN, n, g) : composeSquad(n, g);
      const same = fComp && fArr && !fArr.crowd && comp.join(',') === fArr.comp;
      const arr = nativeHD3 && s.mode !== 'raid' ? bg3LooseArrange(n,g,comp,actorArtScale,s.troopPromotion,fArr) : s.mode !== 'raid' && n > 12 ? crowdArrange(n,g,actorArtScale,s.troopPromotion) : formArrange(comp,g,same?fArr:null);
      if (!fArr || arr.key !== fArr.key) {
        const first=!fComp||!units.length, dir=n>fN?1:n<fN?-1:0;
        if(arr.crowd||fArr?.crowd) remapCrowd(arr,g,first,dir);
        else remap(arr,g,first,dir);
      }
      fArr = arr; fComp = comp; fN = n; fGeo = g;
    }
    const g = fGeo, arr = fArr;
    if (pendingLoss > 0) {
      // 그림이 줄지 않은 손실(어림 구성·합친 병사 안에서 줄었을 때)도 몇 군데 연기로 보여 준다
      if (units.length) for (let i = 0, m = Math.min(3, pendingLoss); i < m; i++) { const u = units[(Math.random() * units.length) | 0]; lossFx(qx + u.x, q.z + u.z, u.t); }
      pendingLoss = 0;
    }
    formPositions(arr, g, fPos);
    clearHeroSlot = heroClearSlot(fPos, n, s.hero);
    const k = 1 - Math.exp(-dt * 15);
    for (const u of units) {
      const p = fPos[u.slot];
      if (!p) continue;
      const target = arr.loose ? bg3LooseTarget(p,g,u.id,fTarget) : p;
      u.x += (target.x - u.x) * k;
      u.z += (target.z - u.z) * k;
      u.scale = (u.scale ?? p.scale) + (p.scale - (u.scale ?? p.scale)) * k;
    }
    // 합쳐지는 것: 새 그림 자리로 빨려 들어가고, 다 가면 사라진다 / 나뉘는 것: 잠깐 부풀었다 펑
    for (let i = fading.length - 1; i >= 0; i--) {
      const gh = fading[i];
      const u = (time - gh.t0) / gh.dur;
      if (u >= 1) {
        // 나뉨은 잃은 것(연기 + 철모 조각 — 금빛 없이). 배율만 바뀌어 나뉜 것은 연기만
        if (gh.kind === 'split') { if (gh.loss) lossFx(qx + gh.x, q.z + gh.z, gh.t); else fx('puff', qx + gh.x, 0.5 + 0.15 * gh.t, q.z + gh.z, 0.28, { step: gh.t >= 2 ? 0 : 1, vz: sq.vz }); }
        fading.splice(i, 1);
        continue;
      }
      if (gh.kind === 'merge' && gh.to) {
        const e = u * u;
        gh.x = gh.x0 + (gh.to.x - gh.x0) * e;
        gh.z = gh.z0 + (gh.to.z - gh.z0) * e;
      }
    }
    return R;
  }
  /* One-to-one crowd promotions, no ten-to-one visual disappearance at capacity.
     Existing members keep their IDs and position; changed ranks get the same pop FX. */
  function remapCrowd(arr,g,first,dir){
    const pos=formPositions(arr,g,[]);
    if(first){
      units.length=0;fading.length=0;
      for(let i=0;i<pos.length;i++){const p=pos[i],u=newUnit(p.t,i,p.x,p.z,-9);u.scale=p.scale;if(arr.loose){const t=bg3LooseTarget(p,g,u.id,fTarget);u.x=t.x;u.z=t.z;}units.push(u);}
      rankUnits(pos);return;
    }
    const used=new Set(), claimed=new Set(), next=[];
    function match(sameTier){
      for(let i=0;i<pos.length;i++){
        if(claimed.has(i))continue;
        const p=pos[i];let best=null,bd=Infinity;
        for(const u of units){
          if(used.has(u)||(sameTier&&u.t!==p.t))continue;
          const d=(u.x-p.x)**2+(u.z-p.z)**2;
          if(d<bd){bd=d;best=u;}
        }
        if(!best)continue;
        used.add(best);claimed.add(i);best.slot=i;
        if(best.t!==p.t){
          const up=p.t>best.t;best.t=p.t;
          best.pop=up&&!reduce?Math.max(.0001,time):-9;best.fx=0;best.hop=-9;
        }
        next.push(best);
      }
    }
    match(true);match(false);
    for(let i=0;i<pos.length;i++)if(!claimed.has(i)){
      const p=pos[i],u=newUnit(p.t,i,p.x,p.z,reduce?-9:time);u.scale=p.scale;if(arr.loose){const t=bg3LooseTarget(p,g,u.id,fTarget);u.x=t.x;u.z=t.z;}next.push(u);
    }
    let removed=0;
    for(const u of units)if(!used.has(u)&&dir<0&&removed++<6)lossFx(sq.x+u.x,sq.z+u.z,u.t);
    if(removed)pendingLoss=0;
    units.length=0;for(const u of next)units.push(u);
    rankUnits(pos);
  }
  /* 새 배치로 짝짓기 — first면(레벨 시작·이어하기) 움직임 없이 바로. dir = 병력이 움직인 쪽(+ 얻음, − 잃음, 0 배율만) */
  function remap(arr, g, first, dir) {
    const pos = formPositions(arr, g, []);
    if (first) {
      units.length = 0; fading.length = 0;
      for (let i = 0; i < pos.length; i++) units.push(newUnit(pos[i].t, i, pos[i].x, pos[i].z, -9));
      rankUnits(pos);
      return;
    }
    const NT = TIER.length;
    const oldBy = [], slotBy = [];
    for (let t = 0; t < NT; t++) { oldBy.push([]); slotBy.push([]); }
    for (const u of units) oldBy[u.t].push(u);
    for (let i = 0; i < pos.length; i++) slotBy[pos[i].t].push(i);
    const next = [];
    const U = [], V = [];
    for (let t = 0; t < NT; t++) {
      // 같은 단계끼리 가까운 것부터 짝(남는 것은 합치기·나누기·더하기·빼기)
      const O = oldBy[t], S = slotBy[t];
      const pairs = [];
      for (let a = 0; a < O.length; a++) for (let b = 0; b < S.length; b++) {
        const p = pos[S[b]];
        pairs.push([(O[a].x - p.x) ** 2 + (O[a].z - p.z) ** 2, a, b]);
      }
      pairs.sort((p1, p2) => p1[0] - p2[0]);
      const usedO = new Uint8Array(O.length), usedS = new Uint8Array(S.length);
      let left = Math.min(O.length, S.length);
      for (const [, a, b] of pairs) {
        if (!left) break;
        if (usedO[a] || usedS[b]) continue;
        usedO[a] = 1; usedS[b] = 1; left--;
        O[a].slot = S[b];
        next.push(O[a]);
      }
      U.push(O.filter((_, a) => !usedO[a]));
      V.push(S.filter((_, b) => !usedS[b]));
    }
    const calm = reduce;
    const near = (list, x, z, k) => {
      list.sort((a, b) => ((a.x ?? pos[a].x) - x) ** 2 + ((a.z ?? pos[a].z) - z) ** 2 - (((b.x ?? pos[b].x) - x) ** 2 + ((b.z ?? pos[b].z) - z) ** 2));
      return list.splice(0, k);
    };
    let removed = 0;
    const srcs = [];   // 이번에 나뉜 큰 그림 자리(줄줄이 나뉠 때 더 작은 것도 거기서 튀어나온다)
    const made = [];   // 이번에 합쳐 생긴 그림(얻을 때 남는 작은 것도 거기로 빨려 든다)
    for (let t = NT - 1; t >= 1; t--) {
      // 합치기: 아래 단계 남는 것(최대 열) → 이 단계 새 자리
      while (V[t].length && U[t - 1].length) {
        const si = V[t].shift(), p = pos[si];
        const nu = newUnit(t, si, p.x, p.z, -9);
        nu.pop = calm ? -9 : time + MERGE_T;
        next.push(nu);
        made.push(nu);
        for (const o of near(U[t - 1], p.x, p.z, 10)) {
          if (calm) continue;
          fading.push({ kind: 'merge', t: o.t, id: o.id, x: o.x, z: o.z, x0: o.x, z0: o.z, to: nu, t0: time, dur: MERGE_T * (0.75 + 0.25 * Math.random()) });
        }
      }
      // 나누기: 이 단계 남는 것 → 아래 단계 새 자리(최대 열)가 그 자리에서 튀어나온다
      while (U[t].length && V[t - 1].length) {
        const o = U[t].shift();
        const kids = near(V[t - 1], o.x, o.z, 10);
        for (const si of kids) {
          const nu = newUnit(t - 1, si, o.x, o.z, -9);
          nu.hop = calm ? -9 : time + SPLIT_T * Math.random() * 0.6;
          next.push(nu);
        }
        srcs.push(o);
        if (calm) continue;
        fading.push({ kind: 'split', t: o.t, id: o.id, x: o.x, z: o.z, t0: time, dur: SPLIT_T, loss: dir < 0 });
      }
    }
    // 그냥 빠진 것: 연기 + 철모(한 번에 몇 개만) — 얻을 때는 죽지 않는다: 가장 가까운 더 큰 그림(이번에 합쳐 생긴 것 먼저)으로 빨려 든다
    // 그냥 늘어난 것: 위에서 떨어져 내린다(큰 그림이 줄줄이 나뉜 것이면 그 자리에서 튀어나온다)
    for (let t = 0; t < NT; t++) {
      for (const o of U[t]) {
        if (dir > 0) {
          let to = null, bd = Infinity;
          for (const list of [made, next]) {
            for (const u of list) { const d = (u.x - o.x) ** 2 + (u.z - o.z) ** 2; if (u.t > o.t && d < bd) { bd = d; to = u; } }
            if (to) break;
          }
          if (to) {
            if (!calm) fading.push({ kind: 'merge', t: o.t, id: o.id, x: o.x, z: o.z, x0: o.x, z0: o.z, to, t0: time, dur: MERGE_T * (0.75 + 0.25 * Math.random()) });
            continue;
          }
        }
        if (removed++ < 6) lossFx(sq.x + o.x, sq.z + o.z, o.t);
      }
      for (const si of V[t]) {
        const p = pos[si];
        let src = null, bd = Infinity;
        for (const o of srcs) { const d = (o.x - p.x) ** 2 + (o.z - p.z) ** 2; if (o.t > t + 1 && d < bd) { bd = d; src = o; } }
        if (src) {
          const nu = newUnit(t, si, src.x, src.z, -9);
          nu.hop = calm ? -9 : time + SPLIT_T * (0.3 + Math.random() * 0.6);
          next.push(nu);
        } else next.push(newUnit(t, si, p.x, p.z, calm ? -9 : time));
      }
    }
    if (removed) pendingLoss = 0;
    units.length = 0;
    for (const u of next) units.push(u);
    rankUnits(pos);
  }
  /* 쏘는 차례(ph — 모든 줄이 쏜다)와 다치는 차례(hr): 자리 번호를 섞은 순서로 0, 1, 2… —
     주기마다 고르게 번갈아 쏘고(한 프레임에 몰리지 않게), 맞을 때마다 몇 장씩 돌아가며 붉어진다 */
  function rankUnits(pos) {
    const ord = units.slice().sort((a, b) => hashInt(a.slot * 7 + 3) - hashInt(b.slot * 7 + 3));
    let k = 0;
    for (let i = 0; i < ord.length; i++) {
      const u = ord[i];
      u.hr = i;
      u.fire = true;   // 뒷줄까지 모두 쏜다
      u.ph = k++;
    }
  }
  function newUnit(t, slot, x, z, born) {
    return { id: ++unitId, t, slot, x, z, born, pop: -9, hop: -9, fx: 0, ph: 0, hr: 0, fire: false };
  }
  /* 사라짐: 연기(분대와 같이 움직인다) + 철모 조각(큰 단계는 몇 개 더) */
  const fallen=[], helms=[];
  // 과장되게 튄다: 병사는 높이 날아가 땅에 닿는 순간 먼지로 터지고, 철모는 두 번 튕긴다. 흐려지거나 깜빡이지 않는다.
  function dropSoldier(x,z,t){
    const id=t===0?'infantry':'machine-gunner', name=pixelReady(pixelGrid?.army[id]);
    if(!name)return false;
    const side=Math.random()<.5?-1:1, seed=(Math.random()*997)|0;
    if(fallen.length>=12)fallen.shift();
    fallen.push({name,x,z,y:.3,vx:side*(1.4+Math.random()*2.4),vy:6.2+Math.random()*2.4,vz:sq.vz*.7-.8-Math.random()*1.4,side,seed,t:0,land:-1,x0:x,z0:z});
    for(let i=0,n=t===0?2:3;i<n;i++){
      if(helms.length>=30)helms.shift();
      helms.push({name:i===1&&t>0?pixelReady(pixelGrid?.army.infantry)??name:name,x:x+(Math.random()-.5)*.5,z,y:1.2,vx:(Math.random()-.5)*6.5,vy:5+Math.random()*4,vz:sq.vz*.7+(Math.random()-.5)*2.5,t:0,hit:0,dir:Math.random()<.5?-1:1});
    }
    if(!lowFx())for(let i=0;i<5;i++)part(x,.9,z,(Math.random()-.5)*7,3+Math.random()*4,sq.vz*.6,.5,i&1?'#FFF1C2':'#D9A05A',i%2?2:1,13);
    return true;
  }
  function drawFallen(dt){
    for(let i=fallen.length-1;i>=0;i--){
      const f=fallen[i];f.t+=dt;
      if(f.land>=0){ // 착지: 병사는 바로 사라지고 먼지만 터진다
        const u=(f.t-f.land)/.34;
        if(u>=1){fallen.splice(i,1);continue;}
        if(vfxApi&&project(view,f.x,0,f.z)&&!(bg3Fx&&commonFx.paint(ctx,'dustHit',P.x,bodyDrawY(P.y)-1,f.t-f.land,P.s,{seed:f.seed})))vfxApi.draw(ctx,'dustHit',Math.round(P.x),Math.round(bodyDrawY(P.y))-1,u,{scale:.8,seed:f.seed});
        continue;
      }
      f.x+=f.vx*dt;f.z+=f.vz*dt;f.vy-=17*dt;f.y+=f.vy*dt;
      if(f.y<=0){f.y=0;f.land=f.t;continue;}
      if(vfxApi&&f.t<.14&&project(view,f.x0,.9,f.z0+sq.vz*f.t)&&!(bg3Fx&&commonFx.paint(ctx,'heavyHit',P.x,P.y,f.t,P.s,{seed:f.seed})))vfxApi.draw(ctx,'hit',Math.round(P.x),Math.round(P.y),f.t/.14,{scale:.95,seed:f.seed});
      if(!project(view,f.x,0,f.z))continue;
      const gx=Math.round(P.x),gy=Math.round(bodyDrawY(P.y)),a=reduce?0:Math.floor(f.t/.045)*(Math.PI/6)*f.side;
      ctx.save();ctx.translate(gx,gy-Math.round(f.y*P.s)-8);ctx.rotate(a);
      atlas.draw(ctx,f.name,2,0,8,0,'');ctx.restore();
    }
    for(let i=helms.length-1;i>=0;i--){
      const f=helms[i];f.t+=dt;f.x+=f.vx*dt;f.z+=f.vz*dt;f.vy-=17*dt;f.y+=f.vy*dt;
      if(f.y<=0){f.y=0;if(++f.hit>2){helms.splice(i,1);continue;}f.vy=Math.abs(f.vy)*.45;f.vx*=.7;}
      if(!project(view,f.x,f.y,f.z))continue;
      const r=atlas.get(f.name,0,0,''),h=r.hd??{img:r.img,sx:r.sx,sy:r.sy,ax:r.ax,ay:r.ay,s:1},k=h.s/3; // 철모: 같은 병사 원본의 머리 부분
      ctx.save();ctx.translate(Math.round(P.x),Math.round(P.y)-2);ctx.rotate(reduce?0:Math.floor(f.t/.06)*(Math.PI/4)*f.dir);
      ctx.drawImage(h.img,h.sx+h.ax-14*k,h.sy+h.ay-53*k,24*k,15*k,-4,-2.5,8,5);ctx.restore();
    }
  }
  function lossFx(x, z, t) {
    if(dropSoldier(x,z,t))return;   // 새 도트를 아직 못 받았을 때만 아래 연기
    fx('puff', x, 0.4 + 0.15 * t, z, 0.3, { step: t >= 2 ? 0 : 1, vz: sq.vz });
  }
  /* 합치기의 펑: 연기 + 금빛 반짝이(분대와 같이 움직인다) */
  function popFx(x, z, t) {
    fx('puff', x, 0.5 + 0.15 * t, z, 0.28, { step: t >= 2 ? 0 : 1, vz: sq.vz });
    if (lowFx()) return;
    for (let i = 0; i < 4 + 2 * t; i++) {
      const a = Math.random() * 6.283;
      part(x + Math.cos(a) * 0.2, 0.7 + 0.2 * t, z, Math.cos(a) * 2.2, 2.5 + Math.random() * 2, sq.vz + Math.sin(a) * 1.2, 0.45, FX_COL.gold[i % 3], 1, 7);
    }
  }
  /* 그림 단위 하나(u: 살아 있는 것 또는 사라지는 중인 것 — gh가 참) */
  /* 그리기 전에 이번 프레임의 총구 자리를 모두 잰다: 본대 앞줄 → 특수병 → 대장. 탄을 부대보다 먼저 그리는 구간도,
     나중에 그리는 구간도 같은 프레임의 자리를 쓴다(끌어 움직여도 한 프레임 늦은 자리에서 나가지 않는다) */
  function prepareMuzzles(s, qx, R) {
    bodyFrontMuzzles.length = 0; bg3Anchors.clear();
    const q = sq;
    let rear = -Infinity;
    if (q.n > 0) for (const u of units) {
      if (unitHidden(u)) continue;
      const o = memberPose(s, u, qx, false);
      if (!o) continue;
      if (o.foot > rear) rear = o.foot;
      noteMemberMuzzle(s, u);
    }
    if (q.n > 0) for (let i = 0; i < q.sp.length; i++) specialPose(s, q.sp[i], i, qx, R);
    if (s.hero && (q.n > 0 || s.phase === 'lost')) heroPose(s, s.hero, qx, R, rear);
  }
  /* 대장·특수병 탄의 그림 자리: 처음 보인 프레임에 총구와의 차이를 한 번만 잡고 5m 안에서 푼다.
     날아가는 탄이 지금 총구를 따라 끌려오지 않는다 — 부대를 좌우로 끌어도 쏜 자리에서 곧게 나간다. 판정·궤적은 그대로 */
  const launchOrigins = new Map();
  function launchPoint(b, owner, hx, hy, z) {
    let o = launchOrigins.get(b.id);
    if (!o) {
      const a = bg3Anchors.get(owner);
      launchOrigins.set(b.id, o = bodyTracerOrigin(a ? [a] : [], hx, hy, z, P.s, !!a && Math.abs(z - a.z) < 8));
    }
    o.frame = shotFrame;
    return bodyTracerPoint(o, hx, hy, z, P.s);
  }
  /* 병사 한 명의 이번 프레임 자세(자리·걸음 칸·반동). 그리기 전에 한 번 재고, 총구 자리와 그림이 같은 값을 쓴다. 그리지 않을 병사는 null */
  function memberPose(s, u, qx, gh) {
    if (u.poseAt === shotFrame) return u.pose;
    u.poseAt = shotFrame;
    u.pose = null;
    const q = sq;   // 카메라와 같은 시간축의 분대(R4)
    if (!gh && time < u.pop) return null;   // 합쳐지는 중: 모두 모이면 나타난다
    if (!gh && u.hop > 0 && time < u.hop) return null;
    const wx = qx + u.x, wz = q.z + u.z;
    if (!project(view, wx, 0, wz)) return null;
    const won = s.phase === 'won';
    // 정수 좌표로 먼저 반올림(실수 인자가 상자에 담기지 않게)
    const px = Math.round(P.x);
    const foot = Math.round(bodyDrawY(P.y));
    let y = foot;
    const ph = u.id * 0.37;
    if (!gh) {
      const age = time - u.born, pop = time - u.pop, hop = time - u.hop;
      if (u.born > 0 && age < 0.22) y -= Math.round((1 - age / 0.22) * 6);
      if (u.pop > 0 && pop < 0.3) y -= Math.round(Math.sin((pop / 0.3) * Math.PI) * 4);   // 합친 것이 톡: 한 번 뛴다
      if (u.hop > 0 && hop < 0.32) y -= Math.round(Math.sin((hop / 0.32) * Math.PI) * 5);   // 나뉜 것: 큰 그림 자리에서 튀어나와 제자리로
    } else if (u.kind === 'split') {
      // 나뉘기 직전: 살짝 들썩
      y -= ((time - u.t0) / u.dur) > 0.4 ? 1 : 0;
    }
    if (won) y -= Math.round(Math.abs(Math.sin(time * 9 + u.id * 0.7)) * 2);
    else if (!gh) {
      // 좋은 게이트를 지났다: 앞줄(먼 쪽)부터 뒷줄로 물결처럼 통
      const a = time - waveT - Math.max(0, waveFront - u.z) * 0.06;
      if (a > 0 && a < 0.24) y -= Math.round(Math.sin((a / 0.24) * Math.PI) * 3);
    }
    const T = TIER[u.t], sheet = T.sheet; // logical art/muzzle contract
    const bodyKey=bg3Fx?.bodyLook(u.t);
    const shotgun=bodyKey==='pellet';
    const nativeRank=pixelReady(pixelGrid?.army[['infantry','machine-gunner','tractor','tank'][u.t]]);   // 산탄총 보병도 같은 원본 도트(총구 불꽃만 산탄용으로 따로 얹는다) — 예전 작은 그림으로 바뀌지 않게
    const drawSheet=shotgun&&u.t===0&&atlas.has('bg3_shotgun_soldier')?'bg3_shotgun_soldier':sheet;
    const walker = u.t < 2; // 들썩임은 걷는 병사만. 차량은 바퀴·궤도만 돈다
    const advancing = q.vz > 0.5 && !won;
    const moving = advancing || arenaMarch;
    const loop = atlas.animation(drawSheet);
    const fr = loop ? advanceFireFrame(loop, runStride, u.id, moving && !gh) : moving ? FR.tier.walk[((runStride * T.fps + ph) | 0) & 3] : FR.tier.idle[((time * T.idleFps + u.id * 0.31) | 0) & 1];
    const hurt = !gh && time - hurtAt < 0.15 && (u.hr + hurtSeed) % hurtMod === 0;
    // 총구 불꽃은 60Hz 시계로(120Hz 화면에서 두 배로 번쩍이지 않게, T8)
    const fire = !loop && !gh && !won && q.n > 0 && s.t > 0 && u.fire && muzzleOn(f60, u.ph, firePeriod, quality === 'low');
    const scale = (u.scale ?? 1) * actorArtScale;
    const nf=moving?(walker?advanceFireFrame(BODY_WALK,runStride,u.id,true):((runStride*10+ph)|0)&7):0;
    let recoil=0, shotAge=Infinity;
    const act=nativeRank&&bg3Fx&&!gh&&!won&&s.phase!=='lost';
    if(act){
      const v=bg3Fx.bodyVolley();
      if(v!==u.vl){u.vl=v;if((u.hr+v)%(u.t===3?8:u.t===2?3:2)===0){u.shotAt=time+(u.id*7%4)*.014;u.shell=u.t===3;u.shotSeed=(u.hr*5+v)%6;}}
      shotAge=time-(u.shotAt??-9);
      recoil=shotAge<0?0:shotAge<.045?4/3:shotAge<.09?2/3:shotAge<.13?1/3:0;
    }
    const by = recoil + (walker && moving && !gh ? bobY(walkBobDots(nativeRank ? nf : loop ? fr : (((runStride * T.fps + ph) | 0) & 3) * 2)) : 0);
    return u.pose = {wx,wz,px,foot,y,ph,sheet,drawSheet,nativeRank,bodyKey,shotgun,advancing,moving,loop,fr,nf,hurt,fire,scale,act,shotAge,by,won};
  }
  /* 맨 앞줄 총구 자리(논리 px) */
  function noteMemberMuzzle(s, u) {
    const o = u.pose;
    if(!o||!productVfx||!nativeHD3||s.mode==='raid'||o.won||fPos[u.slot]?.r!==0)return;
    const {sheet,drawSheet,nativeRank,nf,fr,scale,by,fire}=o;
    const source=nativeRank?hdSrc.get(nativeRank):atlas.isHD(drawSheet)?hdSrc.get(drawSheet):null;
    const r=source?null:atlas.get(drawSheet,fr,0,o.hurt?'hurt':'');
    const m=vfxApi.spriteMuzzleOffset(sheet,nativeRank?nf:fr,r&&{ax:r.ax*scale,ay:r.ay*scale},source,SHEETS[sheet],nativeRank?1:scale);
    if(m)bodyFrontMuzzles.push({x:o.px+m.x,y:o.y+(fire&&!nativeRank?1:0)+m.y+by,t:u.t,u});
  }
  function drawMember(s, u, qx, gh) {
    const q = sq, o = memberPose(s, u, qx, gh);
    if (!o) return;
    const {wx,wz,px,foot,y,ph,sheet,drawSheet,nativeRank,bodyKey,shotgun,advancing,moving,loop,fr,nf,hurt,fire,scale,act,shotAge,by,won} = o;
    if (!gh) {
      const age = time - u.born;
      if (u.born > 0 && age >= 0.22 && age < 0.27) { part(wx, 0.05, wz, 0, 0.5, q.vz, 0.25, '#E6D2B0', 1, 0, 'dust'); u.born = -9; }
      if (u.pop > 0) {
        if (!u.fx) { u.fx = 1; popFx(wx, wz, u.t); }   // 합친 것이 톡: 펑
        if (time - u.pop >= 0.3) u.pop = -9;
      }
      if (u.hop > 0 && time - u.hop >= 0.32) u.hop = -9;
    }
    if (!gh && advancing && !reduce && !lowFx() && u.t === 0 && u.id % 7 === 0 && beats(3) > 0) part(wx, 0.03, wz - 0.18, 0, 0.25, 0, 0.24, '#CBB99E', 1, 0, 'dust');
    notePixel(nativeRank);
    const r = nativeRank ? atlas.draw(ctx,nativeRank,nf,px,y,0,hurt?'white':'',1,by)
      : atlas.draw(ctx, drawSheet, fr, px, y + (fire ? 1 : 0), 0, hurt ? 'hurt' : '', scale, by);
    if (!gh) {   // 차량 칸은 투명 여백이 넓다: 숫자판 자리는 실제 몸 폭으로 잰다
      if (nativeRank && u.t >= 2) { vehicleBox.ax = BODY_ART_W[u.t] / 2; vehicleBox.w = BODY_ART_W[u.t]; noteBadgeActor(px, vehicleBox, foot); }
      else noteBadgeActor(px, r, foot);
    }
    if (fire&&!nativeRank) {
      // 총구 끝 칸(프레임마다 — 걸음에 따라 솟는다, art.js muzzles) 위 외곽선 한 칸 위에 불꽃. ox·oy = 반동으로 1px 내린 그림의 왼쪽 위
      // HD 칸(r.mx·my)은 예전 논리 칸의 기준점 — 접지점에서 예전과 같은 자리
      const m = SHEETS[sheet].muzzles[fr], ox = px - (r.mx == null ? r.ax : r.mx * scale), oy = y + 1 - (r.my == null ? r.ay : r.my * scale);
      if(!bg3Fx) atlas.draw(ctx, 'flash', (f60 + u.id) & 1, ox + (m[0] + 1) * scale, oy + (m[1] - 1) * scale + by, 0, '', scale);
      else if(!shotgun)u.bg3Shot={at:time,x:(m[0]+1)*scale-(px-ox),y:(m[1]-1)*scale-(y-oy),key:bodyKey};
      // 탄피: 중장갑·전차 옆으로 한 점
      if (!bg3Fx && u.t >= 2 && quality !== 'low') part(wx + 0.3, 0.7, wz, 1.5 + Math.random(), 2 + Math.random(), q.vz - 1, 0.35, '#E8C36A', 1, 12);
    }
    // Shotgun uses its own muzzle effect even on HD3 gait loops. Ordinary rifle infantry
    // retains the approved embedded animation. The alternate rifle-flash-free shotgun
    // sheet is pre-baked once; shot age is observed from the authoritative body projectile.
    if(act){
      const k0=bodyKey??'rifle', m=hdSrc.get(nativeRank)?.aimMuzzles?.[nf];
      if(m&&shotAge>=0&&shotAge<(k0==='shell'?.30:.20)&&bg3Muzzles<18){
        const k=k0;bg3Muzzles++;
        vfxApi.gunMuzzle(ctx,k,px+m[0]/3,y+m[1]/3+by,shotAge,bg3Fx.bodyOptions(k,{scale:u.t>=2?.34:u.t===0?.62:.40,seed:u.shotSeed,casing:!lowFx()&&u.hr%3===0}));
      }
    }else if(nativeRank && !gh && !won && s.phase!=='lost' && u.fire && bg3Muzzles<16){
      const m=hdSrc.get(nativeRank)?.aimMuzzles?.[nf];
      const age=bg3Fx ? bg3Fx.bodyShotAge(time)-(u.ph%4)*.018 : Infinity;
      if(m&&age>=0&&age<.28){
        const k=bodyKey??'rifle';
        bg3Muzzles++;
        vfxApi.gunMuzzle(ctx,k,px+m[0]/3,y+m[1]/3+by,age,bg3Fx.bodyOptions(k,{scale:.28,seed:u.id,casing:!lowFx()}));
      }else if(m&&!bg3Fx&&(fire||loop&&muzzleOn(f60,u.ph,firePeriod,quality==='low'))){
        bg3Muzzles++;
        atlas.draw(ctx,'flash',(f60+u.id)&1,px+m[0]/3,y+m[1]/3+by);
      }
    }else if(!nativeRank && bg3Fx && shotgun && !gh && !won && s.phase!=='lost' && u.fire && bg3Muzzles<16){
      const age=bg3Fx.bodyShotAge(time)-(u.ph%4)*.018;
      const source=atlas.isHD(drawSheet)?hdSrc.get(drawSheet):null;
      const m=vfxApi.spriteMuzzleOffset(sheet,fr,r,source,SHEETS[sheet],scale);
      if(m&&age>=0&&age<.48){
        bg3Muzzles++;
        vfxApi.gunMuzzle(ctx,'pellet',px+m.x,y+(fire?1:0)+m.y+by,age,bg3Fx.bodyOptions('pellet',{scale:.36*scale,seed:u.id,casing:!lowFx()}));
      }
    }else if(!nativeRank && bg3Fx && !loop && !gh && !won && u.bg3Shot && time-u.bg3Shot.at<1.25 && bg3Muzzles<16){
      bg3Muzzles++;
      const k=u.bg3Shot.key??bodyKey??'rifle';
      vfxApi.gunMuzzle(ctx,k,px+u.bg3Shot.x,y+u.bg3Shot.y+by,time-u.bg3Shot.at,bg3Fx.bodyOptions(k,{scale:.28*scale,seed:u.id,casing:!lowFx()}));
    }
  }
  /* 특수병 한 명의 이번 프레임 자세와 총구 자리. 병사와 같이 그리기 전에 한 번 잰다 */
  function specialPose(s, m, i, qx, R) {
    const q = sq;   // 카메라와 같은 시간축의 분대(R4)
    const slot = specialSlot(s, q, i, R, qx);
    let x = slot.x, z = slot.z, y = 0;
    let seen = spSeen.get(m.id);
    if (!seen) {
      let from = null;
      for (let j = 0; j < pendingGet.length; j++) if (pendingGet[j].k === m.k) { from = pendingGet[j]; pendingGet.splice(j, 1); break; }
      seen = { born: time, fx: from ? from.x : x, fz: from ? from.z : z + 1, hop: !!from };
      spSeen.set(m.id, seen);
    }
    if (seen.poseAt === shotFrame) return seen.pose;
    seen.poseAt = shotFrame; seen.pose = null;
    const age = time - seen.born;
    if (seen.hop && age < 0.45) {
      const u = age / 0.45;
      x = seen.fx + (x - seen.fx) * u;
      z = seen.fz + (z - seen.fz) * u;
      y = 1.6 * 4 * u * (1 - u);
    }
    if (!project(view, x, y, z)) return null;
    const px = P.x;
    const won = s.phase === 'won';
    const moving = (q.vz > 0.5 && !won) || arenaMarch;
    const sheet = UNIT_ART[m.k] || 'soldier';
    let fr = moving ? FR.special.walk[((time * 10 + i * 0.5) | 0) & 3] : FR.special.idle[((time * 2 + i) | 0) & 1];
    let variant = '';
    const ownerShotAge=bg3Fx?.shotAge('sp:'+m.id,time)??Infinity;
    if (m.k === 'rocket') { const t = bg3Fx?ownerShotAge:time-rocketT; if (t < 0.36) fr = t < 0.12 ? FR.rocket.fire[0] : t < 0.24 ? FR.rocket.fire[1] : FR.special.walk[0]; }
    if (m.k === 'flame') { const t = bg3Fx?ownerShotAge:time-flameT; if (t < 0.3) fr = t < 0.1 ? FR.flame.throw[0] : t < 0.22 ? FR.flame.throw[1] : FR.special.walk[0]; }
    if (m.k === 'medic' && (bg3Fx?Math.min(ownerShotAge,time-healT):time-healT) < 0.25) variant = 'glow';
    if (time - breathT < 0.2) variant = 'white';   // 숨 돌리기: 특수병이 다 같이 반짝
    let py = P.y;
    if(nativeHD3&&s.mode!=='raid'&&s.supportHeroes?.length&&z<q.z&&cssPer>0&&(!seen.hop||age>=.45))
      py=Math.min(py,Math.min(BH,(depthHudTop??cssH)/cssPer)-51/cssPer);
    if (won) py -= Math.round(Math.abs(Math.sin(time * 9 + i)) * 2);
    const nativeSpecial=specialPixel(m.k);
    const action = ownerShotAge<.36 || (m.k==='rocket'&&time-rocketT<.36) || (m.k==='flame'&&time-flameT<.3);
    const nf=action ? (ownerShotAge<.12?4:0) : moving?((time*10+i)|0)&7:0;
    const sb = moving && !action ? bobY(walkBobDots(nativeSpecial ? nf : (((time * 10 + i * 0.5) | 0) & 3) * 2)) : 0;   // 쏘는·던지는 자세는 들썩이지 않는다
    if(vfxApi&&!won&&s.phase!=='lost'){
      const source=nativeSpecial?hdSrc.get(nativeSpecial):atlas.isHD(sheet)?hdSrc.get(sheet):null;
      const anchor=m.k==='medic'?{x:0,y:0}:vfxApi.spriteMuzzleOffset(sheet,nativeSpecial?nf:fr,atlas.get(sheet,fr,0,variant),source,SHEETS[sheet]);
      if(anchor)bg3Anchors.set('sp:'+m.id,{x:Math.round(px)+anchor.x,y:Math.round(py)+anchor.y+sb,z});
    }
    return seen.pose = {x,z,px,py,sheet,fr,nf,sb,variant,nativeSpecial,inRow:!seen.hop||age>=0.45};
  }
  function drawSpecial(s, m, i, qx, R) {
    const o = specialPose(s, m, i, qx, R);
    if (!o) return;
    const {px,py,sheet,fr,nf,sb,variant,nativeSpecial} = o;
    if (project(view, o.x, 0, o.z)) {
      ctx.fillStyle = 'rgba(43,29,46,.28)';
      ellipse(P.x, P.y, 5, 1.6);
    }
    notePixel(nativeSpecial);
    if(nativeSpecial&&variant==='glow') glow(px,py-7,8,6,'#95FFD0',.35);
    const r=nativeSpecial ? atlas.draw(ctx,nativeSpecial,nf,px,py,0,variant==='white'?'white':'',1,sb)
      : atlas.draw(ctx, sheet, fr, px, py, 0, variant, 1, sb);
    // A just-rescued specialist is animated in from its cage, not part of the row yet.
    if (o.inRow) noteBadgeActor(Math.round(px),r);
    if(s.supportHeroes?.length&&o.inRow)escortRearY=Math.max(escortRearY,py);
    const point=bg3Anchors.get('sp:'+m.id);
    if(bg3Fx&&point&&m.k!=='flame')bg3Fx.muzzle(ctx,'sp:'+m.id,point.x,point.y,time,.32,{casing:!lowFx()});
    // 레벨(SIM 9): Lv2·Lv3은 머리 위 별
    const lv = m.lv || 1;
    if (lv > 1) lvStars(px, Math.round(py) - r.ay - 3 + sb, lv, time - (spUpAt.get(m.id) ?? -9) < 0.8);
    // 저격수 조준 반짝임(쿨이 거의 다 찼을 때)
    if (m.k === 'sniper' && typeof m.cd === 'number' && m.cd < 0.18 && m.cd > 0 && (f60 & 2)) atlas.draw(ctx, 'glint', 0, px + 6, py - 14, 0, '', 1, sb);
  }
  /* 지원 동료가 발동하면 얼굴도 HUD 아래 왼쪽에 짧게 표시.
     동시 발동은 서로 다른 칸, 같은 동료의 연속 발동은 기존 칸을 갱신한다.
     이미 구운 인간 초상만 사용하여 lateBakes와 추가 이미지 로딩을 피한다. */
  function drawSupportFaces() {
    const D = 0.85, size = 14, gap = 3;
    let i = 0;
    for (const [id, at] of supportAt) {
      const age = time - at;
      if (age >= D) { supportAt.delete(id); continue; }
      const art = HERO_ART[id];
      if (!art || !atlas.has(art.portrait) || age < 0 || i >= 3) continue;
      const r = faceRecord(id, art, 0);
      const y = (supportFaceTop == null ? band().y0 + band().hh + 3 : Math.round(supportFaceTop / cssPer)) + i++ * (size + gap + 4);
      const x = 4;
      ctx.globalAlpha = Math.min(1, (D - age) / 0.16);
      ctx.fillStyle = OUT;
      ctx.fillRect(x, y, size + 4, size + 4);
      ctx.fillStyle = art.color;
      ctx.fillRect(x + 1, y + 1, size + 2, size + 2);
      ctx.fillStyle = '#2B1D2E';
      ctx.fillRect(x + 2, y + 2, size, size);
      const scale = Math.min(size / r.w, size / r.h);
      const w = Math.max(1, Math.round(r.w * scale)), h = Math.max(1, Math.round(r.h * scale));
      ctx.drawImage(r.img, r.sx, r.sy, r.w, r.h,
        x + 2 + Math.floor((size - w) / 2), y + 2 + Math.floor((size - h) / 2), w, h);
      ctx.globalAlpha = 1;
    }
  }
  /* 대장 덧그리기: 액티브 스킬 동안만 제자리·제크기로 탄 위에 다시 그리고 고유색 테두리를 두른다(평소에는 원래 겹침 순서) */
  let heroOver = null, heroCv = null, heroSil = null;
  function drawHeroOver() {
    const o = heroOver; if (!o) return;
    const k = ctx.getTransform().a || 1, W = 96, H = 112, fx = 48, fy = 96;
    if (!heroCv || heroCv.width !== Math.ceil(W * k)) { heroCv = mkCanvas(Math.ceil(W * k), Math.ceil(H * k)); heroSil = mkCanvas(heroCv.width, heroCv.height); }
    const g = heroCv.getContext('2d'), m = heroSil.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, heroCv.width, heroCv.height);
    g.setTransform(k, 0, 0, k, 0, 0); g.imageSmoothingEnabled = false;
    atlas.draw(g, o.back, o.fr, fx, fy, 0, '', 1, o.hb);
    const tint = (c) => { m.globalCompositeOperation = 'source-over'; m.clearRect(0, 0, heroSil.width, heroSil.height); m.drawImage(heroCv, 0, 0); m.globalCompositeOperation = 'source-in'; m.fillStyle = c; m.fillRect(0, 0, heroSil.width, heroSil.height); };
    const x = Math.round(o.x) - fx, y = Math.round(o.y) - fy;
    tint(OUT);
    for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, -1], [-1, 1], [1, 1]]) ctx.drawImage(heroSil, x + dx, y + dy, W, H);
    tint(o.color);
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ctx.drawImage(heroSil, x + dx, y + dy, W, H);
    ctx.drawImage(heroCv, x, y, W, H);
  }
  // 특수병 연출(그리기만): 판정은 읽기만 한다. 저격 표시는 실제 명중(shotHit)에만, 회복 누계가 늘면 치료. VFX를 끄면(bg3Fx 없음) 모두 끈다
  const spMarks = []; let spHealed = null, spHealAt = -9, spEmber = 0;
  function specialFx(s, qx, R) {
    if (!bg3Fx) { spMarks.length = 0; spHealed = null; return; }
    for (let i = spMarks.length - 1; i >= 0; i--) {
      const m = spMarks[i], u = (time - m.at) / 0.25;
      if (u >= 1 || !project(view, m.x, 1.8, m.z)) { spMarks.splice(i, 1); continue; }
      const x = Math.round(P.x), y = Math.round(P.y), r = Math.round(P.s * (0.9 + u * 0.8)), g = Math.max(2, r >> 2);
      for (const [c, w] of [[OUT, 3], ['#BFF2FF', 1]]) {
        const o = w >> 1; ctx.fillStyle = c;
        ctx.fillRect(x - r, y - o, r - g, w); ctx.fillRect(x + g, y - o, r - g, w);
        ctx.fillRect(x - o, y - r, w, r - g); ctx.fillRect(x - o, y + g, w, r - g);
      }
    }
    // 화염병: 타는 원 위로 불꽃이 올라온다(지대 크기 = 판정 크기 그대로)
    const embers = beats(36);
    for (const a of s.battleFlameZones ?? []) {
      if (s.t < a.from || s.t > a.until) continue;
      // 불꽃 혀는 기본 바닥 표시에서도 그린다. 여기서는 추가 잔불만 만든다.
      for (let i = 0; i < embers; i++) {
        const t = spEmber++ * 2.39996, r = a.radius * Math.sqrt((spEmber * 0.618034) % 1);
        part(a.x + Math.cos(t) * r, 0.2, a.z + Math.sin(t) * r, 0, 1.6 + (spEmber % 3) * 0.5, 0, 0.45, ['#FFF4B0', '#FFB347', '#FF7A3C'][spEmber % 3], 2 + (spEmber % 2), -1);
      }
    }
    // 의무병: 되살아나는 동안 의무병 자리에서 분대로 초록 십자가 날아든다
    const healed = s.stats?.healed ?? 0, mi = (sq.sp ?? []).findIndex((m) => m.k === 'medic');
    if (spHealed != null && healed > spHealed && mi >= 0 && time - spHealAt >= 0.45) {
      spHealAt = healT = time;
      const from = specialSlot(s, sq, mi, R, qx);
      for (let i = 0; i < 5; i++) part(from.x, 1.4, from.z, (qx - from.x) * 1.6 + (Math.random() - 0.5) * R * 2, 2 + Math.random() * 2, (sq.z - from.z) * 1.6 + (Math.random() - 0.5) * R, 0.7, '#7CE07A', 1, 3, 'plus');
      ring(sq.x, sq.z, R * 0.5, R * 1.4, 0.4, '#7CE07A', { thick: 2 });
    }
    spHealed = healed;
  }
  /* 대장의 이번 프레임 자세와 총구 자리. rear = 이번 프레임에 그릴 병사들의 맨 뒤 발끝(뒤에 서는 대장의 자리 기준) */
  const heroBox = { at: -1, pose: null };
  function heroPose(s, h, qx, R, rear) {
    if (heroBox.at === shotFrame) return heroBox.pose;
    heroBox.at = shotFrame; heroBox.pose = null;
    const q = sq;   // 카메라와 같은 시간축의 분대(R4)
    const art = HERO_ART[h.id];
    if (!art) return null;
    const z = heroDrawZ(s, q, R, h);
    if (!project(view, heroDrawX(s, qx, R, h), 0, z)) return null;
    const px = P.x, scale = P.s;
    const lost = s.phase === 'lost';
    const won = s.phase === 'won';
    let fr;
    const HF = FR.hero;
    const aim = nativeHD3 && atlas.isHD(art.back) ? hdSrc.get(art.back) : null;
    const walking = (q.vz > 0.5 || arenaMarch) && !lost && !won && !(h.act > 0 || time - castT < 0.22);
    let hb = 0;   // 걷기 들썩임(병사와 같은 8칸 표)
    if (lost) fr = HF.ko[0];
    else if (h.act > 0 || time - castT < 0.22) fr = HF.cast[((time * 6) | 0) & 1];
    else if (walking) {
      const walkFPS = aim?.walkFPS;
      fr = walkFPS ? HF.walk[((time * walkFPS) | 0) & 7] : HF.walk[(((time * 9) | 0) & 3) + 4 * (((time * 4 + 0.5) | 0) & 1)];
      const punch = h.id === 'fox' && bg3Fx ? heroVfx.strike(time) : 0;   // 걷기 8장 중 주먹을 뻗은 장면을 때리는 순간에 맞춘다
      if (punch && walkFPS) fr = HF.walk[punch < 0 ? 5 : 1];
      hb = bobY(walkBobDots(walkFPS ? ((time * walkFPS) | 0) & 7 : (((time * 9) | 0) & 3) * 2));
    }
    else {
      fr = HF.idle[((time * 2) | 0) & 1];
      // 가끔 뒤돌아보며 눈을 깜빡인다
      if (time > lookNext + 1.1) lookNext = time + 3 + Math.random() * 3;
      // 뒤돌아보고(1.1초) 그 사이 눈을 0.25초(8fps 두 칸) 감는다
      if (time > lookNext && time < lookNext + 1.1) { const lt = time - lookNext; fr = lt > 0.45 && lt < 0.7 ? HF.blink[0] : HF.look[0]; }
    }
    let py = P.y;
    if (nativeHD3 && s.mode !== 'raid' && h.offsetZ < 0 && !lost && cssPer > 0) {
      const floor = Math.min(BH,(depthHudTop ?? cssH)/cssPer);
      py = bg3RearHeroFootY(py,rear,floor-(s.supportHeroes?.length?44/cssPer:0),cssPer);
    }
    const ground = py;
    if (won) py -= Math.round(Math.abs(Math.sin(time * 7)) * 3);
    const muzzle = walking ? aim?.aimMuzzles?.[fr] : null;
    const age=s.tick-bg3HeroFire.shotTick;
    const proceduralNabi = productVfx && nativeHD3 && bg3Fx && !atlas.isHD(art.back) && art.back==='hero_nabi' && walking;
    const flash=!!((muzzle||proceduralNabi) && bg3HeroFire.id===h.id && age>=0 && age<4 && !reduce);
    if(vfxApi&&!lost&&!won){
      const muzzleSource=productVfx&&atlas.isHD(art.back)?hdSrc.get(art.back):aim;
      const anchor=vfxApi.spriteMuzzleOffset(art.back,fr,atlas.get(art.back,fr),muzzleSource,SHEETS[art.back]);
      if(anchor)bg3Anchors.set('hero',{x:Math.round(px)+anchor.x,y:Math.round(py+(flash&&age<2?1:0))+anchor.y+hb,z});
    }
    return heroBox.pose = {art,z,px,py,ground,scale,fr,hb,aim,muzzle,age,flash,lost,won};
  }
  function drawHero(s, h, qx, R) {
    const o = heroPose(s, h, qx, R, badgeBody.rear);
    if (!o) return;
    const {art,z,px,py,fr,hb,aim,muzzle,age,flash,lost,won} = o, q = sq;
    ctx.fillStyle = 'rgba(43,29,46,.28)';
    ellipse(px, o.ground, 0.6 * o.scale, 0.22 * o.scale);
    if(opt.bg3Pilot && aim?.aimMuzzles)bg3HeroFire.visible=flash;
    const r = atlas.draw(ctx, art.back, fr, px, py+(flash&&age<2?1:0), 0, '', 1, hb);
    if (!lost) noteBadgeActor(Math.round(px),r);
    if(s.supportHeroes?.length&&!lost)escortRearY=Math.max(escortRearY,o.ground);
    if (bg3Fx && !lost && (h.act > 0 || time - castT < 0.6)) heroOver = { back: art.back, fr, x: px, y: py + (flash && age < 2 ? 1 : 0), hb, color: art.color || '#FFFFFF' };
    if(flash&&!bg3Fx&&muzzle) atlas.draw(ctx, 'flash', age < 2 ? 0 : 1, px + muzzle[0]/3, py + muzzle[1]/3 + hb);
    const point=bg3Anchors.get('hero');
    if(bg3Fx&&point&&!lost&&!won)bg3Fx.muzzle(ctx,'hero',point.x,point.y,time,.34,{casing:!lowFx()});
    const topY = Math.round(py) - r.ay;
    if (lost) {
      // 기절: 머리 위 어지러운 별
      for (let i = 0; i < 3; i++) {
        const a = time * 5 + (i * 2 * Math.PI) / 3;
        atlas.draw(ctx, 'star', FR.star.f[0], px + Math.cos(a) * 8, topY + 2 + Math.sin(a) * 2);
      }
    } else if (time - readyT < 0.5 && (f60 & 4)) atlas.draw(ctx, 'glint', 1, px + 7, topY + 2);
    // 스킬 중 효과(시간 기준 빈도: 고리 초당 60/26번, 하트 초당 6번)
    if (h.act > 0 && !lost) {
      if (h.id === 'mungchi' && !bg3Fx && beats(60 / 26) > 0) ring(qx, z, 0.4, R + 2.5, 0.5, '#FFD84A', { follow: true, thick: 2 });
      if (h.id === 'bori' && !bg3Fx) for (let k = beats(6); k > 0; k--) part(qx + (Math.random() - 0.5) * 2 * R, 1 + Math.random(), q.z + (Math.random() - 0.5) * R, 0, 1.6, 0, 0.9, '#FF6FA0', 1, 0, 'heart');
    }
  }

  // Passive support companions reuse the approved hero art, but not the
  // leader animation, aim/muzzle cache, firing, casting or hitbox path.
  function drawSupportEscort(s,qx,R) {
    const supports=s.supportHeroes??[];
    if(!supports.length||sq.n<=0||s.phase==='lost'||s.phase==='aborted'||!project(view,qx,0,sq.z))return;
    const cx=P.x, baseY=P.y;
    const actors=supports.filter(h=>HERO_ART[h.id]).slice(0,3);
    const floor=Math.min(BH,(depthHudTop??cssH)/cssPer);
    const rear=Math.max(Number.isFinite(badgeBody.rear)?badgeBody.rear:baseY,escortRearY);
    const foot=rear+44/cssPer;
    const skill=skillAvoidCss?{
      left:(skillAvoidCss.escortLeft??skillAvoidCss.left)/cssPer,
      right:(skillAvoidCss.escortRight??skillAvoidCss.right)/cssPer,
      top:(skillAvoidCss.escortTop??skillAvoidCss.top)/cssPer,
      bottom:(skillAvoidCss.escortBottom??skillAvoidCss.bottom)/cssPer,
    }:null;
    // Reserve the complete sprite rectangle across every frame used here.
    // A centre-only 22px estimate clips wide weapon silhouettes at 320px.
    let cell=22,spriteTop=24,spriteBottom=2;
    for(const h of actors)for(const frame of [...FR.hero.walk.slice(0,4),FR.hero.idle[0]]){
      const r=atlas.get(HERO_ART[h.id].back,frame),hd=r.hd;
      for(const [w,h,ax,ay] of [[r.w,r.h,r.ax,r.ay],...(hd?[[hd.w/hd.s,hd.h/hd.s,hd.ax/hd.s,hd.ay/hd.s]]:[])]){
        cell=Math.max(cell,2*Math.max(ax,w-ax)+2);
        spriteTop=Math.max(spriteTop,ay+2);
        spriteBottom=Math.max(spriteBottom,h-ay+2);
      }
    }
    const slots=supportEscortSlots(actors.length,cx,foot,BW,floor,cssPer,skill,cell,spriteTop,spriteBottom);
    const moving=squadMarch(s.phase,sq.n);
    for(let i=0;i<slots.length;i++){
      const h=actors[i], art=HERO_ART[h.id], {x,y,factor}=slots[i];
      const frame=moving?FR.hero.walk[((time*10+i*2)|0)&3]:FR.hero.idle[0];
      const hb=moving?bobY(walkBobDots((frame&3)*2)):0;
      ctx.fillStyle='rgba(43,29,46,.28)';ellipse(x,y,5*factor,1.5*factor);
      const r=atlas.draw(ctx,art.back,frame,x,y,0,'',factor,hb);
      if(atlas.isHD(art.back))notePixel(art.back);
      escortDrawn.push({id:h.id,sheet:art.back,x,y,factor,width:cell*factor,top:spriteTop*factor,bottom:spriteBottom*factor});
      // Include the escort width/feet only after positioning, so the count
      // badge avoids it but the next frame's body depth is still body-only.
      noteBadgeActor(x,r,y);
    }
  }

  /* ---------- 분대 숫자 말풍선(높이 고정, 좌우 유지, 게이트 근처 흐리게) ---------- */
  let countText = '', countTextN = -1;
  let skillAvoidCss=null;
  function setSkillAvoidRect(rect){skillAvoidCss=rect;dirty=true;}
  const fOpt = { size: 'big', scale: 1, fill: '#FFFFFF', out: OUT };   // 글자 옵션(재사용)
  function drawCount(s, dt, qx) {
    const q = sq;   // 카메라와 같은 시간축의 분대(R4)
    pill.on = false; countHudAnchor = null;
    if (q.n !== lastN) lastN = q.n;
    shownN += (q.n - shownN) * Math.min(1, dt * 9);
    // 멈춘 그림(일시정지·3택 1·결과 — dt 0)은 따라 세지 못한다: 이어하기(reset 뒤 0부터)로 연 카드 화면에 병력이 '0'으로 남지 않게 지금 값으로
    if (Math.abs(q.n - shownN) < 0.5 || dt <= 0) shownN = q.n;
    countPop = Math.max(0, countPop - dt * 4);
    countTint *= Math.max(0, 1 - dt * 3);
    // 출발 전(레벨 카드 뒤)에는 그리지 않는다 — 카드 글자와 겹치지 않게(V6)
    if (q.n <= 0 || cardOn || s.t === 0) return;
    const R = radius(q.n);
    if (!project(view, qx, 1.5 + R * 0.25, q.z + R * 0.2)) return;
    let gateNear = false;
    for (const row of s.rows) { const d = row.z - q.z; if (!row.done && d > 0 && d <= 6) { gateNear = true; break; } }
    const n = Math.round(shownN);
    if (n !== countTextN) { countTextN = n; countText = n >= nMax(s) ? 'MAX' : shortN(n); }   // 무한모드는 상한이 없다 — 만 명부터 12.3k처럼 줄여 적는다
    const text = countText;
    const pop = countPop > 0.5 ? 1 : 0;
    const tw = font.measure(text, 'big', 2);
    const w = tw + 8 + pop * 2, h = 20 + pop * 2;
    const tierN = clamp(q.tier | 0, 0, WTIER.length - 1);   // 과부하 코일(유물)이면 4칸
    const pt = !liveHud && q.pool >= 1 ? '+' + shortN(Math.floor(q.pool)) : '';
    const pw = pt ? font.measure(pt, 'small') + 11 : 0;
    const extra = pt ? pw+2 : 0;
    let x = Math.round(P.x - w / 2), y = Math.round(P.y - 20 - h / 2), side = 0;
    const floor = Math.min(BH,(depthHudTop ?? cssH)/cssPer);
    if (cssPer>0 && squadCountBadge(badgePos,badgeBody,BW,floor,w,h,tierN?5:0,extra,cssPer,skillAvoidCss,s.mode === 'raid')) {
      ({x,y,side}=badgePos);
    } else {
      // Invalid view geometry only; ordinary wide formations stay on the fixed row.
      // Preserve the original readable count and keep it clear of the skill control.
      badgePos.side=0;
      x=clamp(x,2,Math.max(2,BW-w-extra-2));
      if(skillAvoidCss&&cssPer>0){
        const gap=10/cssPer,left=skillAvoidCss.left/cssPer-gap,top=skillAvoidCss.top/cssPer-gap,bottom=skillAvoidCss.bottom/cssPer+gap;
        if(x+w+extra>left&&y+h+3>top&&y-5<bottom)x=Math.max(2,Math.floor(left-w-extra));
      }
    }
    const countCx=x+w/2, pointerX=Math.round(clamp(P.x,x+3,x+w-3));
    const top = tierN ? y - 5 : y;
    // 게이트 앞에서는 살짝 흐리게, 고른 칸 숫자와 겹치면 비켜 준다.
    let target = 1;
    if (gateNear) target = 0.66; // Keep the number visible without chasing transient gate labels.
    pillA += (target - pillA) * Math.min(1, dt * 14);
    if (Math.abs(target - pillA) < 0.02) pillA = target;
    pill.on = true; pill.x0 = x; pill.x1 = x + w; pill.y0 = top; pill.y1 = y + h + 2;   // 안 그릴 때도 자리는 남긴다(떠오르는 숫자 기준)
    if (pillA <= 0) return;
    if (liveHud) countHudAnchor = { left: x * cssPer, right: (x + w) * cssPer, y: (y + h + 1) * cssPer, top: top * cssPer, side, alpha: pillA };
    ctx.globalAlpha = pillA;
    ctx.fillStyle = OUT;
    ctx.fillRect(x + 2, y, w - 4, h); ctx.fillRect(x, y + 2, w, h - 4); ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
    ctx.fillStyle = countTint > 0.1 ? '#23488F' : countTint < -0.1 ? '#80223C' : '#2B253D';
    ctx.fillRect(x + 2, y + 1, w - 4, h - 2); ctx.fillRect(x + 1, y + 2, w - 2, h - 4);
    ctx.fillStyle = 'rgba(255,255,255,.22)';
    ctx.fillRect(x + 3, y + 2, w - 6, 1);
    ctx.fillStyle = OUT;
    if (side) {
      const edge=side<0?x+w-1:x, py=y+(h>>1);
      ctx.fillRect(edge-(side>0?1:0),py-2,2,5);
      ctx.fillRect(edge+(side<0?2:-2),py-1,1,3);
    } else {
      ctx.fillRect(pointerX - 2, y + h - 1, 5, 2); ctx.fillRect(pointerX - 1, y + h + 1, 3, 1);
    }
    fOpt.size = 'big'; fOpt.scale = 2; fOpt.fill = '#FFFFFF'; fOpt.out = OUT;
    font.draw(ctx, text, countCx, y + h / 2, fOpt);
    // 94절 치료 중: 의무병·보리가 되살릴 병사(회복 풀)가 있으면 숫자 오른쪽에 초록 십자 + '+N' — 돌아올 만큼, 돌아올수록 준다(되살아나는 중이면 반짝)
    if (pt) {
      const ph = 11, px = side<0?x-extra:x+w+2, py = Math.round(y + h / 2 - ph / 2);
      ctx.fillStyle = '#1E5A2E'; ctx.fillRect(px + 1, py, pw - 2, ph); ctx.fillRect(px, py + 1, pw, ph - 2);
      ctx.fillStyle = time - healT < 0.25 ? '#3FA65A' : '#2E7A42'; ctx.fillRect(px + 1, py + 1, pw - 2, ph - 2);
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(px + 3, py + 2, 3, 7); ctx.fillRect(px + 1, py + 4, 7, 3);   // 하얀 의료 십자(가운데 맞춘 굵은 +)
      fOpt.size = 'small'; fOpt.scale = 1; fOpt.fill = '#D8FFC8'; fOpt.out = '#1E5A2E';
      font.draw(ctx, pt, px + 9 + (pw - 11) / 2, py + ph / 2, fOpt);
    }
    // 무기 단계 표시: 단계가 있을 때만, 찬 칸만(V15)
    if (tierN) {
      const x0 = Math.round(countCx) - ((tierN * 6 - 1) >> 1);
      for (let i = 0; i < tierN; i++) {
        ctx.fillStyle = OUT; ctx.fillRect(x0 + i * 6, y - 5, 5, 4);
        ctx.fillStyle = WTIER[Math.min(WTIER.length - 1, i + 1)];
        ctx.fillRect(x0 + 1 + i * 6, y - 4, 3, 2);
      }
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- 총알·독침·로켓·조준선 ---------- */
  /* behind: 보스 총알 판(보스 − 1m)을 지난 총알만(보스 뒤로 지나가니 보스 그림 앞에 그리지 않는다 — 팔을 뚫고 가는 것처럼 보이지 않게),
     아니면 그 앞의 총알만 */
  /* 총알: 수·자리·피해는 시뮬레이션 그대로, 모양만 나눈다(ARSENAL.md 1절).
     모양 = 합친 병사 몫(병사 짧은 줄 · 분대장 긴 줄 · 중장갑 세 토막 연사 · 전차 포탄), 색 = 무기 단계(뭉치 스킬 중에는 금색),
     머리·꼬리 = 화력 강화(5단계부터 머리 2px, 10·20단계부터 불씨 꼬리 한 겹·두 겹, 30단계부터 머리 반짝임).
     한 총알의 모양은 그 총알의 x로 정한다(곧게 날아 x가 변하지 않는다 — 날아가는 동안 모양이 바뀌지 않게). 낮은 품질은 꼬리·잔상 없음 */
  const EMBER = ['#FF7A3C', '#C2452D'];
  // 특수병·영웅 탄은 크기·모양 그대로 두고 병사 탄보다 나중에 그려 묻히지 않게 한다(그리기 순서만). 한 프레임에 한 번 나눠 모든 그리기 구간이 함께 쓴다
  const shotLayers = [[], [], []];
  let bodyVfxCap = 64;
  function layerShots(s) {
    for (const l of shotLayers) l.length = 0;
    for (const b of s.bullets) shotLayers[shotLayer(b)].push(b);
    // 먼저 그리는 본대 탄(산탄 등)이 비싼 효과 몫을 다 써서 특수병·영웅 탄이 단순한 탄으로 바뀌지 않게 몫을 남겨 둔다
    bodyVfxCap = 64 - Math.min(32, 2 * (shotLayers[1].length + shotLayers[2].length));
  }
  // 갓 나간 본대 탄은 부대보다 멀지만 총구 자리(몸 위)에서 그려진다: 부대·앞 대장보다 먼저 그려 몸을 덮지 않게 한다.
  // 꼬리가 몸을 벗어나고(2.6m) 총구에서 원래 줄로 모이는(5m) 동안만. 적·게이트 위에 보이는 순서는 그대로다(shotPass).
  const LAUNCH_NEAR = 7.8;
  /* 산탄총 본대(표시 전용): 좌우는 엔진이 번갈아 쏜다(lane.sweep). 사격마다 그쪽 총구에서 짧고 굵은 불꽃이 "빵" 터졌다
     바로 사라지고, 탄알은 짧은 꼬리를 단 채 실제 탄 자리로 날아간다. 이어지는 화염 줄기는 만들지 않는다. 판정은 탄 그대로.
     뚫고 지나가는 범위 공격이라 병사·좀비·게이트보다 아래 층에 그린다: 불꽃은 닿는 끝 깊이에, 탄알은 제 깊이보다 조금 먼 곳에 끼워 정렬한다 */
  const BLAST_LIFE=.16, BLAST_LEN=7, BLAST_TAIL=2.2, BLAST_SCATTER=1.8, TRACER_UNDER=1.5;
  const blasts=[];
  let blastActs=new Set();
  // 탄알 하나: 밝은 머리 + 주황 꼬리
  function drawShotgunTracer(s, b, alpha) {
    const muzzleZ = s.squad.z + SQUAD_DEPTH * (s.battleRadius ?? radius(s.squad.n)) + 0.15;
    // 한 사격의 탄알이 빗살처럼 한 줄로 서지 않게 앞뒤로 흩어 그린다(그림만)
    const z=b.z+BULLET_SPEED*DT*(alpha-1)+((b.id*0.618034)%1-.5)*BLAST_SCATTER;
    if(z<muzzleZ+.2||!project(view,b.x,.75,z))return;
    const look=shotgunTracerLook({ammo:shotAmmo(s),gold:s.hero?.id==='mungchi'&&s.hero.act>0,
      boost:BOOST_SHOT[troopPromotionTier(troopBoost(s)?.promotion.threshold)?.rank??0]});
    const hx=P.x, hy=P.y, k=P.s, back=Math.min(BLAST_TAIL*look.len,z-muzzleZ);
    if(!project(view,b.x-(b.dx||0)*back,.75,z-back))return;
    const w=Math.max(3,k*.27);
    ctx.save(); ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(P.x,P.y); ctx.lineTo(hx,hy);
    if(look.rim){ctx.strokeStyle=look.rim; ctx.lineWidth=w+Math.max(2,k*.1); ctx.stroke();}
    ctx.strokeStyle=look.trail; ctx.lineWidth=w; ctx.stroke();
    ctx.strokeStyle=look.head; ctx.lineWidth=Math.max(1.5,k*.13);
    ctx.beginPath(); ctx.moveTo((P.x+hx)/2,(P.y+hy)/2); ctx.lineTo(hx,hy); ctx.stroke();
    ctx.restore();
  }
  function drawShotgunBlasts(s, alpha) {
    if(!bg3Fx){blasts.length=0;return;}
    const half = s.battleRadius ?? radius(s.squad.n);
    const muzzleZ = s.squad.z + SQUAD_DEPTH * half + 0.15;
    const ammo=shotAmmo(s), color=ammo?AMMO_COL[ammo]:undefined;
    const now=new Map();   // 사격(act) → 탄알 진행 방향의 합
    for(const b of s.bullets)if(b.source==='body'&&b.g==='s'){
      const row=now.get(b.act)??now.set(b.act,{sum:0,n:0}).get(b.act);
      row.sum+=b.dx||0; row.n++;
    }
    for(const [act,row] of now)if(!blastActs.has(act)&&s.squad.n>0)blasts.push({at:time,off:shotgunSide(row.sum,row.n)*half*.5,seed:act,color});
    blastActs=new Set(now.keys());
    // 총구 불꽃: 처음부터 크게 터지고 짧게 흩어진다
    for(let i=blasts.length-1;i>=0;i--){
      const o=blasts[i], age=time-o.at;
      if(age<0||age>=BLAST_LIFE){blasts.splice(i,1);continue;}
      const k=age/BLAST_LIFE, x=s.squad.x+o.off*1.35, opt={seed:o.seed*7,...(o.color?{color:o.color}:{})};
      if(!project(view,x,.75,muzzleZ+.45))continue;
      const rx=P.x, ry=P.y, unit=P.s;
      if(!project(view,x+o.off*.12,.75,muzzleZ+BLAST_LEN*(.8+.2*k)))continue;
      const dx=P.x-rx, dy=P.y-ry;
      ctx.save(); ctx.translate(rx,ry); ctx.rotate(Math.atan2(dx,-dy));
      // pellet 그림: 뿌리 (0,0), 길이 약 52, 최대 폭 약 44. 두 그림 모두 잿빛 연기가 끼기 전(p .55·.6)까지만 쓴다
      ctx.scale(unit*Math.max(2,half*1.55)/44, Math.hypot(dx,dy)/52);
      vfxApi.draw(ctx,'pellet',0,0,.2+k*.34,opt);
      ctx.restore();
      vfxApi.draw(ctx,'shotgunFlash',rx,ry,.3+k*.28,{...opt,scale:unit*.12});
    }
  }
  function drawBullets(s, alpha, pass, shotPlane = -Infinity) {
    const ext = BULLET_SPEED * DT * (alpha - 1);   // 카메라와 같은 시간축(R4)
    const gold = s.hero && s.hero.id === 'mungchi' && s.hero.act > 0;
    const tier = s.squad.tier | 0;
    const col = gold ? GOLD_BULLET : WTIER[tier] || WTIER[0];
    const wide = gold || tier >= 2 ? 2 : 1;
    const fl = s.fireLv | 0, low = quality === 'low';
    const headW = fl >= 5 ? 2 : 1;
    const embers = low ? 0 : fl >= 20 ? 2 : fl >= 10 ? 1 : 0;
    const glint = !low && fl >= 30 && (f60 & 2);
    const lenK = tier >= 1 ? 1.3 : 1;
    const after = !low && tier >= 3;
    const crackle = !low && tier >= 4;   // 4단계(과부하 코일): 총알 옆에 1px 전기 불꽃이 좌우로 튄다(총알마다 다른 박자 — 몸 모양·자리는 그대로)
    const plane = s.boss && s.boss.hp > 0 ? s.boss.z - 1 : Infinity;
    // 총구 선(그리기만): 시뮬 총알은 분대 몸 가운데(q.z)에서 나온다. 몸 안을 지나는 동안은 그리지 않고, 꼬리까지 맨 앞줄
    // 앞(q.z + SQUAD_DEPTH·R)을 지난 총알만 그린다 — 총알이 병사 앞에서 나가 보이게. 자리·맞음은 그대로
    const muzzleZ = s.squad.n > 0 ? s.squad.z + SQUAD_DEPTH * (s.battleRadius ?? radius(s.squad.n)) + 0.15 : -Infinity;
    const ammo = shotAmmo(s), ac = AMMO_COL[ammo];
    // 총알 빛(고사양, 무기 2단계부터·뭉치 금탄): 머리 둘레가 단계 색으로 번진다 — 한 번에 48발까지
    const lit = !low && (gold || tier >= 2);
    let nLit = 0;
    const boost = BOOST_SHOT[troopPromotionTier(troopBoost(s)?.promotion.threshold)?.rank ?? 0];
    for (const layer of shotLayers) for (const b of layer) {
      if (shotPass(b, b.z + ext, plane, shotPlane) !== pass) continue;
      if(bg3Fx&&b.source==='body'&&b.g==='s')continue;   // 산탄 본대 탄과 총구 불꽃은 drawShotgunBlasts가 그린다
      const vfxAllowed=bg3Fx&&(!productVfx||productProjectileVfxAllowed(b,{ammo,gold}));
      const ownLaunch=vfxAllowed&&(b.source==='hero'||b.source==='special');
      if (b.source!=='hero' && !ownLaunch && b.z - (b.g === 'm' ? 5 : b.g === 's' ? 0 : 2.6) < muzzleZ) continue;   // 꼬리가 아직 분대 몸 안
      if (!project(view, b.x, 0.75, b.z + ext)) continue;
      let hx = Math.round(P.x), hy = Math.round(P.y);
      // Basic HD3 body shots use the visible front row, not the old weighted
      // composition or the VFX budget. A single shot retains its rank/launch
      // offset for life; beyond five metres it is exactly at the projected BR
      // location. Existing ammo, shotgun and marksman art are not replaced.
      if(productVfx&&nativeHD3&&s.mode!=='raid'&&b.source==='body'&&!ammo&&!b.c&&b.g!=='s'&&b.g!=='m'){
        let o=bodyTracerOrigins.get(b.id);
        if(!o){
          o=bodyTracerOrigin(bodyFrontMuzzles,hx,hy,b.z+ext,P.s,b.z+ext-muzzleZ<8&&pass!=='behind');
          {
            o.dx=0;
            if(o.anchored){ // 전차가 쏜 차례에는 그 앞의 탄 하나를 포탄으로 그린다(피해·판정은 그대로)
              let a=null;for(const m of bodyFrontMuzzles)if(!a||Math.abs(m.x-hx)<Math.abs(a.x-hx))a=m;
              // 방금 쏜 병사 중 이 탄의 줄에 가장 가까운 병사의 탄으로 그린다. 한 병사에게 몰리지 않게 나눈다
              let g=null,gd=1e9;const lx=b.x-sq.x;
              for(const u of units){if(u.t>2)continue;const age=time-(u.shotAt??-9),d=Math.abs(u.x-lx)+(age<.16?0:3)+(u.usedV===u.vl?.28*u.used:0);if(d<gd){gd=d;g=u;}}
              if(g){if(g.usedV!==g.vl){g.usedV=g.vl;g.used=0;}g.used++;o.kind=g.t;
                o.lean=sq.x+g.x+(g.t<2?.14:0)+(((b.id*.618034)%1)-.5)*(g.t<2?.18:.34)-b.x;}
              if(a?.u?.shell){a.u.shell=false;o.shell=true;o.lean=sq.x+a.u.x-b.x;bg3Fx?.markShell(b.id);pushCue({t:'tankFire'});shake(.10);}
            }
          }
          bodyTracerOrigins.set(b.id,o);
        }
        o.frame=shotFrame;
        const p=bodyTracerPoint(o,hx,hy,b.z+ext,P.s);
        // 총구에서 원래 줄까지 꺾임 없이 한 직선으로 간다. 멀리서는 실제 판정 자리와 같아진다(판정 불변)
        if(o.lean)p.x=Math.round(p.x+muzzleLean(o.lean,b.z+ext-o.z)*P.s);
        const rank=o.rank, x=p.x-(rank>=1||gold?1:0), y=p.y;
        if(o.shell&&vfxApi){
          const k=clamp(P.s/17,.55,1)*.95;
          if(boost)boostShellTrail(p.x,p.y,k,boost);
          vfxApi.draw(ctx,'shell',p.x,p.y,.5,{scale:k,seconds:time,seed:b.id});
          if(boost)boostShellBand(p.x,p.y,k);
          bodyTracersDrawn++;continue;
        }
        { // 병종별 탄: 밝은 머리 · 몸 · 식어 가는 꼬리
          const k=BODY_SHOT[o.kind??Math.min(2,rank)], far=clamp(P.s/17,.55,1);
          const L=Math.max(4,Math.round(7*(boost?Math.max(k.len,boost.len):k.len)*(far+.15)*(gold?1.3:1))), head=Math.max(2,Math.round(L*.3)), W=boost||k.w>1&&far>.6?2:1, ga=ctx.globalAlpha;
          // 멀리서는 테두리끼리 붙어 빨간 덩어리(위험 예고 색)로 보인다: 거리에 따라 옅어지고 금빛 몸만 남는다
          const rim=boost?clamp((far-.6)/.2,0,1):0;
          const main=boost&&!k.twin?GOLD_BULLET:gold?col:o.kind===0&&tier>0?col:k.body, hot=boost?'#FFFFFF':gold?'#FFF9D5':k.head;   // 보병 탄은 무기 단계 색을 그대로 알린다
          ctx.save();ctx.translate(0,Math.round(((b.id*.754878)%1)*1.1*P.s*(1-p.blend))); // 한 줄로 늘어서지 않게 앞뒤로 흩는다(표시만)
          for(let n=0;n<(k.twin?2:1);n++){
            const bx=k.twin?x+(n?W+1:-W):x;
            ctx.globalAlpha=ga*.45;ctx.fillStyle=k.tail;ctx.fillRect(bx,y+L,1,Math.max(2,Math.round(L*.7)));
            ctx.globalAlpha=ga;
            if(rim>0){ctx.globalAlpha=ga*rim;boostRim(bx,y,W,L,boost);ctx.globalAlpha=ga;}
            else if(k.twin){ctx.fillStyle=OUT;ctx.fillRect(bx-1,y,W+2,L-1);ctx.fillRect(bx,y-1,W,L+1);}
            ctx.fillStyle=k.tail;ctx.fillRect(bx,y+head,W,L-head);
            ctx.fillStyle=main;ctx.fillRect(bx,y,W,Math.round(L*.75));
            ctx.fillStyle=hot;ctx.fillRect(bx,y,W,head);
          }
          ctx.restore();
          bodyTracersDrawn++;if(p.blend>0)bodyTracersAnchored++;
          continue;
        }
      }
      // The generic high-quality pistol dot is yellow like body bullets. Distinguish
      // the existing captain projectile before the optional VFX/budget path.
      if(isMungchiBasicProjectile(b)){
        ({x:hx,y:hy}=launchPoint(b,'hero',hx,hy,b.z+ext));
        drawMungchiTracer(ctx,hx,hy);
        continue;
      }
      if (boost && b.source === 'body') {   // 탄종·산탄·저격 탄은 제 모양 그대로 두고 뒤에 금빛 꼬리만 단다
        ctx.fillStyle = boost.rim; ctx.fillRect(hx - 1, hy + 2, 3, 7);
        ctx.fillStyle = GOLD_BULLET; ctx.fillRect(hx, hy + 1, 1, 7);
      }
      if(vfxAllowed){
        if(b.source==='hero'&&(b.sourceDef?.endsWith(':fox')||b.ability?.endsWith('-fox')))continue;
        const u=(Math.abs(b.x)*37.73)%1, shape=u<shotCum[0]?0:u<shotCum[1]?1:u<shotCum[2]?2:3;
        const key=vfxApi.projectileLook(b,shape);
        // Expensive pixel effects have a frame budget on the live renderer.
        // Overflow uses the pre-existing projectile renderer rather than disappearing.
        const cost=key==='pellet'?4:key==='shell'?3:key==='rocket'||key==='heavy'?2:1;
        if(key&&(!productVfx||productVfxCost+cost<=(shotLayer(b)?64:bodyVfxCap))){
          if(productVfx)productVfxCost+=cost;
          // Brief visual-only launch blend from the owning sprite to the authoritative trajectory.
          // No displacement at impact; BR projectile coordinates and collision are untouched.
          if(ownLaunch)({x:hx,y:hy}=launchPoint(b,b.source==='hero'?'hero':'sp:'+b.sourceOrder,hx,hy,b.z+ext));
          const angle=Math.atan2(b.dx||0,Math.abs(b.dz||1));
          const scale=key==='rocket'?clamp(P.s/17,.55,1)*.85:key==='pellet'?.20:key==='shell'?.30:b.source==='hero'&&key==='pistol'?.65:productVfx&&['pistol','rifle','bolt','impactBolt'].includes(key)?.50:.28;
          vfxApi.draw(ctx,key,hx,hy,key==='pellet'?.23:(time*9+(b.id||0)*.13)%1,bg3Fx.options(b,key,{scale,angle,seed:b.id||0,...(key==='sniper'&&b.source==='special'?{length:46,color:'#7FE3FF',coreColor:'#FFFFFF',trailColor:'#3FA9D8',scale:.8}:{})}));
          continue;
        }
      }
      // Essential readability is not optional VFX. Use a small distinct tracer
      // even on low or when the costly-pixel budget runs out, for real shots only.
      if(b.source==='hero'){
        ({x:hx,y:hy}=launchPoint(b,'hero',hx,hy,b.z+ext));
        ctx.fillStyle=OUT; ctx.fillRect(hx-1,hy-1,4,6);
        ctx.fillStyle='#79C7FF'; ctx.fillRect(hx,hy,2,4);
        ctx.fillStyle='#EFFAFF'; ctx.fillRect(hx,hy,2,1);
        continue;
      }
      if (lit && nLit < 48) {
        // 작은 십자 빛(더하기 합성 두 칸) — 계단 타원은 이 크기에서 네모로 보인다
        nLit++;
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.32;
        ctx.fillRect(hx - 1, hy - 2, wide + 2, 7);
        ctx.fillRect(hx - 2, hy, wide + 4, 3);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      }
      if (b.g === 's') {   // 산탄 펠릿(21절): 작은 둥근 알 — 멀어질수록(감쇠) 흐리게
        ctx.globalAlpha = Math.max(0.45, 1 - b.d / 30);
        ctx.fillStyle = OUT; ctx.fillRect(hx - 1, hy - 1, 3, 3);
        ctx.fillStyle = col; ctx.fillRect(hx, hy, 1, 1);
        ctx.fillStyle = GUN_COL.shotgun; ctx.fillRect(hx - 1, hy, 1, 1);
        ctx.globalAlpha = 1;
        continue;
      }
      if (b.g === 'm') {   // 저격 예광탄(21절): 길고 밝은 줄 + 하늘색 머리
        if (!project(view, b.x - (b.dx || 0) * 5, 0.75, b.z + ext - 5)) continue;   // 43 · 63절: 비스듬히 가는 저격 총알은 꼬리가 온 쪽으로 기운다
        const len = Math.max(3, Math.round(P.y) - hy), tx = Math.round(P.x) - hx;
        if (tx) {   // 기운 꼬리: 줄마다 옆으로 밀어 그린다(도트 결)
          for (let k = 0; k < len; k++) { const ox = Math.round((tx * k) / len); ctx.fillStyle = OUT; ctx.fillRect(hx + ox - 1, hy + k, 4, 1); }
          for (let k = 0; k < len; k++) { const ox = Math.round((tx * k) / len); ctx.fillStyle = col; ctx.fillRect(hx + ox, hy + k, 2, 1); }
        } else { ctx.fillStyle = OUT; ctx.fillRect(hx - 1, hy - 1, 4, len + 2); ctx.fillStyle = col; ctx.fillRect(hx, hy, 2, len); }
        ctx.fillStyle = GUN_COL.marksman; ctx.fillRect(hx, hy, 2, Math.max(2, len >> 2));
        ctx.fillStyle = '#FFFFFF'; ctx.fillRect(hx, hy, 1, 1);
        continue;
      }
      const u = (Math.abs(b.x) * 37.73) % 1;
      const shape = u < shotCum[0] ? 0 : u < shotCum[1] ? 1 : u < shotCum[2] ? 2 : 3;
      if (ammo) {
        // 탄종(ARSENAL.md 3절): 모양이 탄종을 알린다 — 몸은 무기 단계 색, 머리는 탄종 색.
        // 크기는 쏜 병사 몫(보통탄과 같은 shape): 분대장은 굵고 길게, 중장갑은 뒤에 한 발 더, 전차는 외곽선 두른 큰 탄
        const big = shape >= 1, heavy = shape >= 2, tank = shape === 3;
        const bw = big ? 2 : 1;
        if (!project(view, b.x, 0.75, b.z + ext - (ammo === 'pierce' ? 2.6 : 1.4) * (big ? 1.4 : 1))) continue;
        const len = Math.max(1, Math.round(P.y) - hy);
        if (ammo === 'pierce') {            // 길고 가는 바늘
          if (tank) { ctx.fillStyle = OUT; ctx.fillRect(hx - 1, hy - 1, bw + 2, len + 2); }
          ctx.fillStyle = col; ctx.fillRect(hx, hy, bw, len);
          ctx.fillStyle = ac; ctx.fillRect(hx, hy, bw, Math.max(2, len >> 1));
          if (heavy) { ctx.fillStyle = col; ctx.fillRect(hx, hy + len + 2, bw, Math.max(1, len >> 1)); }
        } else if (ammo === 'burst') {      // 둥근 탄
          if (big) {
            ctx.fillStyle = OUT; ctx.fillRect(hx - 2, hy - 2, 5, 7); ctx.fillRect(hx - 3, hy - 1, 7, 5);
            ctx.fillStyle = col; ctx.fillRect(hx - 2, hy - 1, 5, 5); ctx.fillRect(hx - 1, hy - 2 + 1, 3, 5);
            ctx.fillStyle = ac; ctx.fillRect(hx - 1, hy, 3, 3);
            if (tank) { ctx.fillStyle = '#FFFFFF'; ctx.fillRect(hx - 1, hy, 1, 1); }
          } else {
            ctx.fillStyle = OUT; ctx.fillRect(hx - 1, hy - 1, 3, 4); ctx.fillRect(hx - 2, hy, 5, 2);
            ctx.fillStyle = col; ctx.fillRect(hx - 1, hy, 3, 2); ctx.fillRect(hx, hy - 1, 1, 4);
            ctx.fillStyle = ac; ctx.fillRect(hx, hy, 1, 2);
          }
          if (heavy) { ctx.fillStyle = OUT; ctx.fillRect(hx - 1, hy + 6, 3, 3); ctx.fillStyle = col; ctx.fillRect(hx, hy + 7, 1, 1); }
        } else if (ammo === 'rapid') {      // 짧은 토막 둘(중장갑 셋, 전차 넷)
          const cnt = tank ? 4 : heavy ? 3 : 2;
          const seg = Math.max(1, len >> 1);
          const sw = Math.max(wide, bw);
          ctx.fillStyle = col;
          for (let k = 0; k < cnt; k++) ctx.fillRect(hx, hy + k * (seg + 2), sw, seg);
          ctx.fillStyle = ac; ctx.fillRect(hx, hy, sw, 1);
        } else if (ammo === 'shock') {      // 전격(24절): 지그재그 번개
          const seg = Math.max(1, Math.round(len / 3));
          ctx.fillStyle = ac;
          for (let k = 0; k < 3; k++) ctx.fillRect(hx + (k % 2 ? 1 : -1) * (big ? 1 : 0) + (k === 1 ? 1 : 0), hy + k * seg, bw, seg + 1);
          ctx.fillStyle = '#FFFFFF'; ctx.fillRect(hx, hy, 1, 1);
        } else if (ammo === 'acid') {       // 부식(24절): 방울 + 짧은 꼬리
          ctx.fillStyle = OUT; ctx.fillRect(hx - 1, hy - 1, 3, big ? 4 : 3);
          ctx.fillStyle = ac; ctx.fillRect(hx - 1, hy, 3, big ? 2 : 1); ctx.fillRect(hx, hy - 1, 1, big ? 4 : 3);
          ctx.fillStyle = col; ctx.fillRect(hx, hy + 3, 1, Math.max(1, len - 3));
        } else if (ammo === 'cure') {       // 치료(24절): 분홍 십자
          ctx.fillStyle = ac; ctx.fillRect(hx - 1, hy, 3, 1); ctx.fillRect(hx, hy - 1, 1, 3);
          if (big) { ctx.fillRect(hx - 2, hy, 5, 1); ctx.fillRect(hx, hy - 2, 1, 5); }
          ctx.fillStyle = '#FFFFFF'; ctx.fillRect(hx, hy, 1, 1);
          ctx.fillStyle = col; ctx.fillRect(hx, hy + 2, 1, Math.max(1, len - 2));
        } else {                            // 빙결: 마름모 + 옅은 꼬리
          if (big) {
            if (tank) { ctx.fillStyle = OUT; ctx.fillRect(hx - 3, hy - 1, 7, 3); ctx.fillRect(hx - 2, hy - 2, 5, 5); ctx.fillRect(hx - 1, hy - 3, 3, 7); }
            ctx.fillStyle = ac; ctx.fillRect(hx - 2, hy, 5, 1); ctx.fillRect(hx - 1, hy - 1, 3, 3); ctx.fillRect(hx, hy - 2, 1, 5);
            ctx.fillStyle = '#FFFFFF'; ctx.fillRect(hx - (heavy ? 1 : 0), hy, heavy ? 3 : 1, 1);
            ctx.fillStyle = col; ctx.fillRect(hx, hy + 3, heavy ? 2 : 1, Math.max(1, len - 3));
          } else {
            ctx.fillStyle = ac; ctx.fillRect(hx - 1, hy, 3, 1); ctx.fillRect(hx, hy - 1, 1, 3);
            ctx.fillStyle = '#FFFFFF'; ctx.fillRect(hx, hy, 1, 1);
            ctx.fillStyle = col; ctx.fillRect(hx, hy + 2, 1, Math.max(1, len - 2));
          }
        }
        if (tank && !low) { ctx.fillStyle = '#C9CED6'; ctx.fillRect(hx, hy + len + 3 + (f60 & 1), 1, 1); }
        if (b.c) { ctx.fillStyle = '#FFFFFF'; ctx.fillRect(hx - 1, hy, 3, 1); ctx.fillRect(hx, hy - 1, 1, 3); }
        for (let k = 0; k < embers; k++) { ctx.fillStyle = EMBER[k]; ctx.fillRect(hx, hy + len + 1 + 2 * k + ((f60 + k) & 1), 1, 1); }
        if (crackle) spark4(hx, hy, len, bw, b.x);
        continue;
      }
      if (!project(view, b.x, 0.75, b.z + ext - 1.4 * lenK * (shape === 1 ? 1.5 : 1))) continue;
      const len = Math.max(1, Math.round(P.y) - hy);
      if (shape === 3) {
        // 전차 포탄: 3×3 + 외곽선, 뒤에 연기 한 점
        ctx.fillStyle = OUT; ctx.fillRect(hx - 2, hy - 1, 5, 5);
        ctx.fillStyle = col; ctx.fillRect(hx - 1, hy, 3, 3);
        ctx.fillStyle = '#FFFFFF'; ctx.fillRect(hx, hy, 1, 1);
        if (!low) { ctx.fillStyle = '#C9CED6'; ctx.fillRect(hx, hy + 4 + (f60 & 1), 1, 1); }
      } else if (shape === 2) {
        // 중장갑 연사: 짧은 토막 셋
        const seg = Math.max(1, Math.round(len / 3));
        ctx.fillStyle = col;
        for (let k = 0; k < 3; k++) ctx.fillRect(hx, hy + k * (seg + 1), wide, seg);
        ctx.fillStyle = '#FFFFFF'; ctx.fillRect(hx, hy, headW, 1);
      } else {
        const w = shape === 1 ? Math.max(2, wide) : wide;
        if (after) { ctx.fillStyle = col; ctx.globalAlpha = 0.4; ctx.fillRect(hx, hy + len + 1, w, Math.max(1, len >> 1)); ctx.globalAlpha = 1; }
        ctx.fillStyle = col; ctx.fillRect(hx, hy, w, len);
        if (tier >= 2 && len > 2) { ctx.fillStyle = '#FFFFFF'; ctx.fillRect(hx, hy + 1, 1, len - 2); }
        ctx.fillStyle = '#FFFFFF'; ctx.fillRect(hx, hy, shape === 1 ? 2 : headW, shape === 1 ? 2 : 1);
      }
      // 크리티컬(여우 펫): 머리에 흰 십자
      if (b.c) { ctx.fillStyle = '#FFFFFF'; ctx.fillRect(hx - 1, hy, 3, 1); ctx.fillRect(hx, hy - 1, 1, 3); }
      else if (glint) { ctx.fillStyle = '#FFFFFF'; ctx.fillRect(hx - 1, hy, 3, 1); }
      for (let k = 0; k < embers; k++) { ctx.fillStyle = EMBER[k]; ctx.fillRect(hx, hy + len + 1 + 2 * k + ((f60 + k) & 1), 1, 1); }
      if (crackle) spark4(hx, hy, len, shape === 1 ? Math.max(2, wide) : wide, b.x);
    }
  }
  /* 병종 등장 강화 중의 탄 테두리: 1px 주황 — 빛을 더하지 않아 탄이 몰려도 한 덩어리로 뭉치지 않는다 */
  /* 강화 중의 전차 포탄도 본대 탄과 같은 말로: 주황 테두리·금빛 꼬리(뒤) → 포탄 → 흰 머리·금빛 몸(위). k = 포탄 그림 배율 */
  function boostShellTrail(x, y, k, look) {
    const ga = ctx.globalAlpha, w = Math.max(2, Math.round(6 * k)), at = (v) => y + Math.round(v * k), len = Math.round(26 * k * look.len);
    glow(x, y, 13 * k, 17 * k, look.glow, .8);
    ctx.globalAlpha = ga * .5; ctx.fillStyle = look.rim; ctx.fillRect(x - (w >> 1), at(7), w, len);
    ctx.globalAlpha = ga * .85; ctx.fillStyle = GOLD_BULLET; ctx.fillRect(x - 1, at(7), 2, Math.round(len * .7));
    ctx.globalAlpha = ga; ctx.fillStyle = look.rim;
    const s = Math.round(6 * k), n = Math.round(4 * k);
    ctx.fillRect(x - s, at(-9), s * 2, at(8) - at(-9)); ctx.fillRect(x - n, at(-14), n * 2, at(9) - at(-14));
  }
  function boostShellBand(x, y, k) {
    const w = Math.max(1, Math.round(3 * k)), at = (v) => y + Math.round(v * k);
    ctx.fillStyle = GOLD_BULLET; ctx.fillRect(x - w, at(-7), w * 2, at(4) - at(-7));
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(x - Math.max(1, w - 1), at(-10), Math.max(1, w - 1) * 2, at(-4) - at(-10));
  }
  function boostRim(x, y, w, len, look) { ctx.fillStyle = look.rim; ctx.fillRect(x - 1, y, w + 2, len); ctx.fillRect(x, y - 1, w, len + 2); }
  /* 4단계 총알의 전기 불꽃: 몸 옆 한 칸에 1px — 박자(f60)와 총알 x로 왼쪽·오른쪽·몸 중간 높이를 바꾼다(그리기만, 맞는 자리는 그대로) */
  function spark4(hx, hy, len, w, bx) {
    const ph = (f60 + ((Math.abs(bx) * 13.7) | 0)) & 3;
    if (ph === 3) return;
    ctx.fillStyle = SPARK4;
    ctx.fillRect(ph & 1 ? hx + w : hx - 1, hy + ((len * (ph + 1)) >> 2), 1, 1);
  }
  function drawSpits(s, lag) {
    for (const sp of s.spits) {
      const T = sp.T || 1;
      const u = clamp(1 - (sp.t + lag) / T, 0, 1);
      if (sp.brSpit && !Number.isFinite(sp.sx) && !sp.shell) continue;
      // A committed warning remains even after its caster disappears. Draw
      // the last descent above the committed game tile when the source is gone.
      const sx=Number.isFinite(sp.sx)?sp.sx:sp.x,sz=Number.isFinite(sp.sz)?sp.sz:sp.z;
      const x=sx+(sp.x-sx)*u,z=sz+(sp.z-sz)*u;
      const y=sp.shell?(Number.isFinite(sp.sx)?1.5*(1-u)+22*u*(1-u):5*(1-u)):1.2*(1-u)+5*u*(1-u);
      if (!project(view, x, y, z)) continue;
      const r = P.s > 10 ? 3 : 2;
      ctx.fillStyle = OUT; ellipse(P.x, P.y, r + (sp.shell ? 1 : 0), r + (sp.shell ? 1 : 0));
      ctx.fillStyle = sp.shell ? '#3A2A2A' : '#B9F25B'; ellipse(P.x, P.y, r - (sp.shell ? 0 : 1), r - (sp.shell ? 0 : 1));
      ctx.fillStyle = '#F4FFB0'; ctx.fillRect(Math.round(P.x) - 1, Math.round(P.y) - 1, 1, 1);
    }
  }
  function drawRockets(s, lag, qx, R) {
    const list = s.rockets || [];
    if (!list.length) return;
    // 로켓병 자리에서 날아오르게(시뮬은 분대 가운데서 쏜다)
    const q = sq;
    const i = (q.sp || []).findIndex((m) => m.k === 'rocket');
    const sl = i >= 0 ? specialSlot(s, q, i, R, qx) : null;
    const ox = sl ? sl.x - qx : 0, oz = sl ? sl.z - q.z : 0;
    const puffs = beats(30);   // 연기 꼬리: 초당 30번(주사율과 상관없이, T8)
    const rlv = i >= 0 ? q.sp[i].lv || 1 : 1;   // 로켓병 레벨: Lv2 불꽃 꼬리, Lv3 두 줄로 꼬이는 꼬리 + 밝은 머리
    for (const rk of list) {
      const T = rk.T || 1;
      const u = clamp(1 - (rk.t + lag) / T, 0, 1);
      const x = rk.x0 + (rk.x - rk.x0) * u + ox * (1 - u), z = rk.z0 + (rk.z - rk.z0) * u + oz * (1 - u), y = 0.9 + 3 * 4 * u * (1 - u);
      if (!project(view, x, y, z)) continue;
      atlas.draw(ctx, 'rocketShot', (f60 >> 1) & 1, P.x, P.y + 3);
      if (rlv >= 3) { ctx.fillStyle = '#FFFFFF'; ctx.fillRect(Math.round(P.x) - 1, Math.round(P.y) - 2, 2, 2); }
      for (let k = puffs; k > 0; k--) {
        part(x, y - 0.2, z - 0.4, (Math.random() - 0.5) * 0.4, 0.3, 0, 0.45, '#C9CED6', 1, -0.5, 'smoke');
        if (rlv >= 3) { const a = time * 22 + k; part(x + Math.sin(a) * 0.28, y - 0.1, z - 0.3, 0, 0, 0, 0.28, '#FFB347', 1, 0); part(x - Math.sin(a) * 0.28, y - 0.1, z - 0.3, 0, 0, 0, 0.28, '#FFF4B0', 1, 0); }
        else if (rlv === 2) part(x + (Math.random() - 0.5) * 0.15, y - 0.1, z - 0.3, 0, -0.5, 0, 0.22, k & 1 ? '#FFB347' : '#FF7A3C', 1, 0);
      }
    }
  }
  function drawTracers(dt) {
    for (const t of tracers) {
      if (!t.on) continue;
      t.t += dt;
      if (t.t >= t.dur) { t.on = false; continue; }
      if (!project(view, t.x0, t.y0, t.z0)) continue;
      const ax = P.x, ay = P.y;
      if (!project(view, t.x1, t.y1, t.z1)) continue;
      const w = t.w > 1 && t.t > t.dur * 0.6 ? 1 : t.w || 1;   // 굵은 선은 끝날 무렵 가늘어진다
      ctx.fillStyle = OUT;
      pline(ax + w, ay, P.x + w, P.y);
      ctx.fillStyle = t.c;
      for (let k = 0; k < w; k++) pline(ax + k, ay, P.x + k, P.y);
      if (t.core && w > 1) { ctx.fillStyle = t.core; pline(ax + (w >> 1), ay, P.x + (w >> 1), P.y); }
    }
  }

  /* Contact shadows use the same interpolated world anchors and fixed logical sprite widths
     as drawMember. No collision-radius blob: its size can differ from battleRadius and art. */
  function appendContactShadow(qx, qz, u) {
    if (!project(view, qx + u.x, 0, qz + u.z)) return;
    const w = TIER[u.t].w * (u.scale ?? 1) * actorArtScale;
    ellipse(P.x, bodyDrawY(P.y), w * (u.t === 3 ? 0.43 : 0.34), Math.max(1, w * 0.12), true);
  }
  function squadContactShadows(bio, qx) {
    const qz = sq.z;
    ctx.fillStyle = bio.shadow;
    ctx.globalAlpha = 0.58;
    // One nonzero fill: touching footprints don't stack opacity into a dark patch.
    ctx.beginPath();
    for (const u of units) {
      if (unitHidden(u) || time < u.pop || (u.hop > 0 && time < u.hop)) continue;
      appendContactShadow(qx, qz, u);
    }
    for (const gh of fading) appendContactShadow(qx, qz, gh);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  /* 불 지대 하나(화염병): 바닥 주황 타일(fireTiles — 그린 네모 = 타는 네모) + 밝은 테두리 + 피어오르는 불꽃 혀(파편 풀을 같이 쓴다 — 'flick').
     놓인 뒤 FIRE_IGNITE초 동안 던진 병이 날아가며 불이 차오르고, 남은 0.5초 동안 옅어진다. 테두리는 처음부터(타는 범위는 놓인 틱부터다) */
  function drawFire(zn) {
    const T = zn.T || 1, age = T - zn.t;
    if (zn.arm && age < TRAP3.bossFire.warn) {   // 83절 보스 불 뿌리기 예고: 붉은 바닥이 깜박인다(아직 안 탄다)
      ctx.fillStyle = FIRE_COL.deep; ctx.globalAlpha = ((time * 8) | 0) & 1 ? 0.45 : 0.2;
      groundQuad(zn.x - zn.w / 2, zn.x + zn.w / 2, zn.z - zn.len / 2, zn.z + zn.len / 2, 0.015); ctx.globalAlpha = 1;
      return;
    }
    if (zn.road) { drawLava(zn); return; }   // 94절: 함정 불은 용암
    const fade = clamp(zn.t / 0.5, 0, 1), ign = clamp(age / FIRE_IGNITE, 0, 1);
    const x0 = zn.x - zn.w / 2, x1 = zn.x + zn.w / 2, z0 = zn.z - zn.len / 2, z1 = zn.z + zn.len / 2;
    if (z1 < view.camZ + 1.6) return;
    ctx.fillStyle = FIRE_COL.deep;
    ctx.globalAlpha = (0.28 + 0.27 * ign) * fade;
    groundQuad(x0, x1, z0, z1, 0.015);
    // A travelling heat wave crosses the same clipped tiles as the damage area.
    const phase=reduce?0:age*6;
    for(const [a,b,c,d] of fireTiles(zn,fireTileBuf)){
      const heat=.5+.5*Math.sin(phase+c*3+Math.sin(a*4+phase*.7));
      ctx.globalAlpha=(.32+.52*heat)*fade*ign;
      ctx.fillStyle=heat>.74?FIRE_COL.hi:FIRE_COL.lo;
      groundQuad(a,b,c,d,.02);
    }
    ctx.globalAlpha=fade*ign;
    drawBattleFireTongues(ctx,view,zn,age,reduce,!!zn.arm);
    ctx.globalAlpha = fade;
    // 테두리 = 타는 끝(좀비 가운데가 이 안이면 탄다). 뭉치의 돌격 나팔로 넓어진 지대(놓을 때의 폭이 그 레벨 폭보다 넓다)는 금빛
    ctx.fillStyle = zn.w > unitVal('flame', 'w', zn.lv || 1) + 1e-6 ? FIRE_COL.horn : FIRE_COL.edge;
    const e = 0.05;
    groundQuad(x0, x1, z0, z0 + e * 2, 0.025); groundQuad(x0, x1, z1 - e * 2, z1, 0.025);
    groundQuad(x0, x0 + e * 2, z0, z1, 0.025); groundQuad(x1 - e * 2, x1, z0, z1, 0.025);
    ctx.globalAlpha = 1;
    // 불꽃 혀: 넓이에 비례해 초당 몇 개(박자 beats — 주사율과 상관없이), 다 차오른 뒤부터, 꺼져 갈수록 적게
    if (ign < 1 || reduce) return;
    const n = beats(Math.round(2.2 * zn.w * zn.len * (0.4 + 0.6 * fade)));
    for (let k = 0; k < n; k++) {
      const px = x0 + 0.15 + Math.random() * (zn.w - 0.3), pz = z0 + 0.15 + Math.random() * (zn.len - 0.3);
      part(px, 0.15, pz, (Math.random() - 0.5) * 0.3, 0.9 + Math.random() * 0.8, 0, 0.45 + Math.random() * 0.3, FIRE_COL.lo, 1, -0.8, 'flick');
      if (Math.random() < 0.3) part(px, 0.3, pz, (Math.random() - 0.5) * 0.8, 1.8 + Math.random() * 1.5, (Math.random() - 0.5) * 0.4, 0.5, FIRE_COL.ember[k % 3], 1, -0.4);
    }
  }
  /* 94절 용암(함정 불 — zn.road): 밑에 붉은 빛(1초 남짓 숨 쉬듯), 그 위에 고르지 않은 검은 껍질 판(틈 = 빛나는 금 · 쪼개진 판 · 불씨 한 점) 또는
     녹은 웅덩이(판마다 다른 박자로 일렁) · 검붉은 굵은 테두리와 안쪽 주황 선 · 부글거리는 방울과 검은 연기(불꽃 혀는 드물게). 타는 범위 = 지대 네모 그대로(테두리 = 끝) */
  function drawLava(zn) {
    const fade = clamp(zn.t / 0.5, 0, 1);
    const x0 = zn.x - zn.w / 2, x1 = zn.x + zn.w / 2, z0 = zn.z - zn.len / 2, z1 = zn.z + zn.len / 2;
    if (z1 < view.camZ + 1.6) return;
    drawBattleLavaFloor(ctx,view,zn,time,reduce);
    if (reduce) return;
    const A = zn.w * zn.len * (0.4 + 0.6 * fade);
    const rx = () => x0 + 0.2 + Math.random() * Math.max(0.01, zn.w - 0.4), rz = () => z0 + 0.2 + Math.random() * Math.max(0.01, zn.len - 0.4);
    for (let k = 0, n = beats(Math.round(1.2 * A)); k < n; k++) { const px = rx(), pz = rz(); part(px, 0.05, pz, 0, 0.9 + Math.random() * 0.6, 0, 0.3, LAVA_COL.bub[k % 3], Math.random() < 0.4 ? 2 : 1, 5); }   // 부글: 튀어 오르다 떨어지는 방울
    for (let k = 0, n = beats(Math.round(0.25 * A)); k < n; k++) part(rx(), 0.3, rz(), (Math.random() - 0.5) * 0.3, 0.7 + Math.random() * 0.4, 0, 1.1 + Math.random() * 0.5, '#3A3030', 1, -0.3, 'smoke');   // 검은 연기
    for (let k = 0, n = beats(Math.round(0.3 * A)); k < n; k++) part(rx(), 0.15, rz(), (Math.random() - 0.5) * 0.2, 0.8 + Math.random() * 0.5, 0, 0.4, FIRE_COL.lo, 1, -0.8, 'flick');   // 드문 불꽃 혀(탄다는 것)
  }
  /* 이 좀비가 지금 불 지대 안에 있나(core의 타는 규칙과 같다 — 가운데가 네모 안): 타는 동안은 흰 번쩍임 대신 몸에 불꽃 */
  function inFireAt(s, x, z) {
    if (s.flames) for (const zn of s.flames) if (Math.abs(x - zn.x) < zn.w / 2 && Math.abs(z - zn.z) < zn.len / 2) return true;
    for(const a of s.battleFlameZones??[]) if(s.t>=a.from && (x-a.x)**2+(z-a.z)**2<=a.radius**2) return true;
    return false;
  }

  /* ---------- 바닥 표시(조준 띠·그림자·독침 예고·내려찍기 구역·고리) ---------- */
  /* 가속 발판(46.1): 판(트리거 줄 z 앞 2.4m) 위 셰브런이 앞으로 흐르는 빛, 가속이 이어지는 길(len m)의 가장자리 점선 */
  function groundPar(xn0, xn1, zn, xf0, xf1, zf) {   // 땅 위 평행사변형: 가까운 변 xn0~xn1(zn), 먼 변 xf0~xf1(zf)
    zn = Math.max(zn, view.camZ + 1.5);
    if (zf <= zn || !project(view, xn0, 0.02, zn)) return;
    const aL = P.x, ay = P.y; project(view, xn1, 0.02, zn); const aR = P.x;
    if (!project(view, xf0, 0.02, zf)) return;
    const bL = P.x, by = P.y; project(view, xf1, 0.02, zf);
    trap(aL, aR, ay, bL, P.x, by);
  }
  function drawPad(o, qz) {
    const x0 = Math.max(o.x0, -ROAD), x1 = Math.min(o.x1, ROAD);
    if (o.z + o.len < qz - 2 || o.z - qz > view.far) return;
    const a = project(view, (x0 + x1) / 2, 0, o.z) ? fadeIn(P.d) : 1;
    if (!a) return;
    ctx.globalAlpha = 0.55 * a;
    ctx.fillStyle = PAD_COL.base;
    groundQuad(x0 + 0.05, x1 - 0.05, o.z - 3.4, o.z + 0.2, 0.015);
    ctx.globalAlpha = a;
    const n = Math.max(1, Math.round((x1 - x0) / 2.2)), w = (x1 - x0) / n, ph = (time * 3) % 1;
    for (let k = 0; k < 3; k++) {
      const zc = o.z - 3.1 + k * 1.05, hot = ((k / 3 + 1 - ph) % 1) < 0.34;
      ctx.fillStyle = hot ? PAD_COL.hot : PAD_COL.chev;
      for (let i = 0; i < n; i++) {
        const cx = x0 + w * (i + 0.5), hw = w * 0.34, th = 0.3;
        groundPar(cx - hw, cx - hw + th, zc, cx - th / 2, cx + th / 2, zc + 0.85);   // 왼팔 /
        groundPar(cx + hw - th, cx + hw, zc, cx - th / 2, cx + th / 2, zc + 0.85);   // 오른팔 \
      }
    }
    // 가속이 이어지는 길: 가장자리 점선(2m마다)
    ctx.fillStyle = PAD_COL.edge;
    ctx.globalAlpha = 0.5 * a;
    for (let z = o.z + 1; z < o.z + o.len; z += 2) {
      if (z < qz - 3) continue;
      if (x0 > -ROAD + 0.1) groundQuad(x0 - 0.08, x0 + 0.08, z, z + 0.9, 0.015);
      if (x1 < ROAD - 0.1) groundQuad(x1 - 0.08, x1 + 0.08, z, z + 0.9, 0.015);
      if (x0 <= -ROAD + 0.1 && x1 >= ROAD - 0.1) { groundQuad(-ROAD + 0.1, -ROAD + 0.26, z, z + 0.9, 0.015); groundQuad(ROAD - 0.26, ROAD - 0.1, z, z + 0.9, 0.015); }
    }
    ctx.globalAlpha = 1;
  }
  function drawFallingRock(x,y,scale){
    const h=Math.max(1,scale*WORLD_H.boulder);
    if(!fieldArt.sprite(ctx,'rock',x,y,h*1.15,h))
      atlas.draw(ctx,'boulder',0,x,y,0,'',projectedScale(h/15,0.5));
  }
  function drawProjectedTrap(s,p){
    // Distinguish ground hazards from collectible crates. The warning/activation visuals use
    // the existing BR telegraph pass, never an estimated time-to-impact.
    if(!project(view,(p.x0+p.x1)*0.5,0.01,p.z))return;
    const a=fadeIn(P.d);if(!a)return;
    ctx.globalAlpha=a;
    if(p.kind==='rock'){
      ctx.fillStyle='rgba(44,31,30,.35)';ellipse(P.x,P.y,Math.max(1,P.s*0.55),Math.max(1,P.s*0.19));
      drawFallingRock(P.x,P.y,P.s*0.7);
    }else{
      const h=Math.max(1,P.s*WORLD_H.landmine),lit=((time*3+p.id)|0)&1;
      if(!fieldArt.sprite(ctx,'mine',P.x,P.y,h*2.5,h))
        atlas.draw(ctx,'landmine',lit?0:1,P.x,P.y,lodStep(lodMine,p.id,h/5,STEPS3));
      else if(lit){ctx.fillStyle='#FF8662';ctx.fillRect(Math.round(P.x),Math.round(P.y-h*0.65),1,1);}
    }
    ctx.globalAlpha=1;
  }
  function drawDecals(s, bio, qx, lag, R) {
    const q = sq;   // 카메라와 같은 시간축의 분대(R4)
    // 폭발 드럼통의 폭발 반경(맨 아래 — 분대 그림자·독침 고리가 위에). 지나친 통은 더 못 쏘므로 그리지 않는다
    for (const p of s.props) if (p.kind === 'drum' && p.alive && !p.passed) drawBlastZone(s, p);
    if (s.pads) for (const o of s.pads) drawPad(o, q.z);
    if (q.n > 0) {
      // 가속 중(46.1): 발밑 호박빛 + 양옆으로 흘러 지나가는 속도선
      if (s.squad.boost && (s.phase === 'run') && project(view, qx, 0.02, q.z)) {
        glow(P.x, P.y, (R + 1) * P.s, (R + 1) * P.s * 0.4, PAD_COL.chev, 0.3 + 0.1 * Math.sin(time * 20));
        if (!reduce) for (let i = beats(28); i > 0; i--) { const sd = Math.random() < 0.5 ? -1 : 1; part(qx + sd * (R + 0.4 + Math.random() * 1.6), 0.15 + Math.random() * 1.2, q.z + 4 + Math.random() * 6, 0, 0, 0, 0.22, Math.random() < 0.5 ? '#FFFFFF' : PAD_COL.hot, 1, 0, 'streak'); }
      }
      // 그림자 = 현재 그리는 병사의 발밑; 충돌/스킬 범위는 R을 따로 사용.
      squadContactShadows(bio, qx);
      // 총구 빛: 쏘는 동안 분대 앞 땅이 무기 단계 색으로 깜박인다(2단계부터 더 밝고 넓다)
      if ((s.phase === 'run' || s.phase === 'arena') && s.t > 0 && project(view, qx, 0.02, q.z + SQUAD_DEPTH * R + 0.9)) {
        const tr = sq.tier | 0, gold = s.hero && s.hero.id === 'mungchi' && s.hero.act > 0;
        glow(P.x, P.y, (R + 0.7 + tr * 0.15) * P.s, (0.55 + tr * 0.08) * P.s, gold ? GOLD_BULLET : WTIER[tr] || WTIER[0], (0.2 + tr * 0.06) * (f60 & 2 ? 1 : 0.6));
      }
      // 영웅 스킬이 켜진 동안: 분대 발밑이 영웅 색으로 빛나고 고리가 0.5초마다 번진다
      if (s.hero && s.hero.act > 0 && s.phase !== 'won' && s.phase !== 'lost' && project(view, qx, 0.02, q.z)) {
        const hc = SKILL_LINE[s.hero.id] || '#FFFFFF';
        const left = s.hero.T > 0 ? Math.max(0, Math.min(1, s.hero.act / s.hero.T)) : 1;   // 남은 시간만큼 밝다(끝나 가면 옅어지고, 마지막 1초는 깜박)
        const blink = s.hero.act < 1 && (f60 & 4) ? 0.4 : 1;
        const own = bg3Fx && heroVfx.ownsCast(s.hero.id);   // 자기 연출이 있는 영웅은 남은 시간 고리만 두고 번짐·퍼지는 고리는 뺀다
        if (!own) glow(P.x, P.y, (R + 1.5) * P.s, (R + 1.5) * P.s * 0.42, hc, (0.18 + 0.32 * left + 0.12 * Math.sin(time * 9)) * blink);
        // 발밑 고리 게이지: 남은 시간만큼 고리가 이어진다(글자 없이)
        if (P.s > 2) {
          ctx.fillStyle = hc;
          const rx = (R + 1.1) * P.s, ry = rx * 0.4, n = 24, on = Math.ceil(n * left);
          for (let i = 0; i < on; i++) { const an = -Math.PI / 2 + (i / n) * 6.283; ctx.fillRect(Math.round(P.x + Math.cos(an) * rx), Math.round(P.y + Math.sin(an) * ry), 2, 1); }
        }
        if (!own && !reduce) for (let k = beats(2); k > 0; k--) ring(qx, q.z, 0.3, R + 1.3, 0.45, hc, { follow: 'sq' });
        if (s.hero.id === 'mungchi' && !lowFx() && Math.random() < 0.25) part(qx + (Math.random() - 0.5) * 2 * R, 0.3, q.z + (Math.random() - 0.5) * R, 0, 1.8 + Math.random(), q.vz || 0, 0.6, GOLD_BULLET, 1, -0.5, 'star');
      }
      drawTroopBoost(s, qx, q, R);
      // 희귀 강화가 켜진 순간들(글자 없이): 신바람(잡으면 잠깐 연사) = 노란 고리가 빠르게 번지고 발밑이 노랗게,
      // 뜨거운 기운(불 위에서 연사) = 주황 열기가 피어오른다. 강화가 겹칠수록 밝고 잦다
      if ((s.phase === 'run' || s.phase === 'arena') && project(view, qx, 0.02, q.z)) {
        const live = s.squad;
        if (live.rushT > s.t) {
          const k = enhK(s, 'rapid');
          glow(P.x, P.y, (R + 0.8) * P.s, (R + 0.8) * P.s * 0.4, '#FFE38A', Math.min(0.6, 0.25 * k));
          if (!reduce) for (let i = beats(4 * k); i > 0; i--) ring(qx, q.z, R * 0.6, R + 0.6, 0.25, '#FFE38A', { follow: 'sq' });
        }
        if (enhN(s, 'flame', 'r') && s.flames && inFireAt(s, live.x, live.z)) {
          const k = enhK(s, 'flame');
          glow(P.x, P.y, (R + 0.8) * P.s, (R + 0.8) * P.s * 0.4, '#FF9F43', Math.min(0.6, 0.25 * k));
          if (!lowFx()) for (let i = beats(6 * k); i > 0; i--) part(qx + (Math.random() - 0.5) * 2 * R, 0.4, q.z + (Math.random() - 0.5) * R, 0, 1.5 + Math.random(), q.vz || 0, 0.5, Math.random() < 0.5 ? '#FFB347' : '#FF7A45', 1, -0.6);
        }
      }
    }
    drawCracks(time - prevTime);
    // 불 지대(화염병 — 무한모드 4단계): 독침 고리·웅덩이·내려찍기 띠보다 아래층(피해야 할 예고가 불에 가리지 않게)
    if (s.flames) for (const zn of s.flames) drawFire(zn);
    if(s.bossCorrosion?.length){
      ctx.save();
      // Solid union: overlapping strips never imply a stronger penalty.
      ctx.fillStyle='#76468c';
      for(const z of s.bossCorrosion)groundQuad(z.x0,z.x1,z.z0,z.z1,.017);
      ctx.restore();
    }
    for(const area of s.battleFlameZones??[]) drawBattleFlame(area,s.t);
    for(const area of s.enemyFireZones??[]) drawBattleEnemyFire(ctx,view,area,s.t,reduce);
    for (const sp of s.spits) {
      if (!project(view, sp.x, 0.02, sp.z)) continue;
      const k = clamp(1 - (sp.t + lag) / (sp.T || 1), 0, 1);
      const sc = sp.shell ? '#FF5A36' : '#B9F25B';   // 81절 포탄은 빨간 고리
      ctx.fillStyle = sc;
      ctx.globalAlpha = 0.22 + 0.3 * k;
      // 그리는 고리 = 맞는 폭(±SPIT_R — 보스 독침 범위 강화면 sp.r)
      const sr = sp.r || SPIT_R;
      ellipse(P.x, P.y, sr * P.s, sr * P.s * 0.38);
      ctx.globalAlpha = 1;
      ctx.fillStyle = sp.shell ? '#FFE2B0' : '#E8FFB0';
      ellRing(P.x, P.y, Math.max(2, sr * P.s * (1 - k)), Math.max(1, sr * P.s * 0.38 * (1 - k)), 1);
      ctx.fillStyle = sc;
      ellRing(P.x, P.y, sr * P.s, sr * P.s * 0.38, 1);
    }
    if (s.rocks) for (const o of s.rocks) {   // 78절 낙석: 그림자가 커진다(st 1) → 떨어진 돌(st 2)
      if (o.st === 0 || !project(view, o.x, 0.02, o.z)) continue;
      const rr = (TRAP3.rock.r) * P.s;
      if (o.st === 1) {
        const k = clamp(1 - (o.t - s.t - lag) / TRAP3.rock.warn, 0, 1);
        ctx.fillStyle = '#2B1D2E'; ctx.globalAlpha = 0.25 + 0.4 * k;
        ellipse(P.x, P.y, Math.max(1, rr * (0.3 + 0.7 * k)), Math.max(1, rr * 0.38 * (0.3 + 0.7 * k)));
        ctx.globalAlpha = 1; ctx.fillStyle = (time * 6 | 0) & 1 ? '#FF5A36' : '#FFB347'; ellRing(P.x, P.y, rr, rr * 0.38, 1);   // 94절: 끝이 깜박인다(위험)
        const u = clamp((k - 0.55) / 0.45, 0, 1);   // 94절: 예고의 끝 0.45초 동안 하늘에서 떨어진다(빨라지며)
        if (u > 0 && project(view, o.x, 9 * (1 - u * u), o.z)) drawFallingRock(P.x,P.y,P.s);
      } else {
        drawFallingRock(P.x,P.y+2,P.s);
      }
    }
    if (s.mines) for (const m of s.mines) {   // 81절 지뢰: 납작한 원판 + 깜박이는 빨간 점
      if (!m.alive || !project(view, m.x, 0.02, m.z)) continue;
      const lit = ((time * 3 + m.id) | 0) & 1;
      const mh=Math.max(1,P.s*WORLD_H.landmine);
      if(!fieldArt.sprite(ctx,'mine',P.x,P.y+2,mh*2.5,mh)) atlas.draw(ctx, 'landmine', lit ? 0 : 1, P.x, P.y + 2, lodStep(lodMine, m.id, (P.s * WORLD_H.landmine) / 5, STEPS3));
      else if(lit) { ctx.fillStyle='#FF8662'; ctx.fillRect(Math.round(P.x),Math.round(P.y+1-mh*0.65),1,1); }
      if (lit && !reduce && P.s > 20) { ctx.fillStyle = 'rgba(255,90,54,.35)'; ellipse(P.x, P.y - 4, 3, 2); }
    }
    if (s.winds) for (const w of s.winds) {   // 81절 옆바람 판: 미는 쪽으로 흐르는 하늘빛 화살
      for (let z = w.z + 1; z < w.z + w.len; z += 3) for (let x = -4; x <= 4; x += 2) {
        const u = ((time * 1.5 + (x + 4) / 8) % 1) * Math.sign(w.v);
        if (!project(view, x + u, 0.03, z)) continue;
        const d = Math.sign(w.v), a = Math.max(2, 0.3 * P.s);
        ctx.fillStyle = '#8FD3FF'; ctx.globalAlpha = 0.45;
        ctx.fillRect(Math.round(P.x - a), Math.round(P.y), Math.round(2 * a), 1);
        ctx.fillRect(Math.round(P.x + d * a - (d > 0 ? 1 : 0)), Math.round(P.y - 1), 1, 3);
        ctx.globalAlpha = 1;
      }
    }
    if (s.pools) for (const pl of s.pools) {
      if (pl.brToxic) { drawBattleToxicPool(ctx, view, pl, time, lag, fieldArt, reduce); continue; }
      if (!project(view, pl.x, 0.02, pl.z)) continue;
      const poolRadius = pl.radius ?? POOL_R;
      const rx = poolRadius * P.s, ry = poolRadius * P.s * 0.38;
      if (pl.t > 0) {
        // 예고: 테두리 = 해로워질 폭(±POOL_R), 안에서 보라 얼룩이 차오른다(다 차면 해롭다) — 밟고 지나가 버린 것은 흐리게
        const k = clamp(1 - (pl.t - lag) / (pl.T || 1), 0, 1);
        ctx.fillStyle = '#B26BFF';
        ctx.globalAlpha = pl.hit ? 0.12 : 0.18 + 0.2 * k;
        ellipse(P.x, P.y, Math.max(1, rx * k), Math.max(1, ry * k));
        ctx.globalAlpha = pl.hit ? 0.35 : 1;
        ctx.fillStyle = (((time * 10) | 0) & 1) ? '#F1DCFF' : '#B26BFF';
        ellRing(P.x, P.y, rx, ry, 1);
        ctx.globalAlpha = 1;
      } else {
        // 해로운 웅덩이: 짙은 보라 + 밝은 테두리 + 보글거리는 방울. 이미 밟았거나 곧 사라지면 흐려진다
        const fade = pl.hit ? 0.3 : Math.min(1, pl.life / 0.6);
        ctx.globalAlpha = 0.62 * fade;
        ctx.fillStyle = '#6B2FB8'; ellipse(P.x, P.y, rx, ry);
        ctx.globalAlpha = 0.8 * fade;
        ctx.fillStyle = '#B26BFF'; ellipse(P.x, P.y, rx * 0.62, ry * 0.62);
        if(fieldArt.has('zone-poison')&&rx>0&&ry>0){
          ctx.save();ctx.beginPath();ctx.ellipse(P.x,P.y,rx,ry,0,0,Math.PI*2);ctx.clip();
          ctx.globalAlpha=0.76*fade;fieldArt.fill(ctx,'zone-poison',P.x-rx,P.y-ry,rx*2,ry*2);ctx.restore();
        }
        ctx.globalAlpha = fade;
        ctx.fillStyle = '#E5C8FF'; ellRing(P.x, P.y, rx, ry, 1);
        if (!pl.hit) {
          ctx.fillStyle = '#F1DCFF';
          for (let i = 0; i < 3; i++) {
            const u = (time * 1.6 + i * 0.37 + (pl.id % 7) * 0.13) % 1;
            ctx.fillRect(Math.round(P.x + (((pl.id * 5 + i * 11) % 9) / 4 - 1) * rx * 0.55), Math.round(P.y - u * 5), 1, 1);
          }
        }
        ctx.globalAlpha = 1;
      }
    }
    const b = s.boss;
    // 보스가 쓰러지면 예고를 그리지 않는다. 내려찍기는 빨강, 돌진(93절)은 주황 — 같은 꼴(분대 ~ 보스 발까지 칸 띠 + 행진하는 화살표)
    if (b && b.slam && b.hp > 0) laneBand(q, b, b.slam, clamp(1 - b.slam.t / b.slam.T, 0, 1), BAND_COL.slam);
    else if (b && b.dash && b.hp > 0) laneBand(q, b, b.dash, b.dash.go ? 1 : clamp(1 - b.dash.t / b.dash.T, 0, 1), BAND_COL.charge, b.dash.go);
    if (b && b.clash && time - stompT < 0.22) {
      // 짓밟기: 길 전체(분대 뒤 끝 ~ 보스 발)가 잠깐 밝아진다 — 옆으로 비켜 서 있어도 맞는 까닭이 보이게
      ctx.fillStyle = '#FFF1DE';
      ctx.globalAlpha = 0.22 * (1 - (time - stompT) / 0.22);
      groundQuad(-ROAD, ROAD, q.z - SQUAD_DEPTH * radius(q.n) - 0.4, b.z + 0.3, 0.025);
      ctx.globalAlpha = 1;
    }
    // 독안개(변이): 길 가장자리(가운데에서 FOG_X m 밖)가 초록으로 깔리고 천천히 일렁인다 — 닿으면 병력이 준다(core.fogUpdate).
    // 57.6: 의무병 '방역'으로 받는 단계가 0이어도(1단계 독안개) 안개는 그대로 깔린다 — 쌓인 단계(mutRaw)로 그리고, 병력은 받는 단계(mutLv)만큼만 준다
    if (mutRaw(s, 'fog') && (s.phase === 'run' || s.phase === 'arena')) {
      ctx.fillStyle = '#7CD26A';
      ctx.globalAlpha = 0.2 + 0.08 * Math.sin(time * 2.4);
      // 39.4: 칸막이 구간(행운 길·미로)에는 독안개가 없다 — 그 구간을 비워 그린다
      const fz0 = q.z - 6, fz1 = q.z + 70, cuts = (s.lanes || []).filter((l) => l.z1 > fz0 && l.z0 < fz1).sort((a, b) => a.z0 - b.z0);
      let za = fz0;
      for (const l of [...cuts, { z0: fz1, z1: fz1 }]) {
        const zb = Math.min(fz1, l.z0);
        if (zb > za) { groundQuad(-ROAD, -FOG_X, za, zb, 0.03); groundQuad(FOG_X, ROAD, za, zb, 0.03); }
        za = Math.max(za, l.z1);
      }
      ctx.globalAlpha = 1;
      // 방역이 막는 안개(받는 단계 0) 안에 서 있으면: 안개 쪽 분대 끝에 하늘빛 반짝임이 튄다 — 안개는 보이지만 병력이 안 준다는 것이 보이게
      if (!mutLv(s, 'fog') && Math.abs(q.x) > FOG_X && !laneAt(s, q.z)) {
        const Rq = radius(Math.max(1, q.n)), side = Math.sign(q.x) || 1;
        for (let k = beats(14); k > 0; k--) part(q.x + side * Rq * (0.6 + Math.random() * 0.5), 0.3 + Math.random() * 1.2, q.z + (Math.random() - 0.5) * Rq, side * 0.6, 1.6 + Math.random(), 0, 0.5, Math.random() < 0.5 ? '#BFF3FF' : '#FFFFFF', 1, 0);
      }
    }
    if (s.divs) for (const d of s.divs) drawDivider(d);
    if (s.lanes) for (const l of s.lanes) drawLaneWalls(l);   // 칸막이 구간(22절)
    for (const c of scorches) {
      if (!c.on) continue;
      if (!project(view, c.x, 0.02, c.z)) continue;
      ctx.fillStyle = '#1A1210';
      ctx.globalAlpha = 0.5 * (1 - c.t / c.T);
      ellipse(P.x, P.y, c.r * P.s, c.r * P.s * 0.36);
      ctx.globalAlpha = 1;
    }
    for (const r of rings) {
      if (!r.on) continue;
      if (!project(view, r.follow === 'sq' ? qx : r.follow ? heroDrawX(s, qx, radius(Math.max(1, q.n))) : r.x, 0.03, r.follow === 'sq' ? q.z : r.follow ? heroDrawZ(s, q, radius(Math.max(1, q.n))) : r.z)) continue;
      const u = r.t / r.dur;
      const rr = r.r0 + (r.r1 - r.r0) * Math.sqrt(u);
      ctx.fillStyle = r.c;
      ctx.globalAlpha = u > 0.7 ? 0.5 : 1;
      ellRing(P.x, P.y, rr * P.s, rr * P.s * 0.36, r.thick);
      ctx.globalAlpha = 1;
    }
  }

  /* 병종 등장 강화 중(100·500·1000명): 발밑 금빛 + 남은 시간만큼 이어지는 굵은 고리 + 솟는 불티. 마지막 1초는 깜박인다.
     영웅 스킬 고리(R + 1.1)보다 바깥이라 함께 켜져도 겹치지 않는다. 움직임 줄이기에서는 깜박임·불티 없이 고리만 */
  function drawTroopBoost(s, qx, q, R) {
    const m = troopBoost(s);
    if (!m || !project(view, qx, 0.02, q.z)) return;
    const {rank, seconds} = troopPromotionTier(m.promotion.threshold), left = clamp(m.left / seconds, 0, 1);
    const dim = !reduce && m.left < 1 && (f60 & 4) ? 0.35 : 1, look = BOOST_SHOT[rank];
    glow(P.x, P.y, (R + 1.7) * P.s, (R + 1.7) * P.s * 0.42, look.glow, (0.5 + rank * 0.08 + (reduce ? 0 : 0.1 * Math.sin(time * 10))) * dim);
    const rx = (R + 1.5) * P.s, ry = rx * 0.4, n = 40, on = Math.ceil(n * left);
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < on; i++) {
      const a = -Math.PI / 2 + (i / n) * 6.283, x = Math.round(P.x + Math.cos(a) * rx), y = Math.round(P.y + Math.sin(a) * ry);
      ctx.globalAlpha = dim;
      if (pass) { ctx.fillStyle = i === on - 1 ? '#FFFFFF' : GOLD_BULLET; ctx.fillRect(x - 1, y - 1, 3, 2); }
      else { ctx.fillStyle = OUT; ctx.fillRect(x - 2, y - 2, 5, 4); }
    }
    ctx.globalAlpha = 1;
    if (!reduce) for (let i = beats(8 + rank * 4); i > 0; i--) {
      const a = Math.random() * 6.283;
      part(qx + Math.cos(a) * (R + 0.4), 0.2, q.z + Math.sin(a) * (R + 0.2), 0, 2.4 + Math.random() * 1.6, q.vz || 0, 0.55, i & 1 ? '#FFF3B0' : GOLD_BULLET, i % 3 ? 1 : 2, -0.6);
    }
  }

  /* 분리대(무한모드 갈림길): 코(z0)에서 FORK_TAPER m 동안 노란 빗금 쐐기(여기서 몸이 가운데에서 밀려난다), 그 뒤 끝(z1)까지 콘크리트 턱.
     턱은 2m 토막으로 그려 노랑·검정 경고 띠가 번갈아 보인다 — 멀리서도 '여기부터 못 넘어간다'가 읽히게 */
  /* 칸막이 구간(22절): 칸막이 둘(LANE_X) — 열린 곳(open)은 비우고 바닥에 초록 화살표 띠. 행운 길은 금빛, 미로는 회색 띠 */
  function drawLaneWalls(l) {
    const zN = view.camZ + 1.5, zF = view.camZ + view.zFar;
    if (l.z1 < zN || l.z0 > zF) return;
    const top = l.k === 'luck' ? '#7CFF8A' : '#FFD84A';
    for (let di = 0; di < 2; di++) {
      const x = LANE_X[di];
      const gaps = l.open.filter((o) => o[0] === di && o[2] > l.z0 && o[1] < l.z1);
      // 59절: 열린 곳은 짧다(4m) — 2m 토막으로 반올림하지 않고 열린 길이 그대로 비우고, 그 자리 바닥에 초록 띠(가장자리까지 꽉)
      for (const o of gaps) {
        const a = Math.max(l.z0, o[1]), b = Math.min(l.z1, o[2]);
        if (b < zN || a > zF) continue;
        ctx.fillStyle = '#3FE07A'; groundQuad(x - 0.55, x + 0.55, a, b, 0.015);
      }
      for (let z = l.z0, i = 0; z < l.z1; z += 2, i++) {
        const z2 = Math.min(l.z1, z + 2);
        if (z2 < zN || z > zF) continue;
        // 토막에서 열린 곳을 뺀 조각들(열린 곳이 토막 가운데면 둘)
        let pcs = [[z, z2]];
        for (const o of gaps) pcs = pcs.flatMap(([a, b]) => (o[2] <= a || o[1] >= b ? [[a, b]] : [[a, o[1]], [o[2], b]].filter(([u, v]) => v - u > 0.05)));
        const nose = Math.min(1, (z - l.z0) / FORK_TAPER + 0.25);
        for (const [a, b] of pcs) {
          ctx.fillStyle = '#2A2E3A'; groundQuad(x - 0.3 * nose, x + 0.3 * nose, a, b, 0.02);
          ctx.fillStyle = '#7C8494'; groundQuad(x - 0.22 * nose, x + 0.22 * nose, a, b, 0.3);
          ctx.fillStyle = i & 1 ? '#2A2E3A' : top; groundQuad(-0.17 * nose + x, x + 0.17 * nose, a, b, 0.6);
        }
      }
    }
  }
  function drawDivider(d) {
    const zN = view.camZ + 1.5, zF = view.camZ + view.zFar;
    if (d.z1 < zN || d.z0 > zF) return;
    const zf = d.z0 + FORK_TAPER;
    // 쐐기: 코에서 턱까지 점점 넓어지는 빗금
    for (let k = 0; k < 4; k++) {
      const a = d.z0 + (k * FORK_TAPER) / 4, b = a + FORK_TAPER / 8, w = 0.08 + 0.1 * k;
      if (b < zN || a > zF) continue;
      ctx.fillStyle = '#FFD84A';
      groundQuad(-w, w, a, b, 0.02);
    }
    for (let z = zf, i = 0; z < d.z1; z += 2, i++) {
      const z2 = Math.min(d.z1, z + 2);
      if (z2 < zN || z > zF) continue;
      ctx.fillStyle = '#2A2E3A'; groundQuad(-0.34, 0.34, z, z2, 0.02);            // 바닥 그림자
      ctx.fillStyle = '#7C8494'; groundQuad(-0.26, 0.26, z, z2, 0.3);             // 옆면
      ctx.fillStyle = i & 1 ? '#2A2E3A' : '#FFD84A'; groundQuad(-0.2, 0.2, z, z2, 0.6);   // 윗면 경고 띠
    }
  }

  /* ---------- 충돌 크기 보기(?hitbox=1 또는 __squad.hitbox = true) ----------
     core.hitShapes(s)가 돌려주는, 시뮬레이션이 실제로 재는 모양을 땅 위에 1px 선으로 그린다(그림과 같은 시간축으로 보간).
     분대 몸(하늘색)과 겹치면 맞는다: 적·톱날(분홍 타원), 벽·장갑문·상자·철창(주황 선 — 분대 앞 끝이 닿는 순간 옆으로 겹치면), 독침(연두 선 —
     떨어지는 순간), 보스 몸통(노랑 — 이 띠를 지나는 총알만 피해)·맞붙는 선(빨강), 드럼통(빨간 선)과 그 폭발 반경(주황 원). 색은 모듈 위 HB_COL.
     분대 가운데 세로선 = 게이트 칸을 고르는 점 */
  function hbLine(x0, z0, x1, z1) {
    if (!project(view, x0, 0.03, z0)) return;
    const ax = P.x, ay = P.y;
    if (!project(view, x1, 0.03, z1)) return;
    pline(ax, ay, P.x, P.y);
  }
  // Draw the runtime's exact world-space outline, not a legacy pattern estimate.
  /* 예고와 맞는 순간을 눈으로 나눈다(그리기만 — 모양·시각은 런타임 값 그대로, 판정·AI에 쓰지 않는다).
     예고 중: 옅은 바탕 + 깜빡이는 테두리(맞을 때가 가까울수록 빨리) + 안쪽에서 테두리까지 차오르는 채움 — 다 차면 그 순간 맞는다.
     맞는 순간(at, 늦게 닿는 공격은 judgeAt): 흰빛 → 빨강으로 번쩍이며 사라지는 같은 모양, 분대가 안에 있으면 화면이 붉게 번쩍·흔들림.
     도중에 취소된 예고(경직·페이즈 전환·보스 처치)는 번쩍이지 않고 그냥 사라진다 */
  const teleKey = t => t.source + '|' + t.kind + '|' + t.at + '|' + t.ox + '|' + t.oz + '|' + t.x + '|' + t.z;
  function telePath(poly, y) {
    const p = [];
    for (const [x, z] of poly) { if (!project(view, x, y, z)) return null; p.push([P.x, P.y]); }
    ctx.beginPath();
    for (let i = 0; i < p.length; i++) if (i === 0) ctx.moveTo(p[i][0], p[i][1]); else ctx.lineTo(p[i][0], p[i][1]);
    ctx.closePath();
    return p;
  }
  function drawBattleFlame(area, now) {
    drawBattleAllyFire(ctx,view,area,now,reduce);
  }
  function teleEdge(poly) { for (let i = 0; i < poly.length; i++) hbLine(...poly[i], ...poly[(i + 1) % poly.length]); }
  function inPoly(poly, x, z) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, zi] = poly[i], [xj, zj] = poly[j];
      if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
    }
    return c;
  }
  // The crest travels down each warned lane. Its tip meets the squad on the hit tick.
  const beatArt = {
    corner: ['#FFD07A',[24,48,126,12,24,48,96,64]],
    patrol: ['#99EAFF',[24,90,60,255,255,60,90,24]],
    forget: ['#E5AEFF',[60,126,219,255,24,24,60,0]],
    overwork: ['#FFB954',[8,12,78,110,255,219,153,126]],
    rewind: ['#FFD864',[60,102,219,189,189,219,102,60]],
    spotlight: ['#FFB4E1',[24,24,255,126,60,126,102,66]],
  };
  // Project the devices into their lanes. Draw underneath warning fills and actors.
  function drawCounter(s) {
    const c = s.boss?.counter;
    if (!c || s.phase !== 'arena' || s.boss.dead) return;
    const z = s.squad.z, ink = '#132139', ice = '#70EBFF', mint = '#6CFFBF', gold = '#FFDC69';
    const stamp = (x, color, glyph, amount, dz = 3.4) => {
      if (!project(view, x, 0.04, z + dz)) return;
      const size = Math.max(1, Math.round(2.7 / cssPer * pixelScale) / pixelScale);
      ctx.save();
      ctx.translate(Math.round(P.x), Math.round(P.y));
      ctx.scale(size, size);
      const tile = (r, col) => {
        ctx.fillStyle = col;
        ctx.fillRect(-r, 2-r, 2*r, 2*r-4);
        ctx.fillRect(2-r, -r, 2*r-4, 2*r);
        ctx.fillRect(1-r, 1-r, 2*r-2, 2*r-2);
      };
      tile(8, ink); tile(7, color); tile(6, '#1C3552');
      ctx.fillStyle = color;
      glyph.forEach((bits,i) => {
        for(let j=0;j<8;j++) if(bits & (128>>j)) ctx.fillRect(j-4,i-4,1,1);
      });
      if (amount !== undefined) {
        ctx.fillStyle=ink;ctx.fillRect(-10,9,20,4);
        ctx.fillStyle=color;ctx.fillRect(-9,10,Math.round(18*amount),2);
      }
      ctx.restore();
    };
    ctx.save();
    if (c.kind==='intermission') {
      ctx.fillStyle='#77FFCA33';
      groundQuad(c.x-1.48,c.x+1.48,z-1,z+13);
      stamp(c.x,mint,[24,60,126,219,24,24,24,24]);
    } else if (c.kind==='barrage') {
      if (c.theme && beatArt[c.theme]) {
        const [color, glyph] = beatArt[c.theme], dz = reduce ? 5 : 14*(1-c.progress);
        for (const t of s.newTelegraphs ?? []) {
          if (t.source!=='boss' || t.kind!=='lane') continue;
          ctx.fillStyle=color;
          for (let i=0;i<3;i++){
            ctx.globalAlpha=.95-i*.25;
            const half=1.4-i*.22, front=z+dz+i*.42;
            groundQuad(t.ox-half,t.ox+half,front,front+.22);
          }
          ctx.globalAlpha=1;
          if (!c.march) stamp(t.ox,color,glyph,undefined,dz+1.6);
        }
      }
      // The chevrons stay in the current opening until the wall has passed.
      ctx.fillStyle='#77FFCA33';
      groundQuad(c.x-1.48,c.x+1.48,z-1,z+13);
      for (let i=0;i<3;i++) {
        const at=z+4+i*1.25;
        ctx.fillStyle=reduce||i===2-Math.floor(c.progress*3)?'#C0FFE0':'#5DE8BE';
        for (const side of [-1,1]) for(let j=0;j<5;j++) {
          const x=c.x+side*j*.16;
          groundQuad(x-.10,x+.10,at-j*.13,at-j*.13+.34);
        }
      }
    } else if (c.kind==='exhausted') {
      ctx.strokeStyle=gold;ctx.lineWidth=2;
      if(traceBattleGroundCircle(ctx,view,s.boss.x,s.boss.z,2.5))ctx.stroke();
    } else if (c.kind==='ice') {
      ctx.fillStyle='#A2EEFF38';
      groundQuad(-ROAD,ROAD,z-1.7,s.boss.z);
      for (const side of [-1,1]) {
        const x=side*c.x, on=side===c.side, color=on?mint:ice;
        ctx.fillStyle=on?'#164770CC':'#6FDFFF88';
        groundQuad(Math.min(x,side*ROAD),Math.max(x,side*ROAD),z-1.7,z+3.5);
        // The fault runs back under the sentry ranks, widening where the squad stepped.
        ctx.beginPath();
        for(let i=0;i<=20;i++){
          const dx=x*(1-i/23)+.32*Math.sin(i*9.8);
          if(project(view,dx,.04,z+(s.boss.z-z)*i/20))ctx.lineTo(P.x,P.y);
        }
        ctx.strokeStyle='#245989';ctx.lineWidth=on?4:2;ctx.stroke();
        ctx.strokeStyle='#DEFAFF';ctx.lineWidth=1;ctx.stroke();
        stamp(x,color,on?[0,1,3,134,204,120,48,0]:[153,90,60,255,255,60,90,153]);
      }
    } else if (c.kind==='spores') {
      const color=c.aligned?mint:'#F1B1FF';
      ctx.fillStyle=c.aligned?'#52FFBC44':'#BF64FF33';
      groundQuad(c.x-.56,c.x+.56,z+3.4,s.boss.z);
      const drift=reduce?0:s.t*.65;
      for(let i=0;i<24;i++){
        const k=(i/24+drift)%1;
        if(!project(view,c.x+.38*Math.sin(i*13+k*9),.18+.16*Math.sin(i),z+3.4+(s.boss.z-z-3.4)*k))continue;
        const size=Math.max(1,Math.round(P.s*(i%3?.12:.23)));
        ctx.fillStyle=i%3?color:'#FFFAE6';ctx.fillRect(Math.round(P.x)-size/2,Math.round(P.y),size,size);
      }
      stamp(c.x,color,[60,126,219,255,126,24,24,60],c.progress);
    } else if (c.kind==='vent') {
      // The second burning drum leaves a steaming fissure in its lane.
      for(let i=0;i<9;i++){
        const x=c.x+.16*Math.sin(5*i),a=z-1+i*.55;
        ctx.fillStyle='#45182A';groundQuad(x-.53,x+.53,a,a+.7);
        ctx.fillStyle=c.aimed?gold:'#FF793C';groundQuad(x-.24,x+.24,a,a+.62);
        const r=(i/9+(reduce?0:s.t*.8))%1;
        if(project(view,x+.24*Math.sin(i*7),r*1.6,a)){
          ctx.fillStyle='#FFF3CAAA';ctx.fillRect(Math.round(P.x),Math.round(P.y),3,3);
        }
      }
      stamp(c.x,c.aimed?gold:'#FFB068',[68,34,68,34,68,0,255,126]);
    } else {
      const color=c.kind==='steam'?ice:c.kind==='shatter'?gold:mint;
      const r=reduce?1.8:1+(1-c.left/.8)*2;
      ctx.strokeStyle=color;ctx.lineWidth=2;ctx.globalAlpha=Math.min(1,c.left*3);
      if(traceBattleGroundCircle(ctx,view,s.boss.x,s.boss.z,r))ctx.stroke();
    }
    ctx.restore();
  }
  // A marching rank is the moving warning, not a separately targetable enemy.
  function drawMarch(s) {
    const c=s.boss?.counter;
    if (!c?.march || s.boss.dead || s.phase!=='arena') return;
    const pose=nativeBandPose({stride:c.progress*2,halt:c.progress>.82},s.t,reduce,reduce);
    const art=foeLook(pose.look) || foeLook('band');
    const dz=reduce?5:14*(1-c.progress);
    for(const t of s.newTelegraphs ?? []){
      if(t.source!=='boss'||t.kind!=='lane')continue;
      for(const offset of [-.76,.76]){
        if(!project(view,t.ox+offset,.04,s.squad.z+dz+.52))continue;
        const x=Math.round(P.x), y=Math.round(P.y);
        if (art) atlas.draw(ctx,art,pose.frame,x,y,0,'',1);
        else {
          const rr=atlas.draw(ctx,'grunt',FR.foe.walk[pose.frame&3],x,y,0,'',1);
          drawBandGear(x,y,rr,{march:{halt:c.progress>.82}});
        }
      }
    }
  }
  function drawBattleTelegraphs(s) {
    const now = s.t;
    if (now < teleT) { teleSeen.clear(); teleHits.length = 0; }   // 새 판·되돌린 판
    teleT = now;
    const live = new Set(), held = [], squadZ = s.squad.z;
    for (const t of s.newTelegraphs ?? []) {
      const k = teleKey(t);
      live.add(k);
      let rec = teleSeen.get(k);
      if (!rec) { rec = { t0: now, tele: t }; teleSeen.set(k, rec); }
      rec.tele = t;
    }
    // 늦게 닿는 보스 장판(독침·불)은 엔진 목록에서 빠진 뒤에도 피해가 들어오는 순간까지 예고를 이어 채운다
    for (const [k, rec] of teleSeen) {
      const t = rec.tele;
      if (live.has(k) || t.source !== 'boss' || t.shape !== 'circle' || !(s.boss?.hp > 0) || s.phase === 'won' || s.phase === 'lost') continue;
      if (now >= t.at - 2 * DT && now < judgedAt(t)) { live.add(k); held.push(t); }
    }
    // 목록에서 빠진 예고: 제때(at) 빠졌으면 맞는 순간, 일찍 빠졌으면 취소
    for (const [k, rec] of teleSeen) {
      if (live.has(k)) continue;
      teleSeen.delete(k);
      const t = rec.tele;
      const mark = t.kind === 'summon' || t.kind === 'light' || t.shape === 'marker' || t.shape === 'single';
      if (mark || now < t.at - 2 * DT) continue;
      // For a boss charge only the actual engine success cue may flash the warning as a hit.
      if (t.source==='boss' && t.kind==='charge' && !(s.bossPatternFired?.[t.pat]>now)) continue;
      const poly = telegraphOutline(visibleTelegraph(t, squadZ));
      if (poly.length < 3) continue;
      teleHits.push({ poly, at: judgedAt(t), done: false });
    }
    for (const t of [...(s.newTelegraphs ?? []), ...held]) {
      if (t.judgeAt < now || (t.hideAt && now >= t.hideAt)) continue;   // 지우기: 표시만 사라지고 판정은 남는다
      const poly = telegraphOutline(visibleTelegraph(t, squadZ));
      if (poly.length < 3) continue;
      const mark = t.kind === 'summon' || t.shape === 'marker' || t.shape === 'single';
      const rec = teleSeen.get(teleKey(t));
      const due = judgedAt(t), span = Math.max(DT, due - rec.t0), u = clamp((now - rec.t0) / span, 0, 1), left = due - now;
      ctx.save();
      if (t.kind === 'light') {   // 조명: 여기가 안전한 칸
        ctx.fillStyle = '#FFE9A0'; ctx.globalAlpha = 0.34 + (reduce ? 0 : 0.1 * Math.sin(now * 9));
        if (telePath(poly, 0.02)) ctx.fill();
        ctx.restore(); ctx.fillStyle = '#FFF6D0'; teleEdge(poly);
        continue;
      }
      if (mark) {
        ctx.fillStyle = '#FFDA68'; ctx.globalAlpha = 0.28;
        if (telePath(poly, 0.02)) ctx.fill();
        ctx.restore();
        teleEdge(poly);
        continue;
      }
      // Keep the charge warning distinguishable from a slam; the telegraph shape is unchanged.
      const charge = t.source === 'boss' && t.kind === 'charge';
      const warnColor = charge ? BAND_COL.charge.fill : '#FF4659';
      ctx.fillStyle = warnColor; ctx.globalAlpha = 0.14;
      if (telePath(poly, 0.02)) ctx.fill();
      // 차오르는 채움: 원은 가운데에서, 선·부채꼴은 보스 쪽에서 바깥으로. 선은 피해가 들어오는 순간 부대에 닿는다
      if (u > 0.02) {
        const grow = telegraphOutline(telegraphFill(t, squadZ, u));
        if (grow.length >= 3) { ctx.fillStyle = charge ? warnColor : '#FF2E48'; ctx.globalAlpha = 0.2 + 0.25 * u; if (telePath(grow, 0.025)) ctx.fill(); }
      }
      ctx.restore();
      // 테두리: 남은 시간이 짧을수록 빨리 깜빡이고 마지막 0.25초는 흰빛으로 켜져 있다
      const per = left > 0.6 ? 0.36 : left > 0.25 ? 0.16 : 0;
      const on = per === 0 || ((now / per) | 0) % 2 === 0;
      ctx.fillStyle = per === 0 ? (charge ? BAND_COL.charge.edge : '#FFF1F3') : on ? warnColor : charge ? BAND_COL.charge.arDark : '#7A1E2A';
      teleEdge(poly);
    }
    // 맞는 순간: 같은 모양이 흰빛으로 번쩍 → 빨강으로 사라진다(0.35초)
    for (let i = teleHits.length - 1; i >= 0; i--) {
      const h = teleHits[i], age = now - h.at;
      if (age < 0) {   // 늦게 닿는 공격: 날아오는 동안은 테두리를 켜 둔다
        ctx.fillStyle = '#FFF1F3'; teleEdge(h.poly); continue;
      }
      if (age > 0.35) { teleHits.splice(i, 1); continue; }
      if (!h.done) {
        h.done = true;
        const q = s.squad;
        if (q.n > 0 && inPoly(h.poly, q.x, q.z)) { screenFlash(0.2, '255,70,60'); shake(0.4); } else shake(0.15);
      }
      const k = age / 0.35;
      ctx.save();
      ctx.fillStyle = k < 0.3 ? '#FFFFFF' : '#FF3A4E';
      ctx.globalAlpha = (1 - k) * 0.6;
      if (telePath(h.poly, 0.03)) ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#FFFFFF'; ctx.globalAlpha = 1 - k; teleEdge(h.poly); ctx.globalAlpha = 1;
    }
  }
  /* 보스의 빠른 던지기: 예고 원이 차는 동안 보스가 선 자리에서 날아와, 다 찬 순간 원 한가운데에 떨어진다(판정은 예고가 정본) */
  function drawBossThrows(s) {
    if (!(s.boss?.hp > 0)) return;
    const look = THROWN[(bossArtId(s.boss) ?? '').replace(/^bboss:|-king$/g, '')] ?? 'rock';
    for (const t of s.newTelegraphs ?? []) {
      if (!t.quick) continue;
      const rec = teleSeen.get(teleKey(t)), due = judgedAt(t);
      if (!rec || s.t >= due) continue;
      const u = clamp((s.t - rec.t0) / Math.max(DT, due - rec.t0), 0, 1), v = (u - THROW_WIND) / (1 - THROW_WIND);
      if (v < 0) continue;   // 던지려고 드는 동안
      const x = t.ox + (t.x - t.ox) * v, z = t.oz - 1 + (t.z - t.oz + 1) * v, y = 4 * (1 - v) + 2.6 * Math.sin(Math.PI * v);
      if (!project(view, x, 0, z)) continue;
      const R = Math.max(3, Math.round(0.5 * P.s)), turn = Math.floor(v * 14) % SNOW_TURNS;
      ctx.fillStyle = 'rgba(14,10,26,.28)'; ellipse(P.x, P.y, R * (0.5 + 0.5 * v), Math.max(1, R * 0.3 * (0.5 + 0.5 * v)));
      const px = Math.round(P.x), py = Math.round(P.y - y * P.s);
      if (!lowFx() && !reduce) for (let i = 1; i <= 3; i++) {   // 지나온 자리
        const k = v - i * 0.05; if (k < 0 || !project(view, t.ox + (t.x - t.ox) * k, 0, t.oz - 1 + (t.z - t.oz + 1) * k)) continue;
        ctx.globalAlpha = 0.5 - i * 0.12; ctx.fillStyle = THROW_TRAIL[look];
        const d = Math.max(2, Math.round(R * (0.8 - i * 0.16))); ctx.fillRect(Math.round(P.x - d / 2), Math.round(P.y - (4 * (1 - k) + 2.6 * Math.sin(Math.PI * k)) * P.s - d / 2), d, d);
      }
      ctx.globalAlpha = 1;
      ctx.drawImage(look === 'coal' ? coalSprite(R, turn) : snowballSprite(R, turn, THROW_TONES[look], look), px - R - 1, py - R - 1);
    }
  }
  function drawHitbox(s, qx, lag) {
    if(s.battleBodies){
      for(const b of s.battleBodies) {
        ctx.fillStyle=b.team==='ally'?HB_COL.squad:HB_COL.foe;
        for(const c of b.circles)for(let i=0;i<16;i++){
          const a=i*Math.PI/8,n=(i+1)*Math.PI/8;
          hbLine(c.x+c.r*Math.cos(a),c.z+c.r*Math.sin(a),c.x+c.r*Math.cos(n),c.z+c.r*Math.sin(n));
        }
      }
      return;
    }
    const q = s.squad;
    const sh = hitShapes(s);
    const dxq = qx - q.x, dzq = sq.z - q.z;
    for (const h of sh) {
      let ox = 0, oz = 0;
      if (h.k === 'squad') { ox = dxq; oz = dzq; }
      ctx.fillStyle = HB_COL[h.k] || '#FFFFFF';
      const x0 = h.x0 + ox, x1 = h.x1 + ox, z0 = Math.max(h.z0 + oz, view.camZ + 1.6), z1 = h.z1 + oz;
      if (z1 < view.camZ + 1.6) continue;
      if (h.ell) {
        // 땅 위 타원(좀비·톱날): 16각형으로
        const cx = (h.x0 + h.x1) / 2, cz = (h.z0 + h.z1) / 2, a = (h.x1 - h.x0) / 2, bz = (h.z1 - h.z0) / 2;
        for (let i = 0; i < 16; i++) {
          const t0 = (i / 16) * 2 * Math.PI, t1 = ((i + 1) / 16) * 2 * Math.PI;
          hbLine(cx + a * Math.cos(t0), cz + bz * Math.sin(t0), cx + a * Math.cos(t1), cz + bz * Math.sin(t1));
        }
      } else if (h.z1 > h.z0) {
        hbLine(x0, z0, x1, z0); hbLine(x1, z0, x1, z1); hbLine(x1, z1, x0, z1); hbLine(x0, z1, x0, z0);
      } else {
        hbLine(x0, z0, x1, z0);
        hbLine(x0, z0 - 0.25, x0, z0 + 0.25); hbLine(x1, z0 - 0.25, x1, z0 + 0.25);
      }
    }
    // 적·톱날은 그림처럼 보간한 자리에도 한 번 더(움직이는 쪽으로 1틱 안)
    ctx.fillStyle = HB_COL.foe;
    for (const f of s.foes) {
      if (!f.alive || f.kind === 'spit' || !f.awake || f.z < view.camZ + 2) continue;
      const z = f.z + f.spd * lag;
      if (project(view, f.x, 0.03, z)) ctx.fillRect(Math.round(P.x), Math.round(P.y), 1, 1);
    }
    if (q.n > 0) {
      ctx.fillStyle = HB_COL.squad;
      const R = radius(q.n);
      hbLine(qx, sq.z - SQUAD_DEPTH * R, qx, sq.z + SQUAD_DEPTH * R);
    }
    for (const b of s.bullets) if (project(view, b.x, 0.75, b.z)) { ctx.fillStyle = '#FFFFFF'; ctx.fillRect(Math.round(P.x), Math.round(P.y), 1, 1); }
  }
  function setHitbox(on) { hitboxOn = !!on; dirty = true; }

  /* 보스 타격감(그리기만): 받은 피해를 0.25초씩 모아 숫자로 띄우고, 체력이 75%·25% 아래로 내려갈 때 파편이 튄다(50%는 분노 연출이 있다) */
  function bossFeedback(s, dt) {
    const b = s.boss;
    if (!b || !(b.hp > 0)) { bossHpSeen = -1; bossDmgAcc = 0; bossMark = 4; return; }
    if (bossHpSeen < 0 || b.hp > bossHpSeen) { bossHpSeen = b.hp; bossMax = Math.max(b.max || 0, b.hp); bossMark = Math.min(4, Math.ceil((b.hp / bossMax) * 4)); bossDmgAcc = 0; bossDmgT = 0; return; }
    bossDmgAcc += bossHpSeen - b.hp;
    bossHpSeen = b.hp;
    bossDmgT += dt;
    if (bossDmgT >= 0.25 && bossDmgAcc >= 1) {
      if (!cardOn) float(b.x, 4.6, b.z - 1, '-' + Math.round(bossDmgAcc), '#FFE38A', { life: 0.5, rise: 0, bossDamage:true, punch:true });
      bossDmgAcc = 0; bossDmgT = 0;
    }
    const mark = Math.ceil((b.hp / bossMax) * 4);
    if (mark < bossMark) {
      bossMark = mark;
      if (mark === 3 || mark === 1) {
        burst(b.x, 3, b.z - 1, 22, bfx().dust, 6, 5, 0.8);
        ring(b.x, b.z, 0.8, 4, 0.35, bfx().ring);
        shake(0.25);
      }
    }
  }

  /* ---------- 떠다니는 효과 ---------- */
  function drawFx(s, dt, qx) {
    const q = s.squad;
    for (const f of fxs) {
      if (!f.on) continue;
      f.t += dt;
      if (f.t >= f.dur) { f.on = false; continue; }
      const u = f.t / f.dur;
      switch (f.kind) {
        case 'puff': {
          if (f.vz) f.z += f.vz * dt;   // 분대에서 난 연기는 분대와 같이 간다
          if (!project(view, f.x, f.y, f.z)) break;
          const step = f.step || (P.s > 12 ? 0 : 1);
          const fr = Math.min(3, (u * 4) | 0);
          const r = atlas.get('puff', fr, step);
          atlas.blit(ctx, r, Math.round(P.x - r.w / 2), Math.round(P.y - r.h / 2));
          break;
        }
        case 'boom': {
          if (!project(view, f.x, f.y, f.z)) break;
          if (bg3Fx) { commonFx.paint(ctx, 'explosion', P.x, P.y, f.t, P.s, { seed: Math.round(f.x * 7 + f.z) }, P.s * (f.r || clamp(f.dur0 * 2.6, 0.5, 1.4))); break; }
          const r = atlas.get('boomfx', u < 0.4 ? 0 : 1, P.s > 10 ? 0 : 1);
          atlas.blit(ctx, r, Math.round(P.x - r.w / 2), Math.round(P.y - r.h / 2));
          break;
        }
        case 'glow': {
          // 번쩍임(더하기 합성): 반지름 f.r(m)까지 커지며 옅어진다 — 폭발·파워업·보스 충격
          if (!project(view, f.x, f.y, f.z)) break;
          if (bg3Fx && f.k !== 'warn') { if (f.t < 0.07) glow(P.x, P.y, f.r * P.s * 0.7, f.r * P.s * 0.5, f.col || '#FFFFFF', 0.45); break; }   // 도트 화면에서는 네 프레임만 번쩍하고 끊는다(커지며 흐려지는 타원 없음). 보스 예고 빛은 그대로
          const rr = f.r * P.s * (0.55 + 0.45 * Math.sqrt(u));
          glow(P.x, P.y, rr, rr * 0.8, f.col || '#FFFFFF', 0.75 * (1 - u) * (1 - u));
          break;
        }
        case 'rescue': {   // 94절 치료탄: 잡은 자리 → 분대 뒤쪽 가운데로 달려가는 병사(분홍 빛이 옅어지며), 머리 위 하트
          const R = radius(Math.max(1, q.n)), tx = qx + (((f.seed || (f.seed = 1 + ((Math.random() * 97) | 0))) % 7) - 3) * R * 0.15, tz = q.z + R * 0.3;
          const x = f.x + (tx - f.x) * u, z = f.z + (tz - f.z) * u;
          if (!project(view, x, 0, z)) break;
          const r = atlas.get('soldier', ((time * 12) | 0) & 3, P.s > 14 ? 0 : 1);
          const ox = Math.round(P.x - r.w / 2), oy = Math.round(P.y - r.h - Math.abs(Math.sin(u * 18)) * 2);
          atlas.blit(ctx, r, ox, oy);
          if (u < 0.6) { ctx.globalAlpha = 0.6 * (1 - u / 0.6); glow(P.x, oy + r.h / 2, r.w, r.h * 0.6, '#FF8FB8', 0.9); ctx.globalAlpha = 1; }
          if (u < 0.75) { const hr = atlas.get('heart', 0); atlas.blit(ctx, hr, Math.round(P.x - hr.w / 2), oy - hr.h - 1); }
          break;
        }
        case 'spark':
        case 'glint': {
          if (!project(view, f.x, f.y, f.z)) break;
          const r = atlas.get(f.kind, u < 0.5 ? 0 : 1);
          atlas.blit(ctx, r, Math.round(P.x - r.w / 2), Math.round(P.y - r.h / 2));
          break;
        }
        case 'bottle': {
          // 던진 병(화염병): 출발(f.x, f.z) → 지대 가운데(f.tx, f.tz), 날며 돈다. 닿으면 한 번 깨진다(불꽃·유리 조각)
          const x = f.x + (f.tx - f.x) * u, z = f.z + (f.tz - f.z) * u, y = f.y * (1 - u) + 4.5 * u * (1 - u);
          if (u > 0.9 && !f.n) {
            f.n = 1;
            burst(f.tx, 0.4, f.tz, 12, FIRE_COL.ember, 3, 3.5, 0.5);
            burst(f.tx, 0.4, f.tz, 4, GLASS_COL, 2.5, 2.5, 0.4);
          }
          if (!project(view, x, y, z)) break;
          atlas.draw(ctx, 'bottle', ((f.t * 14) | 0) & 1, P.x, P.y + 3);
          break;
        }
        case 'lunge': {
          if (!project(view, f.x, 0, f.z - 0.3)) break;
          const sh = atlas.has(f.sheet) ? f.sheet : f.foe;   // 지역 그림을 아틀라스에서 비웠으면(오래 안 간 지역) 기본 — 그리는 중 굽기 0
          const fr = f.foe === 'brute' ? FR.brute.lunge[0] : FR.foe.lunge[u > 0.5 ? 1 : 0];
          const px=foePixel(f.nativeFoe);
          notePixel(px);
          atlas.draw(ctx, px || sh, px ? (u>.5?4:2) : fr, P.x, P.y, 0, px?'':f.alt||'');
          if (f.shield && !px) { const at = shieldAt(fr); atlas.draw(ctx, 'riotShield', 0, P.x + at.dx, P.y + at.dy); }   // 방패 정예가 물었다
          break;
        }
        case 'doorDrop': doorDrop(f, u); break;
        case 'sadCaptive': {
          if (!project(view, f.x, 0.1, f.z)) break;
          const st = P.s > 12 ? 0 : 1;
          atlas.draw(ctx, CAPTIVE_ART[f.k] || 'captive_medic', FR.captive.sad[0], P.x, P.y, st);
          break;
        }
        case 'spHit': {
          // 맞아서 쓰러짐: 별이 돌고 펑
          if (!project(view, f.x, 0, f.z)) break;
          const sh = UNIT_ART[f.k] || 'soldier';
          if (u < 0.75) {
            const px=specialPixel(f.k);
            notePixel(px);
            const r = atlas.draw(ctx, px || sh, px?0:FR.special.hit[0], P.x + ((f60 & 2) ? 1 : -1), P.y,0,px?'white':'');
            for (let i = 0; i < 3; i++) { const a = f.t * 9 + i * 2.1; atlas.draw(ctx, 'star', 1, P.x + Math.cos(a) * 7, Math.round(P.y) - r.ay + Math.sin(a) * 2); }
          } else if (!f.n) { f.n = 1; fx('puff', f.x, 0.5, f.z, 0.3, { step: 1 }); }
          break;
        }
        case 'spRun': {
          // 호위가 부족해 울며 떠난다
          const x = f.x + f.vx * f.t, z = f.z + f.vz * f.t;
          if (!project(view, x, 0, z)) break;
          // 카메라 쪽으로 뛰어오므로 앞모습(포로 그림의 우는 얼굴)으로, 깡충깡충 + 두 눈 옆으로 눈물이 흐른다(V12)
          const sh = CAPTIVE_ART[f.k] || 'captive_medic';
          const hop = Math.round(Math.abs(Math.sin(f.t * 13)) * 3);
          const r = atlas.draw(ctx, sh, FR.captive.sad[0], P.x, P.y - hop);
          const eyeY = Math.round(P.y - hop) - r.ay + 7;
          const drip = ((f.t * 7) | 0) % 3;
          atlas.draw(ctx, 'tear', 0, P.x - r.ax + 2, eyeY + 2 + drip);
          atlas.draw(ctx, 'tear', 0, P.x - r.ax + 11, eyeY + 2 + ((drip + 1) % 3));
          break;
        }
        default:
      }
    }
    void q; void qx;
  }
  /* 살아 있는 파편만 돈다. 죽은 칸은 빈 칸 목록으로 돌려주고, 살아 있는 목록은 순서를 지켜 당긴다(그리는 순서가 바뀌어 깜빡이지 않게) */
  function drawParts(dt) {
    let j = 0;
    for (let k = 0; k < nLive; k++) {
      const idx = pLive[k];
      const p = parts[idx];
      p.life -= dt;
      if (p.life <= 0) { p.on = false; pFree[nFree++] = idx; continue; }
      pLive[j++] = idx;
      p.vy -= p.g * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.y < 0) { p.y = 0; p.vy *= -0.3; p.vx *= 0.6; p.vz *= 0.6; }
      if (!project(view, p.x, p.y, p.z)) continue;
      if (p.spr === 'streak') { ctx.fillStyle = p.c; ctx.fillRect(Math.round(P.x), Math.round(P.y), 1, Math.max(2, Math.round(P.s * 0.9))); continue; }   // 가속 속도선(46.1): 땅에 멈춘 점이 빠르게 지나가며 세로 줄로
      if (p.spr) {
        const fr = p.spr === 'coin' ? ((time * 10) | 0) & 3 : p.spr === 'smoke' ? (p.life < p.max * 0.5 ? 1 : 0) : p.spr === 'flick' ? (p.life > p.max * 0.6 ? 0 : p.life > p.max * 0.3 ? 1 : 2) : 0;
        if (p.life < p.max * 0.25 && (f60 & 1)) continue;
        const r = atlas.get(p.spr, fr);
        atlas.blit(ctx, r, Math.round(P.x - r.w / 2), Math.round(P.y - r.h / 2));
        continue;
      }
      ctx.fillStyle = p.c;
      const sz = P.s > 10 ? p.size : 1;
      ctx.fillRect(Math.round(P.x), Math.round(P.y), sz, sz);
    }
    nLive = j;
  }
  function drawTroopChanges(qx,q,R) {
    if(time-lostTroops.at>=.8 && time-returnedTroops.at>=.8)return;
    if(!project(view,qx,1.8,q.z))return;
    const gap=Math.max(4,(R+.4)*P.s);
    for(const label of [lostTroops,returnedTroops]){
      const age=time-label.at;
      if(age>=.8)continue;
      const loss=label===lostTroops, t=(loss?'-':'+')+shortN(label.n);
      const half=font.measure(t,'big')/2;
      const x=clamp(P.x+(loss?-1:1)*Math.max(gap,half+2),half+1,BW-half-1);
      let y=P.y-age*10;
      if(pill.on&&x+half>=pill.x0&&x-half<=pill.x1)y=Math.min(y,pill.y0-7);
      for(const l of wallLabels)if(Math.abs(x-l.x)<half+l.width/2+1&&Math.abs(y-l.y)<11)y=l.y-11;
      ctx.globalAlpha=age>.65?.6:1;
      font.draw(ctx,t,x,y,{size:'big',fill:loss?'#FFC2B3':'#C9F5B8',out:loss?PANEL.bad.out:'#1E5A2E'});
    }
    ctx.globalAlpha=1;
  }
  function drawFloats(dt, show) {
    for (const f of floats) {
      if (!f.on) continue;
      f.life -= dt;
      if (f.life <= 0) { f.on = false; continue; }
      f.y += dt * f.rise;
      f.z += f.vz * dt;
      if (!show || !project(view, f.x, f.y, f.z)) continue;
      const k = 1 - f.life / f.max;
      const scale = f.scale === 2 && k < 0.07 ? 1 : f.scale;   // 작게 떴다가 커진다
      let y = P.y, x = P.x;
      if(f.bossDamage){const anchor=bossDamageAnchor??{x,y};x=anchor.x;y=bossDamageY(anchor.y,k);}
      // 게이트 결과 숫자는 말풍선(무기 단계 칸 포함) 위 6px 이상에서(V4). 다 큰 크기 기준이라 커질 때 튀지 않는다
      if (f.pill && pill.on) { const lim = pill.y0 - 6 - font.height('big', f.scale) / 2; if (y > lim) y = lim; }
      ctx.globalAlpha = (f.life < 0.2 && !f.punch ? 0.5 : 1) * f.alpha;
      if(f.nativeLabel){
        const textPx=Math.max(8,Math.round(15/cssPer));
        ctx.save();ctx.font='700 '+textPx+'px system-ui, sans-serif';
        const half=Math.ceil(ctx.measureText(f.text).width/2)+3;
        const x=clamp(P.x,half,BW-half);
        ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
        ctx.strokeStyle='#0F2138';ctx.lineWidth=3;ctx.strokeText(f.text,x,y);
        ctx.fillStyle=f.fill;ctx.fillText(f.text,x,y);ctx.restore();
      }else if (f.icon) drawIconText(f.icon, f.text, P.x, y, f.fill, f.out, 1);
      else { fOpt.size = 'big'; fOpt.scale = f.punch && k < .17 ? 2 : scale; fOpt.fill = f.fill; fOpt.out = f.out; font.draw(ctx, f.text, x, y, fOpt); }
      ctx.globalAlpha = 1;
    }
  }
  function drawFlies(dt) {
    for (const f of flies) {
      if (!f.on) continue;
      f.t += dt;
      if (f.t < 0) continue;
      if (f.t >= f.dur) { f.on = false; continue; }
      const u = f.t / f.dur, e = u * u * (3 - 2 * u);
      const mx = (f.sx + f.tx) / 2 - 24, my = Math.min(f.sy, f.ty) - 18;
      const x = (1 - e) * (1 - e) * f.sx + 2 * (1 - e) * e * mx + e * e * f.tx;
      const y = (1 - e) * (1 - e) * f.sy + 2 * (1 - e) * e * my + e * e * f.ty;
      const r = atlas.get('coin', ((time * 10) | 0) & 3);
      atlas.blit(ctx, r, Math.round(x - r.w / 2), Math.round(y - r.h / 2));
    }
  }
  /* 화면 날씨: 지역의 weather 표(눈·재·포자·불씨·색종이) — 눈송이 풀 40개를 같이 쓴다(새 객체 없음) */
  function drawWeather(w, dt) {
    const n = Math.min(flakes.length, quality === 'low' ? w.low : w.n);
    const vy = w.vy * 0.16, cols = w.col, nc = cols.length, conf = w.kind === 'confetti';
    for (let i = 0; i < n; i++) {
      const f = flakes[i];
      f.y += dt * f.v * vy;
      if (f.y > 1) { f.y -= 1; f.x = Math.random(); } else if (f.y < 0) { f.y += 1; f.x = Math.random(); }
      if (w.flicker && ((f60 + i * 7) % 23) < 4) continue;   // 불씨 깜빡임
      const x = Math.round(f.x * BW + Math.sin(time * w.swayF + f.p) * w.sway), y = Math.round(f.y * BH);
      ctx.fillStyle = cols[i % nc];
      if (conf) { if (((f60 >> 3) + i) & 1) ctx.fillRect(x, y, 2, 1); else ctx.fillRect(x, y, 1, 2); }
      else { const b = f.v > w.big ? 2 : 1; ctx.fillRect(x, y, b, b); }
    }
  }

  /* ---------- 컷인(첫 스킬, 보스전 첫 스킬만) ----------
     한글 스킬 이름은 띠 높이만 한 작은 덧캔버스에(전체 화면 크기 캔버스를 첫 스킬 때 만들지 않는다, T5).
     덧캔버스와 영웅별 제목 그림은 준비가 끝난 뒤·화면 크기가 바뀐 뒤 쉬는 틈에 미리 만든다. */
  let ov = null, octx = null, ovShown = false;
  const titles = new Map();    // 영웅 id → { c, ox, oy } (미리 그린 제목)
  let titleKey = '';
  const idle = (fn) => (typeof requestIdleCallback === 'function' ? requestIdleCallback(fn, { timeout: 400 }) : setTimeout(fn, 30));
  /* 컷인 띠: 25~60m 앞(열쇠 상자·몰이 줄·먼 게이트)을 가리지 않게 HUD 바로 아래(CSS 58px)에 얇게(화면 높이 11%, 최대 44px) —
     하늘과 아주 먼 길만 가린다(F5: 예전 13%부터 16% 높이는 360x640에서 오른쪽 25~60m를 1초 가렸다) */
  function band() {
    const hh = Math.min(44, Math.round(VH * 0.11));
    return { hh, y0: Math.min(Math.round(VH * 0.13), Math.ceil(58 / (cssPer || 1))) };
  }
  function sizeOverlay() {
    if (!ov) return;
    const { hh, y0 } = band();
    const w = Math.round(cssW * dpr), h = Math.max(1, hh * K);
    if (ov.width !== w) ov.width = w;
    if (ov.height !== h) ov.height = h;
    ov.style.top = y0 * cssPer + 'px';
    ov.style.width = cssW + 'px';
    ov.style.height = hh * cssPer + 'px';
    ovShown = true; clearOverlay();
  }
  function overlay() {
    if (ov || typeof document === 'undefined' || !cvs.parentNode) return ov;
    ov = document.createElement('canvas');
    ov.setAttribute('aria-hidden', 'true');
    ov.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;z-index:13;display:none;';
    cvs.parentNode.insertBefore(ov, cvs.nextSibling);
    octx = ov.getContext('2d');
    sizeOverlay();
    return ov;
  }
  function clearOverlay() {
    if (octx && ovShown) { octx.clearRect(0, 0, ov.width, ov.height); ovShown = false; ov.style.display = 'none'; }
  }
  function titleFont() { const big = Math.round(Math.min(28, cssW * 0.07) * dpr); return { big, small: Math.round(big * 0.55) }; }
  function renderTitles() {
    if (typeof document === 'undefined' || !cssW) return;
    const { big, small } = titleFont();
    const key = big + '|' + dpr;
    if (key === titleKey) return;
    titles.clear();
    titleKey = key;
    const lw1 = Math.max(3, big * 0.2), lw2 = Math.max(2, small * 0.25);
    for (const id of Object.keys(HEROES)) {
      const H = HEROES[id];
      if (!H || !H.skill) continue;
      const c = mkCanvas(1, 1);
      const g = c.getContext('2d');
      const f1 = `${big}px Jua, "Black Han Sans", "Gogae Jua", sans-serif`, f2 = `${small}px Jua, "Black Han Sans", "Gogae Jua", sans-serif`;
      g.font = f1; const w1 = g.measureText(H.skill.name + '!').width;
      g.font = f2; const w2 = g.measureText(H.name).width;
      const pad = Math.ceil(lw1) + 2;
      c.width = Math.ceil(Math.max(w1, w2) + pad * 2);
      c.height = Math.ceil(big * 0.95 + small + pad * 2 + big * 0.5);
      const oy = pad + big / 2;
      g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      g.font = f1; g.lineWidth = lw1; g.strokeStyle = OUT;
      g.strokeText(H.skill.name + '!', pad, oy); g.fillStyle = '#FFF4B0'; g.fillText(H.skill.name + '!', pad, oy);
      g.font = f2; g.lineWidth = lw2;
      g.strokeText(H.name, pad, oy + big * 0.95); g.fillStyle = '#FFFFFF'; g.fillText(H.name, pad, oy + big * 0.95);
      titles.set(id, { c, ox: pad, oy });
    }
  }
  function prepCut() {
    overlay();
    const go = () => idle(renderTitles);
    if (typeof document !== 'undefined' && document.fonts && document.fonts.load) Promise.allSettled([document.fonts.load('28px Jua'), document.fonts.load('28px "Gogae Jua"', HEROES.mungchi.name)]).then(go);
    else go();
  }
  function idleAfterReady() { idle(prepCut); }
  /* bossBand의 이름·칭호·등장 대사를 쉬는 틈에 미리 그린다 */
  function renderBossTitle() {
    if (typeof document === 'undefined' || !cssW || tagL < 1) return;
    const fromStory = bossBandOf ? bossBandOf(tagCycle, tagL, bossTag, shownBossDef, tagOutsideCampaign, tagMap) : null;
    const bio = biomeOf(tagL).boss;
    const band = fromStory || (bio ? { name: bossNameOf(tagL, bossTag), title: bio.title, line: bio.line } : null);
    if (!band) return;
    const { big, small } = titleFont();
    const key = tagCycle + '|' + tagL + '|' + tagMap + '|' + tagOutsideCampaign + '|' + shownBossDef + '|' + bossTag + '|' + big + '|' + dpr;
    if (key === bossTitleKey) return;
    bossTitleKey = key;
    const c = mkCanvas(1, 1);
    const g = c.getContext('2d');
    const nameSize = Math.round(big * 0.86);
    const titleSize = Math.round(small * 0.88);
    const f1 = nameSize + 'px Jua, "Black Han Sans", "Gogae Jua", sans-serif';
    const f2 = titleSize + 'px Jua, "Black Han Sans", "Gogae Jua", sans-serif';
    const lineSize = Math.max(10, Math.round(small * 0.72));
    const f3 = lineSize + 'px Jua, "Black Han Sans", "Gogae Jua", sans-serif';
    const maxW = Math.round(Math.max(big * 4, Math.min(BW * K * 0.56, cssW * dpr * 0.56)));
    function wrap(text, font) {
      if (!text) return [];
      g.font = font;
      const words = String(text).split(/\s+/);
      const out = [];
      let row = '';
      for (const word of words) {
        const next = row ? row + ' ' + word : word;
        if (row && g.measureText(next).width > maxW) { out.push(row); row = word; }
        else row = next;
      }
      if (row) out.push(row);
      return out;
    }
    const rows = [{ text: band.name || '', size: nameSize, font: f1, color: bossTag === 'super' ? '#FFD84A' : '#FFF4B0' }];
    for (const text of wrap(band.title, f2)) rows.push({ text, size: titleSize, font: f2, color: '#FFE4B5' });
    for (const text of wrap(band.line, f3)) rows.push({ text, size: lineSize, font: f3, color: '#FFFFFF' });
    const pad = Math.ceil(Math.max(3, big * 0.2)) + 2;
    const gap = Math.max(2, Math.round(small * 0.12));
    let width = 0, height = 0;
    rows.forEach((row, i) => {
      g.font = row.font;
      width = Math.max(width, g.measureText(row.text).width);
      height += row.size * 0.95 + (i < rows.length - 1 ? gap : 0);
    });
    c.width = Math.ceil(width + pad * 2);
    c.height = Math.ceil(height + pad * 2);
    const oy = pad + big / 2;
    g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    let y = pad;
    for (const row of rows) {
      g.font = row.font;
      g.lineWidth = Math.max(2, row.size * 0.14);
      g.strokeStyle = OUT;
      const baseline = y + row.size * 0.48;
      g.strokeText(row.text, pad, baseline);
      g.fillStyle = row.color;
      g.fillText(row.text, pad, baseline);
      y += row.size * 0.95 + gap;
    }
    bossTitle = { c, ox: pad, oy };
  }
  /* 보스 등장 띠: 등장 0.2초 뒤부터 1.4초, 오른쪽에서 밀려 들어온다. 띠 색 = 보스 색, 대왕은 금 테두리. 길에 선 보스와 같은 그림(bossArt) + 이름·칭호·대사 */
  function drawBossCut(s, dt) {
    if (!bossCut) return;
    bossCut.t += dt;
    const D = 1.4, t = bossCut.t - 0.2;
    if (t >= D || cut) { bossCut = null; if (!cut) clearOverlay(); return; }
    if (t < 0) return;
    const fxc = bfx();
    const inK = Math.min(1, t / 0.12), outK = t > D - 0.15 ? (t - (D - 0.15)) / 0.15 : 0;
    const slide = Math.round((1 - inK) * BW - outK * BW);
    const { hh, y0 } = band();
    const edge = bossTag === 'super' ? '#FFD84A' : '#FFF1DE';
    for (let y = 0; y < hh; y++) {
      const sk = Math.round((hh - y) * 0.35);
      ctx.fillStyle = y < 2 || y >= hh - 2 ? edge : y === 2 || y === hh - 3 ? OUT : fxc.band;
      ctx.fillRect(slide - 24 - sk, y0 + y, BW + 48, 1);
    }
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    for (let i = 0; i < 7; i++) {
      const yy = y0 + 6 + ((i * 7) % (hh - 12));
      const xx = BW + 30 - (((i * 53 + time * 420) % (BW + 60)));
      ctx.fillRect(Math.round(xx) + slide, yy, 14 + (i % 3) * 8, 1);
    }
    const art = bossArt(s, bossCut.boss), right = slide + BW - 6 - Math.round(50 / (cssPer || 1));   // 일시정지 버튼(오른쪽 위, 띠에 걸친다)의 왼쪽
    if (!art.px) {
      const pose = art.mid ? 1 : FR.boss.roar[((time * 8) | 0) & 1];
      const fr = atlas.get(art.body, art.body === PARADE_BOSS ? 0 : art.parade ? paradeFrame(pose) : pose, 3);
      const bx = right - fr.w, by = y0 + hh - 3 - fr.h;
      ctx.drawImage(fr.img, fr.sx, fr.sy, fr.w, fr.h, bx, Math.max(y0 + 1, by), fr.w, fr.h);
    }
    const o = overlay();
    if (!o) return;
    if (!ovShown) { ov.style.display = 'block'; ovShown = true; }
    octx.clearRect(0, 0, ov.width, ov.height);
    if (art.px) {   // 도트 보스는 화면 화소로 그리는 덧캔버스에 띠 높이로 맞춘다(논리 화소에 줄이면 뭉개진다). 들었다가 내려치는 두 칸이라 우락이의 방망이처럼 손에 든 것이 보인다
      const src = hdSrc.get(art.px), act = bossActFrames(bossCut.boss.def), frame = t < 0.45 ? act.windup : act.blow, cell = atlas.get(art.px, frame);
      const k = (hh - 8) * K / src.inkHeight;
      octx.imageSmoothingEnabled = false;
      atlas.draw(octx, art.px, frame, right * K - cell.w * k / 2, (hh - 4) * K - src.inkBottom[frame] * k, 0, '', k);
    }
    if (bossTitle) octx.drawImage(bossTitle.c, Math.round((slide + 8) * K - bossTitle.ox), Math.round(hh * 0.42 * K - bossTitle.oy));
  }
  function drawCut(dt) {
    if (!cut) return;
    cut.t += dt;
    const D = 0.8;
    if (cut.t >= D) { cut = null; clearOverlay(); return; }
    const art = HERO_ART[cut.id] || HERO_ART.mungchi;
    const H = HEROES[cut.id];
    const t = cut.t;
    const inK = Math.min(1, t / 0.1), outK = t > D - 0.12 ? (t - (D - 0.12)) / 0.12 : 0;
    const slide = Math.round((1 - inK) * -BW + outK * BW);
    const { hh, y0 } = band();
    for (let y = 0; y < hh; y++) {
      const sk = Math.round((hh - y) * 0.35);
      ctx.fillStyle = y < 2 || y >= hh - 2 ? '#FFD84A' : y === 2 || y === hh - 3 ? OUT : art.band || art.color;
      ctx.fillRect(slide - 24 + sk, y0 + y, BW + 48, 1);
    }
    ctx.fillStyle = 'rgba(255,255,255,.4)';
    for (let i = 0; i < 9; i++) {
      const yy = y0 + 6 + ((i * 7) % (hh - 12));
      const xx = ((i * 53 + time * 420) % (BW + 60)) - 30;
      ctx.fillRect(Math.round(xx) + slide, yy, 14 + (i % 3) * 8, 1);
    }
    const hi = cutImage(cut.id);
    const o = overlay();
    let faceR;   // 얼굴이 차지한 오른쪽 끝(버퍼 좌표)
    const px = slide + 6;
    if (hi && o) {
      faceR = px + hh - 2;   // 띠 높이의 정사각 상반신(덧캔버스에 그린다)
    } else {
      const fr = faceRecord(cut.id, art, SHEETS[art.portrait].frames.length > 1 ? 1 : 0);   // painted face, legacy expression fallback
      const sc = Math.max(1, Math.min(BW >= 170 ? 3 : 2, Math.floor((hh - 4) / fr.h)));
      const py = y0 + Math.round((hh - fr.h * sc) / 2);
      ctx.drawImage(fr.img, fr.sx, fr.sy, fr.w, fr.h, px, py, fr.w * sc, fr.h * sc);
      faceR = px + fr.w * sc;
    }
    // 한글 스킬 이름은 띠 크기 덧캔버스에(Jua). 띠 위쪽이 덧캔버스 0
    if (!o) return;
    if (!ovShown) { ov.style.display = 'block'; ovShown = true; }
    octx.clearRect(0, 0, ov.width, ov.height);
    if (hi) {
      const side = Math.max(1, (hh - 2) * K);
      octx.imageSmoothingEnabled = true;
      octx.imageSmoothingQuality = 'high';
      octx.drawImage(hi, Math.round(px * K), Math.round(K), side, side);
    }
    if (!H) return;
    const X = (faceR + 8) * K, Y = hh * 0.42 * K;
    const tl = titles.get(cut.id);
    if (tl) { octx.drawImage(tl.c, Math.round(X - tl.ox), Math.round(Y - tl.oy)); return; }
    // 아직 제목을 미리 못 그렸으면(글꼴이 늦게 왔을 때) 바로 쓴다
    const { big, small } = titleFont();
    octx.textAlign = 'left'; octx.textBaseline = 'middle'; octx.lineJoin = 'round';
    octx.font = `${big}px Jua, "Black Han Sans", "Gogae Jua", sans-serif`;
    octx.lineWidth = Math.max(3, big * 0.2);
    octx.strokeStyle = OUT;
    octx.strokeText(H.skill.name + '!', X, Y);
    octx.fillStyle = '#FFF4B0';
    octx.fillText(H.skill.name + '!', X, Y);
    octx.font = `${small}px Jua, "Black Han Sans", "Gogae Jua", sans-serif`;
    octx.lineWidth = Math.max(2, small * 0.25);
    octx.strokeText(H.name, X, Y + big * 0.95);
    octx.fillStyle = '#FFFFFF';
    octx.fillText(H.name, X, Y + big * 0.95);
  }

  function raidPiece(name, x, z, width, alpha = 1) {
    const painted = name === 'gate' && paintedGates?.naturalWidth;
    const image = painted ? paintedGates : raidAtlas;
    if (!image?.naturalWidth || !project(view, x, 0, z)) return;
    const tile = painted ? raidGateTile(raidGate) : TOWN_SPRITES[name === 'gate' ? `entry${raidGate}` : name];
    const w = Math.round(width * P.s), h = Math.round(w * tile[3] / tile[2]);
    if (w < 2 || h < 2 || P.x + w / 2 < 0 || P.x - w / 2 > BW || P.y - h > BH) return;
    ctx.globalAlpha = alpha;
    ctx.drawImage(image, tile[0], tile[1], tile[2], tile[3],
      Math.round(P.x - w / 2), Math.round(P.y - h), w, h);
    ctx.globalAlpha = 1;
    return true;
  }

  function drawRaidApproach(s) {
    if (!s.raid?.front && raidEntry === null) raidEntry = s.squad.z + 13;
    const skyline = Math.min(BH * 0.46, view.horizon + BH * 0.14);
    if (raidSky?.naturalWidth) {
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.globalAlpha = 0.9;
      ctx.drawImage(raidSky, 9, 88, 494, 180, 0, 0, BW, skyline);
      const fade = ctx.createLinearGradient(0, skyline * 0.62, 0, skyline);
      fade.addColorStop(0, 'transparent');
      fade.addColorStop(1, '#523c56');
      ctx.fillStyle = fade;
      ctx.fillRect(0, skyline * 0.62, BW, skyline * 0.38);
      ctx.restore();
    }
    if (s.raid?.front) { drawFixedRaidLine(s); return; }
    // 열린 통로의 앞마당에서 출발한다. 성벽과 등불은 길 가장자리에 그린다.
    const front = view.camZ + 4, far = view.camZ + view.zFar * 0.65;
    for (let z = Math.floor(far / 11) * 11; z > front; z -= 11) {
      const side = (Math.floor(z / 11) & 1) ? -1 : 1;
      const a = Math.min(0.92, Math.max(0, (far - z) / 44));
      if (Math.abs(z - raidEntry) < 10) continue;
      raidPiece(`rampart${raidGate}`, side * (ROAD + 3.1), z, 7, a * 0.76);
      if (Math.floor(z / 11) % 3 === 0) {
        raidPiece('lamp', -side * (ROAD + 1.5), z, 1.4, a);
        if (project(view, -side * (ROAD + 1.5), 2.1, z)) {
          ctx.fillStyle = '#fdb699';
          ctx.globalAlpha = a;
          ctx.fillRect(Math.round(P.x), Math.round(P.y), Math.max(1, Math.round(P.s * 0.18)), 2);
          ctx.globalAlpha = 1;
        }
      }
    }
    if (raidEntry > front) {
      raidPiece(`rampart${raidGate}`, -(ROAD + 6), raidEntry, 13);
      raidPiece(`rampart${raidGate}`, ROAD + 6, raidEntry, 13);
      raidPiece('gate', 0, raidEntry, ROAD * 3.15);
    }
  }

  /* 방어전에 세운 것 한 조각: 그림 → 내구 줄. f.id 시설 그림의 f.level 단계를 쓴다. 화면 밖이면 null */
  function drawRaidGear(f, x0, z0, art, fieldArt) {
    if (!project(view, x0, 0, z0)) return null;
    const btFac=f.level===1&&atlas.isHD('bt_fac_'+f.id)?'bt_fac_'+f.id:'';   // AP-BT 시설 1단계 그림(없으면 예전 그림)
    const broken=f.state==='BROKEN', inactive=f.state==='INACTIVE'||!f.active;
    const labArt = labFacilities?.get(f.id+':'+f.level+':'+(broken?'broken':f.maxHp>0&&f.hp<=f.maxHp*.5?'damaged':'intact'));
    const w=Math.max(3,Math.round((f.id==='barricade'?2.8:1.65)*P.s)),h=Math.max(3,Math.round(btFac?w:w*art.h/art.w));
    // 내구 줄은 실제로 그린 그림 바로 위에 붙는다
    const top=!labArt&&fieldArt&&!broken?Math.round(fieldArt.h*Math.min(w/fieldArt.w,h/fieldArt.h)):f.rebuilt!==undefined&&broken?Math.round(h*.55):h;
    const x=Math.round(P.x-w/2),y=Math.round(P.y-h),bar=Math.round(P.y-top)-3;
    if(x+w<0||x>=BW||y>=BH||y+h<0)return null;
    ctx.save();
    ctx.globalAlpha=broken?.43:inactive?.55:1;
    if(labArt){
      // Square 3× atlas frame replaces only the lower, existing footprint.
      ctx.drawImage(labArt.img,labArt.sx,labArt.sy,labArt.w,labArt.h,x,P.y-w,w,w);
    }else if(drawFieldArt(ctx, fieldArt, P.x, P.y, w, broken?Math.round(h*.55):h)){
      fieldFacilityDrawn.add(f.id);
      // The approved raster is shared; discreet amber pips preserve the upgraded visual grade.
      if(!broken&&!inactive&&f.level>1){
        ctx.fillStyle='#C89551';
        for(let mark=1;mark<f.level;mark++)ctx.fillRect(x+w-2*mark,y+h-2,1,1);
      }
    }else if(!btFac||!atlas.fill(ctx,btFac,0,x,broken?y+Math.round(h*.45):y,w,broken?Math.round(h*.55):h))ctx.drawImage(art.img,art.sx,art.sy,art.w,art.h,x,broken?y+Math.round(h*.45):y,w,broken?Math.round(h*.55):h);
    ctx.globalAlpha=1;
    if(!inactive&&!broken){
      ctx.fillStyle='#241A2C';ctx.fillRect(x,bar,w,2);
      const ratio=f.maxHp>0?Math.max(0,Math.min(1,f.hp/f.maxHp)):1;
      ctx.fillStyle='#8EE6B1';ctx.fillRect(x,bar,Math.round(w*ratio),2);
      if(f.cdTicks>0){ctx.fillStyle='#241A2C';ctx.fillRect(x,bar-3,w,2);ctx.fillStyle='#D8B36D';ctx.fillRect(x,bar-3,Math.round(w*Math.max(0,Math.min(1,1-f.cdTicks/(f.spec?.cd||f.cdTicks)))),2);}
    }else if(broken&&f.rebuilt!==undefined){   // 공병조가 다시 세우는 중: 노란 줄이 차면 선다
      ctx.fillStyle='#241A2C';ctx.fillRect(x,bar,w,2);ctx.fillStyle='#FFD36B';ctx.fillRect(x,bar,Math.round(w*f.rebuilt),2);
    }else{ctx.strokeStyle='#D78D88';ctx.beginPath();ctx.moveTo(x,y+2);ctx.lineTo(x+w,y+h-2);ctx.stroke();}
    ctx.restore();
    return {x,y,w,h};
  }
  /* 공병조 바리케이드: 부대 앞에 세 토막. 마을 시설과 같은 그림을 등급 단계로 쓴다 */
  function drawCrewWall(s, g) {
    const f={id:'barricade',level:clamp(s.raid.crew?.engineer|0,1,3),active:true,state:g.state,hp:g.hp,maxHp:g.maxHp,rebuilt:g.rebuilt};
    const art=facilityArt.get('barricade:'+f.level);
    if(!art)return;
    const fieldArt=atlas.hdOn&&fieldScenery?.facility('barricade');
    crewDrawn=0;
    for(const [dx,dz] of g.parts)if(drawRaidGear(f,g.x+dx,g.z+dz,art,fieldArt))crewDrawn++;
  }
  /* 정찰조 조명탄: 부대에서 떠올라 떨어진 자리를 밝힌다. 밝은 동안 그 안의 적이 느리다 */
  function drawFlares(s) {
    flares=flares.filter(e=>s.t>=e.t0&&s.t-e.t0<SQUAD_FLARE.flight+e.secs);
    for(const e of flares){
      const age=s.t-e.t0-SQUAD_FLARE.flight;
      ctx.save();
      if(age<0){
        const u=1+age/SQUAD_FLARE.flight;
        if(project(view,sq.x+(e.x-sq.x)*u,1.5+Math.sin(Math.PI*u)*6,sq.z+(e.z-sq.z)*u)){
          const x=Math.round(P.x),y=Math.round(P.y);
          ctx.globalAlpha=.35;ctx.fillStyle='#FFE49A';ellipse(x,y,6,6);
          ctx.globalAlpha=1;ctx.fillStyle='#FFF7D6';ctx.fillRect(x-1,y-1,3,3);
        }
      }else if(project(view,e.x,0,e.z)){
        const k=Math.min(1,(e.secs-age)/.6),x=P.x,y=P.y,r=SQUAD_FLARE.r*P.s;
        ctx.fillStyle='#FFE49A';ctx.globalAlpha=.10*k;ellipse(x,y,r,r*.36);ctx.globalAlpha=.13*k;ellipse(x,y,r*.6,r*.22);
        if(project(view,e.x,3.2+Math.sin(age*3)*.2,e.z)){
          const lx=Math.round(P.x),ly=Math.round(P.y);
          ctx.globalAlpha=.4*k;ellipse(lx,ly,7,7);ctx.globalAlpha=k;ctx.fillStyle='#FFF7D6';ctx.fillRect(lx-1,ly-1,3,3);
        }
      }
      ctx.restore();
    }
  }

  // D8: immutable world anchors. No fake turret fire or unowned facility effect.
  function drawFixedRaidLine(s) {
    if (atlas.hdOn) fieldScenery?.prepFacility();
    const front = s.raid.front, z = front.lineZ;
    raidFacilityDrawn = []; facilityOwnedDrawn=[];
    const shown = (id, sprite, x, depth, width) => {
      if (raidPiece(sprite, x, depth, width) && !raidFacilityDrawn.includes(id)) raidFacilityDrawn.push(id);
    };
    if (project(view, -ROAD, 0, z)) {
      const x0 = P.x, y0 = P.y;
      if (project(view, ROAD, 0, z)) {
        ctx.save();
        ctx.strokeStyle = '#D9BD83';
        ctx.lineWidth = Math.max(2, BW * 0.009);
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(P.x, P.y); ctx.stroke();
        ctx.restore();
      }
    }
    for (const side of [-1, 1]) {
      // The two flank anchors stay put throughout every wave and the boss fight.
      raidPiece(`rampart${raidGate}`, side * (ROAD - 0.35), z + 7, 2.2);
      raidPiece(`rampart${raidGate}`, side * (ROAD + 0.5), z + 14, 2.2, 0.84);
      if (!s.raid.facilities && raidFacilities.lamp && front.lamp > 0) shown('lamp', 'lamp', side * (ROAD - 0.25), z + 10, 0.9);
    }
    if(Array.isArray(s.raid.facilities)){
      facilityStates=s.raid.facilities.map(f=>({id:f.id,level:f.level,state:f.state,cdTicks:f.cdTicks,hp:f.hp,maxHp:f.maxHp,uses:f.uses}));
      for(const f of [...s.raid.facilities].sort((a,b)=>b.z-a.z)){
        const art=facilityArt.get(f.id+':'+f.level); if(!art)continue;
        const fieldArt = atlas.hdOn && fieldScenery?.facility(f.id);
        for(const [dx,dz] of f.parts||[[0,0]]){
          if(!drawRaidGear(f,f.x+dx,f.z+dz,art,fieldArt))continue;
          if(!facilityOwnedDrawn.includes(f.id))facilityOwnedDrawn.push(f.id);
          if(f.active&&!raidFacilityDrawn.includes(f.id))raidFacilityDrawn.push(f.id);
        }
      }
      return;
    }
    if (raidFacilities.barricade) {
      const fence = s.raid.wall > 0 ? 'fence' : 'fenceBroken';
      shown('barricade', fence, -ROAD * 0.66, z, ROAD * 0.6);
      shown('barricade', fence, ROAD * 0.66, z, ROAD * 0.6);
    }
    if (raidFacilities.tower) shown('tower', `lookout${raidFacilities.tower - 1}`, -ROAD * 0.78, z + 17, 2.0);
    // Existing equipment/support effects: no extra weapon fire, HP or rules.
    if (raidFacilities.magazine) shown('magazine', 'crates', ROAD * 0.78, z + 17, 1.35);
  }

  /* 홀린 주민 한 무리: 셋까지 그리고 머리 위에 합류하는 사람 수를 적는다. 등불 빛으로 밤길에서 먼저 눈에 띈다.
     그림은 방어전에서 처음 쓸 때 받는다. 받는 동안에는 등불 빛과 숫자만 보인다. */
  const folkLabels = [];
  let folkArt = null;
  function drawFolk(s, g, lag) {
    if (!folkArt && typeof Image === 'function') { folkArt = new Image(); folkArt.decoding = 'async'; folkArt.onload = () => { dirty = true; }; folkArt.src = new URL(FOLK_SHEET, new URL('../', import.meta.url)).href; }
    const z = g.z + s.raid.front.folkRule.speed * lag, step = folkWalkStep(s.t,reduce), shown = Math.min(3, g.n);
    let top = null;
    for (const i of [1, 0, 2]) {   // 가운데 사람이 한 걸음 뒤
      if (i >= shown) continue;
      const dx = (i - (shown - 1) / 2) * 0.95, dz = i === 1 && shown > 2 ? 0.7 : 0;
      if (!project(view, g.x + dx, 0, z + dz)) continue;
      const k = 1.7 * P.s * FOLK_DISPLAY_SCALE / FOLK_TALL, size = Math.max(6, Math.round(FOLK_CELL * k)), x = Math.round(P.x - size / 2), y = Math.round(P.y - FOLK_FOOT * k), cell = folkCell(g.id, i, step), label = P.y - FOLK_TALL * k;
      shadowAt(g.x + dx, z + dz, 0.4, 'rgba(20,12,28,.35)');
      ctx.save();
      ctx.globalAlpha = 0.16; ctx.fillStyle = '#FFD36B'; ellipse(x + size * 0.32, y + FOLK_FOOT * k, size * 0.24, size * 0.08);
      ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = k < 1;
      if (folkArt?.naturalWidth) ctx.drawImage(folkArt, cell.sx, cell.sy, FOLK_CELL, FOLK_CELL, x, y, size, size);
      ctx.restore();
      top = Math.min(top ?? Infinity, label);
    }
    if (top !== null && project(view, g.x, 0, z)) folkLabels.push({ text: '+' + g.n, x: P.x, y: Math.round(top) - 8 });   // 총알에 가리지 않게 맨 위에서
  }

  function drawFacilityFx(s){
    if(!s.raid?.facilities)return;
    const tick=s.tick;
    facilityFx=facilityFx.filter(e=>tick-e.drawTick<=Math.max(24,(e.impactTick||0)-e.drawTick));
    const at=(x,z,y=0)=>project(view,x,y,z)?[P.x,P.y]:null;
    ctx.save();
    for(const e of facilityFx){
      const age=tick-e.drawTick,origin=at(e.x,e.z,1.0),target=Number.isFinite(e.hitX)&&Number.isFinite(e.hitZ)?at(e.hitX,e.hitZ,.4):null;
      ctx.globalAlpha=Math.max(.15,1-age/25);
      if(e.t==='fac_fire'&&origin&&target&&age<12){
        ctx.strokeStyle=e.id==='mg_tower'?'#FFE18B':'#93DBF9';ctx.lineWidth=1;ctx.beginPath();
        ctx.moveTo(...origin);ctx.lineTo(...target);ctx.stroke();
        ctx.fillStyle='#FFF4CB';ctx.fillRect(origin[0]-2,origin[1]-2,4,4);
      }else if(e.t==='fac_projectile'&&origin&&target&&tick<=e.impactTick){
        const t=Math.max(0,Math.min(1,age/Math.max(1,e.impactTick-e.drawTick)));
        ctx.globalAlpha=1;ctx.fillStyle='#FFCA74';
        ctx.fillRect(Math.round(origin[0]+(target[0]-origin[0])*t)-1,Math.round(origin[1]+(target[1]-origin[1])*t-Math.sin(Math.PI*t)*45)-1,3,3);
      }else if(e.t==='fac_activate'&&target){
        ctx.strokeStyle='#FFA755';ctx.lineWidth=2;ctx.beginPath();ctx.arc(target[0],target[1],3+age*.65,0,Math.PI*2);ctx.stroke();
        if(age<6){ctx.fillStyle='#FFF2BA';ctx.fillRect(target[0]-3,target[1]-3,6,6);}
      }else if(e.t==='fac_hit'&&target&&age<10){
        ctx.fillStyle='#FFE6A1';ctx.fillRect(target[0]-1,target[1]-1,3,3);
      }else if(origin && ['fac_light','fac_reserve','fac_stabilize','fac_supply','fac_mark','fac_damage','fac_break'].includes(e.t)){
        ctx.strokeStyle=e.t==='fac_damage'||e.t==='fac_break'?'#E57D73':e.t==='fac_light'?'#FFE49A':'#8DE5C2';
        ctx.beginPath();ctx.arc(origin[0],origin[1],4+age*.4,0,Math.PI*2);ctx.stroke();
        ctx.fillStyle=ctx.strokeStyle;ctx.fillRect(origin[0]-2,origin[1]-2,4,4);
      }
    }
    ctx.restore();
  }

  /* ---------- 한 프레임 ---------- */
  function draw(s, alpha, dt, prevZ) {
    if (!img) return;
    // 일시정지·결과 화면: 시뮬 시간이 멈추면 그리기를 멈춘다(R7)
    if (s === lastS && s.t === lastT) stillFor += dt;
    else { stillFor = 0; lastS = s; lastT = s.t; }
    const frozen = frozenSet || stillFor > 0.25;
    if (frozen && !dirty) return;
    dirty = false;
    const rdt = frozen ? 0 : Math.min(0.1, Math.max(0, dt));
    heroOver=null;
    bg3Muzzles=0;productVfxCost=0;countHudAnchor=null;bossHudAnchor=null;bossDamageAnchor=null;
    bodyTracersDrawn=bodyTracersAnchored=0;shotFrame++;
    selectVfx(s);
    if(productVfx)bg3Fx?.consume(s,[],time);
    prevTime = time;
    time += rdt; fxSheets.frame(s.t !== fxT); fxT = s.t;
    if (bg3Fx) prepareFx(s, true);   // 준비 없이 들어왔거나 화면 크기가 바뀐 판: 쉬는 틈에만 이어서 굽는다
    f60 = (time * 60) | 0;      // 60Hz 시계(깜빡임·박자는 프레임 수가 아니라 이것으로, T8)
    selLbl.on = false;
    if (s.hero && s.hero.id) cutImage(s.hero.id);   // 첫 스킬 전에 대장 컷인 원화를 미리(한 번만 요청)
    const q = s.squad;
    curBid = Object.hasOwn(BIOME,s.mapId) ? s.mapId : biomeOf(s.L || 1).id;
    if (curBid !== touchedBid) { touchedBid = curBid; biomeCache.touch(curBid); }   // 그리는 지역 = 가장 최근에 쓴 지역(비우기 차례)
    const cycle = s.cyc || 1;
    const liveBossDef=s.boss?.def??null, outsideCampaign=!!s.endless||s.mode==='raid';
    const liveTag=liveBossTag(s)??levelTag(s.L||1,cycle).tag;
    if ((s.L || 1) !== tagL || cycle !== tagCycle || outsideCampaign !== tagOutsideCampaign || tagMap !== (s.endless ? s.mapId : '') || liveBossDef !== shownBossDef || bossTag !== liveTag) {
      tagL = s.L || 1; tagCycle = cycle; tagOutsideCampaign = outsideCampaign; tagMap = s.endless ? s.mapId : ''; shownBossDef=liveBossDef; bossTag = liveTag;
      if(liveBossDef) renderBossTitle(); else idle(renderBossTitle);
    }
    const bio = BIOME[curBid] || BIOME.desert;
    alpha = clamp(alpha || 0, 0, 1);
    const lag = (1 - alpha) * DT;
    // 카메라(보스전에는 뒤로 빠진다. 다시 시작하면 reset에서 되돌린다)
    const fixedRaid = !!s.raid?.front;
    if (raidLens !== fixedRaid) { raidLens = fixedRaid; fitted = -1; }
    const wantDolly = fixedRaid || s.boss ? 1 : 0;
    if (fixedRaid) dolly = wantDolly; // no zoom transition when the boss appears
    else if (dolly !== wantDolly) {
      dolly += (wantDolly - dolly) * Math.min(1, rdt * 1.6);
      if (Math.abs(wantDolly - dolly) < 0.002) dolly = wantDolly;
    }
    if (dolly !== fitted) layout();
    const qx = q.x - (q.vx || 0) * lag;
    sq.x = qx; sq.z = q.z - (q.vz || 0) * lag; sq.vz = q.vz || 0; sq.vx = q.vx || 0; sq.n = q.n; sq.tier = q.tier || 0; sq.sp = q.sp || []; sq.pool = q.pool || 0;
    arenaMarch = squadMarch(s.phase,q.n);
    if (sq.vz > 0.5) runStride += rdt * clamp(sq.vz / 8, 0.65, 1.35);
    else if (arenaMarch) runStride += rdt;
    if (fixedRaid) camX = 0;
    else camX += (qx * 0.35 - camX) * Math.min(1, rdt * 8);
    view.camX = camX;
    view.camZ = fixedRaid ? -view.back : prevZ + (q.z - prevZ) * alpha - view.back;
    trauma = Math.max(0, trauma - rdt * 1.6); bossKick*=Math.exp(-rdt*15); if(!s.boss)hitBody=null;
    const t2 = trauma * trauma;
    view.shakeX = shakeOn && !fixedRaid ? Math.round((Math.random() * 2 - 1) * 4 * t2) : 0;
    view.shakeY = shakeOn && !fixedRaid ? Math.round((Math.random() * 2 - 1) * 4 * t2) : 0;

    fieldArt.reset();
    const tg0 = performance.now();
    if (s.mode !== 'raid') { wantEnv(bio); wantFarPilot(bio); }
    ground.draw(u32, BW * pixelScale, BH * pixelScale,
      pixelScale === 1 ? view : groundPixelView(view, pixelScale, groundView),
      s.mode === 'raid' ? RAID_GROUND : bio, camX, quality, pixelScale, reduce ? 0 : s.t);
    const tgm = performance.now();
    ctx.putImageData(img, 0, 0);
    if (s.mode !== 'raid') drawFarPilot(bio);
    const tg1 = performance.now();
    groundMs += (tgm - tg0 - groundMs) * 0.05;
    putMs += (tg1 - tgm - putMs) * 0.05;
    ctx.globalAlpha = 1;
    fieldSceneDrawn.clear(); fieldFacilityDrawn.clear();
    if (s.mode === 'raid') drawRaidApproach(s);
    const R = updateFormation(s, rdt, qx);
    depthScale = 1;
    // Fixed defense uses a different camera/guide. Only native marching rows grow.
    // Keep room for the rear lead without moving the squad's world positions.
    if (nativeHD3 && s.mode !== 'raid' && fArr?.rows.length > 1 && cssPer > 0 &&
        project(view,qx,0,sq.z+fGeo.D)) {
      depthFrontY = P.y;
      if (project(view,qx,0,sq.z-fGeo.D)) {
        depthRearY = P.y;
        const reserve = s.supportHeroes?.length ? (s.hero?.offsetZ<0?82:56) : s.hero?.offsetZ < 0 ? 31 : 12;
        const limit = Math.min(BH,(depthHudTop ?? cssH)/cssPer) - reserve/cssPer;
        depthScale = bg3FormationDepthScale(depthFrontY,depthRearY,limit);
      }
    }
    selectFillers(qx);
    drawDecals(s, bio, qx, lag, R);
    drawCounter(s);
    drawBattleTelegraphs(s);
    drawMarch(s);
    for(const p of s.battleHostileShots??[])if(project(view,p.x,0.55,p.z)){
      const x=Math.round(P.x),y=Math.round(P.y),r=Math.max(1,Math.min(4,Math.round(P.s*.16)));
      ctx.fillStyle='#20152C';ctx.fillRect(x-r-1,y-r-1,r*2+3,r*2+3);
      ctx.fillStyle='#EA72ED';ctx.fillRect(x-r,y-r,r*2+1,r*2+1);
      ctx.fillStyle='#FFE9FA';ctx.fillRect(x,y,1,1);
    }

    if (flares.length) drawFlares(s);

    // 정렬할 것 모으기
    nItems = 0;
    if (s.mode !== 'raid') scenery(bio);
    const zMax = view.camZ + view.zFar;
    foregroundGate=nextForegroundGate=null;gateLabels.length=0;wallLabels.length=0;
    for (const row of s.rows) if (!row.done && row.z < zMax) {
      push(row.z,1,row);
      if(row.z>q.z){
        if(!foregroundGate||row.z<foregroundGate.z){nextForegroundGate=foregroundGate;foregroundGate=row;}
        else if(!nextForegroundGate||row.z<nextForegroundGate.z)nextForegroundGate=row;
      }
    }
    for (const p of s.props) if (p.alive && p.z < zMax && p.z > view.camZ + 1.5) push(p.z - 0.35, 2, p);
    if (bg3Fx && s.phase !== 'won' && s.phase !== 'lost') {   // 산탄 사격: 아래 층(drawShotgunBlasts 주석)
      push(q.z + SQUAD_DEPTH * R + BLAST_LEN + 1, 17, null);
      for (const b of s.bullets) if (b.source === 'body' && b.g === 's' && b.z < zMax) push(b.z + TRACER_UNDER, 18, b);
    }
    for (const w of wrecks) if (w.on) { if (w.z < view.camZ + 1.5) w.on = false; else if (w.z < zMax) push(w.z - 0.3, 14, w); }
    for (const w of s.saws) if (w.z < zMax && w.z > view.camZ + 2) push(w.z, 3, w);
    for (const f of s.foes) {
      const z=f.lpZ??f.z;
      if (f.alive && z<zMax && z>view.camZ+2) push(z,4,f.lpMotion?{...f,x:f.lpX,z}:f);
    }
    for (const g of s.folk ?? []) if (g.state === 'walk' && g.z < zMax && g.z > view.camZ + 1.5) push(g.z, 19, g);
    for (const g of s.crewGear ?? []) if (g.cls === 'engineer') push(g.z, 20, g);
    // 돌진 위치·준비 동작은 위험을 읽는 정보이므로 장식 효과와 달리 줄이지 않는다.
    const chargePose=bossChargePose(s.bossCharge,s.boss,s.t-lag);
    if (s.boss?.hp > 0) for (const o of s.bossClones ?? []) push(o.z, 15, o);
    if (s.boss && (s.boss.hp > 0 || bossDeath)) { const z=chargePose?.z??s.boss.z; push(z, 5, s.boss); push(z + 0.05, 11, null); }
    {
      // 총알 모양 몫(합친 병사 구성) · 물결의 맨 앞줄
      const c = fComp || EMPTY_COMP;
      let tot = 0, acc = 0;
      for (let t = 0; t < 4; t++) tot += c[t] * TIER_MEN[t];
      for (let t = 0; t < 4; t++) { const w = tot > 0 ? (c[t] * TIER_MEN[t]) / tot : t === 0 ? 1 : 0; shotShare[t] = w; acc += w; shotCum[t] = t === 3 ? 1 : acc; }
      waveFront = 0;
      for (const u of units) if (u.z > waveFront) waveFront = u.z;
      bossFeedback(s, rdt);
    }
    {
      // 그림이 적으면 하나하나가 더 자주 쏜다. 맞으면 세 장 중 하나쯤 붉어진다. 줄 안에서는 가운데를 나중에(위에)
      const NU = units.length;
      firePeriod = Math.max(6, Math.round(NU / 2.2));
      hurtMod = clamp(Math.ceil(NU / 3), 1, 11);
      const bias = 0.03 / Math.max(0.5, R);
      if (q.n > 0) for (const u of units) if (!unitHidden(u)) push(sq.z + u.z + Math.abs(u.x) * bias, 6, u);
      for (const gh of fading) push(sq.z + gh.z + Math.abs(gh.x) * bias, 12, gh);
    }
    const sp = sq.sp;
    if (q.n > 0) for (let i = 0; i < sp.length; i++) push(specialSlot(s, sq, i, R, qx).z, 7, sp[i], i);
    if (s.hero && (q.n > 0 || s.phase === 'lost')) push(heroDrawZ(s, sq, R), 8, s.hero);
    const frontZ = sq.z + SQUAD_DEPTH * R;
    const shotPlane = s.mode !== 'raid' && q.n > 0 ? frontZ + LAUNCH_NEAR : -Infinity;
    push(Math.max(frontZ + .3, s.hero?.offsetZ > 0 ? heroDrawZ(s, sq, R) + .1 : -Infinity), 16, null);
    layerShots(s);
    prepareMuzzles(s, qx, R);
    const nOrd = sortItems();
    badgeBody.left=Infinity; badgeBody.right=-Infinity; badgeBody.front=Infinity; badgeBody.rear=-Infinity; escortRearY=-Infinity; escortDrawn.length=0; leapDrawn.length=0;
    foeGuideRects.length=0;trackFoeGuide=s.foes.some(f=>f.alive&&f.elite==='cannon');
    // 길가 소품은 먼저(가까운 나무가 게이트 숫자를 가리지 않게)
    for (let j = 0; j < nOrd; j++) { const it = items[sortKeys[j] & 1023]; if (it.k === 10) drawScenery(it.o, it.i, it.x, it.z, bio.terrainArt); }
    for (let j = 0; j < nOrd; j++) {
      const it = items[sortKeys[j] & 1023];
      switch (it.k) {
        case 1: drawRow(s, it.o); break;
        case 2: {
          const k = it.o.kind;
          if (k === 'wall') drawWall(s,it.o);
          else if (k === 'door' || k === 'shutter') drawDoor(s,it.o);
          else if (k === 'drum' || k === 'roll') drawDrum(s,it.o,bio);
          else if (k === 'cage') drawCage(s,it.o);
          else if (k === 'rock' || k === 'mine') drawProjectedTrap(s,it.o);
          else drawCrate(s,it.o);
          break;
        }
        case 14: drawWreck(it.o); break;
        case 3: drawSaw(s, it.o, lag); break;
        case 4: drawFoe(s, it.o, lag, bio); break;
        case 5: drawBoss(s, it.o, lag, bio, chargePose); break;
        case 15: drawBoss(s, { ...s.boss, ...it.o, walk: 0, stun: 0, decoy: true, rest: 0, air: null, swing: null, push: null, chargeInterrupt: null }, 0, bio, null); break;   // 분신: 보스와 같은 그림
        case 6: drawMember(s, it.o, qx, false); break;
        case 12: drawMember(s, it.o, qx, true); break;
        case 7: drawSpecial(s, it.o, it.i, qx, R); break;
        case 8: drawHero(s, it.o, qx, R); break;
        case 16:
          if (s.phase !== 'won' && s.phase !== 'lost' && Number.isFinite(shotPlane)) drawBullets(s, alpha, 'launch', shotPlane);
          break;
        case 11: if (s.phase !== 'won' && s.phase !== 'lost') drawBullets(s, alpha, 'behind'); break;
        case 17: drawShotgunBlasts(s, alpha); break;
        case 18: drawShotgunTracer(s, it.o, alpha); break;
        case 19: drawFolk(s, it.o, lag); break;
        case 20: drawCrewWall(s, it.o); break;
        default:
      }
    }
    drawSupportEscort(s,qx,R);
    drawFoeBars();
    // 오래된 렌더러 상태 정리
    if (lodScen.size > 400) lodScen.clear();
    if (lodFoe.size > 600) lodFoe.clear();
    if (lodSaw.size > 200) lodSaw.clear();
    if (lodDrum.size > 100) lodDrum.clear();
    if (shieldSeen.size > 300) shieldSeen.clear();
    if (flashFoe.size > 300) flashFoe.clear();
    if (hitSeen.size > 300) hitSeen.clear();
    if (bruteStep.size > 300) bruteStep.clear();
    if (pendingGet.length && time - pendingGet[0].t > 2) pendingGet.shift();
    if (s.divs) drawPeeks(s);   // 나침반(유물): 벽 위에 — 모든 소품 다음

    drawSpits(s, lag);
    drawBossThrows(s);
    drawRockets(s, lag, qx, R);
    if (s.phase !== 'won' && s.phase !== 'lost') drawBullets(s, alpha, 'air', shotPlane);   // 끝난 판의 총알은 멈춰 있으니 그리지 않는다
    for(const m of [bodyTracerOrigins,launchOrigins])for(const [id,o] of m)if(o.frame!==shotFrame)m.delete(id);
    drawTracers(rdt);
    if (s.phase !== 'won' && s.phase !== 'lost') specialFx(s, qx, R);
    drawFacilityFx(s);
    for (const r of rings) if (r.on) { r.t += rdt; if (r.t >= r.dur) r.on = false; }
    for (const c of scorches) if (c.on) { c.t += rdt; if (c.t >= c.T) c.on = false; }
    drawFx(s, rdt, qx);
    if(bg3Fx)bg3Fx.world(ctx,(x,y,z)=>project(view,x,y,z)?{x:P.x,y:P.y,s:P.s}:null,time,s.boss?hitBody:null);
    drawSurges(rdt, R);
    drawFallen(rdt);
    drawHeroOver();
    if(bg3Fx&&s.phase!=='won'&&s.phase!=='lost'){
      const h=s.hero;
      heroVfx.draw(ctx,(x,y,z)=>project(view,x,y,z)?{x:P.x,y:P.y,s:P.s}:null,time,
        {id:h?.id,act:h?.act??0,cut:!!cut,live:s.phase==='run'||s.phase==='arena',R,squad:{x:qx,z:q.z},hero:h?{x:heroDrawX(s,qx,R,h),z:heroDrawZ(s,q,R,h)}:{x:qx,z:q.z}});
    }
    if(bg3Fx&&s.phase!=='won'&&s.phase!=='lost'){ // 이번 일제 사격에 쏜 병종을 소리로 알린다
      const v=bg3Fx.bodyVolley();
      if(v!==volleyHeard){volleyHeard=v;const k=[0,0,0];for(const u of units)if(u.t<3&&time-(u.shotAt??-9)<.06)k[u.t]++;if(k[0]+k[1]+k[2])pushCue({t:'volley',k});}
    }
    drawParts(rdt);
    if (hitboxOn) drawHitbox(s, qx, lag);
    for(const l of wallLabels){
      ctx.globalAlpha=l.a;
      font.draw(ctx,l.t,l.x,l.y,{size:l.size});
      // 게이트 숫자와 헷갈리지 않게 좀비와 같은 체력 막대를 숫자 밑에 둔다.
      if(l.bar>=6)healthBar(Math.round(l.x-l.bar/2),Math.round(l.y)+(l.size==='big'?7:5),l.bar,Math.max(1,Math.round(l.bar*l.left)));
    }
    for(const l of gateLabels){ctx.globalAlpha=l.a;cellLabel(l.c,l.st,l.mx,l.my,l.pw,l.ph,l.sel);}
    ctx.globalAlpha=1;
    for (const l of folkLabels.splice(0)) drawIconText('men', l.text, l.x, l.y, '#DDF3FF', PANEL.good.out);
    drawCount(s, rdt, qx);
    if(!cardOn&&s.t>0&&q.n>0)drawTroopChanges(qx,q,R);
    drawFloats(rdt, !cardOn && s.t > 0);   // 게이트 숫자는 말풍선 위에(R3·V4), 출발 전에는 안 그린다(V6)
    drawFlips(rdt, !cardOn);
    if (bio.weather) drawWeather(bio.weather, rdt);
    drawFlies(rdt);
    // 가장자리 음영(보스전·분노일수록 짙게) → 경고 띠 → 컷인
    vignette(s.boss && s.boss.hp > 0 ? (s.boss.enraged ? 0.9 : 0.45) * dolly : 0);
    if (s.boss && s.boss.hp > 0 && s.boss.enraged && quality !== 'low') {
      // 분노한 보스: 화면 위아래 가장자리가 붉게 숨 쉰다(번쩍이지 않고 천천히)
      const W = Math.floor(VW), Hh = Math.floor(VH);
      ctx.fillStyle = '#FF5A3C';
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 3; i++) {
        ctx.globalAlpha = (0.1 + 0.05 * Math.sin(time * 3.2)) * (1 - i * 0.3);
        ctx.fillRect(0, i * 3, W, 3); ctx.fillRect(0, Hh - (i + 1) * 3, W, 3);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
    drawWarn();
    drawCut(rdt);
    drawBossCut(s, rdt);
    if (!cardOn && s.t > 0) drawSupportFaces();
    if (flashA > 0) {
      ctx.fillStyle = flashCss;
      ctx.globalAlpha = Math.min(0.5, flashA);
      ctx.fillRect(0, 0, BW, BH);
      ctx.globalAlpha = 1;
      flashA = Math.max(0, flashA - rdt * 1.8);
    }
    if (time - surgeT < SURGE_CUE) drawSurgeCue(time - surgeT);
    if (s.hero && s.hero.act > 0 && !reduce && quality !== 'low' && s.phase !== 'won' && s.phase !== 'lost') {
      // 영웅 스킬이 켜진 동안: 화면 양옆에 영웅 색 속도선이 아래로 흐른다
      const W = Math.floor(VW), Hh = Math.floor(VH);
      ctx.fillStyle = SKILL_LINE[s.hero.id] || '#FFFFFF';
      ctx.globalAlpha = 0.5 * Math.min(1, s.hero.act / 0.4);
      for (let i = 0; i < 10; i++) {
        const side = i & 1, x = side ? W - 2 - ((i * 5) % 9) : 1 + ((i * 5) % 9);
        const y = ((time * (150 + i * 23) + i * 61) % (Hh + 30)) - 30;
        ctx.fillRect(x, y | 0, 1, 10 + (i % 3) * 6);
      }
      ctx.globalAlpha = 1;
    }
    const crisis = q.n >= 8 && q.peak > 0 && q.n < 0.4 * q.peak && time - hurtAt < 2.5 && (s.phase === 'run' || s.phase === 'arena');
    if (crisis) {
      // 위기: 방금 맞았고 병력이 이 판 최고치의 40% 아래 — 가장자리가 붉게 맥동한다(숫자를 안 봐도 위험을 알게)
      const W = Math.floor(VW), Hh = Math.floor(VH);
      ctx.fillStyle = '#A92644';
      ctx.globalAlpha = (0.1 + 0.06 * Math.sin(time * 5)) * Math.min(1, (2.5 - (time - hurtAt)) / 0.6);
      for (let i = 0; i < 2; i++) {
        const m = i * 3;
        ctx.fillRect(m, m, W - 2 * m, 3); ctx.fillRect(m, Hh - m - 3, W - 2 * m, 3);
        ctx.fillRect(m, m + 3, 3, Hh - 2 * m - 6); ctx.fillRect(W - m - 3, m + 3, 3, Hh - 2 * m - 6);
      }
      ctx.globalAlpha = 1;
    }
    if (q.n > 0 && q.n < 8 && s.phase !== 'won') {
      // 병력이 아주 적으면 보이는 화면 가장자리를 천천히 붉게(번쩍이지 않게)
      const W = Math.floor(VW), Hh = Math.floor(VH);
      ctx.fillStyle = '#A92644';
      ctx.globalAlpha = 0.16 + 0.08 * Math.sin(time * 3);
      for (let i = 0; i < 3; i++) {
        const m = i * 3;
        ctx.fillRect(m, m, W - 2 * m, 3); ctx.fillRect(m, Hh - m - 3, W - 2 * m, 3);
        ctx.fillRect(m, m + 3, 3, Hh - 2 * m - 6); ctx.fillRect(W - m - 3, m + 3, 3, Hh - 2 * m - 6);
      }
      ctx.globalAlpha = 1;
    }
    spawnBudget = SPAWN_CAP;
    drawMs += (performance.now() - tg0 - drawMs) * 0.05;
  }

  /* ---------- DOM용 그림(영웅 얼굴·아이콘) ---------- */
  function portrait(id, scale = 3) {
    const art = HERO_ART[id] || HERO_ART.mungchi;
    const sh = SHEETS[art.portrait];
    const pal = typeof sh.pal === 'string' ? PAL[sh.pal] : sh.pal;
    const n = Math.max(1, scale | 0);
    const c = rasterCanvas(outline(sourceRaster(art.portrait, 0, frameRaster(sh.frames[0], pal), pal, pal), OUT), n);
    const paint = () => {
      const fr = paintedFaces.get(id);
      if (!fr) return;
      const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height);
      g.imageSmoothingEnabled = false;
      g.drawImage(fr.img, fr.sx, fr.sy, fr.w, fr.h, 0, 0, c.width, c.height);
    };
    if (paintedFaces.has(id)) paint(); else portraitReady.then(paint);
    return c;
  }
  /* 구형 API는 유지하되 동료 id는 인간 얼굴을 반환한다. 옛 알 그림만 호환용. */
  function petFace(id, scale = 3) {
    if (id !== 'egg') return portrait(id, scale);
    const sh = SHEETS.pet_egg;
    return rasterCanvas(outline(frameRaster(sh.frames[0], sh.pal), OUT), Math.max(1, scale | 0));
  }
  function icon(name, scale = 2) {
    const zoom = Math.max(1, scale | 0), art = specialArt(name);
    const base = art && specialIcons.get(art.kind);
    const canvas = rasterCanvas(base ?? combatIconRaster(name), zoom);
    if (art && !base && !roleHeadsReady) headReady.then(() => {
      const ready = specialIcons.get(art.kind);
      if (!ready) return;
      const g=canvas.getContext('2d');
      g.clearRect(0,0,canvas.width,canvas.height);
      g.drawImage(rasterCanvas(ready,zoom),0,0);
    });
    return canvas;
  }
  /* 예전 API 호환: 효과 직접 띄우기 */
  function burstCompat(x, y, z, n, color) { burst(x, y, z, n, color || '#FFFFFF'); }
  function floatCompat(x, y, z, text, color) { float(x, y, z, String(text).replace('−', '-').replace('×', 'x').replace('÷', '/'), color || '#FFFFFF'); }

  const api = {
    view, screen, resize, draw, events, takeCues, reset, setRaidGate, setQuality, setShake, setDeviceMotionOverride, setPreview, setFrozen, setCard, setBossBand, setHudTarget, setSupportFaceTop, setHitbox, setHD,
    get hitbox() { return hitboxOn; },
    get hd() { return { on: atlas.hdOn, density: atlas.density, enabled: hdSrc.enabled, sheets: hdSrc.names(), loaded: hdSrc.loaded, failed: hdSrc.failed, baked: hdSrc.names().filter((n) => atlas.isHD(n)) }; },
    get bossIntroActive() { return bossCut !== null; },
    get skillIntroActive() { return cut !== null; },
    screenBox,foeGuideBox,setLiveHud,setSkillAvoidRect,setFormationHudTop,get countHudAnchor(){return countHudAnchor;},get bossHudAnchor(){return bossHudAnchor?{...bossHudAnchor}:null;},
    portrait, petFace, icon, ready, prepBiome, prepBoss, prepareEntryArt, burst: burstCompat, float: floatCompat,
    get info() {
      return {
        pixelGridDrawn:[...pixelShown], supportEscortDrawn:escortDrawn.map(x=>({...x})), leapDrawn:leapDrawn.map(x=>({...x})),
        bodyTracerPresentation:{muzzles:bodyFrontMuzzles.length,drawn:bodyTracersDrawn,anchored:bodyTracersAnchored},
        graphics: opt.bg3Pilot ? 'hd3-preview' : nativeHD3 ? 'hd3' : 'legacy',
        fieldArt: fieldArt.info,
        BW, BH, K, dpr, cssPer, pixelScale, bufferW: BW * pixelScale, bufferH: BH * pixelScale, quality, frozen: frozenSet || stillFor > 0.25, reduce, pages: atlas.pages.length,
        groundMs: +groundMs.toFixed(2), putMs: +putMs.toFixed(2), drawMs: +drawMs.toFixed(2),
        lateBakes: atlas.lateBakes, sealed: atlas.sealed, biomes: atlas.groups(), parts: nLive, hitbox: hitboxOn,
        hd: { on: atlas.hdOn, loaded: hdSrc.loaded, baked: hdSrc.names().filter((n) => atlas.isHD(n)) },
        ...(opt.bg3Pilot||productVfx?{bg3Vfx:bg3Fx?{enabled:true,bodyKey:bg3Fx.bodyLook(0),muzzles:bg3Muzzles,anchors:[...bg3Anchors].map(([owner,point])=>({owner,...point}))}:{enabled:false}}:{}),
        ...(opt.bg3Pilot && bg3HeroFire.id ? {bg3HeroAim:{id:bg3HeroFire.id,shots:bg3HeroFire.shots,visible:bg3HeroFire.visible,shotTick:Number.isFinite(bg3HeroFire.shotTick)?bg3HeroFire.shotTick:null}} : {}),
        ...(opt.bg3Pilot ? {previewBossFrame,bg3Loop: atlas.animation('soldier'), bg3Frames: atlas.has('soldier') ? atlas.sheet('soldier').n : 0, bg3Formation: fArr?.loose ? {kind:'square-loose',columns:fArr.columns,R:fGeo.R,D:fGeo.D,slots:units.map(u=>({id:u.id,t:u.t,slot:u.slot,x:u.x,z:u.z,scale:u.scale}))} : null} : {}),
        terrain: { active:[...envReady.keys()].filter(k=>ground.hasEnv(k)) },
        camera: { x: view.camX, z: view.camZ, back: view.back, dolly },
        fieldScenery: { scenery:[...fieldSceneDrawn], facilities:[...fieldFacilityDrawn] },
        crewGear: { wall: crewDrawn, flares: flares.length },
        raidFacilities: { active: {...raidFacilities}, drawn: [...raidFacilityDrawn], states: facilityStates.map(f=>({...f})), ownedDrawn:[...facilityOwnedDrawn], events: facilityEvents, eventTypes:{...facilityEventTypes} },
        squad: { units: units.length, visibleUnits:units.filter(u=>!unitHidden(u)).length, rowGaps:rowFoot.slice(1).map((y,i)=>+(y-rowFoot[i]).toFixed(1)),fillers:fArr?.packed?{all:fArr.fill.length,hidden:fillOff.size}:null,members:units.filter(u=>!unitHidden(u)&&u.pose).map(u=>({t:u.t,r:fPos[u.slot]?.r,x:u.pose.px,foot:u.pose.foot})), heroClearSlot:clearHeroSlot, fading: fading.length, comp: fComp ? fComp.join(',') : '', displayComp:fArr?.comp ?? '', displayCapacity:fArr?.cap ?? null, displayScale:(fArr?.scale ?? 1)*actorArtScale, rows: fArr ? fArr.sizes.join('.') : '', plans: formPlans },
      };
    },
  };
  if (typeof window !== 'undefined') window.__squadRenderer = api;
  return api;
}

/* 한글 컷인용 Jua 글꼴(한 번만 넣는다) */
function ensureJua() {
  if (typeof document === 'undefined' || !document.head) return;
  if (document.querySelector('link[data-jua]') || [...document.querySelectorAll('link[href*="fonts.googleapis.com"]')].some((l) => /Jua/.test(l.href))) return;
  const l = document.createElement('link');
  l.rel = 'stylesheet';
  l.href = 'https://fonts.googleapis.com/css2?family=Jua&display=swap';
  l.dataset.jua = '1';
  document.head.appendChild(l);
}
