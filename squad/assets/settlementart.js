export const PORTRAIT_SLOTS = Object.freeze(['mungchi', 'bori', 'nabi', 'fox', 'penguin', 'cat', 'sprite', 'newt', 'puppy']);
export const PORTRAITS_SRC = './assets/town/portraits.webp';
export const PORTRAIT_TILE_SIZE = 192;
export const isPortraitAtlas = (image) => image?.naturalWidth === PORTRAIT_TILE_SIZE * 3 &&
  image?.naturalHeight === PORTRAIT_TILE_SIZE * 3;
export function portraitAtlasTile(id) {
  const slot=PORTRAIT_SLOTS.indexOf(id);
  return slot<0?null:[(slot%3)*PORTRAIT_TILE_SIZE,Math.floor(slot/3)*PORTRAIT_TILE_SIZE,PORTRAIT_TILE_SIZE,PORTRAIT_TILE_SIZE];
}
export const TOWN_CAST = './assets/town/town-cast.webp';
export function townCastTile(id) {
  const slot = PORTRAIT_SLOTS.indexOf(id);
  return slot < 0 ? null : [(slot % 3) * 72, Math.floor(slot / 3) * 96, 72, 96];
}
export const SCENE_ART = {
  prologue: 'camp',
  raid_form: 'procession',
  confession: 'campfire',
  ending1: 'mask',
  prologue2: 'festival',
  ending2: 'dawn',
};
export const RAID_BACKDROP = './assets/town/story-procession.webp';
export const RAID_GATES = './assets/town/scene-gates.webp';
export const raidGateTile = (tier) => [tier * 224, 0, 224, 174];

export function defenseBadge(state, label) {
  const badge = document.createElement('span');
  badge.className = 'defense-status';
  badge.dataset.state = state;
  badge.textContent = label;
  return badge;
}

export function paintedPortrait(id, size, fallback) {
  const slot = PORTRAIT_SLOTS.indexOf(id);
  if (slot < 0 || typeof Image !== 'function') return fallback;
  const frame = document.createElement('span');
  frame.className = 'painted-face';
  frame.style.setProperty('--portrait-size', `${Math.max(1, size) * 32}px`);
  const picture = new Image();
  picture.alt = '';
  picture.decoding = 'async';
  picture.hidden = true;
  picture.style.left = `${-(slot % 3) * 100}%`;
  picture.style.top = `${-Math.floor(slot / 3) * 100}%`;
  picture.onload = () => {
    if(!isPortraitAtlas(picture))return;
    fallback.remove();
    picture.hidden = false;
  };
  frame.append(fallback, picture);
  picture.src = PORTRAITS_SRC;
  return frame;
}
