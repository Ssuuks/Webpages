// N01: occurrence queue and active scene checkpoint candidate. A01 owns actual
// active admission, storage, continuation and command/receipt replay.
import * as C from '../chronicle.js';
import {SCENES} from '../story.js';
import {endedCycles,maxCycle,sceneReached,cycLevels} from '../store.js';
import {reject,count,positive} from './progress.js';
import {accepted,copy,frozen,record,token,narrativeProjection,own} from './narrative-context.js';
import {eligible,conditionValue,narrativeFacts} from './narrative-condition.js';
export const createScene=()=>frozen({seen:[],queue:[],history:{}});
// Catalog replacements retain the existing semantic scene ID (progress/guards).
// A new catalog-only scene keeps its namespaced ID. A replacement owns both
// its trigger and frames; the old entry is never a second candidate or fallback.
const catalogEntries=catalog=>catalog?.list('narrative-scene')??[];
export function narrativeSceneId(def){
  const key=def.id.slice('narrative-scene:'.length);
  return C.sceneById(key)?key:def.id;
}
const catalogEntry=(id,catalog)=>catalogEntries(catalog).find(x=>narrativeSceneId(x)===id);
function definition(id,catalog){
  const current=catalogEntry(id,catalog);
  if(current)return current.data;
  const sc=C.sceneById(id);return sc?{id,legacy:sc}:null;
}
export function catalogScenePresentation(id,catalog){
  const def=catalogEntry(id,catalog);
  if(!def)return null;
  return {id,title:def.data.title,lines:def.data.frames,catalogVisual:true};
}
export function scenePresentationList(catalog){
  const current=catalogEntries(catalog).map(x=>catalogScenePresentation(narrativeSceneId(x),catalog));
  const ids=new Set(current.map(x=>x.id));
  return [...SCENES.filter(sc=>!ids.has(sc.id)),...current];
}
function whereValid(w,d){
  if(!record(w))return false;
  switch(w.kind){
    case 'first':case 'after':return true;
    case 'card':return positive(w.cycle)&&w.cycle<=maxCycle(d)&&positive(w.L)&&w.L<=cycLevels(w.cycle)&&w.L<=(w.cycle===1?d.maxL:d.cyc?.[w.cycle]?.maxL??1);
    case 'ending':return positive(w.cycle)&&w.cycle<=endedCycles(d);
    case 'event':return token(w.event);
    default:return false;
  }
}
const read=(d,w,catalog)=>{
  const defs=catalogEntries(catalog), aliases=new Map(defs.map(x=>[x.id,narrativeSceneId(x)]));
  const facts=narrativeFacts(d,{...w,knownScenes:new Set(aliases.values())});
  return (type,f)=>facts(type,type==='fact'&&f?.kind==='scene-seen'&&aliases.has(f.id)?{...f,id:aliases.get(f.id)}:f);
};
function entry(id,where,priority=0){return {id,sceneId:id,where:copy(where),priority,recall:false};}
function pending(d,s,where,catalog){
  const defs=catalogEntries(catalog), owned=new Set(defs.map(narrativeSceneId));
  const out=C.dueScenes(d,where).flatMap((sc,i)=>owned.has(sc.id)?[]:[entry(sc.id,where,i)]);
  for(const def of defs){
    const id=narrativeSceneId(def);
    if(def.data.trigger===where.kind&&!s.seen.includes(id)&&!own(s.history,id)&&eligible(def.data.condition,read(d,where,catalog)))
      out.push(entry(id,where,def.data.priority));
  }
  // Stable source order for equal priority. Legacy source order is unchanged.
  return out.sort((a,b)=>a.priority-b.priority);
}
function legacyFrames(sc,d){
  const lines=sc.kind==='band'?[]:C.linesOf(sc,d);
  const ch=C.graveChOf(sc);
  if(ch&&sc.kind!=='band'){
    const names=C.gravesOf(sc.when.cycle,ch);
    if(names.length)lines.push({who:'sys',text:'명부에 적혔어요 — '+names.map(g=>g.name||g.note).join(' · '),grave:true});
  }
  return lines;
}
function frames(def,d,recall){
  return def.legacy?legacyFrames(def.legacy,d):copy(recall?def.recallFrames:def.frames);
}
function openPast(d,s,id,catalog){
  const def=definition(id,catalog);
  if(!def)return false;
  if(def.legacy)return def.legacy.kind!=='band'&&(C.isSeen(d,id)||sceneReached(d,def.legacy.when));
  return own(s.history,id)&&!s.history[id].omitted;
}
function validContinuation(c,d){
  return c===null||record(c)&&(c.kind==='hub'||c.kind==='card'&&whereValid(c,d)||c.kind==='ending-ack'&&positive(c.cycle)&&c.cycle<=endedCycles(d));
}
const sameWhere=(a,b)=>a.kind===b.kind&&a.cycle===b.cycle&&a.L===b.L&&a.event===b.event;
function policy(e,def,d,currentWhere,catalog){
  if(!def)return 'omit';
  if(def.legacy){
    if(e.where.kind==='card'&&currentWhere&&!sameWhere(e.where,currentWhere))return 'omit';
    if(C.isSeen(d,e.sceneId))return 'omit';
    if(def.legacy.when.firstDefenseSafe&&!C.chiefSceneDue(d,e.where))return 'defer';
    return 'ready';
  }
  if(def.stale){
    const stale=conditionValue(def.stale,read(d,e.where,catalog));
    if(stale===undefined)return 'defer';
    if(stale)return def.late??'defer';
  }
  return eligible(def.condition,read(d,e.where,catalog))?'ready':'defer';
}
const queuePolicy=(e,d,catalog,where)=>policy(e,definition(e.sceneId,catalog),d,where,catalog);
const runnable=p=>p==='ready'||p==='recall';
const pendingRoute=s=>s.queue.find(e=>e.continuation!=null)?.continuation??null;
const sameRoute=(a,b)=>a.kind===b.kind&&a.cycle===b.cycle&&a.L===b.L;
// Only runnable occurrences hold the foreground route. Deferred occurrences
// retain their identity/trigger, never an already released continuation.
function reconcile(s,d,catalog,where,events,fallback=null){
  const route=pendingRoute(s)??fallback;
  const ready=[],deferred=[];
  for(const e of s.queue){
    const p=queuePolicy(e,d,catalog,where);
    if(p==='omit'){
      s.history[e.id]={sceneId:e.sceneId,omitted:true,read:false,skipped:false,choices:{}};
      events.push({type:'SceneOmitted',id:e.id});continue;
    }
    if(p==='recall')e.recall=true;
    e.continuation=runnable(p)?route:null;
    (runnable(p)?ready:deferred).push(e);
  }
  // Keep source order inside each class. A newly eligible deferred occurrence
  // can join a subsequent batch, but cannot revive a consumed route.
  s.queue=[...ready,...deferred];
  return ready.length?null:route;
}
function activeValid(a){
  return a?.kind==='scene'&&token(a.occurrenceId)&&token(a.sessionId)&&count(a.cursor)&&Array.isArray(a.frames)&&
    a.cursor<=a.frames.length&&record(a.choices)&&Array.isArray(a.followups)&&typeof a.replay==='boolean'&&
    a.frames.every((f,i)=>record(f)&&(!f.options?.length||i>=a.cursor||own(a.choices,String(i))))&&
    Object.entries(a.choices).every(([i,id])=>String(Number(i))===i&&a.frames[Number(i)]?.options?.some(o=>o.id===id));
}
export function sceneHasUpcoming(s,ctx,catalog,where){
  const d=narrativeProjection({...ctx,scene:s});
  return whereValid(where,d) && pending(d,s,where,catalog).length>0;
}

