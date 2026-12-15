// Separate from the face-expression registry. Keys are added only for real files.
export const VN_POSE_ART = Object.freeze({
  'fullbody.mungchi.vn-pose.happy': './art-concepts/br-character/mungchi/mungchi-vn-pose-happy-v01.webp',
  'fullbody.mungchi.vn-pose.signature': './art-concepts/br-character/mungchi/mungchi-vn-pose-signature-v01.webp',
});

const NORMAL = Object.freeze({
  mungchi: './art-concepts/br-character/mungchi/mungchi-hero-v07-transparent.png',
});

export function poseVisual(frame) {
  const visual = frame?.visual;
  if (!visual?.actors || visual.cg) return frame;
  return { ...frame, visual: { ...visual, actors: visual.actors.map(actor => {
    if (actor.motion) return actor;
    const match = /^fullbody\.([a-z]+)\.vn\.(happy|sad|serious|signature)$/.exec(actor.art ?? '');
    if (!match || match[1] !== actor.who || !NORMAL[actor.who]) return actor;
    const poseKey = 'fullbody.' + actor.who + '.vn-pose.' + match[2];
    if (!VN_POSE_ART[poseKey]) return actor;
    return { ...actor, art: 'pose:' + poseKey, fallbackArt: 'pose-normal:' + actor.who };
  }) } };
}

export const withPose = mountBaseVN => (root, options) => {
  const resolve = key => {
    if (key?.startsWith('pose:')) return VN_POSE_ART[key.slice(5)] ?? null;
    if (key?.startsWith('pose-normal:')) return NORMAL[key.slice(12)] ?? null;
    return options.resolve(key);
  };
  // Older VN players remove failed images. Capture pose failures before that handler.
  const attempted = new WeakSet();
  const onError = event => {
    const img = event.target;
    if (!(img instanceof HTMLImageElement) || attempted.has(img)) return;
    const actor = Object.keys(NORMAL).find(id => Object.entries(VN_POSE_ART).some(([key, path]) =>
      key.startsWith('fullbody.' + id + '.vn-pose.') && new URL(path, document.baseURI).href === img.src));
    if (!actor) return;
    attempted.add(img);
    event.stopImmediatePropagation();
    img.src = new URL(NORMAL[actor], document.baseURI).href;
  };
  root.addEventListener('error', onError, true);
  const player = mountBaseVN(root, { ...options, resolve, read: () => {
    const state = options.read();
    return state?.frame ? { ...state, frame: poseVisual(state.frame) } : state;
  } });
  return { ...player, destroy() {
    root.removeEventListener('error', onError, true);
    player.destroy();
  } };
};
