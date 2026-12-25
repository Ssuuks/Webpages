// AR-I-A01: single permanent game state = owner snapshots + A01 app slice.
// The legacy `d` object used by existing screens is a detached READ projection
// rebuilt after every committed revision; writing to it never persists.
import {defaults,maxCycle,CYCLE_LEVELS} from '../store.js';
import {HERO_IDS,HERO_MAX_LV} from '../roster.js';
import {createProgress} from '../domain/progress.js';
import {createRoster,validateRoster,deepFreeze} from '../domain/roster.js';
import {createWallet,validateWallet,walletBalance,planWalletChange} from '../domain/wallet.js';
import {createDefense,guardStock} from '../domain/defense.js';
import {createVillage} from '../domain/village.js';
import {createRelationship,bondProjection} from '../domain/relationship.js';
import {createScene} from '../domain/scene.js';
import {createNotice} from '../domain/notice.js';
import {narrativeProjection} from '../domain/narrative-context.js';
import {WALLET_IDS as W} from '../catalog/wallet-data.js';

const copy=structuredClone;
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
export const OWNER_KEYS=Object.freeze(['progress','roster','wallet','defense','village','relationship','scene','notice']);
export const GAME_KEYS=Object.freeze([...OWNER_KEYS,'app']);
const SETTINGS=Object.freeze(defaults().set);
export const SUPPLY_EMPTY=Object.freeze({men:false,legend:false,revive:false,relic:''});
export function createAppSlice(){
  return deepFreeze({set:{...SETTINGS},tips:{},codex:{foe:[],unit:[],hero:[],biome:[]},seenHeroes:[],
    seenSim:0,nagged:0,backupAt:0,supply:{...SUPPLY_EMPTY},sceneSession:null,sceneRoute:null,result:null});
}
/** 새 게임의 저장 상태를 소유자별 처음 값으로 만든다. */
export function createGame(catalog){
  return deepFreeze({progress:copy(createProgress()),roster:copy(createRoster()),wallet:copy(createWallet(catalog)),
    defense:copy(createDefense()),village:copy(createVillage()),relationship:copy(createRelationship()),
    scene:copy(createScene()),notice:copy(createNotice()),app:copy(createAppSlice())});
}
/** Structural admission of a stored game. Integrity is proven by P01; this
 * rejects a well-sealed but foreign/legacy shape instead of reinterpreting it. */
export function validGame(catalog,game){
  if(!record(game)||Object.keys(game).length!==GAME_KEYS.length||!GAME_KEYS.every(k=>record(game[k])))return false;
  try{validateWallet(catalog,game.wallet);}catch{return false;}
  if(!validateRoster(catalog,game.roster))return false;
  const a=game.app;
  return record(a.set)&&record(a.tips)&&record(a.codex)&&Array.isArray(a.seenHeroes)&&record(a.supply)&&
    Number.isSafeInteger(a.seenSim)&&Number.isSafeInteger(a.nagged)&&Number.isSafeInteger(a.backupAt)&&
    (a.sceneSession===null||record(a.sceneSession)) &&
    (a.result==null||(record(a.result)&&typeof a.result.runId==='string'&&!!a.result.runId&&record(a.result.value)&&record(a.result.view)&&
      [a.result.cycle,a.result.level].every(n=>Number.isSafeInteger(n)&&n>0))) &&
    (a.sceneRoute==null || (record(a.sceneRoute) && typeof a.sceneRoute.id==='string' &&
      record(a.sceneRoute.route) && ['hub','card','ending-ack'].includes(a.sceneRoute.route.kind) &&
      (a.sceneRoute.route.kind==='hub'||(Number.isSafeInteger(a.sceneRoute.route.cycle)&&a.sceneRoute.route.cycle>0)) &&
      (a.sceneRoute.route.kind!=='card'||(Number.isSafeInteger(a.sceneRoute.route.L)&&a.sceneRoute.route.L>=1&&a.sceneRoute.route.L<=CYCLE_LEVELS))));
}
/** M04 read/plan port over one wallet snapshot. */
export const walletPort=(catalog,wallet)=>({
  balance:id=>walletBalance(catalog,wallet,id),
  plan:changes=>planWalletChange(catalog,wallet,changes),
});
const tail=(id,ns)=>typeof id==='string'&&id.startsWith(ns+':')?id.slice(ns.length+1):null;
/** Legacy read model consumed by the existing UI and legacy policy helpers. */
export function legacyView(catalog,game,{freeze=false}={}){
  const w=walletPort(catalog,game.wallet),r=game.roster,p=game.progress,a=game.app;
  const d=narrativeProjection({progress:p,roster:r,defense:game.defense,village:game.village,
    relationship:game.relationship,scene:game.scene,wallet:w});
  if(r.deck.positions)d.deck.positions=copy(r.deck.positions);
  d.v=defaults().v;
  guardStock(d.guard,w);   // M03 keeps no blueprint/kit counts: the screens read them from M04
  const lv=(k)=>r.upgrades[k];
  d.upg=Object.fromEntries(['start','fire','coin'].map(k=>[k,Math.min(10,lv(k))]));
  d.upgX=Object.fromEntries(['start','fire','coin'].map(k=>[k,Math.max(0,lv(k)-10)]));
  d.fin=copy(r.finals);
  d.heroes={sel:'',lv:{}};d.heroX={};
  for(const id of HERO_IDS){
    const m=r.members['mate:'+id];if(!m)continue;
    d.heroes.lv[id]=Math.min(HERO_MAX_LV,m.level);
    if(m.level>HERO_MAX_LV)d.heroX[id]=m.level-HERO_MAX_LV;
  }
  d.heroes.sel=d.deck.lead||Object.keys(d.heroes.lv)[0]||'';
  d.pets={...d.pets,got:p.firstEndingGift?1:0};
  d.call={pity:r.call.pity,pick:w.balance(W.pick),packDay:r.call.packDay??-1,packN:r.call.packCount};
  d.ammo={sel:tail(r.gear.campaign,'roster-ammo')??'',selE:tail(r.gear.endless,'roster-ammo')??'',seen:p.ammoSeen};
  d.gun={sel:tail(r.gear.gun,'roster-gun')??'rifle'};
  d.endless={...copy(p.endless),rtix:w.balance(W.relicTicket)};
  d.set={...SETTINGS,...copy(a.set)};
  d.tips={...copy(a.tips),...(p.moved?{moved:1}:{})};
  d.codex=copy(a.codex);d.seenHeroes=copy(a.seenHeroes);d.seenSim=a.seenSim;d.nagged=a.nagged;d.backupAt=a.backupAt;
  d.supply={...SUPPLY_EMPTY,...copy(a.supply)};
  d.acquisitions=copy(game.notice.acquisitions);
  d.town.news=copy(game.notice.news);d.town.newsIds=copy(game.notice.newsIds);d.town.newsSerial=game.notice.newsSerial;
  d.town.newsLog=copy(game.notice.newsLog??[]);d.town.newsSeen=copy(game.notice.newsSeen??[]);
  d.bond=copy(bondProjection(game.relationship));
  for(let c=2;c<=maxCycle(d);c++)d.cyc[c]??={maxL:1,cur:1,stars:{},best:{},fails:{},roll:{}};
  d.lastRunId='';d.lastLaunchId='';d.settledRuns=[];d.updated=0;
  return freeze?deepFreeze(d):d;
}
