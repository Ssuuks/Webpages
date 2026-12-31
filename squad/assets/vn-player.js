/* 그림 미리 받기 · 디코딩: 화면에 붙이기 전에 준비해 두면 이야기 배경·마을 원화가 늦게 뜨지 않는다.
   같은 주소는 한 번만 받고, 최근 KEEP장만 붙잡아 둔다(오래된 것은 브라우저가 알아서 놓는다).
   실패한 주소는 기억하지 않는다 — 다음에 다시 시도한다. 엔진·저장과 무관한 표현 계층 도우미.
   vn-player.js는 검수용 단독 HTML에 그대로 들어가므로(import 없음) 여기에 둔다. 마을(main.js)도 같은 것을 쓴다. */
const KEEP = 16;
const held = new Map();

/* urgent: 지금 화면이 기다리는 그림. 먼저 줄 선 도트 시트·미리 받기보다 앞에서 받는다 */
export function warmImage(src, urgent = false) {
  if (!src || typeof src !== 'string' || typeof Image !== 'function') return Promise.resolve(false);
  const hit = held.get(src);
  if (hit) {
    held.delete(src); held.set(src, hit);
    // 이미 줄 선 그림은 fetchPriority를 바꿔도 순서가 그대로다. 같은 주소를 급하게 한 번 더 부르면 브라우저가 그 요청을 앞으로 당긴다(내려받기는 한 번)
    if (urgent === true && !hit.done && !hit.urgent) { hit.urgent = new Image(); hit.urgent.fetchPriority = 'high'; hit.urgent.src = src; }
    return hit.ready;
  }
  const img = new Image();
  img.decoding = 'async';
  if (urgent === true) img.fetchPriority = 'high';   // src보다 먼저 정해야 듣는다
  const loaded = new Promise((resolve) => { img.onload = () => resolve(true); img.onerror = () => resolve(false); });
  img.src = src;
  const ready = (typeof img.decode === 'function' ? img.decode().then(() => true, () => loaded) : loaded)
    .then(ok => { if (!ok && held.get(src)?.img === img) held.delete(src); return ok; });
  const entry = { img, ready, done: false, urgent: urgent === true };
  ready.then(() => { entry.done = true; entry.urgent = true; });
  held.set(src, entry);
  while (held.size > KEEP) held.delete(held.keys().next().value);
  return ready;
}

/* 이미 받아 디코딩까지 끝난 그림들인가 — 그렇다면 기다리는 화면을 띄우지 않는다 */
export const imagesWarm = (srcs) => (srcs || []).every((src) => held.get(src)?.done);
/** 이야기에 쓸 그림들을 미리 받아 펼쳐 둔다. */
export const warmImages = (srcs, urgent = false) => Promise.all([...new Set((srcs || []).filter(Boolean))].map((src) => warmImage(src, urgent)));

/* 내려받기만 먼저(디코딩은 볼 때): 큰 장면 전체를 메모리에 펼치지 않고 브라우저 캐시에 넣어 둔다.
   낮은 우선순위로 몇 장씩만 받고, 같은 주소는 한 번만 — 실패하면 잊어서 다음에 다시 시도한다.
   signal: 부탁한 화면이 떠나면 끊는다. 아직 줄만 선 것은 버리고(다른 화면도 부탁했으면 남긴다), 이미 받는 중인 것은 마저 받는다 */
const AHEAD_LANES = 3;
const ahead = new Map(), aheadQueue = [];
let aheadBusy = 0;
function pumpAhead() {
  while (aheadBusy < AHEAD_LANES && aheadQueue.length) {
    const entry = aheadQueue.shift(), { src, done, signals } = entry;
    if (signals.every((s) => s?.aborted)) { ahead.delete(src); done(false); continue; }
    // Once started, the fetch finishes regardless of navigation. Drop all requesters
    // now so a cached result never retains a screen's AbortSignal.
    entry.signals = null;
    aheadBusy++;
    fetch(src, { priority: 'low' }).then((r) => (r.ok ? r.blob().then(() => true) : false)).catch(() => false)
      .then((ok) => { aheadBusy--; if (!ok) ahead.delete(src); done(ok); pumpAhead(); });
  }
}
/** 앞으로 나올 그림들을 급하지 않게 차례로 받아 둔다. */
export function fetchAhead(srcs, signal = null) {
  if (typeof fetch !== 'function' || signal?.aborted) return Promise.resolve([]);
  const all = [...new Set((srcs || []).filter(Boolean))].map((src) => {
    if (held.has(src)) return held.get(src).ready;
    const hit = ahead.get(src);
    if (hit) { hit.signals?.push(signal); return hit.ready; }
    const entry = { src, signals: [signal] };
    entry.ready = new Promise((done) => { entry.done = done; });
    ahead.set(src, entry); aheadQueue.push(entry);
    return entry.ready;
  });
  pumpAhead();
  return Promise.all(all);
}

