// 현재 도트 그림을 골라 전투 화면 그리기 도구에 연결한다.
import {productImage} from '../product-image-art.generated.js';
import {createRenderer} from '../render.js';
import {createNativePixelGrid} from './bg3-native-roster.js';
import {hero64Source as mungchiHero64} from './hero64/mungchi.js';
import {hero64Source as boriHero64} from './hero64/bori.js';
import {hero64Source as nabiHero64} from './hero64/nabi.js';
import {hero64Source as foxHero64} from './hero64/fox.js';
import {hero64Source as penguinHero64} from './hero64/penguin.js';
import {hero64Source as catHero64} from './hero64/cat.js';
import {hero64Source as spriteHero64} from './hero64/sprite.js';
import {hero64Source as newtHero64} from './hero64/newt.js';
import {hero64Source as puppyHero64} from './hero64/puppy.js';
import {hero64Source as eutteumHero64} from './hero64/eutteum.js';
import {hero64Source as clickHero64} from './hero64/click.js';
import {matrixHDSource} from './matrix.js';
import {createHDSource} from './hd.js';
import {infantrySource,shotgunInfantrySource} from './bg3-infantry.js';

// Environmental plates use the projected ground layer; never enable HD2 actor sprites.
const TERRAIN_LAYERS = { far:[96,64], mid:[96,32], road:[64,64] };
export const BG3_TERRAIN = Object.fromEntries(['sand-pass','snow','city','forest','lava','park'].map(key => [
  key, Object.fromEntries(Object.entries(TERRAIN_LAYERS).map(([part,[w,h]]) => [
    part, { src:productImage(`product.assets.battle-art.env-v2.battle.terrain.${key}.${part}`), w, h }
  ]))
]));

// Product and preview share a matrix source. Only the Lab supplies optional
// candidate overrides. Missing entries use the procedural atlas, not HD2 PNGs.
export function createBG3MatrixSource(sheets={}, {loadTerrainImage,fieldArt=false,pixelGrid=null}={}) {
  const terrain = createHDSource({}, {env:BG3_TERRAIN, loadImage:loadTerrainImage, enabled:fieldArt});
  const sources=new Map([['soldier',infantrySource()]]);
  for(const [name,source] of Object.entries(sheets))
    sources.set(name,source?.px ? source : matrixHDSource(source));
  const names=()=>[...sources.keys(),...(pixelGrid?.names()??[]),...(pixelGrid?.walks?.()??[])];
  return {
    enabled:true,
    get:name=>sources.get(name)??pixelGrid?.get(name)??null,
    names, boot:()=>[...sources.keys(),...(pixelGrid?.boot()??[])], regionOf:name=>pixelGrid?.regionOf(name)??'',
    load:async wanted=>[...wanted.filter(name=>sources.has(name)),...(await pixelGrid?.load(wanted)??[])],
    loadEnv:key=>terrain.loadEnv(key).then(plates=>plates ? {...plates, shoulder:true} : null),
    hasEnv:terrain.hasEnv,
    get loaded(){return [...sources.keys(),...(pixelGrid?.loaded??[])];},
    get failed(){return pixelGrid?.failed??[];},
  };
}
// Product matrix overrides. BG3 hero dots (hero64, #531 canon mapped onto the grid):
// C02 recruits reuse the corresponding #531-derived sprites, not substitutes.
const HERO64_SOURCES={mungchi:mungchiHero64,bori:boriHero64,nabi:nabiHero64,fox:foxHero64,penguin:penguinHero64,cat:catHero64,sprite:spriteHero64,newt:newtHero64,puppy:puppyHero64,eutteum:eutteumHero64,click:clickHero64};
export const HERO64_BATTLE_IDS=Object.freeze(Object.keys(HERO64_SOURCES));
// heroDot=false keeps the procedural hero sheets (Test Lab old/new comparison only).
export function productBattleSheets({productVfx=true,heroDot=true}={}) {
  return {...(productVfx?{bg3_shotgun_soldier:shotgunInfantrySource()}:{}),...(heroDot?Object.fromEntries(HERO64_BATTLE_IDS.map(id=>[`hero_${id}`,HERO64_SOURCES[id]()])):{})};
}
/** 현재 도트 그림을 연결한 전투 화면 그리기 도구를 만든다. */
export function createProductBattleRenderer(canvas,{legacy=false,productVfx=true,heroDot=true,pixelGrid=undefined}={}) {
  if(legacy)return createRenderer(canvas,{productVfx});
  const roster=pixelGrid===undefined?createNativePixelGrid():pixelGrid;
  const hdSource=createBG3MatrixSource({...productBattleSheets({productVfx,heroDot}),...roster?.sheets}, {fieldArt:true,pixelGrid:roster?.lazy?roster:null});
  return createRenderer(canvas,{hdSource,bg3Native:true,productVfx,pixelGrid:roster});
}
