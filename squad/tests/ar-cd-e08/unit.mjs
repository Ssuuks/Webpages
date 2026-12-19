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

test('E08 D01: cold field shapes admitted only within the shared L2 budget',async()=>{
  const {createBattle}=await import('../../assets/battle/runtime.js');
  const {createProductBattleContent}=await import('../../assets/battle/product.js');
  const content=await createProductBattleContent();
  const stage=(count,spacing=.3)=>({speed:8,rows:[],foes:[],window:{ahead:120,back:14},
    props:Array.from({length:count},(_,i)=>({def:'bprop:wall',x:i%2?3:-3,z:180+i*spacing,hp:1e7}))});
  const config=s=>({runId:'e08-shape',seed:81520,squad:'bsquad:main',initial:{troops:9999},mode:{win:'none'},stage:s,loadout:{specials:[],specialCap:0,facilities:[]}});
  const near=createBattle({content,config:config(stage(63))});
  assert.ok(near);
  assert.throws(()=>createBattle({content,config:config(stage(64))}),/shape budget/);
  assert.ok(createBattle({content,config:config(stage(64,3))}));
  const before=near.digest();
  const bad=near.command({kind:'beginSegment',stage:stage(64)});
  assert.equal(bad.ok,false);
  assert.match(bad.reason,/shape budget/);
  assert.equal(near.digest(),before);
});

test('E08 S04: terminal raid receipt is independent of campaign state and repairs at most once',async()=>{
  const {applyRaidSettlement}=await import('../../assets/defense.js');
  const {normalize}=await import('../../assets/store.js');
  const {stageRaidSettlement,loadRaidSettlement,clearRaidSettlement,loadDurableRun}=await import('../../assets/save.js');
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const d0=normalize({plays:1,coins:100,fort:{fac:{tower:1,lamp:1},scar:['tower','lamp'],sleep:3,fixed:{}}});
  const rows=new Map([['squad.v1',JSON.stringify(d0)],['squad.run.v1',JSON.stringify({id:'campaign',L:1,state:{}})]]);
  let fail=false;
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:k=>rows.get(k)??null,setItem:(k,v)=>{if(fail&&k==='squad.v1')throw new DOMException('progress failure','SecurityError');rows.set(k,v);},removeItem:k=>rows.delete(k)
  }});
  const p={v:1,id:'raid-repair-01',c:1,k:1,fix:true,won:true,lead:'',rec:{},rolls:[.2,.7],scar:'tower',sleep:3};
  try{
    assert.equal(stageRaidSettlement(p),true);
    const candidate=load(), first=applyRaidSettlement(candidate,p);
    assert.equal(first.ok,true);
    assert.equal(first.result.fixed,'tower');
    fail=true;assert.equal(save(candidate),false);
    assert.deepEqual(load().fort.scar,['tower','lamp']);
    assert.equal(loadRaidSettlement().id,p.id);
    assert.equal(loadDurableRun().id,'campaign');
    fail=false;const fresh=load();
    assert.equal(applyRaidSettlement(fresh,loadRaidSettlement()).ok,true);
    assert.equal(save(fresh),true);
    const again=load();
    assert.equal(applyRaidSettlement(again,p).already,true);
    assert.deepEqual(again.fort.scar,['lamp']);
    assert.equal(again.fort.sleep,0);
    clearRaidSettlement(p.id);assert.equal(loadRaidSettlement(),null);
    assert.equal(loadDurableRun().id,'campaign');
    assert.equal(applyRaidSettlement(again,{...p,id:'new-id'}).stale,true);
  }finally{
    if(original)Object.defineProperty(globalThis,'localStorage',original);else delete globalThis.localStorage;
  }
});

test('E08 D01: initially dormant near-capacity wall batch survives the first activation tick',async()=>{
  const {createBattle}=await import('../../assets/battle/runtime.js');
  const {createProductBattleContent}=await import('../../assets/battle/product.js');
  const content=await createProductBattleContent();
  const stage={speed:8,rows:[],foes:[],window:{ahead:120,back:14},
    props:Array.from({length:63},(_,i)=>({def:'bprop:wall',x:i%2?3:-3,z:120.01,hp:1e7}))};
  const b=createBattle({content,config:{runId:'e08-shape-live',seed:81520,squad:'bsquad:main',
    initial:{troops:9999},mode:{win:'none'},stage,loadout:{specials:[],specialCap:0,facilities:[]}}});
  assert.equal(b.checkpoint().field.props.length,0);
  b.step({dir:0,skill:false});
  const cp=b.checkpoint();
  assert.equal(cp.field.props.length,63);
  assert.equal(cp.field.propNext,63);
});

