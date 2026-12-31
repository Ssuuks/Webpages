import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createProductBattleContent,productBindings,projectWeaponModifiers,projectComboModifiers,productCombos,productRequiredAhead,planScopedBattleSupply,productContentDescriptions,bodyWeaponId} from '../../assets/battle/product.js';
import {createBattle,restoreBattle} from '../../assets/battle/runtime.js';
import {createL2Session} from '../../assets/battle/l2/engine.js';
import {createSquad,addSpecial,applyLossUnit} from '../../assets/battle/squad.js';
import {createRng,rand} from '../../assets/kernel/rng.js';
import {AFFINITY_ID} from '../../assets/catalog/battle-common.js';
import {MAX_RIDERS} from '../../assets/battle/l2/contracts.js';
import {attackSourceMatches} from '../../assets/battle/content.js';
import {unitSpec} from '../ar-cd-e01/fixtures.mjs';
const C=await createProductBattleContent();
const file=name=>readFileSync(new URL('../../work/combat-design/'+name+'.md',import.meta.url),'utf8');
const wave=Array.from({length:22},(_,i)=>({def:'bfoe:thief',z:4+Math.floor(i/2)*0.35,x:(i%2===0?1:-1)*(1.8+(i%3)*0.5),at:0.1+i*0.82}));
// For a candidate-heavy stage g2 can replace props/spawn rows; this bound includes all allowed content reach.
const skeleton={
 rows:[{z:3,cells:[{op:'add',value:10,x0:-5.5,x1:5.5,shot:{per:10,step:1,cap:20}}]}],
 foes:C.battle.list('bfoe').map((x,i)=>({def:x.id,x:0,z:8+i})),
 props:C.battle.list('bprop').map((x,i)=>({def:x.id,x:0,z:18+i})),
};
const make=({hero,supports=[],specials=[],facilities=[],ammo=[],kitMode='attack',referenceTroops=100,seed=25,stage={},withCombo=true,start=90,initialKitLevel=1}={})=>{
 const more={
   ...(hero?{hero:'bhero:'+hero}:{}),
   supports:supports.map(x=>'bsupport:'+x),specials:specials.map(x=>'bspecial:'+x),facilities,specialCap:4,kitMode,referenceTroops,
   kitLevels:Object.fromEntries([...(hero?['bhero:'+hero]:[]),...supports.map(x=>'bsupport:'+x)].map(x=>[x,initialKitLevel])),
 };
 const b=createBattle({content:C,config:{runId:'product',seed,squad:'bsquad:main',mode:{win:'none'},
   stage:{rows:[],foes:wave,props:[],speed:0,window:{ahead:120,back:6},...stage},loadout:more}});
 const mods=['bmod:ally-saw-special-guard',...projectWeaponModifiers({weapon:'rifle',ammo}),
   ...(withCombo?projectComboModifiers({ammo,specials:more.specials,hero:more.hero}):[])];
 assert.equal(b.command({kind:'setMods',add:[...new Set(mods)].map(mod=>({mod,src:'entry:fixture'}))}).ok,true);
 if(start)assert.equal(b.command({kind:'grantTroops',n:start}).ok,true);
 return b;
};
const run=(b,n,skill=true)=>{let mod=0,casts=0;for(let i=0;i<n&&!b.result();i++){
 b.step({dir:0,skill});for(const c of b.cues()){if(c.kind==='modOn')mod++;if(c.kind==='allied'&&c.what==='skill'&&c.ok)casts++;}
 }return{mod,casts};};
const unit=(bt,key)=>bt.state().forces.sources.find(x=>x.def==='bspecial:'+key);
const attacks=(bt,x)=>bt.l2view().ledger()[x.l2]?.damage??0;
const heroAtk=bt=>bt.state().forces.hero.atk;
test('T 237 unique inventory rows and 12 FOE §5 candidates, no count reduction',()=>{
  const wb=[...file('CD-E06-WORKBOARD').matchAll(/^\| (\S+) \| (A|B|C|D1|D2) \| /gm)];
  const counts={}; for(const [,id,key] of wb){const part=key==='A'||key==='B'?'AB':key;counts[part]=(counts[part]??0)+1;assert.ok(id.includes(':'));}
  assert.deepEqual(counts,{AB:32,C:48,D1:89,D2:68});assert.equal(new Set(wb.map(m=>m[1])).size,237);
  const docs=Object.fromEntries(Object.keys(counts).map(k=>[k,file('CD-E06-'+k+'-RESULT')]));
  for(const [,id,p] of wb)assert.ok(docs[p==='A'||p==='B'?'AB':p].includes('| '+id+' |'),'untraced '+id);
  const board=readFileSync(new URL('../../work/base-remaster/FOE-BOARD.md',import.meta.url),'utf8');
  const section=board.split('## 5.2 ')[1].split('## 6. ')[0];
  const candidates=[...section.matchAll(/\| (\w+:\S+) \/ (?:T, )?G01/g)].map(m=>m[1]);
  assert.equal(candidates.length,12);
  for(const id of candidates){const [ns]=id.split(':');assert.ok(C.battle.get(ns,id),id);}
});
test('T product identity, bindings, global lookahead max and actual narrow-stage refusal',async()=>{
  const copy=await createProductBattleContent();
  assert.deepEqual(copy.identity,C.identity);
  for(const ids of Object.values(productBindings))for(const id of ids){
    const [ns]=id.split(':');assert.ok((ns.startsWith('l2')?C.l2:C.battle).get(ns,id),id);
  }
  const front=15,bound=productRequiredAhead(C,skeleton,{facilityMaxZ:front});
  assert.ok(bound>=82&&bound<=120,bound);
  const b=make({hero:'nabi',supports:['bori','eutteum','cat'],specials:['sniper','rocket','flame'],facilities:[{def:'bfacility:magazine',x:3.9,z:15}],
    stage:{window:{ahead:bound,back:4}}});
  assert.equal(b.command({kind:'setWeapon',weapon:'bweapon:rifle'}).ok,true);
  assert.throws(()=>make({facilities:[{def:'bfacility:magazine',x:3.9,z:15}],stage:{window:{ahead:30,back:4}}}),/required/);
});

