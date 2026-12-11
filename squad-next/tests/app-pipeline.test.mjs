// V0-04: command pipeline (00 §5.3), boot (00 §5.1), handler registry (U04-handlers), receipts (DIP-02 §6).
import test from "node:test";
import assert from "node:assert/strict";
import { parseCatalog } from "../src/contracts/catalog.ts";
import { ADMISSION, UiCommandSchema } from "../src/contracts/commands.ts";
import { COMMAND_RECEIPT_KEEP, emptyGameState } from "../src/contracts/state.ts";
import { HANDLERS } from "../src/app/handlers.ts";
import { createApplication, withCommandReceipt } from "../src/app/application.ts";
import { makeCatalog } from "./fixtures/catalog-fixture.mjs";
import { identityReconcile, memoryRepository } from "./support/memory-repository.mjs";

const catalog = parseCatalog(makeCatalog());
const entropy = { newSaveSeed: () => 424242 };
const noBlock = () => null;
let seq = 0;
const cid = () => `c${++seq}`;
const allNull = Object.fromEntries(Object.keys(HANDLERS).map(k => [k, null]));
// test handler for one "free" kind: sets the loadout leader (any pure transition would do)
const setLeader = (game, active, cmd) => ({ ok: true, game: { ...game, loadout: { ...game.loadout, leader: cmd.leader } },
  active, launch: null, notices: [] });

async function readyApp(extra = {}) {
  const repo = extra.repo ?? memoryRepository();
  const reconcile = extra.reconcile ?? identityReconcile();
  const app = createApplication({ catalog, repo, entropy, reconcile, flowBlock: noBlock, ...extra, repo, reconcile });
  let b = await app.start();
  if (b.kind === "new-game-required") b = await app.newGame();
  return { app, repo, reconcile, boot: b };
}
const loadoutCmd = (app, leader = "hero", over = {}) => ({ kind: "set-loadout", commandId: cid(),
  expectedRevision: app.envelope().revision, leader, supports: [], gunId: null, ammoId: null, ...over });

test("U04-handlers: registry covers exactly the UiCommand kinds", () => {
  const kinds = UiCommandSchema.options.map(o => o.shape.kind.value).sort();
  assert.deepEqual(Object.keys(HANDLERS).sort(), kinds);
  assert.deepEqual(Object.keys(ADMISSION).sort(), kinds);
  assert.ok(Object.isFrozen(HANDLERS));
  for (const [k, h] of Object.entries(HANDLERS)) assert.ok(h === null || typeof h === "function", k);
});

test("boot: no save → new-game-required(no-save); newGame → ready with entropy seed, revision 1, epoch 1", async () => {
  const repo = memoryRepository();
  const app = createApplication({ catalog, repo, entropy, reconcile: identityReconcile(), flowBlock: noBlock });
  assert.deepEqual(app.boot(), { kind: "loading" });
  assert.deepEqual(await app.start(), { kind: "new-game-required", reason: "no-save" });
  const b = await app.newGame();
  assert.deepEqual(b, { kind: "ready", revision: 1, discarded: null });
  const env = app.envelope();
  assert.equal(env.writerEpoch, 1);
  assert.equal(env.catalogId, catalog.catalogId);
  assert.equal(env.game.saveSeed, 424242);
  assert.equal(env.active, null);
  assert.deepEqual(repo.peek(), env);
  // a second boot of the same tab takes over: revision+1, epoch+1
  const app2 = createApplication({ catalog, repo, entropy, reconcile: identityReconcile(), flowBlock: noBlock });
  assert.deepEqual(await app2.start(), { kind: "ready", revision: 2, discarded: null });
  assert.equal(app2.envelope().writerEpoch, 2);
});

test("newGame is refused outside new-game-required/corrupt and never overwrites an existing save", async () => {
  const { app, repo } = await readyApp();
  const before = repo.peek();
  assert.equal((await app.newGame()).kind, "ready");
  assert.deepEqual(repo.peek(), before);
  assert.equal(repo.calls.reset, 0);
});

test("unsupported: an unregistered kind is rejected before any write (never fake success)", async () => {
  const { app, repo } = await readyApp({ handlers: allNull });
  const writes = repo.calls.writes;
  const r = await app.execute(loadoutCmd(app));
  assert.deepEqual(r, { ok: false, reason: "unsupported", detail: "set-loadout" });
  assert.equal(repo.calls.writes, writes);
  assert.equal(repo.calls.commit, 0);
});

