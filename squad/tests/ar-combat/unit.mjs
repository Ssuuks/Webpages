import assert from 'node:assert/strict';
import test from 'node:test';
import * as core from '../../assets/core.js';
import {gunCurve, gunVal} from '../../assets/roster.js';
import {compileCombatCatalog,weaponDefinitions} from '../../assets/catalog/combat-data.js';
import {createProjectiles} from '../../assets/battle/projectiles.js';
import {turnContext} from '../../assets/battle/turn-context.js';

test('B02: catalog-defined weapon with an unknown ID executes an existing curve', () => {
 const alias = {namespace:'weapon',id:'weapon:test-blunderbuss',source:'fixture',data:{pattern:'pellets',upgradeCurve:'pellets'}};
 const catalog = compileCombatCatalog([...weaponDefinitions,alias],'fixture');
 const projectiles = createProjectiles({catalog,gunVal:gunCurve,legK:()=>1},{enhV:()=>0,enhN:()=>0});
 const state = {endless:{bld:{gt:'test-blunderbuss',gl:{'test-blunderbuss':10}}}};
 assert.deepEqual(projectiles.gunOf(state),{id:'test-blunderbuss',lv:10,v:gunVal('shotgun',10)});
 assert.throws(()=>compileCombatCatalog([{...alias,data:{...alias.data,pattern:'unregistered'}}],'fixture'),e=>e.code==='ENUM');
});
test('B02: live B01 coordinator performs fire and emits exact normal volley', () => {
 const state=core.newGame(core.prepareLevel(1),{start:12});
 state.squad.fireAcc=0.1;
 const expected=core.volleySize(12);
 core.step(state,{dir:0});
 assert.equal(state.squad.volley,1);
 assert.equal(state.ev.find(e=>e.t==='shot')?.b,expected);
 assert.equal(state.bullets.length,expected);
 assert.equal(state.rs,core.restore(core.snapshot(state)).rs);
});
test('Synchronous mutable guards do not leak across sessions/checkpoints', () => {
 const one={},two={};
 turnContext(one).noFx=1;
 assert.equal(turnContext(two).noFx,0);
 assert.equal(turnContext(structuredClone(one)).noFx,0);
});

test('B03: signed addition, unit gain, caps, ceil and left-owned boundary', () => {
 for(const [op,v,maximum,result] of [['add',-13,100,-1],['unit',5,100,17],['mul',3,32,32],['div',5,100,3]]) {
  assert.equal(core.applyOp(12,op,v,maximum),result);
 }
 assert.equal(core.applyOp(1,'div',5,100),1);
 const row={cells:[{x0:-5},{x0:0}]};
 assert.equal(core.pickCell(row,0),0);
 assert.equal(core.pickCell(row,Number.EPSILON),1);
});

test('B04: BattleStep threats use the composed contact resolver and existing bite path',async()=>{
 const {createModifierSlots}=await import('../../assets/battle/slots.js');
 let contacts=0;
 const slots=createModifierSlots([{slot:'enemy.contactCounter',ordinal:0,owner:'test',apply:(_,facts)=>{
   assert.deepEqual(Object.keys(facts).sort(),['counter','eligible']);
   assert.ok(Object.isFrozen(facts));
   assert.equal(facts.eligible,false);
   contacts++;return true;
 }}]);
 const a=core.newGame(core.prepareLevel(1),{start:50});
 a.foes=[{id:999,kind:'grunt',x:0,z:a.squad.z+0.01,hp:20,max:20,r:0.6,spd:0,awake:true,alive:true}];
 const b=core.restore(core.snapshot(a));
 core.createLegacyBattleShell({}, {slots})(a,{dir:0});
 core.step(b,{dir:0});
 assert.equal(contacts,1);
 assert.equal(a.foes[0].alive,true);
 assert.equal(b.foes[0].alive,false);
 assert.ok(b.ev.find(e=>e.t==='bite'));
});

