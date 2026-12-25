// N03 only: acquisition/settlement confirmations and ordered notice projection.
// All events are supplied by A01's admitted transaction; never grant rewards.
import * as BR from '../br.js';
import {appendNews,logNews,seeNews,INBOX_MAX,NEWS_MAX,normalizedNews} from '../brstate.js';
import {count,reject} from './progress.js';
import {accepted,copy,frozen,legacyMate,narrativeProjection,own,record,stableMate,token} from './narrative-context.js';
const sources=new Set(['progress','call','pick','signal','boss']);
const kinds=new Set(['bond','quest','send','lab','deco','joy','mig','fest']);
/** 합류 · 결과 · 소식 알림의 빈 상태를 만든다. */
export const createNotice=()=>frozen({acquisitions:[],news:[],newsIds:[],newsSerial:0,newsLog:[],newsSeen:[],projectedReceipts:[],results:[]});
function projection(state,ctx){
  const d=narrativeProjection(ctx);
  d.acquisitions=copy(state.acquisitions);
  d.town.news=copy(state.news);d.town.newsIds=copy(state.newsIds);d.town.newsSerial=state.newsSerial;
  d.town.newsLog=copy(state.newsLog??[]);d.town.newsSeen=copy(state.newsSeen??[]);
  return d;
}
function snapshot(d,state){
  const n=normalizedNews(d.town);
  return {...state,acquisitions:d.acquisitions,news:n.news,newsIds:n.ids,newsSerial:n.seq,newsLog:n.log,newsSeen:n.seen};
}
function cardFor(e,key){
  const fields=(source,keys)=>Object.fromEntries(keys.filter(k=>source?.[k]!==undefined).map(k=>[k,copy(source[k])]));
  switch(e.type){
    case 'RunEnded':return {token:key,type:e.type,...fields(e,['runId','won','cycle','L','stars','coins','baseCoins','joyCoins','parts','firstClear','newStars','newAmmo','newGun','perfectNew','record','bosses','prev','msMul','msEggs','msRelics','bossParts','prevT','t','opened','paid'])};
    case 'RunAbandoned':return {token:key,type:e.type,...fields(e,['runId','cycle','L','countedFailure'])};
    case 'DefenseResolved':return {token:key,type:e.type,...fields(e,['how','won','c','k','coin','parts','woke','open','loss'])};
    case 'DefenseTerminal':return {token:key,type:e.type,...fields(e,['runId','won','fix','c','k','result'])};
    case 'FirstEndingGift':return {token:key,type:e.type,...fields(e,['cycle','parts'])};
    case 'FirstSignal':return {token:key,type:e.type,...fields(e,['id','source'])};
    default:return null;
  }
}
const valid=state=>record(state)&&Array.isArray(state.acquisitions)&&Array.isArray(state.news)&&Array.isArray(state.newsIds)&&
  state.newsIds.length===state.news.length&&state.news.length<=NEWS_MAX&&count(state.newsSerial)&&
  Array.isArray(state.projectedReceipts)&&Array.isArray(state.results);