/* 기다려도 ms를 넘기지 않는다 — 느린 망에서도 화면은 멈추지 않는다 */
const within = (promise, ms) => Promise.race([promise, new Promise((r) => setTimeout(r, ms, false))]);

/* 움직이는 컷(animated WebP) 재생기: 생성 영상 하단의 쓸 수 없는 띠(원본 640px당 120px)를 잘라 보여 준다.
   파일을 Blob으로 미리 받아 두고(최근 CLIP_KEEP개), 보여 줄 때마다 새 blob 주소로 붙여 첫 프레임부터 재생한다.
   Blob을 못 받으면(로컬 파일 등) 원래 주소로 그대로 재생한다. 합류 연출 joinCrop(join-art.js)과 같은 규칙 —
   두 파일 모두 단독 HTML에 그대로 들어가 서로 import할 수 없다. */
export const CLIP_CUT = 120 / 640;
export function clipCrop(width, height, cut = CLIP_CUT) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) throw new RangeError('Invalid clip dimensions');
  const bottom = Math.round(height * cut);
  return { width, height: height - bottom, bottom };
}
const CLIP_KEEP = 4;
const clips = new Map();
export function warmClip(src) {
  if (!src || typeof src !== 'string') return Promise.resolve(null);
  const hit = clips.get(src);
  if (hit) { clips.delete(src); clips.set(src, hit); return hit.ready; }
  const entry = { ready: null, done: false };
  entry.ready = (typeof fetch === 'function' ? fetch(src).then((r) => (r.ok ? r.blob() : null)) : Promise.resolve(null))
    .catch(() => null)
    .then((blob) => { entry.done = true; if (!blob && clips.get(src) === entry) clips.delete(src); return blob; });
  clips.set(src, entry);
  while (clips.size > CLIP_KEEP) clips.delete(clips.keys().next().value);
  return entry.ready;
}
const clipSrc = (r) => (typeof r === 'string' ? r : r?.clip) || null;

