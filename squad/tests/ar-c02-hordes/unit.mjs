// CD-BAL §3.27·3.28 — 2장 공격전의 무리와 방어전의 무리 좀비 · 대장 화력. 실제 배치와 실제 세션만 본다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {C02_LEVELS,prepareC02CampaignLevel} from '../../assets/mode/c02-campaign.js';
import {C02_MAP_TYPES} from '../../assets/mode/c02-balance.js';
import {HORDE_KINDS,REGION_HORDES,HORDE_PACE,troopWalk} from '../../assets/mode/c02-hordes.js';
import {spreadBodies} from '../../assets/mode/defense.js';
import {RAID_TABLE} from '../../assets/raidtable.js';
import {MAP_FOES} from '../../assets/mode/map-types.js';
import {FOE_COIN_WORTH} from '../../assets/catalog/battle-foes.js';
import {prepareDonorLevel} from '../../assets/core.js';
import {mainStoryLevel} from '../../assets/battle/campaign-session.js';
import {campaignCtx,campaignFacts} from '../ar-a01/fixtures.mjs';
import {createProgress} from '../../assets/domain/progress.js';
import {planCampaignSettlement} from '../../assets/domain/settlement.js';
import {layout,loadGame,runEncounter} from '../../tools/encounter-check.mjs';
import {loadRaid,runRaid} from '../../tools/raid-encounter.mjs';

const roads=Array.from({length:C02_LEVELS},(_,i)=>prepareC02CampaignLevel(i+1)).filter(l=>!C02_MAP_TYPES[l.stageId]);
const median=a=>[...a].sort((x,y)=>x-y)[a.length>>1];

test('every donor road of chapter 2 is a road of hordes: dense, without long gaps, and the same each time',()=>{
  assert.equal(roads.length,78);
  const made=roads.map(l=>({L:l.L,tag:l.tag,...layout(l)}));
  for(const m of made){
    assert.ok(m.per100>=(m.tag==='rest'?22:25),`L${m.L} ${m.per100} per 100 m`);
    assert.ok(m.gap<=60,`L${m.L} gap ${m.gap} m`);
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
    assert.ok(mobs.length>=road.length*.6,'L'+l.L);
    assert.ok(!road.some(f=>!f.as&&!f.elite&&(f.kind==='grunt'||f.kind==='runner')),'no plain walker bites the old way');
    assert.ok(Math.max(...road.map(f=>f.z))>l.arenaZ-60,'L'+l.L);
    const donor=mainStoryLevel(prepareDonorLevel(l.sourceLevel)).nextId;
    for(const r of l.rows)assert.ok(!l.foes.some(f=>f.id>=donor&&f.z>r.z-8.4&&f.z<r.z+1.4),`L${l.L} row ${r.z}`);
  }
  for(const kinds of Object.values(REGION_HORDES))for(const k of kinds)assert.ok(HORDE_KINDS[k]);
  for(const k of Object.values(HORDE_KINDS))if(k.lead){assert.ok(MAP_FOES[k.lead].elite);assert.notEqual(k.lead,'cannon');}
  assert.deepEqual(Object.keys(HORDE_PACE),['','rest','hard']);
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
      assert.ok(r.empty/r.road<.4,`L${L} ${gear}: ${r.empty} of ${r.road} s without a foe`);   // was .64-.80
      assert.ok(r.kills>=90,`L${L} ${r.kills} kills`);                                           // was 18-47
    }
  }
});
test('kill coins follow the worth of the road, so a horde does not mint coins',()=>{
  assert.deepEqual(FOE_COIN_WORTH,{'bfoe:mob':.1,'bfoe:mob-runner':.1});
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
    assert.ok(r.won&&r.kill>=85&&r.waveLoss<=40,`2-${k} kill ${r.kill}% loss ${r.waveLoss}%`);   // was 17-49% killed
    assert.ok(r.rate>=2,`2-${k} ${r.rate} kills a second`);                                       // was .4-.6
  }
  assert.ok(runRaid(g,2,8,{hero:'fox',lv:5}).share.hero>=12);                                      // was 1-2%
  assert.equal(runRaid(g,2,12,{town:'few',hero:'mungchi',lv:5}).won,false);
});
