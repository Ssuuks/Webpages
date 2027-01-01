// Production catalog admission and representative runtime checks; only the test squad/weapon and cage dependency are fixtures.
import { test } from 'node:test';
import { DT } from '../../assets/kernel/contracts.js';
import { VMAX } from '../../assets/battle/geometry.js';
import { padsAt, forwardMul } from '../../assets/battle/field.js';
import { createL2Session } from '../../assets/battle/l2/engine.js';
import { unitSpec, slot } from '../ar-cd-e01/fixtures.mjs';
import assert from 'node:assert/strict';
import { l2 as shared, AFFINITY_ID } from '../../assets/catalog/battle-common.js';
import * as foes from '../../assets/catalog/battle-foes.js';
import * as field from '../../assets/catalog/battle-field.js';
import { assembleBattleContent, compileBattleContent } from '../../assets/battle/content.js';
import { pickTarget, targetMetadata } from '../../assets/battle/targeting.js';
import { createBattle, restoreBattle } from '../../assets/battle/runtime.js';
const d = (namespace, key, data) => ({ namespace, id: namespace + ':' + key, source: 'tests/ar-cd-e06-c/unit.mjs', data });
const gun = d('l2ability','c-test-gun',{ attackType:'l2attack:rifle', coefficient:1, period:{value:0.2,unit:'Sec'}, range:{value:14,unit:'M'},
  targeting:{mode:'target',select:'nearest'}, filter:'hostile', volley:{count:1,spreadDeg:0}, burst:{count:1,interval:{value:0,unit:'Sec'}},
  shape:{kind:'single'}, delivery:{kind:'instant'}, effects:['l2effect:direct'] });
const rider=d('l2effect','c-test-hit-rider',{trigger:'hit',to:'target',hitTarget:{labels:['foe'],defenses:['shield'],definitionIds:['bfoe:shield'],tags:['tank'],tiers:[3]},op:{kind:'hp',mode:'damage',basis:'unit',factor:0.5}});
const pointGun = d('l2ability','c-test-point',{...gun.data,targeting:{mode:'point',select:'nearest'},shape:{kind:'circle',radius:{value:0.6,unit:'M'},maxTargets:4}});
const pointBattle = [
  ...['highestTier','valueTarget','nearest'].flatMap(aim=>[
    d('bhero','c-test-point-'+aim,{label:'point hero',ability:pointGun.id,chargeMax:1,cost:1,chargePerSec:100,cd:0.2,actions:[{kind:'l2Activate',ability:pointGun.id,aim}]}),
    d('bsupport','c-test-point-'+aim,{label:'point support',ability:pointGun.id,chargeMax:1,cost:1,chargePerSec:100,cd:0.2,actions:[{kind:'l2Activate',ability:pointGun.id,aim}],auto:{when:'target'}}),
    d('bfacility','c-test-point-'+aim,{label:'point facility',ability:pointGun.id,attack:3,select:aim,behavior:{kind:'attack',markFirst:true}})]),
  d('bfacility','c-test-marker',{label:'marker',ability:gun.id,attack:1,select:'highestTier',behavior:{kind:'attack',mark:2}}),
  ...['grunt','brute'].map(k=>d('bfoe','c-test-static-'+k,{...foes.battle.find(x=>x.id==='bfoe:'+k).data,speed:0})),
  ];
