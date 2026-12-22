// AR-I-A01 application service: the ONE permanent-state writer of the product.
//
// Every permanent mutation is a command. A command runs its handler against a
// provisional candidate (owner reducers in A01 order), projects N03 notices for
// the whole batch, then commits with exactly one P01 compare-and-swap that also
// records the command receipt. Only after the CAS succeeds does the new state
// become visible (view, listeners, broadcast) and P02 receive a diagnostic copy.
// Any rejection, stale token, or storage failure discards the candidate whole.
import {createRepository} from '../persistence/repository.js';
import {appCatalog,appIdentity,PRE_C02_ROSTER_IDENTITY,PRE_PUPPY_RETIMING_IDENTITY,PRE_SUPPORT_V3_IDENTITY} from './catalog.js';
import {createGame,validGame,legacyView} from './game.js';
import {execute,executePlan,projectNotices,freezeGame,StepError} from './owners.js';
import {createWriterLock} from './writer.js';

export const DAMAGED_CODES=Object.freeze(['corrupt','incompatible-schema','incompatible-rules','incompatible-catalog',
  'unverified-receipts','invalid-input','invalid-game']);
const UNAVAILABLE_CODES=new Set(['unavailable','permission','incompatible-storage','storage-blocked','storage-error']);
const plain=v=>v===undefined?null:JSON.parse(JSON.stringify(v));
const randomId=()=>globalThis.crypto?.randomUUID?.()??('id-'+Math.random().toString(36).slice(2)+Date.now().toString(36));

/**
 * createApp({adapter, handlers, settlers, ...}) → Promise<App>
 * handlers[type](tx, cmd) → {value?, commit?:'update'|'start'|'clear', active?, target?} | {ok:false,code}
 * settlers[type](tx, payload) → {value?} — runs only from a staged pending settlement.
 */
