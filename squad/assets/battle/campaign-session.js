// CD-E07-A: campaign generation/progression is supplied by G01; only BR/L2 executes the encounter.
// No DOM, Wallet, legacy tick or storage dependency. The app owns settlement and save publication.
import {createBattle, restoreBattle} from './runtime.js';
import {questFactsFromBattle} from './campaign-quest-facts.js';
import {productRequiredAhead, projectWeaponModifiers,CAMPAIGN_CRATE_RANK,supportCoinMultiplier,bossGrade,bodyWeaponId} from './product.js';
import {nice} from '../kernel/math.js';
import {c1BossDef, c1BossHpMul, c1GrowthPilotOpening} from '../c1.js';
import {LANES} from './terrain.js';
import {MAX_N, ROAD} from './geometry.js';
import {MAX_MAGNITUDE, MAX_RATE} from './l2/engine.js';
import {hash} from '../kernel/hash.js';
import {STAGE_ROUTES} from './stage-routes.js';
import {PURSUIT_MODE_SCALE,FOE_ROAD_TUNING,FOE_COIN_WORTH} from '../catalog/battle-foes.js';
import {bodySize} from './boss-duel.js';

export const CAMPAIGN_SESSION_VERSION = 2;

/* Approved stage routes (generated data, see stage-routes.js). A route replaces only the road to the
 * existing boss: geometry, foe placement, traps and gates. Stage ID, boss, narrative, joins and unlocks
 * are not route fields. The fingerprint pins the generated base, so a re-generated base never takes a stale route. */
export const STAGE_ROUTE_KEYS = Object.freeze(['arenaZ','stopZ','rows','foes','props','saws','rocks','mines','fires','pads','winds','divs','lanes','marks','flames','nextId']);
const FINGERPRINT_KEYS = Object.freeze(['L','cycle','speed','par','learn',...STAGE_ROUTE_KEYS]);
export const STAGE_ROUTE_SCOPES = Object.freeze(['growthV3','all']);
export function stageRouteFingerprint(level) {
  const o={};
  for (const k of FINGERPRINT_KEYS) if (level[k]!==undefined) o[k]=level[k];
  return hash(JSON.stringify(o)).toString(16).padStart(8,'0');
}
export const stageRouteKey = (L,cycle=1) => (cycle??1)+':'+L;
/** Approval id: the routed level and the scope it is approved for. A scope change is a new candidate to approve. */
export const stageRouteApprovalId = (routedFingerprint, scope) => hash(routedFingerprint+'|'+scope).toString(16).padStart(8,'0');
/** Main-story level for a sortie: the approved route when this sortie reads it, otherwise the level unchanged.
 *  The simulator passes its own `routes` table through this same function. */
