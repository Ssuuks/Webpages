/* 10-E2 G10: fixed independent confirmation only, not candidate tuning.
   N=128 (4 shards of 32); 8 separately fixed positive controls, one A/A check.
   The 128 exploration pairs i128..255 and earlier CLI seeds are NOT rerun.
   Usage: node squad/archive/tools/dawn-confirm.mjs --shard 0
          node squad/archive/tools/dawn-confirm.mjs --summarize /tmp/dawn-0.jsonl ... /tmp/dawn-3.jsonl
   All output JSONL is raw evidence. No production rules or values changed. */
import fs from 'node:fs';
import * as C from '../../tests/archived-pre-e07/core.js';
import * as R from '../../assets/roster.js';
import { runEndless, makePicker } from '../../tools/endless.mjs';
import { makeBot } from '../../tests/bots.mjs';

const N = 128, SHARDS = 4, PER = N / SHARDS, CONTROL_N = 8;
const DELTA = .6, T90 = 1.656940567, T95 = 1.978819535; // df 127, fixed N
// Fixed disjoint high-range integer manifest, not a prefix of earlier 77+13*i series.
// Three independently mixed streams. The manifest is fixed before any holdout result.
function mix(x) {
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
  return (x ^ (x >>> 16)) >>> 0;
}
const seedAt = (i, salt) => 100000000 + mix(i + salt) % 900000000;
function spec(i) {
  return { i, seed: seedAt(i, 0x315719), move: seedAt(i, 0x17b95d), picker: seedAt(i, 0x841ed3) };
}
const manifest = Array.from({ length: N + CONTROL_N }, (_, i) => spec(i));
for (const k of ['seed','move','picker']) if (new Set(manifest.map(x => x[k])).size !== manifest.length) throw Error('seed collision '+k);