test('T assassination: support fire and exclusive sniper ammo contribute; real boss takes damage',(t)=>{
 const base={hero:'nabi',specials:['sniper'],ammo:[{id:'rapid'}]};
 const b=make(base), h=make({...base,supports:['fox','penguin','eutteum']});
 const s=unit(h,'sniper'); assert.ok(h.l2view().slots(s.l2)[0].riders.includes('l2effect:ally-knockback'));
 assert.ok(heroAtk(h)>heroAtk(b));
 for(const x of [b,h])assert.ok(x.command({kind:'enterArena',boss:'bboss:desert',x:1,dz:22}).ok);
 run(b,450);run(h,450);
 const damage=x=>x.state().stats.damage;
 assert.ok(attacks(h,s)>0);assert.ok(h.facts().boss.hp<1);assert.equal(h.facts().boss.down,true,'lethal boss damage and kill must settle without stagger crash');t.diagnostic(JSON.stringify({base:damage(b),build:damage(h)}));
});
test('T area fire: projectile and combo arc, support stays effect only',(t)=>{
 const b=make({hero:'penguin',supports:['fox','cat','eutteum'],specials:['rocket'],ammo:[{id:'burst'},{id:'shock'}],initialKitLevel:8});
 const r=unit(b,'rocket'), slot=b.l2view().slots(r.l2)[0];
 assert.ok(slot.riders.includes('l2effect:var-shock-one'));
 const stats=run(b,1140);
 assert.ok(attacks(b,r)>0);assert.ok(stats.casts>0);assert.ok(b.l2view().ledger()[r.l2].byAbility['l2ability:var-shock-one-pulse']?.damage>0);
 t.diagnostic(JSON.stringify({rocket:attacks(b,r),casts:stats.casts}));
});
test('T specialists: Newt increases all attack specialists and keeps distinct source state',(t)=>{
 const base={hero:'newt',specials:['sniper','rocket','flame']};
 const b=make(base),s=make({...base,supports:['nabi','bori','penguin']});
 const start=unit(s,'sniper').atk;assert.ok(start>unit(b,'sniper').atk);
 run(s,1090);
 for(const key of base.specials){const r=unit(s,key);assert.ok(r.atk>1);assert.ok(r.spd>1);assert.ok(attacks(s,r)>0);}
 t.diagnostic(JSON.stringify(s.state().forces.sources.map(e=>[e.def,e.atk,e.spd])));
});
test('T fortress ties real facility output to attack/defense kit, not product loadout policy',(t)=>{
 const f=[{def:'bfacility:tower',x:2,z:0,level:2},{def:'bfacility:infirmary',x:-2,z:-3}];
 const x={hero:'cat',supports:['newt','penguin','bori'],specials:['medic'],facilities:f};
 const a=make(x),d=make({...x,kitMode:'defense'});assert.ok(d.state().raidFac.list[0].atk>a.state().raidFac.list[0].atk);
 run(d,1000);assert.ok(d.state().raidFac.list[0].c.damage>0);
 assert.ok(d.state().mods.some(x=>x.mod==='bmod:ally-cat-siege'));t.diagnostic(JSON.stringify(d.state().raidFac.list.map(e=>[e.def,e.atk,e.c.damage])));
});
test('T survival: Medic role-targeted buff and Bori heal only real losses',(t)=>{
 const x={hero:'bori',specials:['medic'],stage:{foes:[{def:'bfoe:brute',x:0,z:1}]}};
 const a=make({...x,hero:undefined}),b=make({...x,supports:['sprite','newt','cat']});
 assert.ok(unit(b,'medic').atk>unit(a,'medic').atk);
 const before=b.state().squad.ledger.gained;
 run(a,180);run(b,180);
 assert.ok(b.state().squad.ledger.healed>0);assert.ok(b.state().squad.ledger.healed<=b.state().squad.ledger.lost);
 assert.equal(b.state().squad.ledger.gained,before);
 t.diagnostic(JSON.stringify({bare:a.state().squad.ledger.healed,build:b.state().squad.ledger.healed}));
});
test('T approach: production Eutteum role, exclusive rider dedup and fast runner can still approach',(t)=>{
 const stage={foes:[{def:'bfoe:runner',x:4,z:32}],window:{ahead:120,back:6}};
 const x={hero:'eutteum',supports:['nabi','sprite','newt'],specials:['rocket'],ammo:[{id:'frost'},{id:'rapid'}],stage,kitMode:'defense'};
 const b=make(x), shot=b.l2view().slots(b.state().forces.body.l2)[0];
 assert.equal(shot.riders.filter(x=>x==='l2effect:ally-knockback').length,1);
 assert.equal(b.command({kind:'setMods',add:[{mod:'bmod:ally-eutteum-knockback',src:'offer'}]}).reason,'kit-only-mod');
 // CD-BAL AI: the runner now cuts into the fire lane, so it may die before tick 100; track its last live position.
 const id=b.state().foes.active[0].l2; let distance=32;
 for(let i=0;i<100;i++){run(b,1);const e=b.l2view().entity(id);if(e?.alive===false||!e)break;distance=e.z;}
 assert.ok(distance<32);
 t.diagnostic(JSON.stringify({start:32,lastLiveZ:distance}));
});
test('T toxic: Iseul DOT plus flame and acid are not a separate elemental system',(t)=>{
 const x={hero:'sprite',supports:['fox','nabi','eutteum'],specials:['flame'],ammo:[{id:'acid'}]};
 const b=make(x);run(b,1250);
 const h=b.state().forces.hero.l2,log=b.l2view().ledger()[h];
 assert.ok(attacks(b,unit(b,'flame'))>0);assert.ok(log.statusDamage>0);
 t.diagnostic(JSON.stringify({heroDot:log.statusDamage,flame:attacks(b,unit(b,'flame'))}));
});
test('T large troop build: reinforcement is a share of the troops now, 짤랑 support leaves it alone; restore does not reapply',(t)=>{
 const x={hero:'click',supports:['puppy','penguin','cat'],referenceTroops:100,stage:{foes:[]}};
 const a=make({...x,start:0}),b=make({...x,start:350});const before=[a.state().squad.n,b.state().squad.n];
 run(a,1280,false);run(b,1280,false);
 run(a,1);run(b,1);const delta=[a.state().squad.n-before[0],b.state().squad.n-before[1]];
 assert.equal(delta[0],1,'at least one');assert.equal(delta[1],Math.floor(before[1]*0.08),'8% of the troops, crates only for the support');
 const r=restoreBattle({content:C,checkpoint:structuredClone(b.checkpoint())});
 run(b,90);run(r,90);assert.equal(r.digest(),b.digest());t.diagnostic(JSON.stringify({delta}));
});
test('T skill-focused: 방울 charges faster and 쪽지 amplifies it once from the original strength',(t)=>{
 const x={hero:'mungchi',stage:{foes:[]},ammo:[{id:'rapid'}]};
 const rate=supports=>{const b=make({...x,supports}),from=b.facts().hero.charge;run(b,300,false);return b.facts().hero.charge-from;};
 const plain=rate([]),penguin=rate(['penguin']),both=rate(['penguin','cat']);
 assert.ok(Math.abs(penguin/plain-1.15)<1e-6);assert.ok(Math.abs(both/plain-(1+0.15*1.325))<1e-6);t.diagnostic(JSON.stringify({plain,penguin,both}));
});

