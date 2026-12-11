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
