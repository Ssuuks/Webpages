import {deviceMotionQuery, deviceMotionReduced} from './motion-preference.js';
// 마을 · 이야기 배경 · 방어전 화면이 쓰는 그림을 고른다.
import {productImage, PRODUCT_IMAGE_ROLES} from './product-image-art.generated.js';
import {VN_STILLS} from './vn-pose.js';
import {JOIN_ART, JOIN_SCENE_MOTION, joinCrop} from './join-art.js';
const PORTRAIT_SLOTS = ['mungchi', 'bori', 'nabi', 'fox', 'penguin', 'cat', 'sprite', 'newt', 'puppy'];
export const PORTRAITS_SRC = productImage('product.assets.town.portraits');
/* 모래 고개 홈 배경(2026-12-27 사용자 채택, art-concepts/br-town/five-stages): 단계와 하루의 때로 한 장을 고른다.
   노을은 같은 건물이 그려진 B안 노을 원화(V1~V3)를 쓰고, 없는 단계는 불 켜진 밤 그림에 노을빛만 덧입힌다(settlement.css data-glow). */
const DUSK_ART = { v1: 'v1', v2: 'v2', v3: 'v3' };
/** 마을 단계와 때에 맞는 배경 { art: 등록 번호, glow: 노을빛을 덧입힐지 }. */
export function villagePlate({ n, lit }, phase = 'day') {
  const stage = 'v' + n + (n === 2 && lit ? '-power' : '');
  const painted = phase === 'dusk' && DUSK_ART[stage];
  return { art: 'product.assets.town.' + (painted || `home-${stage}-${phase === 'night' || phase === 'dusk' ? 'night' : 'day'}`), glow: phase === 'dusk' && !painted };
}
// Existing SSD icon slots: four bottom tabs and three upgrade rows. Use the
// product registry, never substitute a separate icon library or duplicate asset.
export const VILLAGE_UI_ART = Object.freeze([
  'icon-site-village-v01','icon-site-headquarters-v01','icon-site-training-v01','icon-menu-campfire',
  'icon-roster-group-v01','icon-battle-attack','icon-wallet-coins-v01',
].map(id=>productImage('product.assets.ui.icons.'+id)));

/** 저사양은 늘 정지. 기기 동작 감소는 동료 모션 항상 재생(기본 켜짐)이 켜져 있으면 예외. */
export const heroStillPolicy = ({ low = false, autoLow = false, reduce = false, override = false } = {}) =>
  !!(low || autoLow || (reduce && !override));

/* 영웅 모션(#707 상반신 · 모닥불 전신): 모션의 첫 프레임인 정지 컷을 먼저 놓고, 보이는 한 장만 모션으로 바꿔 끊기지 않게 잇는다.
   저사양 · 동작 줄이기 · 불러오기 실패에는 정지 컷이 그대로 남는다. 같은 그림을 다시 부르면 처음부터 다시 재생하지 않는다. */