export function mainStoryLevel(level,{kind='campaign',growthV3=false,routes=STAGE_ROUTES}={}) {
  if (kind!=='campaign'||level.battleProfile||level.mapType) return level; // generated maps are never re-routed
  const route=routes[stageRouteKey(level.L,level.cycle)];
  if (!route||typeof route!=='object'||!STAGE_ROUTE_SCOPES.includes(route.scope)||(route.scope==='growthV3'&&!growthV3)) return level;
  if (!route.patch||typeof route.patch!=='object'||Array.isArray(route.patch)) return level; // damaged data is never read
  if (stageRouteApprovalId(route.routed,route.scope)!==route.candidate) return level; // scope edited without re-approval
  if (stageRouteFingerprint(level)!==route.base) return level; // custom/candidate or already-routed level
  const out=structuredClone(level);
  for (const k of Object.keys(route.patch)) {
    if (!STAGE_ROUTE_KEYS.includes(k)) return level; // not a road field
    out[k]=structuredClone(route.patch[k]);
  }
  // Final check: the road actually applied must be the approved road (data edited after approval is never read).
  return stageRouteFingerprint(out)===route.routed ? out : level;
}
const kinds = new Set(['campaign','learning','patrol','attract']);
const byZ = (a,b) => a.z-b.z;
const byZ0 = (a,b) => a.z0-b.z0;
function paceGrowthOpening(stage, p) {
  if (!p) return;
  const later=stage.foes.findIndex(f=>f.z>=p.before);
  const count=later<0?stage.foes.length:later;
  if (count === 0) return;
  // Only the identified opening wave, never move a later wave into the arena/gate transition.
  const end=p.start+Math.max(0,count-1)*p.spacing;
  if (end >= Math.min(stage.arenaZ, stage.foes[later]?.z ?? Infinity)) return;
  stage.foes=stage.foes.map((f,i)=>i<count?{...f,z:p.start+i*p.spacing}:f);
  const first=stage.rows.find(r=>r.z<p.start && r.cells.some(c=>c.op==='add' && c.value>0));
  const cell=first?.cells.find(c=>c.op==='add' && c.value>0);
  if (cell) {
    cell.value=Math.max(cell.value,p.supply);
    if (cell.shot) cell.shot={...cell.shot,cap:Math.max(cell.shot.cap,p.supply)};
  }

}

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
  const foes=level.foes.map(f=>{
    const def=get(content,'bfoe','bfoe:'+(f.as??f.elite??f.kind)).id,tune=FOE_ROAD_TUNING[def];
    return {def,x:f.x,z:f.z,hp:f.hp===undefined?undefined:f.hp*(tune?.hp??1),
      speed:f.spd===undefined?undefined:f.spd*(tune?.speed??1),...(f.at===undefined?{}:{at:f.at})};
  }).sort(byZ);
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
      return {...loc,halfX:(p.x1-p.x0)/2,def:'bprop:reward-crate',rewardKey,...(p.lg?{group:'campaign:lucky:'+p.lg}:{})};
    }
    if (!props.has(p.kind)) throw new TypeError('Unmapped campaign prop '+p.kind);
    return {...loc,def:get(content,'bprop','bprop:'+p.kind).id};
  });
  objects.push(...(level.saws??[]).map(({x,z})=>({def:'bprop:saw',x,z})),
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
      !Number.isFinite(a.speed)||a.speed<0||a.speed>MAX_RATE||
      (a.attack!==undefined&&(!Number.isFinite(a.attack)||a.attack<=0||a.attack>MAX_MAGNITUDE))||
      (a.bodies!==undefined&&!bodySize(a.bodies)))
    throw new TypeError('Invalid campaign arena');
  get(content,'bboss',a.boss);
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
  // Kill coins follow the road's worth, not its head count: a horde of thin bodies does not mint coins.
  const coinKills=Math.floor(Object.entries(result.kills.byDef).reduce((n,[def,count])=>n+(def.startsWith('bfoe:')?count*(FOE_COIN_WORTH[def]??1):0),0));
  return Object.freeze({runId:result.runId,kind:result.mode.kind,outcome:result.outcome,level:result.mode.level,cycle:result.mode.cycle,
    tag:result.mode.tag,grade:result.mode.grade,cause:result.cause,
    troops:result.troops,kills,...(coinKills===kills?{}:{coinKills}),crateCoins,specials:result.specials.length,questFacts:questFactsFromBattle(result,key=>rewards[key],activity),unresolved:Object.freeze(unresolved)});
}

