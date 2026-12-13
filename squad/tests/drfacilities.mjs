import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from './archived-pre-e07/core.js';
import {getDefenseLayout,FACILITY_IDS,FACILITY_TRIAL,initRaidFacilities,stepRaidFacilities,absorbFacilityContact,damageFacilityOnBreach,recordFacilityLoss,getFacilityResultStats} from './archived-pre-e07/facilities.js';
import { normalize, defaults } from '../assets/store.js';
import {claimDirectRaidSettlement,raidDue} from '../assets/guard.js';
import {facCount,facUnlocked,buildFac,syncDefense,facCost} from '../assets/defense.js';
import fs from 'node:fs';
const layout=getDefenseLayout({fort:{fac:Object.fromEntries(FACILITY_IDS.map(id=>[id,1]))}});
test('DR candidate config and runtime default agree',()=>assert.deepEqual(FACILITY_TRIAL,JSON.parse(fs.readFileSync(new URL('../tools/dr3-config.json',import.meta.url),'utf8')).combat.effectCandidates));
test('DR ownership normalized, independent slots, lock and no purchase mutation',()=>{const d=normalize({...defaults(),fort:{fac:{barricade:2,mg_tower:1,mortar:2},scar:[]}});assert.equal(d.fort.fac.mortar,2);assert.equal(facCount(d),1);assert.deepEqual(normalize(d).fort,d.fort);d.maxL=29;assert.equal(facUnlocked(d,'mg_tower'),false);const before=JSON.stringify(d);assert.equal(buildFac(d,'mg_tower').ok,false);assert.equal(JSON.stringify(d),before);});
test('DR wall break is transient and does not consume engineer wall',()=>{const opt={k:6,c:1,n:100,gun:1,fixedFront:true,units:[{cls:'engineer',grade:1}],facilities:layout};const s=C.newRaid(opt),w=s.raid.wall,f=s.raid.facilities[0];assert.equal(absorbFacilityContact(s,f.hp+2,0,-2),2);assert.equal(f.state,'BROKEN');assert.equal(s.raid.wall,w);assert.equal(C.newRaid(opt).raid.facilities[0].state,'READY');});
test('DR real engine deterministic and legacy ignores candidate',()=>{const opt={k:6,c:1,n:100,gun:1,fixedFront:true,facilities:layout};const a=C.newRaid(opt),b=C.newRaid(opt);for(let i=0;i<1200;i++){C.step(a,{tx:0});C.step(b,{tx:0});}assert.equal(C.stateHash(a),C.stateHash(b));assert.ok(getFacilityResultStats(a).some(f=>f.activations>0));assert.equal(C.newRaid({...opt,fixedFront:false}).raid.facilities,undefined);assert.equal(C.newRaid({...opt,fix:true}).raid.facilities,undefined);});
test('DR loss ledger reserves disjoint integer shares',()=>{const s={raid:{},squad:{n:100},tick:0,ev:[],foes:[]};initRaidFacilities(s,layout,10);s.squad.n=50;recordFacilityLoss(s,50,30,true);assert.equal(s.raid.facilityState.ledger.eligible,20);const ops={hit(){},bossHit(){},gain(n){s.squad.n+=n;}};stepRaidFacilities(s,ops);const l=s.raid.facilityState.ledger;assert.ok(l.returned>0);assert.equal(l.eligible+l.returned+l.unrecoverable,l.lost);});

