/* Interim, already-public Clean/motion sources for the join presentation only.
   Not delivery/READY declarations. Load on demand, not at game boot. */
const dir = './art-concepts/br-character/';
export const JOIN_ART = Object.freeze({
  mungchi: { still: dir+'mungchi/mungchi-hero-v07-transparent.png' },
  fox: { still: dir+'moru-sol/moru-fullbody-sol-v06-transparent.png' },
  bori: { still: dir+'bori/bori-rework-fullbody-v06-transparent.png' },
  nabi: { still: dir+'nabi/nabi-fullbody-v23-transparent.png' },
  penguin: { still: dir+'penguin/penguin-fullbody-v07-transparent.png' },
  cat: { still: dir+'cat/cat-fullbody-v14-transparent.png' },
  sprite: { still: dir+'sprite/sprite-fullbody-v08-transparent.png', motion: dir+'sprite/sprite-idle-v01.webp' },
  newt: { still: dir+'newt/newt-fullbody-v08-transparent.png', motion: dir+'newt/newt-idle-v01.webp' },
  puppy: { still: dir+'puppy/puppy-fullbody-v04-transparent.png' },
});

export function presentJoinArt(stage, id, fallback, stillOnly = false) {
  stage.replaceChildren();
  const art = JOIN_ART[id];
  if (!art) { stage.append(fallback()); return; }
  const image = document.createElement('img');
  image.alt = '';
  image.decoding = 'async';
  const motion = stillOnly ? null : art.motion;
  let usingMotion = !!motion;
  image.addEventListener('error', () => {
    if (!image.isConnected) return;
    if (usingMotion) { usingMotion = false; image.src = art.still; }
    else stage.replaceChildren(fallback());
  });
  stage.append(image);
  image.src = motion || art.still;
}