for(const h of ['mungchi','fox','nabi','penguin','sprite'])test('T actual production active deals damage: '+h,()=>{
 const x=['mungchi','fox'].includes(h)?0.8:2.3;
 const b=make({hero:h,stage:{foes:[{def:'bfoe:brute',x,z:2.7,at:23.01}]},start:0});
 run(b,1380,false);
 const hId=b.state().forces.hero.l2;
 run(b,100);
 const key='l2ability:ally-hero-'+h, fire=b.l2view().ledger()[hId]?.byAbility?.[key];
 assert.ok(fire?.activations>0&&fire.damage>0,JSON.stringify({key,fire}));
});
test('T Bori active heals newly incurred actual losses without creating troops',()=>{
 const b=make({hero:'bori',stage:{foes:[{def:'bfoe:brute',x:0,z:0.5,at:23.01}]},start:0});
 run(b,1380,false);
 assert.equal(b.state().squad.ledger.healed,0);
 const id=b.state().forces.hero.l2;
 run(b,1);
 assert.ok(b.state().squad.ledger.lost>0);assert.ok(b.state().squad.ledger.healed>0);
 assert.ok(b.l2view().ledger()[id].byAbility['l2ability:ally-hero-bori'].portHealing>0);
 assert.equal(b.state().squad.ledger.gained,0);
});
test('T Cat attack kit actually changes the next gate and removes an untriggered hazard',()=>{
 const stage={foes:[],rows:[{z:7,cells:[{op:'add',value:2,x0:3.5,x1:5,shot:{per:1000000,step:1,cap:8}}]}],
  props:[{def:'bprop:mine',x:-3,z:10}]};
 const b=make({hero:'cat',stage,start:0});
 run(b,1380,false);
 assert.equal(b.state().field.gates[0].v,2);
 const mine=b.state().field.props[0];assert.equal(mine.def,'bprop:mine');
 run(b,1);
 assert.equal(b.state().field.gates[0].v,8);
 assert.equal(b.state().field.props.length,0);
 assert.deepEqual(b.cues().filter(c=>c.kind==='fieldAction').map(c=>c.field),['gatePull','pathGuard']);
});

test('B1 production execute and knockback riders exclude moving props, without changing ordinary damage',()=>{
  const hit=(def,rider,seed,hp)=>{
    const s=createL2Session({catalog:C.l2,affinity:AFFINITY_ID,seed});
    const d=C.battle.require('bfoe',def).data;
    const src=s.spawn(unitSpec({label:'squad',team:'ally',x:0,z:0,attack:0.1,abilities:[{ability:'l2ability:c-bite',auto:false,riders:[rider]}]}));
    const t=s.spawn(unitSpec({label:d.targetLabel??'foe',defense:d.defense,x:0,z:1,hp,maxHp:100}));
    assert.ok(s.activate(src,'l2ability:c-bite',{targetId:t}).ok);
    return {e:s.entity(t),events:s.drainEvents()};
  };
  assert.equal(hit('bfoe:grunt','l2effect:ally-execute',1,8).e.alive,false);
  const drum=hit('bfoe:rolling-drum','l2effect:ally-execute',1,8).e;
  assert.ok(drum.alive&&drum.hp<8);
  let moved=0;
  for(let seed=1;seed<=32;seed++){
    if(hit('bfoe:grunt','l2effect:ally-knockback',seed,100).events.some(e=>e.type==='displace'))moved++;
    assert.ok(!hit('bfoe:rolling-drum','l2effect:ally-knockback',seed,100).events.some(e=>e.type==='displace'));
  }
  assert.ok(moved>0);
});

const E=(ns,key)=>'l2effect:'+ns+'-'+key;
const stageEmpty={foes:[],rows:[],props:[],speed:0,window:{ahead:120,back:6}};
const grant=(b,ids)=>assert.ok(b.command({kind:'setMods',add:ids.flatMap(src=>productBindings[src].map(mod=>({mod,src})))}).ok);
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-7,JSON.stringify({actual,expected}));
const targetSpec=({definitionId='bfoe:grunt',label='foe',defense='human',tier=1,tags=[],hp=1000}={})=>
 unitSpec({label,defense,x:0,z:1,hp,maxHp:hp,targetMeta:{definitionId,tier,tags}});
