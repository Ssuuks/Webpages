import assert from 'node:assert/strict';
import test from 'node:test';
import * as core from '../archived-pre-e07/core.js';
import {gunCurve, gunVal} from '../../assets/roster.js';
import {compileCombatCatalog,weaponDefinitions} from '../archived-pre-e07/catalog/combat-data.js';
import {createProjectiles} from '../archived-pre-e07/battle/projectiles.js';
import {turnContext} from '../archived-pre-e07/battle/turn-context.js';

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
 const {createModifierSlots}=await import('../archived-pre-e07/battle/slots.js');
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
 const {createOpponents}=await import('../archived-pre-e07/battle/opponents.js');
 const {battleBehaviors}=await import('../archived-pre-e07/catalog/combat-data.js');
 const alias={namespace:'opponent',id:'opponent:test-ranged',source:'fixture',data:{behavior:'ranged'}};
 const catalog=compileCombatCatalog([alias],'fixture');
 const opponents=createOpponents({opponentBehavior:battleBehaviors(catalog,'opponent')},{});
 const f={kind:'test-ranged',x:0};
 opponents.pushFoeByWind(f,1);
 assert.equal(f.x,0);
 opponents.pushFoeByWind({kind:'test-heavy',x:0},1);
});

test('B05: phase 06 invokes skill.cast once only when readiness admits the cast',async()=>{
 const {createModifierSlots}=await import('../archived-pre-e07/battle/slots.js');
 const casts=[];
 const slots=createModifierSlots([{slot:'skill.cast',ordinal:0,owner:'test',apply:(_,facts)=>casts.push(facts)}]);
 const s=core.newGame(core.prepareLevel(8),{start:48,hero:{id:'mungchi',lv:5}});
 const step=core.createLegacyBattleShell({}, {slots});
 step(s,{skill:true,dir:0});
 assert.deepEqual(casts,[]);
 s.hero.charge=1;
 step(s,{skill:true,dir:0});step(s,{skill:true,dir:0});
 assert.equal(casts.length,1);
 const {commands,...facts}=casts[0];
 assert.deepEqual(facts,{heroId:'mungchi',behavior:'charge-horn',duration:5,level:5});
 assert.deepEqual(Object.keys(commands),['extend']);
});

