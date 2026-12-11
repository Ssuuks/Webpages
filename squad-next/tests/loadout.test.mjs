import test from "node:test";
import assert from "node:assert/strict";
import { buildLoadoutSnapshot } from "../src/domain/roster.ts";
import { emptyGameState } from "../src/contracts/state.ts";
import { parseCatalog } from "../src/contracts/catalog.ts";
import { deepFreeze } from "../src/contracts/schema.ts";
import { makeCatalog, src, T, fact } from "./fixtures/catalog-fixture.mjs";

function fixture() {
  const c = makeCatalog();
  const gun = (id, damage) => ({id,name:id,damage,intervalSec:0.25,rangeM:12,pierce:2,maxLevel:5,levelCost:{steps:[]},damagePerLevel:0.25,unlock:T,reveal:T,spriteId:null,source:src});
  c.guns = [gun("g_base",8),gun("g_other",16)];
  const ammo = (id,acquire,reveal=T) => ({id,name:id,effect:{kind:"none"},acquire,reveal,iconId:null,source:src});
  c.ammo = [ammo("a_base",{kind:"default"}),ammo("a_next",{kind:"condition",unlock:fact("milestone","m_one")}),ammo("a_hidden",{kind:"default"},fact("milestone","m_two"))];
  const k = c.kits[0];
  k.passive = [{kind:"ammo-effect-mul",value:{table:[2,3]}},{kind:"loss-reduction",causes:["gate","foe"],frac:{lerp:[0,0.5]}},{kind:"knockback",reach:{table:[1,2]},side:2,push:3,stunSec:4,bossStunSec:5}];
  k.active = {name:"skill",cooldownSec:{lerp:[20,12]},durationSec:{table:[2,3,4]},effects:[{kind:"damage-mul",value:{lerp:[1,2]},includeGateFire:true},{kind:"gate-boost",rows:2}]};
  k.supportPassive = [{kind:"ammo-effect-mul",value:4}];
  c.kits.push({id:"k_support",maxLevel:3,passive:[{kind:"ammo-effect-mul",value:10}],active:k.active,supportPassive:[{kind:"ammo-effect-mul",value:{table:[1,2,3]}},{kind:"fire-rate-mul",value:{lerp:[1,3]}}],source:src});
  for (const id of ["support","away","unowned","extra"]) c.actors.push({...c.actors[0],id,name:id,kitId:"k_support",portraitId:null});
  c.growth.supportSlots = [{when:T,value:1},{when:fact("milestone","m_one"),value:2}];
  c.growth.upgradeTracks = [["u_start","start-troops",2],["u_fire","fire",0.25],["u_supply","supply",0.5]].map(([id,stat,perLevel])=>({id,stat,perLevel,cost:{steps:[]},caps:[{when:T,value:5}],source:src}));
  c.research = [{id:"r_one",name:"Research",maxLevel:5,cost:{steps:[]},unlock:T,reveal:T,source:src,effects:[{stat:"start-troops",perLevel:3},{stat:"fire",perLevel:0.5},{stat:"coin-gain",perLevel:7},{stat:"special-level",perLevel:1},{stat:"dispatch-reward",perLevel:100}]}];
  const special=(id,unlock)=>({id,name:id,role:"medic",unlock,maxLevel:3,params:{},spriteId:null,source:src});
  c.specials=[special("s_open",T),special("s_locked",fact("milestone","m_two"))];
  return parseCatalog(c);
}
function game(){
  const g=emptyGameState(7);
  g.gunLevels={g_base:1,g_other:3};
  g.loadout={leader:null,supports:[],gunId:"g_other",ammoId:"a_base"};
  return g;
}
const owned = (level,rank=1)=>({level,rank,shards:0});

test("U09-loadout: V0 leaderless snapshot, catalog numbers and neutral modifiers",()=>{
  const c=fixture(),g=game();
  assert.deepEqual(buildLoadoutSnapshot(deepFreeze(g),c),{
    leader:null,supports:[],gun:{gunId:"g_other",level:3,damage:24,intervalSec:0.25,rangeM:12,pierce:2},
    ammo:{ammoId:"a_base",effectMul:1},startTroops:10,fireMul:1,supplyMul:1,coinGainPct:0,
    specials:[{specialId:"s_open",maxLevel:3}]
  });
});