const makeL2=seed=>createL2Session({catalog:C.l2,affinity:AFFINITY_ID,seed});
const bite=(s,t,id,attack=10)=>{
 const src=s.spawn(unitSpec({label:'squad',team:'ally',x:0,z:0,attack,
    abilities:[{ability:'l2ability:c-bite',auto:false,riders:id?[id]:[]}]}));
 assert.ok(s.activate(src,'l2ability:c-bite',{targetId:t}).ok);
 return src;
};
const hp=(s,t)=>s.entity(t).hp;
const damage=(victim,rider,status)=>{
 const s=makeL2(1),t=s.spawn(targetSpec(victim));
 if(status)bite(s,t,status);
 const from=hp(s,t); bite(s,t,rider);
 return from-hp(s,t);
};

test('E06-B2/C production impact: AP, rifle focus and Sniper hunt do not leak to other targets',()=>{
 const samples=[
  [{definitionId:'bfoe:grunt'},[0,0,0]],
  [{definitionId:'bfoe:shield',defense:'shield',tier:3},[.35,0,.65]],
  [{definitionId:'bprop:door',label:'prop',defense:'building'},[.35,0,0]],
  [{definitionId:'bfoe:rolling-drum',label:'prop',defense:'building',tier:2},[0,0,0]],
  [{definitionId:'bfoe:brute',defense:'large',tier:3},[0,.35,.65]],
  [{definitionId:'bfoe:spit',tier:2},[0,0,.65]],
  [{definitionId:'bboss:city',label:'boss',tier:5},[0,.35,.65]],
 ];
 for(const [victim,bonus] of samples){
   const base=damage(victim);assert.ok(base>0);
   [E('growth','ap'),E('var','rifle-focus'),E('var','sniper-hunt')].forEach((r,i)=>near(damage(victim,r)/base,1+bonus[i]));
 }
 const b=make({specials:['sniper','medic','rocket','flame'],stage:stageEmpty});
 grant(b,['relic:ap','enh:rifle.legend','relic:cryo','relic:resonator']);
 const riders=who=>b.l2view().slots(who.l2)[0].riders;
 assert.ok(riders(b.state().forces.body).includes(E('growth','ap')));
 assert.ok(riders(b.state().forces.body).includes(E('var','rifle-focus')));
 for(const id of ['sniper','rocket','flame']){
  assert.ok(riders(unit(b,id)).includes(E('growth','resonator')));
  assert.ok(riders(unit(b,id)).includes(E('growth','cryo')));
  assert.ok(!riders(unit(b,id)).includes(E('growth','ap')));
 }
 assert.ok(!riders(unit(b,'medic')).includes(E('growth','cryo')));
 assert.ok(!riders(unit(b,'medic')).includes(E('growth','resonator')));
 assert.ok(b.command({kind:'setWeapon',weapon:'bweapon:shotgun'}).ok);
 assert.ok(!riders(b.state().forces.body).includes(E('var','rifle-focus')));
});

test('E06-C freeze and acid: base, both evolutions and applicable enhancement, not general slow/dot',()=>{
 const victim={definitionId:'bfoe:grunt'};
 for(const [r,ids,not,unrelated] of [
   [E('growth','cryo'),[E('ally','frost'),E('var','frost-one'),E('var','frost-two'),E('var','frost-stop')],E('c','ice-death'),E('var','acid-one')],
   [E('var','frost-crack'),[E('ally','frost'),E('var','frost-one'),E('var','frost-two'),E('var','frost-stop')],E('c','ice-death'),E('var','acid-one')],
   [E('var','acid-trigger'),[E('ally','acid'),E('var','acid-one'),E('var','acid-two'),E('var','acid-deep')],E('var','fire-seed-burn'),E('ally','frost')],
 ]) {
  const bonus=r.endsWith('cryo')?.30:r.endsWith('frost-crack')?.35:.45;
  for(const status of ids){
   const values=[];
   // Frost-stop is probabilistic. Repeated, fixed fresh seeds prove actual proc, not just declaration.
   for(let seed=1;seed<=(status.endsWith('frost-stop')?48:1);seed++){
    const s=makeL2(seed),t=s.spawn(targetSpec(victim));
    bite(s,t,status);const from=hp(s,t);bite(s,t,r);values.push((from-hp(s,t))/damage(victim));
   }
   near(Math.max(...values),1+bonus);
   if(!status.endsWith('frost-stop')) near(Math.min(...values),1+bonus);
  }
  assert.ok(C.l2.get('l2effect',not));
  for(const x of [undefined,not,unrelated])near(damage(victim,r,x)/damage(victim),1);
 }
});

test('E06-C powder triggers only on destruction of wall/armored door; shock and crate are not powder',()=>{
 for(const [key,label,defense,killed,yes] of [
 ['bprop:wall','prop','building',true,true],['bprop:door','prop','building',true,true],
 ['bprop:wall','prop','building',false,false],['bprop:crate','prop','building',true,false],
 ['bprop:drum','prop','building',true,false],['bfoe:rolling-drum','prop','building',true,false],
 ['bfoe:grunt','foe','human',true,false],
 ]) {
  const s=makeL2(1),t=s.spawn(targetSpec({definitionId:key,label,defense,hp:killed?1:100}));
  const neighbor=s.spawn(unitSpec({label:'foe',x:1.5,z:1,hp:100,maxHp:100}));
  const far=s.spawn(unitSpec({label:'foe',x:4,z:1,hp:100,maxHp:100}));
  const src=bite(s,t,E('growth','powder'));
  const entry=s.ledger()[src].byAbility['l2ability:growth-powder-pulse'];
  assert.equal(entry?.activations??0,yes?1:0,key);
  assert.equal(hp(s,neighbor)<100,yes,key);
  assert.equal(hp(s,far),100);
 }
});

test('E06-C resonator production RNG, bounded target cooldown and no recursive cast',()=>{
 let fired=0;
 for(let seed=1;seed<=75;seed++){
   const s=makeL2(seed),t=s.spawn(targetSpec());
   const neighbor=s.spawn(unitSpec({label:'foe',x:1,z:1,hp:100,maxHp:100}));
   const src=bite(s,t,E('growth','resonator'));
   const count=x=>s.ledger()[x].byAbility['l2ability:growth-resonator-pulse']?.activations??0;
   assert.ok(count(src)<=1);
   if(count(src)){
    fired++;assert.ok(hp(s,neighbor)<100);
    assert.equal(count(bite(s,t,E('growth','resonator'))),0);
   }
 }
 assert.ok(fired>0&&fired<75,fired);
});

