// Q07-a (DIP-02 §3.1, §8; 00 §5.5; UD-03): op:discard-active and the schemaVersion boundary.
// No conversion/migration exists to test — only that nothing is carried over or rewritten.
import test from "node:test";
import assert from "node:assert/strict";
import { parseCatalog } from "../src/contracts/catalog.ts";
import { deepFreeze } from "../src/contracts/schema.ts";
import { emptyGameState } from "../src/contracts/state.ts";
import { closeSceneSkipped, discardActive } from "../src/domain/discard.ts";
import { createApplication } from "../src/app/application.ts";
import { makeCatalog } from "./fixtures/catalog-fixture.mjs";
import { catalogWithArms, catalogWithCamp } from "./support/catalogs.mjs";
import { identityReconcile, memoryRepository } from "./support/memory-repository.mjs";

const OLD = "fx_catalog_old";
const current = parseCatalog(makeCatalog());
const campCatalog = parseCatalog(catalogWithCamp());
const entropy = { newSaveSeed: () => 7 };
const occ = (id, sceneId, required = true) => ({ id, sceneId, triggerKey: "once", createdDay: 1, variantId: "main", required,
  context: { runId: null, stageId: null, alarmId: null, outcome: null, participants: [] } });

function gameWith(over = {}) {
  const g = emptyGameState(99);
  g.counters.day = 5; g.counters.runSeq = 4;
  g.wallet = { coin: 30 };
  g.campaign.stages = { s_one: { bestStars: 1, wins: 1, losses: 0 } };
  g.content.occurrences = { sc_join: occ("sc_join", "sc_join"), other: occ("other", "sc_join") };
  g.content.queue = ["sc_join", "other"];
  return { ...g, ...over };
}
const runnerResult = { mode: "campaign", runId: "r5", stageId: "s_one", outcome: "win", stars: 3, kills: 9, collected: 4 };
const battle = { kind: "battle", mode: "campaign", runId: "r5", checkpoint: { config: { mode: "campaign" }, tick: 600, rngState: 1, state: {}, hash: "h" } };
const settlement = { kind: "settlement", runId: "r5", result: runnerResult };
const scene = (over) => ({ kind: "scene", occurrenceId: "sc_join", beat: 1, choices: {}, formal: "first", continuation: { kind: "hub" }, ...over });
const envelope = (active, game = gameWith(), catalogId = OLD) => ({ schemaVersion: 1, catalogId, revision: 9, writerEpoch: 2, game, active });

async function bootWith(record, catalog = current, extra = {}) {
  const repo = memoryRepository(record);
  const reconcile = identityReconcile();
  const app = createApplication({ catalog, repo, entropy, reconcile, flowBlock: () => null, ...extra });
  const boot = await app.start();
  return { app, repo, reconcile, boot };
}

test("Q07-a discardActive (pure): battle/settlement dropped with the game untouched; input not mutated", () => {
  for (const a of [battle, settlement]) {
    const g = deepFreeze(gameWith());
    const out = discardActive(g, deepFreeze(a), current);
    assert.equal(out.game, g);
    assert.equal(out.discarded, a.kind);
  }
  assert.deepEqual(discardActive(gameWith(), null, current).discarded, null);
});

test("Q07-a discardActive: first reading without an answered choice keeps the occurrence (restart at beat 0)", () => {
  const g = deepFreeze(gameWith());
  const out = discardActive(g, scene({ beat: 3 }), current);
  assert.equal(out.game, g);
  assert.equal(out.discarded, "scene");
});

test("Q07-a discardActive: reread is dropped and history is unchanged", () => {
  const g = gameWith();
  g.content.occurrences = {}; g.content.queue = [];
  g.content.history = { sc_join: { occurrenceId: "sc_join", sceneId: "sc_join", variantId: "main", finishedDay: 2, read: false, skipped: true, omitted: false, choices: {} } };
  const fg = deepFreeze(g);
  const out = discardActive(fg, scene({ formal: "reread", choices: { "0": "o1" } }), current);
  assert.equal(out.game, fg);
});

test("Q07-a discardActive: answered first reading closes as skipped (no read, choices kept, removed from queue)", () => {
  const g = deepFreeze(gameWith());
  const out = discardActive(g, scene({ beat: 4, choices: { "2": "yes" } }), current);
  assert.equal(out.discarded, "scene");
  const h = out.game.content.history.sc_join;
  assert.deepEqual(h, { occurrenceId: "sc_join", sceneId: "sc_join", variantId: "main", finishedDay: 5, read: false, skipped: true, omitted: false, choices: { "2": "yes" } });
  assert.equal(out.game.content.occurrences.sc_join, undefined);
  assert.ok(out.game.content.occurrences.other);
  assert.deepEqual(out.game.content.queue, ["other"]);
  // nothing else changes: no rewards, stars, day or stats
  for (const k of ["wallet", "campaign", "counters", "roster", "receipts", "relationship", "camp"]) assert.deepEqual(out.game[k], g[k], k);
  // closing twice is a no-op (occurrence gone)
  assert.equal(closeSceneSkipped(out.game, "sc_join", { "2": "yes" }, current), out.game);
});

test("Q07-a discardActive: answered camp scene also runs camp post-processing (campIndex+1, nextDay = day + every)", () => {
  const g = gameWith();
  g.content.occurrences = { "sc_camp@hero.0": { ...occ("sc_camp@hero.0", "sc_camp", false), triggerKey: "hero.0" } };
  g.content.queue = [];
  g.relationship = { hero: { points: 3, revealed: 1, campIndex: 0, plazaDay: null } };
  g.camp = { nextDay: 5 };
  const out = discardActive(deepFreeze(g), scene({ occurrenceId: "sc_camp@hero.0", choices: { "1": "o2" } }), campCatalog);
  assert.equal(out.game.relationship.hero.campIndex, 1);
  assert.equal(out.game.relationship.hero.points, 3);  // choice effect was applied when chosen; never twice
  assert.deepEqual(out.game.camp, { nextDay: 8 });
  assert.equal(out.game.content.history["sc_camp@hero.0"].skipped, true);
});

