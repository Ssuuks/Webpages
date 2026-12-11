import test from 'node:test';
import assert from 'node:assert/strict';
import { canonical, productIdentity } from '../../assets/persistence/envelope.js';
import { createRepository } from '../../assets/persistence/repository.js';
import { restoreRng, rand } from '../../assets/kernel/rng.js';
import { catalog, identity, battle, pending, settlement } from './fixtures.mjs';

function fixture() {
  let data, previous, failure;
  const adapter = {
    read: async () => structuredClone(data),
    readPrevious: async () => structuredClone(previous),
    compareAndSwap: async (old, next, {signal,preservePrevious}={}) => {
      if (failure) { const f=failure; failure=null; throw new DOMException(f,f); }
      if (signal?.aborted) throw new DOMException('aborted','AbortError');
      if (old?.integrity !== data?.integrity) return { applied:false, current:structuredClone(data) };
      if (preservePrevious) previous=structuredClone(data);
      data=structuredClone(next);
      return { applied:true };
    },
  };
  const repo = (writerId='one', i=identity) => createRepository({adapter, identity:i, writerId, newLineage:()=> 'lineage-1'});
  return { repo, raw: f=>f(data), fault:f=>{failure=f;} };
}
const code = (v,c) => assert.deepEqual([v.ok,v.code],[false,c]);
async function begin(repo) {
  let  x=await repo.create({coins:0});
  assert.equal(x.ok,true);
  x=await repo.start(x.token,battle);
  assert.equal(x.ok,true);
  return x;
}
async function stage(repo) {
  const x=await begin(repo), y=await repo.stageSettlement(x.token,pending);
  assert.equal(y.ok,true);
  return y;
}

test('new save round-trip; no overwrite; serialization rejects silent changes', async () => {
  const {repo}=fixture(), a=repo();
  code(await a.read(),'missing');
  const fresh=await a.create({coins:0});
  assert.deepEqual(await a.read(),fresh);
  code(await a.create({coins:8}),'already-exists');
  code(await a.update(fresh.token,{bad:undefined}),'invalid-input');
  assert.throws(()=>canonical([,]));
  assert.throws(()=>canonical({ n:-0 }));
  assert.equal((await a.read()).envelope.game.coins,0);
});
test('schema, rules, content digest and separate integrity checks; collision cannot resume', async () => {
  const f=fixture(), a=f.repo(); await begin(a);
  code(await f.repo('one',{...identity,rulesVersion:8}).read(),'incompatible-rules');
  const other=await productIdentity(catalog,{ definitions:[],registryRevision:2 });
  assert.equal(other.catalogHash,identity.catalogHash);
  assert.notEqual(other.catalogDigest,identity.catalogDigest);
  code(await f.repo('one',other).recovery(),'incompatible-catalog');
  await assert.rejects(productIdentity({...catalog,profile:'fixture'},{}));
  f.raw(x=>{x.game.coins=9;}); code(await a.read(),'corrupt');
  f.raw(x=>{x.schemaVersion=99;}); code(await a.read(),'incompatible-schema');
});
test('CAS prevents stale revision, and only explicit takeover changes epoch/owner', async () => {
  const {repo}=fixture(), a=repo(), b=repo('two'), x=await a.create({coins:0});
  const r=await Promise.all([a.update(x.token,{coins:1}),a.update(x.token,{coins:2})]);
  assert.equal(r.filter(x=>x.ok).length,1);
  code(r.find(x=>!x.ok),'stale-writer');
  const seen=await b.read(); assert.equal(seen.readOnly,true);
  code(await b.update(seen.token,{coins:3}),'stale-writer');
  const t=await b.takeover(seen.token); assert.equal(t.token.writerEpoch,1);
  code(await a.update(t.token,{coins:4}),'stale-writer');
  assert.equal((await b.update(t.token,{coins:5})).ok,true);
});
test('checkpoint and pending recovery preserve K01 cursor; pending cannot be overwritten or discarded', async () => {
  const {repo}=fixture(), a=repo(), start=await begin(a);
  const cp=await a.checkpoint(start.token,{...battle,payload:{tick:13}});
  const v=await a.recovery(); assert.equal(v.recovery,'battle');
  assert.equal(v.envelope.active.payload.tick,13);
  assert.equal(rand(restoreRng(v.envelope.active.rng.sim)),rand(restoreRng({rs:123})));
  const p=await a.stageSettlement(cp.token,pending);
  const stored=await a.recovery();
  assert.equal(stored.recovery,'pending-settlement');
  assert.deepEqual(stored.envelope.active,pending);
  code(await a.clearActive(p.token,battle),'active-mismatch');
  code(await a.update(p.token,{coins:98}),'pending-settlement');
  code(await a.settle(p.token,{...settlement,cmdId:'other'}),'pending-mismatch');
});
test('quota and permission surfaced; failed settle preserves pending, successful reward once', async () => {
  const f=fixture(), a=f.repo(), p=await stage(a);
  for (const [fault,c] of [['QuotaExceededError','quota'],['SecurityError','permission'],['AbortError','aborted']]) {
    f.fault(fault); code(await a.settle(p.token,settlement),c);
    assert.deepEqual((await a.read()).envelope,p.envelope);
  }
  const done=await a.settle(p.token,settlement);
  assert.equal(done.envelope.game.coins,10);
  assert.deepEqual(done.envelope.receipts,[done.receipt]);
  assert.equal(done.envelope.active,null);
  code(await a.settle(p.token,settlement),'duplicate-settlement');
  code(await a.start(done.token,battle),'duplicate-settlement');
  // Source participates in the receipt key.
  assert.equal((await a.start(done.token,{...battle,source:'campaign'})).ok,true);
});
test('backup restores same schema including pending; cannot roll back paid receipts or substitute another lineage', async () => {
  const {repo}=fixture(), a=repo(), p=await stage(a), {backup}=await a.exportBackup();
  const fresh=fixture().repo();
  const imported=await fresh.restoreBackup(backup);
  assert.equal(imported.ok,true);
  assert.deepEqual(imported.envelope.active,pending);
  assert.ok(imported.token.revision > p.token.revision);
  const done=await a.settle(p.token,settlement);
  code(await a.restoreBackup(backup,done.token),'receipt-regression');
  code(await a.restoreBackup(backup.replace('finish-001','finish-bad'),done.token),'corrupt-backup');
  const reset=await a.reset(done.token,{coins:0}); assert.equal(reset.envelope.receipts.length,1);
  code(await a.restoreBackup(backup,reset.token),'receipt-regression');
});
test('damage is never auto-wiped; explicit repair uses independently checked receipt floor', async () => {
  const f=fixture(),a=f.repo(),p=await stage(a),done=await a.settle(p.token,settlement);
  const {backup}=await a.exportBackup();
  f.raw(x=>{x.game.coins=99;}); code(await a.read(),'corrupt');
  const restored=await a.restoreBackup(backup,(await a.repairToken()).token);
  assert.equal(restored.envelope.game.coins,10);
  assert.equal(restored.envelope.receipts[0].cmdId,pending.cmdId);
  f.raw(x=>{x.receipts=[];});
  code(await a.reset(restored.token,{coins:0}),'unverified-receipts');
  code(await a.restoreBackup(backup,done.token),'unverified-receipts');
});