test('E08 S04: direct victory receipt commits coins, parts and village effects once after write failure',async()=>{
  const {applyRaidSettlement,syncDefense}=await import('../../assets/defense.js');
  const {raidDue}=await import('../../assets/guard.js');
  const {normalize}=await import('../../assets/store.js');
  const {stageRaidSettlement,loadRaidSettlement,clearRaidSettlement}=await import('../../assets/save.js');
  const d0=normalize({plays:1,coins:100,maxL:21,stars:Object.fromEntries(Array.from({length:20},(_,i)=>[i+1,3]))});   // BT-C: 첫 경보는 L20을 깬 뒤
  syncDefense(d0);
  const due=raidDue(d0);
  assert.ok(due&&d0.guard);
  const p={v:1,id:'raid-direct-01',c:due.c,k:due.k,fix:false,won:true,lead:'',rec:{p:1},rolls:[.2,.7],scar:'',sleep:0};
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const rows=new Map([['squad.v1',JSON.stringify(d0)]]);
  let fail=false;
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:k=>rows.get(k)??null,setItem:(k,v)=>{if(fail&&k==='squad.v1')throw new DOMException('progress failure','QuotaExceededError');rows.set(k,v);},removeItem:k=>rows.delete(k)
  }});
  const effect=d=>{d.stats.wins++;};
  try{
    assert.equal(stageRaidSettlement(p),true);
    const attempt=load(), first=applyRaidSettlement(attempt,p,effect);
    assert.equal(first.ok,true);assert.ok(first.result.coin>0);
    fail=true;assert.equal(save(attempt),false);
    assert.equal(load().coins,100);assert.equal(load().stats.wins,0);
    assert.equal(loadRaidSettlement().id,p.id);
    fail=false;const fresh=load(), result=applyRaidSettlement(fresh,loadRaidSettlement(),effect);
    assert.deepEqual(result,first);assert.equal(save(fresh),true);
    const again=load();
    assert.equal(applyRaidSettlement(again,p,effect).already,true);
    assert.equal(again.coins,100+first.result.coin);
    assert.equal(again.parts,(d0.parts??0)+first.result.parts);
    assert.equal(again.stats.wins,1);
    assert.equal(again.settledRuns.filter(id=>id===p.id).length,1);
    clearRaidSettlement(p.id);
  }finally{
    if(original)Object.defineProperty(globalThis,'localStorage',original);else delete globalThis.localStorage;
  }
});

test('E08 D02: narrow L2 body query preserves effective fields, ordering and snapshot isolation',async()=>{
  const {createBattle,restoreBattle}=await import('../../assets/battle/runtime.js');
  const {createProductBattleContent}=await import('../../assets/battle/product.js');
  const {buildView}=await import('../../assets/battle/projection.js');
  const content=await createProductBattleContent();
  const config={runId:'e08-read-parity',seed:81520,squad:'bsquad:main',initial:{troops:300},
    mode:{win:'none'},stage:{speed:8,rows:[],window:{ahead:120,back:14},
      foes:[{def:'bfoe:grunt',x:0,z:10,hp:1e5},{def:'bfoe:spit',x:2,z:15,hp:1e5}],
      props:[{def:'bprop:wall',x:3,z:30,hp:1e5}]},loadout:{specials:[],specialCap:0,facilities:[]}};
  const b=createBattle({content,config});
  const verify=bt=>{
    const l2=bt.l2view(), digest=bt.digest(), ids=l2.ids(), full=ids.map(id=>l2.entity(id));
    for(const e of full){
      const {targetMeta,statuses,...expected}=e;
      const narrow=l2.body(e.id,true);
      assert.deepEqual(narrow,expected);
      assert.ok(Object.isFrozen(narrow));
      if(narrow.circles){assert.ok(Object.isFrozen(narrow.circles));assert.ok(narrow.circles.every(Object.isFrozen));}
      const {attack,attackSpeed,moveSpeed,canMove,canAttack,...physical}=expected;
      assert.deepEqual(l2.body(e.id),physical);
    }
    for(const team of ['ally','enemy'])for(const hpOnly of [false,true]){
      const expected=full.filter(e=>e.team===team&&e.alive&&e.hittable&&(!hpOnly||e.hp!==null)).map(e=>e.id);
      assert.deepEqual(l2.targetBodies(team,hpOnly).map(e=>e.id),expected);
    }
    const oldRead={ids:()=>l2.ids(),body:id=>l2.entity(id),projectiles:()=>l2.projectiles(),
      pendingFixedImpacts:ability=>l2.pendingFixedImpacts(ability)};
    assert.deepEqual(bt.view(),buildView(bt.state(),oldRead,content,300));
    assert.equal(bt.digest(),digest);
  };
  verify(b);
  for(let i=0;i<120;i++)b.step({dir:0,skill:false});
  verify(b);
  const restored=restoreBattle({checkpoint:b.checkpoint(),content});
  verify(restored);
  assert.deepEqual(restored.view(),b.view());
  for(let i=0;i<30;i++){b.step({dir:0,skill:false});restored.step({dir:0,skill:false});}
  assert.equal(restored.digest(),b.digest());
});

