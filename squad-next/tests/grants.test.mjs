import test from "node:test";
import assert from "node:assert/strict";
import { applyGrant } from "../src/domain/grants.ts";
import { emptyGameState, GameStateSchema, NoticeSchema } from "../src/contracts/state.ts";
import { parseCatalog } from "../src/contracts/catalog.ts";
import { deepFreeze } from "../src/contracts/schema.ts";
import { makeCatalog, src, T } from "./fixtures/catalog-fixture.mjs";

function fixture() {
  const raw = makeCatalog();
  raw.locations = [{id:"home", name:"Home", kind:"home", x:0, y:0, source:src}];
  raw.actors[0].npc = {homeLocationId:"home", serviceIds:[]};
  raw.actors.push({...raw.actors[0], id:"other", portraitId:null, npc:null});
  raw.items = [{id:"note", name:"Note", kind:"note", reveal:T, iconId:null, source:src}];
  return parseCatalog(raw);
}
const source = {source:"run", ref:"run-1"};
function apply(game, grant, key, catalog, origin = source) {
  const before = structuredClone(game);
  const out = applyGrant(deepFreeze(game), grant, key, origin, catalog);
  assert.deepEqual(game, before);
  assert.deepEqual(GameStateSchema.parse(out.game), out.game);
  for (const n of out.notices) assert.deepEqual(NoticeSchema.parse(n), n);
  return out;
}

test("U09-grants ST03/Q02: first ownership creates roster, relationship, leader and receipt once", () => {
  const c = fixture(), g = emptyGameState(23);
  g.counters.day = 4;
  const grant = {kind:"actor", actorId:"hero"};
  const out = apply(g, grant, "actor:hero", c);
  assert.deepEqual(out.game.roster.hero, {level:1, rank:1, shards:0});
  assert.deepEqual(out.game.relationship.hero, {points:0, revealed:0, campIndex:0, plazaDay:null});
  assert.equal(out.game.loadout.leader, "hero");
  assert.deepEqual(out.game.npc, {});
  assert.deepEqual(out.game.receipts.grants["actor:hero"], {day:4, ...source});
  assert.deepEqual(out.notices, [{kind:"actor-joined", actorId:"hero", grantKey:"actor:hero"}]);
  const replay = apply(out.game, grant, "actor:hero", c, {source:"rule", ref:"different"});
  assert.equal(replay.game, out.game);
  assert.deepEqual(replay.notices, []);
  const other = apply(out.game, {kind:"actor", actorId:"other"}, "actor:other", c);
  assert.equal(other.game.loadout.leader, "hero");
});

test("U09-grants ST01: NPC lifecycle does not confer combat ownership or regress", () => {
  const c = fixture();
  const g = emptyGameState(23);
  const grant = stage => ({kind:"npc-stage", actorId:"hero", stage});
  const discovered = apply(g, grant("discovered"), "npc:hero:discovered", c);
  assert.deepEqual(discovered.notices, [{kind:"npc-stage", actorId:"hero", stage:"discovered"}]);
  const settled = apply(discovered.game, grant("settled"), "npc:hero:settled", c);
  assert.equal(settled.game.npc.hero.stage, "settled");
  assert.deepEqual(settled.game.roster, {});
  assert.deepEqual(settled.game.relationship, {});
  const old = apply(settled.game, grant("accompanying"), "npc:hero:accompanying", c);
  assert.equal(old.game, settled.game);
  assert.deepEqual(old.notices, []);
  const repeat = apply(settled.game, grant("settled"), "npc:hero:settled", c);
  assert.equal(repeat.game, settled.game);
  const owned = apply(settled.game, {kind:"actor", actorId:"hero"}, "actor:hero", c);
  assert.equal(owned.game.npc.hero.stage, "settled");
});

test("U09-grants GR04: unkeyed quantities accumulate; keyed quantities replay without a delta", () => {
  const c = fixture();
  const g = emptyGameState(23);
  const coin = {kind:"currency", id:"coin", amount:7};
  const first = apply(g, coin, null, c);
  const second = apply(first.game, coin, null, c);
  assert.equal(second.game.wallet.coin, 14);
  assert.deepEqual(second.notices, [{kind:"currency", currencyId:"coin", delta:7}]);
  assert.deepEqual(second.game.receipts.grants, {});
  const item = {kind:"item", id:"note", amount:3};
  const keyed = apply(second.game, item, "rule:fixture", c);
  assert.equal(keyed.game.items.note, 3);
  assert.deepEqual(keyed.notices, [{kind:"item", itemId:"note", delta:3}]);
  const replay = apply(keyed.game, coin, "rule:fixture", c);
  assert.equal(replay.game, keyed.game);
  assert.deepEqual(replay.notices, []);
});

test("U09-grants: invalid references, identity keys and unsafe amounts fail without mutation", () => {
  const c = fixture(), g = deepFreeze(emptyGameState(23));
  assert.throws(() => applyGrant(g, {kind:"actor", actorId:"missing"}, "actor:missing", source, c));
  assert.throws(() => applyGrant(g, {kind:"npc-stage", actorId:"other", stage:"settled"}, "npc:other:settled", source, c));
  assert.throws(() => applyGrant(g, {kind:"actor", actorId:"hero"}, "actor:other", source, c));
  assert.throws(() => applyGrant(g, {kind:"currency", id:"missing", amount:1}, null, source, c));
  assert.throws(() => applyGrant(g, {kind:"item", id:"note", amount:-1}, null, source, c));
  const full = apply(g, {kind:"currency", id:"coin", amount:Number.MAX_SAFE_INTEGER}, null, c).game;
  assert.throws(() => applyGrant(full, {kind:"currency", id:"coin", amount:1}, null, source, c));
  assert.deepEqual(g, emptyGameState(23));
});

test("U09-grants: quantity receipts cannot occupy identity or unknown keys", () => {
  const c = fixture(), g = deepFreeze(emptyGameState(23));
  for (const grant of [{kind:"currency", id:"coin", amount:1}, {kind:"item", id:"note", amount:1}]) {
    for (const key of ["actor:hero", "npc:hero:settled", "unregistered:x", "rule:"]) {
      assert.throws(() => applyGrant(g, grant, key, source, c), /quantity grant key/);
    }
  }
  const actor = apply(g, {kind:"actor", actorId:"hero"}, "actor:hero", c);
  const npc = apply(actor.game, {kind:"npc-stage", actorId:"hero", stage:"settled"}, "npc:hero:settled", c);
  assert.equal(npc.game.npc.hero.stage, "settled");
  assert.ok(npc.game.roster.hero);
  assert.deepEqual(g, emptyGameState(23));
});

test("U09-grants: regranting an owned actor without a receipt preserves relationship", () => {
  const c = fixture(), g = emptyGameState(23);
  g.roster.hero = {level:2, rank:1, shards:3};
  g.relationship.hero = {points:12, revealed:1, campIndex:1, plazaDay:null};
  g.loadout.leader = "hero";
  const out = apply(g, {kind:"actor", actorId:"hero"}, "actor:hero", c);
  assert.equal(out.game, g);
  assert.deepEqual(out.notices, []);
  assert.deepEqual(out.game.relationship.hero, {points:12, revealed:1, campIndex:1, plazaDay:null});
});
