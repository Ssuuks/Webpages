import test from "node:test";
import assert from "node:assert/strict";
import { GameStateSchema, SaveEnvelopeSchema, emptyGameState, guardOf, NoticeSchema, SCHEMA_VERSION } from "../src/contracts/state.ts";

const envelope = (active = null) => ({schemaVersion:SCHEMA_VERSION, catalogId:"fx_catalog",
  revision:1, writerEpoch:1, game:emptyGameState(123), active});

test("SV01/ST01: empty state is schema-valid and has every section from V0", () => {
  const g = emptyGameState(123);
  assert.deepEqual(GameStateSchema.parse(g), g);
  for (const k of ["campaign","roster","npc","loadout","wallet","items","upgrades","gunLevels","research",
    "developments","dispatch","village","guard","alarms","relationship","camp","content","collection","purchases","receipts"])
    assert.ok(Object.hasOwn(g, k), k);
  assert.deepEqual(SaveEnvelopeSchema.parse(envelope()), envelope());
});

test("SV01/SV03: strict state rejects unknown/legacy fields, negative balances and bad seeds", () => {
  const bad = [
    g => { g.heroes = {}; },                       // legacy dual model
    g => { g.wallet.coin = -1; },
    g => { g.wallet.coin = 1.5; },
    g => { g.saveSeed = 2 ** 32; },
    g => { g.campaign.stages.s_one = {bestStars:4, wins:1, losses:0}; },
    g => { g.npc.hero = {stage:"owned"}; },          // ownership is roster, not an NPC stage
    g => { g.roster.hero = {level:0, rank:1, shards:0}; },
    g => { g.content.acks["actor:hero"] = false; },
    g => { g.counters.time = Date.now(); },          // no wall clock in state
  ];
  for (const mutate of bad) { const g = emptyGameState(1); mutate(g); assert.equal(GameStateSchema.safeParse(g).success, false, mutate.toString()); }
  const e = envelope(); e.schemaVersion = 0;
  assert.equal(SaveEnvelopeSchema.safeParse(e).success, false);
  // UD-03: no version-compat fields; another schemaVersion is never parsed or converted
  assert.equal(SaveEnvelopeSchema.safeParse({...envelope(), rulesId:"r1"}).success, false);
});

test("SV01/ST03: active slot union and write guard derivation", () => {
  assert.deepEqual(guardOf(envelope()), {revision:1, writerEpoch:1, active:{kind:"none"}});
  const scene = {kind:"scene", occurrenceId:"sc_join", beat:2, choices:{"1":"a"}, formal:"first", continuation:{kind:"start-stage", stageId:"s_two"}};
  assert.equal(SaveEnvelopeSchema.safeParse(envelope(scene)).success, true);
  assert.deepEqual(guardOf(envelope(scene)).active, {kind:"scene", occurrenceId:"sc_join", beat:2});
  const settle = {kind:"settlement", runId:"run-1", result:{runId:"run-1"}};
  assert.deepEqual(guardOf(envelope(settle)).active, {kind:"settlement", runId:"run-1"});
  const battle = {kind:"battle", mode:"campaign", runId:"run-1",
    checkpoint:{config:{runId:"run-1"}, tick:300, rngState:5, state:{}, hash:"00000000"}};
  assert.deepEqual(guardOf(envelope(battle)).active, {kind:"battle", runId:"run-1", tick:300});
  assert.equal(SaveEnvelopeSchema.safeParse(envelope({kind:"menu"})).success, false);
});

test("ST03/GR01: notices are a closed union", () => {
  assert.equal(NoticeSchema.safeParse({kind:"actor-joined", actorId:"hero", grantKey:"actor:hero"}).success, true);
  assert.equal(NoticeSchema.safeParse({kind:"reward", amount:100}).success, false);
});
