// CD-E07 B4. Raid/repair generation and the permanent ledger remain G03/M03-owned.
// The old initializer supplies resolved layout, wave scale, consumables and roster only.
import {createBattle} from './runtime.js';
import {productRequiredAhead,bossGrade} from './product.js';
import {projectCampaignStage} from './campaign-session.js';
import {DT} from '../kernel/contracts.js';
import {midBossOf} from '../c1.js';
import {MAX_N} from './geometry.js';
import {PURSUIT_MODE_SCALE} from '../catalog/battle-foes.js';

// Terminal-only projection. Index, not definition, distinguishes two barricades.
export function raidSettlementFacts(result,sources,raid) {
  if(!result||!['won','lost','aborted'].includes(result.outcome))return null;
  if(result.facilities.length!==sources.length)throw new TypeError('Raid facility result/layout mismatch');
  const facilities=Object.freeze(result.facilities.map((f,index)=>{
    const src=sources[index];if(f.def!==src.def||f.lv!==src.level)throw new TypeError('Raid facility result/source mismatch');
    return Object.freeze({...f,index,id:src.id,scope:src.scope,broke:f.broke?Object.freeze({...f.broke}):null});
  }));
  const kills=Object.entries(result.kills.byDef).reduce((n,[def,count])=>n+(def.startsWith('bfoe:')?count:0),0);
  return Object.freeze({runId:result.runId,kind:result.mode.kind,level:result.mode.level,cycle:result.mode.cycle,k:raid.k,
    grade:result.mode.grade,outcome:result.outcome,cause:result.cause,troops:result.troops,kills,facilities,
    ...(result.breach===undefined?{}:{breach:result.breach,breachLimit:result.mode.breach.limit}),
    townFacilities:Object.freeze(facilities.filter(f=>f.scope==='town')),runOnlyFacilities:Object.freeze(facilities.filter(f=>f.scope==='run-only'))});
}

/** 걸어오는 홀린 주민: 맞이하면 병력이 늘고(grantTroops), 지나치면 마을로 들어간다. 적의 표적도 아군의 표적도 아니다. */
function folkRunner(battle,front) {
  const rule=front?.folkRule, groups=(front?.folk??[]).map((g,id)=>({id,...g,state:'wait',tick:-1}));
  const view=()=>Object.freeze(groups.filter(g=>g.state!=='wait').map(g=>Object.freeze({...g})));
  return {view,joined:()=>groups.reduce((n,g)=>n+(g.state==='join'?g.n:0),0),
    step(facts) {
      if(facts.phase!=='run'&&facts.phase!=='arena')return;
      let squad=null;
      for(const g of groups) {
        if(g.state==='wait'){if(facts.phase==='run'&&facts.tick*DT>=g.at)g.state='walk';continue;}
        if(g.state!=='walk')continue;
        g.z-=rule.speed*DT;
        if(g.z<=rule.homeZ){g.state='home';continue;}
        if(g.z>rule.meetZ)continue;
        squad??=battle.view().squad;
        if(Math.abs(g.x-squad.x)>rule.reach)continue;
        const r=battle.command({kind:'grantTroops',n:g.n,why:'crate'});
        if(!r.ok)throw new Error('Raid folk: '+r.reason);
        g.state='join';g.tick=facts.tick;
      }
    }};
}

