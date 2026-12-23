// P02: non-authoritative, post-commit diagnostic projection. No combat or wallet writes.
import {entryOf,loadLog,loadPartsLog,summarize,summarizeParts,LOG_MAX,LOG_DETAIL_KEEP,PARTS_LOG_MAX,LOG_KEY,PARTS_LOG_KEY} from '../playlog.js';
import * as I from '../insight.js';
export const TELEMETRY_KEY='squad-telemetry.v1';
const validId=x=>typeof x==='string'&&x.length>0;
const count=x=>Number.isSafeInteger(x)&&x>=0;
const num=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0;
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const numericMap=x=>obj(x)&&Object.values(x).every(num);
const nestedMap=x=>obj(x)&&Object.values(x).every(numericMap);
const clone=x=>JSON.parse(JSON.stringify(x));
const modes=new Set(['campaign','learning','patrol','endless','defense','repair']);
const owners=new Set(['M01','M02','M03','M04','M05']);
const round=x=>Math.round(x*10)/10;
const total=x=>Object.values(x).reduce((a,b)=>a+b,0);
const blank=()=>({v:1,fences:[],runs:[],parts:[],events:[]});
const own=(x,k)=>Object.hasOwn(x,k);
const fields=(x,keys)=>Object.fromEntries(keys.filter(k=>x?.[k]!==undefined).map(k=>[k,x[k]]));
const positiveId=x=>validId(x)&&x.length<=512;
const isOutcome=x=>['won','lost','aborted'].includes(x);

// f is G01/G02/G03 terminal facts; result is the corresponding immutable BR result.
// Optional legacy display snapshot is ONLY for measured loadout/build metadata,
// never for damage, kill attribution or loss. All missing values are omitted.
export function terminalEntry({facts:f,result:r,screen,context={},action}={}){
  if(!f||!positiveId(f.runId)||!modes.has(f.kind)||!isOutcome(f.outcome))return null;
  if(r&&(r.runId!==f.runId||r.outcome!==f.outcome||(r.mode?.kind&&r.mode.kind!==f.kind)))return null;
  if(action!==undefined&&(!['abandon','restart'].includes(action)||f.outcome!=='aborted'))return null;
  const mode=['learning','patrol'].includes(f.kind)?'campaign':f.kind;
  const disposition=f.outcome==='aborted'?(action==='restart'?'restarted':action==='abandon'?'abandoned':'aborted'):f.outcome;
  const out={fmt:4,runId:f.runId,mode,kind:f.kind,outcome:f.outcome,disposition,
    won:f.outcome==='won',quit:f.outcome==='aborted',missing:[],
    ...fields(context,['v','sim','at','sup','wall','bot'])};
  if(count(f.level))out.L=f.level;
  if(count(f.cycle))out.cycle=f.cycle;
  if(validId(f.cause))out.cause=f.cause;
  if(count(f.segment))out.seg=f.segment;
  if(count(f.bosses))out.bosses=f.bosses;
  if(num(f.seconds))out.t=Math.round(f.seconds);
  else if(num(context.seconds))out.t=Math.round(context.seconds);
  // The old formatter still owns the display build format. Do not let it
  // substitute for BR statistics or infer unobserved death/timeline data.
  if(screen)try{
    const old=entryOf(screen,{at:1});
    Object.assign(out,fields(old,['hero','pets','ammo','gun','star','fx','enh','fin','relics','mut','picks']));
    if(Array.isArray(screen.stats?.segs))out.segs=old.segs;
    if(Array.isArray(screen.stats?.luck))out.lanes=old.lanes;
  }catch{/* optional metadata is not authority */}
  if(mode==='endless'){
    const p=f.policy;
    if(Array.isArray(p?.relics))out.relics=p.relics;
    if(Array.isArray(p?.picks))out.picks=p.picks;
    if(count(p?.perfect))out.perfect=p.perfect;
    if(count(p?.close))out.close=p.close;
    if(Array.isArray(p?.mutations))out.mutations=p.mutations;
    if(!out.pets&&Array.isArray(f.deck?.supports))out.pets=f.deck.supports.map(x=>x.id).filter(validId);
  }
  const troops=r?.troops??f.troops,stats=r?.stats??f.stats,contribution=r?.contributions??f.contribution;
  const detail={};
  if(obj(troops)){
    const t={};
    for(const k of ['start','end','peak','lost','gained','healed'])if(count(troops[k]))t[k]=troops[k];
    Object.assign(out,fields(t,['start','end','peak','gained','healed']));
    if(count(t.lost))out.ledgerLossTotal=t.lost;
    if(obj(troops.byCause)&&Object.values(troops.byCause).every(x=>obj(x)&&count(x.lost))){
      detail.lossLedger=troops.byCause;
      // G02 retireTroops marks liberated-village population as 'settled'.
      // That is a ledger reduction, not a casualty (endless-product strips it too).
      out.lost=Object.fromEntries(Object.entries(troops.byCause).filter(([k,v])=>v.lost>0&&!(mode==='endless'&&k==='settled')).map(([k,v])=>[k,v.lost]));
      if(count(t.lost)){
        const settled=mode==='endless'?(troops.byCause.settled?.lost??0):0;
        if(mode==='endless')out.settled=settled;
        if(t.lost>=settled)out.lossTotal=t.lost-settled;
      }
    }
    if(mode!=='endless'&&count(t.lost))out.lossTotal=t.lost;
    detail.troops=t;
  }else out.missing.push('troops');
  if(!own(out,'lost'))out.missing.push('lossLedger');
  if(count(f.kills))out.killTotal=f.kills;
  if(numericMap(r?.kills?.byDef))out.kills=r.kills.byDef;
  else out.missing.push('killsByDef');
  if(nestedMap(stats?.kills))detail.killsByRole=stats.kills;
  // Damage shares are measured target damage, not support effectiveness or kills.
  if(nestedMap(contribution?.byRole)){
    const sums=Object.fromEntries(Object.entries(contribution.byRole).map(([k,v])=>[k,total(v)]));
    const sum=total(sums);
    if(Number.isFinite(sum)){
      out.dmg=Object.fromEntries(Object.entries(sums).filter(([,v])=>v>0).map(([k,v])=>[k,round(100*v/sum)]));
      out.damageTotal=sum;
      detail.contribution=contribution.byRole;
    }
  }
  if(!own(out,'dmg'))out.missing.push('contribution');
  if(obj(stats?.activity)){
    detail.activity=stats.activity;
    if(numericMap(stats.activity.spPk))out.sp=stats.activity.spPk;
  }else out.missing.push('activity');
  const specials=r?.specials??f.specials;
  if(Array.isArray(specials)){
    detail.specials=specials;
    if(specials.every(x=>validId(x?.kind)&&count(x.lv)))out.spEnd=Object.fromEntries(specials.map(x=>[x.kind,x.lv]));
  }
  if(obj(f.questFacts))detail.questFacts=f.questFacts;
  if(Array.isArray(f.facilities))detail.facilities=f.facilities;
  if(Array.isArray(f.ledger))detail.bossLedger=f.ledger; // NOT paid parts
  if(obj(stats))detail.stats=stats;
  // BR terminal 'wipe' is not the legacy last-hit cause; leave death absent.
  // Do not derive arena flag, death time, hit timeline, indirect contribution,
  // or source-attributed losses from legacy defaults or terminal cause.
  if(Object.keys(detail).length)out.detail=detail;
  return clone(out);
}

