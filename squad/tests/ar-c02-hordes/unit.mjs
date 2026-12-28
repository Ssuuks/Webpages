// CD-BAL §3.27·3.28 — 2장 공격전의 무리와 방어전의 무리 좀비 · 대장 화력. 실제 배치와 실제 세션만 본다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {C02_LEVELS,prepareC02CampaignLevel} from '../../assets/mode/c02-campaign.js';
import {C02_MAP_TYPES,C02_CHASED} from '../../assets/mode/c02-balance.js';
import {HORDE_KINDS,REGION_HORDES,HORDE_PACE,troopWalk} from '../../assets/mode/c02-hordes.js';
import {spreadBodies} from '../../assets/mode/defense.js';
import {RAID_TABLE} from '../../assets/raidtable.js';
import {MAP_FOES} from '../../assets/mode/map-types.js';
import {killWorth,questFactsFromBattle} from '../../assets/battle/campaign-quest-facts.js';
import {addKill,killCount} from '../../assets/battle/growth.js';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {runTrial} from '../../tools/combat-growth-sim.mjs';
import {prepareDonorLevel} from '../../assets/core.js';
import {mainStoryLevel} from '../../assets/battle/campaign-session.js';
import {campaignCtx,campaignFacts} from '../ar-a01/fixtures.mjs';
import {createProgress} from '../../assets/domain/progress.js';
import {planCampaignSettlement} from '../../assets/domain/settlement.js';
import {layout,loadGame,runEncounter} from '../../tools/encounter-check.mjs';
import {loadRaid,runRaid} from '../../tools/raid-encounter.mjs';

const roads=Array.from({length:C02_LEVELS},(_,i)=>prepareC02CampaignLevel(i+1)).filter(l=>!C02_MAP_TYPES[l.stageId]&&!C02_CHASED.has(l.L));
const median=a=>[...a].sort((x,y)=>x-y)[a.length>>1];

test('every donor road of chapter 2 is a road of hordes: dense, without long gaps, and the same each time',()=>{
  assert.equal(roads.length,75);
  const made=roads.map(l=>({L:l.L,tag:l.tag,...layout(l)}));
  for(const m of made){
    assert.ok(m.per100>=(m.tag==='rest'?25:28),`L${m.L} ${m.per100} per 100 m`);
    assert.ok(m.gap<=85,`L${m.L} gap ${m.gap} m`);
  }
  assert.ok(median(made.map(m=>m.foes))>=180);
  assert.ok(median(made.filter(m=>m.tag==='rest').map(m=>m.per100))<median(made.filter(m=>!m.tag).map(m=>m.per100)),'a rest stage stays lighter than an ordinary one');
  assert.deepEqual(prepareC02CampaignLevel(12),prepareC02CampaignLevel(12));
});
test('hordes are thin bodies with specials in front; ids are unique, gates and hazards stay free of them, the last one waits before the boss',()=>{
  for(const l of roads){
    assert.equal(new Set(l.foes.map(f=>f.id)).size,l.foes.length,'L'+l.L);
    assert.ok(l.foes.every(f=>f.id<l.nextId&&f.hp>=1&&Math.abs(f.x)<=4.6));
    const mobs=l.foes.filter(f=>f.as==='mob'||f.as==='mob-runner'),road=l.foes.filter(f=>f.z<l.arenaZ);
    assert.ok(mobs.length>=road.length*.4,'L'+l.L);
    assert.ok(Math.max(...road.map(f=>f.z))>l.arenaZ-60,'L'+l.L);
    const donor=mainStoryLevel(prepareDonorLevel(l.sourceLevel)).nextId;
    const first=Math.min(...l.rows.map(r=>r.z));assert.ok(!l.foes.some(f=>f.id>=donor&&f.z<first),`L${l.L}: a small squad's few guns have the first gates to themselves`);
    for(const r of l.rows)assert.ok(!l.foes.some(f=>f.id>=donor&&f.z>r.z-8.4&&f.z<r.z+1.4),`L${l.L} row ${r.z}`);
  }
  for(const kinds of Object.values(REGION_HORDES))for(const k of kinds)assert.ok(HORDE_KINDS[k]);
  for(const k of Object.values(HORDE_KINDS))if(k.lead){assert.ok(MAP_FOES[k.lead].elite);assert.notEqual(k.lead,'cannon');}
  assert.deepEqual(Object.keys(HORDE_PACE),['','rest','hard']);
});
test('a 추격전 keeps its thin waves: no horde is added',()=>{
  for(const L of C02_CHASED)assert.ok(!prepareC02CampaignLevel(L).foes.some(f=>f.as==='mob'||f.as==='mob-runner'),'L'+L);
});
test('the walk hordes are sized by keeps the start and the end',()=>{
  const level=roads[0],end=level.par*.65,walk=troopWalk(level,32,end);
  assert.equal(walk(1),32);assert.ok(Math.abs(walk(level.arenaZ)/end-1)<1e-6);
});
test('L10-12: the squad meets foes for most of the road and the first upgrades still pass',async()=>{
  const game=await loadGame();
  for(const L of [10,11,12]){
    for(const [gear,hero] of [['high','fox'],['low','mungchi']]){
      const r=runEncounter(game,L,{gear,hero});
      assert.ok(r.won,`L${L} ${gear} ${hero} ${r.fail}`);
      assert.ok(r.empty/r.road<(L===10?.45:.35),`L${L} ${gear}: ${r.empty} of ${r.road} s without a foe`);   // was .64-.80
      assert.ok(r.kills>=(L===10?80:250),`L${L} ${r.kills} kills`);                                           // was 18-47
    }
  }
});
test('kill coins follow the worth of the road, so a horde does not mint coins',()=>{
  const pay=over=>planCampaignSettlement(createProgress(),{...campaignFacts('horde',{L:1}),...over},{...campaignCtx,receipt:false}),coins=r=>{assert.ok(r.ok!==false,JSON.stringify(r).slice(0,200));return JSON.stringify(r).match(/"coins":\d+/g);};
  assert.deepEqual(coins(pay({kills:300,coinKills:40})),coins(pay({kills:40})));
  assert.notDeepEqual(coins(pay({kills:300})),coins(pay({kills:40})));
  assert.equal(pay({kills:10,coinKills:11}).ok,false);
});
test('방어전: splitting keeps the HP and the specials; every night of chapter 2 is split',()=>{
  const foes=[{id:1,kind:'grunt',hp:30,x:0},{id:2,kind:'grunt',elite:'shield',hp:50,x:1},{id:3,kind:'runner',hp:20,x:-4.4},{id:4,kind:'brute',hp:90,x:0}];
  let next=100;const out=spreadBodies(foes,2.5,()=>next++).map(p=>p.foe),sum=a=>a.reduce((n,f)=>n+f.hp,0);
  assert.ok(Math.abs(sum(out)-sum(foes))<1e-9);assert.equal(out.length,7);assert.equal(new Set(out.map(f=>f.id)).size,7);
  assert.deepEqual(out.filter(f=>f.kind==='brute'||f.elite),[foes[1],foes[3]]);
  assert.ok(out.every(f=>Math.abs(f.x)<=4.4));assert.deepEqual(spreadBodies(foes,1).map(p=>p.foe),foes);
  for(const row of Object.values(RAID_TABLE.rows[2]))assert.ok(row.front.crowd>=2);
});
test('방어전: the reference guard sweeps the waves, the captain matters, and a bare town is still in danger',async()=>{
  const g=await loadRaid();
  for(const k of [1,2,9]){
    const r=runRaid(g,2,k,{hero:'mungchi',lv:5});
    assert.ok(r.won&&r.kill>=65&&r.waveLoss<=55,`2-${k} kill ${r.kill}% loss ${r.waveLoss}%`);   // was 17-49% killed
    assert.ok(r.rate>=2,`2-${k} ${r.rate} kills a second`);                                       // was .4-.6
  }
  assert.ok(runRaid(g,2,8,{hero:'fox',lv:5}).share.hero>=8);                                      // was 1-2%
  assert.equal(runRaid(g,2,12,{town:'few',hero:'mungchi',lv:5}).won,false);
});

