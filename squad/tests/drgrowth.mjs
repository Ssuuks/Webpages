import test from 'node:test';
import assert from 'node:assert/strict';
import {growthFlow,compareOwned,config} from '../tools/dr3-runner.mjs';
import {defaults,normalize} from '../assets/store.js';
test('DR shared actual growth driver from defaults, first alert no forced victory',()=>{
 const g=growthFlow('direct',101,'mixed',{cycles:1,maxL:5});
 assert.equal(g.levels[0].L,1);assert.equal(g.levels[0].upg.start,0);
 assert.ok(g.save.coins>=0&&g.save.parts>=0);
 assert.equal(g.raids[0]?.k,1);assert.ok(g.raids[0].attempts.length>=1);
 assert.equal(g.raids[0].before.maxL,5);
 assert.equal(g.raids[0].before.guard.n,10);
 assert.ok(g.raids[0].attempts.every(a=>a.settled));
 assert.equal(g.raids[0].result.won,g.raids[0].attempts.at(-1).won);
 assert.deepEqual(normalize(g.save).fort,g.save.fort);
 const pairs=compareOwned(g.raids[0].before,1,1,1,config.combat.newExploration.seedStart);
 assert.equal(pairs.length,2);assert.equal(pairs[0].start,pairs[1].start);assert.equal(pairs[0].seed,pairs[1].seed);
 assert.equal(pairs[0].won,pairs[1].won);assert.equal(pairs[0].t,pairs[1].t);
});