test('DR snapshot replay, other facility break and no persisted damage',()=>{const opt={k:9,c:1,n:100,gun:1,fixedFront:true,facilities:layout};const a=C.newRaid(opt);for(let i=0;i<360;i++)C.step(a,{tx:0});const b=C.restore(C.snapshot(a));assert.ok(b);for(let i=0;i<180;i++){C.step(a,{tx:2});C.step(b,{tx:2});}assert.equal(C.stateHash(a),C.stateHash(b));damageFacilityOnBreach(a,100,-4.1,-2);assert.equal(a.raid.facilities.find(f=>f.id==='mg_tower').state,'BROKEN');assert.equal(C.newRaid(opt).raid.facilities.find(f=>f.id==='mg_tower').state,'READY');});
test('DR current version purchase: separate slot, exact price, failed duplicate unchanged',()=>{const d=defaults();d.maxL=46;d.cur=46;for(let l=1;l<46;l++)d.stars[l]=2;syncDefense(d);const r=raidDue(d);assert.ok(r);d.raid.done[r.L]='direct';d.coins=1e8;d.parts=999;const slots=facCount(d),cost=facCost(d,'mg_tower'),coin=d.coins,parts=d.parts;assert.ok(buildFac(d,'mg_tower',0).ok);assert.equal(d.coins,coin-cost.coin);assert.equal(d.parts,parts-cost.parts);assert.equal(facCount(d),slots);const before=JSON.stringify(d);assert.equal(buildFac(d,'mg_tower',0).ok,false);assert.equal(JSON.stringify(d),before);assert.equal(normalize(d).fort.fac.mg_tower,1);});
test('DR settlement claim exact attempt id and active alert',()=>{const d=defaults();d.maxL=46;syncDefense(d);const r=raidDue(d);assert.ok(r);assert.equal(claimDirectRaidSettlement(d,r.c,r.k,'a'),true);const saved=normalize(d);assert.equal(claimDirectRaidSettlement(saved,r.c,r.k,'a'),false);assert.equal(claimDirectRaidSettlement(saved,r.c,r.k,'b'),true);saved.raid.done[r.L]='direct';assert.equal(claimDirectRaidSettlement(saved,r.c,r.k,'c'),false);});


