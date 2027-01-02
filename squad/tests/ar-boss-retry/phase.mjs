// Actual product main.js through a DOM stub + file-backed IndexedDB. Not a browser paint test.
import assert from 'node:assert/strict';
import { install } from '../ar-a01/dom-stub.mjs';
import { installPersistentStorage } from '../ar-a01/idb-stub.mjs';
import { createGame } from '../../assets/app/game.js';
import { appCatalog, appIdentity } from '../../assets/app/catalog.js';
import { createRepository } from '../../assets/persistence/repository.js';
import { createIndexedDbAdapter } from '../../assets/persistence/idb.js';
import { SAVE_NAMESPACE } from '../../assets/persistence/envelope.js';
import { SIM } from '../../assets/core.js';
const [file,phase]=process.argv.slice(2);
install();
installPersistentStorage(file);
if(phase==='seed'){
  // Approved stage progression fixture, not a fabricated battle outcome.
  const g=structuredClone(createGame(appCatalog));
  Object.assign(g.progress,{maxL:5,cur:5});
  for(let L=1;L<5;L++)g.progress.stars[L]=2;
  g.roster.members['mate:mungchi']={level:1,star:1,resonance:0};
  g.roster.deck.lead='mate:mungchi';
  Object.assign(g.app.tips,{townStory:1,story:1,endgame:1});
  Object.assign(g.app,{seenSim:SIM,nagged:Date.now()});
  const repo=createRepository({adapter:createIndexedDbAdapter({indexedDB:globalThis.indexedDB,name:SAVE_NAMESPACE}),identity:await appIdentity(),writerId:'seed'});
  assert.ok((await repo.create(g)).ok);
}
let T=1000;
Object.defineProperty(globalThis.performance,'now',{value:()=>T,writable:true,configurable:true});
await import('../../assets/main.js');
const sq=globalThis.__squad,el=id=>document.getElementById(id),click=id=>el(id).__fire('click');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const open=id=>el(id).hidden===false;
const skip=()=>el('scrStory').__fire('click',{target:{closest:q=>q==='#storySkip'?{}:null}});
async function pump(frames,until){
  for(let i=0;i<frames;i++){
    T+=16.7;for(const f of globalThis.__raf.splice(0))f(T);
    if(open('guide')&&i%30===29)click('guide');
    if(i%60===0)await wait(0);
    if(until?.())return true;
  }
  return false;
}
async function waitFor(until,turns=80){
  for(let i=0;i<turns&&!until();i++){
    if(open('scrStory'))skip();else if(open('scrJoin'))click('joinConfirm');
    await pump(2);await wait(25);
  }
  assert.ok(until(), 'expected screen: '+sq.mode+' '+el('resPrimary').textContent);
}
const counts=()=>({coins:sq.data.coins,day:sq.data.town.day,fails:sq.data.fails?.[5]??0,stats:structuredClone(sq.data.stats),receipts:sq.app.receipts().length});
function sameCombat(a,b){
  assert.deepEqual(a.battle,b.battle,'full authoritative combat checkpoint');
  assert.deepEqual(a.coinSupports,b.coinSupports);
  assert.deepEqual(a.rewards,b.rewards);
}
async function bossLoss(){
  sq.auto=false;
  assert.ok(await pump(60*150,()=>sq.mode==='result'),'reached boss loss');
  await waitFor(()=>open('scrResult')&&sq.app.active()?.payload?.state?.battle?.clock?.phase==='lost');
  assert.equal(sq.state.phase,'lost');
  assert.equal(el('resPrimary').textContent,'보스전 재도전');
  assert.equal(el('resFullRetry').hidden,false);
  const a=sq.app.active();
  assert.equal(a.kind,'battle');
  assert.equal(a.payload.bossEntry.battle.clock.phase,'arena');
  return a;
}
async function retry(a){
  const prev=counts();
  click('resPrimary');click('resPrimary'); // duplicate taps never re-launch
  await waitFor(()=>sq.mode==='play'||sq.mode==='pause');
  const current=sq.app.active();
  assert.equal(current.runId,a.runId);
  assert.equal(current.payload.state.battle.clock.phase,'arena');
  assert.equal(current.payload.bossRetries,(a.payload.bossRetries??0)+1);
  sameCombat(current.payload.state,a.payload.bossEntry);
  assert.equal(sq.state.squad.n,a.payload.bossEntry.battle.squad.n);
  assert.equal(sq.state.phase,'arena');
  assert.deepEqual(counts(),prev,'retry commits no progression or payout');
  if(sq.mode==='pause')click('pResume');
}
await waitFor(()=>sq.mode==='landing');
if(phase==='seed'){
  // Diagnostic entry uses the product's actual launch and result handlers;
  // all inputs thereafter are ordinary buttons or the same production bot.
  sq.startLevel(5,{quick:true,cycle:1});
  await waitFor(()=>sq.mode==='play');
  const before=counts();
  sq.auto=true;
  assert.ok(await pump(60*120,()=>sq.state.phase==='arena'),'real road reaches arena');
  sq.auto=false;
  const a=await bossLoss();
  assert.deepEqual(counts(),before,'boss loss remains provisional');
  await retry(a);
  const b=await bossLoss();
  assert.equal(b.runId,a.runId);
  assert.equal(b.payload.bossRetries,1);
  sameCombat(b.payload.bossEntry,a.payload.bossEntry);
  assert.deepEqual(counts(),before);
}else{
  click('landingPlay');await waitFor(()=>sq.mode==='title');
  const a=sq.app.active();
  assert.equal(a.payload.state.battle.clock.phase,'lost');
  const before=counts();
  for(let i=0;i<100&&!open('scrResult');i++){
    if(open('scrStory'))skip();else if(open('scrJoin'))click('joinConfirm');
    else if(open('scrNotice'))throw Error('unexpected notice: '+el('noticeTitle').textContent);
    else if(sq.mode==='title')click('resumeGo');
    await pump(2);await wait(40);
  }
  assert.ok(open('scrResult'),'terminal result opens after reboot');
  assert.equal(el('resPrimary').textContent,'보스전 재도전','reload offers the same decision');
  assert.deepEqual(counts(),before,'reopen does not settle');
  if(phase==='win'){
    await retry(a);sq.auto=true;
    assert.ok(await pump(60*180,()=>sq.mode==='result'));
    await waitFor(()=>open('scrResult'));
    assert.equal(sq.state.phase,'won');
    assert.equal(sq.app.active(),null);
    assert.equal(el('resFullRetry').hidden,true);
    const now=counts();assert.ok(now.coins>before.coins);
    assert.equal(now.day,before.day);
    assert.equal(now.receipts,before.receipts+1);
    assert.equal(sq.data.maxL,6);
    assert.equal(JSON.parse(localStorage.getItem('squad-telemetry.v1')).runs.find(r=>r.runId===a.runId).bossRetries,2);
  }else if(phase==='help'){
    // Third loss of the stage, before the first village: support is offered next to the boss retry and really joins the next run.
    assert.equal(el('resHelp').hidden,true,'two losses are not enough');
    await retry(a);
    const c=await bossLoss();
    assert.equal(c.payload.bossRetries,2);
    assert.equal(el('resHelp').hidden,false,'support is offered before settlement too');
    const n=Number(el('resHelp').dataset.n);assert.ok(n>0);
    assert.match(el('resHelp').textContent,new RegExp('지원 \\+'+n+'명'));
    click('resHelp');
    await waitFor(()=>sq.mode==='card'&&open('scrCard'));
    await waitFor(()=>/지원 병력/.test(el('cardGoal').textContent));
    click('cardGo');
    await waitFor(()=>sq.mode==='play'&&!!sq.app.active()&&sq.app.active().runId!==a.runId,600);   // the entry art wait has its own cap
    const r=sq.app.active();
    assert.equal(r.payload.support,n);
    assert.equal(sq.state.squad.n,a.payload.start+n);
    assert.equal(counts().receipts,before.receipts+1,'the lost run settles once');
  }else if(phase==='menu'){
    click('resMenu');await waitFor(()=>sq.mode==='landing');
    const now=counts();assert.ok(now.coins>before.coins);
    assert.equal(now.receipts,before.receipts+1);
    assert.equal(now.day,before.day);
    assert.equal(sq.app.active(),null);
    assert.equal(JSON.parse(localStorage.getItem('squad-telemetry.v1')).runs.find(r=>r.runId===a.runId).bossRetries,1);
  }else{
    click('resFullRetry');
    await waitFor(()=>sq.app.active()?.runId!==a.runId&&sq.mode==='play');
    const now=counts();assert.ok(now.coins>before.coins);
    assert.equal(now.receipts,before.receipts+1);
    assert.equal(now.day,before.day+1);
    assert.equal(sq.app.active().payload.state.battle.clock.phase,'run');
    assert.equal(sq.app.active().payload.bossEntry,undefined);
    assert.equal(JSON.parse(localStorage.getItem('squad-telemetry.v1')).runs.find(r=>r.runId===a.runId).bossRetries,1);
  }
}
console.log('@@PASS',phase,JSON.stringify(counts()));process.exit(0);
