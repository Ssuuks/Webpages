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
const q=(s,ctx,w,pick={})=>defenseFacts(s,ctx,port(w),pick);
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


import {CLASSES,BLUEPRINTS,GUARD,raidReward} from '../../assets/guard.js';
import {DEF,KITS} from '../../assets/defense.js';
import {raidL,CARD} from '../../assets/core.js';
import {RELIC_IDS,RELICS} from '../../assets/roster.js';
import {planEndlessSettlement} from '../../assets/domain/settlement.js';
import {progressFacts} from '../../assets/domain/progress.js';
import {createRoster,reduceRoster,growthLimit,leaderPrice,ammoUnlocked} from '../../assets/domain/roster.js';
import {projectLoadout} from '../../assets/domain/loadout.js';
import {catalog,facts as rosterFacts} from '../ar-m02/fixtures.mjs';
import {createVillage,villageQuery,reduceVillage} from '../../assets/domain/village.js';
import {DECOS,LIFE} from '../../assets/deco.js';
import {shopItemId,kitId,blueprintId} from '../../assets/catalog/wallet-data.js';

test('B2 guard lifecycle: formation, all class unlocks, recruit cap, gear, training, promotion and kits',()=>{
 let w=wallet({[C]:100000,[P]:1000}),s=createDefense(),ctx=ctxAt(raidL(1)-1);
 const act=cmd=>{const a=ok(reduceDefense(s,ctx,cmd,port(w)));s=a.defense;w=a.wallet;return a;};
 act({type:'sync-defense'});assert.equal(s.guard,null);
 ctx=ctxAt(raidL(1));act({type:'sync-defense'});
 assert.equal(s.guard.n,GUARD.form.n);assert.equal(s.guard.gun,1);assert.equal(s.guard.armor,1);
 assert.equal(reduceDefense(s,ctx,{type:'hire-unit',id:'sniper'},port(w)).ok,false);
 for(let k=1;k<=6;k++){
   ctx=ctxAt(raidL(k));act({type:'sync-defense'});
   const due=q(s,ctx,w).due;assert.equal(due.k,k);
   act({type:'terminal',facts:{kind:'defense',runId:'guard-'+k,outcome:'won',fix:false,cycle:1,k,facilities:[]},receipt:false,rec:{},rolls:[0,0]});
   assert.deepEqual(s.guard.open,CLASSES.filter(x=>x.k<=k).map(x=>x.id));
 }
 ctx=ctxAt(61);act({type:'sync-defense'});
 ctx.town.mig=200;
 const cap=q(s,ctx,w).guardCap;
 for(let i=0;s.guard.n<cap&&i<100;i++)act({type:'recruit'});
 assert.equal(s.guard.n,cap);assert.equal(reduceDefense(s,ctx,{type:'recruit'},port(w)).ok,false);
 for(const id of ['gun','armor']){const before=s.guard[id];act({type:'gear',id});assert.equal(s.guard[id],before+1);}
 for(const x of CLASSES){
   const candidate=structuredClone(s);candidate.guard.units=[];
   const a=ok(reduceDefense(candidate,ctx,{type:'hire-unit',id:x.id},port(w)));
   assert.equal(a.defense.guard.units[0].cls,x.id);
 }
 const slots=q(s,ctx,w).unitSlots;
 for(let i=s.guard.units.length;i<slots;i++)act({type:'hire-unit',id:'sniper'});
 assert.equal(reduceDefense(s,ctx,{type:'hire-unit',id:'heavy'},port(w)).ok,false);
 const uid=s.guard.units[0].id;
 act({type:'train',uid});assert.equal(reduceDefense(s,ctx,{type:'train',uid},port(w)).ok,false);
 act({type:'promote',uid});ctx.town.day++;
 act({type:'train',uid});
 const knowledge=Object.fromEntries(BLUEPRINTS.map(b=>[blueprintId(b.id),1]));
 w=wallet({[C]:100000,[P]:1000,...knowledge});
 for(const k of KITS){
   act({type:'craft-kit',id:k.id});assert.equal(w.balances[kitId(k.id)],1);
   act({type:'equip-kit',uid,id:k.id});assert.equal(s.guard.units[0].kit,k.id);assert.equal(w.balances[kitId(k.id)],0);
   act({type:'equip-kit',uid,id:''});assert.equal(w.balances[kitId(k.id)],1);
   assert.equal(w.balances[blueprintId(k.id)],1);
 }
});
test('B2 hire gate, facility blueprint gate, magazine pricing and bell/infirmary permanent effects',()=>{
 const w=rich(),early=resolved(31,w);
 // Explicit live alert: resolved() normally removes it.
 const d=q(early.s,early.ctx,w).next;
 const at=ctxAt(31),s=structuredClone(ok(reduceDefense(createDefense(),at,{type:'sync-defense'},port(w))).defense);
 const due=q(s,at,w).due;
 assert.ok(due);assert.equal(q(s,at,w).hire,false);
 assert.equal(reduceDefense(s,at,{type:'hire',c:due.c,k:due.k},port(w)).ok,false);
 const end=ctxAt(61),es=structuredClone(ok(reduceDefense(createDefense(),end,{type:'sync-defense'},port(w))).defense);
 const e=q(es,end,w),hd=e.due;assert.equal(e.hire,true);
 const hire=ok(reduceDefense(es,end,{type:'hire',c:hd.c,k:hd.k},port(w)));
 assert.equal(hire.outcome.won,true);assert.equal(hire.outcome.coin,Math.round(2*e.base*DEF.reward.hire.coin));
 assert.equal(hire.wallet.balances[C],w.balances[C]-e.briefing.hireCost.coin+hire.outcome.coin);
 const rr=resolved(61,w);rr.s.fort.fac={barricade:1};
 assert.equal(reduceDefense(rr.s,rr.ctx,{type:'build-facility',id:'barricade',expectedLv:1},port(w)).ok,false);
 const bp=wallet({[C]:100000,[P]:1000,[blueprintId('barricade')]:1});
 const built=ok(reduceDefense(rr.s,rr.ctx,{type:'build-facility',id:'barricade',expectedLv:1},port(bp)));
 assert.equal(built.defense.fort.fac.barricade,2);assert.equal(built.wallet.balances[blueprintId('barricade')],1);
 const base=structuredClone(s);base.guard.n=10;base.guard.units=[];base.guard.hurt=0;base.guard.heal=0;base.fort.fac={tower:1};base.fort.scar=[];
 const mag=structuredClone(base);mag.fort.fac.magazine=1;
 const a=q(base,at,w,{ammo:2}),b=q(mag,at,w,{ammo:2});
 assert.equal(a.briefing.cons.ammo,1);assert.equal(b.briefing.cons.ammo,2);
 assert.equal(b.briefing.consCost.coin,2*Math.ceil(b.base*DEF.cons.ammo.b*(1-DEF.magazine.cut)));
 const low=state=>ok(reduceDefense(state,at,{type:'auto',c:due.c,k:due.k,pick:{},rolls:[0.999999,0]},port(w)));
 const bare=low(base);assert.equal(bare.outcome.won,false);assert.ok(bare.defense.fort.sleep>0);
 const helped=structuredClone(base);helped.fort.fac.bell=1;helped.fort.fac.infirmary=1;
 const loss=low(helped);assert.equal(loss.outcome.won,false);assert.equal(loss.outcome.loss.woke,'bell');
 assert.equal(loss.defense.fort.sleep,base.fort.sleep);
 const fact={kind:'defense',runId:'heal',outcome:'lost',fix:false,cycle:due.c,k:due.k,facilities:[]};
 const defeat=state=>ok(reduceDefense(state,at,{type:'terminal',facts:fact,receipt:false},port(w))).defense;
 assert.equal(defeat(base).guard.heal,2);assert.equal(defeat(helped).guard.heal,1);
});
test('B2 F19-03/F10-02: repeat endless settlement, high-water records and all king unlock thresholds',()=>{
 let p=structuredClone(createProgress());p.maxL=61;
 const activity={spGot:0,heroUses:0,spUp:0,flips:0};
 const settle=(n,peak,seconds,i)=>{
   const runId='b2-record-'+i,ledger=Array.from({length:n},(_,j)=>({id:runId+':boss:'+(j+1),runId,segment:j+1,grade:(j+1)%6===0?'super':'normal',coin:50,bonus:0,trimCoin:0,bankDelta:50,parts:0}));
   const facts={runId,kind:'endless',outcome:'lost',segment:n+1,bosses:n,kings:Math.floor(n/6),ledger,baseBossCoins:n*50,bank:n*50,parts:0,troops:{end:0,peak},kills:1,crateCoins:0,coinMultiplier:1,policy:{unl:progressFacts(p).endless.unl,flame:false},deck:{hero:null,supports:[]}};
   const a=ok(planEndlessSettlement(p,facts,{receipt:false,coinPct:0,settlementSeconds:seconds,bld:true,petOpen:true,activity}));
   assert.equal(ok(planEndlessSettlement(a.progress,facts,{receipt:true})).already,true);
   p=a.progress;return a.result;
 };
 assert.equal(progressFacts(p).endless.unl,1);
 settle(1,100,299,1);assert.equal(progressFacts(p).endless.unl,1);
 settle(2,200,300,2);assert.equal(progressFacts(p).endless.unl,Math.min(2,CARD.stageMax));
 settle(6,300,1200,3);assert.equal(progressFacts(p).endless.unl,Math.min(3,CARD.stageMax));
 for(let k=1;k<=6;k++){
   const f=progressFacts(p).endless;
   assert.equal(p.endless.kings,k);
   if(f.unl>=3)assert.deepEqual(f.relics,RELIC_IDS.filter(id=>RELICS[id].kings<=k));
   if(k<6)settle(6,150,600,k+3);
 }
 assert.equal(p.endless.best,6);assert.equal(p.endless.bestN,300);assert.equal(p.endless.bestT,1200);
 assert.equal(p.endless.runs,8);
 assert.equal(p.endless.m20,1);
 const q=structuredClone(p);q.cyc[2]={maxL:61,cur:60,stars:{},best:{},fails:{},roll:{}};
 assert.equal(progressFacts(q).endless.flame,true);
});
test('B2 growth and ammo rights: paid captain level, cap rejection, final-mode projection, star/chapter edges',()=>{
 let s=createRoster(),w=rich(),f=rosterFacts({maxLevel:61,endedCycles:2,cycle2MaxLevel:61,stars:180});
 const joined=ok(reduceRoster(catalog,s,f,{type:'join-progress',autoLead:true},port(w)));s=joined.roster;w=joined.wallet;
 const id='mate:mungchi';assert.equal(s.deck.lead,id);
 const before=w.balances[C],price=leaderPrice(catalog,s.members[id].level);
 const a=ok(reduceRoster(catalog,s,f,{type:'raise-lead',id},port(w)));
 assert.equal(a.roster.members[id].level,2);assert.equal(a.wallet.balances[C],before-price);
 const maxed=structuredClone(a.roster);maxed.members[id].level=growthLimit(catalog,f,'lead');maxed.upgrades.fire=30;
 assert.equal(reduceRoster(catalog,maxed,f,{type:'raise-lead',id},port(w)).code,'AT_CAP');
 const final=ok(reduceRoster(catalog,maxed,f,{type:'raise-final',id:'fire'},port(w)));
 assert.equal(projectLoadout(catalog,final.roster,f,{mode:'endless'}).final.fire,1);
 assert.equal(projectLoadout(catalog,final.roster,f,{mode:'campaign',level:3}).final,null);
 for(const d of catalog.list('roster-ammo')){
   const x=d.data;
   if(x.stars>0)assert.equal(ammoUnlocked(catalog,d.id,rosterFacts({stars:x.stars-1}),true),false);
   assert.equal(ammoUnlocked(catalog,d.id,rosterFacts({stars:x.stars}),true),true);
   if(x.endlessOnly)assert.equal(ammoUnlocked(catalog,d.id,f,false),false);
   if(x.chapter>0){
     assert.equal(ammoUnlocked(catalog,d.id,rosterFacts({cycle2MaxLevel:x.chapter*10+1}),true),true);
     if(x.stars>0)assert.equal(ammoUnlocked(catalog,d.id,rosterFacts({cycle2MaxLevel:x.chapter*10}),true),false);
   }
 }
});
test('B2 village: dawn cap, regional decor acquisition, life tiers and scar recovery projection',()=>{
 const w=rich(),state=createVillage(),ctx={progress:structuredClone(createProgress()),roster:createRoster(),defense:structuredClone(createDefense()),bond:{},receipt:false};
 const read=()=>villageQuery(state,ctx,port(w));
 assert.equal(read().dawn.mig,0);
 for(const n of [1,6,7,29,30,31,60]){
   ctx.progress.endless.best=n;
   const a=read();assert.equal(a.dawn.mig,Math.min(n,30)*10);
   assert.equal(a.population.dawn,a.dawn.mig);
   assert.equal(a.dawn.lands.filter(x=>x.loops>0).length,Math.min(n,6));
 }
 ctx.progress.maxL=61;ctx.progress.stars=Object.fromEntries(Array.from({length:60},(_,i)=>[i+1,3]));
 ctx.defense.raid.rec={5:{p:1,a:1,f:1}};
 ctx.roster=ok(reduceRoster(catalog,ctx.roster,rosterFacts({maxLevel:61,endedCycles:1,stars:180}),{type:'join-progress',autoLead:true},port(w))).roster;
 ctx.bond={mungchi:{p:100}};
 const a=read(),owned=new Set(a.decor.owned.map(x=>x.id));
 for(const x of DECOS.filter(x=>['base','star','sp','rec','gold'].includes(x.kind)))assert.ok(owned.has(x.id),x.id);
 assert.ok(owned.has('mate_mungchi'));
 assert.ok(a.joy.shops.every(x=>x.lv===3));assert.equal(a.joy.stage,3);
 const scar=LIFE[0].id;ctx.defense.fort.scar=[scar];
 assert.equal(read().joy.shops.find(x=>x.id===scar).lv,0);
 ctx.defense.fort.scar=[];assert.equal(read().joy.shops.find(x=>x.id===scar).lv,3);
 const buy={type:'buy-decor',id:'shop_bench',expectedCount:0};
 ctx.defense.raid.done={};
 assert.equal(reduceVillage(state,ctx,buy,port(w)).ok,false);
 ctx.defense.raid.done={60:'direct'};
 const bought=ok(reduceVillage(state,ctx,buy,port(w)));
 assert.equal(bought.steps.filter(x=>x.owner==='M04').length,2);
});

test('B2 F18-06/F10-02: second cycle chapter completion boundaries and final ending rights',()=>{
 const p=structuredClone(createProgress());p.maxL=61;
 const expected=[{unl:0,slots:0,ammo:[]},{unl:2,slots:2,ammo:[]},{unl:2,slots:2,ammo:['shock']},{unl:3,slots:2,ammo:['shock']},{unl:3,slots:2,ammo:['shock','acid']},{unl:3,slots:3,ammo:['shock','acid','cure']}];
 for(let chapter=1;chapter<=6;chapter++){
   for(const L of [chapter*10,chapter*10+1]){
     p.cyc[2]={maxL:L,cur:Math.min(L,60),stars:{},best:{},fails:{},roll:{}};
     const f=progressFacts(p),n=Math.min(5,Math.floor((L-1)/10));
     assert.deepEqual(f.chapters,expected[n]);
     assert.equal(f.endedCycles,L===61?2:1);
     assert.equal(f.maxCycle,L===61?3:2);
     assert.equal(f.endless.unl,Math.max(1,expected[n].unl));
     assert.equal(f.endless.flame,L===61);
     if(L===61)assert.deepEqual(f.endless.relics,RELIC_IDS);
   }
 }
});
