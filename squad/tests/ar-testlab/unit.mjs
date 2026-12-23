import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareLevel} from '../../assets/core.js';
import {prepareC01CampaignLevel} from '../../assets/mode/c01-campaign.js';
import {productBindings,projectWeaponModifiers} from '../../assets/battle/product.js';
import {C1_LEVELS} from '../../assets/c1.js';
import {HEROES,PETS,UNITS} from '../../assets/roster.js';
import {createLabLevel,normalizeConfig,launchLab,SCENARIOS,FOES,HERO_LIST,SUPPORT_LIST,SPECIAL_LIST,WEAPONS,AMMO_LIST,labContent} from '../../testlab/encounter.js';
const content=labContent;
test('Test Lab input clamps and rejects unregistered IDs',()=>{
  const c=normalizeConfig({level:C1_LEVELS+1,troops:-5,hero:'bad',scenario:'bad',foeCount:999,weapon:'bad'});
  assert.equal(c.level,C1_LEVELS);assert.equal(c.troops,1);assert.equal(c.hero,'');assert.equal(c.scenario,'stage');assert.equal(c.foeCount,60);assert.equal(c.weapon,'rifle');
});
test('actual level is an isolated copy, all scenario presets leave cached product level unchanged',()=>{
  const original=structuredClone(prepareLevel(15,1)),product=prepareC01CampaignLevel(15);
  for(const scenario of SCENARIOS){const lv=createLabLevel({level:15,scenario});assert.notEqual(lv,prepareLevel(15,1));assert.equal(lv.L,15);}
  assert.deepEqual(createLabLevel({level:15,scenario:'stage'}),product);assert.deepEqual(prepareLevel(15,1),original);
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
  for(const hero of HERO_LIST.filter(x=>x.available)){const r=launchLab(content,{hero:hero.id,charged:true});r.session.step({tx:0,skill:true});}
  for(const support of SUPPORT_LIST.filter(x=>x.available)){const r=launchLab(content,{support:support.id});r.session.step({tx:0,skill:false});}
  for(const special of SPECIAL_LIST.filter(x=>x.available)){const r=launchLab(content,{special:special.id});r.session.step({tx:0,skill:false});}
});
test('discovery is complete against the assembled product catalog, including blocked entries',()=>{
  const ids=list=>list.map(x=>x.id).sort();
  for(const [ns,list,roster] of [['bhero',HERO_LIST,HEROES],['bsupport',SUPPORT_LIST,PETS],['bspecial',SPECIAL_LIST,UNITS],['bfoe',FOES,null]]){
    assert.deepEqual(ids(list),content.battle.list(ns).map(d=>d.id.slice(ns.length+1)).sort(),ns);
    assert.equal(new Set(ids(list)).size,list.length,ns+' duplicate');
    if(roster)for(const x of list){
      assert.equal(x.available,Object.hasOwn(roster,x.id),x.id);
      if(!x.available)assert.ok(x.reason,x.id+' needs visible blocking reason');
    }
  }
  for(const [prefix,list] of [['weapon',WEAPONS],['ammo',AMMO_LIST]]){
    assert.deepEqual(ids(list),Object.keys(productBindings).filter(k=>k.startsWith(prefix+':')).map(k=>k.slice(prefix.length+1)).sort(),prefix);
    assert.equal(new Set(ids(list)).size,list.length);
  }
});
test('every discovered weapon and ammo uses the production modifier path and starts a real session',()=>{
  for(const w of WEAPONS){
    projectWeaponModifiers({weapon:w.id,ammo:[]});
    const r=launchLab(content,{weapon:w.id,scenario:'empty'});
    r.session.step({tx:0,skill:false});
    for(const a of AMMO_LIST){
      assert.ok(projectWeaponModifiers({weapon:w.id,ammo:[{id:a.id}]}).length>0,w.id+'/'+a.id);
      const run=launchLab(content,{weapon:w.id,ammo:a.id,scenario:'empty'});
      assert.equal(run.config.ammo,a.id);
      run.session.step({tx:0,skill:false});
    }
  }
});
test('unconnected catalog entries cannot silently be selected as playable',()=>{
  for(const [field,list] of [['hero',HERO_LIST],['support',SUPPORT_LIST],['special',SPECIAL_LIST]])
    for(const x of list.filter(x=>!x.available))assert.equal(normalizeConfig({[field]:x.id})[field],'');
});
test('the lab plays the chapter one map the game plays, and display and battle share it',()=>{
  for(const level of [10,14,30]){
    const map=prepareC01CampaignLevel(level),run=launchLab(content,{level,troops:12,hero:'mungchi',v3:true});
    const stage=run.session.checkpoint().battle.config.stage;
    assert.deepEqual(run.level,map);assert.equal(run.level.mapType,map.mapType);
    assert.deepEqual(stage.foes.map(f=>f.z),map.foes.map(f=>f.z));
    assert.deepEqual(stage.rows.map(r=>r.cells.map(c=>c.value)),run.screen.rows.map(r=>r.cells.map(c=>c.v)));
  }
});
