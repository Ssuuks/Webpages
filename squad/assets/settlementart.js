const PORTRAIT_SLOTS = ['mungchi', 'bori', 'nabi', 'fox', 'penguin', 'cat', 'sprite', 'newt', 'puppy'];
export const PORTRAITS_SRC = './assets/town/portraits.webp';
export const TOWN_CAST = './assets/town/town-cast.webp';
// Settled village home and its panels (firstcamp.css). Warmed on the title screen so the village paints at once.
export const VILLAGE_ART = Object.freeze(['v1.webp', 'vd07.webp', 'camp-tabs.png', 'camp-sortie-v06.webp', 'camp-panel-v06.webp',
  'camp-dock-frame-v06.webp', 'camp-nav-icons-v06.webp', 'camp-plaque-v06.webp'].map((f) => './assets/town/' + f));
export function townCastTile(id) {
  const slot = PORTRAIT_SLOTS.indexOf(id);
  return slot < 0 ? null : [(slot % 3) * 72, Math.floor(slot / 3) * 96, 72, 96];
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
  raid_form: 'town-night',
  br_p02_chief: 'town-plaza',
  br_penguin_discover: 'p02-comms',
  join_penguin: 'p02-comms',
  join_nabi: 'p02-watchtower',
  dawn1_2: 'p02-outskirts',
  join_cat: 'p03-office',
  br_p03_houses: 'p03-home',
  br_p03_open_road: 'p03-street',
  dawn1_3: 'p03-open-road',
  join_sprite: 'p04-memorial',
  dawn1_4: 'p04-memorial',
  join_newt: 'p05-valley',
  dawn1_5: 'p05-plant',
  join_puppy: 'p06-entrance',
  br_p06_park_entry: 'p06-entrance',
  confession: 'town-campfire',
  br_p06_empty_costume: 'p06-plaza',
  ending1: 'p06-reopened',
  'narrative-scene:br_p03_city_entry': 'town-plaza',
  'narrative-scene:br_p04_forest_entry': 'p04-forest',
  'narrative-scene:br_p05_volcano_entry': 'town-night',
  prologue2: 'festival',
  ending2: 'dawn',
};
// Cut at the original manuscript line index, before optional lines are filtered.
export const SCENE_CUTS = {
  join_fox: [[2, 'p01-rest-interior']],
  br_infirmary_approach: [[3, 'p01-infirmary']],
  dawn1_1: [[2, 'p01-dawn'], [5, 'town-plaza']],
  dawn1_2: [[3, 'p02-dawn'], [4, 'p02-comms']],
  dawn1_3: [[8, 'p03-archive'], [17, 'p03-open-road']],
  'narrative-scene:br_p04_forest_entry': [[4, 'p04-deep']],
  join_newt: [[1, 'p05-workshop']],
  dawn1_5: [[3, 'p05-control'], [5, 'town-lit'], [8, 'p06-entrance'], [9, 'town-lit']],
  ending1: [[6, 'town-lit']],
};
export function sceneBackground(sc, line) {
  const cuts = SCENE_CUTS[sc.id] ?? [];
  const index = sc.lines?.findIndex(x => x.text === line?.text) ?? -1;
  let key = SCENE_ART[sc.id];
  for (const [at, next] of cuts) if (index >= at) key = next;
  return key;
}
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
