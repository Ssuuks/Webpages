// Manual paired benchmark; count advancing ticks, not post-result no-ops.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import * as C from '../archived-pre-e07/core.js';
assert.ok(process.argv[2],'provide a clean baseline-main checkout');
const root=resolve(process.argv[2]);
const git=(...args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8'}).trim();
assert.equal(git('status','--porcelain','--untracked-files=no'),'');
const baseline=git('rev-parse','HEAD');
const B=await import(pathToFileURL(resolve(root,'squad/assets/core.js')).href);
const cases={
 campaign:M=>M.newGame(M.prepareLevel(12),{start:100,fire:4,hero:{id:'bori',lv:5}}),
 endless:M=>M.newEndless({seed:781,build:2,unl:3,start:620,gun:'shotgun',ammo:'frost'}),
 defense:M=>M.newRaid({k:3,c:1,start:120,armor:4,fixedFront:true}),
};
const count=600, replays=8, trials=9;
const inputs=Array.from({length:count},(_,i)=>({tx:[-1.5,0,1.5][Math.floor(i/120)%3],skill:i===179}));
function bench(M,make){
 const states=Array.from({length:replays},()=>make(M));
 const start=performance.now(), cpu=process.cpuUsage();
 let ticks=0;
 for(const s of states){
  for(const input of inputs){
   if(s.phase==='won'||s.phase==='lost')break;
   const prev=s.t;
   M.step(s,input);
   if(s.t===prev)break;
   ticks++;
  }
 }
 const used=process.cpuUsage(cpu), wall=performance.now()-start;
 assert.ok(ticks>0);
 return {ticks,cpu:(used.user+used.system)/ticks,wall:wall*1000/ticks};
}
const median=xs=>[...xs].sort((a,b)=>a-b)[xs.length>>1];
const results={};
for(const [name,make] of Object.entries(cases)){
 for(let i=0;i<4;i++){bench(B,make);bench(C,make);}
 const paired=[];
 for(let i=0;i<trials;i++){
  let old,next;
  if(i%2===0){old=bench(B,make);next=bench(C,make);}
  else{next=bench(C,make);old=bench(B,make);}
  assert.equal(next.ticks,old.ticks,name);
  paired.push([old,next]);
 }
 results[name]={
  ticksPerSide:paired.reduce((n,[a])=>n+a.ticks,0),
  medianCpu:[0,1].map(i=>median(paired.map(p=>p[i].cpu))),
  medianWall:[0,1].map(i=>median(paired.map(p=>p[i].wall))),
  pairedCpuPct:paired.map(([a,b])=>100*(b.cpu/a.cpu-1)),
 };
}
console.log(JSON.stringify({baseline,node:process.version,unit:'microseconds per active tick',results}));
