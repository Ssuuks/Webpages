import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createTelemetry,terminalEntry,summarizeTelemetry,sortieAdvice,TELEMETRY_KEY} from '../../assets/domain/telemetry.js';
import {entryOf,summarize,summarizeParts,LOG_MAX,LOG_DETAIL_KEEP,PARTS_LOG_MAX,LOG_KEY} from '../../assets/playlog.js';
import {prepareLevel,newEndless,newRaid,buildRaid,BOSS_GAP,RAID} from '../../assets/core.js';
import {biomeOf} from '../../assets/roster.js';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {createCampaignSession,restoreCampaignSession} from '../../assets/battle/campaign-session.js';
import {createRaidSession} from '../../assets/battle/raid-session.js';
import {makeEndlessProduct} from '../../assets/battle/endless-product.js';
import {campaignBotInput} from '../../assets/battle/campaign-view.js';
const content=await createProductBattleContent();
function memory(){
 const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
}
const batch=(revision,extra={})=>({committed:true,lineage:'line',revision,receiptId:'receipt-'+revision,at:100+revision,events:[],...extra});
const fixture=(runId='r',kind='campaign',outcome='lost')=>({
 facts:{runId,kind,outcome,level:1,cycle:1,kills:2,troops:{start:10,end:3,peak:12,lost:9,gained:2,healed:0,byCause:{gate:{lost:9,gained:2}}},...(kind==='endless'?{segment:2,bosses:1}:{}),cause:'gate'},
 result:{runId,mode:{kind},outcome,kills:{byDef:{'bfoe:grunt':2}},contributions:{byRole:{gun:{'bfoe:grunt':30},'special:rocket':{'bboss:desert':10}}},stats:{activity:{gates:2,spPk:{rocket:2}},kills:{gun:{'bfoe:grunt':2}}},specials:[]}
});
const part=(before,delta,reason='test')=>({owner:'M04',reason,meta:{runId:'r'},event:{type:'CurrencyChanged',id:'currency:parts',before,delta,after:before+delta}});
test('F37-01 exact BR measured facts, missing values, mode/outcome and no mutation',()=>{
 const a=fixture(),old=structuredClone(a),r=terminalEntry(a);
 assert.deepEqual(a,old);assert.equal(r.start,10);assert.equal(r.lossTotal,9);assert.deepEqual(r.lost,{gate:9});
 assert.deepEqual(r.dmg,{gun:75,'special:rocket':25});assert.equal(r.killTotal,2);
 assert.equal(r.detail.killsByRole.gun['bfoe:grunt'],2);assert.equal(r.disposition,'lost');
 const e=fixture('e','endless');e.facts.troops.byCause.settled={lost:3,gained:0,healed:0};
 e.facts.troops.lost=12;const settled=terminalEntry(e);assert.equal(settled.ledgerLossTotal,12);
 assert.equal(settled.lossTotal,9);assert.equal(settled.settled,3);assert.deepEqual(settled.lost,{gate:9});
 assert.equal(settled.detail.lossLedger.settled.lost,3);assert.equal(settled.death,undefined);
 const miss=terminalEntry({facts:{runId:'x',kind:'defense',outcome:'won'}});
 assert.equal(miss.dmg,undefined);assert.equal(miss.kills,undefined);assert.ok(miss.missing.includes('contribution'));
 assert.equal(terminalEntry({facts:{runId:'x',kind:'attract',outcome:'won'}}),null);
 assert.equal(terminalEntry({...a,result:{...a.result,runId:'other'}}),null);
 assert.equal(terminalEntry({...fixture('r','endless','aborted'),action:'restart'}).disposition,'restarted');
 assert.equal(terminalEntry({...fixture('r','campaign','aborted'),action:'abandon'}).disposition,'abandoned');
 assert.equal(terminalEntry(fixture('r','repair','aborted')).disposition,'aborted');
});
test('F37-01/02 only committed ordered receipts; replay, owner events, parts audit',()=>{
 const ls=memory(),p=createTelemetry(ls),run=fixture();
 const ev=[{owner:'M01',event:{type:'RunEnded',runId:'r'}},part(2,3),{owner:'M02',event:{type:'Joined'}},part(5,-2,'purchase'),{owner:'M03',event:{type:'DefenseChanged'}},{owner:'M05',event:{type:'VillageNotice'}},{owner:'M04',event:{type:'CurrencyChanged',id:'currency:coins',before:1,after:3,delta:2}}];
 assert.equal(p.publishCommitted({...batch(1,{run,events:ev}),committed:false}).ok,false);
 assert.equal(p.query().runs.length,0);
 assert.equal(p.publishCommitted(batch(1,{run,events:ev})).ok,true);
 assert.equal(createTelemetry(ls).publishCommitted(batch(1,{run,events:ev})).duplicate,true);
 assert.equal(p.publishCommitted(batch(2,{run})).ok,true);
 assert.equal(p.publishCommitted(batch(3,{receiptId:'receipt-1',events:ev})).duplicate,true);
 const q=p.query();assert.equal(q.runs.length,1);assert.equal(q.parts.length,2);assert.deepEqual(q.parts.map(x=>x.index),[1,3]);
 assert.deepEqual(q.events.map(x=>x.owner),['M01','M04','M02','M04','M03','M05','M04']);
 assert.deepEqual(summarizeTelemetry(q.runs,q.parts).parts,summarizeParts(q.parts));
 assert.equal(q.parts[1].balance,3);assert.equal(q.parts[1].meta.runId,'r');
 assert.equal(p.publishCommitted(batch(4,{events:[part(3,1,'')]})).dropped,1);
 assert.equal(p.query().parts.length,2);
});
test('F37-01 bounded retention, legacy query, clear keeps replay fence, corrupt/quota isolation',()=>{
 const ls=memory(),p=createTelemetry(ls);
 const old=entryOf({L:1,phase:'won',t:3,squad:{peak:4,tier:0,sp:[]},stats:{spawned:4}},{at:1});
 ls.setItem(LOG_KEY,JSON.stringify([old]));
 assert.deepEqual(p.query().runs,[old]);
 for(let i=1;i<=LOG_MAX+2;i++)assert.ok(p.publishCommitted(batch(i,{run:fixture('r'+i),events:[part(2,1)]})).ok);
 let q=p.query();assert.equal(q.runs.length,LOG_MAX);assert.equal(q.runs.filter(x=>x.detail).length,LOG_DETAIL_KEEP);
 assert.ok(q.parts.length<=PARTS_LOG_MAX);assert.ok(p.clear().ok);assert.equal(p.query().runs.length,0);
 assert.ok(p.publishCommitted(batch(1,{run:fixture('r1')})).duplicate);
 const broken=createTelemetry({getItem:()=>null,setItem:()=>{throw Error('quota')}});
 assert.equal(broken.publishCommitted(batch(1,{run:fixture()})).ok,false);
 ls.setItem(TELEMETRY_KEY,'{');assert.equal(p.publishCommitted(batch(999,{run:fixture()})).ok,false);assert.equal(p.query().ok,false);
 assert.equal(ls.getItem(TELEMETRY_KEY),'{');
});
test('F37-01 legacy aggregate parity; missing is not zero; defense separate',()=>{
 const legacy=[{mode:'endless',v:'x',bosses:3,dmg:{gun:100},lost:{gate:2},gun:'rifle:1',fx:{rapid:1},mut:[],quit:true},
 {mode:'endless',v:'x',bosses:5,dmg:{gun:50,hero:50},lost:{gate:1,foe:1},gun:'rifle:2',fx:{rapid:1},mut:[],quit:false},
 {mode:'campaign',v:'x',won:true}];
 const before=summarize(legacy,'x'),after=summarizeTelemetry(legacy,[],'x');
 for(const key of ['runs','endless','campaign','quit','dmg','lost','best','mean','byGun','byMain','byBuild','byMut'])assert.deepEqual(after[key],before[key],key);
 const next=summarizeTelemetry([...legacy,{mode:'endless',bosses:2},{mode:'defense',won:false}]);
 assert.deepEqual(next.dmg,before.dmg);assert.equal(next.coverage.damage,2);assert.equal(next.defense,1);assert.equal(next.campaign,1);
});
test('F37-03 advice uses observed and estimated separately',()=>{
 const core={bossEta:()=>4,dps:n=>n,levelTag:()=>({tag:'hard',coinMul:2}),upgCap:()=>3,supportFor:()=>8};
 const x=sortieAdvice({core,level:{L:1},data:{upg:{start:1},maxL:1},upgrades:[{id:'start',max:10}],screen:{phase:'arena',boss:{hp:10,max:20},stats:{gates:1},squad:{tier:0}},arenaN:10});
 assert.equal(x.upgrades[0].cap,3);assert.equal(x.support.n,8);assert.equal(x.bossEta.kind,'estimate');assert.equal(x.nearMiss.pct,50);assert.equal(x.nearMiss.extraTroops,undefined);assert.equal(x.restartCounts,true);
 const y=sortieAdvice({core,screen:{boss:{hp:10,max:20},squad:{tier:0}},arenaN:10,allowLegacyEstimate:true});
 assert.equal(y.nearMiss.extraTroops.kind,'legacy-estimate');assert.equal(y.nearMiss.extraTroops.n,10);
});
test('real G01 terminal + checkpoint equivalence with P02 observations',()=>{
 const lv=prepareLevel(1),level={...lv,rows:[{z:0,cells:[{x0:-5,x1:5,op:'add',v:-500}]}],props:[],foes:[]};
 const a=createCampaignSession({content,level,runId:'campaign',biome:'desert',bossGap:BOSS_GAP,start:12});
 const b=restoreCampaignSession({content,checkpoint:JSON.parse(JSON.stringify(a.checkpoint()))});
 const p=createTelemetry(memory());
 for(let i=0;i<4&&!a.result();i++){a.step({tx:0});sortieAdvice({screen:{stats:{gates:a.view().activity?.gates}}});b.step({tx:0});}
 assert.equal(a.result()?.outcome,'lost');const before=structuredClone(a.checkpoint());
 const f=a.settlementFacts(),r=a.result();
 assert.ok(p.publishCommitted(batch(1,{run:{facts:f,result:r}})).ok);
 assert.deepEqual(a.checkpoint(),before);assert.deepEqual(a.checkpoint(),b.checkpoint());
 assert.equal(p.query().runs[0].lossTotal,r.troops.lost);
 assert.deepEqual(p.query().runs[0].detail.questFacts,JSON.parse(JSON.stringify(f.questFacts)));
});
test('real G02 abort after initial steps, replay and RNG/checkpoint isolation',()=>{
 const screen=newEndless({seed:531,start:200,fire:12,build:2,unl:3,gun:'rifle',ammoOpen:['pierce','rapid','frost']});
 const a=makeEndlessProduct({content,runId:'endless',screen});
 for(let i=0;i<10;i++)a.step({tx:0});
 assert.equal(a.abort(),true);const before=structuredClone(a.checkpoint()),f=a.settlementFacts();
 const p=createTelemetry(memory());assert.ok(p.publishCommitted(batch(1,{run:{facts:f,result:a.session.result(),screen:a.screen,action:'abandon'}})).ok);
 assert.deepEqual(a.checkpoint(),before);assert.equal(p.query().runs[0].disposition,'abandoned');
 assert.deepEqual(p.query().runs[0].detail.bossLedger,f.ledger);
});
test('real G03 terminal, facility ledger scope retained and no battle changes',()=>{
 const opt={k:1,c:1,n:120,gun:3,armor:3,fixedFront:true,facilities:[{id:'barricade',level:2,active:true}],units:[{cls:'engineer',grade:1}]};
 const level=buildRaid(1,1),screen=newRaid(opt),b=createRaidSession({content,level,screen,runId:'raid',biome:biomeOf(level.L).id,bossGap:BOSS_GAP,armorPerLevel:RAID.armor});
 for(let i=0;i<70*60&&!b.result();i++)b.step({tx:0,skill:true});
 assert.ok(b.result());const f=b.settlementFacts(),r=b.result(),p=createTelemetry(memory());
 assert.ok(p.publishCommitted(batch(1,{run:{facts:f,result:r}})).ok);
 assert.deepEqual(p.query().runs[0].detail.facilities,f.facilities);
 assert.deepEqual(b.result(),r);
});

