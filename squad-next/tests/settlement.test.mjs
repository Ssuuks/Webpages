import test from "node:test";
import assert from "node:assert/strict";
import { settleRun } from "../src/domain/settlement.ts";
import { emptyGameState, GameStateSchema, RUN_RECEIPT_KEEP } from "../src/contracts/state.ts";
import { parseCatalog } from "../src/contracts/catalog.ts";
import { deepFreeze } from "../src/contracts/schema.ts";
import { makeCatalog, src } from "./fixtures/catalog-fixture.mjs";

function fixture(withScenes = false) {
  const raw = makeCatalog();
  if (!withScenes) raw.scenes = [];
  raw.stages[0].firstWinGrants.push({kind:"currency",id:"coin",amount:11},
    {kind:"currency",id:"coin",amount:7});
  raw.stages[1].mode = "patrol";
  return parseCatalog(raw);
}
function result(overrides = {}) {
  return {runId:"run-1", catalogId:"fx_catalog", mode:"campaign", stageId:"s_one",
    leaderId:"hero", supportIds:[], coinGainPct:25, ticks:100, kills:29,
    collectedCoins:7, skillUses:0, lossByCause:{}, finalHash:"fixture",
    remainingTroops:20, specialsAlive:2, bossDefeated:true, outcome:"win", stars:3, ...overrides};
}
const valid = out => assert.deepEqual(GameStateSchema.parse(out.game), out.game);

test("U09-settle steps 0–8: first win, rewards, milestones, grant bundle, day, immutable input and replay", () => {
  const g = deepFreeze(emptyGameState(1)), c = fixture();
  const out = settleRun(g, deepFreeze(result()), c);
  assert.deepEqual(out.game.campaign.stages.s_one,{bestStars:3,wins:1,losses:0});
  assert.deepEqual(out.game.campaign.milestones.m_one,{day:1});
  // Reward table: round((10 + 5*3 + floor(29/10))*1.25) + 7 + 3*2 = 47.
  assert.equal(out.game.wallet.coin,47+11+7);
  assert.deepEqual(out.receipt.rewards,{coin:47});
  assert.deepEqual(out.receipt.grantKeys,["first-win:s_one","actor:hero"]);
  assert.equal(out.game.receipts.grants["actor:hero"].day,1);
  assert.equal(out.game.counters.day,1);
  assert.equal(out.game.loadout.leader,"hero");
  assert.deepEqual(out.receipt.notices,out.notices);
  assert.equal(out.receipt.resultHash,"fixture");
  assert.deepEqual(out.game.receipts.runs["run-1"],out.receipt);
  assert.deepEqual(g,emptyGameState(1));
  valid(out);
  const replay = settleRun(deepFreeze(out.game),result(),c);
  assert.equal(replay.game,out.game);
  assert.deepEqual(replay.notices,[]);
  assert.deepEqual(replay.receipt,out.receipt);
});

test("U09-settle repeat win, loss, patrol and abort retain distinct receipt effects", () => {
  const c=fixture();
  let g=settleRun(emptyGameState(2),result(),c).game;
  const repeat=settleRun(deepFreeze(g),result({runId:"run-2",stars:1}),c);
  assert.equal(repeat.game.campaign.stages.s_one.bestStars,3);
  assert.equal(repeat.game.campaign.stages.s_one.wins,2);
  assert.deepEqual(repeat.receipt.grantKeys,[]);
  assert.equal(repeat.game.campaign.milestones.m_one.day,1);
  const loss=settleRun(deepFreeze(repeat.game),result({runId:"run-3",outcome:"loss",stars:0}),c);
  assert.equal(loss.game.wallet.coin-repeat.game.wallet.coin,12);
  assert.equal(loss.game.campaign.stages.s_one.losses,1);
  const patrol=settleRun(deepFreeze(loss.game),result({runId:"run-4",stageId:"s_two",mode:"patrol"}),c);
  assert.equal(patrol.game.campaign.stages.s_two.wins,1);
  assert.equal(patrol.game.counters.day,4);
  const aborted=settleRun(deepFreeze(patrol.game),result({runId:"run-5",outcome:"aborted",stars:0}),c);
  assert.deepEqual({...aborted.game,receipts:patrol.game.receipts},patrol.game);
  assert.deepEqual(aborted.receipt.rewards,{});
  assert.deepEqual(aborted.notices,[]);
  valid(aborted);
});

