// Run with Node 22 against an unmodified detached legacy worktree.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const expected = JSON.parse(readFileSync(new URL('./baseline.json', import.meta.url), 'utf8'));
const root = resolve(process.argv[2] || '.');
const git = (...args) => execFileSync('git', ['-C', root, ...args], {encoding:'utf8'}).trim();
assert.equal(git('rev-parse','HEAD'), expected.productSha, 'legacy SHA');
assert.equal(git('status','--porcelain','--untracked-files=no'), '', 'legacy must be clean');
for (const [name, sha] of Object.entries(expected.sourceBlobs)) {
  assert.equal(git('hash-object','squad/assets/'+name), sha, name);
}
const C = await import(pathToFileURL(resolve(root,'squad/assets/core.js')).href);
assert.equal(C.SIM, expected.sim); assert.equal(C.VERSION, expected.version);
const campaign = [];
for (let L=1; L<=60; L+=3) {
  const lv=C.prepareLevel(L), co=C.expectLoadout(L);
  for (const [bot,pol] of [['reference',s=>C.botInput(s)],['human',C.humanBot(L*7+1,.1,true)]]) {
    const s=C.newGame(lv,co); assert.equal(s.endless,undefined); assert.equal(s.pet,undefined);
    let x=0;
    while ((s.phase==='run'||s.phase==='arena') && s.tick<12000) {
      C.step(s,pol(s)); if(s.tick%200===0)x=C.hash(x,C.stateHash(s));
    }
    campaign.push([L,bot,s.tick,s.phase,s.squad.n,C.stateHash(s),C.hash(x,C.stateHash(s),s.phase,s.squad.n)]);
  }
}
const campaignAggregate=C.hash(...campaign.map(x=>x[6]));
const gate=expected.gate.map(([n,op,v])=>[n,op,v,C.applyOp(n,op,v)]);
const q={rs:expected.rngSeed};
const rng=expected.rng.map(()=>[C.rand(q),q.rs]);
const opt=expected.tape.raid;
const specs=[['endless',()=>C.newEndless({...expected.tape.endless,start:C.START_N+20})],['raid-fixed',()=>C.newRaid({...opt,fixedFront:true})],['raid-legacy',()=>C.newRaid(opt)],['raid-repair',()=>C.newRaid({...opt,fix:true,fixedFront:true})]];
const scenarios=[];
for(const [id,make] of specs){
  const s=make(), points=[]; let restored;
  for(let i=0;i<=expected.tape.ticks;i++){
    if(i%expected.tape.checkpointEvery===0)points.push([s.tick,s.phase,s.squad.n,C.stateHash(s),s.rs??null]);
    if(i===expected.tape.restoreAt){restored=C.restore(C.snapshot(s));assert.ok(restored,id);assert.equal(C.stateHash(restored),C.stateHash(s),id);}
    if(i===expected.tape.ticks)break;
    const inp={tx:expected.tape.input.find(x=>i<x.until).tx};
    C.step(s,inp);
    if(restored){C.step(restored,inp);assert.equal(C.stateHash(restored),C.stateHash(s),id+' tick '+i);}
  }
  scenarios.push({id,points,restored:true});
}
const actual={campaignAggregate,campaign,gate,rng,scenarios};
// Emit actual before comparing; never update expected on divergence.
console.log(JSON.stringify(actual,null,2));
for(const k of Object.keys(actual))assert.deepEqual(actual[k],expected[k],k);
console.error('AR-T01 exact legacy oracle comparison PASS');
