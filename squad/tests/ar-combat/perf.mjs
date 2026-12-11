// Comparison only; wall-clock variance is not a balance or oracle expectation.
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import * as C from '../../assets/core.js';
if (!process.argv[2]) throw Error('provide a clean baseline-main checkout');
const B=await import(pathToFileURL(resolve(process.argv[2],'squad/assets/core.js')).href);
const cases=[
 M=>M.newGame(M.prepareLevel(12),{start:100,fire:4,hero:{id:'bori',lv:5}}),
 M=>M.newEndless({seed:781,build:2,unl:3,start:620,gun:'shotgun',ammo:'frost'}),
 M=>M.newRaid({k:3,c:1,start:120,armor:4,fixedFront:true}),
];
const count=1400;
const input=[{tx:-1.5},{tx:0},{tx:1.5}];
function bench(M){
 let ms=0;
 for(const make of cases){
  const s=make(M);
  const start=performance.now();
  for(let i=0;i<count;i++)M.step(s,input[Math.floor(i/120)%3]);
  ms+=performance.now()-start;
 }
 return ms*1000/(count*cases.length);
}
bench(B);bench(C);
const base=[],candidate=[];
for(let i=0;i<7;i++){
 if(i%2===0){base.push(bench(B));candidate.push(bench(C));}
 else{candidate.push(bench(C));base.push(bench(B));}
}
const median=xs=>[...xs].sort((a,b)=>a-b)[xs.length>>1];
const b=median(base),c=median(candidate);
console.log(JSON.stringify({unit:'us/tick',base,candidate,median:{base:b,candidate:c},deltaPct:100*(c/b-1),ticksPerSide:count*cases.length*7}));
