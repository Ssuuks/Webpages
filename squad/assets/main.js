import {productImage} from './product-image-art.generated.js';
import {deviceMotionReduced, syncDeviceMotionClass} from './motion-preference.js';
import {presentJoinArt, createJoinPresentation, JOIN_BACKDROP} from './join-art.js';
/* 숫자부대 돌격 — 게임 루프, 조작, 화면 흐름, 저장 */
import {
  DT, START_N, BOSS_GAP, RAID, EDGE, UNLOCK, SIM, prepareLevel, levelTagInfo, starsFor, starGoals, parFor,
  progress, radius, newEndless, segInfo, expectAt,
  CARD, WEAPON, offerOf, cardInfo, fxOf, fxSlots, combosOn, swapCombos,
  relicsOf, mutLv, mutRaw, enhN, tierMax, spMax, fxCan,
  fmtN, bldSpeed, MILESTONE, MESH_IDS, relicFits, spLvMax, bldOf, rerollsOf, relicMax, PET_TEAM_MAX, gunOf, comboParts, comboList, LANES, segMood, petsOf, liveBossTag,
} from './core.js';
import { RELIC_COL, WTIER, troopBoost } from './render.js';
import { troopPromotionTier } from './battle/growth.js';
import {createProductBattleRenderer} from './pix/bg3-source.js';
import { sfx, unlock, setSoundOn, suspend, whenAudio } from './audio.js';
import { createMusic } from './music.js';
import {
  UPGRADES, upgCost, totalStars,
  prog, callOpen, endedCycles, maxCycle, campaignReach, upgLv, heroLvOf, cycleStars, CYCLE_LEVELS, cycLevels, endlessUnlocks, endlessEntered, capStage, finalOpen, allStars, upgMaxAt, heroMaxAt, finLv, finOpenFor, learnedOf, ammoEventReady, ammoOpenOf,
} from './store.js';
import { loadRaidOutbox, stageRaidOutbox as saveRaidOutbox, clearRaidOutbox } from './save.js';   // 방어전 종료 사실 보관함(정본 아님 · 재시도용)
import { bootProductApp, createMarks, storageModeOf, STORAGE_CODES, ISOLATED_PROFILE, FRESH_SAVE_SLOT, saveSlotStorage, createSaveSlotSelection } from './app/product.js';
import { encodeBackupCode, decodeBackupCode, peekBackup, BackupCodeError } from './app/backup.js';
import { legacyView } from './app/game.js';
import { sceneNow, scenesAhead, sceneUpcoming } from './app/commands.js';
import {catalogScenePresentation,narrativeSceneId} from './domain/scene.js';
import { PATCH } from './patch.js';
// Version handshake before the product requests any screen art. A new app may still sit
// under the previous SW while it installs; that worker must keep these requests network-first.
if ('serviceWorker' in navigator && /\/squad\/?(index\.html)?$/.test(location.pathname)) {
  const reportArtVersion = () => navigator.serviceWorker.controller?.postMessage({type:'squad-asset-version',version:'squad-v'+PATCH.ver});
  reportArtVersion();
  navigator.serviceWorker.addEventListener?.('controllerchange', reportArtVersion);
  window.addEventListener('pageshow', reportArtVersion);
}

import {AMMO_LIVE,ammoLiveText} from './catalog/combat-tuning.js';
import {createProductBattleContent,productCombos,productContentDescriptions} from './battle/product.js';
import {createCampaignSession,restoreCampaignSession,mainStoryLevel} from './battle/campaign-session.js';
import {campaignBotInput,newCampaignDisplay,syncCampaignView,bossPatternStates} from './battle/campaign-view.js';
import {createDragInput} from './battle/drag-input.js';
import {mountLiveStatus,mountRecovery,mountBossStatus,patIcon,battleRewardNoticeModel,mountBattleRewardNotice} from './battle/hud-status.js';
import {createRaidSession} from './battle/raid-session.js';
import {campaignLaunchOptions} from './mode/campaign.js';
import {prepareCampaignStageDefinition,stageTypeText} from './mode/campaign-stage-definition.js';
import {TOWN_VISIT,TOWN_TALK,TOWN_UNLOCK,SORTIE_PREP,ENDLESS_PREP} from './c02-scenes.js';
import {c02AmmoEvent,c02AmmoUnlocked,c02Playable,c02RegionAt,C02_LEVELS} from './c02.js';
import {c02StageAt,c02StageTag,prepareC02CampaignLevel} from './mode/c02-campaign.js';
import {C02_GEAR} from './mode/c02-balance.js';
import {c01News,prepareC01CampaignLevel} from './mode/c01-campaign.js';
import {GUIDE_TIP,SQUAD_COUNT,FOE_GUIDES,nextGuide} from './battle/guides.js';
const campaignLevel=(L,cycle=1)=>cycle===2?prepareC02CampaignLevel(L):cycle===1&&L<=C1_LEVELS?prepareC01CampaignLevel(L):prepareLevel(L,cycle);
const campaignBiome=(L,cycle=1)=>cycle===2?(BIOMES.find(b=>b.id===c02RegionAt(L)?.mapId)??biomeOf(L)):biomeOf(L);
/* 지금 판의 지역: 무한모드는 구간의 mapId(가상 레벨은 지역이 아니다), 나머지는 레벨 */
const screenBiome=(s,cycle=1)=>BIOMES.find(b=>s.endless&&b.id===s.mapId)??campaignBiome(s.L||1,s.endless?1:cycle);
const campaignTag=(L,cycle=1)=>cycle===2?c02StageTag(L):tagOf(L);
const c02Ready=(cycle,L)=>cycle===2&&c02Playable(L);
import {ENDLESS_DEFERRED_RELICS} from './battle/endless-loadout.js';
import {endlessBossDef,makeEndlessProduct} from './battle/endless-product.js';
import { formationPortrait, paintedPortrait, villagePlate, VILLAGE_UI_ART, campMood, heroStillPolicy, paintBust, paintCamp, warmBusts } from './settlementart.js';
import { imagesWarm, warmImages } from './vn-player.js';
import { createSceneCover, screenImages } from './scene-cover.js';
import { resolvePoseArt } from './vn-pose.js';
import { heroGrowthForPlayer, trainingCombatNotes, withNextValues, heroBasicStats, powerFormat } from './training-guide.js';
// Battle-skill source expressions: serious slot only. Moru shares the V07 VN family.
const SKILL_FACE_SOURCE = Object.freeze({
  "mungchi": productImage('product.art-concepts.br-character.mungchi.mungchi-vn-serious-v01'),
  "bori": productImage('product.art-concepts.br-character.bori.bori-vn-serious-v01'),
  "nabi": productImage('product.art-concepts.br-character.nabi.nabi-vn-serious-v01'),
  "fox": productImage('product.art-concepts.br-character.moru-sol.moru-sol-vn-pose-serious-v01'),
  "penguin": productImage('product.art-concepts.br-character.penguin.penguin-vn-serious-v01'),
  "cat": productImage('product.art-concepts.br-character.cat.cat-vn-serious-v01'),
  "sprite": productImage('product.art-concepts.br-character.sprite.sprite-vn-serious-v01'),
  "newt": productImage('product.art-concepts.br-character.newt.newt-vn-serious-v01'),
  "puppy": productImage('product.art-concepts.br-character.puppy.puppy-vn-serious-v01'),
  "eutteum": productImage('product.art-concepts.br-character.eutteum.eutteum-vn-pose-serious-v01'),
  "click": productImage('product.art-concepts.br-character.click.click-vn-pose-serious-v01')
});
// Authored HUD face framing: [head center x, crop top y, square side], all normalized to source width.
// The upper silhouette includes hats, ponytails, raised hands and tools, so its width is
// not a reliable head measure. Keep the source art and 128px canvas; only framing differs.
// Align the eye line near 44% of the circle; keep the central lower arc filled by real neck/shoulder.
const SKILL_FACE_CROP = Object.freeze({
  "mungchi": [0.49, 0.133, 0.302],
  "fox": [0.505, 0.044, 0.322],
  "bori": [0.49, 0.037, 0.325],
  "penguin": [0.49, 0.039, 0.257],
  "nabi": [0.49, 0.026, 0.278],
  "cat": [0.475, 0.059, 0.231],
  "sprite": [0.505, 0.029, 0.34],
  "newt": [0.52, 0.09, 0.27],
  "puppy": [0.5, 0.042, 0.335],
  "eutteum": [0.46, 0.121, 0.319],
  "click": [0.525, 0.049, 0.339]
});
import { upgState, heroLimitOf, townPop, townPopInfo, townStageInfo, dayPhase } from './town.js';
import { villageAlerts, prepAlerts, alertAt, markAlert, paintMenuAlerts, ALERT_LABEL } from './alerts.js';
import { createTownView, villageMenus, villageGroups, recordTabs, recordTitle, pastStoryGroups, campfirePastRecords, HOME } from './townview.js';
import { canSup, supportOpen, supLv, deckIds, resForRun, runSig, lapPick, sigLine, leadStar, joined as mateJoined } from './mates.js';
import { createMatesView, joinCardQuote } from './matesview.js';
import { createTrainingView } from './trainingview.js';
import { fillBottomNav } from './bottomnav.js';
import { createTopbar } from './topbar.js';
import { MATE_IDS as TRAIN_MATE_IDS } from './roster.js';
import { canLead as mateCanLead, isAway as mateAway } from './mates.js';
import { MATE_LINES } from './story.js';
import { createStoryView } from './storyview.js';
import { firstSortie, chiefSceneDue, bossBand, patName } from './chronicle.js';
import { raidRecord, raidDue, raidBlocks, raidFall, guardN, guardGear, facSum } from './guard.js';
import { FACS, facLv } from './defense.js';
import { newsBand, labOpt } from './village.js';
import { newsFeed, newsSeenAt, newsReadByList, renderNewsList } from './newsview.js';
import { bonding, plazaInfo, bondInfo, campInfo, winLine, shoutOf, peekBond, pairLine } from './bond.js';
import * as BR from './br.js';
import { sendInfo } from './send.js';
import { questInfo, notesInfo } from './quest.js';
import { decoInfo, joyInfo, dawnMap, coinPct as decoCoinPct } from './deco.js';
import { labInfo } from './lab.js';
import { createFieldView } from './fieldview.js';
import { createRaidView } from './raidview.js';
import { SRC_NAME, LOSS_NAME, recentDamageShares } from './playlog.js';
import { josa, cardNews, keepTogether, effectLines, packLines, fillLines, summaryLines } from './text-lines.js';
import { C1_LEVELS, worldOf, localOf, worldSize, worldEnd, isWorldStart, settledBy, firstSettlementComplete, P01_END, ammoUnlockRegion } from './c1.js';
import { createTelemetry, summarizeTelemetry } from './domain/telemetry.js';
import { HEROES, HERO_IDS, LEAD_IDS, SUP_IDS, MATES, CALL, UNITS, UNIT_IDS, CAPS, FIN, FINALS, finCost, SP_LV_MAX, heroCost, biomeOf, bossNameOf, BIOMES, LORE, PETS, AMMO, AMMO_IDS, ammoText, AMMO_IDS2,
  FX_LV_SOFT, FX_SLOTS, COMBOS, RELICS, RELIC_IDS, MUTATIONS, MUT_IDS, BUILD, RARITY, RELIC_TRIBE, SP_EVO, SP_EVO2, awk, ENH, comboText, unitVal, fx2Val, GUNS, GUN_IDS, gunText, oneDecimal, lvShow, GUN_EVO_TEXT, SUPPLY, SUPPLY_IDS } from './roster.js';
import {
  tagOf, hasTags, mulText, TAG_FIRE, bossEtaOf, bossClash, supportSize, restartCounts, gateAlts, rowOrdinal, nearMiss, diffParts
} from './insight.js';

const battleContent = await createProductBattleContent();
const brByScreen = new WeakMap();
const brFor = st => st && brByScreen.get(st);
function campaignScreen(level,opt,{id,cycle=1,kind,checkpoint}={}) {
  const launch=campaignLaunchOptions(opt,{cycle,kind:cycle===2?'campaign':kind,L:level.L});
  // A restored sortie keeps the growth rules it was launched with (CD-BAL scope: in-progress saves keep their battle rules).
  if(checkpoint)launch.growthV3=checkpoint.battle?.config?.mode?.growthV3!==undefined;
  // Display and battle read the same main-story road.
  const routed=mainStoryLevel(level,{kind:launch.kind,growthV3:launch.growthV3});
  const screen=newCampaignDisplay(routed,opt);
  if(screen.battleTag!==undefined&&typeof checkpoint?.battle?.config?.mode?.tag==='string')screen.battleTag=checkpoint.battle.config.mode.tag;
  const br=checkpoint?restoreCampaignSession({content:battleContent,checkpoint}):
    createCampaignSession({content:battleContent,level:routed,runId:id,
      biome:campaignBiome(level.L,cycle).id,bossGap:BOSS_GAP,star3Troops:starGoals(parFor(level),level).three,troopPromotion:true,...launch});
  brByScreen.set(screen,br);
  return syncCampaignView(screen,br);
}
// ?v3=1 test sortie (64 troops, firepower 10): only in a memory profile (Test Lab town.html), never on the product save.
const endlessV3Test=()=>{if(!ISOLATED_PROFILE)return false;try{return new URLSearchParams(location.search).get('v3')==='1';}catch{return false;}};
function endlessScreen({screen,runId,checkpoint}){
  if(checkpoint&&checkpoint.battle?.config?.runId!==runId)throw new TypeError('Endless run ID mismatch');
  // CD-BAL product scope: every NEW endless run uses combat growth V3. A restored run keeps its checkpoint's rules.
  const bridge=makeEndlessProduct({content:battleContent,screen,runId,checkpoint,...(!checkpoint?{growthV3:true,troopPromotion:true}:{})});
  brByScreen.set(bridge.screen,bridge);
  return bridge.screen;
}
const campaignOpts = (r,pets=r.pets??[]) => ({start:r.start,fire:r.fire,hero:r.hero,pets,ammo:r.ammo,gun:r.gun});
const $ = (id) => document.getElementById(id);
const cvs = $('cv');
const graphicsQuery = new URLSearchParams(location.search);
const renderer = createProductBattleRenderer(cvs,{legacy:graphicsQuery.get('battleArt')==='legacy'||graphicsQuery.get('hd')==='0',pixelGrid:graphicsQuery.get('pixelGrid')==='0'?null:undefined});
renderer.setBossBand(bossBand);
renderer.setLiveHud(true);
const updateLiveStatus=mountLiveStatus($('hudLiveStatus'),(id,scale)=>renderer.icon(id,scale),$('skillFace'),
  {kills:$('hudKills'),distance:$('hudDistance'),effects:$('hudEffects'),hero:$('hudHero')});
const updateRecovery=mountRecovery($('hudRecovery'));
const battleRewardNotice=mountBattleRewardNotice($('battleRewardNotice'));
const updateNearBoss=mountBossStatus($('hudBossNear'),(id,scale)=>renderer.icon(id,scale),$('skillBtn'),$('skillMode'));
/* 조작 계산은 CSS 픽셀 기준(렌더러 버퍼 크기와 무관) */
const scr = () => renderer.screen || renderer.view;

/* ---------- 저장(AR-I-A01): 앱 서비스가 유일한 영구 writer ----------
   화면은 커밋된 진행의 읽기 사본(data)을 읽고, 바꾸는 일은 모두 명령(act)으로 보낸다.
   명령은 소유 도메인 순서로 후보를 만들고 P01 한 번의 비교 후 교체로 확정된다.
   확정 전에는 화면에 성공을 보이지 않는다. */
const saveSelection=createSaveSlotSelection(graphicsQuery,()=>globalThis.localStorage);
const freshSave=saveSelection.fresh;
const slot=freshSave?FRESH_SAVE_SLOT:undefined;
const gameLocalStorage=saveSlotStorage(slot,()=>globalThis.localStorage);
const gameSessionStorage=saveSlotStorage(slot,()=>globalThis.sessionStorage);
const loadRaidSettlement=()=>loadRaidOutbox(gameLocalStorage);
const stageRaidOutbox=p=>saveRaidOutbox(p,gameLocalStorage);
const clearRaidSettlement=id=>clearRaidOutbox(id,gameLocalStorage);
const app = await bootProductApp({slot,storage:gameLocalStorage});
if(freshSave&&app.status==='ready'&&app.durable&&!app.readOnly)saveSelection.rememberFresh();
const openSaveSlot=name=>location.assign(saveSelection.openUrl(location.href,name));
const hasFreshSlot=saveSelection.hasFresh;
/* 부팅 맞추기(옛 syncDefense · onBoot · 장면 정리 자리): M03 sync-defense → M05 boot-village → N01 reconcile-scenes 한 거래.
   바뀐 것이 없으면 쓰지 않는다. 이 탭이 쓰는 탭일 때만(읽기 전용 탭은 쓰는 탭이 맞춘 결과를 받는다) */
const reconcileBoot = async () => {
  if (app.readOnly || app.status !== 'ready') return;
  try { const r = await app.dispatch({ type: 'app.boot' }); if (!r.ok) console.warn('app.boot rejected', r.code); }
  catch (e) { console.warn('app.boot failed', e); }
};
await reconcileBoot();
const marks = createMarks(app);
const readView = () => marks.apply(app.view());
let data = readView();
let topbar = null;   // 공통 상단(topbar.js) — 저장이 바뀔 때마다 자원을 다시 쓴다
let refreshAlerts = null;   // 알림 점 — 저장이 바뀔 때마다 보이는 메뉴의 점을 다시 쓴다(읽음 · 연구 선택 · 호출 · 시설 건설 뒤 점이 남지 않게)
const storageMode = () => storageModeOf(app);
let ownedRunId = null;           // 이 탭이 지금 돌리는 판(체크포인트를 쓸 수 있는 판)
const ownsRun = (id) => !!id && id === ownedRunId && !app.readOnly;
app.subscribe(({ why }) => {
  data = readView();
  topbar?.refresh();
  refreshAlerts?.();
  if (why === 'commit' || why === 'duplicate') return;   // 명령을 보낸 화면이 결과를 받아 다시 그린다
  onAppChange(why);
});
function onAppChange(why) {
  // Storage notifications do not change settings; resize would clear the live canvas.
  if (why === 'save-failed' || why === 'save-recovered') { if (mode === 'title') renderTitle(); return; }
  if (typeof applySettings === 'function') try { applySettings(); } catch { /* 부팅 중 */ }
  if (why === 'restore') {
    story.resetView();
    presentedSceneRouteId=null;
    if(sceneRouteRetryId)$('scrNotice').hidden=true;
    sceneRouteRetryId=null;
  }
  if (why === 'takeover' || why === 'restore') reconcileBoot().then(() => { if (mode === 'title') renderTitle(); });
  if (['remote', 'lost-writer', 'stale', 'takeover', 'restore'].includes(why)) {
    if (ownedRunId && app.readOnly && (['play', 'pause', 'pick', 'card'].includes(mode)||(mode==='result'&&resultView?.bossLoss))) {
      ownedRunId = null;
      toast('다른 탭에서 진행을 이어받았어요. 이 탭의 판은 그 탭에서 이어 하세요.', 3600);
      goTitle();
      return;
    }
    if (mode === 'title') renderTitle();
    else if (mode === 'set') renderSet();
    else if (mode === 'upg') renderUpg();
    else if (mode === 'social') { if(presettled())goTitle(true);else { renderSocial();renderVillageTabs('scrSocial',true); } }
  }
}
const storageText = (code) => code === 'quota' ? '저장 공간 부족\n백업 후 공간 확보 필요'
  : code === 'permission' ? '브라우저 설정에서 저장 허용 필요'
  : code === 'stale-writer' ? '다른 탭에서 진행이 바뀌었어요. 최신 진행에서 다시 시도하세요.'
  : code === 'damaged' ? '저장을 읽지 못해서 지금은 바꿀 수 없어요. 세이브 관리에서 확인하세요.'
  : '저장하지 못했어요. 다시 시도해 주세요.';
let takeoverAsked = false;
function offerTakeover() {
  if (takeoverAsked) return;
  takeoverAsked = true;
  notice('다른 탭에서 열려 있어요', '저장은 한 탭에서만 가능\n계속하면 다른 탭은 저장 안 됨', [
    { label: '이 탭에서 계속하기', primary: true, fn: async () => { takeoverAsked = false; const r = await app.takeover(); toast(r.ok ? '이 탭에서 이어서 저장해요.' : storageText(r.code), 2600); if (mode === 'title') renderTitle(); if(r.ok&&app.game().app.sceneRoute)continueSceneRoute(); } },
    { label: '닫기', fn: () => { takeoverAsked = false; } },
  ]);
}
/* 명령 하나 = 확정 하나. 저장 문제(읽기 전용 · 공간 · 권한)는 여기서 알리고, 규칙 거절은 부른 쪽이 다룬다 */
async function act(cmd) {
  const r = await app.dispatch(cmd);
  if (!r.ok && STORAGE_CODES.includes(r.code)) {
    if (r.code === 'read-only') offerTakeover();
    else toast(storageText(r.code), 3200);
    r.storage = true;
  } else if (!r.ok && !r.why && r.code === 'INSUFFICIENT') r.why = '코인이나 재료가 모자라요';
  return r;
}
const ownerAct = (owner, command) => act({ type: 'owner', owner, command });
const narrativeData = id => app.catalog.get('narrative-scene', 'narrative-scene:' + id)?.data ?? null;
const narrativeEventScenes = event => app.catalog.list('narrative-scene').filter(def =>
  def.data.trigger === 'event' && def.data.condition?.children?.some(x => x.metric?.kind === 'trigger-event' && x.value === event));
/* 명령이 돌려준 마을 소식(M05 · N02 VillageNotice) */
const newsOf = (r) => (r?.events || []).filter((x) => x.event?.type === 'VillageNotice').map((x) => x.event.item);
const randomSeed = () => { try { return crypto.getRandomValues(new Uint32Array(1))[0]; } catch { return Math.floor(Math.random() * 0x100000000) >>> 0; } };
const markTip = (key) => marks.tip(data, key);
/* P02 진단 기록 읽기 · 지우기(정본 아님 — 확정된 명령만 app이 기록한다. 기존 기록도 함께 읽는다) */
const diag = (() => { try { return createTelemetry(gameLocalStorage); } catch { return null; } })();
const loadLog = () => (diag ? diag.query().runs : []);
const runTelemetry = (extra = {}) => ({ v: PATCH.ver, sim: SIM, bot: false, ...extra });
const seen = (d, kind, id) => marks.seen(d, kind, id);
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
let terminalRetry = null;  // 확정하지 못한 종료 결과(이 탭이 들고 있다 · 같은 명령 ID로 다시 저장)
let frameTimes = [];
let autoLow = false;
let lowWatch = false, lowGrace = 0;          // 자동 저사양: 이어지는 플레이 프레임만 보고, 들어온 직후(준비·로딩)는 뺀다
const lowSorted = new Float64Array(120);
let wake = null;
let par = 0;            // 이번 판 별 기준(강화·영웅 반영)
let run = null;         // 이번 판 정보 { id, L, start, fire, support, hero, mode? } — mode 'endless'면 무한모드(L은 그 구간의 가상 레벨)
let lastSaveT = 0;      // 마지막 자동 저장(시뮬레이션 시간)
let skillPressed = false;
let music = null;
let heroPickFromCard = false;
/* 회차(ENDGAME.md 4절): data.cycle = 지금 하는 회차. 판마다 run.cycle. 강화·영웅 상한은 열린 가장 높은 회차(maxCycle)와 그 진행으로 */
const curProg = () => prog(data, data.cycle);
const topCycle = () => (data.endSeen|0)>=1?Math.min(2,maxCycle(data)):1;
const cycName = (c) => `${c}장`;
/* 57.6: 의무병 '방역'으로 안 받는 변이(받는 단계 0)의 글 — 독안개는 깔리지만(화면에 보인다) 병력이 안 준다 */
const wardText = () => '의무병이 막아 줘요';
/* 레벨 이름: 1회차만 있을 때는 '레벨 12', 회차가 열린 뒤에는 '2회차 레벨 12' */
const lvName = (L, c = 1) => (c > 1 || topCycle() > 1 ? `${cycName(c)} 레벨 ${L}` : `레벨 ${L}`);
const upgOf = (id) => upgLv(data, id);
/* 최종 강화(57.7) 셋의 합 — 출격 카드 칩 '최종 +N' */
const finSum = () => finLv(data, 'start') + finLv(data, 'fire') + finLv(data, 'coin');
/* 강화 · 영웅 상한의 상태(57절 상한 단계 — store.capStage)는 마을 점과 함께 읽으려고 town.js에 있다 */
const upgInfo = (u) => upgState(data, u.id);
const heroLimit = () => presettled() ? { ...heroLimitOf(data), cap: 1, settlementLocked: true } : heroLimitOf(data);
/* 다음 상한 단계를 여는 조건(강화·영웅 화면 한 줄 — kind: 'upg' · 'hero'). 단계 2: 최종은 2회차 엔딩 하나로, 올 별3은 중간 단계(57.7). 최종이면 '' */
function nextCapText(stage, kind) {
  const unit = (v) => (kind === 'hero' ? `Lv${v}` : `${v}단계`);
  const mx = kind === 'hero' ? heroMaxAt : upgMaxAt;
  if (stage === 1) return `${unit(mx(2))}까지 강화: 2장 진입 필요`;
  if (stage >= 4) return '';
  const p2 = data.cyc && data.cyc[2] ? Math.min(C02_LEVELS, data.cyc[2].maxL - 1) : 0;
  const current = data.cycle;
  const need = [];
  if (!allStars(data)) need.push(`${unit(mx(3))}: 한 장 전부 ★3 (${cycleStars(data,current)}/${cycLevels(current)*3})`);
  need.push(`${unit(mx(4))}: 2장 엔딩 (${p2}/${C02_LEVELS})`);
  return need.join('\n');
}

/* ---------- 조작 ---------- */
/* 끌기(손가락·마우스 공통): 상대 이동 목표를 유지하며 기존 B01 속도(최대 16m/s)로 따라간다.
   누른 자리로 뛰지 않고, 길 끝을 넘겨 끌면 목표를 제한한다.
   키보드 ← →(A·D)는 책상 시험용으로 남긴다 */
const drag = createDragInput();
const keys = { left: false, right: false };
let anyInput = false;
let blurred = false;
const DRAG_M_PER_PX = () => 10 / (0.8 * scr().col);   // 화면 px → 길 m(길 폭에 맞춘 기존 비율)

function liveBattleMouse(e) {
  return e.pointerType === 'mouse' && e.target === cvs && mode === 'play'
    && (s?.phase === 'run' || s?.phase === 'arena') && !guideHold && !modalOpen();
}
function onRightDown(e) {
  if (e.button !== 2 || !(e.buttons & 2) || !liveBattleMouse(e)) return;
  e.preventDefault();
  pressSkill();
}
function onDown(e) {
  unlock();
  if (e.pointerType === 'mouse' && e.button !== 0) { onRightDown(e); return; }
  if (mode !== 'play' && mode !== 'card') return;
  if (e.target.closest && e.target.closest('button')) return;
  e.preventDefault();
  drag.down(e.pointerId, e.clientX);
  try { cvs.setPointerCapture(e.pointerId); } catch { /* 무시 */ }
  if (mode === 'play') markInput();
}
function onMove(e) {
  // A mouse chord changes buttons on pointermove rather than another
  // pointerdown/up. Right press must not reset an existing left drag.
  if (e.pointerType === 'mouse' && e.button !== -1) {
    if (e.button === 2) onRightDown(e);
    if (e.button === 0) {
      if (e.buttons & 1) {
        if (e.target === cvs) onDown(e);
      } else {
        drag.up(e.pointerId, e.clientX);
        if (mode !== 'play' && !drag.held) drag.discard();
      }
      return;
    }
  }
  const dx = drag.move(e.pointerId, e.clientX);
  if (mode === 'play' && dx !== null && Math.abs(dx) > 8 && !data.tips.dragged) markTip('dragged');
}
function onUp(e) {
  drag.up(e.pointerId, e.type === 'pointerup' ? e.clientX : undefined);
  if (mode !== 'play' && !drag.held) drag.discard();
}
function markInput() {
  if (!anyInput) {
    anyInput = true;
    endTutorial();
  }
}
function endTutorial() {
  if (tutorial) { tutorial = false; $('tut').hidden = true; }
}

function currentInput() {
  let dir = 0;
  let tx = null;
  if (s) tx = drag.target(s.squad.x, DRAG_M_PER_PX(), EDGE);
  if (keys.left !== keys.right) { dir = keys.left ? -1 : 1; tx = null; drag.discard(); }
  return { dir, tx, skill: skillPressed, autoSkill: !!data.set.autoSkill };
}

cvs.addEventListener('pointerdown', onDown, { passive: false });
window.addEventListener('pointermove', onMove);
window.addEventListener('pointerup', onUp);
window.addEventListener('pointercancel', onUp);
cvs.addEventListener('contextmenu', (e) => {
  if (e.button === 2 && liveBattleMouse(e)) e.preventDefault();
});
document.addEventListener('pointerdown', () => unlock(), { capture: true });

/* 한글 입력 상태에서도 되도록 글쇠 위치(code)로 본다 */
const LEFT = (e) => e.key === 'ArrowLeft' || e.code === 'KeyA';
const RIGHT = (e) => e.key === 'ArrowRight' || e.code === 'KeyD';
const SKILL = (e) => e.key === ' ' || e.key === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space';
/* 마우스·키보드 기기면 안내에 글쇠도 적는다 */
const FINE = typeof matchMedia === 'function' && matchMedia('(hover: hover) and (pointer: fine)').matches;
window.addEventListener('keydown', (e) => {
  unlock();
  if (guideHold && mode === 'play') { if (e.key === 'Enter' || e.key === ' ' || e.code === 'Space' || e.key === 'Escape') { e.preventDefault(); closeGuide(); } return; }   // 안내 멈춤: 확인으로만 넘어간다
  if (mode === 'pick') { pickKey(e); return; }
  // Focused mode button keeps its native Space/Enter click, never a manual cast.
  if (e.target===$('skillMode') && (e.key===' '||e.code==='Space'||e.key==='Enter'))return;
  if (LEFT(e)) { keys.left = true; if (mode === 'play') { markInput(); e.preventDefault(); } }
  else if (RIGHT(e)) { keys.right = true; if (mode === 'play') { markInput(); e.preventDefault(); } }
  else if (SKILL(e) && mode === 'play') { pressSkill(); e.preventDefault(); }
  else if (e.key === 'Escape' || e.code === 'KeyP') {
    if (mode === 'play') pause();
    else if (mode === 'pause') resume();
  }
});
window.addEventListener('keyup', (e) => {
  if (LEFT(e)) keys.left = false;
  if (RIGHT(e)) keys.right = false;
});
window.addEventListener('blur', () => {
  blurred = true;
  keys.left = keys.right = false;
  drag.clear();
  pickArm = null;   // 3택 1은 그대로 둔다(판은 어차피 멈춰 있다) — 누르던 카드만 잊는다
  if (mode === 'play') pause();
});
window.addEventListener('focus', () => {
  blurred = false;
  if (mode === 'pick') { pickAt = performance.now(); pickArm = null; }   // 창으로 돌아오는 클릭·알림창을 닫는 손가락이 카드를 고르지 않게(숨김에서 돌아올 때와 같이)
});
/* 승패가 정해진 뒤 결과 화면 전(1~2초 연출 중)에 페이지를 떠나면 그 자리에서 정산한다 */
function settleIfOver(unloading = false) {
  if (s && (mode === 'play') && !attract && (s.phase === 'won' || s.phase === 'lost')) { finish(unloading); return true; }
  return false;
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (settleIfOver()) { /* 정산함 */ }
    else if (mode === 'play') pause();
    else if (mode === 'pause' || mode === 'pick') saveRunNow();
    suspend();
  } else if (mode === 'play') requestWake();
  else if (mode === 'pick') { pickAt = performance.now(); pickArm = null; requestWake(); }   // 돌아오며 화면을 누른 손가락이 카드를 고르지 않게
});
let reenterAtTitle=false;
window.addEventListener('pagehide', () => {
  if(!ownsRun(run?.id))return;
  reenterAtTitle=true;
  // 닫히는 창의 체크포인트는 최선으로만 보낸다. 끝난 판은 다음에 열 때 이어하기 → 정산으로 이어진다(같은 판 번호 · 한 번만)
  if(terminalRetry===run){terminalRetry=null;resultShown=false;finish(true);}
  else if (!settleIfOver(true)) saveRunNow();
  marks.flush();
});
// BFCache may restore the old JS instance after another tab acquired the slot.
window.addEventListener('pageshow',e=>{if(e.persisted&&reenterAtTitle){reenterAtTitle=false;goTitle();}});
/* 다른 탭의 확정은 앱 서비스가 BroadcastChannel로 받아 data를 다시 읽는다(onAppChange) — localStorage 'storage' 감시는 없앴다 */

/* ---------- 뒤로 가기: 게임 중 뒤로 가기 제스처는 일시정지로 ---------- */
let historyArmed = false;
function armHistory() {
  if (historyArmed) return;
  try { history.pushState({ squad: 1 }, ''); historyArmed = true; } catch { /* 무시 */ }
}
window.addEventListener('popstate', () => {
  historyArmed = false;
  if (story.isOpen()) { story.skip(); armHistory(); return; }   // 이야기 상자: 뒤로 가기 = 건너뛰기
  if (!$('scrJoin').hidden) { if (joinPresentation?.playing) joinPresentation.skip(); else if (!$('joinDetails').hidden) setJoinDetails(false); else confirmJoin(); armHistory(); return; }
  if (!$('infoPop').hidden) { closeInfo(); armHistory(); return; }   // 설명 팝업(38절)
  if (!$('scrNotice').hidden && noticeDismiss) { const done = noticeDismiss; noticeDismiss = null; $('scrNotice').hidden = true; done(); armHistory(); return; }
  if (!$('scrNotice').hidden) { if(!terminalRetry&&!pendingRaidResult()&&!sceneRouteRetryId)$('scrNotice').hidden = true; armHistory(); return; }
  if (mode === 'play' || mode === 'pick') { pause(); armHistory(); return; }
  if (mode === 'card' && !$('cardQuestBack').hidden) {
    $('cardQuestBack').click();
    if (mode !== 'title') armHistory();
    return;
  }
  if (mode === 'pause' || mode === 'card') { armHistory(); return; }
  if (mode === 'result') { resultToTown(); return; }   // 결과의 '메뉴로/마을로'와 같다
  if (mode === 'landing') return;
  if (mode === 'title') { goLanding(); return; }
  // 하위 화면은 그 화면의 돌아가기 버튼과 똑같이(일시정지·카드·결과·설정으로 한 단계씩)
  const bk = document.querySelector('.screen:not([hidden]):not([inert]) [data-back]');
  if (bk) bk.click(); else goTitle();
  if (mode !== 'title') armHistory();
});

/* ---------- 진동 ---------- */
let lastVibe = 0;
function vibe(p) {
  if (!data.set.vibe || !navigator.vibrate) return;
  const now = performance.now();
  if (now - lastVibe < 120) return;
  lastVibe = now;
  try { navigator.vibrate(p); } catch { /* 무시 */ }
}

/* ---------- 알림 ---------- */
const resourceHelp = {
  coins: ['코인', () => '부대 강화와 동료 성장에 써요.' + (presettled() ? `\n레벨 ${P01_END} 승리 뒤에 쓸 수 있어요.` : '')],
  parts: ['부품', '마을 방어 보상 등으로 얻어요. 방어 시설을 강화할 때 써요.'],
  stars: ['별', '병력을 많이 남기면 더 받아요. 써도 줄지 않아요.'],
  folk: ['주민', () => {
    const p = townPopInfo(data), rest = p.quest + p.dawn + p.mig, row = (name, n) => `${name} ${n.toLocaleString('ko-KR')}명`;
    return [row('레벨에서 구한 사람', p.rescued), row('되찾은 지역에서 온 사람', p.migrants), row('밤 행렬에서 구한 사람', p.woke), rest ? row('의뢰 · 침식 수색 등', rest) : '', p.gone ? row('끌려간 주민 −', p.gone) + ' (마을 방어에서 구하러 갈 수 있어요)' : '', '별을 더 받으면 레벨에서 더 구해요.'].filter(Boolean).join('\n');
  }, () => townPop(data)],
  guard: ['수비대 병력', '주민 10명마다 1명 늘어요.', () => guardN(data)],
  gear: ['수비대 장비', () => `방어 시설 2단계마다 1단계 올라요.\n지금 시설 모두 ${facSum(data)}단계`, () => guardGear(data)],
};
let resourceButton;
function closeResourceHint() {
  if (!resourceButton) return;
  resourceButton.setAttribute('aria-expanded', 'false');
  resourceButton = null;
  $('resourceHint').hidden = true;
}
document.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-resource],button[data-about],#mapHelp');
  const same = button === resourceButton;
  closeResourceHint();
  if (!button || same) return;
  const key = button.dataset.resource ?? button.dataset.about;
  const [name, about, value] = resourceHelp[key] ?? ['난이도 표시','불꽃 하나: 어려움\n불꽃 둘: 매우 어려움\n쉼: 쉬어 가는 판'];
  const hint = $('resourceHint');
  const title = document.createElement('strong');
  title.textContent = key ? name + ' ' + (value ? value() : key === 'stars' ? totalStars(data) : data[key]).toLocaleString('ko-KR') : name;
  hint.replaceChildren(title, typeof about === 'function' ? about() : about);
  hint.hidden = false;
  resourceButton = button;
  button.setAttribute('aria-expanded', 'true');
  const rect = button.getBoundingClientRect();
  const center = rect.left + rect.width / 2;
  const left = Math.max(8, Math.min(innerWidth - hint.offsetWidth - 8, center - hint.offsetWidth / 2));
  hint.style.left = left + 'px';
  const above = rect.bottom + hint.offsetHeight + 7 > innerHeight && rect.top > hint.offsetHeight + 7;
  hint.classList.toggle('above',above);
  hint.style.top = (above ? rect.top-hint.offsetHeight-7 : rect.bottom+7) + 'px';
  hint.style.setProperty('--tip-x', (center - left) + 'px');
}, true);
window.addEventListener('resize', closeResourceHint);
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeResourceHint(); });
let toastT = 0;
function toast(text, ms = 2200, townOnly = false) {
  if(townOnly && ($('scrTown').hidden || $('scrTown').inert))return;
  const el = $('toast');
  el.classList.toggle('town-only',townOnly);
  el.classList.toggle('hero-only',mode==='hero');
  el.classList.remove('raid-only');
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => { el.hidden = true; }, ms);
}
let stageStartNoticeT=0;
function clearStageStartNotice(){
  clearTimeout(stageStartNoticeT);
  $('stageStartNotice').hidden=true;
}
function showStageStartNotice(text){
  clearStageStartNotice();
  if(!text)return;
  const notice=$('stageStartNotice');
  notice.textContent=text;notice.hidden=false;
  stageStartNoticeT=setTimeout(clearStageStartNotice,1600);
}
/* 46.3 특별 구간 끝 병력 증감 띠(가속 몰이·함정 길·미로·행운 길 끝, 보스 앞 '이번 구간 달리기') */
let zoneT = 0;
const ZONE_NAME = { rush: '가속 몰이', gaunt: '함정 길', maze: '칸막이 미로', luck: '행운 길', run: '이번 구간 달리기' };
function popBanner(name, delta, from, cls, ms) {
  const el = $('zoneBanner');
  if (!el) return;
  $('zoneName').textContent = name;
  $('zoneDelta').textContent = delta;
  $('zoneFrom').textContent = from;
  el.className = cls;
  el.hidden = false;
  el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';   // 연달아 와도 다시 튀어나오게
  clearTimeout(zoneT);
  zoneT = setTimeout(() => { el.hidden = true; }, ms);
}
function showZone(e) {
  const d = Math.round(e.n1 - e.n0);
  popBanner(ZONE_NAME[e.k] || '구간', (d >= 0 ? '+' : '−') + fmtN(Math.abs(d)), `${fmtN(e.n0)} → ${fmtN(e.n1)}명`, d >= 0 ? 'up' : 'down', e.k === 'run' ? 2300 : 1700);
}
/* 74절: 보스전 결과 띠(개편 판) — 걸린 초와 함께 완벽(한 명도 안 잃음 · 금빛, 보너스 코인) · 아슬아슬(들어선 병력의 1/3 아래로 줄고도 잡았다) · 그 밖엔 잃은 병력 */
function showBossClear(e) {
  const from = `${fmtN(e.n0)} → ${fmtN(e.n1)}명`;
  if (e.perfect) popBanner(`보스전 ${e.secs.toFixed(1)}초`, '완벽!', `한 명도 안 잃음 · 코인 +${fmtN(e.bonus)}`, 'gold', 2600);
  else if (e.close) popBanner(`보스전 ${e.secs.toFixed(1)}초`, '아슬아슬!', `${from} (−${fmtN(e.lost)})`, 'near', 2300);
  else popBanner(`보스전 ${e.secs.toFixed(1)}초`, `−${fmtN(e.lost)}`, from, 'down', 1900);
}
/* 확인 창: buttons = [{ label, primary, fn }] */
let noticeDismiss = null;   // 뒤로 가기로 닫아도 이어 갈 일(주요 알림)
function notice(title, text, buttons, { rows = [], dismiss = null } = {}) {
  noticeDismiss = dismiss;
  $('noticeRows').replaceChildren(...rows);
  $('noticeRows').hidden = !rows.length;
  $('noticeText').hidden = !text;
  $('noticeTitle').textContent = keepTogether(title);
  $('noticeText').classList.toggle('lines', Array.isArray(text));
  if (Array.isArray(text)) fillLines($('noticeText'), text); else $('noticeText').textContent = text && keepTogether(text);
  const box = $('noticeBtns');
  box.textContent = '';
  for (const b of buttons) {
    const el = document.createElement('button');
    el.className = 'btn' + (b.primary ? ' primary' : '');
    el.textContent = b.label;
    el.addEventListener('click', () => { unlock(); sfx.click(); $('scrNotice').hidden = true; if (b.fn) b.fn(); });
    box.appendChild(el);
  }
  $('scrNotice').hidden = false;
  setTimeout(() => { const f = box.querySelector('.primary') || box.firstChild; if (f) f.focus({ preventScroll: true }); }, 30);
}

/* ---------- 화면 전환 ---------- */
const SCREENS = ['scrLanding', 'scrTown', 'scrSocial', 'scrLevels', 'scrPast', 'scrRoll', 'scrHero', 'scrUpg', 'scrSet', 'scrBackup', 'scrCard', 'scrPick', 'scrPause', 'scrResult', 'scrEnding', 'scrPet', 'scrLoad', 'scrNotes', 'scrLog', 'scrRaid', 'scrRaidRes', 'scrQuests', 'scrLab', 'scrDawn'];
// 시설과 하위 화면은 진입한 장소를 유지한다. 실제 출격/전투/정산은 마을 배경을 끊는다.
const TOWN_SUBSCREENS = new Set(['scrSocial', 'scrLevels', 'scrPast', 'scrRoll', 'scrHero', 'scrUpg', 'scrSet', 'scrBackup', 'scrEnding', 'scrPet', 'scrNotes', 'scrLog', 'scrRaid', 'scrRaidRes', 'scrQuests', 'scrLab', 'scrDawn']);
const TOPBAR_SCREENS = new Set(['scrSocial', 'scrLevels', 'scrPast', 'scrLog', 'scrHero', 'scrUpg', 'scrLoad', 'scrSet', 'scrBackup', 'scrNotes', 'scrPet', 'scrRaid', 'scrQuests', 'scrLab', 'scrDawn']);
let townSceneVisible = false;
let vnBattleReveal;
/* 화면 가림막(scene-cover.js): 화면이 바뀌는 사이 뒤의 전투 캔버스나 그림 없는 화면이 비치지 않게 한다 */
const reduceDeviceMotion = () => deviceMotionReduced(data?.set?.ignoreSystemReducedMotion);
const stillScreen = () => !!data?.set?.low || autoLow || reduceDeviceMotion();
// 동료 모션(모닥불 전신 · 결과 · 훈련소 · 무전탑 · 방어 화면 상반신)은 기기 동작 감소의 전체 무시와 별개로 허용할 수도 있다.
// 저장 키 campfireMotion은 모닥불 전용이던 때의 이름 그대로 둔다(켜 둔 설정 유지).
const stillHero = () => heroStillPolicy({low: !!data?.set?.low,autoLow,
  reduce: reduceDeviceMotion(),override: data?.set?.campfireMotion === true});
const cover = createSceneCover($('sceneCover'), { still: stillScreen });
const ENTRY_WAIT = 3000, BATTLE_WAIT = 5000, COVER_AFTER = 180;
/* 큰 그림이 있는 첫 화면은 처음 들어갈 때 한 번, 실제로 쓰는 그림이 올 때까지 덮어 둔다 */
const ENTRY_LABEL = { scrLanding: '게임을 불러오는 중…', scrTown: '마을로 이동 중…', scrLevels: '지역을 불러오는 중…', scrUpg: '강화 화면을 불러오는 중…' };
const entered = new Set();
// CSS background URLs are absolute at paint time. Use the same cache keys
// when warming registry paths; failed loads are retried upon a later visit.
const villageUIImages = () => VILLAGE_UI_ART.map(src=>new URL(src,document.baseURI).href);
const villagePlateImage = () => new URL(productImage(villagePlate(townStageInfo(data), dayPhase(data).id).art), document.baseURI).href;
function coverEntry(id) {
  if (id === 'scrResult' && !presettled() && !navigator.connection?.saveData) void warmImages([villagePlateImage()]);   // 돌아갈 마을 그림
  const icons = townSceneVisible || id === 'scrUpg' ? villageUIImages() : [];
  if (!Object.hasOwn(ENTRY_LABEL, id)) {
    if (icons.length && !imagesWarm(icons)) void warmImages(icons, true);
    return;
  }
  const key = id === 'scrTown' ? `${id}:${$(id).dataset.plate}` : id;
  const first = !entered.has(key);
  if (first) entered.add(key);
  const art = [...new Set([...(first ? screenImages($(id)) : []), ...icons])];
  if (!art.length || imagesWarm(art)) return;
  const ready = warmImages(art, true);
  // Re-entry never blocks for a small icon. The first upgrade screen waits
  // only if decoding takes visibly long, using the existing bounded cover.
  if (first) void cover.during(ready, { label: ENTRY_LABEL[id], cap: ENTRY_WAIT, ...(id==='scrUpg'?{after:COVER_AFTER}:{}) });
}
/* 다음 이야기의 그림을 앞 화면에서 미리 받는다(데이터 절약 모드는 제외). 순서는 실제로 열리는 순서: 엔딩 → 깬 뒤 → 합류 → 마을 → 다음 판 카드 */
const STORY_AHEAD = new Set(['scrLanding', 'scrTown', 'scrLevels', 'scrResult']);
function prepareStories(id) {
  if (!STORY_AHEAD.has(id)) { story.stopPreparing(); return; }   // 카드·전투·다른 메뉴로 떠나면 남은 미리 받기를 멈춘다
  if (app.status !== 'ready' || navigator.connection?.saveData) return;
  const cycle = data.cycle, ending = (data.endSeen | 0) + 1;
  const live = () => mode !== 'play' && app.status === 'ready';
  const idle = () => new Promise((resolve) => {
    const go = () => resolve(live());
    if (typeof requestIdleCallback === 'function') requestIdleCallback(go, { timeout: 500 }); else setTimeout(go, 60);
  });
  void story.prepare(firstSortie(data) ? [{ kind: 'first' }] : [
    ...(endedCycles(data) >= ending ? [{ kind: 'ending', cycle: ending }] : []),
    { kind: 'after', ...(id === 'scrTown' ? { safeVillage: true } : {}) },
    ...newlyEarned().map((who) => ({ kind: 'event', event: 'join:' + who })),
    ...(id === 'scrTown' ? [{ kind: 'event', event: TOWN_VISIT }] : []),
    { kind: 'event', event: SORTIE_PREP },
    { kind: 'card', cycle, L: curProg().cur },
  ], idle);
}
/* 출격 카드 뒤의 전투 화면: 이번 판의 지역 그림이 준비될 때까지 숨긴다(직전 판·다른 지역이 비치지 않게) */
let fieldWait = null, screenId = null;
function syncField() {
  // display:none은 렌더러의 캔버스 크기 계약에 영향을 줄 수 있으므로 visibility만 바꾼다.
  $('cv').style.visibility = townSceneVisible || screenId === 'scrLanding' || (screenId === 'scrLevels' && mode === 'title') || (mode === 'card' && fieldWait) ? 'hidden' : '';
}
function revealField() {
  const mine = fieldWait;
  if (!mine) return;
  Promise.race([renderer.prepareEntryArt(s, false), new Promise((r) => setTimeout(r, BATTLE_WAIT))]).then(() => {
    if (fieldWait !== mine) return;
    fieldWait = null;
    syncField();
    if (mode === 'card' && !stillScreen()) $('cv').animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
  });
}
function show(id) {
  if(id!=='scrTown' && $('toast').classList.contains('town-only'))$('toast').hidden=true;
  if(id!=='scrHero' && $('toast').classList.contains('hero-only'))$('toast').hidden=true;
  if(id!=='scrRaid' && $('toast').classList.contains('raid-only'))$('toast').hidden=true;
  closeResourceHint();
  vnBattleReveal?.cancel();
  vnBattleReveal = null;
  // 의뢰 출격 카드에서 게시판으로 돌아올 때도 마을로 복귀한다.
  townSceneVisible = id === 'scrTown' || id === 'scrQuests' || (townSceneVisible && TOWN_SUBSCREENS.has(id));
  const townUnderlay = townSceneVisible && id !== 'scrTown';
  const town = $('scrTown');
  for (const k of SCREENS) $(k).hidden = k !== id && !(k === 'scrTown' && townUnderlay);
  town.inert = townUnderlay;   // 아래 마을의 터치·키보드 포커스·접근성 탐색을 차단
  town.style.zIndex = townUnderlay ? '19' : '';
  screenId = id;
  syncField();
  townView.setActive(id === 'scrTown');
  const groupName = renderVillageTabs(id, townSceneVisible);
  if (TOPBAR_SCREENS.has(id)) topbar.mount($(id), groupName); else topbar.leave();
  // Discover actual art only after the new tab and topbar are mounted.
  coverEntry(id);
  prepareStories(id);
  readNewsAt(id);
  const scrollId={scrEnding:'endScroll',scrCard:'briefScroll',scrLevels:'mapScroll',scrResult:'resScroll',scrRaidRes:'rrScroll',scrPick:'pickScroll',scrRaid:'rdScroll',scrSet:'setScroll',scrBackup:'bkScroll',scrNotes:'notesScroll',scrPet:'petScroll',scrQuests:'fieldQuestBody',scrLab:'fieldLabBody',scrDawn:'fieldDawnBody'}[id];
  if(scrollId){
    if(id==='scrBackup'||id==='scrNotes'||id==='scrCard'||id==='scrEnding')$(scrollId).scrollTop=0;
    trainingView.track($(scrollId));
  }
  $('hud').dataset.battle = s?.mode === 'raid' ? 'raid' : '';
  $('btnPause').hidden = mode !== 'play' && mode !== 'pick';
  $('hud').hidden = townSceneVisible || !(mode === 'play' || mode === 'pause' || mode === 'card' || mode === 'pick' || mode === 'result');
  if(id==='scrCard')showHudCoins(data.coins);
  if(!['play','pause','pick'].includes(mode)){$('hudBossNear').hidden=$('hudLiveStatus').hidden=$('hudHero').hidden=$('hudKills').hidden=$('hudEffects').hidden=true;}
  if(mode!=='play')clearStageStartNotice();
  const touch = mode === 'play';
  $('skillBtn').hidden = !(touch && s && s.hero);
  $('skillMode').hidden=$('skillBtn').hidden;
  syncSkillMode();
  syncSkillAvoidRect();
  syncFormationHudTop();
  if (!touch) $('tip').hidden = true;
  // 3택 1도 일시정지처럼 멈춘 그림으로: 판이 멈춰 시뮬레이션 시간이 안 가니 렌더러도 0.25초 뒤 스스로 멈춘다 — 바로 멈춰 같은 그림을 다시 그리지 않는다
  if (renderer.setFrozen) renderer.setFrozen(townSceneVisible || ['pause', 'result', 'pick', 'title', 'landing', 'quests', 'lab', 'dawn', 'deco'].includes(mode));
  if (renderer.setCard) renderer.setCard(mode === 'card');   // 레벨 카드 뒤에는 병력 숫자·떠오르는 숫자를 그리지 않는다
  const focus = id && $(id).querySelector('[data-focus]');
  // Touch users enter the town without an automatic keyboard focus ring.
  if (focus && !(id === 'scrTown' && globalThis.matchMedia?.('(pointer: coarse)').matches)) {
    setTimeout(() => focus.focus({ preventScroll: true }), 30);
  }
  updateMusic();
}

// Legacy internal 'title' mode is the game hub, never the external title.
function goLanding() {
  mode = 'landing';
  attract = false;
  marks.flush();
  townSceneVisible = false;
  show('scrLanding');
}
function enterGame() {
  if (modalOpen() || app.status === 'incompatible') return;
  if (app.status === 'damaged') { offerDamagedSaveOptions(); return; }
  const stale = !app.readOnly && app.active();
  // A clean first launch goes straight to L1 through the existing story and save gates.
  // A saved route, read-only session, or in-progress battle still belongs to the hub.
  if (!app.readOnly && !stale && !app.game().app.sceneRoute && firstSortie(data)) {
    armHistory();
    tryStart(curProg().cur, {quick:true});
    return;
  }
  if (stale && stale.kind === 'battle' && !usableRun(stale)) discardUnusable().then(() => { if (mode === 'title') renderTitle(); });
  goTitle(true);
  // Resume a saved VN before offering hub navigation; an incidental menu tap must not inherit its sortie callback.
  nextJoinNotice(true);
  armHistory();
}
/* arrive: 전투를 마치고 돌아온 길. 기다리지 않고 바로 이야기를 열어, 마을 메뉴가 먼저 보였다가 이야기에 덮이지 않게 한다 */
function goTitle(deferStory = false, deferOptionalOnBoot = false, arrive = false) {
  if(terminalRetry)$('scrNotice').hidden=true;
  terminalRetry=null;
  ownedRunId=null;
  marks.flush();
  mode = 'title';
  tutorial = false;
  $('tut').hidden = true;
  tipQueue.length = 0;
  tipUntil = 0;
  guideHold = false; $('guide').hidden = true;
  heroPickFromCard = false;
  $('setBack').dataset.back = 'title';
  $('upgBack').dataset.back = 'title';
  $('heroBack').dataset.back = 'title';
  releaseWake();
  renderTitle();
  show(presettled() ? 'scrLevels' : 'scrTown');
  if (!presettled()) startAttract(); else attract = false;
  if(showPendingRaid()||showPendingSettlement())return;
  const next = () => {
    if(deferStory!==true)nextJoinNotice(deferOptionalOnBoot);
    else if(mode==='title')playTownEvent(()=>{renderTitle();offerMajorNotices();})||offerMajorNotices();
  };
  if(arrive)next();else setTimeout(next, 600);
}

/* 숫자 뒤 조사: 레벨 15를 · 레벨 13을 (끝자리 0·1·3·6·7·8은 받침이 있다) */
const eul = (n) => ('013678'.includes(String(Math.abs(Math.floor(n))).slice(-1)) ? '을' : '를');
/* 낱말 뒤 '이/가'(마지막 글자에 받침이 있으면 '이') */
const ga = (w) => { const c = String(w).charCodeAt(String(w).length - 1) - 0xAC00; return c >= 0 && c < 11172 && c % 28 ? '이' : '가'; };
const compact = (n) => {
  try { return n >= 10000 ? new Intl.NumberFormat('ko', { notation: 'compact', maximumFractionDigits: 1 }).format(n) : String(n); } catch { return String(n); }
};
/* 상단 자원: 값을 비교해 사는 화면이 많아 10만 전까지는 줄이지 않는다 */
const purse = (n, tight = false) => (!tight && n < 100000 ? Number(n).toLocaleString('ko-KR') : compact(n));
topbar = createTopbar({ format: purse, amounts: () => ({ coins: data.coins, parts: presettled() ? null : data.parts | 0, stars: totalStars(data) }) });
const ago = (t) => {
  const m = Math.max(0, Math.round((Date.now() - t) / 60000));
  if (m < 1) return '방금';
  if (m < 60) return `${m}분 전`;
  const h = Math.round(m / 60);
  return h < 24 ? `${h}시간 전` : `${Math.round(h / 24)}일 전`;
};

function savedRunDisplay(r) {
  if(r.v!==2&&r.v!==3)return r.state;
  const x=r.state?.battle;
  return {squad:{z:x?.squad?.z??0,n:x?.squad?.n??0},arenaZ:x?.field?.stage?.arenaZ??x?.config?.stage?.arenaZ??1,boss:x?.foes?.boss,endless:r.state?.mode?.policy?.endless};
}
const terminalSavedRun=r=>['won','lost'].includes(r?.state?.battle?.clock?.phase);
const savedRestartCounts=r=>r.v===2?(r.state?.battle?.field?.row??0)>0:restartCounts(r.state);
/* 이어 할 판 = 앱 서비스의 active 슬롯(battle)에 확정된 기록. 규칙이 바뀐 기록은 이어 하지 않는다(출격 · 이어하기 때 run.discard로 비운다) */
const runSource = (r = run) => (r && r.mode === 'endless' ? 'endless' : 'campaign');
const rngOf = (state) => state?.battle?.rng ?? null;
function usableRun(a) {
  const r = a && a.kind === 'battle' ? a.payload : null;
  return r && r.id === a.runId && r.sim === SIM && (r.mode === 'endless' ? r.v === 3 && a.source === 'endless' : r.v === 2 && a.source === 'campaign') ? r : null;
}
function pendingRun() {
  return usableRun(app.active());
}
/* 다시 이을 수 없는 battle 기록(규칙 변경 · 손상)은 정산 없이 비운다 — 진 판으로 세지 않는다(기존 정책) */
async function discardUnusable() {
  const a = app.active();
  if (!a || a.kind !== 'battle' || usableRun(a)) return null;
  const r = await act({ type: 'run.discard', runId: a.runId, source: a.source });
  return r.ok ? a : null;
}

function firstVillageUnlocked() {
  return firstSettlementComplete(data.maxL, app.game().scene);
}
const settlementPending = () => settledBy(data.maxL) && !firstVillageUnlocked();

function renderTitle() {
  $('tVer').textContent = PATCH.ver;   // 패치 노트 버전(새 코드가 불러와졌는지)
  $('tPlayL').textContent = curProg().cur;
  $('townPlan').textContent = `${lvName(curProg().cur, data.cycle)} · ${campaignBiome(curProg().cur,data.cycle).name}`;
  $('tCycle').hidden = topCycle() <= 1;
  $('tCycle').textContent = cycName(data.cycle) + ' · ';
  $('tCoins').textContent = purse(data.coins);
  $('tParts').textContent = purse(data.parts | 0);
  const leader = $('tLeaderFace');
  const lead = data.deck.lead || '';
  if (lead !== (leader.dataset.id || '')) {
    leader.dataset.id = lead;
    if (lead) leader.replaceChildren(townFaceEl(lead, 2));
    else {
      const badge = document.createElement('i');
      badge.className = 'hud-art hud-guard';
      leader.replaceChildren(badge);
    }
  }
  $('tStars').textContent = totalStars(data);
  for (const button of document.querySelectorAll('.town-res button[data-resource]')) {
    button.setAttribute('aria-label', resourceHelp[button.dataset.resource][0] + ' ' + button.textContent + ' 설명');
  }
  $('storeChip').hidden = storageMode() === 'ok';
  $('storeChip').textContent = storageMode() === 'full' ? '저장 공간이 가득 찼어요' : '저장 꺼짐 · 눌러서 확인';
  // 침식 수색은 작전본부에서 연다
  $('endRow').hidden = true; // 원정은 작전본부 내부 탭으로만 진입
  raidView.renderBand();   // 밤 행렬 비상(raidview.js — 단계 5)
  townView.render(data, townFlags(), townAlerts());   // 마을: 건물 · 주민 수 · 마을 단계 · 새 일 점(town.js · townview.js)
  // BT-C: 모래 고개(P01 L15)를 되찾기 전(1회차)에는 마을이 없다 — 출격 · 메뉴만(마을 그림 · 시설 · 동료 · 수비대는 정착 뒤)
  const presettle = presettled();
  $('scrTown').toggleAttribute('data-presettle', presettle);
  if (presettle) $('townNext').textContent = '';
  const raidFirst = raidBlocks(data, data.cycle, curProg().cur);
  $('btnPlay').querySelector('b').textContent = settlementPending()?'정착 이야기':raidFirst?'방어':'출격';
  $('sortieLevel').hidden = settlementPending() || raidFirst;
  if (raidFirst) $('townPlan').textContent = raidFall(data) ? '밤 행렬을 다시 막거나 피해를 감수해야 출격 가능' : '밤 행렬을 막아야 다음 레벨 출격 가능';
  const eb = endlessBest();
  $('tEndless').textContent = eb.runs ? `최고 기록 · 보스 ${eb.best}` : '끝없이 이어진 길을 탐색해요';
  const r = pendingRun();
  $('resumeCard').hidden = !r;
  $('resumeConfirm').hidden = true;
  $('resumeDrop').hidden = terminalSavedRun(r);
  $('resumeGo').textContent = terminalSavedRun(r) ? '결과 보기' : presettle ? '이어서 하기' : '이어하기';
  // SSD7 마을 홈: 이어할 판은 출격 줄 위 한 줄(상태 · 이어하기 · 포기)로만 보인다. 같은 카드·같은 명령
  $('scrTown').toggleAttribute('data-resume', !!r);
  if (r) {
    const st = savedRunDisplay(r);
    const where = terminalSavedRun(r) ? '보상 받기 전' : st.endless && st.endless.offer ? '카드 고르는 중' : st.boss ? '보스전' : `보스까지 ${Math.round(progress(st) * 100)}%`;
    $('resumeInfo').textContent = `${runName(r)} · ${fmtN(st.squad.n)}명 · ${where} · ${ago(r.at)} 저장`;
    $('resumeLine').textContent = `${terminalSavedRun(r) ? '결과 대기' : '전투 중단'} · ${runName(r)}`;
    // 첫 게이트를 지난 판만 진 판으로 센다(무한모드는 진 판이 없다 — 모은 코인을 받고 끝난다)
    $('resumeConfirm').querySelector('.warn').textContent = r.mode === 'endless' ? '이 판을 끝낼까요?\n모은 코인과 기록은 남아요.'
      : savedRestartCounts(r) ? '이 판을 포기할까요? 진 판으로 기록돼요.' : '이 판을 포기할까요?';
  }
  // One resume control and its existing handlers; move it between the two hubs.
  const slot = $(presettle ? 'mapResumeSlot' : 'townResumeSlot');
  if ($('resumeCard').parentElement !== slot) slot.appendChild($('resumeCard'));
  if (mode === 'title') {
    const target = presettle ? 'scrLevels' : 'scrTown';
    if (presettle) {
      townSceneVisible = false;
      attract = false;
      levelsCycle = data.cycle;
      renderLevels();
    }
    if ($(target).hidden || $(target).inert) show(target);
    if (!presettle && !newsWritePending) paintTownNews();
  }
}
/* 저장된 판의 이름: '레벨 12' 또는 '무한모드 3구간' */
function runName(r) {
  if (r.mode === 'endless') return `침식 수색 ${savedRunDisplay(r).endless?.seg??1}구간`;
  return lvName(r.L, r.cycle || 1);
}

/* 타이틀 뒤에서는 봇이 지금 레벨을 대신 돈다 */
function startAttract() {
  attract = true;
  // 뒤 배경은 늘 1회차 배치로(회차 표가 없는 회차의 그 자리 보정을 첫 화면에서 돌리지 않는다)
  const L = Math.min(cycLevels(data.cycle), curProg().cur);
  setTimeout(() => {
    if (!['title', 'levels', 'hero', 'upg', 'set', 'backup', 'pet', 'ending', 'past', 'roll', 'raid'].includes(mode)) return;
    lv = campaignLevel(L);
    s = campaignScreen(lv, {start: START_N + 2 * upgOf('start'), fire: upgOf('fire'), hero: heroForRun(L, data.cycle)}, {id:'attract',kind:'attract'});
    prevZ = s.squad.z;
    renderer.reset();
  }, 40);
}

/* ---------- 마을(town.js · townview.js) — 건물은 지금 화면을 그대로 연다 ---------- */
const townFlags = () => ({ settled: !presettled(), ammoOpen: campaignAmmoIds().some(id => ammoOpenOf(data, id)), endlessMapOpen: endlessMapOpen(), newHero: newlyEarned().length > 0,
  guardOpen: !!data.guard, guardDot: raidView.dot(data) });
/* 열렸지만 아직 안 본 인연 이야기. 소식은 볼 때까지 남기고, 점은 지금 볼 수 있을 때만 찍는다(눌러도 안 열리는 점을 만들지 않는다). */
const bondWaiting = (id, lv) => { const e = bondEpisode(id, lv); return !!e?.lines?.length && !data.story?.seen?.includes(e.sceneId); };
const waitingBonds = () => Object.keys(MATES).filter((id) => bonding(data, id)).flatMap((id) => [1, 2, 3, 4, 5].filter((lv) => bondWaiting(id, lv) && !bondEpisode(id, lv).wait).map((lv) => ({ id, lv })));
/* 알림 점(alerts.js): 마을 메뉴의 길과 출격 준비의 길은 따로 센다 */
const townAlerts = () => presettled() ? [] : villageAlerts(data, { ...townFlags(), bonds: waitingBonds() });
/* 마을 홈은 renderTitle이 그린다. 여기서는 마을에서 연 기능 화면만 */
refreshAlerts = () => {
  const screen = townSceneVisible && screenId !== 'scrTown' && !presettled() ? $(screenId) : null;
  if (screen?.dataset.villageGroup) paintMenuAlerts(screen, screen.dataset.villageGroup, townAlerts());
};
const sortieAlerts = () => presettled() ? [] : prepAlerts(data, BR.prepNews(data));
let upgOnly = '';   // 강화 화면이 보여 줄 칸: '' 모두 · start 훈련소 · fire 대장간 · coin 보급창 · ammo 무기고
const UPG_TITLE = { '': '강화', start: '훈련소', fire: '대장간', coin: '보급창', ammo: '무기고' };
function openCamp() {
  if (presettled()) { sfx.deny(); toast('첫 마을 정착 필요'); return; }
  sfx.click();
  const info = campInfo(data);
  if (!info.due) {
    toast(!info.open ? '모닥불: 시나리오 진행 필요' : info.left ? `모닥불까지 출격 ${info.left}번 남았어요` : '오늘은 들을 이야기가 없어요', 1800);
    return;
  }
  const id = info.id, name = MATES[id] ? MATES[id].name : '동료';
  const shown = { id, name, day: data.town.day | 0, index: peekBond(data, id).q | 0 };
  const manuscript = narrativeData(`br_${id}_camp_0${shown.index + 1}`);
  if (!manuscript?.camp?.choices?.length || !manuscript.frames?.length) { toast('이 모닥불 장면을 불러오지 못했어요', 1800); return; }
  if(modalOpen())return;
  if(story.playChoice(`${name} · 모닥불`,manuscript.frames[0],
    manuscript.camp.choices.map((choice,i)=>({id:String(i),text:choice.choice})),
    async option=>{
      const index=Number(option),result=await answerCampNow(index,shown,{inline:true});
      if(!result.ok)return result;
      const reply=manuscript.camp.choices[index]?.reply||'';
      return {...result,text:reply};
    }, result=>{if(mode==='social')renderSocial();if(result.news?.length)showTownNews();}, manuscript.bgm))armHistory();
}
/* 모닥불 대답은 N02가 확정한다. 질문 번호는 지금 보이는 질문(낡은 대답은 거절) */
let campBusy = false;
const campReplyText = result => result.gain > 0 ? `인연 +${result.gain}` : '대답을 나눴어요.';
async function answerCampNow(i, shown = null, {inline=false} = {}) {
  if (campBusy) return { ok: false, why: 'busy' };
  if (app.readOnly) { if (!inline) offerTakeover(); return { ok: false, code: 'read-only', storage: true }; }
  const info = campInfo(data);
  if (!info.due || (shown && (info.id !== shown.id || (data.town.day | 0) !== shown.day || (peekBond(data, info.id).q | 0) !== shown.index))) { toast('지난 이야기예요', 1600); return { ok: false, code: 'STALE_CAMP', why: 'stale' }; }
  const id = info.id, name = shown?.name || (MATES[id] ? MATES[id].name : '동료');
  campBusy = true;
  let r;
  try { r = await ownerAct('N02', { type: 'answer-camp', id: 'mate:' + id, day: shown?.day ?? (data.town.day | 0), index: shown?.index ?? (peekBond(data, id).q | 0), choice: i }); }
  finally { campBusy = false; }
  if (!r.ok) { if (!r.storage) { sfx.deny(); toast(r.why || '지난 이야기예요', 1800); } renderTitle(); return r; }
  const result = r.value?.outcome || {};
  const news = newsOf(r);
  renderTitle();
  if(!inline) notice(`${name}의 대답`,campReplyText(result),[{label:'좋아요!',primary:true,fn:()=>{if(news.length)showTownNews();}}]);
  return { ok: true, ...result, news };
}
// The existing lobby image layers get their URLs from the same delivery registry.
for (const image of $('scrTown').querySelectorAll('.ux-lobby-scene img[data-product-image]')) {
  image.src = productImage(image.dataset.productImage);
}
const townView = createTownView({ root: $('scrTown'), host: $('townWorld'), onOpen: openBuilding, onNewsOpen: () => { sfx.click(); openTownNews(); }, onNewsClose: dismissTownNews });
const fieldView = createFieldView({
  data: () => data, village: (c) => ownerAct('M05', c), sfx, toast,
  open: (name, id) => { mode = name; show(id); armHistory(); },
  startQuest: (L, cycle) => tryStart(L, { cycle, back: 'quests' }),
  startExpedition: tryEndless,
});
/* 광장 손님 말 걸기: N02가 확정. 거절 이유는 지금 광장 표에서 읽는다(N02 거절에는 글이 없다) */
let plazaBusy = false;
async function talkToVisitor(id) {
  const visitor = plazaInfo(data).who.find((x) => x.id === id);
  if (!visitor) return { ok: false, why: '오늘은 광장에 없어요' };
  if (visitor.tapped) return { ok: false, why: '오늘은 벌써 이야기했어요' };
  if (plazaBusy) return { ok: false, why: '' };
  plazaBusy = true;
  let r;
  try { r = await ownerAct('N02', { type: 'tap-plaza', id: 'mate:' + id, day: data.town.day | 0 }); }
  finally { plazaBusy = false; }
  if (!r.ok) return { ok: false, why: r.storage ? '' : (r.why || '지금은 이야기할 수 없어요') };
  sfx.click(); renderTitle();
  const news = newsOf(r);
  const after=()=>{if(mode==='social')renderSocial();if(news.length)showTownNews();};
  // 한 번 말을 걸면 새 이야기는 한 편만. 새 이야기가 없는 날에는 들었던 일상을 다시 들려준다(점수는 위에서 이미 확정)
  let opened=story.playWhere({kind:'event',event:'daily:'+id,limit:1},after);
  if(!opened){
    const past=new Set(sceneNow(app.catalog,app.game()).past.map(e=>e.id));
    const heard=narrativeEventScenes('daily:'+id).map(narrativeSceneId).filter(key=>past.has(key));
    if(heard.length)opened=replayRecord(heard[(data.town.day|0)%heard.length],after);
  }
  if(!opened&&news.length)showTownNews();
  return { ok: true, line:'오늘 이야기를 나눴어요.', skipSpeak:opened, ...(r.value?.outcome || {}), news };
}
function openLevels() { sfx.click(); mode = 'levels'; levelsCycle = data.cycle; renderLevels(); show('scrLevels'); jumpToLevel(); armHistory(); }
/* 강화 효과 글: 무한모드 몫(' · ' 뒤)은 무한모드가 열렸을 때만(훈련소와 같다) */
const upgText = (u, lv) => endlessMapOpen() ? u.effect(lv) : u.effect(lv).split(' · ')[0];
let heroTab = 'hero';
function openHero(tab = 'hero', id = data.deck.lead, slot) { const reopening=mode!=='hero'; sfx.click(); mode = 'hero'; heroTab = tab; heroPickFromCard = false; matesView.setView(id); trainingView.setView(id, slot); renderHero(); show('scrHero'); if(reopening){const screen=$('scrHero');for(const pane of screen.querySelectorAll('.sheet,.ssd-scroll'))pane.scrollTop=0;} armHistory(); }
function openUpg(only = '') { if (presettled()) { sfx.deny(); toast('첫 마을 정착 필요'); return; } sfx.click(); mode = 'upg'; upgOnly = only; renderUpg(); show('scrUpg'); armHistory(); }
// 파견 소식을 보러 왔으면 파견 탭을 먼저 연다
function openPet(tab = '') { if (!callOpen(data)) return; sfx.click(); mode = 'pet'; matesView.setRadioTab(tab || (BR.newsRows(data).some((x) => x.news.k === 'send') ? 'send' : 'call')); renderPet(); show('scrPet'); armHistory(); }
/* BT-C: 첫 정착(P01 L15) 전에는 마을이 없다 — 레벨 선택 · 영웅 편성만 연다(꾸미기 · 시설 · 수비대 등은 정착 뒤) */
function presettled() { return topCycle() <= 1 && !firstVillageUnlocked(); }
const PRESETTLE_OPENS = ['levels', 'hero'];
for (const button of document.querySelectorAll('.camp-roster')) {
  button.addEventListener('click', () => openBuilding({ opens: 'hero' }));
}
let campMate='',campTab='talk';   // 모닥불에서 고른 동료와 항목(talk 대화·인연 / grow 성장)
function currentVillageTab(id) {
  if(id==='scrUpg')return upgOnly==='ammo'?'ammo':'upg';
  if(id==='scrHero')return heroTab;
  return villageMenus(data,townFlags()).find(t=>t.screen===id)?.id;
}
function renderVillageTabs(id,inTown) {
  if(!id||id==='scrTown')return;
  const screen=$(id),sheet=screen?.querySelector('.sheet');
  if(!sheet)return;
  let nav=sheet.querySelector('.village-tabs');
  if(nav)nav.hidden=true;
  // SSD7 훈련소: 마을에서 연 화면은 아래에 기능군 3묶음(마을 홈과 같은 openBuilding)을 둔다
  let groupsNav=sheet.querySelector('.village-groups');
  if(groupsNav)groupsNav.hidden=true;
  delete screen.dataset.villageGroup;screen.removeAttribute('data-ssd-train');
  const scroll=sheet.querySelector(':scope > .ld-list > .ssd-scroll');
  if(scroll&&id==='scrLog')scroll.scrollTop=0;
  if(scroll&&['scrSocial','scrPast','scrLog'].includes(id))trainingView.track(scroll);
  // 출격 전 강화도 훈련소 SSD 목록을 사용하고 출격 준비로 되돌아간다.
  if(id==='scrUpg'&&!presettled()&&$('upgBack').dataset.back==='card'&&upgOnly===''){
    screen.dataset.villageGroup='training';renderTraining(id);return;
  }
  if(!inTown||presettled()||(id==='scrHero'&&heroPickFromCard))return;
  if(id==='scrLog'&&$('scrLog').querySelector('[data-back]').dataset.back==='set')return;
  if(id==='scrRaid'&&raidDue(data))return;   // 경보 중에는 막을 준비만 한 화면에 가득
  if(id==='scrUpg'&&$('upgBack').dataset.back!=='title')return;
  const active=currentVillageTab(id);
  const records=recordTabs.some(t=>t.id===active);
  const group=records?{id:'records',name:'마을 기록',tabs:recordTabs}
    :villageGroups(data,townFlags()).find(g=>g.tabs.some(t=>t.id===active));
  if(!group)return;
  if(!nav){nav=document.createElement('nav');nav.className='village-tabs';sheet.prepend(nav);}
  nav.hidden=active==='daily';   // 모닥불은 탭이 하나라 화면 제목만 두고 아래 3묶음만 붙인다
  nav.setAttribute('aria-label',group.name+' 기능');nav.replaceChildren();
  const tabs=document.createElement('div');tabs.className='village-tab-list';
  // SSD7 훈련소 틀은 영웅·강화 화면만(연구소는 아직 시안이 없어 기존 모양 + 마을)
  const ssdFrame=group.id==='training'&&(id==='scrHero'||id==='scrUpg');
  for(const tab of group.tabs){
    const btn=document.createElement('button');btn.type='button';btn.className=records?'record-tab':id==='scrLevels'?'map-tab':ssdFrame?'ssd-tab':'btn small';
    btn.dataset.villageTab=tab.id;btn.textContent=tab.name;
    btn.setAttribute('aria-current',tab.id===active?'page':'false');
    btn.addEventListener('click',()=>openBuilding(tab));tabs.append(btn);
  }
  nav.append(tabs);
  const home=document.createElement('button');home.type='button';home.className='btn small village-home';home.textContent='마을';home.hidden=ssdFrame||records||id==='scrLevels';
  home.addEventListener('click',()=>goTitle(true));if(!records)nav.append(home);
  screen.dataset.villageGroup=group.id;
  if(records)return group.name;
  if(!groupsNav){groupsNav=document.createElement('nav');groupsNav.className='village-groups';sheet.append(groupsNav);}
  groupsNav.hidden=false;
  fillBottomNav(groupsNav,[HOME,...villageGroups(data,townFlags())],group.id,g=>{if(g===HOME){sfx.click();goTitle();}else openBuilding({group:g.id});});
  paintMenuAlerts(sheet,group.id,townAlerts());
  if(ssdFrame)renderTraining(id);
  return group.name;
}
const campActor=new Image();   // 같은 그림이면 다시 그려도 모션이 이어지게 한 요소를 계속 쓴다
function renderSocial(){
  const list=$('socialBody'),scene=$('campScene'),roster=$('campRoster');
  for(const el of [list,scene,roster])el.replaceChildren();
  const button=(text,cls,fn)=>{
    const b=document.createElement('button');
    b.type='button';b.className=cls;b.textContent=text;b.addEventListener('click',fn);
    return b;
  };
  const ids=Object.keys(MATES).filter(id=>bonding(data,id));
  const {who}=plazaInfo(data),info=campInfo(data),alerts=townAlerts();
  // 이름 옆 점 → 항목 점 → 이야기 줄 점. 점을 따라 들어왔으면 소식이 있는 동료부터 편다.
  const alertOf=(key,...rest)=>alertAt(alerts,'social','daily',key,...rest);
  paintMenuAlerts($('scrSocial'),'social',alerts);
  if(!ids.includes(campMate))campMate=info.id||ids.find(key=>alertOf(key)==='event')||who.find(v=>!v.tapped)?.id||ids[0];
  if(!campMate){list.textContent='아직 합류한 동료가 없어요.';return;}
  const id=campMate,name=MATES[id].name;
  const unlocked=new Set(sceneNow(app.catalog,app.game()).past.map(entry=>entry.id));
  const bond=matesView.renderBond(data,id,unlocked);
  const story=info.id===id||waitingBonds().some(x=>x.id===id),talked=who.some(v=>v.id===id&&v.tapped);
  if(paintCamp(campActor,id,campMood({story,talked,alarm:!!raidDue(data)}),stillHero))scene.append(campActor);
  const title=document.createElement('h3');
  title.textContent=name;scene.append(title);
  if(bond)scene.append(bond.progress);

  const size=4,first=Math.floor(ids.indexOf(id)/size)*size;
  const select=next=>{
    campMate=next;list.parentElement.scrollTop=0;
    renderSocial();readNewsAt('scrSocial');
    roster.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
  };
  const page=(delta,label)=>{
    const pages=Math.ceil(ids.length/size);
    const target=(first/size+delta+pages)%pages;
    const btn=button(delta<0?'‹':'›','camp-page',()=>select(ids[target*size]));
    btn.setAttribute('aria-label',label);
    const hidden=ids.filter((_,i)=>i<first||i>=first+size);
    markAlert(btn,hidden.map(key=>alertOf(key)).sort((a,b)=>(b==='event')-(a==='event')||b.length-a.length)[0]);
    roster.append(btn);
  };
  if(ids.length>size)page(-1,'이전 동료');
  for(const key of ids.slice(first,first+size)){
    const ready=who.some(v=>v.id===key&&!v.tapped);
    const face=button('','camp-face',()=>select(key)),label=document.createElement('span');
    label.className='camp-name';label.textContent=MATES[key].name;face.append(markAlert(label,alertOf(key)));
    face.prepend(formationFaceEl(key,2));
    face.dataset.mate=key;face.setAttribute('aria-pressed',String(id===key));
    face.classList.toggle('ready',ready);
    face.setAttribute('aria-label',[MATES[key].name,ALERT_LABEL[alertOf(key)],ready&&'대화 가능'].filter(Boolean).join(' · '));
    roster.append(face);
  }
  if(ids.length>size)page(1,'다음 동료');

  const tabs=$('campTabs');tabs.replaceChildren();
  // 합류 전 동료는 대화와 인연만 있다
  if(!mateJoined(data,id))campTab='talk';
  for(const [key,label] of [['talk','대화·인연'],...(mateJoined(data,id)?[['grow','성장']]:[])]){
    const tab=button(label,'ssd-tab',()=>{
      if(campTab===key)return;
      sfx.click();campTab=key;list.parentElement.scrollTop=0;renderSocial();readNewsAt('scrSocial');
      tabs.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
    });
    tab.setAttribute('aria-pressed',String(campTab===key));
    markAlert(tab,alertOf(id,key));
    tabs.append(tab);
  }
  if(campTab==='grow'){list.append(...trainingView.growth(id));return;}

  if(info.id===id){const camp=button('','camp-talk special',openCamp),label=document.createElement('span');label.textContent=name+' · 특별 대화';camp.append(markAlert(label,alertOf(id,'talk','camp')));list.append(camp);}
  const visitor=who.find(v=>v.id===id);
  if(visitor){
    const talk=button(name+(visitor.tapped?' · 대화 완료':' · 대화'),'camp-talk',async()=>{
      let result;
      try{result=await talkToVisitor(id);}catch{result={ok:false,why:'대화를 처리하지 못했어요.'};}
      if(!result.ok)toast(result.why||'지금은 이야기할 수 없어요');
      else if(!result.skipSpeak)toast(result.line||'오늘 이야기를 나눴어요.');
      if(mode==='social')renderSocial();
    });
    talk.disabled=visitor.tapped;list.append(talk);
  }
  if(info.open&&info.left){
    const hint=document.createElement('p');
    hint.textContent='특별 대화까지 출격 '+info.left+'번';list.append(hint);
  }
  const pair=pairLine(data,deckIds(data));
  if(pair?.ids.includes(id)&&narrativeEventScenes('pair:'+pair.ids.slice().sort().join(':')).length)
    list.append(button('동료 이야기','camp-talk',showPairScene));
  // 오늘의 대화 뒤, 긴 인연·일상 목록보다 앞에서 지난 대화에 접근한다.
  const previous=campfirePastRecords(app.catalog,unlocked,id);
  if(previous.length){
    const archive=document.createElement('details'),heading=document.createElement('summary');
    archive.className='camp-past';heading.textContent='지난 특별·동료 대화';archive.append(heading);
    for(const def of previous){
      const key=narrativeSceneId(def);
      archive.append(button(recordTitle(def.data.title,key),'ux-bond-stage',()=>replayRecord(key)));
    }
    list.append(archive);
  }
  if(bond){for(const {lv} of waitingBonds().filter(x=>x.id===id))markAlert(bond.episodes.querySelector(`[data-bond="${lv}"] b`),'event');list.append(bond.episodes);}
  for(const def of narrativeEventScenes('daily:'+id)){
    const key=narrativeSceneId(def);
    if(unlocked.has(key))list.append(button(recordTitle(def.data.title,key),'ux-bond-stage',()=>replayRecord(key)));
  }
}
/* back: 편성에서 왔으면 뒤로가 편성(고르던 칸 그대로)으로 간다 */
function openSocial(id='',tab='talk',back='title'){
  campMate=id;campTab=tab;$('scrSocial').querySelector('[data-back]').dataset.back=back;$('socialBody').parentElement.scrollTop=0;
  mode='social';renderSocial();show('scrSocial');armHistory();
}
function openBuilding(b) {
  if(modalOpen())return;
  if(b.group){
    const group=villageGroups(data,townFlags()).find(g=>g.id===b.group);
    if(!group)return;
    b=group.tabs[0];
  }
  if (presettled() && !PRESETTLE_OPENS.includes(b.opens)) { sfx.deny(); return; }
  if (!presettled() && !villageMenus(data, townFlags()).some(entry => entry.opens === b.opens)) { sfx.deny(); toast('시나리오 진행 필요'); return; }
  if (b.opens === 'levels') openLevels();
  else if (b.opens === 'hero') openHero('hero', b.mate || data.deck.lead);
  else if (b.opens === 'status') openHero('status');
  else if (b.opens === 'pet') void storyFirst('dispatch').then(() => openPet(b.panel));
  else if (b.opens === 'guard') raidView.openSheet(b.panel);
  else if (b.opens === 'quests') fieldView.openBoard();
  else if (b.opens === 'lab') fieldView.openLab();
  else if (b.opens==='daily') openSocial(b.mate);
  else if (b.opens === 'past') openVillagePast('title');
  else if (b.opens === 'dawn') fieldView.openDawn();
  else if (b.opens === 'log') { $('scrLog').querySelector('[data-back]').dataset.back='title';mode='log';logVer=PATCH.ver;renderLog();show('scrLog');armHistory(); }
  else if (b.opens === 'upg') openUpg(b.only);
}
/* 결과 화면의 '마을로' — 마을에 주요 소식이 있을 때만 점을 찍는다(레벨업·강화는 부르지 않는다) */
const markTownDot = () => { $('resDot').hidden = !(alertAt(townAlerts()) === 'event' || townEventDue() || townScene()); };

/* ---------- 영웅 ---------- */
function ownedHero(id) { return heroLvOf(data, id); }
/* 2회차부터는 영웅이 L1부터 함께 간다 */
function heroForRun(L, cycle = 1) {
  const id = data.deck.lead;
  if ((cycle <= 1 && L < UNLOCK.hero) || !id || !ownedHero(id)) return null;
  const star = leadStar(data, id);   // 성 특성(단계 4 — 3성 이상만 판에 실린다)
  return star ? { id, lv: ownedHero(id), star } : { id, lv: ownedHero(id) };
}
function faceEl(id, scale, cls = 'fallback') {
  try {
    const c = renderer.portrait && renderer.portrait(id, scale);
    if (c) { c.classList && c.classList.add('pix'); return c; }
  } catch { /* 아직 그림이 없다 */ }
  const sp = document.createElement('span');
  sp.className = cls;
  sp.textContent = HEROES[id] ? HEROES[id].name[0] : '?';
  sp.style.color = HEROES[id] ? HEROES[id].color : '#fff';
  return sp;
}
const townFaceEl = (id, scale) => paintedPortrait(id, scale, faceEl(id, scale));
// SSD7 훈련소: 고른 영웅의 전신(VN 진지한 표정)과 V3 대장 성장 유형(battle/growth.js, 캠페인 문턱) 한 줄
const formationFaceEl = (id, scale, detail = false) => formationPortrait(id, scale, faceEl(id, scale), {
  detail, motion:!data.set.low&&!autoLow, ignoreDeviceMotion:()=>data.set.ignoreSystemReducedMotion, name:MATES[id]?.name??id,
});
function iconEl(k, scale) {
  try {
    const c = renderer.icon && renderer.icon(k, scale);
    if (c) { c.classList && c.classList.add('pix'); return c; }
  } catch { /* 아직 그림이 없다 */ }
  const d = document.createElement('span');
  d.className = 'dot';
  d.style.background = (UNITS[k] && UNITS[k].color) || '#fff';
  return d;
}
/* 레벨 태그 배지: 도트 불꽃(어려움 1개·매우 어려움 2개) + 이름. 쉼은 글자만. 글꼴마다 🔥 모양이 달라 도트 아이콘을 쓴다 */
function tagBadge(t, label = true, scale = 2) {
  const el = document.createElement('span');
  el.className = 'tagb tag-' + t.tag;
  const fires = TAG_FIRE[t.tag] || 0;
  for (let i = 0; i < fires; i++) {
    let c = null;
    try { c = renderer.icon && renderer.icon('fire', scale); } catch { /* 아직 그림이 없다 */ }
    if (c) { c.classList && c.classList.add('pix'); el.appendChild(c); } else el.append('🔥');
  }
  if (label || !fires) {
    const b = document.createElement('b');
    b.textContent = t.label;
    el.appendChild(b);
  }
  return el;
}
const TAG_LINE = {
  hard: '강한 보스 · 상자와 철창 활용',
  super: '지역 최종 보스',
  rest: '쉬어 가는 판이에요',
};

/* 동료 숙소 · 무전탑(matesview.js — 단계 3): 그리기 도구만 넘긴다 */
function replayRecord(id,done=()=>{}){
  if(modalOpen()||mode!=='social'||!sceneNow(app.catalog,app.game()).past.some(e=>e.id===id))return false;
  const opened=story.play([catalogScenePresentation(id,app.catalog,app.game().scene.history[id])],done,{replay:true});
  if(opened)armHistory();
  return opened;
}
function showPairScene() {
    if (modalOpen() || mode !== 'social') return false;
    const pair = pairLine(data, deckIds(data));
    if (!pair) return false;
    const event='pair:'+pair.ids.slice().sort().join(':');
    const matches=narrativeEventScenes(event);
    if(!matches.length)return false;
    const past=new Set(sceneNow(app.catalog,app.game()).past.map(entry=>entry.id));
    const replay=matches.map(narrativeSceneId).filter(id=>past.has(id))
      .map(id=>catalogScenePresentation(id,app.catalog));
    const where={kind:'event',event};
    const opened=sceneUpcoming(app.catalog,app.game(),where)
      ?story.playWhere(where)
      :replay.length>0&&story.play(replay,()=>{},{replay:true});
    if (opened) { sfx.click(); armHistory(); }
    return opened;

}
/* 열린 이야기를 지금 볼 수 없는 까닭. 볼 수 있거나 이미 봤으면 ''. */
function bondWait(id,lv,sceneId) {
    if(data.story?.seen?.includes(sceneId)||sceneUpcoming(app.catalog,app.game(),{kind:'event',event:`bond:${id}:${lv}`}))return '';
    return raidDue(data)?'밤 행렬을 막은 뒤 이용 가능':mateAway(data,id)?'파견 중':'시나리오 진행 필요';
}
function bondEpisode(id,lv) {
    const def=app.catalog.get('narrative-scene',`narrative-scene:br_${id}_bond_0${lv}`);
    return def&&bondInfo(data,id)?.lv>=lv?{lines:def.data.frames,sceneId:narrativeSceneId(def),wait:bondWait(id,lv,narrativeSceneId(def))}:null;

}
function showBondScene(id,lv) {
    if (modalOpen() || mode !== 'social') return false;
    const episode=bondEpisode(id,lv);
    if (!bonding(data,id) || !episode?.lines.length) return false;
    if(episode.wait){sfx.deny();toast(episode.wait);return false;}
    const {sceneId}=episode;
    const seen=sceneNow(app.catalog,app.game()).past.some(entry=>entry.id===sceneId);
    if(seen)return replayRecord(sceneId);
    const event={kind:'event',event:`bond:${id}:${lv}`};
    const opened=sceneUpcoming(app.catalog,app.game(),event)&&story.playWhere(event,()=>{if(mode==='social'){renderSocial();readNewsAt('scrSocial');}});
    if (opened) armHistory();
    return opened;

}
const matesView = createMatesView({
  data: () => data, roster: (c) => ownerAct('M02', c), village: (c) => ownerAct('M05', c), seed: randomSeed, sfx, vibe, toast, notice, faceEl: townFaceEl, formationFaceEl, growthOf: (id) => heroGrowthForPlayer(id, endlessMapOpen()), petFaceEl: (id, sc) => petFaceEl(id, sc), renderTitle, heroLimit, nextCapText, lvName, eul, compact, ga,
  paintBust: (img, id, mood) => paintBust(img, id, mood, stillHero),
  callOpen: () => callOpen(data), petOpen: () => petOpen(), endlessOpen: endlessMapOpen, pickingForCard: () => heroPickFromCard,
  pickForCard: () => { if (!heroPickFromCard) return false; heroPickFromCard = false; backToCard(); return true; },
  bondEpisode,
  showBondEpisode: showBondScene,
});
// SSD7 훈련소 표시 계층: 같은 상태를 읽고 기존 명령(M02 · 강화 구매)과 openBuilding만 쓴다
const trainingView = createTrainingView({
  data: () => data, roster: (c) => ownerAct('M02', c), sfx, toast, ko: (n) => Number(n).toLocaleString('ko'),
  HEROES, MATES, MATE_IDS: TRAIN_MATE_IDS, PET_TEAM_MAX, UPGRADES,
  heroLv: (d, id) => heroLvOf(d, id), heroCost, canLead: mateCanLead, canSup, isAway: mateAway, joined: mateJoined,
  heroLimit, petOpen: () => petOpen(), slots: () => (petOpen() ? data.pets.slots : 0),
  faceEl: formationFaceEl, paintBust: (img, id) => paintBust(img, id, 'serious', stillHero), growthOf: (id) => heroGrowthForPlayer(id, endlessMapOpen()),
  combatNotes: (d, id, lv) => trainingCombatNotes(id, lv || heroLvOf(d, id), supLv(d, id)), withNextValues,
  basicPower: (d, id, lv) => { const s = heroBasicStats(id, lv || heroLvOf(d, id)); return s ? powerFormat.format(s.power) : ''; },
  upgInfo, upgCost,
  // 최종 강화(최종 단계를 찍은 칸이 +N으로 이어짐, 무한모드 효과) — 후반에도 같은 줄 모양으로
  finalOf: (u) => { if (!(finOpenFor(data, u.id) && FINALS[u.id])) return null; const F = FINALS[u.id], n = finLv(data, u.id); return { name: F.name, n, cost: finCost(n), what: F.what, now: F.v(n), next: F.v(n + 1) }; },
  buyFinal: (u) => { const n = finLv(data, u.id); buyUpgrade('raise-final', u.id, () => finLv(data, u.id) === n && finOpenFor(data, u.id)); },
  buyUpgrade: (u) => { const lv = upgInfo(u).lv; buyUpgrade('raise-upgrade', u.id, () => { const cur = upgInfo(u); return cur.lv === lv && cur.canBuy; }); },
  ammoName: () => ammoName(ammoForRun(false)), gunName: () => GUNS[gunForRun()]?.name ?? '', stars: () => totalStars(data),
  ammoOpen: () => townFlags().ammoOpen,
  openGrowth: (id) => { sfx.click(); openSocial(id, 'grow', 'hero'); },
  openTab: (tab, id, slot) => tab === 'hero' ? openHero('hero', id || data.deck.lead, slot) : openUpg(tab === 'ammo' ? 'ammo' : ''),
  goHome: () => goTitle(true),
  refresh: () => { if (mode === 'hero') renderHero(); else if (mode === 'upg') renderUpg(); else if (mode === 'social') renderSocial(); renderTitle(); },
});
function renderTraining(id) {
  if (id === 'scrHero') trainingView.render('scrHero', heroTab);
  else if (id === 'scrUpg') trainingView.render('scrUpg', upgOnly === 'ammo' ? 'ammo' : 'upg');
}

/* 이야기(storyview.js — 단계 2): 대화 상자 · 지난 이야기 · 주민 명부. 장면은 story.js, 셈은 chronicle.js */
const story = createStoryView({
  lowMotion: () => !!data.set.low || autoLow,
  bgm: (cue) => { storyCue = cue; updateMusic(); },
  data: () => data,
  scene: {
    enqueue: (where) => act({ type: 'scene.enqueue', where }),
    upcoming: where => sceneUpcoming(app.catalog, app.game(), where),
    ahead: where => scenesAhead(app.catalog, app.game(), where),
    definition: id => catalogScenePresentation(id,app.catalog),
    recordTitle,
    catalogPast: () => sceneNow(app.catalog,app.game()).past.filter(s=>s.catalog),
    recordGroups: entries => pastStoryGroups(app.catalog,entries),

    next: () => { const q = sceneNow(app.catalog, app.game()); return q.active ? null : q.nextId; },
    start: async (id) => { const sessionId = 'scene-' + randomSeed().toString(36) + Date.now().toString(36); const r = await ownerAct('N01', { type: 'start-scene', id, sessionId }); return { ...r, sessionId }; },
    finish: (id, sessionId, read) => act({ type: 'scene.finish', id, sessionId, read }),
    advance: (id, sessionId, cursor) => act({ type: 'scene.advance', id, sessionId, cursor }),
    continue: continueSceneRoute,
    active: () => { const a = app.game().app.sceneSession; return a ? { occurrenceId: a.occurrenceId, sessionId: a.sessionId, cursor: a.cursor, replay: a.replay, title: a.title, frames: a.frames } : null; },
  }, cover: () => cover.hold(), sfx, faceEl: townFaceEl, petFaceEl: (id, sc) => petFaceEl(id, sc), pop: () => townPop(data),
  open: (name, id) => { mode = name; show(id); armHistory(); },
  onFirstRecall: () => { if (mode === 'title' && firstVillageUnlocked()) townView.showFirstReturn(); },
  onStale: () => goTitle(),
});
/* 밤 행렬(raidview.js): 비상 띠 · 마을 방어 · 방어전 결과. 셈은 guard.js · defense.js, 판은 core.newRaid */
/* 자동 방어는 M03 한 명령(비용 · 확률 · 보상이 한 번에 확정). 확률 값은 명령과 함께 간다(재전달에도 같은 결과) */
async function settleAutoRaid(expected) {
  const r = await ownerAct('M03', { type: 'auto', c: expected.c, k: expected.k, rolls: [Math.random(), Math.random(), Math.random()] });   // 승패 · 설계도가 나오나 · 어느 설계도
  if (!r.ok) return { ok: false, stale: r.code === 'STALE', why: r.storage ? '' : r.code === 'STALE' ? '이미 끝난 행렬이에요' : (r.why || '지금은 맡길 수 없어요') };
  townTalked = false;
  return { ok: true, ...(r.value?.outcome || {}) };
}
// 고른 칸은 사고 난 뒤 다시 그려도 남는다. want가 있으면 그 칸을 연다.
function defensePanels(prefix, onPanel) {
  const tabs=$(prefix+'Tabs'), list=$(prefix+'Body'), scroll=$(prefix+'Scroll');
  let current, told;
  function sync(reset=false, want){
    const sections=[...list.querySelectorAll('[data-section]')];
    const buttons=[...tabs.querySelectorAll('button')];
    for(const b of buttons)b.hidden=!sections.some(s=>s.dataset.section===b.dataset.panel);
    tabs.hidden=!sections.length;
    const next=(want&&buttons.find(b=>!b.hidden&&b.dataset.panel===want))||(!reset&&buttons.find(b=>!b.hidden&&b.dataset.panel===current))||buttons.find(b=>!b.hidden);
    if(reset||current!==next?.dataset.panel)scroll.scrollTop=0;
    current=next?.dataset.panel;
    for(const b of buttons)b.setAttribute('aria-pressed',String(b===next));
    for(const s of sections)s.hidden=s.dataset.section!==current;
    if(reset||told!==current){told=current;onPanel(current);}
  }
  tabs.addEventListener('click',event=>{
    const b=event.target.closest('button[data-panel]');
    if(!b||b.hidden||current===b.dataset.panel)return;
    current=b.dataset.panel;
    scroll.scrollTop=0;
    sync();
    sfx.click();
  });
  return sync;
}
const raidView = createRaidView({
  // 저장 오류 등 공통 경고는 남기고, 건설·승급 완료 안내만 준비 화면에 한정한다.
  success: (text, ms) => {
    if (mode !== 'raid') return;
    toast(text, ms);
    $('toast').classList.add('raid-only');
  },
  panels:defensePanels('rd', panel => raidView.guide(panel)), still: stillHero,
  data: () => data, defense: (c) => ownerAct('M03', c), purchaseFacility, storyFirst: (id) => storyFirst(id), settleAuto: settleAutoRaid, sfx, vibe, toast, story, goTitle: () => goTitle(), returnTown: () => goTitle(false, false, true),
  leads: () => TRAIN_MATE_IDS.filter((id) => mateCanLead(data, id) && !mateAway(data, id)), faceEl: (id) => formationFaceEl(id, 2),
  confirm: (title, text, label, fn) => { notice(title, text, [{ label, primary: true, fn }, { label: '취소' }]); armHistory(); },
  open: (name, id) => { mode = name; show(id); armHistory(); },
  withWriter: action => withRunSettlement(() => { if (app.active()) { toast('진행 중인 판을 먼저 끝내 주세요', 2200); return; } action(); }),
  start: (level, st, meta) => startRaid(level, st, meta),
});
/* 시설 구매는 M03 build-facility 한 명령. 화면은 보여 준 단계를 함께 보낸다(낡으면 거절) */
async function purchaseFacility(id, expectedLv) {
  if (!expectedLv) await storyFirst(id);
  const r = await ownerAct('M03', { type: 'build-facility', id, expectedLv });
  if (!r.ok) return { ok: false, storage: r.storage, why: r.storage ? '' : r.code === 'STALE' ? '다른 곳에서 이미 바뀌었어요' : (r.why || '지금은 지을 수 없어요') };
  return { ok: true, ...(r.value?.outcome || {}) };
}
const renderHero = () => { matesView.renderHouse(); renderTraining('scrHero'); };
const renderPet = () => matesView.renderRadio();

/* 새로 합류한 영웅 안내(한 명씩) */
function newlyEarned() {
  return BR.pendingAcquisitions(data).filter(x=>x.id!=='click'||(data.endSeen|0)>=2).map(x=>x.id);
}
/* 안내 · 소식 확인은 N03 명령. 화면 이동은 확정 전에 열고, N03이 지금 소식과 같은지 다시 본다 */
const NOTICE_WHY = { STALE_NOTICE: 'stale', SETTLEMENT_UNAVAILABLE: 'unavailable', INVALID_ACTION: 'route' };
async function noticeAct(command) {
  const r = await ownerAct('N03', command);
  if (r.ok) return { ok: true, changed: true, ...(r.value?.outcome || {}) };
  return { ok: false, changed: false, why: r.storage ? (r.code === 'damaged' ? 'corrupt' : 'lock') : (NOTICE_WHY[r.code] || 'stale') };
}
const brActions = {
  acquisitions: () => BR.acquisitionCards(data),
  settlements: () => BR.settlementCards(data),
  mate: id => BR.mateDetail(data,id), life: () => BR.lifeSnapshot(data),
  bondEpisode: (id,lv) => BR.bondEpisode(data,id,lv),
  news: () => BR.newsAction(data), alarm: () => BR.alarmAction(data),
  confirmAcquisition: (token, chooseLead) => noticeAct({ type: 'ack-acquisition', token, ...(typeof chooseLead === 'boolean' ? { chooseLead } : {}) }),
  confirmSettlement: token => noticeAct({ type: 'ack-settlement', token, presented: true }),
  confirmNews: token => noticeAct({ type: 'ack-news', token }),
  seeNews: ids => noticeAct({ type: 'see-news', ids }),
  confirmNewsRows: tokens => noticeAct({ type: 'ack-news', token: tokens.at(-1), action: { kind: 'confirm-rows', tokens } }),
  // Alarm is a separate read-only route. It never consumes the village FIFO.
  moveAlarm: async (token, open) => {
    const desc = BR.alarmAction(data);
    if (!desc || desc.token !== token || typeof open !== 'function') return {ok:false,changed:false,why:'stale'};
    try { return {ok:open({...desc}) === true,changed:false}; }
    catch { return {ok:false,changed:false,why:'route'}; }
  },
  // Open first (screen only), then N03 re-checks the current head and destination.
  moveNews: async (token, open) => {
    const desc = BR.newsAction(data, token);
    if (!desc || !desc.destination || typeof open !== 'function') return {ok:false,changed:false,why:'stale'};
    let opened = false;
    try { opened = open({...desc}) === true; } catch { /* retain news */ }
    if (!opened) return {ok:false,changed:false,why:'route'};
    return noticeAct({ type: 'ack-news', token, action: { kind: 'move', opened: true, destination: desc.destination, targetId: desc.targetId } });
  },
};
let joinWritePending = false;
const modalOpen = () => joinWritePending || !$('scrJoin').hidden || !$('scrNotice').hidden || story.isOpen();
let joinAfter = null;   // 결과 화면에서 띄웠을 때: 닫은 뒤 이어서 할 일
// Result callbacks are transient. Keep the explicit first-recruitment choice
// across a same-tab reload, keyed to this save's unique, unacknowledged receipt.
const MUNGCHI_JOIN_RESUME_KEY = 'squad:join-mungchi:sortie';
function rememberMungchiSortie(L, opts) {
  const r = BR.pendingAcquisitions(data).find(x => x.id === 'mungchi' && x.source === 'progress');
  if (!r || !presettled() || app.readOnly || opts.cycle !== 1 ||
      !Number.isSafeInteger(L) || L < 2 || L > P01_END || curProg().cur !== L) return;
  try {
    gameSessionStorage.setItem(MUNGCHI_JOIN_RESUME_KEY, JSON.stringify({
      token: r.token, L, cycle: opts.cycle, direct: opts.direct === true, holdCard: opts.holdCard === true,
    }));
  } catch {} // A blocked UI cache must not prevent confirmation or change saved progress.
}
function forgetMungchiSortie() {
  try { gameSessionStorage.removeItem(MUNGCHI_JOIN_RESUME_KEY); } catch {}
}
function restoreMungchiSortie(receipt) {
  try {
    const raw = gameSessionStorage.getItem(MUNGCHI_JOIN_RESUME_KEY);
    if (!raw) return null;
    const r = JSON.parse(raw);
    if (r && receipt && r.token === receipt.token && receipt.source === 'progress' &&
        !app.readOnly && !app.active() && presettled() && r.cycle === 1 &&
        Number.isSafeInteger(r.L) && r.L >= 2 && r.L <= P01_END && curProg().cur === r.L &&
        typeof r.direct === 'boolean' && typeof r.holdCard === 'boolean' && !(r.direct && r.holdCard)) return r;
    forgetMungchiSortie();
  } catch { forgetMungchiSortie(); }
  return null;
}
let balanceNote = false;   // 난이도 개편 뒤 처음: 기존 플레이어에게 한 번
/* 마을 소식은 FIFO. 화면을 떠나더라도 확인하지 않은 소식은 큐에 남는다.
   저장 변경은 기존 엔진 townNews() 호출로만 한다. */
let shownTownNews = null;
let newsWritePending = false;
/* 띠 그리기만. 알림함에 남은 것이 있으면 마을에 있는 동안 늘 보인다(renderTitle).
   안 읽은 것이 있으면 가장 새 것과 개수를, 다 봤으면 다시 여는 칸만 보인다. */
function paintTownNews() {
  const inbox = BR.inboxRows(data).filter((x) => newsBand(x.news));
  const unread = inbox.filter((x) => x.unread), head = unread[0];
  shownTownNews = head ? head.id : null;
  if (inbox.length) townView.showNews(head ? newsBand(head.news) : '', unread.length); else townView.hideNews();
  return !!head;
}
function showTownNews() {
  if (mode !== 'title' || presettled() || modalOpen()) return false;
  if (newsWritePending) return true;
  // 글이 없는 옛 소식은 그 자리에서 치운다.
  const stale = BR.newsRows(data).find((x) => !newsBand(x.news));
  if (stale && !app.readOnly) {
    newsWritePending = true;
    brActions.confirmNews(stale.token).then(result => {
      newsWritePending = false;
      if (mode === 'title' && (result.ok || result.why === 'stale')) {
        renderTitle(); showTownNews();
      }
    });
    return true;
  }
  return paintTownNews();
}
/* ×: 띠에 보이는 소식 하나를 봤다고 표시한다. 지우지 않고 알림함에 회색으로 남는다. */
async function dismissTownNews() {
  if (newsWritePending || shownTownNews == null || app.readOnly) return false;
  const id = shownTownNews;
  shownTownNews = null;
  newsWritePending = true;
  const result = await brActions.seeNews([id]);
  newsWritePending = false;
  if (mode !== 'title') return false;
  renderTitle();
  if (!result.ok && result.why !== 'stale') { toast('저장을 다시 확인해 주세요'); return false; }
  return showTownNews();
}
/* 알림 띠를 누르면 알림함을 연다. 새 것이 위, 본 것은 아래 회색. 갈 화면이 남은 소식은 회색이어도 누를 수 있다. */
function openTownNews() {
  if (mode !== 'title' || presettled() || modalOpen() || newsWritePending) return;
  const inbox = BR.inboxRows(data), pending = BR.newsRows(data);
  const menus = villageMenus(data, townFlags());
  const fresh = new Set(inbox.filter((x) => x.unread).map((x) => x.id));
  const tokenOf = new Map(pending.map((x) => [Number(x.token.split(':')[1]), x.token]));
  // newsFeed 는 오래된 것부터 받는다. 끝난 소식에는 갈 곳이 없다.
  const part = (unread) => newsFeed(
    inbox.filter((x) => fresh.has(x.id) === unread).reverse().map((x) => ({ token: tokenOf.get(x.id) ?? 'log:' + x.id, news: x.news })),
    token => token.startsWith('log:') ? null : BR.newsAction(data, token),
    opens => menus.some(m => m.opens === opens)).map((x) => ({ ...x, read: !unread, route: x.token.startsWith('log:') ? null : x.route }));
  const feed = [...part(true), ...part(false)];
  if (!feed.length) { showTownNews(); return; }
  const { frame, scroll } = renderNewsList(feed, { faceEl: id => MATES[id] ? formationFaceEl(id, 2) : null, onOpen: item => followNews(item) });
  notice('마을 소식', '', [{ label: '확인', primary: true }], { rows: [frame] });
  trainingView.track(scroll);
  armHistory();
  if (app.readOnly) return;
  const read = newsReadByList(pending, feed);
  if (fresh.size) settleNews(async () => {
    const seen = await brActions.seeNews([...fresh]);
    return seen.ok && read.length ? brActions.confirmNewsRows(read) : seen;
  });
  else if (read.length) settleNews(() => brActions.confirmNewsRows(read));
}
function followNews(item) {
  sfx.click();
  $('scrNotice').hidden = true;
  openBuilding({ opens: item.route.opens, mate: item.mate ?? undefined });
}
/* 도착지(의뢰 · 파견 · 연구)를 열면 그 소식을 지운다. 어느 단추로 열든 지나는 show()가 부른다. 인연 소식은 이야기를 본 뒤에 지운다.
   실패하면 다음에 열 때 다시 한다. */
function readNewsAt(screen) {
  if (app.readOnly) return;
  // The app command queue serializes this with an in-flight inbox read. Capture
  // the exact destination tokens at entry; do not lose a fast tap while saving.
  const tokens = newsSeenAt(BR.newsRows(data), screen, bondWaiting);
  if (tokens.length) void brActions.confirmNewsRows(tokens);
}
/* 확인 저장 하나. 다른 탭이 먼저 읽었으면(stale) 지금 목록으로 다시 그린다. */
async function settleNews(run) {
  if (newsWritePending) return false;
  newsWritePending = true;
  let result;
  try { result = await run(); } finally { newsWritePending = false; }
  shownTownNews = null;
  if (mode === 'title') { renderTitle(); showTownNews(); }
  if (!result.ok && result.why !== 'stale') toast(result.why === 'route' ? '지금은 열 수 없어요' : '저장을 다시 확인해 주세요');
  return result.ok;
}
let renderingSceneRoute = false;
let presentedSceneRouteId = null, sceneRouteRetryId = null;
function offerSceneRouteRetry(id,fallback) {
  if(app.game().app.sceneRoute?.id!==id)return;
  if(app.readOnly){offerTakeover();return;}
  sceneRouteRetryId=id;
  notice('이야기 진행을 아직 저장하지 못했어요',
    '저장 후 이어서 진행\n(장면은 다시 안 봐도 됨)',[
      {label:'다시 저장',primary:true,fn:()=>continueSceneRoute(fallback)},
    ]);
  armHistory();
}
function continueSceneRoute(fallback) {
  const pending=app.game().app.sceneRoute;
  if(!pending)return false;
  if(renderingSceneRoute)return true;
  if(app.readOnly){offerTakeover();return true;}
  const {route,id}=pending;
  const directCard = route.kind === 'card' && fallback?.sceneCard?.direct &&
    fallback.sceneCard.cycle === route.cycle && fallback.sceneCard.L === route.L;
  renderingSceneRoute=true;
  const uncover=cover.hold({after:COVER_AFTER});
  (async()=>{
    // An ack retry only clears the persisted marker; it never presents the
    // card again or runs ending settlement again. A reload can present it anew.
    if(presentedSceneRouteId!==id){
      if(route.kind==='card' && !directCard){
        if(fallback?.sceneCard?.cycle===route.cycle&&fallback.sceneCard.L===route.L)fallback();
        else tryStart(route.L,{cycle:route.cycle,sceneRoute:true});
        if(mode!=='card' && $('scrNotice').hidden)return;
      } else if(route.kind==='ending-ack'){
        if(!await openEndingScreen(route.cycle)){offerSceneRouteRetry(id,fallback);return;}
      }
      if(app.game().app.sceneRoute?.id!==id)return;
      presentedSceneRouteId=id;
    }
    const ack=await act({type:'scene.route.ack',id});
    if(!ack.ok){
      if(ack.code!=='STALE_SCENE')offerSceneRouteRetry(id,fallback);
      return;
    }
    if(sceneRouteRetryId===id){sceneRouteRetryId=null;$('scrNotice').hidden=true;}
    if(presentedSceneRouteId===id)presentedSceneRouteId=null;
    // A quick continuation must not launch until the authored route is durably acknowledged.
    if(directCard){fallback();return;}
    if(route.kind==='ending-ack' && route.cycle===2) finishChapterTwo();
    // A hub is the boot fallback. Finish its saved marker before entering
    // another story (for example, an ending after the result screen).
    if(route.kind==='hub'){
      if(fallback)fallback();
      else {renderTitle();setTimeout(nextJoinNotice,300);}
    }
  })().catch(error=>{console.warn('Scene continuation',error);offerSceneRouteRetry(id,fallback);})
    .finally(()=>{renderingSceneRoute=false;uncover();});
  return true;
}
/* 주요 알림 자동 팝업: 새로 열린 것 · 밤 행렬 경보. 소개 장면과 합류 화면 뒤, 다음 화면 앞에 한 번.
   바로가기는 마을 알림과 같은 화면 이동을 쓴다. */
const MAJOR_ICON = { crew: 'crew', gear: 'gear', map: 'map', lab: 'lab', alarm: 'alarm' };
function openMajor(row) {
  goTitle(true);
  if (row.opens === 'alarm') raidView.openSheet();
  else openBuilding(row);
}
/* 이미 합류해 있던 동료의 합류 장면은 마을에 왔을 때 보여 준다. 아직 못 본 본편 장면이 남아 있으면 그 장면을 앞세우고 다음 방문에 나온다. */
const townEventDue = () => !story.hasDue({ kind: 'after' }) && story.hasDue({ kind: 'event', event: TOWN_VISIT });
/* 1·2장 마을 장면: 출격이나 방어를 마치고 돌아올 때마다 하나만. 새로 열린 기능의 장면(TOWN_NEW)이 일상 장면(TALK)보다 먼저다.
   이어지는 안내(offerMajorNotices)는 새 탄 소개와 같은 길을 쓴다. */
const TOWN_NEW = Object.freeze({ kind: 'event', event: TOWN_UNLOCK, limit: 1 });
const TALK = Object.freeze({ kind: 'event', event: TOWN_TALK, limit: 1 });
let townTalked = true;   // 출격(finishNow·settleEndless)이나 방어(commitRaidResult·settleSideRaid)를 마친 귀환에서만 한 번 연다. 앱을 켜서 들어온 마을에서는 메뉴를 막지 않는다
/* 해금 장면은 귀환 전에 앱을 껐어도 다시 켠 마을에서 한 번 이어진다(일상 장면은 귀환에서만). */
let unlockOwed = true;
const townScene = () => raidDue(data) || story.hasDue({ kind: 'after' }) ? null
  : (!townTalked || unlockOwed) && story.hasDue(TOWN_NEW) ? TOWN_NEW : !townTalked && story.hasDue(TALK) ? TALK : null;
/* 해금 장면을 못 본 채 그 기능을 처음 쓰려 하면(마을 방어 화면, 앱을 다시 켠 마을 등) 그 장면을 먼저 보여 주고 이어서 처리한다. */
const storyFirst = (feature) => new Promise((done) => {
  const scene = BR.MAJOR_UNLOCKS.find((x) => x.feature === feature)?.scene;
  const where = scene && { kind: 'event', event: TOWN_UNLOCK, only: 'narrative-scene:' + scene };
  if (!where || app.readOnly || !story.hasDue(where) || !story.playWhere(where, () => done())) done();
});
function playTownEvent(after) {
  if (modalOpen() || presettled() || app.readOnly) return false;
  const where = townEventDue() ? { kind: 'event', event: TOWN_VISIT } : townScene();
  if (!where) { if (!raidDue(data) && !story.hasDue({ kind: 'after' })) unlockOwed = false; return false; }
  if (!story.playWhere(where, after)) return false;
  townTalked = true; unlockOwed = false;
  return true;
}
/* 출격 준비에서 고르는 것(탄종 · 지원 자리)은 소개 장면도 알림도 출격 카드 위에서 나온다(2026-12-24 사용자 결정).
   장면 → 새로 열림 알림 → 카드. 바로가기는 출격 정비의 그 항목을 연다. */
const prepSceneDue = () => !presettled() && !story.hasDue({ kind: 'after' }) && story.hasDue({ kind: 'event', event: SORTIE_PREP });
const refreshCard = () => { if (mode === 'card') cardChip(run.hero, run.pet, runCycle > 1 || run.L >= UNLOCK.hero); };
function offerPrep() {
  if (mode !== 'card' || modalOpen() || presettled() || app.readOnly || run?.mode) return;
  if (prepSceneDue() && story.playWhere({ kind: 'event', event: SORTIE_PREP }, () => {
    refreshCard();   // 방금 열린 탄종을 카드의 정비 칸에 반영한다
    offerPrep();
  })) return;
  showUnlocks(BR.prepNotices(data), refreshCard, openPrep);
}
function openPrep(row) {
  if (row.section === 'cardUpg') $('cardUpg').click();
  else openLoad(row.section);
}
function offerMajorNotices(after = null) {
  if (modalOpen() || presettled() || app.readOnly) return false;
  return showUnlocks(BR.majorNotices(data), after, openMajor);
}
function showUnlocks(list, after, open) {
  if (!list.length) return false;
  const seen = () => {
    noticeDismiss = null;
    for (const x of list) markTip(x.tip);
    const items = list.filter(x => x.id !== 'alarm').map(x => x.id);
    if (items.length) void noticeAct({ type: 'log-notice', items }).then(r => { if (r.ok && mode === 'title') { renderTitle(); paintTownNews(); } });
  };
  const confirm = () => { seen(); after?.(); };
  const rows = list.map(x => {
    const row = document.createElement('div'), icon = document.createElement('span'), name = document.createElement('b'),
      text = document.createElement('small'), go = document.createElement('button');
    row.className = 'notice-row';
    icon.className = 'notice-icon'; icon.setAttribute('aria-hidden', 'true');
    if (MAJOR_ICON[x.icon]) icon.classList.add('menu-emblem', 'ssd-icon-' + MAJOR_ICON[x.icon]); else icon.append(iconEl(x.icon, 3));
    name.textContent = x.name; text.textContent = x.text;
    go.type = 'button'; go.className = 'btn'; go.textContent = x.label;
    go.addEventListener('click', () => { sfx.click(); $('scrNotice').hidden = true; seen(); open(x); });
    row.append(icon, name, text, go);
    return row;
  });
  const alarmOnly = list.every(x => x.id === 'alarm');
  notice(alarmOnly ? '비상!' : list.every(x => x.facility) ? '지을 수 있어요' : '새로 열렸어요!', '', [{ label: '확인', fn: confirm }], { rows, dismiss: confirm });
  armHistory();
  if (alarmOnly) sfx.drum(); else sfx.levelUp();
  return true;
}
function nextJoinNotice(deferOptional = false) {
  if (mode !== 'title' || modalOpen() || renderingSceneRoute) return;
  if(resumeResult())return;
  if(continueSceneRoute())return;
  // 이야기(단계 2): 처음 실행의 프롤로그 · 이긴 뒤 못 본 장면(합류 · 새벽 · 장 끝)을 먼저 — 대장 합류 안내는 그 뒤에
  const again = () => { renderTitle(); setTimeout(() => nextJoinNotice(deferOptional), 300); };
  // Reopening the menu doesn't replace the user's decision to take a sortie.
  // Restore active VN and the actual first village/safe-defense transition.
  const resumeOrRequired = !!app.game().app.sceneSession || settlementPending()
    || (!data.story?.seen?.includes('br_p02_chief') && chiefSceneDue(data,{safeVillage:true}));
  if ((firstSortie(data) && story.playFirst(again)) || ((!deferOptional || resumeOrRequired) && story.playAfter(again, true))) return;
  const recruit = presettled() && !app.readOnly && !app.active()
    ? BR.pendingAcquisitions(data).find(x => x.id === 'mungchi') : null;
  const resumeSortie = restoreMungchiSortie(recruit);
  // Existing saves without a remembered choice can still finish confirmation,
  // but do not launch a battle from an assumption about the lost callback.
  if (recruit && (resumeSortie || data.story?.seen?.includes('join_mungchi'))) {
    if (resumeSortie) joinAfter = () => tryStart(resumeSortie.L, {
      cycle: resumeSortie.cycle, direct: resumeSortie.direct,
      holdCard: resumeSortie.holdCard, afterStoryDone: true,
    });
    if (openJoin(recruit.id)) return;
    if (resumeSortie) joinAfter = null;
  }
  const id = deferOptional ? null : newlyEarned()[0];
  if (!id && (playTownEvent(again) || offerMajorNotices(again))) return;
  if (!id) { if (!pendingEnding() && !showStoryNote() && !showBalanceNote() && !showEndgameNote() && !showTownNews()) maybeNudge(); return; }
  openJoin(id);
}
/* 규칙(SIM)이 바뀔 때마다 기존 플레이어에게 한 번 알린다. 숫자 = 규칙이 바뀐 SIM */
const BALANCE_SIMS = [5, 6, 7, 8, 9];
function showBalanceNote() {
  if (!balanceNote) return false;
  balanceNote = false;
  const changed = BALANCE_SIMS.some((v) => v > (data.seenSim | 0) && v <= SIM);
  act({ type: 'app.marks', seenSim: SIM });
  if (!changed) return false;
  notice('난이도가 새로 맞춰졌어요', '받은 별과 강화는 그대로', [{ label: '알겠어요', primary: true }]);
  return true;
}
/* 93절 세계관: 처음 한 번(기존 플레이어에게도) — 좀비에게 빼앗긴 여섯 지역을 숫자부대가 되찾는다. 설정 → '이야기'로 다시 본다 */
function showStoryNote() {
  if (data.tips.townStory) return false;
  markTip('townStory');
  markTip('story');
  // 단계 2: 새 플레이어는 프롤로그 장면이 대신한다. 이미 진행한 저장은 지난 장면을 본 것으로 치고 이 안내만 한 번
  if (!((data.plays | 0) > 0 || data.maxL > 1)) return false;
  notice('마을과 이야기가 생겼어요', '구한 사람들이 마을에 모여요\n지난 이야기: 정착 후 ‘기록’', [{ label: '알겠어요', primary: true }]);
  return true;
}
/* 엔드게임이 생긴 것을 기존 플레이어(아직 엔딩 전)에게 한 번 알린다 */
function showEndgameNote() {
  if (data.tips.endgame) return false;
  markTip('endgame');
  if (data.maxL <= 1 || endedCycles(data) >= 1) return false;
  notice('1장 엔딩', `1장 엔딩: 레벨 ${CYCLE_LEVELS} 대왕 곰곰이 격파 필요`, [{ label: '확인', primary: true }]);
  return true;
}
let joinPresentation = null;
function setJoinDetails(show, focus = true) {
  const button = $('joinInspect'), details = $('joinDetails'), el = $('scrJoin');
  if (joinPresentation?.playing || (show && !matesView.renderJoinDetails(details, el.dataset.id))) return;
  details.hidden = !show;
  $('joinFace').hidden = show;
  $('joinSummary').hidden = show;
  el.classList.toggle('join-inspecting',show);
  button.setAttribute('aria-expanded', String(show));
  $('joinInspectLabel').textContent = show ? '소개로 돌아가기' : '자세히 보기';
  if (focus) button.focus({ preventScroll: true });
}
function openJoin(id, {storyReady=false} = {}) {
  const el = $('scrJoin'), receipt = BR.pendingAcquisitions(data).find(x => x.id === id);
  if (!receipt || !el.hidden || !HEROES[id]) return false;
  // Both receipts can be waiting together. Finish the search introduction before either join scene.
  if (!storyReady && (id === 'eutteum' || id === 'click') && !endlessEntered(data) &&
      story.playWhere({kind:'event', event:TOWN_UNLOCK, only:'narrative-scene:c2_unlock_endless'}, () => openJoin(id))) return true;
  // Mungchi's clip belongs to the authored VN, not the receipt UI.
  // The ordinary card continues to own acknowledgement.
  if (!storyReady &&
      story.playWhere({kind:'event',event:'join:'+id},()=>openJoin(id,{storyReady:true}))) return true;
  const H = HEROES[id];
  $('joinName').textContent = MATES[id]?.name || H.name;
  $('joinSummary').textContent = `“${joinCardQuote(data, id)}”`;
  $('joinStatus').textContent = '';
  el.dataset.id = id;
  el.dataset.receipt = receipt.token;
  const stillOnly = data.set.low || autoLow;
  joinPresentation?.destroy();
  joinPresentation=null;
  el.querySelector('.join-sheet').style.setProperty('--join-backdrop', `url("${JOIN_BACKDROP}")`);
  presentJoinArt($('joinFace'), id, () => joinStandIn(id));
  setJoinDetails(false, false);
  el.hidden = false;
  armHistory();
  joinPresentation=createJoinPresentation(el,{id,stillOnly,ignoreDeviceMotion:()=>data.set.ignoreSystemReducedMotion,
    onReveal:()=> $('joinConfirm').focus({preventScroll:true}),
    onPlay:()=> $('joinSkip').focus({preventScroll:true})});
  joinPresentation.start();
  // 합류 곡(updateMusic)이 흐른다. 음악을 껐으면 짧은 신호음만
  updateMusic();
  if (!data.set.music) sfx.join();
  return true;
}
/* 합류 전신이 아직 연결되지 않은 동료: 정산 화면과 같은 제품 연결 포즈를 쓰고, 없을 때만 얼굴 도트 */
function joinStandIn(id) {
  const pose = resolvePoseArt('pose:' + id + ':happy');
  if (!pose) return townFaceEl(id, 4);
  const image = document.createElement('img');
  image.alt = ''; image.decoding = 'async';
  image.onerror = () => image.replaceWith(townFaceEl(id, 4));
  image.src = pose;
  return image;
}
async function confirmJoin() {
  const el = $('scrJoin'), token = el.dataset.receipt, joinedId=el.dataset.id;
  if (el.hidden || joinWritePending || joinPresentation?.playing) return;
  joinWritePending = true;
  const buttons = [$('joinConfirm'), $('joinInspect')];
  buttons.forEach(b => { b.disabled = true; });
  $('joinStatus').textContent = '';
  let result;
  try {
    // N03 only acknowledges the notice. M02 already granted ownership in settlement.
    result = await brActions.confirmAcquisition(token, false);
  } catch {
    result = {ok:false,why:'lock'};
  } finally {
    joinWritePending = false;
    buttons.forEach(b => { b.disabled = false; });
  }
  if (!result.ok && (result.why !== 'stale' || BR.pendingAcquisitions(data).some(x=>x.token===token))) {
    $('joinStatus').textContent = '확인을 저장하지 못했어요. 다시 눌러 주세요.';
    return;
  }
  joinPresentation?.destroy(); joinPresentation=null;
  el.hidden = true;
  updateMusic();
  $('joinFace').replaceChildren();
  $('joinDetails').replaceChildren();
  const after = joinAfter;
  joinAfter = null;
  if (joinedId === 'mungchi') forgetMungchiSortie();
  const continueFlow=()=>{if(after){after();return;}renderTitle();setTimeout(nextJoinNotice,300);};
  if(story.playWhere({kind:'event',event:'join:'+joinedId},continueFlow)){armHistory();return;}
  continueFlow();
}

/* ---------- 지원(단계 3 — 덱의 지원 칸, 판에는 지금 펫 자리로: 성 s = 펫 Lv 2s) ---------- */
const petOpen = () => endlessOpen() && (supportOpen(data) || endlessParam);
/* 출격하는 지원(열린 칸까지 · 지원 솜씨가 있는 합류한 동료) — 첫 칸이 판의 s.pet */
function petsForRun() {
  if (!petOpen()) return [];
  return data.deck.sup.filter((id) => canSup(data, id)).slice(0, Math.min(PET_TEAM_MAX, data.pets.slots)).map((id) => ({ id, lv: supLv(data, id) }));
}
const petForRun = () => petsForRun()[0] || null;
/* 이 판의 덱(대장 → 지원 차례) — 판 상태에서 읽는다(이어하기에도 같다) */
const deckOfRun = (st) => [...(st && st.hero ? [st.hero.id] : []), ...petsOf(st).map((p) => p.id)];
const setAmmo = (endless, id) => ownerAct('M02', { type: 'set-ammo', mode: endless ? 'endless' : 'campaign', id: id ? 'roster-ammo:' + id : null });
const setGun = (id) => ownerAct('M02', { type: 'set-gun', id: 'roster-gun:' + id });
/* 탄종(ARSENAL.md 3절): 고른 탄종이 지금 모은 별로 열려 있으면 그 id, 아니면 ''(보통탄) */
/* 캠페인(data.ammo.sel)과 무한모드(data.ammo.selE)는 따로 고른다 — 무한모드 전용 탄(24절)은 무한모드 준비 화면에만 나온다 */
// 별로 여는 탄은 모은 별을, 이야기로 여는 탄과 아직 이른 탄은 진행을 알린다
const ammoWait = (id, A) => ammoEventReady(data).includes(id) ? 'prep' : ammoUnlockRegion(id) || c02AmmoEvent(id) && totalStars(data) >= A.stars ? 'story' : 'stars';
const ammoLockLabel = (id, A) => ({prep:'다음 출격 준비에서 열림',story:'시나리오 진행 필요',stars:`★ ${totalStars(data)}/${A.stars}`})[ammoWait(id, A)];
const ammoLockHint = (id, A) => ({prep:'다음 출격 준비에서 열림',story:'시나리오 진행 필요',stars:`별 ${A.stars}개 필요 · 현재 ${totalStars(data)}개`})[ammoWait(id, A)];
const campaignAmmoEligible=id=>!AMMO[id]?.b2||(['shock','acid'].includes(id)&&c02AmmoUnlocked(id,data.cyc?.[2]?.maxL??1));
const campaignAmmoIds=()=>AMMO_IDS2.filter(campaignAmmoEligible);
function ammoForRun(endless = false) {
  const id = data.ammo && (endless ? data.ammo.selE : data.ammo.sel);
  return id && ammoOpenOf(data, id) && (endless||campaignAmmoEligible(id)) ? id : '';
}
function renderAmmo() {
  const endless = false;   // 강화 화면은 캠페인 탄 넷 — 무한모드 탄은 무한모드 출격 카드의 '전투 정비'에서
  $('ammoStars').textContent = '';
  const list = $('ammoList');
  list.textContent = '';
  const cur = ammoForRun(endless);
  for (const id of ['', ...(endless ? AMMO_IDS2 : campaignAmmoIds())]) {
    const A = { name: '보통탄', stars: 0, ...(id ? AMMO[id] : {}), ...battleAmmoText(id) };
    if (A.good) A.good = A.good.replace('(침식 수색 전용)', '');
    const open = !id || ammoOpenOf(data, id);
    const card = document.createElement('div');
    card.className = 'upg' + (open ? '' : ' locked');
    const head = document.createElement('div');
    head.className = 'upg-head';
    const b = document.createElement('b');
    b.textContent = A.name;
    head.appendChild(b);
    card.appendChild(head);
    const eff = document.createElement('p');
    eff.className = 'upg-eff';
    eff.textContent = A.bad ? `${A.good}\n대신 ${A.bad}` : A.good;
    card.appendChild(eff);
    const btn = document.createElement('button');
    btn.className = 'buy';
    btn.textContent = !open ? ammoLockLabel(id, A) : id === cur ? '사용 중' : '고르기';
    btn.disabled = !open || id === cur;
    if (!open) btn.setAttribute('aria-label', `${A.name} — ${ammoLockHint(id, A)}`);
    btn.addEventListener('click', async () => { sfx.click(); const r = await setAmmo(false, id); if (!r.ok && !r.storage) { sfx.deny(); if (r.why) toast(r.why); } renderAmmo(); });
    card.appendChild(btn);
    list.appendChild(card);
  }
}
/* 총 종류(캠페인 · 무한모드 공통): 고른 총이 모은 별로 열려 있으면 그 id, 아니면 기관단총 */
const gunOpen = (id, stars) => !!GUNS[id] && stars >= GUNS[id].stars;
const gunChoice = (stars = totalStars(data)) => GUN_IDS.some((id) => id !== 'rifle' && gunOpen(id, stars));   // 고를 총이 있나
function gunForRun() {
  const id = data.gun && data.gun.sel;
  return id && gunOpen(id, totalStars(data)) ? id : 'rifle';
}
function petFaceEl(id, scale) {
  try { const c = renderer.petFace && renderer.petFace(id, scale); if (c) { c.classList.add('pix'); return c; } } catch { /* 아직 그림이 없다 */ }
  const sp = document.createElement('span');
  sp.className = 'fallback';
  sp.textContent = id === 'egg' ? '알' : PETS[id] ? PETS[id].name[0] : '?';
  return sp;
}
/* ---------- 엔딩 · 회차(ENDGAME.md 3·4절) ---------- */
/* 이 레벨을 맞춘 기대 강화(그 회차)보다 시작 병력·화력이 낮은가 — 진 판에서 '강화하고 다시'를 권할 때 */
function gearGap(L, cyc) {
  const e = cyc===2?C02_GEAR:expectAt(L,cyc); // 2장은 열릴 때 살 수 있는 강화를 산 부대에 맞춘다(CD-BAL §3.18)
  const out = { below: [], gap: 0 };
  for (const u of UPGRADES) {
    if (u.id !== 'start' && u.id !== 'fire') continue;
    const have = upgOf(u.id);
    if (have < (e[u.id] | 0)) { out.below.push(u.name); out.gap += (e[u.id] | 0) - have; }
  }
  return out;
}
/* 회차 c로 넘어가 그 회차의 이어 할 레벨을 시작한다 */
async function startCycle(c) {
  if(c<1||c>topCycle()||(c===2&&(data.endSeen|0)<1)){goTitle(true);return;}
  const k = Math.max(1, Math.min(topCycle(), c));
  if (data.cycle !== k) {
    const r = await ownerAct('M01', { type: 'select-cycle', cycle: k });
    if (!r.ok) { if (!r.storage) sfx.deny(); return; }
  }
  tryStart(prog(data, k).cur, { cycle: k });
}
/* 엔딩 화면: 회차 마지막 판 뒤, 다음 작전 및 보상 안내. */
let endingCycle = 0;
/* 엔딩: 이야기 장면(1회차 '빈 탈' · 2회차 '폐장')을 먼저 보여 주고 엔딩 화면 */
function openEnding(c) {
  if(continueSceneRoute())return;
  if (story.playEnding(c, () => openEndingScreen(c))) return;
  openEndingScreen(c);
}
async function openEndingScreen(c) {
  endingCycle = c;
  // 첫 엔딩 선물(부품 CALL.parts)과 본 엔딩 표시는 campaign.ending 한 확정(M01 + M04). 실패해도 화면은 보여 주고 다음에 다시 받는다
  mode = 'ending';
  const firstEnding=(data.endSeen|0)<c;
  const endingResult = await act({ type: 'campaign.ending', cycle: c });
  if (mode !== 'ending') return false;
  if (firstEnding && endingResult.ok) townTalked = false;   // 엔딩을 보고 돌아가는 것도 귀환이다(앱을 다시 켜서 본 엔딩 포함)
  // A routed ending must release its persisted marker before the next story can be queued.
  if (c === 2 && endingResult.ok) {
    if (!app.game().app.sceneRoute) finishChapterTwo();
  } else showEndingSummary(c, firstEnding && endingResult.ok);
  return endingResult.ok;
}
function finishChapterTwo() {
  const receipt = newlyEarned().find(id => id === 'eutteum' || id === 'click');
  if (receipt && openJoin(receipt)) { joinAfter = finishChapterTwo; return; }
  showEndingSummary(2, true);
}
function showEndingSummary(c, rewarded) {
  mode = 'ending';
  $('endTitle').textContent = c > 1 ? `${cycName(c)} 완료!` : '작전 완료!';
  $('endLine').textContent = c > 1 ? `마지막 퍼레이드를 마치고 마을로 돌아왔어요.` : '대왕 곰곰이를 물리치고 여섯 지역을 모두 되찾았어요!';
  const st = data.stats;
  const lines = [
    [`${cycName(c)} 별`, `★ ${cycleStars(data, c)} / ${cycLevels(c) * 3}`],
    ['총 처치', `${compact(st.kills | 0)}`],
    ['잡은 보스', `${st.bossKills | 0}`],
    ['최대 병력', `${fmtN(Math.floor(st.maxN) || 0)}명`],
  ];
  if(c===1 && rewarded)lines.push(['새 탄종 열림','관통탄 · 으뜸의 선물']);
  if(c===2 && rewarded){
    if(ownedHero('eutteum') && canSup(data,'eutteum'))lines.push(['으뜸 합류','대장 · 지원']);
    if(ownedHero('click'))lines.push(['딸깍 · 전 판 ★★★','대장']);
  }
  $('endMenu').hidden=c===2;
  $('endEndless').hidden=!endlessMapOpen();
  $('endEndless').parentElement.hidden=c===2&&!endlessMapOpen();
  $('endStats').innerHTML = lines.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('');
  // 57절 상한 단계: 1회차 엔딩 = 진행 조건 없이 20단계 · Lv7, 57.7 2회차 엔딩 · 올 별3이 한 칸씩(+5단계 · +1레벨) — 둘 다면 최종 30단계 · Lv9, 그 뒤 회차는 상한이 더 안 오른다
  const cs = capStage(data), capNow = `강화 ${upgMaxAt(cs)}단계 · 대장 Lv${heroMaxAt(cs)}`;
  $('endNextInfo').textContent = c===1 ? `다음 작전: 미러월드 (부대 · 장비 유지)\n${capNow}까지 가능` : '마을로 돌아가거나 지난 지역에 다시 출격할 수 있어요.';
  // 2회차 엔딩: 무한모드에 넷째 특수병 화염병이 합류한다(단계 해금 4단계 — store.endlessUnlocks의 flame, 끝낸 회차 2 이상)
  $('endEndlessInfo').hidden = !endlessMapOpen();   // 아직 안 열린 것은 예고하지 않는다
  $('endEndlessInfo').textContent = !endlessMapOpen() ? '' : c === 2 && endlessUnlocks(data, CARD.stageMax).flame ? `화염병 합류! 침식 수색의 특수병 카드·철창에서 만나요 — ${UNITS.flame.line} 뭉치와 함께면 돌격 나팔 동안 불 지대가 넓어져요.`
    : c > 1 ? '침식 수색: 끝없이 이어진 길을 탐색해요'
    : '침식 수색이 열렸어요!\n끝없이 이어진 길을 어디까지 갈 수 있는지 탐색해요.';
  $('endNext').textContent = c===1?'2장 미러월드 시작':'마을로';
  show('scrEnding');
  armHistory();
  sfx.win();
}
/* 엔딩을 아직 못 본 끝낸 회차가 있으면(예전에 L60을 넘긴 저장, 결과 화면에서 바로 나간 판) 첫 화면에서 한 번 보여 준다 */
function pendingEnding() {
  const e = endedCycles(data);
  if (mode !== 'title' || modalOpen() || e <= (data.endSeen | 0)) return false;
  openEnding(e);
  return true;
}

/* 레벨 10쯤에서 한 번만: 백업 권하기(영웅 합류 안내가 모두 끝난 뒤) */
function maybeNudge() {
  if (mode !== 'title' || modalOpen() || data.maxL < 10 || data.backupAt || data.nagged || storageMode() !== 'ok') return;
  act({ type: 'app.marks', nagged: Date.now() });
  notice('진행을 지키는 방법', '오래 안 열면 저장이 지워질 수 있음\n홈 화면 추가 또는 백업 권장', [
    { label: '백업 코드 만들기', primary: true, fn: () => { $('bkBack').dataset.back = 'title'; openBackup('make'); } },
    { label: '다음에' },
  ]);
}

/* ---------- 레벨 선택 ---------- */
let levelsCycle = 1;   // 레벨 화면이 보여 주는 회차(지난 회차의 별 채우기)
function jumpToLevel(chapter) {
  const scroll=$('mapScroll');
  const target=chapter ?? $('levelGrid').querySelector('.cur');
  if(!target)return;
  const offset=target.getBoundingClientRect().top-scroll.getBoundingClientRect().top;
  scroll.scrollTop+=offset-(chapter ? 6 : (scroll.clientHeight-target.offsetHeight)/2);
}
on('mapCurrent',()=>{ sfx.click(); jumpToLevel(); });
$('mapChapter').addEventListener('change',event=>{
  const chapter=$('levelGrid').querySelectorAll('.ux-region')[event.target.selectedIndex-1];
  event.target.selectedIndex=0;
  if(chapter){ sfx.click(); jumpToLevel(chapter); }
});
function renderLevels() {
  const root = presettled();
  $('scrLevels').toggleAttribute('data-root', root);
  $('levelsBack').dataset.back = root ? 'landing' : 'title';
  $('levelsBack').textContent = root ? '타이틀로' : '마을로';
  $('mapSettlement').hidden = !root || !settlementPending();
  $('scrLevels').querySelector('.camp-roster').hidden = presettled() && heroCount(data) === 0;
  const grid = $('levelGrid');
  grid.textContent = '';
  const jump=$('mapChapter');
  const prompt=document.createElement('option');
  prompt.textContent='지역 바로가기';
  prompt.disabled=true;
  prompt.selected=true;
  jump.replaceChildren(prompt);
  const tc = topCycle();
  levelsCycle = Math.max(1, Math.min(tc, levelsCycle));
  const P = prog(data, levelsCycle);
  // 회차 바꾸기(2회차가 열린 뒤에만 보인다)
  $('cycBar').hidden = tc <= 1;
  $('cycName').textContent = `${cycName(levelsCycle)} · ★ ${cycleStars(data, levelsCycle)}/${cycLevels(levelsCycle) * 3}`;
  $('cycPrev').disabled = levelsCycle <= 1;
  $('cycNext').disabled = levelsCycle >= tc;
  // 마지막 판을 깬 뒤의 완료 표식은 선택지에 넣지 않는다.
  const top = Math.min(cycLevels(levelsCycle), P.maxL, presettled() && levelsCycle === 1 ? P01_END : Infinity);
  for (let L = 1; L <= top; L++) {
    const phase=levelsCycle===2?c02RegionAt(L):null;
    const index=phase?phase.index:worldOf(L);
    if (phase?L===phase.start:isWorldStart(L)) {
      const head = document.createElement('h3');
      head.className = 'ux-region';
      head.dataset.uxRegion = String(BIOMES.indexOf(campaignBiome(L,levelsCycle)));
      head.textContent = `${index+1}지역 · ${campaignBiome(L,levelsCycle).name}`;
      grid.appendChild(head);
      const option=document.createElement('option');
      option.textContent=head.textContent;
      jump.appendChild(option);
    }
    const b = document.createElement('button');
    b.className = 'lv';
    const open = L <= P.maxL&&(levelsCycle!==2||c02Ready(levelsCycle,L));
    b.disabled = !open;
    const st = P.stars[L] | 0;
    b.innerHTML = `<b>${L}</b><span class="st" aria-label="별 ${st}개">${'★'.repeat(st)}${'☆'.repeat(3 - st)}</span>`;
    // 어려움·매우 어려움·쉼 배지(잠긴 레벨에도 — 벽이 어디 있는지 미리 보이게)
    const tg = campaignTag(L,levelsCycle);
    if (tg.tag) {
      b.classList.add('tag-' + tg.tag);
      b.appendChild(tagBadge(tg, false, 1));
    }
    if (!open) b.setAttribute('aria-label', `레벨 ${L}${tg.label ? ' ' + tg.label : ''} 잠김`);
    else if (tg.label) b.setAttribute('aria-label', `레벨 ${L} ${tg.label}, 별 ${st}개`);
    if (L === P.cur && levelsCycle === data.cycle) b.classList.add('cur');
    // 지난 레벨을 골라도 '이어하기' 위치(cur)는 바꾸지 않는다
    const cyc = levelsCycle;
    b.addEventListener('click', () => { sfx.click(); tryStart(L, { cycle: cyc, back: 'levels' }); });
    grid.appendChild(b);
  }
  $('mapHelp').hidden = !hasTags() || top < 5;
  $('mapJumps').hidden=jump.childElementCount<=2;
  $('mapCurrent').hidden=!grid.querySelector('.cur');
  $('mapCurrent').textContent='현재 '+P.cur;
}

/* ---------- 강화 ---------- */
function renderUpg() {
  if(upgOnly==='ammo') renderAmmo();
  $('upgTitle').textContent = UPG_TITLE[upgOnly] || '강화';
  $('upgList').hidden = upgOnly === 'ammo';
  $('upgAmmoBox').hidden = upgOnly !== 'ammo';
  const list = $('upgList');
  list.textContent = '';
  for (const u of UPGRADES) {
    if (upgOnly && upgOnly !== u.id) continue;
    // 진행에 따른 상한은 새로 사는 것만 막는다 — 이미 산 단계(상한보다 높아도)는 그대로 둔다
    const st = upgInfo(u);
    const lvU = st.lv;
    const maxed = st.maxed;
    const locked = st.locked;
    const cost = upgCost(lvU);
    const card = document.createElement('div');
    card.className = 'upg' + (locked || maxed ? ' locked' : '');
    // 점 열 개는 지금 올리는 열 단계(1~10, 11~20, 21~30) — 57절 상한 단계마다 +10단계가 풀린다
    const dec = Math.floor(Math.min(lvU, st.max - 1) / 10) * 10;
    const pip = (i) => (dec + i < lvU ? 'on' : dec + i >= Math.max(st.cap, lvU) ? 'cap' : '');
    card.innerHTML = `
      <div class="upg-head"><b>${u.name}${lvU > 10 || st.max > 10 ? ` <small>${lvU}단계</small>` : ''}</b><span class="pips" aria-hidden="true">${Array.from({ length: u.max }, (_, i) => `<i class="${pip(i)}"></i>`).join('')}</span></div>
      <p class="upg-eff">${upgText(u, lvU)}${maxed || locked ? '' : ` → <em>${upgText(u, lvU + 1)}</em>`}</p>`;
    const nextCyc = st.stage >= 4 ? `최대 단계예요(${CAPS.upgFinal}단계)` : nextCapText(st.stage, 'upg');
    // 57.7 최종 강화: 최종(30단계)을 찍은 칸은 그 자리에서 +N으로 이어진다(무한모드에만) — 상한 글 · '최대' 대신 +N 줄과 값
    if (finOpenFor(data, u.id) && FINALS[u.id]) {
      const F = FINALS[u.id], fn = finLv(data, u.id), fc = finCost(fn);
      card.classList.remove('locked');
      card.classList.add('fin');
      card.querySelector('.upg-head small') && (card.querySelector('.upg-head small').textContent = `${lvU}단계 · ${F.name} +${fn}`);
      const fe = document.createElement('p');
      fe.className = 'upg-eff upg-fin';
      fe.innerHTML = `<b>${F.name} +${fn} → +${fn + 1}</b><br>침식 수색 · ${F.what} ${F.v(fn)} → <em>${F.v(fn + 1)}</em>`;
      card.appendChild(fe);
      const fb = document.createElement('button');
      fb.className = 'buy';
      fb.textContent = `${fc.toLocaleString('ko')} 코인`;
      fb.disabled = data.coins < fc;
      fb.setAttribute('aria-label', `${F.name} +${fn + 1} — ${fc.toLocaleString('ko')} 코인`);
      fb.addEventListener('click', () => buyUpgrade('raise-final', u.id, () => finLv(data, u.id) === fn && finOpenFor(data, u.id)));
      card.appendChild(fb);
      list.appendChild(card);
      continue;
    }
    const capText = maxed ? nextCyc : st.at ? `다음 단계: ${lvName(st.at, 1)} 클리어 필요` : '지금은 더 올릴 수 없어요';
    if (locked || maxed) {
      const note = document.createElement('p');
      note.className = 'upg-cap';
      note.textContent = capText;
      card.appendChild(note);
    }
    const btn = document.createElement('button');
    btn.className = 'buy';
    btn.textContent = maxed ? '최대' : locked ? '잠김' : `${cost.toLocaleString('ko')} 코인`;
    btn.disabled = maxed || locked || data.coins < cost;
    if (locked || maxed) btn.setAttribute('aria-label', `${u.name} ${maxed ? '최대' : '잠김'} — ${capText}`);
    btn.addEventListener('click', () => buyUpgrade('raise-upgrade', u.id, () => { const cur = upgInfo(u); return cur.lv === lvU && cur.canBuy; }));
    card.appendChild(btn);
    list.appendChild(card);
  }
  renderTraining('scrUpg');
}

/* 강화 · 최종 강화 구매는 M02 명령. 화면이 보여 준 단계가 아직 맞을 때만 보낸다 */
let upgBusy = false;
async function buyUpgrade(type, id, stillShown) {
  if (upgBusy || presettled()) return;
  if (!stillShown()) { sfx.deny(); renderUpg(); return; }
  upgBusy = true;
  let r;
  try { r = await ownerAct('M02', { type, id }); } finally { upgBusy = false; }
  if (r.ok) sfx.buy();
  else if (!r.storage) { sfx.deny(); if (r.why) toast(r.why); }
  if (mode === 'upg') renderUpg();
  renderTitle();
}
/* ---------- 설정 ---------- */
/* 충돌 범위 보기: 설정 스위치 또는 주소의 ?hitbox=1 */
const hitboxParam = (() => { try { return new URLSearchParams(location.search).get('hitbox') === '1'; } catch { return false; } })();
let landingSaveOnly = false;
const SETTINGS = [
  { id: 'sound', name: '효과음' },
  { id: 'music', name: '배경 음악' },
  { id: 'vibe', name: '진동' },
  { id: 'autoSkill', name: '대장 스킬 자동 발동', note: '게이지가 차면 알맞은 때에 써요' },
  { id: 'shake', name: '화면 흔들림' },
  { id: 'preview', name: '게이트 결과 미리보기', note: '통과 후 병력을 게이트 아래에 표시해요' },
  { id: 'low', name: '저사양 모드', note: '총구 불꽃과 효과를 줄여요' },
  { id: 'ignoreSystemReducedMotion', name: '기기 애니메이션 줄이기 무시', note: '게임의 연출과 화면 전환을 재생해요 (저사양·흔들림 설정은 별개)' },
  { id: 'campfireMotion', name: '동료 모션 항상 재생', note: '기기의 애니메이션 줄이기와 별개로 재생해요 (저사양 제외)' },
  { id: 'hitbox', name: '충돌 범위 보기', note: '피격 범위를 선으로 표시해요' },
];
function applySettings() {
  setSoundOn(data.set.sound);
  if (music) music.setOn(data.set.music);
  syncDeviceMotionClass(data.set.ignoreSystemReducedMotion);
  renderer.setDeviceMotionOverride(data.set.ignoreSystemReducedMotion);
  renderer.setShake(data.set.shake);
  renderer.setPreview(data.set.preview);
  renderer.setQuality(data.set.low || autoLow ? 'low' : 'high');
  if (renderer.setHitbox) renderer.setHitbox(!!data.set.hitbox || hitboxParam);
  resize();
}
function renderSet(fresh=false) {
  if(fresh)$('setScroll').scrollTop=0;
  $('scrSet').toggleAttribute('data-save-only', $('setBack').dataset.back === 'landing' && landingSaveOnly);
  $('setTitle').textContent = $('scrSet').hasAttribute('data-save-only') ? '세이브 관리' : '설정';
  $('setStory').hidden = $('setBack').dataset.back === 'landing' || presettled();
  const list = $('setList');
  list.textContent = '';
  for (const it of SETTINGS) {
    if (it.id === 'vibe' && !('vibrate' in navigator)) continue;   // 아이폰에는 진동 기능이 없다
    const row = document.createElement('label');
    row.className = 'set-row';
    row.innerHTML = `<span><b>${it.name}</b>${it.note ? `<small>${it.note}</small>` : ''}</span>`;
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.id = 'set-' + it.id;
    input.className = 'switch';
    input.checked = !!data.set[it.id] || (it.id === 'low' && autoLow);
    input.addEventListener('change', async () => {
      const checked = input.checked;
      const r = await act({ type: 'app.settings', key: it.id, value: checked });
      if (r.ok && it.id === 'low' && !checked) { autoLow = false; frameTimes = []; lowWatch = false; }
      applySettings();
      if (mode === 'set') {
        const keepFocus=document.activeElement===input;
        renderSet();
        if(keepFocus)$(input.id).focus({preventScroll:true});
      }
      if (r.ok) sfx.click(); else if (!r.storage) sfx.deny();
    });
    row.appendChild(input);
    list.appendChild(row);
  }
  const where = app.status==='damaged' ? '기존 저장을 읽지 못했어요' : storageMode() === 'ok' ? '자동 저장: 켜짐 · 이 기기' : storageMode() === 'full' ? '저장 공간이 가득 찼어요 — 백업 코드를 만들어 두세요' : '저장 꺼짐 — 이 창을 닫으면 진행이 사라져요';
  $('bkMake').textContent=app.status==='damaged'?'손상된 저장 내보내기':'백업 코드 만들기';
  $('dataInfo').textContent = `${freshSave?'새 게임 저장 · ':''}${where} · 마지막 백업: ${data.backupAt ? ago(data.backupAt) : '없음'}`;
  $('bkUndo').hidden = true;
  app.exportPreviousBackup().then((r) => { if (mode === 'set') $('bkUndo').hidden = !r.ok; }, () => {});
  const separateStart=app.status==='damaged'&&!freshSave;
  $('saveSlotOther').hidden=!(freshSave||(!separateStart&&hasFreshSlot()));
  $('saveSlotOther').textContent=freshSave?'기존 저장으로 돌아가기':'새 게임 이어하기';
  const restartFresh=app.status==='damaged'&&freshSave;
  $('resetAsk').hidden = false;
  $('resetAsk').textContent = restartFresh?'새 게임 시작':separateStart?(hasFreshSlot()?'새 게임 이어하기':'새 게임 시작'):'진행 초기화';
  $('resetYes').textContent = restartFresh?'새 게임 시작':separateStart?(hasFreshSlot()?'이어하기':'새 게임 시작'):'지우기';
  $('resetMessage').textContent = restartFresh ? RESTART_FRESH_TEXT : separateStart
    ? (hasFreshSlot()?'기존 저장은 그대로 두고, 새로 시작했던 진행을 이어가요.':'기존 저장은 그대로 두고, 별도의 저장으로 처음부터 시작해요.')
    : freshSave ? "새 게임 저장만 초기화해요. 기존 저장은 그대로 둬요. 세이브 관리의 '되돌리기'로 한 번 살릴 수 있어요."
    : "레벨·별·코인·강화·동료가 모두 지워져요. 세이브 관리의 '되돌리기'로 한 번은 살릴 수 있어요.";
  $('resetConfirm').hidden = true;
}

/* ---------- 백업 코드 ---------- */
let pendingImport = null, backupCheck = 0;
function invalidateBackupCheck(){
  backupCheck++;
  pendingImport=null;
  $('bkErr').textContent='';
  $('bkCompare').hidden=true;
}
$('bkInput').addEventListener('input',invalidateBackupCheck);
async function openBackup(kind) {
  mode = 'backup';
  invalidateBackupCheck();
  $('bkMakeBox').hidden = kind !== 'make';
  $('bkEnterBox').hidden = kind !== 'enter';
  $('bkTitle').textContent = kind === 'make' ? '백업 코드 만들기' : '백업 코드 넣기';
  $('bkInput').value = '';
  $('bkShare').hidden = !navigator.share;
  show('scrBackup');
  if (kind === 'make') {
    const request=backupCheck;
    $('bkSummary').textContent='';
    $('bkCopy').disabled=$('bkShare').disabled=true;
    $('bkCode').value = '만드는 중…';
    try {
      const r = await app.exportBackup();
      if (!r.ok) throw new Error(r.code);
      const code=await encodeBackupCode(r.backup);
      if(request!==backupCheck||mode!=='backup')return;
      $('bkCode').value=code;
      $('bkCopy').disabled=$('bkShare').disabled=false;
      $('bkSummary').textContent = `${reachText(data)} · ★ ${totalStars(data)} · 코인 ${data.coins.toLocaleString('ko')} 기준`;
    } catch {
      if(request===backupCheck)$('bkCode').value='코드를 만들지 못했어요. 다시 시도해 주세요.';
    }
  }
}
function heroCount(d) { return Object.keys((d.heroes && d.heroes.lv) || {}).length; }
// 백업 비교는 현재 대장 목록(옛 heroes.lv에는 일부만 있음)을 기준으로 센다.
function backupHeroCount(d) { return LEAD_IDS.filter(id => heroLvOf(d, id) > 0).length; }
/* 어디까지 왔나: '레벨 12' 또는 '2회차 레벨 12' */
function reachText(d) {
  const {cycle, level, complete} = campaignReach(d);
  if(complete)return `${cycle}장 완료`;
  return cycle > 1 ? `${cycName(cycle)} 레벨 ${level}` : `레벨 ${level}`;
}
/* 진행을 한 수로(가져오기 비교용): 회차가 높을수록, 그 안에서는 레벨이 높을수록 */
const reachRank = (d) => campaignReach(d).rank;
function cmpRow(label, a, b) { return `<tr><td>${label}</td><td>${a}</td><td>${b}</td></tr>`; }
async function checkImport() {
  invalidateBackupCheck();
  const check=backupCheck;
  try {
    const code = $('bkInput').value.trim();
    if (!code) throw new BackupCodeError('백업 코드를 입력해 주세요.', 'empty');
    const text = await decodeBackupCode(code);
    if(check!==backupCheck||mode!=='backup')return;
    const peek = peekBackup(text);
    if (!peek || !peek.game) throw new BackupCodeError('코드를 읽지 못했어요.', 'decode');
    let d;
    try { d = legacyView(app.catalog, peek.game); } catch { throw new BackupCodeError('이 게임 버전과 맞지 않는 백업이에요. 게임을 새로고침한 뒤 다시 넣어 주세요.', 'incompatible'); }
    pendingImport = { text, same: peek.lineage === app.lineage };
    $('bkRows').innerHTML = cmpRow('진행', reachText(data), reachText(d)) + cmpRow('별', totalStars(data), totalStars(d))
      + cmpRow('코인', data.coins.toLocaleString('ko'), d.coins.toLocaleString('ko')) + cmpRow('대장', backupHeroCount(data), backupHeroCount(d));
    $('bkWarn').hidden = !(totalStars(d) < totalStars(data) || reachRank(d) < reachRank(data));
    $('bkCompare').hidden = false;
    $('bkCompare').scrollIntoView?.({block:'nearest'});
  } catch (e) {
    if(check!==backupCheck||mode!=='backup')return;
    $('bkErr').textContent = (e instanceof BackupCodeError && e.message) || '코드를 읽지 못했어요.';
    sfx.deny();
  }
}
const RESTORE_TEXT = { 'receipt-regression': '지금보다 오래된 백업이라 복구 불가', 'lineage-mismatch': '다른 진행의 코드예요. 다시 확인해 주세요.',
  corrupt: '코드 내용이 손상됐어요.', 'incompatible-schema': '이 게임 버전과 맞지 않는 백업이에요.', 'incompatible-rules': '이 게임 버전과 맞지 않는 백업이에요.', 'incompatible-catalog': '이 게임 버전과 맞지 않는 백업이에요.' };
const RECOVERY_TEXT={
  'read-only':'다른 탭에서 게임을 닫은 뒤 다시 시도해 주세요.',
  'verified-history':'이 진행의 최신 백업 코드 필요',
  'recovery-conflict':'저장이 바뀌었어요. 새로고침한 뒤 다시 확인해 주세요.',
  'corrupt-backup':'백업 코드가 손상됐어요.',
};
async function exportDamagedSave(){
  const r=await app.exportRaw();
  if(!r.ok){toast(storageText(r.code),3000);return;}
  const url=URL.createObjectURL(new Blob([JSON.stringify(r.raw,null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='numbers-squad-damaged-save.json';
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function recoverDamagedSave(backup=null){
  const r=await app.recoverDamaged({backup,confirm:'discard-unverified-history'});
  if(!r.ok){
    const message=RECOVERY_TEXT[r.code]||RESTORE_TEXT[r.code]||storageText(r.code);
    if(mode==='backup')$('bkErr').textContent=message;else toast(message,3600);
    return;
  }
  pendingImport=null;
  marks.clear();
  clearRaidSettlement(loadRaidSettlement()?.id);
  data=readView();applySettings();
  toast(backup?'백업에서 진행을 복구했어요.':'새 진행으로 시작했어요.',3000);
  if ($('setBack').dataset.back === 'landing') goLanding(); else goTitle();
}
const RESTART_FRESH_TEXT='읽지 못한 새 게임 진행 대신 처음부터 시작해요. 기존 저장은 그대로 둬요.';
/* 새 게임 저장까지 읽지 못할 때: 그 자리에서 처음부터 다시 시작한다(읽지 못한 원본은 따로 보관) */
async function restartFreshSave(){
  const r=await app.restartDamaged({confirm:'discard-current-progress'});
  if(!r.ok){toast(RECOVERY_TEXT[r.code]||storageText(r.code),3600);return;}
  saveSelection.rememberFresh();
  pendingImport=null;
  marks.clear();
  clearRaidSettlement(loadRaidSettlement()?.id);
  data=readView();applySettings();
  toast('새 게임을 시작했어요.',3000);
  goLanding();
}
function applyImport() {
  if(app.status==='damaged'){
    if(!pendingImport)return;
    const {text}=pendingImport;
    notice('이 백업으로 복구할까요?','읽지 못한 저장 대신 백업 사용\n기존 저장은 따로 보관',[
      {label:'백업으로 복구',primary:true,fn:()=>recoverDamagedSave(text)},{label:'취소'},
    ]);
    return;
  }
  withRunSettlement(applyImportLocked);
}
/* 같은 진행(계보)이면 복원(받은 영수증은 줄지 않는다), 다른 기기의 진행이면 확인 뒤 바꾸기(지금 진행은 '되돌리기'로 남는다) */
async function applyImportLocked() {
  if (!pendingImport) return;
  const { text, same } = pendingImport;
  const r = same ? await app.restoreBackup(text) : await app.replaceFromBackup(text, { confirm: 'discard-current-progress' });
  if (!r.ok) { $('bkErr').textContent = RESTORE_TEXT[r.code] || storageText(r.code); if (r.code === 'read-only') offerTakeover(); sfx.deny(); return; }
  pendingImport = null;
  data = readView();
  applySettings();
  toast(same ? '백업으로 되돌렸어요.' : '진행을 옮겼어요. 세이브 관리의 되돌리기로 이전 진행을 살릴 수 있어요.', 3200);
  if ($('setBack').dataset.back === 'landing') goLanding(); else goTitle();
}
function undoImport() {
  withRunSettlement(undoImportLocked);
}
async function undoImportLocked() {
  const prev = await app.exportPreviousBackup();
  if (!prev.ok) { toast('되돌릴 이전 진행이 없어요'); return; }
  const peek = peekBackup(prev.backup);
  const r = peek?.lineage === app.lineage ? await app.restoreBackup(prev.backup) : await app.replaceFromBackup(prev.backup, { confirm: 'discard-current-progress' });
  if (!r.ok) { toast(RESTORE_TEXT[r.code] || storageText(r.code), 2800); if (r.code === 'read-only') offerTakeover(); return; }
  data = readView();
  applySettings();
  toast('이전 진행으로 되돌렸어요');
  if ($('setBack').dataset.back === 'landing') goLanding(); else goTitle();
}
async function copyText(text, el) {
  try {
    await navigator.clipboard.writeText(text);
    toast('복사했어요');
    return true;
  } catch {
    if (el) { el.focus(); el.select(); }
    toast(el ? '길게 눌러 직접 복사해 주세요' : '복사하지 못했어요');
    return false;
  }
}
/* 백업 코드를 실제로 옮겨 적었을 때만 '마지막 백업'으로 친다 */
async function markBackedUp() {
  await act({ type: 'app.marks', backupAt: Date.now() });
  if (mode === 'set') renderSet();
}

/* ---------- 레벨 시작 ---------- */
let startToken = 0;     // 카드가 떠 있는 동안 다른 레벨을 누르면 앞의 예약은 버린다
let runCycle = 1;       // 이번 판의 회차
let support = 0;        // 연패 지원 병력

function openForcedRaid() {
  const { c, k } = raidDue(data);
  markTip('alarm:' + c + ':' + k);   // 방어 준비를 이미 열었으니 같은 경보를 팝업으로 또 알리지 않는다
  raidView.openSheet();
}
/* 진행 중인 판이 있으면 먼저 물어본다 */
function tryStart(L, opts = {}) {
  if (modalOpen() || (!opts.sceneRoute && continueSceneRoute())) return;
  const cyc = opts.cycle || data.cycle;
  if (cyc === 1 && L > P01_END && !firstVillageUnlocked()) {
    afterStory(goTitle);
    return;
  }
  if(cyc===2&&!c02Ready(cyc,L)||cyc>topCycle()||L>prog(data,cyc).maxL){
    toast('아직 출격할 수 없는 판이에요.',2600);goTitle(true);return;
  }
  opts = { ...opts, cycle: cyc };
  const r = pendingRun();
  if (terminalSavedRun(r)) { resumeRun(); return; }
  // The hub's delayed first-story prompt is presentation only. A fast L1 tap
  // must wait for the N01 first scene to finish/skip and its route to be saved.
  if (firstSortie(data) && !opts.sceneRoute && story.playFirst(() => tryStart(L, {...opts,fromVN:true}))) return;
  // Menu exit never auto-opens a story; defer unseen after-scenes to the next deliberate sortie.
  if (['title','levels','quests'].includes(mode) && !opts.sceneRoute && !opts.afterStoryDone && story.playAfter(() => tryStart(L,{...opts,afterStoryDone:true}))) return;
  if (['title','levels','quests'].includes(mode) && !opts.sceneRoute) {
    const id = newlyEarned()[0];
    if (id && openJoin(id)) { joinAfter = () => tryStart(L, {...opts, afterStoryDone:true}); return; }
  }
  // 밤 행렬이 와 있으면 새 레벨 대신 방어 준비를 연다(guard.raidBlocks). 저장된 이야기의 이어 가기는 막지 않는다
  if (!opts.sceneRoute && raidBlocks(data, cyc, L)) { openForcedRaid(); return; }
  if (!opts.sceneRoute && offerMajorNotices(() => tryStart(L, opts))) return;
  const afterCard = Object.assign(()=>tryStart(L,{...opts,sceneRoute:true,fromVN:true}),{sceneCard:{cycle:cyc,L,direct:!!opts.direct}});
  if (!opts.quick && !opts.sceneRoute && story.playCard(cyc, L, afterCard)) return;   // 이야기: 그 레벨 카드 앞 장면(2회차 프롤로그 · 경기장 앞)
  if (!r) { startLevel(L, opts); return; }
  if (r.mode === 'endless') {
    notice('하던 침식 수색을 끝낼까요?', '모은 코인은 받아요', [
      { label: '끝내고 시작', primary: true, fn: () => withRunSettlement(async()=>{if(await abandonRun(r))startLevel(L,opts);}) },
      { label: '취소' },
    ]);
    return;
  }
  // 첫 게이트를 지난 판만 진 판으로 센다(그 전에 그만둔 판은 공짜)
  const counts = savedRestartCounts(r);
  if (r.L === L && (r.cycle || 1) === cyc && !opts.support) {
    notice('하던 판이 있어요', `${lvName(L, cyc)}${eul(L)} 저장한 곳부터 이어서 할까요?${counts ? ' 처음부터 하면 하던 판은 진 판으로 기록돼요.' : ''}`, [
      { label: '이어서 하기', primary: true, fn: resumeRun },
      { label: '처음부터', fn: () => withRunSettlement(async()=>{if(await abandonRun(r))startLevel(L,opts);}) },
      { label: '취소' },
    ]);
    return;
  }
  notice('진행 중인 판이 있어요', `${runName(r)}${eul(r.L)} 포기하고\n${lvName(L, cyc)}${eul(L)} 시작할까요?${counts ? '\n포기한 판은 진 판으로 기록돼요.' : ''}`, [
    { label: '포기하고 시작', primary: true, fn: () => withRunSettlement(async()=>{if(await abandonRun(r))startLevel(L,opts);}) },
    { label: '취소' },
  ]);
}
/* 타이틀에서 판을 바꾸는 일(출격 · 포기 · 이어하기): 이 탭이 저장할 수 있고 보관된 방어전 결과가 없을 때만 */
const withRunSettlement=action=>{
  if(app.readOnly){offerTakeover();return;}
  if(pendingRaidResult()){goTitle();return;}
  action();
};
/* 방어전 · 복구전 종료 사실 보관함(save.js v2): 저장 전에 창이 닫혀도 같은 명령 ID(raid:판 번호)로 한 번만 정산한다 */
function pendingRaidResult(){ return loadRaidSettlement(); }
async function commitRaidResult(p){
  const r=await act({type:'defense.terminal',cmdId:'raid:'+p.id,facts:p.facts,rec:p.rec,lead:p.lead,rolls:p.rolls,lineage:p.lineage,result:p.result,telemetry:p.telemetry});
  if(r.ok){clearRaidSettlement(p.id);townTalked=false;return {ok:true,already:!!r.duplicate&&!r.value,result:r.value?.outcome??null,events:r.events??[]};}
  if(['STALE','INVALID_RESULT','INVALID_RECORD','lineage-mismatch'].includes(r.code)){clearRaidSettlement(p.id);return {ok:false,stale:true};}
  return {ok:false,code:r.code};
}
let raidRetrying=false;
function showPendingRaid(){
  const p=pendingRaidResult();
  if(!p)return false;
  notice('방어전 결과 저장 필요','결과는 안전하게 보관됨\n‘다시 저장’을 눌러 주세요',[
    {label:'다시 저장',primary:true,fn:async()=>{
      if(raidRetrying)return;raidRetrying=true;
      try{
        const latest=loadRaidSettlement();
        if(!latest||latest.id!==p.id){goTitle();return;}
        const got=await commitRaidResult(latest);
        if(got.stale){goTitle();toast('이미 끝난 방어전이에요',3000);}
        else if(got.ok){goTitle();toast('방어전 결과를 저장했어요.',2500);}
        else showPendingRaid();
      }finally{raidRetrying=false;}
    }}
  ]);
  return true;
}
/* 정산이 저장소에 단계로 남은 판(pending-settlement): 같은 명령 ID로 다시 확정한다 */
let settleRetrying=false;
function showPendingSettlement(){
  const a=app.active();
  if(a?.kind!=='pending-settlement'||app.readOnly)return false;
  notice('지난 판 결과 저장 필요','결과는 안전하게 보관됨\n다시 저장하면 보상을 받아요',[
    {label:'다시 저장',primary:true,fn:async()=>{
      if(settleRetrying)return;settleRetrying=true;
      try{
        const r=await app.retryPending();
        if(r.ok){goTitle();toast(r.value?.coins?`지난 판 결과를 저장했어요 · 코인 +${r.value.coins}`:'지난 판 결과를 저장했어요.',2600);}
        else{if(STORAGE_CODES.includes(r.code))toast(storageText(r.code),3000);showPendingSettlement();}
      }finally{settleRetrying=false;}
    }}
  ]);
  return true;
}
function deferSettlement(returnToTitle=true){
  if(returnToTitle)goTitle();
  toast('저장 실패 · 결과는 보관됨\n잠시 뒤 다시 시도',3600);
}
const activityOf=(st)=>({spGot:st.stats.spGot|0,heroUses:st.stats.heroUses|0,spUp:st.stats.spUp|0,flips:st.stats.flips|0});
async function abandonRun(requested){
  if(app.readOnly){offerTakeover();return false;}
  const r=pendingRun();
  if(!r||r.id!==requested.id){ renderTitle();return false; }
  if(terminalSavedRun(r)){resumeRun();return false;}
  if(r.mode==='endless'){
    let st;
    try {st=endlessScreen({runId:r.id,checkpoint:r.state});if(!brFor(st).abort())throw new Error('Endless abort rejected');}
    catch(error){console.warn('Endless abandon restore rejected',error);toast('하던 판을 읽을 수 없어요. 저장은 그대로 뒀어요.',3000);return false;}
    const got=await settleEndless(st,r.id);
    if(got.commitFailed){deferSettlement(false);return false;}
    if(got.paid)toast(`침식 수색 종료 · 보스 ${got.bosses}${got.coins>0?` · 코인 +${got.coins}`:''}`,2200);
  }else{
    // 포기 = M01 aborted 사실 하나(첫 게이트를 지났으면 진 판 1). 영구 보상 없음 · 같은 판은 영수증으로 한 번만
    const kind=r.state?.battle?.config?.mode?.kind;
    const facts={runId:r.id,kind:['campaign','learning','patrol'].includes(kind)?kind:'campaign',cycle:r.cycle||1,level:r.L,tag:'',outcome:'aborted'};
    const got=await app.settle({runId:r.id,source:'campaign',payload:{type:'campaign',facts,ctx:{restartCounts:!!savedRestartCounts(r),telemetry:runTelemetry(Number.isSafeInteger(r.bossRetries)?{bossRetries:r.bossRetries}:{})}}});
    if(!got.ok){if(STORAGE_CODES.includes(got.code))toast(storageText(got.code),3000);else deferSettlement(false);return false;}
  }
  return true;
}

/* 이 저장이 실제로 들고 가는 강화(3패 지원 크기: 기대 강화보다 모자라면 그만큼 더 준다) */
function ownLoadout() {
  return { start: START_N + 2 * upgOf('start'), fire: upgOf('fire') };
}

/* 레벨 카드 글자(지역·태그·새 메커닉) */
function fillCard(L) {
  const phase=runCycle===2?c02RegionAt(L):null;
  const b=campaignBiome(L,runCycle);
  $('scrCard').dataset.uxRegion = String(phase?BIOMES.indexOf(b):worldOf(L));
  $('cardEyebrow').textContent = runCycle > 1 || topCycle() > 1 ? `${cycName(runCycle)} · 레벨` : '레벨';
  $('cardL').textContent = L;
  const firstInRegion = phase?L===phase.start:isWorldStart(L)&&L>1;
  $('cardRegion').textContent = firstInRegion ? `새 지역: ${b.name} · 레벨 ${L}~${phase?.end??worldEnd(worldOf(L))}` : phase?`${b.name} ${L-phase.start+1}/${phase.end-phase.start+1}`:`${b.name} ${localOf(L)}/${worldSize(worldOf(L))}`;
  const tg = campaignTag(L,runCycle);
  const tagEl = $('cardTag');
  tagEl.textContent = '';
  tagEl.hidden = !tg.tag;
  if (tg.tag) {
    tagEl.appendChild(tagBadge(tg, true, 2));
    if (tg.coinMul > 1) {
      const m = document.createElement('span');
      m.className = 'coinmul';
      m.innerHTML = `<span class="coinchip">코인 ${mulText(tg.coinMul)}</span>`;
      tagEl.appendChild(m);
    }
  }
  tagEl.className = 'card-tag' + (tg.tag ? ' tag-' + tg.tag : '');
  // 예전 '강한 보스' 문구는 태그가 없는 시뮬레이션에서만(수치가 같은데 약속하지 않게)
  // 72절: 2회차는 레벨마다 무한모드의 새 것 하나(1회차의 새 메커닉 글은 1회차에만)
  const cl = runCycle===2?'':story.cardLine(runCycle, L);   // 장의 첫 레벨 카드 한 줄(이야기 — story.js CARD_LINES)
  $('cardStory').hidden = !cl;
  $('cardStory').textContent = cl;
  $('cardRescue').hidden = true;
  $('cardRescue').textContent = '';
  $('cardNew').textContent = cardNews(runCycle===1?c01News(L):'') || TAG_LINE[tg.tag] || (!hasTags() && L % 5 === 0 ? '강한 보스가 기다려요' : '');
  const newUnit = runCycle===1?UNIT_IDS.find((k) => UNITS[k].unlock === L):null;
  const bb = b.boss;
  const hiddenCart = runCycle === 2 && ['bboss:parade','bboss:last-parade'].includes(c02StageAt(L)?.bossId)
    && !data.story?.seen?.includes('narrative-scene:c02p06_cart');
  const band = bb && !hiddenCart ? bossBand(runCycle, L, tg.tag, runCycle===2 ? c02StageAt(L).bossId : null) : null;
  const boss = $('cardBoss');
  boss.replaceChildren();
  if (band) {
    const name = document.createElement('b');
    name.textContent = band.name;
    boss.append(name);
    if (band.title && band.title !== '지역 수문장') {
      const title = document.createElement('span');
      title.textContent = band.title;
      boss.append(title);
    }
  }
  $('cardUnit').hidden = !newUnit;
  $('cardUnit').textContent = newUnit ? `${UNITS[newUnit].name}: ${UNITS[newUnit].desc}` : '';
  return tg;
}
/* 카드가 떠 있는 시간: 새 메커닉 소개 3초, 어려움·매우 어려움 2.2초, 나머지 1.3초 */
function cardWait(L) {
  const intro = runCycle===1&&(c01News(L)||UNIT_IDS.some(k=>UNITS[k].unlock===L));
  if (intro) return 3000;
  if (runCycle===1&&story.cardLine(runCycle, L)) return 2600;   // 장의 첫 레벨: 카드 한 줄을 읽을 시간
  const t = campaignTag(L,runCycle).tag;
  return t === 'hard' || t === 'super' ? 2200 : 1300;
}

/* opts.support: 지원 병력. opts.quick: 카드 없이 바로 달린다(다시 도전·처음부터 다시 — 카드 내용은 짧은 알림으로) */
function startLevel(L, opts = {}) {
  attract = false;
  mode = 'card';
  support = opts.support || 0;
  runCycle = Math.max(1, Math.min(topCycle(), opts.cycle || data.cycle));
  tutorial = false;
  heroPickFromCard = false;
  $('tut').hidden = true;
  if (run && run.mode === 'endless') run = null;
  $('hudLbl').textContent = '레벨';
  const tg = fillCard(L);
  const hasQuest = fieldView.renderCard(data, runCycle, L);
  $('cardQuestBack').hidden = !(hasQuest || opts.holdCard);
  $('cardQuestBack').dataset.back = opts.back || 'title';
  $('cardQuestBack').textContent = hasQuest ? '돌아가기' : '지역 선택으로';
  $('cardGoal').textContent = '준비 중…';
  $('hudGoal').hidden=true;
  $('hudGoal').classList.remove('met');
  $('cardHero').hidden = $('cardUpg').hidden = true;
  $('cardGo').classList.add('off');
  $('hudL').textContent = L;
  $('hudRegion').textContent = campaignBiome(L,runCycle).name;
  $('bossBar').hidden = true;
  $('bossBar').classList.remove('rage');
  hideEta();
  $('hudBar').style.transform = 'scaleX(0)';
  $('spChips').textContent = $('spLevelChips').textContent = $('fxChips').textContent = $('foeChips').textContent = '';
  spKey = 0;
  hudCache = '';
  drag.clear();
  const token = ++startToken;
  if (opts.quick || opts.direct) {
    const first = L === 1 && runCycle === 1 && firstSortie(data);
    sfx.click();
    prepareRun(L);
    const g = starGoals(par, lv);
    const bits = [`레벨 ${L}`];
    if (tg.label) bits.push(tg.label + (tg.coinMul > 1 ? ` 코인 ${mulText(tg.coinMul)}` : ''));
    bits.push(support ? `지원 +${support}명` : `★★★ ${g.three}명`);
    begin(L, {fromVN: opts.fromVN === true, stageNotice:first?'':bits.join(' · ')});
    return;
  }
  renderStageType($('cardMix'),L);
  $('cardMix').hidden=false;
  fieldWait = {};
  show('scrCard');
  armHistory();
  sfx.click();
  const t0 = performance.now();
  setTimeout(() => {
    if (token !== startToken || mode !== 'card') return;
    prepareRun(L);
    revealField();
    if (hasQuest || opts.holdCard || !$('cardHero').hidden || !$('cardUpg').hidden) {
      $('cardQuestBack').hidden=false;
      $('cardQuestBack').textContent=opts.back==='levels'?'지역 선택으로':'돌아가기';
      $('cardGo').classList.remove('off');
      $('cardGo').focus({ preventScroll: true });
      offerPrep();
      return;
    }
    const wait = Math.max(0, cardWait(L) - (performance.now() - t0));
    setTimeout(() => { if (token === startToken && mode === 'card') begin(L); }, wait);
  }, 30);
}

/* 밤 행렬 방어전(단계 5 — raidview.js가 판을 만들어 넘긴다): 카드 없이 바로. 별 · 진행 · 이어 하기는 없다 */
function startRaid(level, st, meta) {
  attract = false;
  support = 0;
  tutorial = false;
  heroPickFromCard = false;
  $('tut').hidden = true;
  $('hudLbl').textContent = '직접 방어';
  $('hudL').textContent = meta.k;
  $('hudTime').hidden = true;
  $('hudGoal').hidden=true;
  $('bossBar').hidden = true;
  $('bossBar').classList.remove('rage');
  hideEta();
  $('hudBar').style.transform = 'scaleX(0)';
  $('spChips').textContent = $('spLevelChips').textContent = $('fxChips').textContent = $('foeChips').textContent = '';
  spKey = 0;
  hudCache = '';
  drag.clear();
  ++startToken;
  prepBiome(level.L, 1, 'raid');   // 행렬의 지역은 회차와 상관없이 1회차 지역 표를 따른다(guard.raidInfo와 같게)
  lv = level;
  run = { id: Math.random().toString(36).slice(2, 10), mode: 'raid', L: level.L, cycle: meta.c, k: meta.k, start: meta.n, fire: st.fireLv | 0, support: 0, hero: st.hero ? { id: st.hero.id, lv: st.hero.lv } : null, worst: null, arenaN: 0 };
  par = 0;
  s=st;
  const battle=createRaidSession({content:battleContent,level,screen:s,runId:run.id,
    biome:campaignBiome(level.L).id,bossGap:BOSS_GAP,armorPerLevel:RAID.armor});
  brByScreen.set(s,battle);
  syncCampaignView(s,battle);
  prevZ = s.squad.z;
  renderer.reset();
  renderer.setRaidGate(townStageInfo(data).gate, st.raid?.front
    ? Object.fromEntries(FACS.map(({id}) => [id, facLv(data,id)])) : {});
  sfx.click();
  begin(level.L);
  toast(`${meta.name} 행렬 · 수비대 ${meta.n}명`, 1800);
}

/* 보스 체력 막대는 보스 이름 띠(렌더러가 등장 0.2~1.6초에 HUD 바로 아래 그린다)가 지나간 뒤에 — 띠 글자와 겹치지 않게 */
/* 보스 이름 옆 패턴 아이콘(23.5): 일반 보스 1개, 대왕은 다섯 — 켜짐(on)·지나감(past)·아직(next). 강화판은 + · ++ */
function patIcons(box, list, b) {
  box.textContent = '';
  const live = b && b.king ? b.pat || [] : null;
  const cyc = (run && run.cycle) || runCycle;
  const L = lv ? lv.L : 0;
  const sp = list.filter((p) => p.k !== 'slam' && p.k !== 'double').map((p) => p.k);
  const first = live && live.length ? sp.indexOf(live[0]) : 0;
  for (const p of list) {
    const c = document.createElement('span');
    let st = 'on';
    if (live && p.k !== 'slam') { const i = sp.indexOf(p.k); st = live.includes(p.k) ? 'on' : i < first ? 'past' : 'next'; }
    c.className = st;
    c.appendChild(iconEl(patIcon(p.k), 2));
    if (p.up) { const u = document.createElement('sup'); u.textContent = p.up === 3 ? '++' : '+'; c.appendChild(u); }
    const nm = patName(p.k);
    c.title = nm;
    c.setAttribute('aria-label', `${nm}${p.up ? ' 강화' : ''}${st === 'past' ? ' (지나감)' : st === 'next' ? ' (아직)' : ''}`);
    box.appendChild(c);
  }
}
const productBossPatList = def => battleContent.battle.require('bboss',def).data.patterns.map(p=>({k:p.role,up:0}));
let patKey = '';
function setBossPats() {
  const b = s && s.boss;
  const list = b?.def ? productBossPatList(b.def) : [];
  const key = JSON.stringify([list, b && b.king ? b.pat : 0]);
  if (key === patKey) return;
  patKey = key;
  patIcons($('bossPats'), list, b);
  bossPatternUiKey = '';
}
let bossPatternUiKey = '';
function updateBossPatternUi() {
  const box = $('bossPats'), states = bossPatternStates(s, box.children.length);
  const key = states.join(',');
  if (key === bossPatternUiKey) return;
  bossPatternUiKey = key;
  for (let i = 0; i < states.length; i++) {
    const el = box.children[i];
    el.classList.toggle('pattern-warn', states[i] === 'warn');
    el.classList.toggle('pattern-fire', states[i] === 'fire');
  }
}
let bossBarFor = null;
function showBossBarLater() { bossBarFor = s; const target = s; setTimeout(() => { if (s === target && s === bossBarFor && s.boss && !s.boss.dead) $('bossBar').hidden = false; }, 1600); }
/* 지역 그림과 그 회차의 보스 그림을 쉬는 틈에 굽는다 */
function prepBiome(L, cyc = 1, mode = '') {
  const bid = campaignBiome(Math.max(1,L|0),cyc).id;
  renderer.prepBiome(bid);
  if (cyc >= 2) renderer.prepBoss(bid, { L, cyc, mode, mapId:cyc===2?bid:undefined, bossId:cyc===2?c02StageAt(L)?.bossId:undefined });
}

/* 레벨·영웅·강화로 이번 판을 준비하고 카드 뒤에 출발 장면을 깐다 */
function prepareRun(L) {
  prepBiome(L, runCycle);   // 카드가 떠 있는 동안 굽는다(보스까지는 30초 넘게 남는다)
  lv = campaignLevel(L, runCycle);   // 회차 표가 없을 때(표의 SIM이 다를 때 — 4회차부터는 4회차 표)는 여기서 그 자리 보정이 돈다('준비 중…')
  const hero = heroForRun(L, runCycle);
  const base = START_N + 2 * upgOf('start');
  const fire = upgOf('fire');
  // worst: 가장 아까운 게이트 { k(몇 번째 줄), m(가장 좋은 다른 칸보다 덜 얻은 병사) }, arenaN: 경기장에 들어설 때 병력(근소한 패배 계산용)
  const pet = petForRun();
  const ammo = ammoForRun();
  run = { id: Math.random().toString(36).slice(2, 10), L, cycle: runCycle, start: base + support, fire, support, hero, pet, ammo, gun: gunForRun(), worst: null, arenaN: 0 };
  par = parFor(lv, base, fire, hero, pet, ammo);   // 별 기준에는 펫의 기대 효과도 넣는다(펫 때문에 별이 쉬워지지 않게)
  run.pets = petsForRun();
  s = campaignScreen(lv,campaignOpts(run),{id:run.id,cycle:run.cycle});
  prevZ = s.squad.z;
  renderer.reset();
  const g = starGoals(par, lv);
  $('cardGoal').textContent = support ? `지원 병력 +${support}명 (별 최대 1개)` : `★★★ 보스 격파 · ${g.three}명 이상 생존`;
  updateCampaignGoal();
  cardChip(hero, pet, runCycle > 1 || L >= UNLOCK.hero);
  seen(data, 'biome', campaignBiome(L,runCycle).id);
}

/* 플레이 기록 화면(32절): 이번 버전(또는 전부)의 무한모드 판 요약 + 최근 판 */
let logVer = '';
function logBars(el, rows, name, unit = '%') {
  el.textContent = '';
  el.hidden=el.previousElementSibling.hidden=!rows.length;
  if (!rows.length) return;
  const max = Math.max(...rows.map((r) => r.pct ?? r.bosses ?? r.n));
  for (const r of rows.slice(0, 10)) {
    const v = r.pct ?? r.bosses ?? r.n;
    const row = document.createElement('div'); row.className = 'log-row';
    const lab = document.createElement('span'); lab.textContent = name(r.k);
    const bar = document.createElement('i'); bar.style.width = `${Math.max(2, (100 * v) / (max || 1))}%`;
    const num = document.createElement('b'); num.textContent = `${v}${unit}${r.n != null && r.pct == null && r.bosses != null ? ` · ${r.n}판` : ''}`;
    row.append(lab, bar, num); el.appendChild(row);
  }
}
/* 39.3 이번 판의 딜량: 출처별 실제로 깎은 체력의 몫(위 n + 기타)·처치 수, 잃은 병력 까닭 위 셋 — 일시정지·판 끝 */
function runDmgRows(st, n = 6) {
  const d = (st && st.stats && st.stats.dmg) || {}, kb = (st && st.stats && st.stats.kb) || {};
  const tot = Object.values(d).reduce((a, b) => a + b, 0);
  if (!(tot > 0)) return [];
  const rows = Object.entries(d).filter(([, v]) => v > 0).map(([k, v]) => ({ k, pct: Math.round((1000 * v) / tot) / 10, kills: kb[k] | 0 })).sort((a, b) => b.pct - a.pct);
  if (rows.length <= n) return rows;
  const rest = rows.slice(n - 1);
  return [...rows.slice(0, n - 1), { k: '?', pct: Math.round(10 * rest.reduce((a, r) => a + r.pct, 0)) / 10, kills: rest.reduce((a, r) => a + r.kills, 0), more: rest.length }];
}
function runLossRows(st, n = 3) {
  const L = (st && st.stats && st.stats.lostBy) || {}, tot = Object.values(L).reduce((a, b) => a + b, 0);
  if (!(tot > 0)) return [];
  return Object.entries(L).filter(([, v]) => v > 0).map(([k, v]) => ({ k, pct: Math.round((1000 * v) / tot) / 10 })).sort((a, b) => b.pct - a.pct).slice(0, n);
}
function runDmgBox(st, opt = {}) {
  const rows = runDmgRows(st, opt.n || 6);
  if (!rows.length) return null;
  const box = document.createElement('div');
  box.className = 'run-dmg';
  const add = (title, list, name, extra) => {
    const h = document.createElement('h4'); h.textContent = title; box.appendChild(h);
    const el = document.createElement('div'); el.className = 'log-bars'; box.appendChild(el);
    const max = Math.max(...list.map((r) => r.pct));
    for (const r of list) {
      const row = document.createElement('div'); row.className = 'log-row';
      const lab = document.createElement('span'); lab.textContent = name(r);
      const bar = document.createElement('i'); bar.style.width = `${Math.max(2, (100 * r.pct) / (max || 1))}%`;
      const num = document.createElement('b'); num.textContent = `${r.pct}%${extra(r)}`;
      row.append(lab, bar, num); el.appendChild(row);
    }
  };
  add('피해 순위 · 처치 수', rows, (r) => (r.k === '?' && r.more ? `기타 ${r.more}` : srcName(r.k)), (r) => ` · 처치 ${fmtN(r.kills || 0)}마리`);
  const ls = opt.loss === false ? [] : runLossRows(st);
  if (ls.length) add('잃은 병력', ls, (r) => lossName(r.k), () => '');
  return box;
}
/* 39.3 판 끝(무한모드): 구간마다 보스 앞 병력 곡선(작은 선 — 병력은 로그 눈금) */
function segSpark(st) {
  const segs = (st && st.stats && st.stats.segs) || [];
  const pts = segs.filter((r) => r[1] > 0).map((r) => [r[0], Math.log10(r[1])]);
  if (pts.length < 2) return null;
  const W = 300, H = 56, x0 = pts[0][0], x1 = pts[pts.length - 1][0], ys = pts.map((p) => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const X = (x) => 4 + ((x - x0) / Math.max(1, x1 - x0)) * (W - 8), Y = (y) => H - 6 - ((y - y0) / Math.max(1e-6, y1 - y0)) * (H - 12);
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('class', 'seg-spark'); svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `구간별 보스 앞 병력: ${segs.map((r) => `${r[0]}구간 ${fmtN(r[1])}`).join(', ')}`);
  const pl = document.createElementNS(NS, 'polyline');
  pl.setAttribute('points', pts.map((p) => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(' '));
  svg.appendChild(pl);
  const wrap = document.createElement('div'); wrap.className = 'run-dmg';
  const h = document.createElement('h4'); h.textContent = `구간별 보스 앞 병력 (${x0}~${x1}구간)`;
  wrap.append(h, svg);
  return wrap;
}
// SSD7: 보상과 전투 기록은 확정된 정산 결과에서 분리해 표시한다.
const resultRegions=['p01-pass','p02-outskirts','p03-street','p04-forest','p05-valley','p06-plaza'];
function renderResultStats(lines,{stage,region,won,hero,stars=0}){
  const screen=$('scrResult'),actor=$('resActor');
  screen.style.setProperty('--result-scene','var(--product-assets-town-story-'+resultRegions[region%resultRegions.length]+')');
  $('resStage').textContent=stage;
  paintBust(actor,hero,won?'happy':'sad',stillHero);
  $('resStars').setAttribute('aria-label', '별 '+stars+'개');
  const rewards=$('resRewards'),stats=$('resStats');
  rewards.replaceChildren();stats.replaceChildren();
  const summary=['보상','획득 코인','부품','이정표 첫 보상','남은 병력','보스 진입 병력','★★★ 기준','★★ 기준','잡은 보스','지원 편성','마을 소식','출격 준비','새 탄종 열림','새 총 열림','새로 열림','신호','처음 닿은 바퀴'];
  const rank=([label])=>summary.includes(label)?summary.indexOf(label):summary.length;
  for(const [label,value] of [...lines].sort((a,b)=>rank(a)-rank(b))){
    const row=document.createElement('div'),key=document.createElement('span'),amount=document.createElement('b');
    key.textContent=label;
    // 기존 빌드의 등급별 색상과 신호 줄바꿈을 유지한다.
    if(label==='빌드'||label==='신호')amount.innerHTML=value;
    else amount.textContent=value;
    row.append(key,amount);
    if(label==='획득 코인'||label==='부품'){
      row.className='res-reward';
      row.dataset.icon=label==='부품'?'parts':'coins';
    }
    (summary.includes(label)?rewards:stats).append(row);
  }
  $('resDetails').open=false;
  $('resScroll').scrollTop=0;
}
function fillResDmg(endless) {
  const el = $('resDmg');
  el.textContent = '';
  const dm = runDmgBox(s, endless ? {} : { n: 3, loss: false });
  if (dm) el.appendChild(dm);
  const sp = endless ? segSpark(s) : null;
  if (sp) el.appendChild(sp);
}
const lossName = (k) => { const arena = k.endsWith('@boss'); const b = arena ? k.slice(0, -5) : k; return (LOSS_NAME[b] || LOSS_NAME[b.split(':')[0]] || b) + (arena && !b.startsWith('boss') ? ' (보스전)' : ''); };
const srcName = (key) => {
  const k = String(key).replace(/^special:/, '');   // 전투 기록의 특수병 키('special:로켓병')에서 이름만
  if (k.startsWith('hero:')) { const id=k.slice(5); return HEROES[id]?.name || MATES[id]?.name || id || SRC_NAME.hero; }
  // A foe can damage other foes (e.g. a bomb's death blast). Keep its separate share,
  // but show the same player-facing name as the battle guide, never the telemetry ID.
  if (k.startsWith('foe:')) {
    const id = k.slice(4), guideId = id === 'bomb-dodge' ? 'bomb' : id;
    const plain = { grunt: '좀비', runner: '질주 좀비', brute: '거구', mob: '무리 좀비',
      'mob-runner': '무리 질주 좀비', 'rolling-drum': '굴러오는 드럼통', sentry: '얼어붙은 보초',
      decoy: '분신', wall: '밀려오는 벽', 'wall-weak': '금 간 벽', 'hot-drum': '불붙은 드럼통',
      'hot-coal': '불붙은 석탄', band: '행진 악대', snowball: '눈덩이' };
    const name = FOE_GUIDES[guideId]?.head || (Object.hasOwn(plain, id) ? plain[id] : null)
      || (Object.values(plain).includes(id) ? id : '기타 적');
    return name + ' 피해';
  }
  return SRC_NAME[k] || (AMMO[k] ? AMMO[k].name : UNITS[k] ? UNITS[k].name : k);
};
function showRecentRuns(expanded) {
  const rows = [...$('logList').children];
  rows.forEach((row,i) => { row.hidden = !expanded && i >= 3; });
  const more = $('logMore');
  more.hidden = rows.length <= 3;
  more.setAttribute('aria-expanded',String(expanded));
  more.textContent = expanded ? '최근 3판만 보기' : '이전 '+Math.max(0,rows.length-3)+'판 더 보기';
}
function renderLog() {
  $('logHeading').textContent=$('logClose').dataset.back==='title'?'마을 기록':'플레이 기록';
  const q = diag ? diag.query() : { runs: [], parts: [] };
  const log = q.runs;
  const S = summarizeTelemetry(log, q.parts, logVer);
  $('logMeta').textContent = [
    (logVer ? '이번 버전 ' : '전체 ')+S.runs+'판',
    [['시나리오',S.campaign],['침식 수색',S.endless],['방어전',S.defense+S.repair],['중단',S.quit]].filter(x=>x[1]).map(([k,n])=>k+' '+n).join(' · '),
    S.coverage.bosses && '보스 평균 '+S.mean+'마리 · 최고 '+S.best+'마리',
  ].filter(Boolean).join('\n');
  $('logVersions').hidden=!log.length;
  $('logCounts').textContent=Object.entries(S.versions).map(([v,n])=>'v'+v+' · '+n+'판').join('\n');
  $('logAll').textContent = logVer ? '모든 버전 보기' : `v${PATCH.ver}만 보기`;
  logBars($('logDmg'), S.dmg, srcName);
  logBars($('logGun'), S.byGun, (k) => (GUNS[k] ? GUNS[k].name : k), '');
  logBars($('logMain'), S.byMain, srcName, '');
  logBars($('logBuild'), S.byBuild, (k) => { const [g, f] = k.split('+'); return `${GUNS[g] ? GUNS[g].name : g} + ${fxName(f)}`; }, '');   // 39.10
  logBars($('logMut'), S.byMut, (k) => (MUTATIONS[k] ? MUTATIONS[k].name : k), '');
  logBars($('logDeath'), S.death.map((r) => ({ k: r.k, n: r.n })), lossName, '판');
  logBars($('logBand'), S.deathBand.map((r) => ({ k: r.k, n: r.n })), (k) => `${k}구간`, '판');
  logBars($('logLost'), S.lost, lossName);
  const list = $('logList'); list.textContent = '';
  const recent=log.filter(x=>!logVer||x.v===logVer).slice(-15).reverse();
  $('logEmpty').hidden=!!recent.length;
  $('logEmpty').textContent=log.length?'이 버전에는 기록이 없어요. 모든 버전에서 확인해 보세요.':'아직 플레이 기록이 없어요. 한 판을 마치면 여기에 표시돼요.';
  $('logRecent').hidden=list.hidden=!recent.length;
  $('logActions').hidden=!log.length;
  $('logActions').open=false;
  $('logRaw').hidden=true;
  $('logRaw').value='';
  for (const x of recent) {
    const li = document.createElement('li');
    const d = x.death ? lossName((x.death.sub ? x.death.cause+':'+x.death.sub : x.death.cause) + (x.death.arena ? '@boss' : ''))
      : x.won ? '승리' : x.quit ? '그만둠' : x.outcome === 'lost' || x.won === false
      ? (CAUSE[x.cause]?.[0] ?? '패배') : '결과 기록 없음';
    const g = x.gun ? (GUNS[x.gun.split(':')[0]]?.name || x.gun) + (x.star==null?'':' ★'+x.star) : '';
    const top = recentDamageShares(x.dmg).map(([k,v]) => `${k === null ? '기타' : srcName(k)} ${v}%`).join(' · ');
    const seg=x.death?.seg??x.seg;
    const stage = x.mode==='endless' ? ['침식 수색',seg && seg+'구간',x.bosses!=null && '보스 '+x.bosses].filter(Boolean).join(' · ')
      : x.mode==='defense'||x.mode==='raid'||x.mode==='repair' ? '방어전'
      : x.L ? '레벨 '+x.L : '시나리오';
    const head=document.createElement('b');
    head.textContent=stage+' · '+d;
    const detail=document.createElement('small');
    detail.textContent=[g,top,x.v&&'v'+x.v].filter(Boolean).join(' · ');
    li.append(head,detail);
    list.appendChild(li);
  }
  showRecentRuns(false);
}
/* 패치 노트(assets/patch.js): 이번 판에 바뀐 것 — 타이틀의 버전 글씨로 새 코드가 불러와졌는지 본다 */
function renderNotes() {
  $('notesMeta').textContent = `v${PATCH.ver} · ${PATCH.date}`;
  const body = $('notesBody');
  body.textContent = '';
  for (const g of PATCH.groups) {
    const group=document.createElement('details');
    group.open=!body.childElementCount;
    const h = document.createElement('summary');
    h.textContent = g.title;
    const ul = document.createElement('ul');
    ul.className = 'notes-list';
    for (const it of g.items) { const li = document.createElement('li'); li.textContent = it; ul.appendChild(li); }
    group.append(h,ul);
    body.appendChild(group);
  }
}
const relicTix = () => (data.endless && data.endless.rtix) | 0;
/* 지금 전투가 실제로 쓰는 효과의 글이 있으면 그 글, 없으면 옛 글(카드 · 일시정지가 같이 쓴다) */
const liveText = (key, old) => productContentDescriptions[key] ?? old();
const supplyText = id => liveText('supply:'+id, SUPPLY[id].text);
const comboLine = id => liveText('combo:'+(id==='cureMedic'?'executeMedic':id), () => comboText(id, !!bldOf(s)));
/* 강화는 한 단계뿐이다(battle-variants maxLv 1) — 또 뽑아도 수치를 키워 보여 주지 않는다 */
const enhLine1 = (id, kind) => id==='cure' ? '소멸한 적 주변에 추가 피해' : liveText('enh:'+id+'.'+kind, () => ENH[id][kind].text(1));
const evoText = id => liveText('spevo1:'+id, () => SP_EVO[id].text().replace(/^Lv\d+: /, ''));
const evo2Text = id => liveText('spevo2:'+id, () => SP_EVO2[id].text().replace(/^Lv\d+: /, ''));
/* 출격 보급품(27절): 고른 것 중 지금 살 수 있는 것 { men, legend, revive, relic, cost }. 유물은 열린 것만, 합계가 가진 코인보다 많으면 아무것도 안 산다 */
function supplyNow(U = endlessUnlocksNow()) {
  const P = data.supply || {};
  const o = { men: !!P.men, legend: !!P.legend, revive: !!P.revive, relic: P.relic && RELICS[P.relic] && !ENDLESS_DEFERRED_RELICS.includes(P.relic) && U.unl >= 3 && (U.relics || []).includes(P.relic) ? P.relic : '' };
  o.relicFree = !!o.relic && relicTix() > 0;   // 87절: 20분 첫 이정표의 무료 번이 남았으면 시작 유물은 코인을 안 낸다
  o.cost = SUPPLY_IDS.reduce((a, k) => a + (o[k] ? SUPPLY[k].cost : 0), 0) + (o.relic && !o.relicFree ? SUPPLY.relic.cost : 0);
  return o.cost > data.coins ? { men: false, legend: false, revive: false, relic: '', cost: 0 } : o;
}
/* 전투 정비 시트: 출격 카드의 칩에서 영웅·펫·탄종(무한모드는 전용 탄까지)·총(무한모드)을 한 장에서 고른다.
   확인(또는 뒤로)이면 카드로 돌아가 고른 것으로 판을 다시 짠다(backToCard) */
/* 출격 카드의 맵 유형: 이름, 한 줄 설명, 지금 가진 것 중 이 유형에 유리한 총·탄종·대장(없는 것은 권하지 않는다) */
function renderStageType(el,L){
  const {name,line,fits}=stageTypeText(prepareCampaignStageDefinition(L,runCycle));
  const stars=totalStars(data),good=fits?[
    ...fits.guns.filter(id=>gunOpen(id,stars)).map(id=>GUNS[id].name),
    ...fits.ammo.filter(id=>ammoOpenOf(data,id)&&campaignAmmoEligible(id)).map(ammoName),
    ...fits.heroes.filter(ownedHero).map(id=>HEROES[id].name)]:[];
  el.replaceChildren(...[['b',name],['small',line],['small',good.length?`유리: ${good.join(', ')}`:'']]
    .filter(([,text])=>text).map(([tag,text])=>{const x=document.createElement(tag);x.textContent=text;return x;}));
}
const stageMixText = L => {
  return stageTypeText(prepareCampaignStageDefinition(L,runCycle)).name;
};
function openLoad(section = '') {
  startToken++;   // 자동 출발을 멈춘다
  mode = 'load';
  loadSection = section;
  trainingView.resetSortie();
  $('ldMix').hidden = !run || !!run.mode;   // 캠페인 판은 mode가 없다
  if (!$('ldMix').hidden) $('ldMix').textContent = `레벨 ${run.L} · ${stageMixText(run.L)}`;
  renderLoad();
  show('scrLoad');
  $('ldPanels').scrollTop = 0;
  trainingView.track($('ldPanels'));
  armHistory();
}
// hidden은 해금 조건 전용으로 두고 선택한 항목만 표시한다.
let loadSection = '';
const loadSections = { ldHeroWrap:'편성', ldAmmoWrap:'탄종', ldGunWrap:'무기', ldSupWrap:'보급' };
function renderLoadTabs() {
  const tabs = $('ldTabs');
  const available = Object.keys(loadSections).filter(id => !$(id).hidden);
  tabs.parentElement.hidden = available.length <= 1;
  if (!available.includes(loadSection)) loadSection = available[0];
  tabs.replaceChildren();
  const alerts = sortieAlerts();
  for (const id of available) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'ssd-tab';
    button.textContent = loadSections[id];
    button.setAttribute('aria-controls', id);
    markAlert(button, alertAt(alerts, 'loadout', id));
    button.addEventListener('click', () => {
      sfx.click();
      selectLoadSection(id);
      $('ldPanels').scrollTop = 0;
    });
    tabs.appendChild(button);
  }
  selectLoadSection(loadSection);
}
function selectLoadSection(id) {
  loadSection = id;
  // 새로 열린 것은 그 항목을 펼쳐 봐야 확인한 것이 된다. 펼친 동안에는 이름 옆 점이 남아 어느 것인지 알 수 있다.
  for (const x of BR.prepNews(data)) if (x.section === id) markTip('new:' + x.id);
  $('ldFormation').hidden = id !== 'ldHeroWrap';
  for (const button of $('ldTabs').children) {
    const panel = button.getAttribute('aria-controls');
    button.setAttribute('aria-pressed', String(panel === id));
    $(panel).classList.toggle('ld-current', panel === id);
  }
}
function loadLabel(name, detail) {
  const label = document.createElement('span');
  const hint = document.createElement('small');
  hint.textContent = detail;
  label.append(name, hint);
  return label;
}
function ldOpt(on, label, face, click, disabled = false, aria = '') {
  const b = document.createElement('button');
  b.className = 'ld-opt' + (on ? ' on' : '');
  b.type = 'button';
  if (face) b.appendChild(face);
  b.append(label);
  b.disabled = disabled;
  b.setAttribute('aria-pressed', on ? 'true' : 'false');
  if (aria) b.setAttribute('aria-label', aria);
  b.addEventListener('click', async () => {
    sfx.click();
    const list = b.parentElement;
    const index = Array.from(list.children).indexOf(b);
    const r = await click();
    if (r && r.ok === false && !r.storage) { sfx.deny(); if (r.why) toast(r.why); }
    renderLoad();
    list.children[index]?.focus({preventScroll:true});
  });
  return b;
}
function renderLoad() {
  const loadNews = BR.prepNews(data);
  const endless = !!(run && run.mode === 'endless');
  const stars = totalStars(data);
  // 영웅
  const heroes = LEAD_IDS.filter((id) => ownedHero(id));
  const heroOk = endless || runCycle > 1 || (run && run.L >= UNLOCK.hero);
  const canPickLead = heroOk && heroes.length > 0;
  $('ldHeroWrap').hidden = !canPickLead && !(petOpen() && SUP_IDS.some(id => canSup(data, id)));
  if (!$('ldHeroWrap').hidden) {
    trainingView.sortie($('ldFormation'), $('ldHero'), canPickLead, renderLoad);
  }
  // 탄종(캠페인 넷 · 무한모드 일곱)
  $('ldStars').textContent = endless ? `★ ${stars}` : '';   // 캠페인 탄은 이야기에서 열린다
  const al = $('ldAmmo'); al.textContent = '';
  const curA = ammoForRun(endless);
  const anyA = (endless ? AMMO_IDS2 : campaignAmmoIds()).some((id) => ammoOpenOf(data, id));
  $('ldAmmoWrap').hidden = !anyA;
  for (const id of ['', ...(endless ? AMMO_IDS2 : campaignAmmoIds())]) {
    const A = { ...(AMMO[id] ?? { color:'#C9CED6' }), name:ammoName(id) };
    const open = !id || ammoOpenOf(data, id);
    const dot = document.createElement('span'); dot.className = 'dot'; dot.style.background = A.color || '#fff';
    const effect = battleAmmoText(id);
    const detail = (effect.bad ? `${effect.good}\n대신 ${effect.bad}` : effect.good).replace('(침식 수색 전용)', '');
    const label = loadLabel(A.name, open ? detail : ammoLockLabel(id, A));
    if (id === curA) label.querySelector('small').id = 'ldAmmoInfo';
    if (loadNews.some((x) => x.id === id)) label.querySelector('small').before(markAlert(document.createElement('span'), 'event'));
    al.appendChild(ldOpt(id === curA, label, dot, () => setAmmo(endless, id), !open, open ? '' : `${A.name} — ${ammoLockHint(id, A)}`));
  }
  // 총(캠페인 · 무한모드 공통): 캠페인은 기관단총 말고 열린 총이 생기면 보인다
  const anyG = endless || gunChoice(stars);
  $('ldGunWrap').hidden = !anyG;
  const gl = $('ldGun'); gl.textContent = '';
  if (anyG) {
    const curG = gunForRun();
    for (const id of GUN_IDS) {
      const G = GUNS[id], open = gunOpen(id, stars);
      gl.appendChild(ldOpt(id === curG, loadLabel(G.name, open ? G.line : `★ ${G.stars}개`), null, () => setGun(id), !open, open ? '' : `${G.name} — 별 ${G.stars}개 필요`));
    }
    const G = GUNS[curG];
    $('ldGunInfo').textContent = G ? `${G.text()}${endless ? ` · Lv3: ${GUN_EVO_TEXT[curG]}` : ''}` : '';
  }
  // 보급품·시작 유물(무한모드 개편 판 — 27절): 고르면 출격할 때 코인을 낸다. 합계가 가진 코인을 넘는 것은 못 고른다
  const U = endless ? endlessUnlocksNow() : null;
  $('ldSupWrap').hidden = !endless || !U || U.unl < 1;
  if (endless && U && U.unl >= 1) {
    const P = data.supply;
    const rFree = relicTix() > 0, rCost = rFree ? 0 : SUPPLY.relic.cost;   // 87절: 무료 번이 남았으면 시작 유물은 0코인
    const total = () => SUPPLY_IDS.reduce((a, k) => a + (P[k] ? SUPPLY[k].cost : 0), 0) + (P.relic ? rCost : 0);
    const left = data.coins - total();
    const sl = $('ldSup'); sl.textContent = '';
    for (const k of SUPPLY_IDS) {
      const S = SUPPLY[k], on = !!P[k];
      const lab = document.createElement('span'); lab.append(`${S.name} `); const sm = document.createElement('small'); sm.textContent = `${S.cost.toLocaleString()}코인`; lab.append(sm);
      const b = ldOpt(on, '', null, () => act({ type: 'app.supply', supply: { [k]: !P[k] } }), !on && S.cost > left, `${S.name} ${S.cost}코인 — ${supplyText(k)}`);
      b.appendChild(lab); b.title = supplyText(k);
      sl.appendChild(b);
    }
    const rel = U.unl >= 3 ? (U.relics || []).filter((id) => RELICS[id] && !ENDLESS_DEFERRED_RELICS.includes(id) && (!s || !s.endless || relicFits(s, id))) : [];   // 이 판에서 드는 유물만(가방·넷째 자리 등은 판에 따라)
    $('ldRelicWrap').hidden = !rel.length;
    $('ldRelicCost').textContent = rFree ? `무료 · 남은 ${relicTix()}번` : `${SUPPLY.relic.cost.toLocaleString()}코인`;
    const rl = $('ldRelic'); rl.textContent = '';
    if (rel.length) {
      rl.appendChild(ldOpt(!P.relic, '없음', null, () => act({ type: 'app.supply', supply: { relic: '' } })));
      for (const id of rel) rl.appendChild(ldOpt(P.relic === id, RELICS[id].name, null, () => act({ type: 'app.supply', supply: { relic: P.relic === id ? '' : id } }), P.relic !== id && !P.relic && rCost > left));
    }
    const R0 = P.relic && RELICS[P.relic];
    const tip = SUPPLY_IDS.filter((k) => P[k]).map((k) => `${SUPPLY[k].name}: ${supplyText(k)}`);
    $('ldRelicInfo').textContent = R0 ? `${R0.name}: ${relicGood(P.relic)}` : '';   // 69.1: 무한모드는 늘 개편 판 — 개편 판 유물에는 '대신'이 없다(판 안 카드의 relicBad와 같게)
    $('ldTotal').textContent = `${total() ? `보급 합계 ${total().toLocaleString()}코인 · ` : ''}가진 코인 ${data.coins.toLocaleString()}${tip.length ? `\n${tip.join(' · ')}` : ''}`;
    $('ldTotal').style.whiteSpace = 'pre-line';
  }
  renderLoadTabs();
}
/* 출격 카드의 '출격 정비' 칩: 고른 영웅·펫·탄종·총. 고를 것이 하나라도 있으면 칩을 띄운다(누르면 전투 정비 시트) */
function cardChip(hero, pet, heroOk) {
  const chip = $('cardHero');
  chip.textContent = '';
  const endless = run.mode === 'endless';
  const supN = endless && run.sup ? SUPPLY_IDS.filter((k) => run.sup[k]).length + (run.sup.relic ? 1 : 0) : 0;
  const supportNames = petsForRun().map(({ id }) => PETS[id]?.name).filter(Boolean);
  const stars = totalStars(data);
  const parts = [hero ? `${HEROES[hero.id].name} Lv${hero.lv}` : '', supportNames.length ? `지원 ${supportNames.join('·')}` : '', run.ammo ? ammoName(run.ammo) : '', (endless || gunChoice(stars)) && GUNS[run.gun] ? GUNS[run.gun].name : '', supN ? `보급 ${supN}` : '', endless && finSum() ? `최종 +${finSum()}` : ''].filter(Boolean);
  const any = (heroOk && LEAD_IDS.some((id) => ownedHero(id))) || (petOpen() && SUP_IDS.some((id) => canSup(data, id))) || (endless ? AMMO_IDS2 : campaignAmmoIds()).some((id) => ammoOpenOf(data, id)) || gunChoice(stars) || endless;
  chip.hidden = !any;
  $('cardUpg').hidden = presettled();
  const alerts = sortieAlerts();
  $('cardUpg').classList.toggle('glow', !presettled() && canAffordUpg());
  markAlert($('cardUpg'), alertAt(alerts, 'upgrade'));
  if (!any) return;
  if (hero) chip.appendChild(formationFaceEl(hero.id, 1));
  const summary=document.createElement('span');
  const heading=document.createElement('b');
  heading.textContent='출격 정비 ▸';
  markAlert(heading,alertAt(alerts,'loadout'));
  summary.append(heading);
  if(parts.length){
    const detail=document.createElement('small');
    detail.textContent=hero?[parts[0],parts.slice(1).join(' · ')].filter(Boolean).join('\n'):parts.join(' · ');
    summary.append(detail);
  }
  chip.append(summary);
}
function backToCard() {
  $('upgBack').dataset.back='title';
  mode = 'card';
  show('scrCard');
  if (run && run.mode === 'endless') prepareEndless();
  else prepareRun(run ? run.L : curProg().cur);
  $('cardGo').classList.remove('off');
}

/* ---------- 무한모드(ENDGAME.md 5절) ---------- */
/* 시험 주소(단계 해금 기획서 1절): ?endless=1 은 무한모드를 연다(저장의 해금 그대로 — 엔딩 전이면 1단계).
   ?unl=0~3(선형 단계 — 만든 단계 CARD.stageMax까지로 잘린다, 붙이면 무한모드도 열린다) · ?flame=1|0 · ?relics=all 또는 id,id —
   저장에서 센 해금 대신 이 값으로 판을 연다(newEndless가 단계에 맞지 않는 값은 버린다). 저장의 기록·알림은 그대로 센다.
   ?hold=id,id(시험 전용): 그 유물을 처음부터 쥐고 출발한다(newEndless의 relics — 열린 것 중 RELIC.max개까지. 화면을 보려고 — 판에서는 대왕 뒤에만 얻는다) */
const testUnl = (() => {
  const o = { endless: false };
  try {
    const q = new URLSearchParams(location.search);
    o.endless = q.get('endless') === '1';
    if (/^[0-3]$/.test(q.get('unl') || '')) o.unl = +q.get('unl');
    if (q.has('flame')) o.flame = q.get('flame') === '1';
    const ids = (v) => (v === 'all' ? RELIC_IDS.slice() : v.split(',').filter((id, i, l) => RELICS[id] && l.indexOf(id) === i));
    if (q.has('relics')) o.relics = ids(q.get('relics') || '');
    if (q.has('hold')) o.hold = ids(q.get('hold') || '');
  } catch { /* 주소를 못 읽으면 저장 그대로 */ }
  return o;
})();
const endlessParam = testUnl.endless || testUnl.unl != null;
const testRun = () => testUnl.unl != null || testUnl.relics != null || testUnl.hold != null || endlessV3Test();   // 시험 옵션으로 연 판(알림 기록을 올리지 않는다)
function endlessOpen() { return (endedCycles(data) >= 1 && (data.endSeen | 0) >= 1) || endlessParam; }
/* 무한모드 출격은 2장 엔딩 뒤 소개 장면부터(store.endlessEntered). 1장 엔딩 뒤 지원은 endlessOpen */
function endlessMapOpen() { return endlessEntered(data) || endlessParam; }
function endlessBest() { const e = data.endless || {}; return { best: e.best | 0, bestN: Math.floor(Number(e.bestN) || 0), runs: e.runs | 0 }; }
const isEndless = () => !!(run && run.mode === 'endless');
const isRaid = () => !!(run && run.mode === 'raid');
/* 이번 판에 여는 무한모드 빌드 해금 { unl, flame, relics, next }(store.endlessUnlocks — 저장에서 셈, 시험 주소가 있으면 그 값).
   unl 0이면 예전 그대로(카드 없음). 주소 시험 옵션으로 연 무한모드(엔딩 전)도 1단계로 친다. next: 다음에 열 것과 조건(출발 카드의 '다음:' 한 줄) */
function endlessUnlocksNow() {
  if (!endlessOpen()) return { unl: 0, flame: false, relics: [], next: null };
  const u = endlessUnlocks(data, CARD.stageMax);
  const forced = testUnl.unl != null;
  return {
    unl: forced ? Math.min(CARD.stageMax, testUnl.unl) : Math.max(1, u.unl),
    flame: testUnl.flame ?? u.flame,
    relics: testUnl.relics ?? u.relics,
    next: forced ? null : u.next,
  };
}
/* 단계 해금의 이름(결과 화면 '새로 열림')과 그 단계를 처음 여는 판의 한 줄 안내(출발 카드·바로 다시 하기 알림) */
const STAGE_INFO = {
  1: { name: '보스 뒤 카드 3택 1', short: '보스 뒤 카드', guide: '보스를 잡으면 카드 하나를 골라요' },
  2: { name: '탄 효과·탄종 상자·시너지', short: '탄 효과·시너지', guide: '새로 열림! 카드에 탄 효과가 나와요' },
  3: { name: '유물', short: '유물', guide: '새로 열림! 대왕을 잡으면 유물을 골라요' },
};
/* 이 단계를 연 판을 아직 끝내 본 적이 없나(저장 endless.unl = 화면이 알린 가장 높은 단계 — settleEndless가 판을 끝낼 때 올린다) */
const stageFresh = (unl) => unl >= 2 && unl > ((data.endless && data.endless.unl) | 0);
/* 화염병 줄(4단계 — 2회차 엔딩)을 연 판을 아직 끝내 본 적이 없나(저장 endless.fl — 단계의 endless.unl과 같은 방식, 시험 주소로 연 판은 안 센다) */
const FLAME_GUIDE = '새로 열림! 화염병이 합류할 수 있어요';
const flameFresh = (U) => !!U.flame && U.unl >= 1 && testUnl.flame == null && !testRun() && !((data.endless && data.endless.fl) | 0);
/* 새로 연 유물(5단계 — 대왕 누적으로 하나씩) 중 출발 카드가 아직 알리지 않은 것. 저장 endless.rel = 알린 유물 수(settleEndless가 판을 끝낼 때
   그 판에 열려 있던 수로 올린다 — 단계의 endless.unl과 같은 방식). 3단계와 함께 열리는 넷은 단계 안내가 알린다.
   열린 유물은 늘 RELIC_IDS의 앞부분이다(여는 대왕 수가 그 순서로 커진다 — store.endlessUnlocks) */
function relicsFresh(U) {
  if (U.unl < 3 || testRun()) return [];
  const base = RELIC_IDS.filter((id) => !RELICS[id].kings).length;
  return U.relics.slice(Math.max(base, (data.endless && data.endless.rel) | 0));
}
/* 그 안내 한 줄. 좋은 점이 들 수 없어 core가 아직 카드로 내지 않는 유물(core.relicFits)은 그 조건을 — 넷째 자리는 병과가 자리보다 많아야(화염병 줄),
   넓은 탄낭은 얻을 수 있는 탄 효과가 슬롯보다 많아야(별로 연 탄종) */
function relicFreshText(ids, U) {
  if (!ids.length) return '';
  const nm = ids.map((r) => RELICS[r].name).join(' · ');
  const waitOf = (id) => (id === 'fourth' && !U.flame ? '화염병이 열리면' : id === 'pouch' && AMMO_IDS2.filter((a) => ammoOpenOf(data, a)).length <= FX_SLOTS ? '탄종이 더 열리면' : '');
  // 조건은 유물마다(대왕 둘을 한 판에 잡으면 둘이 함께 열린다 — 마지막 것의 조건만 보면 '넷째 자리 · 부활 서약! 대왕을 잡으면…'처럼 틀린 말이 됐다)
  const later = ids.filter(waitOf), w0 = later.length ? waitOf(later[0]) : '';
  if (later.length === ids.length && later.every((id) => waitOf(id) === w0)) return `새 유물 ${nm}! ${w0} 대왕 뒤 유물 카드에 나와요`;
  const eun = (w) => (ga(w) === '이' ? '은' : '는');
  return `새 유물 ${nm}! 대왕을 잡으면 유물 카드에 나와요${later.map((id) => ` · ${RELICS[id].name}${eun(RELICS[id].name)} ${waitOf(id)}`).join('')}`;
}
/* 출발 카드의 '다음: …' 한 줄(store.endlessUnlocks의 next — 폰 폭에서 한 줄에 들게 짧은 이름으로) — 다음에 열 것이 없으면 '' */
function nextUnlockText(nx) {
  if (!nx) return '';
  if (nx.relic) return RELICS[nx.relic] ? `다음: 대왕 누적 ${nx.kings}번 → 유물 ${RELICS[nx.relic].name}` : '';
  const what = STAGE_INFO[nx.unl] ? STAGE_INFO[nx.unl].short : '';
  const cond = nx.best >= 6 ? '첫 대왕 잡기' : `${nx.best + 1}구간에 닿기`;
  return `다음: ${cond}${what ? ` → ${what}` : ''}`;
}
/* 구간 이름: '3구간 · 무너진 도시' */
/* 구간의 지역. 지금 구간과 방금 끝낸 구간은 화면이 실제로 보여 준 지역(s.mapId)을 따른다 — 지역을 맞추기 전에 저장한 판도 이름과 보스가 어긋나지 않는다 */
let bossSeg = { seg: 0, mapId: '' };
function segBiome(k) {
  const id = s?.endless?.seg === k ? s.mapId : bossSeg.seg === k ? bossSeg.mapId : segInfo(k).mapId;
  return BIOMES.find((b) => b.id === id) ?? BIOMES[segInfo(k).biome];
}
function segName(k) { return `${segInfo(k).k}구간 · ${segBiome(k).name}`; }
/* 구간이 시작될 때 알림: '정예 보스 · 3구간 · 무너진 도시' */
/* 39.6 구간 성격: 개편 판만(시드·구간으로 정해져 미리 안다) */
const MOOD_TEXT = { rich: '풍요: 좋은 칸이 커요', lean: '기근: 나쁜 칸이 커요' };
/* 80절(66.9): 맞물림 이름 · 처음 한 번 글 · 고른 뒤 '이제 맞물려요' 줄(새로 닿은 규칙 — 판마다 한 번씩) */
const MESH_NAME = { saw: '톱날에 갈림', chain: '드럼통 연쇄', fuse: '불 → 드럼통', thaw: '녹은 얼음', shatter: '깨진 얼음', push: '밀어 터뜨림' };
const MESH_FIRST = { saw: '갈림! 톱날은 좀비도 베요', chain: '연쇄! 폭발이 드럼통을 터뜨려요', fuse: '펑 — 불이 드럼통에 붙었어요', thaw: '녹음 — 불은 얼음을 녹여요', shatter: '깨짐! 얼어붙은 좀비는 폭발에 두 배', push: '쾅 — 밀린 좀비가 드럼통에' };
const RULE_OF = { flame: '화염병의 불이 드럼통을 터뜨리고 얼음을 녹여요', frost: '얼린 좀비는 폭발에 깨지고, 불 속에선 녹아요', burst: '폭발이 벽·드럼통·상자·보스까지 쳐요', rocket: '로켓 폭발이 벽·드럼통·상자·보스까지 쳐요', sniper: '저격에도 탄 효과가 들어요', shotgun: '밀린 좀비가 톱날·불·드럼통에 부딪혀요' };
let ruleSeen = new Set();
function ruleLine(e) {
  const id = e.k === 'unit' ? e.u : e.k === 'fx' ? e.a : e.k === 'gunlv' ? e.g : '';
  if (!id || !RULE_OF[id] || ruleSeen.has(id)) return '';
  ruleSeen.add(id);
  return `\n이제 맞물려요: ${RULE_OF[id]}`;
}
/* 75절(66.6): 개편 판의 탄 효과 · 특수병 · 총 레벨은 접은 레벨로 보인다(표 레벨 1 · 3 · 5 · 7 · 8 · 10 → Lv1~6, 그 위 +1 — roster.lvShow) */
const LV = (t) => (s && s.endless && bldOf(s) ? lvShow(t) : t);
function moodOf(k) { return s && s.endless && bldOf(s) ? segMood(s.endless.seed, k) : ''; }
function segToast(k) { const t = segInfo(k).tag, m = moodOf(k); return `${t === 'super' ? '대왕 · ' : t === 'hard' ? '정예 보스 · ' : ''}${segName(k)}${m ? `\n${MOOD_TEXT[m]}` : ''}`; }
function levelOfSeg() { return { L: s.L, attempt: 0, endless: true, params: s.params, tag: s.params.tag }; }
function setHudLevel() {
  const e = isEndless() && s && s.endless;
  $('hudLbl').textContent = e ? '구간' : '레벨';
  $('hudL').textContent = e ? s.endless.seg : lv ? lv.L : 1;
  $('hudTime').hidden = !(e && bldOf(s));
}
/* 80절(66.8): 판 시간 '7:42'(카드 · 멈춤은 안 센다 — s.t)과 5 · 10 · 20분 이정표 */
const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
let hudT = -1, msShown = 0;
function updateTime() {
  if (!s || !s.endless || !bldOf(s)) return;
  const t = Math.floor(s.t);
  if (t !== hudT) { hudT = t; $('hudTime').textContent = `· ${mmss(t)}`; }
  for (let i = msShown; i < MILESTONE.length; i++) if (s.t >= MILESTONE[i].t) { msShown = i + 1; toast(`${MILESTONE[i].t / 60}분 생존! 코인 ${MILESTONE[i].mul}배${MILESTONE[i].relics && !((data.endless || {})[['m5', 'm10', 'm20'][i]] | 0) ? `\n처음 달성: 시작 유물 무료 ${MILESTONE[i].relics}번` : ''}`, 2200); sfx.win(); vibe([20, 30, 20]); }
}
function tryEndless() {
  if (modalOpen() || !endlessMapOpen()) return;
  const r = pendingRun();
  if (!r) { startEndless(); return; }
  if (terminalSavedRun(r)) { resumeRun(); return; }
  if (r.mode === 'endless') {
    notice('하던 침식 수색 판이 있어요', `${runName(r)}부터 이어서 할까요?\n새로 시작해도 모은 코인은 받아요.`, [
      { label: '이어서 하기', primary: true, fn: resumeRun },
      { label: '새로 시작', fn: () => withRunSettlement(async()=>{if(await abandonRun(r))startEndless();}) },
      { label: '취소' },
    ]);
    return;
  }
  const counts = savedRestartCounts(r);
  notice('진행 중인 판이 있어요', `레벨 ${r.L}${eul(r.L)} 포기하고\n침식 수색을 시작할까요?${counts ? '\n포기한 판은 진 판으로 기록돼요.' : ''}`, [
    { label: '포기하고 시작', primary: true, fn: () => withRunSettlement(async()=>{if(await abandonRun(r))startEndless();}) },
    { label: '취소' },
  ]);
}
/* 무한모드 카드 → 출발. opts.quick: 카드 없이 바로(다시 하기) */
function startEndless(opts = {}) {
  attract = false;
  mode = 'card';
  support = 0;
  tutorial = false;
  heroPickFromCard = false;
  $('tut').hidden = true;
  $('cardMix').hidden=true;
  delete $('scrCard').dataset.uxRegion;
  $('cardEyebrow').textContent = '침식 수색';
  fogTold = false; mutNote = '';
  $('cardL').textContent = '∞';
  $('cardRegion').textContent = `${BIOMES[0].name}부터 끝없이 이어진 길`;
  $('cardTag').hidden = true;
  $('cardRescue').hidden = true;
  $('cardStory').hidden = true;
  $('cardQuest').hidden = true;
  $('cardQuestBack').hidden = true;
  // 단계 해금: 새로 연 단계의 첫 판이면 그 안내 한 줄, 아니면 예전 글. 다음에 열 것이 있으면 '다음: 3구간에 닿기 — …'(캠페인 카드의 특수병 안내 자리)
  const U = endlessUnlocksNow();
  const fresh = stageFresh(U.unl);
  // 5단계: 새로 연 유물, 4단계: 화염병 합류(단계 안내가 없을 때 — 한 판에 한 줄)
  const relNew = fresh ? '' : relicFreshText(relicsFresh(U), U) || (flameFresh(U) ? FLAME_GUIDE : '');
  $('cardNew').textContent = fresh ? STAGE_INFO[U.unl].guide : relNew || (U.unl ? STAGE_INFO[1].guide : '보스를 잡으면 곧바로 다음 지역! 병력·무기·특수병을 그대로 들고 가요');
  const eb = endlessBest();
  $('cardBoss').textContent = eb.runs ? `최고 기록: 보스 ${eb.best} · 최대 병력 ${fmtN(eb.bestN)}명` : '어디까지 탐색할 수 있을까요?';
  const nx = nextUnlockText(U.next);
  $('cardUnit').hidden = !nx;
  $('cardUnit').textContent = nx;
  $('cardGoal').textContent = '준비 중…';
  $('hudGoal').hidden=true;
  $('hudGoal').classList.remove('met');
  $('cardHero').hidden = $('cardUpg').hidden = true;
  $('cardGo').classList.add('off');
  $('bossBar').hidden = true;
  $('bossBar').classList.remove('rage');
  hideEta();
  $('hudBar').style.transform = 'scaleX(0)';
  $('spChips').textContent = $('spLevelChips').textContent = $('fxChips').textContent = $('foeChips').textContent = '';
  spKey = 0;
  hudCache = '';
  drag.clear();
  run = null;
  const token = ++startToken;
  if (opts.quick) {
    sfx.click();
    prepareEndless();
    begin(0);
    // 바로 다시 하기는 출발 카드가 없다 — 새로 연 단계면 그 안내를 알림으로(조금 길게)
    if (fresh) toast(STAGE_INFO[U.unl].guide, 3600);
    else if (relNew) toast(relNew, 3600);
    else toast(`침식 수색 · ${segName(1)}`, 1600);
    return;
  }
  fieldWait = {};
  show('scrCard');
  armHistory();
  sfx.click();
  const t0 = performance.now();
  setTimeout(() => {
    if (token !== startToken || mode !== 'card') return;
    prepareEndless();
    revealField();
    const where = { kind: 'event', event: ENDLESS_PREP };
    if (!app.readOnly && (story.hasDue(where) || BR.prepNotices(data,true).length)) {
      $('cardGo').classList.remove('off');
      const offer = () => showUnlocks(BR.prepNotices(data,true), refreshCard, openPrep);
      if (!story.playWhere(where, offer)) offer();
      return;
    }
    const wait = Math.max(0, 2200 - (performance.now() - t0));
    setTimeout(() => { if (token === startToken && mode === 'card') begin(0); }, wait);
  }, 30);
}
function prepareEndless() {
  msShown = 0; hudT = -1; ruleSeen = new Set();   // 80절
  const hero = heroForRun(UNLOCK.hero, 2);
  const start = START_N + 2 * upgOf('start');
  const seed = run && run.mode === 'endless' && run.seed ? run.seed : (Math.random() * 0xFFFFFFFF) >>> 0 || 1;
  run = { id: Math.random().toString(36).slice(2, 10), mode: 'endless', seed, L: 0, start, fire: upgOf('fire'), support: 0, hero, worst: null, arenaN: 0 };
  const pet = petForRun();
  run.pet = pet;
  run.ammo = ammoForRun(true);
  // 단계 해금(store.endlessUnlocks 또는 시험 주소): 선형 단계(1 카드, 2 탄 효과·시너지 …), 화염병, 열린 유물, 별로 열린 탄종(탄종 바꾸기·탄 효과 카드의 후보).
  // 그 단계가 아닌 값은 newEndless가 버린다(1단계 판은 예전 그대로). 이어하기는 모두 스냅숏에서 온다
  const U = endlessUnlocksNow();
  const ammoList = AMMO_IDS2.filter((id) => ammoOpenOf(data, id));   // 개편 판: 탄 일곱(24절) — ★로 연 것(출격 탄)
  // 지역 해금형 탄종은 해당 지역에 진입하기 전에는 상자·카드에도 넣지 않는다. 나머지 탄의 기존 카드 확률은 유지한다.
  run.gun = gunForRun();
  // 출격 보급품(27절): 살 수 있는 것만(코인이 모자라면 안 든다) — 코인은 출격하는 순간(begin) 낸다
  const sup = supplyNow(U);
  run.sup = sup.cost || sup.relicFree ? sup : null;
  // ?v3=1 (Test Lab memory profile only, CD-BAL captures): the V3 standard sortie used by the headless measurements — 64 troops,
  // firepower 10. Its settlement goes to the memory app; it is also a testRun so it raises no unlock/notice records.
  const v3std = endlessV3Test();
  if (v3std) run.fire = 10;
  const start2 = v3std ? 64 : sup.men ? Math.round(start * SUPPLY.men.v) : start;
  run.start = start2;
  const hold = [...(sup.relic ? [sup.relic] : []), ...(testUnl.hold || [])];
  run.fin = { fire: finLv(data, 'fire'), def: finLv(data, 'start') };   // 최종 강화(57.7 — 무한모드에만): 화력 · 방호(시작 병력 칸)
  // 72절(B1): 무한모드에는 2회차에서 배운 것만(2회차를 다 깼거나 시험 주소면 null — 다)
  const learn = endlessParam ? null : learnedOf(data);
  bossSeg = { seg: 0, mapId: '' };
  restInfo = null; restAck = 0;   // 93절: 지난 판의 정비 보고를 들고 오지 않는다
  const res = resForRun(data, [...(hero ? [hero.id] : []), ...petsForRun().map((p) => p.id)]);   // 단계 3: 공명(원정 판에만 — 없으면 필드도 없다)
  const lab = labOpt(data);   // 연구소(village → lab.js — 8-E3): 고른 갈래 가운데 판 안의 것
  s = newEndless({ seed, start: start2, fire: run.fire, fin: run.fin, sdef: upgOf('start'), hero, pets: petsForRun(), ...(res ? { res } : {}), build: 2, ...(lab.length ? { lab } : {}), ammo: run.ammo, gun: run.gun, unl: U.unl, ammoOpen: AMMO_IDS2.filter((id) => !ammoUnlockRegion(id) || ammoList.includes(id)), ammoStar: ammoList, flame: U.flame, relicsOpen: U.relics, ...(learn ? { learn } : {}), ...(hold.length ? { relics: hold } : {}), ...(sup.legend || sup.revive ? { supply: { legend: sup.legend, revive: sup.revive } } : {}) });
  s=endlessScreen({screen:s,runId:run.id});
  lv = levelOfSeg();
  run.L = s.L;
  par = 0;
  prevZ = s.squad.z;
  renderer.reset();
  // 첫 두 지역의 그림을 카드가 떠 있는 동안 굽는다(다음 지역은 구간이 바뀔 때마다 미리)
  renderer.prepBiome(segInfo(1).mapId);
  renderer.prepBiome(segInfo(2).mapId);
  setHudLevel();
  $('cardGoal').textContent = `보스마다 코인 적립 · 전멸해도 받아요`;
  cardChip(hero, pet, true);
  seen(data, 'biome', BIOMES[0].id);
}
/* 무한모드 판 정산(전멸·포기·다시 시작): G02 판내 원장(보스별 적립) + 종료 사실 → M01 정산 계획을 앱 서비스가 한 번에 확정한다.
   보스별 부품 · 신호는 여기서만(판 끝에 한 번) 영구 지급된다. 같은 판은 P01 영수증으로 한 번만 */
async function settleEndless(st, id) {
  const e = st.endless;
  const before = endlessUnlocks(data, CARD.stageMax), prev = endlessBest().best;
  let facts = null;
  try { facts = brFor(st)?.settlementFacts() ?? null; } catch (error) { console.warn('Endless settlement facts rejected', error); }
  if (!facts) return { paid: false, commitFailed: true };
  const ctx = { coinPct: 10 * upgOf('coin') + FIN.coin * finLv(data, 'coin'), settlementSeconds: Math.max(0, st.t || 0), bld: !!bldOf(st), petOpen: !!petOpen(),
    activity: activityOf(st), testRun: !!testRun(), testUnl: testUnl.unl != null, testFlame: testUnl.flame != null, telemetry: runTelemetry({ bot: !!testRun() }) };
  const got = await app.settle({ runId: id, source: 'endless', payload: { type: 'endless', facts, ctx, result: brFor(st)?.result?.() ?? null } });
  if (!got.ok) { if (STORAGE_CODES.includes(got.code)) toast(storageText(got.code), 3000); return { paid: false, commitFailed: true, code: got.code, stored: got.pending === true }; }
  townTalked = false;   // 침식 수색에서 돌아온 것도 귀환이다 — 마을 장면(파견 · 의뢰 소개 등)이 이어진다
  if (got.already || !got.value) return { paid: false, coins: 0, bosses: e.bosses | 0, record: false, prev, opened: [], news: [] };
  const v = got.value;
  return { ...v, lucky: (facts.coinMultiplier || 1) > 1, opened: unlockedBy(before, endlessUnlocks(data, CARD.stageMax)), news: newsOf(got) };
}
/* 정산 앞뒤의 해금(store.endlessUnlocks)을 비교해 새로 열린 것의 이름들: 단계(2 탄 효과·…, 3 유물)와 그 뒤 하나씩 열리는 유물.
   단계와 함께 열리는 기본 유물 넷(kings 0)은 '유물' 하나로 — 3단계와 넷째 자리가 한 판에 함께 열리면(대왕을 둘 잡은 첫 판) '유물, 유물 넷째 자리' */
function unlockedBy(a, b) {
  const out = [];
  for (let k = a.unl + 1; k <= b.unl; k++) if (STAGE_INFO[k]) out.push(STAGE_INFO[k].name);
  if (b.unl >= 3) for (const id of b.relics) if (!a.relics.includes(id) && RELICS[id] && (a.unl >= 3 || RELICS[id].kings)) out.push(`유물 ${RELICS[id].name}`);
  return out;
}
async function finishEndless(onWriteFailure) {
  const st = s, e = st.endless;
  const got = await settleEndless(st, run ? run.id : '');
  if (st !== s) return;
  if(got.commitFailed){onWriteFailure(false,!!got.stored);return;}
  tutorial = false;
  $('tut').hidden = true;
  $('resTitle').textContent = '침식 수색 끝';
  $('resTitle').setAttribute('data-endless','');
  $('scrResult').classList.add('lost');
  $('resStars').hidden = true;
  const i = segInfo(e.seg);
  const lines = [
    ['잡은 보스', `${got.bosses}` + (got.record ? ' · 최고 기록!' : got.paid && got.prev ? ` (최고 ${got.prev})` : '')],
    ['도달 지역', `${segName(e.seg)}${i.loop ? ` (${i.loop + 1}바퀴째)` : ''}`],
    ['최대 병력', `${fmtN(s.squad.peak)}명`],
    ['처치', `${s.stats.kills}`],
    ['획득 코인', `+${got.coins}` + (got.lucky ? ' (줍줍! 두 배)' : '') + (got.msMul > 1 ? ` (이정표 ×${got.msMul})` : '')],
  ];
  if (got.t != null) lines.splice(1, 0, ['판 시간', `${mmss(got.t)}${got.t > (got.prevT | 0) && got.prevT ? ` · 최고 ${mmss(got.prevT)} → ${mmss(got.t)}` : got.prevT ? ` (최고 ${mmss(got.prevT)})` : ''}`]);   // 80절
  if (bldOf(s) && ((e.perfect | 0) || (e.close | 0))) lines.push(['보스전', [e.perfect ? `완벽 ${e.perfect}번` : '', e.close ? `아슬아슬 ${e.close}번` : ''].filter(Boolean).join(' · ')]);   // 74절
  if (got.msEggs) lines.push(['이정표 첫 보상', `부품 +${CALL.egg * got.msEggs}${got.msRelics ? ` · 시작 유물 무료 ${got.msRelics}번` : ''}`]);
  { const m = s.stats.mesh; if (m) { const t = MESH_IDS.filter((k) => m[k]).map((k) => `${MESH_NAME[k]} ${m[k]}`).join(' · '); if (t) lines.push(['맞물림', t]); } }   // 80절(66.9)
  if (!got.paid) lines.push(['보상', '다른 탭에서 받음']);
  if (got.paid && got.bossParts) lines.push(['부품', `+${got.bossParts}`]);
  // 단계 3: 덱 동료마다 받은 신호와 다음 성 · 공명까지(STORY.md 8.3)
  { const deck = deckOfRun(s), sig = runSig(deck, got.bosses); const ids = deck.filter((id) => sig[id]); if (got.paid && petOpen() && ids.length) lines.push(['신호', ids.map((id) => nb(sigLine(data, id, sig[id]))).join('<br>')]); }
  { const lp = got.paid && petOpen() ? lapPick(got.prev, got.bosses) : 0; if (lp) lines.push(['처음 닿은 바퀴', `고르는 신호 +${lp} — 무전탑에서 줘요`]); }
  const cards = (e.picks || []).filter((p) => !p.startsWith('relic:'));   // 유물(3·5단계)은 카드가 아니라 제 줄로
  if (cards.length) lines.push(['고른 카드', pickSummary(cards)]);
  if (bldOf(s)) {   // 개편 판: 빌드 줄 — 총 · 탄 · 특수병 이름을 등급 색으로(23.6)
    const B = bldOf(s), fx = fxOf(s) || {};
    const parts = [];
    if (B.gt && GUNS[B.gt]) parts.push([B.gt, GUNS[B.gt].name]);
    for (const a of AMMO_IDS2) if (fx[a]) parts.push([a, `${fxName(a)} Lv${LV(fx[a])}`]);
    for (const m of s.squad.sp) if (UNITS[m.k]) parts.push([m.k, `${UNITS[m.k].name} Lv${LV(m.lv || 1)}`]);
    for (const [k, lv] of Object.entries(s.stats.spPk || {})) if (UNITS[k] && !s.squad.sp.some((m) => m.k === k)) parts.push([k, `${UNITS[k].name} Lv${LV(lv)}(떠남)`]);   // 39.10: 끝에 떠난 특수병도
    if (parts.length) lines.push(['빌드', parts.map(([id, nm]) => `<span class="gname g${gradeOf(id)}">${nm}</span>`).join(' · ')]);
  }
  if (e.relics && e.relics.length) lines.push(['유물', e.relics.map((id) => nb((RELICS[id] ? RELICS[id].name : id) + ((e.spent || []).includes(id) ? '(썼어요)' : ''))).join(' · ')]);
  // 이 판의 기록으로 새 단계가 열렸으면(캠페인의 '새 탄종 열림'과 같은 자리) — 다음 판 출발 카드가 한 줄로 다시 알린다
  if (got.opened.length) lines.push(['새로 열림', `${got.opened.join(', ')} — 다음 판부터`]);
  if (got.paid && (townEventDue() || townScene())) lines.push(['마을 소식', '마을에 새 이야기가 있어요']);
  fieldView.renderResult(got.news, 'lab');
  renderResultStats(lines,{stage:`침식 수색 · ${e.seg}구간`,region:BIOMES.indexOf(segBiome(e.seg)),won:false,hero:st.hero?.id});
  fillResDmg(true);   // 39.3: 무한모드 — 출처별 피해·잃은 병력·구간별 병력 곡선
  $('resNear').hidden = true;
  const cause = CAUSE[s.cause] || CAUSE.foe;
  $('resCause').hidden = false;
  $('resCause').innerHTML = `<b>${cause[0]}</b><span>${cause[1]}</span>`;
  $('resPrimary').textContent = '다시 하기';
  $('resReplay').hidden = true;
  $('resFullRetry').hidden = true;
  $('resHelp').hidden = true;
  $('resMenu').hidden = false;
  $('resMenu').firstChild.textContent = '마을로';
  $('resBackup').hidden = storageMode() === 'ok';
  $('hudCoins').textContent = compact(data.coins);
  hudCache = '';
  markTownDot();
  show('scrResult');
}

/* ---------- 무한모드 보스 뒤 3택 1(단계 해금 기획서 1단계) ----------
   보스가 쓰러지고 연출이 끝나면 판이 멈추고(core: offer) 카드가 뜬다. 고르면 다음 구간이 이어진다(pickCard).
   카드는 엄지가 닿는 화면 아래쪽에 세로로. 보스가 쓰러질 때 대개 손가락으로 길을 잡고 있으므로 그 손가락이 카드를 고르지 않게:
   뜬 지 PICK_GRACE 안의 누름은 버리고, 카드 위에서 새로 눌러 같은 카드에서 뗐을 때만 고른다(누르고 있던 손가락은 캔버스에 붙잡혀 있다) */
let fogTold = false, fogToastAt = 0;   // 독안개 첫 안내(판마다 한 번)
let mutNote = '';         // 방금 정해진 적 변이 알림(보급 알림이 덮지 않게 이어 붙인다)
let lastCard = '';        // 방금 고른 카드의 알림 글(개편 판 — 보급 알림이 이어 붙인다)
const PICK_GRACE = 500;   // ms
const PICK_AUTO = 600;    // __squad.auto(봇)가 고르기까지 ms
let pickAt = 0;           // 카드가 뜬 시각(performance.now)
let pickArm = null;       // 카드 위에서 새로 누른 손가락 { id, i }
let pickSel = -1;         // 키보드로 고른 카드(-1: 아직)
/* 유물의 좋은 점·대신 쪽 글 — 개편 판에서 달라진 것(넓은 탄낭: 슬롯 BUILD.pouch, 증원 카드가 없어 대신 쪽도 없다) */
const relicGood = (id) => ENDLESS_DEFERRED_RELICS.includes(id) ? '지금은 효과가 없어요. 획득 기록은 남아요.' : productContentDescriptions['relic:'+id] ?? (id === 'pouch' && bldOf(s) ? `탄 효과를 ${FX_SLOTS}개 → ${BUILD.pouch}개까지 가질 수 있어요` : RELICS[id].text());
/* 유물 카드의 '지금 이 판에서는' 한 줄 — 무엇이 실제로 바뀌는지(설명만으로는 감이 안 오는 유물) */
function relicNow(id) {
  if (!s || !s.endless) return '';
  const q = s.squad, fx = s.endless.fx || {};
  const fxN = Object.keys(fx).filter((a) => fx[a] > 0).length;
  switch (id) {
    case 'coil': return `지금 총 ★${(q.tier | 0) + 1} · 올릴 수 있는 끝 ★${tierMax(s) + 1} → ★${tierMax(s) + 2}`;
    case 'fourth': return `지금 특수병 ${q.sp.length}명`;
    case 'pouch': return `지금 탄 효과 ${fxN}개`;
    case 'dice': return `지금 다시 뽑기 ${rerollsOf(s)}번 → ${rerollsOf(s) + RELICS.dice.n}번`;
    case 'lucky': return '? 상자: 꽝 → 소 · 중 → 대';
    case 'pledge': return q.sp.length ? `지금 특수병 ${q.sp.map((m) => `${UNITS[m.k] ? UNITS[m.k].name : m.k} Lv${LV(m.lv || 1)}`).join(' · ')}` : '';
    case 'manual': return '';
    default: return '';
  }
}
const relicBad = (id) => (bldOf(s) ? '' : RELICS[id].cost());   // 개편 판 유물에는 '대신'이 없다(24절)
const tierName = (t) => (s && bldOf(s) ? `★${t + 1}` : t > 0 ? `${t}단계` : '기본');   // 개편 판은 총 ★(무기 단계 + 1)
const ammoName = a => AMMO[a]?.name??'보통탄';
/* 탄 효과 이름(무한모드 2단계): 탄종 이름에서 '탄'을 뺀 것 — '관통'·'작렬'·'속사'·'빙결' */
const fxName = a => AMMO[a]?ammoName(a).replace(/탄$/, ''):'탄';
/* 시너지 이름들: '연쇄 폭발 · 꿰뚫는 저격' */
const comboNames = (ids) => (ids || []).filter((id) => COMBOS[id]).map((id) => COMBOS[id].name).join(' · ');
/* 카드 한 장의 글(cardInfo → 화면): kind 종류, lead·from·to 바뀌는 값(숫자로), det 풀이, col 강조 색, icon */
const executeText = (lv=1) => '체력 10% 이하인 일반 적을 바로 처치해요'
  + (lv>=5?' · 주변에도 피해':'');
const battleAmmoText = (id,gun=gunForRun()) => id==='cure'?{good:executeText()}:AMMO_LIVE[id]?{good:id==='pierce'?ammoLiveText(id,0,gun).replace(' (','\n(').replace(/\)$/,', 한 발 피해 −4%)'):ammoLiveText(id,0,gun)}:ammoText(id);
const fxTier = lv => lv>=10?2:lv>=5?1:0;   // same steps as battle/endless-loadout.js tierAt
const gunNow = () => bldOf(s)?.gt ?? run?.gun ?? gunForRun();   // 판 안에서는 들고 나온 총
const fxT = (a,lv) => a==='cure'?executeText(lv):ammoLiveText(a,fxTier(lv),gunNow());
const pct = (x) => Math.round(x * 100);
/* 개편 판 특수병의 위력 글(그 레벨): 저격·로켓·불 지대 위력 배수, 의무병은 덜 잃는 몫 */
function spPowText(u, lv) {
  const P = BUILD.sp[u];
  if (P) return ` · 위력 ×${(P.dmg * (1 + P.lv * (Math.min(lv, BUILD.evo) - 1)) * awk(lv)).toFixed(1)}`;
  return u === 'medic' ? ` · ${UNITS.medic.up(lv)}` : '';
}
/* 개편 판 카드의 '지금 → 고르면' 숫자(레벨 lv의 핵심 수치 — 0이면 '없음'). 탄 효과는 전투 수치표(ammoLiveText), 특수병은 간격·범위·위력 */
function statOf(k, id, lv) {
  if (!lv) return '없음';
  if (k === 'fx') {
    if(id==='cure')return lv>=5?'소멸 + 처치 시 주변 피해':'일반 적 체력 10% 이하 소멸';
    return ammoLiveText(id,fxTier(lv),gunNow());
  }
  const L = Math.min(lv, BUILD.evo), a = awk(lv), P = BUILD.sp[id];
  const pow = P ? ` · 위력 ×${(P.dmg * (1 + P.lv * (L - 1)) * a).toFixed(1)}` : '';
  if (id === 'sniper') return `${oneDecimal(unitVal('sniper', 'every', L))}초마다${pow}`;
  if (id === 'rocket') return `${oneDecimal(unitVal('rocket', 'every', L) * BUILD.rocket.cd)}초마다 · 반경 ${unitVal('rocket', 'r', L)}m${pow}`;
  if (id === 'flame') return `${oneDecimal(unitVal('flame', 'every', L))}초마다 · 폭 ${unitVal('flame', 'w', L)}m${pow}`;
  if (id === 'medic') return UNITS.medic.up(lv);
  return `Lv${lv}`;
}
const enhLine = (c) => enhText(c).replace(/^ · /, '');
/* 개편 판 카드 셋(탄 효과·특수병·총 Lv): 밝은 줄 = 이번에 얻는 것(바뀌는 값 · 새 능력 · 희귀·전설 강화), 기본 글씨 = 그대로인 것 · 나중(다음 문턱·칸 수) */
function bldCardLines(fromTxt, toTxt, c, later = []) {
  const d = diffParts(fromTxt, toTxt);
  return { delta: [d.hi.join(' · '), enhLine(c)].filter(Boolean).join('\n'), det: [...d.lo, ...later.filter(Boolean)].join(' · ') };
}
const deltaOf = (k, id, from, to) => (bldOf(s) && to > from ? `지금 ${statOf(k, id, from)} → 고르면 ${statOf(k, id, to)}` : '');
/* 특수병 레벨 글(개편 판의 로켓병은 간격·조준이 다르다 — BUILD.rocket) */
function spUp(u, lv) {
  if (u === 'medic') return UNITS.medic.up(lv);
  if (u !== 'rocket' || !bldOf(s)) return UNITS[u].up(lv);
  const L = Math.min(lv, BUILD.evo);
  return `${oneDecimal(unitVal('rocket', 'every', L) * BUILD.rocket.cd)}초마다 로켓 · 반경 ${unitVal('rocket', 'r', L)}m · 벽 먼저`;
}
const spDesc = (u) => (u === 'rocket' && bldOf(s) ? '벽을 먼저, 없으면 큰 무리를 폭격해요'
  : UNITS[u].desc);
const spRole = (u) => UNITS[u].role;
function cardText(c) {
  if(c.k==='growth-body')return {kind:'본대 강화',lead:'기본 화력',from:'',to:'+10%',det:'본대 총알이 더 세져요.',col:'#6CC0FF',icon:'gun'};
  if(c.k==='growth-hero')return {kind:'대장 강화',lead:'기본 공격',from:'',to:'+10%',det:s.growth?.role==='operations'?'병력이 많을수록 세져요.':'구간 최고 병력이 많을수록 세져요.',col:'#F8DC6B',icon:'star'};
  if (c.k === 'curse') return { kind: '위험한 계약', lead: '', from: '', to: `카드 ${c.more}장 더`, det: `지금 카드를 ${c.more}장 더 골라요`, cost: `다음 구간 위협 ×${c.mul}`, col: '#FF5E7A', icon: 'star', curse: true };
  if (c.k === 'men') return { kind: '병력 추가', lead: '병력', from: fmtN(c.from), to: fmtN(c.to), det: `병사 ${fmtN(c.to - c.from)}명이 바로 합류해요 (×${CARD.men})`, col: '#6CC0FF', icon: 'men' };
  if (c.k === 'gunlv') {   // 총 Lv(21.9): 그 총의 능력
    const G = GUNS[c.g];
    const evo = c.to < BUILD.evo ? ` · Lv${LV(BUILD.evo)}부터 ${GUN_EVO_TEXT[c.g]}` : '';
    if (bldOf(s)) { const L2 = bldCardLines(gunText(c.g, c.from), gunText(c.g, c.to), c, [evo.replace(/^ · /, '')]); return { kind: '총 Lv', lead: G.name, from: `Lv${LV(c.from)}`, to: `Lv${LV(c.to)}`, det: L2.det, delta: L2.delta, col: G.color, icon: 'gun', n: c.n }; }
    return { kind: '총 Lv', lead: G.name, from: `Lv${LV(c.from)}`, to: `Lv${LV(c.to)}`, det: `Lv${LV(c.to)}: ${gunText(c.g, c.to)}${evo}${enhText(c)}`, delta: `지금 ${gunText(c.g, c.from)} → 고르면 Lv${LV(c.to)}`, col: G.color, icon: 'gun', n: c.n };
  }
  if (c.k === 'gun') { const bs = bldOf(s); return { kind: bs ? '총 ★' : '무기', lead: bs ? '총' : '무기', from: bs ? tierName(c.from) : c.from ? `${c.from}` : '기본', to: tierName(c.to), det: bs ? `최대 ★${tierMax(s) + 1}` : `총알 피해 ×${WEAPON[c.from]} → ×${WEAPON[c.to]} · 최대 ${tierMax(s)}단계`, delta: bs ? `지금 총알 피해 ×${WEAPON[c.from]} → 고르면 ×${WEAPON[c.to]}` : '', col: '#FFC93C', icon: 'gun' }; }
  if (c.k === 'relic') {
    // 유물(3·5단계 — 대왕 보스 뒤): 이름, 좋은 점, '대신' 줄(대신 쪽이 있는 유물만 — 나침반·주사위·서약·방패막은 없다). 글·수치는 roster.js RELICS
    const Rl = RELICS[c.r];
    return { kind: '유물', lead: '', from: '', to: Rl.name, det: relicGood(c.r), cost: relicBad(c.r), delta: relicNow(c.r), col: RELIC_COL, icon: 'relic_' + c.r, relic: true, tribe: bldOf(s) && Rl.tribe ? RELIC_TRIBE[Rl.tribe] : '' };
  }
  if (c.k === 'unit') {
    const U = UNITS[c.u];
    // 짝 영웅과 함께 출격했으면 그 짝 효과도(화염병 + 뭉치 — 화염병 카드는 화염병 줄을 연 무한모드 판에만 나온다)
    const pair = U.pair && s && s.hero && HEROES[s.hero.id] && HEROES[s.hero.id].match === c.u ? ` · ${U.pair(c.to || 1)}` : '';
    if (c.n) {
      // 개편 판: 등급만큼 한 번에 오른다(합류도 Lv n으로). 위력 배수·전문화 안내
      const hint = SP_EVO[c.u] && c.to < BUILD.evo ? ` · Lv${LV(BUILD.evo)}부터 ${evoText(c.u)}` : '';
      const delta = deltaOf('unit', c.u, c.from || 0, c.to);
      if (bldOf(s)) {   // 39.2
        const L2 = c.from ? bldCardLines(spUp(c.u, c.from) + spPowText(c.u, c.from), spUp(c.u, c.to) + spPowText(c.u, c.to), c, [pair.replace(/^ · /, ''), hint.replace(/^ · /, '')])
          : bldCardLines('', spDesc(c.u) + spPowText(c.u, c.to), c, [pair.replace(/^ · /, ''), hint.replace(/^ · /, '')]);
        return c.from ? { kind: '특수병', lead: U.name, from: `Lv${LV(c.from)}`, to: `Lv${LV(c.to)}`, det: L2.det, delta: L2.delta, col: U.color, icon: c.u, n: c.n }
          : { kind: '특수병', lead: '', from: '', to: `${U.name} 합류${c.to > 1 ? ` Lv${LV(c.to)}` : ''}`, det: L2.det, delta: L2.delta, col: U.color, icon: c.u, n: c.n };
      }
      return c.from ? { kind: '특수병', lead: U.name, from: `Lv${LV(c.from)}`, to: `Lv${LV(c.to)}`, det: `Lv${LV(c.to)}: ${spUp(c.u, c.to)}${spPowText(c.u, c.to)}${pair}${hint}${enhText(c)}`, delta, col: U.color, icon: c.u, n: c.n }
        : { kind: '특수병', lead: '', from: '', to: `${U.name} 합류${c.to > 1 ? ` Lv${LV(c.to)}` : ''}`, det: `${spDesc(c.u)}${spPowText(c.u, c.to)}${pair}${hint}${enhText(c)}`, delta, col: U.color, icon: c.u, n: c.n };
    }
    return c.from ? { kind: '특수병', lead: U.name, from: `Lv${LV(c.from)}`, to: `Lv${LV(c.to)}`, det: `Lv${LV(c.to)}: ${U.up(c.to)}${pair}`, col: U.color, icon: c.u }
      : { kind: '특수병', lead: '', from: '', to: `${U.name} 합류`, det: U.desc + pair, col: U.color, icon: c.u };
  }
  if (c.k === 'fx') {
    // 탄 효과(2단계): 가진 효과면 '관통 효과 Lv1 → Lv2', 새것이면 '새 효과: 작렬'(빈 칸 수와 함께) — 풀이는 그 레벨의 값(fxText).
    // 출격 탄종이 오르면 좋은 점만 세지고 약점(피해·사거리)은 그대로다 — 개편 판은 약점이 없다(ENDGAME.md 18.2)
    const nm = fxName(c.a), col = AMMO[c.a] ? AMMO[c.a].color : '#fff';
    const evo = c.n && c.to < BUILD.evo ? ` · Lv${LV(BUILD.evo)}에 진화` : '';
    const delta = deltaOf('fx', c.a, c.from || 0, c.to);
    if (bldOf(s) && c.full) {   // 44절: 칸이 찼다 — 고르면 가진 효과 하나와 바꾼다
      const E = s.endless, locked = E && E.ammoStar && !E.ammoStar.includes(c.a) && AMMO[c.a] ? `출격 탄: ${ammoLockHint(c.a, AMMO[c.a])}` : '';
      const L2 = bldCardLines('', fxT(c.a, c.to), c, ['가진 효과 하나와 바꿔요', locked]);
      const tos = (c.drops || []).map((d) => d.to), hi = tos.length ? Math.max(...tos) : c.to;   // 52절: 레벨은 버리는 효과에 따라 — 'Lv2~4'(글은 가장 낮은 레벨)
      return { kind: '탄 효과 바꾸기', lead: '새 효과:', from: '', to: `${nm} Lv${LV(c.to)}${hi > c.to ? `~${LV(hi)}` : ''}`, det: L2.det, delta: L2.delta, col, icon: 'fx_' + c.a, n: c.n };
    }
    if (bldOf(s)) {   // 39.2
      const fx0 = fxOf(s) || {}, used0 = AMMO_IDS2.filter((a) => fx0[a]).length;
      const E = s.endless, locked = E && E.ammoStar && !E.ammoStar.includes(c.a) && AMMO[c.a] ? `출격 탄: ${ammoLockHint(c.a, AMMO[c.a])}` : '';
      const L2 = bldCardLines(c.from ? fxT(c.a, c.from) : '', fxT(c.a, c.to), c, [c.from ? '' : `칸 ${used0 + 1}/${fxSlots(s)}`, evo.replace(/^ · /, ''), locked]);
      return c.from ? { kind: '탄 효과', lead: `${nm} 효과`, from: `Lv${LV(c.from)}`, to: `Lv${LV(c.to)}`, det: L2.det, delta: L2.delta, col, icon: 'fx_' + c.a, n: c.n }
        : { kind: '탄 효과', lead: '새 효과:', from: '', to: c.to > 1 ? `${nm} Lv${LV(c.to)}` : nm, det: L2.det, delta: L2.delta, col, icon: 'fx_' + c.a, n: c.n };
    }
    if (c.from) return { kind: '탄 효과', lead: `${nm} 효과`, from: `Lv${LV(c.from)}`, to: `Lv${LV(c.to)}`, det: `Lv${LV(c.to)}: ${fxT(c.a, c.to)}${s && s.ammo === c.a && !bldOf(s) ? ' · 약점은 그대로' : ''}${evo}${enhText(c)}`, delta, col, icon: 'fx_' + c.a, n: c.n };
    const fx = fxOf(s) || {};
    const used = AMMO_IDS2.filter((a) => fx[a]).length;
    return { kind: '탄 효과', lead: '새 효과:', from: '', to: c.to > 1 ? `${nm} Lv${LV(c.to)}` : nm, det: `Lv${LV(c.to)}: ${fxT(c.a, c.to)} · 칸 ${used + 1}/${fxSlots(s)}${evo}${enhText(c)}`, delta, col, icon: 'fx_' + c.a, n: c.n };
  }
  const A = battleAmmoText(c.to,gunNow());
  return { kind: '탄종 바꾸기', lead: '', from: ammoName(c.from), to: ammoName(c.to), det: A.bad ? `${A.good} · 대신 ${A.bad}` : A.good, col: AMMO[c.to] ? AMMO[c.to].color : '#fff', icon: '' };
}
/* 카드 등급 = 강화: 희귀·전설 카드가 더하는 부가 능력·규칙(이미 가진 강화면 그대로라고 알린다) */
function enhText(c) {
  const E = c.enh && ENH[c.enhId] ? ENH[c.enhId][c.enh] : null;
  if (!E) return '';
  const own = enhN(s, c.enhId, c.enh === 'rare' ? 'r' : 'l') > 0;
  return ` · ${c.enh === 'rare' ? '희귀' : '전설'} 강화: ${own ? '이미 있음 (더 세지지 않음)' : enhLine1(c.enhId, c.enh)}`;   // 36절: 강화 이름 대신 효과만(이름은 일시정지 칸에)
}
/* 고른 뒤 알림의 앞부분: '병력 +43' · '무기 2단계' · '저격수 합류' · '관통탄 장전' */
function cardDone(c) {
  if(c.k==='growth-body')return '본대 기본 화력 +10%';
  if(c.k==='growth-hero')return '대장 기본 공격 강화';
  if (c.k === 'curse') return `위험한 계약 — 카드 ${c.more}장 더`;
  if (c.k === 'men') return `병력 +${fmtN(c.to - c.from)}`;
  if (c.k === 'gun') return `무기 ${tierName(c.to)}`;
  if (c.k === 'gunlv') return `${GUNS[c.g].name} Lv${LV(c.to)}`;
  if (c.k === 'unit') { const nm = UNITS[c.u] ? UNITS[c.u].name : '특수병'; return c.from ? `${nm} Lv${LV(c.to)}` : `${nm} 합류`; }
  if (c.k === 'fx') return `${fxName(c.a)} 효과 Lv${LV(c.to)}`;
  if (c.k === 'relic') return `유물 ${RELICS[c.r] ? RELICS[c.r].name : ''}`;
  return `${ammoName(c.to)} 장전`;
}
/* 결과 화면의 긴 줄(고른 카드·유물)은 ' · ' 사이에서만 꺾인다 — '관통 효과 / 2번'처럼 한 항목이 쪼개지지 않게 항목 안의 빈칸은 붙은 빈칸으로 */
const nb = (t) => t.replace(/ /g, '\u00a0');
/* 결과 화면 한 줄: '증원 2번 · 무기 · 저격수 · 관통탄'(종류 순서는 카드 순서). 횟수는 여러 번 고른 것만 '번'으로 —
   '무기 1'처럼 쓰면 카드의 '무기 1 → 2단계'와 같은 꼴이라 단계로 읽힌다 */
function pickSummary(picks) {
  const n = new Map();
  for (const p of picks) n.set(p, (n.get(p) | 0) + 1);
  const part = (p, i) => p.split(':')[i];
  const name = (p) => (p === 'curse' ? '위험한 계약' : p === 'men' ? '병력 추가' : p === 'gun' ? (s && bldOf(s) ? '무기 개조' : '무기') : p.startsWith('unit:') ? (UNITS[p.slice(5)] || { name: '특수병' }).name
    : p.startsWith('fx:') ? `${fxName(p.slice(3))} 효과` : ammoName(p.slice(5)));
  // 종류 순서: 1단계(…·탄종)와 2단계(…·탄 효과)를 합친 카드 순서 — 'fx:관통'처럼 고른 효과는 같은 효과끼리 '2번'으로 묶인다
  const order = [...new Set([...CARD.kinds, ...(CARD.kinds2 || []), 'spec', 'hero', 'guard', 'curse'])];
  const rank = (p) => order.indexOf(p.split(':')[0]);
  return [...n.keys()].sort((a, b) => rank(a) - rank(b)).map((p) => nb(n.get(p) > 1 ? `${name(p)} ${n.get(p)}번` : name(p))).join(' · ');
}
// 카드 본문은 두 줄로 요약하고, 수치·등급·부가 효과 원문은 아이콘에서 확인한다.
function pickSummaryText(info,t,syn){
  const gun=info.k==='gun'&&bldOf(s);
  const combos=(info.combos||[]).filter(id=>COMBOS[id]);
  const synergy=combos.map(id=>COMBOS[id].name+': '+comboLine(id)).join(' · ');
  const rank=t.n>=2?RARITY[Math.min(3,t.n)]+(bldOf(s)?'':' +'+t.n):'';
  const kind=gun?'총 강화':t.kind;
  const change=[!gun&&t.lead,t.from&&t.from+' →',t.to].filter(Boolean).join(' ');
  const limit=gun?[rank,t.det].filter(Boolean).join(' · '):[rank,(syn||combos.length)?'시너지':t.tribe].filter(Boolean).join(' · ');
  const title=[change,[kind,limit].filter(Boolean).join(' · ')].filter(Boolean).join('\n');
  const full=packLines(t.delta,!gun&&t.det,t.cost&&'대신 '+t.cost,synergy&&'시너지 '+synergy);
  const role=info.k==='unit'&&!info.from&&bldOf(s)&&{
    flame:'좀비가 몰리는 곳에 불 지대 생성',rocket:'벽 우선 공격 후 무리 폭격',
    sniper:'독침 좀비·거구 우선 저격',medic:'좀비·보스에게 잃은 병사 회복'
  }[info.u];
  const description=role?[role,statOf('unit',info.u,info.to)]
    :gun?[`총알 피해 ×${WEAPON[info.from]} → ×${WEAPON[info.to]}`]
    :summaryLines(effectLines(t.delta,t.det));
  return {kind,change,limit,title,full,description};
}
function renderPick() {
  pickDrop = null;
  $('pickGain').hidden = true; $('scrPick').classList.remove('drop');   // 52절: 바꿀 탄 효과 고르기에서 돌아오면
  const list = $('pickList');
  $('pickScroll').scrollTop=0;
  list.textContent = '';
  const offer = offerOf(s) || [];
  // 유물 고르기(3·5단계 — 대왕 보스 뒤, core가 카드 대신 유물만 낸다): 화면 전체가 보라·금빛(index.html #scrPick.relic), 머리글은 '유물', 몇 번째 유물인지
  const relic = offer.length > 0 && offer.every((c) => c.k === 'relic');
  $('scrPick').classList.toggle('relic', relic);
  const B = bldOf(s);
  const king = segInfo(s.endless.seg).tag === 'super';
  $('pickTitle').textContent = relic ? `${king ? '대왕' : '정예'} 격파! 유물 하나를 골라요` : B && B.pi > 0 ? '추가 보상 선택' : '보상 한 장 선택';
  $('pickSub').hidden=!relic&&!B?.more;
  $('pickSub').textContent = relic ? `이 판 끝까지 이어져요 · 가진\u00a0유물\u00a0${(relicsOf(s) || []).length}/${relicMax(s)}`
    : B && B.more > 0 ? `이 뒤로 ${B.more}장 더 골라요` : '다음 구간에 쓸 카드 한 장을 골라요';
  // 다시 뽑기(개편 판): 남은 횟수가 있을 때만
  const rr = $('pickReroll');
  rr.hidden = !(B && rerollsOf(s) > 0);
  if (!rr.hidden) rr.textContent = `다시 뽑기 ${rerollsOf(s)}번${FINE ? ' · R' : ''}`;   // 56절
  list.setAttribute('aria-label', relic ? '유물 카드' : '보상 카드');
  offer.forEach((c, i) => {
    const info = cardInfo(s, c);
    if (!info) return;
    const T = cardText(info);
    const b = document.createElement('button');
    b.className = 'pick-card' + (T.relic ? ' relic' : '') + (T.n === 2 ? ' rare' : T.n >= 3 ? ' legend' : '') + (T.curse ? ' curse' : '');
    // Presentation category only: retain T.icon, effect text, rarity and choice handlers.
    b.dataset.uxKind = info.k;
    b.dataset.i = i;
    b.style.setProperty('--acc', T.col);
    const ic = document.createElement('span');
    ic.className = 'pick-ic';
    if (T.icon) ic.appendChild(iconEl(T.icon, 3)); else { const d = document.createElement('i'); d.className = 'pick-bullet'; ic.appendChild(d); }
    const view=pickSummaryText(info,T,c.syn);
    const body=document.createElement('span');
    body.className='pick-body';
    const header=document.createElement('span');
    header.className='pick-heading';
    const text=(parent,cls,value)=>{
      if(!value)return;
      const node=document.createElement('span');
      node.className=cls;node.textContent=value;parent.append(node);
    };
    text(header,'pick-kind',view.kind);
    text(header,'pick-chg',keepTogether(view.change));
    text(header,'pick-limit',view.limit);
    body.append(header);
    if(view.description.length){
      const det=document.createElement('span');
      det.className='pick-det'+(view.description.length>1?' two':'');
      fillLines(det,view.description);body.append(det);
    }
    text(body,'pick-cost',T.cost&&'대신 '+T.cost);
    b.append(body);
    b.setAttribute('aria-label',`${i+1}번 ${view.title.replace('\n',' · ')}. ${view.full.join('. ')}`);
    const row=document.createElement('div');
    row.className='pick-option';
    row.style.animationDelay=`${i * 70}ms`;
    const help=document.createElement('button');
    help.type='button';help.className='pick-info';
    row.style.setProperty('--acc',T.col);
    help.append(ic);
    text(help,'pick-caption','상세');
    if(FINE)text(header,'pick-key',String(i+1));
    help.setAttribute('aria-label',view.title.replace('\n',' · ')+' 상세 설명');
    help.setAttribute('aria-haspopup','dialog');
    help.addEventListener('click',()=>{
      if(mode!=='pick'||modalOpen())return;
      pickArm=null;
      notice(view.title,view.full,[{label:'닫기',primary:true,fn:()=>help.focus({preventScroll:true})}]);
      $('noticeBtns').firstElementChild.dataset.pickClose='';
    });
    row.append(help,b);list.append(row);
  });
  $('pickNext').textContent = `다음 ${segToast(s.endless.seg + 1)}`;   // 적정 병력은 정비 보고에
  const nextBoss = endlessBossDef(s.endless.seg+1);
  const patterns = document.createElement('span');
  patterns.className = 'boss-pats';
  patIcons(patterns,productBossPatList(nextBoss),null);
  $('pickNext').appendChild(patterns);
}
/* 93절 정비 보고: 보스를 잡은 뒤 카드보다 먼저 한 번(눌러야 넘어간다) — 의용군 합류 · 마을에 정착 · 다음 구간 출발 병력 · 코인.
   restInfo = 그 보스의 'rest'(core trimB) + 'segClear'(코인) + 'bossClear'(보스전 결과). restAck = 이미 넘긴 구간 */
let restInfo = null, restAck = 0, restAt = 0;
function restRegion(seg) { const biome = segBiome(seg); return { i: segInfo(seg), biome, R: LORE.region[biome.id] || { town: biome.name, free: '' } }; }
function restRows(r) {
  const rows = [];
  if (r.secs != null) rows.push(['보스전', `${r.secs}초 · ${r.perfect ? '완벽!' : r.close ? '아슬아슬!' : r.lost > 0 ? `−${fmtN(r.lost)}명` : '깔끔'}`, r.perfect ? 'gold' : '']);
  rows.push(['보스를 잡은 부대', `${fmtN(r.n0)}명`, '']);
  rows.push([LORE.join, `+${fmtN(r.add)}명`, 'up', `${r.R.town}에서 따라나선 사람들`]);
  const leave = r.cut + (r.stay | 0);   // 떠나려던 인원 — 딸깍 지원으로 남은 몫은 아래 줄에서 더한다(줄을 차례로 더하면 출발 병력)
  rows.push([LORE.settle, r.cut > 0 ? `−${fmtN(leave)}명` : '없음', r.cut > 0 ? 'down' : '', r.cut > 0 ? `적정 ${fmtN(r.T)}명을 넘으면 마을을 지켜요` : `적정 ${fmtN(r.T)}명 안이라 모두 함께 가요`]);
  if (r.stay > 0) rows.push(['딸깍을 따라 더 남음', `+${fmtN(r.stay)}명`, 'up', '“에~ 벌써 가게? 다음 마을까지만 같이 가면 안 돼?”']);
  rows.push(['다음 구간 출발', `${fmtN(r.keep)}명`, 'total']);
  const cn = (r.coins | 0) + (r.bonus | 0) + (r.coin | 0);
  if (cn > 0) rows.push(['코인 적립', `+${fmtN(cn)}`, 'gold', [r.coins ? `보스 ${fmtN(r.coins)}` : '', r.bonus ? `완벽 ${fmtN(r.bonus)}` : '', r.coin ? `정착 사례 ${fmtN(r.coin)}` : ''].filter(Boolean).join(' · ')]);
  return rows;
}
function restText(r) { return restRows(r).map(([a, b, , c]) => `${a} ${b}${c ? ` (${c})` : ''}`).join('\n'); }
function restFull() {
  const r = restInfo;
  if (!r) return null;
  const { i, biome, R } = restRegion(r.seg);
  return { ...r, R, head: `${R.town} 해방!`, kind: `${r.seg}구간 · ${bossNameOf(i.L, i.tag, biome)} 격파 · 정비 보고` };
}
function renderRest() {
  const r = restFull();
  $('restKind').textContent = r.kind;
  $('restHead').textContent = r.head;
  $('restHead').classList.toggle('long',r.head.length>10);
  const nx = restRegion(r.seg + 1), back = segInfo(r.seg + 1).loop > 0 && nx.R.back;   // 한 바퀴를 돈 뒤: 되찾았던 지역에 좀비가 다시 몰려왔다
  $('restLore').textContent = `${r.R.free ? r.R.free + '.' : ''}${back ? `\n그런데… ${back}.` : ''}`;
  const box = $('restRows'), total = $('restTotal');
  box.replaceChildren();
  total.replaceChildren();
  $('restScroll').scrollTop=0;
  $('pickRest').style.setProperty('--result-scene','var(--product-assets-town-story-'+resultRegions[BIOMES.indexOf(segBiome(r.seg))%resultRegions.length]+')');
  for (const [a, b, cls, sub] of restRows(r)) {
    const d = document.createElement('div');
    if (cls) d.className = cls;
    const l = document.createElement('span');
    l.textContent = a;
    if (sub) { const sm = document.createElement('small'); sm.textContent = sub; l.appendChild(sm); }
    const v = document.createElement('b');
    v.textContent = b;
    d.append(l, v);
    (cls==='total'?total:box).appendChild(d);
  }
  trainingView.track($('restScroll'));
  const of = offerOf(s) || [];
  $('restOk').textContent = of.length && of.every((c) => c.k === 'relic') ? '유물 고르기 ▸' : '카드 고르기 ▸';
}
const restOn = () => !!(s && s.endless && restInfo && restInfo.seg === s.endless.seg && restAck !== s.endless.seg);
function closeRest() {
  if (!restOn() || performance.now() - restAt < PICK_GRACE) return;
  restAck = s.endless.seg;
  sfx.click();
  $('pickRest').hidden = true;
  $('scrPick').classList.remove('rest');
  pickAt = performance.now();   // 카드가 같은 손가락에 바로 눌리지 않게(뜬 직후 규칙)
  renderPick();
}
$('restOk').addEventListener('click', (e) => { e.stopPropagation(); unlock(); closeRest(); });
/* 카드를 띄운다('offer' 이벤트, 또는 이어하기·일시정지 뒤 아직 떠 있는 카드). 판은 이미 멈춰 있다 */
function openPick() {
  if (!s || attract || !offerOf(s)) return;
  mode = 'pick';
  acc = 0;
  drag.clear();
  keys.left = keys.right = false;
  pickAt = performance.now();
  pickArm = null;
  pickSel = -1;
  const rest = restOn();
  $('pickRest').hidden = !rest;
  $('scrPick').classList.toggle('rest', rest);
  if (rest) { restAt = performance.now(); renderRest(); setTimeout(() => { if (restOn()) $('restOk').focus({ preventScroll: true }); }, 30); }
  renderPick();
  saveRunNow();   // BR offer와 G02 카드를 함께 저장; 이어 할 때 같은 카드
  show('scrPick');
  armHistory();
}
function markPickSel() {
  const cards = $('pickList').querySelectorAll('.pick-card');
  for (let i = 0; i < cards.length; i++) cards[i].classList.toggle('sel', i === pickSel);
  if (cards[pickSel]) {
    cards[pickSel].focus({ preventScroll: true });
    cards[pickSel].scrollIntoView({block:'nearest'});
  }
}
/* 글쇠: 1·2·3 바로 고르기, ←/→(↑/↓) 옮기고 Enter·Space로 고르기, Esc는 일시정지. 누르고 있던 글쇠(반복)와 뜬 직후는 무시 */
function pickKey(e) {
  if(!$('scrNotice').hidden){
    if(e.key==='Escape')$('noticeBtns').querySelector('[data-pick-close]')?.click();
    return;
  }
  if(e.target?.classList?.contains('pick-info')&&(e.key==='Enter'||e.key===' '))return;
  if (e.key === 'Escape' || e.code === 'KeyP') { pause(); return; }
  if (restOn()) { if (e.key === 'Enter' || e.key === ' ' || e.code === 'Space') { e.preventDefault(); if (!e.repeat) closeRest(); } return; }   // 93절: 정비 보고가 떠 있으면 넘기기만
  if (e.code === 'KeyR' && !e.repeat) { e.preventDefault(); rerollPick(); return; }
  const cards = $('pickList').querySelectorAll('.pick-card');
  const n = cards.length;
  const d = /^(?:Digit|Numpad)([1-9])$/.exec(e.code || '');
  const k = d ? +d[1] : /^[1-9]$/.test(e.key) ? +e.key : 0;
  const prev = LEFT(e) || e.key === 'ArrowUp' || e.code === 'KeyW';
  const next = RIGHT(e) || e.key === 'ArrowDown' || e.code === 'KeyS';
  const go = e.key === 'Enter' || e.key === ' ' || e.code === 'Space';
  const f = [...cards].indexOf(document.activeElement);
  if (go && f < 0 && document.activeElement === $('btnPause')) return;   // Tab으로 옮겨 간 HUD 일시정지 버튼은 제 할 일을(카드를 고르지 않게)
  if (k || prev || next || go) e.preventDefault();
  if (e.repeat || performance.now() - pickAt < PICK_GRACE || !n) return;
  if (f >= 0 && f !== pickSel) { pickSel = f; markPickSel(); }   // Tab으로 옮긴 카드를 따른다(불 켜진 카드와 포커스가 어긋나 다른 카드를 고르지 않게)
  if (k) { if (k <= n) pickActivate(cards[k - 1]); return; }
  if (prev || next) { pickSel = pickSel < 0 ? (prev ? n - 1 : 0) : (pickSel + (prev ? n - 1 : 1)) % n; markPickSel(); sfx.click(); return; }
  if (go) {
    const i = pickSel >= 0 ? pickSel : [...cards].indexOf(document.activeElement);
    if (i >= 0) pickActivate(cards[i]);
    else { pickSel = 0; markPickSel(); }   // 아무것도 안 골랐으면 첫 카드에 불만 켠다(Space 연타로 바로 고르지 않게)
  }
}
/* 다시 뽑기(개편 판): 떠 있는 카드를 다른 것으로 — 뜬 직후의 누름은 버린다(카드와 같은 규칙) */
function rerollPick() {
  if (mode !== 'pick' || !s || !offerOf(s) || performance.now() - pickAt < PICK_GRACE) return;
  if (!brFor(s)?.reroll?.()) { sfx.deny(); return; }
  sfx.click();
  pickArm = null;
  pickSel = -1;
  pickAt = performance.now() - PICK_GRACE + 150;   // 새 카드가 같은 손가락에 바로 눌리지 않게 잠깐
  renderPick();
  saveRunNow();
}
/* 카드 i를 고른다: 다음 구간을 잇고 효과를 준다 → 이벤트(구간 시작·증원·특수병·카드)는 평소대로 알림·소리 */
/* 44절: 칸이 찬 탄 효과 카드를 고르면 버릴 효과를 먼저 고른다(pickDrop = 그 카드 자리) */
let pickDrop = null;
function showDrop(i, info) {
  pickDrop = i;
  pickSel = -1;
  const list = $('pickList');
  $('pickScroll').scrollTop=0;
  list.textContent = '';
  $('pickTitle').textContent = '바꿀 탄 효과를 골라요';
  $('pickSub').hidden=false;
  $('pickSub').textContent = '버린 효과 자리에 새 효과가 들어가요';
  $('pickReroll').hidden = true;   // 다시 뽑기는 카드 화면에서(돌아가기)
  $('scrPick').classList.add('drop');
  const nm = fxName(info.a), colOf = (a) => (AMMO[a] ? AMMO[a].color : '#fff');
  /* 카드 한 장: lines = [[글, 칸 이름]] — pick-delta 얻는 것(밝게) · pick-syn 켜지는 시너지 · pick-cost 꺼지는 시너지 · pick-det 풀이 · pick-rule 규칙 */
  const fill = (b, col, ic, kindTxt, chg, lines) => {
    b.style.setProperty('--acc', col);
    const icn = document.createElement('span'); icn.className = 'pick-ic'; if (ic) icn.appendChild(iconEl(ic, 3));
    const body = document.createElement('span'); body.className = 'pick-body';
    const k = document.createElement('span'); k.className = 'pick-kind'; k.textContent = kindTxt;
    const ch = document.createElement('span'); ch.className = 'pick-chg';
    if (chg[0]) ch.append(chg[0]);
    if (chg[1]) { const em = document.createElement('em'); em.textContent = chg[1]; ch.append(chg[0] ? ' → ' : '', em); }
    if (chg[2]) ch.append(chg[2]);
    body.append(k, ch);
    for (const [t, cls] of lines) if (t) { const d = document.createElement('span'); d.className = cls; d.textContent = t; body.appendChild(d); }
    b.append(icn, body);
    b.setAttribute('aria-label', `${kindTxt}: ${ch.textContent}. ${lines.filter((l) => l[0]).map((l) => l[0]).join('. ')}`);
  };
  // 위: 새로 얻는 효과 — 누르는 카드가 아니다(한 번만 싣는다). 레벨은 버리는 효과 Lv × keep(내림) + 1(60절부터 keep 0 — 늘 Lv1)이라 가장 낮은 레벨의 글,
  // 그보다 높은 레벨이 있으면 레벨마다 더 얻는 것만 한 줄씩(아래 카드에 되풀이하지 않는다)
  const lvs = [...new Set(info.drops.map((d) => d.to))].sort((x, y) => x - y), lo = lvs[0], hi = lvs[lvs.length - 1];
  const capped = info.drops.some((d) => Math.floor(d.lv * BUILD.fxSwap.keep) + 1 > d.to);
  const g = $('pickGain');
  g.textContent = '';
  fill(g, colOf(info.a), 'fx_' + info.a, '새로 얻는 효과', ['', nm, lo === hi ? ` Lv${LV(lo)}` : ` Lv${LV(lo)}~${LV(hi)}`], [
    [lo === hi ? fxT(info.a, lo) : `Lv${LV(lo)}: ${fxT(info.a, lo)}`, 'pick-det'],
    ...lvs.slice(1).filter((lv, j) => fxT(info.a, lvs[j]) !== fxT(info.a, lv)).map((lv) => [`Lv${LV(lv)}이면: ${fxT(info.a, lv)}`, 'pick-delta']),
    [BUILD.fxSwap.keep > 0 ? `레벨 = 버리는 효과 Lv × ${BUILD.fxSwap.keep}(내림) + 1${capped ? ` · 각성 전에는 Lv${LV(BUILD.evo)}까지` : ''}` : '바꾸면 버리는 효과가 몇 레벨이든 Lv1부터 시작해요', 'pick-rule'],
  ]);
  g.hidden = false;
  // 아래: 버릴 효과마다 — 지금 그 효과(잃는 것) · 꺼지고 켜지는 시너지
  for (const d of info.drops) {
    const b = document.createElement('button');
    b.className = 'pick-card';
    Object.assign(b.dataset, { i: String(i), drop: d.a });
    const sw = swapCombos(s, d.a, info.a, d.to);
    const enh = enhN(s, d.a, 'r') + enhN(s, d.a, 'l');
    fill(b, colOf(d.a), 'fx_' + d.a, '버리기', [`${fxName(d.a)} Lv${LV(d.lv)}`, `${nm} Lv${LV(d.to)}`], [
      [`잃는 효과: ${fxT(d.a, d.lv)}${enh ? ` · 이 효과의 강화도 쉬어요` : ''}`, 'pick-det'],
      [sw.on.length ? `켜지는 시너지 ${comboNames(sw.on)}` : '', 'pick-syn'],
      [sw.off.length ? `꺼지는 시너지 ${comboNames(sw.off)}` : '', 'pick-cost'],
    ]);
    list.appendChild(b);
  }
  const back = document.createElement('button');
  back.className = 'pick-card drop-back';
  Object.assign(back.dataset, { i: '99', back: '1' });
  fill(back, '', '', '돌아가기', ['다른 카드 고르기'], []);
  back.style.removeProperty('--acc');
  list.appendChild(back);
}
function pickActivate(b) {
  if (!b) return;
  if (b.dataset.back) { pickDrop = null; renderPick(); sfx.click(); return; }
  choosePick(Number(b.dataset.i), b.dataset.drop);
}
function choosePick(i, drop, expected=brFor(s)?.offerToken()) {
  if (mode !== 'pick' || !s || !offerOf(s)) return;
  if (restOn()) { if (!window.__squad.auto) return; restAck = s.endless.seg; }   // 93절: 정비 보고가 떠 있는 동안은 카드를 못 고른다(봇은 본 셈 치고 넘긴다)
  if (!drop && !window.__squad.auto) { const c = offerOf(s)[i], info = c && cardInfo(s, c); if (info && info.full && info.drops && info.drops.length > 1) { showDrop(i, info); return; } }
  if (!brFor(s)?.choose?.(i,drop,expected))return;
  pickDrop = null;   // 소리는 카드 이벤트가 낸다(무기·증원·탄종 power, 특수병 join·levelUp) — 딸깍과 겹치지 않게
  mode = 'play';
  pickArm = null;
  pickSel = -1;
  show(null);
  handleEvents(s.ev);
  // 멈춰 있던 시간만큼 한꺼번에 따라잡지 않게
  acc = 0;
  last = performance.now();
  prevZ = s.squad.z;
  saveRunNow();
}
{
  const list = $('pickList');
  list.addEventListener('pointerdown', (e) => {
    const b = e.target.closest && e.target.closest('.pick-card');
    if (!b || mode !== 'pick' || e.button > 0 || modalOpen()) return;   // 오른쪽·가운데 단추로는 고르지 않는다(되돌릴 수 없는 선택)
    if (performance.now() - pickAt < PICK_GRACE) { pickArm = null; return; }
    pickArm = { id: e.pointerId, i: Number(b.dataset.i), offer:brFor(s)?.offerToken(), y:e.clientY, top:$('pickScroll').scrollTop };
    b.classList.add('press');
  });
  const release = (e, ok) => {
    const arm = pickArm;
    if (!arm || arm.id !== e.pointerId) return;
    pickArm = null;
    for (const c of list.querySelectorAll('.press')) c.classList.remove('press');
    if (!ok || mode !== 'pick' || arm.offer!==brFor(s)?.offerToken()) return;
    if (Math.abs(e.clientY-arm.y)>10 || $('pickScroll').scrollTop!==arm.top) return;
    // 터치는 누른 카드에 붙잡혀(암묵적 캡처) 뗀 자리의 카드를 따로 찾는다 — 다른 카드로 미끄러져 뗐으면 고르지 않는다
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const b = el && el.closest && el.closest('.pick-card');
    if (b && Number(b.dataset.i) === arm.i) pickActivate(b);
  };
  window.addEventListener('pointerup', (e) => release(e, true));
  window.addEventListener('pointercancel', (e) => release(e, false));
}

function begin(L, {fromVN=false,stageNotice=''}={}) {
  if(continueSceneRoute())return;
  const record=run,screen=s;
  if(record?.mode==='raid')record.lineage=app.lineage;
  const uncover=cover.hold({label:'출격 준비 중…',after:COVER_AFTER,cap:BATTLE_WAIT*2});
  let owned=false;
  const launch=async()=>{
    if(record!==run||screen!==s||!record||!screen)return;
    if(record.mode!=='raid'){
      await discardUnusable();
      if(record!==run||screen!==s)return;
      if(app.active()){
        goTitle();
        toast('저장된 판이 있어요\n먼저 이어 하거나 결과 저장 필요',3000);
        return;
      }
    }
    if(record.sup){
      const latest=supplyNow();
      if(['men','legend','revive','relic','relicFree','cost'].some(k=>latest[k]!==record.sup[k])){
        goTitle();
        toast('보급품 구매 실패\n출격 정비에서 다시 선택',3200);
        return;
      }
    }
    await beginOwned(L, {fromVN,stageNotice});
  };
  withRunSettlement(()=>{owned=true;launch().finally(uncover);});
  if(!owned)uncover();
}
/* 출격 승인(A01): 보급품 값 · 마을 하루 · 첫 체크포인트를 run.launch 한 번으로 확정한 뒤에만 판을 움직인다.
   방어전 · 복구전은 이어하기가 없는 기존 정책 그대로(종료 사실만 defense.terminal로) */
let launching=false;
async function beginOwned(L, {fromVN,stageNotice}) {
  if(launching)return;
  const raid=isRaid(), record=run, screen=s, from=mode;
  // 첫 장면의 지역 그림을 기다린 뒤에 출격을 확정한다. 그사이 화면을 떠났으면 출격하지 않는다(하루·보급품을 쓰기 전).
  launching=true;
  try{await cover.during(renderer.prepareEntryArt(screen),{label:'출격 준비 중…',after:COVER_AFTER,cap:BATTLE_WAIT});}
  finally{launching=false;}
  if(record!==run||screen!==s||mode!==from)return;
  if(!raid){
    const rec=runRecord();
    if(!rec){rejectLaunch();return;}
    const first=L===1&&!isEndless()&&firstSortie(data);
    const sup=run.mode==='endless'&&run.sup&&!run.supPaid?{cost:run.sup.cost|0,relicFree:!!run.sup.relicFree}:null;
    const kind=rec.state?.battle?.config?.mode?.kind;
    launching=true;
    let r;
    try{
      r=await act({type:'run.launch',runId:run.id,source:runSource(),mode:isEndless()?'endless':['learning','patrol'].includes(kind)?kind:'campaign',
        active:{kind:'battle',runId:run.id,source:runSource(),payload:rec,rng:rngOf(rec.state)},
        ...(sup?{supply:sup}:{}),day:{expectedDay:data.town.day|0},firstSortie:first,...(first&&hasTags()?{seenSim:SIM}:{})});
    }finally{launching=false;}
    if(record!==run)return;
    if(!r.ok){rejectLaunch(r);return;}
    ownedRunId=run.id;
    if(sup){run.supPaid=true;toast([sup.cost?`보급품 −${sup.cost.toLocaleString()}코인`:'',sup.relicFree?`시작 유물 무료(남은 ${relicTix()}번)`:''].filter(Boolean).join(' · '),1800);}
  }else ownedRunId=run.id;
  acc = 0;
  mode = 'play';
  warmResult();
  resultShown = false;
  anyInput = false;
  skillPressed = false;
  tutorial = L === 1 && !data.tips.moved;
  $('tut').hidden = !tutorial;
  if (tutorial && FINE) $('tutText').textContent = '마우스를 누른 채 옆으로 끌어 이동';
  $('cardGo').classList.add('off');
  slowUntil = 0;
  tipQueue.length = 0;
  tipUntil = 0;
  guideHold = false; $('guide').hidden = true;
  lastSaveT = 0;
  $('tip').hidden = true;
  setSkillFace();
  show(null);
  showStageStartNotice(stageNotice);
  // Presentation only: the committed first battle frame is revealed in place.
  // No timer delays launch or consumes input; all other exits cancel the veil.
  if (fromVN && !blurred && !document.hidden && !data.set.low && !autoLow &&
      !reduceDeviceMotion()) {
    vnBattleReveal = $('vnBattleVeil').animate?.([{opacity:.94},{opacity:0}],
      {duration:280,easing:'ease-out'});
  }
  // 카드가 떠 있을 때부터 누르고 있던 손가락은 그대로 이어서 쓴다
  drag.discard();   // pre-battle motion must not jump the squad on the first tick
  if (drag.held) markInput();
  requestWake();
  armHistory();
  // 카드가 떠 있는 동안 다른 앱으로 갔으면 멈춘 채로 시작
  if (blurred || document.hidden) pause();
}

function rejectLaunch(r){
  console.warn('run.launch rejected',r?.code,r?.owner??'',r?.why??'');
  goTitle();
  if(r?.storage)return;   // act가 이미 저장 문제를 알렸다
  toast(r?.code==='STALE_DAY'||r?.code==='INSUFFICIENT'?'다른 탭에서 진행이 바뀌었어요. 다시 골라 주세요.':'출격 준비를 저장하지 못했어요. 기기 저장을 확인한 뒤 다시 시도하세요.',3200);
}

function pause() {
  if (mode !== 'play' && mode !== 'pick') return;   // 3택 1에서 멈추면 계속하기 뒤 같은 카드가 다시 뜬다(offerOf)
  // 승리·패배가 정해진 뒤에는 멈추지 않고 결과로 간다(승리를 잃지 않게)
  if (s && (s.phase === 'won' || s.phase === 'lost')) return;
  mode = 'pause';
  $('pRestart').textContent = isEndless() ? '여기서 끝내고 새로 시작' : isRaid() ? '준비 화면부터 다시' : '처음부터 다시';
  $('pSaveQuit').textContent = isRaid() ? '그만두고 마을로' : '저장하고 나가기';
  drag.clear();
  keys.left = keys.right = false;
  releaseWake();
  saveRunNow();
  renderPauseUnits();
  renderPauseRestart();
  show('scrPause');
  pSpMore();
}
/* 일시정지와 이어하기 모두 목록 맨 위에서 공통 스크롤 표시를 갱신한다. */
function pSpMore() {
  const list = $('pSp');
  list.parentElement.hidden = list.hidden;
  list.scrollTop = 0;
  trainingView.track(list);
}
/* 일시정지의 '처음부터 다시': 첫 게이트를 지났으면 진 판으로 센다고 알리고, 3번째면 지원 받고 다시도 고를 수 있게 */
function renderPauseRestart() {
  if (isRaid()) { $('pHelp').hidden = true; $('pRestartNote').hidden = false; $('pRestartNote').textContent = '대장을 바꾸고 분대 · 시설을 강화한 뒤 다시 막아요'; return; }   // 방어전 다시 하기는 무료
  if (isEndless()) {
    $('pHelp').hidden = true;
    const note = $('pRestartNote');
    note.hidden = false;
    note.textContent = `지금까지 모은 코인(보스 ${s.endless.bosses}마리)은 받아요`;
    return;
  }
  const counts = !!(s && lv && restartCounts(s));
  const f = lv ? (prog(data, runCycle).fails[lv.L] | 0) + (counts ? 1 : 0) : 0;
  const help = counts && !support && f >= 3;
  const note = $('pRestartNote');
  note.hidden = !counts;
  note.textContent = help || support ? '첫 게이트를 지나서 진 판으로 세요' : `첫 게이트를 지나서 진 판으로 세요 · 지원까지 ${Math.max(1, 3 - f)}번`;
  $('pHelp').hidden = !help;
  if (help) {
    const n = supportSize(lv, ownLoadout());
    $('pHelp').textContent = `지원 +${n}명 받고 처음부터 (별 1개까지)`;
    $('pHelp').dataset.n = n;
  }
}
/* 일시정지의 '지금 내 부대'(무한모드·캠페인 공통): 위는 최종 수치를 정렬한 표, 아래는 인벤토리처럼 칸(아이콘 + 짧은 이름 + 레벨) —
   칸을 누르면 아래 설명 칸에 자세한 효과·현황. 칸 목록은 addRow로 모은다(종류 순서: 총 · 특수병 · 탄 효과 · 강화 · 시너지 · 유물 · 변이 · 그 밖) */
let invSel = 0;
function pauseStats() {
  const q = s.squad, G = gunOf(s), Bd = bldOf(s), fx = fxOf(s) || {};
  const rows = [];
  // BR does not use the retired gunCurve/DPS formulas. Show the actual weapon
  // role and base/level profile; don't label a legacy estimate as effective DPS.
  rows.push(['병력', `${fmtN(q.n)}명`]);
  if (G) {
    rows.push(['총', `${GUNS[G.id].name} Lv${LV(G.lv)} · ★${q.tier + 1}`]);
  } else rows.push(['무기', tierName(q.tier)]);
  const med = (q.sp.find((m) => m.k === 'medic') || {}).lv || 0;
  if (Bd && med) rows.push(['좀비·보스에게 잃는 병사', `−${pct(1 - 1 / (1 + BUILD.med * med))}%`]);
  if (Bd && fx.frost && fx2Val('frost', fx.frost).loss < 1) rows.push(['느려진 좀비에게 잃는 병사', `−${pct(1 - fx2Val('frost', fx.frost).loss)}%`]);
  for (const m of q.sp) { const P = BUILD.sp[m.k]; if (Bd && P) rows.push([`${UNITS[m.k].name} 위력`, `×${(P.dmg * (1 + P.lv * (Math.min(m.lv || 1, BUILD.evo) - 1)) * awk(m.lv || 1)).toFixed(1)}`]); }
  if (Bd) rows.push(['다시 뽑기', `${Bd.rr}번`]);
  return rows;
}
/* 등급(ENDGAME.md 23.6): 대상 id에 붙은 가장 높은 강화 — 1 일반 · 2 희귀 · 3 전설(개편 판만, 그 밖은 1) */
const gradeOf = (id) => (enhN(s, id, 'l') ? 3 : enhN(s, id, 'r') ? 2 : 1);
const partName = (x) => (AMMO[x] ? fxName(x) : UNITS[x] ? UNITS[x].name : HEROES[x] ? HEROES[x].name : x);
/* 대상 id의 강화·진화 설명 줄(따로 나오던 '희귀 강화'·'전설 강화'·'진화' 칸을 대상 칸의 설명으로 합친다 — 23.7 ①) */
function enhLines(id) {
  const out = [];
  if (!ENH[id]) return out;
  for (const [kind, key, nm] of [['legend', 'l', '전설'], ['rare', 'r', '희귀']]) if (enhN(s, id, key)) out.push(`${nm} 강화: ${enhLine1(id, kind)}`);
  return out;
}
/* 개편 판 일시정지: 수치 표 → 적 변이 칩 줄 → 칸 셋(① 탄종 · ② 시너지 · ③ 유물) → 누른 칸의 설명(23.7) */
function renderPausePanes(box) {
  const q = s.squad, Bd = bldOf(s), fx = fxOf(s) || {}, rl = relicsOf(s) || [];
  const st = document.createElement('div');
  st.className = 'st-grid';
  for (const [k, v] of pauseStats()) { const a = document.createElement('span'); a.textContent = k; const b = document.createElement('b'); b.textContent = v; st.append(a, b); }
  box.appendChild(st);
  { const dm = runDmgBox(s); if (dm) box.appendChild(dm); }   // 39.3: 이 판의 피해·잃은 병력
  const det = document.createElement('div');
  det.className = 'inv-detail';
  const all = [];
  const show = (it, pop = true) => {   // 38절: 누르면 그 자리에서 팝업(아래 설명 칸 대신)
    for (const el of all) el.classList.toggle('on', el._it === it);
    if (pop) popInfo(it.name, it.lines);
  };
  const cell = (grid, it) => {
    const c = document.createElement('button');
    c.type = 'button';
    c.className = 'inv-cell' + (it.cls ? ' ' + it.cls : '');
    c._it = it;
    if (it.syn) { const m = document.createElement('span'); m.className = 'syn-mark'; m.appendChild(iconEl('link', 1)); c.appendChild(m); }
    c.appendChild(iconEl(it.icon, 2));
    const nm = document.createElement('span');
    nm.textContent = it.short;
    c.appendChild(nm);
    if (it.badge) { const bd = document.createElement('i'); bd.textContent = it.badge; c.appendChild(bd); }
    if (it.sub) { const sm = document.createElement('small'); sm.textContent = it.sub; c.appendChild(sm); }
    if (it.need) { const em = document.createElement('em'); em.textContent = it.need; c.appendChild(em); }
    c.setAttribute('aria-label', `${it.name}: ${it.lines.join(' ')}`);
    c.addEventListener('click', () => { sfx.click(); invSel = all.indexOf(c); show(it); });
    all.push(c);
    grid.appendChild(c);
  };
  // 적 변이: 칸 셋 밖, 해골 칩 줄(적 쪽 정보)
  const muts = s.endless && s.endless.mut ? MUT_IDS.filter((id) => mutRaw(s, id)) : [];
  if (muts.length) {
    const row = document.createElement('div');
    row.className = 'mut-row';
    for (const id of muts) {
      const l = mutLv(s, id), raw = mutRaw(s, id);   // 55절: 방역이면 받는 단계(l)가 쌓인 단계(raw)보다 하나 낮다
      const b = document.createElement('button');
      b.type = 'button';
      if (!l) b.classList.add('off');
      b.append(iconEl('skull', 1), `${MUTATIONS[id].name}${raw > 1 ? ' Ⅱ' : ''}${l < raw ? ' · 방역' : ''}`);
      const it = { name: `적 변이 ${MUTATIONS[id].name}${raw > 1 ? ' Ⅱ' : ''}`, lines: [l ? MUTATIONS[id].text(l) : '', l < raw ? (l ? '의무병이 한 단계 낮춰요' : wardText(id)) : ''].filter(Boolean) };
      b.addEventListener('click', () => { sfx.click(); show(it); });
      row.appendChild(b);
    }
    box.appendChild(row);
  }
  const pane = (title) => {
    const h = document.createElement('div');
    h.className = 'inv-head';
    h.textContent = title;
    const g = document.createElement('div');
    g.className = 'inv-grid';
    box.append(h, g);
    return g;
  };
  // ① 탄종: 총 · 탄 · 특수병(쓰러진 특수병은 흐리게). 테두리 = 그 대상의 가장 높은 강화 등급
  const g1 = pane('① 탄종 — 총 · 탄 · 특수병');
  const items = [];
  if (Bd.gt && GUNS[Bd.gt]) {
    const lv = (Bd.gl && Bd.gl[Bd.gt]) || 1;
    const lines = [gunText(Bd.gt, lv), ...enhLines(Bd.gt)];
    items.push({ icon: 'gun', short: GUNS[Bd.gt].name, badge: `Lv${LV(lv)}`, name: `${GUNS[Bd.gt].name} Lv${LV(lv)} · ${tierName(q.tier)}`, lines, cls: 'g' + gradeOf(Bd.gt) });
  }
  for (const a of AMMO_IDS2) {
    const lv = fx[a] | 0;
    if (!lv) continue;
    items.push({ icon: 'fx_' + a, short: fxName(a), badge: `Lv${LV(lv)}`, name: `${fxName(a)} Lv${LV(lv)}`, lines: [fxT(a, lv), ...enhLines(a), ...(fxCan(s, a) ? [`또 얻으면 Lv${LV(lv) + 1}`] : [])], cls: 'g' + gradeOf(a) });
  }
  for (const m of q.sp) {
    const U = UNITS[m.k];
    if (!U) continue;
    const lv = m.lv || 1;
    const lines = lv > 1 ? [spRole(m.k), `지금 ${spUp(m.k, lv)}`] : [spDesc(m.k)];
    if (SP_EVO[m.k] && lv >= BUILD.evo) lines.push(`진화 ‘${SP_EVO[m.k].name}’: ${evoText(m.k)}`);
    if (SP_EVO2[m.k] && lv >= 10) lines.push(`2차 진화 ‘${SP_EVO2[m.k].name}’: ${evo2Text(m.k)}`);
    if (lv > BUILD.evo) lines.push(`레벨 보너스 +${Math.round((awk(lv) - 1) * 100)}%`);
    lines.push(...enhLines(m.k));
    if (U.pair && s.hero && HEROES[s.hero.id] && HEROES[s.hero.id].match === m.k) lines.push(`짝 효과: ${U.pair(lv)}`);
    if (lv < spLvMax(s)) lines.push(`또 구하면 Lv${LV(lv) + 1}`);
    items.push({ icon: m.k, short: U.name, badge: `Lv${LV(lv)}`, name: `${U.name} Lv${LV(lv)}`, lines, cls: 'g' + gradeOf(m.k) });
  }
  for (const d of Bd.down || []) if (UNITS[d.k]) items.push({ icon: d.k, short: UNITS[d.k].name, badge: '쓰러짐', name: `${UNITS[d.k].name} 쓰러짐`, lines: [`보스를 잡으면 Lv${Math.max(1, Math.floor(d.lv * (rl.includes('pledge') ? 1 : BUILD.spBack)))}로 돌아와요`], cls: 'g1 dim' });
  for (const it of items) cell(g1, it);
  // ② 시너지: 켜진 짝은 밝게, 하나 모자란 짝은 흐리게 + '저격수 필요'(재료가 하나도 없는 짝은 안 보인다)
  const syn = [];
  for (const id of comboList(s)) {
    const C = COMBOS[id], actual=id==='cureMedic'?'executeMedic':id;
    if (!C || !productCombos[actual]?.active) continue;
    const { have, miss } = comboParts(s, id);
    if (!have.length) continue;
    const on = !miss.length;
    if (!on && miss.length > 1) continue;
    syn.push({ icon: C.need.find((x) => AMMO[x]) ? 'fx_' + C.need.find((x) => AMMO[x]) : C.need[0], short: C.name, syn: true, name: `시너지 ${C.name}${on ? '' : ' (꺼짐)'}`,
      lines: [comboLine(id), `재료: ${C.need.map(partName).join(' + ')}`, ...(on ? [] : [`${josa(partName(miss[0]), '이', '가')} 있으면 켜져요`])], need: on ? '' : `${partName(miss[0])} 필요`, cls: on ? '' : 'dim' });
  }
  const g2 = pane('② 시너지');
  if (syn.length) for (const it of syn) cell(g2, it);
  else { const e = document.createElement('span'); e.className = 'inv-none'; e.textContent = '짝이 될 재료가 아직 없어요'; g2.appendChild(e); }
  // ③ 유물: 칸 수 고정(relicMax), 빈칸 점선, 칸 아래 효과 한 줄
  const g3 = pane(`③ 유물 (${rl.length}/${relicMax(s)})`);
  for (let i = 0; i < relicMax(s); i++) {
    const id = rl[i];
    const Rl = id && RELICS[id];
    if (!Rl) { const c = document.createElement('span'); c.className = 'inv-cell empty'; c.setAttribute('aria-label', '빈 유물 칸'); g3.appendChild(c); continue; }
    cell(g3, { icon: 'relic_' + id, short: Rl.name, sub: relicGood(id), name: `유물 ${Rl.name}${Rl.tribe ? ` · ${TRIBE[Rl.tribe] || ''}` : ''}`, lines: [relicGood(id)], cls: 'relicc', badge: Rl.tribe ? TRIBE[Rl.tribe] : '' });
  }
  // ④ 맞물림(66.9): 가진 것이 닿는 규칙(고른 뒤 '이제 맞물려요'와 같은 글) · 이 판에 일어난 맞물림 수(결과 화면 '맞물림' 줄과 같은 수)
  const g4 = pane('④ 맞물림');
  const owns = (id) => (fx[id] | 0) > 0 || q.sp.some((m) => m.k === id) || Bd.gt === id;
  const ruleIcon = (id) => (AMMO[id] ? 'fx_' + id : UNITS[id] ? id : 'gun');
  const mesh = s.stats.mesh || {};
  let n4 = 0;
  for (const id of Object.keys(RULE_OF)) if (owns(id)) { n4++; const nm = GUNS[id] ? GUNS[id].name : partName(id); cell(g4, { icon: ruleIcon(id), short: nm, syn: true, name: `맞물림 — ${nm}`, lines: [RULE_OF[id]] }); }
  for (const k of MESH_IDS) if (mesh[k]) { n4++; cell(g4, { icon: 'link', short: MESH_NAME[k], badge: `${mesh[k]}`, name: `이 판 — ${MESH_NAME[k]} ${mesh[k]}번`, lines: [MESH_FIRST[k]] }); }
  if (!n4) { const e = document.createElement('span'); e.className = 'inv-none'; e.textContent = '아직 없어요 — 톱날은 좀비도 베고, 폭발은 드럼통을 터뜨려요'; g4.appendChild(e); }
  void det;   // 38절: 설명은 팝업으로(아래 칸 없음)
  if (all.length) show(all[Math.min(invSel, all.length - 1)]._it, false);
  const hint = document.createElement('p'); hint.className = 'muted inv-hint'; hint.textContent = '칸을 누르면 설명이 떠요'; box.appendChild(hint);
}
const TRIBE = RELIC_TRIBE;
/* 설명 팝업(38절): 일시정지 칸을 누르면 가운데에 이름과 설명 — 아무 데나 누르거나 닫기·뒤로 가기로 닫는다 */
function popInfo(name, lines) {
  $('infoHead').textContent = name;
  fillLines($('infoBody'), packLines(...lines.flatMap((t) => String(t).split(' — '))), 'p');
  $('infoPop').hidden = false;
  setTimeout(() => $('infoOk').focus({ preventScroll: true }), 30);
}
function closeInfo() { $('infoPop').hidden = true; }
function pauseSkill(box) {
  const h=s.hero, hero=h && HEROES[h.id];
  if(!hero)return;
  const button=document.createElement('button');
  button.type='button';
  button.id='pauseSkill';
  const title=document.createElement('b'), detail=document.createElement('span');
  title.textContent=`${hero.name} Lv${h.lv}`;
  detail.textContent=hero.skill.name;
  const modeLabel=document.createElement('strong');
  button.setAttribute('aria-label',`대장 ${hero.name} · ${hero.skill.name} 설명`);
  modeLabel.textContent=data.set.autoSkill?'자동':'수동';
  button.append(formationFaceEl(h.id,1),title,detail,modeLabel);
  button.addEventListener('click',()=>{
    const auto=data.set.autoSkill;
    const timing='필요한 순간에 사용';
    const input=FINE?'오른쪽 대장 버튼, Space 키 또는 마우스 우클릭':'오른쪽 대장 버튼';
    const notes=trainingCombatNotes(h.id,h.lv,supLv(data,h.id),isRaid() ? 'defense' : 'attack');
    popInfo(hero.skill.name,[
      ...(notes?.skill || hero.skill.name).split(' · '),
      ...(auto ? ['자동 · '+timing, '직접 사용 · '+input] : ['수동 · '+input+'으로 사용']),
    ]);
  });
  box.appendChild(button);
}
function renderPauseUnits() {
  const box = $('pSp');
  box.textContent = '';
  if (!s) { box.hidden = true; return; }
  pauseSkill(box);
  if (bldOf(s)) { renderPausePanes(box); box.hidden = false; return; }
  const items = [];
  const addRow = (icon, name, text, badge = '') => { items.push({ icon, name, text, badge }); };
  const sp = (s && s.squad.sp) || [];
  const fx = fxOf(s);
  const rl = relicsOf(s);
  const Bd = bldOf(s);
  for (const m of sp) {
    const U = UNITS[m.k];
    if (!U) continue;
    const lv = m.lv || 1;
    let text = lv > 1 ? `${spRole(m.k)}. 지금 ${spUp(m.k, lv)}` : spDesc(m.k);
    // 짝 영웅과 함께면 그 짝 효과(화염병 + 뭉치: 돌격 나팔 동안 불 지대 폭 — 화염병 줄을 연 무한모드 판에만 화염병이 있다)
    if (U.pair && s.hero && HEROES[s.hero.id] && HEROES[s.hero.id].match === m.k) text += ` · 짝 효과: ${U.pair(lv)}`;
    if (lv < spLvMax(s)) text += ` · 또 구하면 Lv${LV(lv) + 1}`;
    addRow(m.k, lv > 1 ? `${U.name} Lv${LV(lv)}` : U.name, text, `Lv${LV(lv)}`);
  }
  // 무한모드 2단계: 가진 탄 효과(지금 값)와 켜진 시너지 — 같은 목록에(특수병과 함께 '지금 내 부대'를 한눈에). 3단계: 유물(좋은 점 · 대신 쪽)
  if (Bd && Bd.gt && GUNS[Bd.gt]) {   // 총(21절): 지금 총과 Lv(48절: 총 바꾸기 없음 — 판 끝까지 출격 때 고른 총)
    const lv = (Bd.gl && Bd.gl[Bd.gt]) || 1;
    items.unshift({ icon: 'gun', name: `${GUNS[Bd.gt].name} Lv${LV(lv)} · ${tierName(s.squad.tier)}`, text: `${gunText(Bd.gt, lv)}`, badge: tierName(s.squad.tier), short: GUNS[Bd.gt].name });
  }
  if (fx) for (const a of AMMO_IDS2) {
    const lv = fx[a] | 0;
    if (!lv) continue;
    addRow('fx_' + a, `${fxName(a)} 효과 Lv${LV(lv)}`, `${fxT(a, lv)}${s.ammo === a && !bldOf(s) ? ' · 출격 탄종(약점 그대로)' : ''} · 또 얻으면 Lv${LV(lv) + 1}`, `Lv${LV(lv)}`);
  }
  // 빌드 개편: 무기 개조·영웅·생존 카드·전문화
  if (Bd) {
    for (const id of Object.keys(ENH)) for (const [kind, key] of [['rare', 'r'], ['legend', 'l']]) {   // 카드 강화(희귀·전설)
      if (enhN(s, id, key)) addRow(UNITS[id] ? id : GUNS[id] ? 'gun' : 'fx_' + id, `${kind === 'rare' ? '희귀' : '전설'} 강화 ‘${ENH[id][kind].name}’`, enhLine1(id, kind), kind === 'rare' ? '희귀' : '전설');
    }
    if (Bd.gun) addRow('gun', `무기 개조 Lv${Bd.gun}`, `총알 화력 +${pct(BUILD.gun * Bd.gun)}%`);
    for (const m of sp) if (SP_EVO[m.k] && (m.lv || 1) >= BUILD.evo) addRow(m.k, `${UNITS[m.k].name} ‘${SP_EVO[m.k].name}’${(m.lv || 1) >= 10 ? ` · ‘${SP_EVO2[m.k].name}’` : ''}${(m.lv || 1) > BUILD.evo ? ` · 각성 +${Math.round((awk(m.lv || 1) - 1) * 100)}%` : ''}`, evoText(m.k) + ((m.lv || 1) >= 10 ? ' · ' + evo2Text(m.k) : ''), '진화');   // Lv5 고유 능력·Lv10 2차 진화·각성
    for (const d of Bd.down) addRow(d.k, `${UNITS[d.k].name} 쓰러짐`, `보스를 잡으면 Lv${LV(Math.max(1, Math.floor(d.lv * (rl && rl.includes('pledge') ? 1 : BUILD.spBack))))}로 돌아와요`, '쓰러짐');
  }
  // 최종 강화(57.7 — 산 판에만): 화력 · 방호
  if (s.endless && s.endless.fin) { const f = s.endless.fin; addRow('star', `최종 강화${f.fire ? ` · 화력 +${f.fire}` : ''}${f.def ? ` · 방호 +${f.def}` : ''}`, [f.fire ? FINALS.fire.text(f.fire) : '', f.def ? FINALS.start.text(f.def) : ''].filter(Boolean).join(' · '), '최종'); }
  // 적 변이(개편 판 — 대왕을 잡을 때마다 하나씩 쌓인다)
  if (s.endless && s.endless.mut) for (const id of MUT_IDS) {   // 55절: 방역이면 한 단계 낮게 — 안 받는 변이도 '방역'으로 보인다
    const l = mutLv(s, id), raw = mutRaw(s, id);
    if (raw) addRow('skull', `변이 ${MUTATIONS[id].name}${raw > 1 ? ' Ⅱ' : ''}${l < raw ? ' · 방역' : ''}`, l ? MUTATIONS[id].text(l) + (l < raw ? ' · 방역으로 한 단계 낮게' : '') : wardText(id), '변이');
  }
  if (fx) for (const id of combosOn(s)) addRow('star', `시너지 ${COMBOS[id].name}`, comboLine(id), '시너지');
  if (rl) for (const id of rl) {
    const Rl = RELICS[id];
    if (!Rl) continue;
    const used = (s.endless.spent || []).includes(id);
    addRow('relic_' + id, `유물 ${Rl.name}${used ? '(썼어요)' : ''}`, `${relicGood(id)}${relicBad(id) ? ` · 대신 ${relicBad(id)}` : ''}`, '유물');
  }
  // 그리기: 수치 표 → 칸(인벤토리) → 누른 칸의 설명
  const st = document.createElement('div');
  st.className = 'st-grid';
  for (const [k, v] of pauseStats()) { const a = document.createElement('span'); a.textContent = k; const b = document.createElement('b'); b.textContent = v; st.append(a, b); }
  box.appendChild(st);
  { const dm = runDmgBox(s); if (dm) box.appendChild(dm); }   // 39.3: 이 판의 피해·잃은 병력
  if (items.length) {
    const grid = document.createElement('div');
    grid.className = 'inv-grid';
    const det = document.createElement('div');
    det.className = 'inv-detail';
    invSel = Math.min(invSel, items.length - 1);
    const pick = (i, pop = true) => {   // 38절: 누르면 팝업
      invSel = i;
      for (const [j, el] of [...grid.children].entries()) el.classList.toggle('on', j === i);
      if (pop) popInfo(items[i].name, [items[i].text]);
    };
    items.forEach((it, i) => {
      const c = document.createElement('button');
      c.type = 'button';
      c.className = 'inv-cell';
      c.appendChild(iconEl(it.icon, 2));
      const nm = document.createElement('span');
      nm.textContent = it.short || it.name.replace(/^(유물|시너지|변이) /, '').replace(/ Lv\d+.*$/, '').replace(/^(희귀|전설) 강화 /, '');
      c.appendChild(nm);
      if (it.badge) { const bd = document.createElement('i'); bd.textContent = it.badge; c.appendChild(bd); }
      c.setAttribute('aria-label', `${it.name}: ${it.text}`);
      c.addEventListener('click', () => { sfx.click(); pick(i); });
      grid.appendChild(c);
    });
    void det;
    const hint = document.createElement('p'); hint.className = 'muted inv-hint'; hint.textContent = '칸을 누르면 설명이 떠요';
    box.append(grid, hint);
    pick(invSel, false);
  }
  box.hidden = false;
}
/* 이어하기로 연 일시정지의 알림. 계속하기를 누르면 더는 맞지 않는 말이라 내린다(바로 뜨는 3택 1·유물 머리글을 3초 동안 가렸다) */
const READY_TOAST = '준비되면 계속하기를 누르세요';
/* 결과 화면에 설 대장의 모션을 전투 중에 미리 받는다(판마다 한 번, 데이터 절약 모드 제외). 무한모드는 늘 쓰러져서 끝나므로 패배만.
   시작 직후의 전투 그림 불러오기와 겹치지 않게 조금 뒤에 시작한다 */
const RESULT_WARM_AFTER = 5000;
let resultWarmFor = '';
function warmResult() {
  const record = run, hero = s?.hero?.id;
  if (!record || !hero || resultWarmFor === record.id || navigator.connection?.saveData) return;
  resultWarmFor = record.id;
  setTimeout(() => { if (run === record) void warmBusts(hero, isEndless() ? ['sad'] : ['happy', 'sad'], stillHero, () => run === record); }, RESULT_WARM_AFTER);
}
function resume() {
  if (mode !== 'pause' || attract || !s) return;
  if (!isRaid() && !ownsRun(run?.id)) { goTitle(); return; }
  if ($('toast').textContent === READY_TOAST) $('toast').hidden = true;
  mode = 'play';
  warmResult();
  last = performance.now();
  requestWake();
  armHistory();
  // 카드가 떠 있던 판(3택 1에서 멈춤·이어하기)은 곧바로 그 카드로(조작 화면이 한 프레임 비치지 않게)
  if (offerOf(s)) { openPick(); return; }
  show(null);
}

/* ---------- 이어하기 ---------- */
/* 판의 체크포인트 기록(active.payload). 화면 · 판 규칙 그대로 — 저장은 앱 서비스의 checkpoint(같은 판 번호의 battle 슬롯만 바꾼다) */
function runRecord(terminal=false) {
  if (!s || !run || attract || run.mode === 'raid' || !['run','arena','offer',...(terminal?['won','lost']:[])].includes(s.phase)) return null;
  if (run.mode === 'endless')
    return { v:3,sim:SIM,mode:'endless',id:run.id,at:Date.now(),L:s.L,seed:run.seed,start:run.start,fire:run.fire,support:0,hero:run.hero,state:brFor(s).checkpoint() };
  const br=brFor(s);
  if(!br) return null;
  return { v:2, sim:SIM, id:run.id, at:Date.now(), L:run.L, cycle:run.cycle||1, attempt:lv.attempt, bare:!!lv.bare,
    ...campaignOpts(run),support:run.support,par,worst:run.worst||null,arenaN:run.arenaN|0,state:br.checkpoint(),
    ...(run.bossEntry?{bossEntry:run.bossEntry,bossRetries:run.bossRetries??0}:{}) };
}
let checkpointWarned=false;
function saveRunNow(terminal=false) {
  if (!s || !run || run.mode === 'raid' || !ownsRun(run.id)) return false;
  const rec=runRecord(terminal);
  if(!rec)return false;
  lastSaveT=s.t;
  const p=app.checkpoint({kind:'battle',runId:run.id,source:runSource(),payload:rec,rng:rngOf(rec.state)});
  p.then((r)=>{
    if(r.ok){checkpointWarned=false;return;}
    if(r.code==='read-only'||r.code==='active-mismatch'){ if(ownedRunId===rec.id&&['play','pause','pick'].includes(mode)){ownedRunId=null;toast('다른 탭에서 진행을 이어받았어요. 이 판은 더 저장되지 않아요.',3200);} return; }
    if(!checkpointWarned){checkpointWarned=true;toast(storageText(r.code),3000);}
  });
  return p;
}
function resumeRun() {
  if(modalOpen())return;
  withRunSettlement(resumeOwned);
}
async function resumeOwned({bossRetry=false}={}) {
  if(modalOpen())return;
  if(app.active()?.kind==='pending-settlement'){showPendingSettlement();return;}
  const r = pendingRun();
  if (!r) { if(await discardUnusable())toast('업데이트로 이번 판은 처음부터', 3000); renderTitle(); return; }
  const endless = r.mode === 'endless';
  let level=null,st;
  try {
    if(!endless)level=campaignLevel(r.L,r.cycle||1);
    if(endless&&['run','arena','offer','won','lost'].includes(r.state?.battle?.clock?.phase))st=endlessScreen({runId:r.id,checkpoint:r.state});
    else if(r.state?.battle?.config?.runId===r.id && r.state.battle.config.mode?.level===r.L &&
        r.state.battle.config.mode.cycle===(r.cycle||1) && ['run','arena','won','lost'].includes(r.state.battle.clock?.phase))
      st=campaignScreen(level,campaignOpts(r),{id:r.id,cycle:r.cycle,checkpoint:r.state});
  } catch(error){ console.warn('Run restore rejected',error); }
  if (!st || (endless ? !st.endless : level.attempt !== r.attempt || (r.bare != null && !!level.bare !== !!r.bare) || !!st.endless)) {
    await act({type:'run.discard',runId:r.id,source:runSource(r)});
    toast('업데이트로 이번 판은 처음부터', 3000);
    renderTitle();
    return;
  }
  if(pendingRun()?.id!==r.id){renderTitle();return;}
  ownedRunId = r.id;
  attract = false;
  s = st; bossSeg = { seg: 0, mapId: '' };
  restInfo = null; restAck = 0;   // 93절: 이어 한 판은 정비 보고 없이 카드로(보고는 그 자리에서 한 번)
  if (endless) {
    run = { id: r.id, mode: 'endless', seed: r.seed, L: s.L, start: r.start, fire: r.fire, support: 0, hero: r.hero || null, worst: null, arenaN: 0 };
    lv = levelOfSeg();
    renderer.prepBiome(segInfo(s.endless.seg + 1).mapId);
  } else {
    lv = level;
    runCycle = r.cycle || 1;
    run = { id: r.id, L: r.L, cycle: runCycle, start: r.start, fire: r.fire, support: r.support | 0, hero: r.hero || null, pets:r.pets??[], ammo:r.ammo??'', gun:r.gun??'rifle', worst: r.worst && r.worst.k ? r.worst : null, arenaN: r.arenaN | 0, bossEntry:r.bossEntry??null,bossRetries:Number.isSafeInteger(r.bossRetries)&&r.bossRetries>=0?r.bossRetries:0 };
  }
  support = run.support;
  par = endless ? 0 : r.par || lv.par;
  prevZ = s.squad.z;
  acc = 0;
  renderer.reset();
  resultShown = false;
  anyInput = true;
  tutorial = false;
  lastSaveT = s.t;
  setHudLevel();
  { const cyc = (run && run.cycle) || runCycle; const band = bossBand(cyc, lv.L, liveBossTag(s)??campaignTag(lv.L,cyc).tag, s.boss?.def ?? null, !!s.endless || s.mode === 'raid', s.endless ? s.mapId : ''); $('bossName').textContent = band ? band.name : bossNameOf(lv.L, tagOf(lv.L).tag); }
  if (endless) renderer.prepBiome(s.mapId); else prepBiome(lv.L, s.cyc, s.mode);
  $('bossBar').hidden = !(s.boss && !s.boss.dead);   // 무한모드: 쓰러진 보스(다음 구간·3택 1을 기다리는 중)의 빈 막대는 띄우지 않는다
  $('bossBar').classList.toggle('rage', !!(s.boss && s.boss.enraged));
  patKey = '';
  setBossPats();
  hideEta();
  spKey = 0;
  hudCache = '';
  setSkillFace();
  // A terminal restore must not write stale permanent data before the settlement lock.
  if(['won','lost'].includes(s.phase)){mode='play';finish();return;}
  if(!bossRetry)act({ type: 'progress.resumed' });
  // 멈춘 채로 시작 — 준비되면 계속하기
  mode = 'pause';
  $('pRestart').textContent = isEndless() ? '여기서 끝내고 새로 시작' : isRaid() ? '준비 화면부터 다시' : '처음부터 다시';
  renderPauseUnits();
  renderPauseRestart();
  const preparing=cover.during(renderer.prepareEntryArt(s),{label:'전투를 불러오는 중…',cap:BATTLE_WAIT});
  show('scrPause');
  pSpMore();
  if(bossRetry){
    const resumed=s;
    await preparing;
    if(s===resumed&&mode==='pause'&&ownsRun(run.id)&&!blurred&&!document.hidden){resume();toast('보스전 재도전 · 진입 병력 복원',1800);}
    else if(s===resumed&&mode==='pause')toast(READY_TOAST);
  }else toast(READY_TOAST);
}

/* ---------- 안내 ---------- */
const tipQueue = [];
let tipUntil = 0;
function tip(key, text, first = false, head = '', icon = '', point = null) {
  if (data.tips[key] || tipQueue.some((t) => t.key === key)) return;
  const t = { key, text, first, head, icon, point };
  if (!first) { tipQueue.push(t); return; }
  let i = 0;
  while (i < tipQueue.length && tipQueue[i].first) i++;
  tipQueue.splice(i, 0, t);
}
/* 안내 멈춤: 안내가 뜨면 판을 멈추고(frame이 step을 돌리지 않는다) 눌러야 이어진다. 실시간으로 화면을 가리며 지나가던 안내를 읽을 수 있게 */
let guideHold = false, guideAt = 0, guidePoint = null, guideTap = null;
function showGuide(text, head = '안내', icon = '', point = null) {
  $('guideHead').textContent = head;
  if (icon) { const w = document.createElement('span'); w.className = 'guide-ic'; w.appendChild(iconEl(icon, 3)); $('guideHead').prepend(w); }   // 새 보스 패턴: 이름표 아이콘과 같은 그림(23.5)
  $('guideText').textContent = text.replace(/ — /g, '\n');   // 사실 한 줄 · 할 일 한 줄
  $('guide').hidden = false;
  guidePoint = point;
  guideTap = null;
  placeGuide();
  guideHold = true;
  guideAt = performance.now();
  keys.left = keys.right = false;
  drag.clear();
  setTimeout(() => { if (guideHold) $('guideOk').focus({ preventScroll: true }); }, 30);
}
/* 지금 보이는 HUD 줄들을 함께 싸는 네모. 하나도 안 보이면 null */
function hudBox(selector) {
  if (selector === SQUAD_COUNT) { const c = renderer.countHudAnchor; return c && c.alpha > 0.3 ? { left: c.left, right: c.right, top: c.top, bottom: c.y } : null; }
  const rects = [...document.querySelectorAll(selector)].filter((el) => el.getClientRects().length).map((el) => el.getBoundingClientRect());
  return rects.length ? { left: Math.min(...rects.map((r) => r.left)), right: Math.max(...rects.map((r) => r.right)), top: Math.min(...rects.map((r) => r.top)), bottom: Math.max(...rects.map((r) => r.bottom)) } : null;
}
/* 설명하는 것을 밝게 뚫어 보여 주고, 글은 그것을 가리지 않는 쪽에 둔다. 짚을 것이 없으면 예전처럼 가운데 */
function placeGuide() {
  const el = $('guide'), spot = $('guideSpot'), at = guidePoint?.at, W = innerWidth, H = innerHeight;
  // The first skill lesson explains TWO separate controls; reveal both without moving their hitboxes.
  const pad = at?.hud ? 6 : at?.foeId!==undefined ? 0 : 4;
  const raw = at?.hud ? hudBox(at.hud === '#skillBtn' ? '#skillBtn,#skillMode' : at.hud) : at?.foeId!==undefined ? renderer.foeGuideBox(at.foeId) : at ? renderer.screenBox(at) : null;
  const l = raw && Math.max(6, raw.left - pad), r = raw && Math.min(W - 6, raw.right + pad), t = raw && Math.max(6, raw.top - pad), b = raw && Math.min(H - 6, raw.bottom + pad);
  const box = raw && r - l > 8 && b - t > 8;
  spot.hidden = !box;
  if (box) Object.assign(spot.style, { left: l + 'px', top: t + 'px', width: r - l + 'px', height: b - t + 'px' });
  const skillLesson = box && at?.hud === '#skillBtn';
  el.dataset.skillLesson = skillLesson ? 'true' : 'false';
  if (skillLesson) el.style.setProperty('--skill-guide-room', t + 'px');
  else el.style.removeProperty('--skill-guide-room');
  el.dataset.place = skillLesson ? 'top' : box ? ((t + b) / 2 > H * 0.55 ? 'top' : 'bottom') : guidePoint?.open || 'center';
  el.classList.toggle('clear', !box && !!guidePoint?.open);
  $('skillBtn').classList.toggle('guide-shown', at?.hud === '#skillBtn');
}
addEventListener('resize', () => { if (guideHold) requestAnimationFrame(placeGuide); });
function closeGuide() {
  if (!guideHold || performance.now() - guideAt < 250) return false;   // 움직이던 손가락이 바로 닫지 않게
  $('guide').hidden = true;
  guideHold = false;
  guidePoint = null;
  guideTap = null;
  acc = 0;
  sfx.click();
  return true;
}
// A spotlight is still a modal. Only a deliberate tap on the two explained skill
// controls may also perform that control's normal action; no other guide can do so.
function skillGuideControl(e) {
  if (!guideHold || guidePoint?.at?.hud !== '#skillBtn' || e.target !== $('guide')) return null;
  for (const id of ['skillMode', 'skillBtn']) {
    const el = $(id);
    if (el.hidden || el.disabled || !el.getClientRects().length) continue;
    const r = el.getBoundingClientRect();
    if (e.clientX >= r.left && e.clientX < r.right && e.clientY >= r.top && e.clientY < r.bottom) return id;
  }
  return null;
}
$('guide').addEventListener('pointerdown', (e) => {
  e.preventDefault(); e.stopPropagation();
  const id = e.isPrimary && e.button === 0 && performance.now() - guideAt >= 250 && skillGuideControl(e);
  guideTap = id ? { id, pointerId:e.pointerId, x:e.clientX, y:e.clientY, done:false } : null;
});
$('guide').addEventListener('pointermove', (e) => {
  if (guideTap && e.pointerId === guideTap.pointerId && Math.hypot(e.clientX-guideTap.x,e.clientY-guideTap.y) > 12) guideTap = null;
});
$('guide').addEventListener('pointerup', (e) => {
  if (guideTap && e.pointerId === guideTap.pointerId && skillGuideControl(e) === guideTap.id &&
      Math.hypot(e.clientX-guideTap.x,e.clientY-guideTap.y) <= 12) guideTap.done = true;
  else guideTap = null;
});
$('guide').addEventListener('pointercancel', () => { guideTap = null; });
$('guide').addEventListener('click', (e) => {
  e.stopPropagation(); unlock();
  const id = e.detail > 0 && guideTap?.done && skillGuideControl(e) === guideTap.id ? guideTap.id : null;
  guideTap = null;
  if (!closeGuide()) return;
  if (id === 'skillMode') void toggleSkillMode();
  else if (id === 'skillBtn') pressSkill();
});
/* 안내는 플레이 중에만 넘기고, 실제로 보여 준 것만 '봤음'으로 저장한다 */
function updateTips(now) {
  const el = $('tip');
  el.hidden = true;
  if (mode !== 'play' || tutorial) { if (mode !== 'play' && guideHold) $('guide').hidden = true; return; }
  if (guideHold) { $('guide').hidden = false; return; }   // 일시정지에서 돌아오면 그대로 다시
  if (renderer.bossIntroActive || !tipQueue.length) return;
  const t = tipQueue.shift();
  markTip(t.key);
  for (const id of t.point?.also ?? []) markTip(GUIDE_TIP + id);
  showGuide(t.text, t.head || '안내', t.icon || '', t.point);
  if (s) { const r = guideCount(); guideRun.set(s, { ...r, t: s.t, n: r.n + 1, calm: r.calm + (t.point?.calm ? 1 : 0) }); }
  void now;
}
/* 무엇을 언제 설명할지는 battle/guides.js가 정한다(보면 아는 것은 설명하지 않는다). 본 것은 저장에 한 번만 */
const guideRun = new WeakMap();   // 판마다: 마지막 안내의 전투 시간, 안내 수, 그중 화면 숫자 안내 수. 무한모드는 구간마다 수를 다시 센다
const guideCount = () => { const seg = s.endless?.seg ?? 0, r = guideRun.get(s); return r?.seg === seg ? r : { t: r?.t ?? 0, seg, n: 0, calm: 0 }; };
function watchTips() {
  if (tipQueue.length || guideHold || renderer.bossIntroActive || renderer.skillIntroActive) return;
  const r = guideCount();
  const g = nextGuide(s, { seen: (id) => !!data.tips[GUIDE_TIP + id], since: s.t - r.t, count: r.n, calm: r.calm, manual: !data.set.autoSkill,
    shown: (sel) => !!hudBox(sel) });
  if (!g) return;
  if (g.brief) {   // 이미 배운 규칙의 새 대장: 멈추지 않고 한 줄만
    markTip(GUIDE_TIP + g.id);
    guideRun.set(s, { ...r, t: s.t });
    toast(g.text, 2800);
    return;
  }
  tip(GUIDE_TIP + g.id, g.text, true, g.head, '', g);
}

/* ---------- 이벤트 → 소리·진동·안내 ---------- */
function handleEvents(ev) {
  if (!ev.length) return;
  renderer.events(s, ev);
  const cues = renderer.takeCues();
  if (attract) return;
  for (const c of cues) sfx.cue(c.t, c.k);
  // 이번 묶음에서 켜진 시너지(2단계): 카드·탄종 상자 알림이 이름을 함께 싣고(알림은 한 칸이라 뒤 것이 앞 것을 덮는다), 남은 것(철창·금색 칸의 특수병)은 끝에 따로
  let combos = null, combosShown = false;
  for (const e of ev) {
    const cyc = (run && run.cycle) || runCycle;
    switch (e.t) {
      case 'shot': {
        sfx.shot(s.squad.tier | 0);
        const boost = troopBoost(s);
        if (boost) sfx.boostShot(troopPromotionTier(boost.promotion.threshold).rank);
        break;
      }
      case 'troopPromotion': { const rank = troopPromotionTier(e.threshold)?.rank ?? 1; sfx.promote(rank); vibe(rank > 1 ? [25, 30, 45] : 30); break; }
      case 'tick': sfx.gateTick(); break;
      case 'gate':
        if (e.after >= e.before) { sfx.gateGood(e.op === 'mul'); vibe(12); } else { sfx.gateBad(); vibe(35); }
        endTutorial();   // 첫 게이트를 지나면 손대지 않았어도 느린 진행을 끝낸다
        noteGate(e);
        break;
      case 'foeHit': sfx.hit(); break;
      case 'bossWarn': if (e.kind !== 'summon') sfx.slamWarn(e.warn); break;
      case 'bossCast': sfx.bossCast(e.role); vibe(e.role === 'jab' ? 10 : e.role === 'line' ? 20 : 45); break;
      case 'propBreak': sfx.crate(); break;
      case 'bossHit': sfx.bossHit(e.k); break;
      case 'bossBreak': sfx.bossBreak(); vibe(45); if (!reduceDeviceMotion()) slow(0.06, 70); break;   // 순간 멈춤
      case 'kill': sfx.kill(); seen(data, 'foe', e.kind); break;
      case 'bite': sfx.hurt(); break;
      case 'loss':
        if (e.cause === 'saw') sfx.blade(); else sfx.loss(e.n);
        if (e.n >= 10) vibe(25);
        if (e.cause === 'fog' && s.endless) {   // 독안개(적 변이 — 35절): 처음 닿으면 멈추고 알려 주고, 그 뒤로는 가끔 짧게
          if (!fogTold) { fogTold = true; showGuide('초록 안개에 서면 병력이 줄어요 — 길 가운데로 오세요', '독안개'); }
          else if (performance.now() - fogToastAt > 6000) { fogToastAt = performance.now(); toast('독안개! 가운데로', 1200); }
        }
        break;
      case 'wallBreak': sfx.crate(); break;
      case 'wallCrash': sfx.stomp(); vibe(40); break;
      case 'sawBite': vibe(40); break;   // 49절: 톱날 한 입(소리는 'loss'의 톱날 소리)
      case 'crate':
        if (e.type === 'fx') {
          // 탄종 상자(무기가 이미 3단계): 떠 있던 탄 효과를 얻었다 — 레벨과 켜진 시너지까지 한 줄
          sfx.fxUp();
          if (music) music.boost(3);
          vibe([15, 30, 15]);
          toast(`${ammoName(e.a)} Lv${LV(e.lv)}${combos ? ` · 시너지 ${comboNames(combos)}!` : ''}`, 2200);
          combosShown = true;
        } else if (e.type === 'gun') { sfx.power(e.tier | 0); if (music) music.boost(4); vibe(25); } else if (e.type === 'gunlv') { sfx.power(3); vibe(25); toast(`무기 상자 · ${GUNS[e.g] ? GUNS[e.g].name : '총'} Lv${e.lv}`, 1800); } else if (e.type === 'lucky') {
          sfx.power(e.size); vibe(e.size >= 3 ? [20, 30, 20, 30, 40] : 20);
          battleRewardNotice.push(s,battleRewardNoticeModel(e,LV));
        } else if (e.type === 'men') { sfx.crate(); battleRewardNotice.push(s,battleRewardNoticeModel(e,LV)); } else if (e.type === 'coin') sfx.coin(); else sfx.crate();
        break;
      case 'zone': if (s && (s.endless || s.cyc >= 2)) showZone(e); break;   // 46.3 · 72절: 2회차부터의 캠페인 판에도(함정 길 · 몰이 · 칸막이 · 행운 길)
      case 'bomb':
        sfx.boom(); vibe(e.touch || e.near ? 40 : 15);
        break;
      case 'fxSwap': toast(`${fxName(e.from)} Lv${LV(e.fromLv)}을 버리고 ${josa(fxName(e.a), '으로', '로')} 바꿨어요`, 2200); break;   // 44절
      case 'fxUp':
        // 탄 효과를 얻었다(카드·탄종 상자 — 소리·알림은 그쪽 이벤트가 낸다)
        tip('fx', '같은 탄 효과를 또 얻으면 레벨이 올라요');
        break;
      case 'combo':
        // 시너지가 켜졌다: 금빛 고리는 renderer가. 규칙 풀이는 시너지마다 처음 한 번 안내로
        (combos || (combos = [])).push(e.id);
        if (COMBOS[e.id]) tip('combo-' + e.id, `시너지 ${COMBOS[e.id].name}: ${comboLine(e.id)}`);
        break;
      case 'cageOpen': sfx.crate(); break;
      case 'folkJoin': sfx.join(); vibe(20); break;
      case 'breach':
        sfx.deny(); vibe(15);
        if (e.n === 1) toast(`적이 방어선을 넘었어요 · ${e.limit}마리면 방어 실패`, 2200);
        break;
      case 'spGet':
        sfx.join();
        vibe(20);
        if (UNITS[e.k]) tip('sp-' + e.k, UNITS[e.k].tip, false, UNITS[e.k].name);
        seen(data, 'unit', e.k);
        break;
      case 'spFull': {
        sfx.coin();
        const sp = s.squad.sp;
        const nm = UNITS[e.k] ? UNITS[e.k].name : '특수병';
        const cap = spMax(s);   // 넷째 자리(유물)면 4명
        const why = e.why === 'max' || (!e.why && sp.some((m) => m.k === e.k)) ? `${nm}${ga(nm)} 이미 Lv${SP_LV_MAX}라서` : e.why === 'full' || (!e.why && sp.length >= cap) ? `특수병 자리(${cap}명)가 꽉 차서` : '병사가 적어서';
        toast(`${why} 병사 +${fmtN(e.n)}명이 대신 왔어요`, 1800);
        break;
      }
      case 'spUp': {
        // 같은 특수병을 또 구했다(SIM 9): 레벨 업 — 글자는 여기서, 반짝임·'Lv2' 숫자는 renderer가
        sfx.levelUp();
        vibe([15, 30, 15]);
        const U = UNITS[e.k];
        if (U) battleRewardNotice.push(s,battleRewardNoticeModel(e,LV));
        tip('spUp', '같은 특수병을 또 구하면 레벨이 올라요');
        break;
      }
      case 'flip':
        // 빨간 게이트가 0을 넘어 파랑으로(SIM 9) — '역전!' 글자·불꽃은 renderer가
        sfx.flip();
        vibe(15);
        break;
      case 'capped': sfx.power(); break;
      case 'spLose': {
        sfx.leave();
        // An entire escort can depart in one tick. Queue each named loss instead
        // of overwriting the preceding unit's toast.
        battleRewardNotice.push(s,battleRewardNoticeModel(e,LV));
        if (e.cause === 'escort') tip('escort', `병력이 ${battleContent.battle.require('bsquad','bsquad:main').data.escortMin}명 미만이면 특수병이 모두 떠나요`);
        else tip('spHit', '크게 맞으면 특수병이 쓰러져요');
        break;
      }
      case 'snipe': if (!e.thru) sfx.snipe(); break;   // 꿰뚫는 저격의 둘째 표적은 같은 한 발
      case 'rocket': sfx.rocket(); break;
      case 'boom': sfx.boom(); vibe(15); break;
      case 'heal': sfx.heal(); break;
      case 'heroCast':
        sfx.cast(e.id); if (music) music.boost(Math.max(2.5, (s.hero && s.hero.act) || 0)); vibe([20, 30, 20]); seen(data, 'hero', e.id); slow(0.35, 300);
        break;
      case 'pool': sfx.boom(); break;
      case 'poolHit': sfx.hurt(); vibe(30); break;
      case 'blast': sfx.boom(); vibe(e.by === 'chain' ? 15 : 30); break;
      case 'surge':
        // 몰이(보스 앞 좀비 떼, 양옆 가장자리에서도 파고든다): 글자 + 경보음 + 진동. 화면 양옆 붉은 화살표는 renderer가 그린다
        sfx.surge();
        vibe([30, 60, 30]);
        toast('몰려와요! 양옆에서도 파고들어요', 1600);
        break;
      case 'spitHit': if (e.hit) { sfx.hurt(); vibe(30); } break;
      case 'boss':
        sfx.bossIn((liveBossTag(s)??tagOf(lv.L).tag) === 'super');
        bossQ = 4;
        { const band = bossBand(cyc, lv.L, liveBossTag(s)??campaignTag(lv.L,cyc).tag, s.boss?.def ?? null, !!s.endless || s.mode === 'raid', s.endless ? s.mapId : ''); $('bossName').textContent = band ? band.name : bossNameOf(lv.L, tagOf(lv.L).tag); }
        setBossPats();
        showBossBarLater();
        if (run) run.arenaN = s.squad.n;
        // Store the complete first arena tick, before another simulation step or save.
        // No extra launch or reset of the permanent progression is needed on retry.
        if(!attract&&ownsRun(run?.id)&&!run.bossEntry&&!isRaid()&&!isEndless()&&s.phase==='arena'){
          const state=brFor(s)?.checkpoint();
          if(state?.battle?.config?.mode?.kind==='campaign')run.bossEntry=state;
        }
        // 꾹 누르기만 써 온 사람에게(어려운 보스부터): 끌기는 원하는 자리에 딱 선다 — 내려찍기 피하기가 쉬워진다
        if (!data.tips.dragged && lv && lv.L >= 5) tip('dragBoss', '손가락을 댄 채 끌면 그 자리에 멈춰요');
        slow(0.45, 700);
        saveRunNow();
        updateMusic();
        break;
      case 'slamWarn': sfx.slamWarn(e.warn); break;
      case 'slam': sfx.slam(); vibe(60); break;
      case 'summon': sfx.roar(); vibe(20); break;
      case 'bossChargeWarn': sfx.roar(); vibe([20, 30, 20]); break;
      case 'bossCharge': vibe(40); break;
      case 'bossRam': if (e.hit) { sfx.stomp(); vibe([60, 40, 60]); toast('돌진에 받혔어요! 쏴서 떼어 내세요', 1600); } else { sfx.boom(); vibe(30); toast('돌진을 피했어요!', 1200); } break;   // 93절
      case 'bossKnock': sfx.boom(); vibe([30, 40, 30]); break;
      case 'bossBlock': sfx.boom(); vibe([30, 40, 30]); toast('돌진을 막았어요!', 1400); break;   // 42절   // 붙은 보스를 쏴서 밀어냈다
      case 'revive': if (e.id === 'supply') { sfx.heal(); vibe([40, 60, 40]); toast(`불굴 보급! ${fmtN(e.n)}명으로 되살아났어요`, 2200); } break;
      case 'stomp': sfx.stomp(); vibe(30); break;
      case 'field': sfx.power(1); vibe(25); toast('야전 병원 · 치료된 병사가 손실을 막았어요 (구간마다 한 번)', 1800); break;   // 24절 치료 + 의무병
      case 'bossPhase': setBossPats(); toast(`대왕이 ${josa(e.fresh.map((k) => patName(k)).join(' · '), '을', '를')} 꺼내요`, 1400); break;   // 대왕 문턱(23.4): 새 패턴 아이콘이 밝아진다
      case 'enrage': $('bossBar').classList.add('rage'); sfx.enrage(); vibe([30, 40, 30, 40, 60]); if (music) music.setMood(1, true); break;
      case 'bossRetreat':
        sfx.win(); vibe(40);
        if (music) music.setMood(0.3, false);
        break;
      case 'bossDead':
        // 격파: 연쇄 폭발 → 큰 폭발 → 팡파르(sfx.bossDead, 3초 남짓). 보스 곡은 그동안 낮췄다가, 무한모드는 다음 구간 곡으로·캠페인은 결과 화면 곡으로 넘어간다
        sfx.bossDead(); vibe([40, 60, 80, 60, 160]); slow(0.25, 1200);
        if (music) { music.setMood(0.3, false); music.duck(3.2, 0.12); }
        break;
      case 'mesh':   // 80절(66.9): 그 판에서 처음 일어난 맞물림 — 글 한 줄
        toast(MESH_FIRST[e.k] || '맞물림!', 1800);
        break;
      case 'rest':   // 93절 정비(보급 + 정리): 카드 화면 앞의 정비 보고로(openPick). 같은 보스의 코인 · 보스전 결과는 먼저 온 segClear · bossClear에서
        restInfo = { ...(restInfo && restInfo.seg === e.seg ? restInfo : {}), ...e };
        if (e.cut > 0) sfx.coin();
        break;
      case 'segClear':
        // G02 keeps the verified boss receipt in the active run; permanent currency and
        // signals go through settleEndless, never through a visual event.
        restInfo={...(restInfo?.seg===e.seg?restInfo:{}),seg:e.seg,coins:e.coins};
        $('bossBar').hidden=true;$('bossBar').classList.remove('rage');bossBarFor=null;hideEta();
        toast(`보스 격파! 코인 +${e.coins} 적립`,1800);break;
      case 'bossClear':   // 74절: 보스전 결과 띠
        restInfo = { ...(restInfo && restInfo.seg === e.seg ? restInfo : {}), seg: e.seg, secs: e.secs, perfect: e.perfect, close: e.close, lost: e.lost, bonus: e.bonus };   // 93절 정비 보고에도
        showBossClear(e);
        if (e.perfect) sfx.perfect();
        break;
      case 'pet':
        if (e.fx === 'coin') sfx.coin();
        tip('petFx', '지원 동료의 솜씨가 발동하면 해당 동료의 얼굴이 나타나요');
        break;
      case 'segStart': {
        lv = levelOfSeg();
        if (run) run.L = s.L;
        setHudLevel();
        const i = segInfo(e.seg);
        toast(segToast(e.seg), 2200);
        if (e.seg >= 2) tip('endlessSpeed', '구간마다 조금씩 빨라져요 — 게이트를 미리 골라요');
        seen(data, 'biome', BIOMES[i.biome].id);
        renderer.prepBiome(segInfo(e.seg + 1).mapId);   // 다음 지역 그림은 이 구간을 달리는 동안 쉬는 틈에 굽는다
        saveRunNow();
        updateMusic();
        break;
      }
      case 'offer': openPick(); break;
      // 적 변이(대왕 뒤 — 판 끝까지 쌓인다): 다음 구간이 시작될 때 안내창으로(35절 — 예전엔 이 줄이 없어 안내가 한 번도 안 떴다)
      case 'mutation': if (MUTATIONS[e.id]) {   // 55절: 의무병 '방역'이면 한 단계 낮게(eff — 0이면 안 받는다)
        const ef = e.eff ?? e.lv, nm = `${MUTATIONS[e.id].name}${e.lv > 1 ? ' Ⅱ' : ''}`;
        const line = `${nm}\n${ef <= 0 ? wardText(e.id) : MUTATIONS[e.id].text(ef)}${ef > 0 && ef < e.lv ? '\n의무병이 한 단계 낮춰요' : ''}`;
        mutNote = `${mutNote ? mutNote + '\n' : ''}${line}`;
      } break;
      case 'segGo': {
        // 개편 판: 다음 구간이 달리기 시작한다 — 고른 카드와 다음 구간을 한 줄로(대왕 뒤에는 변이도). 보급 · 정착은 카드 앞 정비 보고에서(93절)
        const mn = mutNote;
        mutNote = '';
        const r = restFull(), unseen = r && restAck !== r.seg && r.seg === s.endless.seg - 1;   // 카드 없이 이어진 구간(드물다): 정비 보고를 여기서
        if (unseen) restAck = r.seg;
        const head = `${segToast(s.endless.seg)}\n${fmtN(e.n)}명 출발`;
        if (mn || unseen) showGuide([unseen && restText(r), mn].filter(Boolean).join('\n\n'), unseen ? r.head : '적 변이');   // 대왕 뒤 변이는 멈추고 읽게(판 끝까지 쌓인다)
        else toast(head, 2800);
        lastCard = '';
        break;
      }
      case 'shield':
        sfx.power(1); vibe(20);
        toast(`게이트 방패가 막았어요! 병사 ${fmtN(e.n)}명을 지켰어요${e.left ? ` · 이번 구간 ${e.left}번 남음` : ''}`, 2000);
        break;   // 무한모드 보스 뒤 3택 1: 판이 멈췄다 — 고를 때까지
      case 'relic':
        // 유물을 얻었다(대왕 보스 뒤 — 알림은 같은 틱의 'card'가). 처음 한 번: 유물이 무엇이고 어디서 보는지
        tip('relic', '유물은 이 판 끝까지 이어져요 — 일시정지에서 다시 볼 수 있어요');
        break;
      case 'relicUse':
        // 방패막(유물)이 톱날·독침의 피해를 막았다(그림은 renderer): 구간마다 한 번이라 짧게 알린다
        if (e.id === 'ward') {
          sfx.power(1);
          vibe(30);
          toast(`방패막이 ${e.cause === 'saw' ? '톱날' : '독침'}을 막았어요`, 2200);
        } else if (e.id === 'ladder') { sfx.power(1); vibe(25); toast('사다리로 넘었어요', 1800); }   // 24절
        else if (e.id === 'manual') { sfx.power(2); toast(`훈련 교본 · ${AMMO[e.what] ? fxName(e.what) : UNITS[e.what] ? UNITS[e.what].name : GUNS[e.what] ? GUNS[e.what].name : ''} 한 레벨 더!`, 1800); }
        break;
      case 'card': {
        // 고른 카드: 특수병은 spGet·spUp이 소리를 냈다. 알림은 하나로 — 효과 + 다음 구간(앞의 구간·레벨 업 알림을 덮어쓴다). 유물은 레벨 업 소리
        if (e.k === 'relic') { sfx.relic(); vibe([15, 30, 15, 30, 40]); }
        else if (e.k === 'gun') { sfx.power(s.squad.tier | 0); vibe(25); }
        else if (e.k === 'fx' || e.k === 'ammo') { sfx.fxUp(); vibe(20); }
        else if (e.k !== 'unit') { sfx.levelUp(); vibe(20); }
        if (music) music.boost(4);
        const cb = combos || e.combos;
        lastCard = `${cardDone(e)}${cb && cb.length ? ` · 시너지 ${comboNames(cb)}!` : ''}`;
        toast(bldOf(s) ? lastCard + ruleLine(e) : `${lastCard} · ${segToast(s.endless.seg)}`, bldOf(s) ? 3200 : 2600);
        combosShown = true;
        break;
      }
      case 'rwall': if (!e.left) toast(`공병조 바리케이드가 무너졌어요 — ${e.n}명 몫을 막았어요`, 1800); break;   // 방어전 공병조(단계 5)
      case 'lose': sfx.lose(); vibe([60, 40, 90]); break;
      default:
    }
  }
  if (combos) sfx.combo();
  if (combos && !combosShown) { vibe([15, 30, 15]); toast(`시너지 켜짐! ${comboNames(combos)}`, 2000); }
}

/* 가장 아까운 게이트: 같은 줄의 가장 좋은 다른 칸보다 20% 이상(2명 이상) 덜 얻은 줄 중 차이가 가장 큰 것 */
function noteGate(e) {
  if (!run || !s) return;
  const row = s.rows.find((r) => r.id === e.row);
  const g = gateAlts(row, e);
  if (!g || !g.worth) return;
  if (!run.worst || g.gap > run.worst.m) run.worst = { k: rowOrdinal(s.rows, row), m: g.gap };
}

function slow(scale, ms) {
  slowScale = scale;
  slowUntil = performance.now() + ms;
}

/* ---------- 결과 ---------- */
const CAUSE = {
  gate: ['마이너스 게이트에서 병력이 모두 사라졌어요', '숫자가 낮은 게이트도 총알을 맞히면 올라가요'],
  foe: ['좀비 무리에 휩쓸렸어요', '무리가 적은 쪽으로 비키거나 멀리서 쏘세요'],
  brute: ['거구 좀비에게 짓밟혔어요', '거구는 느려요. 옆으로 비켜 가세요'],
  wall: ['바리케이드에 부딪혀 전멸했어요', '숫자가 작은 벽을 골라 쏘면서 지나가세요'],
  saw: ['톱날에 휘말렸어요', '톱날이 움직이는 범위 밖으로 피하세요'],
  spit: ['독침에 당했어요', '초록 표시가 보이면 바로 옆으로 피하세요'],
  pool: ['오염 웅덩이를 밟았어요', '오염 좀비가 쓰러진 자리를 피하세요'],
  boss: ['보스를 막지 못했어요', '빨간 구역을 피하고 보스 정면에 서세요'],
  'boss-clash': ['보스를 막지 못했어요', '빨간 구역을 피하고 보스 정면에 서세요'],
  wipe: ['병력이 모두 사라졌어요', '편성을 정비하고 다시 도전하세요'],
  summon: ['보스가 부른 졸개에게 당했어요', '졸개가 다가오기 전에 쏘세요'],
  crate: ['부수지 못한 상자·철창에 부딪혔어요', '다 부수거나 비켜 가세요'],
  bomb: ['자폭 좀비가 품에서 터졌어요', '빨간 고리 좀비는 멀리서 쏘세요'],
};

/* 플레이 기록(32절): 끝난 판 한 줄 — 버전·빌드·출처별 피해·전멸한 곳. 이 기기에만 쌓인다(설정 → 플레이 기록) */
/* r: 판 정보(보급품·회차) — 지금 판(run)이 아닌 저장된 판을 타이틀에서 포기할 때는 그 판의 것. 타이틀 뒤 봇 판(attract)은 안 쌓는다(저장된 판을 포기하는 st는 그 판이 아니다) */
const wallT = new WeakMap();
/* 73절: 끝난 판이 저절로 쌓인다 — 이 게임을 Claude 아티팩트로 열었을 때만(그 페이지의 데이터베이스 db, 모음 logs). 다른 곳(GitHub Pages)에선 아무것도 안 한다.
   아직 못 올린 판(UP_KEY보다 늦은 at)은 다음 판 · 다음 열기에 올린다. 한 판 = 문서 하나(256KiB 아래) */
const UP_KEY = 'squad-playlog-up';
let shipping = false;
async function shipLog() {
  const C = window.claude;
  if (shipping || !C || typeof C.use !== 'function') return;
  shipping = true;
  try {
    const db = await C.use('db');
    if (!db) return;
    let mark = 0;
    try { mark = +(localStorage.getItem(UP_KEY) || 0) || 0; } catch { /* 무시 */ }
    for (const en of loadLog()) {
      if (!(en && en.at > mark)) continue;
      await db.collection('logs').doc(`${en.at}-${en.mode === 'endless' ? 'e' : 'c'}${en.L | 0}`).set(en);
      mark = en.at;
      try { localStorage.setItem(UP_KEY, String(mark)); } catch { /* 무시 */ }
    }
  } catch { /* 못 올리면 다음에 */ } finally { shipping = false; }
}
setTimeout(shipLog, 4000);
/* 판 기록(P02): 확정된 정산의 run 사실을 앱 서비스가 커밋 뒤에 진단 기록으로 남긴다. 예전 playlog 쓰기는 중복이라 없앴다 */
function finish(unloading = false) {
  if(resultShown||!s||(!isRaid()&&!ownsRun(run?.id)))return;
  const resumable=run.mode!=='raid', owner=run;
  // stored: 결과가 저장소에 보관된 뒤(정산 대기 단계 · 방어전 보관함) 확정만 실패했는가 — 보관 전 실패면 창을 닫아도 정산된다고 안내하지 않는다
  const onWriteFailure=(checkpointFault=false,stored=false)=>{
    if(unloading)return;
    terminalRetry=owner;
    // 결과 사실을 만들지 못했으면(체크포인트 · 사실 예외) 마지막으로 확정된 체크포인트를 그대로 두고 정산하지 않는다
    if(checkpointFault){mode='result';resultShown=true;releaseWake();hideEta();}
    show(null);
    notice('결과를 아직 저장하지 못했어요',writeFailureText({checkpointFault,stored,raid:!resumable}),[
      {label:'다시 저장',primary:true,fn:()=>{
        if(terminalRetry!==owner||run!==owner)return;
        terminalRetry=null;
        resultShown=false;
        finish();
      }},
      ...(checkpointFault?[{label:'타이틀로',fn:()=>goTitle()}]:[]),
    ]);
    armHistory();
  };
  // 닫히는 창: 끝난 판의 체크포인트만 남긴다(다음에 열면 이어하기 → 같은 판 정산)
  if(resumable&&unloading){try{saveRunNow(true);}catch(error){console.warn('Terminal checkpoint failed',error);}return;}
  finishNow(onWriteFailure).catch((error)=>{console.error('finish',error);onWriteFailure(true);});
}
/* 판 끝 저장 실패 안내: 결과를 보관한 단계에 따라 창을 닫았을 때 어떻게 되는지를 다르게 말한다 */
function writeFailureText({checkpointFault=false,stored=false,raid=false}={}){
  if(checkpointFault)return '결과 저장 실패\n다시 저장하거나 이전 시점부터';
  if(stored)return '결과는 안전하게 보관됨\n‘다시 저장’을 눌러 주세요';
  return `창을 닫으면 결과가 ${raid?'사라져요':'사라질 수 있어요'}\n저장 공간 확인 후 ‘다시 저장’`;
}
/* 방어전 · 복구전 종료(S04): 종료 사실을 보관함에 먼저 남기고 defense.terminal 한 번으로 확정 — 판내 파손과 영구 침식은 M03이 가른다 */
async function finishRaid(onWriteFailure){
  mode='result';releaseWake();hideEta();
  const st=s, owner=run;
  let p=owner.raidSettlement;
  if(!p){
    let facts=null;
    try{facts=brFor(st)?.settlementFacts()??null;}catch(error){console.warn('Raid settlement facts rejected',error);}
    if(!facts){onWriteFailure(true);return;}
    p=owner.raidSettlement={v:2,id:owner.id,lineage:owner.lineage,result:brFor(st)?.result(),telemetry:runTelemetry(),facts:JSON.parse(JSON.stringify(facts)),rec:raidRecord(st,owner.start||st.squad.n),
      lead:st.hero?.id??'',rolls:[Math.random(),Math.random()]};
  }
  // 앞서 보관된 다른 방어전 결과가 있으면 그것부터(같은 명령 ID라 두 번 정산되지 않는다)
  const old=loadRaidSettlement();
  if(old&&old.id!==p.id){const prior=await commitRaidResult(old);if(!prior.ok&&!prior.stale){onWriteFailure();return;}}
  const kept=stageRaidOutbox(p);
  if(!kept)console.warn('Raid outbox unavailable; committing without a local retry copy');
  const got=await commitRaidResult(p);
  if(st!==s)return;
  if(got.stale){goTitle();toast('이미 끝난 행렬이에요',2200);return;}
  if(!got.ok){onWriteFailure(false,kept);return;}
  if(got.already){goTitle();toast('이미 저장된 결과예요',2200);return;}
  raidView.finish(st,owner,got.result);
}
async function finishNow(onWriteFailure) {
  if (resultShown) return;
  resultShown = true;
  if(s.mode==='raid'){await finishRaid(onWriteFailure);return;}
  mode = 'result';
  releaseWake();
  hideEta();
  if (s.endless) { resultView = null; await finishEndless(onWriteFailure); return; }
  const st = s, owner = run;
  const won = st.phase === 'won';
  const L = lv.L;
  const n = st.squad.n;
  const cyc = (owner && owner.cycle) || 1;
  let facts = null;
  try { facts = brFor(st)?.settlementFacts() ?? null; } catch (error) { console.warn('Campaign settlement facts rejected', error); }
  if (!facts) { onWriteFailure(true); return; }
  const coinMultiplier = brFor(st)?.coinMultiplier() ?? 1;
  const deck = deckOfRun(st);
  const ctx = { par, support: !!support, coinPct: 10 * upgOf('coin'), joyPct: decoCoinPct(data), coinMultiplier, activity: activityOf(st),
    deck, runLead: st.hero ? st.hero.id : null, currentLead: data.deck.lead || null, anyInput: !!anyInput, questFacts: null, telemetry: runTelemetry(owner.bossEntry?{bossRetries:owner.bossRetries??0}:{}) };
  // 결과 화면에 필요한 값. 정산과 한 번에 저장돼, 이야기를 보는 도중 새로고침해도 같은 결과 화면으로 끝난다.
  // before는 정산 전 진행이다(새로 열린 것 · 합류를 비교하려고). 별 보상으로 이미 가진 탄종도 캠페인 사용 시점은 다를 수 있다
  const goals = starGoals(par, lv);
  const view = { n, sp: st.squad.sp.length, kills: st.stats.kills | 0, flips: st.stats.flips | 0, worst: owner?.worst ? { k: owner.worst.k, m: owner.worst.m } : null,
    support: !!support, hero: st.hero?.id ?? null, heroUses: (facts.heroUses ?? st.stats.heroUses) | 0, three: goals.three, two: goals.two, coinMultiplier, tag: facts.tag ?? '',
    before: { stars: allStars(data), slots: data.pets.slots, lab: labInfo(data).open, town: firstVillageUnlocked(),
      ammo: campaignAmmoIds().filter(id => ammoOpenOf(data, id)), heroes: HERO_IDS.filter((id) => ownedHero(id)), mates: Object.keys(MATES).filter((id) => mateJoined(data, id)) } };
  const payload={ type: 'campaign', facts, ctx, result: brFor(st)?.result?.() ?? null, view };
  // A boss loss is provisional until the player chooses to end this sortie.
  // Replaying the same arena does not settle a loss, nor pay the road rewards again.
  if(!won && bossRetryCheckpoint(runRecord(true))){
    const saved=saveRunNow(true);
    if(!saved||!(await saved).ok){onWriteFailure(true);return;}
    if(st!==s||owner!==run||!ownsRun(owner.id))return;
    tutorial=false;$('tut').hidden=true;
    await showCampaignResult({runId:owner.id,cycle:cyc,level:L,won:false,stars:0,value:null,view,pendingBossRetry:true},
      {st,news:[],payload});
    return;
  }
  const got = await app.settle({ runId: owner.id, source: 'campaign', payload });
  if (st !== s) return;
  if (!got.ok) { onWriteFailure(false, got.pending === true); return; }
  const paid = !got.already && !!got.value;
  if (paid) townTalked = false;
  if (paid && won && data.stats.wins === 1 && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  tutorial = false;
  $('tut').hidden = true;
  if (won && L < cycLevels(runCycle)) prepBiome(L + 1, runCycle);   // 결과 화면이 떠 있는 동안 다음 판 그림을 미리 굽는다
  if (won && L >= cycLevels(runCycle)) prepBiome(1);
  const stars = paid ? got.value.stars : won ? (support ? 1 : starsFor(par, n, true, lv)) : 0;
  await showCampaignResult({ runId: owner.id, cycle: cyc, level: L, won, stars, value: paid ? got.value : null, view }, { st, news: newsOf(got) });
}
/* 새로고침 · 재접속: 정산은 끝났는데 결과 화면을 아직 못 본 승리(app.result)가 있으면, 남은 이야기를 잇고 그 결과 화면을 연다. 보상은 다시 주지 않는다 */
let resultSeen = '';
function resumeResult() {
  const r = app.game().app.result, route = app.game().app.sceneRoute?.route;
  if (!r || r.runId === resultSeen || app.readOnly || app.active() || (route && route.kind !== 'hub')) return false;
  run = null;
  runCycle = r.cycle;
  townTalked = false;   // 출격을 마치고 돌아가는 길이다 — '마을로'를 누르면 마을 장면이 이어진다
  mode = 'result';
  showCampaignResult({ ...r, won: true, stars: r.value.stars }).catch((error) => { console.error('Result resume', error); resultSeen = r.runId; goTitle(); });
  return true;
}
/* 캠페인 결과. rec은 저장된 값만으로 그릴 수 있고, live(방금 끝난 판)는 피해 순위 · 패배 원인처럼 판이 살아 있어야 아는 것만 더한다 */
let resultView = null;   // 떠 있는 캠페인 결과 { won, L, cycle, firstTown }. 버튼은 전투 상태가 아니라 이것을 본다
async function showCampaignResult(rec, live = null) {
  const { won, stars, view } = rec, L = rec.level, cyc = rec.cycle, paid = !!rec.value, v = rec.value || {}, before = view.before, n = view.n;
  // 이긴 판의 이야기(깬 뒤 장면 · 합류 · 첫 정착)를 다 보고 나서 결과와 다음 행동 메뉴를 연다
  const pendingBossRetry=!!(rec.pendingBossRetry&&live?.payload);
  const shown = resultView = { won, L, cycle: cyc, firstTown: false, ...(pendingBossRetry?{bossLoss:live.payload,runId:rec.runId}: {}) };
  const firstTown = won && !before.town && settledBy(data.maxL);   // BT-C: P01 L15 — 새벽 · 정착을 보고 최초 마을로
  if (won) {
    await storyBeforeResult();
    if (resultView !== shown || mode !== 'result' || (live && live.st !== s)) return;
  }
  shown.firstTown = firstTown && firstVillageUnlocked();
  if (shown.firstTown) { townTalked = true; unlockOwed = false; }   // 처음 마을에 들어선 자리는 첫 안내가 맡는다 — 마을 장면은 다음 귀환부터
  const P = prog(data, cyc);
  const coins = paid ? v.coins : 0;
  const egg = paid && v.parts > 0;
  const newAmmo = paid ? v.newAmmo || [] : [];
  const newGun = paid ? v.newGun || [] : [];

  $('resTitle').textContent = won ? '승리!' : '패배';
  $('resTitle').removeAttribute('data-endless');
  $('scrResult').classList.toggle('lost', !won);
  const starEls = $('resStars').children;
  for (let i = 0; i < 3; i++) {
    starEls[i].className = i < stars ? 'on' : '';
    if (i < stars) setTimeout(() => { if (resultView===shown && mode==='result') sfx.coin(); }, 350 + i * 300);
  }
  $('resStars').hidden = !won;
  const tg=cyc===2?levelTagInfo(view.tag):campaignTag(L,cyc);
  const lines=[];
  if (won) {
    lines.push(['남은 병력', `${n}명`]);
    lines.push(['★★★ 기준', `${view.three}명`]);
    lines.push(['★★ 기준', `${view.two}명`]);
    if (view.support) lines.push(['지원 병력 사용', '별 최대 1개']);
    if (view.sp) lines.push(['살아남은 특수병', `${view.sp}명` + (paid ? ` · +${3 * view.sp}코인` : '')]);
    if (view.flips > 0) lines.push(['파랗게 바꾼 게이트', `${view.flips}번`]);
    // 별을 다 못 받았으면 어디서 놓쳤는지 한 줄
    if (stars < 3 && !view.support && view.worst) lines.push(['가장 아까운 게이트', `${view.worst.k}번째 줄 −${view.worst.m}명`]);
  } else if (live && !s.boss) {
    lines.push(['진행', `${Math.round(progress(s) * 100)}%`]);
  }
  lines.push(['처치', `${view.kills}마리`]);
  if (pendingBossRetry) lines.push(['보상','이번 출격의 최종 결과에서 한 번 지급'],['보스 진입 병력',`${run.arenaN}명`]);
  else if (!paid) lines.push(['보상', '다른 탭에서 받음']);
  if(!pendingBossRetry)lines.push(['획득 코인', `+${coins}` + (paid && tg.coinMul > 1 ? ` (${tg.label} ${mulText(tg.coinMul)})` : '') + (paid && view.coinMultiplier > 1 ? ' · 줍줍! 두 배' : '')]);
  if (egg) lines.push(['부품', `+${v.parts} (지역 첫 격파)`]);
  const newCampaignAmmo=paid ? campaignAmmoIds().filter(id=>ammoOpenOf(data,id)&&!before.ammo.includes(id)) : [];
  const newExpeditionAmmo=newAmmo.filter(id=>!campaignAmmoEligible(id));
  if(paid&&!before.lab&&labInfo(data).open)lines.push(['새로 열림','연구소']);
  if(paid&&data.pets.slots>before.slots)lines.push(['지원 편성',`지원 동료 ${data.pets.slots}명 가능`]);
  if (paid && prepSceneDue()) lines.push(['출격 준비', '으뜸이 새 탄을 완성했어요']);
  if (paid && !firstTown && !presettled() && (townEventDue() || townScene())) lines.push(['마을 소식', '마을에 새 이야기가 있어요']);
  if (newCampaignAmmo.length) lines.push(['새 탄종 열림', newCampaignAmmo.map(ammoName).join(', ') + ' · 출격 정비']);
  if (newExpeditionAmmo.length) lines.push(['새 탄종 열림', newExpeditionAmmo.map(ammoName).join(', ') + ' — 침식 수색 편성에서 골라요']);
  if (newGun.length) lines.push(['새 총 열림', newGun.map((id) => GUNS[id].name).join(', ') + ' · 출격 정비에서 골라요']);
  const leadId = view.hero;
  if (leadId && MATES[leadId]) {
    const oldShout = HEROES[leadId]?.skill?.shout || HEROES[leadId]?.line || PETS[leadId]?.line || MATE_LINES[leadId]?.call || '';
    const shout = shoutOf(data, leadId) || oldShout;
    if (shout && view.heroUses > 0) lines.push(['스킬 외침', `${MATES[leadId].name}: “${shout}”`]);
    if (won) {
      const line = winLine(data, leadId);
      if (line) lines.push(['인연', `${MATES[leadId].name}: ${line}`]);
    }
  }
  if (paid && (v.perfectNew || (!before.stars && allStars(data)))) lines.push(['올 별3!', endedCycles(data) >= 1 ? `강화 ${upgMaxAt(capStage(data))}단계 · 대장 Lv${heroMaxAt(capStage(data))}까지 올릴 수 있어요${finalOpen(data) ? ' (최대)' : ''}` : `2장이 열리면 강화 +${CAPS.upgStep}단계 · 대장 +${CAPS.heroStep}레벨 더`]);
  const region=campaignBiome(L,cyc);
  renderResultStats(lines,{stage:`${cycName(cyc)} · 레벨 ${L} · ${region.name}`,region:BIOMES.indexOf(region),won,hero:leadId,stars});
  fieldView.renderResult(live?.news ?? [], 'quest');
  if (live) fillResDmg(false); else $('resDmg').textContent = '';   // 39.3: 캠페인은 위 셋만
  renderNear(won);
  const cause = won ? null : !anyInput
    ? ['이동 입력이 감지되지 않았어요', FINE ? '마우스를 누른 채 옆으로 끌어 큰\u00a0숫자\u00a0게이트로 가세요' : '화면을 누른 채 옆으로 끌어 큰\u00a0숫자\u00a0게이트로 가세요']
    : CAUSE[s.cause] || CAUSE.foe;
  $('resCause').hidden = won;
  $('resCause').innerHTML = won ? '' : `<b>${cause[0]}</b><span>${cause[1]}</span>`;
  // 레벨은 그 무렵 흔한 강화를 단 사람에 맞춰 두었다 — 강화가 모자라서 졌을 수 있으면 알려 준다
  const gg = won ? null : gearGap(L, cyc);
  const affordable = canAffordUpg();
  if (gg && gg.below.length && affordable && !presettled()) {
    const tip = document.createElement('span');
    tip.className = 'gear-tip';
    tip.textContent = `${gg.below.join(' · ')} 강화 권장`;
    $('resCause').appendChild(tip);
  }
  // The ending route runs only after the actual chapter finale.
  const lastWin = won && L >= cycLevels(cyc);
  const beforeVillage = firstTown || presettled();
  $('resPrimary').textContent = firstTown ? '마을로' : lastWin ? ((data.endSeen | 0) < cyc ? '엔딩 보기' : cyc===1?'2장 미러월드로':'마을로') : won ? (raidBlocks(data, cyc, L + 1) ? '밤 행렬 막기' : '다음 레벨') : pendingBossRetry ? '보스전 재도전' : '다시 도전';
  $('resFullRetry').hidden=!pendingBossRetry;
  // 별을 다 못 받은 승리: 바로 다시 해서 별을 채울 수 있게(다음 별까지 몇 명 더 — 지원 판은 지원 없이 다시)
  const replay = !beforeVillage && won && stars < 3;
  $('resReplay').hidden = !replay;
  if (replay) {
    const goal = stars >= 2 ? view.three : view.two;
    $('resReplay').textContent = view.support ? '다시 하기 · 지원 없이 별 3개 도전'
      : `다시 하기 · ${'★'.repeat(stars + 1)}까지 ${Math.max(1, goal - n)}명 더`;
  }
  const helpN = won ? 0 : supportSize(lv, ownLoadout());
  const offerHelp = !won && (P.fails[L] | 0) + (pendingBossRetry ? 1 + (run.bossRetries | 0) : 0) >= 3;   // 보스전 재도전으로 거듭 진 횟수도 센다
  $('resHelp').hidden = !offerHelp;
  $('resHelp').textContent = `지원 +${helpN}명 받고 다시 (별 1개까지)`;
  $('resHelp').dataset.n = helpN;
  $('resBackup').hidden = storageMode() === 'ok';
  // 정착 전 승리는 바로 다음 판으로. 패배에는 다시 도전 외에 타이틀 출구를 남긴다.
  $('resMenu').hidden = beforeVillage && won;
  $('resMenu').firstChild.textContent = beforeVillage ? '타이틀로' : '마을로';
  showHudCoins(data.coins);
  hudCache = '';
  markTownDot();
  show('scrResult');
  if(!pendingBossRetry)resultSeen = rec.runId;
  // 보여 준 결과는 저장에서 지운다. 지우지 못해도 보상은 이미 확정돼 있고, 다음에 켜면 같은 화면이 한 번 더 뜰 뿐이다
  if (won && paid) void app.dispatch({ type: 'result.shown', runId: rec.runId });
}

/* 패배: 실제 보스 잔여 체력과 통과한 게이트 손실만 표시한다. */
function renderNear(won) {
  const box = $('resNear');
  box.textContent = '';
  box.hidden = true;
  if (won) return;
  const nm = nearMiss(s);
  const rows = [];
  if (nm && nm.pct > 0) {
    const bar = document.createElement('div');
    bar.className = 'near-boss';
    bar.innerHTML = '<span>보스 체력</span><div class="bar"><i></i></div><b></b>';
    bar.querySelector('i').style.transform = `scaleX(${nm.left.toFixed(3)})`;
    bar.querySelector('b').textContent = `${nm.pct}% 남음`;
    bar.setAttribute('aria-label', `보스 체력 ${nm.pct}% 남음`);
    box.appendChild(bar);
  }
  if (run && run.worst) rows.push(['near-gate', `가장 아까운 게이트: ${run.worst.k}번째 줄 −${run.worst.m}명`]);
  for (const [cls, text] of rows) {
    const p = document.createElement('p');
    p.className = cls;
    p.textContent = text;
    box.appendChild(p);
  }
  box.hidden = !box.childNodes.length;
}
/* 지금 살 수 있는 강화가 있나(진행 상한 안에서) */
function canAffordUpg() {
  let cheapest = Infinity;
  for (const u of UPGRADES) {
    const st = upgInfo(u);
    if (st.canBuy) cheapest = Math.min(cheapest, upgCost(st.lv));
    else if (finOpenFor(data, u.id)) cheapest = Math.min(cheapest, finCost(finLv(data, u.id)));   // 57.7 최종 강화도 살 것
  }
  return data.coins >= cheapest;
}

/* ---------- 영웅 버튼·특수병 칩 ---------- */
function setSkillFace() {
  const face = $('skillFace');
  face.textContent = '';
  skillState = '';   // 다음 갱신에서 글자·모양을 다시 맞춘다
  if (s && s.hero) {
    const fallback = faceEl(s.hero.id, 2);
    face.appendChild(fallback);
    const heroId = s.hero.id;
    const src = SKILL_FACE_SOURCE[heroId], crop = SKILL_FACE_CROP[heroId];
    if (src && crop) {
      const image = new Image(); image.decoding = 'async';
      image.onload = () => {
        if (!fallback.isConnected || !image.naturalWidth || !image.naturalHeight) return;
        try {
          const w = image.naturalWidth, h = image.naturalHeight;
          const side = Math.min(w,h,w*crop[2]);
          const sx = Math.max(0,Math.min(w-side,w*crop[0]-side/2));
          const sy = Math.max(0,Math.min(h-side,w*crop[1]));
          const c = document.createElement('canvas'); c.width = c.height = 128;
          const cg = c.getContext('2d'); cg.imageSmoothingQuality = 'high';
          cg.drawImage(image,sx,sy,side,side,0,0,128,128);
          fallback.replaceWith(c);
        } catch { /* old portrait remains */ }
      };
      image.src=src;
    }
    $('skillLbl').textContent = HEROES[s.hero.id].skill.name;
  }
}
let skillState = '', skillSeconds = 0, skillAuto = false, skillDuration = 0, skillHeroId = '', skillGainShown = 0;
let spKey = 0,skillModeBusy=false;
function syncSkillMode(){
  const toggle=$('skillMode'),auto=!!data.set.autoSkill;
  $('skillModeText').textContent=auto?'자동':'수동';
  toggle.setAttribute('aria-pressed',String(auto));
  toggle.disabled=skillModeBusy;
}
async function toggleSkillMode(){
  if(skillModeBusy||mode!=='play'||!s?.hero||guideHold||modalOpen())return;
  skillModeBusy=true;syncSkillMode();
  let result;
  try {result=await act({type:'app.settings',key:'autoSkill',value:!data.set.autoSkill});}
  finally {
    skillModeBusy=false;syncSkillMode();updateHeroUi();
    const label=$('pauseSkill')?.querySelector?.('strong');if(label)label.textContent=data.set.autoSkill?'자동':'수동';
    if(mode==='set')renderSet();
  }
  if(result?.ok)sfx.click();else if(!result?.storage){sfx.deny();if(result?.why)toast(result.why);}
}
function updateHeroUi() {
  const btn = $('skillBtn');
  const h = s && s.hero;
  if (!h || mode !== 'play') return;
  const ready = brFor(s)?.facts().hero?.ready ?? (h.charge >= 1 && h.cd <= 0 && h.act <= 0);
  const st = h.act > 0 ? 'active' : ready ? 'ready' : h.cd > 0 ? 'cooldown' : 'charge';
  const auto=!!data.set.autoSkill;
  const seconds=Math.ceil(h.act > 0 ? h.act : Math.max(0,h.cd));
  // The campaign view carries remaining seconds, not the modified cast duration.
  // Track the visible interval locally, including when resuming mid-cast.
  if(st==='active' && (skillState!=='active' || h.act>skillDuration))skillDuration=h.act;
  const p=st==='active' ? h.act/skillDuration : h.charge;
  btn.style.setProperty('--p', Math.min(1,Math.max(0,p)).toFixed(3));
  const gain = st==='ready' ? h.skillGain|0 : 0;   // 증원 스킬: 지금 누르면 실제로 합류할 인원
  if (st !== skillState || gain !== skillGainShown || seconds !== skillSeconds || auto !== skillAuto || skillHeroId!==h.id) {
    skillState=st;
    skillGainShown=gain;
    skillSeconds=seconds;
    skillAuto=auto;
    skillHeroId=h.id;
    const name=HEROES[h.id].skill.name;
    const label=st==='ready' ? (gain>0?`+${fmtN(gain)}명`:auto?'자동 대기':'준비!') : st==='active' ? `발동 ${seconds}초` :
      st==='cooldown' ? `대기 ${seconds}초` : '충전 중';
    btn.classList.toggle('ready', st === 'ready' && !auto);
    btn.classList.toggle('active', st === 'active');
    btn.classList.toggle('auto',auto);
    syncSkillMode();
    const skillLabel=$('skillLbl');
    skillLabel.textContent=gain>0?'+'+fmtN(gain)+'명':'';
    skillLabel.classList.toggle('has-gain',gain>0);
    btn.title = name;
    btn.setAttribute('aria-label',`${name} · ${auto?'자동':'수동'} · ${label}`);
  }
}
function chipName(chip, name) {
  if (!name) return;
  const el = document.createElement('span');
  el.className = 'sp-name';
  el.textContent = name;
  chip.appendChild(el);
}
function updateSpChips() {
  const sp = (s && s.squad.sp) || [];
  const fx = fxOf(s);
  const rl = relicsOf(s), spent = (rl && s.endless.spent) || [];
  // 병과·레벨(과 2단계 판의 탄 효과 레벨, 3단계 판의 유물·쓴 것)이 바뀔 때만 다시 만든다(매 프레임 문자열·배열을 만들지 않게 숫자 열쇠)
  // 레벨에 상한이 없어(무한모드) 자릿수로 쌓지 않고 굴리는 해시로 — 값 하나가 바뀌면 열쇠가 바뀐다
  const tier = s ? s.squad.tier | 0 : 0;
  const ammoChip = s && !fx && AMMO[s.ammo] ? s.ammo : '';   // 탄 효과가 없는 판(캠페인·무한모드 1단계)의 출격 탄종
  const gmod = s && bldOf(s) ? bldOf(s).gun | 0 : 0;   // 무기 개조(개편 판)
  let key = 1 + tier + 31 * gmod;
  const mix = (v) => { key = (key * 131 + v + 7) % 2147483647; };
  for (const m of sp) { mix(UNIT_IDS.indexOf(m.k) + 1); mix(m.lv || 1); }
  mix(-1);
  const downSp = s && bldOf(s) && Array.isArray(bldOf(s).down) ? bldOf(s).down.filter((d) => UNITS[d.k] && !sp.some((m) => m.k === d.k)) : [];
  for (const m of downSp) { mix(UNIT_IDS.indexOf(m.k) + 41); mix(m.lv || 1); }
  if (fx) for (const a of AMMO_IDS2) mix(fx[a] | 0);
  mix(ammoChip ? AMMO_IDS.indexOf(ammoChip) + 1 : 0);
  if (rl) for (const id of rl) mix((RELIC_IDS.indexOf(id) + 1) * 3 + (spent.includes(id) ? 1 : 0));
  const Bg = s && bldOf(s);   // 총 종류(21절): 총·총 Lv
  if (Bg && Bg.gt) { mix(GUN_IDS.indexOf(Bg.gt) + 1); mix((Bg.gl && Bg.gl[Bg.gt]) || 1); }
  const muts = s && s.endless && s.endless.mut ? MUT_IDS.filter((id) => mutLv(s, id)) : [];
  for (const id of muts) mix((MUT_IDS.indexOf(id) + 1) * 5 + mutLv(s, id));
  if (key === spKey) return;
  spKey = key;
  const box = $('spChips'), ranks=$('spLevelChips'), side = $('fxChips'), foe = $('foeChips');   // 진행 막대 아래 한 줄: 무기·특수병 → 탄 효과·유물 → 적 변이
  box.textContent = ranks.textContent = side.textContent = foe.textContent = '';
  // 무기 단계(상자·카드로 얻은 총알 파워업): 1단계부터 칩으로 — 테두리·숫자는 그 단계의 총알 색
  if (tier > 0 || (Bg && Bg.gt)) {
    const chip = document.createElement('span');
    chip.className = 'sp-chip fx-chip gun-chip' + (tier >= tierMax(s) ? ' lv3' : '');
    chip.style.setProperty('--acc', WTIER[Math.min(WTIER.length - 1, tier)]);
    chip.appendChild(iconEl('gun', 2));
    const gl = Bg && Bg.gt ? (Bg.gl && Bg.gl[Bg.gt]) || 1 : 0;
    const campaignRank=s&&!s.endless&&!s.raid&&tier>0;
    const rankPower=campaignRank?Math.round((WEAPON[tier]/WEAPON[0]-1)*100):0;
    chipName(chip, campaignRank ? '공격력' : Bg && Bg.gt && GUNS[Bg.gt] ? GUNS[Bg.gt].name : '무기');
    if (gl > 1) chip.append(`${gl}`);
    chip.setAttribute('aria-label', campaignRank ? `무기 ${tier}단계 · 본대 화력 +${rankPower}%` : Bg && Bg.gt && GUNS[Bg.gt] ? `${GUNS[Bg.gt].name} Lv${LV(gl)} ★${tier + 1}` : '무기');
    const b = document.createElement('b');
    b.textContent = campaignRank ? '+'+rankPower+'%' : s && bldOf(s) ? '★' + (tier + 1) : tier + '단계';
    chip.appendChild(b);
    box.appendChild(chip);
  }
  if (gmod > 0) {
    const chip = document.createElement('span');
    chip.className = 'sp-chip fx-chip gun-chip' + (gmod >= BUILD.evo ? ' lv3' : '');
    chip.style.setProperty('--acc', '#FFC93C');
    chip.appendChild(iconEl('gun', 2));
    const b = document.createElement('b');
    b.textContent = '+' + gmod;
    chip.setAttribute('aria-label', `무기 개조 Lv${gmod}`);
    chip.appendChild(b);
    box.appendChild(chip);
  }
  if (ammoChip) {
    const chip = document.createElement('span');
    chip.className = 'sp-chip fx-chip';
    chip.style.setProperty('--acc', AMMO[ammoChip].color);
    chip.appendChild(iconEl('fx_' + ammoChip, 2));
    chipName(chip, ammoName(ammoChip));
    chip.setAttribute('aria-label', ammoName(ammoChip));
    box.appendChild(chip);
  }
  for (const m of sp) {
    const chip = document.createElement('span');
    chip.className = 'sp-chip' + ((m.lv || 1) > 1 ? ' up lv' + Math.min(3, m.lv) : '');
    chip.appendChild(iconEl(m.k, 2));
    chipName(chip, UNITS[m.k]?.name);
    const b = document.createElement('b');
    b.textContent = `${m.lv || 1}`;
    chip.appendChild(b);
    chip.setAttribute('aria-label', `${UNITS[m.k] ? UNITS[m.k].name : m.k} Lv${LV(m.lv || 1)}`);
    ranks.appendChild(chip);
  }
  // 39.9: 떠난 특수병(호위 부족 — 보스를 잡으면 돌아올 수 있다)은 흐린 칩으로
  for (const d of downSp) {
    const chip = document.createElement('span');
    chip.className = 'sp-chip off';
    chip.appendChild(iconEl(d.k, 2));
    chipName(chip, UNITS[d.k]?.name);
    const b = document.createElement('b');
    b.textContent = `${d.lv || 1}`;
    chip.appendChild(b);
    chip.setAttribute('aria-label', `${UNITS[d.k] ? UNITS[d.k].name : d.k} Lv${LV(d.lv || 1)} — 떠났어요(보스를 잡으면 돌아와요)`);
    ranks.appendChild(chip);
  }
  // 탄 효과(무한모드 2단계): 특수병 칩과 같은 모양 — 탄종 색 테두리, 레벨은 늘(효과는 Lv1부터 센다), Lv3은 금빛
  if (fx) for (const a of AMMO_IDS2) {
    const lv = fx[a] | 0;
    if (!lv) continue;
    const chip = document.createElement('span');
    chip.className = 'sp-chip fx-chip' + (lv >= FX_LV_SOFT ? ' lv3' : '');
    chip.style.setProperty('--acc', AMMO[a].color);
    chip.appendChild(iconEl('fx_' + a, 2));
    chip.setAttribute('aria-label', `${fxName(a)} Lv${LV(lv)}`);
    const b = document.createElement('b');
    b.textContent = `${lv}`;
    chip.appendChild(b);
    side.appendChild(chip);
  }
  // 유물(무한모드 3·5단계): 아이콘만 든 칩 하나(보라 테두리) — 얻은 순서대로, 쓴 것은 흐리게. 풀이는 일시정지 목록에
  if (rl && rl.length) {
    const chip = document.createElement('span');
    chip.className = 'sp-chip relic-chip';
    const names = [];
    for (const id of rl) {
      const off = spent.includes(id);
      const i = document.createElement('i');
      if (off) i.className = 'off';
      i.appendChild(iconEl('relic_' + id, 2));
      chip.appendChild(i);
      names.push((RELICS[id] ? RELICS[id].name : id) + (off ? '(썼어요)' : ''));
    }
    chip.setAttribute('aria-label', `유물: ${names.join(', ')}`);
    chip.setAttribute('role', 'img');
    side.appendChild(chip);
  }
  // 적 변이(35절): 해골 칩 하나에 이름들 — 판 안에서도 무엇이 걸렸는지 보인다(풀이는 일시정지)
  if (muts.length) {
    const chip = document.createElement('span');
    chip.className = 'sp-chip mut-chip';
    chip.appendChild(iconEl('skull', 2));
    chipName(chip, '적 변이');
    const b = document.createElement('b');   // 39.9: 이름 대신 걸린 변이 수(이름·풀이는 일시정지)
    b.textContent = `${muts.length}`;
    chip.appendChild(b);
    chip.setAttribute('aria-label', `적 변이: ${muts.map((id) => MUTATIONS[id].name).join(', ')}`);
    foe.appendChild(chip);
  }
}

/* ---------- 배경 음악 ---------- */
let storyCue = null;   // 장면이 떠 있는 동안의 서사곡(story-bgm.js)
function updateMusic() {
  if (!music) return;
  // 일시정지에서 연 설정·백업 화면은 판 음악을 그대로, 카드는 늘 출발 곡(뒤의 시연 상태를 보지 않는다)
  const fromRun = (mode === 'set' && $('setBack').dataset.back === 'pause') || (mode === 'backup' && $('setBack').dataset.back === 'pause' && $('bkBack').dataset.back === 'set');
  const inRun = mode === 'play' || mode === 'pause' || mode === 'pick' || fromRun;
  // 곡 이름: 'run:지역' · 'boss:지역:등급'(music.js tuneOf) — 지역마다 다른 달리기 곡·조, 정예·대왕 보스는 더 낮고 무겁게
  const L = mode === 'card' ? (lv ? lv.L : 1) : s ? s.L || 1 : 1;
  const bi = Math.max(0, BIOMES.indexOf(s?.endless && (mode !== 'card' || isEndless()) ? screenBiome(s) : campaignBiome(L,s?.mode==='raid'&&mode!=='card'?1:runCycle)));
  const bossOn = mode !== 'card' && s && s.boss && s.boss.hp > 0;
  let want = mode === 'card' || inRun ? (bossOn ? `boss:${bi}:${(mode!=='card'&&s?liveBossTag(s):undefined)??(mode==='card'&&runCycle===2?c02StageTag(L).tag:tagOf(L).tag)}` : `run:${bi}`) : 'title';
  if (!$('scrJoin').hidden) { want = 'join'; if (music.setTempo) music.setTempo(1); }
  if (storyCue) { want = `story:${storyCue}`; if (music.setTempo) music.setTempo(1); }
  if (music.current !== want) music.play(want);
  if (!inRun && music.setTempo) music.setTempo(1);   // 89절: 판 밖 곡은 제 빠르기
  music.setMuffled(!storyCue && $('scrJoin').hidden && (mode === 'pause' || mode === 'pick' || fromRun));   // 멈춘 동안은 먹먹하게(끊지 않는다)
}
/* 음악의 세기를 판에 맞춘다(프레임마다 — 음악은 마디마다 따라온다): 달리기는 무기 단계·병력·가까운 좀비 수, 보스전은 등급·남은 체력·분노.
   보스 체력이 75·50·25%를 지날 때의 깨지는 소리도 여기서(시뮬레이션에는 그 이벤트가 없다 — 소리만) */
let bossQ = 4;
function musicMood() {
  if (!s || attract) return;
  const b = s.boss, q = s.squad;
  if (b && b.hp > 0) {
    const k = b.hp / (b.max || 1);
    const qn = Math.ceil(k * 4);
    if (qn < bossQ) bossQ = qn;
    else if (qn > bossQ) bossQ = qn;
    if (music) { if (music.setTempo) music.setTempo(1); music.setMood(((s.battleTag??tagOf(s.L || 1).tag) === 'super' ? 0.85 : 0.65) + (k < 0.25 ? 0.2 : 0), !!b.enraged); }   // 보스 곡은 제 빠르기(이미 빠르다)
    return;
  }
  bossQ = 4;
  if (!music) return;
  if (music.setTempo) music.setTempo(s.endless && bldOf(s) ? 0.85 + 0.15 * bldSpeed(s.endless.seg) : 1);   // 89절(66.7): 달리기 곡 템포 × (0.85 + 0.15 × 배속) — 빨라지는 것을 듣는다
  let near = 0;
  for (const f of s.foes) if (f.alive && f.z > q.z && f.z - q.z < 30) near++;
  music.setMood(0.2 + 0.2 * Math.min(1, (q.tier | 0) / 3) + 0.25 * Math.min(1, Math.log10(Math.max(1, q.n)) / 3) + 0.35 * Math.min(1, near / 14), false);
}
whenAudio((ctx, bus) => {
  music = createMusic(ctx, bus);
  music.setOn(data.set.music);
  updateMusic();
});

/* ---------- 루프 ---------- */
function frame(now) {
  requestAnimationFrame(frame);
  const dtReal = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  if (s) {
    let scale = 1;
    if (now < slowUntil) scale = slowScale;
    if (tutorial && mode === 'play') scale = Math.min(scale, 0.35);
    if (!attract) { const w = wallT.get(s) || { play: 0, pick: 0 }; if (mode === 'play') w.play += dtReal; else if (mode === 'pick') w.pick += dtReal; wallT.set(s, w); }   // 플레이 기록 v3: 실제로 든 시간(판 · 카드 고르기)
    if (mode === 'play' && !attract && offerOf(s)) openPick();   // 떠 있는 카드(이어하기 등) — 고를 때까지 판은 멈춰 있다
    if ((mode === 'play' && !guideHold) || (attract && !townSceneVisible)) {   // 마을과 그 시설 뒤에서는 자동 시연 전투를 진행하지 않는다
      acc += dtReal * scale;
      let n = 0;
      while (acc >= DT && n < 5) {
        prevZ = s.squad.z;
        const br=brFor(s);
        if(!br||(!attract&&!ownsRun(run?.id))){acc=0;break;}
        const inp=attract||window.__squad.auto?campaignBotInput(s):currentInput();
        br.step({dir:inp.dir??0,...(Number.isFinite(inp.tx)?{tx:inp.tx}:{}),skill:!!inp.skill,
          ...(inp.autoSkill ? {autoSkill:true} : {})});
        if(!br.endless)syncCampaignView(s,br,{events:true});
        skillPressed = false;
        handleEvents(s.ev);
        acc -= DT;
        n++;
        if (mode === 'pick') break;   // 보스 뒤 3택 1이 떴다(남은 틱은 고른 뒤에)
      }
      if (n === 5) acc = 0;
      if (attract && (s.phase === 'won' || s.phase === 'lost') && s.endT > 3) {
        s = campaignScreen(lv, {start:START_N + 2 * upgOf('start'), fire:upgOf('fire'), hero:heroForRun(lv.L,data.cycle)}, {id:'attract',kind:'attract'});
        prevZ = s.squad.z;
        renderer.reset();
      }
      if (mode === 'play') {
        watchTips();
        if ((s.phase === 'run' || s.phase === 'arena') && s.t - lastSaveT >= 3 && s.t > 2) saveRunNow();
        if ((s.phase === 'won' && s.endT > 1.6) || (s.phase === 'lost' && s.endT > 1.2)) finish();
      }
    }
    // 봇(__squad.auto)도 판을 이어 가게: 카드가 뜨고 잠시 뒤 첫 카드
    if (mode === 'pick' && window.__squad.auto && now - pickAt >= PICK_AUTO) choosePick(0);
    battleRewardNotice.update(s,dtReal,mode==='play'&&!guideHold&&!renderer.bossIntroActive&&!renderer.skillIntroActive,!attract&&['play','pause','pick'].includes(mode));
    renderer.draw(s, Math.min(1, acc / DT), dtReal, prevZ);
    if (mode === 'play' || mode === 'pause' || mode === 'pick') { updateHud(); updateHeroUi(); updateSpChips(); }
  } else {
    battleRewardNotice.reset();
    renderer.draw(idleState, 0, dtReal, 0);
  }
  updateTips(now);
  // 프레임이 계속 느리면 저사양으로. 판에 들어오거나 멈췄다 돌아온 뒤 1초(준비·이미지 로딩 끊김)는 세지 않고,
  // 이어지는 플레이 프레임 120개의 중앙값으로 본다 — 몇 번 끊긴 프레임만으로는 바뀌지 않고, 계속 느릴 때만 바뀐다
  if (mode === 'play' && !data.set.low && !autoLow) {
    if (!lowWatch) { lowWatch = true; lowGrace = 1; frameTimes = []; }
    else if (lowGrace > 0) lowGrace -= dtReal;
    else {
      frameTimes.push(dtReal);
      if (frameTimes.length > 120) {
        frameTimes.shift();
        lowSorted.set(frameTimes); lowSorted.sort();
        const med = (lowSorted[59] + lowSorted[60]) / 2;
        if (med > 0.024) { autoLow = true; applySettings(); toast('느려서 저사양 모드로 바꿨어요 · 설정에서 끌 수 있어요', 3000); }
      }
    }
  } else lowWatch = false;
}

/* 상태가 아직 없을 때 그릴 빈 길 */
const idleState = { t: 0, L: 1, squad: { x: 0, z: 0, vz: 0, n: 0, tier: 0, sp: [] }, rows: [], props: [], saws: [], foes: [], spits: [], bullets: [], rockets: [], boss: null, hero: null, phase: 'run' };

let hudCache = '',skillAvoidLevelKey='';
function showHudCoins(amount) {
  $('hudCoins').textContent = compact(amount);
  $('hudCoins').setAttribute('aria-label', `코인 ${amount.toLocaleString('ko')}`);
}
// 출격 카드와 전투는 동일한 현재 판의 목표를 사용한다.
function updateCampaignGoal() {
  const goal=s&&!s.endless&&!s.raid&&!support&&lv?starGoals(par,lv).three:0,goalEl=$('hudGoal');
  const line=s?.raid&&s.breachLimit?s.breachLimit:0;   // 방어전: 방어선을 넘은 적 / 방어 실패가 되는 수
  goalEl.hidden=!goal&&!line;
  goalEl.classList.toggle('danger',!!line&&s.breach>=line*.7);
  if(line){const text=`돌파 ${s.breach??0}/${line}`;if(goalEl.textContent!==text)goalEl.textContent=text;goalEl.classList.remove('met');}
  else if(goal){const text=`★★★ ${goal}명`;if(goalEl.textContent!==text)goalEl.textContent=text;goalEl.classList.toggle('met',s.squad.n>=goal);}
  else goalEl.classList.remove('met');
}
function updateHud() {
  const intro=renderer.bossIntroActive;
  $('hud').classList.toggle('boss-intro',intro);
  $('hud').classList.toggle('live-hud-paused',mode!=='play'||guideHold);
  $('hud').classList.toggle('live-hud-boss-active',!$('bossBar').hidden);
  const region=s.raid?'':screenBiome(s,runCycle).name;
  if(s.endless&&s.boss&&!s.boss.dead)bossSeg={seg:s.endless.seg,mapId:s.mapId};
  if($('hudRegion').textContent!==region)$('hudRegion').textContent=region;
  updateLiveStatus(s,renderer.skillIntroActive);
  const skillKey=s.hero?`${s.hero.id}:${s.hero.lv}:${$('skillLbl').textContent}`:'';
  if(skillKey!==skillAvoidLevelKey){skillAvoidLevelKey=skillKey;syncSkillAvoidRect();}
  updateNearBoss(s,renderer.bossHudAnchor,intro);
  updateRecovery(s,renderer.countHudAnchor);
  updateCampaignGoal();
  updateBossPatternUi();
  const p = s.boss ? 1 : progress(s);
  $('hudBar').style.transform = `scaleX(${p})`;
  const coins = data.coins + s.stats.coins + (s.endless ? s.endless.bank : 0);
  if (coins !== hudCache) { hudCache = coins; showHudCoins(coins); }
  if (s.boss) { const k = `scaleX(${Math.max(0, s.boss.hp) / s.boss.max})`; $('bossFill').style.transform = k; $('bossGhost').style.transform = k; }
  if (mode === 'play') musicMood();
  updateEta();
  updateTime();
}

/* 보스전: 이름 옆에 '닿기까지 n초'(좁은 화면에서는 체력과 패턴을 다음 줄에 둔다).
   3초 이하면 빨갛게 깜빡이고, 맞붙으면 '맞붙었어요!' */
let etaKey = '';
function updateEta() {
  const el = $('bossEta');
  let k = '';
  let text = '';
  let label = '';
  if (s && s.boss && s.boss.hp > 0 && s.phase === 'arena') {
    const eta = bossEtaOf(s);
    if (eta != null) {
      const n = Math.max(0, Math.ceil(eta - 1e-6));
      k = (n <= 3 ? 'soon:' : 'far:') + n;
      text = `닿기까지 ${n}초`;
      label = `보스가 닿기까지 ${n}초`;
    } else if (bossClash(s)) {
      k = 'clash';
      text = '맞붙었어요!';
      label = '보스와 맞붙었어요. 계속 쏘세요';
    }
  }
  if (k === etaKey) return;
  etaKey = k;
  el.hidden = !k;
  if (!k) return;
  $('bossEtaT').textContent = text;
  el.setAttribute('aria-label', label);
  el.classList.toggle('soon', k.startsWith('soon'));
  el.classList.toggle('clash', k === 'clash');
}
function hideEta() {
  etaKey = '';
  $('bossEta').hidden = true;
}

/* ---------- 화면 크기 ---------- */
function syncSkillAvoidRect() {
  const button=$('skillBtn');
  if(button.hidden){renderer.setSkillAvoidRect(null);return;}
  const r=button.getBoundingClientRect(),c=cvs.getBoundingClientRect();
  const toggle=$('skillMode');
  const labels=[...button.querySelectorAll('#skillLbl,.live-hud-level-effect:not([hidden]),.live-hud-leader-lv:not([hidden])'),...(!toggle.hidden?[toggle]:[])].filter(el=>el.getClientRects().length).map(el=>el.getBoundingClientRect());
  const left=Math.min(r.left,...labels.map(x=>x.left))-c.left,top=Math.min(r.top,...labels.map(x=>x.top))-c.top;
  const right=Math.max(r.right,...labels.map(x=>x.right))-c.left,bottom=Math.max(r.bottom,...labels.map(x=>x.bottom))-c.top;
  // Reserve the widest optional gain label and both level badges for rear
  // escorts throughout the fight, even if the text is temporarily hidden.
  renderer.setSkillAvoidRect({left,top,right,bottom,
    escortLeft:Math.min(left,r.right-c.left-Math.min(180,Math.max(0,c.right-c.left-24))),
    escortTop:Math.min(top,r.top-c.top-56),escortRight:right,
    escortBottom:Math.max(bottom,r.bottom-c.top+50)});
}
function syncFormationHudTop() {
  const panel = document.querySelector('#hud .hud-bottom');
  const hud = panel.getBoundingClientRect();
  renderer.setFormationHudTop(hud.height ? hud.top - cvs.getBoundingClientRect().top : null);
}
function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.resize(w, h, window.devicePixelRatio || 1);
  syncSkillAvoidRect();
  syncFormationHudTop();
  // '세로로 돌려 주세요'가 떠 있는 동안 판은 멈춘다
  if (mode === 'play' && getComputedStyle($('rotate')).display !== 'none') pause();
  syncCoinTarget();
}
/* 코인이 날아갈 자리 = 오른쪽 위 코인 표시. HUD가 가려져 있으면 보일 때 다시 잰다 */
function syncCoinTarget() {
  const r = $('hudCoins').getBoundingClientRect();
  if (r.width) renderer.setHudTarget(r.left + 10, r.top + r.height / 2);
}
window.addEventListener('resize', resize);
if (typeof ResizeObserver !== 'undefined')
{
  new ResizeObserver(syncFormationHudTop).observe(document.querySelector('#hud .hud-bottom'));
  new ResizeObserver(syncCoinTarget).observe($('hudCoins'));   // HUD가 처음 보일 때와 금액 폭이 바뀔 때
  // 지원 동료 얼굴은 왼쪽 정보 묶음 바로 아래에 뜬다(칩이 늘면 따라 내려간다)
  new ResizeObserver(() => { const r = $('hudSideL').getBoundingClientRect(); renderer.setSupportFaceTop(!$('hud').hidden && r.top>0 ? r.bottom + 6 : null); }).observe($('hudSideL'));
}
(function watchDpr() {
  if (typeof matchMedia !== 'function') return;
  try {
    matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`).addEventListener('change', () => { resize(); watchDpr(); }, { once: true });
  } catch { /* 옛 브라우저 */ }
})();

/* ---------- 화면 꺼짐 방지 ---------- */
async function requestWake() {
  try {
    if (navigator.wakeLock && !wake) {
      wake = await navigator.wakeLock.request('screen');
      wake.addEventListener('release', () => { wake = null; });
    }
  } catch { wake = null; }
}
function releaseWake() {
  try { if (wake) wake.release(); } catch { /* 무시 */ }
  wake = null;
}

/* ---------- 버튼 ---------- */
function on(id, fn) { $(id).addEventListener('click', (e) => { unlock(); fn(e); }); }
on('btnPlay', () => { if (settlementPending()) { if (!modalOpen()) afterStory(goTitle); return; } tryStart(curProg().cur); });
on('cycPrev', () => { sfx.click(); levelsCycle--; renderLevels(); $('mapScroll').scrollTop=0; });
on('cycNext', () => { sfx.click(); levelsCycle++; renderLevels(); $('mapScroll').scrollTop=0; });
on('btnEndless', () => { if (!modalOpen() && endlessMapOpen()) fieldView.openDawn(); });
on('pickReroll', () => rerollPick());
on('endNext', () => { sfx.click(); mode='title'; if(endingCycle===1)startCycle(2);else { townTalked=true; unlockOwed=false; goTitle(true); } });
on('endEndless', () => { sfx.click(); mode = 'title'; goTitle(); tryEndless(); });
on('endMenu', () => { sfx.click(); goTitle(); });
on('infoOk', () => { sfx.click(); closeInfo(); });
$('infoPop').addEventListener('click', (e) => { if (e.target === $('infoPop')) closeInfo(); });
$('tTag').textContent = LORE.title;   // 93절: 타이틀 한 줄(세계관)
// 긴 이야기는 한 문단씩 넘겨 본다
const storyPage = (pages, i = 0) => notice('숫자부대 이야기', pages[i], i < pages.length - 1
  ? [{ label: '다음', primary: true, fn: () => storyPage(pages, i + 1) }, { label: '닫기' }] : [{ label: '닫기', primary: true }]);
on('setStory', () => { sfx.click(); storyPage(LORE.prologue.split('\n')); });   // 93절
on('setLog', () => { sfx.click(); $('scrLog').querySelector('[data-back]').dataset.back='set'; mode = 'log'; logVer = PATCH.ver; renderLog(); show('scrLog'); armHistory(); });
on('logMore', () => {
  const expand=$('logMore').getAttribute('aria-expanded')!=='true';
  showRecentRuns(expand);
  if(!expand)$('logRecent').scrollIntoView({block:'start'});
});
on('logAll', () => { sfx.click(); logVer = logVer ? '' : PATCH.ver; renderLog(); });
on('logCopy', () => {
  const txt = JSON.stringify(loadLog(), null, 1);
  const done = () => toast(`기록 ${loadLog().length}판을 복사했어요`, 1600);
  try { navigator.clipboard.writeText(txt).then(done, () => { $('logRaw').hidden = false; $('logRaw').value = txt; $('logRaw').select(); }); } catch { $('logRaw').hidden = false; $('logRaw').value = txt; }
});
on('logClear', () => {
  notice('플레이 기록을 지울까요?', '이 기기에 쌓인 기록이 모두 지워져요. 진행(레벨·코인)은 그대로예요.', [
    { label: '지우기', primary: true, fn: () => { diag?.clear(); renderLog(); } },
    { label: '취소' },
  ]);
});
function openVillagePast(back){
  $('scrPast').querySelector('[data-back]').dataset.back=back;
  $('pastHeading').textContent=presettled()?'지난 이야기':'마을 기록';
  story.openPast();
}
on('btnNotes', () => { sfx.click(); mode = 'notes'; renderNotes(); show('scrNotes'); armHistory(); });
on('landingPlay', () => { sfx.click(); enterGame(); });
function openLandingSettings(saveOnly) {
  sfx.click(); landingSaveOnly = saveOnly; mode = 'set';
  $('setBack').dataset.back = 'landing'; renderSet(true); show('scrSet'); armHistory();
}
on('landingSet', () => openLandingSettings(false));
on('landingSave', () => openLandingSettings(true));
on('btnLanding', () => { sfx.click(); goLanding(); });
on('mapSettlement', () => { if (settlementPending() && !modalOpen()) afterStory(goTitle); });
on('btnSet', () => { sfx.click(); mode = 'set'; $('setBack').dataset.back = 'title'; renderSet(true); show('scrSet'); armHistory(); });
for (const b of document.querySelectorAll('[data-back]')) {
  b.addEventListener('click', () => {
    sfx.click();
    const to = b.dataset.back;
    if (to === 'landing') { goLanding(); return; }
    if (to === 'pause') {
      mode = 'pause';
      const label=$('pauseSkill')?.querySelector('strong');
      if(label)label.textContent=data.set.autoSkill?'자동':'수동';
      show('scrPause');
      return;
    }
    if (to === 'result') { mode = 'result'; show('scrResult'); return; }
    if (to === 'set') { mode = 'set'; renderSet(); show('scrSet'); return; }
    if (to === 'levels') { mode = 'levels'; renderLevels(); show('scrLevels'); return; }   // 지난 이야기 · 주민 명부 → 본부
    if (to === 'quests') { fieldView.openBoard(false); return; }
    if (to === 'hero') { mode = 'hero'; renderHero(); show('scrHero'); return; }
    if (to === 'card') { heroPickFromCard = false; backToCard(); return; }
    goTitle();
  });
}
on('btnPause', () => { sfx.click(); pause(); });   // 3택 1 중에도 눌린다(카드 화면은 카드 밖을 눌러도 가로막지 않는다)
on('skillMode', e => {e.stopPropagation();toggleSkillMode();});
on('skillBtn', () => pressSkill());
function pressSkill() {
  if (mode !== 'play') return;
  const h = s && s.hero;
  if (!h || h.act > 0 || guideHold || modalOpen()) return;
  const ready = brFor(s)?.facts().hero?.ready ?? (h.charge >= 1 && h.cd <= 0);
  if (!ready) {
    sfx.deny();
    const btn = $('skillBtn');
    btn.classList.remove('nope');
    void btn.offsetWidth;
    btn.classList.add('nope');
    return;
  }
  skillPressed = true;
}
on('pResume', () => { sfx.click(); resume(); });
/* 처음부터 다시(일시정지): 카드 없이 바로. 방어전은 준비 화면부터. 첫 게이트를 지난 뒤면 진 판으로 센다(3번이면 지원) — 그 전에는 공짜 */
function restartRun(opts = {}) {
  if(!lv||!run)return;
  if(isRaid()){
    // 진 뒤의 재도전과 같은 길: 대장 교체와 강화를 할 수 있는 준비 화면부터 다시 한다
    ownedRunId=null;
    releaseWake();
    raidView.openSheet('units');
    return;
  }
  if(!ownsRun(run.id))return;
  const r=run,endless=isEndless(),level=lv.L,cycle=runCycle,aid=opts.support??support;
  withRunSettlement(async()=>{
    if(r!==run||!ownsRun(r.id))return;
    // 지금 자리를 먼저 확정해야 '첫 게이트를 지났는가'를 맞게 센다
    const saved=saveRunNow(true);
    const ok=saved?await saved:{ok:false};
    if(!ok.ok){toast('저장하지 못해 다시 시작을 멈췄어요.',3000);return;}
    if(!(await abandonRun(r)))return;
    ownedRunId=null;
    if(endless)startEndless({quick:true});
    else startLevel(level,{support:aid,quick:true,cycle});
  });
}
on('pRestart', () => restartRun());
on('pHelp', () => restartRun({ support: Number($('pHelp').dataset.n) || 0 }));
on('pSet', () => { sfx.click(); mode = 'set'; $('setBack').dataset.back = 'pause'; renderSet(true); show('scrSet'); armHistory(); });
on('pSaveQuit', () => {
  sfx.click();
  if (isRaid()) { toast('행렬은 아직 마을 앞에 있어요', 2000); goTitle(); return; }
  const saved=saveRunNow();
  Promise.resolve(saved||{ok:false}).then((r)=>{
    // A failed write can be retried, so the run stays. Without durable storage, or once another tab owns the run, a retry never helps: let the player leave.
    if (!r.ok && ownsRun(run?.id)) {
      toast('저장하지 못했어요. 지금 판은 그대로예요. 다시 시도해 주세요.', 3000);
      return;
    }
    toast(r.ok && storageMode() === 'ok' ? (presettled() ? '저장했어요. 출격 화면에서 이어 할 수 있어요.' : '저장했어요. 출격 화면 또는 마을에서 이어 할 수 있어요.') : '저장하지 못했어요. 마지막으로 저장된 자리부터 이어 할 수 있어요.',2600);
    goTitle();
  });
});
/* 못 본 깬 뒤 장면을 보여 주고 이어서 한다. 저장된 이어 갈 자리(sceneRoute)가 남아 있으면 그것부터 마친다 */
function playDueStory(fn) {
  const route = app.game().app?.sceneRoute?.route;
  if(continueSceneRoute(route?.kind === 'hub' ? () => playDueStory(fn) : undefined))return;
  if (!story.playAfter(fn)) fn();
}
/* 이긴 직후: 깬 뒤 장면 → 합류 장면과 합류 화면을 결과 화면보다 먼저 보여 준다(2026-12-25 사용자 지시).
   결과 화면의 '다음 레벨'과 '마을로'는 이야기를 다 본 뒤에 고르므로, 어느 쪽을 눌러도 이야기가 끼어들거나 밀리지 않는다. */
const storyBeforeResult = () => new Promise((done) => {
  const joins = () => {
    const id = newlyEarned()[0];
    if (id && openJoin(id)) joinAfter = joins; else done();
  };
  playDueStory(joins);
});
/* 최초의 마을. P01 L15(대왕 우락이)를 깨고 정착 장면을 끝내야 열린다 */
function enterFirstTown() {
  townTalked = true; unlockOwed = false;   // 처음 마을에 들어선 자리는 첫 안내가 맡는다 — 마을 장면은 다음 귀환부터
  goTitle(true);
  if (firstVillageUnlocked()) townView.showFirstReturn();
  else toast('정착 시나리오 완료 필요');
}
/* Return only the arena snapshot from this very sortie; the current checkpoint
   must be an ordinary campaign loss after arena entry. A malformed/missing
   snapshot is not a retry candidate and the legacy settlement path remains. */
function bossRetryCheckpoint(r){
  const state=r?.state,entry=r?.bossEntry,b=entry?.battle,end=state?.battle,cfg=b?.config;
  if(!cfg||cfg.runId!==r.id||cfg.mode?.kind!=='campaign'||cfg.mode.level!==r.L||
      cfg.mode.cycle!==(r.cycle||1)||end?.config?.runId!==r.id||end?.config?.mode?.kind!=='campaign'||
      b.clock?.phase!=='arena'||end.clock?.phase!=='lost'||!b.foes?.boss||!end.foes?.boss||
      JSON.stringify(cfg)!==JSON.stringify(end.config))return null;
  return entry;
}
let bossChoiceBusy=false;
async function retryBoss(){
  const choice=resultView,owner=run;
  if(bossChoiceBusy||!choice?.bossLoss||!ownsRun(choice.runId))return;
  // If a loss has already been staged for final settlement, it cannot be rewound.
  const rec=pendingRun(),entry=bossRetryCheckpoint(rec);
  if(!entry){toast('보스전 저장을 읽을 수 없어요. 처음부터 다시 시작할 수 있어요.',3000);return;}
  bossChoiceBusy=true;
  try{
    // Validate/construct via the same restore path used after a normal reload
    // before replacing the terminal checkpoint.
    campaignScreen(lv,campaignOpts(rec),{id:rec.id,cycle:rec.cycle,checkpoint:entry});
    const count=Number.isSafeInteger(rec.bossRetries)&&rec.bossRetries>=0?rec.bossRetries:0;
    const restored={...rec,at:Date.now(),state:entry,bossRetries:Math.min(Number.MAX_SAFE_INTEGER,count+1)};
    const got=await app.checkpoint({kind:'battle',runId:rec.id,source:'campaign',payload:restored,rng:rngOf(entry)});
    if(!got.ok){toast(storageText(got.code),3000);return;}
    if(resultView!==choice||run!==owner||!ownsRun(rec.id))return;
    resultView=null;
    drag.clear();keys.left=keys.right=false;skillPressed=false;
    tipQueue.length=0;tipUntil=0;guideHold=false;$('guide').hidden=true;$('tip').hidden=true;slowUntil=0;
    await resumeOwned({bossRetry:true});
  }catch(error){console.warn('Boss retry restore rejected',error);toast('보스전을 다시 열 수 없어요. 처음부터 다시 시작해 주세요.',3000);}
  finally{bossChoiceBusy=false;}
}
async function finishBossLoss(after){
  const choice=resultView;
  if(bossChoiceBusy||!choice?.bossLoss||!ownsRun(choice.runId))return;
  bossChoiceBusy=true;
  try{
    const got=await app.settle({runId:choice.runId,source:'campaign',payload:choice.bossLoss});
    if(resultView!==choice)return;
    if(!got.ok){
      notice('결과를 아직 저장하지 못했어요',writeFailureText({stored:got.pending===true}),[
        {label:'다시 저장',primary:true,fn:()=>void finishBossLoss(after)}]);
      return;
    }
    choice.bossLoss=null;townTalked=false;
    if(got.value?.coins>0)toast(`출격 종료 · 코인 +${got.value.coins}`,2200);
    after();
  }catch(error){console.warn('Boss loss settlement failed',error);toast('결과를 저장하지 못했어요. 다시 시도해 주세요.',3000);}
  finally{bossChoiceBusy=false;}
}
/* 결과 화면이나 정착 전 홈에서 나갈 때: 승리 직후에 못 본 장면(다시 켠 뒤 등)이 남아 있으면 먼저 보여 주고 이어서 한다 */
const afterStory = (fn) => playDueStory(settlementPending() ? enterFirstTown : fn);
/* 이야기는 결과 화면 앞에서 끝났으므로 곧바로 이동한다. */
function resultToTown() {
  if(resultView?.bossLoss){void finishBossLoss(resultToTown);return;}
  if (resultView?.firstTown) { enterFirstTown(); return; }
  if (resultView?.won && settlementPending()) { afterStory(enterFirstTown); return; }
  if (presettled()) { goLanding(); return; } // 명시적인 뒤로 가기는 지역 선택이 아니라 타이틀
  goTitle(true, false, true);
}
function continueResultLevel(L, opts) {
  rememberMungchiSortie(L, opts);
  afterStory(() => {
    const id = newlyEarned()[0];
    if (id) { sfx.click(); joinAfter = () => tryStart(L, opts); openJoin(id); return; }
    tryStart(L, opts);
  });
}
on('resPrimary', () => {
  if(resultView?.bossLoss){void retryBoss();return;}
  if (isEndless()) { startEndless(); return; }
  if (resultView.firstTown) { sfx.click(); resultToTown(); return; }
  const { won, L } = resultView;
  if (won && L >= cycLevels(resultView.cycle)) {
    // 회차의 끝: 엔딩을 아직 안 봤으면 엔딩, 봤으면 다음 회차의 이어 할 레벨
    sfx.click();
    afterStory(() => { if ((data.endSeen | 0) < runCycle) openEnding(runCycle); else if(runCycle===1)startCycle(2);else goTitle(true); });
    return;
  }
  const next = won ? L + 1 : L;
  // 정착 이후에는 재도전도 출격 준비를 거쳐 정비·강화를 고를 수 있다.
  const opts = won ? { cycle: runCycle, direct: presettled() && !heroCount(data) && !campaignAmmoIds().some(id=>ammoOpenOf(data,id)) } : { quick: presettled(), holdCard: !presettled(), cycle: runCycle };
  continueResultLevel(next, opts);
});
on('resReplay', () => {
  // 별 채우기: 같은 레벨의 출격 준비로(새 영웅이 합류했으면 소개부터)
  const { L } = resultView;
  afterStory(() => {
    const id = newlyEarned()[0];
    if (id) { sfx.click(); joinAfter = () => tryStart(L, { holdCard: true, cycle: runCycle }); openJoin(id); return; }
    tryStart(L, { holdCard: true, cycle: runCycle });
  });
});
on('resFullRetry', () => {
  const chosen=resultView;
  if(chosen?.bossLoss)void finishBossLoss(()=>{
    if(ISOLATED_PROFILE&&chosen.cycle===2)startLevel(chosen.L,{quick:true,cycle:chosen.cycle});
    else continueResultLevel(chosen.L,{quick:presettled(),holdCard:!presettled(),cycle:chosen.cycle});
  });
});
on('resHelp', () => {
  const next=()=>afterStory(() => tryStart(resultView.L, { support: Number($('resHelp').dataset.n) || 0, holdCard: true, cycle: runCycle }));
  if(resultView?.bossLoss)void finishBossLoss(next);else next();
});
on('cardUpg', () => {
  if(mode!=='card'||$('cardUpg').hidden||presettled()||!run) return;
  for (const x of BR.prepNews(data)) if (x.section === 'cardUpg') markTip('new:' + x.id);
  sfx.click();startToken++;mode='upg';upgOnly='';$('upgBack').dataset.back='card';renderUpg();show('scrUpg');armHistory();
});
on('resMenu', () => {
  if ($('resMenu').hidden) return;
  sfx.click();
  resultToTown();
});
on('resBackup', () => { sfx.click(); $('bkBack').dataset.back = 'result'; openBackup('make'); });
on('resumeGo', () => { sfx.click(); resumeRun(); });
on('resumeDrop', () => { sfx.click(); $('resumeConfirm').hidden = false; });
on('resumeDropNo', () => { sfx.click(); $('resumeConfirm').hidden = true; });
on('resumeDropYes', () => { sfx.click(); const r = pendingRun(); if(r)withRunSettlement(async()=>{if(await abandonRun(r))renderTitle();});else renderTitle(); });
// 영웅 칩에 손가락이 닿으면 자동 출발을 멈추고 출격 버튼을 보인다(떼기 전에 출발해 버리지 않게)
$('cardHero').addEventListener('pointerdown', () => { if (mode !== 'card') return; startToken++; $('cardGo').classList.remove('off'); });
on('cardHero', () => {
  sfx.click();
  openLoad();
});
on('cardGo', () => { if (mode === 'card') begin(run && run.mode !== 'endless' ? run.L : run ? 0 : curProg().cur); });
on('joinConfirm', () => { sfx.click(); confirmJoin(); });
on('joinInspect', () => { sfx.click(); setJoinDetails($('joinDetails').hidden); });
on('joinSkip', () => joinPresentation?.skip());
on('joinMotionContinue', () => joinPresentation?.skip());
on('joinMotionFrame', () => joinPresentation?.skip());
on('joinReplay', () => { if (!joinWritePending && $('joinDetails').hidden) void joinPresentation?.play(); });
on('storeChip', () => {
  const full = storageMode() === 'full';
  notice(full ? '저장 공간이 가득 찼어요' : '저장이 꺼져 있어요',
    full ? '저장 공간 부족으로 저장 안 됨\n창을 닫기 전 백업 코드 필요'
      : '브라우저가 저장을 막고 있음\n창을 닫기 전 백업 코드 필요', [
      { label: '백업 코드 만들기', primary: true, fn: () => { $('bkBack').dataset.back = 'title'; openBackup('make'); } },
      { label: '괜찮아요' },
    ]);
});
on('bkMake', () => { sfx.click(); if(app.status==='damaged'){exportDamagedSave();return;} $('bkBack').dataset.back = 'set'; openBackup('make'); });
on('bkEnter', () => { sfx.click(); $('bkBack').dataset.back = 'set'; openBackup('enter'); });
on('bkUndo', () => {
  notice('이전 진행으로 되돌릴까요?', '초기화 · 복구 직전으로 돌아감\n지금 진행도 보관됨', [
    { label: '되돌리기', primary: true, fn: undoImport },
    { label: '취소' },
  ]);
});
on('bkCopy', async () => { if (/^SQD/.test($('bkCode').value) && await copyText($('bkCode').value, $('bkCode'))) markBackedUp(); });
on('bkShare', async () => { try { await navigator.share({ title: '숫자부대 돌격 백업 코드', text: $('bkCode').value }); markBackedUp(); } catch { /* 무시 */ } });
on('bkCheck', () => { sfx.click(); checkImport(); });
on('bkApply', () => { sfx.click(); applyImport(); });
on('setJump', () => {
  $('setDataTitle').scrollIntoView({block:'start'});
  $('bkMake').focus({preventScroll:true});
});
on('saveSlotOther', () => openSaveSlot(freshSave?'original':FRESH_SAVE_SLOT));
on('resetAsk', () => {
  sfx.click(); $('resetAsk').hidden = true; $('resetConfirm').hidden = false;
  $('resetConfirm').scrollIntoView({block:'nearest'});
  $('resetNo').focus({preventScroll:true});
});
on('resetNo', () => { sfx.click(); $('resetAsk').hidden = false; $('resetConfirm').hidden = true; $('resetAsk').focus(); });
on('resetYes', () => {
  if(app.status==='damaged'){if(freshSave)void restartFreshSave();else openSaveSlot(FRESH_SAVE_SLOT);return;}
  if (app.readOnly) { offerTakeover(); return; }
  // 새로 시작(P01): 지금 진행은 이전 백업으로 보관하고 새 lineage로 한 번에 바꾼다(되돌리기 한 번 가능)
  app.startOver({ confirm: 'discard-current-progress' }).then((r) => {
    if (!r.ok) { toast(storageText(r.code), 3000); return; }
    marks.clear();
    clearRaidSettlement(loadRaidSettlement()?.id);
    applySettings();
    sfx.click();
    toast('초기화했어요. 세이브 관리의 되돌리기로 한 번은 살릴 수 있어요.', 3000);
    if ($('setBack').dataset.back === 'landing') goLanding(); else goTitle();
  });
});

function offerDamagedSaveOptions() {
  const buttons = [{ label: '데이터 설정 열기', fn: () => openLandingSettings(true) }];
  if (!freshSave) {
    const resuming = hasFreshSlot();
    const label = resuming ? '새 게임 이어하기' : '새 게임 시작';
    buttons.unshift({ label, primary: true, fn: () => notice(
      resuming ? '새 게임을 이어갈까요?' : '새 게임을 시작할까요?',
      resuming ? '기존 저장은 그대로 두고, 새로 시작했던 진행을 이어가요.' : '기존 저장은 그대로 두고, 별도의 저장으로 처음부터 시작해요.',
      [
        { label, primary: true, fn: () => openSaveSlot(FRESH_SAVE_SLOT) },
        { label: '취소', fn: offerDamagedSaveOptions },
      ],
    ) });
  } else {
    buttons.unshift({ label: '새 게임 시작', primary: true, fn: () => notice('새 게임을 시작할까요?', RESTART_FRESH_TEXT, [
      { label: '새 게임 시작', primary: true, fn: restartFreshSave },
      { label: '취소', fn: offerDamagedSaveOptions },
    ]) });
  }
  buttons.push({ label: '닫기' });
  notice('저장을 읽지 못했어요', freshSave
    ? '백업 코드로 복구하거나\n처음부터 다시 시작'
    : '백업 코드로 복구하거나\n새 게임 시작 (기존 저장 유지)', buttons);
}

/* ---------- 시작 ---------- */
function start() {
  // HUD의 보스 표시도 도트 아이콘으로(글꼴마다 ☠ 모양이 다르다)
  try { const sk = document.querySelector('#hud .skull'); const ic = renderer.icon && renderer.icon('skull', 2); if (sk && ic) { ic.classList.add('pix'); sk.replaceChildren(ic); } } catch { /* 글자 그대로 */ }
  applySettings();
  resize();
  prepBiome(curProg().cur, data.cycle);   // 이어 할 레벨의 지역(첫 화면이 떠 있는 동안)
  goLanding();
  $('bootStatus').hidden = true;
  if (!presettled() && !navigator.connection?.saveData) {
    const warmVillage = () => { if (mode === 'landing') void warmImages([villagePlateImage(),...villageUIImages()]); };
    if (typeof requestIdleCallback === 'function') requestIdleCallback(warmVillage, {timeout:1500});
    else setTimeout(warmVillage, 400);
  }
  const ready = app.status === 'ready' && !app.readOnly;
  // Never start a story or a battle before the player chooses Game Start.
  if (ready && hasTags() && (data.seenSim | 0) < SIM) {
    if (data.maxL > 1) balanceNote = true;
    else act({ type: 'app.marks', seenSim: SIM });
  }
  if (app.status === 'damaged') {
    offerDamagedSaveOptions();
  } else if (app.status === 'incompatible') {
    notice('새 버전에서 저장된 진행이에요', '새로고침 필요\n진행은 그대로 유지', [{ label: '알겠어요', primary: true }]);
  } else if (!app.durable) {
    toast('이 브라우저에서는 진행이 저장되지 않아요. 백업 코드를 만들어 두세요.', 3600);
  }
  last = performance.now();
  requestAnimationFrame(frame);
}

const hot = window.claude && window.claude.hot;
// 개발용 핫 리로드: 진행은 IndexedDB 앱 저장이 정본이라 스냅숏에 싣지 않는다
void warmImages(screenImages($('scrLanding'), { all: true }), true);   // 타이틀 그림은 부팅 안내가 떠 있는 동안 글꼴과 함께 받는다
// 이어볼(또는 첫) 이야기의 그림도 도트 시트보다 먼저 줄 세운다. 그 뒤 이야기는 타이틀이 뜬 뒤 prepareStories가 이어 받는다
if (app.status === 'ready' && !navigator.connection?.saveData) void story.prepare(firstSortie(data) ? [{ kind: 'first' }] : []);
const fontsReady = document.fonts && document.fonts.load ? Promise.race([
  Promise.all([document.fonts.load('40px "Jua"'), document.fonts.ready, renderer.ready || Promise.resolve()]),
  new Promise((r) => setTimeout(r, 1500)),
]).catch(() => {}) : Promise.resolve();
fontsReady.then(() => {
  if (hot && typeof hot.ready === 'function') hot.ready(() => start());
  else start();
});

/* 테스트·디버그용 */
window.__squad = {
  br: brActions, // existing debug/verification surface; production UI shares the callbacks above
  auto: false, get state() { return s; }, set state(v) { s = v; }, get mode() { return mode; }, get data() { return data; },
  startLevel, startEndless, startRaid, radius, UNLOCK, skill() { skillPressed = true; }, pick(i) { choosePick(i); },
  // 충돌 크기 보기: 시뮬레이션이 재는 모양을 그림 위에 그린다(주소에 ?hitbox=1 을 붙여도 켜진다)
  get hitbox() { return renderer.hitbox; }, set hitbox(v) { renderer.setHitbox(v); },
  get info() { return renderer.info; },   // 렌더러 상태(그리는 시간·늦은 굽기 수·아틀라스 페이지·들고 있는 지역 그림 등)
  // 전투 HD 도트 비교(BT-HD04): __squad.hd = false면 예전 도트, true면 HD(고화질에서). 읽으면 불러온·구운 HD 시트. 주소 ?hd=0 은 처음부터 예전 도트만
  get hd() { return renderer.hd; }, set hd(v) { renderer.setHD(v); },
  prepBiome: (id) => renderer.prepBiome(id),   // 그 지역 그림을 쉬는 틈에 굽는다(오래 안 간 지역은 비운다 — 시험용)
  // 시험 표면도 같은 명령 경로를 쓴다(직접 상태 변경 없음 — 돌려주는 것은 명령 결과 Promise)
  deco: { info: () => decoInfo(data), joy: () => joyInfo(data), map: () => dawnMap(data),
    buy: (id) => ownerAct('M05', { type: 'buy-decor', id, expectedCount: decoInfo(data).shop.items.find((x) => x.id === id)?.n ?? 0 }) },
  village: { plaza: () => plazaInfo(data), tap: talkToVisitor, tapPlaza: (id) => ownerAct('N02', { type: 'tap-plaza', id: 'mate:' + id, day: data.town.day | 0 }), bond: (id) => bondInfo(data, id), camp: () => campInfo(data),
    answer: (i) => answerCampNow(i), send: () => sendInfo(data), dispatch: (id, to) => ownerAct('M05', { type: 'dispatch', id: 'mate:' + id, to }), quest: (c, L) => questInfo(data, c, L), notes: () => notesInfo(data), lab: () => labInfo(data),
    choose: (n, id) => ownerAct('M05', { type: 'choose-research', row: n, id }) },
  // 화면 열기·마을로·강화·시설 구매도 화면 버튼이 부르는 함수 그대로(시험 표면 — 새 경로 없음)
  screen: (opens, only) => openBuilding({ opens, only }), title: () => goTitle(),
  upgrade: (type, id) => buyUpgrade(type, id, () => true),
  fort: { build: (id) => purchaseFacility(id, facLv(data, id)) },
  app: { get status() { return app.status; }, get revision() { return app.revision; }, get readOnly() { return app.readOnly; }, active: () => app.active(), game: () => app.game(), commandIds: () => app.commandIds(), receipts: () => app.receipts() },
};
if (hitboxParam) renderer.setHitbox(true);

/* 오프라인 캐시(GitHub Pages에서만 — 미리보기 창 등에서는 조용히 넘어간다) */
if ('serviceWorker' in navigator && location.protocol === 'https:' && /\/squad\/?(index\.html)?$/.test(location.pathname)) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