const testBattle = [
  d('bmod','c-test-hit-rider',{label:'fixture armor bonus',maxLv:1,effects:[{kind:'attack.rider',src:['body'],targetIds:['bweapon:c-test-gun'],ids:[rider.id]}]}),
  ...['valueTarget','highestTier','highestHp'].flatMap(aim=>[
    d('bweapon','c-test-'+aim,{template:gun.id,role:'gun',aim,shotTable:[{from:1,shots:1}],shotAttack:[{n:1,value:1}]}),
    d('bsquad','c-test-'+aim,{label:'test',start:100,nMax:300,weapon:'bweapon:c-test-'+aim,death:{minLoss:3,frac:0.2,chance:1},escortMin:0})]),
  d('bspecial','c-test-value',{label:'test special',ability:gun.id,role:'snipe',policy:'targeted',select:'valueTarget',attackScale:2}),
  d('bfacility','c-test-value',{label:'test facility',ability:gun.id,attack:3,select:'valueTarget'}),
  d('bhero','c-test-value',{label:'test hero',ability:gun.id,chargeMax:1,cost:1,chargePerSec:100,cd:0.2,actions:[{kind:'l2Activate',ability:gun.id,aim:'valueTarget'}]}),
  d('bsupport','c-test-value',{label:'test support',ability:gun.id,chargeMax:1,cost:1,chargePerSec:100,cd:0.2,actions:[{kind:'l2Activate',ability:gun.id,aim:'valueTarget'}],auto:{when:'target'}}),

  d('bweapon','c-test-gun',{template:gun.id,role:'gun',aim:'nearest',shotTable:[{from:1,shots:1}],shotAttack:[{n:1,value:1}]}),
  d('bweapon','c-test-strong',{template:gun.id,role:'gun',aim:'nearest',shotTable:[{from:1,shots:1}],shotAttack:[{n:1,value:100}]}),
  d('bsquad','c-test-strong',{label:'strong',start:100,nMax:300,weapon:'bweapon:c-test-strong',death:{minLoss:3,frac:0.2,chance:1},escortMin:0}),
  d('bsquad','c-test-squad',{label:'test',start:100,nMax:300,weapon:'bweapon:c-test-gun',death:{minLoss:3,frac:0.2,chance:1},escortMin:0}),
  // The approach/clash rules of a boss without a duel (product: the C02 parade car), with a plain pattern kit.
  d('bboss','c-test-walker',{label:'fixture walker',tier:4,targetPriority:1,tags:['tank'],hp:460,attack:4,defense:'large',halfX:1.8,depth:.8,gap:.8,move:{speed:.6,approach:1.3},clash:'clash',
    stagger:{damage:69,time:1.3,push:2,contactOnly:true},slots:['slam','double','clash'].map(role=>({role,ability:'l2ability:c-'+role,auto:false})),phases:[],
    patterns:[{role:'slam',every:2,warn:1},{role:'double',every:7,warn:1,repeat:{count:2,gap:.6}}]}),
  d('bspecial','medic',{label:'fixture cage target',ability:'l2ability:c-heal',role:'heal',policy:'auto',attackScale:1}),
];
const C = await assembleBattleContent({profile:'product',l2:[...shared,...foes.l2,...field.l2,gun,rider],battle:[...foes.battle,...field.battle,...testBattle],affinity:AFFINITY_ID,descriptor:{app:'squad-ar-test',fixture:'cd-e06-c'}});
const P = await assembleBattleContent({profile:'product',l2:[...shared,...foes.l2,...field.l2,gun,pointGun,rider],battle:[...foes.battle,...field.battle,...testBattle,...pointBattle],affinity:AFFINITY_ID,descriptor:{app:'squad-ar-test',fixture:'cd-target-point'}});
const cfg = (stage, strong=false) => ({runId:'c-test',seed:7,squad:strong?'bsquad:c-test-strong':'bsquad:c-test-squad',stage:{speed:0,rows:[],foes:[],props:[],window:{ahead:60,back:4},...stage},mode:{win:'none'},loadout:{specials:[],facilities:[],specialCap:4}});
const make = (stage,strong=false) => createBattle({config:cfg(stage,strong),content:C});
function run(bt,n,input,each) {const cues=[]; for(let i=0;i<n&&!bt.result();i++){bt.step(typeof input==='function'?input(i):input);cues.push(...bt.cues());each?.(bt);}return cues;}
const rec=(bt,def)=>bt.state().foes.active.filter(f=>f.def===def);
const ent=(bt,r)=>bt.l2view().entity(r.l2);
// Status contracts test the effective catalog baseline, not a superseded balance constant.
const baseMove=id=>{const d=C.battle.require('bfoe',id).data;return d.speed*(d.moveScale??1);};
const kind=(c,k)=>c.filter(x=>x.kind===k);
test('C inventory: 51 bound rows, wind is StageSpec-only, 15 added IDs including six C1 final forms and C02 finale; every binding resolves',()=>{
  const bindings={...foes.bindings,...field.bindings};
  const old=Object.keys(bindings).filter(k=>!k.startsWith('midboss:')&&!k.startsWith('kingboss:')&&!['elite:officer','elite:mycelium'].includes(k));
  assert.deepEqual(bindings['boss:parade'],['bboss:parade']);
  assert.equal(old.length,51); // APPROVED-DIFF 2026-12-28 (user): + mob · mob-runner (무리 좀비) · bomb-dodge (2장 길의 자폭, CD-BAL §3.27)
  assert.equal(Object.keys(bindings).length,66);
  for(const ids of Object.values(bindings)) for(const id of ids) {
    const ns=id.split(':')[0]; assert.ok((ns.startsWith('l2')?C.l2:C.battle).get(ns,id),id);
  }
  assert.equal(C.battle.list('bboss').filter(x=>!x.id.includes('c-test')).length,21); // + bboss:parade and bboss:grand (endless great king)
  assert.equal(C.battle.list('bfoe').length,30); // + mob, mob-runner, bomb-dodge, sentry, decoy, wall, wall-weak, hot-drum, hot-coal, band, snowball (boss duels)
  const affinity=C.l2.require('l2affinity',AFFINITY_ID).data.rows;
  assert.equal(affinity.length,7); // APPROVED-DIFF 2026-12-23: the squad's 소총 and 산탄총 have their own affinity rows
  for(const row of affinity) for(const type of ['human','shield','large','building']) assert.ok(Number.isFinite(row[type]));
});
test('C contact mycelium persists after consumption, periodic port damage and restore',()=>{
  const bt=make({foes:[{z:0.5,x:0,def:'bfoe:mycelium'}]});
  assert.ok(kind(run(bt,1),'contact').some(c=>c.ok));
  assert.equal(rec(bt,'bfoe:mycelium').length,0);
  const copy=restoreBattle({checkpoint:bt.checkpoint(),content:C});
  const after=run(bt,220);
  const dot=kind(after,'loss').filter(c=>c.unit.startsWith('s:'));
  assert.ok(dot.length>=3); assert.ok(dot.every(c=>Math.abs(c.raw-1)<1e-8));
  assert.deepEqual(run(copy,220),after); assert.equal(copy.digest(),bt.digest());
});
test('C officer: same source group strongest, nearby foe only, expiry and restore',()=>{
  const bt=make({foes:[{z:40,x:-1,def:'bfoe:officer'},{z:40,x:1,def:'bfoe:officer'},{z:40,x:0,def:'bfoe:runner'},{z:40,x:4.3,def:'bfoe:grunt'}],props:[{z:40,x:0,def:'bprop:crate'}]});
  run(bt,20);
  const r=rec(bt,'bfoe:runner')[0], e=ent(bt,r), p=bt.l2view().entity(bt.state().field.props[0].l2);
  assert.ok(Math.abs(e.moveSpeed-baseMove('bfoe:runner')*1.25)<1e-7); assert.ok(!p.statuses.some(s=>s.effect==='l2effect:c-officer'));
  const copy=restoreBattle({checkpoint:bt.checkpoint(),content:C});
  run(bt,180); run(copy,180); assert.equal(copy.digest(),bt.digest());
  assert.ok(!ent(bt,r).statuses.some(s=>s.effect==='l2effect:c-officer'));
});
test('C mole transitions building to human and emits emergence',()=>{
  const bt=make({foes:[{z:16,x:3,def:'bfoe:mole'}]}); const seen=[];
  const cues=run(bt,260,undefined,b=>{const r=rec(b,'bfoe:mole')[0];if(r)seen.push(ent(b,r).defense);});
  assert.ok(seen.includes('building')); assert.ok(seen.lastIndexOf('human')>seen.indexOf('building'));
  assert.ok(kind(cues,'foeAct').some(c=>c.act==='emerge'&&c.ok));
});
test('C floor zone applies only while inside; same input deterministic',()=>{
  const stage={zones:[{def:'bzone:fire',x0:-2,x1:2,z0:-1,z1:4}]};
  const a=make(stage),b=make(stage);
  const cs=run(a,100); assert.ok(kind(cs,'loss').some(c=>c.cause==='fire'));
  assert.deepEqual(run(b,100),cs); assert.equal(a.digest(),b.digest());
});
test('C split death spawns two runners (not contact), drum shot and direct contact are separate',()=>{
  const s=make({foes:[{z:8,x:0,def:'bfoe:split'}]},true);
  const csSplit=run(s,20);
  assert.ok(kind(csSplit,'kill').some(c=>c.role==='squad'));
  assert.ok(kind(csSplit,'event').some(c=>c.what==='spawn'&&c.n===2));
  const fast= C.battle.require('bfoe','bfoe:split').data;
  assert.deepEqual(fast.death.map(x=>({...x})),[{kind:'spawn',foe:'bfoe:runner',count:2,spread:1,hpShare:.25}]); // APPROVED-DIFF 2026-12-29 (user: 효과가 없으면 그거부터 고친다): the two inherit a quarter of its HP.
  const drum=C.battle.require('bprop','bprop:drum').data;
  assert.notEqual(drum.contact.ability,drum.death.ability);
  const a=make({props:[{z:0.5,x:0,def:'bprop:drum'}]});
  const cs=run(a,2);assert.ok(kind(cs,'contact').some(c=>c.ok));assert.ok(kind(cs,'loss').length);
  assert.ok(!kind(cs,'event').length,'contact does not fire the shot-destruction payload');
  const shot=make({props:[{z:8,x:0,def:'bprop:drum'}]},true);
  const shotCues=run(shot,20);
  assert.ok(kind(shotCues,'event').some(c=>c.what==='explode'&&c.ok));
  assert.ok(!kind(shotCues,'loss').length,'distant shot destruction has no squad damage');
  assert.equal(kind(shotCues,'event').filter(c=>c.what==='explode'&&c.ok).length,2);
});

