// CD-BAL §3.27·3.28 — 2장 공격전의 무리와 방어전의 무리 좀비. 실제 배치와 실제 세션만 본다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {C02_LEVELS,prepareC02CampaignLevel} from '../../assets/mode/c02-campaign.js';
import {C02_MAP_TYPES} from '../../assets/mode/c02-balance.js';
import {HORDE_KINDS,REGION_HORDES,HORDE_PACE,troopWalk} from '../../assets/mode/c02-hordes.js';
import {spreadBodies} from '../../assets/mode/defense.js';
import {RAID_TABLE} from '../../assets/raidtable.js';
import {MAP_FOES} from '../../assets/mode/map-types.js';
import {questFactsFromBattle} from '../../assets/battle/campaign-quest-facts.js';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {runTrial} from '../../tools/combat-growth-sim.mjs';
import {prepareDonorLevel} from '../../assets/core.js';
import {mainStoryLevel} from '../../assets/battle/campaign-session.js';
import {GEAR,layout,loadGame,runEncounter} from '../../tools/encounter-check.mjs';
import {roadX} from '../../tools/map-type-check.mjs';
import {C1_LEVELS} from '../../assets/c1.js';
import {prepareC01CampaignLevel} from '../../assets/mode/c01-campaign.js';
import {appCatalog} from '../../assets/app/catalog.js';
import {validGame} from '../../assets/app/game.js';
import {loadRaid,runRaid} from '../../tools/raid-encounter.mjs';

const roads=Array.from({length:C02_LEVELS},(_,i)=>prepareC02CampaignLevel(i+1)).filter(l=>!C02_MAP_TYPES[l.stageId]);
const median=a=>[...a].sort((x,y)=>x-y)[a.length>>1];

