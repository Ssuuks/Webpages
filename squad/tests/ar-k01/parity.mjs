// Actual candidate vs independent, clean pinned legacy product. Never update T01 literals.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { runInNewContext } from 'node:vm';
import * as C from '../archived-pre-e07/core.js';
import { clamp, overlap } from '../../assets/kernel/math.js';
import { rand, randomBetween, chance } from '../../assets/kernel/rng.js';
import { hash } from '../../assets/kernel/hash.js';
const expected=JSON.parse(readFileSync(new URL('../ar-t01/baseline.json',import.meta.url)));
assert.ok(process.argv[2],'pass detached legacy worktree');
const root=resolve(process.argv[2]);
const git=(...args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8'}).trim();
assert.equal(git('rev-parse','HEAD'),expected.productSha);
assert.equal(git('status','--porcelain','--untracked-files=no'),'');
for(const [file,sha] of Object.entries(expected.sourceBlobs))assert.equal(git('hash-object','squad/assets/'+file),sha,file);
const legacy=await import(pathToFileURL(resolve(root,'squad/assets/core.js')).href);
assert.equal(C.hash,hash); assert.equal(C.rand,rand); assert.equal(C.DT,legacy.DT);
assert.equal(C.SIM,expected.sim); assert.equal(C.VERSION,expected.version);
const source=readFileSync(resolve(root,'squad/assets/core.js'),'utf8');
const getLine=(prefix)=>{const lines=source.split('\n').filter(x=>x.startsWith(prefix));assert.equal(lines.length,1,prefix);return lines[0];};
const primitive=runInNewContext([getLine('const U ='),getLine('const chance ='),getLine('const clamp ='),getLine('function overlap('),'({U,chance,clamp,overlap})'].join('\n'),{rand:legacy.rand});
for(const seed of [0,1,9,21,0x7fffffff,0xffffffff]){
  const l={rs:seed},c={rs:seed};
  for(let i=0;i<1024;i++){
    assert.equal(rand(c),legacy.rand(l)); assert.equal(c.rs,l.rs);
    assert.equal(randomBetween(c,-2.5,4.25),primitive.U(l,-2.5,4.25)); assert.equal(c.rs,l.rs);
    assert.equal(chance(c,(i%3)/2),primitive.chance(l,(i%3)/2)); assert.equal(c.rs,l.rs);
    assert.equal(hash(seed,i,c.rs,'한글'),legacy.hash(seed,i,l.rs,'한글'));
  }
}
for(const v of [-Infinity,-1,-0,0,0.5,1,2,Infinity,NaN])
  for(const a of [-1,0,2])for(const b of [0,1,3])assert.equal(clamp(v,a,b),primitive.clamp(v,a,b));
for(const a of [-1,0,1])for(const b of [-1,0,1])for(const c of [-1,0,1])for(const d of [-1,0,1])assert.equal(overlap(a,b,c,d),primitive.overlap(a,b,c,d));
const rng={rs:expected.rngSeed};
assert.deepEqual(expected.rng.map(()=>[C.rand(rng),rng.rs]),expected.rng);
assert.deepEqual(expected.gate.map(([n,op,v])=>[n,op,v,C.applyOp(n,op,v)]),expected.gate);
console.log('primitive oracle PASS; legacy cursor and candidate core aliases confirmed');
const campaign=[];
for(let L=1;L<=60;L+=3){
  const lv=C.prepareLevel(L),co=C.expectLoadout(L);
  for(const [bot,pol] of [['reference',s=>C.botInput(s)],['human',C.humanBot(L*7+1,.1,true)]]){
    const s=C.newGame(lv,co);let x=0;
    while((s.phase==='run'||s.phase==='arena')&&s.tick<12000){C.step(s,pol(s));if(s.tick%200===0)x=C.hash(x,C.stateHash(s));}
    const row=[L,bot,s.tick,s.phase,s.squad.n,C.stateHash(s),C.hash(x,C.stateHash(s),s.phase,s.squad.n)];
    assert.deepEqual(row,expected.campaign[campaign.length],'campaign '+L+' '+bot);
    campaign.push(row);
  }
}
assert.equal(C.hash(...campaign.map(x=>x[6])),expected.campaignAggregate);
console.log('campaign 40/40: aggregate '+expected.campaignAggregate);
const opt=expected.tape.raid;
const specs=[['endless',M=>M.newEndless({...expected.tape.endless,start:M.START_N+20})],['raid-fixed',M=>M.newRaid({...opt,fixedFront:true})],['raid-legacy',M=>M.newRaid(opt)],['raid-repair',M=>M.newRaid({...opt,fix:true,fixedFront:true})]];
const input=i=>({tx:expected.tape.input.find(x=>i<x.until).tx});
function same(M,s,N,t,where){
  assert.equal(M.stateHash(s),N.stateHash(t),where+' hash');
  assert.equal(s.rs,t.rs,where+' cursor');
  assert.deepEqual(s.ev,t.ev,where+' events');
  assert.deepEqual(M.snapshot(s),N.snapshot(t),where+' snapshot');
}
const tapes=[];
for(const [id,make] of specs){
  const s=make(C),l=make(legacy),points=[],trace=[];let restored;
  for(let i=0;i<=expected.tape.ticks;i++){
    same(C,s,legacy,l,id+' tick '+i);
    trace.push([C.stateHash(s),s.rs,structuredClone(s.ev),C.snapshot(s)]);
    if(i%expected.tape.checkpointEvery===0)points.push([s.tick,s.phase,s.squad.n,C.stateHash(s),s.rs??null]);
    if(i===expected.tape.restoreAt){restored=C.restore(C.snapshot(s));assert.ok(restored);assert.equal(C.stateHash(restored),C.stateHash(s));}
    if(i===expected.tape.ticks)break;
    C.step(s,input(i));legacy.step(l,input(i));
    if(restored){C.step(restored,input(i));same(C,restored,C,s,id+' restored tick '+(i+1));}
  }
  assert.deepEqual({id,points,restored:true},expected.scenarios.find(x=>x.id===id));
  tapes.push(trace);
  console.log(id+' 361 state/event/cursor comparisons PASS');
}
// Run two distinct sessions interleaved, compare to their own independent traces.
const sessions=specs.slice(0,2).map(([,make])=>make(C));
for(let i=0;i<=expected.tape.ticks;i++){
  for(const [k,s] of sessions.entries()){
    assert.deepEqual([C.stateHash(s),s.rs,s.ev,C.snapshot(s)],tapes[k][i],specs[k][0]+' interleave tick '+i);
    if(i<expected.tape.ticks)C.step(s,input(i));
  }
}
console.log('interleaved 2 x 361 candidate comparisons PASS');