export async function createApp({adapter,catalog=appCatalog,identity=null,writerId=randomId(),
  lock=createWriterLock(),channel=null,telemetry=null,clock=()=>Date.now(),newId=randomId,
  handlers={},settlers={},freezeView=false,log=globalThis.console}={}){
  const productIdentity=identity===null;
  identity??=await appIdentity();
  const repo=createRepository({adapter,identity,writerId,priorIdentities:productIdentity?[PRE_C02_ROSTER_IDENTITY,PRE_PUPPY_RETIMING_IDENTITY,PRE_SUPPORT_V3_IDENTITY]:[]});
  let env=null,token=null,game=null,view=null;
  let status='booting',code=null,readOnly=true,fresh=false,saveFault=null;
  const listeners=new Set();
  let chain=Promise.resolve();
  const queue=fn=>{const p=chain.then(fn,fn);chain=p.catch(()=>{});return p;};
  const emit=(why,extra={})=>{for(const f of [...listeners])try{f({why,...extra});}catch(e){log?.warn?.('app listener',e);}};
  const rebuild=()=>{view=null;};
  function adopt(r){
    if(!validGame(catalog,r.envelope.game)){status='damaged';code='invalid-game';readOnly=true;return false;}
    env=r.envelope;token=r.token;game=freezeGame(env.game);readOnly=!!r.readOnly;fresh=false;
    status='ready';code=null;rebuild();return true;
  }
  async function refresh(why='refresh'){
    const r=await repo.read();
    if(r.ok)adopt(r);
    else if(r.code==='missing'){env=null;token=null;game=freezeGame(createGame(catalog));fresh=true;status='ready';readOnly=false;rebuild();}
    else if(DAMAGED_CODES.includes(r.code)){status='damaged';code=r.code;}
    else {status='unavailable';code=r.code;}
    // A damaged/unavailable slot still renders (read-only) from a fresh model.
    if(status!=='ready')game??=freezeGame(createGame(catalog)),rebuild();
    emit(why);
    return r;
  }
  async function becomeWriter(){
    if(!env){readOnly=false;return {ok:true};}
    if(env.writerId===writerId){readOnly=false;return {ok:true};}
    const r=await repo.takeover(token);
    if(r.ok){adopt(r);broadcast('takeover');}
    else if(r.code==='stale-writer'){await refresh();}
    return r;
  }
  function broadcast(type){try{channel?.postMessage({type,writerId,revision:env?.revision??-1,lineage:env?.lineage??null});}catch{/* advisory */}}
  if(channel)channel.onmessage=ev=>{
    const m=ev?.data;if(!m||m.writerId===writerId)return;
    queue(async()=>{await refresh('remote');if(env&&env.writerId!==writerId)readOnly=true;emit('remote');});
  };
  lock.onLost?.(()=>queue(async()=>{readOnly=true;await refresh('lost-writer');}));

  // ---- boot
  await refresh('boot');
  if(status==='ready'&&(await lock.acquire()))await becomeWriter();
  else if(status==='ready'&&env)readOnly=true;
  emit('boot');

  // ---- transactions
  function makeTx(base){
    let g={...base};const events=[];const revision=env?.revision??0;
    const tx={
      get game(){return g;},
      events,now:clock(),newId,revision,created:!!env,
      run(owner,command,{internal=false}={}){
        const r=execute(catalog,g,owner,command,{internal,revision});g=r.game;events.push(...r.events);return r.outcome;
      },
      plan(steps){const r=executePlan(catalog,g,steps,{revision});g=r.game;events.push(...r.events);return r;},
      patchApp(fn){const a=structuredClone(g.app);fn(a);g={...g,app:a};},
      editProgress(fn){const p=structuredClone(g.progress);fn(p);return tx.run('M01',{type:'replace-progress',progress:p},{internal:true});},
      event(owner,event,meta){events.push({owner,event,...(meta??{})});},
    };
    return tx;
  }
  function seal(tx,receiptId){
    const p=projectNotices(catalog,tx.game,receiptId,tx.events,{revision:env?.revision??0});
    return {candidate:freezeGame(p.game),events:[...tx.events,...p.events]};
  }
  async function ensureCreated(){
    if(env)return {ok:true};
    const r=await repo.create(createGame(catalog));
    if(r.ok){adopt(r);return r;}
    if(r.code==='already-exists'){await refresh();return {ok:false,code:'stale-writer'};}
    return r;
  }
  function published(r,candidate,events,receiptId,run){
    env=r.envelope;token=r.token;game=candidate;readOnly=false;saveFault=null;rebuild();
    broadcast('commit');
    if(telemetry)try{
      telemetry.publishCommitted({committed:true,lineage:env.lineage,revision:env.revision,receiptId,at:clock(),
        ...(run?{run}:{}),events:events.filter(x=>x.event?.type).map(x=>({owner:x.owner,event:x.event,
          ...(x.reason?{reason:x.reason}:{}),...(x.meta?{meta:x.meta}:{})}))});
    }catch(e){log?.warn?.('telemetry',e);}  // P02 never fails a committed result
    emit('commit',{events});
  }
  async function failed(r){
    if(r.code==='stale-writer'){readOnly=true;await refresh('stale');}
    else {saveFault=r.code;emit('save-failed',{code:r.code});}
    return {ok:false,code:r.code};
  }
  const guard=()=>status!=='ready'?{ok:false,code:status==='damaged'?'damaged':'unavailable'}
    :readOnly?{ok:false,code:'read-only'}:null;

  async function runCommand(cmd){
    const g0=guard();if(g0)return g0;
    const handler=handlers[cmd?.type];
    if(!handler)return {ok:false,code:'UNKNOWN_COMMAND'};
    const direct=cmd.type==='defense.terminal';
    if(direct && (!env || cmd.lineage!==env.lineage))return {ok:false,code:'lineage-mismatch'};
    if(direct && env.receipts.some(x=>x.runId===cmd.facts?.runId&&x.source===cmd.facts?.kind))
      return {ok:true,duplicate:true,value:null};
    const cmdId=cmd.cmdId??newId();
    if(env){const done=env.commands.find(x=>x.cmdId===cmdId);if(done)return {ok:true,duplicate:true,value:done.outcome?.value??null};}
    const tx=makeTx(game);
    let plan;
    try{plan=handler(tx,cmd)??{};}
    catch(e){if(e instanceof StepError)return {ok:false,code:e.code,owner:e.owner,...(e.why?{why:e.why}:{})};throw e;}
    if(plan.ok===false)return plan;
    const commit=plan.commit??'update';
    if(commit==='none')return {ok:true,value:plan.value??null};
    const {candidate,events}=seal(tx,cmdId);
    const value=plain(plan.value??null);
    const command={cmdId,outcome:{value}};
    const c=await ensureCreated();if(!c.ok)return failed(c);
    let r;
    if(commit==='start')r=await repo.start(token,plan.active,{game:candidate,command});
    else if(commit==='clear')r=await repo.clearActive(token,plan.target,{game:candidate,command});
    else if(direct)r=await repo.settleDirect(token,{runId:cmd.facts.runId,source:cmd.facts.kind,lineage:cmd.lineage,cmdId,game:candidate},{command});
    else r=await repo.update(token,candidate,{command});
    if(r.ok){published(r,candidate,events,cmdId,plan.run);return {ok:true,value,events};}
    if(direct && r.code==='duplicate-settlement'){await refresh('duplicate');return {ok:true,duplicate:true,value:null};}
    if(r.code==='duplicate-command'){await refresh('duplicate');return {ok:true,duplicate:true,value:r.command?.outcome?.value??null};}
    return failed(r);
  }
  /** Commit the staged pending settlement (also the boot/retry path). */
  async function runPending(){
    const g0=guard();if(g0)return g0;
    const a=env?.active;
    if(a?.kind!=='pending-settlement')return {ok:false,code:'no-pending'};
    const settler=settlers[a.payload?.type];
    if(!settler)return {ok:false,code:'UNKNOWN_SETTLEMENT'};
    const tx=makeTx(game);
    let plan;
    try{plan=settler(tx,structuredClone(a.payload))??{};}
    catch(e){if(e instanceof StepError)return {ok:false,code:e.code,owner:e.owner,...(e.why?{why:e.why}:{}),pending:true};throw e;}
    if(plan.ok===false)return {...plan,pending:true};
    const {candidate,events}=seal(tx,a.cmdId);
    const r=await repo.settle(token,{runId:a.runId,source:a.source,cmdId:a.cmdId,game:candidate});
    if(r.ok){published(r,candidate,events,a.cmdId,plan.run);return {ok:true,value:plain(plan.value??null),receipt:r.receipt,events};}
    if(r.code==='duplicate-settlement'){await refresh('duplicate');return {ok:true,already:true,value:null};}
    const f=await failed(r);return {...f,pending:true};
  }
  let pendingCheckpoint=null;
  async function runCheckpoint(){
    const a=pendingCheckpoint;pendingCheckpoint=null;
    if(!a)return {ok:true,coalesced:true};
    const g0=guard();if(g0)return g0;
    if(env?.active?.kind!==a.kind||env.active.runId!==a.runId||env.active.source!==a.source)return {ok:false,code:'active-mismatch'};
    const r=await repo.checkpoint(token,a);
    if(r.ok){env=r.envelope;token=r.token;return {ok:true};}
    return failed(r);
  }

  const app={
    get status(){return status;},
    get code(){return code;},
    get readOnly(){return readOnly;},
    get fresh(){return fresh;},
    /** last storage failure code since the last successful commit (quota, permission, ...) */
    get saveFault(){return saveFault;},
    get durable(){return adapter.durable!==false;},
    get writerId(){return writerId;},
    get revision(){return env?.revision??-1;},
    get lineage(){return env?.lineage??null;},
    get catalog(){return catalog;},
    /** frozen canonical owner state */
    game:()=>game,
    /** committed active slot (battle | scene | pending-settlement) or null */
    active:()=>env?.active?structuredClone(env.active):null,
    receipts:()=>env?structuredClone(env.receipts):[],
    /** command ids in the committed receipt window, oldest first (read-only query) */
    commandIds:()=>env?env.commands.map(x=>x.cmdId):[],
    hasReceipt:(runId,source)=>!!env?.receipts.some(x=>x.runId===runId&&x.source===source),
    /** legacy read projection for the existing UI (detached; writes are discarded) */
    view(){return view??=legacyView(catalog,game,{freeze:freezeView});},
    freshView:()=>legacyView(catalog,game,{freeze:freezeView}),
    subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn);},
    dispatch:cmd=>queue(()=>runCommand(cmd)),
    /** battle/scene admission: start/clear commits are command handlers. */
    checkpoint(active){pendingCheckpoint=structuredClone(active);return queue(runCheckpoint);},
    /** stage terminal facts, then settle once. Retrying reuses the staged cmdId. */
    settle({runId,source,payload,cmdId}){
      return queue(async()=>{
        const g0=guard();if(g0)return g0;
        const a=env?.active;
        if(a?.kind==='pending-settlement'){
          if(a.runId!==runId||a.source!==source)return {ok:false,code:'pending-other'};
          return runPending();
        }
        if(env?.receipts.some(x=>x.runId===runId&&x.source===source))return {ok:true,already:true,value:null};
        if(a?.kind!=='battle'||a.runId!==runId||a.source!==source)return {ok:false,code:'active-mismatch'};
        const s=await repo.stageSettlement(token,{kind:'pending-settlement',runId,source,cmdId:cmdId??newId(),payload:plain(payload)});
        if(!s.ok)return {...(await failed(s)),pending:false};
        env=s.envelope;token=s.token;
        return runPending();
      });
    },
    retryPending:()=>queue(runPending),
    async takeover(){
      return queue(async()=>{
        await lock.steal?.();
        await refresh('takeover');
        if(status!=='ready')return {ok:false,code};
        const r=await becomeWriter();emit('takeover');return r.ok?{ok:true}:r;
      });
    },
    refresh:()=>queue(()=>refresh()),
    exportBackup:()=>queue(()=>env?repo.exportBackup():{ok:false,code:'missing'}),
    exportPreviousBackup:()=>queue(()=>repo.exportPreviousBackup()),
    /** same-lineage restore; a fresh (never written) slot accepts any verified backup */
    restoreBackup(text){
      return queue(async()=>{
        if(status==='ready'&&readOnly&&env)return {ok:false,code:'read-only'};
        const r=await repo.restoreBackup(text,env?token:null);
        if(r.ok){adopt(r);broadcast('commit');emit('restore');}
        return r.ok?{ok:true}:r;
      });
    },
    /** explicit replace (discard this device's lineage); prior save kept as previous backup */
    replaceFromBackup(text,{confirm}={}){
      return queue(async()=>{
        if(readOnly&&env)return {ok:false,code:'read-only'};
        const r=await repo.replaceFromBackup(text,env?token:null,{confirm});
        if(r.ok){adopt(r);broadcast('commit');emit('restore');}
        return r.ok?{ok:true}:r;
      });
    },
    /** explicit start over: new lineage, prior save kept as the previous backup */
    startOver({confirm}={}){
      return queue(async()=>{
        if(!env){game=freezeGame(createGame(catalog));rebuild();emit('restore');return {ok:true};}
        if(readOnly)return {ok:false,code:'read-only'};
        const r=await repo.startOver(token,createGame(catalog),{confirm});
        if(r.ok){adopt(r);broadcast('commit');emit('restore');return {ok:true};}
        return failed(r);
      });
    },
    exportRaw:()=>queue(()=>repo.exportRaw()),
    damagedToken:()=>queue(()=>repo.damagedToken()),
    resetDamaged(t,{confirm}={}){return queue(async()=>{const r=await repo.resetDamaged(t,createGame(catalog),{confirm});if(r.ok){adopt(r);emit('restore');}return r;});},
    recoverDamaged({backup=null,confirm}={}){
      return queue(async()=>{
        if(status!=='damaged')return {ok:false,code:'recovery-conflict'};
        if(confirm!=='discard-unverified-history')return {ok:false,code:'confirmation-required'};
        if(!await lock.acquire())return {ok:false,code:'read-only'};
        let recovered=false;
        try{
          const t=await repo.damagedToken(),validateGameSnapshot=g=>validGame(catalog,g);
          let r;
          if(t.ok)r=backup===null?await repo.resetDamaged(t.token,createGame(catalog),{confirm})
            :await repo.restoreDamaged(t.token,backup,{confirm,validateGame:validateGameSnapshot});
          else if(t.code==='verified-history'&&backup!==null){
            const raw=await repo.exportRaw();
            const repair=await repo.repairToken();
            if(!raw.ok||!repair.ok)return {ok:false,code:'recovery-conflict'};
            r=await repo.restoreBackup(backup,repair.token,{repairRaw:raw.raw,validateGame:validateGameSnapshot});
          }else return t;
          if(r.ok&&adopt(r)){recovered=true;broadcast('commit');emit('restore');return {ok:true};}
          return r.ok?{ok:false,code:'invalid-game'}:r;
        }finally{if(!recovered)lock.release?.();}
      });
    },
    /** explicit new game over an unreadable slot; the unreadable record is quarantined */
    restartDamaged({confirm}={}){
      return queue(async()=>{
        if(status!=='damaged')return {ok:false,code:'recovery-conflict'};
        if(confirm!=='discard-current-progress')return {ok:false,code:'confirmation-required'};
        if(!await lock.acquire())return {ok:false,code:'read-only'};
        let restarted=false;
        try{
          // Another tab may have repaired the slot since this one booted.
          const now=await repo.read();
          if(now.ok&&validGame(catalog,now.envelope.game)){await refresh();return {ok:false,code:'recovery-conflict'};}
          const raw=await repo.exportRaw();
          if(!raw.ok)return raw;
          const r=await repo.restartDamaged({raw:raw.raw},createGame(catalog),{confirm});
          if(r.ok&&adopt(r)){restarted=true;broadcast('commit');emit('restore');return {ok:true};}
          return r.ok?{ok:false,code:'invalid-game'}:r;
        }finally{if(!restarted)lock.release?.();}
      });
    },
    restoreDamaged(t,text,{confirm}={}){return queue(async()=>{const r=await repo.restoreDamaged(t,text,{confirm,validateGame:g=>validGame(catalog,g)});if(r.ok){adopt(r);emit('restore');}return r;});},
    idle:()=>queue(()=>undefined),
  };
  return app;
}
