// AR-I-M05: permanent village/services owner. Existing policy runs only
// over detached read projections. No storage, clock, RNG stream or observer.
import * as T from '../town.js';
import * as D from '../deco.js';
import * as S from '../send.js';
import * as Q from '../quest.js';
import * as L from '../lab.js';
import { MATE_IDS } from '../roster.js';
import { placedN } from '../store.js';
import { WALLET_IDS as W, shopItemId, signalId } from '../catalog/wallet-data.js';
import { deepFreeze } from './roster.js';
import { count, reject } from './progress.js';

const clone=structuredClone, own=(x,k)=>Object.hasOwn(x,k);
const stable=id=>'mate:'+id;
const legacy=id=>typeof id==='string'&&id.startsWith('mate:')&&MATE_IDS.includes(id.slice(5))?id.slice(5):null;
const record=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const dayMax=0x7fffffff; // existing townDay is a signed integer projection.
const shops=D.DECOS.filter(x=>x.kind==='shop');
const bad=(code,why)=>Object.freeze({ok:false,code,...(why?{why}:{})});
export function createVillage(){
  return deepFreeze({town:{day:0,place:{},found:{},mig:0,wait:0,fest:-1},
    send:[],quest:{},lab:[]});
}
export function villageFacts(state){
  const {town,quest,send}=state;
  return deepFreeze(clone({town,quest,day:town.day,phase:T.DAY_PHASES[town.day%T.DAY_PHASES.length].id,
    radioDecor:placedN({town},'radio'),away:send.map(x=>x.id),notes:Q.notes({quest}),
    lodgeDecor:placedN({town},'lodge'),placement:town.place}));
}
/** Context = exact current M01 progress, M02 roster, M03 defense, and a
 * read-only N02 bond projection (legacy IDs, {p} sufficient for bondLv).
 * Only purchased decor counts and coins/signals are sourced from M04.
 */
function projection(state,ctx,wallet){
  const r=ctx.roster;
  const mates={};
  for(const [id,m] of Object.entries(r.members)){
    const key=legacy(id);
    if(key)mates[key]={lv:m.level,star:m.star,res:m.resonance,sig:wallet.balance(signalId(key))};
  }
  return {
    ...clone(ctx.progress),...clone(ctx.defense),...clone(state),
    town:{...clone(state.town),buy:Object.fromEntries(shops.map(x=>[x.id,wallet.balance(shopItemId(x.id))]))},
    send:state.send.map(x=>({...x,id:legacy(x.id)})),
    mates,deck:{lead:legacy(r.deck.lead)??'',sup:r.deck.support.map(legacy)},
    bond:clone(ctx.bond),coins:wallet.balance(W.coins),parts:wallet.balance(W.parts),
    upg:clone(r.upgrades),fin:clone(r.finals),call:{pick:wallet.balance(W.pick)},
    heroes:{lv:{}},
  };
}
function snapshot(d){
  const town=clone(d.town);delete town.buy;
  return {town,send:d.send.map(x=>({...x,id:stable(x.id)})),quest:d.quest,lab:d.lab};
}
export function villageQuery(state,ctx,wallet,{cycle=1,level=1,dots={}}={}){
  const d=projection(state,ctx,wallet);
  return deepFreeze(clone({facts:villageFacts(state),
    population:T.townPopInfo(d),stage:T.townStageInfo(d),nextStage:T.nextStage(d),
    day:T.townDay(d),phase:T.dayPhase(d),buildings:T.BUILDINGS,dots:T.townDots(d,dots),
    decor:D.decoInfo(d),decoDot:D.decoDot(d),joy:D.joyInfo(d),dawn:D.dawnMap(d),
    dispatch:S.sendInfo(d),quest:Q.questInfo(d,cycle,level),notes:Q.notesInfo(d),
    research:L.labInfo(d),labOpt:L.labOpt(d),joyPct:D.coinPct(d),scars:D.scarList(d)}));
}

/** Exact legacy quest semantics. Absence of a required metric is not zero.
 * A01 supplies durable source-attributed facts; no inference from final
 * troop count, aggregate combat credit, or display defaults.
 */
