import {createRenderer} from '../render.js';
import {matrixHDSource} from './matrix.js';
import {infantrySource,shotgunInfantrySource} from './bg3-infantry.js';
import {hero64Source as boriHero64Source} from './hero64/bori.js';

// Product and preview share a matrix source. Only the Lab supplies optional
// candidate overrides. Missing entries use the procedural atlas, not HD2 PNGs.
export function createBG3MatrixSource(sheets={}) {
  const sources=new Map([['soldier',infantrySource()]]);
  for(const [name,source] of Object.entries(sheets))
    sources.set(name,source?.px ? source : matrixHDSource(source));
  const names=()=>[...sources.keys()];
  return {
    enabled:true,
    get:name=>sources.get(name)??null,
    names, boot:names, regionOf:()=>'',
    load:async wanted=>wanted.filter(name=>sources.has(name)),
    loadEnv:async()=>null,
    hasEnv:()=>false,
    get loaded(){return names();},
    failed:[],
  };
}
// Product matrix overrides. BG3 hero dot pilot: Bori only (hero64, #531 canon).
// heroDot=false keeps the procedural hero sheets (Test Lab old/new comparison only).
export function productBattleSheets({productVfx=true,heroDot=true}={}) {
  return {...(productVfx?{bg3_shotgun_soldier:shotgunInfantrySource()}:{}),...(heroDot?{hero_bori:boriHero64Source()}:{})};
}
export function createProductBattleRenderer(canvas,{legacy=false,productVfx=true,heroDot=true}={}) {
  if(legacy)return createRenderer(canvas,{productVfx});
  const hdSource=createBG3MatrixSource(productBattleSheets({productVfx,heroDot}));
  return createRenderer(canvas,{hdSource,bg3Native:true,productVfx});
}