const BUST_MOODS = ['base', 'happy', 'sad', 'serious'];
/* 원본에서 머리 위에 빈 칸(높이 비율). 화면마다 머리 높이를 맞추는 데 쓴다(ssd7.css .bust) */
export const BUST_TOP = {
  mungchi: [.14, .12, .1, .08], fox: [.24, .14, .21, .21], bori: [.17, .13, .11, .22], nabi: [.21, .27, .17, .22],
  penguin: [.13, .13, .09, .1], cat: [.12, .11, .12, .12], sprite: [.17, .16, .16, .09], newt: [.16, .15, .13, .15],
  puppy: [.12, .11, .13, .13], eutteum: [.08, .09, .1, .09], click: [.16, .17, .13, .1],
};
/* 원본에서 몸통(목과 두 어깨)의 가운데(너비 비율). 망토 · 소품 때문에 그림의 가운데와 달라, 가운데 세우는 화면은 이 값을 화면 가운데에 맞춘다 */
export const BUST_X = {
  mungchi: [.6, .69, .7, .67], fox: [.55, .6, .61, .58], bori: [.51, .51, .54, .49], nabi: [.54, .53, .49, .56],
  penguin: [.51, .4, .52, .48], cat: [.45, .31, .5, .48], sprite: [.55, .54, .64, .6], newt: [.52, .48, .49, .49],
  puppy: [.54, .57, .54, .56], eutteum: [.48, .58, .45, .48], click: [.53, .56, .47, .48],
};
const MOTION_WAIT = 250;   // 동료를 빠르게 넘기는 동안에는 큰 모션을 받지 않는다
const motionSeen = new Map();   // 받은 모션(id → 그림). 최근 것만 들고 있어 다시 고르면 정지 컷 없이 바로 이어진다
const MOTION_KEEP = 12;
/* 숨은 탭 · 떠난 화면의 그림은 받지 않는다. 실제로 화면에 나온 그림만 기다린 시간 뒤에 모션을 시작하고, 숨으면 취소하고 다시 나오면 다시 잰다 */
const motionWaiting = new WeakMap();   // 그림 요소 → { start, timer }
let motionWatch = null;
const watchMotions = () => typeof IntersectionObserver === 'function' ? new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    const job = motionWaiting.get(target);
    if (!job) continue;
    if (!target.isConnected) { disposeMotion(target); continue; }
    clearTimeout(job.timer);
    if (isIntersecting) job.timer = setTimeout(() => {
      if (motionWaiting.get(target) !== job) return;
      if (!target.isConnected) { disposeMotion(target); return; }
      stopWaiting(target); job.start();
    }, MOTION_WAIT);
  }
}) : null;
function stopWaiting(img) {
  clearTimeout(motionWaiting.get(img)?.timer);
  motionWaiting.delete(img);
  motionWatch?.unobserve(img);
}
/** 화면에서 없앨 그림: 관찰과 지연 요청을 정리한다. */
export function disposeMotion(img) {
  stopWaiting(img);
  delete img.dataset.motion;
}
/** 그림 요소에 상반신을 그린다. 그릴 그림이 없으면 숨기고 false. */
export function paintBust(img, id, mood = 'base', still = () => false) {
  if (!paintMotion(img, `product.bust.${id}.${mood}`, still)) return false;
  img.classList.add('bust');
  img.style.setProperty('--bust-top', BUST_TOP[id][BUST_MOODS.indexOf(mood)]);
  img.style.setProperty('--bust-x', BUST_X[id][BUST_MOODS.indexOf(mood)]);
  return true;
}
/** 모닥불의 선택한 동료 전신을 그린다. */
export const paintCamp = (img, id, mood = 'base', still) => paintMotion(img, `product.campfire.${id}.${mood}`, still);
/** 모닥불 동료의 표정: 할 이야기가 있으면 대표 동작, 오늘 이야기를 나눴으면 기쁨, 밤 행렬 경보면 진지. */
export const campMood = ({ story = false, talked = false, alarm = false } = {}) =>
  story ? 'signature' : talked ? 'happy' : alarm ? 'serious' : 'base';
function paintMotion(img, key, still = () => false) {
  const poster = PRODUCT_IMAGE_ROLES[key + '.still'], motion = PRODUCT_IMAGE_ROLES[key + '.motion'];
  img.hidden = !poster;
  if (!poster) { disposeMotion(img); img.removeAttribute('src'); return false; }
  const frozen = still();
  if (img.dataset.motion === key && !frozen) return true;
  stopWaiting(img);
  img.dataset.motion = key;
  img.alt = '';
  // 이미 본 모션은 반복 중간부터 나온다. 첫 프레임인 정지 컷을 거치면 오히려 튀므로 바로 보인다
  if (!frozen && motionSeen.has(key)) { img.src = motion; return true; }
  img.src = poster;
  const forget = () => { if (img.dataset.motion === key) delete img.dataset.motion; };   // 표시를 지워야 다음에 그릴 때 다시 시도한다
  if (frozen || !motion) { forget(); return true; }
  const start = async () => {
    if (still() || !await loadMotion(key, motion)) forget();
    else if (img.dataset.motion === key) { if (still()) forget(); else img.src = motion; }
  };
  motionWaiting.set(img, { start, timer: 0 });
  motionWatch ??= watchMotions();
  motionWatch?.observe(img);
  return true;
}
/* 모션 한 장을 받는다 */
function loadMotion(key, motion, priority = 'auto') {
  return new Promise((resolve) => {
    const moving = new Image();
    moving.decoding = 'async';
    moving.fetchPriority = priority;
    moving.onload = () => {
      motionSeen.delete(key); motionSeen.set(key, moving);
      if (motionSeen.size > MOTION_KEEP) motionSeen.delete(motionSeen.keys().next().value);
      resolve(true);
    };
    moving.onerror = () => resolve(false);
    moving.src = motion;
  });
}
/** 곧 보일 표정의 모션을 한 장씩 미리 받는다. 멈춰야 하거나(still) 필요 없어지면(live) 남은 것은 받지 않는다. */
export async function warmBusts(id, moods, still = () => false, live = () => true) {
  for (const mood of moods) {
    const key = `product.bust.${id}.${mood}`, motion = PRODUCT_IMAGE_ROLES[key + '.motion'];
    if (!motion || motionSeen.has(key)) continue;
    if (still() || !live() || !await loadMotion(key, motion, 'low')) return;
  }
}