test('B05: live BattleStep consumes projected kit stat, duration, charge and restores them', () => {
 const hero = {id:'mate:mungchi',level:5,kitId:'lead-kit:mungchi',stat:{pump:1.4,dmg:2.2,guard:0.1},star:3,
   startingChargeFloor:1,cooldownBase:20,cooldownMultiplier:0.8,durationBase:7,skillRef:{kitId:'lead-kit:mungchi',slot:'active'}};
 const loadout={mode:'campaign',hero,supports:[{id:'mate:nabi',level:4,chance:0.42}],resonance:{},start:48,fire:2,ammo:null,gun:null};
 const state=core.newGame(core.prepareLevel(8),{projectedLoadout:loadout});
 assert.equal(state.hero.charge,1);
 assert.equal(state.pet.projectedChance,0.42);
 core.step(state,{skill:true,dir:0});
 assert.equal(state.hero.act,7);
 assert.equal(core.heroDmg(state),2.2);
 const alias=core.newGame(core.prepareLevel(8),{projectedLoadout:{...loadout,hero:{...hero,id:'mate:fixture-horn-captain'}}});
 core.step(alias,{skill:true,dir:0});
 assert.equal(alias.ev.find(event=>event.t==='heroCast')?.id,'fixture-horn-captain');
 assert.equal(alias.hero.act,7);
 assert.equal(core.heroDmg(alias),2.2);
 const restored=core.restore(core.snapshot(state));
 assert.equal(core.heroDmg(restored),2.2);
 assert.equal(restored.pet.projectedChance,0.42);
 assert.equal(restored.hero.projected.cd,20);
 assert.throws(()=>core.newGame(core.prepareLevel(8),{projectedLoadout:{...loadout,hero:{...hero,kitId:'lead-kit:wrong'}}}),/kit reference/);
});

test('B04: nonlegacy opponent ID executes compiled ranged behavior in the wind command',async()=>{
 const {createOpponents}=await import('../../assets/battle/opponents.js');
 const {battleBehaviors}=await import('../../assets/catalog/combat-data.js');
 const alias={namespace:'opponent',id:'opponent:test-ranged',source:'fixture',data:{behavior:'ranged'}};
 const catalog=compileCombatCatalog([alias],'fixture');
 const opponents=createOpponents({opponentBehavior:battleBehaviors(catalog,'opponent')},{});
 const f={kind:'test-ranged',x:0};
 opponents.pushFoeByWind(f,1);
 assert.equal(f.x,0);
 opponents.pushFoeByWind({kind:'test-heavy',x:0},1);
});

test('B05: phase 06 invokes skill.cast once only when readiness admits the cast',async()=>{
 const {createModifierSlots}=await import('../../assets/battle/slots.js');
 const casts=[];
 const slots=createModifierSlots([{slot:'skill.cast',ordinal:0,owner:'test',apply:(_,facts)=>casts.push(facts)}]);
 const s=core.newGame(core.prepareLevel(8),{start:48,hero:{id:'mungchi',lv:5}});
 const step=core.createLegacyBattleShell({}, {slots});
 step(s,{skill:true,dir:0});
 assert.deepEqual(casts,[]);
 s.hero.charge=1;
 step(s,{skill:true,dir:0});step(s,{skill:true,dir:0});
 assert.deepEqual(casts,[{heroId:'mungchi',behavior:'charge-horn',duration:5}]);
});

test('B04: hit modifier is active in parent projectile step but no registry leaks after return',async()=>{
 const {createModifierSlots}=await import('../../assets/battle/slots.js');
 const hits=[];
 const slots=createModifierSlots([{slot:'damage.hit',ordinal:0,owner:'test',apply:(n,facts)=>{hits.push([n,facts]);return n*2;}}]);
 const one=core.newGame(core.prepareLevel(1),{start:48});
 one.foes=[{id:987,kind:'grunt',x:0,z:4,hp:100,max:100,r:.8,spd:0,awake:true,alive:true}];
 one.bullets=[{x:0,z:3.3,d:0,dmg:10,hm:1}];
 const two=core.restore(core.snapshot(one));
 core.createLegacyBattleShell({}, {slots})(one,{dir:0});
 core.step(two,{dir:0});
 assert.equal(hits.length,1);
 assert.equal(hits[0][1].targetId,987);
 assert.equal(one.foes[0].hp,80);
 assert.equal(two.foes[0].hp,90);
});

test('B03: poison fog carries fractions and reports loss without owning troop count',async()=>{
 const {createHazards}=await import('../../assets/battle/hazards.js');
 const owner=createHazards({},{});
 const q={n:60,fogAcc:0.75}, losses=[];
 owner.fogTick(q,0.125,n=>losses.push(n));
 assert.deepEqual(losses,[]);
 assert.equal(q.fogAcc,0.875);
 owner.fogTick(q,0.125,n=>losses.push(n));
 assert.equal(q.n,60);
 assert.deepEqual(losses,[1]);
 assert.equal(q.fogAcc,0);
});