test('E08 D02: assembly reuse follows level, expiry, removal and transactional rollback',async()=>{
  const {createBattle,restoreBattle}=await import('../../assets/battle/runtime.js');
  const {createProductBattleContent,ENDLESS_WEAPON_RANK}=await import('../../assets/battle/product.js');
  const content=await createProductBattleContent();
  const config={runId:'e08-assembly-cache',seed:81520,squad:'bsquad:main',initial:{troops:300},
    mode:{win:'none'},stage:{speed:0,rows:[],foes:[],props:[],window:{ahead:120,back:14}},
    loadout:{specials:[],specialCap:0,facilities:[]}};
  const bt=createBattle({content,config});
  const atk=b=>b.state().forces.body.atk;
  const initial=atk(bt), mod=ENDLESS_WEAPON_RANK, src='test:rank';
  assert.ok(bt.command({kind:'setMods',add:[{mod,src,lv:1,duration:.1}]}).ok);
  const first=atk(bt);assert.ok(first>initial);
  bt.step({dir:0,skill:false});assert.equal(atk(bt),first);
  assert.ok(bt.command({kind:'setMods',levels:[{mod,src,lv:2}]}).ok);
  const second=atk(bt);assert.ok(second>first);
  const hash=bt.digest();
  assert.equal(bt.command({kind:'setMods',remove:[{mod,src}],levels:[{mod,src,lv:1}]}).ok,false);
  assert.equal(bt.digest(),hash);assert.equal(atk(bt),second);
  const restored=restoreBattle({checkpoint:bt.checkpoint(),content});
  for(let i=0;i<12;i++){bt.step({dir:0});restored.step({dir:0});}
  assert.equal(atk(bt),initial);assert.equal(restored.digest(),bt.digest());
  assert.ok(bt.command({kind:'setMods',add:[{mod,src,lv:1}]}).ok);
  assert.ok(bt.command({kind:'setMods',remove:[{mod,src}]}).ok);
  assert.equal(atk(bt),initial);
});

test('E08 final P1: shot gate wipe drains removal events before terminal checkpoint and restore',async()=>{
  const {createBattle,restoreBattle}=await import('../../assets/battle/runtime.js');
  const {createProductBattleContent}=await import('../../assets/battle/product.js');
  const content=await createProductBattleContent();
  for(const shot of [false,true]){
    const config={runId:'e08-gate-wipe-'+shot,seed:81520,squad:'bsquad:main',
      initial:{troops:10},mode:{win:'none'},stage:{speed:8,window:{ahead:120,back:14},foes:[],props:[],
        rows:[{z:6,cells:[[-4.5,0],[0,4.5]].map(([x0,x1])=>({x0,x1,op:'add',value:-50,
          ...(shot?{shot:{per:1e9,step:1,cap:0}}:{})}))}]},
      loadout:{specials:[],specialCap:0,facilities:[]}};
    const b=createBattle({content,config});
    const gateIds=b.state().field.gates.map(g=>g.l2);
    assert.equal(gateIds.length,shot?2:0);
    for(let i=0;i<120&&!b.result();i++)b.step({dir:0,skill:false});
    assert.equal(b.result()?.outcome,'lost');
    assert.equal(b.result().cause,'wipe');
    assert.equal(b.facts().n,0);
    assert.equal(b.cues().filter(c=>c.kind==='end').length,1);
    const digest=b.digest(), cp=JSON.parse(JSON.stringify(b.checkpoint()));
    assert.equal(cp.field.gates.length,0);
    assert.equal(cp.stats.activity.gates,1);
    assert.equal(cp.squad.ledger.byCause.gate.lost,10);
    for(const id of gateIds)assert.equal(b.l2view().entity(id),undefined);
    assert.equal(b.digest(),digest);
    const restored=restoreBattle({content,checkpoint:cp});
    assert.deepEqual(restored.result(),b.result());
    assert.deepEqual(restored.checkpoint(),cp);
    assert.equal(restored.digest(),digest);
    for(let i=0;i<80;i++){b.step({dir:0});restored.step({dir:0});}
    assert.deepEqual(restored.checkpoint(),b.checkpoint());
    assert.deepEqual(restored.result(),b.result());
  }
});