test('E06-C real production casts plus changed modifiers, deterministic checkpoint replay',()=>{
 const b=make({start:340,specials:['sniper','flame','medic'],ammo:[{id:'acid',tier:2}],stage:{foes:wave,props:[
   {def:'bprop:door',x:0,z:9},{def:'bprop:wall',x:0,z:12},{def:'bprop:crate',x:0,z:15}
 ]}});
 grant(b,['relic:ap','relic:cryo','relic:powder','relic:resonator','enh:rifle.legend','enh:flame.legend']);
 for(let i=2;i<=10;i++)assert.ok(b.command({kind:'levelSpecial',special:'bspecial:sniper'}).ok);
 const sniper=unit(b,'sniper').l2, body=b.state().forces.body.l2;
 run(b,230,false);
 const c=restoreBattle({content:C,checkpoint:JSON.parse(JSON.stringify(b.checkpoint()))});
 for(let i=0;i<650;i++){
   b.step({dir:0});c.step({dir:0});assert.deepEqual(c.cues(),b.cues());
 }
 assert.equal(c.digest(),b.digest());
 const log=b.l2view().ledger();
 assert.ok(log[sniper].byAbility['l2ability:var-special-sniper-10']?.damage>0);
 assert.ok(log[body].byAbility['l2ability:growth-powder-pulse']?.activations>0);
 assert.ok(log[body].byAbility['l2ability:growth-resonator-pulse']?.damage>0 ||
   log[sniper].byAbility['l2ability:growth-resonator-pulse']?.damage>0);
});

test('E06-C flame shield reduces actual contact only; frozen medic retains healing role',()=>{
 const combat={...stageEmpty,foes:[{def:'bfoe:brute',x:0,z:1}],zones:[{def:'bzone:fire',x0:-2,x1:2,z0:-1,z1:2}]};
 const a=make({stage:combat}), b=make({stage:combat});
 grant(b,['enh:flame.legend']);run(a,64,false);run(b,64,false);
 const losses=x=>x.state().squad.ledger.byCause;
 assert.ok(losses(a).foe.lost>losses(b).foe.lost);
 // APPROVED-DIFF 2026-12-23: fire burns a share of the troops, so the squad the shield kept larger loses at most a soldier more; the shield itself takes nothing off.
 assert.ok(losses(a).fire.lost>0);assert.ok(losses(b).fire.lost>=losses(a).fire.lost&&losses(b).fire.lost<=losses(a).fire.lost+1);
 const bare=make({stage:combat,specials:['medic']}),frost=make({stage:combat,specials:['medic'],ammo:[{id:'frost'}]});
 near(unit(frost,'medic').atk/unit(bare,'medic').atk,1.2);
 run(bare,180);run(frost,180);
 assert.ok(frost.state().squad.ledger.healed>bare.state().squad.ledger.healed);
});

test('E06-B4 forward pads leave keyboard speed unchanged; checkpoint replay',()=>{
 const stage={...stageEmpty,speed:1,pads:[{x0:-5,x1:0,z0:0,z1:50,mul:1.5}]};
 const bare=make({stage}), lane=make({stage}), off=make({stage:{...stage,pads:[{x0:1,x1:5,z0:0,z1:50,mul:1.5}]}});
 for(let i=0;i<15;i++){bare.step({dir:-1});lane.step({dir:-1});off.step({dir:-1});}
 near(lane.state().squad.vx/bare.state().squad.vx,1);
 near(off.state().squad.vx/bare.state().squad.vx,1);
 near(lane.state().squad.z/off.state().squad.z,1.5);
 const r=restoreBattle({content:C,checkpoint:JSON.parse(JSON.stringify(lane.checkpoint()))});
 for(let i=0;i<38;i++){lane.step({dir:1});r.step({dir:1});}
 assert.ok(lane.state().squad.x>0);assert.equal(r.digest(),lane.digest());
});

test('G02 approved relative recovery executes once, closes real pools and does not reissue on restore/arena',()=>{
 const hazards={...stageEmpty,zones:[{def:'bzone:fire',x0:-2,x1:2,z0:-1,z1:2}]};
 for(const [id,start,until,to] of [
   ['supply:revive',0,1000,40],['spevo2:medic',0,1000,20],['enh:medic.legend',10,1000,null],
 ]) {
  const b=make({stage:{...hazards,recoveryFloor:40},start});
  const p=planScopedBattleSupply({segment:1,eligible:[id]});
  assert.ok(b.command(p.command).ok);
  let restored;
  for(let i=0;i<until&&!b.result();i++) {
   b.step({dir:0});
   const applied=b.cues().find(c=>c.kind==='loss'&&c.revived);
   if(!applied)continue;
   const sq=b.state().squad;
   const nBeforeRecovery=sq.n-applied.revived;
   const want=to??(nBeforeRecovery+Math.round((sq.segmentStart-nBeforeRecovery)*.3));
   assert.equal(sq.n,want,id);
   const ledger=b.state().squad.ledger;
   assert.ok(ledger.healed>0);assert.ok(ledger.healed<=ledger.lost);
   restored=restoreBattle({content:C,checkpoint:JSON.parse(JSON.stringify(b.checkpoint()))});
   assert.equal(restored.digest(),b.digest());
   assert.equal(planScopedBattleSupply({segment:1,eligible:[id],issued:p.issued,activeMods:restored.state().mods}).command,null);
   const arena=restoreBattle({content:C,checkpoint:restored.checkpoint()});
   assert.ok(arena.command({kind:'enterArena',boss:'bboss:desert',dz:30}).ok);
   assert.equal(planScopedBattleSupply({segment:1,eligible:[id],issued:p.issued,activeMods:arena.state().mods}).command,null);
   assert.ok(restored.command({kind:'beginSegment',stage:stageEmpty}).ok);
   const next=planScopedBattleSupply({segment:2,eligible:[id],issued:p.issued,activeMods:restored.state().mods});
   assert.equal(Boolean(next.command),id!=='supply:revive');
   if(next.command)assert.ok(restored.command(next.command).ok);
   assert.equal(planScopedBattleSupply({segment:2,eligible:[id],issued:next.issued,activeMods:restored.state().mods}).command,null);
   break;
  }
  assert.ok(restored,id);
 }
});