// Ordered committed owner events. Index is global within the committed batch,
// not per owner or raw wallet change index (zero deltas emit no events).
function eventRow(item,index,batch){
  if(!owners.has(item?.owner)||!validId(item.event?.type))return null;
  const e=item.event;
  return {receiptId:batch.receiptId,lineage:batch.lineage,revision:batch.revision,index,
    owner:item.owner,type:e.type,...(validId(e.runId)?{runId:e.runId}:{})};
}
function partsRow(item,ref,at){
  const e=item.event;
  if(item.owner!=='M04'||e.type!=='CurrencyChanged'||e.id!=='currency:parts')return undefined;
  if(!Number.isSafeInteger(e.delta)||e.delta===0||!count(e.before)||!count(e.after)||
      e.before+e.delta!==e.after||!validId(item.reason))return null;
  const meta=obj(item.meta)?clone(item.meta):{};
  return {...meta,...ref,at,reason:item.reason,delta:e.delta,before:e.before,balance:e.after,meta};
}
function trim(state){
  state.runs=state.runs.slice(-LOG_MAX);
  for(const r of state.runs.slice(0,-LOG_DETAIL_KEEP)){delete r.detail;delete r.x;}
  state.parts=state.parts.slice(-PARTS_LOG_MAX);
  state.events=state.events.slice(-PARTS_LOG_MAX);
  return state;
}
function readState(storage){
  const raw=storage.getItem(TELEMETRY_KEY);
  if(raw===null||raw===undefined)return blank();
  const s=JSON.parse(raw);
  if(s?.v!==1||!['fences','runs','parts','events'].every(k=>Array.isArray(s[k]))||
     !s.fences.every(f=>positiveId(f?.lineage)&&count(f.revision))||
     new Set(s.fences.map(f=>f.lineage)).size!==s.fences.length||
     !s.runs.every(r=>obj(r)&&positiveId(r.runId))||
     !s.parts.every(obj)||!s.events.every(obj))throw new Error('Invalid telemetry state');
  return s;
}
const validBatch=b=>b?.committed===true&&positiveId(b.lineage)&&count(b.revision)&&
  positiveId(b.receiptId)&&num(b.at)&&Array.isArray(b.events);