test('F37-01 mixed fmt3/fmt4 mutation aggregation, deduplication and authoritative empty list',()=>{
 const rows=[
  {fmt:3,mode:'endless',v:'legacy',bosses:4,mut:[[2,'rage'],[4,'rage'],[5,'armor']]},
  {fmt:4,mode:'endless',v:'new',bosses:6,mut:[],mutations:['rage','rage','armor']},
  {fmt:4,mode:'endless',v:'new',bosses:8,mut:[[1,'stale']],mutations:[]},
  {fmt:4,mode:'endless',v:'new',bosses:2,mut:[[1,'rage'],[2,'rage']]},
  {fmt:4,mode:'endless',v:'new',bosses:1,mutations:[null,'',3]},
  {fmt:4,mode:'campaign',v:'new',mutations:['rage']}
 ];
 const snapshot=structuredClone(rows);
 const expected=[{k:'armor',n:2,bosses:5},{k:'rage',n:3,bosses:4}];
 assert.deepEqual(summarizeTelemetry(rows).byMut,expected);
 assert.deepEqual(summarize(rows.filter(r=>r.mode==='endless')).byMut,expected);
 assert.deepEqual(summarizeTelemetry(rows,[],'legacy').byMut,[{k:'rage',n:1,bosses:4},{k:'armor',n:1,bosses:4}]);
 assert.deepEqual(summarizeTelemetry(rows,[],'new').byMut,[{k:'armor',n:1,bosses:6},{k:'rage',n:2,bosses:4}]);
 assert.deepEqual(rows,snapshot);
});
test('F37-01 real G02 six bosses and seventh segment mutation are aggregated',()=>{
 const screen=newEndless({seed:531,start:200,fire:12,build:2,unl:3,gun:'rifle',ammoOpen:['pierce','rapid','frost'],fin:{fire:100,def:100}});
 const a=makeEndlessProduct({content,runId:'endless-mutation',screen});
 for(let seg=1;seg<=6;seg++){
   for(let i=0;i<5000&&a.facts().phase!=='offer'&&!a.session.result();i++)a.step(campaignBotInput(a.screen));
   assert.equal(a.facts().phase,'offer','segment '+seg);
   assert.equal(a.screen.endless.bosses,seg);
   assert.equal(a.choose(0,undefined,a.offerToken()),true,'choose after '+seg);
 }
 assert.equal(a.screen.endless.seg,7);
 a.step(campaignBotInput(a.screen));
 assert.equal(a.abort(),true);
 const before=structuredClone(a.checkpoint()),f=a.settlementFacts();
 assert.equal(f.bosses,6);
 assert.deepEqual(f.policy.mutations,['rage']);
 const p=createTelemetry(memory());
 assert.ok(p.publishCommitted(batch(1,{run:{facts:f,result:a.session.result(),screen:a.screen,action:'abandon'}})).ok);
 const row=p.query().runs[0];
 assert.deepEqual(row.mutations,['rage']);
 assert.deepEqual(row.mut,[]); // no fabricated segment
 assert.deepEqual(summarizeTelemetry([row]).byMut,[{k:'rage',n:1,bosses:6}]);
 assert.deepEqual(a.checkpoint(),before);
});
