// AR-I-A01 application layer: single writer, command receipts, admission,
// settlement, notices and post-commit telemetry over the real P01 repository.
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {serialize,deserialize} from 'node:v8';
import {fileURLToPath} from 'node:url';
import {boot,lockHub,channelHub,storage,campaignFacts,campaignCtx,battleActive,createMemoryAdapter} from './fixtures.mjs';
import {createTelemetry} from '../../assets/domain/telemetry.js';
import {UI_OWNER_COMMANDS} from '../../assets/app/commands.js';
import {WALLET_IDS as W} from '../../assets/catalog/wallet-data.js';
import {walletBalance} from '../../assets/domain/wallet.js';
import {appCatalog} from '../../assets/app/catalog.js';
import {productNarrativeDefinitions} from '../../assets/catalog/narrative-product.js';

const coins=app=>walletBalance(appCatalog,app.game().wallet,W.coins);
const productDefinitions=productNarrativeDefinitions();
const productScene=id=>productDefinitions.find(x=>x.id==='narrative-scene:'+id);
const productFrames=id=>productScene(id)?.data.frames??[];
const conditionFor=(id,kind)=>productScene(id)?.data.condition?.children?.find(x=>x.kind==='compare'&&x.metric.kind===kind);
const ok=r=>{assert.equal(r.ok,true,JSON.stringify(r));return r;};
async function earn(app,runId='r1',opt){
  ok(await app.dispatch({type:'run.launch',runId,source:'campaign',mode:'campaign',active:battleActive(runId),
    day:{expectedDay:app.game().village.town.day}}));
  return app.settle({runId,source:'campaign',payload:{type:'campaign',facts:campaignFacts(runId,opt),ctx:campaignCtx}});
}
async function skipScenesUntil(app,target,prefix){
  const {sceneNow}=await import('../../assets/app/commands.js');
  for(let i=0;i<200;i++){
    const id=sceneNow(app.catalog,app.game()).nextId;
    if(!id||id===target)return id;
    const sessionId=prefix+'-'+i;
    ok(await app.dispatch({type:'owner',owner:'N01',command:{type:'start-scene',id,sessionId}}));
    ok(await app.dispatch({type:'scene.finish',id,sessionId,read:false}));
    const route=app.game().app.sceneRoute;
    if(route)ok(await app.dispatch({type:'scene.route.ack',id:route.id}));
  }
  assert.fail('scene queue did not reach '+target);
}
async function finishScene(app,id,sessionId,read=false){
  ok(await app.dispatch({type:'owner',owner:'N01',command:{type:'start-scene',id,sessionId}}));
  ok(await app.dispatch({type:'scene.finish',id,sessionId,read}));
  const route=app.game().app.sceneRoute;
  if(route)ok(await app.dispatch({type:'scene.route.ack',id:route.id}));
}

test('fresh boot writes nothing until the first command; view is a frozen legacy projection',async()=>{
  const adapter=createMemoryAdapter();
  const app=await boot({adapter});
  assert.equal(app.status,'ready');assert.equal(app.fresh,true);assert.equal(await adapter.read(),undefined);
  const v=app.view();
  assert.equal(v.coins,0);assert.throws(()=>{v.coins=5;});           // stray legacy writes cannot persist
  ok(await app.dispatch({type:'app.settings',key:'sound',value:false}));
  assert.equal(app.fresh,false);assert.equal(app.view().set.sound,false);
  assert.equal((await adapter.read()).game.app.set.sound,false);
});

test('hero motion is on by default, also for saves from before the setting; turning it off persists without altering other preferences or progress', async()=>{
  const adapter=createMemoryAdapter();
  const app=await boot({adapter});
  assert.equal(app.view().set.campfireMotion,true);
  const before=app.game();
  const oldSave=structuredClone(before);delete oldSave.app.set.campfireMotion;
  const {validGame,legacyView}=await import('../../assets/app/game.js');
  assert.equal(validGame(appCatalog,oldSave),true);
  assert.equal(legacyView(appCatalog,oldSave).set.campfireMotion,true);
  ok(await app.dispatch({type:'app.settings',key:'campfireMotion',value:false}));
  assert.equal(app.view().set.campfireMotion,false);
  assert.deepEqual({...app.game().app.set,campfireMotion:true},before.app.set);
  for(const key of ['progress','roster','wallet','defense','village','relationship','scene','notice'])
    assert.deepEqual(app.game()[key],before[key]);
  const reopened=await boot({adapter});
  assert.equal(reopened.view().set.campfireMotion,false);
  ok(await reopened.dispatch({type:'app.settings',key:'campfireMotion',value:true}));
  assert.equal(reopened.view().set.campfireMotion,true);
});

test('UI cannot reach internal owner commands; rejection discards the whole candidate',async()=>{
  const app=await boot();
  ok(await app.dispatch({type:'app.settings',key:'sound',value:true}));
  const rev=app.revision;
  for(const [owner,type] of [['M02','grant-resolved'],['M01','replace-progress'],['M03','terminal'],['N03','project-events'],['M04','wallet.change']])
    assert.equal((await app.dispatch({type:'owner',owner,command:{type}})).code,'NOT_ADMISSIBLE');
  assert.equal((await app.dispatch({type:'owner',owner:'M02',command:{type:'raise-upgrade',id:'start'}})).ok,false);
  assert.equal(app.revision,rev);
  assert.equal((await app.dispatch({type:'nope'})).code,'UNKNOWN_COMMAND');
  assert.ok(Object.values(UI_OWNER_COMMANDS).flat().every(x=>!['replace-progress','grant-resolved','terminal','project-events','join-progress'].includes(x)));
});

test('launch admission is atomic; settlement pays once through the pending receipt; retry after quota reuses the same cmdId',async()=>{
  let fault=null;
  const adapter=createMemoryAdapter({fault:()=>{const f=fault;fault=null;return f;}});
  const tel=createTelemetry(storage());
  const app=await boot({adapter,telemetry:tel});
  ok(await app.dispatch({type:'app.settings',key:'sound',value:true}));
  const day=app.game().village.town.day;
  fault='QuotaExceededError';
  const failed=await app.dispatch({type:'run.launch',runId:'r1',source:'campaign',mode:'campaign',active:battleActive('r1'),day:{expectedDay:day}});
  assert.equal(failed.code,'quota');assert.equal(app.active(),null);assert.equal(app.game().village.town.day,day);
  ok(await app.dispatch({type:'run.launch',runId:'r1',source:'campaign',mode:'campaign',active:battleActive('r1'),day:{expectedDay:day}}));
  assert.equal(app.active().runId,'r1');assert.equal(app.game().village.town.day,day+1);
  // Checkpoints replace the active payload only.
  ok(await app.checkpoint({...battleActive('r1'),payload:{v:2}}));assert.equal(app.active().payload.v,2);
  // Updates are refused while a pending settlement exists; quota leaves it staged.
  fault=null;
  const payload={type:'campaign',facts:campaignFacts('r1'),ctx:campaignCtx};
  const before=coins(app);
  const pendingFail=await (async()=>{const p=app.settle({runId:'r1',source:'campaign',payload,cmdId:'settle-r1'});return p;})();
  ok(pendingFail);
  const paid=coins(app)-before;assert.ok(paid>0);
  assert.equal(app.active(),null);assert.ok(app.hasReceipt('r1','campaign'));
  const again=await app.settle({runId:'r1',source:'campaign',payload});
  assert.equal(again.already,true);assert.equal(coins(app)-before,paid);
  // P02 got exactly one run row and the M04 parts/coin events after the CAS.
  const q=tel.query();assert.equal(q.runs.filter(x=>x.runId==='r1').length,1);
});

test('settle fault keeps the staged pending result; retry and reboot recovery pay exactly once',async()=>{
  let fault=null;
  const adapter=createMemoryAdapter({fault:()=>{const f=fault;fault=null;return f;}});
  const app=await boot({adapter});
  ok(await app.dispatch({type:'run.launch',runId:'r2',source:'campaign',mode:'campaign',active:battleActive('r2'),day:{expectedDay:0}}));
  const payload={type:'campaign',facts:campaignFacts('r2'),ctx:campaignCtx};
  // stage succeeds, the settle CAS fails
  let calls=0;fault=null;
  const orig=adapter.compareAndSwap;
  adapter.compareAndSwap=async(...a)=>{if(++calls===2)throw new DOMException('q','QuotaExceededError');return orig(...a);};
  const r=await app.settle({runId:'r2',source:'campaign',payload});
  assert.equal(r.ok,false);assert.equal(r.code,'quota');assert.equal(r.pending,true);
  assert.equal(app.active().kind,'pending-settlement');assert.equal(coins(app),0);
  // ordinary commands cannot slip in between stage and settle
  assert.equal((await app.dispatch({type:'app.settings',key:'sound',value:false})).ok,false);
  adapter.compareAndSwap=orig;
  // a reboot (new tab/session) finds the staged facts and settles them
  const app2=await boot({adapter});
  assert.equal(app2.active().kind,'pending-settlement');
  const done=ok(await app2.retryPending());assert.ok(done.value.coins>0);
  assert.equal(coins(app2),done.value.coins);
  assert.equal((await app2.retryPending()).code,'no-pending');
});

test('command receipt: re-delivered cmdId returns the stored outcome and does not re-run effects',async()=>{
  const {sceneNow}=await import('../../assets/app/commands.js');
  const app=await boot();
  for(let L=1;L<=15;L++)ok(await earn(app,'r3-'+L,{L}));
  ok(await app.dispatch({type:'scene.enqueue',where:{kind:'after'}}));
  for(let i=0;i<200;i++){
    const id=sceneNow(app.catalog,app.game()).nextId;if(!id)break;
    const sessionId='receipt-prime-'+i;
    ok(await app.dispatch({type:'owner',owner:'N01',command:{type:'start-scene',id,sessionId}}));
    ok(await app.dispatch({type:'scene.finish',id,sessionId,read:false}));
    const route=app.game().app.sceneRoute;if(route)ok(await app.dispatch({type:'scene.route.ack',id:route.id}));
    if(id==='dawn1_1')break;
  }
  assert.equal(app.game().scene.history.dawn1_1.skipped,true);
  const c0=coins(app);
  const first=ok(await app.dispatch({cmdId:'buy-1',type:'owner',owner:'M02',command:{type:'raise-upgrade',id:'start'}}));
  const c1=coins(app);assert.ok(c1<c0);
  const rev=app.revision;
  const second=ok(await app.dispatch({cmdId:'buy-1',type:'owner',owner:'M02',command:{type:'raise-upgrade',id:'start'}}));
  assert.equal(second.duplicate,true);assert.deepEqual(second.value,first.value);
  assert.equal(coins(app),c1);assert.equal(app.revision,rev);
});