function one(m, dawn, weak = false) {
  const o = { seed: m.seed, start: C.START_N + 40, fire: weak ? 0 : 20,
    hero: { id:'mungchi',lv:5 }, pets: ['fox','penguin','cat'].map(id=>({id,lv:2})),
    build:2,unl:3,ammoOpen:R.AMMO_IDS.slice(),relicsOpen:R.RELIC_IDS.slice(),relics:[] };
  if (dawn) o.dawn=1;
  const picker=makePicker('think',m.picker), offers=[];
  const run=runEndless(o,makeBot('sloppy0.1',m.move,{skill:true}),30,undefined,(s,of,pol)=>{
    const idx=picker(s,of,pol);
    offers.push({seg:s.endless.seg,offer:structuredClone(of),idx,selected:structuredClone(of[idx]),relics:[...(s.endless.relics||[])]});
    return idx;
  });
  const s=run.s, cap=run.bosses>=30||s.tick>=108000;
  if ((s.endless.dawn??0)!==(dawn?1:0)) throw Error('dawn option mismatch');
  if (!Number.isFinite(run.bosses)||!Number.isFinite(s.tick)||!Number.isFinite(run.coins)) throw Error('nonfinite result');
  return {bosses:run.bosses,coins:run.coins,t:run.t,tick:s.tick,phase:s.phase,cause:run.cause,cap,
    dawn:s.endless.dawn??0,fire:o.fire,offers,picks:run.picks||[],relics:s.endless.relics||[]};
}
function compare(m,kind) {
  const a=one(m,false),b=one(m,kind==='holdout',kind==='control');
  return {kind,...m,a,b,diff:b.bosses-a.bosses};
}
function summarize(files) {
  const rows=files.flatMap(p=>fs.readFileSync(p,'utf8').trim().split(/\r?\n/).filter(Boolean).map(JSON.parse));
  const hold=rows.filter(r=>r.kind==='holdout'), ctrl=rows.filter(r=>r.kind==='control'), aa=rows.filter(r=>r.kind==='aa');
  function valid(rows,n,offset) {
    const by=new Map(rows.map(r=>[r.i,r]));
    return rows.length===n&&by.size===n&&Array.from({length:n},(_,k)=>{
      const m=manifest[offset+k],r=by.get(m.i);
      return r&&['seed','move','picker'].every(k=>r[k]===m[k])&&r.diff===r.b.bosses-r.a.bosses&&
        Number.isFinite(r.diff)&&[r.a,r.b].every(v=>v.cap===false&&v.phase==='lost'&&Number.isFinite(v.coins));
    }).every(Boolean);
  }
  const complete=valid(hold,N,0)&&valid(ctrl,CONTROL_N,N)&&aa.length===1&&aa[0].i===0&&JSON.stringify(aa[0].a)===JSON.stringify(aa[0].b);
  const option=hold.every(r=>r.a.dawn===0&&r.b.dawn===1&&r.a.fire===20&&r.b.fire===20);
  const sensitivity=ctrl.every(r=>r.a.dawn===0&&r.b.dawn===0&&r.a.fire===20&&r.b.fire===0)&&ctrl.some(r=>r.diff<0)&&ctrl.reduce((a,r)=>a+r.diff,0)<0;
  const diff=hold.map(r=>r.diff), mean=diff.reduce((a,x)=>a+x,0)/N;
  const sd=Math.sqrt(diff.reduce((a,x)=>a+(x-mean)**2,0)/(N-1)),se=sd/Math.sqrt(N);
  const ci90=[mean-T90*se,mean+T90*se],ci95=[mean-T95*se,mean+T95*se];
  const changedOffers=hold.filter(r=>JSON.stringify(r.a.offers)!==JSON.stringify(r.b.offers)).length;
  const changedPicks=hold.filter(r=>JSON.stringify(r.a.picks)!==JSON.stringify(r.b.picks)).length;
  const changedRelics=hold.filter(r=>JSON.stringify(r.a.relics)!==JSON.stringify(r.b.relics)).length;
  const meanOf=(k)=>hold.reduce((sum,r)=>sum+r[k].bosses,0)/N;
  const meanA=meanOf('a'),meanB=meanOf('b');
  const sdA=Math.sqrt(hold.reduce((s,r)=>s+(r.a.bosses-meanA)**2,0)/(N-1));
  const sdB=Math.sqrt(hold.reduce((s,r)=>s+(r.b.bosses-meanB)**2,0)/(N-1));
  const corr=sdA&&sdB?hold.reduce((s,r)=>s+(r.a.bosses-meanA)*(r.b.bosses-meanB),0)/((N-1)*sdA*sdB):null;
  // Degenerate 0±0 never automatically passes; keep HOLD even with valid controls.
  const status=!complete||!option||!sensitivity?'INVALID':!sd?'HOLD':ci90[0]>-DELTA&&ci90[1]<DELTA?'PASS':ci95[0]>DELTA||ci95[1]<-DELTA?'FAIL':'HOLD';
  console.log(JSON.stringify({kind:'summary',n:hold.length,controlN:ctrl.length,complete,option,sensitivity,meanA,meanB,sdA,sdB,corr,mean,sd,se,ci90,ci95,changedOffers,changedPicks,changedRelics,identicalBosses:diff.filter(x=>x===0).length,status}));
  if(status==='INVALID') process.exitCode=1;
}
const [mode,...args]=process.argv.slice(2);
if(mode==='--summarize') summarize(args);
else if(mode==='--shard'){
  const shard=Number(args[0]);
  if(!Number.isInteger(shard)||shard<0||shard>=SHARDS)throw Error('shard 0..3');
  for(let i=shard*PER;i<(shard+1)*PER;i++)console.log(JSON.stringify(compare(manifest[i],'holdout')));
  if(shard===0){
    const m=manifest[0],a=one(m,false),b=one(m,false);console.log(JSON.stringify({kind:'aa',...m,a,b,diff:b.bosses-a.bosses}));
    for(let i=N;i<N+CONTROL_N;i++)console.log(JSON.stringify(compare(manifest[i],'control')));
  }
}else throw Error('use --shard or --summarize');