test('every donor road of chapter 2 is a road of hordes: dense, without long gaps, and the same each time',()=>{
  assert.equal(roads.length,78);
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
test('방어전: splitting keeps the HP and the specials; every night of chapter 2 is split',()=>{
  const foes=[{id:1,kind:'grunt',hp:30,x:0},{id:2,kind:'grunt',elite:'shield',hp:50,x:1},{id:3,kind:'runner',hp:20,x:-4.4},{id:4,kind:'brute',hp:90,x:0}];
  let next=100;const out=spreadBodies(foes,2.5,()=>next++).map(p=>p.foe),sum=a=>a.reduce((n,f)=>n+f.hp,0);
  assert.ok(Math.abs(sum(out)-sum(foes))<1e-9);assert.equal(out.length,7);assert.equal(new Set(out.map(f=>f.id)).size,7);
  assert.deepEqual(out.filter(f=>f.kind==='brute'||f.elite),[foes[1],foes[3]]);
  assert.ok(out.every(f=>Math.abs(f.x)<=4.4));assert.deepEqual(spreadBodies(foes,1).map(p=>p.foe),foes);
  for(const row of Object.values(RAID_TABLE.rows[2]))assert.ok(row.front.crowd>=2);
});
test('방어전: the reference guard sweeps the waves, and a bare town is still in danger',async()=>{
  const g=await loadRaid();
  for(const k of [1,2,9]){
    const r=runRaid(g,2,k,{hero:'mungchi',lv:5});
    assert.ok(r.won&&r.kill>=60&&r.waveLoss<=80,`2-${k} kill ${r.kill}% loss ${r.waveLoss}%`);   // was 17-49% killed
    assert.ok(r.rate>=2,`2-${k} ${r.rate} kills a second`);                                       // was .4-.6
  }
  assert.equal(runRaid(g,2,12,{town:'few',hero:'mungchi',lv:5}).won,false);
});

// 독립 검증(2026-12-28)이 찾은 것: 무리 좀비가 1마리로 세여 성장과 의뢰가 부풀었고, 저성장 부대와 표준 방울이 이기던 판을 졌다.
// 사용자 결정(2026-12-28): 떼로 오는 좀비도 1처치다. 어렵게 하는 것은 AI · 패턴 · 속도 · 함정 · 피해로 한다.
test('a horde body is one kill for quests and for the captain\'s growth',async()=>{
  const byDef={'bfoe:mob':200,'bfoe:grunt':4},f=questFactsFromBattle({outcome:'won',kills:{byDef},stats:{rewards:[],kills:{}},troops:{end:1,peak:1,byCause:{}},contributions:{byRole:{}}},()=>null);
  assert.equal(f.kills,204);
  const r=runEncounter(await loadGame(),10,{gear:'high',hero:'penguin'});
  assert.ok(r.kills>=60&&r.growth===100,`${r.kills} kills, +${r.growth}%`);
});
test('saws: at most three a road with those it had, one side of the road stays free, and a player who steers away takes no damage',async()=>{
  for(const l of roads){
    const donor=mainStoryLevel(prepareDonorLevel(l.sourceLevel)),added=l.saws.filter(o=>o.id>=donor.nextId);
    assert.ok(!added.length||l.saws.length<=3,'L'+l.L);
    for(const o of added){assert.ok(Math.abs(o.x)-2-.6>-.4,'half the road');assert.ok(!l.rows.some(r=>Math.abs(r.z-o.z)<2),`L${l.L} saw on a gate row`);}
  }
  assert.ok(roads.filter(l=>l.saws.length).length>=70);
});
test('방어전: the boss and the captain do their part',async()=>{
  const g=await loadRaid();
  for(const row of Object.values(RAID_TABLE.rows[2]))assert.ok(row.front.blow>=18,'as hard as a gate-keeper of the road');
  assert.ok(runRaid(g,2,5,{hero:'mungchi',lv:5,bot:'still'}).bossLoss>=20);                       // was 8%: the boss fought with the attack of its bare definition
  for(const [hero,least] of [['mungchi',4],['fox',12]])assert.ok(runRaid(g,2,8,{hero,lv:5}).share.hero>=least,hero);   // was 1%, 7%
});
test('stages the first version took away are won again',async()=>{
  const game=await loadGame(),content=await createProductBattleContent();
  for(const [L,gear,hero] of [[22,'low','mungchi'],[42,'low','penguin'],[61,'low','mungchi'],[87,'low','fox']])assert.ok(runEncounter(game,L,{gear,hero}).won,`L${L} ${gear} ${hero}`);
  // APPROVED-DIFF 2026-12-28: this bot never steers away from a saw and now loses L61 with 뭉치; one that dodges wins it.
  assert.ok(runEncounter(game,61,{gear:'high',hero:'mungchi'}).won);
  for(const [L,hero] of [[45,'mungchi'],[63,'penguin'],[76,'mungchi']]){
    const t=await runTrial({stageId:L,policy:'greedy',loadout:{start:52,fire:20,hero:{id:hero,lv:7,charge:35},weapon:'rifle',experimental:true},growthV3:true,traceFoes:false,restoreTick:0},content,prepareC02CampaignLevel(L),{campaignChapter:2,skillTiming:'contextual'});
    assert.equal(t.outcome,'won',`L${L} ${hero}`);
  }
});
test('방어전: a town with only a tower and a barricade is not saved by a strong captain alone',async()=>{
  const g=await loadRaid();for(const k of [5,12])assert.equal(runRaid(g,2,k,{town:'few',hero:'fox',lv:7}).won,false,'2-'+k);
});

// 사용자 제안 2026-12-28: 자폭 좀비는 아군을 피하다가 마지막에 붙는다. 전에는 162마리 중 하나도 닿지 못했다.
test('자폭: it comes round the fire, some reach the squad, and the blast costs 8% of the troops',async()=>{
  const g=await loadGame(),G=GEAR.high;const blasts=[];let near=0,touched=0;
  for(const L of [3,4,13,58,61,64,67,70,73,75,77]){
    const level=g.level(L,2),s=g.create({content:g.content,level,runId:'bomb:'+L,biome:level.mapId??g.biomeOf(L).id,bossGap:g.core.BOSS_GAP,star3Troops:g.core.starGoals(g.core.parFor(level),level).three,
      start:G.start,fire:G.fire,weapon:'rifle',growthV3:g.growthV3Stage(L,2),spitLead:true,troopPromotion:true,hero:{id:'mungchi',lv:G.lv,charge:35},supports:[],traceFoes:true});
    const seen=new Set();let tx=0;
    while(!s.result()&&s.view().phase!=='arena'&&s.view().tick<60*200){
      const v=s.view();if(v.tick%15===0)tx=roadX(level,v,'medic');
      for(const f of v.foes)if(f.def==='bfoe:bomb-dodge'&&f.z<v.squad.z+12)seen.add(f.id);
      s.step({tx,autoSkill:true});const cues=s.cues();touched+=cues.filter(q=>q.kind==='foeTrace'&&q.def==='bfoe:bomb-dodge'&&q.reason==='contactConsumed').length;
      for(const q of cues)if(q.kind==='loss'&&q.cause==='bomb')blasts.push(q.raw/v.n);
    }
    near+=seen.size;
  }
  assert.ok(roads.every(l=>l.foes.every(f=>f.elite!=='bomb'||f.as==='bomb-dodge')));
  for(let L=1;L<=C1_LEVELS;L++)assert.ok(prepareC01CampaignLevel(L).foes.every(f=>f.as!=='bomb-dodge'),'chapter one keeps its own');
  assert.ok(near>=8,`${near} came near`);assert.ok(touched>=1,`${touched} touched`);
  assert.ok(blasts.length&&blasts.every(b=>b>=.07&&b<=.09),`${blasts.map(b=>(b*100).toFixed(1))}% a blast`);
});
test('시험판(testlab/play): a valid chapter 2 game for every pick, kept in memory only',async()=>{
  const {pick,chapterTwoGame,GEARS,HEROES,ISOLATED_PROFILE}=await import('../../testlab/play.js');
  assert.equal(ISOLATED_PROFILE,true);
  for(const gear of Object.keys(GEARS)){
    assert.deepEqual([GEARS[gear].up,GEARS[gear].lv],[GEAR[gear].fire,GEAR[gear].lv],gear);
    for(const {id} of HEROES)assert.ok(validGame(appCatalog,chapterTwoGame({stage:10,gear,hero:id})),`${gear} ${id}`);
  }
  assert.deepEqual(pick('?stage=999&night=0&gear=x&hero=y'),{stage:0,night:0,gear:'high',hero:'mungchi'});
  assert.equal(pick('?stage=90').stage,90);
});