test('C healer damages are returned to enemies through friendly HP heal',()=>{
  const bt=make({foes:[{z:10,x:0,def:'bfoe:healer'},{z:10,x:0.6,def:'bfoe:brute'}]});
  run(bt,160);
  assert.ok(Object.keys(bt.state().stats.healing).includes('foe:healer'),JSON.stringify(bt.state().stats.healing));
});
test('C boss warning is the admitted judged shape and resolves in play',()=>{
  const bt=make({});
  assert.ok(bt.command({kind:'enterArena',boss:'bboss:mid-lost-giant',x:0,dz:10}).ok);
  let tele,st;
  const cs=run(bt,600,undefined,b=>{if(!tele&&b.view().telegraphs.length){tele=b.view().telegraphs[0];st=b.state().foes.boss.tele[0];}});
  assert.ok(tele&&st);
  const a=C.l2.require('l2ability',st.ability).data;
  assert.equal(tele.shape,a.shape.kind);
  for(const k of ['radius','length','width'])assert.equal(tele[k],a.shape[k]?.value);
  assert.equal(tele.x,st.x);assert.equal(tele.z,st.z);
  assert.ok(kind(cs,'pattern').some(c=>c.ok));
});

test('C officer: separate source type multiplies with officer group, not entity count',async()=>{
  const find=(ds,id)=>ds.find(x=>x.id===id).data;
  const ef=find(foes.l2,'l2effect:c-officer'), ab=find(foes.l2,'l2ability:c-officer'), body=find(foes.battle,'bfoe:officer');
  const extra=[d('l2effect','c-test-other',{...ef,group:'c-test-other',op:{...ef.op,multiplier:1.1}}),
    d('l2ability','c-test-other',{...ab,effects:['l2effect:c-test-other']})];
  const content=await assembleBattleContent({profile:'product',l2:[...shared,...foes.l2,...field.l2,gun,rider,...extra],
    battle:[...foes.battle,...field.battle,...testBattle,d('bfoe','c-test-other',{...body,abilities:['l2ability:c-test-other']})],
    affinity:AFFINITY_ID,descriptor:{app:'squad-ar-test',fixture:'cd-e06-c-cross-group'}});
  const bt=createBattle({config:cfg({foes:[{z:40,x:-1,def:'bfoe:officer'},{z:40,x:1,def:'bfoe:officer'},
    {z:40,x:0,def:'bfoe:runner'},{z:40,x:0.5,def:'bfoe:c-test-other'}]}),content});
  run(bt,20);
  assert.ok(Math.abs(ent(bt,rec(bt,'bfoe:runner')[0]).moveSpeed-baseMove('bfoe:runner')*1.25*1.1)<1e-7);
});

