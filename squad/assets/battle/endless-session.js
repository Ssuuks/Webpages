// BR transaction coordinator for G02. The mode policy supplies boss reward terms,
// typed reward/choice commands and generated stages. No new card rules live here.
import {createBattle,restoreBattle} from './runtime.js';
import {recordEndlessBoss} from './endless-ledger.js';

export const ENDLESS_SESSION_VERSION=1;
const copy=x=>structuredClone(x);
function valid(meta) {
  return meta&&Number.isSafeInteger(meta.segment)&&meta.segment>0&&Array.isArray(meta.ledger)&&meta.ledger.length<=meta.segment&&
    meta.arena?.kind==='enterArena'&&meta.rewards&&!Array.isArray(meta.rewards)&&meta.issued&&!Array.isArray(meta.issued);
}
function validOffer(o,segment) {
  return typeof o?.id==='string'&&Array.isArray(o.options)&&o.options.length>0&&o.options.length<=32&&o.options.every(x=>
    Array.isArray(x.commands)&&valid(x.next)&&x.next.segment===segment+1&&
    x.commands.filter(c=>c.kind==='beginSegment').length===1);
}
export function createEndlessSession({content,policy,config,meta,checkpoint}) {
  const cfg=checkpoint?.battle?.config??config;
  let mode=copy(checkpoint?.mode??meta);
  const runId=cfg?.runId;
  if(cfg?.mode?.win!=='none'||cfg.mode.kind!=='endless'||!valid(mode)||
      (checkpoint&&checkpoint.v!==ENDLESS_SESSION_VERSION))throw new TypeError('Invalid endless active run');
  let pending=null, blocked=false;
  const ports={onFact(f,live){
    if(['won','lost','aborted'].includes(live.phase))return [];
    if(f.kind==='segmentEnd')return [copy(mode.arena)];
    if(f.kind==='rewardEarned'){
      const d=mode.rewards[f.receipt.key];
      const commands=policy.reward?.(copy(d),live,mode.segment)??[];
      return commands.length?[{kind:'claimReward',id:f.receipt.id,commands}]:[];
    }
    if(f.kind!=='bossDown')return [];
    const ledger=recordEndlessBoss(mode.ledger,{...policy.bossTerms(copy(mode),live),runId,seed:cfg.seed,segment:mode.segment,def:f.def});
    const offer=copy(policy.offer({...copy(mode),ledger:copy(ledger)},live));
    if(!validOffer(offer,mode.segment))throw new TypeError('Invalid endless offer');
    pending={...mode,ledger,offer};
    return [{kind:'openOffer',offerId:offer.id,choices:offer.options.map(x=>x.commands)}];
  }};
  const b=checkpoint?restoreBattle({content,checkpoint:checkpoint.battle,ports}):createBattle({content,config:cfg,ports});
  if(mode.offer? !validOffer(mode.offer,mode.segment)||mode.offer.id!==b.facts().offer : b.facts().offer!==null)
    throw new TypeError('BR and G02 offer checkpoints disagree');
  if(checkpoint&&mode.offer&&JSON.stringify(mode.offer.options.map(x=>x.commands))!==JSON.stringify(checkpoint.battle.mode.offer.choices))
    throw new TypeError('BR and G02 choice checkpoints disagree');
  const step=input=>{
    if(blocked)throw new Error('Endless BR transaction is blocked');
    pending=null;
    b.step(input);
    if(pending){
      if(b.facts().offer!==pending.offer.id){blocked=true;throw new Error('Endless offer rejected; mode ledger not committed');}
      mode=pending;pending=null;
    }
  };
  return Object.freeze({
    step,view:b.view,facts:b.facts,cues:b.cues,result:b.result,
    mode:()=>copy(mode),
    choose(i){
      const o=mode.offer,pick=o?.options[i];
      if(blocked||!pick)return false;
      const r=b.command({kind:'choose',offerId:o.id,pick:i});
      if(!r.ok)return false;
      mode={...copy(pick.next),ledger:mode.ledger,offer:null};
      return true;
    },
    reroll(){
      const before=mode.offer;
      if(blocked||!before)return false;
      const offer=copy(policy.reroll?.(copy(mode),b.facts()));
      if(!validOffer(offer,mode.segment)||offer.id!==before.id)return false;
      if(!b.command({kind:'reroll',offerId:offer.id,choices:offer.options.map(x=>x.commands)}).ok)return false;
      mode={...mode,offer};return true;
    },
    abort(){
      if(blocked)return false;
      if(!b.command({kind:'abort'}).ok)return false;
      mode={...mode,offer:null};return true;
    },
    checkpoint(){
      if(blocked)throw new Error('Endless BR transaction is blocked');
      return {v:ENDLESS_SESSION_VERSION,battle:b.checkpoint(),mode:copy(mode)};
    },
  });
}