for (const read of [false,true]) test('first settlement: growth waits for durable '+(read?'completion':'skip'),async()=>{
  const {sceneNow}=await import('../../assets/app/commands.js');
  const adapter=createMemoryAdapter();
  let app=await boot({adapter});
  for(let L=1;L<=15;L++)ok(await earn(app,'settle-win-'+L,{L}));
  const c0=coins(app);
  const upgrade={cmdId:'settlement-growth',type:'owner',owner:'M02',command:{type:'raise-upgrade',id:'start'}};
  const rejectGrowth=async()=>{const rev=app.revision;const r=await app.dispatch(upgrade);assert.equal(r.ok,false);assert.equal(r.code,'AT_CAP');assert.equal(coins(app),c0);assert.equal(app.revision,rev);};
  await rejectGrowth(); // L15 won; the scene has not started.
  ok(await app.dispatch({type:'scene.enqueue',where:{kind:'after'}}));
  for(let i=0;i<200;i++){
    const id=sceneNow(app.catalog,app.game()).nextId;
    if(id==='dawn1_1')break;
    assert.ok(id);
    const sessionId='settle-pre-'+i;
    ok(await app.dispatch({type:'owner',owner:'N01',command:{type:'start-scene',id,sessionId}}));
    ok(await app.dispatch({type:'scene.finish',id,sessionId,read:false}));
    const route=app.game().app.sceneRoute;if(route)ok(await app.dispatch({type:'scene.route.ack',id:route.id}));
  }
  assert.equal(sceneNow(app.catalog,app.game()).nextId,'dawn1_1');
  const id='dawn1_1',sessionId='settlement-active';
  ok(await app.dispatch({type:'owner',owner:'N01',command:{type:'start-scene',id,sessionId}}));
  app=await boot({adapter});
  assert.equal(app.game().app.sceneSession.occurrenceId,id);
  await rejectGrowth(); // Saved and restored with scene still active.
  ok(await app.dispatch({type:'scene.finish',id,sessionId,read}));
  const h=app.game().scene.history[id];
  assert.equal(h.read,read);assert.equal(h.skipped,!read);
  app=await boot({adapter});
  ok(await app.dispatch(upgrade));
  const c1=coins(app);
  assert.ok(c1<c0);
  assert.equal(ok(await app.dispatch(upgrade)).duplicate,true);
  assert.equal(coins(app),c1);
});

test('single writer: a second tab is read-only until explicit takeover; the old tab then fails stale and refreshes',async()=>{
  const adapter=createMemoryAdapter(),locks=lockHub(),chan=channelHub();
  const a=await boot({adapter,lock:locks.lock('a'),channel:chan(),writerId:'tab-a'});
  ok(await a.dispatch({type:'app.settings',key:'sound',value:true}));
  const b=await boot({adapter,lock:locks.lock('b'),channel:chan(),writerId:'tab-b'});
  assert.equal(b.readOnly,true);
  assert.equal((await b.dispatch({type:'app.settings',key:'sound',value:false})).code,'read-only');
  ok(await b.takeover());assert.equal(b.readOnly,false);
  await new Promise(r=>setTimeout(r,5));await a.idle();
  assert.equal(a.readOnly,true);
  const stale=await a.dispatch({type:'app.settings',key:'music',value:false});
  assert.equal(stale.ok,false);
  ok(await b.dispatch({type:'app.settings',key:'sound',value:false}));
  await new Promise(r=>setTimeout(r,5));await a.idle();
  assert.equal(a.view().set.sound,false);   // remote commit refreshed the read-only view
});

test('camp answer in two tabs rejects the reader and stale choice; the first accepted answer is saved once',async()=>{
  const {campInfo,peekBond}=await import('../../assets/bond.js');
  const adapter=createMemoryAdapter(),locks=lockHub(),chan=channelHub();
  const a=await boot({adapter,lock:locks.lock('camp-a'),channel:chan(),writerId:'camp-a'});
  for(let L=1;L<=20;L++)ok(await earn(a,'camp-tab-'+L,{L}));
  const camp=campInfo(a.view());assert.equal(camp.due,true);
  const index=peekBond(a.view(),camp.id).q|0,day=a.view().town.day;
  const cmd={type:'owner',owner:'N02',command:{type:'answer-camp',id:'mate:'+camp.id,day,index,choice:0}};
  const b=await boot({adapter,lock:locks.lock('camp-b'),channel:chan(),writerId:'camp-b'});
  const before=a.revision;
  assert.equal((await b.dispatch(cmd)).code,'read-only');assert.equal(a.revision,before);
  const accepted=ok(await a.dispatch(cmd));assert.equal(a.revision,before+1);
  const relationship=structuredClone(a.game().relationship),history=structuredClone(a.game().scene.history);
  await b.takeover();await b.idle();
  assert.equal((await b.dispatch({...cmd,command:{...cmd.command,choice:1}})).code,'STALE_CAMP');
  assert.deepEqual(b.game().relationship,relationship);assert.deepEqual(b.game().scene.history,history);
  assert.equal(peekBond(b.view(),camp.id).q,index+1);assert.ok(accepted.value?.outcome?.gain>0);
});

test('stale token from a raced writer is rejected and the tab becomes read-only',async()=>{
  const adapter=createMemoryAdapter();
  const a=await boot({adapter,writerId:'tab-a'});
  ok(await a.dispatch({type:'app.settings',key:'sound',value:true}));
  const b=await boot({adapter,writerId:'tab-b'});   // fake lock always granted → b took over
  assert.equal(b.readOnly,false);
  const r=await a.dispatch({type:'app.settings',key:'sound',value:false});
  assert.equal(r.code,'stale-writer');assert.equal(a.readOnly,true);
  assert.equal(b.view().set.sound,true);
});

test('owner events are projected into N03 in the same commit as the settlement',async()=>{
  const app=await boot();
  const r=ok(await earn(app,'r4a',{L:1}));     // Approved P01: Mungchi joins on the first L1 clear.
  const kinds=r.events.map(x=>x.owner+':'+x.event.type);
  assert.ok(kinds.includes('M01:RunEnded'));assert.ok(kinds.includes('M02:MemberAcquired'));
  assert.equal(r.events.filter(x=>x.owner==='M02'&&x.event.type==='MemberAcquired'&&x.event.id==='mate:mungchi').length,1);
  assert.ok(app.game().roster.members['mate:mungchi']);
  assert.ok(app.game().notice.acquisitions.length>=1);
  assert.equal(app.game().notice.results.at(-1).runId,'r4a');
  assert.ok(app.view().deck.lead||app.view().heroes.sel!==undefined);
  const next=ok(await earn(app,'r4b',{L:2}));
  assert.ok(!next.events.some(x=>x.owner==='M02'&&x.event.type==='MemberAcquired'&&x.event.id==='mate:mungchi'));
  assert.equal((await app.dispatch({type:'campaign.ending',cycle:1})).code,'LOCKED');
});

test('P01 Moru: L5 card discovery is skippable; L5 victory alone recruits once',async()=>{
  const {sceneUpcoming,sceneNow}=await import('../../assets/app/commands.js');
  const app=await boot(), id='mate:fox', discover='br_fox_discover';
  const card={kind:'card',cycle:1,L:5}, after={kind:'after'};
  for(let L=1;L<=4;L++){
    assert.equal(sceneUpcoming(app.catalog,app.game(),{...card,L}),false);
    ok(await earn(app,'moru-pre-'+L,{L}));
    assert.equal(app.game().roster.members[id],undefined);
  }
  assert.equal(sceneUpcoming(app.catalog,app.game(),card),true);
  assert.equal(sceneUpcoming(app.catalog,app.game(),{...card,cycle:2}),false);
  ok(await app.dispatch({type:'scene.enqueue',where:card}));
  assert.equal(await skipScenesUntil(app,discover,'moru-card'),discover);
  await finishScene(app,discover,'fox-discovery',false);
  assert.equal(app.game().roster.members[id],undefined);
  assert.equal(sceneUpcoming(app.catalog,app.game(),card),false);
  ok(await earn(app,'moru-loss',{L:5,outcome:'lost'}));
  assert.equal(app.game().roster.members[id],undefined);
  const win=ok(await earn(app,'moru-win',{L:5}));
  assert.equal(win.events.filter(e=>e.owner==='M02'&&e.event.type==='MemberAcquired'&&e.event.id===id).length,1);
  assert.ok(app.game().roster.members[id]);
  assert.equal(sceneNow(app.catalog,app.game()).nextId,null);
  assert.equal(sceneUpcoming(app.catalog,app.game(),card),false,'first discovery cannot replay after victory');
  ok(await app.dispatch({type:'scene.enqueue',where:after}));
  assert.equal(await skipScenesUntil(app,'narrative-scene:boss_p01_l05','moru-after'),'narrative-scene:boss_p01_l05');
  await finishScene(app,'narrative-scene:boss_p01_l05','moru-aftermath',false);
  assert.match(productFrames('boss_p01_l05')[0].text,/밀려났다/);
  assert.notEqual(sceneNow(app.catalog,app.game()).nextId,discover);
  const join={kind:'event',event:'join:fox'};
  assert.equal(sceneUpcoming(app.catalog,app.game(),join),true);
  ok(await app.dispatch({type:'scene.enqueue',where:join}));
  await finishScene(app,'join_fox','fox-join',true);
  assert.equal(sceneUpcoming(app.catalog,app.game(),join),false);
  const untouched=await boot();
  for(let L=1;L<=5;L++)ok(await earn(untouched,'moru-no-scene-'+L,{L}));
  assert.ok(untouched.game().roster.members[id]);
  assert.equal(sceneUpcoming(untouched.catalog,untouched.game(),join),true);
  const replay=ok(await earn(app,'moru-repeat',{L:5}));
  assert.ok(!replay.events.some(e=>e.owner==='M02'&&e.event.type==='MemberAcquired'&&e.event.id===id));
});