test("U09-settle step 5: due dispatch then injury recovery then per-day keys then alarms then townpool; step 7 receives ordered events", () => {
  const c=fixture(true), g=emptyGameState(3), calls=[];
  g.dispatch=[{id:"dsp-1",actorId:"hero",destinationId:"dest",startDay:0,returnDay:1}];
  g.guard.classes={guard:{level:1,injuredUntilDay:1}};
  g.purchases={"shop:offer":8,"shop:offer@0":2,"shop:offer@1":3};
  g.alarms={"alarm@1":{defId:"alarm",createdDay:0,state:"open",attempts:0,activeRunId:null,penalized:false,closedBy:null,closedDay:null}};
  const out=settleRun(deepFreeze(g),result(),c,{
    returnDispatches(game, day) {
      calls.push("5a");
      assert.equal(day,1);
      assert.equal(game.counters.day,1);
      assert.equal(game.guard.classes.guard.injuredUntilDay,1);
      return {game:{...game,dispatch:[]},notices:[{kind:"dispatch-return",dispatchId:"dsp-1",actorId:"hero"}]};
    },
    expireAlarms(game,day) {
      calls.push("5d");
      assert.equal(day,1);
      assert.deepEqual(game.dispatch,[]);
      assert.equal(game.guard.classes.guard.injuredUntilDay,null);
      assert.deepEqual(game.purchases,{"shop:offer":8,"shop:offer@1":3});
      return {game,notices:[]};
    },
    townPool(game) { calls.push("5e"); return {game,notices:[]}; },
    createOccurrences(game,events) {
      calls.push("7");
      assert.deepEqual(events.map(e=>e.kind),["after-win","milestone","grant"]);
      assert.equal(events[0].context.runId,"run-1");
      assert.equal(events[1].milestoneId,"m_one");
      assert.equal(events[2].actorId,"hero");
      return game;
    }
  });
  assert.deepEqual(calls,["5a","5d","5e","7"]);
  assert.equal(out.game.guard.classes.guard.injuredUntilDay,null);
  valid(out);
});

test("U09-settle step 6: only owned result participants, no duplicated support, defense win only", () => {
  const raw=makeCatalog();
  raw.scenes=[];
  raw.relationship={thresholds:[0,10],sortieLead:4,sortieSupport:2,plazaTap:1,defenseLead:6,campSmall:1,campBig:2,campEveryDays:3,plazaPerDay:[{when:{kind:"always"},value:1}],source:src};
  const c=parseCatalog(raw), g=emptyGameState(4);
  for(const id of ["hero","support"]){
    g.roster[id]={level:1,rank:1,shards:0};
    g.relationship[id]={points:0,revealed:0,campIndex:0,plazaDay:null};
  }
  g.receipts.grants["feature:bond"]={day:0,source:"rule",ref:"bond"};
  let out=settleRun(deepFreeze(g),result({supportIds:["hero","support","support","missing"]}),c);
  assert.equal(out.game.relationship.hero.points,4);
  assert.equal(out.game.relationship.support.points,2);
  assert.equal(out.game.relationship.missing,undefined);
  assert.equal(out.game.counters.day,1);
  const def={...result({runId:"run-2"}),mode:"defense",alarmId:"alarm@1",outcome:"win",breaches:0,facilities:[]};
  out=settleRun(deepFreeze(out.game),def,c,{settleDefense(game){return {game,notices:[],rewards:{}};}});
  assert.equal(out.game.relationship.hero.points,10);
  assert.equal(out.game.relationship.support.points,2);
  assert.equal(out.game.counters.day,1);
  valid(out);
});

test("U09-settle step 8: numeric receipt pruning, runFloor and old replay", () => {
  const c=fixture(), g=emptyGameState(5);
  const sample=settleRun(g,result({outcome:"aborted",stars:0}),c).receipt;
  for(let i=1;i<=RUN_RECEIPT_KEEP;i++) {
    const id="run-"+i;
    g.receipts.runs[id]={...sample,runId:id};
  }
  const id="run-"+(RUN_RECEIPT_KEEP+1);
  const out=settleRun(deepFreeze(g),result({runId:id,outcome:"aborted",stars:0}),c);
  assert.equal(Object.keys(out.game.receipts.runs).length,RUN_RECEIPT_KEEP);
  assert.equal(out.game.receipts.runs["run-1"],undefined);
  assert.equal(out.game.receipts.runFloor,1);
  const replay=settleRun(deepFreeze(out.game),result(),c);
  assert.equal(replay.game,out.game);
  assert.equal(replay.receipt,null);
  assert.deepEqual(replay.notices,[]);
  valid(out);
});

test("U09-settle missing occurrence owner fails closed instead of dropping approved scene; wrong catalog rejected", () => {
  const g=deepFreeze(emptyGameState(6));
  assert.throws(()=>settleRun(g,result(),fixture(true)),/createOccurrences/);
  assert.throws(()=>settleRun(g,result({catalogId:"other"}),fixture()),/catalog/);
  assert.deepEqual(g,emptyGameState(6));
});

