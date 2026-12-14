// CD-E07-A: campaign generation/progression is supplied by G01; only BR/L2 executes the encounter.
// No DOM, Wallet, legacy tick or storage dependency. The app owns settlement and save publication.
import {createBattle, restoreBattle, BATTLE_STATE_VERSION} from './runtime.js';
import {BATTLE_RULES_VERSION} from './content.js';
import {campaignBossPatterns} from '../mode/campaign.js';
import {referenceDps as dps} from '../catalog/combat-tuning.js';
import {BOSS_PAT} from '../roster.js';
import {bossDefinition,validateBossReference} from './foes.js';
import {questFactsFromBattle} from './campaign-quest-facts.js';
import {productRequiredAhead, projectWeaponModifiers,CAMPAIGN_CRATE_RANK,supportCoinMultiplier,bossGrade,bodyWeaponId} from './product.js';
import {nice} from '../kernel/math.js';
import {LANES} from './terrain.js';
import {MAX_N, ROAD} from './geometry.js';
import {MAX_MAGNITUDE, MAX_RATE} from './l2/engine.js';

export const CAMPAIGN_SESSION_VERSION = 2;
// Version admission only; restoreBattle still verifies content and all state.
export const canResumeCampaignVersion = cp => cp?.v===CAMPAIGN_SESSION_VERSION &&
  cp.battle?.v===BATTLE_STATE_VERSION && cp.battle.battleRules===BATTLE_RULES_VERSION;
const kinds = new Set(['campaign','learning','patrol','attract']);
const byZ = (a,b) => a.z-b.z;
const byZ0 = (a,b) => a.z0-b.z0;
const props = new Set(['wall','door','drum','roll','saw','rock','mine','shutter']);
const clampRoad = n => Math.max(-ROAD, Math.min(ROAD, n));
function bandWalls(level) {
  const result = (level.divs ?? []).map(({z0,z1})=>({x:0,z0,z1}));
  for (const {z0,z1,open} of level.lanes ?? []) {
    for (let i=0;i<2;i++) {
      const x=(2*i-1)*ROAD/3;
      let closed=z0;
      for (const [,lo,hi] of open.filter(g=>g[0]===i).sort((a,b)=>a[1]-b[1])) {
        if (lo>closed) result.push({x,z0:closed,z1:Math.min(z1,lo)});
        closed=Math.max(closed,hi);
      }
      if (closed<z1) result.push({x,z0:closed,z1});
    }
  }
  return result.sort(byZ0);
}
const get = (content,ns,id) => content.battle.require(ns,id);
/** Give generated objects their own HP/placement and keep rule/content IDs from E06.
 * External crate descriptors remain mode-owned; a distinct key is carried by each receipt. */
