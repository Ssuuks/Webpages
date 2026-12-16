// BG3-07 field pilot. Composition uses existing scenery slots, terrain sampler
// and isolated Test Lab. It never registers production assets.
import {createHDSource} from '../assets/pix/hd.js';
import {matrixHDSource} from '../assets/pix/matrix.js';
import {fromRows} from '../assets/pix/raster.js';
import {P01_GATE_RAIL,P01_FIELD_MATRICES} from './bg3-field/props.js';

const image = (name, w, h) => ({src: new URL(`./bg3-field/${name}.png`, import.meta.url).href, w, h});
const sandPass = {
  far: image('far',576,192),
  mid: image('mid',648,96),
  road: image('road',48,48),
};
const terrain = createHDSource({}, {env: {'sand-pass': sandPass}});
const slots = {rock: [30,21], sign:[27,39], barrel:[24,27]};
const makeProps = () => new Map(Object.entries(P01_FIELD_MATRICES).map(([name,spec]) => {
  const source = matrixHDSource(spec), [w,h] = slots[name], [ax,ay] = spec.anchor;
  const x = ax - Math.floor(w/(2*spec.scale))*spec.scale, y = spec.size - h;
  return [name,{...source, frames:[[x,y,w,h,ax-x,ay-y]]}];
}));
const union = (a,b) => [...new Set([...a,...b])];

export function withBG3Field(source) {
  const props = makeProps(), keys = [...props.keys()];
  return {
    ...source,
    get: name => props.get(name) ?? source.get(name),
    names: () => union(source.names(), keys),
    boot: () => union(source.boot(), keys),
    load: async names => union(await source.load(names), names.filter(name => props.has(name))),
    hasEnv: name => terrain.hasEnv(name) || source.hasEnv(name),
    loadEnv: name => terrain.hasEnv(name) ? terrain.loadEnv(name) : source.loadEnv(name),
    get loaded() { return union(source.loaded,keys); },
    get failed() { return source.failed; },
  };
}

export const fieldGateRail = () => fromRows(P01_GATE_RAIL.rows,P01_GATE_RAIL.palette);
