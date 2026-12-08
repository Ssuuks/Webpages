import test from 'node:test';
import assert from 'node:assert/strict';
import {growthFlow,compareOwned,growthPilot,referenceInvestmentPilot,config} from '../tools/dr3-runner.mjs';
import {defaults,normalize} from '../assets/store.js';
test('DR shared actual growth driver from defaults, first alert no forced victory',()=>{
 const g=growthFlow('direct',101,'mixed',{cycles:1,maxL:5});
 assert.equal(g.levels[0].L,1);assert.equal(g.levels[0].upg.start,0);
 assert.ok(g.save.coins>=0&&g.save.parts>=0);
 assert.equal(g.raids[0]?.k,1);assert.ok(g.raids[0].attempts.length>=1);
 assert.equal(g.raids[0].before.maxL,5);
 assert.equal(g.raids[0].before.guard.n,10);
 assert.equal(g.raids[0].attempts.length,1);
 assert.ok(g.raids[0].attempts.every(a=>a.settled));
 assert.equal(g.raids[0].result.won,g.raids[0].attempts.at(-1).won);
 assert.deepEqual(normalize(g.save).fort,g.save.fort);
 const pairs=compareOwned(g.raids[0].before,1,1,1,config.combat.newExploration.seedStart);
 assert.equal(pairs.length,2);assert.equal(pairs[0].start,pairs[1].start);assert.equal(pairs[0].seed,pairs[1].seed);
 assert.equal(pairs[0].won,pairs[1].won);assert.equal(pairs[0].t,pairs[1].t);
});

// One pre-registered pilot seed, full first cycle. This is evidence generation,
// not a win-rate assertion and not the 400-seed holdout. Keep real stalls visible.
test('DR normal-growth first-cycle pilot and actual-owned paired checkpoints', {timeout:180000},()=>{
 const p=growthPilot('direct',config.economy.newPilotSeeds.from,'mixed',{pairedN:config.combat.newExploration.n});
 console.log('DR3_GROWTH_PILOT '+JSON.stringify(p));
 assert.ok(p.reached&&p.end.coins>=0&&p.end.parts>=0);
 assert.ok(p.stuck||p.end.maxL>=61);
 for(const a of p.alerts)assert.equal(new Set(a.attemptLevels).size,a.attemptLevels.length);
 for(const c of p.checkpoints){
  assert.equal(c.control.n,config.combat.newExploration.n);
  assert.equal(c.facilities.n,c.control.n);assert.equal(c.idleFacilities.n,c.control.n);
 }
});

test('DR retry pilot never immediately retries injured guard', {timeout:180000},()=>{
 const p=growthPilot('direct',config.economy.newPilotSeeds.from+1,'mixed',{maxL:10,pairedN:config.combat.newExploration.n});
 console.log('DR3_EARLY_PILOT '+JSON.stringify(p));
 for(const a of p.alerts)for(let i=1;i<a.attemptLevels.length;i++)assert.ok(a.attemptLevels[i]>a.attemptLevels[i-1]);
});

test('DR pre-registered representative legal Lv1 investment exploration', {timeout:180000},()=>{
 const result=referenceInvestmentPilot();console.log('DR3_REFERENCE_INVESTMENT '+JSON.stringify(result));
 assert.equal(result.length,config.combat.judgment.referenceInvestedExploration.cells.length);
 for(const r of result){assert.equal(r.off.n,24);assert.equal(r.on.n,24);}
});