test('C drum, roll, cart and boss drum share blast contract; near shot collateral only for drums',()=>{
  const drum=C.battle.require('bprop','bprop:drum').data;
  const roll=C.battle.require('bprop','bprop:roll').data;
  assert.deepEqual(drum.death,roll.death);
  for(const id of ['cart','rolling-drum']){
    const d=C.battle.require('bfoe','bfoe:'+id).data;
    // A drum rolling on the road touches like a standing one; a cart is a foe and hits with its own attack (2026-12-23).
    assert.equal(d.contact.ability===drum.contact.ability,id==='rolling-drum',id);
    assert.equal(d.death[0].ability,drum.death.ability);
    assert.equal(d.death[0].attack,drum.death.attack);
    assert.equal(d.death[0].team,'ally');
    assert.equal(d.death[1].ability,drum.death.extra[0].ability);
    assert.equal(d.death[1].attack,drum.death.extra[0].attack);
    assert.equal(d.death[1].team,'enemy');
  }
  for(const [key,def] of [['props','bprop:drum'],['props','bprop:roll'],['foes','bfoe:cart'],['foes','bfoe:rolling-drum'],['foes','bfoe:bomb']]){
    const b=make({[key]:[{z:2.2,x:0,def}]},true);
    const cs=run(b,8);
    assert.ok(kind(cs,'kill').length,def);
    assert.ok(!kind(cs,'contact').length,def);
    assert.equal(kind(cs,'loss').some(c=>c.cause==='drum'),!def.endsWith(':bomb'),def);
    if(def.endsWith(':bomb'))assert.equal(kind(cs,'loss').length,0);
  }
});
test('C ice death slows surviving enemies, not the squad',()=>{
  const b=make({foes:[{z:8,x:0,def:'bfoe:ice'},{z:9,x:0,def:'bfoe:brute'}]},true);
  run(b,2);
  const e=rec(b,'bfoe:brute')[0];
  assert.ok(e&&ent(b,e).statuses.some(s=>s.effect==='l2effect:c-ice-death'));
  assert.ok(Math.abs(ent(b,e).moveSpeed-baseMove('bfoe:brute')*0.6)<1e-8);
});

test('C production boss approaches, strikes en route, then clashes without ranged pattern starts; restore matches',()=>{
  const bt=make({});
  assert.ok(bt.command({kind:'enterArena',boss:'bboss:c-test-walker',x:2,dz:6}).ok);
  const boss=()=>bt.state().foes.boss;
  const initial=ent(bt,boss());
  const early=run(bt,60); const after=ent(bt,boss());
  assert.ok(after.z<initial.z && Math.abs(after.x)<Math.abs(initial.x));
  let clash=false, seenWarn=false, contactTicks=0;
  for(let i=0;i<1500&&!bt.result()&&contactTicks<3;i++){
    const cs=run(bt,1); if(bt.view().telegraphs.length)seenWarn=true;
    if(kind(cs,'contact').some(c=>c.owner==='boss'&&c.ok)){clash=true;contactTicks++;}
  }
  assert.ok(seenWarn,'pattern warning during approach');
  assert.ok(clash&&contactTicks>=2,'repeated clash attacks');
  assert.equal(boss().tele.length,0);
  const copy=restoreBattle({checkpoint:bt.checkpoint(),content:C});
  assert.deepEqual(run(bt,40),run(copy,40)); assert.equal(bt.digest(),copy.digest());
});

