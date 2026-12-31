// Memory port for play.html: the real product screens on a chapter 2 profile made from the address. Nothing is stored.
import {createGame} from '../assets/app/game.js';
import {appCatalog,appIdentity} from '../assets/app/catalog.js';
import {createRepository} from '../assets/persistence/repository.js';
import {MATES,HEROES as LEADS} from '../assets/roster.js';
import {C1_LEVELS} from '../assets/c1.js';
import {C02_LEVELS} from '../assets/mode/c02-campaign.js';
import {SIM} from '../assets/core.js';
import {createApp} from '../assets/app/app.js';
import {createCommands} from '../assets/app/commands.js';
import {createMemoryAdapter} from '../assets/app/memory.js';
export {createMarks,storageModeOf,STORAGE_CODES,FRESH_SAVE_SLOT,saveSlotStorage,createSaveSlotSelection} from '../assets/app/product.js';
export const ISOLATED_PROFILE=true;

/** 강화 세 단계: 시작 병력 강화 = 화력 강화, 대장 레벨 (tools/encounter-check.mjs GEAR와 같은 부대). */
export const GEARS=Object.freeze({low:{name:'약한 강화',up:10,lv:5},mid:{name:'보통 강화',up:15,lv:6},high:{name:'표준 강화',up:20,lv:7}});
export const HEROES=Object.freeze(Object.keys(MATES).filter(id=>MATES[id].lead&&LEADS[id]).map(id=>({id,name:MATES[id].name})));
/** 주소의 고른 값. 모르는 값은 기본값으로 바꾼다. */
export function pick(search){
  const q=new URLSearchParams(search),int=(k,max)=>{const n=Number(q.get(k));return Number.isInteger(n)&&n>=1&&n<=max?n:0;};
  return {stage:int('stage',C02_LEVELS),night:int('night',12),gear:Object.hasOwn(GEARS,q.get('gear')??'')?q.get('gear'):'high',
    hero:HEROES.some(h=>h.id===q.get('hero'))?q.get('hero'):'mungchi'};
}
/** 1장을 끝내고 2장을 `stage`까지 연 게임. */
export function chapterTwoGame({stage,gear,hero}){
  const g=JSON.parse(JSON.stringify(createGame(appCatalog))),p=g.progress,{up,lv}=GEARS[gear];
  Object.assign(p,{maxL:C1_LEVELS+1,cur:C1_LEVELS,endSeen:1,cycle:2});
  for(let L=1;L<=C1_LEVELS;L++)p.stars[L]=2;
  p.cyc[2]={maxL:C02_LEVELS,cur:stage||1,stars:{},best:{},fails:{},roll:{}};
  for(let L=1;L<C02_LEVELS;L++)p.cyc[2].stars[L]=1;
  g.roster.upgrades.start=g.roster.upgrades.fire=up;
  for(const {id} of HEROES)g.roster.members['mate:'+id]={level:lv,star:1,resonance:0};
  g.roster.deck.lead='mate:'+hero;
  Object.assign(g.app,{seenSim:SIM,nagged:Date.now()});
  return g;
}
/** A lost C02 trial retries the actual stage with the same in-memory loadout.
 * Do not enter the product's settlement/story route: the synthetic profile
 * has no play-through history. Keep current settings including auto skill. */
export function retryCampaign(event,lab){
  const st=lab.state;
  if(lab.mode!=='result'||st?.phase!=='lost'||st.cyc!==2||st.raid||st.endless||lab.app.active())return false;
  event.preventDefault();event.stopImmediatePropagation();
  lab.startLevel(st.L,{quick:true,cycle:2});
  return true;
}
export async function bootProductApp(){
  const adapter=createMemoryAdapter(),repo=createRepository({adapter,identity:await appIdentity(),writerId:'play'});
  const made=await repo.create(chapterTwoGame(pick(location.search)));
  if(!made.ok)throw Error(made.code);
  const {handlers,settlers}=createCommands({catalog:appCatalog}),lock={held:true,acquire:async()=>true,steal:async()=>true,release(){},onLost(){}};
  return createApp({adapter,lock,writerId:'play',handlers,settlers,log:null});
}