const portsFor = (mode, rewards, traceFoes) => ({
  traceFoes,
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

// CD-BAL: the V3 campaign reference is a typical arrival, not the golden par — a player who misses some gates still meets
// legacy-like fights (sloppy-gate bot clears what legacy clears; greedy-bot stars match legacy). Endless keeps its own B=100.
export const GROWTH_CAMPAIGN_REFERENCE = 0.7;
// CD-BAL 6 (P02 V3, 2026-12-20): par is the golden END troops; on multiplier-gate stages it reaches the hundreds/thousands while
// the road is fought with tens. The reference reads par only up to this cap (B ≤ 105), so V3 (firepower ∝ troops) meets
// foes converted for the troops that actually fight them. Stages at or below the cap keep par × 0.7.
export const GROWTH_CAMPAIGN_PAR_CAP = 150;
export const campaignGrowthReference = par => Math.max(1,Math.round(Math.min(par,GROWTH_CAMPAIGN_PAR_CAP)*GROWTH_CAMPAIGN_REFERENCE));
/** 레벨과 출격 편성으로 캠페인 전투 한 판을 만든다. */
export function createCampaignSession({content,level,runId,kind='campaign',biome,bossGap,star3Troops,growthV3=false,spitLead=true,troopPromotion=false,
  start,fire=0,weapon='rifle',ammo=[],hero,supports=[],coinSupports=supports,specials=[],specialCap=3,cap=MAX_N,traceFoes=false,stageRoutes=STAGE_ROUTES,battleProfile=level.battleProfile}) {
  if (!kinds.has(kind)||!Number.isFinite(bossGap)||bossGap<=0||!Number.isSafeInteger(fire)||fire<0)
    throw new TypeError('Invalid campaign launch metadata');
  if(battleProfile && (typeof battleProfile.bossId!=='string'||!battleProfile.bossId))throw new TypeError('Invalid campaign battle profile');
  level=mainStoryLevel(level,{kind,growthV3,routes:stageRoutes});
  const {stage,rewards}=projectCampaignStage(content,level);
  // A generated map (level.mapType) already carries its opening and boss HP; the per-stage tables belong to the older roads.
  const authored = !level.mapType;
  const pilot = authored && !battleProfile && growthV3 && kind==='campaign' ? c1GrowthPilotOpening(level.L,level.cycle??1) : undefined;
  paceGrowthOpening(stage,pilot);
  // Fixed stage reference from the campaign's star target at launch, not live troops.
  if(kind==='campaign'&&star3Troops!==undefined) stage.star3Troops=star3Troops;
  const selected=kind==='campaign' ? c1BossDef(level.L,level.cycle??1) : null;
  const boss=get(content,'bboss',battleProfile?.bossId??selected??'bboss:'+biome).id;
  const mode={win:'boss',kind,level:level.L,cycle:level.cycle??1,tag:level.tag,grade:bossGrade(level.tag),pursuit:level.pursuit??PURSUIT_MODE_SCALE.campaign,
    ...(growthV3 ? {growthV3:campaignGrowthReference(level.par)} : {}),
    ...(spitLead && kind==='campaign' ? {spitLead:true} : {}),
    ...(troopPromotion&&kind==='campaign'?{troopPromotion:true}:{}),
    arena:{kind:'enterArena',boss,dz:bossGap,hp:level.bossHp*(pilot?.bossHpMul ?? 1)*(authored&&selected&&!battleProfile?c1BossHpMul(level.L,level.cycle??1):1),speed:level.params.bossWalk,
      ...(level.bossAttack===undefined?{}:{attack:level.bossAttack}),...(level.bossBodies===undefined?{}:{bodies:level.bossBodies})}};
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
  const battle=createBattle({content,config,ports:portsFor(mode,rewards,traceFoes)});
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
    step:battle.step, view:battle.view, cues:battle.cues, facts:battle.facts, growth:battle.growth, result:battle.result,
    rewardInfo:key=>rewardIndex[key]?Object.freeze({...rewardIndex[key]}):null,
    settlementFacts:()=>{const result=battle.result();return result?campaignSettlementFacts(result,rewardIndex,{heroUses:battle.view().hero?.uses??0}):null;},
    coinMultiplier:()=>supportCoinMultiplier({runId:config.runId,seed:config.seed,outcome:battle.facts().phase,supports:entries}),
    abort:()=>battle.command({kind:'abort'}),
    checkpoint:()=>({v:CAMPAIGN_SESSION_VERSION,battle:battle.checkpoint(),coinSupports:structuredClone(entries),rewards:structuredClone(rewardIndex)}),
  });
}

/** 저장해 둔 캠페인 전투를 검사한 뒤 이어서 연다. */
export function restoreCampaignSession({content,checkpoint,traceFoes=false}) {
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
  const b=restoreBattle({content,checkpoint:checkpoint.battle,ports:portsFor(mode,rewards,traceFoes)});
  return sessionOf(b,rewards,checkpoint.coinSupports);
}
