/* 숫자부대 돌격 — 게임 루프, 조작, 화면 흐름, 저장 */
import {
  DT, START_N, EDGE, UNLOCK, SIM, prepareLevel, newGame, step, botInput, heroWantsAuto, starsFor, starGoals, parFor, coinsFor,
  progress, radius, snapshot, restore, newEndless, endlessCoins, segInfo, upgCap, expectAt, petCoinMul,
  CARD, WEAPON, pickCard, offerOf, segKings, cardInfo, fxOf, fxSlots, combosOn, comboOn, doorMul, swapCombos,
  RELIC, relicsOf, mutLv, mutRaw, mutWard, enhN, tierMax, spMax, spEscort, eggP, fxCan, flameOn,
  nMax, fmtN, trimT, bldSpeed, MILESTONE, milestoneMul, MESH_IDS, relicFits, spLvMax, bldOf, rerollCards, rerollsOf, rerollNext, relicMax, PET_TEAM_MAX, gunOf, dps, fxLv, comboParts, comboList, COMBO_HALF, bossPatsAt, LANES, SAW2, segMood, segBk, petsOf,
} from './core.js';
import { createRenderer, RELIC_COL, WTIER } from './render.js';
import { sfx, unlock, setSoundOn, suspend, whenAudio } from './audio.js';
import { createMusic } from './music.js';
import {
  load, save, wipe, normalize, probe, storageMode, keepBackup, readBackup, UPGRADES, upgCost, totalStars, seen, SAVE_V,
  prog, endedCycles, maxCycle, upgLv, addUpg, heroLvOf, addHeroLv, cycleStars, CYCLE_LEVELS, endlessUnlocks, capStage, finalOpen, allStars, end2Done, upgMaxAt, heroMaxAt, finLv, finOpenFor, addFin, learnedOf, chapterUnlocks, slotFloor, ammoOpenOf, ammoChapter, chapterEnds,
} from './store.js';
import { saveRun, loadRun, clearRun, encodeBackup, decodeBackup } from './save.js';
import { PATCH } from './patch.js';
import { paintedPortrait } from './settlementart.js';
import { upgState, heroLimitOf, bumpDay, rescueOf, rescueTarget, migrantsOf, townPop, townStageInfo, townDots, anyDot, RESCUE } from './town.js';
import { createTownView, rescueLine } from './townview.js';
import { canSup, supLv, setLead, toggleSup, deckIds, resForRun, grantBoss, runSig, lapPick, sigLine, joinByProgress, leadStar } from './mates.js';
import { createMatesView } from './matesview.js';
import { MATE_LINES } from './story.js';
import { createStoryView } from './storyview.js';
import { recordRoll, firstSortie, beginFirstSortie, recallDue, bossBand, patName, arenaLine } from './chronicle.js';
import { healSortie, recordSettle } from './guard.js';
import { syncDefense } from './defense.js';
import { onBoot, onBegin, onFinish, onEndless, townNews, newsText, labOpt } from './village.js';
import { plazaInfo, tapPlaza, bondInfo } from './bond.js';
import { questInfo, notesInfo } from './quest.js';
import { labInfo, choose as chooseLab } from './lab.js';
import { createFortView } from './fortview.js';
import { createRaidView } from './raidview.js';
import { entryOf, addLog, loadLog, clearLog, summarize, SRC_NAME, LOSS_NAME } from './playlog.js';
import { HEROES, HERO_IDS, LEAD_IDS, SUP_IDS, MATES, CALL, UNITS, UNIT_IDS, HERO_MAX_LV, CAPS, FIN, FINALS, finCost, SP_LV_MAX, heroCost, heroCapC, heroesEarned, biomeOf, bossNameOf, BIOMES, LORE, PETS, AMMO, AMMO_IDS, ammoOpen, ammoText, AMMO_IDS2,
  FX_LV_SOFT, FX_SLOTS, fxText, COMBOS, RELICS, RELIC_IDS, MUTATIONS, MUT_IDS, OBSTACLES, LEARN, learnAtLevel, BUILD, RARITY, BOSS_PAT, RELIC_TRIBE, fx2Text, SP_EVO, SP_EVO2, awk, ENH, enhStr, legK, PET_SLOTS, comboText, unitVal, fx2Val, GUNS, GUN_IDS, gunText, lvShow, GUN_EVO, GUN_EVO_TEXT, SUPPLY, SUPPLY_IDS, FX_NEW } from './roster.js';
import {
  tagOf, hasTags, mulText, TAG_FIRE, bossEtaOf, bossClash, supportSize, restartCounts, gateAlts, rowOrdinal, nearMiss, diffParts
} from './insight.js';

const $ = (id) => document.getElementById(id);
const cvs = $('cv');
const renderer = createRenderer(cvs);
/* 조작 계산은 CSS 픽셀 기준(렌더러 버퍼 크기와 무관) */
const scr = () => renderer.screen || renderer.view;