// Shared VN presentation. The caller owns commands, persistence and asset visibility.
// The authored general/king form keys identify bosses independently of scene IDs.
const isVNBoss = actor => /^fullbody\.[^.]+\.vn\.(?:general|king)$/.test(actor?.art??'');
export function selectVNVisual(visual, who, previousActor) {
  if(visual?.cg || !visual?.actors?.some(isVNBoss))return visual;
  const actors=visual.actors;
  const boss=actors.find(isVNBoss);
  // Narration defaults to the boss; off-screen speakers retain the last
  // visible actor if still present in this beat, otherwise show the boss.
  const chosen=(who==='narr'?null:actors.find(a=>a.who===who))
    ??(who==='cmd'?actors.find(a=>a.who===previousActor):null)
    ??boss;
  return {...visual,actors:[{...chosen,slot:'center'}]};
}
// Every image a visual may show: background, CG and each actor with its fallback (motion renditions stay lazy).
export function visualImages(visual, resolve) {
  if (!visual) return [];
  const keys = [visual.background !== 'black' && visual.background, visual.cg,
    ...(visual.cg ? [] : (visual.actors ?? []).flatMap(a => [a.art, a.fallbackArt]))];
  return [...new Set(keys.filter(Boolean).map(k => resolve(k)).filter(src => typeof src === 'string'))];
}
// Animated renditions a visual may play: the one-shot CG motion and actor motions (animated WebP or sheet).
export function visualMotions(visual, resolve) {
  if (!visual) return [];
  const out = [];
  if (!visual.cg) for (const a of visual.actors ?? []) {
    const r = a.motion && resolve(a.motion);
    out.push(typeof r === 'string' ? r : r?.animated || r?.sheet);
  }
  return [...new Set(out.filter(src => typeof src === 'string' && src))];
}
// The one-shot clip a visual plays over its CG, if any (a path, or {clip, cut}).
export const visualClip = (visual, resolve) => (visual?.cgMotion ? resolve(visual.cgMotion) : null) || null;
// A new visual is decoded off-stage and swapped in whole, so the stage never flashes empty between beats.
// Waiting is capped; a slow image then appears on its own as before.
const SWAP_WAIT = 1200, MOTION_WAIT = 2500, LOADING_AFTER = 150, LOADING_OVER = 400, PEEK_AHEAD = 3, MOTION_SCAN = 80;
/** 저장/진행 거절의 원인은 사용자에게 필요한 다음 행동만 안내한다. */
export function vnCommandErrorMessage(result) {
  switch(result?.code) {
    case 'read-only': return '다른 탭에서 진행 중이에요. 한 탭만 남기고 새로고침해 주세요.';
    case 'stale-writer': return '다른 탭에서 진행이 바뀌었어요. 새로고침해 주세요.';
    case 'STALE_CAMP': return '이미 지난 대화예요. 나중에를 눌러 돌아가세요.';
    case 'quota': return '저장 공간이 부족해요. 공간을 확보한 뒤 다시 시도해 주세요.';
    case 'permission': return '브라우저에서 저장을 허용한 뒤 다시 시도해 주세요.';
    case 'damaged': return '저장을 읽지 못했어요. 세이브 관리에서 확인해 주세요.';
    default: return '진행하지 못했어요. 다시 시도해 주세요.';
  }
}
// Trial height in cm, then canvas calibration for full and square art.
// Estimate stature from eyes, shoulders, hips and soles, excluding headwear and hair.
export const vnHeights = {
  fox:     [175,1, .99], newt:    [175,1, .98], nabi:   [171,1, 1.02],
  mungchi: [169,1,1.03], eutteum: [162,1.025, .97], bori:   [165,1,1],
  click:   [168,1.04,1.03], cat:  [167,1.02,1.01], penguin:[165,1.05,1.02],
  puppy:   [164,1.07,1.06], sprite:[157,1.05,1.04],
};
// Shortening relative to the same actor standing. Only compensate poses
// whose original canvas was filled back up after leaning or bending.
const vnLeans = {
  bori:{signature:.91}, penguin:{signature:.92}, sprite:{signature:.94},
  click:{signature:.96}, puppy:{signature:.96}, fox:{sad:.96},
  cat:{sad:.97}, eutteum:{sad:.97}, mungchi:{sad:.97},
  newt:{sad:.97}, nabi:{sad:.97},
};
export function vnPortraitScale(key){
  if(typeof key!=='string')return 1;
  const match=/^(?:(?:clean:)?([a-z]+)|(?:upper|pose):([a-z]+):(\w+)|fullbody\.([a-z]+)\.vn\.(?:pose\.)?(base|normal|happy|sad|serious|signature))$/.exec(key);
  if(!match)return 1;
  const who=match[1]||match[2]||match[4], mood=match[3]||match[5];
  if(!Object.hasOwn(vnHeights,who))return 1;
  const [height,full,upper]=vnHeights[who];
  const standing=height/175*(key.startsWith('upper:') ? upper : full);
  return Math.min(1,standing)*(vnLeans[who]?.[mood]??1);
}

