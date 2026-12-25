import {c02Playable} from '../c02.js';
// AR-I-M01: owner-only progress state; no balance, roster, receipts or storage.
import {cycLevels,endedCycles,maxCycle,totalStars,allStars,learnedOf,endlessUnlocks,chapterUnlocks} from '../store.js';
import {CARD} from '../core.js';
import {deepFreeze} from './roster.js';

const cycleState=()=>({maxL:1,cur:1,stars:{},best:{},fails:{},roll:{}});
/** 진행도(회차 · 별 · 무한모드 기록 · 통계)의 처음 값을 만든다. */
export function createProgress(){
  return deepFreeze({...cycleState(),cycle:1,endSeen:0,firstEndingGift:false,cyc:{},ammoSeen:0,moved:false,
    endless:{best:0,bestN:0,runs:0,unl:0,kings:0,rel:0,fl:0,bestT:0,m5:0,m10:0,m20:0},
    stats:{wins:0,kills:0,bossKills:0,maxN:0,spGot:0,heroUses:0,resumes:0,spUp:0,flips:0}});
}
/** 0 이상의 정수인지 본다. */
export const count=x=>Number.isSafeInteger(x)&&x>=0&&!Object.is(x,-0);
/** 1 이상의 정수인지 본다. */
export const positive=x=>count(x)&&x>0;
/** 명령을 거절한 이유(code)를 담은 결과를 만든다. */
export const reject=code=>Object.freeze({ok:false,code});
export function cycleProgress(state,cycle){
  if(!positive(cycle))throw new TypeError('Invalid cycle');
  return deepFreeze(structuredClone(cycle===1?Object.fromEntries(Object.keys(cycleState()).map(k=>[k,state[k]])):state.cyc[cycle]??cycleState()));
}
// Mutable helper only for detached candidate owned by settlement.
export function editCycle(candidate,cycle){
  return cycle===1?candidate:(candidate.cyc[cycle]??=cycleState());
}
/** Unlike allStars(), this reward requires every real board in both story campaigns. */
export function bothStoryCampaignsPerfect(p){
  const c2=p.cyc[2];
  if(p.maxL<=cycLevels(1)||!c2||c2.maxL<=cycLevels(2))return false;
  for(let L=1;L<=cycLevels(1);L++)if(p.stars[L]!==3)return false;
  for(let L=1;L<=cycLevels(2);L++)if(c2.stars[L]!==3)return false;
  return true;
}
/** 다른 소유자가 해금을 판정할 때 읽는 진행도 요약. */
export function progressFacts(p){
  return deepFreeze({maxLevel:p.maxL,cycle2MaxLevel:p.cyc[2]?.maxL??0,
    endedCycles:endedCycles(p),maxCycle:maxCycle(p),stars:totalStars(p),perfectCycle:allStars(p),bothStoryCampaignsPerfect:bothStoryCampaignsPerfect(p),
    learned:learnedOf(p),chapters:chapterUnlocks(p),endless:endlessUnlocks(p,CARD.stageMax)});
}
/** 회차 고르기 명령을 처리한다. */
export function reduceProgress(p,command){
  const next=structuredClone(p);
  if(command?.type==='select-cycle'){
    if(!positive(command.cycle)||command.cycle>maxCycle(p))return reject('LOCKED');
    next.cycle=command.cycle;
  }else return reject('UNKNOWN_COMMAND');
  return deepFreeze({ok:true,progress:next});
}
/** 지금 진행도로 들어갈 수 있는 회차 · 레벨인지 본다. */
export const levelValid=(p,c,L)=>positive(c)&&c<=maxCycle(p)&&positive(L)&&L<=cycLevels(c)&&(c!==2||p.endSeen>=1&&c02Playable(L))&&L<=cycleProgress(p,c).maxL;
