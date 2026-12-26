import test from 'node:test';
import assert from 'node:assert/strict';
import { canonical, productIdentity, sameRaw, seal, verify, verifySealed, SaveError, SAVE_SCHEMA_VERSION } from '../../assets/persistence/envelope.js';
import { createRepository } from '../../assets/persistence/repository.js';
import { compileCatalog } from '../../assets/catalog/compile.js';
import { restoreRng, rand } from '../../assets/kernel/rng.js';
import { catalog, identity, battle, pending, settlement } from './fixtures.mjs';

function fixture() {
  let data, previous, quarantine, failure, lineage=0;
  const adapter = {
    read: async () => structuredClone(data),
    readPrevious: async () => structuredClone(previous),
    readQuarantine: async () => structuredClone(quarantine),
    compareAndSwap: async (old, next, {signal,preservePrevious,preserveQuarantine,rawMatch}={}) => {
      if (failure) { const f=failure; failure=null; throw new DOMException(f,f); }
      if (signal?.aborted) throw new DOMException('aborted','AbortError');
      if (rawMatch ? !sameRaw(old,data) : old?.integrity !== data?.integrity) return { applied:false, current:structuredClone(data) };
      if (preservePrevious) previous=structuredClone(data);
      if (preserveQuarantine) quarantine=structuredClone(data);
      data=structuredClone(next);
      return { applied:true };
    },
  };
  const repo = (writerId='one', i=identity) => createRepository({adapter, identity:i, writerId, newLineage:()=> 'lineage-'+(++lineage)});
  return { repo, raw: f=>f(data), clear:()=>{data=undefined;}, fault:f=>{failure=f;} };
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

const confirm = {confirm:'discard-unverified-history'};
test('actual C01 32-bit collision cannot resume; canonical content identity is deterministic', async () => {
  const build=scale=>compileCatalog({schemaVersion:1,rulesVersion:7,profile:'product',
    definitions:[{namespace:'effect',id:'effect:x',source:'collision',data:{scale}}]},
    {schemas:{effect:{fields:{scale:{type:'number'}}}}});
  const a=build(549599), b=build(712382);
  assert.equal(a.contentHash,b.contentHash);
  assert.notDeepEqual(a.definitions,b.definitions);
  const desc={registryRevision:1,contentRevision:'r1'};
  const ai=await productIdentity(a,desc), bi=await productIdentity(b,desc);
  assert.notEqual(ai.catalogDigest,bi.catalogDigest);
  assert.deepEqual(await productIdentity(build(549599),{contentRevision:'r1',registryRevision:1}),ai);
  const f=fixture(); await begin(f.repo('one',ai));
  code(await f.repo('one',bi).recovery(),'incompatible-catalog');
});
test('incompatible rules/catalog: raw export, explicit CAS reset, no stale token or old backup replay', async () => {
  for(const incompatible of [{...identity,rulesVersion:8},{...identity,catalogDigest:'f'.repeat(64)}]) {
    const f=fixture(), a=f.repo(), p=await stage(a), {backup}=await a.exportBackup();
    const b=f.repo('two',incompatible);
    code(await b.read(),incompatible.rulesVersion===8?'incompatible-rules':'incompatible-catalog');
    assert.deepEqual((await b.exportRaw()).raw,p.envelope);
    const t=await b.damagedToken(); assert.equal(t.ok,true);
    code(await b.resetDamaged(t.token,{coins:0}),'confirmation-required');
    assert.deepEqual((await b.exportRaw()).raw,p.envelope);
    const next=await b.resetDamaged(t.token,{coins:0},confirm);
    assert.equal(next.ok,true); assert.notEqual(next.envelope.lineage,p.envelope.lineage);
    assert.deepEqual((await b.exportQuarantine()).raw,p.envelope);
    assert.equal(next.envelope.active,null); assert.deepEqual(next.envelope.receipts,[]);
    code(await b.resetDamaged(t.token,{coins:0},confirm),'recovery-conflict');
    code(await b.update(p.token,{coins:999}),'stale-writer');
    assert.equal((await b.restoreBackup(backup,next.token)).ok,false);
  }
});
test('receipt corruption: confirmed compatible backup restores only known progress, atomically quarantines; races and faults fail closed', async () => {
  const f=fixture(), a=f.repo(), p=await stage(a), old=await a.exportBackup();
  const done=await a.settle(p.token,settlement), valid=await a.exportBackup();
  f.raw(x=>{x.receipts[0].cmdId='damaged';});
  code(await a.read(),'corrupt');
  const t=await a.damagedToken(); assert.equal(t.reason,'unverified-receipts');
  f.raw(x=>{x.game.coins=99;}); // same untrusted integrity, different raw snapshot
  code(await a.resetDamaged(t.token,{coins:0},confirm),'recovery-conflict');
  const fresh=await a.damagedToken(), raw=(await a.exportRaw()).raw;
  f.fault('QuotaExceededError');
  code(await a.restoreDamaged(fresh.token,valid.backup,confirm),'quota');
  assert.deepEqual((await a.exportRaw()).raw,raw);
  code(await a.restoreDamaged(fresh.token,'{}',confirm),'corrupt-backup');
  const results=await Promise.all([a.restoreDamaged(fresh.token,valid.backup,confirm),
    f.repo('two').restoreDamaged(fresh.token,valid.backup,confirm)]);
  assert.equal(results.filter(x=>x.ok).length,1);
  code(results.find(x=>!x.ok),'recovery-conflict');
  const result=results.find(x=>x.ok);
  assert.notEqual(result.envelope.lineage,done.envelope.lineage);
  assert.deepEqual(result.envelope.game,done.envelope.game);
  assert.deepEqual(result.envelope.receipts,done.envelope.receipts);
  assert.equal(result.envelope.active,null);
  assert.deepEqual((await a.exportQuarantine()).raw,raw);
  const owner=f.repo(result.envelope.writerId);
  code(await owner.restoreBackup(old.backup,result.token),'lineage-mismatch');
  code(await owner.settle(result.token,settlement),'duplicate-settlement');
  code(await owner.damagedToken(),'verified-history');
});
test('unverified floor backup with pending never reactivates the old run; healthy normal repair remains receipt-preserving', async () => {
  const f=fixture(), a=f.repo(), p=await stage(a), {backup}=await a.exportBackup();
  await a.settle(p.token,settlement);
  f.raw(x=>{x.receipts[0].cmdId='damage';});
  const t=await a.damagedToken();
  const restored=await a.restoreDamaged(t.token,backup,confirm);
  assert.equal(restored.ok,true);
  assert.equal(restored.envelope.active,null);
  code(await a.settle(restored.token,settlement),'pending-mismatch');
  code(await a.restoreBackup(backup,restored.token),'lineage-mismatch');
});
test('A01 command receipts: re-delivery returns the committed outcome, writes nothing, survives stale tokens and backups', async () => {
  const f=fixture(), a=f.repo();
  const fresh=await a.create({coins:0});
  const one=await a.update(fresh.token,{coins:5},{command:{cmdId:'cmd-1',outcome:{coins:5}}});
  assert.equal(one.ok,true);
  assert.deepEqual(one.envelope.commands,[{cmdId:'cmd-1',revision:1,outcome:{coins:5}}]);
  const again=await a.update(one.token,{coins:10},{command:{cmdId:'cmd-1'}});
  assert.deepEqual([again.ok,again.code,again.command.outcome,again.readOnly],[false,'duplicate-command',{coins:5},false]);
  const stale=await a.update(fresh.token,{coins:10},{command:{cmdId:'cmd-1'}});
  assert.deepEqual([stale.code,stale.readOnly],['duplicate-command',true]);
  assert.equal((await a.read()).envelope.revision,1);
  code(await a.update(fresh.token,{coins:10},{command:{cmdId:'cmd-2'}}),'stale-writer');
  code(await a.update(one.token,{coins:1},{command:{cmdId:' bad'}}),'invalid-input');
  code(await a.update(one.token,{coins:1},{command:{cmdId:'x',outcome:[1]}}),'invalid-input');
  // bounded window, ordered, integrity-covered
  let t=one.token;
  for(let i=0;i<70;i++){ const r=await a.update(t,{coins:i},{command:{cmdId:'c'+i}}); assert.equal(r.ok,true); t=r.token; }
  const cur=(await a.read()).envelope;
  assert.equal(cur.commands.length,64); assert.equal(cur.commands[0].cmdId,'c6'); assert.equal(cur.commands.at(-1).cmdId,'c69');
  f.raw(x=>{x.commands[0].outcome={coins:999};}); code(await a.read(),'corrupt');
  f.raw(x=>{x.commands[0].outcome=null;});
});
test('A01 admission: start commits launch cost and active marker atomically; clearActive may commit an owner end', async () => {
  const f=fixture(), a=f.repo();
  const fresh=await a.create({coins:50});
  f.fault('AbortError');
  code(await a.start(fresh.token,battle,{game:{coins:20},command:{cmdId:'go'}}),'aborted');
  assert.deepEqual([(await a.read()).envelope.active,(await a.read()).envelope.game.coins],[null,50]);
  assert.equal((await a.start(fresh.token,battle,{game:{coins:20},command:{cmdId:'go'}})).ok,true);
  const go=(await a.read()).envelope;
  assert.equal(go.active.runId,battle.runId); assert.equal(go.game.coins,20);
  assert.deepEqual(go.commands.map(x=>x.cmdId),['go']);
  code(await a.start(fresh.token,battle,{game:{coins:0},command:{cmdId:'go'}}),'duplicate-command');
  f.fault('QuotaExceededError');
  const tok={revision:go.revision,writerEpoch:go.writerEpoch,writerId:go.writerId,lineage:go.lineage};
  code(await a.clearActive(tok,battle,{game:{coins:1},command:{cmdId:'end'}}),'quota');
  assert.equal((await a.read()).envelope.active.runId,battle.runId);
  const end=await a.clearActive(tok,battle,{game:{coins:1},command:{cmdId:'end'}});
  assert.equal(end.ok,true); assert.equal(end.envelope.active,null); assert.equal(end.envelope.game.coins,1);
  const backup=(await a.exportBackup()).backup;
  const restored=await a.restoreBackup(backup,end.token);
  assert.deepEqual(restored.envelope.commands.map(x=>x.cmdId),['go','end']);
});
test('A01 device move: another lineage replaces only with confirmation; same lineage must use the receipt-guarded restore', async () => {
  const src=fixture(), s=src.repo('src');
  const made=await s.create({coins:7});
  const moved=(await s.exportBackup()).backup;
  const dst=fixture(), d=dst.repo('dst');
  await d.create({coins:0}); dst.clear();         // burn lineage-1 on this device
  const mine=await d.create({coins:99});
  assert.notEqual(mine.envelope.lineage,made.envelope.lineage);
  code(await d.replaceFromBackup(moved,mine.token),'confirmation-required');
  code(await d.replaceFromBackup(moved,null,{confirm:'discard-current-progress'}),'stale-writer');
  const r=await d.replaceFromBackup(moved,mine.token,{confirm:'discard-current-progress'});
  assert.equal(r.ok,true); assert.equal(r.envelope.game.coins,7); assert.equal(r.envelope.lineage,made.envelope.lineage);
  assert.ok(r.envelope.revision>mine.envelope.revision);
  const prev=await d.exportPreviousBackup(); assert.equal(prev.ok,true);   // replaced save stays exportable
  assert.equal(JSON.parse(prev.backup).envelope.game.coins,99);
  code(await d.replaceFromBackup(moved,r.token,{confirm:'discard-current-progress'}),'same-lineage');
});

test('A01 start over: explicit confirmation, new lineage, receipts and active cleared, stale token refused', async () => {
  const f=fixture(), r=f.repo('one');
  const x=await begin(r);
  code(await r.startOver(x.token,{coins:0}),'confirmation-required');
  code(await r.startOver(null,{coins:0},{confirm:'discard-current-progress'}),'stale-writer');
  const y=await r.startOver(x.token,{coins:0},{confirm:'discard-current-progress'});
  assert.equal(y.ok,true); assert.equal(y.envelope.active,null); assert.deepEqual(y.envelope.receipts,[]);
  assert.notEqual(y.envelope.lineage,x.envelope.lineage);
  assert.ok(y.envelope.writerEpoch>x.envelope.writerEpoch);
  code(await r.startOver(x.token,{coins:0},{confirm:'discard-current-progress'}),'stale-writer');
});

test('direct defense receipts survive the bounded command window and reject older backups',async()=>{
  const f=fixture(), repo=f.repo();
  let r=await repo.create({coins:0});
  const old=(await repo.exportBackup()).backup;
  const line=r.envelope.lineage;
  const direct={runId:'raid-run',source:'defense',lineage:line,cmdId:'raid:raid-run',game:{coins:21}};
  f.fault('QuotaExceededError');
  code(await repo.settleDirect(r.token,direct),'quota');
  assert.equal((await repo.read()).envelope.game.coins,0);
  assert.equal((await repo.read()).envelope.receipts.length,0);
  r=await repo.settleDirect(r.token,direct);
  assert.equal(r.ok,true);assert.equal(r.envelope.active,null);
  r=await repo.settleDirect(r.token,{...direct,runId:'raid-run-2',cmdId:'raid:raid-run-2',game:{coins:21}});
  assert.equal(r.ok,true);
  for(let i=0;i<66;i++)r=await repo.update(r.token,{coins:21},{command:{cmdId:'pref-'+i}});
  code(await repo.settleDirect(r.token,direct),'duplicate-settlement');
  code(await repo.settleDirect(r.token,{...direct,lineage:'wrong'}),'stale-writer');
  code(await repo.restoreBackup(old,r.token),'receipt-regression');
  assert.equal((await repo.read()).envelope.receipts.length,2);
});

// OPT-04: canonical() was rewritten for speed. This is the previous implementation, kept as the reference: the new one
// must return the identical string for every accepted value and throw SaveError('invalid-input') for every rejected one.
function canonicalReference(value, seen = new Set()) {
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const record = x => x !== null && typeof x === 'object' && [Object.prototype, null].includes(Object.getPrototypeOf(x));
  const ok = c => { if (!c) throw new SaveError('invalid-input'); };
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return JSON.stringify(value);
  if (typeof value === 'number') { ok(Number.isFinite(value) && !Object.is(value, -0)); return JSON.stringify(value); }
  ok((Array.isArray(value) || record(value)) && !seen.has(value));
  seen.add(value);
  ok(Reflect.ownKeys(value).length === Object.keys(value).length + (Array.isArray(value) ? 1 : 0));
  for (const key of Object.keys(value)) ok(own(Object.getOwnPropertyDescriptor(value, key), 'value'));
  let out;
  if (Array.isArray(value)) {
    ok(Object.keys(value).length === value.length);
    out = '[' + Array.from(value, (v, i) => { ok(own(value, i)); return canonicalReference(v, seen); }).join(',') + ']';
  } else out = '{' + Object.keys(value).sort().map(k => JSON.stringify(k) + ':' + canonicalReference(value[k], seen)).join(',') + '}';
  seen.delete(value);
  return out;
}
const outcome = f => { try { return ['ok', f()]; } catch (e) { return ['throw', e instanceof SaveError ? e.code : String(e)]; } };
test('OPT-04 canonical matches the reference serializer on accepted and rejected values', () => {
  const shared = { s: 1 }, cyc = { a: 1 }; cyc.self = cyc;
  const getter = {}; let read = 0; Object.defineProperty(getter, 'g', { enumerable: true, get: () => { read++; return 1; } });
  const hidden = { a: 1 }; Object.defineProperty(hidden, 'h', { value: 2, enumerable: false });
  const sym = { a: 1, [Symbol('k')]: 2 };
  const extra = [1, 2]; extra.x = 3;
  const arrGetter = [1]; Object.defineProperty(arrGetter, 0, { enumerable: true, get: () => 9 });
  const bare = Object.create(null); bare.z = 1; bare.a = [bare.z];
  const cases = [null, true, false, 0, 1.5, -2, 1e21, 5e-324, '', 'a"\\\n\u2028', '\ud800', 'é한글😀',
    [], {}, [[]], [{}], { b: 1, a: 2, A: 3, _: 4, '10': 5, '9': 6, 'é': 7, '😀': 8, '': 9, 'a"b': 10 },
    { x: [shared, shared], y: { z: shared } }, bare, { deep: [[[{ q: [null, false, 'v'] }]]] },
    -0, NaN, Infinity, -Infinity, undefined, () => 1, Symbol('x'), 10n, [, 1], [1, undefined], { u: undefined },
    { n: -0 }, cyc, [cyc], getter, hidden, sym, extra, arrGetter, new Date(0), new Map(), new (class K {})(),
    Object.freeze({ f: [1, 2] }), new Array(3), [1, [2, [3, NaN]]]];
  // Deterministic generated JSON-shaped data with occasional invalid leaves.
  let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) >>> 0) / 2 ** 32;
  const gen = (d, bad) => {
    const r = rnd();
    if (d > 4 || r < 0.35) { const leaves = [0, 1, -1, 0.1, 1e-7, 123456789.125, 'k', 'ü', '', true, false, null]; if (bad && rnd() < 0.05) return [-0, NaN, undefined, Infinity][Math.floor(rnd() * 4)]; return leaves[Math.floor(rnd() * leaves.length)]; }
    if (r < 0.65) return Array.from({ length: Math.floor(rnd() * 5) }, () => gen(d + 1, bad));
    const o = {}; for (let i = Math.floor(rnd() * 6); i > 0; i--) o[['id', 'x', 'z', 'hp', 'b', 'aa', '0', 'ä', 'Z'][Math.floor(rnd() * 9)] + (rnd() < 0.3 ? i : '')] = gen(d + 1, bad);
    return o;
  };
  for (let i = 0; i < 400; i++) cases.push(gen(0, i % 2 === 1));
  for (const v of cases) assert.deepEqual(outcome(() => canonical(v)), outcome(() => canonicalReference(v)));
  assert.equal(read, 0, 'accessors are never invoked');
  assert.equal(outcome(() => canonical(cyc))[1], 'invalid-input');
});
test('OPT-04 verifySealed keeps every structural check of verify and is only skipped digest work', async () => {
  const body = { schemaVersion: SAVE_SCHEMA_VERSION, ...identity, revision: 3, writerEpoch: 0, writerId: 'one', lineage: 'l-1',
    game: { coins: 1 }, active: battle, receipts: [], commands: [] };
  const sealed = await seal(structuredClone(body));
  assert.equal(await verifySealed(sealed, identity), sealed);
  assert.equal(await verify(sealed, identity), sealed);
  const bad = async (mut, codeWanted) => {
    const e = structuredClone(sealed); mut(e);
    await assert.rejects(verifySealed(e, identity), err => err instanceof SaveError && err.code === codeWanted);
    await assert.rejects(verify(e, identity), err => err instanceof SaveError && err.code === codeWanted);
  };
  await bad(e => { e.schemaVersion = 99; }, 'incompatible-schema');
  await bad(e => { e.rulesVersion = 99; }, 'incompatible-rules');
  await bad(e => { e.catalogDigest = 'f'.repeat(64); }, 'incompatible-catalog');
  await bad(e => { e.revision = -1; }, 'corrupt');
  await bad(e => { e.game = null; }, 'corrupt');
  await bad(e => { e.integrity = 'x'; }, 'corrupt');
  await bad(e => { e.active = { ...e.active, rng: {} }; }, 'corrupt');
  await bad(e => { e.receipts = [{ runId: 'r', source: 's', cmdId: 'c', revision: 9 }]; }, 'corrupt');
  await bad(e => { e.commands = null; }, 'corrupt');
  await bad(e => { e.recoveryIntegrity = 7; }, 'corrupt');
  // Only the digest equality is skipped: a well-formed but wrong digest is caught by verify (every storage read).
  const tampered = structuredClone(sealed); tampered.game.coins = 2;
  assert.equal(await verifySealed(tampered, identity), tampered);
  await assert.rejects(verify(tampered, identity), err => err.code === 'corrupt');
});
