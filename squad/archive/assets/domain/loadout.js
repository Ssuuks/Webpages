import { deepFreeze, rulesOf, supportSlotCount, ammoUnlocked, gunUnlocked, validateRoster } from '../../../assets/domain/roster.js';
const ordered=(c,ns)=>[...c.list(ns)].sort((a,b)=>a.data.order-b.data.order);
const clamp=(l,lo,hi)=>Math.max(lo,Math.min(hi,l));
export const effectiveLeaderLevel=lv=>lv<=5?Math.max(1,lv):5+4*(1-Math.pow(0.8,lv-5));
function baseStats(d,lv) {
  const e=effectiveLeaderLevel(lv);
  return Object.fromEntries(d.stats.map(x=>[x.key,x.scaled?x.atOne+((x.atFive-x.atOne)*(e-1))/4:x.atOne]));
}
const supportP=(d,l)=>d.supportChance[0]+((d.supportChance[1]-d.supportChance[0])*(l-1))/9;

/** Permanent snapshot only. Consumers apply situational modifiers exactly once; no Battle imports. */
export function projectLoadout(c,s,f,{mode,level=1,cycle=1}) {
  if(!['campaign','endless','defense'].includes(mode)||!Number.isSafeInteger(level)||level<1||
    !Number.isSafeInteger(cycle)||cycle<1||!validateRoster(c,s))throw new TypeError('invalid loadout request');
  const r=rulesOf(c), endless=mode==='endless';
  // Defense's garrison/stage-specific selectors belong to G03. This function provides only the roster facts.
  if(mode==='defense') return deepFreeze({mode,leaderRef:s.deck.lead?{id:s.deck.lead,kitId:c.require('mate',s.deck.lead).data.leadKit}:null,deck:structuredClone(s.deck),
    members:Object.fromEntries(Object.entries(s.members).map(([id,x])=>[id,{...x}]))});
  const lead=s.deck.lead, h=lead&&s.members[lead];
  const hero=h&&(endless||cycle>1||level>=r.heroFrom)?(()=>{
    const d=c.require('mate',lead).data;
    return {id:lead,level:h.level,kitId:d.leadKit,stat:baseStats(d,h.level),skillRef:{kitId:d.leadKit,slot:'active'},
      passiveRef:{kitId:d.leadKit,slot:'passive'},cooldownBase:d.skillCd,
      durationBase:d.skillDuration??null,match:d.match??null,variantPassive:d.variantPassive,variantSkill:d.variantSkill,
      star:h.star>=r.starFirst?h.star:0,startingChargeFloor:h.star>=r.starFirst?r.charge:0,
      cooldownMultiplier:h.star>=r.starQuick?r.cd:1};
  })():null;
  const supports=f.endedCycles>=1?s.deck.support.slice(0,supportSlotCount(c,s,f)).map(id=>{
    const d=c.require('mate',id).data,x=s.members[id],l=clamp(2*x.star,1,10);
    return {id,level:l,effect:d.supportEffect,chance:supportP(d,l),effectParams:Object.fromEntries(d.supportParams.map(q=>[q.key,q.value]))};
  }):[];
  const selected=s.gear[mode];
  const ammo=selected&&ammoUnlocked(c,selected,f,endless)?selected:null;
  const ammoAvailable=ordered(c,'roster-ammo').filter(d=>ammoUnlocked(c,d.id,f,endless)).map(d=>d.id);
  const gun=endless?(gunUnlocked(c,s.gear.gun,f)?s.gear.gun:ordered(c,'roster-gun').find(x=>x.data.default)?.id??null):null;
  const deck=[...(hero?[hero.id]:[]),...supports.map(x=>x.id)];
  const resonance=endless?Object.fromEntries(deck.filter(id=>s.members[id].resonance>0).map(id=>[id,s.members[id].resonance])):{};
  return deepFreeze({mode,start:r.start+r.sortie.startPerLevel*s.upgrades.start,fire:s.upgrades.fire,coinPct:r.sortie.coinPctPerLevel*s.upgrades.coin+(endless?r.fin.coin*s.finals.coin:0),
    final:endless?{fire:s.finals.fire,def:s.finals.start,startDefenseLevel:s.upgrades.start}:null,
    hero,supports,deck,resonance,ammo,ammoAvailable,gun});
}
const ammoExists=(c,id)=>typeof id==='string'&&id.startsWith('roster-ammo:')&&!!c.get('roster-ammo',id);
const ammoOrder=c=>ordered(c,'roster-ammo').map(x=>x.id);
/** F07-06 decision only. B05 owns runtime effect application, level increments, and event order. */
export function ammoSlotDecision(c,{effects,advanced,segment,pouch},candidate,requestedDrop=null) {
  const r=rulesOf(c),slots=pouch?(advanced?r.fxPouch:r.fxClassicPouch):r.fxSlots;
  if(!effects||!ammoExists(c,candidate))return deepFreeze({slots,canAdd:false,canSwap:false,drop:null});
  const present=ammoOrder(c).filter(id=>effects[id]>0);
  const existing=effects[candidate]>0;
  const awake=advanced&&segment>=r.fxAwake;
  const canAdd=existing?(!advanced||awake||effects[candidate]<r.fxEvo):present.length<slots;
  const canSwap=advanced&&!existing&&present.length>=slots;
  const drop=canSwap?(present.includes(requestedDrop)?requestedDrop:
    present.reduce((a,b)=>a===null||effects[b]<effects[a]?b:a,null)):null;
  return deepFreeze({slots,canAdd,canSwap,drop,baseLevel:drop?
    Math.min(advanced&&!awake?r.fxEvo-1:Infinity,Math.floor(effects[drop]*r.fxKeep)):null});
}
export function previewAmmoSwap(c,{effects,advanced,lead=null,special=[]},drop,add,to=1) {
  if(!effects?.[drop]||effects[add]||!ammoExists(c,add))return deepFreeze({off:[],on:[]});
  const defs=ordered(c,'roster-combo'), rules=rulesOf(c);
  const orderedDefs=advanced?rules.comboEndlessOrder.map(id=>c.require('roster-combo',id)):defs;
  const combos=fx=>orderedDefs.filter(d=>(advanced?d.data.endlessRules:d.data.campaignRules)&&d.data.need.every(x=>{
    if(x.startsWith('roster-ammo:'))return fx[x]>0;
    return x===lead||special.includes(x);
  })).map(x=>x.id);
  const after={...effects};delete after[drop]; after[add]=Math.max(1,Math.trunc(to));
  const a=combos(effects), b=combos(after);
  return deepFreeze({off:a.filter(id=>!b.includes(id)),on:b.filter(id=>!a.includes(id))});
}
