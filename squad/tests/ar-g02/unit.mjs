import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newEndless,buildSegment,segCoins,segInfo,relicFits,finishEndlessModePolicy,pickCard,rerollCards} from '../../assets/core.js';
import {makeEndlessProduct} from '../../assets/battle/endless-product.js';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {campaignBotInput} from '../../assets/battle/campaign-view.js';
import {endlessOptionsFromRoster} from '../../assets/mode/endless.js';
import {recordEndlessBoss,creditEndlessBoss,endlessSettlementFacts} from '../../assets/battle/endless-ledger.js';
const content=await createProductBattleContent();
const clone=x=>JSON.parse(JSON.stringify(x));
function expedition(seed=531,runId='g02-test'){
  return makeEndlessProduct({content,runId,screen:newEndless({seed,start:200,fire:12,build:2,unl:3,gun:'rifle',ammoOpen:['pierce','rapid','frost'],supply:{revive:true}})});
}
function firstOffer(p){for(let i=0;i<5000&&p.facts().phase!=='offer'&&!p.session.result();i++)p.step(campaignBotInput(p.screen));assert.equal(p.facts().phase,'offer');}
test('G02 multi-seed deterministic generation and deferred relic rights',()=>{
  for(const seed of [1,17,531,9999])for(const k of [1,2,3,6,7,12,18]){
    const a=buildSegment(seed,k,100,1,0,{bk:true,terrain:true,obs:true});
    assert.deepEqual(a,buildSegment(seed,k,100,1,0,{bk:true,terrain:true,obs:true}));
    assert.equal(segInfo(k).tag,k%6===0?'super':k%6===3?'hard':'');
  }
  const s=newEndless({seed:12,build:2,unl:3,relicsOpen:['drum','charge','ladder']});
  assert.deepEqual(s.endless.relicsOpen,['drum','charge','ladder']);
  for(const id of s.endless.relicsOpen)assert.equal(relicFits(s,id),false);
});
test('G02 M02 admission options preserve roster, selected cure ownership and supply',()=>{
  const opt=endlessOptionsFromRoster({mode:'endless',start:30,fire:4,hero:{id:'mate:dog',level:8,star:3},supports:[{id:'mate:click',level:4}],ammo:'roster-ammo:cure',ammoAvailable:['roster-ammo:cure'],gun:'roster-gun:rifle',resonance:{'mate:dog':2},final:{fire:1,def:2,startDefenseLevel:5}},
    {start:40,unl:3,ammoOpen:['cure','rapid'],supply:{revive:true}});
  assert.deepEqual(opt,{unl:3,supply:{revive:true},start:40,fire:4,hero:{id:'dog',lv:8,star:3},pets:[{id:'click',lv:4}],ammo:'cure',ammoStar:['cure'],ammoOpen:['cure','rapid'],gun:'rifle',fin:{fire:1,def:2},sdef:5,res:{dog:2},build:2});
});
test('G02 kill-time credit ledger: base, bonus, trim, parts and immutable terminal result',()=>{
  const row=recordEndlessBoss([],{runId:'ledger',seed:1,segment:1,def:'bboss:desert',grade:'',coin:segCoins(1),parts:4,eggChance:1});
  const ledger=creditEndlessBoss(row,1,{bonus:5,trimCoin:9,bankDelta:segCoins(1)+14});
  assert.equal(creditEndlessBoss(ledger,1,{bonus:5,trimCoin:9,bankDelta:segCoins(1)+14}),ledger);
  assert.throws(()=>creditEndlessBoss(ledger,1,{bonus:5,trimCoin:9,bankDelta:0}));
  const result={runId:'ledger',outcome:'aborted',cause:'abort',kills:{byDef:{'bfoe:grunt':11,'bboss:desert':1}},troops:{end:10},specials:[],stats:{},contributions:{}};
  const mode={segment:2,ledger,crateCoins:3,policy:{hero:{id:'dog'},pet:{id:'click',lv:4},pets:[{id:'cat',lv:2}],res:{click:1},endless:{bosses:1,bank:segCoins(1)+14}}};
  const f=endlessSettlementFacts(result,mode,{tick:100,seconds:100/60});
  assert.equal(f.bank,segCoins(1)+14);assert.equal(f.parts,4);assert.equal(f.kills,11);assert.equal(f.bosses,1);assert.deepEqual(f.deck,{hero:'dog',supports:[{id:'click',lv:4},{id:'cat',lv:2}],resonance:{click:1}});
  assert.ok(Object.isFrozen(f.ledger[0]));assert.equal(endlessSettlementFacts(null,mode),null);
});
test('G02 actual offer pause, stale reroll/choose, restore and one run-only supply stamp',()=>{
  let p=expedition();for(let i=0;i<5000&&p.facts().phase==='run';i++)p.step(campaignBotInput(p.screen));
  assert.equal(p.facts().phase,'arena');const arena=p.checkpoint();assert.equal(arena.mode.segment,1);
  const restoredArena=makeEndlessProduct({content,checkpoint:clone(arena),runId:'g02-test'});
  assert.deepEqual(restoredArena.checkpoint(),arena);assert.equal(restoredArena.checkpoint().mode.issued['supply:revive'],0);
  p=restoredArena;firstOffer(p);const before=p.checkpoint(),token=p.offerToken(),tick=p.facts().tick;
  p.step({tx:0});assert.equal(p.facts().tick,tick);
  assert.equal(p.reroll(token),true);assert.notEqual(p.offerToken(),token);
  const next=p.checkpoint();assert.equal(p.reroll(token),false);assert.equal(p.choose(0,undefined,token),false);assert.deepEqual(p.checkpoint(),next);
  const q=makeEndlessProduct({content,checkpoint:clone(next),runId:'g02-test'});assert.equal(q.offerToken(),p.offerToken());
  assert.equal(q.choose(0,undefined,q.offerToken()),true);assert.equal(q.screen.endless.seg,2);assert.equal(q.screen.bossLedger.length,1);
  assert.equal(q.checkpoint().mode.issued['supply:revive'],0);assert.equal(before.mode.issued['supply:revive'],0);
  assert.equal(q.settlementFacts(),null);
  assert.equal(q.abort(),true);const f=q.settlementFacts();assert.equal(f.outcome,'aborted');assert.equal(f.bosses,1);assert.equal(f.bank,q.screen.endless.bank);
  const restored=makeEndlessProduct({content,checkpoint:clone(q.checkpoint()),runId:'g02-test'});
  assert.deepEqual(restored.settlementFacts(),f);assert.equal(restored.abort(),false);
  restored.step({tx:0});assert.deepEqual(restored.settlementFacts(),f);
});

