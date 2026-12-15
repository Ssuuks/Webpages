import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareLevel} from '../../assets/core.js';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {createLabLevel,normalizeConfig,launchLab,SCENARIOS,FOES,HERO_LIST,SUPPORT_LIST,SPECIAL_LIST} from '../../testlab/encounter.js';
const content=await createProductBattleContent();
test('Test Lab input clamps and rejects unregistered IDs',()=>{
  const c=normalizeConfig({level:999,troops:-5,hero:'bad',scenario:'bad',foeCount:999,weapon:'bad'});
  assert.equal(c.level,115);assert.equal(c.troops,1);assert.equal(c.hero,'');assert.equal(c.scenario,'stage');assert.equal(c.foeCount,60);assert.equal(c.weapon,'rifle');
});
test('actual level is an isolated copy, all scenario presets leave cached product level unchanged',()=>{
  const original=structuredClone(prepareLevel(15,1));
  for(const scenario of SCENARIOS){const lv=createLabLevel({level:15,scenario});assert.notEqual(lv,prepareLevel(15,1));assert.equal(lv.L,15);}
  assert.deepEqual(createLabLevel({level:15,scenario:'stage'}),original);assert.deepEqual(prepareLevel(15,1),original);
});
test('all presets execute actual production BR ticks and deterministic repeat',()=>{
  for(const scenario of SCENARIOS){
    const a=launchLab(content,{level:15,scenario,troops:100}),b=launchLab(content,{level:15,scenario,troops:100});
    for(let i=0;i<90;i++){a.session.step({tx:0,skill:false});b.session.step({tx:0,skill:false});}
    assert.deepEqual(a.session.view(),b.session.view(),scenario);assert.ok(a.session.view().tick>0,scenario);
  }
});
test('registered opponents and loadout selection are admitted by product session',()=>{
  for(const foe of FOES){const r=launchLab(content,{scenario:'foe',foe:foe.id});r.session.step({tx:0,skill:false});}
  for(const hero of HERO_LIST){const r=launchLab(content,{hero:hero.id,charged:true});r.session.step({tx:0,skill:true});}
  for(const support of SUPPORT_LIST){const r=launchLab(content,{support:support.id});r.session.step({tx:0,skill:false});}
  for(const special of SPECIAL_LIST){const r=launchLab(content,{special:special.id});r.session.step({tx:0,skill:false});}
});