test('C external supply crate: one saved receipt, atomic claim, duplicate refusal and deterministic restore',()=>{
  const stage={props:[{z:8,x:0,def:'bprop:reward-crate',rewardKey:'ammo-upgrade'}]};
  const b=make(stage,true);
  const cs=run(b,20);
  const rr=b.state().stats.rewards;
  assert.equal(rr.length,1); assert.equal(rr[0].key,'ammo-upgrade'); assert.equal(rr[0].claimed,false);
  assert.ok(kind(cs,'reward').some(c=>c.id===rr[0].id&&c.key===rr[0].key));
  const copy=restoreBattle({checkpoint:b.checkpoint(),content:C});
  const before=b.digest(), n=b.state().squad.n;
  assert.equal(b.command({kind:'claimReward',id:rr[0].id,commands:[{kind:'grantTroops',n:7},{kind:'grantTroops',n:-1}]}).ok,false);
  assert.equal(b.digest(),before);
  const cmd={kind:'claimReward',id:rr[0].id,commands:[{kind:'grantTroops',n:7}]};
  assert.ok(b.command(cmd).ok); assert.ok(copy.command(cmd).ok); assert.equal(b.digest(),copy.digest());
  assert.equal(b.state().squad.n,n+7);assert.equal(b.state().stats.rewards[0].claimed,true);
  assert.equal(b.command(cmd).ok,false);
  const final=restoreBattle({checkpoint:b.checkpoint(),content:C});assert.equal(final.command(cmd).ok,false);
});
test('C supply reward policy hook gets a stable receipt and can claim it in R10',()=>{
  const seen=[];
  const b=createBattle({config:cfg({props:[{z:8,x:0,def:'bprop:reward-crate',rewardKey:'random-build'}]},true),content:C,
    ports:{onFact(f){if(f.kind==='rewardEarned'){seen.push(f.receipt);return [{kind:'claimReward',id:f.receipt.id,commands:[{kind:'grantTroops',n:6}]}];}return [];}}});
  run(b,20);
  assert.equal(seen.length,1);assert.equal(b.state().squad.n,106);
  assert.equal(b.state().stats.rewards[0].claimed,true);
});

test('C drum shot also actually damages nearby enemy, not just squad collateral',()=>{
  const b=make({props:[{z:2.2,x:0,def:'bprop:drum'}],foes:[{z:3.5,x:0,def:'bfoe:brute'}]},true);
  const cs=run(b,2);
  assert.ok(kind(cs,'loss').some(c=>c.cause==='drum'));
  const r=rec(b,'bfoe:brute')[0];assert.ok(r&&ent(b,r).hp<90);
});
test('C production boss stagger is contact-only and pushes away before reapproach',()=>{
  const far=make({},true);assert.ok(far.command({kind:'enterArena',boss:'bboss:c-test-walker',x:0,dz:6}).ok);
  assert.ok(!kind(run(far,2),'bossStagger').length);
  const near=make({},true);assert.ok(near.command({kind:'enterArena',boss:'bboss:c-test-walker',x:0,dz:1.0}).ok);
  const b=near.state().foes.boss, z0=ent(near,b).z;
  const cs=run(near,2);
  assert.ok(kind(cs,'bossStagger').length);assert.ok(ent(near,b).z>z0+1);
  assert.ok(near.state().foes.boss.stun>near.state().clock.t);
  const copy=restoreBattle({checkpoint:near.checkpoint(),content:C});assert.equal(near.digest(),copy.digest());
});