// Test A: separate assertions, pinned trial source; no changes to product or prior assertions.
import {facilityMoveRate,facilitySupplyRate} from './archived-pre-e07/facilities.js';
import {facSlots,raidOpts} from '../assets/defense.js';
function single(id){
  const s={raid:{},squad:{n:100},tick:0,ev:[],foes:[]};
  initRaidFacilities(s,getDefenseLayout({fort:{fac:{[id]:1}}}),100);
  const ops={hit(o,n){o.hp-=n;if(o.hp<=0)o.alive=false;},bossHit(o,n){o.hp-=n;},gain(n){s.squad.n+=n;}};
  return {s,f:s.raid.facilities[0],ops};
}
function foe(id,x,z,hp=100){return {id,x,z,hp,alive:true};}
test('Test A: individual tower/MG/mortar actually damage eligible foes, with delay and clipped credit',()=>{
  const a=single('tower');a.s.foes=[foe(1,-3.9,15,5)];
  stepRaidFacilities(a.s,a.ops);
  assert.equal(a.s.foes[0].alive,false);
  assert.equal(a.f.contribution.damage,5);
  assert.ok(a.s.ev.some(e=>e.t==='fac_mark'&&e.targetId===1));
  const b=single('mg_tower');b.s.foes=[foe(2,-4.1,8),foe(3,4.1,8)];
  for(let t=0;t<=12;t++){b.s.tick=t;stepRaidFacilities(b.s,b.ops);}
  assert.equal(b.s.ev.filter(e=>e.t==='fac_fire').length,3);
  assert.ok(Math.abs(b.f.contribution.damage-100*b.f.spec.damage)<1e-8);
  assert.equal(b.s.foes[1].hp,100);
  const c=single('mortar');c.s.foes=[foe(4,4.1,19),foe(5,4.3,19),foe(6,-4,19)];
  stepRaidFacilities(c.s,c.ops);
  assert.equal(c.f.contribution.damage,0);
  const p=c.s.raid.facilityState.projectiles[0];assert.ok(p);
  c.s.tick=p.at-1;stepRaidFacilities(c.s,c.ops);
  assert.equal(c.f.contribution.damage,0);
  c.s.tick=p.at;stepRaidFacilities(c.s,c.ops);
  assert.ok(c.s.foes[0].hp<100&&c.s.foes[1].hp<100);
  assert.equal(c.s.foes[2].hp,100);
  assert.ok(Math.abs(c.f.contribution.damage-(200*c.f.spec.damage))<1e-8);
});
test('Test A: lamp, magazine, bell, infirmary independently affect movement/fire/loss ledger',()=>{
  const a=single('lamp');assert.ok(facilityMoveRate(a.s,foe(1,0,8))<1);assert.equal(facilityMoveRate(a.s,foe(2,0,50)),1);
  a.f.state='BROKEN';assert.equal(facilityMoveRate(a.s,foe(1,0,8)),1);
  const b=single('magazine');assert.equal(facilitySupplyRate(b.s),1);stepRaidFacilities(b.s,b.ops);
  assert.ok(facilitySupplyRate(b.s)>1);damageFacilityOnBreach(b.s,100,b.f.x,b.f.z);assert.equal(facilitySupplyRate(b.s),1);
  for(const id of ['bell','infirmary']){
    const c=single(id);c.s.squad.n=50;recordFacilityLoss(c.s,50,30,true);
    stepRaidFacilities(c.s,c.ops);const l=c.s.raid.facilityState.ledger;
    assert.ok(c.s.squad.n>50);assert.equal(c.s.squad.n-50,l.returned);
    assert.equal(l.returned+l.eligible+l.unrecoverable,50);assert.ok(l.returned<=20);
    c.f.state='BROKEN';const n=c.s.squad.n;c.s.tick+=1000;stepRaidFacilities(c.s,c.ops);assert.equal(c.s.squad.n,n);
  }
});
test('Test A: DR removes legacy direct boosts but keeps consumable and real engineer/medic',()=>{
  const opt={k:9,c:1,n:100,gun:3,fixedFront:true,units:[{cls:'engineer',grade:1},{cls:'medic',grade:1}]};
  const base=C.newRaid({...opt,fire:1});
  const dr=C.newRaid({...opt,fire:3,wall:3,lamp:3,medic:1,facilityAmmo:1,facilities:layout});
  assert.equal(dr.fireLv,base.fireLv);
  assert.equal(dr.raid.wall,base.raid.wall);
  assert.equal(dr.raid.front.lamp,base.raid.front.lamp);
  assert.deepEqual(dr.squad.sp,base.squad.sp);
  const absent=C.newRaid(opt),empty=C.newRaid({...opt,facilities:[]});
  for(let i=0;i<180;i++){C.step(absent,{tx:0});C.step(empty,{tx:0});}
  assert.equal(C.stateHash(absent),C.stateHash(empty));
});
test('Test A: real core facility damage credit, actual kills, and loss ledger conservation',()=>{
  const s=C.newRaid({k:9,c:1,n:100,gun:3,fixedFront:true,facilities:layout,units:[{cls:'medic',grade:1},{cls:'engineer',grade:1}]});
  let hit=0;
  for(let i=0;i<4200&&!['won','lost'].includes(s.phase);i++){
    C.step(s,{tx:0});
    for(const e of s.ev)if(e.t==='fac_hit')hit+=e.amount;
    const l=s.raid.facilityState.ledger;
    assert.equal(l.eligible+l.returned+l.unrecoverable,l.lost);
  }
  const rows=getFacilityResultStats(s),credited=rows.reduce((n,f)=>n+f.damage,0);
  assert.ok(credited>0&&s.stats.kills>0);
  assert.ok(Math.abs(credited-hit)<1e-6);
  for(const f of rows)assert.ok(Math.abs(f.damage-(s.stats.dmg[f.id]||0))<1e-6);
});
function ready(){
  const d=defaults();d.maxL=46;d.cur=46;for(let l=1;l<46;l++)d.stars[l]=2;
  syncDefense(d);let r=raidDue(d);if(r)d.raid.done[r.L]='direct';
  d.coins=1e8;d.parts=999;return d;
}
function refuse(d,id,lv){const before=JSON.stringify(d);assert.equal(buildFac(d,id,lv).ok,false,id);assert.equal(JSON.stringify(d),before,id);}
test('Test A: all purchase failures are no-op; dedicated slots and exact level costs',()=>{
  const d=ready();d.guard.bp.tower=1;d.guard.bp.magazine=1;
  const ids=['barricade','tower','lamp','bell','magazine','infirmary'];
  d.fort.fac=Object.fromEntries(ids.slice(0,facSlots(d)).map(id=>[id,1]));
  const count=facCount(d);const unused=ids.find(id=>!d.fort.fac[id]);if(unused)refuse(d,unused,0);
  for(const id of ['mg_tower','mortar']){
    for(let lv=0;lv<3;lv++){
      const c=facCost(d,id),coin=d.coins,parts=d.parts;
      assert.ok(buildFac(d,id,lv).ok,id+':'+lv);
      assert.equal(d.coins,coin-c.coin);assert.equal(d.parts,parts-c.parts);
      assert.equal(facCount(d),count);refuse(d,id,lv);
    }
    refuse(d,id,3);
  }
  const a=ready();a.coins=0;refuse(a,'mg_tower',0);
  const b=ready();b.fort.fac.mg_tower=1;delete b.guard.bp.tower;refuse(b,'mg_tower',1);
  const c=ready();c.fort.fac.mg_tower=1;c.guard.bp.tower=1;c.parts=0;refuse(c,'mg_tower',1);
  const e=ready();e.maxL=44;refuse(e,'mortar',0);
  const alarm=defaults();alarm.maxL=46;syncDefense(alarm);alarm.coins=1e8;alarm.parts=999;assert.ok(raidDue(alarm));refuse(alarm,'mg_tower',0);
  assert.deepEqual(normalize(d).fort,d.fort);
});

