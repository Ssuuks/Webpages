import {productImage,PRODUCT_IMAGE_ROLES} from './product-image-art.generated.js';
/* 이야기 화면(STORY.md 3.4 · 6.4 — PLAN.md 단계 2): 대화 상자 · 장 끝 보상 띠 · 본부의 '지난 이야기' · '주민 명부'.
   셈은 chronicle.js(DOM 없음), 장면 원고는 narrative-product.js. 여기는 DOM만 — main.js는 createStoryView에 그리기 도구(얼굴 · 효과음 · 화면 전환)를 넘기고 아래 몇 군데에서 부른다:
   첫 실행(playFirst) · 레벨 카드 앞(playCard) · 이긴 직후 결과 화면 앞(playAfter) · 엔딩 앞(playEnding) · 레벨 카드 한 줄(cardLine) · 본부 버튼(openPast · openRoll).
   판 안(캔버스)에는 글이 없다 — 대화는 판 밖의 DOM 상자에서만 뜬다. */
import {VN_STANDALONE_CG_ART, poseVisual, resolvePoseArt, VN_STILLS} from './vn-pose.js';
import { WHO } from './story.js';
import { MATES, BIOMES } from './roster.js';
import { gravesListed, gravesTotal, lastLine, bandOf, cardLine, rollList, STORY_CYCLES } from './chronicle.js';
import { maxCycle } from './store.js';
import { SCENE_ART, SCENE_CUTS, sceneBackground } from './settlementart.js';
import { worldOf } from './c1.js';
import { PAST_TYPES } from './townview.js';
import { parseVNJSON } from './catalog/narrative-data.js';
import {deviceMotionReduced} from './motion-preference.js';
import { fetchAhead, imagesWarm, mountVN, visualClip, visualImages, visualMotions, warmImages } from './vn-player.js';
import { cueAt } from './story-bgm.js';

const $ = (id) => document.getElementById(id);

// Adopted full-body portraits and existing product illustrations only.
// Occurrence, text, rewards and return routes remain with chronicle/N01/A01.
const VN_PILOTS = {
  prologue: { background: 'p01-dawn', portraits: ['mungchi'], endLabel: '탭해서 출격' },
  join_mungchi: { background: 'p01-pass', portraits: ['mungchi'] },
};
const VN_ART = {
  // Every registered story picture resolves by its short key; adding one needs no edit here.
  ...Object.fromEntries(Object.keys(PRODUCT_IMAGE_ROLES).filter(id=>id.startsWith('product.assets.town.story-'))
    .map(id=>[id.slice('product.assets.town.story-'.length),productImage(id)])),
  ...VN_STANDALONE_CG_ART,
  ...Object.fromEntries([...new Set([
    ...Object.values(SCENE_ART), ...Object.values(SCENE_CUTS).flatMap(cuts => cuts.map(([, key]) => key)),
    'camp', 'prologue-awakening', 'mask',
    'mungchi-bond02-old-photo', 'p06-empty-costume', 'p06-empty-chair', 'p01-settlement-bag', 'moru-bond05-carry', 'p04-drying-cloth', 'p02-village-volunteers',
    'bori-bond05-doodles', 'mungchi-bond02-pose', 'bori-bond02-record',
    'town-plaza', 'town-hq', 'town-campfire', 'procession', 'campfire', 'festival', 'dawn',
  ])].map(key => [key, productImage(`product.assets.town.story-${key}`)])),
  'scene.c1-p01.join.fox.cg.motion-backdrop': productImage('product.art-concepts.br-character.moru-sol.p01-rescue-cg-v01'),
};

// Ordinary C1 story beats share the VN screen; tapes, rewards and C2 retain
// their dedicated legacy views. The chapter selection is presentation only.
function defaultVisual(sc, lines, i) {
  const line = lines[i], who = line.who, background = sc.background ?? (sc.id==='camp-excerpt'?'town-campfire':sc.catalogVisual&&!sc.id.startsWith('narrative-scene:')?undefined:sceneBackground(sc, line));
  const pilot = !sc.catalogVisual && VN_PILOTS[sc.id];
  if (pilot) {
    const portrait = pilot.portraits.includes(who);
    return { background:who === 'cmd' || who === 'sfx' ? undefined : pilot.background,
      actors:portrait ? [{who,slot:'center',art:who}] : [] };
  }
  if (!sc.catalogVisual && sc.id === 'ending1' && i === 0) return {cg:'mask'};
  if (!Object.hasOwn(VN_STILLS, who)) return {background,actors:[]};
  const before = lines[i-1]?.who, after = lines[i+1]?.who;
  const other = [before, after].find(id=>id!==who && Object.hasOwn(VN_STILLS,id));
  // Consecutive dialogue from the actual filtered scene is the only implicit pair.
  const actors = !other ? [{who,slot:'center',art:'clean:'+who}]
    : [who,other].sort().map((id,k)=>({who:id,slot:k?'right':'left',art:'clean:'+id}));
  return {background,actors};
}
const lineVisual = (sc, lines, i) => {
  const line = lines[i];
  return line.visual ? { ...(line.visual.cg || (sc.catalogVisual&&!sc.id.startsWith('narrative-scene:')) ? {} : {background:sceneBackground(sc, line)}), ...line.visual } : defaultVisual(sc, lines, i);
};
const usesVN = sc => !!sc && (sc.excerpt || sc.catalogVisual || Object.hasOwn(VN_PILOTS, sc.id)
  || (!sc.kind && (sc.when?.cycle === 1 || sc.when?.join || sc.when?.guard || sc.when?.firstDefenseSafe)));
