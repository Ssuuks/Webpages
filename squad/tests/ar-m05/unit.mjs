import test from 'node:test';
import assert from 'node:assert/strict';
import {createVillage,villageFacts,villageQuery,reduceVillage,questDecision,questFactsFromLegacy,questFactsFromBattle} from '../../assets/domain/village.js';
import {createProgress,progressFacts} from '../../assets/domain/progress.js';
import {createRoster,reduceRoster} from '../../assets/domain/roster.js';
import {createDefense} from '../../assets/domain/defense.js';
import {planCampaignSettlement,planEndlessSettlement} from '../../assets/domain/settlement.js';
import {planWalletChange} from '../../assets/domain/wallet.js';
import {catalog,wallet,port,facts} from '../ar-m02/fixtures.mjs';
import {defaults} from '../../assets/store.js';
import {prepareC02CampaignLevel} from '../../assets/mode/c02-campaign.js';
import {campaignSettlementFacts} from '../../assets/battle/campaign-session.js';
import {shopItemId,signalId} from '../../assets/catalog/wallet-data.js';
import * as T from '../../assets/town.js';
import * as D from '../../assets/deco.js';
import * as S from '../../assets/send.js';
import * as Q from '../../assets/quest.js';
import * as L from '../../assets/lab.js';
import {setPartsObserver} from '../../assets/playlog.js';

