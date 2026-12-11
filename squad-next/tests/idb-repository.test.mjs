// V0-04 review fixes (#253): the adapter never rewrites a record it cannot read as a current-version
// envelope (DIP-02 §3.1, UD-03), and recovers from a lost IndexedDB connection on the next call.
// The real IndexedDB contract stays in e2e/save-contract.node.mjs; this file uses a fake factory.
import test from "node:test";
import assert from "node:assert/strict";
import { emptyGameState, guardOf } from "../src/contracts/state.ts";
import { SAVE_DB_NAME, SAVE_KEY, createIdbRepository, decideCommit, decideTakeOver } from "../src/platform/idb-repository.ts";
import { fakeIdbFactory } from "./support/fake-idb.mjs";

const env = (over = {}) => ({ schemaVersion: 1, catalogId: "fx_catalog", revision: 4, writerEpoch: 2, game: emptyGameState(1), active: null, ...over });
const otherVersion = (over = {}) => ({ ...env(), schemaVersion: 2, ...over });
const corruptSameVersion = { schemaVersion: 1, catalogId: "fx_catalog", revision: 4, writerEpoch: 2, active: null }; // no game
const noGuard = { revision: 4, writerEpoch: 2, active: { kind: "none" } };

test("decideTakeOver: only a current-version envelope is taken over; others → stale (never rewritten)", () => {
  assert.deepEqual(decideTakeOver(undefined, 4, 2), { ok: false, reason: "missing" });
  for (const cur of [otherVersion(), corruptSameVersion, null, 7, "x", []]) {
    assert.deepEqual(decideTakeOver(cur, 4, 2), { ok: false, reason: "stale" }, JSON.stringify(cur));
  }
  const ok = decideTakeOver(env(), 4, 2);
  assert.equal(ok.ok, true);
  assert.equal(ok.value.revision, 5);
  assert.equal(ok.value.writerEpoch, 3);
});

test("decideCommit: a matching guard over another schemaVersion / corrupt / null record → stale, not a throw", () => {
  const next = env({ revision: 5 });
  assert.deepEqual(decideCommit(undefined, noGuard, next, true), { ok: false, reason: "missing" });
  for (const cur of [otherVersion(), corruptSameVersion, null, 3]) {
    assert.deepEqual(decideCommit(cur, noGuard, next, true), { ok: false, reason: "stale" }, JSON.stringify(cur));
  }
  assert.deepEqual(decideCommit(env(), noGuard, next, true), { ok: true, value: next });
});

test("race: another tab stores another schemaVersion after read → takeOver/commit leave it untouched; re-read is incompatible", async () => {
  const f = fakeIdbFactory();
  const repo = createIdbRepository({ factory: f.factory });
  f.seed(SAVE_DB_NAME, SAVE_KEY, env());
  const r = await repo.read();
  assert.equal(r.kind, "found");
  const foreign = otherVersion({ revision: 4, writerEpoch: 2 });
  f.seed(SAVE_DB_NAME, SAVE_KEY, foreign);
  assert.deepEqual(await repo.takeOver(4, 2), { ok: false, reason: "stale" });
  assert.deepEqual(await repo.commit(guardOf(r.value), env({ revision: 5 })), { ok: false, reason: "stale" });
  assert.deepEqual(f.peek(SAVE_DB_NAME, SAVE_KEY), foreign);
  assert.deepEqual(await repo.read(), { kind: "incompatible", schemaVersion: 2 });
  f.seed(SAVE_DB_NAME, SAVE_KEY, corruptSameVersion);
  assert.deepEqual(await repo.takeOver(4, 2), { ok: false, reason: "stale" });
  assert.deepEqual(f.peek(SAVE_DB_NAME, SAVE_KEY), corruptSameVersion);
  assert.equal((await repo.read()).kind, "corrupt");
});

test("connection: transaction() InvalidStateError → this call storage-error, the next call reopens", async () => {
  const f = fakeIdbFactory();
  const repo = createIdbRepository({ factory: f.factory });
  f.seed(SAVE_DB_NAME, SAVE_KEY, env());
  assert.equal((await repo.read()).kind, "found");
  assert.equal(f.state.opens, 1);
  f.state.failTransaction = 1;
  assert.equal((await repo.read()).kind, "storage-error");
  assert.equal((await repo.read()).kind, "found");
  assert.equal(f.state.opens, 2);
});

test("connection: an abnormal close by the browser is forgotten; the next call reopens", async () => {
  const f = fakeIdbFactory();
  const repo = createIdbRepository({ factory: f.factory });
  f.seed(SAVE_DB_NAME, SAVE_KEY, env());
  assert.equal((await repo.read()).kind, "found");
  f.dropConnection(f.state.connections[0]);
  assert.equal((await repo.read()).kind, "found");
  assert.equal(f.state.opens, 2);
  const t = await repo.takeOver(4, 2);
  assert.equal(t.ok, true);
});

test("connection: a blocked open fails this call; the late connection is closed, the next call reopens", async () => {
  const f = fakeIdbFactory();
  const repo = createIdbRepository({ factory: f.factory });
  f.seed(SAVE_DB_NAME, SAVE_KEY, env());
  f.state.block = 1;
  assert.equal((await repo.read()).kind, "storage-error");
  await new Promise(r => setTimeout(r, 5)); // the blocked request succeeds later
  assert.equal(f.state.connections.length, 1);
  assert.equal(f.state.connections[0].closed, true);
  assert.equal((await repo.read()).kind, "found");
  assert.equal(f.state.opens, 2);
  assert.equal(f.state.connections[1].closed, false);
});

test("connection: close() while an open is pending settles the waiting call (storage-error) and closes the late connection", async () => {
  const f = fakeIdbFactory();
  const repo = createIdbRepository({ factory: f.factory });
  f.seed(SAVE_DB_NAME, SAVE_KEY, env());
  const pending = repo.read();                     // open requested, not yet successful
  repo.close();
  const r = await Promise.race([pending, new Promise(res => setTimeout(() => res("hung"), 50))]);
  assert.equal(r.kind, "storage-error");
  assert.equal(f.state.connections[0].closed, true);
  assert.equal((await repo.read()).kind, "found");
});