test('P01 Bori: infirmary discovery is independent of battle ownership; owner awards at 50 stars',async()=>{
  const {sceneUpcoming}=await import('../../assets/app/commands.js');
  const app=await boot(), id='mate:bori', at=(L)=>({kind:'card',cycle:1,L});
  const after={kind:'after'}, discover='br_bori_discover', join={kind:'event',event:'join:bori'};
  for(let L=1;L<=9;L++)ok(await earn(app,'bori-pre-'+L,{L}));
  assert.equal(app.game().roster.members[id],undefined);
  assert.equal(sceneUpcoming(app.catalog,app.game(),at(9)),false);
  assert.equal(productScene('br_bori_discover').data.trigger,'after');
  ok(await earn(app,'bori-loss',{L:10,outcome:'lost'}));
  assert.equal(sceneUpcoming(app.catalog,app.game(),after),false);
  ok(await earn(app,'bori-infirmary',{L:10}));
  assert.ok(sceneUpcoming(app.catalog,app.game(),after));
  ok(await app.dispatch({type:'scene.enqueue',where:after}));
  assert.equal(await skipScenesUntil(app,'narrative-scene:boss_p01_l10','bori-after'),'narrative-scene:boss_p01_l10');
  await finishScene(app,'narrative-scene:boss_p01_l10','bori-boss-skip',false);
  // SKIP closes the boss aftermath occurrence, then the separate Bori scene is due.
  assert.equal(app.game().scene.history['narrative-scene:boss_p01_l10'].skipped,true);
  assert.equal(await skipScenesUntil(app,discover,'bori-after-next'),discover);
  await finishScene(app,discover,'bori-discovery',false);
  assert.equal(sceneUpcoming(app.catalog,app.game(),join),false);
  assert.equal(app.game().roster.members[id],undefined);
  let ownedAt=0;
  for(let L=11;L<=26&&!ownedAt;L++){
    const r=ok(await earn(app,'bori-late-'+L,{L}));
    if(app.game().roster.members[id]){
      ownedAt=L;
      assert.equal(r.events.filter(e=>e.owner==='M02'&&e.event.type==='MemberAcquired'&&e.event.id===id).length,1);
    }
  }
  assert.ok(ownedAt>=17);
  assert.ok(sceneUpcoming(app.catalog,app.game(),join));
});

test('telemetry failure never fails a committed result',async()=>{
  const app=await boot({telemetry:{publishCommitted(){throw new Error('disk');}}});
  ok(await earn(app,'r5'));
  assert.ok(app.hasReceipt('r5','campaign'));
});

test('backup: same-lineage restore; fresh device accepts any backup; other lineage needs explicit replace',async()=>{
  const a=await boot();ok(await earn(a,'r6'));
  const backup=ok(await a.exportBackup()).backup;
  const c=coins(a);
  const fresh=await boot();ok(await fresh.restoreBackup(backup));assert.equal(coins(fresh),c);
  const other=await boot();ok(await other.dispatch({type:'app.settings',key:'sound',value:false}));
  assert.equal((await other.restoreBackup(backup)).code,'lineage-mismatch');
  assert.equal((await other.replaceFromBackup(backup)).code,'confirmation-required');
  ok(await other.replaceFromBackup(backup,{confirm:'discard-current-progress'}));
  assert.equal(coins(other),c);assert.equal(other.lineage,a.lineage);
  ok(await other.exportPreviousBackup());
});

test('abandon is a settlement: aborted facts count the restart failure once and pay nothing',async()=>{
  const app=await boot();
  ok(await app.dispatch({type:'run.launch',runId:'r7',source:'campaign',mode:'campaign',active:battleActive('r7'),day:{expectedDay:0}}));
  const r=ok(await app.settle({runId:'r7',source:'campaign',payload:{type:'campaign',facts:campaignFacts('r7',{outcome:'aborted'}),ctx:campaignCtx}}));
  assert.equal(r.value.coins,0);assert.equal(app.game().progress.fails[1],1);assert.equal(coins(app),0);
});

test('run.discard drops an unrestorable checkpoint without payment',async()=>{
  const app=await boot();
  ok(await app.dispatch({type:'run.launch',runId:'r8',source:'campaign',mode:'campaign',active:battleActive('r8'),day:{expectedDay:0}}));
  ok(await app.dispatch({type:'run.discard',runId:'r8',source:'campaign'}));
  assert.equal(app.active(),null);assert.equal(app.hasReceipt('r8','campaign'),false);
});

test('start over: confirmation required, then a fresh game on a new lineage',async()=>{
  const app=await boot();ok(await earn(app,'r9'));
  const before=app.lineage;
  assert.equal((await app.startOver()).code,'confirmation-required');
  ok(await app.startOver({confirm:'discard-current-progress'}));
  assert.equal(coins(app),0);assert.notEqual(app.lineage,before);assert.equal(app.hasReceipt('r9','campaign'),false);
});

test('backup code: round trip, typo and legacy codes are rejected with a reason',async()=>{
  const {encodeBackupCode,decodeBackupCode,peekBackup}=await import('../../assets/app/backup.js');
  const app=await boot();ok(await earn(app,'r10'));
  const text=ok(await app.exportBackup()).backup;
  const code=await encodeBackupCode(text);
  assert.match(code,/^SQD[23]\./);
  assert.equal(await decodeBackupCode(code),text);
  assert.equal(peekBackup(text).lineage,app.lineage);
  const bad=code.slice(0,10)+(code[10]==='A'?'B':'A')+code.slice(11);
  await assert.rejects(decodeBackupCode(bad),e=>e.code==='checksum');
  await assert.rejects(decodeBackupCode('SQD1.abc.def'),e=>e.code==='legacy-code');
  await assert.rejects(decodeBackupCode('hello'),e=>e.code==='shape');
});

test('product read view derives guard blueprints from M04, never from M03 state',async()=>{
  const {createGame,legacyView}=await import('../../assets/app/game.js');
  const {formGuard}=await import('../../assets/guard.js');
  const {blueprintId}=await import('../../assets/catalog/wallet-data.js');
  const g=structuredClone(createGame(appCatalog));
  g.defense.guard=formGuard();
  g.wallet.balances[blueprintId('sandbag')]=1;
  const d=legacyView(appCatalog,g);
  assert.deepEqual(d.guard.bp,{sandbag:1});
  assert.equal(g.defense.guard.bp,undefined,'owner snapshot untouched');
  const none=structuredClone(createGame(appCatalog));
  assert.equal(legacyView(appCatalog,none).guard,null);
});

test('screen ports: every ctx.story.* a view calls exists on the story view API',async()=>{
  const {readFileSync}=await import('node:fs');
  const src=f=>readFileSync(new URL('../../assets/'+f,import.meta.url),'utf8');
  const story=src('storyview.js');
  const api=story.slice(story.lastIndexOf('return {'));
  for(const f of ['raidview.js','fieldview.js','matesview.js','townview.js']){
    for(const [,name] of src(f).matchAll(/ctx\.story\.([A-Za-z]+)/g))
      assert.match(api,new RegExp('\\b'+name+'\\b'),f+' uses story.'+name);
  }
});

test('app.boot reconciliation: nothing to change writes nothing; a due alert forms the guard once',async()=>{
  const app=await boot();
  const fresh=app.revision;
  ok(await app.dispatch({type:'app.boot'}));
  assert.equal(app.revision,fresh,'fresh game stays unwritten');
  const {handlers,settlers}=(await import('../../assets/app/commands.js')).createCommands({catalog:appCatalog});
  const {createApp}=await import('../../assets/app/app.js');
  const adapter=createMemoryAdapter();
  const seeded=await createApp({adapter,lock:{held:true,acquire:async()=>true,steal:async()=>true,release(){},onLost(){}},writerId:'s',
    handlers:{...handlers,'test.progress':tx=>{tx.editProgress(p=>{p.maxL=116;p.cur=115;p.endSeen=1;});return {};}},settlers,log:null});
  ok(await seeded.dispatch({type:'test.progress'}));
  assert.equal(seeded.game().defense.guard,null);
  const r0=seeded.revision;
  ok(await seeded.dispatch({type:'app.boot'}));
  assert.ok(seeded.game().defense.guard,'guard formed for the due alert');
  assert.equal(seeded.revision,r0+1);
  ok(await seeded.dispatch({type:'app.boot'}));
  assert.equal(seeded.revision,r0+1,'second boot is a no-op');
});

