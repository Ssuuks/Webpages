/* 방어선 돌파와 진 뒤의 두 갈래(2026-12-28 사용자 결정, work/defense-remaster/RESCUE-JOIN.md '막지 못한 밤').
   실제 방어전 판과 실제 앱 명령 · 저장소로 본다. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {RAID,BOSS_GAP,buildRaid,newRaid,raidRow,raidL} from '../../assets/core.js';
import {biomeOf} from '../../assets/roster.js';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {createRaidSession} from '../../assets/battle/raid-session.js';
import {syncCampaignView} from '../../assets/battle/campaign-view.js';
import {breachLimit} from '../../assets/mode/defense.js';
import {LOSS,GUARD,raidDue,raidBlocks,raidFall,guardN,guardLead,goneFolk,rescueCost,lossFolk,baseB,blueprintFrom,BLUEPRINTS} from '../../assets/guard.js';
import {autoCost,autoCalc} from '../../assets/defense.js';
import {townPop} from '../../assets/town.js';
import {boot,createMemoryAdapter,battleActive,campaignFacts,campaignCtx} from '../ar-a01/fixtures.mjs';

const content=await createProductBattleContent();
const LIMIT=(k,c)=>breachLimit(RAID.breach,buildRaid(k,c).foes.length);
/** 한 판을 끝까지. at(screen) = 갈 자리. */
function play({k,c=1,size=1,folk=true},at,seen=()=>{}){
  const row=raidRow(c,k),level=buildRaid(k,c);
  const screen=newRaid({k,c,n:Math.round(row.n*size),gun:row.gun,armor:row.armor,units:row.units,lead:{id:'mungchi',lv:3},fixedFront:true});
  if(!folk)screen.raid.front.folk=[];
  const b=createRaidSession({content,level,screen,runId:'loss',biome:biomeOf(level.L).id,bossGap:BOSS_GAP,armorPerLevel:RAID.armor});
  for(let i=0;i<60*150&&!b.result();i++){syncCampaignView(screen,b,{events:i>0});seen(screen,b);b.step({tx:at(screen),skill:false});}
  syncCampaignView(screen,b,{events:true});seen(screen,b);
  return {r:b.result(),b,screen};
}
/* 적을 피해 다니기만 한다 */
const dodge=s=>{const near=s.foes.filter(f=>f.z>-2&&f.z<12);let best=0,score=-1;
  for(let x=-4.4;x<=4.4;x+=.4){const d=Math.min(9,...near.map(f=>Math.abs(f.x-x)+f.z*.3))-Math.abs(x-s.squad.x)*.1;if(d>score){score=d;best=x;}}return best;};

test('방어선을 넘은 적은 한 번씩만 세고, 부딪친 적은 돌파가 아니다',()=>{
  let seen=0;const through=new Set();
  const {r,b,screen}=play({k:8},dodge,s=>{
    for(const e of s.ev)if(e.t==='breach'){seen++;assert.equal(e.n,seen);assert.equal(e.limit,LIMIT(8,1));}
    for(const f of s.foes)if(f.z<-s.raid.front.passed)through.add(f.id);
  });
  assert.equal(r.outcome,'lost');assert.equal(r.cause,'breach');
  assert.equal(r.breach,seen);assert.equal(through.size,seen,'선을 넘어 보인 적과 센 적이 같다');
  assert.ok(r.troops.end>0,'병력이 남아도 방어선이 뚫리면 진다');
  assert.equal(screen.cause,'breach');
  const f=b.settlementFacts();assert.deepEqual([f.breach,f.breachLimit],[r.breach,LIMIT(8,1)]);
});

test('부딪쳐 잃은 병력과 돌파는 따로다: 가운데 서서 다 맞으면 돌파 없이 병력으로 진다',()=>{
  const {r}=play({k:8,size:.5},()=>0);
  assert.equal(r.outcome,'lost');assert.equal(r.cause,'wipe');assert.equal(r.breach,0);
  assert.ok(r.troops.byCause.foe.lost>0);
});

test('홀린 주민은 마을로 들어가도 돌파로 세지 않는다',()=>{
  const away=s=>{const g=(s.folk??[]).filter(g=>g.state==='walk').sort((a,b)=>a.z-b.z)[0];return g?-Math.sign(g.x)*3.5:0;};
  const {r,screen}=play({k:1,size:3},away);
  assert.ok(screen.folk.some(g=>g.state==='home'),'주민이 마을로 들어갔다');
  assert.equal(r.outcome,'won');assert.equal(r.breach,0);
});

