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
 const slots=createModifierSlots([{slot:'enemy.contactCounter',ordinal:0,owner:'test',apply:()=>{contacts++;return true;}}]);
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
