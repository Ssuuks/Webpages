// 동료 · 총 · 탄종 · 조합 · 편성 규칙의 카탈로그 정의와 검사 규칙.
import { stableId } from '../kernel/contracts.js';
import { signalId } from './wallet-data.js';
import { MATES_DATA, AMMO_DATA, GUN_DATA, COMBO_DATA, ROSTER_RULES, PROGRESS_ONLY_JOIN_KINDS } from './roster-legacy-data.js';

const str={type:'string'}, count={type:'number',count:true}, num={type:'number'};
const p={type:'number',probability:true}, bool={type:'boolean'};
const positive={...count,min:1};
const list=(items,size)=>({type:'array',items,...(size===undefined?{}:{min:size,max:size})});
const obj=fields=>({type:'object',fields});
const ref=namespace=>({type:'ref',namespace});

export const rosterSchemas={
  mate:{ fields:{
    name:str,order:count,joinKind:{type:'enum',values:['stars','clear',...PROGRESS_ONLY_JOIN_KINDS]},joinAt:positive,
    lead:bool,support:bool,weight:{...positive,weight:true},signal:ref('currency'),
    stats:list(obj({key:str,atOne:num,atFive:num,scaled:bool})),skillCd:{...num,min:0},
    skillDuration:{...num,min:0,optional:true},match:{...str,optional:true},variantPassive:bool,variantSkill:bool,
    leadKit:str,supportEffect:str,supportChance:list(p,2),supportParams:list(obj({key:str,value:num})),
  },semantic(d,{fail}) {
    for(const field of ['stats','supportParams'])
      if(new Set(d[field].map(x=>x.key)).size!==d[field].length) fail(field,'DUPLICATE','duplicate stat name');
    if (d.supportChance[0]>d.supportChance[1]) fail('supportChance','RANGE','descending support chance');
  }},
  'roster-ammo':{fields:{order:count,stars:count,endlessOnly:bool,chapter:{...count,max:5}}},
  'roster-gun':{fields:{order:count,stars:count,default:bool}},
  'roster-combo':{fields:{order:count,campaignRules:bool,endlessRules:bool,need:list(str)},
    semantic(d,{get,fail}) {
      if (!d.need.length || new Set(d.need).size!==d.need.length) fail('need','INVALID_VALUE','unique parts required');
      for(const id of d.need) if(!(/^special:[^:]+$/.test(id)||(/^mate:|^roster-ammo:/.test(id)&&get(id))))
        fail('need','REF_MISSING','unknown combo part: '+id);
    }},
  'roster-rules':{fields:{
    basicUpgradePrice:obj({base:positive,grow:num,levelsPerBand:positive,bandGain:num}),
    leaderAfterTable:obj({base:positive,perLevel:positive}),
    resonancePrice:obj({base:positive,perStep:positive}),
    radioPity:obj({decorRequired:positive,discount:positive}),
    sortie:obj({startPerLevel:count,coinPctPerLevel:count}),
    slotCost:list(count,3),chapters:list(count,5),starCost:list(positive,4),heroCost:list(count,5),
    stageUpg:list(positive,4),stageHero:list(positive,4),upgCapByLevel:list(positive,61),
    start:positive,heroFrom:positive,starFirst:positive,starQuick:positive,charge:p,cd:p,parts:positive,
    signal:positive,pity:positive,pick:positive,packCoins:positive,packParts:positive,packLimit:positive,
    fin:obj({fire:num,def:num,coin:count,base:positive,grow:num}),
    res:obj({sup:num,lead:num,cut:p}),fxSlots:positive,fxPouch:positive,fxClassicPouch:positive,
    fxEvo:positive,fxAwake:positive,fxKeep:p,comboEndlessOrder:list(ref('roster-combo')),
  }},
};
const ownDefs=(ns,rows,source,f=x=>x)=>rows.map(({key,...data})=>({namespace:ns,id:stableId(ns,key),source,data:f(structuredClone(data),key)}));

/** Data slice only; A01 assembles Wallet/M02 and the eventual B05 kit registry. */
export function rosterDefinitions() {
  return [
    {namespace:'roster-rules',id:'roster-rules:standard',source:'store.upgCost/capStage; roster.CALL/FIN/RES; core.upgCap/START_N/UNLOCK',data:{...structuredClone(ROSTER_RULES),comboEndlessOrder:ROSTER_RULES.comboEndlessOrder.map(k=>stableId('roster-combo',k))}},
    ...ownDefs('mate',MATES_DATA,'roster.MATES / HEROES / PETS',(d,k)=>({...d,signal:signalId(k),leadKit:stableId('lead-kit',k)})),
    ...ownDefs('roster-ammo',AMMO_DATA,'roster.AMMO / CHAPTER_UNLOCKS'),
    ...ownDefs('roster-gun',GUN_DATA,'roster.GUNS'),
    ...ownDefs('roster-combo',COMBO_DATA,'roster.COMBOS / COMBO_IDS2',d=>({...d,need:d.need.map(id=>id.startsWith('ammo:')?'roster-'+id:id)})),
  ];
}
