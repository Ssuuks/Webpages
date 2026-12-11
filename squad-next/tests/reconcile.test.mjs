import test from "node:test";
import assert from "node:assert/strict";
import { reconcile } from "../src/domain/reconcile.ts";
import { emptyGameState, GameStateSchema } from "../src/contracts/state.ts";
import { parseCatalog } from "../src/contracts/catalog.ts";
import { deepFreeze } from "../src/contracts/schema.ts";
import { makeCatalog, src, T, fact } from "./fixtures/catalog-fixture.mjs";

const context = {runId:null,stageId:null,alarmId:null,outcome:null,participants:[]};
const noop = game => ({game,notices:[]});
const owners = extra => ({createAlarmsAndUnlocks:noop,revealBonds:noop,scheduleCamp:noop,...extra});
const feature = (id,unlock=T) => ({id,unlock,source:src});
const rule = (id,when,grants) => ({id,when,grants,source:src});
const currency = amount => ({kind:"currency",id:"coin",amount});
const actor = {kind:"actor",actorId:"hero"};
const scene = (c,id,trigger,extra={}) => ({...c.scenes[0],id,trigger,condition:T,...extra});
const occurrence = (id,sceneId=id,variantId="main",required=true) =>
  ({id,sceneId,triggerKey:"fixture",createdDay:0,variantId,required,context});
const addOccurrence = (game,o) => ({...game,content:{...game.content,
  occurrences:{...game.content.occurrences,[o.id]:o},
  queue:o.required?[...game.content.queue,o.id]:game.content.queue}});
const npc = c => {
  c.locations=[{id:"home",name:"Home",kind:"home",x:0,y:0,source:src}];
  c.actors.push({id:"npc",name:"NPC",kitId:null,npc:{homeLocationId:"home",serviceIds:[]},
    portraitId:null,artAlias:null,castPath:"fixtures/npc.md",source:src});
};
const npcGrant = stage => ({kind:"npc-stage",actorId:"npc",stage});
const base = () => {const c=makeCatalog();c.features=[];c.scenes=[];return c;};

test("U09-reconcile: fixed point, current facts within and across stages, latch and bundle receipts, idempotence", () => {
  const c=base();npc(c);
  c.features=[feature("upgrades",fact("actor-owned","hero")),feature("leader-select",fact("feature","town")),feature("town")];
  c.grantRules=[
    rule("r1",fact("feature","town"),[actor,currency(4),npcGrant("discovered")]),
    rule("r2",fact("actor-owned","hero"),[actor,currency(7),npcGrant("settled")]),
    rule("r3",fact("actor-settled","npc"),[npcGrant("discovered"),currency(2)])
  ];
  const cat=parseCatalog(c),g=emptyGameState(19);g.counters.day=5;
  const out=reconcile(deepFreeze(g),cat,owners());
  assert.equal(out.game.counters.day,5);
  assert.equal(out.game.wallet.coin,13);
  assert.equal(out.game.npc.npc.stage,"settled");
  assert.equal(out.game.loadout.leader,"hero");
  assert.deepEqual(Object.keys(out.game.receipts.grants).sort(),[
    "actor:hero","feature:leader-select","feature:town","feature:upgrades","npc:npc:discovered","npc:npc:settled","rule:r1","rule:r2","rule:r3"].sort());
  assert.deepEqual(out.game.receipts.grants["rule:r1"],{source:"rule",ref:"r1",day:5});
  assert.deepEqual(out.game.receipts.grants["feature:town"],{source:"rule",ref:"town",day:5});
  assert.deepEqual(out.notices.map(n=>n.kind),["feature-unlocked","actor-joined","currency","npc-stage","currency","npc-stage","currency","feature-unlocked","feature-unlocked"]);
  assert.equal(GameStateSchema.safeParse(out.game).success,true);
  assert.deepEqual(reconcile(deepFreeze(out.game),cat,owners()),{game:out.game,notices:[]});
  assert.deepEqual(reconcile(g,cat,owners()),out);
  assert.deepEqual(g.roster,{});
});

test("U09-reconcile: unknown conditions fail closed and existing rule/latch keys prevent replay",()=>{
  const c=base();
  c.stageSets.push({id:"partial",stageIds:["s_one"],complete:false,source:src});
  const unknown={kind:"not",child:{kind:"fact",fact:{kind:"stage-set-complete",id:"partial",minStars:1}}};
  c.features=[feature("town",unknown),feature("upgrades")];
  c.grantRules=[rule("unknown",unknown,[currency(999)]),rule("done",T,[currency(20)])];
  const g=emptyGameState(7);
  g.receipts.grants={"rule:done":{source:"rule",ref:"done",day:0},"feature:upgrades":{source:"rule",ref:"upgrades",day:0}};
  const out=reconcile(deepFreeze(g),parseCatalog(c),owners());
  assert.equal(out.game,g);assert.deepEqual(out.notices,[]);
});

