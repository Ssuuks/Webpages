// Requires the real detached T01 product oracle. Do not regenerate expectations.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import * as C from '../archived-pre-e07/core.js';
import {moveLateral} from '../../archive/assets/battle/motion.js';
const b=JSON.parse(readFileSync(new URL('../ar-t01/baseline.json',import.meta.url)));
assert.ok(process.argv[2],'provide detached oracle worktree');
const root=resolve(process.argv[2]),git=(...a)=>execFileSync('git',['-C',root,...a],{encoding:'utf8'}).trim();
assert.equal(git('rev-parse','HEAD'),b.productSha);assert.equal(git('status','--porcelain','--untracked-files=no'),'');
for(const [file,sha] of Object.entries(b.sourceBlobs))assert.equal(git('hash-object','squad/assets/'+file),sha,file);
const O=await import(pathToFileURL(resolve(root,'squad/assets/core.js')).href);
assert.equal(C.SIM,b.sim);assert.equal(C.VERSION,b.version);
const specs=[['campaign',M=>M.newGame(M.prepareLevel(1),M.expectLoadout(1))],['endless',M=>M.newEndless({...b.tape.endless,start:M.START_N+20})],['raid-fixed',M=>M.newRaid({...b.tape.raid,fixedFront:true})],['raid-legacy',M=>M.newRaid(b.tape.raid)],['raid-repair',M=>M.newRaid({...b.tape.raid,fix:true,fixedFront:true})]];
const input=i=>({tx:b.tape.input.find(x=>i<x.until).tx});
function same(c,o,where,trace=[]){try{assert.equal(C.stateHash(c),O.stateHash(o));assert.equal(c.rs,o.rs);assert.deepEqual(c.ev,o.ev);assert.deepEqual(C.snapshot(c),O.snapshot(o));}catch(e){console.error(where,JSON.stringify(trace.slice(-30)));throw e;}}
for(const [id,make] of specs){
 const c=make(C),o=make(O);let restored,trace=[];
 for(let i=0;i<=b.tape.ticks;i++){
  same(c,o,id+' first divergent tick '+i,trace);
  if(restored)same(restored,o,id+' restore tick '+i,trace);
  if(i===b.tape.restoreAt){restored=C.restore(C.snapshot(c));assert.ok(restored);}
  if(i===b.tape.ticks)break;
  trace=[];C.step(c,input(i),(name,tick,detail)=>trace.push([name,tick,detail]));O.step(o,input(i));if(restored)C.step(restored,input(i));
 }
 console.log(id+' full-step PASS');
}
let reached=0;const shell=C.createLegacyBattleShell({lateral(q,...args){reached++;const prev=moveLateral(q,...args);q.x+=.01;return prev;}});
const c=specs[0][1](C),o=specs[0][1](O);shell(c,input(0));O.step(o,input(0));assert.equal(reached,1);assert.notEqual(c.squad.x,o.squad.x);console.log('actual boundary substitution mutant diverged');
const make=(M,n,cyc)=>{const s=M.newGame(M.prepareLevel(1),{...M.expectLoadout(1),start:n});s.cyc=cyc;return s;};
const isolated=[make(C,100,1),make(C,5000,2)],inter=[make(C,100,1),make(C,5000,2)],oracle=[make(O,100,1),make(O,5000,2)];
const tapes=isolated.map(s=>{const tape=[];for(let i=0;i<360;i++){C.step(s,input(i));tape.push([C.snapshot(s),structuredClone(s.ev),C.stateHash(s),s.rs]);}return tape;});
for(let i=0;i<360;i++)for(let j=0;j<2;j++){C.step(inter[j],input(i));O.step(oracle[j],input(i));assert.deepEqual([C.snapshot(inter[j]),inter[j].ev,C.stateHash(inter[j]),inter[j].rs],tapes[j][i],'interleave '+j+' '+i);same(inter[j],oracle[j],'same-mode oracle '+j+' '+i);}
console.log('same-mode interleave PASS');