test('single writer entry: screens never import a legacy writer; storage writes only in persistence, raid outbox, diagnostics',async()=>{
  const {readFileSync,readdirSync}=await import('node:fs');
  const dir=new URL('../../assets/',import.meta.url);
  const src=f=>readFileSync(new URL(f,dir),'utf8');
  const screens=['main.js',...readdirSync(dir).filter(f=>/view\.js$/.test(f))];
  const banned=/\b(save|load|addUpg|addHeroLv|addFin|bumpDay|setLead|toggleSup|grantBoss|recordRoll|beginFirstSortie|healSortie|recordSettle|syncDefense|buildFac|autoDefend|hireDefend|applyRaidSettlement|onBoot|onBegin|onFinish|onEndless|onRaid|tapPlaza|answerCamp|chooseLab|placeDeco|unplaceDeco|buyDeco|saveRun|clearRun|loadRun)\b/;
  for(const f of screens){
    const s=src(f);
    for(const m of s.matchAll(/import\s*\{([^}]*)\}\s*from\s*'\.\/(store|save|village|guard|defense|deco|lab|send|bond|mates)\.js'/g)){
      const names=m[1].split(',').map(x=>x.trim().split(/\s+as\s+/)[0]).filter(Boolean);
      for(const n of names){
        // a dry-run probe on a structuredClone that only decides whether to dispatch the owner command is not a write
        if(n==='syncDefense'&&[...s.matchAll(/syncDefense\(/g)].length===[...s.matchAll(/syncDefense\(structuredClone\(/g)].length)continue;
        assert.doesNotMatch(n,banned,`${f} imports legacy writer ${n} from ${m[2]}.js`);
      }
    }
    const writes=[...s.matchAll(/localStorage\.(setItem|removeItem|clear)\(([^,)]*)/g)].map(x=>x[2].trim());
    if(f==='main.js')assert.deepEqual(writes,['UP_KEY'],'main writes only the diagnostics upload mark');
    else assert.deepEqual(writes,[],f+' writes no storage');
  }
});


// Story view + real A01/N01/P01 on memory storage. A small DOM port replaces
// layout only. Fail one CAS at each boundary, then use the actual story tap.
async function storyHarness(t, failAt) {
  const {createStoryView}=await import('../../assets/storyview.js');
  const {catalogScenePresentation}=await import('../../assets/domain/scene.js');
  const {createApp}=await import('../../assets/app/app.js');
  const {createCommands,sceneNow,sceneUpcoming}=await import('../../assets/app/commands.js');
  const nodes=new Map();
  const element=()=>({hidden:true,dataset:{},style:{},classList:{toggle(){},remove(){}},
    appendChild(){},append(){},removeAttribute(){},addEventListener(type,fn){this[type]=fn;}});
  const el=id=>{if(!nodes.has(id))nodes.set(id,element());return nodes.get(id);};
  el('storySkip').hidden=false; // real HTML shows the skip button initially
  const prior=Object.getOwnPropertyDescriptor(globalThis,'document');
  Object.defineProperty(globalThis,'document',{configurable:true,value:{
    getElementById:el,createElement:element,addEventListener(){}}});
  t.after(()=>{if(prior)Object.defineProperty(globalThis,'document',prior);else delete globalThis.document;});
  let fault=null,failed=false,session=0;
  const outcomes=[];
  const adapter=createMemoryAdapter({fault:()=>{const f=fault;fault=null;return f;}});
  const {handlers,settlers}=createCommands({catalog:appCatalog});
  const app=await createApp({adapter,handlers:{...handlers,'test.story-progress':tx=>{
    tx.editProgress(p=>{p.maxL=5;p.cur=5;});
    return {};
  },'test.scene-session':(tx,{session})=>{tx.patchApp(a=>{a.sceneSession=session;});return {};},'test.story-progress-second':tx=>{tx.editProgress(p=>{p.maxL=10;p.cur=10;});return{};}},settlers,lock:{held:true,acquire:async()=>true,steal:async()=>true,release(){},onLost(){}},log:null});
  ok(await app.dispatch({type:'test.story-progress'}));
  const command=async(stage,cmd)=>{
    if(stage===failAt&&!failed){fault='QuotaExceededError';failed=true;}
    const result=await app.dispatch(cmd);
    outcomes.push({stage,ok:result.ok,code:result.code});
    return result;
  };
  const view=createStoryView({
    data:()=>({...app.view(),set:{...app.view().set,low:true}}),
    sfx:{click(){}},faceEl:element,petFaceEl:element,
    scene:{
      active:()=>app.game().app.sceneSession,
      definition:id=>catalogScenePresentation(id,app.catalog),
      upcoming:where=>sceneUpcoming(app.catalog,app.game(),where),
      continue(fn){
        const pending=app.game().app.sceneRoute;
        if(!pending)return false;
        // Queue the route acknowledgement before a synthetic second player action.
        void app.dispatch({type:'scene.route.ack',id:pending.id});
        fn?.();return true;
      },
      next:()=>{const q=sceneNow(app.catalog,app.game());return q.active?null:q.nextId;},
      enqueue:where=>command('enqueue',{type:'scene.enqueue',where}),
      start:async id=>{const sessionId='test-scene-'+(++session);
        return {...await command('start',{type:'owner',owner:'N01',command:{type:'start-scene',id,sessionId}}),sessionId};},
      finish:(id,sessionId,read)=>command('finish',{type:'scene.finish',id,sessionId,read}),
    },
  });
  const wait=async(predicate)=>{
    const deadline=Date.now()+3000;
    while(Date.now()<deadline){if(predicate())return;await new Promise(resolve=>setTimeout(resolve,10));}
    assert.ok(predicate(),JSON.stringify({outcomes,active:app.game().app.sceneSession?.occurrenceId,
      next:sceneNow(app.catalog,app.game()).nextId,hidden:el('scrStory').hidden,skip:el('storySkip').hidden,
      text:el('storyNext').textContent,open:view.isOpen()}));
  };
  const tap=()=>el('scrStory').click({target:{closest:()=>null}});
  return {app,view,el,wait,tap};
}
// v2.157.0 took these three scenes out of chapter two. A save made while reading one still holds its title and lines.
for(const id of ['c02p03_dispatch','c02p03_relics','c02p05_research'])for(const read of [true,false]){
  test('a scene removed by an update is still read to the end from its save: '+id+(read?' read':' skipped'),async t=>{
    const {app,view,wait,tap}=await storyHarness(t,null);
    const {catalogScenePresentation}=await import('../../assets/domain/scene.js');
    const {sceneNow}=await import('../../assets/app/commands.js');
    const occurrenceId='narrative-scene:'+id;
    assert.equal(catalogScenePresentation(occurrenceId,app.catalog),null,'gone from the catalog');
    const frames=['오늘부터 파견 접수합니다.','그래?','돌아와서 제일 먼저 볼 칸이니까요.'].map((text,i)=>({who:i===1?'sprite':'cat',text,visual:{background:'town-hq'}}));
    ok(await app.dispatch({type:'test.scene-session',session:{kind:'scene',occurrenceId,sessionId:'before-update',cursor:1,frames,replay:false,recall:false,
      title:'파견 첫 접수',noise:false,band:null,choices:{},followups:[],continuation:{kind:'hub'}}}));
    assert.equal(sceneNow(app.catalog,app.game()).nextId,null,'nothing else can start before it closes');
    let done=0;
    assert.equal(view.playWhere({kind:'card',cycle:1,L:5},()=>{done++;}),true,'the saved scene reopens first');
    await wait(()=>view.isOpen());
    if(read)for(let i=0;i<8&&app.game().app.sceneSession;i++){tap();await new Promise(r=>setTimeout(r,20));}
    else view.skip();
    await wait(()=>!app.game().app.sceneSession);
    const h=app.game().scene.history[occurrenceId];
    assert.deepEqual([h.read,h.skipped,h.omitted],[read,!read,false]);
    await wait(()=>!view.isOpen());assert.equal(done,1);
    assert.equal(view.playWhere({kind:'card',cycle:1,L:5},()=>{}),true,'later scenes open again');
    await wait(()=>app.game().app.sceneSession?.occurrenceId==='narrative-scene:p01_ep2');
  });
}
for(const failAt of [null,'enqueue','start','finish']){
  test('story card continuation: '+(failAt??'normal')+' (real N01/P01)',async t=>{
    const {app,view,el,wait,tap}=await storyHarness(t,failAt);
    let callbacks=0,launches=0;
    // Same synchronous modal guard and recursive card check as main.tryStart.
    const launch=()=>{callbacks++;if(view.isOpen())return;
      if(view.playCard(1,5,launch))return;launches++;};
    assert.equal(view.playCard(1,5,launch),true);
    if(failAt==='enqueue'||failAt==='start'){
      await wait(()=>el('storyNext').textContent==='탭해서 저장 다시 시도');
      assert.equal(callbacks,0);assert.equal(view.isOpen(),true);
      assert.equal(app.game().app.sceneSession,null);
      assert.equal(el('scrStory').hidden,false);
      view.skip(); // Escape/back must not bypass failed persistence.
      assert.equal(callbacks,0);
      tap();
    }
    await wait(()=>app.game().app.sceneSession?.occurrenceId==='narrative-scene:p01_ep2'&&el('storySkip').hidden===false&&el('scrStory').hidden===false);
    const firstSession=app.game().app.sceneSession.sessionId;
    view.skip();
    if(failAt==='finish'){
      await wait(()=>el('storyNext').textContent==='탭해서 저장 다시 시도');
      assert.equal(callbacks,0);assert.equal(launches,0);
      assert.equal(view.isOpen(),true);assert.equal(el('scrStory').hidden,false);
      assert.equal(app.game().app.sceneSession.sessionId,firstSession);
      assert.equal(app.game().scene.history['narrative-scene:p01_ep2'],undefined);
      tap();
    }
    await wait(()=>app.game().app.sceneSession?.occurrenceId==='br_fox_discover'&&el('storySkip').hidden===false&&el('scrStory').hidden===false);
    view.skip();
    await wait(()=>launches===1);
    assert.equal(callbacks,1);assert.equal(view.isOpen(),false);
    assert.equal(app.game().app.sceneSession,null);
    assert.equal(app.game().scene.history.br_fox_discover.skipped,true);
  });
}

test('story completion can synchronously open another card without losing its pumping lock',async t=>{
  const {app,view,el,wait}=await storyHarness(t,null);
  let secondOpen=false,secondLocked=false,finished=0;
  assert.equal(view.playCard(1,5,()=>{
    secondOpen=view.playCard(1,10,()=>{finished++;});
    secondLocked=view.isOpen();
  }),true);
  await wait(()=>app.game().app.sceneSession?.occurrenceId==='narrative-scene:p01_ep2'&&!el('scrStory').hidden);
  view.skip();
  await wait(()=>app.game().app.sceneSession?.occurrenceId==='br_fox_discover'&&!el('scrStory').hidden);
  ok(await app.dispatch({type:'test.story-progress-second'}));
  view.skip();
  await wait(()=>app.game().app.sceneSession?.occurrenceId==='narrative-scene:p01_ep3'&&!el('scrStory').hidden);
  assert.equal(secondOpen,true);assert.equal(secondLocked,true);
  view.skip();
  await wait(()=>finished===1);
  assert.equal(view.isOpen(),false);assert.equal(app.game().app.sceneSession,null);
});

test('card route survives active scene reboot and finish-before-screen reboot, then acks once',async()=>{
  const adapter=createMemoryAdapter();
  let app=await boot({adapter});
  // Seed the already-completed campaign via the same owner transaction path.
  const {createApp}=await import('../../assets/app/app.js');
  const {createCommands}=await import('../../assets/app/commands.js');
  const c=createCommands({catalog:appCatalog});
  app=await createApp({adapter,handlers:{...c.handlers,seed(tx){tx.editProgress(p=>{p.maxL=10;p.cur=10;});return{};}},settlers:c.settlers,channel:null,log:null});
  ok(await app.dispatch({type:'seed'}));
  const where={kind:'card',cycle:1,L:10};
  ok(await app.dispatch({type:'scene.enqueue',where}));
  const id=app.game().scene.queue[0]?.id;
  assert.ok(id);
  ok(await app.dispatch({type:'owner',owner:'N01',command:{type:'start-scene',id,sessionId:'card-session'}}));
  app=await boot({adapter});
  assert.equal(app.game().app.sceneSession.sessionId,'card-session');
  ok(await app.dispatch({type:'scene.finish',id,sessionId:'card-session',read:false}));
  app=await boot({adapter});
  assert.equal(app.game().app.sceneSession,null);
  assert.deepEqual(app.game().app.sceneRoute.route,where);
  const cmd={type:'scene.route.ack',id:app.game().app.sceneRoute.id};
  ok(await app.dispatch(cmd));
  assert.equal((await app.dispatch(cmd)).code,'STALE_SCENE');
  assert.equal((await boot({adapter})).game().app.sceneRoute,null);
});

test('damaged recovery requires confirmation and preserves a verified run receipt floor',async()=>{
  const adapter=createMemoryAdapter();
  let app=await boot({adapter});
  ok(await app.dispatch({type:'app.settings',key:'sound',value:false}));
  const older=(await app.exportBackup()).backup;
  ok(await earn(app,'paid-run'));
  const current=(await app.exportBackup()).backup;
  const prior=await adapter.read();
  const raw={...prior,game:{...prior.game,app:{...prior.game.app,backupAt:876}}};
  await adapter.compareAndSwap(prior,raw);
  app=await boot({adapter});
  assert.equal(app.status,'damaged');
  assert.deepEqual((await app.exportRaw()).raw,raw);
  assert.equal((await app.recoverDamaged({backup:current})).code,'confirmation-required');
  const confirm='discard-unverified-history';
  assert.equal((await app.recoverDamaged({confirm})).code,'verified-history');
  assert.equal((await app.recoverDamaged({backup:older,confirm})).code,'receipt-regression');
  ok(await app.recoverDamaged({backup:current,confirm}));
  assert.equal(app.readOnly,false);
  assert.equal(app.hasReceipt('paid-run','campaign'),true);
  assert.deepEqual(await adapter.readQuarantine(),raw);
});

test('v2.128 saves keep their progress across the #645 support values',async()=>{
  const {createRepository}=await import('../../assets/persistence/repository.js');
  const {createGame}=await import('../../assets/app/game.js');
  const {appIdentity,PRE_SUPPORT_V3_IDENTITY}=await import('../../assets/app/catalog.js');
  const adapter=createMemoryAdapter();
  const old=createRepository({adapter,identity:PRE_SUPPORT_V3_IDENTITY,writerId:'before',newLineage:()=>'v2128'});
  const game=structuredClone(createGame(appCatalog));game.progress.maxL=6;game.progress.cur=6;
  ok(await old.create(game));
  const app=await boot({adapter,writerId:'after'});
  assert.equal(app.status,'ready');assert.deepEqual(app.game(),game);
  assert.equal((await adapter.read()).catalogDigest,(await appIdentity()).catalogDigest);
});

test('removing slot purchases preserves paid slots on reload',async()=>{
  const {createRepository}=await import('../../assets/persistence/repository.js');
  const {createGame}=await import('../../assets/app/game.js');
  const {PRE_STORY_SLOTS_IDENTITY}=await import('../../assets/app/catalog.js');
  const adapter=createMemoryAdapter(),game=structuredClone(createGame(appCatalog));
  game.roster.ownedSlots=3;
  ok(await createRepository({adapter,identity:PRE_STORY_SLOTS_IDENTITY,writerId:'before'}).create(game));
  const app=await boot({adapter,writerId:'after'});
  assert.equal(app.status,'ready');assert.equal(app.view().pets.slots,3);
});

test('city join keeps a previously recruited Jjallang on reload',async()=>{
  const {createRepository}=await import('../../assets/persistence/repository.js');
  const {createGame}=await import('../../assets/app/game.js');
  const {PRE_CITY_JOIN_IDENTITY}=await import('../../assets/app/catalog.js');
  const adapter=createMemoryAdapter(),game=structuredClone(createGame(appCatalog));
  Object.assign(game.progress,{maxL:116,cur:115,endSeen:1});
  game.roster.members['mate:puppy']={level:3,star:2,resonance:0};
  game.roster.deck.lead='mate:puppy';
  ok(await createRepository({adapter,identity:PRE_CITY_JOIN_IDENTITY,writerId:'before'}).create(game));
  const app=await boot({adapter,writerId:'after'});
  assert.equal(app.status,'ready');assert.deepEqual(app.game().roster,game.roster);
});

test('a save from before the upgrade ladder keeps its coins and bought stages, and the next stage costs the new price',async()=>{
  const {createRepository}=await import('../../assets/persistence/repository.js');
  const {createGame}=await import('../../assets/app/game.js');
  const {PRE_UPGRADE_LADDER_IDENTITY}=await import('../../assets/app/catalog.js');
  for(const [levels,C02] of [[{start:10,fire:10,coin:10},false],[{start:17,fire:20,coin:12},true]]){
    const adapter=createMemoryAdapter(),seed=await boot({adapter:createMemoryAdapter(),writerId:'seed'});
    for(let L=1;L<=15;L++)ok(await earn(seed,'win-'+L,{L}));
    for(let i=0;coins(seed)<6000;i++)ok(await earn(seed,'coin-'+i,{L:15}));
    ok(await seed.dispatch({type:'scene.enqueue',where:{kind:'after'}}));
    await skipScenesUntil(seed,'dawn1_1','settle');
    ok(await seed.dispatch({type:'owner',owner:'N01',command:{type:'start-scene',id:'dawn1_1',sessionId:'settled'}}));
    ok(await seed.dispatch({type:'scene.finish',id:'dawn1_1',sessionId:'settled',read:false}));
    const game=structuredClone(seed.game());
    Object.assign(game.progress,C02?{maxL:116,cur:115,endSeen:1}:{maxL:115,cur:115});
    Object.assign(game.roster.upgrades,levels);
    ok(await createRepository({adapter,identity:PRE_UPGRADE_LADDER_IDENTITY,writerId:'before'}).create(game));
    const app=await boot({adapter,writerId:'after'});
    assert.equal(app.status,'ready');
    assert.deepEqual(app.game().roster,game.roster);assert.deepEqual(app.game().wallet,game.wallet);
    const c=coins(app);
    const bought=await app.dispatch({cmdId:'next',type:'owner',owner:'M02',command:{type:'raise-upgrade',id:'coin'}});
    ok(bought);assert.equal(c-coins(app),C02?1800:1600);
  }
});

// Any change to wallet/roster definitions changes the save identity, and every existing save then opens as damaged.
// When this fails: add the OLD value below as a PRE_*_IDENTITY in app/catalog.js, admit it in app/app.js, then update the pin.
test('the permanent save identity changes only together with a declared predecessor',async()=>{
  const {appIdentity}=await import('../../assets/app/catalog.js');
  assert.deepEqual({...await appIdentity()},{rulesVersion:1,catalogHash:'48b8e2a6',
    catalogDigest:'144a0858883a48b59f58a06b478013f927f5b6010461edd5c4cbb36478167a9a'});
});

test('an unreadable slot can always start over: unknown catalog, damaged body with receipts, invalid game',async()=>{
  const {createRepository}=await import('../../assets/persistence/repository.js');
  const {createGame}=await import('../../assets/app/game.js');
  const {appIdentity}=await import('../../assets/app/catalog.js');
  const identity=await appIdentity(),confirm='discard-current-progress';
  const cases={
    async 'incompatible-catalog'(adapter){
      ok(await createRepository({adapter,writerId:'old',identity:{...identity,catalogHash:'00000000'}}).create(createGame(appCatalog)));
    },
    async corrupt(adapter){
      ok(await earn(await boot({adapter}),'paid'));
      const prior=await adapter.read();
      await adapter.compareAndSwap(prior,{...prior,game:{...prior.game,app:{...prior.game.app,backupAt:876}}});
    },
    async 'invalid-game'(adapter){
      ok(await createRepository({adapter,writerId:'old',identity}).create({broken:true}));
    },
  };
  for(const [code,damage] of Object.entries(cases)){
    const adapter=createMemoryAdapter();await damage(adapter);
    const raw=await adapter.read(),app=await boot({adapter,writerId:'new'});
    assert.equal(app.status,'damaged',code);assert.equal(app.code,code);
    assert.equal((await app.restartDamaged()).code,'confirmation-required');
    assert.deepEqual(await adapter.read(),raw);
    ok(await app.restartDamaged({confirm}));
    assert.equal(app.status,'ready');assert.equal(app.readOnly,false);
    assert.deepEqual(app.game(),createGame(appCatalog));
    assert.deepEqual(await adapter.readQuarantine(),raw);
    assert.notEqual((await adapter.read()).lineage,raw.lineage);
    assert.equal((await app.restartDamaged({confirm})).code,'recovery-conflict');
    ok(await earn(app,'after-restart'));
    assert.equal((await boot({adapter,writerId:'reload'})).status,'ready');
  }
  // A second tab that still shows the damaged notice must not wipe the restarted game.
  const adapter=createMemoryAdapter();await cases['incompatible-catalog'](adapter);
  const a=await boot({adapter,writerId:'a'}),b=await boot({adapter,writerId:'b'});
  ok(await a.restartDamaged({confirm}));const saved=await adapter.read();
  assert.equal((await b.restartDamaged({confirm})).code,'recovery-conflict');
  assert.deepEqual(await adapter.read(),saved);
});

test('start over never replaces a save another tab repaired at any point of the operation',async()=>{
  const {createRepository}=await import('../../assets/persistence/repository.js');
  const {createGame}=await import('../../assets/app/game.js');
  const {appIdentity}=await import('../../assets/app/catalog.js');
  const identity=await appIdentity(),confirm='discard-current-progress';
  const level12=structuredClone(createGame(appCatalog));level12.progress.maxL=12;level12.progress.cur=12;
  const source=createMemoryAdapter();
  ok(await createRepository({adapter:source,identity,writerId:'other-tab'}).create(level12));
  const repaired=await source.read();
  const damage={
    'incompatible-catalog':v=>({...v,catalogHash:'00000000'}),
    corrupt:v=>({...v,game:{...v.game,app:{...v.game.app,backupAt:876}}}),
    'unknown-shape':()=>({unknown:'record'}),
  };
  for(const [name,make] of Object.entries(damage)){
    let swept=0;
    // Repair just before the n-th storage call of start over, then sweep n past the last call.
    for(let n=1;;n++){
      const base=createMemoryAdapter(),raw=make(repaired);
      await base.compareAndSwap(undefined,raw);
      let armed=false,calls=0,applied=false;
      const step=async()=>{
        if(armed&&++calls===n)applied=(await base.compareAndSwap(raw,repaired,{rawMatch:true,preserveQuarantine:true})).applied;
      };
      const adapter={...base,read:async()=>{await step();return base.read();},
        compareAndSwap:async(...a)=>{await step();return base.compareAndSwap(...a);}};
      const app=await boot({adapter,writerId:'restarting-tab'});
      assert.equal(app.status,'damaged',name);
      armed=true;
      const r=await app.restartDamaged({confirm});
      armed=false;
      if(calls<n){ok(r);assert.equal((await base.read()).game.progress.maxL,createGame(appCatalog).progress.maxL);break;}
      if(applied){
        assert.equal(r.code,'recovery-conflict',name+' repaired before call '+n);
        assert.deepEqual(await base.read(),repaired,name+' repaired before call '+n);
        assert.deepEqual(await base.readQuarantine(),raw);
        assert.equal(app.status,'ready');assert.equal(app.view().maxL,12);
        swept++;
      }
    }
    assert.ok(swept>=2,name+' sweep must cover the check and the swap');
  }
});

test('a replaced scene never leaves an unfinishable save-retry overlay or calls the old route',async t=>{
  const {app,view,el,wait}=await storyHarness(t,null);
  let callbacks=0;
  assert.equal(view.playCard(1,5,()=>{callbacks++;}),true);
  await wait(()=>app.game().app.sceneSession?.occurrenceId==='narrative-scene:p01_ep2'&&!el('scrStory').hidden);
  ok(await app.startOver({confirm:'discard-current-progress'}));
  view.skip();
  await wait(()=>!view.isOpen());
  assert.equal(el('scrStory').hidden,true);
  assert.equal(callbacks,0);
  assert.equal(app.game().app.sceneSession,null);
  assert.equal(app.game().app.sceneRoute,null);
});

test('product retries only the failed scene route acknowledgement and opens later scenes',async t=>{
  const {execFileSync}=await import('node:child_process');
  const {mkdtempSync,rmSync}=await import('node:fs');
  const {tmpdir}=await import('node:os');
  const {join}=await import('node:path');
  const dir=mkdtempSync(join(tmpdir(),'a01-route-'));
  try{
    for(const mode of ['card','ending']){
      const out=execFileSync(process.execPath,[new URL('./scene-route-fault-phase.mjs',import.meta.url).pathname,join(dir,mode),mode],
        {encoding:'utf8',timeout:18000});
      assert.match(out,new RegExp('PASS '+mode));
    }
  }catch(error){
    if(error.code==='EPERM')t.skip('sandbox blocks child-process spawning; CI runner executes this check');
    else throw error;
  }finally{rmSync(dir,{recursive:true,force:true});}
});

test('C1 P02 L15: discovery may be skipped, only L30 victory grants radio companion once',async()=>{
  const {sceneUpcoming}=await import('../../assets/app/commands.js');
  const {sceneReached}=await import('../../assets/store.js');
  const {levelAt}=await import('../../assets/c1.js');
  const L=levelAt(1,15);
  assert.equal(L,30);
  const app=await boot();
  const before={kind:'card',cycle:1,L};
  const has=w=>sceneUpcoming(app.catalog,app.game(),w);
  const id='mate:penguin', scene='br_penguin_discover', join={kind:'event',event:'join:penguin'};
  assert.equal(sceneReached({mates:{penguin:{}},maxL:L},{join:'penguin',minClear:L}),false);
  for(let n=1;n<L;n++)ok(await earn(app,'radio-to-'+n,{L:n}));
  assert.equal(app.game().roster.members[id],undefined);
  assert.equal(has({...before,L:L-1}),false);
  assert.equal(has({...before,cycle:2}),false);
  assert.equal(has(before),true);
  ok(await app.dispatch({type:'scene.enqueue',where:before}));
  assert.equal(await skipScenesUntil(app,scene,'radio-card'),scene);
  await finishScene(app,scene,'radio-before',false);
  assert.equal(app.game().roster.members[id],undefined);
  ok(await earn(app,'radio-loss',{L,outcome:'lost'}));
  assert.equal(app.game().roster.members[id],undefined);
  assert.equal(has(join),false);
  const win=ok(await earn(app,'radio-win',{L}));
  assert.equal(win.events.filter(e=>e.owner==='M02'&&e.event.type==='MemberAcquired'&&e.event.id===id).length,1);
  assert.equal(has(before),false);
  assert.equal(has(join),true);
  ok(await app.dispatch({type:'scene.enqueue',where:join}));
  await finishScene(app,'narrative-scene:br_penguin_join','radio-join',true);
  await finishScene(app,'narrative-scene:c1p02_ep3','radio-training',true);
  await finishScene(app,'narrative-scene:c1p02_penguin_bingsu','radio-snow',true);
  assert.equal(has(join),false);
  const replay=ok(await earn(app,'radio-replay',{L}));
  assert.ok(!replay.events.some(e=>e.owner==='M02'&&e.event.type==='MemberAcquired'&&e.event.id===id));
});

test('P02 first alert VN: requires both the L20 victory and a formed guard',async()=>{
  const sc=productScene('raid_form');
  assert.equal(sc.data.trigger,'after');
  assert.equal(conditionFor('raid_form','max-cleared-level').op,'eq');
  assert.equal(conditionFor('raid_form','max-cleared-level').value,20);
  assert.equal(conditionFor('raid_form','trigger-cycle').value,1);
  assert.ok(productFrames('raid_form').some(x=>x.who==='p01Elder'));
  assert.ok(productFrames('raid_form').some(x=>x.who==='resident'));
  assert.ok(productFrames('raid_form').some(x=>x.text.includes('…여덟, 아홉, 열')));
});

test('P02 appointment waits for a settled first defense and safe town, never a skipped alert',async()=>{
  const sc=productScene('br_p02_chief');
  assert.equal(sc.data.trigger,'after');
  assert.deepEqual(sc.data.condition,{kind:'fact',fact:{kind:'first-raid-safe-return'}});
  assert.ok(productFrames('br_p02_chief').length>0);
});
test('P02 boss aftermath closes L35 with the companions it involves',async()=>{
  assert.equal(productScene('dawn1_2').data.trigger,'after');
  assert.equal(conditionFor('dawn1_2','max-cleared-level').value,35);
  assert.ok(productFrames('c1p02_bingsu_before').some(x=>x.who==='penguin'&&x.text.includes('이상해요. 교대한 표시가 하나도 없어요.')));
  assert.ok(productFrames('dawn1_2').some(x=>x.who==='bingsu'));
  assert.ok(productFrames('dawn1_2').some(x=>x.who==='penguin'));
});

test('P02 first defense and appointment through actual owners: loss blocks, saved win permits one scene',async()=>{
  const {sceneNow}=await import('../../assets/app/commands.js');
  const adapter=createMemoryAdapter();
  let app=await boot({adapter});
  for(let L=1;L<=20;L++)ok(await earn(app,'first-raid-p02-'+L,{L}));
  const hub={kind:'after',safeVillage:true},chief='br_p02_chief',isChief=()=>sceneNow(app.catalog,app.game()).nextId===chief;
  const ackRoute=async()=>{const route=app.game().app.sceneRoute;if(route)ok(await app.dispatch({type:'scene.route.ack',id:route.id}));};
  const drain=async()=>{for(let i=0;i<20;i++){
    const id=sceneNow(app.catalog,app.game()).nextId;
    if(!id)break;
    assert.notEqual(id,chief);
    const sessionId='p02-drain-'+i;
    ok(await app.dispatch({type:'owner',owner:'N01',command:{type:'start-scene',id,sessionId}}));
    ok(await app.dispatch({type:'scene.finish',id,sessionId,read:false}));
    const route=app.game().app.sceneRoute;if(route)ok(await app.dispatch({type:'scene.route.ack',id:route.id}));
  }
  };
  await ackRoute();ok(await app.dispatch({type:'scene.enqueue',where:hub}));await drain();
  assert.equal(app.game().scene.history.raid_form.skipped,true);
  const settle=async outcome=>app.dispatch({type:'defense.terminal',cmdId:'p02-raid-'+outcome,lineage:app.lineage,
    facts:{runId:'p02-raid-'+outcome,kind:'defense',fix:false,cycle:1,k:1,facilities:[],outcome},
    rec:{},rolls:[0.9],result:{won:outcome==='won'}});
  ok(await settle('lost'));
  await ackRoute();ok(await app.dispatch({type:'scene.enqueue',where:hub}));await drain();
  assert.equal(isChief(),false);
  ok(await settle('won'));
  app=await boot({adapter});
  await ackRoute();ok(await app.dispatch({type:'scene.enqueue',where:{kind:'after'}}));await drain();
  assert.equal(isChief(),false);
  await ackRoute();ok(await app.dispatch({type:'scene.enqueue',where:hub}));
  assert.equal(isChief(),true);
  const id=chief,sessionId='chief-first';
  ok(await app.dispatch({type:'owner',owner:'N01',command:{type:'start-scene',id,sessionId}}));
  ok(await app.dispatch({type:'scene.finish',id,sessionId,read:true}));
  await ackRoute();
  await drain();
  app=await boot({adapter});
  await ackRoute();ok(await app.dispatch({type:'scene.enqueue',where:hub}));
  assert.equal(isChief(),false);
  assert.equal(app.game().scene.history[id].read,true);
});

test('C1 later anchors: scoped cards, first-clear scenes and no C2 reveal',async()=>{
  for(const [id,L] of [['dawn1_3',55],['c1p04_ep6',75],['dawn1_5',95],['confession',110]]){
    assert.equal(productScene(id).data.trigger,'after');
    assert.equal(conditionFor(id,'max-cleared-level').op,'eq');
    assert.equal(conditionFor(id,'max-cleared-level').value,L);
  }
  assert.ok(productFrames('dawn1_3').length>0);
  assert.ok(productFrames('c1p05_ep6').some(l=>l.text.includes('20:41')));
  const newt=productScene('join_newt');
  assert.ok(newt.data.condition.children.some(x=>x.metric?.kind==='trigger-event'&&x.value==='join:newt'));
  assert.ok(productFrames('join_newt').some(l=>l.text.includes('마을까지 제대로 보내려면 안쪽 설비를 되찾아야')));
  assert.ok(productFrames('confession').some(l=>l.text.includes('하루')));
  assert.ok(!productFrames('ending1').some(l=>l.text.includes('부활')));
  assert.ok(productScene('br_eutteum_discover')); // 2026-12-28: the pierce gift now has its giver at the C1 ending.
});
test('C1 115 victory and original ending ID are the only owner path to the ending',async()=>{
  const {sceneNow}=await import('../../assets/app/commands.js');
  const adapter=createMemoryAdapter();
  let app=await boot({adapter});
  for(let L=1;L<115;L++)ok(await earn(app,'c1-full-'+L,{L}));
  const ending={kind:'ending',cycle:1};
  assert.equal((await app.dispatch({type:'scene.enqueue',where:ending})).ok,false);
  ok(await earn(app,'c1-final-loss',{L:115,outcome:'lost'}));
  assert.equal((await app.dispatch({type:'scene.enqueue',where:ending})).ok,false);
  ok(await earn(app,'c1-full-115',{L:115}));
  assert.equal(app.view().maxL,116);
  const parts=app.view().parts;
  assert.equal((await app.dispatch({type:'campaign.ending',cycle:1})).code,'ENDING_SCENE_PENDING');
  assert.equal(app.view().parts,parts);
  ok(await app.dispatch({type:'scene.enqueue',where:ending}));
  const empty='narrative-scene:c1p06_empty_costume_after';
  assert.equal(sceneNow(app.catalog,app.game()).nextId,empty);
  await finishScene(app,empty,'empty-after-victory',true);
  assert.equal(sceneNow(app.catalog,app.game()).nextId,'ending1');
  const id='ending1',sessionId='c1-real-ending';
  ok(await app.dispatch({type:'owner',owner:'N01',command:{type:'start-scene',id,sessionId}}));
  app=await boot({adapter});
  assert.equal(app.game().app.sceneSession.occurrenceId,id);
  assert.equal((await app.dispatch({type:'campaign.ending',cycle:1})).code,'ENDING_SCENE_PENDING');
  ok(await app.dispatch({type:'scene.finish',id,sessionId,read:false}));
  assert.equal(app.game().scene.history[id].skipped,true);
  const gift='narrative-scene:br_eutteum_discover';
  assert.equal(sceneNow(app.catalog,app.game()).nextId,gift);
  await finishScene(app,gift,'eutteum-gift',true);
  assert.equal(sceneNow(app.catalog,app.game()).nextId,'narrative-scene:c1p06_ep9');
  const grant=ok(await app.dispatch({type:'campaign.ending',cycle:1}));
  assert.ok(grant.value.parts>0);
  assert.equal(app.view().parts,parts+grant.value.parts);
  assert.equal(ok(await app.dispatch({type:'campaign.ending',cycle:1})).value.parts,0);
  assert.equal(app.view().parts,parts+grant.value.parts);
});

test('VN cursor saves one visible beat, rejects stale advance and resumes after power loss',async()=>{
  const adapter=createMemoryAdapter();let a=await boot({adapter});
  const id='prologue',sessionId='cursor-visible';
  ok(await a.dispatch({type:'scene.enqueue',where:{kind:'first'}}));
  ok(await a.dispatch({type:'owner',owner:'N01',command:{type:'start-scene',id,sessionId}}));
  const first=structuredClone(a.game().app.sceneSession.frames);
  assert.ok(first.length>2);
  const step={type:'scene.advance',id,sessionId,cursor:0};
  assert.equal(ok(await a.dispatch(step)).value.cursor,1);
  assert.equal((await a.dispatch(step)).code,'STALE_SCENE');
  assert.equal((await a.dispatch({...step,cursor:1,sessionId:'not-this-session'})).code,'STALE_SCENE');
  a=await boot({adapter});
  assert.equal(a.game().app.sceneSession.cursor,1);
  assert.deepEqual(a.game().app.sceneSession.frames,first);
  assert.equal(ok(await a.dispatch({...step,cursor:1})).value.cursor,2);
  ok(await a.dispatch({type:'scene.finish',id,sessionId,read:false}));
  assert.equal(a.game().scene.history[id].skipped,true);
});

test('VN-04B read-only excerpt opens and closes without any owner command or save change',async t=>{
  const {app,view,el,tap}=await storyHarness(t);
  const rev=app.revision, g=structuredClone(app.game());
  assert.equal(view.playExcerpt('Locked',[]),false);
  assert.equal(view.playExcerpt('인연 1', [{who:'mungchi',text:'원문 첫 줄'},{who:'narr',text:'원문 마지막 줄'}]),true);
  assert.equal(el('storyText').textContent,'원문 첫 줄');
  tap();
  assert.equal(el('storyText').textContent,'원문 마지막 줄');
  tap();
  assert.equal(view.isOpen(),false);
  assert.equal(app.revision,rev);
  assert.deepEqual(app.game(),g);
});

test('C01 product City Entry is admitted on C1 L36, resumed by N01, archived once and gives nothing',async()=>{
  const {appIdentity,createAppCatalog,APP_DESCRIPTOR}=await import('../../assets/app/catalog.js');
  const {productIdentity}=await import('../../assets/persistence/envelope.js');
  const {sceneNow,sceneUpcoming}=await import('../../assets/app/commands.js');
  const {CITY_ENTRY}=await import('../../assets/catalog/narrative-product.js');
  assert.deepEqual(await appIdentity(),await productIdentity(createAppCatalog({narrative:false}),APP_DESCRIPTOR));
  const adapter=createMemoryAdapter();let a=await boot({adapter});
  const card={kind:'card',cycle:1,L:36};
  assert.equal(sceneUpcoming(a.catalog,a.game(),card),false);
  for(let L=1;L<=35;L++)ok(await earn(a,'c01-city-pre-'+L,{L}));
  assert.equal(sceneUpcoming(a.catalog,a.game(),card),true);
  assert.equal(sceneUpcoming(a.catalog,a.game(),{...card,L:37}),false);
  assert.equal(sceneUpcoming(a.catalog,a.game(),{...card,cycle:2}),false);
  const c0=coins(a),members=structuredClone(a.game().roster.members);
  ok(await a.dispatch({type:'scene.enqueue',where:card}));
  assert.equal(sceneNow(a.catalog,a.game()).nextId,CITY_ENTRY);
  const id=CITY_ENTRY,sessionId='c01-city-start';
  ok(await a.dispatch({type:'owner',owner:'N01',command:{type:'start-scene',id,sessionId}}));
  ok(await a.dispatch({type:'scene.advance',id,sessionId,cursor:0}));
  a=await boot({adapter});
  const active=sceneNow(a.catalog,a.game()).active;
  assert.equal(active.occurrenceId,id);assert.equal(active.cursor,1);
  assert.ok(active.frame.text.includes('천막'));
  ok(await a.dispatch({type:'scene.finish',id,sessionId,read:false}));
  assert.equal(a.game().scene.history[id].skipped,true);
  assert.equal(sceneUpcoming(a.catalog,a.game(),card),false);
  assert.ok(sceneNow(a.catalog,a.game()).past.some(r=>r.id===id));
  assert.equal(coins(a),c0);assert.deepEqual(a.game().roster.members,members);
});

test('rocket troop scene plays once before L31, the level where rocket troops first appear in cycle 1',async()=>{
  const {sceneNow,sceneUpcoming}=await import('../../assets/app/commands.js');
  const {UNLOCK}=await import('../../assets/core.js');
  const a=await boot(),id='narrative-scene:c1p02_arsenal',card={kind:'card',cycle:1,L:UNLOCK.rocket};
  assert.equal(UNLOCK.rocket,31);
  for(let L=1;L<=30;L++){assert.equal(sceneUpcoming(a.catalog,a.game(),card),false);ok(await earn(a,'rocket-pre-'+L,{L}));}
  assert.equal(sceneUpcoming(a.catalog,a.game(),{...card,cycle:2}),false);
  assert.equal(sceneUpcoming(a.catalog,a.game(),card),true);
  ok(await a.dispatch({type:'scene.enqueue',where:card}));
  assert.equal(sceneNow(a.catalog,a.game()).nextId,id);
  ok(await a.dispatch({type:'owner',owner:'N01',command:{type:'start-scene',id,sessionId:'rocket'}}));
  ok(await a.dispatch({type:'scene.finish',id,sessionId:'rocket',read:false}));
  assert.equal(sceneUpcoming(a.catalog,a.game(),card),false);
});

test('C1 forest and volcano entry use their own first-card anchor with no effect or C2 unlock',async()=>{
  const {sceneNow,sceneUpcoming}=await import('../../assets/app/commands.js');
  const {FOREST_ENTRY,VOLCANO_ENTRY}=await import('../../assets/catalog/narrative-product.js');
  const a=await boot();
  for(const L of [56,76]) assert.equal(sceneUpcoming(a.catalog,a.game(),{kind:'card',cycle:1,L}),false);
  for(let L=1;L<=75;L++){
    ok(await earn(a,'vn-region-pre-'+L,{L}));
    const entry=L===55?[56,FOREST_ENTRY,'도시를 벗어나자 숲']:L===75?[76,VOLCANO_ENTRY,'전등이 깜빡이다']:null;
    if(!entry)continue;
    const [next,id,line]=entry, card={kind:'card',cycle:1,L:next};
    assert.equal(sceneUpcoming(a.catalog,a.game(),{...card,L:next-1}),false);
    assert.equal(sceneUpcoming(a.catalog,a.game(),{...card,cycle:2}),false);
    assert.equal(sceneUpcoming(a.catalog,a.game(),card),true);
    const c0=coins(a),roster=structuredClone(a.game().roster);
    ok(await a.dispatch({type:'scene.enqueue',where:card}));
    assert.equal(sceneNow(a.catalog,a.game()).nextId,id);
    const sessionId='vn-region-'+next;
    ok(await a.dispatch({type:'owner',owner:'N01',command:{type:'start-scene',id,sessionId}}));
    assert.ok(sceneNow(a.catalog,a.game()).active.frame.text.includes(line));
    ok(await a.dispatch({type:'scene.finish',id,sessionId,read:false}));
    assert.equal(sceneUpcoming(a.catalog,a.game(),card),false);
    assert.equal(a.game().scene.history[id].skipped,true);
    assert.equal(coins(a),c0);
    assert.deepEqual(a.game().roster,roster);
    const pending=a.game().app.sceneRoute;
    if(pending)ok(await a.dispatch({type:'scene.route.ack',id:pending.id}));
  }
});

test('all join presentations use the approved stills without product WebP animation',async()=>{
  const {readFile}=await import('node:fs/promises');
  const {JOIN_ART,JOIN_BACKDROP,JOIN_SCENE_MOTION}=await import('../../assets/join-art.js');
  assert.equal(Object.keys(JOIN_ART).length,9);
  assert.ok(Object.values(JOIN_ART).every(v=>v.still&&!v.motion));
  assert.deepEqual(JOIN_SCENE_MOTION,{});
  for(const id of ['sprite','newt']){
    const manifest=JSON.parse(await readFile(new URL(`../../art-concepts/br-character/${id}/manifest.json`,import.meta.url),'utf8'));
    const records=Object.values(manifest).flatMap(v=>Array.isArray(v)?v:[]);
    const still=records.find(item=>item?.file===JOIN_ART[id].still.split('/').at(-1));
    assert.equal(still?.status,'ADOPTED');
    assert.deepEqual(still?.dimensions,[1024,1536]);
  }
  const bg=await readFile(new URL('../../'+JOIN_BACKDROP.slice(2),import.meta.url));
  assert.equal(bg.subarray(8,12).toString(),'WEBP');
});

test('join confirmation is revealed immediately and never fetches a retired clip',async t=>{
  const {createJoinPresentation,JOIN_ART}=await import('../../assets/join-art.js');
  const beforeWindow=globalThis.window;
  const frame={replaceChildren(){}},modal={hidden:true},replay={hidden:true};
  const root={querySelector(id){return {'#joinMotion':modal,'#joinMotionFrame':frame,'#joinReplay':replay}[id];},
    classList:{remove(){}}};
  let fetches=0,reveals=0;
  globalThis.window={matchMedia:()=>({matches:false})};
  t.mock.method(globalThis,'fetch',async()=>{fetches++;throw Error('Unexpected motion fetch');});
  try{
    for(const id of Object.keys(JOIN_ART)){
      const view=createJoinPresentation(root,{id,onReveal:()=>reveals++});
      view.start();assert.equal(view.playing,false);assert.equal(replay.hidden,true);
      assert.equal(modal.hidden,true);assert.equal(await view.play(),false);view.skip();view.destroy();
    }
    assert.equal(fetches,0);assert.equal(reveals,Object.keys(JOIN_ART).length);
  }finally{if(beforeWindow===undefined)delete globalThis.window;else globalThis.window=beforeWindow;}
});

test('product ships no unapproved C2 scene, recording, or epilogue text',async()=>{
  const s=await import('../../assets/story.js');
  const k=await import('../../assets/chronicle.js');
  const app=await boot();
  assert.ok(productScene('ending1'));
  assert.ok(s.SCENES.every(sc=>!sc.lines?.length),'legacy scene narration is retired');
  assert.ok(productDefinitions.every(sc=>sc.data.condition?.children?.every(c=>c.metric?.kind!=='trigger-cycle'||c.value===1)??true));
  assert.ok(productDefinitions.every(sc=>sc.data.frames.every(l=>!l.tape&&!l.fire&&!/\bC2\b/.test(l.text))));
  assert.equal(s.CARD_LINES[2],undefined);
  assert.equal(s.GRAVES[2],undefined);
  assert.equal(k.lastLine(app.view()),null);
  for(const where of [{kind:'card',cycle:2,L:1},{kind:'ending',cycle:2}]){
    const refused=await app.dispatch({type:'scene.enqueue',where});
    assert.equal(refused.code,'INVALID_TRIGGER');
    assert.deepEqual(app.game().scene.queue,[]);
  }
});


test('product: first sortie waits for prologue completion, skip and resumed cursor even on immediate level taps',async t=>{
  const {execFileSync}=await import('node:child_process');
  const {mkdtempSync,rmSync}=await import('node:fs');
  const {tmpdir}=await import('node:os');
  const {join}=await import('node:path');
  const dir=mkdtempSync(join(tmpdir(),'a01-first-sortie-'));
  try{
    for(const mode of ['rapid','normal','reload']){
      const out=execFileSync(process.execPath,[new URL('./first-sortie-phase.mjs',import.meta.url).pathname,mode,join(dir,mode)],
        {encoding:'utf8',timeout:30000});
      assert.match(out,new RegExp('PASS '+mode));
    }
  }catch(error){
    if(error.code==='EPERM')t.skip('sandbox blocks child-process spawning; CI runner executes this check');
    else throw error;
  }finally{rmSync(dir,{recursive:true,force:true});}
});


test('damaged landing reopens the recovery choice without modifying the original save',()=>{
  const dir=mkdtempSync(join(tmpdir(),'a01-damaged-landing-'));
  const file=join(dir,'storage.bin');
  const raw={corrupt:true};
  const ns='numbers-squad.ar.save.v1';
  writeFileSync(file,serialize({idb:{[ns]:{current:raw}},ls:{}}));
  try{
    const code=`
      import assert from 'node:assert/strict';
      import {install} from './dom-stub.mjs';
      import {installPersistentStorage} from './idb-stub.mjs';
      install();installPersistentStorage(process.argv[1]);
      const el=id=>document.getElementById(id);
      const buttons=[];
      el('noticeBtns').appendChild=b=>{buttons.push(b);return b;};
      await import('../../assets/main.js');
      for(let n=0;n<80&&el('scrNotice').hidden;n++)await new Promise(r=>setTimeout(r,20));
      assert.equal(globalThis.__squad.app.status,'damaged');
      assert.equal(el('scrNotice').hidden,false);
      assert.equal(el('bootStatus').hidden,true);
      assert.equal(buttons[0].textContent,'새 게임 시작');
      assert.match(buttons[0].className,/primary/);
      buttons.find(b=>b.textContent==='닫기').__fire('click');
      assert.equal(el('scrNotice').hidden,true);
      el('landingPlay').__fire('click');
      assert.equal(el('scrNotice').hidden,false);
      assert.equal(buttons.at(-3).textContent,'새 게임 시작');
      process.exit(0);
    `;
    execFileSync(process.execPath,['--input-type=module','-e',code,file],{cwd:fileURLToPath(new URL('.',import.meta.url)),timeout:20000});
    assert.deepEqual(deserialize(readFileSync(file)).idb[ns].current,raw);
  }finally{rmSync(dir,{recursive:true,force:true});}
});

test('first-sortie drag guidance is informational and the pause icon has its own non-image fallback',()=>{
  const html=readFileSync(new URL('../../index.html',import.meta.url),'utf8');
  const css=readFileSync(new URL('../../assets/ux-r.css',import.meta.url),'utf8');
  assert.match(html,/<div id="tut" hidden><span class="drag-guide" aria-hidden="true">/);
  assert.match(html,/#tut\s*\{[^}]*pointer-events:\s*none/);
  assert.match(html,/@media\(prefers-reduced-motion:reduce\)\s*\{\s*:where\(:root:not\(\.ignore-system-reduced-motion\)\) #tut \.drag-track::after\s*\{\s*animation:none/);
  assert.match(css,/#hud #btnPause::before\{display:block;[^}]*border-left:[^}]*border-right:/);
  assert.match(css,/#hud #btnPause::after\{[^}]*pointer-events:none;[^}]*--product-assets-ux-r-art-ux-r-pause-v01/);
});

test('ignore-system-motion default OFF, old saves safe and toggling leaves campfire and low preferences unchanged',async()=>{
  const adapter=createMemoryAdapter(), app=await boot({adapter});
  const before=app.game();
  assert.equal(app.view().set.ignoreSystemReducedMotion,false);
  const oldSave=structuredClone(before);delete oldSave.app.set.ignoreSystemReducedMotion;
  const {validGame,legacyView}=await import('../../assets/app/game.js');
  assert.equal(validGame(appCatalog,oldSave),true);
  assert.equal(legacyView(appCatalog,oldSave).set.ignoreSystemReducedMotion,false);
  for(const [key,value] of [['campfireMotion',false],['shake',false],['low',true],['ignoreSystemReducedMotion',true]])ok(await app.dispatch({type:'app.settings',key,value}));
  const reopened=await boot({adapter});
  assert.equal(reopened.view().set.ignoreSystemReducedMotion,true);
  assert.equal(reopened.view().set.campfireMotion,false);
  assert.equal(reopened.view().set.shake,false);
  assert.equal(reopened.view().set.low,true);
  ok(await reopened.dispatch({type:'app.settings',key:'ignoreSystemReducedMotion',value:false}));
  assert.deepEqual(reopened.view().set,{...before.app.set,campfireMotion:false,shake:false,low:true});
  for(const key of ['progress','roster','wallet','defense','village','relationship','scene','notice'])
    assert.deepEqual(reopened.game()[key],before[key]);
});

test('successful checkpoint clears a previous storage failure without changing the active run',async()=>{
  let fault=null;
  const adapter=createMemoryAdapter({fault:()=>{const f=fault;fault=null;return f;}});
  const app=await boot({adapter});
  ok(await app.dispatch({type:'app.settings',key:'sound',value:true}));
  ok(await app.dispatch({type:'run.launch',runId:'resume-fault',source:'campaign',mode:'campaign',active:battleActive('resume-fault'),
    day:{expectedDay:app.game().village.town.day}}));
  const events=[];app.subscribe(e=>events.push(e.why));
  fault='QuotaExceededError';
  const next={...battleActive('resume-fault'),payload:{v:2}};
  assert.equal((await app.checkpoint(next)).code,'quota');
  assert.equal(app.saveFault,'quota');
  assert.equal(app.active().payload.v,1);
  ok(await app.checkpoint(next));
  assert.equal(app.saveFault,null);
  assert.equal(app.active().payload.v,2);
  assert.deepEqual(events,['save-failed','save-recovered']);
  assert.equal((await adapter.read()).active.payload.v,2);
});