/** 이야기 화면(대사 · 인물 · 자동 · 기록 · 건너뛰기)을 만들어 붙인다. */
export function mountVN(root, {read, send, resolve, name, color = () => null, onExit, exitLabel = '나가기', lowMotion = () => false, respectReducedMotion = true, reducedMotion = null, transformVisual = visual => visual, peek = null}) {
  root.classList.add('vn');
  root.innerHTML = `<div class="vn-stage" aria-hidden="true"></div>
    <div class="vn-motion-area" aria-hidden="true" hidden></div>
    <div class="vn-caption" aria-live="polite" hidden></div>
    <header class="vn-toolbar"><small class="vn-tag" hidden></small>
      <button type="button" data-vn="auto" aria-pressed="false"><span class="vn-auto-icon" aria-hidden="true">▷</span> <span class="vn-auto-label">AUTO</span></button>
      <button type="button" data-vn="log" aria-expanded="false" aria-label="로그">LOG</button>
      <button type="button" data-vn="skip" aria-label="건너뛰기">SKIP</button>
      <button type="button" data-vn="exit">나가기</button>
    </header>
    <section class="vn-panel" aria-label="이야기">
      <strong class="vn-who"></strong><p class="vn-text" aria-live="polite"></p><div class="vn-options"></div>
      <footer><p class="vn-status" role="status"></p><button type="button" data-vn="next">다음</button></footer>
    </section>
    <section class="vn-log" aria-label="현재 대화 기록" hidden><header><strong>대화 기록</strong><button type="button" data-vn="log-close">닫기</button></header><div class="vn-log-list" tabindex="0"></div></section>`;
  const $ = s => root.querySelector(s);
  const dialogue=$('.vn-text'), stage=$('.vn-stage'), options=$('.vn-options'), status=$('.vn-status'), next=$('[data-vn=next]'), skip=$('[data-vn=skip]');
  const motionArea=$('.vn-motion-area');
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  let pending=false, destroyed=false, visualKey=null, motionTimer=0, dialogueKey=null, loadingTimer=0, speakFrame=null;
  let castScope=null, previousActor=null, motionScope=null, clipURL=null;
  function dropClip(){if(clipURL){URL.revokeObjectURL(clipURL);clipURL=null;}}
  let auto=false, autoTimer=0, logScope=null;
  const seen=new Map(), autoButton=$('[data-vn=auto]'), autoIcon=$('.vn-auto-icon'), logButton=$('[data-vn=log]'), log=$('.vn-log');
  function stopAuto(){clearTimeout(autoTimer);autoTimer=0;auto=false;autoButton.setAttribute('aria-pressed','false');autoIcon.textContent='▷';}
  function scheduleAuto(){
    clearTimeout(autoTimer);autoTimer=0;
    const a=read();
    if(!auto||destroyed||pending||document.hidden||!log.hidden||!a?.frame||next.hidden||a.cursor>=a.length-1){if(auto && (!a?.frame||next.hidden||a.cursor>=a.length-1))stopAuto();return;}
    autoTimer=setTimeout(()=>{if(auto&&!pending&&!destroyed&&log.hidden&&!document.hidden){nextBeat(read());scheduleAuto();}},Math.max(1800,Math.min(5500,800+String(a.frame.text??'').length*65)));
  }
  function toggleLog(open){
    $('.vn-toolbar').inert=open;
    $('.vn-panel').inert=open;
    log.hidden=!open;
    logButton.setAttribute('aria-expanded',String(open));
    if(!open){logButton.focus();return;}
    stopAuto();
    const list=$('.vn-log-list');
    list.replaceChildren();
    for(const row of seen.values()){
      const p=document.createElement('p');
      if(row.name){
        const label=document.createElement('strong');
        label.textContent=row.name;
        label.style.setProperty('--accent',row.accent);
        p.append(label);
      }
      if(row.centered)p.classList.add('vn-log-center');
      if(row.impact)p.classList.add('vn-log-impact');
      const span=document.createElement('span');
      span.textContent=row.text;p.append(span);list.append(p);
    }
    list.scrollTop=list.scrollHeight;
    $('[data-vn=log-close]').focus();
  }
  const allowMotion=()=>!document.hidden&&!lowMotion()&&(!respectReducedMotion||!(reducedMotion ? reducedMotion() : media.matches));
  function stopMotion(){clearTimeout(motionTimer);motionTimer=0;}
  const safeName = id => id==='narr' ? '' : name(id) || '';
  function picture(className, key, motionKey, fallbackKey, parent=stage, starts=null) {
    const fallback = fallbackKey && resolve(fallbackKey);
    const src = (key && resolve(key)) || fallback;
    if (!src) return;
    const img = document.createElement('img');
    img.alt=''; img.className=className; img.decoding='async';
    if(typeof key==='string'&&key.startsWith('upper:')&&src!==fallback)img.classList.add('vn-upper-native');
    const sizePortrait = art => {
      if(!motionKey && img.classList.contains('vn-actor'))
        img.style.setProperty('--vn-height',String(vnPortraitScale(art)));
    };
    sizePortrait(src===fallback ? fallbackKey : key);
    const rendition = motionKey && resolve(motionKey);
    const motion = allowMotion() && (typeof rendition==='string' ? rendition : rendition?.animated);
    const sheet = allowMotion() && rendition?.sheet;
    if(rendition?.scale) img.style.setProperty('--vn-zoom',rendition.scale);
    const startSheet=()=>{
      if(!allowMotion() || !rendition?.sheet)return;
      const atlas=new Image();
      atlas.onload=()=>{
        if(destroyed||!img.isConnected||!allowMotion())return;
        const {width:w,height:h,cols,count,ms}=rendition;
        if(atlas.naturalWidth!==w*cols||atlas.naturalHeight!==h*Math.ceil(count/cols)){playNative();return;}
        const canvas=document.createElement('canvas');
        canvas.width=w;canvas.height=h;canvas.className=img.className;
        canvas.style.cssText=img.style.cssText;canvas.dataset.actor=img.dataset.actor;
        const ctx=canvas.getContext('2d');
        if(!ctx){playNative();return;}
        img.replaceWith(canvas);
        let i=0;
        const draw=()=>{
          if(!canvas.isConnected||!allowMotion())return;
          ctx.clearRect(0,0,w,h);
          ctx.drawImage(atlas,(i%cols)*w,Math.floor(i/cols)*h,w,h,0,0,w,h);
          i=(i+1)%count;
          motionTimer=setTimeout(draw,ms);
        };
        draw();
      };
      atlas.onerror=playNative;
      atlas.src=rendition.sheet;
    };
    function playNative(){
      if(motion && img.isConnected && allowMotion()) img.src=motion;
    }
    img.onerror=()=>{
      if(motion && img.getAttribute('src')===motion){img.src=src;return;}
      if(fallback && img.getAttribute('src')!==fallback){img.classList.remove('vn-upper-native');sizePortrait(fallbackKey);img.src=fallback;return;}
      img.remove();
    };
    img.src=(sheet?src:motion) || src;
    parent.append(img);
    if(sheet){if(starts)starts.push(startSheet);else startSheet();}
    return img;
  }
  const center=$('.vn-caption');
  let effectsKey, mountedKey, animations=[];
  function clearEffects(){
    animations.forEach(a=>a.cancel());
    animations=[];
    effectsKey=null;
  }
  function playEffects(){
    const frame=speakFrame;
    if(mountedKey!==visualKey||!frame||!allowMotion())return;
    const key=JSON.stringify([dialogueKey,visualKey,frame.framing,frame.effects]);
    if(key===effectsKey)return;
    clearEffects();
    effectsKey=key;
    for(const fx of Array.isArray(frame.effects)?frame.effects:[]){
      if(!fx)continue;
      const target=fx.target||'scene';
      const node=target==='scene'?stage:target==='background'?stage.querySelector('.vn-bg,.vn-cg'):
        [...stage.querySelectorAll('[data-actor]')].find(a=>a.dataset.actor===(target==='speaker'?frame.who:target));
      if(!node?.animate)continue;
      if(fx.type==='zoom'&&node.dataset.actor&&(root.dataset.cast!=='1'||node.matches('.vn-upper,.vn-thigh')))continue;
      const strength=fx.intensity==='weak'?0:fx.intensity==='strong'?2:1;
      const scale=Math.max(1,Math.min(1.3,Number(fx.scale)|| (strength===2?1.15:1.05)));
      const dx=stage.clientWidth*[.005,.01,.02][strength];
      const run=(frames,ms,fill='none')=>animations.push(node.animate(frames,{
        duration:Math.max(50,Math.min(3000,Number(fx.duration)||ms)),easing:'ease-out',fill,composite:'add'
      }));
      switch(fx.type){
        case 'shake':
          run([0,-1,1,-.75,.6,-.35,.2,0].map(k=>({translate:k*dx+'px '+k*dx*.35+'px',scale:String(1+Math.abs(k)*dx*2.4/Math.max(1,stage.clientWidth))})),[200,350,500][strength]);
          break;
        case 'zoom':run([{scale:'1',translate:'0px'},{scale:String(scale),translate:node.dataset.actor?(scale-1)*50+'%':'0px'}],strength===2?400:300,'forwards');break;
        case 'move':if(node.dataset.actor)run([{translate:(fx.direction==='right'?dx*6:-dx*6)+'px'},{translate:'0px'}],300);break;
        case 'flash':run([{filter:'brightness(1.75) contrast(.4)'},{filter:'contrast(1) brightness(1)'}],120);break;
        case 'fade':run((fx.direction==='out'?[1,0]:[0,1]).map(v=>({filter:'brightness('+v+')'})),400,'forwards');break;
        case 'brightness':run([{filter:'brightness(.65)'},{filter:'brightness(1)'}],200);break;
      }
    }
  }
  function renderVisual(frame, scope) {
    if(scope!==castScope){castScope=scope;previousActor=null;}
    const v=selectVNVisual(transformVisual(frame?.visual,frame),frame?.who,previousActor);
    const cast=v?.cg?[]:(v?.actors??[]);
    previousActor=cast.find(a=>a.who===frame?.who)?.who
      ??(cast.length===1?cast[0].who:cast.find(a=>a.who===previousActor)?.who)
      ??null;
    const code=JSON.stringify([v,allowMotion()]);
    root.dataset.cast=v?.cg?'cg':String(Math.min(2,v?.actors?.length??0));
    speakFrame=frame;
    if(code!==visualKey){
      clearEffects();
      visualKey=code;
      // The previous still may stay while decoding, but a motion belongs only to its own beat.
      motionArea.replaceChildren();
      motionArea.hidden=true;
      stage.querySelector('.vn-clip')?.remove();
      stage.querySelector('.vn-clip-backdrop')?.remove();
      stage.classList.remove('vn-clip-on');
      dropClip();
      const bg=v?.background, cg=v?.cg;
      const next=document.createDocumentFragment(), starts=[];
      if(bg!=='black')picture('vn-bg',bg,null,null,next,starts);
      if(cg) picture('vn-cg',cg,null,null,next,starts);
      else {
        let motionUsed=false;
        for(const a of v?.actors??[]){
          const motion=!motionUsed && a.motion;
          // Boss form keys come from the existing approved art contract, not scene IDs.
          const boss=isVNBoss(a);
          const img=picture('vn-actor vn-'+a.slot+(boss?' vn-boss':''),a.art,motion,a.fallbackArt,next,starts);
          if(img){ img.dataset.actor=a.who; motionUsed ||= !!motion; }
        }
      }
      const swap=()=>{
        if(destroyed||visualKey!==code)return;
        clearTimeout(loadingTimer);loadingTimer=0;root.classList.remove('vn-loading');
        stopMotion();
        stage.classList.toggle('vn-black',bg==='black'&&!cg);
        dropClip();stage.classList.remove('vn-clip-on');
        stage.replaceChildren(next);
        mountedKey=code;
        for(const start of starts)start();
        // Optional one-shot clip over the CG, bottom band cropped. The ordinary visual
        // remains visible while loading, on error, and when motion is disabled.
        if (clip && allowMotion()) playClip(clip, code, v.cgMotionPresentation==='inset');
        markSpeaker();
        playEffects();
      };
      const imgs=Array.from(next.querySelectorAll('img'));
      // A one-shot CG motion is waited for too, so it plays on its own beat instead of being skipped.
      const clip=allowMotion()?visualClip(v,resolve):null, cgSrc=clipSrc(clip);
      const cgReady=cgSrc?warmClip(cgSrc):null;
      if(imgs.every(img=>img.complete&&img.naturalWidth>0)&&(!cgReady||clips.get(cgSrc)?.done!==false))swap();
      else {
        // The previous beat stays on screen meanwhile; a loading note shows if the wait runs on.
        clearTimeout(loadingTimer);
        loadingTimer=setTimeout(()=>{if(!destroyed&&visualKey===code)root.classList.add('vn-loading');},stage.childElementCount?LOADING_OVER:LOADING_AFTER);
        within(Promise.all([...imgs.map(img=>typeof img.decode==='function'?img.decode().catch(()=>{}):null),cgReady]),cgReady?MOTION_WAIT:SWAP_WAIT).then(swap);
      }
    }
    markSpeaker();
  }
  function playClip(clip, code, inset=false) {
    if (inset) { playInsetClip(clip, code); return; }
    const src=clipSrc(clip), cut=typeof clip?.cut==='number'?clip.cut:0;
    if(!src)return;
    const box=document.createElement('div'), img=document.createElement('img');
    box.className='vn-clip';box.hidden=true;box.setAttribute('aria-hidden','true');
    img.alt='';img.decoding='async';
    const backdropSrc=clip?.backdrop && resolve(clip.backdrop);
    const backdrop=typeof backdropSrc==='string' ? document.createElement('img') : null;
    const active=()=>!destroyed&&visualKey===code&&box.isConnected;
    const revealBackdrop=()=>{
      if(!active()||!allowMotion()||box.hidden||!backdrop?.naturalWidth)return;
      backdrop.hidden=false;box.classList.add('vn-clip-framed');
    };
    if(backdrop){
      backdrop.className='vn-clip-backdrop';backdrop.alt='';backdrop.decoding='async';backdrop.hidden=true;
      backdrop.onload=revealBackdrop;
      backdrop.onerror=()=>backdrop.remove();
      stage.append(backdrop);backdrop.src=backdropSrc;
    }
    box.append(img);stage.append(box);
    const show=()=>{
      if(destroyed||visualKey!==code||!allowMotion()||!box.isConnected)return;
      let crop;
      try{crop=clipCrop(img.naturalWidth,img.naturalHeight,cut);}catch{backdrop?.remove();box.remove();return;}
      box.style.setProperty('--clip-ratio',String(crop.width/crop.height));
      box.style.setProperty('--clip-full',String(100*img.naturalHeight/crop.height)+'%');
      box.hidden=false;stage.classList.add('vn-clip-on');revealBackdrop();
    };
    img.onload=show;
    img.onerror=()=>{
      if(destroyed||visualKey!==code||!box.isConnected)return;
      backdrop?.remove();box.remove();stage.classList.remove('vn-clip-on');dropClip();
    };
    void warmClip(src).then(blob=>{
      if(destroyed||visualKey!==code||!box.isConnected)return;
      // A fresh blob URL starts the native WebP animation at its first frame.
      if(blob&&typeof URL?.createObjectURL==='function'){dropClip();clipURL=URL.createObjectURL(blob);img.src=clipURL;}
      else img.src=src;
    });
  }
  function playInsetClip(clip, code) {
    const src=clipSrc(clip);
    if(!src)return;
    const img=document.createElement('img');
    img.className='vn-motion-window';
    img.alt='';img.decoding='async';img.hidden=true;img.dataset.clipSrc=src;
    const active=()=>!destroyed&&visualKey===code&&img.parentNode===motionArea;
    img.onload=()=>{
      if(!active()||!allowMotion())return;
      img.hidden=false;motionArea.hidden=false;
    };
    img.onerror=()=>{
      if(!active())return;
      img.remove();motionArea.hidden=true;dropClip();
    };
    motionArea.append(img);
    void warmClip(src).then(blob=>{
      if(!active()||!allowMotion())return;
      if(blob&&typeof URL?.createObjectURL==='function'){dropClip();clipURL=URL.createObjectURL(blob);img.src=clipURL;}
      else img.src=src;
    });
  }
  function markSpeaker() {
    const frame=speakFrame;
    const actors=Array.from(stage.querySelectorAll('[data-actor]'));
    const speaker=actors.find(img=>img.dataset.actor===frame?.who&&frame?.who!=='narr');
    for(const img of actors){
      img.classList.toggle('vn-thigh',actors.length===1&&frame?.framing==='thigh');
      img.classList.toggle('vn-upper',actors.length===1&&frame?.framing==='upper');
      img.classList.toggle('vn-speaking',img===speaker);
      // 이름표가 없는 그림(말하지 않는 동물 등)은 '듣는 쪽'이 아니라 어둡게 하지 않는다.
      img.classList.toggle('vn-listening',actors.length===2&&!!speaker&&img!==speaker&&!!safeName(img.dataset.actor));
    }
  }
  // Warm the next few beats so a background or portrait change is already decoded when the player taps.
  // Animated motions are larger, so a scene's motions start loading once, as soon as the scene opens.
  function prefetch(scope) {
    if(!peek||destroyed)return;
    for(let k=1;k<=PEEK_AHEAD;k++){
      const f=peek(k);
      if(!f)break;
      warmImages(visualImages(transformVisual(f.visual,f),resolve));
    }
    if(scope===motionScope||!allowMotion())return;
    motionScope=scope;
    const motions=[];
    for(let k=1;k<=MOTION_SCAN;k++){
      const f=peek(k);
      if(!f)break;
      const fv=transformVisual(f.visual,f);
      motions.push(...visualMotions(fv,resolve));
      const clip=visualClip(fv,resolve), c=clipSrc(clip);
      if(c){
        void warmClip(c);
        const backdrop=clip?.backdrop && resolve(clip.backdrop);
        if(typeof backdrop==='string')motions.push(backdrop);
      }
    }
    warmImages(motions);
  }
  function render() {
    const a=read(), frame=a?.frame;
    const visualScope=JSON.stringify([a?.occurrenceId,a?.sessionId]);
    const centered=!!frame&&!frame.options?.length&&(frame.type==='center_text'||(!frame.text&&!!frame.effects?.length));
    const quiet=centered||frame?.type==='narration';
    const presented=quiet?{...frame,who:'narr'}:frame;
    center.hidden=!centered;
    center.textContent=centered?frame.text:'';
    // A voice heard without a body (the night broadcast): its colour marks it, and the log keeps its name.
    const heard=centered&&frame.who!=='narr';
    center.classList.toggle('heard',heard);center.style.color=heard?color(frame.who)||'':'';
    center.classList.toggle('blackout',frame?.blackout??(!!frame?.text&&!frame?.emphasis));
    center.classList.toggle('impact',!!frame?.emphasis);
    root.classList.toggle('vn-centered',centered);
    prefetch(visualScope);
    $('.vn-tag').textContent=a ? `${a.title} · ${Math.min(a.cursor+1,a.length)}/${a.length}` : '장면 끝';
    const speaker=$('.vn-who'), speakerName=quiet?'':safeName(frame?.who);
    speaker.textContent=speakerName;
    const hue=Array.from(frame?.who||'').reduce((a,c)=>(a*31+c.charCodeAt(0))%360,0);
    speaker.style.setProperty('--accent',color(frame?.who)||'hsl('+hue+' 85% 74%)');
    speaker.hidden=!speakerName;
    speaker.dataset.who=frame?.who ?? '';
    const shown=frame?.text??(a?'이야기를 다 읽었어요.':'장면 선택으로 돌아갈 수 있어요.');
    const key=JSON.stringify([a?.occurrenceId,a?.sessionId,a?.cursor,shown,centered]);
    if(key!==dialogueKey){dialogueKey=key;dialogue.textContent=centered?'':shown;dialogue.scrollTop=0;}
    if(!allowMotion())clearEffects();
    renderVisual(presented,visualScope);
    playEffects();
    const scope=JSON.stringify([a?.occurrenceId,a?.sessionId]);
    if(scope!==logScope){stopAuto();logScope=scope;seen.clear();if(!log.hidden)toggleLog(false);}
    if(frame&&shown&&!seen.has(key))seen.set(key,{name:heard?safeName(frame.who):speakerName,text:shown,accent:speaker.style.getPropertyValue('--accent'),centered,impact:centered&&frame.emphasis});
    logButton.disabled=!seen.size||pending;
    const choices=frame?.options??[], answered=a?.recordedChoice;
    options.replaceChildren();
    for(const o of choices){
      const b=document.createElement('button');b.type='button';
      b.textContent=o.text+(o.id===answered?' (기록된 선택)':'');
      b.disabled=pending||a.replay||!!answered;b.dataset.option=o.id;
      options.append(b);
    }
    next.hidden=!a || !!(choices.length && !answered);
    next.disabled=pending;
    next.textContent=frame?'▿':'닫기';
    next.setAttribute('aria-label',a?.actionLabel??(frame?'다음':'닫기'));
    $('[data-vn=exit]').hidden=!onExit;
    $('[data-vn=exit]').textContent=exitLabel;
    skip.hidden=!a || a.replay || a.skippable===false;
    skip.disabled=pending;
    $('[data-vn=exit]').disabled=pending;
    autoButton.hidden=!a||a.replay||!frame;
    autoButton.disabled=pending||next.hidden||!frame||a.cursor>=a.length-1;
    scheduleAuto();
  }
  async function command(type, extra={}) {
    const a=read();
    if(!a||pending||destroyed)return;
    pending=true;status.textContent='';render();
    try{
      const r=await send({type,id:a.occurrenceId,sessionId:a.sessionId,cursor:a.cursor,...extra});
      if(!destroyed && !r?.ok){stopAuto();status.textContent=vnCommandErrorMessage(r);}
    }catch{
      if(!destroyed){stopAuto();status.textContent=vnCommandErrorMessage();}
    }finally{
      if(!destroyed){
        pending=false;render();
        if(!read()) $('[data-vn=exit]').focus();
        else if(!next.hidden) next.focus();
        else options.querySelector('button:not(:disabled)')?.focus();
      }
    }
  }
  function nextBeat(a){
    // The pane stays three lines tall even for a long approved line. Let
    // the next tap reveal remaining text before changing the saved beat.
    if(a?.frame && dialogue.scrollTop+dialogue.clientHeight+1<dialogue.scrollHeight){
      dialogue.scrollTop+=dialogue.clientHeight;
      return;
    }
    command(a?.frame?'advance-scene':'complete-scene');
  }
  function click(e){
    e.stopPropagation();
    const b=e.target.closest('button');
    if(pending||b?.disabled)return;
    if(!log.hidden&&b?.dataset.vn!=='log-close')return;
    if(!b){
      const a=read();
      if(a&&!next.hidden&&!e.defaultPrevented&&!e.target.closest('.vn-options,a,input,select,textarea,label,[contenteditable],[role=button]'))
        nextBeat(a);
      return;
    }
    const a=read();
    if(b.dataset.vn==='auto'){if(auto)stopAuto();else{auto=true;autoButton.setAttribute('aria-pressed','true');autoIcon.textContent='Ⅱ';scheduleAuto();}}
    else if(b.dataset.vn==='log')toggleLog(true);
    else if(b.dataset.vn==='log-close')toggleLog(false);
    else if(b.dataset.vn==='exit'){stopAuto();onExit?.();}
    else if(b.dataset.vn==='skip'){stopAuto();command('skip-scene');}
    else if(b.dataset.vn==='next' && !next.hidden) nextBeat(a);
    else if(b.dataset.option) command('choose-scene',{option:b.dataset.option});
  }
  function keydown(e){
    if(!log.hidden && ['Escape',' ','Enter'].includes(e.key)){e.stopPropagation();if(e.key==='Escape'){e.preventDefault();toggleLog(false);}return;}
    if(e.target.closest?.('button')&&e.key!=='Escape')return;
    if(e.key===' '||e.key==='Enter'){e.preventDefault();e.stopPropagation();if(!pending&&!next.hidden)nextBeat(read());}
  }
  root.addEventListener('click',click);root.addEventListener('keydown',keydown);
  media.addEventListener?.('change',render);
  document.addEventListener('visibilitychange',render);
  render();
  return {render,advance(){if(!log.hidden||pending||next.hidden)return;nextBeat(read());},escape(){if(!log.hidden){toggleLog(false);return true;}return false;},destroy(){clearEffects();root.classList.remove('vn-centered');destroyed=true;stopAuto();stopMotion();dropClip();clearTimeout(loadingTimer);root.classList.remove('vn-loading');root.removeEventListener('click',click);root.removeEventListener('keydown',keydown);media.removeEventListener?.('change',render);document.removeEventListener('visibilitychange',render);root.classList.remove('vn');root.replaceChildren();}};
}
