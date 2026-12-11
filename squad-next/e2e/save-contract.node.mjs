// SV01-a (DIP-02 §8): registerSaveContract against the REAL IndexedDB adapter in Chromium, plus read
// classification and legacy-storage isolation (V16/Q06/I11). Run by e2e/node-suites.spec.mjs (npm run e2e)
// or directly: node --experimental-strip-types --test e2e/save-contract.node.mjs
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { chromium } from "@playwright/test";
import { createServer } from "vite";
import { registerSaveContract } from "../tests/save-contract.suite.mjs";
import { emptyGameState } from "../src/contracts/state.ts";

const root = resolve(import.meta.dirname, "..");
let server, browser, page;

before(async () => {
  server = await createServer({ root, configFile: false, logLevel: "error", server: { port: 0, host: "127.0.0.1" }, appType: "mpa" });
  await server.listen();
  const { port } = server.httpServer.address();
  browser = await chromium.launch();
  page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${port}/e2e/harness/idb.html`);
  await page.waitForFunction(() => window.__ready === true);
});
after(async () => { await browser?.close(); await server?.close(); });

let n = 0;
const remote = (name) => new Proxy({}, { get: (_, method) => (...args) =>
  page.evaluate(([nm, m, a]) => window.__idb.call(nm, m, a), [name, method, args]) });
async function openFresh() {
  const name = `squad-next-save-test-${process.pid}-${++n}`;
  await page.evaluate(nm => window.__idb.open(nm), name);
  return { repo: remote(name), close: () => page.evaluate(nm => window.__idb.drop(nm), name) };
}
const initial = { schemaVersion: 1, catalogId: "fx_catalog", revision: 1, writerEpoch: 1, game: emptyGameState(12345), active: null };

registerSaveContract(openFresh, initial);

test("SV01 browser: read() classifies missing / found / corrupt / other schemaVersion without writing", async () => {
  const { repo, close } = await openFresh();
  const name = `squad-next-save-test-${process.pid}-${n}`;
  try {
    assert.deepEqual(await repo.read(), { kind: "missing" });
    assert.equal(await repo.readRaw(), null);
    await page.evaluate(([nm, v]) => window.__idb.putRaw(nm, v), [name, { schemaVersion: 2, anything: true }]);
    assert.deepEqual(await repo.read(), { kind: "incompatible", schemaVersion: 2 });
    assert.deepEqual(await repo.initialize(initial), { ok: false, reason: "exists" });  // never overwrites
    await page.evaluate(([nm, v]) => window.__idb.putRaw(nm, v), [name, { schemaVersion: 1, catalogId: "x" }]);
    const c = await repo.read();
    assert.equal(c.kind, "corrupt");
    assert.ok(typeof c.detail === "string" && c.detail.length > 0);
    assert.equal(JSON.parse(await repo.readRaw()).catalogId, "x");
    assert.deepEqual(await repo.reset(), { ok: true });
    assert.deepEqual(await repo.read(), { kind: "missing" });
    assert.equal((await repo.initialize(initial)).ok, true);
    assert.deepEqual(await repo.read(), { kind: "found", value: initial });
  } finally { await close(); }
});

test("V16/Q06: the default adapter opens only `squad-next-save`; legacy localStorage/IDB are untouched", async () => {
  const before = await page.evaluate(async () => {
    localStorage.setItem("squad-save", "{\"legacy\":1}"); localStorage.setItem("squad-ver", "2.87.0");
    await new Promise((res, rej) => { const o = indexedDB.open("squad-legacy-probe", 1); o.onsuccess = () => { o.result.close(); res(); }; o.onerror = () => rej(o.error); });
    return { ls: JSON.stringify(Object.entries(localStorage).sort()), dbs: (await indexedDB.databases()).map(d => d.name).sort() };
  });
  await page.evaluate(() => window.__idb.open(null));                 // default options = production DB name
  assert.deepEqual(await page.evaluate(() => window.__idb.call(null, "read", [])), { kind: "missing" });
  assert.equal((await page.evaluate(v => window.__idb.call(null, "initialize", [v]), initial)).ok, true);
  const afterState = await page.evaluate(async () => ({
    ls: JSON.stringify(Object.entries(localStorage).sort()), dbs: (await indexedDB.databases()).map(d => d.name).sort() }));
  assert.equal(afterState.ls, before.ls);
  assert.deepEqual(afterState.dbs.filter(d => !before.dbs.includes(d)), ["squad-next-save"]);
  await page.evaluate(() => window.__idb.drop("squad-next-save"));
  await page.evaluate(() => window.__idb.drop("squad-legacy-probe"));
});