test('G02 actual loss through gate, immutable terminal clock and JSON restore',()=>{
  const s=newEndless({seed:71,start:12,fire:0,build:2,unl:3});
  s.rows=[{id:1,z:0,cells:[{x0:-5,x1:5,op:'add',v:-500}]}];s.foes=[];s.props=[];s.saws=[];
  for(const key of ['divs','lanes','pads','zones','flames','rocks','mines','winds'])delete s[key];
  const p=makeEndlessProduct({content,screen:s,runId:'g02-loss'});
  for(let i=0;i<120&&!p.session.result();i++)p.step({tx:0});
  const f=p.settlementFacts();assert.equal(f.outcome,'lost');assert.equal(f.bosses,0);assert.equal(f.bank,0);
  for(let i=0;i<90;i++)p.step({tx:0});assert.deepEqual(p.settlementFacts(),f);
  const q=makeEndlessProduct({content,checkpoint:clone(p.checkpoint()),runId:'g02-loss'});
  assert.deepEqual(q.settlementFacts(),f);
});

test('G02 multi-seed king policy: relic offer, mutation, reroll, choice and segment supply deterministic',()=>{
  for(const seed of [17,531,909]){
    const a=newEndless({seed,start:500,fire:12,build:2,unl:3,gun:'rifle',ammoOpen:['pierce','rapid','frost'],
      relicsOpen:['boots','cryo','guard','ward'],supply:{legend:true}});
    a.endless.seg=6;a.endless.bosses=5;a.params.tag='super';
    const b=structuredClone(a),boss={x:0,z:a.arenaZ,t:10,touch:false};
    finishEndlessModePolicy(a,boss);finishEndlessModePolicy(b,boss);
    assert.deepEqual(a,b);assert.equal(a.endless.bosses,6);assert.equal(a.endless.mut.length,1);
    assert.ok(a.endless.offer.every(c=>c.k==='relic'));assert.equal(a.endless.trimAt,6);
    assert.equal(rerollCards(a),true);assert.equal(rerollCards(b),true);assert.deepEqual(a,b);
    for(let i=0;i<5&&a.endless.offer;i++){assert.equal(pickCard(a,0),true);assert.equal(pickCard(b,0),true);assert.deepEqual(a,b);}
    assert.equal(a.endless.seg,7);assert.equal(a.endless.relics.length,1);assert.equal(a.endless.n0,a.squad.n);
  }
});