const C='currency:coins',P='currency:parts',B=shopItemId('shop_bench');
const cp=structuredClone;
const must=x=>{assert.equal(x.ok,true,JSON.stringify(x));return x;};
const stars=Object.fromEntries(Array.from({length:60},(_,i)=>[i+1,3]));
const cleared=Object.fromEntries(Array.from({length:12},(_,i)=>[(i+1)*5,'direct']));
function context({late=true,full=false}={}){
 const progress=cp(createProgress()),defense=cp(createDefense()),roster=cp(createRoster());
 if(late){
  progress.maxL=116;progress.cycle=2;progress.endSeen=1;
  progress.cyc[2]={maxL:full?61:31,cur:30,stars:full?stars:{},best:{},fails:{},roll:{}};
  progress.endless.best=6;
  if(full)progress.stars=cp(stars);
  defense.raid.c=2;defense.raid.done=cp(cleared);
 }
 for(const id of ['mungchi','bori','nabi','fox'])
  roster.members['mate:'+id]={level:1,star:1,resonance:0};
 roster.deck.lead='mate:mungchi';roster.deck.support=['mate:bori'];
 return {progress,roster,defense,bond:{},receipt:false};
}
function old(state,ctx,w){
 const d={...defaults(),...cp(ctx.progress),...cp(ctx.defense),...cp(state)};
 d.town.buy=Object.fromEntries(D.DECOS.filter(x=>x.kind==='shop').map(x=>[x.id,port(w).balance(shopItemId(x.id))]));
 d.send=state.send.map(x=>({...x,id:x.id.slice(5)}));
 d.coins=port(w).balance(C);d.parts=port(w).balance(P);
 d.mates=Object.fromEntries(Object.entries(ctx.roster.members).map(([id,m])=>[id.slice(5),{lv:m.level,star:m.star,res:m.resonance,sig:port(w).balance(signalId(id.slice(5)))}]));
 d.deck={lead:ctx.roster.deck.lead?.slice(5)??'',sup:ctx.roster.deck.support.map(x=>x.slice(5))};d.bond=cp(ctx.bond);
 return d;
}
function apply(state,ctx,w,cmd){
 const out=must(reduceVillage(state,ctx,cmd,port(w)));
 state=out.village;const events=[...out.events];
 for(const step of out.steps){
  if(step.owner==='M04')w=must(planWalletChange(catalog,w,step.command.changes)).state;
  if(step.owner==='M02'){
   const v=villageFacts(state);
   const a=must(reduceRoster(catalog,ctx.roster,facts({...progressFacts(ctx.progress),day:v.day,radioDecor:v.radioDecor,away:v.away}),step.command,port(w)));
   w=a.wallet;ctx={...ctx,roster:a.roster};
  }
  if(step.owner==='M05'){
   const a=must(reduceVillage(state,ctx,step.command,port(w)));
   state=a.village;events.push(...a.events);
  }
 }
 return {state,ctx,w,out,events};
}
const day=(state,id='run')=>({type:'advance-day',mode:'campaign',expectedDay:state.town.day,runId:id});
const campaign=(L,questFacts,extra={})=>({type:'campaign-finished',runId:'q'+L,paid:true,won:true,cycle:2,L,prevStars:0,lead:'mate:mungchi',supports:['mate:bori'],questFacts,...extra});
const native={rocketCrates:1,heroUses:2,specialKills:3,specialBossDamage:10,companionBossDamage:10,teamBossShare:.2,drums:2,walls:2,specialUp:2,healed:5,gateGain:20,lossesByCause:{},peak:100};
const perfect={questFacts:native,squad:{n:100,peak:100,sp:[1,2,3]},stats:{kills:30,kb:{drum:3},lostBy:{},flips:4,crates:4,luck:[0,0,1,1],treasure:1}};
test('M05 population, rescue, progression, day phase, decoration, research and service query match legacy',()=>{
 for(const ctx of [context({late:false}),context(),context({full:true})]){
  const w=wallet({[C]:10000,[P]:20,[B]:2});
  for(let i=0;i<8;i++){
   const state=cp(createVillage());state.town.day=i;state.town.mig=3;state.quest={1:1,2:1};
   state.town.place.depot=['shop_bench'];const d=old(state,ctx,w),before=cp({state,ctx,w});
   const a=villageQuery(state,ctx,port(w),{cycle:2,level:1});
   assert.deepEqual(a.population,T.townPopInfo(d));
   assert.deepEqual(a.stage,T.townStageInfo(d));assert.deepEqual(a.nextStage,T.nextStage(d));
   assert.deepEqual(a.phase,T.dayPhase(d));assert.deepEqual(a.joy,D.joyInfo(d));
   assert.deepEqual(a.decor,D.decoInfo(d));assert.deepEqual(a.dawn,D.dawnMap(d));
   assert.deepEqual(a.dispatch,S.sendInfo(d));assert.deepEqual(a.quest,Q.questInfo(d,2,1));
   assert.deepEqual(a.research,L.labInfo(d));assert.deepEqual(a.labOpt,L.labOpt(d));
   assert.equal(a.joyPct,D.coinPct(d));assert.deepEqual({state,ctx,w},before);
  }
 }
});
test('M05 decoration shop wallet owner, slots, quantity, stale purchase, invalid target, shortage and replay',()=>{
 let state=createVillage(),ctx=context(),w=wallet({[C]:3000});
 const buy={type:'buy-decor',id:'shop_bench',expectedCount:0};
 const b=apply(state,ctx,w,buy);state=b.state;w=b.w;
 assert.equal(port(w).balance(C),2200);assert.equal(port(w).balance(B),1);
 assert.equal(state.town.buy,undefined);assert.deepEqual(b.out.steps.map(x=>x.owner),['M04','M04']);
 const before=cp({state,ctx,w});
 for(const cmd of [buy,{type:'place-decor',id:'no',building:'depot'},{type:'place-decor',id:'shop_bench',building:'__proto__'}])
   assert.equal(reduceVillage(state,ctx,cmd,port(w)).ok,false);
 assert.deepEqual({state,ctx,w},before);
 let a=apply(state,ctx,w,{type:'place-decor',id:'shop_bench',building:'depot'});
 assert.deepEqual(a.state.town.place.depot,['shop_bench']);assert.equal(villageQuery(a.state,ctx,port(w)).joyPct,D.coinPct(old(a.state,ctx,w)));
 assert.equal(reduceVillage(a.state,ctx,{type:'place-decor',id:'shop_bench',building:'plaza'},port(w)).ok,false);
 assert.equal(reduceVillage(a.state,ctx,{type:'unplace-decor',building:'depot',index:0,expectedId:'shop_flower'},port(w)).ok,false);
 a=apply(a.state,ctx,w,{type:'unplace-decor',building:'depot',index:0,expectedId:'shop_bench'});
 assert.deepEqual(a.state.town.place.depot,[]);
 assert.equal(reduceVillage(createVillage(),ctx,buy,port(wallet({[C]:799}))).ok,false);
 assert.equal(reduceVillage(createVillage(),ctx,buy,port(wallet({[C]:10000,[B]:3}))).ok,false);
 assert.equal(reduceVillage(createVillage(),context({late:false}),buy,port(w)).ok,false);
 assert.equal(reduceVillage(state,{...ctx,receipt:true},buy,port(w)).already,true);
 const big=apply(createVillage(),ctx,wallet({[C]:2**32}),buy);
 assert.equal(port(big.w).balance(C),2**32-800);
});
test('M05 dispatch deterministic return, actual M02/M04 grants, away restriction and no observer side effect',()=>{
 let state=cp(createVillage()),ctx=context(),w=wallet({[C]:1000,[P]:10});
 state.town.day=4;
 assert.equal(reduceVillage(state,ctx,{type:'dispatch',id:'mate:mungchi',to:0},port(w)).ok,false);
 assert.equal(reduceVillage(state,ctx,{type:'dispatch',id:'mate:bori',to:0},port(w)).ok,false);
 const start=apply(state,ctx,w,{type:'dispatch',id:'mate:nabi',to:0});state=start.state;
 assert.deepEqual(villageFacts(state).away,['mate:nabi']);assert.equal(state.send[0].back,7);
 assert.equal(reduceVillage(state,ctx,{type:'dispatch',id:'mate:nabi',to:0},port(w)).ok,false);
 const vf=villageFacts(state);
 const blocked=reduceRoster(catalog,ctx.roster,facts({...progressFacts(ctx.progress),away:vf.away}),{type:'set-lead',id:'mate:nabi'},port(w));
 assert.equal(blocked.ok,false);
 let d=old(state,ctx,w);const expected=[];
 d.town.day=7;S.daySend(d,expected);assert.equal(expected.length,1);
 let observed=0;setPartsObserver(()=>observed++);
 try{
  for(let i=5;i<=7;i++){
   const a=apply(state,ctx,w,day(state,'r'+i));state=a.state;ctx=a.ctx;w=a.w;
   assert.equal(state.town.day,i);assert.equal(state.send.length,i<7?1:0);
   if(i===7){
    assert.deepEqual(a.out.events.filter(e=>e.type==='VillageNotice').map(e=>e.item),expected);
    const owners=a.out.steps.filter(s=>['M02','M04'].includes(s.owner)).map(s=>s.owner);
    assert.deepEqual(owners,expected[0].parts?['M04','M02','M04']:['M04','M02']);
   }
  }
 }finally{setPartsObserver(null);}
 assert.equal(observed,0);assert.equal(port(w).balance(C),d.coins);
 assert.equal(port(w).balance(P),d.parts);assert.equal(port(w).balance(signalId('nabi')),d.mates.nabi.sig);
 assert.deepEqual(villageFacts(state).away,[]);assert.deepEqual(state.town.found,d.town.found);
 assert.equal(ctx.roster.firstSignal['mate:nabi'],true);
 assert.equal(reduceVillage(state,ctx,{type:'advance-day',mode:'campaign',expectedDay:6,runId:'r7'},port(w)).ok,false);
});
test('M05 festival and migration preserve day order, cap, raid wait, and overflow rollback',()=>{
 const ctx=context({full:true});
 const stock=Object.fromEntries(D.DECOS.filter(x=>x.kind==='shop').map(x=>[shopItemId(x.id),3]));
 const w=wallet({[C]:1000,...stock});
 const state=cp(createVillage());state.town.day=3;state.town.mig=199;
 const d=old(state,ctx,w),news=[];T.bumpDay(d);D.dayDeco(d,news);
 assert.equal(D.joyStage(d),3);
 const a=apply(state,ctx,w,day(state));
 assert.equal(a.state.town.mig,d.town.mig);assert.equal(a.state.town.fest,d.town.fest);
 assert.equal(port(a.w).balance(P),d.parts);assert.deepEqual(a.out.events.filter(e=>e.type==='VillageNotice').map(e=>e.item),news);
 assert.equal(a.out.steps[0].command.type,'heal-sortie');
 const b=reduceVillage(state,ctx,day(state),port(wallet({...stock,[P]:Number.MAX_SAFE_INTEGER})));
 assert.equal(b.ok,false);assert.equal(state.town.day,3);assert.equal(state.town.mig,199);
 const urgent=cp(ctx);urgent.defense.raid.done={};
 const m=cp(state);m.town.mig=0;const wait=apply(m,urgent,w,day(m));assert.equal(wait.state.town.wait,2);
 const resolved=apply(wait.state,ctx,wait.w,{type:'DefenseVillageResult',runId:'raid',won:true,lead:'mungchi'});
 assert.equal(resolved.state.town.wait,0);assert.equal(resolved.state.town.mig,2);
 assert.equal(resolved.out.steps[0].command.type,'defense-completed');
});
test('M05 all 60 approved quest predicates use complete terminal facts and reject missing metrics',()=>{
 const ctx=context({full:true}),state=createVillage(),w=wallet();
 assert.equal(Object.keys(Q.QUESTS).length,60);
 const types=new Set(['keep','kills','sp','flip','crate','treasure','luck','loss','bossLoss','metric']);
 for(const [key,q] of Object.entries(Q.QUESTS)){
  const L=+key;assert.ok(types.has(q.t));
  if(q.t==='metric'&&['drums','walls'].includes(q.key)){
   const lv=prepareC02CampaignLevel(L),kinds=q.key==='drums'?['drum','roll']:['wall','door','shutter'];
   assert.ok(lv.props.some(p=>kinds.includes(p.kind))||(q.key==='drums'&&lv.foes.some(f=>f.kind==='rolling-drum')),'L'+L+' target exists');
  }
  for(const s of [perfect,{questFacts:{...Object.fromEntries(Object.keys(native).filter(k=>!['lossesByCause','peak'].includes(k)).map(k=>[k,0])),peak:100,lossesByCause:{saw:1,prop:1,bomb:1,drum:1,fire:1,mole:1,mine:1,boss:11}},squad:{n:1,peak:100,sp:[]},stats:{kills:0,kb:{},lostBy:Object.fromEntries((q.causes??[]).map(c=>[c+':sub',1])),flips:0,crates:0,treasure:0,luck:[0,0,0,0]}}]){
   const a=questDecision(state,ctx,campaign(L,questFactsFromLegacy(s)),port(w));
   assert.deepEqual(a,{ok:true,earned:!!Q.questDone(q,s)});assert.equal(a.earned,s===perfect,'L'+L+' positive/negative boundary');
  }
  assert.equal(questDecision(state,ctx,campaign(L,{}),port(w)).code,'MISSING_QUEST_FACTS');
 }
 const a=apply(state,ctx,w,campaign(1,questFactsFromLegacy(perfect)));
 assert.equal(a.state.quest[1],1);assert.equal(villageFacts(a.state).notes,1);
 assert.deepEqual(a.out.steps.slice(0,3).map(s=>s.command.type),['init-camp','sortie-completed','quest-completed']);
 assert.equal(must(reduceVillage(a.state,ctx,campaign(1,{}),port(w))).outcome.questEarned,false);
 assert.equal(must(reduceVillage(state,{...ctx,receipt:true},campaign(1,{}),port(w))).steps.length,0);
 const board=cp(ctx);board.progress.cyc[2].maxL=5;board.defense.raid.done={};
 const f=questFactsFromLegacy(perfect);
 assert.equal(questDecision(state,board,campaign(4,f),port(w)).earned,true);
 assert.equal(questDecision(state,board,campaign(4,f,{prevStars:1}),port(w)).earned,false);
 board.defense.fort.scar=['quests'];
 assert.equal(questDecision(state,board,campaign(4,f),port(w)).earned,false);
});
test('M05 native terminal fact projection, G01 settlement and M01 command',()=>{
 const result={runId:'q27',mode:{kind:'learning',cycle:2,level:27,tag:'normal'},outcome:'won',
   troops:{end:10,peak:20,healed:3,byCause:{gate:{lost:0,gained:12},boss:{lost:2}}},
   kills:{byDef:{'bfoe:grunt':15,'bboss:desert':1,'bprop:drum':1,'bprop:wall':2}},
   contributions:{byRole:{squad:{'bboss:desert':90},'special:저격수':{'bboss:desert':5},'hero:뭉치':{'bboss:desert':5}}},
   specials:[{},{}],stats:{kills:{'special:저격수':{'bfoe:grunt':2}},activity:{flips:3,spUp:1},rewards:[{key:'a',claimed:true},{key:'b',claimed:true},{key:'c',claimed:true}]}};
 const data={a:{type:'lucky',size:2,treasure:true},b:{type:'lucky',size:1,treasure:false},c:{type:'men'}};
 const f=questFactsFromBattle(result,key=>data[key],{heroUses:2});
 assert.deepEqual(f,{end:10,peak:20,specials:2,flips:3,crates:3,luck:[0,1,1,0],treasure:1,kills:15,rocketCrates:0,heroUses:2,specialUp:1,healed:3,gateGain:12,drums:1,walls:2,specialKills:2,specialBossDamage:5,companionBossDamage:5,teamBossShare:.1,lossesByCause:{gate:0,boss:2}});
 const state=createVillage(),ctx=context({full:true}),w=wallet();
 for(const [L,key,pass,fail] of [[17,'specialKills',1,0],[20,'heroUses',1,0],[26,'walls',1,0],[32,'rocketCrates',1,0],[45,'healed',1,0],[50,'companionBossDamage',1,0],[52,'gateGain',10,9],[55,'heroUses',2,1]]){
   assert.equal(questDecision(state,ctx,campaign(L,{...f,[key]:pass}),port(w)).earned,true);
   assert.equal(questDecision(state,ctx,campaign(L,{...f,[key]:fail}),port(w)).earned,false);
   assert.equal(questDecision(state,ctx,campaign(L,{...f,[key]:undefined}),port(w)).ok,false);
 }
 for(const [key,pass,fail] of [['specialBossDamage',1,0],['drums',1,0],['teamBossShare',.05,.049]])
   assert.deepEqual([pass,fail].map(v=>Q.questDone({t:'metric',key,n:pass},{questFacts:{...f,[key]:v}})),[true,false],key);
 assert.equal(questDecision(state,ctx,campaign(30,f),port(w)).earned,true);
 assert.equal(questDecision(state,ctx,campaign(30,{...f,lossesByCause:{boss:2,'boss-clash':1}}),port(w)).earned,false);
 const terminal=campaignSettlementFacts(result,data,{heroUses:2});assert.deepEqual(terminal.questFacts,f);
 const m01=must(planCampaignSettlement(ctx.progress,terminal,{receipt:false,par:10,support:false,coinPct:0,joyPct:0,coinMultiplier:1,activity:{spGot:2,heroUses:2,spUp:1,flips:3},deck:['mungchi','bori'],runLead:'mungchi',currentLead:'mungchi',anyInput:true}));
 assert.deepEqual(m01.steps.find(s=>s.owner==='M05').command.questFacts,f);
 // L32: actual rocket crate receipt, not a special acquisition/upgrade or a starting rocket.
 const level=prepareC02CampaignLevel(32);
 const boxes=level.props.filter(p=>p.reward?.type==='unit'&&p.reward.k==='rocket');
 assert.equal(boxes.length,1);
 const rocket={...result,specials:[],stats:{...result.stats,activity:{flips:0,spUp:0,spGot:1},rewards:[{key:'rocket',claimed:true}]}};
 const index={rocket:{type:'unit',k:'rocket'}};
 const opened=questFactsFromBattle(rocket,k=>index[k]);
 assert.equal(opened.rocketCrates,1);
 assert.equal(questDecision(state,ctx,campaign(32,opened),port(w)).earned,true);
 for(const other of [{...rocket,stats:{...rocket.stats,rewards:[]},specials:[{kind:'bspecial:rocket'}]},{...rocket,stats:{...rocket.stats,rewards:[{key:'rocket',claimed:false}]} }]){
   assert.equal(questDecision(state,ctx,campaign(32,questFactsFromBattle(other,k=>index[k])),port(w)).earned,false);
 }
 assert.equal(questDecision(state,ctx,campaign(32,questFactsFromBattle(rocket,()=>({type:'unit',k:'sniper'}))),port(w)).earned,false);
 assert.equal(questDecision(state,ctx,campaign(32,opened,{won:false}),port(w)).earned,false);
 delete data.a.treasure;assert.equal(questFactsFromBattle(result,key=>data[key]).treasure,undefined);
});
test('M05 research unlock/notes/choice, free switch, rounding, M02 signals and duplicate receipt',()=>{
 const normal=context();
 const ctx={...normal,progress:{...normal.progress,cyc:{...normal.progress.cyc,2:{...normal.progress.cyc[2],maxL:81}}}},w=wallet(),state=cp(createVillage());
 state.quest=Object.fromEntries(Array.from({length:55},(_,i)=>[i+1,1]));
 assert.equal(reduceVillage(createVillage(),ctx,{type:'choose-research',row:5,id:'coin'},port(w)).ok,false);
 assert.equal(reduceVillage(state,ctx,{type:'choose-research',row:0,id:'coin'},port(w)).ok,false);
 // Clearing L75 is not enough; the L76 clear opens it together with its scene.
 assert.equal(reduceVillage(state,{...ctx,progress:{...ctx.progress,cyc:{...ctx.progress.cyc,2:{...ctx.progress.cyc[2],maxL:80}}}},{type:'choose-research',row:0,id:'card4'},port(w)).ok,false);
 let a=apply(state,ctx,w,{type:'choose-research',row:0,id:'card4'});
 assert.deepEqual(villageQuery(a.state,ctx,port(w)).labOpt,['card4']);
 a=apply(a.state,ctx,w,{type:'choose-research',row:5,id:'coin'});
 const cmd={type:'endless-finished',runId:'endless',paid:true,coins:1001,lead:'mate:mungchi',supports:['mate:bori']};
 let out=apply(a.state,ctx,w,cmd);
 assert.equal(port(out.w).balance(C),200);assert.equal(out.out.steps[1].reason,'research-coin');
 assert.equal(must(reduceVillage(a.state,{...ctx,receipt:true},cmd,port(out.w))).steps.length,0);
 a=apply(a.state,ctx,w,{type:'choose-research',row:5,id:'sig'});
 out=apply(a.state,ctx,w,cmd);
 assert.equal(port(out.w).balance(signalId('mungchi')),2);
 assert.equal(port(out.w).balance(signalId('bori')),2);
 assert.equal(port(out.w).balance(C),0);
});
test('M05 relation and notice ownership, new bond decor sync once without a notice',()=>{
 const ctx=context({late:false}),w=wallet();
 const a=apply(createVillage(),ctx,w,{type:'boot-village'});
 const b=apply(a.state,{...ctx,bond:{mungchi:{p:10}}},w,{type:'after-talk'});
 assert.equal(b.state.town.got.mate_mungchi,1);assert.equal(b.events.some(e=>e.type==='VillageNotice'),false);
 const c=apply(b.state,{...ctx,bond:{mungchi:{p:10}}},w,{type:'after-talk'});
 assert.equal(c.events.length,0);
 assert.equal(c.state.town.news,undefined);assert.equal(c.state.bond,undefined);
});