test('TARGET01 all 51 production enemy types classified, hittable props and enemy scores unique',()=>{
  const ds=[...C.battle.list('bfoe'),...C.battle.list('bboss')].filter(x=>!x.id.includes('c-test'));
  assert.equal(ds.length,51); // APPROVED-DIFF 2026-12-28 (user): + bomb-dodge
  for(const {data:d} of ds){
    assert.ok(Number.isInteger(d.tier)&&d.tier>=1&&d.tier<=5);
    assert.ok(Number.isInteger(d.targetPriority)&&d.targetPriority>=0&&d.targetPriority<=100);
    assert.ok(d.tags.length>0 && new Set(d.tags).size===d.tags.length);
  }
  const props=C.battle.list('bprop').filter(x=>x.data.hittable!==false);
  assert.equal(props.length,11);
  const scores=[...ds,...props].map(x=>x.data.targetPriority);
  assert.equal(new Set(scores).size,61); // bomb-dodge stands in for bomb and keeps its score
  assert.ok(C.battle.require('bfoe','bfoe:officer').data.targetPriority>C.battle.require('bboss','bboss:lava').data.targetPriority);
});
test('TARGET02 catalog rejects invalid tier, fractional priority, unknown/duplicate tag and partial metadata',()=>{
  const base=[...foes.battle,...field.battle,...testBattle];
  const errors=[{tier:0},{tier:6},{targetPriority:-1},{targetPriority:101},{targetPriority:1.5},{tags:['unknown']},{tags:['melee','melee']},{tags:undefined}];
  for(const patch of errors){
    const battle=base.map(x=>{
      if(x.id!=='bfoe:grunt')return x;
      const data={...x.data,...patch}; if(data.tags===undefined)delete data.tags; return {...x,data};
    });
    assert.throws(()=>compileBattleContent({profile:'product',l2:[...shared,...foes.l2,...field.l2,gun],battle,affinity:AFFINITY_ID}));
  }
});
test('TARGET03 tier and value independent, range enforced, deterministic ties, old HP policy unchanged',()=>{
  const origin={x:0,z:0}, mk=(id,z,hp)=>({id,x:0,z,r:0.5,hp,circles:null});
  const xs=[mk(1,10,100),mk(2,4,90),mk(3,3,10),mk(4,30,999),mk(5,3,10)];
  const table={1:{tier:5,targetPriority:85},2:{tier:3,targetPriority:76},3:{tier:2,targetPriority:95},4:{tier:5,targetPriority:100},5:{tier:2,targetPriority:95}};
  const meta=id=>table[id];
  for(const candidates of [xs,[...xs].reverse()]){
    assert.equal(pickTarget(origin,candidates,15,'highestTier',meta).id,1);
    assert.equal(pickTarget(origin,candidates,15,'valueTarget',meta).id,3);
    assert.equal(pickTarget(origin,candidates,15,'highestHp',meta).id,1);
  }
  assert.equal(pickTarget(origin,[xs[3]],15,'valueTarget',meta),null);
  assert.equal(pickTarget(origin,[xs[0],xs[2]],15,'valueTarget').id,3);
  const ctx={st:{registry:{1:{kind:'foe',def:'bfoe:officer'},2:{kind:'prop',def:'bprop:wall'},3:{kind:'gate',def:null}}},def:id=>C.battle.require(id.split(':')[0],id).data};
  assert.deepEqual(targetMetadata(ctx,1),{tier:3,targetPriority:95,tags:['support']});
  assert.equal(targetMetadata(ctx,2).tier,0);assert.equal(targetMetadata(ctx,2).targetPriority,58);
  assert.equal(targetMetadata(ctx,3).targetPriority,0);
});
const targetStage={foes:[{z:6,x:0,def:'bfoe:grunt'},{z:8,x:-1,def:'bfoe:brute'},{z:10,x:1,def:'bfoe:bomb'},{z:30,x:0,def:'bfoe:officer'}]};
const targetHp=(bt,k)=>ent(bt,rec(bt,'bfoe:'+k)[0]).hp;
test('TARGET04 actual weapon selects value or tier using live domain registry; checkpoint deterministic',()=>{
  for(const [aim,hit,other] of [['valueTarget','bomb','brute'],['highestTier','brute','bomb'],['highestHp','brute','bomb']]){
    const bt=createBattle({config:{...cfg(targetStage),squad:'bsquad:c-test-'+aim},content:C});
    run(bt,12);
    assert.ok(targetHp(bt,hit)<C.battle.require('bfoe','bfoe:'+hit).data.hp,aim);
    assert.equal(targetHp(bt,other),C.battle.require('bfoe','bfoe:'+other).data.hp,aim);
    assert.equal(targetHp(bt,'officer'),45);
    const copy=restoreBattle({checkpoint:bt.checkpoint(),content:C});
    assert.deepEqual(run(bt,24),run(copy,24));assert.equal(bt.digest(),copy.digest());
  }
});
test('TARGET05 special, hero, support and facility select actual value target without altering nearest body',()=>{
  for(const loadout of [
    {specials:['bspecial:c-test-value']},
    {hero:'bhero:c-test-value'},
    {supports:['bsupport:c-test-value']},
    {facilities:[{def:'bfacility:c-test-value',x:0,z:0}]}
  ]){
    const base=cfg(targetStage);
    const bt=createBattle({config:{...base,loadout:{...base.loadout,...loadout}},content:C});
    run(bt,12,{skill:true});
    assert.ok(targetHp(bt,'bomb')<C.battle.require('bfoe','bfoe:bomb').data.hp,JSON.stringify(loadout));
    assert.equal(targetHp(bt,'brute'),90);
  }
});


test('TARGET06 point range filters centres before ranking; target range still includes body edge',()=>{
  const o={x:0,z:0}, inside={id:1,x:0,z:3,r:0.5,hp:10,circles:null},
    edge={id:2,x:0,z:14.75,r:1,hp:100,circles:null}, boundary={...edge,z:14};
  const meta=id=>id===2?{tier:3,targetPriority:90}:{tier:1,targetPriority:10};
  for(const policy of ['highestTier','valueTarget','highestHp','nearest']){
    assert.equal(pickTarget(o,[inside,edge],14,policy,meta,'point').id,1);
    assert.equal(pickTarget(o,[edge],14,policy,meta,'point'),null);
    assert.equal(pickTarget(o,[boundary],14,policy,meta,'point').id,2);
    assert.equal(pickTarget(o,[edge],14,policy,meta,'target').id,2);
  }
});
test('TARGET07 point hero, support, facility activate on eligible near foe for both new policies',()=>{
  const stage={foes:[{z:3,x:0,def:'bfoe:c-test-static-grunt'},{z:14.75,x:0,def:'bfoe:c-test-static-brute'}]};
  for(const aim of ['highestTier','valueTarget','nearest']){
    for(const source of ['hero','support','facility']){
      const base=cfg(stage);
      const id='c-test-point-'+aim;
      const loadout=source==='hero'?{hero:'bhero:'+id}:source==='support'?{supports:['bsupport:'+id]}:{facilities:[{def:'bfacility:'+id,x:0,z:0}]};
      const bt=createBattle({config:{...base,loadout:{...base.loadout,...loadout}},content:P});
      run(bt,12,{skill:true});
      const st=bt.state();
      const uses=source==='hero'?st.forces.hero.uses:source==='support'?st.forces.supports[0].uses:st.raidFac.list[0].c.acts;
      assert.ok(uses>0,aim+' '+source);
      assert.ok(ent(bt,rec(bt,'bfoe:c-test-static-grunt')[0]).hp<30);
      assert.equal(ent(bt,rec(bt,'bfoe:c-test-static-brute')[0]).hp,90);
      const copy=restoreBattle({checkpoint:bt.checkpoint(),content:P});
      assert.deepEqual(run(bt,12,{skill:true}),run(copy,12,{skill:true}));assert.equal(bt.digest(),copy.digest());
    }
  }
});
test('TARGET08 mark-first point facility ignores out-of-range centre marked by target facility',()=>{
  const base=cfg({foes:[{z:3,x:0,def:'bfoe:c-test-static-grunt'},{z:14.75,x:0,def:'bfoe:c-test-static-brute'}]});
  const bt=createBattle({config:{...base,loadout:{...base.loadout,facilities:[{def:'bfacility:c-test-marker',x:0,z:0},{def:'bfacility:c-test-point-valueTarget',x:0,z:0}]}},content:P});
  run(bt,24);
  const far=rec(bt,'bfoe:c-test-static-brute')[0],st=bt.state();
  assert.ok(st.raidFac.marks[far.l2]!==undefined,'entity marker reaches body edge');
  assert.ok(st.raidFac.list[1].c.acts>=2,'point facility keeps firing despite invalid mark');
  assert.ok(ent(bt,far).hp<90,'entity attack still reaches edge');
});