export function projectCampaignStage(content, level, {scope='campaign',endless=false}={}) {
  const rewards={};
  const rows=level.rows.map(row=>({z:row.z,cells:row.cells.map(c=>({
    x0:c.x0,x1:c.x1,op:c.op,value:c.v,
    ...(c.op==='unit'?{special:get(content,'bspecial','bspecial:'+c.k).id}:{}),
    ...(c.step>0 && c.cap>c.v && (c.op==='add'||c.op==='mul') ?
      {shot:{per:c.step,step:1,cap:c.cap}}:{}),
  }))})).sort(byZ);
  const foes=level.foes.map(f=>({def:get(content,'bfoe','bfoe:'+(f.elite??f.kind)).id,
    x:f.x,z:f.z,hp:f.hp,speed:f.spd,...(f.at===undefined?{}:{at:f.at})})).sort(byZ);
  const objects=level.props.map(p=>{
    const loc={x:(p.x0+p.x1)/2,z:p.z,hp:p.hp};
    if (p.kind==='crate'||p.kind==='cage') {
      if (!p.reward||!['men','unit','coin','gun','lucky',...(endless?['fx','gunlv']:[])].includes(p.reward.type))
        throw new TypeError('Unsupported campaign supply on prop '+p.id);
      if (p.reward.type==='unit') get(content,'bspecial','bspecial:'+p.reward.k);
      const rewardKey=scope+':prop:'+p.id;
      if (Object.hasOwn(rewards,rewardKey)) throw new TypeError('Duplicate campaign prop '+p.id);
      const {type,v,k,size}=p.reward;
      rewards[rewardKey]=endless?{...p.reward,propId:p.id,...(p.lg?{group:p.lg}:{}),...(p.treasure?{treasure:true}:{})}:type==='unit'?{type,k}:type==='lucky'?{type,size,grouped:!!p.lg,treasure:!!p.treasure}:type==='gun'?{type}:{type,v};
      return {...loc,def:'bprop:reward-crate',rewardKey,...(p.lg?{group:'campaign:lucky:'+p.lg}:{})};
    }
    if (!props.has(p.kind)) throw new TypeError('Unmapped campaign prop '+p.kind);
    return {...loc,def:get(content,'bprop','bprop:'+p.kind).id};
  });
  objects.push(...(level.saws??[]).map(({x,z,trap,xa,xb,spd,dir})=>({def:'bprop:saw',x,z,
    // Preserve the authored half-road sweep, without changing the common saw hit shape or damage.
    ...(trap&&xa*xb>0 ? {sweep:{min:xa,max:xb,speed:spd,dir}} : {})})),
    ...(level.rocks??[]).map(({x,z})=>({def:'bprop:rock',x,z})),
    ...(level.mines??[]).map(({x,z})=>({def:'bprop:mine',x,z})));
  const stage={speed:level.speed,arenaZ:level.arenaZ,rows,foes,props:objects.sort(byZ),walls:bandWalls(level),
    pads:(level.pads??[]).map(p=>({x0:clampRoad(p.x0),x1:clampRoad(p.x1),z0:p.z,z1:p.z+p.len,mul:p.mul})).sort(byZ0),
    winds:(level.winds??[]).map(w=>({z0:w.z,z1:w.z+w.len,vx:w.v})).sort(byZ0),
    zones:(level.fires??[]).map(f=>({def:'bzone:fire',x0:clampRoad(f.x-f.w/2),x1:clampRoad(f.x+f.w/2),
      z0:f.z-f.len/2,z1:f.z+f.len/2})).sort(byZ0)};
  stage.window={ahead:productRequiredAhead(content,stage),back:14};
  return {stage,rewards};
}

function validateArena(content, mode) {
  const a=mode.arena;
  if (a?.kind!=='enterArena'||!Number.isFinite(a.dz)||a.dz<=0||
      !Number.isFinite(a.hp)||a.hp<=0||a.hp>MAX_MAGNITUDE||
      !Number.isFinite(a.speed)||a.speed<0||a.speed>MAX_RATE)
    throw new TypeError('Invalid campaign arena');
  bossDefinition(content,a.boss,a.extraPatterns,a.kingPatterns,a.patternUp);
  validateBossReference(a);
}

/** Immutable projection for the application's existing settlement writer.
 * Calling repeatedly is read-only. No Wallet, receipt, save or progression mutation here. */
export function campaignSettlementFacts(result,rewards,activity={}) {
  if (!result||!['won','lost','aborted'].includes(result.outcome)) return null;
  let crateCoins=0;
  const unresolved=[];
  for (const receipt of result.stats.rewards??[]) {
    const r=rewards[receipt.key];
    if (!r) throw new TypeError('Unknown campaign settlement reward '+receipt.key);
    if (r.type==='coin') crateCoins+=r.v;
    else if(r.type==='lucky'&&r.size===1&&receipt.claimed)crateCoins+=13;
    else if (!receipt.claimed) unresolved.push(Object.freeze({key:receipt.key,type:r.type}));
  }
  const kills=Object.entries(result.kills.byDef).reduce((n,[def,count])=>n+(def.startsWith('bfoe:')?count:0),0);
  return Object.freeze({runId:result.runId,kind:result.mode.kind,outcome:result.outcome,level:result.mode.level,cycle:result.mode.cycle,
    tag:result.mode.tag,grade:result.mode.grade,cause:result.cause,
    troops:result.troops,kills,crateCoins,specials:result.specials.length,questFacts:questFactsFromBattle(result,key=>rewards[key],activity),unresolved:Object.freeze(unresolved)});
}