// A01 must call this only AFTER durable CAS, synchronously under its single-writer
// fence and in increasing revision order. No retry of a paid command creates a
// second run. The revision fence survives retention and clear. Diagnostic failure
// may lose telemetry, but must NEVER roll back or retry an authoritative command.
export function createTelemetry(storage){
  function publishCommitted(batch){
    try{
      if(!validBatch(batch))return {ok:false,code:'UNCONFIRMED_BATCH'};
      const s=readState(storage);
      const prev=s.fences.find(x=>x.lineage===batch.lineage);
      if(prev&&batch.revision<=prev.revision)return {ok:true,duplicate:true,written:0,dropped:0};
      // Defensive retained receipt check, including a replay mislabeled with a
      // newer revision. A01 still owns the original receipt revision beyond retention.
      if(['runs','parts','events'].some(k=>s[k].some(x=>x.lineage===batch.lineage&&x.receiptId===batch.receiptId)))
        return {ok:true,duplicate:true,written:0,dropped:0};
      let dropped=0,written=0;
      if(batch.run)try{
        const row=terminalEntry({...batch.run,context:{...batch.run.context,at:batch.at}});
        if(!row)dropped++;
        else if(!s.runs.some(x=>x.runId===row.runId&&x.lineage===batch.lineage)){
          s.runs.push({...row,lineage:batch.lineage,revision:batch.revision,receiptId:batch.receiptId});
          written++;
        }
      }catch{dropped++;}
      for(let index=0;index<batch.events.length;index++)try{
        const item=batch.events[index],ref=eventRow(item,index,batch);
        if(!ref){dropped++;continue;}
        s.events.push(ref);written++;
        const p=partsRow(item,ref,batch.at);
        if(p===null)dropped++;
        else if(p!==undefined){s.parts.push(p);written++;}
      }catch{dropped++;}
      if(prev)prev.revision=batch.revision;
      else s.fences.push({lineage:batch.lineage,revision:batch.revision});
      trim(s);
      // One diagnostic value: the replay fence and rows cannot be torn apart.
      // Legacy quota policy: remove oldest data first; keep replay fences.
      for(let attempt=0;attempt<4;attempt++){
        try{storage.setItem(TELEMETRY_KEY,JSON.stringify(s));return {ok:true,duplicate:false,written,dropped,pruned:attempt>0};}
        catch{for(const k of ['runs','parts','events'])s[k].splice(0,Math.ceil(s[k].length/3));}
      }
      return {ok:false,code:'STORAGE_FAILED'};
    }catch{return {ok:false,code:'READ_OR_PROJECTION_FAILED'};}
  }
  function query(){
    try{
      const s=readState(storage);
      // Existing history remains locally readable; no migration or writer changes.
      const runs=[...loadLog(storage).filter(obj),...s.runs].slice(-LOG_MAX);
      for(const r of runs.slice(0,-LOG_DETAIL_KEEP)){delete r.detail;delete r.x;}
      const parts=[...loadPartsLog(storage).filter(obj),...s.parts].slice(-PARTS_LOG_MAX);
      return {ok:true,runs,parts,events:s.events};
    }catch{return {ok:false,code:'READ_FAILED',runs:[],parts:[],events:[]};}
  }
  function clear({runs=true,parts=true}={}){
    try{
      const s=readState(storage);
      if(runs){s.runs=[];storage.removeItem(LOG_KEY);}
      if(parts){s.parts=[];storage.removeItem(PARTS_LOG_KEY);}
      if(runs&&parts)s.events=[];
      // Preserve the post-commit replay fence: clearing diagnostics is not
      // permission to recreate old rows from already-paid receipts.
      storage.setItem(TELEMETRY_KEY,JSON.stringify(s));
      return {ok:true};
    }catch{return {ok:false,code:'CLEAR_FAILED'};}
  }
  return Object.freeze({publishCommitted,query,clear});
}