test('B1 rolling drum uses prop label, retains foe registry, moves and excludes officer/healer effects',()=>{
  const bt=make({foes:[{z:40,x:0,def:'bfoe:officer'},{z:40,x:1,def:'bfoe:healer'},{z:40,x:0.5,def:'bfoe:runner'},{z:40,x:-0.5,def:'bfoe:rolling-drum'}]});
  run(bt,1);
  const drum=rec(bt,'bfoe:rolling-drum')[0], z=ent(bt,drum).z;
  run(bt,20);
  const e=ent(bt,drum), runner=ent(bt,rec(bt,'bfoe:runner')[0]);
  assert.equal(e.label,'prop');assert.equal(bt.state().registry[drum.l2].kind,'foe');
  assert.equal(e.targetMeta.definitionId,'bfoe:rolling-drum');assert.ok(e.z<z);
  assert.equal(e.moveSpeed,5);assert.ok(runner.statuses.some(s=>s.effect==='l2effect:c-officer'));
  assert.ok(!e.statuses.some(s=>s.effect==='l2effect:c-officer'));
  const cp=bt.checkpoint(), copy=restoreBattle({checkpoint:cp,content:C});
  assert.deepEqual(run(copy,20),run(bt,20));assert.equal(copy.digest(),bt.digest());
  const bad=structuredClone(cp);bad.l2.entities.find(x=>x.id===drum.l2).label='foe';
  assert.throws(()=>restoreBattle({checkpoint:bad,content:C}),/target metadata/);
});
test('B4 pad x/z centre boundaries, legacy full-width and malformed range admission',()=>{
  const ctx={stage:{pads:[{x0:-2,x1:0,z0:1,z1:3,mul:2}]},st:{squad:{x:-2,z:1}}};
  assert.ok(padsAt(ctx).length);assert.equal(forwardMul(ctx),2);
  ctx.st.squad.x=0;ctx.st.squad.z=3;assert.ok(padsAt(ctx).length);
  ctx.st.squad.x=0.001;assert.ok(!padsAt(ctx).length);assert.equal(forwardMul(ctx),1);
  ctx.st.squad.x=-1;ctx.st.squad.z=3.001;assert.ok(!padsAt(ctx).length);
  ctx.stage.pads=[{z0:0,z1:5,mul:2}];ctx.st.squad.x=4;assert.ok(padsAt(ctx).length);
  for(const pad of [{x0:1},{x1:1},{x0:2,x1:1},{x0:-6,x1:1},{x0:-1,x1:6},{x0:NaN,x1:1}])
    assert.throws(()=>make({pads:[{z0:0,z1:3,mul:2,...pad}]}),/pads/);
});
test('B4 two lanes, entry/exit, fixed lateral speed and checkpoint replay',()=>{
  const stage={speed:1,pads:[{x0:-5,x1:0,z0:0,z1:100,mul:2}]};
  const l=make(stage),r=make(stage);
  run(l,30,{tx:-3});run(r,30,{tx:3});
  const zl=l.state().squad.z,zr=r.state().squad.z;
  run(l,1,{dir:0});run(r,1,{dir:0});
  assert.ok(Math.abs(l.state().squad.z-zl-2*DT)<1e-8);
  assert.ok(Math.abs(r.state().squad.z-zr-DT)<1e-8);
  const copy=restoreBattle({checkpoint:l.checkpoint(),content:C});
  assert.deepEqual(run(copy,60,{tx:3}),run(l,60,{tx:3}));assert.equal(copy.digest(),l.digest());
  const z=l.state().squad.z;run(l,1,{dir:0});assert.ok(Math.abs(l.state().squad.z-z-DT)<1e-8);
  const a=make({pads:[{z0:0,z1:100,mul:2}]}),b=make({});
  run(a,15,{dir:1});run(b,15,{dir:1});
  assert.ok(Math.abs(a.state().squad.vx-VMAX)<1e-8);
  assert.ok(Math.abs(b.state().squad.vx-VMAX)<1e-8);
});

