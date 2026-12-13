import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import * as C from '../archived-pre-e07/core.js';
const sha='c8e037a9b3da520f09ee154a573154ffab7cd5df';
assert.ok(process.argv[2], 'provide clean detached T01 oracle worktree');
const dir=resolve(process.argv[2]), git=(...args)=>execFileSync('git',['-C',dir,...args],{encoding:'utf8'}).trim();
assert.equal(git('rev-parse','HEAD'),sha);
assert.equal(git('status','--porcelain','--untracked-files=no'),'');
const O=await import(pathToFileURL(resolve(dir,'squad/assets/core.js')).href);
const specs=[
 ...(process.env.AR_FAST?[1,5]:[1,5,12,33,60]).flatMap(L=>[1,2,3].map(cyc=>[`campaign ${L}/${cyc}`,m=>m.newGame(m.prepareLevel(L,cyc),{...m.expectLoadout(L,cyc),cycle:cyc,hero:{id:['mungchi','bori','nabi'][cyc-1],lv:5}}),4000])),
 ...['rifle','shotgun','marksman'].flatMap((gun,i)=>['frost','acid','burst'].map((ammo,j)=>[`endless ${gun}/${ammo}`,m=>{
   const s=m.newEndless({seed:781*(i+1)+j,start:620,build:2,unl:4,flame:true,hero:{id:['fox','moru','bori'][i],lv:5}});
   if(!s.endless.bld)throw new Error('fixture is not exercising build mode');
   Object.assign(s.endless.bld,{gt:gun,gl:{[gun]:10}});
   s.endless.fx[ammo]=10;
   return s;
 },5100])),
 ...[true,false].flatMap(fixedFront=>[false,true].map(fix=>[`raid ${fixedFront}/${fix}`,m=>m.newRaid({k:3,c:2,start:100,armor:5,fixedFront,fix}),5000])),
];
const counts=new Map();
let ticks=0,restores=0;
for(const [label,make,limit] of specs){
 let candidate=make(C),o=make(O);
 for(let i=0;i<(process.env.AR_FAST?Math.min(limit,650):limit);i++){
  const input=O.botInput(o);
  if(i%90===0)input.skill=true;
  C.step(candidate,input,(name)=>counts.set(name,(counts.get(name)||0)+1));
  O.step(o,input);
  try {
   assert.equal(C.stateHash(candidate),O.stateHash(o));assert.equal(candidate.rs,o.rs);
   assert.deepEqual(candidate.ev,o.ev);
   // Include every enumerable field at fixed intervals, on events and on mode/phase boundaries.
   if(i%30===0||o.ev.length||o.phase==='lost'||o.phase==='won'||o.endless?.offer)assert.deepEqual(C.snapshot(candidate),O.snapshot(o));
  }catch(e){console.error(label,'first divergent tick',i+1);throw e;}
  ticks++;
  if(i===178){candidate=C.restore(C.snapshot(candidate));o=O.restore(O.snapshot(o));assert.ok(candidate&&o);restores++;}
  if(o.phase==='lost'||o.phase==='won'||o.endless?.offer){console.log(label,'matched',i+1,'ticks',o.phase,o.endless?.offer?'offer':'');break;}
 }
}
assert.ok(counts.get('07.fire')>0 && counts.get('05.foes')>0 && counts.get('04.rows')>0 && counts.get('06.hero')>0);
console.log(JSON.stringify({cases:specs.length,ticks,restores,counts:Object.fromEntries(counts)}));
const c=specs[0][1](C),o=specs[0][1](O);
c.squad.fireAcc=o.squad.fireAcc=.1;
const mutant=C.createLegacyBattleShell({fire(){}});
mutant(c,{dir:0});O.step(o,{dir:0});
assert.notDeepEqual(c.ev,o.ev);
console.log('fire substitution: no-op mutant detected');