const portsFor = (mode, rewards) => ({
  onFact(f, live) {
    if (['won','lost','aborted'].includes(live.phase)) return [];
    if (f.kind==='segmentEnd') return [mode.arena];
    if (f.kind!=='rewardEarned') return [];
    const row=rewards[f.receipt.key];
    if (!row) throw new Error('Unknown campaign reward '+f.receipt.key);
    const gain=n=>({kind:'grantTroops',n,why:'crate'});
    const raise=fallback=>({kind:'raiseRank',src:'campaign:crate-rank',mod:CAMPAIGN_CRATE_RANK,fallback});
    const part=p=>Math.max(1,Math.round(live.n*p));
    const commands=row.type==='men'?[gain(row.v)]:
      row.type==='unit'?[{kind:'addSpecial',special:'bspecial:'+row.k}]:
      row.type==='gun'?[raise(Math.max(5,nice(live.n*.2)))]:
      row.type==='coin'?[gain(0)]:
      row.type==='lucky'?(row.size===0?[{kind:'trapLoss',n:part(LANES.trap)}]:
        row.size===1?[gain(part(.1))]:row.size===2?[gain(part(.3))]:
        [raise(part(.3)),gain(part(row.grouped?LANES.big:.4))]):[];
    return commands.length?[{kind:'claimReward',id:f.receipt.id,commands}]:[];
  },
});

export function createCampaignSession({content,level,runId,kind='campaign',biome,bossGap,
  start,fire=0,weapon='rifle',ammo=[],hero,supports=[],coinSupports=supports,specials=[],specialCap=3,cap=MAX_N}) {
  if (!kinds.has(kind)||!Number.isFinite(bossGap)||bossGap<=0||!Number.isSafeInteger(fire)||fire<0)
    throw new TypeError('Invalid campaign launch metadata');
  const {stage,rewards}=projectCampaignStage(content,level);
  const boss=get(content,'bboss','bboss:'+biome).id;
  const learned=campaignBossPatterns({L:level.L,cyc:level.cycle??1,learn:level.learn},level.tag);
  const base=content.battle.require('bboss',boss).data.patterns.map(p=>p.role);
  const extra=learned.pats.map(p=>p.k).filter(role=>!base.includes(role));
  const composition=learned.king?{kingPatterns:learned.pats.map(p=>p.k).filter(k=>k!=='slam').slice(0,4)}
    :extra.length?{extraPatterns:extra}:{};
  const roles=learned.king?[...base,'slam',...composition.kingPatterns]:[...base,...extra];
  const patternUp=Object.fromEntries(learned.pats.filter(p=>roles.includes(p.k)).map(p=>[p.k,p.up]));
  composition.patternUp=patternUp;
  const reference=level.arrive||level.params.P;
  if(reference>0)composition.escortHp=Math.max(1,Math.round(BOSS_PAT.charge.hp*.1*dps(reference,0,level.fireE||0)));
  const mode={win:'boss',kind,level:level.L,cycle:level.cycle??1,tag:level.tag,grade:bossGrade(level.tag),
    arena:{kind:'enterArena',boss,dz:bossGap,hp:level.bossHp,speed:level.params.bossWalk,...composition}};
  validateArena(content,mode);
  const kitLevels=Object.fromEntries([
    ...(hero?[[get(content,'bhero','bhero:'+hero.id).id,hero.lv]]:[]),
    ...supports.map(s=>[get(content,'bsupport','bsupport:'+s.id).id,s.lv]),
  ]);
  const config={runId,seed:level.seed>>>0,squad:'bsquad:main',stage,mode,
    initial:{troops:start,cap,weapon:bodyWeaponId(weapon),attackMul:1+0.05*fire,
      ...(hero?.charge===undefined?{}:{heroCharge:hero.charge})},
    loadout:{kitMode:'attack',kitLevels,referenceTroops:start,facilities:[],specialCap,
      ...(hero?{hero:'bhero:'+hero.id}:{}),supports:supports.map(x=>'bsupport:'+x.id),
      specials:specials.map(x=>'bspecial:'+x.id),specialLevels:Object.fromEntries(specials.map(x=>['bspecial:'+x.id,x.lv]))}};
  const battle=createBattle({content,config,ports:portsFor(mode,rewards)});
  const add=['bmod:ally-saw-special-guard',...projectWeaponModifiers({weapon,ammo})].map(mod=>({mod,src:'campaign:launch'}));
  if (add.length) {
    const applied=battle.command({kind:'setMods',add});
    if(!applied.ok) throw new Error('Campaign loadout: '+applied.reason);
  }
  return sessionOf(battle,rewards,coinSupports);
}

