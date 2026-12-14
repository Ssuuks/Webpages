import assert from 'node:assert/strict';
import test from 'node:test';
import {createApp} from '../../assets/app/app.js';
import {createCommands} from '../../assets/app/commands.js';
import {appCatalog} from '../../assets/app/catalog.js';
import {createTelemetry,summarizeTelemetry} from '../../assets/domain/telemetry.js';
import {CALL} from '../../assets/roster.js';
import {storage,createMemoryAdapter,battleActive} from '../ar-a01/fixtures.mjs';

test('F37-02 real A01 parts pack and summon receipts persist one credit and one debit',async()=>{
 const adapter=createMemoryAdapter(), log=storage(), telemetry=createTelemetry(log);
 const {handlers,settlers}=createCommands({catalog:appCatalog});
 const app=await createApp({adapter,telemetry,channel:null,lock:{acquire:async()=>true},handlers:{...handlers,seed(tx){
  tx.editProgress(p=>{p.maxL=61;p.cur=60;p.endSeen=1;});
  tx.run('M04',{type:'wallet.change',changes:[{id:'currency:coins',delta:100000}]},{internal:true});
  return {};
 }},settlers,log:null});
 const ok=r=>{assert.equal(r.ok,true,JSON.stringify(r));return r;};
 ok(await app.dispatch({type:'seed'}));
 const send=(cmdId,command)=>app.dispatch({type:'owner',owner:'M02',cmdId,command});
 assert.equal(app.view().parts,0);
 const pack={type:'buy-pack'},summon={type:'summon',count:1,seed:577};
 const before=app.view().coins;
 ok(await send('pack-proof',pack));
 assert.equal(app.view().coins,before-CALL.pack.coins);
 assert.equal(app.view().parts,CALL.pack.parts);
 const call=ok(await send('summon-proof',summon)).value.outcome;
 assert.equal(call.drawn.length,1);
 assert.equal(app.game().wallet.balances['currency:signal:'+call.drawn[0].split(':').at(-1)],CALL.sig);
 assert.equal(app.view().parts,CALL.pack.parts-CALL.parts);
 const rev=app.revision;
 assert.equal(ok(await send('pack-proof',pack)).duplicate,true);
 assert.equal(ok(await send('summon-proof',summon)).duplicate,true);
 assert.equal(app.revision,rev);
 const q=createTelemetry(log).query();
 assert.deepEqual(q.parts.map(({reason,before,balance,delta})=>({reason,before,balance,delta})),[
  {reason:'M02.buy-pack',before:0,balance:CALL.pack.parts,delta:CALL.pack.parts},
  {reason:'M02.summon',before:CALL.pack.parts,balance:CALL.pack.parts-CALL.parts,delta:-CALL.parts},
 ]);
 assert.equal((await adapter.read()).game.wallet.balances['currency:parts'],CALL.pack.parts-CALL.parts);
 const parts=summarizeTelemetry(q.runs,q.parts).parts;
 assert.deepEqual(parts['M02.buy-pack'],{n:1,in:CALL.pack.parts,out:0,net:CALL.pack.parts});
 assert.deepEqual(parts['M02.summon'],{n:1,in:0,out:CALL.parts,net:-CALL.parts});
 for(let i=1;i<CALL.pack.per;i++)ok(await send('pack-'+i,pack));
 const capped={coins:app.view().coins,parts:app.view().parts,rev:app.revision};
 assert.equal((await send('pack-over-cap',pack)).code,'DAILY_LIMIT');
 assert.deepEqual({coins:app.view().coins,parts:app.view().parts,rev:app.revision},capped);
 const runId='s9-day';
 ok(await app.dispatch({type:'run.launch',runId,source:'campaign',mode:'campaign',active:battleActive(runId),day:{expectedDay:app.view().town.day}}));
 ok(await send('pack-next-day',pack));
 assert.equal(app.view().parts,capped.parts+CALL.pack.parts);
 assert.equal(app.view().coins,capped.coins-CALL.pack.coins);
 assert.equal(app.game().roster.call.packCount,1);
 assert.equal(createTelemetry(log).query().parts.filter(x=>x.reason==='M02.buy-pack').length,CALL.pack.per+1);
});
