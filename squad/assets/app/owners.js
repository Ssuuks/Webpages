// AR-I-A01: ordered owner-step executor over ONE provisional game candidate.
// Each owner reducer sees the state left by the previous step; nested steps
// run depth-first in emitted order. Nothing here stores, publishes or reads a
// clock: the caller commits the final candidate with one P01 CAS or drops it.
import {progressFacts,reduceProgress} from '../domain/progress.js';
import {reduceRoster,deepFreeze} from '../domain/roster.js';
import {planWalletChange} from '../domain/wallet.js';
import {reduceDefense} from '../domain/defense.js';
import {reduceVillage,villageFacts} from '../domain/village.js';
import {reduceRelationship,bondProjection} from '../domain/relationship.js';
import {reduceScene} from '../domain/scene.js';
import {reduceNotice} from '../domain/notice.js';
import {walletPort} from './game.js';
import {firstSettlementComplete} from '../c1.js';
import {questsOpen} from '../quest.js';

const copy=structuredClone;
const MAX_STEPS=512;
/** 거래 안의 한 단계가 거절되었음을 어느 소유자의 어떤 명령인지와 함께 알리는 오류. */
export class StepError extends Error{
  constructor(code,owner,command,why){super(code);this.name='StepError';this.code=code;this.owner=owner;this.command=command;if(why)this.why=why;}
}
/** M02 progress/village facts derived from the provisional candidate. */
export function rosterFactsOf(game){
  const pf=progressFacts(game.progress),vf=villageFacts(game.village);
  return {endless:{best:game.progress.endless.best},maxLevel:pf.maxLevel,cycle2MaxLevel:pf.cycle2MaxLevel,currentCycle:game.progress.cycle,endSeen:game.progress.endSeen,endedCycles:pf.endedCycles,stars:pf.stars,
    perfectCycle:pf.perfectCycle,bothStoryCampaignsPerfect:pf.bothStoryCampaignsPerfect,firstSettlementComplete:firstSettlementComplete(pf.maxLevel,game.scene),scenesSeen:game.scene?.seen??[],day:vf.day,radioDecor:vf.radioDecor,away:[...vf.away]};
}
/** 장면 · 인연 판정에 넘길 읽기 전용 문맥을 게임 상태에서 모은다. */
export const narrativeCtx=(catalog,g,extra={})=>({progress:g.progress,roster:g.roster,defense:g.defense,village:g.village,
  relationship:g.relationship,scene:g.scene,acquisitions:g.notice?.acquisitions,wallet:walletPort(catalog,g.wallet),receipt:false,...extra});
/* 합류해 있고 파견 중이 아닌 동료(화면이 쓰는 짧은 ID) */
const presentMates=g=>{const away=new Set(g.village.send.map(x=>x.id));
  return Object.keys(g.roster.members).filter(id=>id.startsWith('mate:')&&!away.has(id)).map(id=>id.slice(5));};
const fail=(r,owner,command)=>{const why=r?.why??r?.error?.why;throw new StepError(r?.code??r?.error?.code??'REJECTED',owner,command,typeof why==='string'?why:undefined);};
const validProgress=p=>p&&typeof p==='object'&&p.endless&&p.stats&&p.cyc&&Number.isSafeInteger(p.maxL);