test("U09-loadout: leader and support effects resolve at own levels, active excluded from ammo product",()=>{
  const c=fixture(),g=game();
  g.roster={hero:owned(3,2),support:owned(2,3)};
  g.loadout.leader="hero";g.loadout.supports=["support"];
  const snap=buildLoadoutSnapshot(deepFreeze(g),c);
  assert.deepEqual(snap.leader,{actorId:"hero",kitId:"k_hero",level:3,rank:2,
    passive:[{kind:"ammo-effect-mul",value:3},{kind:"loss-reduction",causes:["gate","foe"],frac:0.25},{kind:"knockback",reach:2,side:2,push:3,stunSec:4,bossStunSec:5}],
    active:{cooldownSec:16,durationSec:4,effects:[{kind:"damage-mul",value:1.5,includeGateFire:true},{kind:"gate-boost",rows:2}]}});
  assert.deepEqual(snap.supports,[{actorId:"support",kitId:"k_support",level:2,rank:3,passive:[{kind:"ammo-effect-mul",value:2},{kind:"fire-rate-mul",value:2}]}]);
  assert.equal(snap.ammo.effectMul,6);
  assert.equal(snap.fireMul,1);
});

test("U09-loadout: stale, duplicate, away and over-cap slots excluded in original order",()=>{
  const c=fixture(),g=game();
  g.roster={hero:owned(1),support:owned(1),away:owned(1),extra:owned(1),missing:owned(1)};
  g.dispatch=[{id:"d",actorId:"away",destinationId:"dest",startDay:0,returnDay:1}];
  g.loadout.leader="away";g.loadout.supports=["away","unowned","missing","support","support","extra"];
  let snap=buildLoadoutSnapshot(g,c);
  assert.equal(snap.leader,null);
  assert.deepEqual(snap.supports.map(x=>x.actorId),["support"]);
  g.campaign.milestones.m_one={day:0};
  g.loadout.leader="support";
  snap=buildLoadoutSnapshot(g,c);
  assert.deepEqual(snap.supports.map(x=>x.actorId),["extra"]);
});

test("U09-loadout: upgrades and research combine by stat, specials use live conditions",()=>{
  const c=fixture(),g=game();
  g.upgrades={u_start:2,u_fire:2,u_supply:3,stale:99};
  g.research={r_one:2,stale:99};
  g.campaign.milestones.m_two={day:0};
  const before=structuredClone(g),snap=buildLoadoutSnapshot(g,c);
  assert.equal(snap.startTroops,20);
  assert.equal(snap.fireMul,3);
  assert.equal(snap.supplyMul,2.5);
  assert.equal(snap.coinGainPct,14);
  assert.deepEqual(snap.specials,[{specialId:"s_open",maxLevel:5},{specialId:"s_locked",maxLevel:5}]);
  assert.deepEqual(g,before);
  g.upgrades.u_start=5;g.gunLevels.g_other=4;
  assert.equal(snap.startTroops,20);
  assert.equal(snap.gun.damage,24);
});

test("U09-loadout: invalid selections fall back only to owned gun and revealed default ammo; no data fails closed",()=>{
  const c=fixture(),g=game();
  delete g.gunLevels.g_other;
  g.loadout.ammoId="a_next";
  let snap=buildLoadoutSnapshot(g,c);
  assert.equal(snap.gun.gunId,"g_base");
  assert.equal(snap.ammo.ammoId,"a_base");
  g.campaign.milestones.m_one={day:0};
  assert.equal(buildLoadoutSnapshot(g,c).ammo.ammoId,"a_next");
  g.loadout.ammoId="a_hidden";
  assert.equal(buildLoadoutSnapshot(g,c).ammo.ammoId,"a_base");
  g.gunLevels={};
  assert.throws(()=>buildLoadoutSnapshot(g,c),/gun/);
  g.gunLevels.g_base=1;
  assert.throws(()=>buildLoadoutSnapshot(g,{...c,ammo:[]}),/ammo/);
  assert.throws(()=>buildLoadoutSnapshot(g,{...c,growth:null}),/growth/);
});
