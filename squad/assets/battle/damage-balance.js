// C1 allied direct damage. Runtime sets the profile once per new campaign run.
import {shotAttackOf,shotTierOf} from './content.js';
export const C1_ALLIED_BALANCE = 'c1-role-v1';
export const BASE_TROOPS = 10, LATE_TROOPS = 1000, LATE_BODY = 160, LATE_HERO = 120;
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const mix=(a,b,t)=>a+(b-a)*t;
const roleHealth=new Set(['hostile']);
const heroUtility = Object.freeze({mungchi:.12,fox:.10,bori:.35,nabi:0,penguin:.10,cat:.12,sprite:.15,newt:.12,puppy:.12,eutteum:.10,click:.12});
const specialBudget = Object.freeze({sniper:52,rocket:39,flame:29});
const tail=s=>s.split(':').at(-1);
const count=(weapon,n)=>weapon.shotTable[shotTierOf(weapon,n)].shots;
const baseline=(weapon,n)=>10*count(weapon,n)*shotAttackOf(weapon,n);
const offensive=a=>a?.filter&&roleHealth.has(a.filter)&&!!a.attackType;
const healthHits=a=>(a.volley?.count??1)*(a.burst?.count??1)*(a.delivery?.kind==='area'?(a.delivery.pulses??1):1);
export const nominalDps=a=>offensive(a)?a.coefficient*healthHits(a)/a.period.value:0;

/** Weapon reach and tempo trade off against direct DPS. Utility tax is separate from raw cadence:
 * reliable crowd damage/penetration/CC, healing and buffs don't get counted as a second direct hit. */
export function powerBudget(a,{range=30,hz=10,extra=0,ceil=1.2}={}) {
  const reach=(range/Math.max(1,a.range.value))**.6;
  const tempo=(hz*a.period.value)**.1;
  const utility = extra
    + ((a.shape?.maxTargets??1)>1?.12:0)
    + ((a.delivery?.pierce?.maxTargets??1)>1?.10:0)
    + ((a.effects??[]).some(x=>/snare|push|pull|impact|stun/.test(x))?.08:0);
  return clamp(reach*tempo,.70,ceil)/(1+utility);
}
/** Fixed per sortie, preserving early combat and avoiding roster-dependent compensation. */
export function alliedBalanceProgress(level) {
  const t=clamp((level-12)/(95-12),0,1);
  return t*t*(3-2*t);
}
const cappedMul=x=>clamp(x,.1,128);

// Body: compress growth continuously at a given level; still strictly grows at every shot tier.
export function bodyDirectMul({weapon, ability, n, level}) {
  const base10=baseline(weapon,BASE_TROOPS), baseLate=baseline(weapon,LATE_TROOPS);
  const g=Math.log(LATE_BODY/base10)/Math.log(baseLate/base10);
  const old=baseline(weapon,n);
  const compressed=n<BASE_TROOPS?old:base10*(old/base10)**g;
  const desired=mix(old,compressed,alliedBalanceProgress(level))*powerBudget(ability);
  return cappedMul(desired/(ability.coefficient/ability.period.value*count(weapon,n)*shotAttackOf(weapon,n)));
}

export function captainDirectMul({kit,def,weapon,ability,level}) {
  if(!offensive(ability)||!kit.power)return 1;
  const raw=kit.power.attackScale[0]*(1+kit.power.troopInfluence*(shotAttackOf(weapon,LATE_TROOPS)-1))*nominalDps(ability);
  const utility=heroUtility[tail(def)]??0;
  // Mungchi is the reference captain. Others keep meaningful range/rate/utility tradeoffs.
  const desired=LATE_HERO*1.12*powerBudget(ability,{range:22,hz:1,extra:utility,ceil:1.36});
  return cappedMul(mix(1.10,desired/Math.max(.01,raw),alliedBalanceProgress(level)));
}

export function specialDirectMul({def,weapon,ability,reference,level}) {
  const budget=specialBudget[tail(def)];
  if(!budget||!offensive(ability)||!offensive(reference.ability))return 1;
  const raw=reference.scale*shotAttackOf(weapon,LATE_TROOPS)*nominalDps(reference.ability);
  const desired=budget*powerBudget(reference.ability,{range:32,hz:1,extra:tail(def)==='flame'?.10:0,ceil:1.48});
  return cappedMul(mix(1.10,desired/Math.max(.01,raw),alliedBalanceProgress(level)));
}