const countMap=x=>record(x)&&Object.values(x).every(count);
function questState(q,f){
  if(!record(f))return null;
  const st={stats:{},squad:{}};
  switch(q.t){
    case 'keep':
      if(!count(f.end)||!count(f.peak)||f.peak<f.end)return null;
      Object.assign(st.squad,{n:f.end,peak:f.peak});break;
    case 'sp':
      if(!count(f.specials))return null;
      st.squad.sp={length:f.specials};break;
    case 'flip':
      if(!count(f.flips))return null;st.stats.flips=f.flips;break;
    case 'crate':
      if(!count(f.crates))return null;st.stats.crates=f.crates;break;
    case 'treasure':
      if(!count(f.treasure))return null;st.stats.treasure=f.treasure;break;
    case 'luck':
      if(!Array.isArray(f.luck)||f.luck.length!==4||!Array.from(f.luck).every(count))return null;
      st.stats.luck=f.luck;break;
    case 'kill':
      if(!countMap(f.killsByCause))return null;st.stats.kb=f.killsByCause;break;
    case 'safe':
      if(!countMap(f.lossesByCause))return null;st.stats.lostBy=f.lossesByCause;break;
    default:return null;
  }
  return st;
}
/** Adapter for a complete legacy/oracle end view. Requires actual metrics,
 * including attribution; does not read mutable UI or fabricate zeros. */
export function questFactsFromLegacy(s){
  return deepFreeze(clone({end:s?.squad?.n,peak:s?.squad?.peak,specials:s?.squad?.sp?.length,
    flips:s?.stats?.flips,crates:s?.stats?.crates,treasure:s?.stats?.treasure,luck:s?.stats?.luck,
    killsByCause:s?.stats?.kb,lossesByCause:s?.stats?.lostBy}));
}
/** BR terminal result + exact G01 reward descriptors. Attribution must come
 * from durable cause telemetry, not BR's intentionally aggregated ledger.
 * treasure is known only when every reward descriptor carries that metadata.
 */
export function questFactsFromBattle(result,rewardInfo,attribution={}){
  if(!result||!['won','lost','aborted'].includes(result.outcome))throw new TypeError('Terminal result required');
  const receipts=result.stats?.rewards??[],luck=[0,0,0,0];
  let treasure=0,treasureKnown=true;
  for(const receipt of receipts){
    const r=rewardInfo(receipt.key);
    if(!r)throw new TypeError('Missing reward descriptor');
    if(r.type==='lucky'){
      if(!Number.isInteger(r.size)||r.size<0||r.size>3)throw new TypeError('Invalid lucky size');
      luck[r.size]++;
      if(typeof r.treasure!=='boolean')treasureKnown=false;
      else if(r.treasure)treasure++;
    }
  }
  return deepFreeze(clone({end:result.troops?.end,peak:result.troops?.peak,
    specials:result.specials?.length,flips:result.stats?.activity?.flips,crates:receipts.length,
    luck,...(treasureKnown?{treasure}:{}),
    ...(countMap(attribution.killsByCause)?{killsByCause:attribution.killsByCause}:{}),
    ...(countMap(attribution.lossesByCause)?{lossesByCause:attribution.lossesByCause}:{})}));
}
export function questDecision(state,ctx,cmd,wallet){
  const q=own(Q.QUESTS,cmd.L)?Q.QUESTS[cmd.L]:null;
  if(!cmd.paid||!cmd.won||cmd.cycle!==Q.QUEST.cycle||!q||state.quest[cmd.L])return {ok:true,earned:false};
  const d=projection(state,ctx,wallet);
  if(Q.boardShut(d,cmd))return {ok:true,earned:false};
  const f=questState(q,cmd.questFacts);
  if(!f)return reject('MISSING_QUEST_FACTS');
  return {ok:true,earned:!!Q.questDone(q,f)};
}

/** A01 executes the ordered steps against the same provisional envelope.
 * The returned village is the M05 candidate; wallet.plan only preflights
 * the ordered deltas (including M02 grants), never commits or returns a
 * second wallet candidate. A01 commits all owners and the admission or
 * settlement receipt together; no events escape on failed commit.
 */
