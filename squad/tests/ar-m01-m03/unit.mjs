import test from 'node:test';
import assert from 'node:assert/strict';
import {createProgress,progressFacts,reduceProgress} from '../../assets/domain/progress.js';
import {planCampaignSettlement,planEndlessSettlement,planEnding} from '../../assets/domain/settlement.js';
import {createDefense,defenseFacts,reduceDefense,defenseLaunchFacts} from '../../assets/domain/defense.js';
import {catalog,wallet,port,facts as rosterFacts} from '../ar-m02/fixtures.mjs';
import {createRoster,reduceRoster} from '../../assets/domain/roster.js';
import {planWalletChange} from '../../assets/domain/wallet.js';
import {defaults} from '../../assets/store.js';
import {starsFor,coinsFor,endlessCoins} from '../../assets/core.js';
import {runSig,lapPick,campaignParts} from '../../assets/mates.js';
import {CALL} from '../../assets/roster.js';
import * as G from '../../assets/guard.js';
import * as D from '../../assets/defense.js';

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
test('corrosion notification skips the C1 160-star milestone and fires once after C02-P03',()=>{
 const c1=level(1,54);
 c1.stars=Object.fromEntries(Array.from({length:53},(_,i)=>[i+1,3]));
 c1.ammoSeen=159;
 const before=must(planCampaignSettlement(c1,campaign(1,54),{...terms,support:true}));
 assert.ok(!before.result.newAmmo.includes('acid'));
 const c2=level(2,40);
 const fail=must(planCampaignSettlement(c2,campaign(2,40,'lost'),terms));
 assert.ok(!fail.result.newAmmo.includes('acid'));
 const win=must(planCampaignSettlement(c2,campaign(2,40),terms));
 assert.ok(win.result.newAmmo.includes('acid'));
 const replay=must(planCampaignSettlement(win.progress,{...campaign(2,40),runId:'c2-p03-repeat'},terms));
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
const legacy=(ctx,state,w)=>{
 const d={...defaults(),...structuredClone(ctx.progress),town:structuredClone(ctx.town),quest:structuredClone(ctx.quest),...structuredClone(state),coins:w.balances[C],parts:w.balances[P]};
 if(d.guard){d.guard.bp=Object.fromEntries(G.BLUEPRINTS.filter(b=>w.balances['blueprint:'+b.id]).map(b=>[b.id,1]));d.guard.kits=Object.fromEntries(D.KITS.filter(k=>w.balances['item:guard-kit:'+k.id]).map(k=>[k.id,w.balances['item:guard-kit:'+k.id]]));}
 return d;
};
const raidFact=(outcome='won',fix=false)=>({kind:fix?'repair':'defense',runId:'raid-1',outcome,fix,cycle:1,k:1,facilities:[{id:'barricade',index:0,scope:'town',state:'BROKEN'},{id:'barricade',index:1,scope:'run-only',state:'BROKEN'}]});
test('M03 alarm, settlement history and direct reward/defeat parity; battle damage is not permanent scar',()=>{
 const ctx=ctxAt(),w=rich(),s=sync(ctx,w),d=legacy(ctx,s,w);
 assert.deepEqual(defenseFacts(s,ctx,port(w)).due,G.raidDue(d));
 const f=raidFact(),cmd={type:'terminal',facts:f,receipt:false,rec:{p:1},rolls:[0.1,0.2],lead:'mungchi'};
 const a=must(reduceDefense(s,ctx,cmd,port(w))),rw=G.winRaid(d,1,1,{p:1},()=>0.1);
 assert.equal(a.outcome.coin,rw.coin);assert.equal(a.outcome.parts,rw.parts);assert.equal(a.outcome.bp,rw.bp);
 assert.equal(a.wallet.balances['blueprint:'+rw.bp],1);assert.equal(a.wallet.balances[C]-w.balances[C],rw.coin);
 assert.deepEqual(a.defense.fort.scar,[]);assert.ok(!('bp' in a.defense.guard));assert.ok(!('kits' in a.defense.guard));
 assert.deepEqual(reduceDefense(s,ctx,cmd,port(w)),a);
 assert.equal(must(reduceDefense(a.defense,ctx,{...cmd,receipt:true},port(a.wallet))).already,true);
 assert.equal(reduceDefense(a.defense,ctx,cmd,port(a.wallet)).code,'STALE');
 const loss=must(reduceDefense(s,ctx,{...cmd,facts:raidFact('lost')},port(w)));
 const old=legacy(ctx,s,w),h=G.loseRaid(old,D.hurtLess(old));
 assert.deepEqual(loss.outcome,h);assert.deepEqual(loss.defense.fort.scar,[]);
 assert.deepEqual(defenseFacts(loss.defense,ctx,port(w)).due,G.raidDue(old));
});
test('M03 auto / hire reward and failure cost parity with injected draws',()=>{
 for(const how of ['auto','hire'])for(const roll of [0,0.9999]){
  const ctx=ctxAt(116),w=rich(),s=structuredClone(sync(ctx,w));s.fort.fac.tower=1;s.fort.scar=s.fort.scar.filter(id=>id!=='tower');
  const d=legacy(ctx,s,w),due=G.raidDue(d);assert.ok(due);
  const cmd={type:how,c:due.c,k:due.k,pick:{guard:1},rolls:[roll,0.2]};
  const a=must(reduceDefense(s,ctx,cmd,port(w)));let i=0;
  const old=how==='auto'?D.autoDefend(d,cmd.pick,()=>cmd.rolls[i++]):D.hireDefend(d);
  assert.equal(old.ok,true);assert.equal(a.outcome.won,old.won);
  assert.equal(a.wallet.balances[C],d.coins);assert.equal(a.wallet.balances[P],d.parts);
  assert.deepEqual(a.defense.fort,d.fort);assert.deepEqual(a.defense.raid,d.raid);
  assert.equal(reduceDefense(s,ctx,cmd,port(wallet())).ok,false);
 }
});
test('M03 eight facility levels, dedicated slots, blueprint not spent, repair stale and failed costs',()=>{
 const ctx=ctxAt(61);let w=wallet({[C]:100000,[P]:1000,...Object.fromEntries(G.BLUEPRINTS.map(b=>['blueprint:'+b.id,1]))});
 let s=structuredClone(sync(ctx,w));let due=G.raidDue(legacy(ctx,s,w));
 s.raid.done[due.L]='direct';
 for(const id of D.FACS.map(f=>f.id)){
  // Isolated purchase vector for each of the eight facilities and all three levels.
  let t=structuredClone(s);t.fort.fac={};let money=w;
  for(let lv=0;lv<3;lv++){
   const d=legacy(ctx,t,money),expected=D.facCost(d,id);
   const a=must(reduceDefense(t,ctx,{type:'build-facility',id,expectedLv:lv},port(money)));
   assert.equal(a.defense.fort.fac[id],lv+1);
   assert.equal(money.balances[C]-a.wallet.balances[C],expected.coin);
   assert.equal(money.balances[P]-a.wallet.balances[P],expected.parts);
   for(const b of G.BLUEPRINTS)assert.equal(a.wallet.balances['blueprint:'+b.id],1);
   t=a.defense;money=a.wallet;
  }
  assert.equal(reduceDefense(t,ctx,{type:'build-facility',id,expectedLv:0},port(money)).code,'STALE');
 }
 s.fort.fac={barricade:1,tower:1};s.fort.scar=['barricade','tower'];s.fort.sleep=5;
 const r={type:'repair-pay',scar:'barricade',sleep:5};
 assert.equal(reduceDefense(s,ctx,r,port(wallet())).ok,false);
 const a=must(reduceDefense(s,ctx,r,port(w)));
 assert.deepEqual(a.defense.fort.scar,['tower']);assert.equal(a.defense.fort.sleep,0);
 assert.equal(reduceDefense(a.defense,ctx,r,port(a.wallet)).code,'STALE');
 const b=must(reduceDefense(s,ctx,{type:'terminal',facts:raidFact('won',true),receipt:false,scar:'barricade',sleep:5},port(w)));
 assert.deepEqual(b.defense.fort.scar,['tower']);assert.deepEqual(b.wallet,w);
});

test('M03 guard recruitment, gear, training, promotion and kit inventory preserve actual legacy policies',()=>{
 const ctx=ctxAt(61);ctx.town.day=7;
 let w=wallet({[C]:100000,[P]:1000,...Object.fromEntries(G.BLUEPRINTS.map(b=>['blueprint:'+b.id,1]))});
 let s=structuredClone(sync(ctx,w));
 s.guard.n=10;s.guard.gun=1;s.guard.armor=1;s.guard.units=[];s.guard.open=['sniper'];s.guard.uid=0;s.guard.hurt=0;s.guard.heal=0;
 const cases=[
  [{type:'recruit'},d=>G.buyRecruit(d)],
  [{type:'gear',id:'gun'},d=>G.buyGear(d,'gun')],
  [{type:'hire-unit',id:'sniper'},d=>G.hireUnit(d,'sniper')],
  [{type:'train',uid:'u1'},d=>D.trainUnit(d,'u1')],
  [{type:'promote',uid:'u1'},d=>G.promoteUnit(d,'u1')],
  [{type:'craft-kit',id:'scope'},d=>D.craftKit(d,'scope')],
  [{type:'equip-kit',uid:'u1',id:'scope'},d=>D.equipKit(d,'u1','scope')],
  [{type:'equip-kit',uid:'u1',id:''},d=>D.equipKit(d,'u1','')],
 ];
 // Use explicit rescued population to exercise recruit (guard cap).
 ctx.progress.stars=Object.fromEntries(Array.from({length:60},(_,i)=>[i+1,3]));
 for(const [cmd,oldFn] of cases){
  const old=legacy(ctx,s,w),before=structuredClone(s);
  const a=must(reduceDefense(s,ctx,cmd,port(w))),o=oldFn(old);assert.equal(o.ok,true,JSON.stringify(o));
  assert.deepEqual(s,before);
  assert.equal(a.wallet.balances[C],old.coins);assert.equal(a.wallet.balances[P],old.parts);
  for(const k of D.KITS)assert.equal(a.wallet.balances['item:guard-kit:'+k.id],old.guard.kits[k.id]??0);
  delete old.guard.kits;delete old.guard.bp;assert.deepEqual(a.defense.guard,old.guard);
  s=a.defense;w=a.wallet;
 }
});
test('M03 direct admission consumable cost, free repair, repeated-blueprint draw and healing',()=>{
 const ctx=ctxAt(),w=wallet({[C]:50000,[P]:1000,'blueprint:sandbag':1}),s=sync(ctx,w);
 const a=must(defenseLaunchFacts(s,ctx,port(w),{c:1,k:1,pick:{guard:1,ammo:1}}));
 const d=legacy(ctx,s,w),ro=D.raidOpts(d,1,1,{guard:1,ammo:1});
 assert.deepEqual(a.garrison,{...G.guardReady(d),...ro.opt,c:1,k:1});
 const pay=must(reduceDefense(s,ctx,{type:'direct-cons',c:1,k:1,pick:{guard:1,ammo:1}},port(w)));
 assert.equal(w.balances[C]-pay.wallet.balances[C],a.cost.coin);
 const terminal={type:'terminal',receipt:false,facts:raidFact(),rec:{},rolls:[0.1,0]};
 const got=must(reduceDefense(s,ctx,terminal,port(w)));
 assert.equal(got.outcome.bp,'scope');assert.equal(got.drawsUsed,2);
 assert.equal(got.wallet.balances['blueprint:sandbag'],1);assert.equal(got.wallet.balances['blueprint:scope'],1);
 const lose=must(reduceDefense(s,ctx,{...terminal,facts:raidFact('lost')},port(w)));
 const healed=must(reduceDefense(lose.defense,ctx,{type:'heal-sortie'},port(w)));
 assert.equal(healed.defense.guard.heal,Math.max(0,lose.defense.guard.heal-1));
 const repair=structuredClone(s);repair.fort.sleep=3;repair.fort.scar=['tower'];
 const fix=must(defenseLaunchFacts(repair,ctx,port(w),{c:1,k:1,fix:true,pick:{ammo:2}}));
 assert.deepEqual(fix.cost,{coin:0,parts:0});assert.deepEqual(fix.garrison,{...G.guardReady(legacy(ctx,repair,w)),c:1,k:1,fix:1});
 const loss=must(reduceDefense(repair,ctx,{type:'terminal',receipt:false,facts:raidFact('lost',true)},port(w)));
 assert.deepEqual(loss.defense,repair);assert.deepEqual(loss.wallet,w);
});

test('M03 briefing probability follows selected consumables, admission and actual auto result (L61)',()=>{
 const ctx=ctxAt(61),w=rich(),s=structuredClone(sync(ctx,w)),d=legacy(ctx,s,w);
 const due=G.raidDue(d);assert.ok(due);assert.equal(due.k,6);
 const before=structuredClone({ctx,s,w});
 const base=defenseFacts(s,ctx,port(w));
 const picked=defenseFacts(s,ctx,port(w),{guard:1});
 assert.deepEqual(base.odds,D.autoCalc(d,due.c,due.k,{}));
 assert.deepEqual(picked.odds,D.autoCalc(d,due.c,due.k,{guard:1}));
 assert.ok(picked.odds.p>base.odds.p);
 // Guarantee auto is open for comparison; the gift tower can be scarred in a fixture.
 s.fort.fac.tower=1;s.fort.scar=s.fort.scar.filter(id=>id!=='tower');
 const clean=legacy(ctx,s,w);
 for(const pick of [{},{guard:1},{ammo:9,flare:9},{guard:1,ammo:2,flare:1}]){
  const q=defenseFacts(s,ctx,port(w),pick),expected=D.autoCalc(clean,due.c,due.k,pick);
  assert.deepEqual(q.odds,expected);
  const a=must(defenseLaunchFacts(s,ctx,port(w),{c:due.c,k:due.k,pick}));
  assert.deepEqual(q.briefing.cons,a.cons);
  assert.deepEqual(q.briefing.consCost,a.cost);
  assert.equal(q.briefing.autoCost.coin,D.autoCost(clean)+a.cost.coin);
  assert.deepEqual(q.briefing.hireCost,{coin:D.hireCost(clean,due.k),parts:0});
  const actual=must(reduceDefense(s,ctx,{type:'auto',c:due.c,k:due.k,pick,rolls:[0,0]},port(w)));
  assert.equal(q.odds.p,actual.outcome.p);assert.equal(q.odds.R,actual.outcome.R);
  assert.deepEqual(q.odds.cons,actual.outcome.cons);
 }
 assert.deepEqual({ctx,w},{ctx:before.ctx,w:before.w});
 assert.deepEqual(base.odds,D.autoCalc(d,due.c,due.k,{}));
});
test('M03 briefing preserves legacy composition, mutations and scout/tower visibility without mutating sources',()=>{
 const ctx={...ctxAt(),progress:level(2,35)},w=rich(),s=structuredClone(sync(ctx,w));
 s.fort.fac.tower=1;s.fort.scar=[];
 s.guard.units=[{id:'u1',cls:'scout',grade:1,lv:1,xp:0,kit:'',hurt:0}];
 const check=(show,scoutOn)=>{
  const d=legacy(ctx,s,w),due=G.raidDue(d),before=structuredClone({s,ctx,w});
  const q=defenseFacts(s,ctx,port(w)),b=q.briefing;
  assert.deepEqual(b.info,G.raidInfo(due.c,due.k));
  assert.deepEqual(b.twist,D.raidTwistInfo(due.c,due.k));
  assert.deepEqual(b.scout,G.raidScout(d,due.c,due.k));
  assert.equal(b.scout.on,scoutOn);assert.equal(b.showPlan,show);
  assert.deepEqual(b.plan,show?b.info.plan.map(id=>({id,name:G.RAID_CHUNK_NAME[id]||id})):null);
  assert.ok(Object.isFrozen(b.info.plan)&&Object.isFrozen(b.scout.pats));
  assert.deepEqual({s,ctx,w},before);
  assert.deepEqual(defenseFacts(s,ctx,port(w)),q);
  // Query must not freeze the legacy scout cache / table arrays.
  assert.equal(Object.isFrozen(G.raidScout(d,due.c,due.k).pats),false);
 };
 check(true,true);
 s.guard.units[0].hurt=1;check(true,false);
 s.fort.scar=['tower'];check(false,false);
 s.guard.units[0].hurt=0;check(true,true);
 const due=G.raidDue(legacy(ctx,s,w));s.raid.done[due.L]='direct';
 const q=defenseFacts(s,ctx,port(w),{guard:1});
 assert.equal(q.due,null);assert.equal(q.odds,null);assert.equal(q.briefing,null);
});
