// Visual-only atlases for the HD3 backdrop props and owned raid buildings.
// Cells match art-concepts/bg3-sd-roster-v2/field/sheet-index.json in row-major order.
import {productImage} from '../product-image-art.generated.js';
export const FIELD_SCENERY_SHEETS = Object.freeze({
  'bg3-scenery-p01-p02': [5, 2],
  'bg3-scenery-p03-p04': [5, 2],
  'bg3-scenery-p05-p06': [5, 2],
  'bg3-facility-a': [2, 2],
  'bg3-facility-b': [2, 2],
});

const REGIONS = {
  'sand-pass': ['bg3-scenery-p01-p02', 0, ['cactus', 'rock', 'barrel', 'sign', 'bush']],
  snow: ['bg3-scenery-p01-p02', 5, ['ice', 'snowman', 'pine', 'pine2', 'drift']],
  city: ['bg3-scenery-p03-p04', 0, ['rubble', 'car', 'lamp', 'cone', 'bin']],
  forest: ['bg3-scenery-p03-p04', 5, ['shroom', 'shroom2', 'fern', 'log', 'stump']],
  lava: ['bg3-scenery-p05-p06', 0, ['lavarock', 'vent', 'spike', 'pool', 'deadtree']],
  park: ['bg3-scenery-p05-p06', 5, ['booth', 'balloon', 'teddy', 'popcorn', 'lamp2']],
};
const FACILITY_A = ['barricade', 'tower', 'lamp', 'bell'];
const FACILITY_B = ['magazine', 'infirmary', 'mg_tower', 'mortar'];

export function sceneSlot(region, kind) {
  if (!Object.hasOwn(REGIONS, region)) return null;
  const [sheet, offset, ids] = REGIONS[region];
  const i = ids.indexOf(kind);
  return i < 0 ? null : [sheet, i + offset];
}
export function facilitySlot(id) {
  const a = FACILITY_A.indexOf(id), b = FACILITY_B.indexOf(id);
  return a >= 0 ? ['bg3-facility-a', a] : b >= 0 ? ['bg3-facility-b', b] : null;
}

export function artCellBoxes(data, width, height, columns, rows) {
  const cells = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < columns; c++) {
    const x0 = Math.floor(c * width / columns), x1 = Math.floor((c + 1) * width / columns);
    const y0 = Math.floor(r * height / rows), y1 = Math.floor((r + 1) * height / rows);
    let l = x1, t = y1, b = y0, rr = x0, core = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const a = data[(y * width + x) * 4 + 3];
      if (a > 24) {
        if (a >= 160) core++;
        l = Math.min(x, l); rr = Math.max(x + 1, rr);
        t = Math.min(y, t); b = Math.max(y + 1, b);
      }
    }
    cells.push(core >= 8 && l > x0 && rr < x1 && t > y0 && b < y1
      ? { sx:l, sy:t, w:rr-l, h:b-t } : null);
  }
  return cells;
}

/** 지역 배경 소품 그림을 필요할 때 불러오는 도구를 만든다. */
export function createFieldScenery(onChange) {
  const sheets = new Map(), loads = new Map();
  function load(name) {
    if (sheets.has(name) || typeof Image !== 'function' || typeof document === 'undefined') return loads.get(name);
    sheets.set(name, null);
    let settle;
    loads.set(name, new Promise(resolve => { settle = resolve; }));
    const [columns, rows] = FIELD_SCENERY_SHEETS[name];
    const im = new Image();
    im.decoding = 'async';
    im.onload = () => {
      try {
        const w = im.naturalWidth, h = im.naturalHeight;
        if (w < columns * 8 || h < rows * 8 || w * h > 8_000_000) return;
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        const g = c.getContext('2d', {willReadFrequently: true});
        g.drawImage(im, 0, 0);
        const cells = artCellBoxes(g.getImageData(0, 0, w, h).data, w, h, columns, rows);
        sheets.set(name, cells.map(cell => cell && {...cell, img: im}));
        onChange();
      } catch { /* optional raster: retain pre-existing sprite */ } finally { settle(); }
    };
    im.onerror = () => settle();
    const src = productImage(`product.assets.battle-art.env.${name}`);
    if (src) im.src = src; else settle();
    return loads.get(name);
  }
  function get(slot) {
    if (!slot) return null;
    const [name, i] = slot;
    load(name);
    return sheets.get(name)?.[i] || null;
  }
  return {
    // Resolves once the sheet is usable or has failed (never rejects).
    prepRegion: region => Object.hasOwn(REGIONS, region) ? load(REGIONS[region][0]) : undefined,
    prepFacility: () => { load('bg3-facility-a'); load('bg3-facility-b'); },
    scene: (region, kind) => get(sceneSlot(region, kind)),
    facility: id => get(facilitySlot(id)),
  };
}

/** 그림을 비율 그대로 칸 안에 맞춰 바닥 기준으로 그린다. */
export function drawFieldArt(ctx, art, x, foot, maxW, maxH) {
  if (!art || maxW < 1 || maxH < 1) return false;
  const scale = Math.min(maxW / art.w, maxH / art.h);
  const w = Math.max(1, Math.round(art.w * scale)), h = Math.max(1, Math.round(art.h * scale));
  ctx.drawImage(art.img, art.sx, art.sy, art.w, art.h, Math.round(x-w/2), Math.round(foot-h), w, h);
  return true;
}
