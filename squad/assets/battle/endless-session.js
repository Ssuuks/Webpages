// BR transaction coordinator for G02. The mode policy supplies boss reward terms,
// typed reward/choice commands and generated stages. No new card rules live here.
import {createBattle,restoreBattle} from './runtime.js';
import {bossDefinition,validateBossReference} from './foes.js';
import {recordEndlessBoss,creditEndlessBoss} from './endless-ledger.js';

// v1 ran without permanent combat resonance and edge fog. Its in-flight
// battle cannot resume under these changed rules; permanent save schema and
// campaign/defense checkpoint versions are deliberately unchanged.
export const ENDLESS_SESSION_VERSION=2;
// Product v1 terminal records are immutable outcomes, not resumable battles.
// Still require the ordinary BR checkpoint admission and result validation.
export const legacyEndlessTerminal=cp=>cp?.v===1&&cp.battle?.config?.mode?.kind==='endless'&&
  ['won','lost'].includes(cp.battle?.clock?.phase);
export const acceptsEndlessCheckpoint=cp=>cp?.v===ENDLESS_SESSION_VERSION||legacyEndlessTerminal(cp);
const copy=x=>structuredClone(x);
const choices=o=>o.options.map(x=>x.commands??[]);
function valid(meta) {
  return meta&&Number.isSafeInteger(meta.segment)&&meta.segment>0&&Array.isArray(meta.ledger)&&meta.ledger.length<=meta.segment&&
    meta.arena?.kind==='enterArena'&&meta.rewards&&!Array.isArray(meta.rewards)&&meta.issued&&!Array.isArray(meta.issued);
}
function validOffer(o,segment) {
  return typeof o?.id==='string'&&Array.isArray(o.options)&&o.options.length>0&&o.options.length<=32&&o.options.every(x=>
    x?.card|| (Array.isArray(x?.commands)&&valid(x.next)&&x.next.segment===segment+1&&
    x.commands.filter(c=>c.kind==='beginSegment').length===1));
}
export function createEndlessSession({content,policy,config,meta,checkpoint}) {
  const cfg=checkpoint?.battle?.config??config;
  let mode=copy(checkpoint?.mode??meta);
  const runId=cfg?.runId;
  if(cfg?.mode?.win!=='none'||cfg.mode.kind!=='endless'||!valid(mode)||
      (checkpoint&&!acceptsEndlessCheckpoint(checkpoint)))throw new TypeError('Invalid endless active run');
  const resultOnly=legacyEndlessTerminal(checkpoint);
  if(mode.arena.extraPatterns!==undefined||mode.arena.kingPatterns!==undefined||mode.arena.patternUp!==undefined)bossDefinition(content,mode.arena.boss,mode.arena.extraPatterns,mode.arena.kingPatterns,mode.arena.patternUp);
  validateBossReference(mode.arena);
  if(checkpoint?.battle?.clock?.phase==='arena')for(const k of ['extraPatterns','kingPatterns','patternUp','escortHp','lossReference'])
    if(JSON.stringify(checkpoint.battle.foes.boss?.[k])!==JSON.stringify(mode.arena[k]))throw new TypeError('BR and G02 boss composition disagree');
  let pending=null, blocked=false, planned,revision=0;
  const offerToken=()=>mode.offer?JSON.stringify([mode.offer.id,mode.offerGeneration??0]):null;
  const ports={planChoice:()=>planned,onFact(f,live){
    if(['won','lost','aborted'].includes(live.phase))return [];
    if(f.kind==='segmentEnd')return [copy(mode.arena)];
    if(f.kind==='rewardEarned'){
      const base=pending??mode;
      const d=base.rewards[f.receipt.key];
      const got=policy.reward?.(copy(d),live,base.segment,copy(base),b.view(),b.activeModifiers());
      if(got?.next){ pending=got.next; }
      const commands=got?.commands??got??[];
      return commands.length?[{kind:'claimReward',id:f.receipt.id,commands}]:[];
    }
    if(f.kind!=='bossDown')return [];
    const base=pending??mode;
    const ledger=recordEndlessBoss(base.ledger,{...policy.bossTerms(copy(base),live),runId,seed:cfg.seed,segment:base.segment,def:f.def});
    if(policy.afterBoss){
      const plan=policy.afterBoss({...copy(base),ledger:copy(ledger)},live,b.view(),b.activeModifiers());
      if(!valid(plan.next)||!Array.isArray(plan.commands)||plan.next.segment<mode.segment||plan.next.segment>mode.segment+1||
          (plan.next.offer&&!validOffer(plan.next.offer,mode.segment)))throw new TypeError('Invalid endless boss plan');
      pending= {...plan.next,ledger:plan.bossCredit?creditEndlessBoss(ledger,base.segment,plan.bossCredit):ledger};
      return [...plan.commands,...(pending.offer?[{kind:'openOffer',offerId:pending.offer.id,choices:choices(pending.offer)}]:[])];
    }
    const offer=copy(policy.offer({...copy(mode),ledger:copy(ledger)},live));
    if(!validOffer(offer,mode.segment))throw new TypeError('Invalid endless offer');
    pending={...mode,ledger,offer};
    return [{kind:'openOffer',offerId:offer.id,choices:choices(offer)}];
  }};
  const b=checkpoint?restoreBattle({content,checkpoint:checkpoint.battle,ports}):createBattle({content,config:cfg,ports});
  if(!checkpoint&&mode.initialCommand&&!b.command(mode.initialCommand).ok)throw new TypeError('Endless initial supply rejected');
  delete mode.initialCommand;
  if(mode.offer? !validOffer(mode.offer,mode.segment)||mode.offer.id!==b.facts().offer : b.facts().offer!==null)
    throw new TypeError('BR and G02 offer checkpoints disagree');
  if(checkpoint&&mode.offer&&JSON.stringify(choices(mode.offer))!==JSON.stringify(checkpoint.battle.mode.offer.choices))
    throw new TypeError('BR and G02 choice checkpoints disagree');
  const captureTerminal=()=>{
    if(!mode.terminalClock&&b.result()){
      const v=b.view();mode={...mode,terminalClock:{tick:v.tick,seconds:v.t}};revision++;
    }
  };
  captureTerminal();
  const step=input=>{
    if(resultOnly)return;
    if(blocked)throw new Error('Endless BR transaction is blocked');
    pending=null;
    const reject=b.facts().hookRejected;
    b.step(input);
    if(pending){
      if(b.facts().hookRejected!==reject || (pending.offer&&b.facts().offer!==pending.offer.id)){blocked=true;throw new Error('Endless mode command rejected; ledger not committed');}
      mode=pending;pending=null;revision++;
    }
    captureTerminal();
  };
  return Object.freeze({
    step,view:b.view,heroActiveDuration:b.heroActiveDuration,facts:b.facts,cues:b.cues,result:b.result,
    mode:()=>copy(mode),revision:()=>revision,offerToken,
    choose(i,drop,expected=offerToken()){
      const o=mode.offer,pick=o?.options[i];
      if(resultOnly||blocked||!Number.isInteger(i)||!pick||expected!==offerToken())return false;
      if(policy.choose){
        const draft=policy.choose(copy(mode),i,drop,b.view(),b.activeModifiers());
        if(!draft||!valid(draft.next)||!Array.isArray(draft.commands)||
            (draft.next.offer&&!validOffer(draft.next.offer,mode.segment)))return false;
        planned={commands:draft.commands,...(draft.next.offer?{followup:{offerId:draft.next.offer.id,choices:choices(draft.next.offer)}}:{})};
        try {
          if(!b.command({kind:'choose',offerId:o.id,pick:i}).ok)return false;
          mode={...draft.next,ledger:mode.ledger,offerGeneration:(mode.offerGeneration??0)+1};revision++;return true;
        } finally { planned=undefined; }
      }
      const r=b.command({kind:'choose',offerId:o.id,pick:i});
      if(!r.ok)return false;
      mode={...copy(pick.next),ledger:mode.ledger,offer:null,offerGeneration:(mode.offerGeneration??0)+1};revision++;return true;
    },
    reroll(expected=offerToken()){
      const before=mode.offer;
      if(resultOnly||blocked||!before||expected!==offerToken())return false;
      const plan=copy(policy.reroll?.(copy(mode),b.facts()));
      const offer=plan?.offer??plan;
      if(!validOffer(offer,mode.segment)||offer.id!==before.id)return false;
      if(!b.command({kind:'reroll',offerId:offer.id,choices:choices(offer)}).ok)return false;
      mode={...mode,...plan?.meta,offer,offerGeneration:(mode.offerGeneration??0)+1};revision++;return true;
    },
    abort(){
      if(resultOnly||blocked)return false;
      if(!b.command({kind:'abort'}).ok)return false;
      mode={...mode,offer:null};
      if(mode.policy?.endless)mode.policy.endless.offer=null;
      revision++;captureTerminal();return true;
    },
    checkpoint(){
      if(blocked)throw new Error('Endless BR transaction is blocked');
      return {v:resultOnly?1:ENDLESS_SESSION_VERSION,battle:b.checkpoint(),mode:copy(mode)};
    },
  });
}