test("U09-settle endless loss and abort both record completed segments and collected relics; only loss pays and advances day", () => {
  const raw=makeCatalog(); raw.scenes=[];
  raw.encounters.push({kind:"generated",id:"enc_endless",generator:"segment-v1",params:{},bossId:"b_one",enemyPool:["e_walk"],backgroundId:null,source:src});
  raw.endless={encounterId:"enc_endless",segmentLengthM:100,bossEvery:2,offerSize:3,troopCap:999,maxTicks:7200,bossSupplyFrac:0.25,rerollsPerOffer:1,budgetBase:10,budgetPerSegment:2,maxEntities:20,rewardPerSegment:[{currencyId:"coin",amount:7}],source:src};
  raw.relics=["relic_a","relic_b"].map(id=>({id,name:id,effects:[{kind:"troops",add:2}],weight:1,unlock:{kind:"always"},reveal:{kind:"always"},iconId:null,source:src}));
  const c=parseCatalog(raw), g=emptyGameState(7);
  const endless=(overrides={})=>({runId:"run-1",catalogId:"fx_catalog",mode:"endless",leaderId:null,supportIds:[],coinGainPct:0,ticks:100,kills:5,collectedCoins:0,skillUses:0,lossByCause:{},finalHash:"fixture",outcome:"aborted",segmentsCleared:4,bossesDefeated:2,cardsTaken:[],relicsCollected:["relic_a"],...overrides});
  const abort=settleRun(deepFreeze(g),endless(),c);
  assert.equal(abort.game.collection.endlessRuns,1);
  assert.equal(abort.game.collection.endlessBest,4);
  assert.deepEqual(abort.game.collection.relics,{relic_a:{firstDay:0,count:1}});
  assert.equal(abort.game.counters.day,0);
  assert.deepEqual(abort.receipt.rewards,{});
  assert.equal(abort.receipt.outcome,"aborted");
  assert.equal(settleRun(deepFreeze(abort.game),endless(),c).game,abort.game);
  valid(abort);
  const loss=settleRun(deepFreeze(abort.game),endless({runId:"run-2",outcome:"loss",segmentsCleared:3}),c);
  assert.equal(loss.game.collection.endlessRuns,2);
  assert.equal(loss.game.collection.endlessBest,4);
  assert.deepEqual(loss.game.collection.relics,{relic_a:{firstDay:0,count:2}});
  assert.equal(loss.game.counters.day,1);
  assert.deepEqual(loss.receipt.rewards,{coin:21});
  assert.equal(loss.game.wallet.coin,21);
  assert.equal(settleRun(deepFreeze(loss.game),endless({runId:"run-2",outcome:"loss",segmentsCleared:3}),c).game,loss.game);
  valid(loss);
});

test("U09-settle defense abort releases only active run lock and is idempotent", () => {
  const g=emptyGameState(8), c=fixture();
  const alarm={defId:"alarm",createdDay:0,state:"open",attempts:1,activeRunId:"run-1",penalized:false,closedBy:null,closedDay:null};
  g.alarms={"alarm@1":alarm};
  const r={runId:"run-1",catalogId:"fx_catalog",mode:"defense",alarmId:"alarm@1",leaderId:null,supportIds:[],coinGainPct:0,ticks:100,kills:0,collectedCoins:0,skillUses:0,lossByCause:{},finalHash:"fixture",outcome:"aborted",breaches:0,remainingTroops:3,facilities:[]};
  const out=settleRun(deepFreeze(g),r,c);
  assert.deepEqual(out.game.alarms["alarm@1"],{...alarm,activeRunId:null});
  assert.deepEqual({...out.game,alarms:g.alarms,receipts:g.receipts},g);
  assert.deepEqual(out.receipt.rewards,{});
  assert.deepEqual(out.notices,[]);
  assert.equal(settleRun(deepFreeze(out.game),r,c).game,out.game);
  valid(out);
});

test("U09-settle first win with owned actor preserves ownership and bond, grants bundle only once", () => {
  const g=emptyGameState(9), c=fixture();
  g.roster.hero={level:2,rank:1,shards:3};
  g.relationship.hero={points:12,revealed:1,campIndex:1,plazaDay:null};
  g.loadout.leader="hero";
  const out=settleRun(deepFreeze(g),result(),c);
  assert.deepEqual(out.game.roster,g.roster);
  assert.deepEqual(out.game.relationship,g.relationship);
  assert.deepEqual(out.receipt.grantKeys,["first-win:s_one"]);
  assert.equal(out.notices.some(n=>n.kind==="actor-joined"),false);
  assert.equal(out.game.wallet.coin,65);
  assert.equal(settleRun(deepFreeze(out.game),result(),c).game,out.game);
  valid(out);
});
