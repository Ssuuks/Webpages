import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bodyDps, specialDps, heroDps, heroGrowthRole, growthStep, growthMultiplier,
  createGrowth, distanceMm, nextGrowthSegment } from '../../assets/battle/growth.js';
import { BATTLE_STATE_VERSION, createBattle, restoreBattle } from '../../assets/battle/runtime.js';
import { createProductBattleContent } from '../../assets/battle/product.js';
import { battle, restore, run, kinds } from '../ar-cd-e05bc/helpers.mjs';
import { stageOf } from '../ar-cd-e05bc/content.mjs';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);
const roles = ['bhero:mungchi','bhero:nabi','bhero:bori'];

test('CG-01 §13.1 values include no output at wipe; all three heroes are alternatives, not simultaneous attackers', () => {
  for (const [n,kills,mm,expected] of [
    [1000,0,0,[1000,500,200,180,160]], [500,400,40000,[500,500,100,162,168]],
    [100,400,40000,[100,500,20,118.8,148.8]], [0,400,40000,[0,0,0,0,0]],
  ]) {
    const opts = {n,peak:1000,kills,mm};
    [bodyDps(n),specialDps({...opts,level:3,id:'bspecial:sniper'}),
      ...roles.map(captain => heroDps({...opts,captain}))].forEach((v,i) => near(v,expected[i]));
  }
  for (const n of [1,10,50,100,500,999,1000,10000,100000]) assert.equal(bodyDps(n),n);
  for (let level=1;level<=10;level++) {
    near(specialDps({n:1,peak:1000,level,id:'bspecial:sniper'}),200+100*level);
  }
  assert.equal(specialDps({n:1000,peak:1000,level:0,id:'bspecial:sniper'}),0);
  assert.equal(specialDps({n:1000,peak:1000,level:10,id:'bspecial:medic'}),0);
  assert.equal(specialDps({n:1,peak:1000,level:1,id:'bspecial:rocket'}),135);
  assert.equal(specialDps({n:1,peak:1000,level:1,id:'bspecial:flame'}),75);
  assert.equal(heroDps({n:1000,peak:1000,captain:null}),0);
});

test('CG-01 cards add before role growth; a captain without a role is not promoted', () => {
  near(bodyDps(100,0.10+0.10),120);
  near(heroDps({n:500,peak:1000,captain:'bhero:nabi',kills:400,cards:2}),402);
  near(heroDps({n:500,peak:1000,captain:'bhero:mungchi',kills:400,cards:2}),200);
  assert.equal(heroGrowthRole('bhero:unknown'),null);
  near(heroDps({n:500,peak:1000,captain:'bhero:unknown',kills:400,cards:2}),100);
  // 2026-12-22 user decision: 으뜸 grows with distance (defense), 딸깍 with the live troops (operations). Every captain now has a role.
  assert.equal(heroGrowthRole('bhero:eutteum'),'defense');assert.equal(heroGrowthRole('bhero:click'),'operations');
  near(heroDps({n:500,peak:1000,captain:'bhero:eutteum',mm:200000}),280);
  near(heroDps({n:500,peak:1000,captain:'bhero:click',kills:400,cards:2}),200);
  for (const [role,values] of [
    ['attack',[[99,0],[100,1],[199,1],[200,2],[1999,19],[2000,20],[9999,20]]],
    ['defense',[[9999,0],[10000,1],[19999,1],[20000,2],[199999,19],[200000,20],[999999,20]]],
  ]) for (const [v,step] of values) {
    assert.equal(growthStep(role,v,v),step);
    near(growthMultiplier(step),1+step*0.05);
  }
});

test('CG-02 integer distance from the forward record; rebase cannot double-count a retreat', () => {
  const g = createGrowth();
  for (const [hi,mm] of [[9.999,9999],[9.99999999999998,10000],[19.999,19999],[20,20000]]) {
    g.highZ=hi; assert.equal(distanceMm(g),mm);
  }
  g.eligibleKills=205;
  const next=nextGrowthSegment(g,18);
  assert.deepEqual(next,{eligibleKills:205,priorMm:20000,originZ:20,highZ:20});
  next.highZ=22;
  assert.equal(distanceMm(next),22000);
});