test('E06 supply rollover replaces unspent segment allowances but preserves unspent run supply',()=>{
 const b=make({stage:stageEmpty});
 const eligible=['supply:revive','spevo2:medic','enh:medic.legend','relic:guard'];
 const one=planScopedBattleSupply({segment:1,eligible});
 assert.ok(b.command(one.command).ok);
 assert.throws(()=>planScopedBattleSupply({segment:1,eligible,activeMods:b.state().mods}),/persisted stamp/);
 assert.equal(b.state().mods.find(m=>m.src==='relic:guard').uses,3);
 const two=planScopedBattleSupply({segment:2,eligible:['supply:revive','relic:guard'],issued:one.issued,activeMods:b.state().mods});
 assert.deepEqual(two.command.add.map(g=>g.src),['relic:guard']);
 assert.deepEqual(two.command.remove.map(g=>g.src),eligible.slice(1));
 assert.ok(b.command(two.command).ok);
 assert.deepEqual(b.state().mods.filter(m=>eligible.includes(m.src)).map(m=>[m.src,m.uses]).sort(),[['relic:guard',3],['supply:revive',1]]);
 assert.throws(()=>planScopedBattleSupply({segment:1,eligible,issued:two.issued}),/forward segment/);
});

test('E06 approved alternatives have bound content and replacement display descriptions',()=>{
 for(const [id,desc] of Object.entries(productContentDescriptions)){
   assert.ok(productBindings[id]?.length,id);
   assert.ok(desc.length>0,id);
 }
 assert.equal(productContentDescriptions['relic:boots'],undefined);
 assert.match(productContentDescriptions['relic:resonator'],/12%.*30%.*0.6초/);
 assert.match(productContentDescriptions['enh:flame.legend'],/15%.*지대 밖/);
 assert.match(productContentDescriptions['supply:revive'],/전투 손실.*100%.*출격당 1번/);
 assert.match(productContentDescriptions['spevo2:medic'],/전투 손실.*50%.*구간마다 1번/);
});

test('E06-C production guard on heavy loss: first three protected, then no extra draw or troop sacrifice',()=>{
 const def={...C.battle.require('bsquad','bsquad:main').data,start:100};
 const mod=C.battle.require('bmod',productBindings['relic:guard'][0]).data;
 const inst={uses:mod.uses},e=mod.effects[0],g={inst,e,v:e.value[0]};
 const sq=createSquad(def);addSpecial(sq,'bspecial:sniper');
 const seed=Array.from({length:30},(_,i)=>i).find(i=>rand(createRng(i))<def.death.chance);
 assert.notEqual(seed,undefined);
 const rng=createRng(seed),pipe={tick:0,at:point=>point==='death.guard'?[g]:[],
   absorb:(_,n)=>n,onLoss:()=>{},use:m=>m.uses--};
 for(let i=0;i<4;i++){
  pipe.tick++;
  const loss=applyLossUnit(sq,{amount:4,cause:'boss',threat:'heavy',contact:true},def,rng,pipe);
  assert.equal(loss.real,4);assert.equal(sq.n,100-4*(i+1));
  assert.equal(inst.uses,Math.max(0,2-i));
  assert.equal(loss.deaths.length,i===3?1:0);
 }
});

const uniqueRiders=(mods,role,def)=>[...new Set(mods.flatMap(m=>m.effects
  .filter(e=>e.kind==='attack.rider'&&attackSourceMatches(e,role,def)).map(e=>e.ids.at(-1))))];   // an installed modifier contributes the one id of its level (ids[lv-1])
const modData=ids=>ids.map(id=>C.battle.require('bmod',id).data);
const stageReview={...stageEmpty,foes:[{def:'bfoe:brute',x:0,z:7}]};
const bodySlot=b=>b.l2view().slots(b.state().forces.body.l2)[0];
const bodyHit=(b,n=1)=>{
 for(let i=0,seen=0,prev=0;i<300;i++){
  b.step({dir:0});
  const p=b.state().stats.damage.squad?.['bfoe:brute']??0;
  if(p>prev){if(++seen===n)return p-prev;prev=p;}
 }
 assert.fail('No body hit');
};

test('E06 review P1-1: nine allowed effects including Focus all survive installation and in-flight restoration',()=>{
 const crowd=['relic:ap','relic:cryo','relic:powder','relic:resonator','enh:frost.rare','enh:acid.rare'];
 const ammo=[{id:'frost'},{id:'acid'}], opts={ammo,stage:stageReview,start:0};
 const plain=make(opts),active=make(opts);
 grant(plain,crowd);grant(active,[...crowd,'enh:rifle.legend']);
 assert.equal(bodySlot(active).riders.length,10);   // APPROVED-DIFF 2026-12-22: frost = boss slow + foe-only deep slow
 assert.ok(bodySlot(active).riders.includes(E('var','rifle-focus')));
 run(active,2,false); run(plain,2,false);
 assert.ok(active.l2view().ledger()[active.state().forces.body.l2].shots>0);
 assert.equal(active.state().stats.damage.squad?.['bfoe:brute']??0,0);
 const copy=restoreBattle({content:C,checkpoint:JSON.parse(JSON.stringify(active.checkpoint()))});
 const plainDamage=bodyHit(plain),withDamage=bodyHit(active);
 // Flat 35% of the normal hit. Other active riders keep their own additive basis.
 const base=bodyHit(make({stage:stageReview,start:0}));
 near(withDamage-plainDamage,.35*base);
 near(bodyHit(copy),withDamage);
 assert.equal(copy.digest(),active.digest());
});