export function reduceVillage(state,ctx,cmd,wallet){
  if(!record(cmd)||typeof ctx?.receipt!=='boolean')return reject('INVALID_COMMAND');
  if(ctx.receipt)return deepFreeze(clone({ok:true,already:true,village:state,steps:[],events:[],outcome:null}));
  const d=projection(state,ctx,wallet),steps=[],events=[],changes=[],news=[];
  let outcome=null;
  const step=(owner,command,extra={})=>steps.push({owner,command,...extra});
  const event=(type,fields={})=>events.push({type,...fields});
  const money=(id,delta,reason,meta={})=>{
    if(!Number.isSafeInteger(delta))throw new RangeError('Invalid village delta');
    if(!delta)return;
    changes.push({id,delta});
    step('M04',{type:'wallet.change',changes:[{id,delta}]},{reason,meta});
  };
  const signal=(id,n,source,meta={})=>{
    if(!own(d.mates,id)||!count(n)||!n)throw new RangeError('Invalid village signal');
    changes.push({id:signalId(id),delta:n});
    step('M02',{type:'grant-resolved',source,signals:[{id:stable(id),count:n}]},{reason:source==='dispatch'?'dispatch-return':'research-signal',meta});
  };
  const relation=(type,fields={})=>step('N02',{type,...fields});
  const refresh=()=>{relation('sync-relationship');step('M05',{type:'sync-village'});};
  const run=()=>typeof cmd.runId==='string'&&cmd.runId.length>0;
  const deck=()=>Array.isArray(cmd.supports)&&cmd.supports.every(x=>legacy(x)&&own(ctx.roster.members,x))&&
    new Set(cmd.supports).size===cmd.supports.length&&
    (cmd.lead===null||legacy(cmd.lead)&&own(ctx.roster.members,cmd.lead)&&!cmd.supports.includes(cmd.lead));
  try{
    switch(cmd.type){
      case 'advance-day':
        if(!run()||!['campaign','learning','patrol','endless'].includes(cmd.mode)||
          !count(cmd.expectedDay)||cmd.expectedDay!==state.town.day)return reject('STALE_DAY');
        if(state.town.day>=dayMax-S.SEND.days)return reject('OVERFLOW');
        T.bumpDay(d);
        step('M03',{type:'heal-sortie'});
        D.dayDeco(d,news,n=>money(W.parts,n,'festival',{day:d.town.day}));
        S.daySend(d,news,(x,coin,sig,parts)=>{
          const meta={to:x.to,mate:x.id,at:x.at,day:d.town.day};
          money(W.coins,coin,'dispatch-return',meta);
          signal(x.id,sig,'dispatch',meta);
          money(W.parts,parts,'dispatch-return',meta);
          event('DispatchReturned',{memberId:stable(x.id),to:x.to,at:x.at,day:d.town.day});
        });
        event('VillageDayAdvanced',{runId:cmd.runId,day:d.town.day,phase:T.dayPhase(d).id});
        relation('village-day',{runId:cmd.runId,day:d.town.day});refresh();break;
      case 'buy-decor': {
        if(typeof cmd.id!=='string'||!own(D.DECO_BY_ID,cmd.id)||D.DECO_BY_ID[cmd.id].kind!=='shop')return reject('INVALID_ID');
        const x=D.DECO_BY_ID[cmd.id],n=wallet.balance(shopItemId(cmd.id));
        if(!count(cmd.expectedCount)||cmd.expectedCount!==n)return reject('STALE_STOCK');
        // Legacy buy only checks a small price; avoid its signed bitwise
        // comparison wrapping a valid safe-integer M04 balance.
        d.coins=Math.min(d.coins,dayMax);
        outcome=D.buy(d,cmd.id);if(!outcome.ok)return bad('BLOCKED',outcome.why);
        money(W.coins,-x.price,'decor-buy',{id:cmd.id});
        money(shopItemId(cmd.id),1,'decor-buy',{id:cmd.id});
        event('DecorChanged',{action:'buy',id:cmd.id});break;
      }
      case 'place-decor':
        if(typeof cmd.id!=='string'||!own(D.DECO_BY_ID,cmd.id)||!D.PLACES.includes(cmd.building))return reject('INVALID_ID');
        outcome=D.place(d,cmd.building,cmd.id);if(!outcome.ok)return bad('BLOCKED',outcome.why);
        event('DecorChanged',{action:'place',id:cmd.id,building:cmd.building});break;
      case 'unplace-decor':
        if(!D.PLACES.includes(cmd.building)||!count(cmd.index)||!own(D.DECO_BY_ID,cmd.expectedId))return reject('INVALID_ID');
        if(d.town.place[cmd.building]?.[cmd.index]!==cmd.expectedId)return reject('STALE_PLACEMENT');
        outcome=D.unplace(d,cmd.building,cmd.index);if(!outcome.ok)return bad('BLOCKED',outcome.why);
        event('DecorChanged',{action:'unplace',id:outcome.id,building:cmd.building});break;
      case 'dispatch': {
        const id=legacy(cmd.id);
        if(!id||!own(ctx.roster.members,cmd.id)||!Number.isInteger(cmd.to)||cmd.to<0||cmd.to>=6)return reject('INVALID_ID');
        if(state.town.day>dayMax-S.SEND.days)return reject('OVERFLOW');
        outcome=S.dispatch(d,id,cmd.to);if(!outcome.ok)return bad('BLOCKED',outcome.why);
        event('DispatchStarted',{memberId:cmd.id,to:cmd.to,at:d.town.day,back:outcome.back});break;
      }
      case 'choose-research':
        outcome=L.choose(d,cmd.row,cmd.id);if(!outcome?.ok)return bad('BLOCKED',typeof outcome==='string'?outcome:'');
        event('ResearchChanged',{row:cmd.row,id:cmd.id});break;
      case 'campaign-finished': {
        if(!run()||typeof cmd.paid!=='boolean'||typeof cmd.won!=='boolean'||!deck()||!count(cmd.cycle)||!count(cmd.L)||cmd.L<1||cmd.L>60||
          !count(cmd.prevStars)||cmd.prevStars>3)return reject('INVALID_RESULT');
        if(!cmd.paid)break;
        const decision=questDecision(state,ctx,cmd,wallet);if(!decision.ok)return decision;
        relation('init-camp',{runId:cmd.runId});
        relation('sortie-completed',{runId:cmd.runId,mode:'campaign',lead:cmd.lead,supports:cmd.supports});
        if(decision.earned){
          d.quest[cmd.L]=1;
          if(cmd.lead)relation('quest-completed',{runId:cmd.runId,lead:cmd.lead,level:cmd.L});
          news.push({k:'quest',L:cmd.L});
          event('QuestCompleted',{runId:cmd.runId,level:cmd.L,lead:cmd.lead});
        }
        outcome={questEarned:decision.earned};refresh();break;
      }
      case 'endless-finished':
        if(!run()||typeof cmd.paid!=='boolean'||!deck()||!count(cmd.coins))return reject('INVALID_RESULT');
        if(!cmd.paid)break;
        relation('sortie-completed',{runId:cmd.runId,mode:'endless',lead:cmd.lead,supports:cmd.supports});
        L.labMeta(d,{mode:'endless',paid:true,coins:cmd.coins,lead:legacy(cmd.lead),sup:cmd.supports.map(legacy)},news,{
          coin:n=>money(W.coins,n,'research-coin',{runId:cmd.runId}),
          signal:(id,n)=>signal(id,n,'other-approved',{runId:cmd.runId}),
        },cmd.coins);
        refresh();break;
      case 'DefenseVillageResult': {
        // M03's current event uses a legacy lead ID (empty if no leader).
        if(!run()||typeof cmd.won!=='boolean'||!(cmd.lead===''||legacy(cmd.lead)||MATE_IDS.includes(cmd.lead)))return reject('INVALID_RESULT');
        const lead=legacy(cmd.lead)??cmd.lead;
        if(cmd.won&&lead)relation('defense-completed',{runId:cmd.runId,lead:stable(lead)});
        refresh();break;
      }
      case 'boot-village':
        relation('init-camp');refresh();break;
      case 'after-talk':
        refresh();break;
      case 'sync-village':
        D.syncDeco(d,news);break;
      default:return reject('UNKNOWN_COMMAND');
    }
  }catch(e){if(e instanceof RangeError)return reject('OVERFLOW');throw e;}
  const paid=wallet.plan(changes);
  if(!paid.ok)return reject(paid.error.code);
  for(const item of news)event('VillageNotice',{item});
  return deepFreeze(clone({ok:true,already:false,village:snapshot(d),steps,events,outcome}));
}
