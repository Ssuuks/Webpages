import {test} from 'node:test';
import assert from 'node:assert/strict';
import {prepareLevel,raidRow,raidPlan,buildRaid,newRaid,RAID,BOSS_GAP} from '../../assets/core.js';
import {createCampaignGenerator,campaignLaunchOptions,campaignOptionsFromRoster} from '../../assets/mode/campaign.js';
import {raidOptionsFromRoster} from '../../assets/mode/defense.js';
import {biomeOf} from '../../assets/roster.js';
import {createProductBattleContent,bossGrade} from '../../assets/battle/product.js';
import {createCampaignSession,restoreCampaignSession} from '../../assets/battle/campaign-session.js';
import {createRaidSession,raidSettlementFacts} from '../../assets/battle/raid-session.js';
const content=await createProductBattleContent();
const ids=['barricade','tower','lamp','bell','magazine','infirmary','mg_tower','mortar'];
const layout=ids.map((id,i)=>({id,level:2,active:i!==7}));
test('G01 calibration selection, fallback and cache',()=>{
  const calls=[],row={attempt:3,bare:true,bossHp:123,par:14};
  const gen=createCampaignGenerator({sim:11,getCal:()=>({sim:11,levels:{1:row}}),getCycles:()=>({sim:11,cycles:{4:{levels:{1:row}}}}),buildLevel:(...args)=>{calls.push(args);return {};}});
  assert.equal(gen(1).bossHp,123);assert.equal(gen(1),gen(1));assert.equal(gen(1,5).par,14);
  assert.deepEqual(calls,[[1,3,true],[1,3,true,5]]);assert.throws(()=>gen(2),/missing campaign level row/);assert.throws(()=>gen(1,2),/missing campaign cycle row/);
});
test('G01 real 240 layouts and fifth-cycle table reuse',()=>{
  for(const c of [1,2,3,4])for(let L=1;L<=60;L++){
    const lv=prepareLevel(L,c);assert.equal(lv.L,L);assert.equal(lv.cycle??1,c);assert.ok(lv.rows.length>0&&lv.bossHp>0&&lv.par>0);assert.ok(Number.isSafeInteger(lv.attempt));
    assert.equal(campaignLaunchOptions({start:12,fire:0},{cycle:c}).kind,c===1?'campaign':c===2?'learning':'patrol');
  }
  const late=prepareLevel(60,5);assert.equal(late.cycle,5);
  assert.equal(campaignLaunchOptions({start:12,fire:0},{kind:'attract'}).kind,'attract');
});
test('G01 roster port and real campaign terminal after JSON restore',()=>{
  const opt=campaignOptionsFromRoster({mode:'campaign',start:50,fire:3,hero:{id:'mate:mungchi',level:11,star:3},supports:[{id:'mate:click',level:8},{id:'mate:bori',level:6}],ammo:'roster-ammo:cure'},{support:10});
  const launch=campaignLaunchOptions(opt,{cycle:2});assert.equal(launch.start,60);assert.equal(launch.hero.lv,10);assert.equal(launch.hero.charge,50);assert.deepEqual(launch.supports,[{id:'bori',lv:6}]);assert.equal(launch.coinSupports.length,2);assert.deepEqual(launch.ammo,[{id:'execute'}]);
  const lv=prepareLevel(1),level={...lv,rows:[{z:0,cells:[{x0:-5,x1:5,op:'add',v:-500}]}],props:[],foes:[]};
  const a=createCampaignSession({content,level,runId:'s1-loss',biome:'desert',bossGap:BOSS_GAP,start:12});
  const b=restoreCampaignSession({content,checkpoint:JSON.parse(JSON.stringify(a.checkpoint()))});
  for(let i=0;i<4&&!a.result();i++){a.step({tx:0});b.step({tx:0});}
  assert.equal(a.result()?.outcome,'lost');assert.deepEqual(a.checkpoint(),b.checkpoint());assert.deepEqual(a.settlementFacts(),b.settlementFacts());assert.equal(a.settlementFacts().grade,bossGrade(lv.tag));
});
test('G03 36 D8 rows, front, repair, leader and layout',()=>{
  for(let c=1;c<=3;c++)for(let k=1;k<=12;k++){
    const row=raidRow(c,k);assert.ok(row.n>0);assert.ok(raidPlan(k,c).length>0);
    const lv=buildRaid(k,c),s=newRaid({k,c,n:120,gun:3,armor:3,fixedFront:true,facilities:layout,units:[{cls:'engineer',grade:1}],lead:{id:'mungchi'}});
    assert.equal(s.raid.k,k);assert.equal(s.raid.c,c);assert.equal(s.hero.lv,RAID.heroLv);assert.equal(s.rows.length,0);assert.equal(s.squad.vz,0);assert.equal(s.raid.front.bossAt,lv.arenaZ/lv.speed);
    assert.ok(s.raid.front.pending.length>0);assert.ok(s.raid.front.pending.every((f,i,p)=>f.at>=.5&&f.at<s.raid.front.bossAt&&f.foe.elite!=='thief'&&(i===0||p[i-1].at<=f.at)));
    assert.deepEqual(s.raid.facilities.map(f=>f.id),ids);assert.equal(s.raid.facilities[7].state,'INACTIVE');assert.ok(s.raid.wall>0);
  }
  const base={k:1,c:1,n:120,gun:3,armor:3,facilities:layout};assert.ok(newRaid(base).rows.length>0);
  const repair=newRaid({...base,fix:true,fixedFront:true});assert.equal(repair.raid.front,undefined);assert.ok(repair.rows.length>0);
  const opt=raidOptionsFromRoster({mode:'defense',leaderRef:{id:'mate:mungchi'},ammo:'x'},{...base,lead:{id:'fox'}});assert.deepEqual(opt.lead,{id:'mungchi'});assert.equal(opt.ammo,undefined);
});
test('G03 duplicate barricade scopes, inactive vs broken',()=>{
  const fac=(state,lv)=>({def:'bfacility:barricade',lv,state,dur:state==='BROKEN'?0:10,durMax:10,broke:state==='BROKEN'?{t:1,why:'breach'}:null});
  const result={runId:'r',mode:{kind:'defense',level:5,cycle:1,grade:'elite'},outcome:'won',troops:{start:10,end:2},kills:{byDef:{'bfoe:grunt':2,'bboss:desert':1}},facilities:[fac('INACTIVE',2),fac('BROKEN',1)]};
  const sources=[{id:'barricade',scope:'town',def:'bfacility:barricade',level:2},{id:'run-wall',scope:'run-only',def:'bfacility:barricade',level:1}];
  assert.equal(raidSettlementFacts(null,sources,{k:1,fix:false}),null);const facts=raidSettlementFacts(result,sources,{k:1,fix:false});assert.equal(facts.kills,2);assert.equal(facts.townFacilities[0].state,'INACTIVE');assert.equal(facts.runOnlyFacilities[0].state,'BROKEN');assert.ok(Object.isFrozen(facts.runOnlyFacilities[0]));assert.throws(()=>raidSettlementFacts(result,sources.slice(0,1),{k:1,fix:false}),/mismatch/);
});
test('G03 actual fixed-front terminal ledger and no checkpoint',()=>{
  const opt={k:1,c:1,n:120,gun:3,armor:3,fixedFront:true,facilities:layout,units:[{cls:'engineer',grade:1}]};
  const level=buildRaid(1,1),screen=newRaid(opt),b=createRaidSession({content,level,screen,runId:'s1-raid',biome:biomeOf(level.L).id,bossGap:BOSS_GAP,armorPerLevel:RAID.armor});
  assert.equal(b.checkpoint,undefined);assert.equal(b.settlementFacts(),null);assert.equal(b.view().facilities.length,9);
  for(let i=0;i<70*60&&!b.result();i++)b.step({tx:0,skill:true});
  assert.ok(['won','lost'].includes(b.result()?.outcome));const facts=b.settlementFacts();assert.equal(facts.townFacilities.length,8);assert.equal(facts.runOnlyFacilities.length,1);assert.equal(facts.townFacilities[7].state,'INACTIVE');assert.equal(facts.runOnlyFacilities[0].id,'run-wall');assert.deepEqual(facts,b.settlementFacts());
});