function sessionOf(battle,rewards,supports) {
  const entries=structuredClone(supports);
  const config=battle.checkpoint().config;
  const rewardIndex=structuredClone(rewards);
  return Object.freeze({
    step:battle.step, view:battle.view, heroActiveDuration:battle.heroActiveDuration, cues:battle.cues, facts:battle.facts, result:battle.result,
    rewardInfo:key=>rewardIndex[key]?Object.freeze({...rewardIndex[key]}):null,
    settlementFacts:()=>{const result=battle.result();return result?campaignSettlementFacts(result,rewardIndex,{heroUses:battle.view().hero?.uses??0}):null;},
    coinMultiplier:()=>supportCoinMultiplier({runId:config.runId,seed:config.seed,outcome:battle.facts().phase,supports:entries}),
    abort:()=>battle.command({kind:'abort'}),
    checkpoint:()=>({v:CAMPAIGN_SESSION_VERSION,battle:battle.checkpoint(),coinSupports:structuredClone(entries),rewards:structuredClone(rewardIndex)}),
  });
}

export function restoreCampaignSession({content,checkpoint}) {
  const mode=checkpoint?.battle?.config?.mode;
  if (checkpoint?.v!==CAMPAIGN_SESSION_VERSION||!kinds.has(mode?.kind)||mode.win!=='boss'||
      mode.arena?.kind!=='enterArena'||!Array.isArray(checkpoint.coinSupports)||checkpoint.coinSupports.some(p=>typeof p?.id!=='string'||!Number.isSafeInteger(p.lv)||p.lv<1)||!checkpoint.rewards||Array.isArray(checkpoint.rewards))
    throw new TypeError('Unsupported campaign checkpoint');
  validateArena(content,mode);
  const rewards=structuredClone(checkpoint.rewards);
  const stageKeys=checkpoint.battle.config.stage.props.filter(x=>x.rewardKey!==undefined).map(x=>x.rewardKey);
  if (new Set(stageKeys).size!==stageKeys.length||Object.keys(rewards).length!==stageKeys.length||stageKeys.some(k=>{
    const r=rewards[k];
    switch(r?.type) {
      case 'men': case 'coin': return !Number.isSafeInteger(r.v)||r.v<0;
      case 'unit': return !content.battle.get('bspecial','bspecial:'+r.k);
      case 'gun': return false;
      case 'lucky': return !Number.isSafeInteger(r.size)||r.size<0||r.size>3;
      default: return true;
    }
  })) throw new TypeError('Invalid campaign reward index');
  if(checkpoint.battle.clock.phase==='arena')for(const k of ['extraPatterns','kingPatterns','patternUp','escortHp'])
    if(JSON.stringify(checkpoint.battle.foes.boss?.[k])!==JSON.stringify(mode.arena[k]))throw new TypeError('BR and G01 boss composition disagree');
  const b=restoreBattle({content,checkpoint:checkpoint.battle,ports:portsFor(mode,rewards)});
  return sessionOf(b,rewards,checkpoint.coinSupports);
}
