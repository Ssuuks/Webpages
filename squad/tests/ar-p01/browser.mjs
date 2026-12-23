// Manual check, not run by CI: the current save store on a real browser's IndexedDB. Two tabs saving at once,
// a save aborted just before a settlement commits, no second payment, damaged-save repair.
// Run it when persistence/ or the settlement path changes:
//   npm install --prefix /tmp/p01 playwright-core
//   P01_BROWSER_DEPS=/tmp/p01 CHROMIUM_PATH=<Chrome or Chromium binary> node squad/tests/ar-p01/browser.mjs
// Success prints two PASS lines and exits 0.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

// Test-only dependencies outside the no-build product. Set P01_BROWSER_DEPS
// to a directory with playwright-core; set CHROMIUM_PATH to a local browser.
const deps = process.env.P01_BROWSER_DEPS ?? process.cwd();
const require = createRequire(resolve(deps,'package.json'));
const {chromium} = require('playwright-core');
const root = fileURLToPath(new URL('../../../',import.meta.url)).replace(/\/$/,'');
const server = createServer(async (req,res) => {
  const name=resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
  if (!name.startsWith(root+sep)) { res.writeHead(404).end(); return; }
  if (req.url === '/squad/tests/ar-p01/') { res.writeHead(200,{'Content-Type':'text/html'}).end('<!doctype html><title>P01 fixture</title>'); return; }
  try { const body=await readFile(name); res.writeHead(200,{'Content-Type':'text/javascript'}).end(body); }
  catch { res.writeHead(404).end(); }
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,
    args:['--no-sandbox','--disable-dev-shm-usage']});
  const ctx=await browser.newContext();
  const a=await ctx.newPage(),b=await ctx.newPage();
  const url='http://127.0.0.1:'+server.address().port+'/squad/tests/ar-p01/';
  const setup=async (page,writerId)=>{
    await page.goto(url);
    await page.evaluate(async writerId=>{
      const {createRepository}=await import('/squad/assets/persistence/repository.js');
      const {createIndexedDbAdapter}=await import('/squad/assets/persistence/idb.js');
      const f=await import('/squad/tests/ar-p01/fixtures.mjs');
      Object.assign(window,{f,repo:createRepository({adapter:createIndexedDbAdapter(),
        writerId,identity:f.identity})});
    },writerId);
  };
  const call=(p,method,...args)=>p.evaluate(([m,a])=>window.repo[m](...a),[method,args]);
  await Promise.all([setup(a,'tab-a'),setup(b,'tab-b')]);
  const created=await call(a,'create',{coins:0}); assert.equal(created.ok,true);
  assert.equal((await call(b,'read')).readOnly,true);
  const competing=await Promise.all([call(a,'update',created.token,{coins:1}),call(b,'takeover',created.token)]);
  assert.equal(competing.filter(x=>x.ok).length,1);
  assert.equal(competing.find(x=>!x.ok).code,'stale-writer');
  let owner=(await call(a,'read')).readOnly?b:a, other=owner===a?b:a;
  let rev=await call(owner,'read'), f=await owner.evaluate(()=>({battle:window.f.battle,pending:window.f.pending,settlement:window.f.settlement}));
  let start=await call(owner,'start',rev.token,f.battle); assert.equal(start.ok,true);
  assert.deepEqual((await call(other,'recovery')).envelope.active.rng,f.battle.rng);
  let staged=await call(owner,'stageSettlement',start.token,f.pending); assert.equal(staged.ok,true);
  const old=await call(owner,'exportBackup');
  const writerName=owner===a?'tab-a':'tab-b';
  await setup(owner,writerName);
  assert.deepEqual((await call(owner,'recovery')).envelope.active,f.pending);

  // Abort after the real IndexedDB put had succeeded but before transaction complete.
  const failed=await owner.evaluate(async token=>{
    const ac=new AbortController(), original=IDBObjectStore.prototype.put;
    let putSuccess=false;
    IDBObjectStore.prototype.put=function(...args) {
      const request=original.apply(this,args);
      request.addEventListener('success',()=>{ putSuccess=true; ac.abort(); },{once:true});
      return request;
    };
    try { const result=await window.repo.settle(token,window.f.settlement,{signal:ac.signal}); return {result,putSuccess}; }
    finally { IDBObjectStore.prototype.put=original; }
  },staged.token);
  assert.equal(failed.putSuccess,true); assert.equal(failed.result.code,'aborted');
  assert.deepEqual((await call(other,'read')).envelope,staged.envelope);

  const done=await call(owner,'settle',staged.token,f.settlement);
  assert.equal(done.ok,true);
  assert.equal(done.envelope.game.coins,10);
  assert.equal(done.envelope.active,null);
  assert.equal(done.envelope.receipts.length,1);
  assert.deepEqual((await call(other,'read')).envelope,done.envelope);
  assert.equal((await call(other,'settle',staged.token,f.settlement)).code,'duplicate-settlement');
  assert.equal((await call(owner,'restoreBackup',old.backup,done.token)).code,'receipt-regression');

  // Drive the real adapter rollback and error mapping with a storage API fault.
  // This is fault injection, not a claim of physical disk exhaustion.
  for (const [fault,code] of [['QuotaExceededError','quota'],['SecurityError','permission']]) {
    const result=await owner.evaluate(async ({token,fault})=>{
      const original=IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put=function() { throw new DOMException(fault,fault); };
      try { return await window.repo.update(token,{coins:999}); }
      finally { IDBObjectStore.prototype.put=original; }
    },{token:done.token,fault});
    assert.equal(result.code,code);
  }
  assert.deepEqual((await call(other,'read')).envelope,done.envelope);
  const valid=await call(owner,'exportBackup');
  const restored=await call(owner,'restoreBackup',valid.backup,done.token);
  assert.equal(restored.ok,true);
  assert.ok(restored.token.writerEpoch > done.token.writerEpoch);
  assert.equal((await call(other,'exportPreviousBackup')).backup,valid.backup);
  assert.equal((await call(owner,'settle',restored.token,f.settlement)).code,'duplicate-settlement');
  // Damage the real slot while retaining its original integrity fields.
  await owner.evaluate(async ()=>{
    const req=indexedDB.open('numbers-squad.ar.save.v1',1);
    const db=await new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});
    await new Promise((resolve,reject)=>{
      const tx=db.transaction('saves','readwrite'), store=tx.objectStore('saves'), get=store.get('current');
      get.onsuccess=()=>{const x=get.result;x.receipts[0].cmdId='damaged';store.put(x,'current');};
      tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);
    }); db.close();
  });
  const raw=await call(owner,'exportRaw'), damaged=await call(owner,'damagedToken');
  assert.equal(damaged.reason,'unverified-receipts');
  assert.equal((await call(owner,'resetDamaged',damaged.token,{coins:0})).code,'confirmation-required');
  const opts={confirm:'discard-unverified-history'};
  const repaired=await Promise.all([call(owner,'restoreDamaged',damaged.token,valid.backup,opts),
    call(other,'restoreDamaged',damaged.token,valid.backup,opts)]);
  assert.equal(repaired.filter(x=>x.ok).length,1);
  assert.equal(repaired.find(x=>!x.ok).code,'recovery-conflict');
  const repairedOwner=repaired[0].ok?owner:other, result=repaired.find(x=>x.ok);
  assert.notEqual(result.envelope.lineage,restored.envelope.lineage);
  assert.equal(result.envelope.active,null);
  assert.equal(result.envelope.game.coins,10);
  assert.equal((await call(repairedOwner,'restoreBackup',old.backup,result.token)).code,'lineage-mismatch');
  assert.deepEqual((await call(other,'exportQuarantine')).raw,raw.raw);
  assert.equal((await call(repairedOwner,'settle',result.token,f.settlement)).code,'duplicate-settlement');
  console.log('PASS damaged slot quarantine/explicit confirmation/concurrent repair/old lineage rejection');
  console.log('PASS Chromium '+browser.version()+': two tabs; CAS and takeover; RNG+reload pending; real post-put abort/rollback; atomic retry and receipt visibility; duplicate rejection; injected quota/permission rollback; backup receipt regression, restore and durable prior snapshot.');
} finally { await browser?.close(); server.close(); }