test("ok path: handler → reconcile → receipt → commit(revision+1); resend → replayed without write", async () => {
  const { app, repo, reconcile } = await readyApp({ handlers: { ...allNull, "set-loadout": setLeader } });
  const rev = app.envelope().revision;
  const calls = reconcile.calls;
  let notified = 0;
  app.subscribe(() => notified++);
  const cmd = loadoutCmd(app);
  const r = await app.execute(cmd);
  assert.equal(r.ok, true);
  assert.equal(r.replayed, false);
  assert.deepEqual(r.receipt, { commandId: cmd.commandId, kind: "set-loadout", revision: rev + 1, notices: [] });
  assert.equal(reconcile.calls, calls + 1);
  assert.equal(notified, 1);
  const env = app.envelope();
  assert.equal(env.revision, rev + 1);
  assert.equal(env.game.loadout.leader, "hero");
  assert.deepEqual(env.game.receipts.commands[cmd.commandId], r.receipt);
  assert.deepEqual(repo.peek(), env);
  const writes = repo.calls.writes;
  const again = await app.execute(cmd); // same commandId, now-stale expectedRevision: replay wins (step 3)
  assert.deepEqual(again, { ok: true, receipt: r.receipt, replayed: true });
  assert.equal(repo.calls.writes, writes);
});

test("stale: expectedRevision mismatch; invalid: schema failure; both without writes", async () => {
  const { app, repo } = await readyApp({ handlers: { ...allNull, "set-loadout": setLeader } });
  const writes = repo.calls.writes;
  assert.deepEqual(await app.execute(loadoutCmd(app, "hero", { expectedRevision: app.envelope().revision + 5 })),
    { ok: false, reason: "stale", detail: "revision" });
  const bad = await app.execute({ kind: "set-loadout", commandId: cid(), expectedRevision: 1 });
  assert.equal(bad.ok, false); assert.equal(bad.reason, "invalid");
  assert.equal((await app.execute({ kind: "no-such", commandId: cid(), expectedRevision: 1 })).reason, "invalid");
  assert.equal(repo.calls.writes, writes);
});

test("busy: free command while an activity is active; scene/battle identity → stale", async () => {
  const sceneActive = { kind: "scene", occurrenceId: "occ", beat: 2, choices: {}, formal: "first", continuation: { kind: "hub" } };
  const repo = memoryRepository();
  const seeded = { schemaVersion: 1, catalogId: catalog.catalogId, revision: 3, writerEpoch: 1, game: emptyGameState(1), active: sceneActive };
  repo.poke(seeded);
  const skip = (game, active) => ({ ok: true, game, active: null, launch: null, notices: [] });
  const { app } = await readyApp({ repo, handlers: { ...allNull, "set-loadout": setLeader, "scene-skip": skip, "abort-battle": skip } });
  const writes = repo.calls.writes;
  assert.deepEqual(await app.execute(loadoutCmd(app)), { ok: false, reason: "busy", detail: "scene" });
  const base = { commandId: cid(), expectedRevision: 1 };
  assert.deepEqual(await app.execute({ ...base, kind: "scene-skip", occurrenceId: "other", beat: 2 }), { ok: false, reason: "stale", detail: "occurrence" });
  assert.deepEqual(await app.execute({ ...base, commandId: cid(), kind: "scene-skip", occurrenceId: "occ", beat: 1 }), { ok: false, reason: "stale", detail: "beat" });
  assert.deepEqual(await app.execute({ ...base, commandId: cid(), kind: "abort-battle", runId: "r1" }), { ok: false, reason: "busy", detail: "scene" });
  assert.equal(repo.calls.writes, writes);
  // identity matches: admitted even though expectedRevision is not the current revision
  const ok = await app.execute({ ...base, commandId: cid(), kind: "scene-skip", occurrenceId: "occ", beat: 2 });
  assert.equal(ok.ok, true);
  assert.equal(app.envelope().active, null);
});

test("blocked: NEEDS_CLEAR_FLOW kinds consult flowBlock; others do not", async () => {
  const launchless = (game) => ({ ok: true, game, active: null, launch: null, notices: [] });
  let asked = 0;
  const { app, repo } = await readyApp({ handlers: { ...allNull, "start-stage": launchless, "set-loadout": setLeader },
    flowBlock: () => { asked++; return "scene"; } });
  const writes = repo.calls.writes;
  assert.deepEqual(await app.execute({ kind: "start-stage", stageId: "s_one", commandId: cid(), expectedRevision: app.envelope().revision }),
    { ok: false, reason: "blocked", detail: "scene" });
  assert.equal(asked, 1);
  assert.equal(repo.calls.writes, writes);
  assert.equal((await app.execute(loadoutCmd(app))).ok, true);
  assert.equal(asked, 1);
});

