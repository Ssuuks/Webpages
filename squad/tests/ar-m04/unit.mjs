import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compileCatalog } from '../../assets/catalog/compile.js';
import { walletSchemas, walletDefinitions, WALLET_IDS as I, signalId, blueprintId, kitId, shopItemId } from '../../assets/catalog/wallet-data.js';
import { createWallet, validateWallet, walletBalance, planWalletChange } from '../../assets/domain/wallet.js';
import * as S from '../../assets/store.js';
import * as R from '../../assets/roster.js';
import * as G from '../../assets/guard.js';
import * as D from '../../assets/defense.js';
import * as T from '../../assets/deco.js';

const compile=(definitions=walletDefinitions())=>compileCatalog({schemaVersion:1,rulesVersion:1,profile:'fixture',definitions},{schemas:walletSchemas});
const c=compile(), z=createWallet(c), delta=(id,n)=>({id,delta:n});
const run=(s,...changes)=>planWalletChange(c,s,changes);
const add=(s,...changes)=>{const r=run(s,...changes);assert.equal(r.ok,true,JSON.stringify(r));return r.state;};
const get=(s,id)=>walletBalance(c,s,id);
test('catalog IDs, units, zero initial values, no mutable state or catalog alias',()=>{
  assert.equal(c.list('currency').length,4+R.MATE_IDS.length);
  assert.deepEqual(c.list('blueprint').map(x=>x.id).sort(),G.BLUEPRINTS.map(x=>blueprintId(x.id)).sort());
  assert.deepEqual(c.list('item').map(x=>x.id).sort(),[...['sandbag','scope','flare','ammo','kit','megaphone'].map(kitId),...T.DECOS.filter(x=>x.kind==='shop').map(x=>shopItemId(x.id))].sort());
  const d=S.defaults();
  assert.deepEqual([get(z,I.coins),get(z,I.parts),get(z,I.pick),get(z,I.relicTicket)],[d.coins,d.parts,d.call.pick,d.endless.rtix]);
  assert.equal(c.require('currency',I.coins).data.unit,'Coin');
  for(const id of R.MATE_IDS) assert.equal(get(z,signalId(id)),0);
  assert.ok(Object.isFrozen(z)&&Object.isFrozen(z.balances));
  assert.throws(()=>{z.balances[I.coins]=100;},TypeError);
  const raw=JSON.parse(JSON.stringify(z)), copy=validateWallet(c,raw);
  raw.balances[I.coins]=7;assert.equal(get(copy,I.coins),0);
  assert.throws(()=>validateWallet(c,{balances:{}}),{code:'INVALID_STATE'});
  const defs=walletDefinitions();defs[0].data.initial=-1;assert.throws(()=>compile(defs));
  const ds=walletDefinitions();ds.find(d=>d.namespace==='blueprint').data.max=2;assert.throws(()=>compile(ds));
});
test('single/multi currency credits, costs and exact payment',()=>{
  const s=add(z,delta(I.coins,600),delta(I.parts,10));
  const r=run(s,delta(I.coins,-600),delta(I.parts,-10));
  assert.equal(r.ok,true);assert.deepEqual(r.state,z);
  assert.deepEqual(r.changes,[{id:I.coins,delta:-600,before:600,after:0},{id:I.parts,delta:-10,before:10,after:0}]);
  assert.deepEqual(r.events,r.changes.map(x=>({type:'CurrencyChanged',...x})));
  assert.ok(Object.isFrozen(r.state.balances)&&Object.isFrozen(r.events[0]));
  assert.equal(get(s,I.coins),600);assert.equal(get(z,I.coins),0);
});
test('partial debit rejected, exact source unchanged; future credits do not net earlier debts',()=>{
  const s=add(z,delta(I.coins,10),delta(I.parts,2)), before=JSON.stringify(s);
  for(const changes of [[delta(I.coins,-10),delta(I.parts,-3)],[delta(I.coins,-11),delta(I.coins,11)],[delta(I.parts,-2),delta(I.parts,-1)]]){
    const r=run(s,...changes);assert.equal(r.ok,false);assert.equal(r.error.code,'INSUFFICIENT');assert.equal('state' in r,false);assert.equal('events' in r,false);
  }
  assert.equal(JSON.stringify(s),before);
  assert.equal(run(z,delta(I.coins,5),delta(I.coins,-5)).ok,true);
});
test('invalid amounts, missing IDs, invalid state and overflow do not coerce',()=>{
  for(const n of [NaN,Infinity,-Infinity,1.1,'1',null,undefined,Number.MAX_SAFE_INTEGER+1]){
    assert.equal(run(z,delta(I.coins,n)).error.code,'INVALID_DELTA');
  }
  assert.equal(run(z,delta('currency:unknown',1)).error.code,'UNKNOWN_ID');
  assert.equal(run(z,delta('__proto__',1)).error.code,'UNKNOWN_ID');
  assert.equal(planWalletChange(c,z,null).error.code,'INVALID_DELTA');
  const cap=add(z,delta(I.coins,Number.MAX_SAFE_INTEGER));
  assert.equal(run(cap,delta(I.coins,1)).error.code,'OVERFLOW');
  assert.equal(get(cap,I.coins),Number.MAX_SAFE_INTEGER);
  assert.equal(run({balances:{...z.balances,[I.coins]:-1}},delta(I.coins,1)).error.code,'INVALID_AMOUNT');
  assert.equal(run(z,delta(I.coins,0)).changes.length,0);
  assert.equal(run({balances:{...z.balances,[I.coins]:-0}},delta(I.coins,1)).error.code,'INVALID_AMOUNT');
  const trap=()=>{throw Error('accessor must not execute');};
  assert.equal(run({get balances(){return trap();}},delta(I.coins,1)).error.code,'INVALID_STATE');
  const bad=[delta(I.coins,1)];Object.defineProperty(bad,0,{get:trap});
  assert.equal(planWalletChange(c,z,bad).error.code,'INVALID_DELTA');
  assert.equal(planWalletChange(c,z,Array(1)).error.code,'INVALID_DELTA');
});
test('zero-cost debit makes no event, strict stored counts',()=>{
  const s=add(z,delta(I.coins,120),delta(I.relicTicket,1));
  const r=run(s,delta(I.coins,-120),delta(I.parts,-0),delta(I.relicTicket,-1));
  assert.equal(r.ok,true);assert.deepEqual(r.state,z);
  assert.deepEqual(r.events.map(e=>e.id),[I.coins,I.relicTicket]);
  assert.equal(Object.is(get(r.state,I.parts),-0),false);
  assert.equal(run(z,delta(I.relicTicket,-1)).error.code,'INSUFFICIENT');
});
test('blueprints are unique knowledge not consumables; stock and signals remain separate',()=>{
  const bp=blueprintId('sandbag'), kit=kitId('sandbag'), sig=signalId('fox');
  const s=add(z,delta(bp,1),delta(kit,2),delta(sig,3),delta(I.pick,5));
  assert.equal(get(s,bp),1);
  assert.equal(run(s,delta(bp,-1)).error.code,'NOT_SPENDABLE');
  assert.equal(run(s,delta(bp,1)).error.code,'OVERFLOW');
  const t=add(s,delta(kit,-1),delta(I.pick,-5),delta(sig,5));
  assert.equal(get(t,kit),1);assert.equal(get(t,sig),8);assert.equal(get(t,bp),1);
  assert.equal(get(t,signalId('mungchi')),0);
});
test('M01/A01/P01 fixture: deterministic draft; commit failure and receipt replay are app concerns',()=>{
  const game=Object.freeze({wallet:z,progress:0}), plan=Object.freeze([delta(I.coins,40),delta(I.parts,8)]);
  const first=planWalletChange(c,game.wallet,plan), retry=planWalletChange(c,game.wallet,plan);
  assert.deepEqual(first,retry);assert.equal(game.wallet,z);
  // Simulate transaction in test only, not a wallet-owned receipt.
  const envelope={revision:7,game,receipts:[]};
  const candidate={revision:8,game:{wallet:first.state,progress:1},receipts:['run-1:settle']};
  const commit=(base,next,fail)=>fail?base:next;
  assert.equal(commit(envelope,candidate,true),envelope);
  const saved=commit(envelope,candidate,false);
  assert.equal(saved.game.progress,1);assert.equal(get(saved.game.wallet,I.parts),8);
  const restored=validateWallet(c,JSON.parse(JSON.stringify(saved.game.wallet)));
  assert.deepEqual(restored,first.state);
  assert.ok(saved.receipts.includes('run-1:settle'));
  // Applying again without application receipt would pay again, deliberately.
  assert.equal(get(add(saved.game.wallet,...plan),I.parts),16);
});
test('dependency direction and SW registration',()=>{
  for(const [name,allow] of [['domain/wallet.js',['../kernel/contracts.js']],['catalog/wallet-data.js',['../kernel/contracts.js']]]){
    const source=readFileSync(new URL('../../assets/'+name,import.meta.url),'utf8');
    assert.deepEqual([...source.matchAll(/from ['"]([^'"]+)['"]/g)].map(x=>x[1]),allow);
    assert.ok(!/\b(?:localStorage|indexedDB|document|window|Math\.random|Date\.now)\b/.test(source));
    const sw=readFileSync(new URL('../../sw.js',import.meta.url),'utf8');
    assert.ok(sw.includes('./assets/'+name));
  }
});
