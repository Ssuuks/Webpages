import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newEndless,buildSegment,segCoins,segInfo,segFloor,relicFits,finishEndlessModePolicy,pickCard,rerollCards} from '../../assets/core.js';
import {makeEndlessProduct} from '../../assets/battle/endless-product.js';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {campaignBotInput} from '../../assets/battle/campaign-view.js';
import {endlessOptionsFromRoster} from '../../assets/mode/endless.js';
import {recordEndlessBoss,creditEndlessBoss,endlessSettlementFacts} from '../../assets/battle/endless-ledger.js';
const content=await createProductBattleContent();
const clone=x=>JSON.parse(JSON.stringify(x));
// Realistic first admission build for the offer/restore contract; advanced-stage policy tests below remain.
function expedition(seed=531,runId='g02-test'){
  return makeEndlessProduct({content,runId,screen:newEndless({seed,start:32,fire:10,hero:{id:'mungchi',lv:5},build:2,unl:1,gun:'rifle',ammoOpen:['pierce','rapid','frost'],supply:{revive:true}})});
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
  assert.equal(p.facts().phase,'arena');const arena=p.checkpoint();assert.equal(arena.mode.segment,1);assert.equal(arena.battle.squad.segmentStart,32);assert.equal(arena.battle.config.stage.recoveryFloor,undefined);
  const restoredArena=makeEndlessProduct({content,checkpoint:clone(arena),runId:'g02-test'});
  assert.deepEqual(restoredArena.checkpoint(),arena);assert.equal(restoredArena.checkpoint().mode.issued['supply:revive'],0);
  p=restoredArena;firstOffer(p);const before=p.checkpoint(),token=p.offerToken(),tick=p.facts().tick;
  p.step({tx:0});assert.equal(p.facts().tick,tick);
  assert.equal(p.reroll(token),true);assert.notEqual(p.offerToken(),token);
  const next=p.checkpoint();assert.equal(p.reroll(token),false);assert.equal(p.choose(0,undefined,token),false);assert.deepEqual(p.checkpoint(),next);
  const q=makeEndlessProduct({content,checkpoint:clone(next),runId:'g02-test'});assert.equal(q.offerToken(),p.offerToken());
  assert.equal(q.choose(0,undefined,q.offerToken()),true);assert.equal(q.screen.endless.seg,2);assert.equal(q.screen.bossLedger.length,1);
  assert.equal(q.checkpoint().mode.issued['supply:revive'],0);assert.equal(before.mode.issued['supply:revive'],0);
  const road=q.checkpoint();assert.equal(road.battle.squad.segmentStart,q.facts().n);assert.equal(road.battle.squad.segmentPeak,q.facts().n);assert.equal(road.battle.field.stage.recoveryFloor,segFloor(2));
  const tampered=clone(road);tampered.battle.squad.segmentPeak=0;assert.throws(()=>makeEndlessProduct({content,checkpoint:tampered,runId:'g02-test'}));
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
      relicsOpen:['hoard','cryo','guard','ward'],supply:{legend:true}});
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

