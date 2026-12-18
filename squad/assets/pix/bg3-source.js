import {createRenderer} from '../render.js';
import {matrixHDSource} from './matrix.js';
import {infantrySource,shotgunInfantrySource} from './bg3-infantry.js';
import {MUNGCHI_HERO_HD3} from './bg3-hero-mungchi.js';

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
export function createProductBattleRenderer(canvas,{legacy=false,productVfx=true}={}) {
  if(legacy)return createRenderer(canvas,{productVfx});
  const hdSource=createBG3MatrixSource({
    ...(productVfx?{bg3_shotgun_soldier:shotgunInfantrySource()}:{}),
    hero_mungchi_hero64:MUNGCHI_HERO_HD3,
  });
  return createRenderer(canvas,{hdSource,bg3Native:true,productVfx,mungchiHero64:true});
}
