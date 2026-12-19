// Adopted stills are the final reveal; explicitly selected clips are a separate, optional join-only presentation.
const dir = './art-concepts/br-character/';
export const JOIN_ART = Object.freeze({
  mungchi: { still: dir+'mungchi/mungchi-hero-v07-transparent.png' },
  fox: { still: dir+'moru-sol/moru-fullbody-sol-v07-transparent.png' },
  bori: { still: dir+'bori/bori-rework-fullbody-v06-transparent.png' },
  nabi: { still: dir+'nabi/nabi-fullbody-v23-transparent.png' },
  penguin: { still: dir+'penguin/penguin-fullbody-v07-transparent.png' },
  cat: { still: dir+'cat/cat-fullbody-v14-transparent.png' },
  sprite: { still: dir+'sprite/sprite-fullbody-v08-transparent.png', motion: dir+'sprite/sprite-idle-v01.webp', motionWidth:720, motionHeight:1280, durationMs:3000 },
  newt: { still: dir+'newt/newt-fullbody-v08-transparent.png', motion: dir+'newt/newt-idle-v01.webp', motionWidth:360, motionHeight:640, durationMs:2900 },
  puppy: { still: dir+'puppy/puppy-fullbody-v04-transparent.png' },
});

/** Already-bound story CG motions reused by character-detail playback. */
export const JOIN_SCENE_MOTION=Object.freeze({
  mungchi:Object.freeze({clip:'./assets/town/story-mungchi-join-motion.webp',cut:0,durationMs:3000}),
  fox:Object.freeze({clip:'./assets/town/story-moru-first-meeting-v10.webp',cut:120/640,durationMs:3000,
    backdrop:'scene.c1-p01.join.fox.cg.motion-backdrop'}),
});

// User-provided 1000099481: winged-star emblem is already baked into this common background.
export const JOIN_BACKDROP = './assets/town/join-backdrop-v01.webp';

// The requested 120px crop is measured at a 640px source height.
// At 320×640 this preserves exactly the top 320×520 pixels.
export function joinCrop(width,height) {
  if (!Number.isInteger(width)||!Number.isInteger(height)||width<=0||height<=0) throw new RangeError('Invalid join motion dimensions');
  const bottom = Math.round(height*120/640);
  return {width,height:height-bottom,bottom};
}

export function presentJoinArt(stage,id,fallback) {
  stage.replaceChildren();
  const art=JOIN_ART[id];
  if (!art) {stage.append(fallback());return;}
  const image=document.createElement('img');
  image.alt='';image.decoding='async';
  image.onerror=()=>{if(image.isConnected)stage.replaceChildren(fallback());};
  stage.append(image);image.src=art.still;
}

// This controller never reads or writes acquisitions, inventory, deck or save state.
export function createJoinPresentation(root,{id,stillOnly=false,onReveal=()=>{},onPlay=()=>{}}) {
  const art=JOIN_ART[id], modal=root.querySelector('#joinMotion'),
    frame=root.querySelector('#joinMotionFrame'), replay=root.querySelector('#joinReplay');
  let playing=false, disposed=false, generation=0, timer=0, controller=null, objectURL=null, cached=null;
  const allowed=()=>!stillOnly && !!art?.motion && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  function cleanup(){
    clearTimeout(timer);timer=0;
    controller?.abort();controller=null;
    frame.replaceChildren();
    if(objectURL){URL.revokeObjectURL(objectURL);objectURL=null;}
  }
  function reveal(focus=true){
    generation++;playing=false;cleanup();
    modal.hidden=true;root.classList.remove('join-playing');
    replay.hidden=!allowed();
    if(!disposed)onReveal(focus);
  }
  async function play(){
    if(disposed||playing||!allowed())return false;
    const token=++generation;
    playing=true;root.classList.add('join-playing');modal.hidden=false;
    replay.hidden=true;onPlay();
    const crop=joinCrop(art.motionWidth,art.motionHeight);
    frame.style.setProperty('--motion-ratio',String(crop.width/crop.height));
    frame.style.setProperty('--motion-full-height',String(100*art.motionHeight/crop.height)+'%');
    frame.style.setProperty('--motion-max-width',String(Math.min(320,crop.width))+'px');
    controller=new AbortController();
    timer=setTimeout(()=>{if(token===generation)reveal();},8000);
    try{
      if(!cached){
        const response=await fetch(art.motion,{signal:controller.signal});
        if(!response.ok)throw Error('motion load failed');
        const blob=await response.blob();
        if(token!==generation||disposed)return false;
        cached=blob;
      }
      if(token!==generation||disposed)return false;
      // A fresh blob URL starts a native WebP animation at its first frame.
      objectURL=URL.createObjectURL(cached);
      const image=document.createElement('img');image.alt='';
      image.onload=()=>{
        if(token!==generation||disposed)return;
        if(image.naturalWidth!==art.motionWidth||image.naturalHeight!==art.motionHeight){cached=null;reveal();return;}
        clearTimeout(timer);timer=setTimeout(()=>{if(token===generation)reveal();},art.durationMs);
      };
      image.onerror=()=>{if(token===generation){cached=null;reveal();}};
      frame.replaceChildren(image);image.src=objectURL;
      return true;
    }catch{
      if(token===generation&&!disposed)reveal();
      return false;
    }
  }
  const skip=()=>{if(playing)reveal();};
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const onReduced=()=>{if(reduced.matches&&playing)reveal();else replay.hidden=!allowed();};
  reduced?.addEventListener?.('change',onReduced);
  return {get playing(){return playing;},start(){if(allowed())void play();else reveal(false);},play,skip,
    destroy(){disposed=true;generation++;playing=false;cleanup();cached=null;modal.hidden=true;replay.hidden=true;root.classList.remove('join-playing');reduced?.removeEventListener?.('change',onReduced);}};
}