test("U09-reconcile: stage 0 defer/recall/omit, active occurrence protected, stale evaluated again after latch",()=>{
  const c=makeCatalog(),g=emptyGameState(2);
  c.features=[feature("town")];
  const orig=c.scenes[0], trigger=orig.trigger;
  const mk=(id,latePolicy,extra={})=>scene(c,id,trigger,{latePolicy,stale:T,...extra});
  c.scenes=[mk("defer","defer"),mk("recall","recall",{recallVariantId:"memory",variants:[...orig.variants,{...orig.variants[0],id:"memory"}]}),
    mk("omit","omit"),mk("optional","omit",{required:false}),mk("active","omit"),mk("later","omit",{stale:fact("feature","town")})];
  let state=g;
  for(const id of ["defer","recall","omit","optional","active","later"])state=addOccurrence(state,occurrence(id,id,"main",id!=="optional"));
  const active={kind:"scene",occurrenceId:"active",beat:0,choices:{},formal:"first",continuation:{kind:"hub"}};
  const cat=parseCatalog(c),out=reconcile(deepFreeze(state),cat,owners(),active);
  assert.deepEqual(out.game.content.queue,["defer","recall","active"]);
  assert.equal(out.game.content.occurrences.defer.variantId,"main");
  assert.equal(out.game.content.occurrences.recall.variantId,"memory");
  assert.equal(out.game.content.occurrences.active.variantId,"main");
  for(const id of ["omit","optional","later"]) {
    assert.equal(out.game.content.occurrences[id],undefined);
    assert.deepEqual(out.game.content.history[id],{occurrenceId:id,sceneId:id,variantId:"main",finishedDay:0,read:false,skipped:false,omitted:true,choices:{}});
  }
  assert.deepEqual(out.notices,[{kind:"feature-unlocked",featureId:"town"}]);
  assert.equal(GameStateSchema.safeParse(out.game).success,true);
  assert.deepEqual(reconcile(out.game,cat,owners(),active),{game:out.game,notices:[]});
});

test("U09-reconcile: settle queue prefix, immediate events and injected step 3/4/5 order with latest state",()=>{
  const c=makeCatalog();npc(c);
  c.features=[feature("town")];
  c.grantRules=[rule("r",fact("feature","town"),[actor,npcGrant("settled")])];
  c.scenes.push(scene(c,"unlock",{kind:"feature-unlocked",featureId:"town"}),
    scene(c,"join",{kind:"grant",actorId:"hero"}),
    scene(c,"npcjoin",{kind:"npc-stage",actorId:"npc",stage:"settled"}));
  const cat=parseCatalog(c);
  const state=addOccurrence(emptyGameState(5),occurrence("sc_join"));
  const order=[];
  const inject=owners({
    createOccurrences(game,events,catalog){
      assert.equal(catalog,cat);
      let next=game;
      for(const e of events){
        assert.deepEqual(e.context,context);
        order.push(e.kind);
        if(e.kind==="feature-unlocked")assert.ok(game.receipts.grants["feature:town"]);
        else assert.ok(game.receipts.grants["rule:r"]);
        const id=({ "feature-unlocked":"unlock",grant:"join","npc-stage":"npcjoin"})[e.kind];
        next=addOccurrence(next,occurrence(id));
      }
      return next;
    },
    createAlarmsAndUnlocks(game){
      order.push("3");assert.ok(game.roster.hero);assert.ok(game.npc.npc);
      return game.camp.nextDay===null?{game:{...game,camp:{nextDay:4}},notices:[]}:noop(game);
    },
    revealBonds(game){
      order.push("4");assert.equal(game.camp.nextDay,4);
      return game.relationship.hero.revealed===0?{game:{...game,relationship:{...game.relationship,hero:{...game.relationship.hero,revealed:1}}},notices:[{kind:"bond-stage",actorId:"hero",stage:1}]}:noop(game);
    },
    scheduleCamp(game){order.push("5");assert.equal(game.relationship.hero.revealed,1);return noop(game);}
  });
  const out=reconcile(deepFreeze(state),cat,inject);
  assert.deepEqual(out.game.content.queue,["sc_join","unlock","join","npcjoin"]);
  assert.deepEqual(order,["feature-unlocked","grant","npc-stage","3","4","5","3","4","5"]);
  assert.deepEqual(out.notices.map(n=>n.kind),["feature-unlocked","actor-joined","npc-stage","bond-stage"]);
  order.length=0;
  assert.deepEqual(reconcile(out.game,cat,inject),{game:out.game,notices:[]});
  assert.deepEqual(order,["3","4","5"]);
});

test("U09-reconcile: nonconvergence and owner failures do not modify input",()=>{
  const c=parseCatalog(base()),g=deepFreeze(emptyGameState(3));let calls=0;
  const loop=owners({createAlarmsAndUnlocks(game){calls++;return {game:{...game,wallet:{coin:(game.wallet.coin??0)+1}},notices:[]};}});
  assert.throws(()=>reconcile(g,c,loop),/reconcile did not converge/);assert.equal(calls,16);
  assert.deepEqual(g.wallet,{});
  assert.throws(()=>reconcile(g,c,owners({scheduleCamp:game=>({game:{...game,counters:{...game.counters,day:1}},notices:[]})})),/day/);
  assert.throws(()=>reconcile(g,c,{}),/owner/);
  const raw=makeCatalog();raw.features=[feature("town")];
  raw.scenes.push(scene(raw,"unlock",{kind:"feature-unlocked",featureId:"town"}));
  assert.throws(()=>reconcile(g,parseCatalog(raw),owners()),/createOccurrences/);
  assert.deepEqual(g.receipts.grants,{});
});
