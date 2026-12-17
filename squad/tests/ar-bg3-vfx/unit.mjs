import test from 'node:test';
import assert from 'node:assert/strict';
import {projectileLook,createVfxBinding} from '../../assets/pix/bg3-vfx-binding.js';
test('R11 provisional looks use projected owner and weapon',()=>{
  assert.equal(projectileLook({source:'hero',sourceDef:'bhero:mungchi'}),'pistol');
  assert.equal(projectileLook({source:'hero',sourceDef:'bhero:fox'}),null);
  assert.equal(projectileLook({source:'special',sourceDef:'bspecial:rocket'}),'rocket');
  assert.equal(projectileLook({source:'special',sourceDef:'bspecial:sniper'}),'sniper');
  assert.equal(projectileLook({source:'body',sourceDef:'bweapon:shotgun'}),'pellet');
  assert.equal(projectileLook({source:'body',sourceDef:'bweapon:rifle'},3),'shell');
  assert.equal(projectileLook({source:'support'}),null);
});
test('launch uses observation time, expires, resets and does not mutate view',()=>{
  const fx=createVfxBinding();
  const b=Object.freeze({id:12,source:'special',sourceId:5,sourceOrder:2,sourceDef:'bspecial:rocket'});
  const state=Object.freeze({tick:1,bullets:Object.freeze([b]),foes:Object.freeze([]),squad:Object.freeze({x:0,z:0}),stats:Object.freeze({})});
  fx.consume(state,[],1);
  assert.equal(fx.launchBlend(12,1),1);
  assert.ok(Math.abs(fx.launchBlend(12,1.1)-.5)<1e-8);
  assert.equal(fx.launchBlend(12,1.3),0);
  assert.equal(fx.launchBlend(99,1),0);
  fx.consume({...state,tick:2,bullets:[]},[],1.1);
  assert.equal(fx.launchBlend(12,1.1),0);
  fx.reset();
  assert.equal(fx.launchBlend(12,1),0);
});