/** 플레이 기록을 판 · 결과 · 피해 · 손실별로 요약한다. */
export function summarizeTelemetry(runs,parts=[],ver=''){
  const all=runs.filter(obj),selected=all.filter(x=>!ver||x.v===ver);
  // Reuse the existing build/boss/legacy aggregates. Unknown boss counts
  // are excluded rather than counted as zero; raids are not campaigns.
  const eligible=all.filter(x=>['endless','campaign'].includes(x.mode)&&
    (x.mode!=='endless'||count(x.bosses)));
  const s=summarize(eligible,ver);
  const endless=selected.filter(x=>x.mode==='endless');
  const byMeasured=(key,percentage)=>{
    const measured=endless.filter(x=>numericMap(x[key]));
    const values=new Map();
    for(const x of measured){
      const denom=percentage?total(x[key]):100;
      for(const [k,v] of Object.entries(x[key]))values.set(k,(values.get(k)||0)+(denom?100*v/denom:0));
    }
    return {n:measured.length,rows:[...values].map(([k,v])=>({k,pct:round(v/measured.length)})).sort((a,b)=>b.pct-a.pct)};
  };
  const dmg=byMeasured('dmg',false),lost=byMeasured('lost',true);
  const outcomes=Object.create(null),versions=Object.create(null),terminalCauses=new Map();
  for(const x of all){const k=x.v||'?';versions[k]=(versions[k]||0)+1;}
  for(const x of selected){
    const k=x.disposition??(x.quit?'aborted':x.won===true?'won':x.won===false?'lost':'unknown');
    outcomes[k]=(outcomes[k]||0)+1;
    if(k==='lost'&&validId(x.cause))terminalCauses.set(x.cause,(terminalCauses.get(x.cause)||0)+1);
  }
  return {...s,runs:selected.length,endless:endless.length,campaign:selected.filter(x=>x.mode==='campaign').length,
    defense:selected.filter(x=>x.mode==='defense').length,repair:selected.filter(x=>x.mode==='repair').length,
    quit:endless.filter(x=>x.quit).length,outcomes:{...outcomes},versions:{...versions},terminalCauses:[...terminalCauses].map(([k,n])=>({k,n})),dmg:dmg.rows,lost:lost.rows,
    coverage:{bosses:endless.filter(x=>count(x.bosses)).length,damage:dmg.n,loss:lost.n},
    parts:summarizeParts(parts)};
}

// Existing advice policies are reused, but distinguish rule lookup, observed
// facts and counterfactual estimates. Never call RNG, step or command.
export function sortieAdvice({level,data,upgrades=[],screen,row,gate,arenaN,own,core,store,allowLegacyEstimate=false}={}){
  const out={};
  if(data&&Array.isArray(upgrades)){
    out.upgrades=upgrades.map(u=>({id:u.id,...I.upgState(data,u,core,store)}));
    if(level?.L!==undefined)out.gearGap=I.gearGap(data,level.L,upgrades,core);
  }
  if(level){
    out.tag=I.tagOf(level.L,core);
    // Reuse the support policy; if the explicit port cannot establish a rule,
    // the legacy fallback is only advisory. Never label it an awarded benefit.
    out.support={kind:'estimate',n:I.supportSize(level,own,core)};
  }
  if(screen){
    try{const eta=I.bossEtaOf(screen,core);if(num(eta))out.bossEta={kind:'estimate',seconds:eta};}catch{/* insufficient screen facts */}
    const b=screen.boss;
    if(num(b?.hp)&&num(b?.max)&&b.max>0){
      const nm=I.nearMiss(screen,allowLegacyEstimate?arenaN:undefined,core);
      if(nm)out.nearMiss={kind:'observed',left:nm.left,pct:nm.pct,
        ...(allowLegacyEstimate&&num(nm.more)?{extraTroops:{kind:'legacy-estimate',n:nm.more}}:{})};
    }
    if(count(screen.stats?.gates))out.restartCounts=I.restartCounts(screen);
  }
  if(row&&gate&&num(gate.before)&&num(gate.after)&&Array.isArray(row.cells)&&
    (Array.isArray(gate.alt)&&row.cells.every((_,i)=>num(gate.alt[i]))||allowLegacyEstimate)){
    const alts=I.gateAlts(row,gate,core);
    if(alts)out.gate={kind:Array.isArray(gate.alt)&&row.cells.every((_,i)=>num(gate.alt[i]))?'observed-alternatives':'legacy-estimate',...alts};
  }
  return out;
}