test('CG-02 multiple original kills on one tick, without credit for split descendants', () => {
  const bt=battle({squad:'bsquad:main',stage:{foes:[
    {z:9,x:0,def:'bfoe:nest'},{z:9,x:0,def:'bfoe:nest'},{z:9,x:0,def:'bfoe:nest'},
  ]}});
  const cp=bt.checkpoint(), epoch=cp.clock.epoch;
  cp.deferred.push({epoch,payload:{kind:'event',epoch,x:0,z:9,role:'squad',def:'bfoe:nest',team:'ally',
    ability:'l2ability:rt-blast',attack:100}});
  const withSplash=restore(cp);
  let sameTick=false;
  const cues=run(withSplash,240,undefined,cs=>{
    if(kinds(cs,'kill').filter(x=>x.def==='bfoe:nest').length>=2)sameTick=true;
  });
  assert.ok(sameTick,'fixture kills more than one original enemy in a tick');
  assert.ok(kinds(cues,'kill').some(c=>c.def==='bfoe:mite'));
  assert.equal(withSplash.growth().eligibleKills,3);
});

test('CG-02 lateral movement remains zero; arena freezes distance and keeps K; segment reuses live N', () => {
  const still=battle({stage:{speed:0}});
  run(still,100,{dir:1});
  assert.ok(still.state().squad.x>0);
  assert.equal(still.growth().distanceMm,0);

  const bt=battle({squad:'bsquad:main',stage:{speed:12,foes:[{z:9,x:0,def:'bfoe:nest'}]}});
  run(bt,100); const before=bt.growth();
  assert.ok(before.distanceMm>10000);
  assert.equal(before.eligibleKills,1);
  assert.ok(bt.command({kind:'enterArena',boss:'bboss:dummy',x:0,dz:8}).ok);
  run(bt,100,{dir:1});
  assert.equal(bt.growth().distanceMm,before.distanceMm);
  run(bt,500);
  assert.equal(bt.growth().eligibleKills,2,'defeated original boss once');
  const cp=bt.checkpoint(), copy=restore(cp);
  assert.deepEqual(copy.growth(),bt.growth());
  assert.equal(copy.digest(),bt.digest());
  const stage=stageOf({speed:6});
  assert.ok(bt.command({kind:'beginSegment',stage}).ok);
  assert.equal(bt.growth().eligibleKills,2);
  assert.equal(bt.growth().distanceMm,before.distanceMm);
  assert.equal(bt.growth().segmentPeak,bt.facts().n);
  run(bt,120);
  near(bt.growth().distanceMm,before.distanceMm+12000);
  assert.equal(battle().growth().distanceMm,0);
});

test('CG-02 v6 round trips, rejects malformed growth and v5 resumes without guessed history', () => {
  const bt=battle({stage:{speed:6,foes:[{z:25,x:0,def:'bfoe:walker'}]}});
  run(bt,120); const cp=bt.checkpoint(), copy=restore(cp);
  assert.equal(cp.v,BATTLE_STATE_VERSION);
  assert.deepEqual(copy.checkpoint(),cp);
  run(bt,32);run(copy,32);assert.equal(copy.digest(),bt.digest());
  for (const growth of [{...cp.growth,eligibleKills:-1},{...cp.growth,priorMm:1.2},{...cp.growth,highZ:0},{...cp.growth,bonusPct:99},null])
    assert.throws(()=>restore({...cp,growth}),/checkpoint.growth/);
  const old=structuredClone(cp); old.v=5; delete old.growth; old.foes.active.forEach(x=>delete x.origin);
  const migrated=restore(old);
  assert.equal(migrated.growth().distanceMm,0);
  assert.equal(migrated.growth().eligibleKills,0);
  assert.equal(migrated.facts().n,cp.squad.n);
  assert.equal(migrated.state().foes.active[0].origin,'legacy');
  run(migrated,120); assert.ok(migrated.growth().distanceMm>=11999);
});

test('CG-02 product BR with fixed N crosses a growth step without changing any installed attack', async () => {
  const content=await createProductBattleContent();
  const bt=createBattle({content,config:{runId:'cg-role',squad:'bsquad:main',seed:11,stage:{speed:6,
    window:{ahead:100,back:4},rows:[],props:[],foes:[]},mode:{win:'none'},
    loadout:{hero:'bhero:bori',specials:[],facilities:[],supports:['bsupport:fox'],specialCap:4}}});
  const atk=bt.state().forces.hero.atk;
  run(bt,100);
  assert.equal(bt.growth().step,1);
  assert.equal(bt.growth().distanceMm,10000);
  assert.equal(bt.facts().n,10);
  assert.equal(bt.state().forces.hero.atk,atk);
  const restored=restoreBattle({content,checkpoint:bt.checkpoint()});
  run(bt,100);run(restored,100);
  assert.equal(restored.growth().step,2);
  assert.equal(restored.digest(),bt.digest());
  assert.equal(restored.state().forces.hero.atk,atk);
});