/** 알림 명령(사건 반영 · 확인 등)을 처리해 새 상태를 돌려준다. */
export function reduceNotice(state,ctx,cmd){
  if(!accepted(ctx,cmd)||!valid(state))return reject('INVALID_INPUT');
  const steps=[],events=[];
  if(ctx.receipt)return frozen({ok:true,already:true,notice:state,steps,events,outcome:null});
  const s=copy(state),d=projection(s,ctx);
  const done=(outcome=null,already=false)=>frozen({ok:true,already,notice:snapshot(d,s),steps,events,outcome});
  switch(cmd.type){
    case 'project-events': {
      // Atomic projection at end of provisional transaction, before CAS. Only
      // its committed snapshot may be published. A receipt is one complete batch.
      if(ctx.internal!==true||typeof cmd.receiptId!=='string'||!cmd.receiptId||cmd.receiptId.length>512||!Array.isArray(cmd.events)||cmd.events.some(x=>!record(x)||!token(x.owner)||!record(x.event)||!token(x.event.type)))return reject('INVALID_EVENTS');
      if(s.projectedReceipts.includes(cmd.receiptId))return done(null,true);
      const news=[];let relevant=false;
      for(const [index,row] of cmd.events.entries()){
        const e=row.event;
        const key=JSON.stringify([cmd.receiptId,index]);
        if(e.type==='MemberAcquired'&&row.owner==='M02'){
          relevant=true;
          const id=legacyMate(e.id);
          if(!id||!own(d.mates,id)||!sources.has(e.source))return reject('INVALID_ACQUISITION');
          // Legacy acquisition token is opaque, short, deterministic, and
          // one per newly owned character. No time, randomUUID or global serial.
          if(!d.acquisitions.some(x=>x.id===id)){
            const origin=e.source==='progress'?{
              ...(token(e.runId)?{runId:e.runId}:{}),
              ...(count(e.cycle)&&e.cycle>0?{cycle:e.cycle}:{}),
              ...(count(e.L)&&e.L>0?{L:e.L}:{})}: {};
            d.acquisitions.push({id,token:'acq:'+id,source:e.source,...origin,acknowledged:false,settled:false});
            events.push({type:'AcquisitionNoticeAdded',id:e.id,eventKey:key});
          }
        }else if(e.type==='VillageNotice'&&['M05','N02'].includes(row.owner)){
          relevant=true;
          if(!record(e.item)||!kinds.has(e.item.k))return reject('INVALID_NOTICE');
          news.push(copy(e.item));
        }
        const card=(row.owner==='M01'&&['RunEnded','RunAbandoned','FirstEndingGift'].includes(e.type)||row.owner==='M02'&&e.type==='FirstSignal'||row.owner==='M03'&&['DefenseResolved','DefenseTerminal'].includes(e.type))?cardFor(e,key):null;
        if(card){s.results.push(card);relevant=true;}
      }
      if(d.town.newsSerial>Number.MAX_SAFE_INTEGER-news.length)return reject('OVERFLOW');
      if(news.length)appendNews(d.town,news);
      s.results=s.results.slice(-NEWS_MAX);
      if(relevant)s.projectedReceipts.push(cmd.receiptId);
      return done({projected:cmd.events.length});
    }
    case 'ack-acquisition': {
      const x=BR.acquisitions(d).find(a=>a.token===cmd.token);
      if(!x||cmd.chooseLead!==undefined&&typeof cmd.chooseLead!=='boolean')return reject('STALE_NOTICE');
      const out=BR.acknowledgeAcquisition(d,cmd.token);
      if(!out.ok)return reject('STALE_NOTICE');
      if(out.changed&&cmd.chooseLead===true)steps.push({owner:'M02',command:{type:'set-lead',id:stableMate(x.id)}});
      if(out.changed)events.push({type:'AcquisitionAcknowledged',id:stableMate(x.id)});
      return done(out,!out.changed);
    }
    case 'ack-settlement': {
      const card=BR.settlementCards(d).find(x=>x.token===cmd.token);
      const prior=BR.acquisitions(d).find(x=>x.token===cmd.token);
      if(prior?.settled)return done({changed:false,id:prior.id},true);
      // U02 reports successful actor focus; A01 verifies current revision.
      if(!card||cmd.presented!==true||!card.eligible)return reject('SETTLEMENT_UNAVAILABLE');
      const out=BR.confirmSettlement(d,cmd.token);
      if(!out.ok)return reject('SETTLEMENT_UNAVAILABLE');
      if(out.changed)events.push({type:'SettlementAcknowledged',id:stableMate(out.id)});
      return done(out,!out.changed);
    }
    case 'ack-news': {
      const out=BR.acknowledgeNews(d,cmd.token,cmd.action??{kind:'confirm'});
      if(!out.ok)return reject(out.why==='stale'?'STALE_NOTICE':'INVALID_ACTION');
      if(out.changed)events.push({type:'NoticeAcknowledged',token:cmd.token});
      return done(out,!out.changed);
    }
    case 'see-news': {
      if(!Array.isArray(cmd.ids)||cmd.ids.length>INBOX_MAX||!cmd.ids.every(count))return reject('INVALID_ACTION');
      seeNews(d.town,cmd.ids);
      return done({changed:true});
    }
    case 'log-notice': {
      // 창으로 보여 준 해금 안내. 글은 목록 정본(MAJOR_UNLOCKS)에서만 가져온다.
      const rows=Array.isArray(cmd.items)?cmd.items.map(id=>BR.MAJOR_UNLOCKS.find(x=>x.id===id)):[];
      if(!rows.length||rows.some(x=>!x))return reject('INVALID_NOTICE');
      logNews(d.town,rows.map(x=>({k:'unlock',id:x.id,name:x.name,text:x.text})));
      return done({changed:true});
    }
    case 'ack-result': {
      const i=s.results.findIndex(x=>x.token===cmd.token);
      if(i<0)return reject('STALE_NOTICE');
      s.results.splice(i,1);return done({changed:true});
    }
    case 'ack-defense-news': {
      // M03 owns its legacy defense news (not part of the village FIFO).
      // Compare exact displayed list before requesting M03 clear.
      const current=d.raid?.news??[];
      if(!current.length||cmd.expected!==JSON.stringify(current))return reject('STALE_NOTICE');
      steps.push({owner:'M03',command:{type:'take-news'}});
      return done({changed:true});
    }
    default:return reject('UNKNOWN_COMMAND');
  }
}
