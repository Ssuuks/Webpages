// Test-only launch adapter. Production stage generation, BR session and projection are unchanged.
import {prepareLevel,BOSS_GAP,ROAD,parFor,starGoals} from '../assets/core.js';
import {prepareC02CampaignLevel} from '../assets/mode/c02-campaign.js';
import {c02StageCandidate} from './c02-battle-review.js';
import {C1_LEVELS} from '../assets/c1.js';
import {biomeOf,HEROES,PETS,UNITS,GUNS,AMMO} from '../assets/roster.js';
import {createProductBattleContent,productBindings} from '../assets/battle/product.js';
import {createCampaignSession,mainStoryLevel} from '../assets/battle/campaign-session.js';
import {newCampaignDisplay,syncCampaignView} from '../assets/battle/campaign-view.js';
// One assembled product catalog, no parallel content registration.
export const labContent=await createProductBattleContent();
const tail=d=>d.id.slice(d.id.indexOf(':')+1);
const catalogOptions=(ns,roster)=>labContent.battle.list(ns).map(d=>{
  const id=tail(d),available=Object.hasOwn(roster,id);
  return {id,label:roster[id]?.name||d.data.label||id,available,
    ...(available?{}:{reason:'제품 로스터/표현 연결 대기'})};
});
const bindingOptions=(prefix,roster)=>Object.keys(productBindings)
  .filter(key=>key.startsWith(prefix+':'))
  .map(key=>{const id=key.slice(prefix.length+1);return {id,label:roster[id]?.name||id,available:true};});
export const FOES=labContent.battle.list('bfoe').map(d=>({id:tail(d),label:d.data.label||tail(d),hp:d.data.hp,speed:d.data.speed,available:true}));
export const HERO_LIST=catalogOptions('bhero',HEROES);
export const SUPPORT_LIST=catalogOptions('bsupport',PETS);
export const SPECIAL_LIST=catalogOptions('bspecial',UNITS);
export const WEAPONS=bindingOptions('weapon',GUNS);
export const AMMO_LIST=bindingOptions('ammo',AMMO);
export const SCENARIOS=['stage','boss','foe','gate','crate','empty'];
const integer=(v,min,max,fallback)=>Number.isFinite(Number(v))&&v!==null&&v!==''?Math.max(min,Math.min(max,Math.floor(Number(v)))):fallback;
const valid=(list,v,fallback='')=>list.some(x=>x.id===v&&x.available!==false)?v:fallback;
export function normalizeConfig(raw={}){
  return {level:integer(raw.level,1,C1_LEVELS,1),scenario:SCENARIOS.includes(raw.scenario)?raw.scenario:'stage',
    troops:integer(raw.troops,1,9999,30),fire:integer(raw.fire,0,100,0),
    weapon:valid(WEAPONS,raw.weapon,'rifle'),ammo:valid(AMMO_LIST,raw.ammo),
    hero:valid(HERO_LIST,raw.hero),support:valid(SUPPORT_LIST,raw.support),
    heroLevel:integer(raw.heroLevel,1,10,1),special:valid(SPECIAL_LIST,raw.special),specialLevel:integer(raw.specialLevel,1,3,1),
    foe:valid(FOES,raw.foe,'grunt'),foeCount:integer(raw.foeCount,1,60,12),charged:raw.charged===true||raw.charged==='1',
    // V3 sortie (growth V3) and whether it reads the approved stage routes, through the product's mainStoryLevel.
    v3:raw.v3===true||raw.v3==='1',route:!(raw.route===false||raw.route==='0')};
}
export function createLabLevel(raw){
  const c=normalizeConfig(raw);
  const lv=structuredClone(prepareLevel(c.level,1));
  if(c.scenario==='stage')return lv;
  for(const key of ['rows','foes','props','saws','marks','divs','lanes','pads','winds','fires','rocks','mines','zones'])lv[key]=[];
  lv.arenaZ=c.scenario==='boss'?8:120;
  if(c.scenario==='foe'){
    const def=FOES.find(x=>x.id===c.foe);
    lv.foes=Array.from({length:c.foeCount},(_,i)=>({id:i+1,kind:def.id,x:(i%5-2)*1.6,z:18+Math.floor(i/5)*3,hp:def.hp,spd:def.speed}));
  }else if(c.scenario==='gate'){
    const cell=(x0,x1,op,v,cap=v,step=0)=>({x0,x1,op,v,cap,step});
    lv.rows=[{id:1,z:18,kind:'plain',cells:[cell(-ROAD,0,'add',-10,30,8),cell(0,ROAD,'mul',2)]},
      {id:2,z:38,kind:'think',cells:[cell(-ROAD,0,'add',20,40,8),cell(0,ROAD,'div',2)]}];
  }else if(c.scenario==='crate'){
    lv.props=[{id:1,kind:'crate',x0:-3.8,x1:-.4,z:18,hp:80,reward:{type:'men',v:20}},
      {id:2,kind:'crate',x0:.4,x1:3.8,z:18,hp:80,reward:{type:'gun'}}];
  }
  return lv;
}
export function launchLab(content,raw){
  const candidate=raw.c02Stage?c02StageCandidate(raw.c02Stage):null;
  const c=normalizeConfig(candidate?{...raw,level:candidate.sourceLevel,scenario:'stage',v3:false,route:true}:raw),stageRoutes=c.route?undefined:{};
  const authored=candidate?prepareC02CampaignLevel(candidate.chapterLevel):createLabLevel(c);
  const level=c.scenario==='stage'?mainStoryLevel(authored,{growthV3:c.v3,...(stageRoutes?{routes:stageRoutes}:{})}):authored;
  const mapId=candidate?.mapId??biomeOf(level.L).id;
  const hero=c.hero?{id:c.hero,lv:c.heroLevel,charge:c.charged?100:35}:undefined;
  const supports=c.support&&c.support!==c.hero?[{id:c.support,lv:c.heroLevel}]:[];
  const specials=c.special?[{id:c.special,lv:c.specialLevel}]:[];
  const session=createCampaignSession({content,level,runId:'testlab-run',kind:'campaign',biome:mapId,battleProfile:candidate??undefined,bossGap:BOSS_GAP,star3Troops:starGoals(parFor(level),level).three,
    start:c.troops,fire:c.fire,weapon:c.weapon,ammo:c.ammo?[{id:c.ammo}]:[],hero,supports,specials,growthV3:c.v3,...(stageRoutes?{stageRoutes}:{})});
  const screen=newCampaignDisplay(level,{fire:c.fire,hero,pets:supports,ammo:c.ammo||undefined,mapId:candidate?.mapId});
  syncCampaignView(screen,session);
  return {config:c,level,session,screen,candidate,mapId};
}