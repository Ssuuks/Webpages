import test from 'node:test';
import assert from 'node:assert/strict';
import { campaignParts, buyPack, callOnce } from '../assets/mates.js';
import { defaults } from '../assets/store.js';
import { CALL } from '../assets/roster.js';
import { PARTS_LOG_KEY, PARTS_LOG_MAX, setPartsObserver, partsEvent, addPartsLog, loadPartsLog, summarizeParts } from '../assets/playlog.js';
import { baseline } from '../tools/economy.mjs';

test('B11: only paid first king wins from cycle 2 grant parts',()=>{
  for(const cycle of [1,2,3])for(let L=1;L<=60;L++){
    const p={cycle,L,won:true,paid:true,prevStars:0};
    assert.equal(campaignParts(p),cycle>=2&&L%10===0?CALL.egg:0);
    for(const patch of [{paid:false},{won:false},{prevStars:1},{prevStars:3}])assert.equal(campaignParts({...p,...patch}),0);
  }
  const b=baseline();
  assert.deepEqual(b.campaign.map(x=>x.first),[0,6*CALL.egg]);
  assert.deepEqual(b.campaign.map(x=>x.repeat),[0,0]);
  assert.equal(b.puppy.canLead,true);assert.equal(b.puppy.hasSupportKit,true);
  assert.equal(b.puppy.costs[5],1750);assert.equal(b.puppy.costs[7],4350);
  assert.equal(b.puppy.starSignals,44);assert.equal(b.puppy.resonance10,190);
});
test('successful parts transactions observed; rejected ones unchanged; observer failure harmless',()=>{
  const d=defaults(), events=[];
  d.coins=CALL.pack.coins;
  setPartsObserver(e=>events.push(e));
  try{
    assert.equal(buyPack(d),true);
    assert.equal(buyPack(d),false);
    assert.ok(callOnce(d,()=>0));
    assert.equal(callOnce(d,()=>0),null);
    assert.equal(d.parts,0);
    assert.deepEqual(events.map(e=>[e.reason,e.delta,e.balance]),[['pack',CALL.pack.parts,CALL.pack.parts],['call',-CALL.parts,0]]);
    assert.deepEqual(summarizeParts(events),{pack:{n:1,in:CALL.pack.parts,out:0,net:CALL.pack.parts},call:{n:1,in:0,out:CALL.parts,net:-CALL.parts}});
    setPartsObserver(()=>{throw Error('blocked')});
    d.coins=CALL.pack.coins;
    assert.equal(buyPack(d),true);
    assert.equal(d.parts,CALL.pack.parts);
  }finally{setPartsObserver(null);}
});
test('separate diagnostic log bounded; save data not changed; unavailable storage does not throw',()=>{
  const data=new Map(), ls={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  for(let i=0;i<PARTS_LOG_MAX+2;i++)addPartsLog({reason:'test',delta:1,balance:i},ls);
  assert.equal(data.size,1);assert.ok(data.has(PARTS_LOG_KEY));
  const rows=loadPartsLog(ls);
  assert.equal(rows.length,PARTS_LOG_MAX);assert.equal(rows[0].balance,2);
  assert.doesNotThrow(()=>addPartsLog({reason:'test',delta:1},{getItem(){throw Error()},setItem(){throw Error()}}));
  const d=defaults(), before=structuredClone(d);
  partsEvent(d,'none',1);assert.deepEqual(d,before);
});

test('B11: same campaign reward from stale tabs is one diagnostic event; other rewards remain distinct',()=>{
  const data=new Map(), ls={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  const reward={reason:'campaign-king-first',delta:CALL.egg,balance:CALL.egg,runId:'same-run',cycle:2,L:10};
  const d=defaults(); d.parts=CALL.egg;
  setPartsObserver(e=>addPartsLog(e,ls));
  try {
    // Two finish callers that both computed paid=true from a stale save.
    partsEvent(d,reward.reason,reward.delta,{runId:reward.runId,cycle:2,L:10});
    partsEvent(d,reward.reason,reward.delta,{runId:reward.runId,cycle:2,L:10});
    assert.equal(loadPartsLog(ls).length,1);
    assert.equal(summarizeParts(loadPartsLog(ls))[reward.reason].in,CALL.egg);
  } finally { setPartsObserver(null); }
  // The storage read itself can interleave with another tab's write.
  data.clear();
  let interleave=true;
  const stale={getItem(k){const old=ls.getItem(k);if(interleave){interleave=false;addPartsLog(reward,ls);}return old;},setItem:ls.setItem};
  addPartsLog(reward,stale);
  assert.equal(loadPartsLog(ls).length,1);
  // Raw exported duplicates are also suppressed; old rows without IDs are not guessed at.
  const old={reason:reward.reason,delta:CALL.egg,cycle:2,L:10};
  const events=[reward,{...reward,at:123},{...reward,runId:'different-run'},old,old];
  assert.equal(summarizeParts(events)[reward.reason].n,4);
  ls.setItem(PARTS_LOG_KEY,JSON.stringify(events));
  assert.equal(loadPartsLog(ls).length,4);
  // A repeatable purchase does not get deduped even if metadata is identical.
  addPartsLog({reason:'call',delta:-CALL.parts,runId:'same-run'},ls);
  addPartsLog({reason:'call',delta:-CALL.parts,runId:'same-run'},ls);
  assert.equal(summarizeParts(loadPartsLog(ls)).call.n,2);
  assert.equal(d.parts,CALL.egg);
});