// 독립 검증(2026-12-28)이 찾은 것: 무리 좀비가 1마리로 세여 성장과 의뢰가 부풀었고, 저성장 부대와 표준 방울이 이기던 판을 졌다.
test('twenty 무리 좀비 are one kill for coins, quests and growth; a special is one',()=>{
  assert.equal(killWorth({'bfoe:mob':19}),0);assert.equal(killWorth({'bfoe:mob':15,'bfoe:mob-runner':5,'bfoe:shield':2,'bprop:drum':3}),3);
  let kills=0;for(let i=0;i<1000;i++)kills=addKill(kills,.05);assert.equal(kills,50);assert.ok(killCount(kills)&&killCount(12.35)&&!killCount(12.34)&&!killCount(-1));
  const byDef={'bfoe:mob':200,'bfoe:grunt':4},f=questFactsFromBattle({outcome:'won',kills:{byDef},stats:{rewards:[],kills:{'special:sniper':{'bfoe:mob':30},squad:{'bfoe:mob':170,'bfoe:grunt':4}}},troops:{end:1,peak:1,byCause:{}},contributions:{byRole:{}}},()=>null);
  assert.equal(f.kills,14);assert.equal(f.specialKills,30);   // its quest asks for one body, in words the player reads
});
test('L10: a horde does not fill the captain\'s kill growth',async()=>{
  const game=await loadGame(),r=runEncounter(game,10,{gear:'high',hero:'penguin'});
  assert.ok(r.kills>=60&&r.growth<=60,`${r.kills} kills, +${r.growth}%`);   // +30% with 18 foes; +100% while every body counted as one
});
test('stages the first version took away are won again',async()=>{
  const game=await loadGame(),content=await createProductBattleContent();
  for(const [L,gear,hero] of [[22,'low','mungchi'],[42,'low','penguin'],[61,'low','mungchi'],[87,'low','fox']])assert.ok(runEncounter(game,L,{gear,hero}).won,`L${L} ${gear} ${hero}`);
  for(const [L,hero] of [[45,'mungchi'],[61,'mungchi'],[63,'penguin'],[76,'mungchi']]){
    const t=await runTrial({stageId:L,policy:'greedy',loadout:{start:52,fire:20,hero:{id:hero,lv:7,charge:35},weapon:'rifle',experimental:true},growthV3:true,traceFoes:false,restoreTick:0},content,prepareC02CampaignLevel(L),{campaignChapter:2,skillTiming:'contextual'});
    assert.equal(t.outcome,'won',`L${L} ${hero}`);
  }
});
test('방어전: a town with only a tower and a barricade is not saved by a strong captain alone',async()=>{
  const g=await loadRaid();for(const k of [5,12])assert.equal(runRaid(g,2,k,{town:'few',hero:'fox',lv:7}).won,false,'2-'+k);
});
