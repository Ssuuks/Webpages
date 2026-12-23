import test from 'node:test';
import assert from 'node:assert/strict';
import {compileCatalog} from '../../assets/catalog/compile.js';
import {narrativeContracts} from '../../assets/catalog/narrative-data.js';
import {createVNFixture,fixture,ID} from '../../dev/vn/fixture.js';

const command=(p,type,extras={})=>{
  const a=p.view().active;
  return p.send({type,id:a.occurrenceId,sessionId:a.sessionId,cursor:a.cursor,...extras});
};
test('C01 validates layouts but retains compatibility with old frames',()=>{
  const run=f=>compileCatalog({schemaVersion:1,rulesVersion:1,profile:'fixture',definitions:[f]},narrativeContracts);
  const f=structuredClone(fixture);
  delete f.data.frames[1].visual;
  assert.ok(run(f));
  const v=f.data.frames[2].visual;
  v.actors[1].slot='left';
  assert.throws(()=>run(f),{code:'DUPLICATE'});
  v.actors[1].slot='center';
  assert.throws(()=>run(f),{code:'INVALID_LAYOUT'});
  v.actors[1].slot='right';v.cg='preview.fixture.cg';
  assert.throws(()=>run(f),{code:'INVALID_LAYOUT'});
});
test('real N01 skip cannot bypass choice, replay reads choice without mutating it',()=>{
  const p=createVNFixture();
  assert.ok(p.open());
  assert.ok(command(p,'skip-scene').ok);
  assert.equal(p.view().active.cursor,3);
  assert.equal(command(p,'advance-scene').code,'CHOICE_REQUIRED');
  const a=p.view().active;
  assert.ok(command(p,'choose-scene',{option:'walk'}).ok);
  assert.equal(p.send({type:'choose-scene',id:ID,sessionId:a.sessionId,cursor:a.cursor,option:'stay'}).code,'STALE_SCENE');
  assert.ok(command(p,'skip-scene').ok);
  assert.equal(p.view().active,null);
  assert.ok(p.open(true));
  for(let i=0;i<3;i++)assert.ok(command(p,'advance-scene').ok);
  assert.equal(p.view().active.recordedChoice,'walk');
  assert.equal(command(p,'choose-scene',{option:'stay'}).code,'INVALID_CHOICE');
  assert.ok(command(p,'advance-scene').ok);
});
test('preview sessions are isolated and read the same committed cursor until advanced',()=>{
  const one=createVNFixture(),two=createVNFixture();
  one.open();command(one,'advance-scene');
  assert.equal(one.view().active.frame.visual.actors[0].who,'mungchi');
  assert.equal(one.view().active.cursor,1);
  assert.equal(two.view().active,null);
  assert.equal(two.open(true),false);
});