test('E06 review P1-1: all 3-slot ammo tier selections fit, even with all other compatible grants',()=>{
 const weapons=['rifle','shotgun','marksman'], ammoKinds=['pierce','burst','rapid','frost','shock','acid','execute'];
 const ammoModIds=new Set(Object.entries(productBindings).filter(([id])=>/^(ammo|evo[12]):/.test(id)).flatMap(([,ids])=>ids));
 const all=C.battle.list('bmod').map(x=>x.data), extra=C.battle.list('bmod').filter(x=>!ammoModIds.has(x.id));
 let peak=0,cases=0;
 for(const weapon of weapons){
  const def=bodyWeaponId(weapon), rest=uniqueRiders(extra.map(x=>x.data),'body',def);
  for(let i=0;i<ammoKinds.length;i++)for(let j=i+1;j<ammoKinds.length;j++)for(let k=j+1;k<ammoKinds.length;k++){
   for(let n=0;n<27;n++){
    const ammo=[i,j,k].map((index,p)=>({id:ammoKinds[index],tier:Math.floor(n/3**p)%3}));
    const mods=projectWeaponModifiers({weapon,ammo});
    const count=new Set([...rest,...uniqueRiders(modData(mods),'body',def)]).size;
    assert.ok(count<=MAX_RIDERS,JSON.stringify({weapon,ammo,count}));peak=Math.max(peak,count);cases++;
   }
  }
 }
 assert.equal(cases,2835);assert.ok(peak>=23);
 // Specials and kits fit even without exclusivity assumptions.
 for(const [role,ns] of [['special','bspecial'],['hero','bhero'],['support','bsupport']]){
  for(const {id} of C.battle.list(ns)) assert.ok(uniqueRiders(all,role,id).length<=MAX_RIDERS,id);
 }
 // Exercise a conservative 24-rider full runtime slice (all non-ammo grants, not a new acquisition rule).
 const b=make({hero:'eutteum',stage:stageReview,start:0,ammo:[{id:'frost',tier:1},{id:'acid',tier:2},{id:'execute',tier:1}]});
 const defs=extra.filter(x=>!x.data.kitOnly&&uniqueRiders([x.data],'body','bweapon:smg').length);
 assert.ok(b.command({kind:'setMods',add:defs.map(x=>({mod:x.id,src:x.id}))}).ok);
 assert.equal(bodySlot(b).riders.length,24);   // APPROVED-DIFF 2026-12-22: frost carries two riders
 assert.ok(bodyHit(b,2)>0);
 const copy=restoreBattle({content:C,checkpoint:JSON.parse(JSON.stringify(b.checkpoint()))});
 run(b,120,false);run(copy,120,false);assert.equal(b.digest(),copy.digest());
});

test('E06 review P1-2: frost rare increases real second-hit damage on all three frost tiers',()=>{
 for(const tier of [0,1,2]){
  const opts={ammo:[{id:'frost',tier}],stage:stageReview,start:0};
  const bare=make(opts), enhanced=make(opts);
  grant(enhanced,['enh:frost.rare']);
  near(bodyHit(enhanced,2)/bodyHit(bare,2),1.35);
 }
});

test('targeted shots scale only on bosses and self-centered flames retain their damage',()=>{
 const hit=(key,label)=>{
  const s=makeL2(2),ability='l2ability:'+key;
  const t=s.spawn(unitSpec({label,defense:'large',x:0,z:2,hp:1000,maxHp:1000}));
  const src=s.spawn(unitSpec({label:'hero',team:'ally',x:0,z:0,abilities:[{ability,auto:false}]}));
  assert.ok(s.activate(src,ability,key==='var-special-flame-10'?undefined:{targetId:t,x:0,z:2}).ok,key);
  for(let i=0;i<60&&hp(s,t)===1000;i++)s.step();
  return 1000-hp(s,t);
 };
 for(const key of ['ally-basic-mungchi','ally-basic-bori','ally-basic-cat','ally-basic-eutteum',
   'ally-special-rocket','var-special-rocket-5','var-special-rocket-10','ally-special-flame','var-special-flame-5','var-special-flame-10']){
  const normal=hit(key,'foe'),boss=hit(key,'boss');
  const mul=['ally-basic-bori','ally-basic-cat','ally-basic-eutteum','ally-special-flame','var-special-flame-5'].includes(key)?0.9:1;
  assert.ok(normal>0&&Math.abs(boss-normal*mul)<1e-6,key+' '+normal+' '+boss);
 }
});

test('aimed area attacks reduce only boss damage, including the defense skill',()=>{
 for(const key of ['basic-penguin','hero-penguin','basic-sprite','hero-sprite','hero-sprite-defense']){
  const s=makeL2(2),ability='l2ability:ally-'+key;
  const target=label=>s.spawn(unitSpec({label,defense:'large',x:0,z:3,hp:1000,maxHp:1000}));
  const boss=target('boss'),foe=target('foe');
  const src=s.spawn(unitSpec({label:'hero',team:'ally',x:0,z:0,abilities:[{ability,auto:false}]}));
  assert.ok(s.activate(src,ability,{x:0,z:3}).ok);
  for(let i=0;i<60&&hp(s,foe)===1000;i++)s.step();
  const base=1000-hp(s,foe);
  assert.ok(base>0&&Math.abs(1000-hp(s,boss)-base*.6)<1e-6,key);
 }
});