test('B04: hit modifier is active in parent projectile step but no registry leaks after return',async()=>{
 const {createModifierSlots}=await import('../archived-pre-e07/battle/slots.js');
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
 const {createHazards}=await import('../archived-pre-e07/battle/hazards.js');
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
 const {createModifierSlots}=await import('../archived-pre-e07/battle/slots.js');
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
 const {createHazards}=await import('../archived-pre-e07/battle/hazards.js');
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
 const {createModifierSlots}=await import('../archived-pre-e07/battle/slots.js');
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

test('B02: projectile.impact damage is a no-op after the base hit destroyed its target',async()=>{
 const {createModifierSlots}=await import('../archived-pre-e07/battle/slots.js');
 const facts=[],applied=[];
 const shell=core.createLegacyBattleShell({}, {slots:createModifierSlots([{slot:'projectile.impact',ordinal:0,owner:'test',apply:(_,f)=>{facts.push({kind:f.targetKind,alive:f.alive,hp:f.hp});applied.push(f.commands.damage(1));}}])});
 const lethal=core.newGame(core.prepareLevel(1),{start:48});
 lethal.foes=[{id:987,kind:'grunt',x:0,z:4,hp:5,max:5,r:.8,spd:0,awake:true,alive:true}];
 lethal.bullets=[{x:0,z:3.3,d:0,dmg:10,hm:1}];
 shell(lethal,{dir:0});
 assert.equal(lethal.ev.filter(e=>e.t==='kill').length,1);assert.equal(lethal.stats.kills,1);
 for(const [kind,prop] of [['crate',{kind:'crate',hp:1e-9,max:1,reward:{type:'men',v:50}}],['drum',{kind:'drum',hp:1e-9,max:5}]]){
  const s=core.newGame(core.prepareLevel(20),{start:120}),q=s.squad;
  s.props=[{id:99001,x0:q.x-1,x1:q.x+1,z:q.z+6,alive:true,hitT:-9,...prop}];s.bullets=[{x:q.x,z:q.z+5.7,d:0,dmg:10,hm:1}];s.foes=[];
  const control=core.restore(core.snapshot(s));
  shell(s,{dir:0});core.step(control,{dir:0});
  assert.deepEqual(s.ev,control.ev,kind);assert.equal(s.squad.n,control.squad.n,kind);
 }
 assert.deepEqual(facts,[{kind:'foe',alive:false,hp:0},{kind:'prop',alive:false,hp:0},{kind:'prop',alive:false,hp:0}]);
 assert.deepEqual(applied,[0,0,0]);
});
test('B02: provider damage on an overflow bullet keeps the 39.1 no-ammo-effect rule',async()=>{
 const {createModifierSlots}=await import('../archived-pre-e07/battle/slots.js');
 const make=hp=>{const s=core.newEndless({seed:781,start:300,build:2,unl:4,flame:true});Object.assign(s.endless.bld,{gt:'marksman',gl:{marksman:10}});s.endless.fx={acid:10,cure:5};
  s.foes=[{id:501,kind:'brute',x:s.squad.x,z:s.squad.z+4,hp,max:30,r:.8,spd:0,awake:true,alive:true}];
  s.bullets=[{x:s.squad.x,z:s.squad.z+3.3,d:0,dmg:10,base:10,hm:1,g:'m',thru:1,th:1}];return s;};
 let returned;
 const a=make(30);core.createLegacyBattleShell({}, {slots:createModifierSlots([{slot:'projectile.impact',ordinal:0,owner:'test',apply:(_,f)=>{assert.equal(f.first,false);returned=f.commands.damage(100);}}])})(a,{dir:0});
 const b=make(5);core.step(b,{dir:0});
 assert.equal(a.foes[0].alive,false);assert.equal(returned,20);
 assert.deepEqual(a.ev.map(e=>e.t),b.ev.map(e=>e.t));assert.equal(a.endless.cureN,b.endless.cureN);
});
test('B02: boss impact damage reports the bonus budget and the amount actually applied',async()=>{
 const {createModifierSlots}=await import('../archived-pre-e07/battle/slots.js');
 const s=core.newGame(core.prepareLevel(10),{start:300});
 for(let i=0;i<6000&&!(s.boss&&s.boss.hp>0&&s.bullets.length);i++)core.step(s,core.botInput(s));
 assert.ok(s.boss);
 const seen=[];
 const shell=core.createLegacyBattleShell({}, {slots:createModifierSlots([{slot:'projectile.impact',ordinal:0,owner:'test',apply:(_,f)=>{if(f.targetKind!=='boss')return;const hp=s.boss.hp;seen.push([f.budget,f.commands.damage(1000),hp-s.boss.hp,f.commands.damage(5)]);}}])});
 for(let i=0;i<60&&seen.length<3;i++)shell(s,{dir:0});
 assert.ok(seen.length>=3);
 for(const [budget,applied,drop,again] of seen){assert.equal(applied,Math.min(1000,budget));assert.ok(Math.abs(drop-applied)<1e-9);assert.equal(again,budget>1000?Math.min(5,budget-1000):0);}
});
test('B05/P01: projected support metadata is validated on admission and restore for every actor ID',()=>{
 const base=core.newGame(core.prepareLevel(1),{start:60,pets:[{id:'mungchi',lv:10}]});
 for(const forged of [{projectedSupport:{effect:'rally',params:{}},projectedChance:1},{projectedSupport:{effect:'bogus',params:{}},projectedChance:.5},{projectedChance:7}]){
  const snap=core.snapshot(base);Object.assign(snap.pet,forged);
  const restored=core.restore(snap);
  assert.equal(restored.pet,undefined,JSON.stringify(forged));
 }
 const ok=core.snapshot(base);Object.assign(ok.pet,{projectedSupport:{effect:'rally',params:{mul:1.3}},projectedChance:.6});
 assert.equal(core.restore(ok).pet.id,'mungchi');
 assert.equal(core.newGame(core.prepareLevel(1),{pets:[{id:'mungchi',lv:10,chance:.5,support:{effect:'rally',params:{}}}]}).pet,undefined);
 assert.equal(core.newGame(core.prepareLevel(1),{pets:[{id:'mungchi',lv:10}]}).pet.id,'mungchi');
});

// Engine modules wired with only the named rules/ports a case needs; any other port is an inert stub.
async function bareOpponents(rules,ports){
 const {createOpponents}=await import('../archived-pre-e07/battle/opponents.js');
 const stub=(known)=>new Proxy(known,{get:(o,k)=>k in o?o[k]:(()=>undefined)});
 return createOpponents(new Proxy(rules,{get:(o,k)=>o[k]}),stub(ports));
}

test('B04/R04: a new elite ID runs the Catalog behavior it names, not a legacy ID branch',async()=>{
 const {battleBehaviors}=await import('../archived-pre-e07/catalog/combat-data.js');
 const {TRAP3}=await import('../../assets/catalog/combat-tuning.js');
 const catalog=compileCombatCatalog([{namespace:'elite',id:'elite:glacier',source:'fixture',data:{behavior:'freeze'}},
  {namespace:'elite',id:'elite:digger',source:'fixture',data:{behavior:'burrow'}}],'fixture');
 const eliteBehavior=battleBehaviors(catalog,'elite');
 const opponents=await bareOpponents({eliteBehavior,TRAP3},{runBattleSlot:(s,slot,v)=>v});
 const s={t:1,foes:[],squad:{z:0}};
 const glacier={id:1,kind:'grunt',elite:'glacier',hp:100,max:100,alive:true,x:0,z:10};
 opponents.hitFoe(s,glacier,10,'gun');
 assert.equal(glacier.hp,100-10*TRAP3.ice.gun);
 const plain={id:2,kind:'grunt',elite:'ice',hp:100,max:100,alive:true,x:0,z:10};
 opponents.hitFoe(s,plain,10,'gun');
 assert.equal(plain.hp,90,'a legacy ID absent from the Catalog has no behavior');
 const digger={id:3,kind:'grunt',elite:'digger',hp:100,max:100,alive:true,x:0,z:10};
 assert.equal(opponents.hitFoe(s,digger,10,'gun'),false);
 assert.equal(digger.hp,100,'a buried burrow elite ignores non-blast hits');
});

test('B04/R05: a new boss pattern ID runs its Catalog behavior and keeps its own cooldown/cue key',async()=>{
 const {battleBehaviors}=await import('../archived-pre-e07/catalog/combat-data.js');
 const {BOSS_PAT,BUILD}=await import('../../assets/roster.js');
 const catalog=compileCombatCatalog([{namespace:'bossPattern',id:'bossPattern:storm',source:'fixture',data:{behavior:'barrage'}}],'fixture');
 const bossPatternBehavior=battleBehaviors(catalog,'bossPattern');
 const events=[];
 const opponents=await bareOpponents({bossPatternBehavior,basePattern:()=>undefined,BOSS_PAT:{...BOSS_PAT,storm:{...BOSS_PAT.volley,n:2,name:'storm',text:()=>'storm'}},BUILD,BOSS_PAT_UPTEXT:{}},
  {emit:(s,e)=>events.push(e),bossChill:()=>1,rageCd:()=>1,patFree:()=>true,upOf:(b,k)=>b.up[k]|0,
   patOn:(b,kind)=>b.pat.some(k=>bossPatternBehavior(k)===kind)});
 const b={pat:['storm'],all:['storm'],up:{storm:0},pcd:{storm:0},seen:[],slamCd:5,t:3,x:0,z:40,hp:100,max:100};
 opponents.bossPatUpdate({t:3,squad:{x:0,z:0,vx:0,vz:0,n:10},spits:[],foes:[]},1,b);
 assert.deepEqual(b.vol,{n:2,t:0});
 assert.equal(b.pcd.storm,Math.max(BOSS_PAT.volley.cd*BUILD.bossPat.cdFloor,BOSS_PAT.volley.cd));
 assert.deepEqual(events.map(e=>[e.t,e.k]),[['bossPat','storm']]);
});

test('B02–B05: battle engine modules carry no elite or boss-pattern content-ID branch',async()=>{
 const {readFile}=await import('node:fs/promises');
 for(const file of ['projectiles','hazards','opponents','kits']){
  const text=await readFile(new URL(`../archived-pre-e07/battle/${file}.js`,import.meta.url),'utf8');
  assert.doesNotMatch(text,/\.elite\s*[!=]==?\s*'/,file+': elite ID comparison');
  assert.doesNotMatch(text,/patOn\([^)]*'(volley|charge|line|wide|double|drumroll|firespray)'|BOSS_PAT\.\w|pcd\.\w|upOf\(b, '/,file+': boss pattern ID branch');
  assert.doesNotMatch(text,/\.k\s*[!=]==?\s*'|spLv\([^)]*'|hasSp\(/,file+': special-unit ID branch');
  assert.doesNotMatch(text,/\.id\s*[!=]==?\s*'|heroV\(s, '|HEROES\.(mungchi|bori|nabi|fox|penguin|cat|sprite|newt|puppy)\b/,file+': hero ID branch or kit-key literal');
 }
});

test('B05/R07: special-unit level queries resolve Catalog behaviors, so a new special ID counts',async()=>{
 const {createKits}=await import('../archived-pre-e07/battle/kits.js');
 const {battleBehaviors}=await import('../archived-pre-e07/catalog/combat-data.js');
 const catalog=compileCombatCatalog([{namespace:'special',id:'special:hawk',source:'fixture',data:{behavior:'marksman'}}],'fixture');
 const stub=(known)=>new Proxy(known,{get:(o,k)=>k in o?o[k]:(()=>undefined)});
 const kits=createKits(new Proxy({specialBehavior:battleBehaviors(catalog,'special')},{get:(o,k)=>o[k]}),stub({}));
 assert.equal(kits.spLvBy({sp:[{k:'medic',lv:3},{k:'hawk',lv:4}]},'marksman'),4);
 assert.equal(kits.spLvBy({sp:[{k:'sniper',lv:4}]},'marksman'),0,'a legacy ID absent from the Catalog is not a marksman');
});

test('B05/R07: a new actor ID on a Catalog kit gets that kit\'s passives (penguin range, horn pump)',()=>{
 const reach=(id,kit,stat)=>{
  const hero={id,level:5,kitId:'lead-kit:'+kit,stat,star:1,startingChargeFloor:0,cooldownBase:20,cooldownMultiplier:1,durationBase:7,skillRef:{kitId:'lead-kit:'+kit,slot:'active'}};
  const s=core.newGame(core.prepareLevel(8),{projectedLoadout:{mode:'campaign',hero,supports:[],resonance:{},start:48,fire:2,ammo:null,gun:null}});
  let far=0;
  for(let i=0;i<120;i++){core.step(s,{dir:0});for(const b of s.bullets)far=Math.max(far,b.z-s.squad.z);}
  return far;
 };
 const penguin={range:1.3,shell:2};
 assert.ok(reach('mate:aurora','penguin',penguin)>reach('mate:aurora','cat',{paper:0.5})*1.2);
 assert.equal(reach('mate:aurora','penguin',penguin),reach('mate:penguin','penguin',penguin));
});

test('B03–B05 action slots: bounded owner commands only, expiring when the slot returns',async()=>{
 const {createModifierSlots}=await import('../archived-pre-e07/battle/slots.js');
 const kept={};
 const reg=(slot,apply)=>({slot,ordinal:0,owner:'test',apply:(_,facts)=>{assert.ok(Object.isFrozen(facts)&&Object.isFrozen(facts.commands));kept[slot]=facts.commands;return apply(facts);}});
 // skill.cast: extend lengthens only this cast and is capped at the starting duration
 const s=core.newGame(core.prepareLevel(8),{start:48,hero:{id:'mungchi',lv:5}});
 s.hero.charge=1;
 core.createLegacyBattleShell({},{slots:createModifierSlots([reg('skill.cast',f=>{assert.equal(f.commands.extend(2),2);assert.equal(f.commands.extend(9),3);assert.throws(()=>f.commands.extend(-1),/invalid skill extension/);})])})(s,{skill:true,dir:0});
 assert.equal(s.hero.T,10);
 assert.ok(s.hero.act>9.9);
 assert.throws(()=>kept['skill.cast'].extend(1),/expired skill cast command/);
 // special.update: haste never drives a cooldown below zero
 const sp=core.newGame(core.prepareLevel(8),{start:48});
 sp.squad.sp=[{k:'sniper',lv:1,cd:5},{k:'medic',lv:1,cd:0.2}];
 core.createLegacyBattleShell({},{slots:createModifierSlots([reg('special.update',f=>{assert.equal(f.count,2);f.commands.haste(1);})])})(sp,{dir:0});
 assert.ok(Math.abs(sp.squad.sp[0].cd-(4-1/60))<1e-12,'5 s cooldown: haste 1 s, then one tick');
 assert.equal(sp.squad.sp[1].cd,1,'0.2 s cooldown floors at 0, so the special acts this tick');
 assert.throws(()=>kept['special.update'].haste(1),/expired special update command/);
});

test('B03: hazard.hit spare withholds part of a saw loss, never more than the pending loss',async()=>{
 const {createHazards}=await import('../archived-pre-e07/battle/hazards.js');
 const {createModifierSlots}=await import('../archived-pre-e07/battle/slots.js');
 const {turnContext}=await import('../archived-pre-e07/battle/turn-context.js');
 const losses=[];
 const stub=(known)=>new Proxy(known,{get:(o,k)=>k in o?o[k]:(()=>undefined)});
 const hz=createHazards(new Proxy({PHYS:{saw:0},SAW2:{bite:0.1,flat:0,rate:0},SAW_HD:1,RELICS:{}},{get:(o,k)=>o[k]}),
  stub({physOf:()=>({}),lose:(s,k)=>losses.push(k),accrueLoss:()=>0,wardBlock:()=>false,bldOf:()=>({}),hitHalf:()=>1,touches:()=>true,emit:()=>{}}));
 const s={t:0,squad:{x:0,z:0,n:50},saws:[{id:7,x:0,z:0,xa:-1,xb:1,dir:1,spd:0,w:1}],endless:{bld:{}}};
 turnContext(s).slots=createModifierSlots([{slot:'hazard.hit',ordinal:0,owner:'test',apply:(_,f)=>{
  assert.deepEqual([f.kind,f.phase,f.id,f.count],['saw','bite',7,5]);
  assert.equal(f.commands.spare(2),2);assert.equal(f.commands.spare(9),3);assert.throws(()=>f.commands.spare(0.5),/invalid hazard spare/);
 }}]);
 hz.sawsUpdate(s,1);
 assert.deepEqual(losses,[0]);
});

test('B04: boss.pattern delay only pushes back active pattern cooldowns',async()=>{
 const {battleBehaviors,compileCombatCatalog:compile}=await import('../archived-pre-e07/catalog/combat-data.js');
 const {BOSS_PAT,BUILD}=await import('../../assets/roster.js');
 const {createModifierSlots}=await import('../archived-pre-e07/battle/slots.js');
 const {turnContext}=await import('../archived-pre-e07/battle/turn-context.js');
 const bossPatternBehavior=battleBehaviors(compile(),'bossPattern');
 const opponents=await bareOpponents({bossPatternBehavior,basePattern:()=>undefined,BOSS_PAT,BUILD,BOSS_PAT_UPTEXT:{}},
  {bossChill:()=>1,rageCd:()=>1,patFree:()=>false,upOf:()=>0,patOn:()=>false});
 const s={t:3,squad:{x:0,z:0,vx:0,vz:0,n:10},spits:[],foes:[]};
 turnContext(s).slots=createModifierSlots([{slot:'boss.pattern',ordinal:0,owner:'test',apply:(_,f)=>{
  assert.deepEqual(f.patterns,['volley']);assert.throws(()=>f.commands.delay(Infinity),/invalid boss pattern delay/);f.commands.delay(2);
 }}]);
 const b={pat:['volley'],all:['volley','line'],up:{},pcd:{volley:1,line:4},seen:[],slamCd:5,t:3,x:0,z:40,hp:100,max:100};
 opponents.bossPatUpdate(s,1,b);
 assert.ok(Math.abs(b.pcd.volley-(3-1/60))<1e-9);
 assert.equal(b.pcd.line,4);
});
