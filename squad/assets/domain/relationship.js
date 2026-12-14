// N02 owns scores, released stages, daily talks and camp cadence.
import * as B from '../bond.js';
import {bondEpisode,lifeSnapshot} from '../br.js';
import {QUEST} from '../quest.js';
import {MATE_IDS} from '../roster.js';
import {count,reject} from './progress.js';
import {accepted,frozen,legacyMate,narrativeProjection,own,stableMate,token,record} from './narrative-context.js';
import { C1_LEVELS } from '../c1.js';
export const createRelationship=()=>frozen({members:{},campDay:-1});
export const bondProjection=state=>frozen(Object.fromEntries(Object.entries(state.members).map(([id,b])=>[legacyMate(id),b])));
function projection(state,ctx){return narrativeProjection({...ctx,relationship:state});}
function owned(d,id){const key=legacyMate(id);return key&&own(d.mates,key)?key:null;}
function snapshot(d){
  return {members:Object.fromEntries(Object.entries(d.bond).map(([id,b])=>[stableMate(id),b])),campDay:d.town.camp};
}
function valid(state){return record(state)&&record(state.members)&&Number.isSafeInteger(state.campDay)&&state.campDay>=-1&&Object.entries(state.members).every(([id,b])=>
  legacyMate(id)&&record(b)&&count(b.p)&&count(b.s)&&b.s<=5&&Number.isSafeInteger(b.t)&&b.t>=-1&&count(b.q));}
export function relationshipQuery(state,ctx){
  const d=projection(state,ctx),camp=B.campInfo(d);
  return frozen({bond:bondProjection(state),members:Object.fromEntries(MATE_IDS.filter(id=>own(d.mates,id)).map(id=>[stableMate(id),B.bondInfo(d,id)])),
    plaza:B.plazaInfo(d),camp,campToken:camp.due?{day:d.town.day,id:stableMate(camp.id),index:B.peekBond(d,camp.id).q}:null,life:lifeSnapshot(d)});
}
export function relationshipLines(state,ctx,ids=[]){
  const d=projection(state,ctx),keys=ids.map(legacyMate).filter(Boolean);
  return frozen({pair:B.pairLine(d,keys),wins:Object.fromEntries(keys.map(id=>[stableMate(id),B.winLine(d,id)])),shouts:Object.fromEntries(keys.map(id=>[stableMate(id),B.shoutOf(d,id)]))});
}
export function relationshipEpisode(state,ctx,id,lv,episode=null){
  return frozen(bondEpisode(projection(state,ctx),legacyMate(id),lv,episode));
}
/** Receipt is resolved by A01, not UI. Internal substeps have distinct admitted
 * identities (runId + type or top-level cmdId + index) and run once in order. */
export function reduceRelationship(state,ctx,cmd){
  if(!accepted(ctx,cmd)||!valid(state))return reject('INVALID_INPUT');
  const events=[],steps=[];
  if(ctx.receipt)return frozen({ok:true,already:true,relationship:state,events,steps,outcome:null});
  const d=projection(state,ctx),news=[];
  let outcome=null,refresh=false;
  const id=owned(d,cmd.type==='sortie-completed'||cmd.type==='quest-completed'||cmd.type==='defense-completed'?cmd.lead:cmd.id);
  const run=()=>token(cmd.runId);
  if(['init-camp','village-day','sortie-completed','quest-completed','defense-completed','sync-relationship','scene-points'].includes(cmd.type)&&ctx.internal!==true)return reject('OWNER_ONLY');
  switch(cmd.type){
    case 'init-camp':
      if(cmd.runId!==undefined&&!run())return reject('INVALID_RUN');
      B.initCamp(d);break;
    case 'village-day':
      if(!run()||!count(cmd.day)||cmd.day!==d.town.day)return reject('STALE_DAY');
      // No points on day advance. Legacy onBegin synchronizes in following step.
      break;
    case 'sortie-completed': {
      if(!run()||!['campaign','endless'].includes(cmd.mode)||!Array.isArray(cmd.supports)||
        (cmd.lead!==null&&!id)||cmd.supports.some(x=>!owned(d,x))||
        new Set(cmd.supports).size!==cmd.supports.length||cmd.supports.includes(cmd.lead))return reject('INVALID_RESULT');
      B.sortieBond(d,id,cmd.supports.map(legacyMate));break;
    }
    case 'quest-completed':
      if(!run()||!id||!Number.isInteger(cmd.level)||cmd.level<1||cmd.level>C1_LEVELS||!d.quest[cmd.level])return reject('INVALID_RESULT');
      B.addBond(d,id,QUEST.bond);break;
    case 'defense-completed':
      if(!run()||!id)return reject('INVALID_RESULT');
      B.raidBond(d,id);break;
    case 'sync-relationship': B.syncBond(d,news);break;
    case 'tap-plaza':
      if(!id||cmd.day!==d.town.day)return reject('STALE_VISIT');
      outcome=B.tapPlaza(d,id);if(!outcome.ok)return reject('BLOCKED');
      refresh=true;break;
    case 'answer-camp': {
      const info=B.campInfo(d);
      if(!info.due||cmd.day!==d.town.day||legacyMate(cmd.id)!==info.id||cmd.index!==B.peekBond(d,info.id).q)return reject('STALE_CAMP');
      outcome=B.answerCamp(d,cmd.choice);if(!outcome.ok)return reject('INVALID_CHOICE');
      refresh=true;break;
    }
    case 'scene-points':
      // Internal only; scene reducer supplies validated catalog option effects.
      if(ctx.internal!==true||!legacyMate(cmd.id)||!count(cmd.points))return reject('INVALID_EFFECT');
      if(id)B.addBond(d,id,cmd.points); // no points before ownership (DIP-03).
      break;
    default:return reject('UNKNOWN_COMMAND');
  }
  if(refresh){
    B.syncBond(d,news);
    steps.push({owner:'M05',command:{type:'after-talk'}});
  }
  const next=snapshot(d);
  if(!valid(next))return reject('OVERFLOW');
  for(const [key,b] of Object.entries(next.members)){
    const prior=state.members[key]?.p??0;
    if(b.p!==prior)events.push({type:'RelationshipChanged',id:key,points:b.p,delta:b.p-prior});
  }
  for(const item of news)events.push({type:'RelationshipStageReached',id:stableMate(item.id),level:item.lv},{type:'VillageNotice',item});
  return frozen({ok:true,already:false,relationship:next,events,steps,outcome});
}
