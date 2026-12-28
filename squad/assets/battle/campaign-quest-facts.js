// Read-only campaign terminal facts for quests, shared by G01/M01/M05.
// No runtime state, RNG, source-attribution requirement or save changes.
import {battle as foes} from '../catalog/battle-foes.js';
const WORTH=new Map(foes.filter(x=>x.namespace==='bfoe'&&x.data.worth!==undefined).map(x=>[x.id,x.data.worth]));
const count=n=>Number.isSafeInteger(n)&&n>=0;
const numeric=n=>Number.isFinite(n)&&n>=0;
const map=x=>x&&typeof x==='object'&&!Array.isArray(x);
const sum=(o,match)=>Object.entries(o).reduce((n,[id,v])=>n+(match(id)?v:0),0);
const boss=id=>id.startsWith('bboss:');
// Obstacles a boss brings (walls, burning drums) and its decoys are not zombies.
const DRUMS=new Set(['bfoe:rolling-drum','bfoe:hot-drum']),SCENERY=new Set([...DRUMS,'bfoe:wall','bfoe:wall-weak','bfoe:decoy','bfoe:snowball','bfoe:hot-coal']);
const foe=id=>id.startsWith('bfoe:')&&!SCENERY.has(id);
const special=role=>role.startsWith('special:');
const companion=role=>role.startsWith('hero:')||role.startsWith('support:');
function rolesTotal(roles,roleMatch,targetMatch){
  if(!map(roles)||!Object.values(roles).every(x=>map(x)&&Object.values(x).every(numeric)))return undefined;
  return Object.entries(roles).reduce((n,[role,targets])=>n+(roleMatch(role)?sum(targets,targetMatch):0),0);
}
/** 처치 수를 적의 값으로 센다(코인 · 의뢰). 무리 좀비는 스무 마리가 한 마리다. */
export const killWorth=(byDef,match=id=>id.startsWith('bfoe:'))=>Math.floor(Math.round(Object.entries(byDef).reduce((n,[id,v])=>n+(match(id)?v*(WORTH.get(id)??1):0),0)*20)/20);
/** 끝난 전투 결과에서 의뢰 판정에 쓰는 수치(상자 · 처치 · 보스 피해 · 손실)를 뽑는다. */
export function questFactsFromBattle(result,rewardInfo,{heroUses}={}){
  if(!result||!['won','lost','aborted'].includes(result.outcome))throw new TypeError('Terminal result required');
  const receipts=result.stats?.rewards??[],luck=[0,0,0,0];
  let treasure=0,treasureKnown=true,rocketCrates=0;
  for(const receipt of receipts){
    const r=rewardInfo(receipt.key);
    if(!r)throw new TypeError('Missing reward descriptor');
    if(r.type==='unit'&&r.k==='rocket'&&receipt.claimed===true)rocketCrates++;
    if(r.type==='lucky'){
      if(!Number.isInteger(r.size)||r.size<0||r.size>3)throw new TypeError('Invalid lucky size');
      luck[r.size]++;
      if(typeof r.treasure!=='boolean')treasureKnown=false;
      else if(r.treasure)treasure++;
    }
  }
  const byDef=result.kills?.byDef;
  const kills=byDef&&Object.values(byDef).every(count)?killWorth(byDef):undefined;
  const a=result.stats?.activity,t=result.troops;
  const loss=t?.byCause;
  const lossesByCause=map(loss)&&Object.values(loss).every(x=>map(x)&&count(x.lost))?
    Object.freeze(Object.fromEntries(Object.entries(loss).map(([k,v])=>[k,v.lost]))):undefined;
  const damage=result.contributions?.byRole;
  const bossDamage=rolesTotal(damage,()=>true,boss);
  const specialBossDamage=rolesTotal(damage,special,boss);
  const companionBossDamage=rolesTotal(damage,companion,boss);
  const specialKills=rolesTotal(result.stats?.kills,special,foe);
  const validTargets=map(byDef)&&Object.values(byDef).every(count);
  const metrics={
    rocketCrates,
    ...(count(heroUses)?{heroUses}:{}),
    ...(count(a?.spUp)?{specialUp:a.spUp}:{}),
    ...(count(t?.healed)?{healed:t.healed}:{}),
    ...(count(loss?.gate?.gained)?{gateGain:loss.gate.gained}:map(loss)&&!Object.hasOwn(loss,'gate')?{gateGain:0}:{}),
    ...(validTargets?{drums:sum(byDef,id=>['bprop:drum','bprop:roll'].includes(id)||DRUMS.has(id)),
      walls:sum(byDef,id=>['bprop:wall','bprop:door','bprop:shutter','bfoe:wall','bfoe:wall-weak'].includes(id))}:{}),
    ...(count(specialKills)?{specialKills}:{}),
    ...(numeric(specialBossDamage)?{specialBossDamage}:{}),
    ...(numeric(companionBossDamage)?{companionBossDamage}:{}),
    ...(numeric(bossDamage)&&bossDamage>0&&numeric(specialBossDamage)&&numeric(companionBossDamage)?
      {teamBossShare:(specialBossDamage+companionBossDamage)/bossDamage}:{}),
  };
  return Object.freeze({end:result.troops?.end,peak:result.troops?.peak,
    specials:result.specials?.length,flips:result.stats?.activity?.flips,crates:receipts.length,
    luck:Object.freeze(luck),...(treasureKnown?{treasure}:{}),...(count(kills)?{kills}:{}),...metrics,...(lossesByCause?{lossesByCause}:{})});
}