test('같은 조작이면 돌파 수와 결과가 같고, 방어선은 방어전에만 있다',()=>{
  const a=play({k:3},dodge).r,b=play({k:3},dodge).r;
  assert.deepEqual([a.outcome,a.breach,a.troops],[b.outcome,b.breach,b.troops]);
  for(const c of [1,2])for(let k=1;k<=12;k++){
    // APPROVED-DIFF 2026-12-28 (CD-BAL §3.28): chapter 2 splits plain foes into 무리 좀비, so the limit follows the bodies that really come.
    const front=newRaid({k,c,n:50,gun:1,armor:1,fixedFront:true}).raid.front,wave=front.pending.length,limit=front.breachLimit;
    assert.equal(limit,breachLimit(RAID.breach,wave));if(c===1)assert.equal(limit,LIMIT(k,c));assert.ok(limit>=RAID.breach.min&&limit<wave/2,`${c}-${k} ${limit}/${wave}`);
  }
});

/* ---------- 앱: 실제 명령과 저장소 ---------- */
const ok=r=>{assert.equal(r.ok,true,JSON.stringify(r));return r;};
async function climb(app,to){
  for(let L=(app.view().maxL|0);L<=to;L++){
    const runId='climb-'+L;
    ok(await app.dispatch({type:'run.launch',runId,source:'campaign',mode:'campaign',active:battleActive(runId),day:{expectedDay:app.game().village.town.day}}));
    ok(await app.settle({runId,source:'campaign',payload:{type:'campaign',facts:campaignFacts(runId,{L}),ctx:campaignCtx}}));
  }
}
const M03=(app,command,extra={})=>app.dispatch({type:'owner',owner:'M03',command,...extra});
let runs=0;
const finish=(app,outcome,over={})=>{const {c,k}=raidDue(app.view()),runId='loss-raid-'+(++runs);
  return app.dispatch({type:'defense.terminal',cmdId:'raid:'+runId,lineage:app.lineage,rec:{},lead:'mungchi',rolls:[.9,.1],result:{},
    facts:{runId,kind:'defense',cycle:c,k,facilities:[],outcome,breach:3,breachLimit:13,...over}});};
const take=(app,f=raidFall(app.view()))=>M03(app,{type:'accept-loss',c:f.c,k:f.k,n:f.n});
async function alarmed(L=20){const adapter=createMemoryAdapter(),app=await boot({adapter});await climb(app,L);assert.ok(raidDue(app.view()));return {adapter,app};}

test('지면 고를 때까지 아무것도 잃지 않고, 여러 번 져도 마지막 한 번의 피해만 남는다',async()=>{
  const {app,adapter}=await alarmed();
  const pop=townPop(app.view()),due=raidDue(app.view()),coins=app.view().coins;
  assert.equal((await M03(app,{type:'accept-loss',c:1,k:1,n:1})).code,'STALE','지기 전에는 넘어갈 수 없다');
  for(const breach of [13,2,7]){
    const f=ok(await finish(app,'lost',{breach})).value.outcome.fall;
    assert.equal(f.gone,lossFolk(app.view(),{breach,limit:13}));
    assert.deepEqual(raidFall(app.view()),f);
    assert.equal(townPop(app.view()),pop);assert.equal(app.view().coins,coins);assert.deepEqual(raidDue(app.view()),due);
  }
  assert.equal(raidFall(app.view()).n,3);
  const again=await boot({adapter});
  assert.deepEqual(raidFall(again.view()),raidFall(app.view()),'다시 열어도 같은 물음이 기다린다');
  assert.equal(raidBlocks(again.view(),1,again.view().maxL),true);
});

test('피해 감수는 한 번만 적용되고, 승리로 적지 않으며, 다음 레벨과 다음 밤으로 이어진다',async()=>{
  const {app,adapter}=await alarmed();
  const {k}=raidDue(app.view()),pop=townPop(app.view()),coins=app.view().coins,parts=app.view().parts;
  ok(await finish(app,'lost'));const old=raidFall(app.view());
  ok(await finish(app,'lost',{breach:13}));const f=raidFall(app.view());
  assert.equal((await take(app,old)).code,'STALE','앞선 실패 화면의 버튼은 듣지 않는다');
  const both=await Promise.all([take(app,f),take(app,f),take(app,f)]);
  assert.deepEqual(both.map(r=>r.ok).sort(),[false,false,true]);
  let v=app.view();
  assert.equal(v.raid.done[raidL(k)],'lost');assert.equal(raidDue(v),null);assert.equal(raidFall(v),null);
  assert.equal(townPop(v),pop-f.gone);assert.equal(goneFolk(v),f.gone);
  assert.deepEqual([v.coins,v.parts,v.raid.woke|0,v.guard.units.length],[coins,parts,0,0],'보상 · 새 주민 · 분대가 없다');
  assert.equal(v.guard.bp[BLUEPRINTS[k-1].id],undefined);assert.equal(v.raid.rec[raidL(k)],undefined);
  assert.equal(raidBlocks(v,1,v.maxL),false,'다음 레벨로 나갈 수 있다');
  assert.deepEqual(blueprintFrom(v,BLUEPRINTS[k-1].id),{c:2,k,chance:false},'놓친 설계도는 다음 장의 같은 밤에 있다');
  const again=await boot({adapter});
  assert.equal(townPop(again.view()),pop-f.gone);assert.equal((await take(again,f)).code,'STALE');
  await climb(again,28);v=again.view();
  assert.equal(raidDue(v).k,k+1,'다음 밤이 온다');assert.equal(v.raid.done[raidL(k)],'lost');
  assert.ok(goneFolk(v)>0);
  // 다음 밤을 막으면 끌려간 사람도 함께 돌아온다
  const gone=goneFolk(v),r=ok(await finish(again,'won')).value.outcome;
  assert.equal(r.back,gone);assert.equal(goneFolk(again.view()),0);assert.ok(r.woke>0);
});