test("launch without a battle runtime → unsupported; handler/reconcile throw → invalid; all without writes", async () => {
  const launching = (game) => ({ ok: true, game, active: null, launch: { mode: "campaign" }, notices: [] });
  const throwing = () => { throw new Error("boom"); };
  let logged = 0;
  const { app, repo } = await readyApp({ handlers: { ...allNull, "start-stage": launching, "set-loadout": throwing }, log: () => logged++ });
  const writes = repo.calls.writes;
  assert.deepEqual(await app.execute({ kind: "start-stage", stageId: "s_one", commandId: cid(), expectedRevision: app.envelope().revision }),
    { ok: false, reason: "unsupported", detail: "battle runtime" });
  assert.deepEqual(await app.execute(loadoutCmd(app)), { ok: false, reason: "invalid", detail: "handler error" });
  const rec = identityReconcile();
  const { app: app2, repo: repo2 } = await readyApp({ handlers: { ...allNull, "set-loadout": setLeader },
    reconcile: (g, c) => { if (rec.calls++ >= 2) throw new Error("diverged"); return { game: g, notices: [] }; }, log: () => logged++ });
  const w2 = repo2.calls.writes;
  assert.deepEqual(await app2.execute(loadoutCmd(app2)), { ok: false, reason: "invalid", detail: "reconcile error" });
  assert.equal(repo.calls.writes, writes);
  assert.equal(repo2.calls.writes, w2);
  assert.equal(logged, 2);
});

test("handler rejection passes through unchanged", async () => {
  const no = () => ({ ok: false, reason: "insufficient", detail: "coin" });
  const { app, repo } = await readyApp({ handlers: { ...allNull, "set-loadout": no } });
  const writes = repo.calls.writes;
  assert.deepEqual(await app.execute(loadoutCmd(app)), { ok: false, reason: "insufficient", detail: "coin" });
  assert.equal(repo.calls.writes, writes);
});

test("storage-error: cache unchanged, no notification, the same command can be retried", async () => {
  const { app, repo } = await readyApp({ handlers: { ...allNull, "set-loadout": setLeader } });
  const before = app.envelope();
  const stored = repo.peek();
  let notified = 0;
  app.subscribe(() => notified++);
  repo.fail.commit = 1;
  const cmd = loadoutCmd(app);
  assert.deepEqual(await app.execute(cmd), { ok: false, reason: "storage-error", detail: null });
  assert.equal(app.envelope(), before);
  assert.deepEqual(repo.peek(), stored);
  assert.equal(notified, 0);
  assert.equal((await app.execute(cmd)).ok, true);  // not recorded, so the retry runs
  assert.equal(app.envelope().revision, before.revision + 1);
});

test("two tabs: the later tab takes over; the earlier tab's next commit is stale → taken-over, no write", async () => {
  const repo = memoryRepository();
  const handlers = { ...allNull, "set-loadout": setLeader };
  const { app: a } = await readyApp({ repo, handlers });
  const { app: b } = await readyApp({ repo, handlers });
  assert.equal(b.envelope().writerEpoch, a.envelope().writerEpoch + 1);
  const stored = repo.peek();
  const r = await a.execute(loadoutCmd(a));
  assert.equal(r.ok, false); assert.equal(r.reason, "stale");
  assert.deepEqual(a.boot(), { kind: "taken-over" });
  assert.deepEqual(repo.peek(), stored);
  assert.deepEqual(await a.execute(loadoutCmd(b)), { ok: false, reason: "stale", detail: "taken-over" });
  // explicit continue-here re-takes the writer epoch; then b is the stale one
  assert.equal((await a.takeOver()).kind, "ready");
  assert.equal((await a.execute(loadoutCmd(a))).ok, true);
  assert.equal((await b.execute(loadoutCmd(b))).reason, "stale");
});

test("serial queue: concurrent executes run one at a time in call order", async () => {
  const { app } = await readyApp({ handlers: { ...allNull, "set-loadout": setLeader } });
  const rev = app.envelope().revision;
  const c1 = loadoutCmd(app, "a"), c2 = loadoutCmd(app, "b", { expectedRevision: rev + 1 });
  const [r1, r2] = await Promise.all([app.execute(c1), app.execute(c2)]);
  assert.equal(r1.ok && r1.receipt.revision, rev + 1);
  assert.equal(r2.ok && r2.receipt.revision, rev + 2);
  assert.equal(app.envelope().game.loadout.leader, "b");
});

