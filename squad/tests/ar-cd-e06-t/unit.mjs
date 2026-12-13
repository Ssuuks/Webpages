import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createProductBattleContent,productBindings,projectWeaponModifiers,projectComboModifiers,productCombos,productRequiredAhead} from '../../assets/battle/product.js';
import {createBattle,restoreBattle} from '../../assets/battle/runtime.js';
import {createL2Session} from '../../assets/battle/l2/engine.js';
import {AFFINITY_ID} from '../../assets/catalog/battle-common.js';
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
  assert.equal(b.command({kind:'setWeapon',weapon:'bweapon:marksman'}).ok,true);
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
 const id=b.state().foes.active[0].l2; run(b,100);
 const distance=b.l2view().entity(id).z;assert.ok(distance<32);
 t.diagnostic(JSON.stringify({start:32,after100ticks:distance}));
});
test('T toxic: Iseul DOT plus flame and acid are not a separate elemental system',(t)=>{
 const x={hero:'sprite',supports:['fox','nabi','eutteum'],specials:['flame'],ammo:[{id:'acid'}]};
 const b=make(x);run(b,1250);
 const h=b.state().forces.hero.l2,log=b.l2view().ledger()[h];
 assert.ok(attacks(b,unit(b,'flame'))>0);assert.ok(log.statusDamage>0);
 t.diagnostic(JSON.stringify({heroDot:log.statusDamage,flame:attacks(b,unit(b,'flame'))}));
});
test('T large troop build: party boosts reinforcement on fixed baseline; restore does not reapply',(t)=>{
 const x={hero:'click',supports:['puppy','penguin','cat'],referenceTroops:100,stage:{foes:[]}};
 const a=make({...x,start:0}),b=make({...x,start:350});const before=[a.state().squad.n,b.state().squad.n];
 run(a,1280,false);run(b,1280,false);
 run(a,1);run(b,1);const delta=[a.state().squad.n-before[0],b.state().squad.n-before[1]];
 assert.equal(delta[0],delta[1]);assert.ok(delta[0]>12);
 const r=restoreBattle({content:C,checkpoint:structuredClone(b.checkpoint())});
 run(b,90);run(r,90);assert.equal(r.digest(),b.digest());t.diagnostic(JSON.stringify({delta}));
});
test('T skill-focused: charge larger, duration longer with one pass from original support strengths',(t)=>{
 const x={hero:'mungchi',stage:{foes:[]},ammo:[{id:'rapid'}]};
 const a=make(x),b=make({...x,supports:['penguin','newt','cat']});
 run(a,360,false);run(b,360,false);assert.ok(b.facts().hero.charge>a.facts().hero.charge);
 run(a,960,false);run(b,960,false);run(a,1);run(b,1);
 const at=x=>x.state().mods.find(z=>z.mod==='bmod:ally-mungchi-horn').left;
 assert.ok(Math.abs(at(a)-7)<1e-9);
 assert.ok(Math.abs(at(b)-7*(1+0.12*1.12))<1e-9);t.diagnostic(JSON.stringify({base:at(a),build:at(b)}));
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