// APPROVED-DIFF: 저격 계열 전체(나비 포함) 일반형 1배, 상성은 소수 첫째 자리, 정지 승리를 줄이도록 보스 별도 조정.
test('sniper base power uses rounded road affinities and bosses override defense for Nabi and specialists',()=>{
 const attack='l2attack:sniper';
 assert.equal(C.l2.require('l2attack',attack).data.basePower,1.2);
 const row=C.l2.require('l2affinity',AFFINITY_ID).data.rows.find(r=>r.attack===attack);
 assert.equal(row.labels.find(l=>l.label==='boss').value,0.6);
 for(const [key,power] of [['special-sniper',3],['basic-nabi',4],['hero-nabi',8]]){
  for(const [defense,damage] of Object.entries({human:1.2,shield:1.56,large:1.32,building:.48}))for(const label of ['foe','boss']){
   const s=makeL2(1),ability='l2ability:ally-'+key;
   const t=s.spawn(unitSpec({label,defense,x:0,z:2,hp:1000,maxHp:1000}));
   const src=s.spawn(unitSpec({label:'squad',team:'ally',x:0,z:0,attack:10,abilities:[{ability,auto:false}]}));
   assert.ok(s.activate(src,ability,{targetId:t}).ok);
   for(let i=0;i<15&&hp(s,t)===1000;i++)s.step();
   const hit=1000-hp(s,t);
   assert.ok(Math.abs(hit-10*power*(label==='boss' ? 0.72 : damage))<1e-6, key+' '+label+' '+defense+' '+hit);
  }
 }
});

// #375: verify production affinity, not just the standalone L2 fixture.
test('body-role restore: all 28 product affinity cells and evolved body profiles',()=>{
 // APPROVED-DIFF 2026-12-26 (user): each chosen gun has its own character (소총 elites, 산탄총 crowds and doors); shared rows unchanged.
 // APPROVED-DIFF 2026-12-22 (user): the squad's own 소총 shield/large 1.2 -> 1.35 and 산탄총 human 1.5 -> 1.7, as separate rows; the shared rows heroes use are unchanged.
 const expected={light:[1.1,.9,1,1],rifle:[1,1.2,1.2,1],shotgun:[1.5,.7,1,1.5],'body-rifle':[.9,1.8,1.6,.85],'body-shotgun':[2.1,.6,.9,2.2],heavy:[.8,1.2,1.5,1.5],sniper:[1,1.3,1.1,.4]};
 const defenses=['human','shield','large','building'];
 const rows=C.l2.require('l2affinity',AFFINITY_ID).data.rows;
 assert.equal(rows.length,7);
 for(const row of rows)assert.deepEqual(defenses.map(d=>row[d]),expected[row.attack.split(':')[1]]);
 const roles={rifle:'light',shotgun:'body-shotgun',marksman:'body-rifle'};
 for(const [key,type] of Object.entries(roles)){
   const def=C.battle.require('bweapon',bodyWeaponId(key)).data;
   assert.equal(def.aim,undefined);
   for(const ability of [def.template,...def.profiles.map(x=>x.template)]){
     const a=C.l2.require('l2ability',ability).data;
     assert.equal(a.attackType,'l2attack:'+type);assert.equal(a.targeting.mode,'forward');assert.equal(a.delivery.homing,undefined);
   }
 }
 assert.equal(C.battle.get('bweapon','bweapon:marksman'),undefined);
});

test('specialist attack level curves for Nabi and Bangul remain unchanged while defense specialists are strengthened',()=>{
  for(const [id,base] of [['nabi',1.75],['penguin',1.55]]){
    const def=C.battle.require('bhero','bhero:'+id).data;
    const approx=(a,b)=>assert.ok(Math.abs(a-b)<1e-4,id+': '+a+' != '+b);
    approx(def.power.attackScale[0],base);
    approx(def.power.attackScale[4],base*1.36);
    assert.equal(def.defense,undefined);
    const x=make({hero:id,initialKitLevel:1,stage:{foes:[]}}),y=make({hero:id,initialKitLevel:5,stage:{foes:[]}});
    approx(heroAtk(y)/heroAtk(x),1.36);
  }
});

test('Cat defense enhances actual facility attack and the finite countermeasure, not campaign gate skills',()=>{
 const facilities=[{def:'bfacility:tower',x:0,z:0,level:1}], stage={foes:[]};
 const base=make({facilities,stage}), c=make({hero:'cat',initialKitLevel:3,facilities,stage,kitMode:'defense'});
 const approx=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b);
 run(c,1,false);run(base,1,false);
 approx(c.state().raidFac.list[0].atk/base.state().raidFac.list[0].atk,1.40);
 const n=run(c,1000,true);assert.equal(n.casts,1);
 run(c,1,false);
 approx(c.state().raidFac.list[0].atk/base.state().raidFac.list[0].atk,1.40*1.95);
 const m=C.battle.require('bmod','bmod:ally-cat-defense').data;
 approx(m.effects.find(e=>e.kind==='facility.dur').value[2],1.50);
 assert.equal(c.state().raidFac.list[0].durMax,Math.round(.1*10*1.5));
 run(c,320,false);
 approx(c.state().raidFac.list[0].atk/base.state().raidFac.list[0].atk,1.40);
 const attack=make({hero:'cat',initialKitLevel:3,facilities,stage,kitMode:'attack'});
 run(attack,1,false);approx(attack.state().raidFac.list[0].atk/base.state().raidFac.list[0].atk,1);
});

test('Puppy defense augments actual resident gain and skill separately; command and campaign stay distinct',()=>{
 const d=make({hero:'puppy',initialKitLevel:3,kitMode:'defense',stage:{foes:[]}});
 const before=d.facts().n;
 assert.ok(d.command({kind:'grantTroops',n:20,why:'crate'}).ok);assert.equal(d.facts().n,before+27);
 const n=d.facts().n;assert.ok(d.command({kind:'grantTroops',n:20,why:'command'}).ok);assert.equal(d.facts().n,n+20);
 run(d,850,false);
 const at=d.facts().n,expected=Math.floor(Math.floor(at*.106)*1.55);
 assert.equal(run(d,1,true).casts,1);
 assert.equal(d.facts().n,at+expected);
 const a=make({hero:'puppy',initialKitLevel:3,kitMode:'attack',stage:{foes:[]}});
 const an=a.facts().n;assert.ok(a.command({kind:'grantTroops',n:20,why:'crate'}).ok);
 assert.equal(a.facts().n,an+39);
});