// DR regression: default auto uses additive Q, no legacy multiplication, and inactive ownership remains visible.
import {autoCalc,raidBellReturned} from '../assets/defense.js';
test('DR default auto Q is independent of guard upgrades and excludes inactive facilities',()=>{
 const d=ready();d.fort.fac={tower:1,mg_tower:1,mortar:1};d.fort.scar=['mortar'];
 const a=autoCalc(d,1,9),legacy=autoCalc(d,1,9,{},null);
 assert.equal(a.F,0);assert.ok(a.Q>0);assert.equal(a.R0,(a.P+a.Q)/a.T);
 assert.equal(legacy.R0,legacy.P*(1+legacy.F)/legacy.T);
 d.guard.n+=10;const b=autoCalc(d,1,9);assert.equal(a.Q,b.Q);assert.ok(b.P>a.P);
 d.fort.scar=['tower','mg_tower','mortar'];assert.equal(autoCalc(d,1,9).Q,0);
});
test('DR all-inactive ownership is visible without effects or phantom bell return',()=>{
 const d=ready();d.fort.fac={bell:2,lamp:1};d.fort.scar=['bell','lamp'];
 const o={k:9,c:1,n:100,gun:1,fixedFront:true},a=C.newRaid(o);
 const b=C.newRaid({...o,facilities:getDefenseLayout(d),wall:3,fire:3,lamp:3,medic:1,facilityAmmo:0});
 assert.equal(b.raid.facilities.length,2);assert.ok(b.raid.facilities.every(f=>f.state==='INACTIVE'));
 assert.equal(b.raid.facilityState,undefined);assert.equal(b.raid.front.lamp,a.raid.front.lamp);
 for(let i=0;i<180;i++){C.step(a,{tx:0});C.step(b,{tx:0});}assert.equal(C.stateHash(a),C.stateHash(b));
 d.fort.scar=[];b.stats.lost=50;assert.equal(raidBellReturned(b,d),0);
});
test('DR result bell uses actual recorded return even if save changes',()=>{
 const d=ready(),c=single('bell');c.s.raid.front={};c.s.squad.n=50;recordFacilityLoss(c.s,50,0,true);
 stepRaidFacilities(c.s,c.ops);d.fort.fac.bell=3;
 c.s.stats={lost:50};assert.equal(raidBellReturned(c.s,d),c.f.contribution.returned);assert.ok(raidBellReturned(c.s,d)>0);
});
