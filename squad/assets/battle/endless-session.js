// BR transaction coordinator for G02. The mode policy supplies boss reward terms,
// typed reward/choice commands and generated stages. No new card rules live here.
import {createBattle,restoreBattle} from './runtime.js';
import {recordEndlessBoss,creditEndlessBoss} from './endless-ledger.js';

export const ENDLESS_SESSION_VERSION=1;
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
/** 구간 · 카드 · 상자 규칙을 얹은 무한모드 전투를 새로 만들거나 이어서 연다. */
export function createEndlessSession({content,policy,config,meta,checkpoint}) {
  const cfg=checkpoint?.battle?.config??config;
  let mode=copy(checkpoint?.mode??meta);
  const runId=cfg?.runId;
  if(cfg?.mode?.win!=='none'||cfg.mode.kind!=='endless'||!valid(mode)||
      (checkpoint&&checkpoint.v!==ENDLESS_SESSION_VERSION))throw new TypeError('Invalid endless active run');
  // Crates opened in the same tick: the policy plans each claim from the live view and modifiers, so a second claim
  // planned before the first is applied repeats its diff (e.g. the same ammo swap -> 'unknown-mod'). Claim the first
  // in the tick's hook as before and the rest right after the tick, one command each, against the updated state.
  let pending=null, blocked=false, planned,revision=0, rewardInTick=false, queuedRewards=[];
  // Frame-local display only: each policy result can emit a relic-adjusted
  // lucky grade. Preserve every outcome, not just the last mode.events array.
  // Neither this queue nor its consumption participates in BR/checkpoint state.
  let luckyRewardEvents=[];
  const collectLuckyReward=(d,receiptId,base,got)=>{
    if(d?.type!=='lucky')return;
    for(const e of got?.next?.events??[])if(e.t==='crate'&&e.type==='lucky'){
      const coin=Number.isFinite(got.next.crateCoins)&&Number.isFinite(base.crateCoins)
        ? Math.max(0,got.next.crateCoins-base.crateCoins):0;
      // The inner event is the actual policy choice (rank, ammo, level or
      // coins). The selected grade alone says nothing about this outcome.
      const events=got.next.events;
      const bonus=events.find(x=>x.t==='crate'&&['gun','fx','gunlv'].includes(x.type));
      const policy=got.next.policy?.endless;
      const effect=bonus?.type==='fx'?{ammo:bonus.a,ammoLevel:policy?.fx?.[bonus.a]}:
        bonus?.type==='gunlv'?{gun:policy?.bld?.gt,gunLevel:policy?.bld?.gl?.[policy.bld.gt]}:
        bonus?.type==='gun'?(policy?.bld?{stars:bonus.tier+1}:{rank:bonus.tier}):{};
      luckyRewardEvents.push({...copy(e),...effect,rawSize:d.size,grouped:!!d.group,treasure:!!d.treasure,coin,receiptId});
    }
  };
  const offerToken=()=>mode.offer?JSON.stringify([mode.offer.id,mode.offerGeneration??0]):null;
  const ports={planChoice:()=>planned,onFact(f,live){
    if(['won','lost','aborted'].includes(live.phase))return [];
    if(f.kind==='segmentEnd')return [copy(mode.arena)];
    if(f.kind==='rewardEarned'){
      const base=pending??mode;
      const d=base.rewards[f.receipt.key];
      if(rewardInTick){queuedRewards.push({id:f.receipt.id,d:copy(d)});return [];}
      rewardInTick=true;
      const got=policy.reward?.(copy(d),live,base.segment,copy(base),b.view(),b.activeModifiers());
      if(got?.next){ collectLuckyReward(d,f.receipt.id,base,got); pending=got.next; }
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
    if(blocked)throw new Error('Endless BR transaction is blocked');
    pending=null;rewardInTick=false;queuedRewards=[];luckyRewardEvents=[];
    const reject=b.facts().hookRejected;
    b.step(input);
    if(pending){
      if(b.facts().hookRejected!==reject || (pending.offer&&b.facts().offer!==pending.offer.id)){blocked=true;throw new Error('Endless mode command rejected; ledger not committed');}
      mode=pending;pending=null;revision++;
      for(const e of luckyRewardEvents){
        const outcome=b.cues().find(c=>c.kind==='rewardClaimed'&&c.id===e.receiptId);
        e.troops=outcome?.troops??0;
      }
    }
    for(const q of queuedRewards){
      if(b.result())break;
      const got=policy.reward?.(copy(q.d),b.facts(),mode.segment,copy(mode),b.view(),b.activeModifiers());
      const commands=got?.commands??got??[];
      if(commands.length&&!b.command({kind:'claimReward',id:q.id,commands}).ok){blocked=true;throw new Error('Endless reward claim rejected; ledger not committed');}
      if(got?.next){
        collectLuckyReward(q.d,q.id,mode,got);
        const outcome=commands.length?b.cues().find(c=>c.kind==='rewardClaimed'&&c.id===q.id):null;
        const event=luckyRewardEvents.find(e=>e.receiptId===q.id);
        if(event)event.troops=outcome?.troops??0;
        mode=got.next;revision++;
      }
    }
    queuedRewards=[];
    captureTerminal();
  };
  return Object.freeze({
    step,view:b.view,facts:b.facts,growth:b.growth,cues:b.cues,result:b.result,
    mode:()=>copy(mode),revision:()=>revision,offerToken,
    takeLuckyRewardEvents:()=>{const out=luckyRewardEvents;luckyRewardEvents=[];return copy(out);},
    choose(i,drop,expected=offerToken()){
      const o=mode.offer,pick=o?.options[i];
      if(blocked||!Number.isInteger(i)||!pick||expected!==offerToken())return false;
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
      if(blocked||!before||expected!==offerToken())return false;
      const plan=copy(policy.reroll?.(copy(mode),b.facts()));
      const offer=plan?.offer??plan;
      if(!validOffer(offer,mode.segment)||offer.id!==before.id)return false;
      if(!b.command({kind:'reroll',offerId:offer.id,choices:choices(offer)}).ok)return false;
      mode={...mode,...plan?.meta,offer,offerGeneration:(mode.offerGeneration??0)+1};revision++;return true;
    },
    abort(){
      if(blocked)return false;
      if(!b.command({kind:'abort'}).ok)return false;
      mode={...mode,offer:null};
      if(mode.policy?.endless)mode.policy.endless.offer=null;
      revision++;captureTerminal();return true;
    },
    checkpoint(){
      if(blocked)throw new Error('Endless BR transaction is blocked');
      return {v:ENDLESS_SESSION_VERSION,battle:b.checkpoint(),mode:copy(mode)};
    },
  });
}