/** Run one owner command against `g` (mutable working copy of frozen parts). */
function runOne(catalog,g,owner,command,{internal,revision}){
  const port=walletPort(catalog,g.wallet);
  switch(owner){
    case 'M01':{
      if(command?.type==='replace-progress'){
        if(!internal||!validProgress(command.progress))fail({code:'OWNER_ONLY'},owner,command);
        g.progress=copy(command.progress);return {steps:[],events:[],outcome:null};
      }
      const r=reduceProgress(g.progress,command);if(!r.ok)fail(r,owner,command);
      g.progress=r.progress;return {steps:[],events:[{type:'ProgressChanged'}],outcome:null};
    }
    case 'M02':{
      const r=reduceRoster(catalog,g.roster,rosterFactsOf(g),command,port,{revision});if(!r.ok)fail(r,owner,command);
      g.roster=r.roster;g.wallet=r.wallet;return {steps:[],events:r.events,outcome:r.outcome};
    }
    case 'M03':{
      const r=reduceDefense(g.defense,{progress:g.progress,town:g.village.town,quest:g.village.quest,present:presentMates(g)},command,port);
      if(!r.ok)fail(r,owner,command);
      if(r.already)return {steps:[],events:[],outcome:null};
      g.defense=r.defense;g.wallet=r.wallet;
      // M03 publishes its village consequence as an event; A01 sequences it.
      const steps=r.events.filter(e=>e.type==='DefenseVillageResult')
        .map(e=>({owner:'M05',command:{type:'DefenseVillageResult',runId:e.runId,won:e.won,lead:e.lead}}));
      return {steps,events:r.events,outcome:r.outcome,drawsUsed:r.drawsUsed};
    }
    case 'M04':{
      if(command?.type!=='wallet.change')fail({code:'UNKNOWN_COMMAND'},owner,command);
      const r=planWalletChange(catalog,g.wallet,command.changes);if(!r.ok)fail(r,owner,command);
      g.wallet=r.state;return {steps:[],events:r.events,outcome:null};
    }
    case 'M05':{
      const r=reduceVillage(g.village,{progress:g.progress,roster:g.roster,defense:g.defense,
        bond:bondProjection(g.relationship),questsOpen:questsOpen({endSeen:g.progress.endSeen,story:{seen:g.scene.seen}}),receipt:false},command,port);
      if(!r.ok)fail(r,owner,command);
      g.village=r.village;return {steps:r.steps,events:r.events,outcome:r.outcome};
    }
    case 'N01':{
      const r=reduceScene(g.scene,narrativeCtx(catalog,g,{active:g.app.sceneSession,internal}),command,catalog);
      if(!r.ok)fail(r,owner,command);
      g.scene=r.scene;g.app={...g.app,sceneSession:r.active?copy(r.active):null};
      return {steps:r.steps,events:r.events,outcome:{continuation:r.continuation}};
    }
    case 'N02':{
      const r=reduceRelationship(g.relationship,narrativeCtx(catalog,g,{internal}),command);
      if(!r.ok)fail(r,owner,command);
      g.relationship=r.relationship;return {steps:r.steps,events:r.events,outcome:r.outcome};
    }
    case 'N03':{
      const r=reduceNotice(g.notice,narrativeCtx(catalog,g,{notice:g.notice,internal}),command);
      if(!r.ok)fail(r,owner,command);
      g.notice=r.notice;return {steps:r.steps,events:r.events,outcome:r.outcome};
    }
    default:fail({code:'UNKNOWN_OWNER'},owner,command);
  }
}
/**
 * Execute a root owner command plus all nested steps depth-first.
 * Returns {game, events:[{owner,event}], outcome(root), outcomes}.
 * Throws StepError (rejection) — the candidate is then discarded whole.
 */
export function execute(catalog,game,owner,command,{internal=false,revision=0,budget={n:0},why={}}={}){
  const g={...game};
  const events=[],outcomes=[];
  const visit=(o,c,inner,why={})=>{
    if(++budget.n>MAX_STEPS)throw new StepError('STEP_BUDGET',o,c);
    const r=runOne(catalog,g,o,c,{internal:inner,revision});
    for(const e of r.events??[]){
      // Balances are M04's: every wallet movement is reported under M04 with
      // the step reason so P02 can keep its parts ledger (reason/meta).
      if(e?.type==='CurrencyChanged')events.push({owner:'M04',event:e,reason:why.reason??`${o}.${c?.type??'change'}`,...(why.meta?{meta:why.meta}:{})});
      else events.push({owner:o,event:e});
    }
    outcomes.push({owner:o,type:c?.type,outcome:r.outcome??null});
    for(const s of r.steps??[])visit(s.owner,s.command,true,{reason:s.reason,meta:s.meta});
    return r;
  };
  const root=visit(owner,command,internal,why);
  return {game:g,events,outcome:root.outcome??null,drawsUsed:root.drawsUsed,outcomes};
}
/** Execute an already planned ordered list (settlement plans). */
export function executePlan(catalog,game,steps,opts={}){
  let g=game;const events=[],outcomes=[];const budget={n:0};
  for(const s of steps){
    const r=execute(catalog,g,s.owner,s.command,{...opts,internal:true,budget,why:{reason:s.reason,meta:s.meta}});
    g=r.game;events.push(...r.events);outcomes.push(...r.outcomes);
  }
  return {game:g,events,outcomes};
}
/** N03 projection of one admitted batch; last step before CAS. */
export function projectNotices(catalog,game,receiptId,events,opts={}){
  if(!events.length)return {game,events:[]};
  const rows=events.filter(x=>x.event?.type).map(({owner,event})=>({owner,event:copy(event)}));
  const r=execute(catalog,game,'N03',{type:'project-events',receiptId,events:rows},{...opts,internal:true});
  return {game:r.game,events:r.events};
}
/** 게임 상태를 복사해 바꿀 수 없게 얼린다. */
export const freezeGame=g=>deepFreeze(copy(g));
