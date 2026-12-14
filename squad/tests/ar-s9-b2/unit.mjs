// S9-B2: previously missing economic boundary assertions. No balance or product changes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createProgress} from '../../assets/domain/progress.js';
import {createDefense,defenseFacts,reduceDefense} from '../../assets/domain/defense.js';
import {FACS} from '../../assets/defense.js';
import {wallet,port} from '../ar-m02/fixtures.mjs';
import {createApp} from '../../assets/app/app.js';
import {createCommands} from '../../assets/app/commands.js';
import {appCatalog} from '../../assets/app/catalog.js';
import {WALLET_IDS as W} from '../../assets/catalog/wallet-data.js';
import {walletBalance} from '../../assets/domain/wallet.js';
import {boot,battleActive,createMemoryAdapter} from '../ar-a01/fixtures.mjs';

const ok=r=>{assert.equal(r.ok,true,JSON.stringify(r));return r;};
const C=W.coins,P=W.parts;
const rich=()=>wallet({[C]:100000,[P]:1000});
const ctxAt=L=>({progress:{...structuredClone(createProgress()),maxL:L},town:{day:1},quest:{}});
const q=(s,ctx,w)=>defenseFacts(s,ctx,port(w));
function resolved(L,w){
  const ctx=ctxAt(L);
  const s=structuredClone(ok(reduceDefense(createDefense(),ctx,{type:'sync-defense'},port(w))).defense);
  const due=q(s,ctx,w).due;
  if(due)s.raid.done[due.L]='direct';
  s.fort.scar=[];
  return {s,ctx};
}
test('B2 F15-02: full shared facility slots do not block dedicated slots; unlock boundaries',()=>{
  for(const [id,L] of [['mg_tower',30],['mortar',45]]){
    const w=rich(),cmd={type:'build-facility',id,expectedLv:0};
    const early=resolved(L-1,w);
    assert.equal(q(early.s,early.ctx,w).facilities.find(x=>x.id===id).unlocked,false);
    assert.equal(reduceDefense(early.s,early.ctx,cmd,port(w)).ok,false);
    const {s,ctx}=resolved(L,w);
    const slots=q(s,ctx,w).facilitySlots;
    const ordinary=FACS.filter(x=>!x.dedicated).map(x=>x.id);
    s.fort.fac=Object.fromEntries(ordinary.slice(0,slots).map(id=>[id,1]));
    const before=structuredClone(s),full=q(s,ctx,w);
    assert.equal(full.facilityCount,slots);
    if(ordinary[slots])assert.equal(reduceDefense(s,ctx,{type:'build-facility',id:ordinary[slots],expectedLv:0},port(w)).ok,false);
    const built=ok(reduceDefense(s,ctx,cmd,port(w)));
    assert.equal(built.defense.fort.fac[id],1);
    assert.equal(q(built.defense,ctx,built.wallet).facilityCount,slots);
    assert.equal(w.balances[C]-built.wallet.balances[C],full.facilities.find(x=>x.id===id).cost.coin);
    assert.deepEqual(s,before);
    assert.equal(reduceDefense(built.defense,ctx,cmd,port(built.wallet)).code,'STALE');
  }
});
test('B2 F19-07: defense base uses last five paid campaign values, not zero or evicted values',()=>{
  const w=rich(),{s,ctx}=resolved(31,w);
  let state=s;
  for(const coins of [100,200,300,400,500,600,0]){
    const a=ok(reduceDefense(state,ctx,{type:'record-settle',coins},port(w)));
    assert.deepEqual(a.wallet,w);
    state=a.defense;
  }
  assert.deepEqual(state.raid.coin,[200,300,400,500,600]);
  assert.equal(q(state,ctx,w).base,400);
  const next=ok(reduceDefense(state,ctx,{type:'record-settle',coins:1000},port(w)));
  assert.deepEqual(next.defense.raid.coin,[300,400,500,600,1000]);
  assert.equal(q(next.defense,ctx,w).base,560);
  assert.equal(q(state,ctx,w).base,400);
});
test('B2 F11-07: supply selection, quota retry, atomic coin/ticket debit and command replay',async()=>{
  let fault=null;
  const adapter=createMemoryAdapter({fault:()=>{const x=fault;fault=null;return x;}});
  const c=createCommands({catalog:appCatalog});
  const seed=tx=>{
    tx.editProgress(p=>{p.maxL=61;p.endSeen=1;});
    tx.run('M04',{type:'wallet.change',changes:[{id:W.coins,delta:1000},{id:W.relicTicket,delta:1}]},{internal:true});
    return {};
  };
  const app=await createApp({adapter,channel:null,lock:{acquire:async()=>true},handlers:{...c.handlers,seed},settlers:c.settlers});
  ok(await app.dispatch({type:'seed'}));
  const bal=(a,id)=>walletBalance(appCatalog,a.game().wallet,id);
  const cmd={type:'run.launch',runId:'b2-supply',source:'endless',mode:'endless',cmdId:'b2-supply-start',
    active:battleActive('b2-supply','endless'),supply:{cost:300,relicFree:true}};
  ok(await app.dispatch({type:'app.supply',supply:{men:true}}));
  const before=structuredClone(app.game().app.supply);
  assert.equal(bal(app,W.coins),1000);assert.equal(bal(app,W.relicTicket),1);
  fault='QuotaExceededError';
  const failed=await app.dispatch(cmd);
  assert.equal(failed.code,'quota');assert.equal(app.active(),null);
  assert.equal(bal(app,W.coins),1000);assert.equal(bal(app,W.relicTicket),1);
  assert.deepEqual(app.game().app.supply,before);
  ok(await app.dispatch(cmd));
  assert.equal(bal(app,W.coins),700);assert.equal(bal(app,W.relicTicket),0);
  assert.equal(app.game().app.supply.men,false);
  const reopened=await boot({adapter});
  assert.equal(reopened.active().runId,cmd.runId);
  assert.equal((await reopened.dispatch(cmd)).duplicate,true);
  assert.equal(bal(reopened,W.coins),700);assert.equal(bal(reopened,W.relicTicket),0);
  ok(await reopened.dispatch({type:'run.discard',runId:cmd.runId,source:'endless'}));
  const reject=await reopened.dispatch({...cmd,runId:'b2-no-ticket',cmdId:'b2-no-ticket',active:battleActive('b2-no-ticket','endless')});
  assert.equal(reject.ok,false);assert.equal(reopened.active(),null);
  assert.equal(bal(reopened,W.coins),700);assert.equal(bal(reopened,W.relicTicket),0);
});
