import {test} from 'node:test';
import assert from 'node:assert/strict';
import {assembleBattleContent} from '../../assets/battle/content.js';
import {createBattle,restoreBattle} from '../../assets/battle/runtime.js';
import {AFFINITY_ID,l2} from '../../assets/catalog/battle-common.js';
import * as ab from '../../assets/catalog/battle-allies.js';
import * as field from '../../assets/catalog/battle-field.js';
import * as foes from '../../assets/catalog/battle-foes.js';
import * as fac from '../../assets/catalog/battle-facilities.js';
import * as growth from '../../assets/catalog/battle-growth.js';
import {l2 as variantEffects} from '../../assets/catalog/battle-variants.js';
const layers=[ab,field,foes,fac,growth];
const c=await assembleBattleContent({profile:'product',l2:[...l2,...variantEffects,...layers.flatMap(p=>p.l2)],battle:layers.flatMap(p=>p.battle),affinity:AFFINITY_ID,descriptor:{app:'squad-ar-test',fixture:'cd-e06-d1'}});
const make=(facilities,foes=[],additionalStage={})=>createBattle({content:c,config:{
  seed:42,runId:'d1',squad:'bsquad:main',mode:{win:'none'},
  stage:{speed:0,rows:[],foes,props:[],window:{ahead:90,back:4},...additionalStage},
  loadout:{specials:[],facilities,specialCap:4},
}});
const f=(id,rest={})=>({def:'bfacility:'+id,x:0,z:1,...rest});
const row=(x,z,foe='brute')=>({x,z,def:'bfoe:'+foe});
const run=(b,n)=>{ for(let i=0;i<n&&!b.result();i++)b.step({dir:0}); };
const entry=b=>b.state().raidFac.list[0];
test('D1 all eight facilities compile; level and inactive state preserved; real save/replay',()=>{
  const all=Object.keys(fac.bindings).map((key,i)=>f(key.split(':')[1],{x:i-4,level:3,active:i!==3}));
  const b=make(all,[row(0,18)]);assert.equal(b.state().raidFac.list.length,8);
  assert.equal(b.state().raidFac.list.filter(x=>x.state==='INACTIVE').length,1);
  run(b,75);const r=restoreBattle({content:c,checkpoint:structuredClone(b.checkpoint())});
  run(b,90);run(r,90);assert.equal(r.digest(),b.digest());
});
for(const id of ['tower','mg_tower','mortar']) test('D1 '+id+' applies real damage to a foe',()=>{
  const b=make([f(id)],[row(3,14)]);run(b,180);assert.ok(entry(b).c.acts>0);assert.ok(entry(b).c.damage>0);
});
test('D1 lamp slows foes; magazine increases actual body shots',()=>{
 const a=make([f('lamp')],[row(3,9)]), b=make([],[row(3,9)]);run(a,45);run(b,45);
 const z=t=>t.l2view().entity(t.state().foes.active[0].l2).z;
 assert.ok(z(a)>z(b));
 const target=[row(4.5,14,'thief')];
 const s=make([f('magazine')],target), o=make([],target);run(s,840);run(o,840);
 assert.equal(s.l2view().entity(s.state().forces.body.l2).attackSpeed,1.2,JSON.stringify(entry(s)));assert.ok(entry(s).c.acts>0);
 const shots=t=>t.l2view().ledger()[t.state().forces.body.l2].shots;assert.ok(shots(s)>shots(o),JSON.stringify([shots(s),shots(o)]));
});
test('D1 attack upgrades compose on the actual body with exact factors',()=>{
 const b=make([]),base=b.state().forces.body.atk;
 assert.equal(b.command({kind:'setMods',add:[
   {mod:'bmod:growth-upgrade-fire',src:'progress',lv:4},
   {mod:'bmod:growth-final-fire',src:'endless',lv:3},
 ]}).ok,true);
 assert.ok(Math.abs(b.state().forces.body.atk-base*1.2*1.02**3)<1e-9);
});
test('D1 wall absorbs, then breaks; fresh loadout restores durability for the next run only',()=>{
 const layout=[f('barricade')], wave=[row(0,1.8,'brute')];
 const b=make(layout,wave);run(b,60);
 assert.equal(entry(b).state,'BROKEN');assert.ok(entry(b).c.absorbed>0);
 assert.equal(b.command({kind:'facility',index:0,active:true}).reason,'broken');
 assert.equal(entry(make(layout,wave)).state,'READY');
});
for(const id of ['bell','infirmary'])test('D1 '+id+' returns actual eligible losses and never grants fresh troops',()=>{
 const b=make([f(id,{x:-4,level:3}),f('tower',{x:0,z:-5})],[row(0,2,'brute')]);
 run(b,250);assert.ok(entry(b).c.healed>0,JSON.stringify([entry(b),b.state().squad]));
 assert.equal(b.state().squad.ledger.gained,0);
 assert.equal(b.state().squad.ledger.healed,entry(b).c.healed);
 assert.ok(entry(b).c.healed<=b.state().squad.ledger.lost);
});

test('D1 limited Ward stops only the first fire loss and preserves independent cause charges',()=>{
 const stage={zones:[{def:'bzone:fire',x0:-2,x1:2,z0:-1,z1:4}]};
 const bare=make([],[],stage), ward=make([],[],stage);
 const ids=growth.bindings['relic:ward'];
 assert.ok(ward.command({kind:'setMods',add:ids.map(mod=>({mod,src:'relic:ward'}))}).ok);
 run(bare,39);run(ward,39);
 assert.ok(bare.state().squad.ledger.lost>1);
 assert.equal(bare.state().squad.ledger.lost-ward.state().squad.ledger.lost,1);
 const mods=ward.state().mods;
 assert.ok(!mods.some(m=>m.mod.endsWith('ward-fire')));
 assert.equal(mods.find(m=>m.mod.endsWith('ward-saw')).uses,2);
 assert.equal(mods.find(m=>m.mod.endsWith('ward-spit')).uses,1);
});
