// BG3-07 field pilot. Composition uses existing scenery slots, terrain sampler
// and isolated Test Lab. It never registers production assets.
import {createHDSource} from '../assets/pix/hd.js';
import {matrixHDSource} from '../assets/pix/matrix.js';
import {fromRows} from '../assets/pix/raster.js';
import {P02_PROPS} from './bg3-field/p02-props.js';
import {P01_GATE_RAIL,P01_FIELD_MATRICES} from './bg3-field/props.js';

const image = (name, w, h) => ({src: new URL(`./bg3-field/${name}.png`, import.meta.url).href, w, h});
const sandPass = {
  far: image('far',576,192),
  mid: image('mid',648,96),
  road: image('road',48,48),
};
const snow = {far:image('p02-far',315,192),mid:image('p02-mid',315,96),road:image('p02-road',48,48)};
const terrain = createHDSource({}, {env: {'sand-pass': sandPass, snow}});
const slots = {rock: [30,21], sign:[27,39], barrel:[24,27]};
const specOf = [
  ...Object.entries(P01_FIELD_MATRICES).map(([name,asset])=>[name,{asset,slot:slots[name]}]),
  ...Object.entries(P02_PROPS),
];
const makeProps = () => new Map(specOf.map(([name,{asset:spec,slot:[w,h]}]) => {
  const source = matrixHDSource(spec), [ax,ay] = spec.anchor;
  const x = ax - Math.floor(w/(2*spec.scale))*spec.scale, y = spec.size - h;
  return [name,{...source, frames:[[x,y,w,h,ax-x,ay-y]]}];
}));
const union = (a,b) => [...new Set([...a,...b])];

export function withBG3Field(source) {
  const props = makeProps(), keys = [...props.keys()], p01 = keys.filter(name=>!Object.hasOwn(P02_PROPS,name));
  const seen=new Set(p01);
  return {
    ...source,
    get: name => props.get(name) ?? source.get(name),
    names: () => union(source.names(), keys),
    boot: () => union(source.boot(), p01),
    regionOf: name => Object.hasOwn(P02_PROPS,name)?'snow':source.regionOf(name),
    async load(names) {
      const admitted=names.filter(name=>props.has(name));
      for(const name of admitted)seen.add(name);
      return union(await source.load(names),admitted);
    },
    hasEnv: name => terrain.hasEnv(name) || source.hasEnv(name),
    loadEnv: name => terrain.hasEnv(name) ? terrain.loadEnv(name) : source.loadEnv(name),
    get loaded() { return union(source.loaded,[...seen]); },
    get failed() { return source.failed; },
  };
}

export const fieldGateRail = () => fromRows(P01_GATE_RAIL.rows,P01_GATE_RAIL.palette);