// Background keys resolve to assets/town/story-<key>.webp.
export const SCENE_ART = {
  prologue: 'camp',
  join_mungchi: 'p01-pass',
  br_fox_discover: 'p01-rest-stop',
  join_fox: 'p01-rest-stop',
  br_infirmary_approach: 'p01-pass',
  br_bori_discover: 'p01-infirmary',
  join_bori: 'p01-infirmary',
  br_urak_standoff: 'p01-shuttle',
  dawn1_1: 'p01-shuttle',
  raid_form: 'town-yard-fire',
  br_p02_chief: 'town-yard',
  br_penguin_discover: 'p02-comms',
  join_penguin: 'p02-comms',
  join_nabi: 'p02-watchtower',
  dawn1_2: 'p02-outskirts',
  join_cat: 'p03-office',
  br_p03_houses: 'p03-home',
  br_p03_open_road: 'p03-street',
  dawn1_3: 'p03-open-road',
  join_sprite: 'p04-forest',
  join_newt: 'p05-valley',
  dawn1_5: 'p05-plant',
  join_puppy: 'p06-entrance',
  br_p06_park_entry: 'p06-entrance',
  confession: 'town-campfire',
  br_p06_empty_costume: 'p06-plaza',
  ending1: 'p06-reopened',
  'narrative-scene:br_p03_city_entry': 'town-camp-soup',
  'narrative-scene:br_p04_forest_entry': 'p04-forest',
  'narrative-scene:br_p05_volcano_entry': 'town-lane-outage',
  prologue2: 'festival',
  ending2: 'dawn',
};
// Cut at the original manuscript line index, before optional lines are filtered.
export const SCENE_CUTS = {
  join_fox: [[2, 'p01-rest-interior']],
  br_infirmary_approach: [[3, 'p01-infirmary']],
  dawn1_1: [[2, 'p01-dawn'], [5, 'town-first-site']],
  dawn1_2: [[3, 'p02-dawn'], [4, 'p02-comms']],
  dawn1_3: [[8, 'p03-archive'], [17, 'p03-open-road']],
  'narrative-scene:br_p04_forest_entry': [[4, 'p04-deep']],
  join_newt: [[1, 'p05-workshop']],
  dawn1_5: [[3, 'p05-control'], [5, 'town-lit'], [8, 'p06-entrance'], [9, 'town-lit']],
  ending1: [[6, 'town-lit']],
};
/** 장면의 이 대사에서 보여 줄 배경 이름. */
export function sceneBackground(sc, line) {
  const cuts = SCENE_CUTS[sc.id] ?? [];
  const index = sc.lines?.findIndex(x => x.text === line?.text) ?? -1;
  let key = SCENE_ART[sc.id];
  for (const [at, next] of cuts) if (index >= at) key = next;
  return key;
}
export const RAID_BACKDROP = productImage('product.assets.town.story-procession');
export const RAID_GATES = productImage('product.assets.town.scene-gates');
/** 방어전 문 그림에서 단계별로 잘라 쓸 자리. */
export const raidGateTile = (tier) => [tier * 224, 0, 224, 174];

/** 방어시설 상태를 적은 작은 표시를 만든다. */
export function defenseBadge(state, label) {
  const badge = document.createElement('span');
  badge.className = 'defense-status';
  badge.dataset.state = state;
  badge.textContent = label;
  return badge;
}

/** 동료 얼굴 그림 칸을 만든다(불러오기 전이나 실패하면 대신할 그림). */
export function paintedPortrait(id, size, fallback) {
  const slot = PORTRAIT_SLOTS.indexOf(id);
  if (slot < 0) return fallback;
  const frame = document.createElement('span');
  frame.className = 'painted-face';
  frame.style.setProperty('--portrait-size', `${Math.max(1, size) * 32}px`);
  const picture = new Image();
  picture.alt = '';
  picture.decoding = 'async';
  picture.hidden = true;
  picture.style.left = `${-(slot % 3) * 100}%`;
  picture.style.top = `${-Math.floor(slot / 3) * 100}%`;
  picture.onload = () => { fallback.remove(); picture.hidden = false; };
  frame.append(fallback, picture);
  picture.src = PORTRAITS_SRC;
  return frame;
}

