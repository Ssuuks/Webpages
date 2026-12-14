// Shared VN presentation. The caller owns commands, persistence and asset visibility.
export function mountVN(root, {read, send, resolve, name, onExit, exitLabel = '나가기', lowMotion = () => false, respectReducedMotion = true}) {
  root.classList.add('vn');
  root.innerHTML = `<div class="vn-stage" aria-hidden="true"></div>
    <section class="vn-panel" aria-label="이야기"><header><small class="vn-tag" hidden></small><button type="button" data-vn="skip">건너뛰기</button></header>
    <strong class="vn-who"></strong><p class="vn-text" aria-live="polite"></p><div class="vn-options"></div>
    <footer><p class="vn-status" role="status"></p><button type="button" data-vn="exit">나가기</button><button type="button" data-vn="next">다음</button></footer></section>`;
  const $ = s => root.querySelector(s);
  const dialogue=$('.vn-text'), stage=$('.vn-stage'), options=$('.vn-options'), status=$('.vn-status'), next=$('[data-vn=next]'), skip=$('[data-vn=skip]');
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  let pending=false, destroyed=false, visualKey=null, motionTimer=0, dialogueKey=null;
  const allowMotion=()=>!document.hidden&&!lowMotion()&&(!respectReducedMotion||!media.matches);
  function stopMotion(){clearTimeout(motionTimer);motionTimer=0;}
  const safeName = id => id==='narr' ? '' : name(id) || '';
  function picture(className, key, motionKey) {
    const src = key && resolve(key);
    if (!src) return;
    const img = document.createElement('img');
    img.alt=''; img.className=className; img.decoding='async';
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
      img.remove();
    };
    img.src=(sheet?src:motion) || src;
    stage.append(img);
    if(sheet)startSheet();
    return img;
  }
  function renderVisual(frame) {
    const v=frame?.visual, code=JSON.stringify([v,allowMotion()]);
    if(code!==visualKey){
      stopMotion();
      stage.replaceChildren();
      visualKey=code;
      const bg=v?.background, cg=v?.cg;
      picture('vn-bg',bg);
      if(cg) picture('vn-cg',cg);
      else {
        let motionUsed=false;
        for(const a of v?.actors??[]){
          const motion=!motionUsed && a.motion;
          const img=picture('vn-actor vn-'+a.slot,a.art,motion);
          if(img){ img.dataset.actor=a.who; motionUsed ||= !!motion; }
        }
      }
    }
    for(const img of stage.querySelectorAll('[data-actor]')){
      img.classList.toggle('vn-speaking',img.dataset.actor===frame?.who);
      img.classList.toggle('vn-listening',!!safeName(frame?.who)&&img.dataset.actor!==frame?.who);
    }
  }
  function render() {
    const a=read(), frame=a?.frame;
    renderVisual(frame);
    $('.vn-tag').textContent=a ? `${a.title} · ${Math.min(a.cursor+1,a.length)}/${a.length}` : '장면 끝';
    const speaker=$('.vn-who'), speakerName=safeName(frame?.who);
    speaker.textContent=speakerName;
    speaker.hidden=!speakerName;
    speaker.dataset.who=frame?.who ?? '';
    const shown=frame?.text??(a?'이야기를 다 읽었어요.':'장면 선택으로 돌아갈 수 있어요.');
    const key=JSON.stringify([a?.occurrenceId,a?.cursor,shown]);
    if(key!==dialogueKey){dialogueKey=key;dialogue.textContent=shown;dialogue.scrollTop=0;}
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
    next.textContent=frame?'↵':'닫기';
    next.setAttribute('aria-label',a?.actionLabel??(frame?'다음':'닫기'));
    $('[data-vn=exit]').hidden=!onExit;
    $('[data-vn=exit]').textContent=exitLabel;
    skip.hidden=!a || a.replay || a.skippable===false;
    skip.disabled=pending;
    $('[data-vn=exit]').disabled=pending;
  }
  async function command(type, extra={}) {
    const a=read();
    if(!a||pending||destroyed)return;
    pending=true;status.textContent='';render();
    try{
      const r=await send({type,id:a.occurrenceId,sessionId:a.sessionId,cursor:a.cursor,...extra});
      if(!destroyed && !r?.ok) status.textContent='진행하지 못했어요. 다시 시도해 주세요.';
    }catch{
      if(!destroyed) status.textContent='진행하지 못했어요. 다시 시도해 주세요.';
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
    if(!b){
      const a=read();
      if(a&&!next.hidden&&e.target.closest('.vn-panel')&&!e.target.closest('a,input,select,textarea,label'))
        nextBeat(a);
      return;
    }
    const a=read();
    if(b.dataset.vn==='exit') onExit?.();
    else if(b.dataset.vn==='skip') command('skip-scene');
    else if(b.dataset.vn==='next' && !next.hidden) nextBeat(a);
    else if(b.dataset.option) command('choose-scene',{option:b.dataset.option});
  }
  root.addEventListener('click',click);
  media.addEventListener?.('change',render);
  document.addEventListener('visibilitychange',render);
  render();
  return {render,destroy(){destroyed=true;stopMotion();root.removeEventListener('click',click);media.removeEventListener?.('change',render);document.removeEventListener('visibilitychange',render);root.classList.remove('vn');root.replaceChildren();}};
}
