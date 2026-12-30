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
const make=(facilities,foes=[],additionalStage={},mode={win:'none'})=>createBattle({content:c,config:{
  seed:42,runId:'d1',squad:'bsquad:main',mode,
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
test('D1 offensive facility coefficients and rank scale are separate from utility and durability',()=>{
  const ids=['tower','mg_tower','mortar','barricade','bell','infirmary','lamp','magazine'];
  const get=(lv,n)=>createBattle({content:c,config:{seed:42,runId:'d1-attack-rank',squad:'bsquad:main',mode:{win:'none'},initial:{troops:n,cap:9999},
    stage:{speed:0,rows:[],foes:[],props:[],window:{ahead:90,back:4}},loadout:{specials:[],facilities:ids.map((id,i)=>f(id,{x:i-4,level:lv})),specialCap:4}}}).state().raidFac.list;
  const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,a+' != '+b);
  for(const n of [10,100,300]){
    const one=get(1,n),three=get(3,n);
    for(const [i,rate,floor] of [[0,1.5,4],[1,.04,1],[2,.24,12]]){
      near(one[i].atk,Math.max(floor,n*rate));near(three[i].atk,one[i].atk*1.2);
    }
    near(three[3].durMax,one[3].durMax*1.6);
    for(let i=3;i<ids.length;i++)near(three[i].atk,one[i].atk*1.5);
    assert.equal(three[5].budget,Math.ceil(.16*n*1.5)); // same utility recovery budget
  }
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
// APPROVED-DIFF 2026-12-29(사용자: 바리케이드를 의미 있게, 뚫는 동안 못 들어오게): 바리케이드는 손실을 대신 받지 않고 길을 막는다.
const LINE={win:'none',kind:'defense',breach:{limit:99,depth:2}};
const zs=b=>b.state().foes.active.map(f=>b.l2view().entity(f.l2).z);
test('D1 wall holds walkers off until they tear it down; fresh loadout restores durability for the next run only',()=>{
 const layout=[f('barricade',{z:7.5})], wave=[0,1,2,3].map(i=>row(i*1.6-2.4,12,'brute'));
 const b=make(layout,wave,{},LINE);let held=0;
 for(let i=0;i<60*40&&entry(b).state==='READY'&&zs(b).length;i++){b.step({dir:0});if(entry(b).state==='READY'){held++;assert.ok(zs(b).every(z=>z>7.5),'behind the wall while it stands');assert.equal(b.state().squad.ledger.lost,0);}}
 assert.ok(entry(b).c.absorbed>0&&held>60);
 const weak=make([f('barricade',{z:7.5,durability:8})],wave,{},LINE);for(let i=0;i<900&&!(zs(weak).some(z=>z<7)||weak.state().squad.ledger.lost>0);i++)weak.step({dir:0});
 assert.equal(entry(weak).state,'BROKEN');assert.equal(entry(weak).broke.why,'absorb');assert.equal(entry(weak).c.absorbed,8);
 assert.ok(zs(weak).some(z=>z<7)||weak.state().squad.ledger.lost>0,'they come through once it is down');
 assert.equal(weak.command({kind:'facility',index:0,active:true}).reason,'broken');
 assert.equal(entry(make(layout,wave,{},LINE)).state,'READY');
});
test('D1 wall: leaping and burrowing foes pass it, and a save in the middle of tearing replays the same',()=>{
 const past=foe=>{const b=make([f('barricade',{z:7.5})],[row(0,14,foe)],{},LINE);for(let i=0;i<60*12&&!b.result();i++){b.step({dir:0});if(zs(b).some(z=>z<7)||b.state().squad.ledger.lost>0)return entry(b).state==='READY';}return false;};
 assert.ok(past('leap'),'leap');
 const b=make([f('barricade',{z:7.5})],[row(-1,10,'brute'),row(1,10,'grunt')],{},LINE);
 while(!(entry(b).wear>0))b.step({dir:0});
 const r=restoreBattle({content:c,checkpoint:structuredClone(b.checkpoint())});run(b,120);run(r,120);assert.equal(r.digest(),b.digest());
});
test('D1 every integral wall-wear boundary remains a valid engine checkpoint',()=>{
 for(const foe of ['brute','cart','healer','firez']){
  const b=make([f('barricade',{z:7.5,durability:1000})],[{...row(4.4,12,foe),hp:100000}],{},LINE);
  let absorbed=0, checked=0;
  for(let i=0;i<600&&!b.result();i++){
   b.step({dir:0});
   const e=entry(b);assert.ok(e.wear===undefined||e.wear>=0&&e.wear<1,foe+' '+i+' '+e.wear);
   if(e.c.absorbed!==absorbed){absorbed=e.c.absorbed;checked++;
    const r=restoreBattle({content:c,checkpoint:structuredClone(b.checkpoint())});
    assert.equal(r.digest(),b.digest(),foe+' '+i);
   }
   if(checked>=4)break;
  }
  assert.ok(checked>=4,foe+' did not tear the wall');
 }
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
