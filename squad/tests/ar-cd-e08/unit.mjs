import test from 'node:test';
import assert from 'node:assert/strict';
import {load,save,progressIsCurrent,progressIsIsolated} from '../../assets/store.js';

test('E08 C: durable progress save distinguishes write rejection from an isolated tab',()=>{
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const rows=new Map([['squad.v1',JSON.stringify({plays:1,coins:100})]]);
  let fail=null, isolated=false;
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:k=>{if(isolated)throw new DOMException('isolated','SecurityError');return rows.get(k)??null;},
    setItem:(k,v)=>{if(isolated||fail)throw new DOMException('write failure',fail??'SecurityError');rows.set(k,v);},
    removeItem:k=>rows.delete(k),
  }});
  try{
    for(const kind of ['SecurityError','QuotaExceededError']){
      const current=load();
      current.coins=187;current.stats.wins=1;current.settledRuns=['probe-win'];
      fail=kind;
      assert.equal(progressIsIsolated(),false);
      assert.equal(save(current),false);
      assert.equal(load().coins,100);
      assert.deepEqual(load().settledRuns,[]);
    }
    fail=null;
    rows.set('squad.v1','{broken');
    const corrupt=load();
    assert.equal(corrupt.corrupt,true);
    assert.equal(progressIsCurrent(corrupt),false);
    assert.equal(progressIsCurrent(corrupt,{replacement:true}),true);
    rows.set('squad.v1','{other');
    assert.equal(progressIsCurrent(corrupt,{replacement:true}),false);
    isolated=true;
    const ephemeral=load();
    ephemeral.coins=225;
    assert.equal(progressIsIsolated(),true);
    assert.equal(save(ephemeral),true);
    assert.equal(load().coins,225);
  } finally{
    if(original)Object.defineProperty(globalThis,'localStorage',original);else delete globalThis.localStorage;
  }
});

test('E08 B4: a worn town barricade does not disable the equipped engineer layer',async()=>{
  const [{buildRaid,newRaid,BOSS_GAP},{createProductBattleContent},{createRaidSession}]=await Promise.all([
    import('../../assets/core.js'),import('../../assets/battle/product.js'),import('../../assets/battle/raid-session.js'),
  ]);
  const content=await createProductBattleContent(),level=buildRaid(3,1);
  const open=active=>{
    const screen=newRaid({k:3,c:1,n:100,fix:0});
    screen.raid.wall=15;
    screen.raid.facilities=active==null?[]:[{id:'barricade',x:0,z:-1,level:1,active}];
    return createRaidSession({content,level,screen,runId:'engineer-'+active,biome:'desert',bossGap:BOSS_GAP,armorPerLevel:.05}).view().facilities;
  };
  const single=open(null),inactive=open(false),ready=open(true);
  assert.equal(single.length,1);
  for(const [town,both] of [['INACTIVE',inactive],['READY',ready]]){
    assert.equal(both.length,2);
    assert.equal(both[0].state,town);
    assert.equal(both[1].state,'READY');
    assert.equal(both[1].def,single[0].def);
  }
});

test('E08 S05/S06: durable run and refusable launch stage are distinguished from memory',async()=>{
  const {saveRun,loadRun,loadDurableRun,launchIsCommitted,clearRun}=await import('../../assets/save.js');
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage'), kv=new Map();
  let deny=false;
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:k=>kv.get(k)??null,
    setItem:(k,v)=>{if(deny)throw new DOMException('run write failed','QuotaExceededError');kv.set(k,v);},
    removeItem:k=>kv.delete(k),
  }});
  try{
    const staged={id:'stage-A',L:1,launchPending:true,state:{battle:{clock:{phase:'arena'}}}};
    assert.equal(saveRun(staged),true);
    assert.equal(launchIsCommitted(null,load()),false);
    assert.equal(launchIsCommitted(loadDurableRun(),load()),false);
    assert.equal(launchIsCommitted(loadDurableRun(),loadWithLaunchId()),true);
    assert.equal(launchIsCommitted({...staged,launchPending:false},{}),true); // pre-stage checkpoint
    deny=true;
    assert.equal(saveRun({...staged,state:{battle:{clock:{phase:'won'}}}}),false);
    assert.equal(loadDurableRun().state.battle.clock.phase,'arena');
    assert.equal(loadRun().state.battle.clock.phase,'arena');
    kv.clear();
    assert.equal(loadDurableRun(),null);
    assert.equal(loadRun().state.battle.clock.phase,'won');
  } finally {
    clearRun();
    if(original)Object.defineProperty(globalThis,'localStorage',original);else delete globalThis.localStorage;
  }
  function loadWithLaunchId(){const d=load();d.lastLaunchId='stage-A';return d;}
});