test('CG-02 summoned targets, destroyed props and non-kill culls are not eligible kills', () => {
  const summoned=battle({stage:{speed:0},mode:{win:'none'}});
  assert.ok(summoned.command({kind:'grantTroops',n:90}).ok);
  assert.ok(summoned.command({kind:'enterArena',boss:'bboss:caller',dz:12}).ok);
  const cues=run(summoned,240);
  assert.ok(kinds(cues,'event').some(c=>c.what==='spawn'));
  assert.ok(summoned.state().foes.active.some(f=>f.origin==='summon') || kinds(cues,'kill').some(c=>c.def.startsWith('bfoe:')));
  assert.equal(summoned.growth().eligibleKills,0);

  const prop=battle({squad:'bsquad:main',stage:{speed:0,props:[{z:5,x:0,def:'bprop:crate'}]}});
  assert.ok(kinds(run(prop,150),'kill').some(x=>x.def==='bprop:crate'));
  assert.equal(prop.growth().eligibleKills,0);

  const cull=battle({stage:{speed:12,foes:[{z:5,x:3.8,def:'bfoe:walker',hp:1e5}]}});
  assert.equal(cull.state().foes.active.length,1);
  const c=kinds(run(cull,400,{tx:-3.8}),'kill');
  assert.equal(cull.state().foes.active.length,0);
  assert.equal(c.length,0);
  assert.equal(cull.growth().eligibleKills,0);
});
import './cutover.mjs';
import './cards-hud.mjs';
import './stage-sim.mjs';

test('CG-02 allied facility and body each count an original confirmed kill exactly once', async () => {
  const content=await createProductBattleContent();
  for(const facilities of [[{def:'bfacility:mg_tower',x:0,z:2}],[]]){
    const bt=createBattle({content,config:{runId:'cg-facility',seed:11,squad:'bsquad:main',
      mode:{win:'none'},stage:{speed:0,window:{ahead:100,back:4},rows:[],props:[],
        foes:[{z:4,x:0,def:'bfoe:grunt',hp:1}]},
      loadout:{specials:[],facilities,specialCap:4}}});
    const kill=kinds(run(bt,300),'kill').find(c=>c.def==='bfoe:grunt');
    assert.ok(kill);
    assert.match(kill.role,facilities.length? /^facility:/ : /^squad$/);
    assert.equal(bt.growth().eligibleKills,1);
    assert.equal(restoreBattle({content,checkpoint:bt.checkpoint()}).growth().eligibleKills,1);
  }
});

test('CG-07 tracing distinguishes contact, passed foes and arena cleanup without changing battle state', () => {
  const opts={squad:'bsquad:raid',stage:{speed:12,foes:[
    {z:.5,x:0,def:'bfoe:contact-exploder'},
    {z:5,x:3.8,def:'bfoe:walker',hp:1e5},
  ]}};
  const normal=battle(opts), traced=battle(opts,{traceFoes:true});
  const input={tx:-3.8};
  const baseline=run(normal,400,input), reported=run(traced,400,input);
  assert.deepEqual(reported.filter(c=>c.kind!=='foeTrace'),baseline);
  assert.equal(traced.digest(),normal.digest());
  assert.deepEqual(traced.checkpoint(),normal.checkpoint());
  const removals=kinds(reported,'foeTrace').filter(c=>c.origin==='stage');
  assert.deepEqual(removals.map(c=>[c.def,c.reason]),[
    ['bfoe:contact-exploder','contactConsumed'],['bfoe:walker','passed'],
  ]);
  assert.equal(traced.growth().eligibleKills,0);
  const arena=battle({stage:{speed:0,foes:[{z:15,x:0,def:'bfoe:walker'}]}},{traceFoes:true});
  assert.ok(arena.command({kind:'enterArena',boss:'bboss:caller',dz:12}).ok);
  assert.deepEqual(kinds(arena.cues(),'foeTrace').map(c=>[c.def,c.reason]),[['bfoe:walker','arenaClear']]);
  assert.equal(arena.growth().eligibleKills,0);
});

// These ran only by hand before; each takes well under a second or guards the approved route data.
import './recipe-input.mjs';
