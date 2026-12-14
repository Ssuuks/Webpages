// AR-I-A01 product port: how the existing screens reach the application
// service. The screens read the detached legacy view (`app.view()`) and send
// every permanent change as a command through `act`. Nothing here writes
// storage directly; the app service is the only writer.
import {createApp} from './app.js';
import {createCommands} from './commands.js';
import {appCatalog} from './catalog.js';
import {createMemoryAdapter} from './memory.js';
import {createWriterLock} from './writer.js';
import {createIndexedDbAdapter} from '../persistence/idb.js';
import {createTelemetry} from '../domain/telemetry.js';

/** Screen admission for the persisted active battle. The caller supplies
 * the engine's versions: this port does not own or import battle rules. */
export function usableSavedRun(a,{sim,endlessVersion,acceptsEndlessCheckpoint=cp=>cp?.v===endlessVersion}){
  const r=a?.kind==='battle'?a.payload:null;
  if(!r||r.id!==a.runId||r.sim!==sim)return null;
  return (r.mode==='endless'
    ? r.v===3&&a.source==='endless'&&acceptsEndlessCheckpoint(r.state)
    : r.v===2&&a.source==='campaign')?r:null;
}

export const APP_CHANNEL='numbers-squad.ar.app';
/** storage / admission failures (not rule rejections) */
export const STORAGE_CODES=Object.freeze(['read-only','stale-writer','quota','permission','unavailable','damaged',
  'storage-blocked','storage-error','incompatible-storage','aborted','pending-settlement','active-mismatch','pending-other']);

/** Boot the product app on IndexedDB; fall back to an explicit non-durable memory slot. */
export async function bootProductApp({indexedDB=globalThis.indexedDB,locks=globalThis.navigator?.locks,
  Channel=globalThis.BroadcastChannel,storage,log=globalThis.console}={}){
  const {handlers,settlers}=createCommands({catalog:appCatalog});
  let telemetry=null;
  try{telemetry=createTelemetry(storage??globalThis.localStorage);}catch{telemetry=null;}
  let channel=null;
  try{if(Channel)channel=new Channel(APP_CHANNEL);}catch{channel=null;}
  if(indexedDB){
    try{
      const app=await createApp({adapter:createIndexedDbAdapter({indexedDB}),lock:createWriterLock({locks}),
        channel,telemetry,handlers,settlers,log});
      if(app.status!=='unavailable')return app;
      log?.warn?.('IndexedDB unavailable; progress is kept in memory only',app.code);
    }catch(e){log?.warn?.('IndexedDB boot failed; progress is kept in memory only',e);}
  }
  try{channel?.close?.();}catch{/* ignore */}
  return createApp({adapter:createMemoryAdapter(),lock:createWriterLock({locks:null}),channel:null,
    telemetry,handlers,settlers,log});
}

/**
 * Low-stakes marks (tips, codex, heroes seen) the battle loop records many
 * times per run. They show at once on the current view, travel in one
 * batched command, and stay overlaid until a committed revision has them.
 */
export function createMarks(app,{delay=800,schedule=(f,ms)=>setTimeout(f,ms),cancel=t=>clearTimeout(t)}={}){
  const tips=new Set(),heroes=new Set(),codex=new Map();
  let timer=null,flushing=null;
  const kinds=()=>[...codex.keys()];
  function prune(){
    const a=app.game().app;
    for(const k of [...tips])if(a.tips[k])tips.delete(k);
    for(const id of [...heroes])if(a.seenHeroes.includes(id))heroes.delete(id);
    for(const kind of kinds()){const s=codex.get(kind);for(const id of [...s])if(a.codex[kind]?.includes(id))s.delete(id);if(!s.size)codex.delete(kind);}
  }
  function arm(){if(timer===null)timer=schedule(()=>{timer=null;flush();},delay);}
  async function flush(){
    if(flushing)return flushing;
    flushing=(async()=>{
      prune();
      if(app.readOnly||app.status!=='ready')return;
      const out=[];
      if(tips.size)out.push(app.dispatch({type:'app.tips',keys:[...tips]}));
      for(const kind of kinds())out.push(app.dispatch({type:'app.codex',kind,ids:[...codex.get(kind)]}));
      if(heroes.size)out.push(app.dispatch({type:'app.heroes-seen',ids:[...heroes]}));
      await Promise.all(out);
      prune();
    })().finally(()=>{flushing=null;});
    return flushing;
  }
  return {
    /** re-apply not-yet-committed marks onto a freshly built view */
    apply(d){
      for(const k of tips)d.tips[k]=1;
      for(const id of heroes)if(!d.seenHeroes.includes(id))d.seenHeroes.push(id);
      for(const [kind,s] of codex)for(const id of s)if(d.codex[kind]&&!d.codex[kind].includes(id))d.codex[kind].push(id);
      return d;
    },
    tip(d,key){if(d.tips[key])return false;d.tips[key]=1;tips.add(key);arm();return true;},
    seen(d,kind,id){
      const list=d.codex[kind];if(!list||list.includes(id))return false;
      list.push(id);if(!codex.has(kind))codex.set(kind,new Set());codex.get(kind).add(id);arm();return true;
    },
    heroSeen(d,id){if(d.seenHeroes.includes(id))return false;d.seenHeroes.push(id);heroes.add(id);arm();return true;},
    get pending(){return tips.size+heroes.size+[...codex.values()].reduce((n,s)=>n+s.size,0);},
    flush(){if(timer!==null){cancel(timer);timer=null;}return flush();},
    clear(){tips.clear();heroes.clear();codex.clear();if(timer!==null){cancel(timer);timer=null;}},
  };
}

/** Storage notice classes for the existing storage banner. */
export function storageModeOf(app){
  if(!app.durable)return 'off';
  if(app.saveFault==='quota')return 'full';
  return app.saveFault?'off':'ok';
}
