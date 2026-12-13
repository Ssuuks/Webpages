// AR-I-M01: owner-only progress state; no balance, roster, receipts or storage.
import {CYCLE_LEVELS,endedCycles,maxCycle,totalStars,allStars,learnedOf,endlessUnlocks,chapterUnlocks} from '../store.js';
import {CARD} from '../core.js';
import {deepFreeze} from './roster.js';

const cycleState=()=>({maxL:1,cur:1,stars:{},best:{},fails:{},roll:{}});
export function createProgress(){
  return deepFreeze({...cycleState(),cycle:1,endSeen:0,cyc:{},ammoSeen:0,moved:false,
    endless:{best:0,bestN:0,runs:0,unl:0,kings:0,rel:0,fl:0,bestT:0,m5:0,m10:0,m20:0},
    stats:{wins:0,kills:0,bossKills:0,maxN:0,spGot:0,heroUses:0,resumes:0,spUp:0,flips:0}});
}
export const count=x=>Number.isSafeInteger(x)&&x>=0&&!Object.is(x,-0);
export const positive=x=>count(x)&&x>0;
export const reject=code=>Object.freeze({ok:false,code});
export function cycleProgress(state,cycle){
  if(!positive(cycle))throw new TypeError('Invalid cycle');
  return deepFreeze(structuredClone(cycle===1?Object.fromEntries(Object.keys(cycleState()).map(k=>[k,state[k]])):state.cyc[cycle]??cycleState()));
}
// Mutable helper only for detached candidate owned by settlement.
export function editCycle(candidate,cycle){
  return cycle===1?candidate:(candidate.cyc[cycle]??=cycleState());
}
export function progressFacts(p){
  return deepFreeze({maxLevel:p.maxL,cycle2MaxLevel:p.cyc[2]?.maxL??1,
    endedCycles:endedCycles(p),maxCycle:maxCycle(p),stars:totalStars(p),perfectCycle:allStars(p),
    learned:learnedOf(p),chapters:chapterUnlocks(p),endless:endlessUnlocks(p,CARD.stageMax)});
}
export function reduceProgress(p,command){
  const next=structuredClone(p);
  if(command?.type==='ack-ending'){
    if(!positive(command.cycle)||command.cycle>endedCycles(p))return reject('LOCKED');
    next.endSeen=Math.max(next.endSeen,command.cycle);
  }else if(command?.type==='select-cycle'){
    if(!positive(command.cycle)||command.cycle>maxCycle(p))return reject('LOCKED');
    next.cycle=command.cycle;
  }else return reject('UNKNOWN_COMMAND');
  return deepFreeze({ok:true,progress:next});
}
export const levelValid=(p,c,L)=>positive(c)&&c<=maxCycle(p)&&positive(L)&&L<=CYCLE_LEVELS&&L<=cycleProgress(p,c).maxL;