for (const [name, active] of [["battle", battle], ["settlement", settlement]]) {
  test(`Q07-a boot: other catalogId with active ${name} → dropped; no settlement, rewards, stars, day, stats or run receipt; catalogId updated`, async () => {
    const before = envelope(active);
    const { app, repo, reconcile, boot } = await bootWith(before);
    assert.deepEqual(boot, { kind: "ready", revision: 11, discarded: name });  // takeOver +1, discard commit +1
    const after = repo.peek();
    assert.equal(after.catalogId, current.catalogId);
    assert.equal(after.active, null);
    assert.equal(after.writerEpoch, 3);
    assert.deepEqual(after.game, before.game);
    assert.deepEqual(after.game.receipts.runs, {});
    assert.equal(reconcile.calls, 1);
    assert.deepEqual(app.envelope(), after);
  });
}

test("Q07-a boot: other catalogId with an answered first scene → skipped closure; unanswered → occurrence kept", async () => {
  const answered = await bootWith(envelope(scene({ choices: { "0": "a" } })));
  assert.equal(answered.boot.discarded, "scene");
  const g1 = answered.repo.peek().game;
  assert.equal(g1.content.history.sc_join.skipped, true);
  assert.deepEqual(g1.content.queue, ["other"]);
  const fresh = await bootWith(envelope(scene({ beat: 6 })));
  assert.equal(fresh.boot.discarded, "scene");
  const g2 = fresh.repo.peek().game;
  assert.deepEqual(g2.content.queue, ["sc_join", "other"]);
  assert.ok(g2.content.occurrences.sc_join);
  assert.equal(fresh.repo.peek().active, null);
});

test("Q07-a boot: same catalogId → discard-active not executed (active kept, only the takeOver write)", async () => {
  const same = envelope(settlement, gameWith(), current.catalogId);
  const { boot, repo, reconcile } = await bootWith(same);
  assert.deepEqual(boot, { kind: "ready", revision: 10, discarded: null });
  assert.deepEqual(repo.peek().active, settlement);
  assert.equal(repo.calls.commit, 0);
  assert.equal(reconcile.calls, 0);
});

test("Q07-a boot: same catalogId but battle restore fails → discard-active(restore-failed)", async () => {
  const same = envelope(battle, gameWith(), current.catalogId);
  const failing = await bootWith(same, current, { restoreBattle: () => { throw new Error("hash mismatch"); }, log: () => {} });
  assert.deepEqual(failing.boot, { kind: "ready", revision: 11, discarded: "battle" });
  assert.equal(failing.repo.peek().active, null);
  const ok = await bootWith(same, current, { restoreBattle: () => true });
  assert.deepEqual(ok.boot, { kind: "ready", revision: 10, discarded: null });
  assert.deepEqual(ok.repo.peek().active, battle);
});

test("Q07-a boot: other schemaVersion → new-game-required(other-version), stored record untouched until confirmed", async () => {
  const foreign = { schemaVersion: 2, catalogId: "future", revision: 40, writerEpoch: 4, game: { anything: true }, active: null };
  const { app, repo, boot } = await bootWith(foreign);
  assert.deepEqual(boot, { kind: "new-game-required", reason: "other-version" });
  assert.deepEqual(repo.peek(), foreign);
  assert.equal(repo.calls.writes, 0);
  assert.equal(app.envelope(), null);
  // explicit confirmation: reset() then initialize() — a fresh game, nothing read from the old record
  const b = await app.newGame();
  assert.deepEqual(b, { kind: "ready", revision: 1, discarded: null });
  assert.equal(repo.calls.reset, 1);
  assert.deepEqual(repo.peek().game.wallet, {});
  assert.equal(repo.peek().game.saveSeed, 7);
});

test("Q07-a boot: discard commit storage-error → storage-error state; stored envelope keeps the old active", async () => {
  const before = envelope(battle);
  const repo = memoryRepository(before);
  repo.fail.commit = 1;
  const app = createApplication({ catalog: current, repo, entropy, reconcile: identityReconcile(), flowBlock: () => null });
  const b = await app.start();
  assert.equal(b.kind, "storage-error");
  assert.deepEqual(repo.peek().active, battle);
  assert.equal(repo.peek().catalogId, OLD);
});

test("new game default loadout: first owned gun in catalog order, first default ammo", async () => {
  const arms = parseCatalog(catalogWithArms());
  const rec = (game) => ({ game: game.gunLevels.g1 ? game : { ...game, gunLevels: { ...game.gunLevels, g1: 1 } }, notices: [] });
  const { app } = await bootWith(undefined, arms, { reconcile: rec });
  await app.newGame();
  const lo = app.envelope().game.loadout;
  assert.equal(lo.gunId, "g1");
  assert.equal(lo.ammoId, "a_def");
});

test("UD-03: no conversion/migration code paths in app/, domain/ or platform/", async () => {
  const { readdirSync, readFileSync, statSync } = await import("node:fs");
  const { join } = await import("node:path");
  const root = join(import.meta.dirname, "..", "src");
  const walk = (d) => readdirSync(d).flatMap(n => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
  const hits = [];
  for (const dir of ["app", "domain", "platform"]) for (const f of walk(join(root, dir))) {
    const code = readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
    if (/migrat|upgradeSave|convert(Save|Envelope|Game)|schemaVersion\s*[<>]|fromV\d|legacy/i.test(code)) hits.push(f);
  }
  assert.deepEqual(hits, []);
});