export function sceneQuery(s,ctx,catalog=null){
  const d=narrativeProjection({...ctx,scene:s}),a=ctx.active;
  const others=catalogEntries(catalog), owned=new Set(others.map(narrativeSceneId));
  const past=C.pastList(d).filter(({sc})=>!owned.has(sc.id));
  const visible=past.filter(x=>x.open).map(({sc})=>({id:sc.id,title:sc.title,group:sc.grp,seen:C.isSeen(d,sc.id),noise:sc.kind==='tape'&&C.tapeNoisy(d,sc.tape)}));
  for(const def of others){
    const id=narrativeSceneId(def);
    if(openPast(d,s,id,catalog))visible.push({id,title:def.data.title,seen:s.seen.includes(id),catalog:true});
  }
  const queue=s.queue.map(e=>({id:e.id,sceneId:e.sceneId,recall:e.recall,status:queuePolicy(e,d,catalog)}));
  return frozen({firstSortie:C.firstSortie(d),recallDue:C.recallDue(d),queue,
    nextId:queue.find(e=>runnable(e.status))?.id??null,
    past:visible,lockedPast:past.length+others.length-visible.length,
    active:activeValid(a)?{occurrenceId:a.occurrenceId,sessionId:a.sessionId,cursor:a.cursor,length:a.frames.length,replay:a.replay,
      title:a.title,recall:a.recall,noise:a.noise,band:a.band,frame:a.frames[a.cursor]??null,
      recordedChoice:a.choices[String(a.cursor)]??null}:null,
    records:[1,2].filter(c=>c<=maxCycle(d)).map(c=>({cycle:c,roll:C.rollList(d,c),graves:C.gravesListed(d,c),total:C.gravesTotal(c)})),
    lastLine:C.lastLine(d)});
}
export function reduceScene(state,ctx,cmd,catalog=null){
  if(!accepted(ctx,cmd)||!record(state)||!Array.isArray(state.seen)||!Array.isArray(state.queue)||!record(state.history))return reject('INVALID_COMMAND');
  const s=copy(state),d=narrativeProjection({...ctx,scene:s}),events=[],steps=[];
  let active=ctx.active??null,continuation=null;
  const done=(already=false)=>frozen({ok:true,already,scene:s,active,steps,events,continuation});
  if(ctx.receipt)return done(true);
  const idle=()=>active===null;
  switch(cmd.type){
    case 'enqueue-scenes': {
      if(!idle()||ctx.internal!==true||!whereValid(cmd.where,d)||!validContinuation(cmd.continuation??null,d))return reject('INVALID_TRIGGER');
      const released=reconcile(s,d,catalog,cmd.where,events);
      const route=pendingRoute(s)??released;
      const head=s.queue.find(e=>runnable(queuePolicy(e,d,catalog,cmd.where)));
      if(head&&pendingRoute(s)&&!sameWhere(head.where,cmd.where))return reject('QUEUE_BUSY');
      const queued=new Set(s.queue.map(x=>x.id));
      const next=pending(d,s,cmd.where,catalog).filter(e=>!queued.has(e.id)&&!state.seen.includes(e.id));
      const c=cmd.where.kind==='ending'?{kind:'ending-ack',cycle:cmd.where.cycle}:cmd.continuation??null;
      // Respect the caller's continuation; a recall does not override the requested destination.
      const follow=c;
      // A01 must settle a different outstanding route before admitting a new
      // one. Null/same routes may share the batch without losing either.
      if(route&&follow&&!sameRoute(route,follow))return reject('CONTINUATION_PENDING');
      for(const e of next){s.queue.push(e);events.push({type:'SceneQueued',id:e.id});}
      continuation=reconcile(s,d,catalog,cmd.where,events,route??follow);
      return done();
    }
    case 'reconcile-scenes':
      if(!idle()||ctx.internal!==true||(cmd.where!==undefined&&!whereValid(cmd.where,d)))return reject('BUSY');
      continuation=reconcile(s,d,catalog,cmd.where,events);return done();
    case 'start-scene':case 'replay-scene': {
      if(!idle()||!token(cmd.id)||!token(cmd.sessionId))return reject('BUSY_OR_INVALID');
      const replay=cmd.type==='replay-scene';
      const first=s.queue.find(x=>runnable(queuePolicy(x,d,catalog)));
      const e=replay?null:first;
      if(!replay&&e?.id!==cmd.id){
        const requested=s.queue.find(x=>x.id===cmd.id);
        return reject(requested&&queuePolicy(requested,d,catalog)==='defer'?'LOCKED':'STALE_OCCURRENCE');
      }
      if(replay&&(!openPast(d,s,cmd.id,catalog)||first||pendingRoute(s)))return reject('LOCKED');
      const def=definition(cmd.id,catalog);
      if(!def)return reject('INVALID_SCENE');
      let recall=!!(e?.recall||s.history[cmd.id]?.recall||def.legacy?.recall);
      if(e){
        const p=policy(e,def,d,undefined,catalog);
        if(p==='omit'||p==='defer')return reject(p==='omit'?'STALE_OCCURRENCE':'LOCKED');
        if(p==='recall')recall=true;
      }
      const fs=frames(def,d,recall&&!def.legacy);
      if(!Array.isArray(fs))return reject('INVALID_VARIANT');
      const band=def.legacy?.kind==='band'?C.bandOf(def.legacy):null;
      active={kind:'scene',occurrenceId:cmd.id,sessionId:cmd.sessionId,cursor:0,frames:fs,replay,recall,
        title:def.legacy?.title??def.title,noise:def.legacy?.kind==='tape'&&C.tapeNoisy(d,def.legacy.tape),band,
        choices:replay?copy(s.history[cmd.id]?.choices??{}):{},followups:[],continuation:replay?null:pendingRoute(s)};
      // Legacy marks seen when shown, not on completion. Reread is non-authoritative.
      if(!replay&&def.legacy&&!s.seen.includes(cmd.id)){s.seen.push(cmd.id);events.push({type:'SceneSeen',id:cmd.id});}
      return done();
    }
  }
  if(!activeValid(active)||cmd.id!==active.occurrenceId||cmd.sessionId!==active.sessionId||cmd.cursor!==active.cursor)return reject('STALE_SCENE');
  active=copy(active);
  const optionsAt=i=>active.frames[i]?.options??[];
  const answered=i=>own(active.choices,String(i));
  const unanswered=()=>active.frames.findIndex((_,i)=>i>=active.cursor&&optionsAt(i).length&&!answered(i));
  const complete=skipped=>{
    const id=active.occurrenceId;
    if(!active.replay){
      if(!s.seen.includes(id)){s.seen.push(id);events.push({type:'SceneSeen',id});}
      s.history[id]={sceneId:id,recall:active.recall,read:!skipped,skipped,omitted:false,choices:copy(active.choices)};
      s.queue=s.queue.filter(e=>e.id!==id);
      for(const target of active.followups){
        const def=definition(target,catalog);
        if(def&&!s.seen.includes(target)&&!own(s.history,target)&&!s.queue.some(e=>e.id===target)){
          s.queue.push({...entry(target,{kind:'followup'},def.priority??0),continuation:active.continuation});
          events.push({type:'SceneQueued',id:target});
        }
      }
      events.push({type:'SceneCompleted',id,skipped});
      steps.push({owner:'N02',command:{type:'sync-relationship'}},{owner:'M05',command:{type:'sync-village'}});
      continuation=reconcile(s,narrativeProjection({...ctx,scene:s}),catalog,undefined,events,active.continuation);
    }
    active=null;return done();
  };
  switch(cmd.type){
    case 'advance-scene':
      if(active.cursor>=active.frames.length)return reject('INVALID_CURSOR');
      if(optionsAt(active.cursor).length&&!answered(active.cursor))return reject('CHOICE_REQUIRED');
      active.cursor++;return done();
    case 'choose-scene': {
      const i=active.cursor,choice=optionsAt(i).find(o=>o.id===cmd.option);
      if(!choice||answered(i)||active.replay)return reject('INVALID_CHOICE');
      active.choices[String(i)]=choice.id;
      for(const effect of choice.points??[])steps.push({owner:'N02',command:{type:'scene-points',id:effect.id,points:effect.points}});
      if(choice.next){
        const next=catalogEntries(catalog).find(x=>x.id===choice.next);
        active.followups.push(next?narrativeSceneId(next):choice.next);
      }
      active.cursor++;return done();
    }
    case 'skip-scene': {
      const stop=unanswered();
      if(stop>=0){active.cursor=stop;return done();}
      return complete(true);
    }
    case 'complete-scene':
      if(active.cursor!==active.frames.length||unanswered()>=0)return reject('INCOMPLETE');
      return complete(false);
    default:return reject('UNKNOWN_COMMAND');
  }
}