test('BattleStep mode slot registrations receive narrow facts, never a battle object',async()=>{
 const {createModifierSlots}=await import('../../assets/battle/slots.js');
 const seen=[];
 const check=(name,keys,result)=>({slot:name,ordinal:0,owner:'test',apply:(_,facts)=>{
   assert.deepEqual(Object.keys(facts),keys);
   assert.ok(Object.isFrozen(facts));
   seen.push(name);
   return result;
 }});
 const step=core.createLegacyBattleShell({}, {slots:createModifierSlots([
   check('move.lateralScale',['bootScale'],1),
   check('advance.front',['advanceFront'],false),
   check('facility.step',['stepFacilities'],undefined),
 ])});
 step(core.newGame(core.prepareLevel(1),{start:50}),{dir:1});
 assert.deepEqual(seen,['move.lateralScale','advance.front','facility.step']);
});

test('B05: an admitted new support ID executes its projected behavior in BattleStep and survives restore', () => {
 const projection={mode:'campaign',hero:null,supports:[{id:'mate:fixture-crit-support',level:1,chance:1,effect:'crit',effectParams:{}}],resonance:{},start:48,fire:2,ammo:null,gun:null};
 const state=core.newGame(core.prepareLevel(1),{projectedLoadout:projection});
 assert.equal(state.pet.id,'fixture-crit-support');
 assert.deepEqual(state.pet.projectedSupport,{effect:'crit',params:{}});
 state.squad.fireAcc=.1;
 core.step(state,{dir:0});
 assert.ok(state.bullets.some(b=>b.c===1));
 assert.ok(state.ev.some(e=>e.t==='pet'&&e.fx==='crit'));
 const resumed=core.restore(core.snapshot(state));
 assert.deepEqual(resumed.pet,state.pet);
 core.step(state,{dir:0});core.step(resumed,{dir:0});
 assert.deepEqual(core.snapshot(resumed),core.snapshot(state));
 assert.throws(()=>core.newGame(core.prepareLevel(1),{projectedLoadout:{...projection,supports:[{...projection.supports[0],effect:'unknown'}]}}),/support behavior/);
});
test('B03 crate rewards request B02/G02 owner commands, without writing foreign state',async()=>{
 const {createHazards}=await import('../../assets/battle/hazards.js');
 const commands=[],events=[];
 const state={squad:Object.freeze({tier:0}),endless:Object.freeze({bld:Object.freeze({gt:'shotgun',gl:Object.freeze({shotgun:1})})})};
 const h=createHazards({},{
   tierMax:()=>3,
   raiseWeaponTier:(s,max)=>{commands.push(['tier',max]);return 1;},
   upgradeBuildGun:()=>{commands.push(['gunlv']);return {g:'shotgun',lv:2};},
   emit:(s,e)=>events.push(e)
 });
 h.crateGive(state,{z:2},{type:'gun'},0);h.crateGive(state,{z:2},{type:'gunlv'},0);
 assert.deepEqual(commands,[['tier',3],['gunlv']]);
 assert.equal(events[1].lv,2);
 assert.equal(state.squad.tier,0);assert.equal(state.endless.bld.gl.shotgun,1);
});

test('B02: normal bullet impact provider changes actual foe HP using a bounded command',async()=>{
 const {createModifierSlots}=await import('../../assets/battle/slots.js');
 let called=0,retained;
 const slots=createModifierSlots([{slot:'projectile.impact',ordinal:0,owner:'test',apply:(_,facts)=>{
  assert.equal(facts.targetKind,'foe');assert.equal(facts.targetId,987);
  assert.ok(Object.isFrozen(facts));assert.ok(Object.isFrozen(facts.commands));
  called++;facts.commands.damage(5);retained=facts.commands.damage;
 }}]);
 const a=core.newGame(core.prepareLevel(1),{start:48});
 a.foes=[{id:987,kind:'grunt',x:0,z:4,hp:100,max:100,r:.8,spd:0,awake:true,alive:true}];
 a.bullets=[{x:0,z:3.3,d:0,dmg:10,hm:1}];
 const b=core.restore(core.snapshot(a));
 core.createLegacyBattleShell({}, {slots})(a,{dir:0});core.step(b,{dir:0});
 assert.equal(called,1);assert.equal(a.foes[0].hp,85);assert.equal(b.foes[0].hp,90);
 assert.throws(()=>retained(5),/expired projectile impact command/);
});