// G02-FUT-REVIVE: approved relative rule, old fixed target remains supported.
test('G02 typed recovery basis, threshold, target/add/deficit, cap and ledger',async()=>{
  const {createSquad,recoveryTarget,applyLossUnit,applyGate,applyGain,beginRecoverySegment}=await import('../../assets/battle/squad.js');
  const {createRng}=await import('../../assets/kernel/rng.js');
  const def={start:100,nMax:1000,death:{minLoss:1,frac:1,chance:0},pool:{exclude:[]}};
  const sq=createSquad(def),rng=createRng(1),mods=[];
  const pipe={tick:1,recoveryFloor:200,at:k=>k==='loss.revive'?mods:[],use:i=>i.uses--,absorb:(_,n)=>n,onLoss:()=>{}};
  applyGain(sq,400,'test',def,pipe);beginRecoverySegment(sq);applyGain(sq,200,'test',def,pipe);
  assert.equal(sq.segmentStart,500);assert.equal(sq.segmentPeak,700);
  const loss=n=>applyLossUnit(sq,{amount:n,cause:'foe',threat:'normal',role:'enemy',unitKey:'test'},def,rng,pipe);
  const fixed={e:{below:200},v:300},relative={e:{basis:'segmentFloor',below:0},v:1};
  const transfusion={e:{basis:'segmentStart',method:'deficit',threshold:{basis:'segmentStart',ratio:.5,comparison:'lt'},minTroops:1,allowReinforcement:false},v:.3,inst:{uses:1}};
  loss(450);assert.equal(sq.n,250);assert.equal(recoveryTarget(sq,def,pipe,transfusion),250); // strict threshold
  assert.equal(recoveryTarget(sq,def,pipe,{e:{basis:'runStart',method:'add',below:300},v:.5}),300);
  assert.equal(recoveryTarget(sq,def,pipe,{e:{basis:'segmentPeak',below:300},v:.5}),350);
  assert.equal(recoveryTarget(sq,def,pipe,{e:{basis:'current',method:'add',below:300},v:10}),1000);
  mods.push(transfusion);pipe.tick++;assert.equal(loss(1).revived,75);assert.equal(sq.n,324);assert.equal(transfusion.inst.uses,0);
  assert.equal(sq.ledger.healed,75);assert.equal(sq.recoveryByCause.foe,376);
  mods.length=0;mods.push({...relative,inst:{uses:1}},{...fixed,inst:{uses:1}});pipe.tick++;
  assert.equal(loss(1000).revived,200);assert.equal(mods[1].inst.uses,1);assert.equal(sq.n,200);
  assert.equal(sq.segmentPeak,700);assert.equal(sq.ledger.healed,275);
  assert.equal(recoveryTarget(sq,def,pipe,{e:{below:200},v:300}),300);
  // No new gate revival rule: a lethal arithmetic gate bypasses combat loss pipeline as before.
  applyGate(sq,'add',-1000,def,pipe);assert.equal(sq.wiped,true);
});

test('acid is absent from new expedition offers and slots until C2-P04',()=>{
  const id='roster-ammo:acid';
  const snapshot={mode:'endless',start:100,fire:10,supports:[],ammo:id,ammoAvailable:['roster-ammo:burst']};
  const start=s=>newEndless(endlessOptionsFromRoster(s,{seed:17,unl:3,ammoOpen:['acid','rapid','burst']}));
  const locked=start(snapshot);
  assert.deepEqual(locked.endless.ammo,['rapid','burst']);
  assert.equal(locked.ammo??'','');
  assert.ok(!Object.hasOwn(locked.endless.fx,'acid'));
  const unlocked=start({...snapshot,ammoAvailable:[...snapshot.ammoAvailable,id]});
  assert.ok(unlocked.endless.ammo.includes('acid'));
  assert.equal(unlocked.ammo,'acid');
  assert.ok(unlocked.endless.fx.acid>0);
});

test('expedition admission excludes locked pierce from new runs even when requested',()=>{
  const base={mode:'endless',start:100,fire:10,supports:[],ammo:'roster-ammo:pierce',ammoAvailable:['roster-ammo:burst']};
  const admitted={seed:17,unl:3,ammoOpen:['pierce','rapid','burst']};
  const start=s=>newEndless(endlessOptionsFromRoster(s,admitted));
  const locked=start(base);
  assert.deepEqual(locked.endless.ammo,['rapid','burst']);
  assert.equal(locked.ammo??'','');
  assert.ok(!Object.hasOwn(locked.endless.fx,'pierce'));
  const unlocked=start({...base,ammoAvailable:[...base.ammoAvailable,'roster-ammo:pierce']});
  assert.ok(unlocked.endless.ammo.includes('pierce'));
  assert.equal(unlocked.ammo,'pierce');
  assert.ok(unlocked.endless.fx.pierce>0);
});
