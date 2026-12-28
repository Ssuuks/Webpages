import test from 'node:test';
import assert from 'node:assert/strict';
import {createProgress,progressFacts,reduceProgress} from '../../assets/domain/progress.js';
import {planCampaignSettlement,planEndlessSettlement,planEnding} from '../../assets/domain/settlement.js';
import {createDefense,reduceDefense} from '../../assets/domain/defense.js';
import {catalog,wallet,port,facts as rosterFacts} from '../ar-m02/fixtures.mjs';
import {createRoster,reduceRoster} from '../../assets/domain/roster.js';
import {planWalletChange} from '../../assets/domain/wallet.js';
import {defaults} from '../../assets/store.js';
import {starsFor,coinsFor,endlessCoins} from '../../assets/core.js';
import {runSig,lapPick,campaignParts} from '../../assets/mates.js';
import {CALL} from '../../assets/roster.js';
import * as G from '../../assets/guard.js';
import * as D from '../../assets/defense.js';
import {townPop} from '../../assets/town.js';
import {RAID} from '../../assets/core.js';
import {planFolk} from '../../assets/mode/defense.js';

const C='currency:coins',P='currency:parts',T='currency:relic-ticket';
const must=r=>{assert.equal(r.ok,true,JSON.stringify(r));return r;};
const cp=()=>structuredClone(createProgress());
const level=(c,L)=>{const p=cp();if(c>1){p.maxL=116;p.endSeen=1;}for(let i=2;i<c;i++)p.cyc[i]={maxL:i===2?91:61,cur:i===2?90:60,stars:{},best:{},fails:{},roll:{}};if(c===1)p.maxL=L;else p.cyc[c]={maxL:L,cur:L,stars:{},best:{},fails:{},roll:{}};return p;};
const activity={spGot:1,heroUses:2,spUp:3,flips:4};
const campaign=(c,L,outcome='won')=>({runId:'c-'+c+'-'+L,kind:c===1?'campaign':c===2?'learning':'patrol',cycle:c,level:L,tag:'',outcome,troops:{end:100,peak:110},kills:23,crateCoins:13,specials:2});
const terms={receipt:false,par:100,support:false,coinPct:30,joyPct:10,coinMultiplier:2,activity,deck:['mungchi'],runLead:'mungchi',currentLead:'mungchi',anyInput:true,restartCounts:true};
const walletDeltas=plan=>plan.steps.filter(s=>s.owner==='M04').flatMap(s=>s.command.changes);
const sum=(changes,id)=>changes.filter(x=>x.id===id).reduce((n,x)=>n+x.delta,0);
test('M01 campaign reward vectors equal legacy star, coin, first-part and joy policies',()=>{
 for(const c of [1,2])for(const L of [1,5,10,30,60])for(const outcome of ['won','lost'])for(const support of [true,false]){
  const p=level(c,L),f=campaign(c,L,outcome),ctx={...terms,support},before=structuredClone(p);
  const a=must(planCampaignSettlement(p,f,ctx));
  const won=outcome==='won',lv={L,cycle:c,tag:f.tag};
  const stars=won?(support?1:starsFor(ctx.par,f.troops.end,true,lv)):0;
  const base=coinsFor(lv,{stats:{kills:f.kills,coins:f.crateCoins},squad:{sp:[{},{}]}},won,stars,ctx.coinPct)*ctx.coinMultiplier+stars*20;
  assert.equal(a.result.stars,stars);assert.equal(a.result.baseCoins,base);
  assert.equal(sum(walletDeltas(a),C),base+Math.round(base*ctx.joyPct/100));
  assert.equal(sum(walletDeltas(a),P),campaignParts({paid:true,won,cycle:c,L,prevStars:0}));
  assert.deepEqual(p,before);assert.deepEqual(planCampaignSettlement(p,f,ctx),a);
  assert.equal(a.progress.stats.wins,won?1:0);
  assert.equal(a.progress.stats.kills,f.kills);
  const order=a.steps.map(x=>x.owner+':'+x.command.type);
  assert.ok(order.indexOf('M03:record-settle')<order.indexOf('M01:replace-progress'));
  assert.ok(order.indexOf('M03:sync-defense')<order.indexOf('M05:campaign-finished'));
 }
});
test('M01 does not settle a third campaign after C02',()=>{
 assert.deepEqual(planCampaignSettlement(level(3,1),campaign(3,1),terms),{ok:false,code:'LOCKED_LEVEL'});
});
test('corrosion notification skips the C1 160-star milestone and fires once at C02 L45',()=>{
 const c1=level(1,54);
 c1.stars=Object.fromEntries(Array.from({length:53},(_,i)=>[i+1,3]));
 c1.ammoSeen=159;
 const before=must(planCampaignSettlement(c1,campaign(1,54),{...terms,support:true}));
 assert.ok(!before.result.newAmmo.includes('acid'));
 const c2=level(2,45);
 const fail=must(planCampaignSettlement(c2,campaign(2,45,'lost'),terms));
 assert.ok(!fail.result.newAmmo.includes('acid'));
 const win=must(planCampaignSettlement(c2,campaign(2,45),terms));
 assert.ok(win.result.newAmmo.includes('acid'));
 const replay=must(planCampaignSettlement(win.progress,{...campaign(2,45),runId:'c2-acid-repeat'},terms));
 assert.ok(!replay.result.newAmmo.includes('acid'));
});
test('M01 campaign first clear, replay, loss, quit and receipt',()=>{
 const p=level(2,15),f=campaign(2,15),a=must(planCampaignSettlement(p,f,terms));
 assert.equal(a.result.parts,CALL.egg);assert.equal(a.progress.cyc[2].maxL,16);
 const again=must(planCampaignSettlement(a.progress,{...f,runId:'next'},terms));
 assert.equal(again.result.parts,0);assert.equal(again.result.newStars,0);
 assert.equal(again.progress.cyc[2].roll[15],'mungchi');
 const dup=must(planCampaignSettlement(a.progress,f,{...terms,receipt:true}));
 assert.equal(dup.already,true);assert.deepEqual(dup.steps,[]);
 const quit=must(planCampaignSettlement(p,{...f,outcome:'aborted'},terms));
 assert.equal(quit.progress.cyc[2].fails[15],1);assert.equal(walletDeltas(quit).length,0);
 const free=must(planCampaignSettlement(p,{...f,outcome:'aborted'},{...terms,restartCounts:false}));
 assert.equal(free.progress.cyc[2].fails[15],undefined);
 assert.equal(planCampaignSettlement(p,{...f,kind:'attract'},terms).ok,false);
});
test('M01 ending gift one-time, learning and cycle selection',()=>{
 const p=level(1,115);assert.equal(planEnding(p,1).ok,false);
 const a=must(planCampaignSettlement(p,campaign(1,115),terms));
 assert.equal(progressFacts(a.progress).endedCycles,1);
 const b=must(planEnding(a.progress,1));assert.equal(sum(walletDeltas(b),P),CALL.parts);
 assert.equal(sum(walletDeltas(must(planEnding(b.progress,1))),P),0);
 assert.equal(must(reduceProgress(b.progress,{type:'select-cycle',cycle:2})).progress.cycle,2);
 assert.equal(reduceProgress(b.progress,{type:'select-cycle',cycle:3}).ok,false);
 const c=must(planCampaignSettlement(level(2,10),campaign(2,10),terms));
 assert.ok(Object.keys(progressFacts(c.progress).learned).length>0);
});
function endless(n,outcome='lost'){
 const runId='end-1',ledger=Array.from({length:n},(_,i)=>({id:runId+':boss:'+(i+1),runId,segment:i+1,grade:(i+1)%6===0?'super':'normal',coin:50,bonus:4,trimCoin:2,bankDelta:56,parts:i%2?10:0}));
 return {runId,kind:'endless',outcome,segment:n+1,bosses:n,kings:Math.floor(n/6),ledger,baseBossCoins:n*50,bank:n*56,parts:Math.floor(n/2)*10,
  troops:{end:0,peak:400},kills:127,crateCoins:9,coinMultiplier:2,policy:{unl:3,flame:false},
  deck:{hero:'mungchi',supports:[{id:'fox'},{id:'bori'}]},stats:{}};
}
const ectx={receipt:false,coinPct:30,settlementSeconds:1200,bld:true,petOpen:true,activity};
test('M01 endless reward vectors, durable clock, boss rows and real M02/M04 reducers',()=>{
 for(const n of [0,1,5,6,7,12])for(const seconds of [0,299,300,599,600,1199,1200])for(const outcome of ['lost','aborted']){
  const p=level(1,61),f=endless(n,outcome);if(outcome==='aborted')f.coinMultiplier=1;
  const a=must(planEndlessSettlement(p,f,{...ectx,settlementSeconds:seconds}));
  const mul=seconds>=1200?2:seconds>=600?1.5:seconds>=300?1.2:1;
  const base=endlessCoins({endless:{bank:f.bank},stats:{kills:f.kills,coins:f.crateCoins}},30);
  assert.equal(a.result.coins,Math.round(base*f.coinMultiplier*mul));
  let w=wallet(),rs=createRoster();
  for(const s of a.steps){
    if(s.owner==='M04')w=must(planWalletChange(catalog,w,s.command.changes)).state;
    if(s.owner==='M02'){const x=must(reduceRoster(catalog,rs,rosterFacts({maxLevel:61,endedCycles:1}),s.command,port(w)));rs=x.roster;w=x.wallet;}
  }
  const sig=runSig(['mungchi','fox','bori'],n);
  for(const [id,num] of Object.entries(sig))assert.equal(w.balances['currency:signal:'+id],num);
  assert.equal(w.balances['currency:pick-signal'],lapPick(0,n));
  assert.equal(w.balances[P],f.parts+CALL.egg*(seconds>=1200?9:seconds>=600?4:seconds>=300?1:0));
  assert.equal(w.balances[T],seconds>=1200?3:0);
  assert.equal(w.balances[C],a.result.coins);
 }
});
test('M01 rejects inconsistent ledger; retry immutable and first milestones never repeat',()=>{
 const p=level(1,61),f=endless(6),a=must(planEndlessSettlement(p,f,ectx));
 assert.deepEqual(planEndlessSettlement(p,f,ectx),a);
 assert.equal(must(planEndlessSettlement(a.progress,f,{...ectx,receipt:true})).already,true);
 const next=endless(6);next.runId='end-2';next.ledger.forEach(x=>{x.runId=next.runId;x.id=next.runId+':boss:'+x.segment;});
 const b=must(planEndlessSettlement(a.progress,next,ectx));
 assert.equal(b.result.msEggs,0);assert.equal(b.result.msRelics,0);
 assert.equal(b.steps.filter(x=>x.owner==='M02').reduce((s,x)=>s+x.command.pick,0),0);
 assert.equal(planEndlessSettlement(p,{...f,bank:f.bank+1},ectx).ok,false);
 assert.equal(planEndlessSettlement(p,{...f,ledger:[f.ledger[0],...f.ledger.slice(0,-1)]},ectx).ok,false);
});
const ctxAt=(L=21)=>({progress:level(1,L),town:{day:1},quest:{}});
const rich=()=>wallet({[C]:100000,[P]:1000});
const sync=(ctx,w=rich())=>must(reduceDefense(createDefense(),ctx,{type:'sync-defense'},port(w))).defense;
// The flat save shape the shared price and odds functions read.
const flat=(ctx,state,w)=>{
 const d={...defaults(),...structuredClone(ctx.progress),town:structuredClone(ctx.town),quest:structuredClone(ctx.quest),...structuredClone(state),coins:w.balances[C],parts:w.balances[P]};
 if(d.guard)d.guard.bp=Object.fromEntries(G.BLUEPRINTS.filter(b=>w.balances['blueprint:'+b.id]).map(b=>[b.id,1]));
 return d;
};
const raidFact=(outcome='won')=>({kind:'defense',runId:'raid-1',outcome,cycle:1,k:1,facilities:[{id:'barricade',index:0,scope:'town',state:'BROKEN'},{id:'barricade',index:1,scope:'run-only',state:'BROKEN'}]});
test('M03 alarm, settlement history, direct reward and defeat; a loss only leaves the question, nothing is taken yet',()=>{
 const ctx=ctxAt(),w=rich(),s=sync(ctx,w),d=flat(ctx,s,w);
 {const {L,k,c}=G.raidDue(d);assert.deepEqual({L,k,c},{L:5,k:1,c:1});}
 const f=raidFact(),cmd={type:'terminal',facts:f,receipt:false,rec:{p:1},rolls:[0.1,0.2],lead:'mungchi'};
 const a=must(reduceDefense(s,ctx,cmd,port(w))),rw=G.raidReward(d,1,1);
 assert.deepEqual(a.outcome.rec,{p:1});assert.equal(a.outcome.woke,rw.woke);assert.equal(a.defense.raid.done[5],'direct');
 assert.equal(a.outcome.coin,rw.coin);assert.equal(a.outcome.parts,rw.parts);assert.equal(a.outcome.bp,rw.bp);
 assert.equal(a.wallet.balances['blueprint:'+rw.bp],1);assert.equal(a.wallet.balances[C]-w.balances[C],rw.coin);
 assert.deepEqual(a.defense.fort,s.fort);assert.ok(!('bp' in a.defense.guard));
 assert.deepEqual(reduceDefense(s,ctx,cmd,port(w)),a);
 assert.equal(must(reduceDefense(a.defense,ctx,{...cmd,receipt:true},port(a.wallet))).already,true);
 assert.equal(reduceDefense(a.defense,ctx,cmd,port(a.wallet)).code,'STALE');
 const loss=must(reduceDefense(s,ctx,{...cmd,facts:raidFact('lost')},port(w)));
 // APPROVED-DIFF 2026-12-28: the lost night keeps one record for the player's choice (retry or accept).
 assert.deepEqual(loss.defense,{...s,raid:{...s.raid,fall:loss.outcome.fall}});assert.deepEqual(loss.wallet,w);assert.equal(loss.outcome.fall.gone,G.lossFolk(d));
 assert.deepEqual(G.raidDue(flat(ctx,loss.defense,w)),G.raidDue(d));
 for(const kind of ['repair','campaign'])assert.equal(reduceDefense(s,ctx,{...cmd,facts:{...f,kind}},port(w)).code,'INVALID_RESULT');
 // Beating a night again draws one of the blueprints still missing.
 const w2=wallet({[C]:50000,[P]:1000,'blueprint:sandbag':1}),got=must(reduceDefense(s,ctx,{...cmd,rec:{},rolls:[0.1,0]},port(w2)));
 assert.equal(got.outcome.bp,'scope');assert.equal(got.drawsUsed,2);assert.equal(got.wallet.balances['blueprint:scope'],1);
});
test('M03 a night held by the automatic defence gives its blueprint like a direct win, and older automatic wins are made good once',()=>{
 const ctx=ctxAt(61),w=rich(),s=structuredClone(sync(ctx,w)),d=flat(ctx,s,w),due=G.raidDue(d),own=G.BLUEPRINTS[due.k-1].id;
 const run=(bal,rolls)=>must(reduceDefense(s,ctx,{type:'auto',c:due.c,k:due.k,rolls},port(wallet({[C]:100000,[P]:1000,...bal}))));
 const a=run({},[0,0.9,0.9]);
 assert.equal(a.outcome.won,true);assert.equal(a.outcome.bp,own);assert.equal(a.outcome.bp,G.raidReward(d,due.c,due.k).bp);
 assert.equal(a.wallet.balances['blueprint:'+own],1);assert.equal(a.drawsUsed,1);
 assert.equal(run({},[0.9999,0,0]).wallet.balances['blueprint:'+own]??0,0);
 const held={['blueprint:'+own]:1},missing=G.BLUEPRINTS.find(b=>b.id!==own).id,again=run(held,[0,0.1,0]);
 assert.equal(again.outcome.bp,missing);assert.equal(again.wallet.balances['blueprint:'+missing],1);assert.equal(again.drawsUsed,3);
 assert.equal(run(held,[0,0.9,0]).outcome.bp,'');
 // A save whose automatic win predates the rule: the next sync grants that night only, once.
 const old={...a.defense},fix=must(reduceDefense(old,ctx,{type:'sync-defense'},port(w)));
 assert.equal(fix.outcome.changed,true);assert.deepEqual(fix.changes.map(x=>[x.id,x.delta]),[['blueprint:'+own,1]]);
 assert.deepEqual(must(reduceDefense(fix.defense,ctx,{type:'sync-defense'},port(fix.wallet))).changes,[]);
});
test('M03 automatic defence charges the quoted price with the shown odds; a loss costs only that price',()=>{
 for(const [L,roll] of [[116,0],[116,0.9999],[61,0]]){
  const ctx=ctxAt(L),w=rich(),s=structuredClone(sync(ctx,w)),d=flat(ctx,s,w),due=G.raidDue(d);assert.ok(due);assert.equal(D.autoOpen(d),true);
  const cmd={type:'auto',c:due.c,k:due.k,rolls:[roll,0.2]},calc=D.autoCalc(d,due.c,due.k),won=roll<calc.p;
  const a=must(reduceDefense(s,ctx,cmd,port(w)));
  assert.deepEqual([a.outcome.p,a.outcome.R,a.outcome.won],[calc.p,calc.R,won]);
  const rw=won?D.sideReward(d,due.c,due.k,'auto'):{coin:0,parts:0,woke:0};
  assert.equal(a.wallet.balances[C],d.coins-D.autoCost(d)+rw.coin);assert.equal(a.wallet.balances[P],d.parts+rw.parts);
  assert.equal(a.defense.raid.done[due.L],won?'auto':undefined);assert.equal(a.defense.raid.woke,s.raid.woke+rw.woke);
  assert.deepEqual(a.defense.fort,s.fort);
  if(!won){ // the alarm stays: the same raid can be tried again, or its loss accepted (2026-12-28 user decision)
   assert.deepEqual(a.defense.guard,s.guard);const after=flat(ctx,a.defense,w);
   assert.deepEqual(G.raidDue(after),due);assert.equal(G.raidBlocks(after,due.c,1e3),true);
   assert.equal(must(reduceDefense(a.defense,ctx,{...cmd,rolls:[0,0.2]},port(w))).outcome.won,true);
  }
  assert.equal(reduceDefense(s,ctx,cmd,port(wallet())).ok,false);
  const noTower=structuredClone(s);noTower.fort.fac={};assert.equal(reduceDefense(noTower,ctx,cmd,port(w)).code,'BLOCKED');
 }
});
test('M03 chapter two: an accepted loss ends that night alone, the captain is kept, and a held night brings everyone home',()=>{
 const base=ctxAt(116),at=L=>({...base,progress:{...structuredClone(base.progress),endSeen:1,cyc:{2:{maxL:L}}},present:['bori']}),ctx=at(7),w=rich(),s=must(reduceDefense(sync(ctx,w),ctx,{type:'set-lead',id:'bori'},port(w))).defense;
 const d=flat(ctx,s,w),due=G.raidDue(d);assert.deepEqual([due.c,due.k],[2,1]);
 assert.equal(reduceDefense(s,{...ctx,present:[]},{type:'set-lead',id:'bori'},port(w)).code,'BLOCKED');
 const lost=must(reduceDefense(s,ctx,{type:'terminal',facts:{...raidFact('lost'),cycle:2,breach:13,breachLimit:13},receipt:false,rolls:[]},port(w))),f=lost.outcome.fall;
 assert.equal(f.gone,Math.round(townPop(d)*(G.LOSS.base+G.LOSS.breach)));
 for(const wrong of [{c:1},{k:2},{n:f.n+1}])assert.equal(reduceDefense(lost.defense,ctx,{type:'accept-loss',c:2,k:1,n:f.n,...wrong},port(w)).code,'STALE');
 const gave=must(reduceDefense(lost.defense,ctx,{type:'accept-loss',c:2,k:1,n:f.n},port(w)));
 assert.deepEqual(gave.changes,[]);assert.equal(gave.defense.raid.done[5],'lost');assert.equal(gave.defense.guard.lead,'bori');
 assert.equal(reduceDefense(gave.defense,ctx,{type:'accept-loss',c:2,k:1,n:f.n},port(w)).code,'STALE');
 const next=at(12),later=must(reduceDefense(gave.defense,next,{type:'sync-defense'},port(w))).defense,seen=flat(next,later,w);
 assert.deepEqual([G.raidDue(seen).c,G.raidDue(seen).k],[2,2]);assert.equal(later.raid.done[5],'lost');
 const won=must(reduceDefense(later,next,{type:'terminal',facts:{...raidFact(),cycle:2,k:2},receipt:false,rec:{},rolls:[.9]},port(w)));
 assert.equal(won.outcome.back,f.gone);assert.equal(G.goneFolk(flat(next,won.defense,w)),0);
 for(const bad of [{breach:-1},{breachLimit:1.5}])assert.equal(reduceDefense(s,ctx,{type:'terminal',facts:{...raidFact('lost'),cycle:2,...bad},receipt:false,rolls:[]},port(w)).code,'INVALID_RESULT');
});
test('M03 a squad sent to wait stays waiting through automatic defence; the shown chance is the one that rolls',()=>{
 // 2026-12-27: with places free, the automatic path refilled the team after the screen had shown the smaller team's chance.
 const base=ctxAt(116),ctx={...base,progress:{...structuredClone(base.progress),endSeen:1,cyc:{2:{maxL:7}}}},w=rich(),s=sync(ctx,w),out=x=>x.guard.units.filter(u=>u.out).map(u=>u.id);
 assert.equal(G.unitSlots(flat(ctx,s,w)),3);assert.equal(out(s).length,3);
 const one=must(reduceDefense(s,ctx,{type:'set-team',uids:[out(s)[0]]},port(w))).defense;
 const again=must(reduceDefense(one,ctx,{type:'sync-defense'},port(w)));assert.deepEqual(out(again.defense),out(one));assert.equal(again.outcome.changed,false);
 const d=flat(ctx,one,w),due=G.raidDue(d);assert.ok(due);const shown=D.autoCalc(d,due.c,due.k).p;
 assert.ok(shown<D.autoCalc(flat(ctx,s,w),due.c,due.k).p,'the fuller team has a better chance');
 const a=must(reduceDefense(one,ctx,{type:'auto',c:due.c,k:due.k,rolls:[0.9999,0]},port(w)));
 assert.equal(a.outcome.p,shown);assert.deepEqual(out(a.defense),out(one));
});
test('M03 facilities and squads grow on one price table: blueprint kept, stale and unpaid refused, also during an alarm',()=>{
 const ctx={...ctxAt(),progress:level(2,71)};const w=wallet({[C]:100000,[P]:1000,...Object.fromEntries(G.BLUEPRINTS.map(b=>['blueprint:'+b.id,1]))});
 const s=structuredClone(sync(ctx,w));assert.ok(G.raidDue(flat(ctx,s,w)));s.fort.fac={};
 const grow=(read,quote,command,from,to)=>{
  let t=structuredClone(s),money=w;
  for(let lv=from;lv<to;lv++){
   const expected=quote(flat(ctx,t,money)),cmd=command(t,lv);
   assert.equal(reduceDefense(t,ctx,cmd,port(wallet({[C]:100000,[P]:1000}))).ok,!expected.bp,'blueprint gate '+lv);
   assert.equal(reduceDefense(t,ctx,cmd,port(wallet({...w.balances,[C]:0}))).ok,false);
   const a=must(reduceDefense(t,ctx,cmd,port(money)));assert.equal(read(a.defense),lv+1);
   assert.equal(money.balances[C]-a.wallet.balances[C],expected.coin);assert.equal(money.balances[P]-a.wallet.balances[P],expected.parts);
   for(const b of G.BLUEPRINTS)assert.equal(a.wallet.balances['blueprint:'+b.id],1);
   assert.equal(reduceDefense(a.defense,ctx,cmd,port(money)).code,'STALE');
   t=a.defense;money=a.wallet;
  }
  assert.equal(quote(flat(ctx,t,money)),null);assert.equal(reduceDefense(t,ctx,command(t,to),port(money)).code,'BLOCKED');
 };
 for(const {id} of D.FACS)grow(x=>x.fort.fac[id],d=>D.facCost(d,id),(t,lv)=>({type:'build-facility',id,expectedLv:lv}),0,3);
 assert.equal(s.guard.units.length,G.CLASSES.length);
 for(const {id:uid} of s.guard.units){
  const unit=x=>x.guard.units.find(u=>u.id===uid);
  grow(x=>unit(x).grade,d=>D.squadCost(d,unit(d)),(t,lv)=>({type:'promote',uid,expectedGrade:lv}),1,3);
 }
});
test('M03 the guard grows with the village: a tenth of the residents, one gear step per two facility levels',()=>{
 const ctx=ctxAt(61),w=rich(),s=structuredClone(sync(ctx,w)),at=(stars,fac)=>{const d=flat(ctx,{...s,fort:{fac}},w);d.stars=Object.fromEntries(Array.from({length:60},(_,i)=>[i+1,stars]));return d;};
 const few=at(1,{}),many=at(3,{});
 for(const d of [few,many])assert.equal(G.guardN(d),Math.max(G.GUARD.min,Math.floor(townPop(d)/10)));
 assert.ok(G.guardN(many)>G.guardN(few));
 assert.deepEqual([{},{tower:1},{tower:1,bell:1},{tower:3,bell:2},Object.fromEntries(D.FACS.map(f=>[f.id,3]))].map(fac=>G.guardGear(at(2,fac))),[1,1,2,3,G.GUARD.gearMax]);
 const ready=G.guardReady(at(2,{tower:3,bell:1}));assert.deepEqual([ready.gun,ready.armor],[3,3]);
 // Everyone who walks in on a held night moves into the village: joined or not, and 70% of them when the guard was sent alone.
 for(const d of [few,many]){
  const due=G.raidDue(d),walked=planFolk(RAID.folk,{start:G.guardN(d),k:due.k,bossAt:30,spawnZ:36}).reduce((n,x)=>n+x.n,0);
  assert.equal(G.raidReward(d,due.c,due.k).woke,walked);assert.equal(D.sideReward(d,due.c,due.k,'auto').woke,Math.round(walked*.7));
 }
 // More squads than places: the chosen ones go. Too many, unknown or repeated names are refused.
 const g=s.guard,slots=G.unitSlots(few);assert.ok(g.units.length>slots);assert.equal(G.unitsOut(few).length,slots);
 const pick=g.units.slice(-slots).map(u=>u.id),a=must(reduceDefense(s,ctx,{type:'set-team',uids:pick},port(w)));
 assert.deepEqual(G.unitsOut(flat(ctx,a.defense,w)).map(u=>u.id),pick);assert.deepEqual(a.wallet,w);
 for(const uids of [g.units.map(u=>u.id),['u99'],[pick[0],pick[0]],null])assert.equal(reduceDefense(s,ctx,{type:'set-team',uids},port(w)).code,'BLOCKED');
});
test('M03 a save from the days of recruiting keeps its squads and facilities, and drops hurt soldiers and broken walls',()=>{
 const ctx=ctxAt(61),w=rich(),old={guard:{n:44,hurt:9,heal:2,gun:5,armor:4,kits:{},units:[{id:'u1',cls:'sniper',grade:5,lv:9,xp:200,kit:'scope',hurt:1},{id:'u2',cls:'engineer',grade:2,lv:3,xp:20,kit:'',hurt:0}],open:['sniper','engineer','heavy'],uid:2,train:4},
  raid:{c:1,done:{5:'direct',10:'lost'},rec:{},coin:[300],woke:7,pend:[{c:1,k:2}],news:[{k:2}]},fort:{fac:{tower:2,barricade:1},scar:['barricade'],sleep:4,fixed:{tower:1},gift:1}};
 const s=must(reduceDefense(old,ctx,{type:'sync-defense'},port(w))).defense;
 assert.deepEqual(s.fort,{fac:{tower:2,barricade:1},gift:1});assert.deepEqual(Object.keys(s.guard).sort(),['open','slots','uid','units']); // slots: APPROVED-DIFF 2026-12-27, the count of places already seen
 assert.deepEqual(s.guard.units.slice(0,3).map(u=>[u.cls,u.grade]),[['sniper',3],['engineer',2],['heavy',1]]);
 assert.ok(!('pend' in s.raid)&&!('news' in s.raid));assert.equal(s.raid.woke,7);
 assert.deepEqual(must(reduceDefense(s,ctx,{type:'sync-defense'},port(w))).defense,s,'one pass is enough');
});