const vnArt = key => Object.hasOwn(VN_ART, key) ? VN_ART[key] : resolvePoseArt(key);
// 장면에 들어가기 전: 장면 전체를 SCENE_ART_WAIT까지 기다리고, 첫 그림이 아직이면 FIRST_ART_WAIT까지 더 기다린다.
// 더 늦으면 VN의 '불러오는 중'이 이어받고, 큰 장면의 나머지는 읽는 동안 계속 받는다.
const SCENE_ART_WAIT = 1500, FIRST_ART_WAIT = 3000;
const DECODE_AHEAD = 6;    // 미리 펼쳐 둘 앞쪽 그림 수. 나머지는 내려받기만(장면 최대 25장)
const SCENES_AHEAD = 3;    // 앞 화면에서 미리 볼 장면 수: 첫 장면은 전부, 뒤 장면은 첫 컷만
const hasVNShell = () => typeof HTMLElement !== 'undefined' && $('storyVN') instanceof HTMLElement;

/** 이야기 장면을 재생하고 지난 이야기를 보여 주는 화면을 만든다. */
export function createStoryView(ctx) {
  /* ctx: { data, scene, faceEl(id, scale), petFaceEl(id, scale), sfx, open(modeName, screenId), pop() 마을 주민 수 }
     scene(AR-I-A01 · N01 포트): enqueue(where) · next() · start(id) · finish(id, sessionId, read) · active().
     장면을 보는 순간 N01 start-scene이 '본 것'과 진행 중 장면을 함께 확정하고, 닫을 때 finish가 끝까지 읽음/건너뜀을 확정한다.
     지난 이야기 다시 보기는 아무것도 저장하지 않는다(재열람은 권위가 없다). */
  const D = () => ctx.data();
  const lowMotion = () => !!D().set.low || !!ctx.lowMotion?.();
  const reducedMotion = () => deviceMotionReduced(D().set.ignoreSystemReducedMotion);
  const root = () => $('scrStory');
  let queue = [];          // 다시 보기로 이어서 보여 줄 장면(저장 없음)
  let retry = null;        // 저장 거절 시 같은 작업만 다시 시도 (완료 콜백은 보류)
  let missing = null;      // 표시할 수 없는 장면의 종료가 실패해도 같은 세션으로 재시도
  let pumping = false;     // N01 확정을 기다리는 중(상자가 아직 안 떴어도 열린 것으로 친다)
  let cur = null;          // 지금 장면 { sc, lines, i, replay, noise }
  let after = null;        // 다 끝난 뒤 이어서 할 일
  let firstRecall = false;
  let typing = 0;          // 글자가 나오는 타이머
  let full = '';           // 지금 줄의 온전한 글
  let vn = null;
  function closePilot() {
    if (!vn) return;
    vn.destroy(); vn = null;
    $('storyVN').hidden = true;
    root().classList.remove('story-vn-active');
  }
  function syncPilot() {
    const shell = $('storyVN');
    if (!hasVNShell() || !usesVN(cur?.sc)) { closePilot(); return; }
    if (vn) { vn.render(); return; }
    shell.hidden = false;
    root().classList.add('story-vn-active');
    vn = mountVN(shell, {
      resolve: vnArt,
      name: id => WHO[id]?.name ?? '',
      color: id => id==='cmd'?'#fff0ba':WHO[id]?.color,
      lowMotion,
      reducedMotion,
      transformVisual: poseVisual,
      ...(cur.choice ? {onExit:()=>{if(!pumping)close();},exitLabel:'나중에'} : {}),
      read: () => {
        if (!cur) return null;
        const { sc, lines, i, replay, sessionId } = cur;
        const line = lines[i], pilot = VN_PILOTS[sc.id], back = sc.recall && i === lines.length - 1;
        return { occurrenceId: sc.id, sessionId, cursor:i, length:lines.length, replay, skippable:!cur.choice,
          title: sc.recall ? (back ? '현재 · 피난 캠프' : '회상 · 첫 출격 직전') : sc.title,
          actionLabel: i === lines.length - 1 && !replay ? pilot?.endLabel : undefined,
          frame: { cursor:i, who:line.who, text:line.text, expression:line.expression, type:line.type, framing:line.framing, effects:line.effects, emphasis:line.emphasis, blackout:line.blackout, ...((cur.choice && !cur.choice.done) ? {options:cur.choice.options} : {}), visual:lineVisual(sc, lines, i) } };
      },
      // Upcoming beats of the same scene, for image warm-up only (no state, no options).
      peek: k => {
        const line = cur?.lines[cur.i + k];
        return line ? { cursor:cur.i + k, who:line.who, text:line.text, expression:line.expression, framing:line.framing, visual:lineVisual(cur.sc, cur.lines, cur.i + k) } : null;
      },
      send: cmd => {
        if(cur?.choice){
          if(cmd.type==='choose-scene')return chooseExcerpt(cur,cmd.option);
          if(cur.choice.done && ['advance-scene','complete-scene'].includes(cmd.type)){advanceChoice();return {ok:true};}
          return {ok:false};
        }
        if (cmd.type === 'skip-scene') skip();
        else if (cmd.type === 'advance-scene' || cmd.type === 'complete-scene') return advance() ?? {ok:true};
        else return {ok:false};
        return {ok:true};
      },
    });
  }
  let shown = false;       // 지금 줄이 다 나왔나

  const isOpen = () => pumping || !root().hidden;

  /* 말하는 사람 얼굴: 얼굴이 있으면 그 그림, 없으면 이름 첫 글자 도장 */
  function faceOf(who, scale) {
    const w = WHO[who];
    if (w && w.face === 'hero') return ctx.faceEl(who, scale);
    if (w && w.face === 'pet') return ctx.petFaceEl(who, scale);
    const sp = document.createElement('span');
    sp.className = 'fallback';
    sp.textContent = w && w.name ? w.name[0] : '·';
    sp.style.color = (w && w.color) || '#fff';
    return sp;
  }
  /* 잡음 — 글자를 ▒▓░로(공백 · 부호는 그대로 둔다). 같은 글은 늘 같은 잡음 */
  const NOISE = '▒▓░▒▓▒░▓';
  function scramble(text) {
    let k = 0;
    return Array.from(text).map((ch) => (/[\s.,!?…—“”'"()-]/.test(ch) ? ch : NOISE[(k++ * 7 + ch.charCodeAt(0)) % NOISE.length])).join('');
  }

  /* ---------- 대화 상자 ---------- */
  function stopTyping() { if (typing) { clearInterval(typing); typing = 0; } }
  function setText(text, instant) {
    stopTyping();
    full = text;
    const el = $('storyText');
    if (instant || lowMotion() || reducedMotion() || text.length < 2) { el.textContent = text; shown = true; $('storyNext').hidden = false; return; }
    shown = false;
    $('storyNext').hidden = true;
    const chars = Array.from(text);
    let n = 0;
    const step = Math.max(1, Math.ceil(chars.length / 40));   // 한 줄이 1초 안쪽으로
    el.textContent = '';
    typing = setInterval(() => {
      n = Math.min(chars.length, n + step);
      el.textContent = chars.slice(0, n).join('');
      if (n >= chars.length) { stopTyping(); shown = true; $('storyNext').hidden = false; }
    }, 28);
  }
  function renderLine() {
    const { sc, lines, i } = cur;
    const ln = lines[i];
    const w = WHO[ln.who] || WHO.narr;
    const box = $('storyBox');
    box.className = 'story-box st-' + (w.style || 'say') + (cur.noise ? ' noise' : '') + (ln.fire ? ' story-fire' : '');
    $('storyBand').hidden = true;
    $('storyLine').hidden = false;
    const prologue = sc.id === 'prologue' && sc.recall;
    const back = prologue && i === lines.length - 1;
    root().classList.toggle('story-recall', !!sc.recall && !back);
    const title = sc.grp ? `${sc.grp} · ${sc.title}` : sc.title;
    $('storyTag').textContent = prologue ? (back ? '현재 · 피난 캠프' : '회상 · 첫 출격 직전') : sc.recall ? `회상 · ${sc.title}` : title;
    const face = $('storyFace');
    face.textContent = '';
    face.hidden = !(WHO[ln.who] && w.name);
    if (!face.hidden) face.appendChild(faceOf(ln.who, 2));
    $('storyWho').textContent = w.name || '';
    $('storyWho').style.color = w.color || '';
    const noisy = cur.noise && ln.who !== 'sfx';
    setText(noisy ? scramble(ln.text) : ln.text, noisy || (usesVN(sc) && hasVNShell()));
    const dots = $('storyDots');
    dots.textContent = lines.length <= 14 ? lines.map((_, k) => (k === i ? '●' : '○')).join('') : `${i + 1} / ${lines.length}`;
    $('storyNext').textContent = i >= lines.length - 1 ? (back && !cur.replay ? '탭해서 마을로' : '탭해서 닫아요') : '탭해서 넘겨요 ▶';
    const cue = cueAt(sc, lines, i);
    if (cue) ctx.bgm?.(cue);
    syncPilot();
  }
  function renderBand() {
    closePilot();
    const b = bandOf(cur.sc);
    $('storyBox').className = 'story-box st-band';
    $('storyLine').hidden = true;
    $('storyBand').hidden = false;
    $('storyTag').textContent = cur.sc.grp;
    const el = $('storyBand');
    el.textContent = '';
    const h = document.createElement('div'); h.className = 'band-title'; h.textContent = b.title; el.appendChild(h);
    const ul = document.createElement('ul');
    for (const it of b.items) {
      const li = document.createElement('li');
      const nm = document.createElement('b'); nm.textContent = it.name;
      const wh = document.createElement('span'); wh.textContent = it.where || '';
      li.append(nm, wh);
      ul.appendChild(li);
    }
    el.appendChild(ul);
    stopTyping(); shown = true;
    $('storyDots').textContent = '';
    $('storyNext').hidden = false;
    $('storyNext').textContent = '탭해서 닫아요';
  }
  /* 장면을 시작한다 — 보는 순간 '본 것'으로 적는다(건너뛰어도, 닫아도 다시 안 나온다. 지난 이야기에서 다시 본다) */
  function startScene(sc, replay, sessionId = null, at = 0) {
    const d = D();
    const a = !replay && sessionId ? ctx.scene.active() : null;
    const frozenFrames = a?.sessionId === sessionId && Array.isArray(a?.frames) ? a.frames : null;
    let lines = frozenFrames ?? (sc.catalogVisual || sc.excerpt ? sc.lines : []);
    cur = { sc, lines, i: Math.min(at, Math.max(0, lines.length - 1)), replay, sessionId, choice:sc.choice??null, read: false, noise: false };
    if (!replay && sc.id === 'prologue' && sc.recall) firstRecall = true;
    const art = $('storyIllustration');
    const scene = Object.hasOwn(SCENE_ART, sc.id) ? SCENE_ART[sc.id] : '';
    root().dataset.scene = scene;
    root().classList.toggle('story-tape', sc.kind === 'tape');
    root().classList.remove('story-recall');
    art.hidden = true;
    if (scene && !(usesVN(sc) && hasVNShell())) {
      art.onload = () => { if (root().dataset.scene === scene) art.hidden = false; };
      art.onerror = () => { if (root().dataset.scene === scene) art.hidden = true; };
      art.src = VN_ART[scene];
      if (art.complete && art.naturalWidth) art.hidden = false;
    } else art.removeAttribute('src');
    root().hidden = false;
    if (sc.kind === 'band') renderBand(); else renderLine();
  }
  /* 지금 장면을 확정하고(끝까지 읽음 · 건너뜀) N01 큐의 다음 실행 가능 장면을 연다. 보류 장면은 건너뛰고 마을로 돌아간다 */
  // 저장 실패는 닫기/완료가 아니다. 이미 열린 장면은 현재 줄을 유지하고,
  // enqueue/start 실패에는 같은 이야기 상자에서 다시 시도할 수 있게 한다.
  function showRetry(fn, keepScene = false) {
    closePilot();
    retry = fn;
    stopTyping();
    if (!keepScene) {
      root().dataset.scene = '';
      root().classList.remove('story-recall', 'story-tape');
      $('storyIllustration').hidden = true;
      $('storyBox').className = 'story-box';
      $('storyTag').textContent = '이야기 저장';
      $('storyBand').hidden = true;
      $('storyLine').hidden = false;
      $('storyFace').hidden = true;
      $('storyWho').textContent = '';
      $('storyText').textContent = '이야기를 저장하지 못했어요. 다시 시도해 주세요.';
      $('storyDots').textContent = '';
    } else if (cur && cur.sc.kind !== 'band') {
      $('storyText').textContent = cur.noise && cur.lines[cur.i].who !== 'sfx' ? scramble(full) : full;
    }
    shown = true;
    $('storySkip').hidden = true;
    $('storyNext').hidden = false;
    $('storyNext').textContent = '탭해서 저장 다시 시도';
    root().hidden = false;
  }
  function retryScene() {
    if (!retry || pumping) return;
    const fn = retry;
    retry = null;
    $('storySkip').hidden = false;
    fn();
  }
  let viewGeneration=0;
  let preparing = null, reading = null;   // 미리 받기 · 읽는 장면의 남은 그림을 끊는 손잡이
  function resetView() {
    closePilot();
    reading?.abort();
    stopPreparing();
    viewGeneration++;
    pumping=false;
    stopTyping();
    root().hidden=true;
    cur=null;
    after=null;
    ctx.bgm?.(null);
    missing=null;
    retry=null;
    queue=[];
    firstRecall=false;
    $('storySkip').hidden=false;
  }
  function staleCompletion(r) {
    if(r.code!=='STALE_SCENE')return false;
    resetView();
    ctx.onStale?.();
    return true;
  }
  /* 장면의 그림을 나오는 순서대로: first 여는 컷, lead 처음 보일 그림(검은 컷으로 시작하는 장면이 있다), stills 전체, motions 움직이는 컷 */
  function sceneArt(sc, from = 0) {
    if (!sc?.lines?.length || !usesVN(sc) || !hasVNShell()) return null;
    from = Math.min(from, sc.lines.length - 1);
    const visuals = sc.lines.slice(from).map((line, k) => poseVisual(lineVisual(sc, sc.lines, from + k), line));
    const clip = v => { const r = visualClip(v, vnArt); return typeof r === 'string' ? r : r?.clip; };
    const cuts = visuals.map(v => visualImages(v, vnArt));
    return { first: cuts[0], lead: cuts.find(c => c.length) ?? [], stills: [...new Set(cuts.flat())],
      motions: lowMotion() || reducedMotion() ? [] : [...new Set(visuals.flatMap(v => [...visualMotions(v, vnArt), clip(v)]).filter(Boolean))] };
  }
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  /* 처음 보일 그림을 먼저, 나머지는 그 뒤에. 처음 그림이 늦어도 FIRST_ART_WAIT 뒤에는 나머지를 시작한다.
     signal: 부탁한 화면(미리 받기)이나 장면(읽기)이 끝나면 아직 시작하지 않은 나머지를 버린다 */
  function loadScene(art, signal) {
    const lead = warmImages(art.lead, true);
    return Promise.race([lead, wait(FIRST_ART_WAIT)]).then(() => {
      if (signal.aborted) return lead;
      const near = warmImages(art.stills.slice(0, DECODE_AHEAD));
      const rest = fetchAhead(art.stills.slice(DECODE_AHEAD), signal);
      void fetchAhead(art.motions, signal);
      return Promise.all([lead, near, rest]);
    });
  }
  /* 장면을 열기 직전: 앞 화면에서 다 받아 두었으면 바로 끝난다 */
  function enterArt(sc, from = 0) {
    reading?.abort();
    const art = sceneArt(sc, from);
    if (!art) return null;
    reading = new AbortController();
    const all = loadScene(art, reading.signal), first = warmImages(art.first, true);
    return Promise.race([all, wait(SCENE_ART_WAIT).then(() => Promise.race([first, wait(FIRST_ART_WAIT - SCENE_ART_WAIT)]))]);
  }
  /* 이어보기 때 읽던 장면: 확정된 컷 목록(선택 뒤 덧붙은 컷 포함)을 그대로 쓴다 */
  const activeScene = (sc, a) => (sc && Array.isArray(a?.frames) && a.frames.length ? { ...sc, lines: a.frames } : sc);
  /* 저장 없이 바로 여는 장면(이어보기 · 다시 보기 · 대화)의 공통 입구. 여는 컷의 그림이 이미 있으면 그 자리에서 열고,
     아니면 가림막 뒤에서 기다린다(그동안 isOpen은 참). 기다리는 사이 화면이 초기화되면 열지 않는다 */
  function openScene(sc, replay, sessionId = null, at = 0) {
    const shownScene = sessionId ? activeScene(sc, ctx.scene.active()) : sc;
    const first = sceneArt(shownScene, at)?.first ?? [];
    const ready = enterArt(shownScene, at);
    if (!ready || imagesWarm(first)) { startScene(sc, replay, sessionId, at); return; }
    const generation = viewGeneration, uncover = ctx.cover?.() ?? (() => {});
    closePilot();
    stopTyping();
    root().hidden = true;
    pumping = true;
    void ready.then(() => {
      if (generation !== viewGeneration) return;
      pumping = false;
      startScene(sc, replay, sessionId, at);
    }).finally(uncover);
  }
  /* 앞 화면(타이틀·마을·지역 선택·결과)에서: 다음에 열릴 장면의 그림을 미리 받는다. 조회만 하고 아무것도 확정하지 않는다.
     idle은 다음 쉬는 틈을 기다리고, 그사이 화면이 바뀌었으면 false를 준다 — 계기 하나를 찾는 셈마다 틈을 나눈다 */
  async function prepare(wheres = [], idle = async () => true) {
    stopPreparing();
    const { signal } = preparing = new AbortController();
    const done = new Set();
    let lead = null;   // 바로 다음 장면의 첫 그림: 뒤 장면은 이것이 온 뒤에 받는다
    const load = ids => {
      for (const id of ids) {
        if (!id || done.has(id) || done.size >= SCENES_AHEAD) continue;
        const now = ctx.scene.active?.();
        const sc = ctx.scene.definition?.(id), art = id === now?.occurrenceId ? sceneArt(activeScene(sc, now), now.cursor) : sceneArt(sc);
        if (art && lead) void lead.then(() => { if (!signal.aborted) void warmImages(art.lead); });
        else if (art) { void loadScene(art, signal); lead = Promise.race([warmImages(art.lead, true), wait(FIRST_ART_WAIT)]); }
        done.add(id);
      }
    };
    if (!(await idle()) || signal.aborted || isOpen()) return;
    const now = ctx.scene.active?.();
    load([now && !now.replay ? now.occurrenceId : ctx.scene.next?.()]);
    for (const where of wheres) {
      if (done.size >= SCENES_AHEAD || !(await idle()) || signal.aborted || isOpen()) return;
      load(ctx.scene.ahead?.(where) ?? []);
    }
  }
  /* 미리 받던 화면을 떠났다(출격 등): 줄만 서 있던 그림·영상은 받지 않는다 */
  function stopPreparing() { preparing?.abort(); preparing = null; }
  async function nextScene(read = false, where = null) {
    if (pumping) return;
    const done = cur;
    if (done) done.read = read;
    if (done?.replay || (!done && queue.replay)) {
      if (queue.length) { openScene(queue.shift().sc, true); return; }
      close(); return;
    }
    const generation=viewGeneration;
    // 장면을 확정·저장하는 동안 뒤의 전투/앞 화면이 비치지 않게 덮는다. 놓은 뒤 이어지는 화면이 다시 잡는다.
    const uncover = ctx.cover?.() ?? (() => {});
    closePilot();
    pumping = true;
    stopTyping();
    root().hidden = true;
    cur = null;
    try {
      if (where) {
        const r = await ctx.scene.enqueue(where);
        if(generation!==viewGeneration)return;
        if (!r.ok) { showRetry(() => nextScene(false, where)); return; }
      }
      if (done?.sessionId) {
        const r = await ctx.scene.finish(done.sc.id, done.sessionId, done.read);
        if(generation!==viewGeneration||staleCompletion(r))return;
        if (!r.ok) { cur = done; showRetry(() => nextScene(read), true); return; }
      }
      for (let guard = 0; guard < 64; guard++) {
        if (missing) {
          const r = await ctx.scene.finish(missing.id, missing.sessionId, false);
          if(generation!==viewGeneration||staleCompletion(r))return;
          if (!r.ok) { showRetry(() => nextScene()); return; }
          missing = null;
          continue;
        }
        const id = ctx.scene.next();
        if (!id) break;
        const art = enterArt(ctx.scene.definition?.(id));
        const st = await ctx.scene.start(id);
        if (st.ok && art && generation===viewGeneration) await art;
        if(generation!==viewGeneration)return;
        if (!st.ok) { showRetry(() => nextScene()); return; }
        const sc = ctx.scene.definition?.(id);
        if (!sc) { missing = { id, sessionId: st.sessionId }; continue; }
        startScene(sc, false, st.sessionId);
        return;
      }
    } finally { if(generation===viewGeneration)pumping = false; uncover(); }
    // close() calls the continuation synchronously. Release the lock FIRST,
    // and don't clear it afterwards: the continuation may open another scene.
    close();
  }
  function close() {
    reading?.abort();
    const ephemeral = !!cur?.sc.excerpt;
    const finishedChoice = cur?.choice?.done ? cur.choice : null;
    closePilot();
    stopTyping();
    root().hidden = true;
    cur = null;
    retry = null;
    ctx.bgm?.(null);
    $('storySkip').hidden = false;
    const fn = after;
    const arrived = firstRecall;
    after = null;
    firstRecall = false;
    if (ephemeral) { finishedChoice?.onClosed?.(finishedChoice.done);fn?.();return; }
    if (!ctx.scene.continue?.(fn) && fn) fn();
    if (arrived) ctx.onFirstRecall?.();
  }
  function advance() {
    if (retry) { retryScene(); return; }
    if (!cur || pumping) return;
    if (cur.choice) { if(cur.choice.done)advanceChoice();return; }
    if (!shown && cur.sc.kind !== 'band') { stopTyping(); $('storyText').textContent = cur.noise && cur.lines[cur.i].who !== 'sfx' ? scramble(full) : full; shown = true; $('storyNext').hidden = false; return; }
    ctx.sfx.click();
    if (cur.sc.kind === 'band' || cur.i >= cur.lines.length - 1) { nextScene(true); return; }
    if (cur.replay || !ctx.scene.advance) { cur.i++; renderLine(); return; }
    return advanceCommitted(cur, cur.i);
  }
  async function advanceCommitted(view, cursor) {
    if (pumping || cur !== view || view.i !== cursor) return {ok:false};
    const generation = viewGeneration;
    pumping = true;
    let r;
    try { r = await ctx.scene.advance(view.sc.id, view.sessionId, cursor); }
    catch { r = {ok:false}; }
    finally { if (generation === viewGeneration) pumping = false; }
    if (generation !== viewGeneration || cur !== view) return {ok:false};
    if (!r.ok) {
      if (!staleCompletion(r)) showRetry(() => advanceCommitted(view, cursor), true);
      return r;
    }
    view.i = r.value.cursor;
    renderLine();
    return r;
  }
  /* 건너뛰기: 이 장면을 닫고 다음 장면으로(보상 띠는 건너뛰지 않는다 — 한 장이라 짧다) */
  function skip() {
    if (retry || !cur || pumping) return;
    if (cur.choice) {close();return;}
    ctx.sfx.click();
    nextScene(false);
  }

  /* scenes: narrative-product catalog의 장면 목록. done: 다 끝난 뒤. opt.replay: 지난 이야기에서 다시 보기(본 것으로 다시 적지 않는다). 보여 줄 것이 없으면 false */
  function play(scenes, done, opt = {}) {
    if (!scenes.length || scenes.some(sc=>!sc.catalogVisual&&!sc.excerpt)) return false;
    if (isOpen()) return false;
    queue = scenes.map((sc) => ({ sc }));
    queue.replay = !!opt.replay;
    after = done || null;
    if (queue.replay) { openScene(queue.shift().sc, true); return true; }
    nextScene();
    return true;
  }
  /* N02 already validated access. A replay here has no scene/save/points command. */
  // JSON replay never invokes progression, ownership or reward commands.
  function playJSON(source, {id='vn-preview',title='',offset=0,onEnd}={}) {
    const {frames,camp,bgm}=parseVNJSON(source);
    if(camp){
      if(!Array.isArray(camp.choices)||camp.choices.length!==2)return false;
      const options=camp.choices.map((x,i)=>({id:String(i),text:x.choice||((i+1)+'번째 답변')}));
      return playChoice(title,frames[0],options,async i=>({
        ok:true,text:camp.choices[Number(i)]?.reply||'검수 선택 · 점수 및 저장 변경 없음'
      }),onEnd,bgm);
    }
    if(!Number.isInteger(offset)||offset<0||offset>=frames.length)return false;
    const lines=frames.slice(offset);
    // 중간 컷부터 재생해도 앞 컷에서 바꾼 곡을 이어 간다
    const carried=frames.slice(0,offset+1).findLast(f=>f.bgm)?.bgm;
    if(carried)lines[0]={...lines[0],bgm:carried};
    return play([{id,title,catalogVisual:true,lines,...(bgm?{bgm}:{})}],onEnd,{replay:true});
  }
  function playExcerpt(title, lines, background = 'town-plaza') {
    if (isOpen() || !Array.isArray(lines) || !lines.length || lines.some(x => typeof x?.who !== 'string' || typeof x?.text !== 'string')) return false;
    queue = [];
    after = null;
    openScene({ id: 'bond-excerpt', title, excerpt: true, lines, background }, true);
    return true;
  }
  function playChoice(title, line, options, answer, onClosed, bgm) {
    if (isOpen() || !options.length || typeof answer !== 'function') return false;
    queue=[];
    after=null;
    openScene({id:'camp-excerpt',title,excerpt:true,lines:[line],...(bgm?{bgm}:{}),choice:{options,answer,onClosed,done:null}},false);
    return true;
  }
  function advanceChoice() {
    if (cur.i < cur.lines.length - 1) { cur.i++; renderLine(); }
    else close();
  }
  async function chooseExcerpt(view,id) {
    if(pumping || view.choice.done || !view.choice.options.some(o=>o.id===id))return {ok:false};
    const generation=viewGeneration;
    pumping=true;
    let result;
    try{ result=await view.choice.answer(id); }
    catch{result={ok:false};}
    finally{if(generation===viewGeneration)pumping=false;}
    if(cur!==view||generation!==viewGeneration)return {ok:false};
    if(!result?.ok)return result??{ok:false};
    view.choice.done=result;
    const response = view.lines[0];
    const reply = typeof result.text==='string' ? result.text.trim() : '';
    const gain = Number.isInteger(result.gain) && result.gain>0 ? result.gain : 0;
    // 질문 컷에 지정한 곡은 대답 뒤에도 이어 간다(없으면 장면 곡으로 되돌아간다)
    const cut = response.bgm ? {bgm:response.bgm} : {};
    view.lines = reply ? [{who:result.who||response.who,text:reply,visual:response.visual,...cut}] : [];
    if (gain || !view.lines.length) view.lines.push({who:'narr',type:'center_text',
      text:gain ? `인연 +${gain}` : '대화를 마쳤어요.',visual:{background:'black',actors:[]},...cut});
    view.i=0;
    renderLine();
    return {ok:true};
  }
  /* where에 걸린 장면이 있으면(새로 걸린 것 · N01 큐에 남은 실행 가능 장면) 보여 주고 done을 부른다.
     없으면 false(done은 부르지 않는다 — 부르는 쪽이 이어서 한다). 큐에 넣기는 N01 enqueue 한 번으로 확정한다 */
  function playWhere(where, done) {
    if (isOpen()) return false;
    // 새로고침 · 재접속으로 확정된 진행 중 장면이 남아 있으면 그 장면부터 다시 연다(N01은 진행 중 장면이 있으면 다음 장면을 주지 않는다)
    if (resume(done)) return true;
    const fresh = ctx.scene.upcoming?.(where) === true;
    if (!fresh && !ctx.scene.next()) return false;
    queue = []; queue.replay = false;
    after = done || null;
    nextScene(false, fresh ? where : null);
    return true;
  }
  /* 새로고침 · 재접속: 확정된 진행 중 장면이 있으면 그 자리부터 다시 연다(같은 장면 · 같은 세션) */
  function resume(done) {
    const a = ctx.scene.active();
    if (!a || a.replay || isOpen()) return false;
    // 읽던 도중 업데이트로 장면이 목록에서 빠졌어도, 저장된 제목과 대사로 끝까지 읽게 한다. 못 열면 다음 장면이 모두 막힌다
    const sc = ctx.scene.definition?.(a.occurrenceId)
      ?? (a.frames?.length ? { id: a.occurrenceId, title: a.title, lines: a.frames, catalogVisual: true } : null);
    if (!sc) return false;
    queue = []; queue.replay = false;
    after = done || null;
    openScene(sc, false, a.sessionId, a.cursor);
    return true;
  }

  root().addEventListener('click', (e) => {
    // The VN owns inner clicks; the surround is also tappable on wide screens.
    if (vn) { if (e.target === root()) vn.advance(); return; }
    if (e.target.closest('#storySkip')) skip(); else advance();
  });
  document.addEventListener('keydown', (e) => {
    if (!isOpen()) return;
    if (e.key === ' ' || e.key === 'Enter') { if (vn && e.target.closest?.('#storyVN button')) return; e.preventDefault(); if(vn)vn.advance();else advance(); }
    else if (e.key === 'Escape') { e.preventDefault(); if(!vn?.escape())skip(); }
  });

  /* ---------- 지난 이야기 ---------- */
  let pastType='story';
  function renderPast() {
    const box = $('pastList'), tabs=$('pastTypes')??document.createElement('div');
    if(!tabs.id){tabs.id='pastTypes';tabs.setAttribute('aria-label','이야기 유형');$('pastMeta').before(tabs);}
    box.textContent = ''; tabs.textContent='';
    const groups=ctx.scene.recordGroups(ctx.scene.catalogPast?.() ?? []);
    for(const {id,label} of PAST_TYPES) {
      const tab=document.createElement('button');tab.type='button';tab.className='ssd-tab';
      tab.textContent=label;tab.dataset.pastType=id;tab.setAttribute('aria-pressed',String(pastType===id));
      tab.addEventListener('click',()=>{if(pastType===id)return;ctx.sfx.click();pastType=id;renderPast();tabs.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});});
      tabs.append(tab);
    }
    let count=0;
    for(const group of groups[pastType]??[]) {
      const h=document.createElement('h3');h.textContent=group.title;box.append(h);
      for(const entry of group.entries){
        const sc=ctx.scene.definition?.(entry.id);
        if(!sc?.lines?.length)continue;
        const b=document.createElement('button'); b.type='button'; b.className='btn past-row'; b.dataset.unread=String(!entry.seen); b.textContent=(ctx.scene.recordTitle?.(sc.title,entry.id)??sc.title)+(entry.seen?'':' · 새 이야기');
        b.addEventListener('click',()=>play([sc],()=>{},{replay:true})); box.appendChild(b);count++;
      }
    }
    $('pastMeta').textContent = count ? '지금까지의 이야기 · '+count+'편' : '아직 들려줄 이야기가 없어요.';
    box.parentElement.scrollTop = 0;
  }
  function openPast() { ctx.sfx.click(); renderPast(); ctx.open('past', 'scrPast'); }

  /* ---------- 주민 명부 ---------- */
  let rollCycle = 1;
  const biomeName = (L) => BIOMES[worldOf(L) % BIOMES.length].name;
  function renderRoll() {
    const d = D();
    const tc = Math.min(STORY_CYCLES, maxCycle(d));
    rollCycle = Math.max(1, Math.min(tc, rollCycle));
    $('rollTabs').hidden = tc <= 1;
    $('rollTab1').classList.toggle('on', rollCycle === 1);
    $('rollTab2').classList.toggle('on', rollCycle === 2);
    const list = rollList(d, rollCycle);
    $('rollMeta').textContent = `마을 사람 ${ctx.pop()}명 · 이름 있는 주민 ${list.length}명`;
    const box = $('rollList');
    box.textContent = '';
    let lastCh = 0;
    for (const x of list) {
      const ch = worldOf(x.L) + 1;
      if (ch !== lastCh) { lastCh = ch; const h = document.createElement('h3'); h.textContent = `${ch}장 · ${biomeName(x.L)}`; box.appendChild(h); }
      const card = document.createElement('div');
      card.className = 'roll-card';
      const face = document.createElement('div');
      face.className = 'roll-face';
      face.appendChild(faceOf(x.lead, 1));
      const body = document.createElement('div');
      body.className = 'roll-body';
      const head = document.createElement('div');
      const nm = document.createElement('b'); nm.textContent = x.anon ? `이름 모름 · ‘${x.name}’` : x.name;
      const lvl = document.createElement('span'); lvl.className = 'roll-lv'; lvl.textContent = `레벨 ${x.L}`;
      head.append(nm, lvl);
      const info = document.createElement('div');
      info.className = 'muted';
      info.textContent = `${x.place} · ${x.state} · ${x.way} 깨웠어요(${MATES[x.lead].name}) · ${x.job}`;
      const q = document.createElement('p');
      q.className = 'roll-line';
      q.textContent = `“${x.line}”`;
      body.append(head, info, q);
      card.append(face, body);
      box.appendChild(card);
    }
    if (!list.length) { const p = document.createElement('p'); p.className = 'muted'; p.textContent = '레벨을 처음 깰 때마다 구한 사람 가운데 이름 있는 한 사람이 여기 적혀요.'; box.appendChild(p); }
    // 기억할 이름
    const gb = $('rollGraves');
    gb.textContent = '';
    const gr = gravesListed(d, rollCycle);
    const gh = document.createElement('h3');
    gh.textContent = rollCycle === 1 ? '기억할 이름 — 돌아오지 못한 사람' : `기억할 이름 — 그날 밤의 41명 (${gr.filter((g) => g.name).length}/${gravesTotal(2)})`;
    gb.appendChild(gh);
    if (!gr.length) { const p = document.createElement('p'); p.className = 'muted'; p.textContent = rollCycle === 1 ? '지역의 대왕을 쓰러뜨릴 때, 돌아오지 못한 사람의 이름이 적혀요.' : '2장 대왕을 쓰러뜨릴 때마다 그날 밤 돌아오지 못한 사람의 이름이 적혀요.'; gb.appendChild(p); }
    const ul = document.createElement('ul');
    ul.className = 'grave-list';
    for (const g of gr) {
      const li = document.createElement('li');
      li.textContent = g.name ? `${g.name} — ${g.note}` : g.note;
      ul.appendChild(li);
    }
    const ll = rollCycle === 2 ? lastLine(d) : null;
    if (ll) { const li = document.createElement('li'); li.className = ll.state === 'done' ? 'done' : ''; li.textContent = ll.text; ul.appendChild(li); }
    gb.appendChild(ul);
  }
  function openRoll() { ctx.sfx.click(); renderRoll(); ctx.open('roll', 'scrRoll'); }
  $('rollTab1').addEventListener('click', () => { ctx.sfx.click(); rollCycle = 1; renderRoll(); });
  $('rollTab2').addEventListener('click', () => { ctx.sfx.click(); rollCycle = 2; renderRoll(); });

  return {
    isOpen, prepare, stopPreparing, skip, openPast, openRoll, play, playJSON, playExcerpt, playChoice, resume, playWhere, resetView,
    playFirst: (done) => playWhere({ kind: 'first' }, done),
    playCard: (cycle, L, done) => playWhere({ kind: 'card', cycle, L }, done),
    playAfter: (done, safeVillage = false) => playWhere({ kind: 'after', ...(safeVillage ? { safeVillage: true } : {}) }, done),
    playEnding: (cycle, done) => playWhere({ kind: 'ending', cycle }, done),
    cardLine,
    hasDue: (where) => ctx.scene.upcoming?.(where) === true,
  };
}