/** 몰려오는 적과 마을 방어시설로 방어전 한 판을 만든다. */
export function createRaidSession({content,level,screen,runId,biome,bossGap,armorPerLevel}) {
  const front=screen.raid.front;
  const layout=screen.raid.facilities??[];
  const facilities=layout.map(f=>({def:'bfacility:'+f.id,x:f.x,z:f.z,level:f.level,active:f.active}));
  const sources=layout.map(f=>({def:'bfacility:'+f.id,id:f.id,level:f.level,scope:'town'}));
  const raid=Object.freeze({k:screen.raid.k});
  // Squad gear follows the town prefix: it exists for this battle only and is never a town facility.
  const crew=[], field=(cls,id,def,x,z,extra={},parts=[[0,0]])=>{
    crew.push(Object.freeze({cls,id,index:facilities.length,x,z,parts}));
    facilities.push({def:'bfacility:'+def,x,z,level:1,active:true,...extra});
    sources.push({def:'bfacility:'+def,id,level:1,scope:'run-only'});
  };
  if(screen.raid.wall>0)field('engineer','run-wall','squad-wall',0,4.2,{durability:screen.raid.wall},[[-3,0],[0,0],[3,0]]);
  if(front&&screen.raid.flare>0)field('scout','run-flare','squad-flare-'+screen.raid.flare,2.6,-3);
  const source={...level,rows:screen.rows,props:screen.props,foes:front?
    front.pending.map(w=>({...w.foe,at:w.at})):screen.foes,
    speed:front?0:level.speed,arenaZ:front?undefined:level.arenaZ,saws:screen.saws};
  if(front)for(const k of ['pads','divs','lanes','winds','fires','rocks','mines'])delete source[k];
  const {stage,rewards}=projectCampaignStage(content,source);
  if(front)delete stage.arenaZ;
  stage.window.ahead=productRequiredAhead(content,stage,{facilityMaxZ:Math.max(0,...facilities.map(f=>f.z))});
  const boss=midBossOf(biome)??'bboss:'+biome, arena={kind:'enterArena',boss,dz:bossGap,hp:screen.bossHp,speed:level.params.bossWalk,...(front?.blow?{attack:front.blow}:{})};
  content.battle.require('bboss',boss);
  const start=screen.squad.n, hero=screen.hero?'bhero:'+screen.hero.id:undefined;
  const specials=screen.squad.sp.map(f=>'bspecial:'+f.k);
  const config={runId,seed:level.seed>>>0,squad:'bsquad:main',stage,
    mode:{win:'boss',kind:'defense',level:level.L,cycle:screen.raid.c,grade:bossGrade(level.tag),pursuit:PURSUIT_MODE_SCALE.raid,...(front?{breach:{limit:front.breachLimit,depth:front.passed}}:{})},
    initial:{troops:start,cap:MAX_N,attackMul:1+.05*screen.fireLv,lossMul:(front?.bite??1)/(1+armorPerLevel*screen.raid.armor),
      ...(hero?{heroCharge:35}:{})},
    loadout:{specialCap:3,specials,specialLevels:Object.fromEntries(screen.squad.sp.map(f=>['bspecial:'+f.k,f.lv])),facilities,
      kitMode:'defense',referenceTroops:start,...(hero?{hero,kitLevels:{[hero]:screen.hero.lv}}:{})}};
  const b=createBattle({config,content,ports:{onFact(f,live){
    if(['won','lost','aborted'].includes(live.phase))return [];
    if(f.kind==='segmentEnd')return [arena];
    if(f.kind!=='rewardEarned')return [];
    const r=rewards[f.receipt.key];
    const commands=r?.type==='men'?[{kind:'grantTroops',n:r.v,why:'crate'}]:
      r?.type==='unit'?[{kind:'addSpecial',special:'bspecial:'+r.k}]:[];
    return commands.length?[{kind:'claimReward',id:f.receipt.id,commands}]:[];
  }}});
  const equip=b.command({kind:'setMods',add:[{src:'raid:launch',mod:'bmod:ally-saw-special-guard'}]});
  if(!equip.ok)throw new Error('Raid loadout: '+equip.reason);
  const folk=folkRunner(b,front);
  return Object.freeze({folk:folk.view,folkJoined:folk.joined,breachLimit:front?.breachLimit??0,crew:Object.freeze(crew),view:b.view,facts:b.facts,result:b.result,cues:b.cues,settlementFacts:()=>raidSettlementFacts(b.result(),sources,raid),
    rewardInfo:key=>rewards[key]?Object.freeze({...rewards[key]}):null,
    step(input){
      const f=b.facts();
      if(front&&f.phase==='run'&&f.tick*DT>=front.bossAt){
        const r=b.command(arena);if(!r.ok)throw new Error('Raid arena: '+r.reason);
      }
      folk.step(f);
      return b.step(input);
    },
  });
}