test('첫 밤을 놓쳐도 촌장 취임이 열린다(승리 여부 무관, 고르기 전에는 닫혀 있다)',async()=>{
  const {firstRaidSafeReturn}=await import('../../assets/guard.js');
  const {app}=await alarmed();
  ok(await finish(app,'lost'));assert.equal(firstRaidSafeReturn(app.view()),false);
  ok(await take(app));assert.equal(firstRaidSafeReturn(app.view()),true);
});

test('구하러 다녀오기: 보인 값을 한 번 내고 모두 돌아온다. 모자라면 아무 일도 없다',async()=>{
  const {app}=await alarmed();
  const pop=townPop(app.view());
  assert.equal((await M03(app,{type:'rescue-folk',expected:0})).code,'STALE');
  ok(await finish(app,'lost',{breach:13}));ok(await take(app));
  const v=app.view(),n=goneFolk(v),cost=rescueCost(v);
  assert.ok(cost>0&&cost<=Math.ceil(baseB(v)*LOSS.back*LOSS.cap/.1));
  const both=await Promise.all([M03(app,{type:'rescue-folk',expected:n}),M03(app,{type:'rescue-folk',expected:n})]);
  assert.deepEqual(both.map(r=>r.ok).sort(),[false,true]);
  assert.equal(app.view().coins,v.coins-cost);assert.equal(townPop(app.view()),pop);assert.equal(goneFolk(app.view()),0);
});

test('막지 못한 밤이 이어져도 수비대는 80% 아래로 줄지 않는다',async()=>{
  const {app}=await alarmed();
  for(const L of [28,38,43,50,60,70]){
    ok(await finish(app,'lost',{breach:13}));ok(await take(app));
    const v=app.view(),gone=goneFolk(v),all=townPop(v)+gone;
    assert.ok(gone<=all*LOSS.cap);assert.ok(guardN(v)>=Math.max(GUARD.min,Math.floor(all*GUARD.perPop*(1-LOSS.cap))));
    await climb(app,L);
  }
  assert.deepEqual(Object.values(app.view().raid.done).slice(0,6),Array(6).fill('lost'));
  assert.equal(app.view().guard.units.length,5,'놓친 밤의 분대는 다음 경보 때 합류한다');
});

test('자동 방어가 지면 값만 나가고 같은 두 갈래가 남는다',async()=>{
  const {app}=await alarmed(28);
  // 앞선 밤은 지나갔고 감시탑이 있어야 자동 방어가 열린다
  const v=app.view(),{c,k}=raidDue(v),pop=townPop(v),cost=autoCost(v),p=autoCalc(v,c,k).p;
  assert.ok(v.fort.fac.tower>0);
  const r=ok(await M03(app,{type:'auto',c,k,rolls:[Math.min(.9999,p+.0001),.5,.5]})).value.outcome;
  assert.equal(r.won,false);assert.equal(r.fall.how,'auto');assert.equal(r.fall.gone,Math.max(1,Math.round(pop*LOSS.base)));
  assert.equal(app.view().coins,v.coins-cost);assert.equal(townPop(app.view()),pop);
  ok(await take(app));assert.equal(raidDue(app.view()),null);assert.equal(townPop(app.view()),pop-r.fall.gone);
});

test('방어전 대장은 편성을 건드리지 않고 고르고, 없는 동료는 거절한다',async()=>{
  const {app}=await alarmed();
  const v=app.view(),ids=Object.keys(v.mates),deck=structuredClone(v.deck);
  assert.equal(guardLead(v),v.deck.lead||'');
  assert.equal((await M03(app,{type:'set-lead',id:'nobody'})).ok,false);
  const id=ids.find(x=>x!==v.deck.lead);assert.ok(id);
  ok(await M03(app,{type:'set-lead',id}));
  assert.equal(guardLead(app.view()),id);assert.deepEqual(app.view().deck,deck);
  assert.equal(guardLead({...app.view(),send:[{id}]}),v.deck.lead||'','파견을 떠나면 편성의 대장이 대신한다');
});