test('B1 actual production healer excludes rolling drum and boss summon retains movement owner',()=>{
  const l2=createL2Session({catalog:C.l2,affinity:AFFINITY_ID,seed:7});
  const src=l2.spawn(unitSpec({label:'foe',x:0,z:0,abilities:[slot('c-heal',false)]}));
  const t=l2.spawn(unitSpec({label:'foe',x:0,z:1,hp:10}));
  const drumLabel=C.battle.require('bfoe','bfoe:rolling-drum').data.targetLabel;
  const drum=l2.spawn(unitSpec({label:drumLabel,x:1,z:1,hp:10,defense:'building'}));
  const act=l2.activate(src,'l2ability:c-heal');assert.ok(act.ok,JSON.stringify(act));
  assert.ok(l2.entity(t).hp>10);assert.equal(l2.entity(drum).hp,10);
  const bt=make({});assert.ok(bt.command({kind:'enterArena',boss:'bboss:lava',x:0,dz:35}).ok);
  for(let i=0;i<1200&&!rec(bt,'bfoe:hot-drum').length&&!bt.result();i++)run(bt,1,{dir:0});
  const body=rec(bt,'bfoe:hot-drum')[0];assert.ok(body,'lava throw must spawn a burning drum');
  const before=ent(bt,body);assert.equal(before.label,'prop');assert.equal(bt.state().registry[body.l2].kind,'foe');
  const copy=restoreBattle({checkpoint:bt.checkpoint(),content:C});
  assert.deepEqual(run(copy,12),run(bt,12));assert.equal(copy.digest(),bt.digest());
  assert.ok(ent(bt,body).z<before.z);
});
test('B2 source targetIds selects the shooter and hitTarget independently selects the victim',()=>{
  const shot=(def,squad,grants)=>{
    const config=cfg({foes:[{def,x:0,z:8}]});if(squad)config.squad=squad;
    const b=createBattle({config,content:C});
    if(grants)assert.ok(b.command({kind:'setMods',add:Array.from({length:grants},(_,i)=>({mod:'bmod:c-test-hit-rider',src:'fixture:'+i}))}).ok);
    run(b,1);
    const e=ent(b,rec(b,def)[0]);
    const copy=restoreBattle({checkpoint:b.checkpoint(),content:C});
    assert.deepEqual(run(copy,30),run(b,30));assert.equal(copy.digest(),b.digest());
    return C.battle.require('bfoe',def).data.hp-e.hp;
  };
  const base=shot('bfoe:shield',null,0), mod=shot('bfoe:shield',null,1);
  assert.ok(base>0);assert.ok(Math.abs(mod-base*1.5)<1e-8);
  assert.ok(Math.abs(shot('bfoe:shield',null,2)-mod)<1e-8,'same rider ID stays deduped across grants');
  assert.ok(Math.abs(shot('bfoe:shield','bsquad:c-test-valueTarget',1)-base)<1e-8);
  assert.equal(shot('bfoe:grunt',null,1),shot('bfoe:grunt',null,0));
});
test('B4 pad entry and exit preserve fixed lateral speed, including restore',()=>{
  const a=make({speed:1,pads:[{z0:0,z1:0.45,mul:1.5}]});
  run(a,15,{dir:1});assert.ok(Math.abs(a.state().squad.vx-VMAX)<1e-8);
  const copy=restoreBattle({checkpoint:a.checkpoint(),content:C});
  assert.deepEqual(run(copy,6,{dir:1}),run(a,6,{dir:1}));assert.equal(copy.digest(),a.digest());
  assert.ok(Math.abs(a.state().squad.vx-VMAX)<1e-8);
  const b=make({speed:1,pads:[{z0:0.21,z1:2,mul:1.5}]});
  run(b,12,{dir:1});assert.ok(Math.abs(b.state().squad.vx-VMAX)<1e-8);
  run(b,5,{dir:1});assert.ok(Math.abs(b.state().squad.vx-VMAX)<1e-8);
});

test('C1 final forms have independent IDs: the named kit plus one combo, hitting harder',()=>{
  for(const k of ['desert','snow','city','forest','lava','park']){
    const normal=C.battle.require('bboss','bboss:'+k), king=C.battle.require('bboss','bboss:'+k+'-king');
    assert.notEqual(normal.id,king.id);
    const n=normal.data,f=king.data,roles=d=>d.patterns.map(p=>p.role);
    assert.deepEqual(roles(f).slice(0,-1),roles(n),k);assert.equal(f.patterns.at(-1).kind,'combo',k);
    for(const key of ['hp','halfX','depth','defense','gap'])assert.deepEqual(f[key],n[key],k+' '+key);
    // Great Urak alone recoils 2m instead of 9m; charge interruption and brawl parameters stay shared.
    assert.deepEqual({...f.stagger},k==='desert'?{...n.stagger,push:2}:{...n.stagger},k+' stagger');
    // Same line and same advance; a king only leaves it later and less often, to keep room for its combo.
    const at=s=>s.advance?{...s,advance:{...s.advance,first:0,every:0}}:s;
    assert.deepEqual(at(f.style),at(n.style),k+' style');if(n.style.advance)assert.ok(f.style.advance.every>n.style.advance.every||k==='city',k);
    assert.ok(f.targetPriority>n.targetPriority&&f.attack>n.attack,k);
  }
});