probe();
let data = load();
syncDefense(data);   // 밤 행렬(단계 5 · 6): 수비대 결성 · 지나간 행렬 정리 · 감시탑을 지금 진행에 맞춘다(멱등)
onBoot(data);   // 마을의 하루(village.js): 인연 단계 알림 맞추기(멱등)
let lv = null;          // 지금 레벨(보정 끝난 것)
let s = null;           // 시뮬레이션 상태
let mode = 'boot';      // boot title levels hero upg set backup card play pick pause result (pick: 무한모드 보스 뒤 3택 1)
let attract = false;    // 타이틀 뒤에서 봇이 플레이
let prevZ = 0;
let acc = 0;
let last = 0;
let slowUntil = 0;
let slowScale = 1;
let tutorial = false;   // 1레벨 첫 입력 전 느린 진행
let resultShown = false;
let frameTimes = [];
let autoLow = false;
let wake = null;
let par = 0;            // 이번 판 별 기준(강화·영웅 반영)
let run = null;         // 이번 판 정보 { id, L, start, fire, support, hero, mode? } — mode 'endless'면 무한모드(L은 그 구간의 가상 레벨)
let lastSaveT = 0;      // 마지막 자동 저장(시뮬레이션 시간)
let skillPressed = false;
let music = null;
let heroPickFromCard = false;
/* 회차(ENDGAME.md 4절): data.cycle = 지금 하는 회차. 판마다 run.cycle. 강화·영웅 상한은 열린 가장 높은 회차(maxCycle)와 그 진행으로 */
const curProg = () => prog(data, data.cycle);
const topCycle = () => maxCycle(data);
const cycName = (c) => `${c}회차`;
/* 57.6: 의무병 '방역'으로 안 받는 변이(받는 단계 0)의 글 — 독안개는 깔리지만(화면에 보인다) 병력이 안 준다 */
const wardText = (id) => (id === 'fog' ? '안개는 깔리지만 의무병 ‘방역’으로 병력이 안 줄어요' : '의무병 ‘방역’으로 안 받아요');
/* 레벨 이름: 1회차만 있을 때는 '레벨 12', 회차가 열린 뒤에는 '2회차 레벨 12' */
const lvName = (L, c = 1) => (c > 1 || topCycle() > 1 ? `${cycName(c)} 레벨 ${L}` : `레벨 ${L}`);
const upgOf = (id) => upgLv(data, id);
/* 최종 강화(57.7) 셋의 합 — 출격 카드 칩 '최종 +N' */
const finSum = () => finLv(data, 'start') + finLv(data, 'fire') + finLv(data, 'coin');
/* 강화 · 영웅 상한의 상태(57절 상한 단계 — store.capStage)는 마을 점과 함께 읽으려고 town.js에 있다 */
const upgInfo = (u) => upgState(data, u.id);
const heroLimit = () => heroLimitOf(data);
/* 다음 상한 단계를 여는 조건(강화·영웅 화면 한 줄 — kind: 'upg' · 'hero'). 단계 2: 최종은 2회차 엔딩 하나로, 올 별3은 중간 단계(57.7). 최종이면 '' */
function nextCapText(stage, kind) {
  const unit = (v) => (kind === 'hero' ? `Lv${v}` : `${v}단계`);
  const mx = kind === 'hero' ? heroMaxAt : upgMaxAt;
  if (stage === 1) return `레벨 ${CYCLE_LEVELS}${eul(CYCLE_LEVELS)} 깨고 2회차에 가면 ${unit(mx(2))}까지 바로 열려요`;
  if (stage >= 4) return '';
  const p2 = data.cyc && data.cyc[2] ? Math.min(CYCLE_LEVELS, data.cyc[2].maxL - 1) : 0;
  let best = 0;
  for (let c = 1; c <= topCycle(); c++) best = Math.max(best, cycleStars(data, c));
  const need = [];
  if (!allStars(data)) need.push(`한 회차를 모두 별 3개로 깨면(★ ${best}/${CYCLE_LEVELS * 3}) ${unit(mx(3))}`);
  need.push(`2회차 엔딩을 보면(지금 ${p2}/${CYCLE_LEVELS}) 최종 ${unit(mx(4))}`);
  return need.join(', ');
}

/* ---------- 조작 ---------- */
/* 좌우 누르기: 화면 왼쪽·오른쪽 절반을 누르고 있으면 그쪽으로 간다.
   끌기: 옆으로 크게 밀면(가운데에서 시작하면 조금만 밀어도) 끄는 만큼 따라온다. */
const pointers = new Map();
let activeId = null;
const keys = { left: false, right: false };
let anyInput = false;
let blurred = false;

function restX() {
  // 지금 속도로 멈추면 설 자리(끌기로 바뀌는 순간 덜컥 서지 않게)
  if (!s) return 0;
  const q = s.squad;
  return Math.max(-EDGE, Math.min(EDGE, q.x + (Math.sign(q.vx) * q.vx * q.vx) / 200));
}

function onDown(e) {
  unlock();
  if (mode !== 'play' && mode !== 'card') return;
  if (e.target.closest && e.target.closest('button')) return;
  e.preventDefault();
  const w = scr().w;
  const dead = Math.abs(e.clientX - w / 2) < w * 0.06;
  pointers