test("boot: corrupt / storage-error states, no auto-reset; corrupt → newGame resets then initializes", async () => {
  const corrupt = memoryRepository({ schemaVersion: 1, catalogId: "x", revision: 1 });
  const app = createApplication({ catalog, repo: corrupt, entropy, reconcile: identityReconcile(), flowBlock: noBlock });
  const b = await app.start();
  assert.equal(b.kind, "corrupt");
  assert.equal(corrupt.calls.writes, 0);
  assert.equal((await app.newGame()).kind, "ready");
  assert.equal(corrupt.calls.reset, 1);
  const broken = memoryRepository();
  broken.fail.read = 1;
  const app2 = createApplication({ catalog, repo: broken, entropy, reconcile: identityReconcile(), flowBlock: noBlock });
  assert.equal((await app2.start()).kind, "storage-error");
});

test("Q02: command receipts are pruned to COMMAND_RECEIPT_KEEP by ascending revision", () => {
  let g = emptyGameState(1);
  for (let i = 1; i <= COMMAND_RECEIPT_KEEP + 3; i++) g = withCommandReceipt(g, { commandId: `k${i}`, kind: "buy", revision: i, notices: [] });
  const ids = Object.keys(g.receipts.commands);
  assert.equal(ids.length, COMMAND_RECEIPT_KEEP);
  for (const gone of ["k1", "k2", "k3"]) assert.ok(!ids.includes(gone));
  assert.ok(ids.includes(`k${COMMAND_RECEIPT_KEEP + 3}`));
});

test("replay: only own receipts count — inherited names (constructor, toString, __proto__, …) are new commands", async () => {
  const { app, repo } = await readyApp({ handlers: { ...allNull, "set-loadout": setLeader } });
  for (const id of ["constructor", "toString", "hasOwnProperty", "valueOf", "__proto__"]) {
    const writes = repo.calls.writes;
    const cmd = loadoutCmd(app, "hero", { commandId: id });
    const r = await app.execute(cmd);
    assert.equal(r.ok, true, id);
    assert.equal(r.replayed, false, id);
    assert.equal(r.receipt.commandId, id);
    assert.equal(repo.calls.writes, writes + 1, id);
    assert.ok(Object.hasOwn(app.envelope().game.receipts.commands, id), id);
    assert.deepEqual(repo.peek(), app.envelope(), id);       // survives the store round trip
    assert.deepEqual(await app.execute(cmd), { ok: true, receipt: r.receipt, replayed: true }, id);
    assert.equal(repo.calls.writes, writes + 1, id);
  }
});

test("boot.revision follows the committed envelope (commit and same-epoch resync)", async () => {
  const { app, repo } = await readyApp({ handlers: { ...allNull, "set-loadout": setLeader } });
  assert.equal((await app.execute(loadoutCmd(app))).ok, true);
  assert.equal(app.boot().kind, "ready");
  assert.equal(app.boot().revision, app.envelope().revision);
  // the stored envelope moved on under the same writer epoch → stale, then the cache adopts it
  const moved = { ...repo.peek(), revision: app.envelope().revision + 1 };
  repo.poke(moved);
  assert.equal((await app.execute(loadoutCmd(app))).reason, "stale");
  assert.deepEqual(app.envelope(), moved);
  assert.equal(app.boot().revision, moved.revision);
});

test("takeOver() in ready is a no-op: no write, writer epoch unchanged", async () => {
  const { app, repo } = await readyApp();
  const before = repo.peek();
  const writes = repo.calls.writes;
  assert.deepEqual(await app.takeOver(), app.boot());
  assert.equal(app.boot().kind, "ready");
  assert.equal(repo.calls.writes, writes);
  assert.deepEqual(repo.peek(), before);
});

test("version boundary mid-session: another tab stored another schemaVersion → stale, other-version, record untouched", async () => {
  const { app, repo } = await readyApp({ handlers: { ...allNull, "set-loadout": setLeader } });
  const e = app.envelope();
  const foreign = { ...e, schemaVersion: 2 };                 // same revision, epoch and active
  repo.poke(foreign);
  const r = await app.execute(loadoutCmd(app));
  assert.equal(r.ok, false); assert.equal(r.reason, "stale");
  assert.deepEqual(app.boot(), { kind: "new-game-required", reason: "other-version" });
  assert.deepEqual(repo.peek(), foreign);
});