// Top/right/bottom/left insets on the current approved VN stills. Small icons only.
const FORMATION_HEAD_INSETS = Object.freeze({
  mungchi: '8.2% 33.9% 70.9% 34.7%',
  fox: '0% 37.2% 78% 26.4%',
  bori: '0% 29.8% 76.4% 26.4%',
  nabi: '0% 27.5% 76.4% 29.4%',
  penguin: '0% 34.7% 76.9% 30.6%',
  cat: '0% 37.2% 79.7% 33.1%',
  sprite: '0% 33.9% 76.9% 26.4%',
  newt: '2.7% 31.4% 74.2% 33.9%',
  puppy: '0% 28.9% 75.3% 27.3%',
  eutteum: '1.6% 17.4% 69.8% 26.4%',
  click: '2.2% 32.2% 74.2% 32.2%',
});

/* 대사 옆 얼굴 — 승인된 VN 전신에서 얼굴만 보인다. 동료는 편성 얼굴과 같은 자리, 주민은 [x, y, 한 변](1024×1536 기준). */
const SPEAKER_ART = Object.freeze({ folk: 'resident' });
const SPEAKER_CROPS = Object.freeze({ resident: [393, 33, 254] });
function speakerFace(who) {
  const id = SPEAKER_ART[who] ?? who;
  const crop = SPEAKER_CROPS[id], inset = FORMATION_HEAD_INSETS[id];
  if (!Object.hasOwn(VN_STILLS, id) || (!crop && !inset)) return null;
  const frame = document.createElement('span');
  frame.className = 'speaker-face';
  const img = document.createElement('img');
  img.alt = ''; img.decoding = 'async'; img.hidden = true;
  img.onload = () => {
    const W = img.naturalWidth, H = img.naturalHeight;
    let box;
    if (crop) box = [crop[0] / 1024 * W, crop[1] / 1536 * H, crop[2] / 1024 * W, crop[2] / 1536 * H];
    else {
      const [t, r, b, l] = inset.split(' ').map((v) => parseFloat(v) / 100);
      box = [l * W, t * H, (1 - l - r) * W, (1 - t - b) * H];
    }
    // object-view-box가 없는 브라우저(사파리)에서도 같은 자리: 정사각 틀에 상자를 꽉 채운다
    const k = 100 / Math.min(box[2], box[3]);
    img.style.width = `${W * k}%`; img.style.height = `${H * k}%`;
    img.style.left = `${50 - (box[0] + box[2] / 2) * k}%`;
    img.style.top = `${-box[1] * k}%`;
    img.hidden = false;
  };
  img.onerror = () => { frame.remove(); };
  frame.append(img);
  img.src = VN_STILLS[id];
  return frame;
}
/* 대사 한 줄: 얼굴 · 이름 · 말. 그림이 없는 화자는 이름과 말만 */
export function speakerLine(el, line, name = '', withFace = true) {
  el.textContent = '';
  el.hidden = !line;
  if (!line) return;
  const face = withFace && speakerFace(line.who);
  const words = document.createElement('span');
  words.className = 'speaker-words';
  const b = document.createElement('b');
  b.textContent = name;
  words.append(b, line.text);
  if (face) el.append(face, words); else el.append(words);
}
/* 방어 화면 안내 인물: 말하는 사람이 합류한 영웅이면 상반신을 세우고, 주민이면 얼굴과 대사만 */
export function guideLine(el, bust, line, name, { joined = false, still } = {}) {
  const shown = !!line && joined && paintBust(bust, line.who, line.mood, still);
  bust.hidden = !shown;
  if (!shown) disposeMotion(bust);
  bust.parentElement?.toggleAttribute('data-bust', shown);
  speakerLine(el, line, name, !shown);
}
/* 방어 결과: 말하는 영웅을 세우고, 주민이 말하면 그 판을 맡은 영웅(actor)을 승패 표정으로 세운다 */
export function resultGuide(el, bust, line, name, { joined = false, actor = '', won = false, still } = {}) {
  const who = joined ? line.who : actor;
  bust.hidden = !(who && paintBust(bust, who, (joined && line.mood) || (won ? 'happy' : 'sad'), still));
  if (bust.hidden) disposeMotion(bust);
  speakerLine(el, line, name, bust.hidden || who !== line.who);
}
/* '결과 — 덧붙이는 말'을 두 줄로: 앞은 그대로, 뒤는 아래 작은 줄 */
export function dashText(el, text) {
  const [main, ...rest] = String(text).split(' — ');
  el.textContent = main;
  for (const more of rest) {
    const s = document.createElement('span');
    s.className = 'line-sub';
    s.textContent = more;
    el.append(s);
  }
  return el;
}

