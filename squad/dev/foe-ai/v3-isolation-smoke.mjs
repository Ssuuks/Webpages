// CD-BAL: the ?v3=1 test sortie (64 troops, firepower 10) must never touch the product save.
// Opens the real product once (real IndexedDB + localStorage), snapshots every IDB store and localStorage, then
//  1) product page ?v3=1 is ignored (same start as without it),
//  2) Test Lab memory profile (testlab/town.html) starts the 64/10 V3 sortie, saves and quits, resumes, then
//     gives up (endless settlement) — the settlement lands in the memory app,
//  3) the product snapshot (with its own in-progress endless run) is byte-identical after each step, and the product
//     reopens with the same record and its own run still offered for resume.
// Usage: python -m http.server 8091 --bind 127.0.0.1 (repo root), then
//   node squad/dev/foe-ai/v3-isolation-smoke.mjs http://127.0.0.1:8091/ [OUT_DIR]
import {createRequire} from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const ROOT = (process.argv[2] ?? 'http://127.0.0.1:8091/').replace(/\/?$/, '/');
const OUT = process.argv[3];
const log = (...a) => console.log(...a);
const fail = m => { console.error('FAIL', m); process.exitCode = 1; };

const SNAP = async () => {
  const out = {ls: {}, idb: {}};
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); out.ls[k] = localStorage.getItem(k); }
  for (const d of await indexedDB.databases()) {
    const db = await new Promise((ok, no) => { const q = indexedDB.open(d.name); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
    const stores = {};
    for (const name of db.objectStoreNames) stores[name] = await new Promise((ok, no) => {
      const os = db.transaction(name).objectStore(name), k = os.getAllKeys(), v = os.getAll();
      v.onsuccess = () => ok(JSON.stringify([k.result, v.result])); v.onerror = () => no(v.error);
    });
    db.close(); out.idb[d.name] = stores;
  }
  return JSON.stringify(out);
};
const READY = "window.__squad && window.__squad.app && window.__squad.app.status==='ready'";
const GUIDE = () => { const g = document.getElementById('guide'); if (g && !g.hidden) (g.querySelector('button') || g).click(); };
const click = (page, id) => page.evaluate(i => document.getElementById(i).click(), id);
const RUN = () => { const s = __squad.state; return {mode: __squad.mode, n: s?.squad?.n, growthV3: !!s?.endless?.growthV3, seg: s?.endless?.seg}; };
const ACTIVE = () => { const a = __squad.app.active(); return a ? {kind: a.kind, runId: a.runId, source: a.source} : null; };
const REC = () => ({coins: __squad.data.coins | 0, endless: {best: __squad.data.endless?.best | 0, runs: __squad.data.endless?.runs | 0}});

async function startEndless(page) {
  for (let i = 0; i < 3; i++) { await page.evaluate(GUIDE); await page.waitForTimeout(300); }
  await page.evaluate('__squad.startEndless()');
  await page.waitForFunction("['play','pick','card','pause'].includes(__squad.mode)", null, {timeout: 60000});
  if (await page.evaluate('__squad.mode') === 'card') {
    await click(page, 'cardGo');
    await page.waitForFunction("['play','pick','pause'].includes(__squad.mode)", null, {timeout: 60000});
  }
  return page.evaluate(RUN);
}
async function sortieStart(browser, url) {
  const ctx = await browser.newContext({viewport: {width: 390, height: 844}});
  const page = await ctx.newPage();
  await page.goto(url, {waitUntil: 'domcontentloaded'});
  await page.waitForFunction(READY, null, {timeout: 120000});
  const r = await startEndless(page);
  await ctx.close();
  return r;
}

const browser = await chromium.launch();
try {
  // 1) ?v3=1 on the product page changes nothing (fresh profiles each).
  const plain = await sortieStart(browser, ROOT + 'squad/?endless=1&unl=3');
  const prodV3 = await sortieStart(browser, ROOT + 'squad/?endless=1&unl=3&v3=1');
  log('product start', JSON.stringify({plain, prodV3}));
  if (prodV3.n !== plain.n || prodV3.n === 64) fail('product ?v3=1 still changes the sortie');

  // 2) One profile: product save first, then the Lab memory sortie in the same origin storage.
  const ctx = await browser.newContext({viewport: {width: 390, height: 844}});
  const errors = [];
  const prod = await ctx.newPage();
  prod.on('pageerror', e => errors.push('product: ' + e));
  // A real product save with an endless run in progress (checkpoint), so the Lab has something to overwrite if it leaked.
  await prod.goto(ROOT + 'squad/?endless=1&unl=3', {waitUntil: 'domcontentloaded'});
  await prod.waitForFunction(READY, null, {timeout: 120000});
  const prodRun = await startEndless(prod);
  await prod.evaluate('__squad.auto=true'); await prod.waitForTimeout(3000); await prod.evaluate('__squad.auto=false');
  await click(prod, 'pSaveQuit');
  await prod.waitForFunction("__squad.mode==='title'", null, {timeout: 30000});
  await prod.waitForTimeout(1000);
  const prodRec0 = await prod.evaluate(REC);
  const prodActive0 = await prod.evaluate(ACTIVE);
  await prod.close();
  const probe = await ctx.newPage();
  await probe.goto(ROOT, {waitUntil: 'domcontentloaded'});
  const s0 = await probe.evaluate(SNAP);
  const shape = JSON.parse(s0);
  log('product save', JSON.stringify({run: prodRun, active: prodActive0, record: prodRec0, bytes: s0.length, localStorage: Object.keys(shape.ls),
    idb: Object.fromEntries(Object.entries(shape.idb).map(([d, st]) => [d, Object.fromEntries(Object.entries(st).map(([k, v]) => [k, v.length]))]))}));
  if (!Object.keys(shape.idb).length) fail('product save not found in IndexedDB (snapshot would prove nothing)');

  const lab = await ctx.newPage();
  lab.on('pageerror', e => errors.push('lab: ' + e));
  await lab.goto(ROOT + 'squad/testlab/town.html?endless=1&unl=3&v3=1', {waitUntil: 'domcontentloaded'});
  await lab.waitForFunction(READY, null, {timeout: 180000});
  const labRec0 = await lab.evaluate(REC);
  const st = await startEndless(lab);
  log('lab start', JSON.stringify(st));
  if (st.n !== 64 || !st.growthV3) fail('Lab ?v3=1 did not start the 64-troop V3 sortie');
  await lab.evaluate('__squad.auto=true');
  await lab.waitForTimeout(20000);
  await lab.evaluate('__squad.auto=false');
  const played = await lab.evaluate(RUN);
  // Save and quit (checkpoint), then resume.
  await click(lab, 'pSaveQuit');
  await lab.waitForFunction("__squad.mode==='title'", null, {timeout: 30000});
  const s1 = await probe.evaluate(SNAP);
  log('after Lab save-and-quit: product snapshot', s1 === s0 ? 'UNCHANGED' : 'CHANGED');
  if (s1 !== s0) fail('Lab checkpoint reached the product save');
  await click(lab, 'resumeGo');
  await lab.waitForFunction("['play','pause','pick','card'].includes(__squad.mode)", null, {timeout: 60000});
  const resumed = await lab.evaluate(RUN);
  log('lab resume', JSON.stringify({played, resumed}));
  if (!resumed.growthV3 || resumed.seg !== played.seg) fail('Lab resume did not restore the V3 run');
  await lab.evaluate('__squad.auto=true');
  await lab.waitForTimeout(8000);
  await lab.evaluate('__squad.auto=false');
  // Give up = endless settlement in the memory app.
  await click(lab, 'pSaveQuit');
  await lab.waitForFunction("__squad.mode==='title'", null, {timeout: 30000});
  await click(lab, 'resumeDrop');
  await click(lab, 'resumeDropYes');
  await lab.waitForFunction("!document.getElementById('resumeCard') || document.getElementById('resumeCard').hidden", null, {timeout: 60000});
  await lab.waitForTimeout(1500);
  const labRec1 = await lab.evaluate(REC);
  log('lab record', JSON.stringify({before: labRec0, after: labRec1}));
  if (labRec1.endless.runs <= labRec0.endless.runs) fail('Lab settlement did not run (memory record unchanged)');
  if (OUT) { fs.mkdirSync(OUT, {recursive: true}); await lab.screenshot({path: OUT + '/v3-isolation-lab.png'}); }
  const s2 = await probe.evaluate(SNAP);
  log('after Lab settlement: product snapshot', s2 === s0 ? 'UNCHANGED' : 'CHANGED');
  if (s2 !== s0) fail('Lab settlement reached the product save');
  await lab.close();

  // 3) The product reopens with the same record and nothing to resume.
  const again = await ctx.newPage();
  again.on('pageerror', e => errors.push('product2: ' + e));
  await again.goto(ROOT + 'squad/', {waitUntil: 'domcontentloaded'});
  await again.waitForFunction(READY, null, {timeout: 120000});
  const prodRec1 = await again.evaluate(REC);
  const prodActive1 = await again.evaluate(ACTIVE);
  log('product reopen', JSON.stringify({record: prodRec1, active: prodActive1}));
  if (!prodActive0 || JSON.stringify(prodActive1) !== JSON.stringify(prodActive0)) fail('product in-progress run changed');
  if (JSON.stringify(prodRec1) !== JSON.stringify(prodRec0)) fail('product record changed');
  if (errors.length) fail('page errors: ' + errors.slice(0, 3).join(' | '));
  await ctx.close();
} finally {
  await browser.close();
}
log(process.exitCode ? 'RESULT FAIL' : 'RESULT PASS');
