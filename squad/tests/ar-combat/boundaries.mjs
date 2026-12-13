import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import * as C from '../archived-pre-e07/core.js';
const root=resolve(process.argv[2]||'.');
const git=(...args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8'}).trim();
assert.equal(git('rev-parse','HEAD'),'c8e037a9b3da520f09ee154a573154ffab7cd5df');
assert.equal(git('status','--porcelain','--untracked-files=no'),'');
const O=await import(pathToFileURL(resolve(root,'squad/assets/core.js')).href);
let ticks=0;
const events={};
const compare=(label,make,n,restoreAt)=>{
 let c=make(C),o=make(O);
 for(let i=0;i<n;i++){
  const input={skill:i===0,dir:label.startsWith('gate')?-1:i%120<60?1:-1};
  C.step(c,input);O.step(o,input);ticks++;
  const tag=label+' tick '+(i+1);
  assert.equal(C.stateHash(c),O.stateHash(o),tag);
  assert.deepEqual(C.snapshot(c),O.snapshot(o),tag);
  assert.deepEqual(c.ev,o.ev,tag);
  for (const e of c.ev)events[e.t]=(events[e.t]||0)+1;
  if (i===restoreAt) { c=C.restore(C.snapshot(c));o=O.restore(O.snapshot(o));assert.ok(c&&o,tag); }
 }
 return c;
};
for(const id of ['mungchi','bori','nabi','fox','penguin','cat','sprite','newt','puppy']){
 const s=compare('kit '+id,M=>{
  const s=M.newEndless({seed:9045,unl:3,build:2,start:1200,fire:5,flame:true,
      hero:{id,lv:5,star:5},pets:[{id:'nabi',lv:10},{id:'moru',lv:10}]});
  s.hero.charge=1;s.squad.pool=80;s.squad.recent=40;
  s.squad.sp=['medic','sniper','rocket','flame'].map((k,i)=>({id:1000+i,k,lv:5,cd:0}));
  return s;
 },240);
 assert.ok(s.stats.heroUses>=1,id);
}
for(const [op,v] of [['add',-10],['add',10],['mul',2],['div',3],['unit',2]]){
 const s=compare('gate '+op+'/'+v,M=>{
  const s=M.newGame(M.prepareLevel(1),{start:30});
  s.rows=[{z:-.01,id:100,cells:[{...M.makeCell(op,v,30,-5,0),k:'medic'},M.makeCell('mul',5,30,0,5)]}];
  return s;
 },1);
 assert.equal(s.rows[0].chosen,0);
}
for(const L of [5,10,15,20,25,30,35,40,45,50,55,60]){
 const s=compare('boss L'+L,M=>{
   const s=M.newGame(M.prepareLevel(L,2),{cycle:2,start:2200,fire:4,hero:{id:'nabi',lv:5}});
   s.squad.z=s.arenaZ-.001;
   s.bossHp=80000;
   return s;
 },550);
 assert.ok(s.boss);
}
const makeLedger=(M,carry,credited=0,offset=0)=> {
 const s=M.newEndless({seed:6542,build:2,unl:3,start:600,fire:5});
 s.foes=[{id:10001,kind:'grunt',x:0,z:s.squad.z+8,hp:0.001,max:0.001,alive:true,awake:true,hitT:-9,cd:0,seed:1,spd:0}];
 Object.assign(s.endless,{fx:{shock:10,cure:10},boltT:0.001,cureAcc:carry,cureSeg:s.endless.seg+offset,cureN:credited});
 return s;
};
const credited=compare('bolt kills; cure crosses carry',M=>makeLedger(M,0.99),12,0);
assert.ok(events.bolt>0 && events.cure>0 && credited.endless.cureN>0);
assert.ok(credited.endless.cureAcc<1);
const capped=compare('cure stays capped',M=>makeLedger(M,0.75,99999),1);
assert.equal(capped.endless.cureN,99999);
assert.equal(capped.endless.cureAcc,0.75);
const reset=compare('cure resets on segment change',M=>makeLedger(M,0.95,99999,-1),1);
assert.equal(reset.endless.cureN,0);
assert.equal(reset.endless.cureSeg,reset.endless.seg);
assert.ok(reset.endless.cureAcc>0 && reset.endless.cureAcc<0.95);
console.log(JSON.stringify({cases:29,ticks,events}));