let activeFormationMotion = null;
function formationClip(id) {
  const scene=JOIN_SCENE_MOTION[id];
  if(scene)return scene;
  const art=JOIN_ART[id];
  if(!art?.motion)return null;
  return {clip:art.motion,cut:joinCrop(art.motionWidth,art.motionHeight).bottom/art.motionHeight,durationMs:art.durationMs};
}

/** Same approved still for both formation screens; optional explicit play only in the detail pane. */
export function formationPortrait(id, size, fallback, {detail=false,motion=true,ignoreDeviceMotion=()=>false,name=id}={}) {
  const src=Object.hasOwn(VN_STILLS,id)?VN_STILLS[id]:null;
  if(!src)return fallback;
  const clip=detail&&motion?formationClip(id):null;
  const reduced=clip?deviceMotionQuery():null;
  const isReduced=()=>deviceMotionReduced(ignoreDeviceMotion(),!!reduced?.matches);
  const playable=clip&&!isReduced();
  const frame=document.createElement(playable?'button':'span');
  frame.className='formation-face'+(detail?' formation-face--detail':'');
  frame.style.setProperty('--formation-size',size>1?'48px':'32px');
  const still=document.createElement('img');
  const inset = detail ? null : FORMATION_HEAD_INSETS[id];
  if (inset) {
    still.className = 'formation-face-head';
    still.style.objectViewBox = 'inset(' + inset + ')';
  }
  still.alt='';still.decoding='async';still.hidden=true;
  still.onload=()=>{still.hidden=false;fallback.remove();};
  frame.append(fallback,still);still.src=src;
  if(!playable)return frame;
  frame.type='button';
  frame.classList.add('formation-face--playable');
  const label=name+' 합류 영상 재생';
  frame.setAttribute('aria-label',label);
  const mark=document.createElement('span');
  mark.className='formation-face-play';mark.setAttribute('aria-hidden','true');mark.textContent='▶';
  frame.append(mark);
  frame.addEventListener('click',async()=>{
    if(isReduced()||document.hidden)return;
    if(activeFormationMotion?.frame===frame){activeFormationMotion.stop();return;}
    activeFormationMotion?.stop();
    const shell=frame.closest('#scrHero'), controller=new AbortController();
    let url=null,video=null,timer=null,disposed=false;
    const observer=new MutationObserver(()=>{if(!frame.isConnected||shell?.hidden)stop();});
    function stop(){
      if(disposed)return;
      disposed=true;controller.abort();clearTimeout(timer);observer.disconnect();
      reduced?.removeEventListener?.('change',onReduced);
      document.removeEventListener('visibilitychange',onVisibility);
      video?.remove();if(url)URL.revokeObjectURL(url);
      frame.classList.remove('formation-face--playing');frame.setAttribute('aria-label',label);
      if(activeFormationMotion?.frame===frame)activeFormationMotion=null;
    }
    function onReduced(){if(isReduced())stop();}
    function onVisibility(){if(document.hidden)stop();}
    activeFormationMotion={frame,stop};frame.classList.add('formation-face--playing');
    frame.setAttribute('aria-label',name+' 합류 영상 정지');
    if(shell)observer.observe(shell,{attributes:true,attributeFilter:['hidden'],childList:true,subtree:true});
    reduced?.addEventListener?.('change',onReduced);
    document.addEventListener('visibilitychange',onVisibility);
    timer=setTimeout(stop,8000);
    try {
      const res=await fetch(clip.clip,{signal:controller.signal});
      if(!res.ok)throw Error('motion load failed');
      const blob=await res.blob();
      if(disposed||!frame.isConnected||shell?.hidden||isReduced()){stop();return;}
      url=URL.createObjectURL(blob);
      video=document.createElement('img');video.alt='';video.className='formation-face-motion';video.hidden=true;
      if(clip.cut)video.style.objectViewBox='inset(0 0 '+(100*clip.cut)+'% 0)';
      video.onerror=stop;
      video.onload=()=>{if(disposed)return;video.hidden=false;clearTimeout(timer);timer=setTimeout(stop,clip.durationMs);};
      frame.append(video);video.src=url;
    } catch {stop();}
  });
  return frame;
}
