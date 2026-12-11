import test from "node:test";
import assert from "node:assert/strict";
import { recordRunnerResult, applyRunnerRewards } from "../src/domain/settlement.ts";
import { emptyGameState, GameStateSchema } from "../src/contracts/state.ts";
import { parseCatalog } from "../src/contracts/catalog.ts";
import { deepFreeze } from "../src/contracts/schema.ts";
import { makeCatalog, src } from "./fixtures/catalog-fixture.mjs";

function fixture() {
  const raw = makeCatalog();
  raw.currencies.push({id:"medal", name:"Medal", iconId:null, source:src});
  raw.rewardTables[0].win.push(
    {currencyId:"medal", base:3, perStar:0, perKills:2, killDiv:7, addCollected:false, perSpecial:0},
    {currencyId:"coin", base:1, perStar:0, perKills:0, killDiv:1, addCollected:false, perSpecial:0});
  raw.rewardTables[0].loss.push(
    {currencyId:"medal", base:1, perKills:0, killDiv:1, addCollected:false});
  raw.stages[1].mode = "patrol";
  return parseCatalog(raw);
}
function result(overrides = {}) {
  return {runId:"run-1", catalogId:"fx_catalog", mode:"campaign", stageId:"s_one",
    leaderId:"hero", supportIds:[], coinGainPct:25, ticks:100, kills:29,
    collectedCoins:7, skillUses:0, lossByCause:{}, finalHash:"fixture",
    remainingTroops:20, specialsAlive:2, bossDefeated:true, outcome:"win", stars:3, ...overrides};
}
function check(game, out) {
  assert.deepEqual(GameStateSchema.parse(out), out);
  assert.deepEqual(out.counters, game.counters);
  assert.deepEqual(out.receipts, game.receipts);
  assert.deepEqual(out.roster, game.roster);
  assert.deepEqual(out.campaign.milestones, game.campaign.milestones);
}
test("U09-reward DIP-02 4.2: per-row rounding, floor kills, collected/special outside multiplier, duplicate currencies", () => {
  const c = fixture(), g = emptyGameState(1);
  g.wallet = {coin:100, medal:5, other:9};
  const before = structuredClone(g);
  const r = deepFreeze(result());
  const out = applyRunnerRewards(deepFreeze(g), r, c);
  // coin: round((10+5*3+floor(29/10))*1.25)+7+3*2 = 48; extra row = 1.
  // medal: round((3+2*floor(29/7))*1.25) = 14.
  assert.deepEqual(out.rewards, {coin:49, medal:14});
  assert.deepEqual(out.game.wallet, {coin:149, medal:19, other:9});
  assert.deepEqual(out.game.campaign, g.campaign);
  assert.deepEqual(g, before);
  check(g, out.game);
});
test("U09-reward DIP-02 4.2: loss uses loss rows only; patrol uses stage table", () => {
  const c = fixture(), g = deepFreeze(emptyGameState(1));
  const r = result({mode:"patrol", stageId:"s_two", outcome:"loss", stars:0, bossDefeated:false});
  const out = applyRunnerRewards(g, r, c);
  assert.deepEqual(out.rewards, {coin:12, medal:1});
  assert.deepEqual(out.game.wallet, out.rewards);
  check(g, out.game);
});
test("U09-reward DIP-02 4.1: stage wins, max stars, losses and patrol record independently", () => {
  const g = deepFreeze(emptyGameState(1));
  const first = recordRunnerResult(g, result({stars:2}));
  const repeat = recordRunnerResult(deepFreeze(first), result({stars:1}));
  const improve = recordRunnerResult(deepFreeze(repeat), result({stars:3}));
  const loss = recordRunnerResult(deepFreeze(improve), result({outcome:"loss", stars:0}));
  const patrol = recordRunnerResult(deepFreeze(loss), result({mode:"patrol", stageId:"s_two", outcome:"loss", stars:0}));
  assert.deepEqual(first.campaign.stages.s_one, {bestStars:2, wins:1, losses:0});
  assert.deepEqual(repeat.campaign.stages.s_one, {bestStars:2, wins:2, losses:0});
  assert.deepEqual(patrol.campaign.stages, {s_one:{bestStars:3,wins:3,losses:1},s_two:{bestStars:0,wins:0,losses:1}});
  assert.deepEqual(g.campaign.stages, {});
  assert.deepEqual(patrol.wallet, g.wallet);
  check(g, patrol);
});
test("U09-reward UD-04: abort leaves game identical and pays nothing", () => {
  const c = fixture(), g = deepFreeze(emptyGameState(1));
  const r = result({outcome:"aborted", stars:0});
  assert.equal(recordRunnerResult(g, r), g);
  const out = applyRunnerRewards(g, r, c);
  assert.equal(out.game, g);
  assert.deepEqual(out.rewards, {});
});
test("U09-reward invalid stage and unsafe amounts fail before changing input", () => {
  const c = fixture(), g = emptyGameState(1);
  g.wallet.coin = Number.MAX_SAFE_INTEGER;
  g.campaign.stages.s_one = {bestStars:3,wins:Number.MAX_SAFE_INTEGER,losses:0};
  deepFreeze(g);
  assert.throws(() => applyRunnerRewards(g, result({stageId:"missing"}), c));
  assert.throws(() => applyRunnerRewards(g, result(), c));
  assert.throws(() => recordRunnerResult(g, result()));
  assert.equal(g.wallet.coin, Number.MAX_SAFE_INTEGER);
  assert.equal(g.campaign.stages.s_one.wins, Number.MAX_SAFE_INTEGER);
});
