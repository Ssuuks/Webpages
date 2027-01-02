// CD-BAL §3.27·3.28 — 2장 공격전의 무리와 방어전의 무리 좀비. 실제 배치와 실제 세션만 본다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {C02_LEVELS,prepareC02CampaignLevel} from '../../assets/mode/c02-campaign.js';
import {C02_MAP_TYPES} from '../../assets/mode/c02-balance.js';
import {HORDE_KINDS,REGION_HORDES,REGION_MIX,HORDE_PACE,troopWalk} from '../../assets/mode/c02-hordes.js';
import {spreadBodies} from '../../assets/mode/defense.js';
import {RAID_TABLE} from '../../assets/raidtable.js';
import {MAP_FOES} from '../../assets/mode/map-types.js';
import {questFactsFromBattle} from '../../assets/battle/campaign-quest-facts.js';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {runTrial} from '../../tools/combat-growth-sim.mjs';
import {prepareDonorLevel} from '../../assets/core.js';
import {mainStoryLevel} from '../../assets/battle/campaign-session.js';
import {GEAR,layout,loadGame,runEncounter,campaignDifficulty} from '../../tools/encounter-check.mjs';
import {roadX} from '../../tools/map-type-check.mjs';
import {arenaBot} from '../../tools/boss-duel-check.mjs';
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
    // APPROVED-DIFF 2026-12-29 (user: 적의 체력이 너무 약하다, 몇초는 맞아줘야): every body stands several times longer, so the thinnest roads carry fewer. Was 25 and 28.
    assert.ok(m.per100>=21,`L${m.L} ${m.per100} per 100 m`);
    assert.ok(m.gap<=85,`L${m.L} gap ${m.gap} m`);
  }
  assert.ok(median(made.map(m=>m.foes))>=120);   // was 180, see above
  assert.ok(median(made.filter(m=>m.tag==='rest').map(m=>m.per100))<median(made.filter(m=>!m.tag).map(m=>m.per100)),'a rest stage stays lighter than an ordinary one');
  assert.deepEqual(prepareC02CampaignLevel(12),prepareC02CampaignLevel(12));
});
test('hordes are thin bodies with specials in front; ids are unique, gates and hazards stay free of them, the last one waits before the boss',()=>{
  for(const l of roads){
    assert.equal(new Set(l.foes.map(f=>f.id)).size,l.foes.length,'L'+l.L);
    assert.ok(l.foes.every(f=>f.id<l.nextId&&f.hp>=1&&Math.abs(f.x)<=4.6));
    const mobs=l.foes.filter(f=>f.as==='mob'||f.as==='mob-runner'),road=l.foes.filter(f=>f.z<l.arenaZ);
    assert.ok(mobs.length>=road.length*.3,'L'+l.L);
    assert.ok(Math.max(...road.map(f=>f.z))>l.arenaZ-60,'L'+l.L);
    const donor=mainStoryLevel(prepareDonorLevel(l.sourceLevel)).nextId;
const first=Math.min(...l.rows.map(r=>r.z));assert.ok(l.foes.filter(f=>f.id>=donor&&f.z<first).every(f=>!f.elite),`L${l.L}: only plain ones before the first gate`);
    for(const r of l.rows)assert.ok(!l.foes.some(f=>f.id>=donor&&f.z>r.z-8.4&&f.z<r.z+1.4),`L${l.L} row ${r.z}`);
  }
  for(const kinds of Object.values(REGION_HORDES))for(const k of kinds)assert.ok(HORDE_KINDS[k]);
  for(const k of Object.values(HORDE_KINDS))if(k.lead){assert.ok(MAP_FOES[k.lead].elite);assert.notEqual(k.lead,'cannon');}
  assert.deepEqual(Object.keys(HORDE_PACE),['','rest','hard']);
});
test('무리는 게이트 앞에 선다: 게이트를 지난 직후 22m에는 무리가 없고, 가운데 게이트 대부분은 앞에 무리가 있다',()=>{
  let guarded=0,gates=0;
  for(const l of roads){
    const donor=mainStoryLevel(prepareDonorLevel(l.sourceLevel)).nextId,own=l.foes.filter(f=>f.id>=donor&&f.z<l.arenaZ),rows=[...new Set(l.rows.map(r=>r.z))].filter(z=>z<l.arenaZ);
    for(const z of rows){
      assert.ok(!own.some(f=>f.z>z&&f.z<z+20),`L${l.L} gate ${z}`);
      gates++;if(own.some(f=>f.z<z&&f.z>z-34))guarded++;
    }
  }
  assert.ok(guarded/gates>.8,`${guarded}/${gates}`);
});
// 사용자 2026-12-30: "마지막에 병력이 x2로 증가한다던지 크게 증가하는데 오히려 중후반부에 달성하고 유지하게하는 방식이 적합하다고 봄" (CD-BAL §3.33)
test('병력은 길의 3분의 2에서 다 자라고, 그 뒤 게이트는 잃은 만큼만 채운다',()=>{
  let red=0;
  for(const l of roads){
    const donor=mainStoryLevel(prepareDonorLevel(l.sourceLevel)),rows=l.rows.filter(r=>r.z<l.arenaZ),hold=rows.filter(r=>r.id>=donor.nextId),grow=rows.filter(r=>r.id<donor.nextId);
    const last=Math.max(...grow.map(r=>r.z));
    assert.equal(last,l.peakZ,'L'+l.L);assert.ok(last>=l.arenaZ*.6&&last<=l.arenaZ*.7,`L${l.L} grows until ${Math.round(100*last/l.arenaZ)}%`);
    assert.ok(hold.length>=1&&hold.every(r=>r.z>last),'L'+l.L);
    for(const r of hold){
      const best=Math.max(...r.cells.map(c=>c.cap));
      assert.ok(r.cells.every(c=>c.op==='add'&&c.cap>c.v&&c.step>0),`L${l.L} ${r.z}`);                 // every number still rises while it is shot
      assert.ok(best<=Math.max(8,l.par*.17),`L${l.L} ${r.z} +${best} of ${l.par}`);
      if(r.cells.some(c=>c.v<0))red++;
    }
    // Room for the horde in front of a gate: 46 m, or what the donor road had where two gates stood closer. A trap in the way moves a gate on, never nearer to the one before.
    const zs=[...new Set(rows.map(r=>r.z))].sort((a,b)=>a-b),from=z=>donor.rows.find(o=>o.id===rows.find(r=>r.z===z&&r.id<donor.nextId)?.id)?.z;
    for(let i=1;i<zs.length;i++){const was=zs[i]>last?46:from(zs[i])-from(zs[i-1]);assert.ok(zs[i]-zs[i-1]>=Math.min(46,was),`L${l.L} gates ${zs[i-1]} and ${zs[i]}, ${was} m apart in the donor`);}
    for(const r of rows){                                                                              // room to pick a cell
      assert.ok(!l.props.some(p=>p.z>r.z-6&&p.z<r.z+2),`L${l.L} ${r.z} prop`);
      for(const k of ['saws','rocks','mines'])assert.ok(!(l[k]??[]).some(h=>h.z>r.z-7&&h.z<r.z),`L${l.L} ${r.z} ${k}`);
    }
    assert.ok(l.foes.some(f=>f.z>last+20&&f.z<l.arenaZ),'L'+l.L);
  }
  assert.ok(red>=60,red+' red cells to turn');
});
test('길의 75%를 지난 뒤 병력이 1.5배로 뛰지 않는다',async()=>{
  const game=await loadGame();
  for(const L of [2,10,40,71,85]){
    const level=game.level(L,2),G=GEAR.high,s=game.create({content:game.content,level,runId:'hold:'+L,biome:level.mapId,bossGap:game.core.BOSS_GAP,star3Troops:game.core.starGoals(game.core.parFor(level),level).three,
      start:G.start,fire:G.fire,weapon:'rifle',growthV3:game.growthV3Stage(L,2),spitLead:true,troopPromotion:true,hero:{id:'mungchi',lv:G.lv,charge:35}});
    let tx=0,at=0;
    while(!s.result()&&s.view().phase!=='arena'&&s.view().tick<60*200){const v=s.view();if(v.tick%15===0)tx=roadX(level,v,'medic');if(!at&&v.squad.z>=level.arenaZ*.75)at=v.n;s.step({tx,autoSkill:true});}
    const end=s.view().n;
    assert.equal(s.view().phase,'arena','L'+L);assert.ok(end<at*1.5,`L${L} ${at} at three quarters, ${end} at the boss`);
  }
});
test('2장은 1장 마지막 판의 속도에서 시작해 점점 빨라지고, 종류마다 속도 규칙이 하나다',()=>{
  const speeds=l=>new Map(l.foes.filter(f=>f.z<l.arenaZ&&f.spd>0).map(f=>[f.elite??f.kind,f.spd]));
  const end=speeds(prepareC01CampaignLevel(115)),last=prepareC01CampaignLevel(115);let before=0;
  for(let L=1;L<=C02_LEVELS;L++){
    const l=prepareC02CampaignLevel(L),m=speeds(l);
    assert.ok(l.speed>=last.speed&&l.pursuit>=last.pursuit,'L'+L);
    for(const [k,v] of [['grunt',end.get('grunt')],['runner',end.get('runner')]])if(m.has(k)&&v)assert.ok(m.get(k)>=v-.01,`L${L} ${k} ${m.get(k)} < ${v}`);
    if(m.has('grunt')){assert.ok(m.get('grunt')>=before);before=m.get('grunt');}
  }
});
test('2장 무리는 걷는 졸개만이 아니다: 길 적의 여섯에 하나쯤이 특수 좀비고 한 판에 여러 종류가 섞인다',()=>{
  const kinds=[],share=[];
  for(const l of roads){
    const road=l.foes.filter(f=>f.z<l.arenaZ);
    kinds.push(new Set(road.map(f=>f.elite??f.kind)).size);share.push(road.filter(f=>f.elite||['brute','spit'].includes(f.kind)).length/road.length);
  }
  assert.ok(median(kinds)>=7,median(kinds)+' kinds');assert.ok(median(share)>=.17,median(share)+' specials');   // was .22; each now stands about eight times longer, so fewer of them press as hard and the crowd stays as thick
  for(const [region,pool] of Object.entries(REGION_MIX)){assert.ok(pool.length>=4,region);for(const k of pool)assert.ok(MAP_FOES[k]);}
});
test('the walk hordes are sized by keeps the start and the end',()=>{
  const level=roads[0],end=level.par*.65,walk=troopWalk(level,32,end);
  assert.equal(walk(1),32);assert.ok(Math.abs(walk(level.arenaZ)/end-1)<1e-6);
});
test('보스 진입 110%와 움직이는 봇의 ★1 성공을 따로 판정한다',async()=>{
  assert.deepEqual(campaignDifficulty(100,110,0),{par:100,arrivalTarget:110,arrivalMet:true,success:false});
  assert.deepEqual(campaignDifficulty(145,159,1),{par:145,arrivalTarget:160,arrivalMet:false,success:true});
  assert.equal(campaignDifficulty(145,160,3).arrivalMet,true);
  assert.equal(campaignDifficulty(145,0,0).arrivalMet,false);
  const game=await loadGame(),r=runEncounter(game,1);
  assert.equal(r.par,game.core.parFor(game.level(1,2)));
  assert.equal(r.arrivalMet,r.arrive*10>=r.par*11);
  assert.equal(r.success,r.stars>=1);
  assert.equal(r.success,r.won);
});
test('L10-12: the squad meets foes for most of the road and the first upgrades still pass',async()=>{
  const game=await loadGame();
  // APPROVED-DIFF 2026-12-29 (user: 2장은 1장 마지막보다 올라가야 한다): a squad with half the upgrades passes L11-12; one with none may not.
  for(const L of [10,11,12]){
    for(const [gear,hero] of [['high','fox'],['mid','mungchi']]){
      const r=runEncounter(game,L,{gear,hero,dodgeGimmicks:true});
      assert.ok(r.won,`L${L} ${gear} ${hero} ${r.fail}`);
      assert.ok(r.empty/r.road<(L===10?.46:.41),`L${L} ${gear}: ${r.empty} of ${r.road} s without a foe`);   // was .64-.80
      assert.ok(r.kills>=(L===10?80:140),`L${L} ${r.kills} kills`);                                           // was 18-47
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
  for(const [hero,least] of [['mungchi',4],['fox',8]])assert.ok(runRaid(g,2,8,{hero,lv:5}).share.hero>=least,hero);   // was 1%, 7%; the wave has less HP since 2026-12-29, so the guard finishes more of it before the captain's grenade lands
});
test('stages the first version took away are won again',async()=>{
  const game=await loadGame(),content=await createProductBattleContent();
  // APPROVED-DIFF 2026-12-29: 표준 강화의 사격을 버티게 체력을 올려, 하나도 사지 않은 부대는 L87을 더는 이기지 못한다(L22는 이긴다).
  // 예고를 무시하고 걷는 봇으로도 이겨야 한다. 회피를 켜서 통과시키지 않는다(독립 검증 2026-12-29).
  for(const [L,gear,hero] of [[22,'low','mungchi'],[42,'mid','penguin'],[61,'mid','mungchi'],[87,'mid','fox'],[13,'mid','mungchi'],[13,'high','mungchi']])assert.ok(runEncounter(game,L,{gear,hero}).won,`L${L} ${gear} ${hero}`);
  // APPROVED-DIFF 2026-12-28: this bot never steers away from a saw and now loses L61 with 뭉치; one that dodges wins it.
  assert.ok(runEncounter(game,61,{gear:'high',hero:'mungchi'}).won);
  assert.ok(runEncounter(game,63,{gear:'high',hero:'penguin'}).won,'L63 penguin');
  // B3/B7: preserve the exact prior road/loadout/skill choice, but the player
  // must dodge at the boss. The old no-dodge victory requirement predates B7.
  for(const L of [45,76]){
    const spec={stageId:L,policy:'greedy',loadout:{start:52,fire:20,hero:{id:'mungchi',lv:7,charge:35},weapon:'rifle',experimental:true},growthV3:true,traceFoes:false,restoreTick:0};
    const level=prepareC02CampaignLevel(L), opts={campaignChapter:2,skillTiming:'contextual'};
    const still=await runTrial(spec,content,level,opts);
    assert.ok(still.bossS!==null&&still.outcome==='lost'&&still.current===0,`L${L} stationary ${still.outcome}`);
    for(const steer of [{react:.35},{react:.5,miss:.25,seed:1}]){
      const moving=await runTrial(spec,content,level,{...opts,arenaSteer:arenaBot(steer)});
      assert.ok(moving.outcome==='won'&&moving.stars>=1,`L${L} moving ${moving.outcome}`);
    }
  }
});
// 독립검증 2026-12-31: a road that brings the full squad must not make a boss that beat a still squad (B7) lose to one. These were lost on main and won on the first version of CD-BAL §3.33.
test('2장 L14 방울 소총 편성은 정지하면 지고 회피하면 별 둘을 받는다',async()=>{
  const game=await loadGame(),opts={gear:'high',team:'strong',hero:'penguin',weapon:'marksman',seed:2};
  const still=runEncounter(game,14,{...opts,hold:0}),moving=runEncounter(game,14,opts);
  assert.ok(still.bossS>0&&still.left===0&&!still.won);
  assert.equal(still.arrive,moving.arrive);
  assert.ok(moving.won&&moving.stars>=2);
});

test('2장 L22 방울 포격 편성은 보스 앞에서 회피해야 이긴다',async()=>{
  const game=await loadGame(),opts={gear:'high',team:'strong',hero:'penguin',weapon:'rifle',seed:2};
  const still=runEncounter(game,22,{...opts,hold:0}),moving=runEncounter(game,22,opts);
  assert.ok(still.bossS>0&&still.left===0&&!still.won);
  assert.equal(still.arrive,moving.arrive);
  assert.ok(moving.won&&moving.stars>=1);
});

test('2장 L14 나비 저격 편성은 보스 앞에 멈추면 지고 회피하면 이긴다',async()=>{
  const game=await loadGame(),opts={gear:'high',team:'strong',hero:'nabi',weapon:'rifle',seed:2};
  const still=runEncounter(game,14,{...opts,hold:0}),moving=runEncounter(game,14,opts);
  assert.ok(still.bossS>0&&still.left===0&&!still.won);
  assert.equal(still.arrive,moving.arrive);
  assert.ok(moving.won&&moving.stars>=1);
});

test('일찍 다 자란 표준 부대도 보스 앞에 가만히 서 있으면 진다',async()=>{
  const content=await createProductBattleContent();
  for(const [L,weapon] of [[11,'shotgun'],[12,'rifle'],[12,'marksman'],[20,'rifle'],[41,'rifle'],[56,'shotgun'],[60,'rifle'],[72,'shotgun']]){
    const t=await runTrial({stageId:L,policy:'greedy',loadout:{start:52,fire:20,hero:{id:'mungchi',lv:7,charge:35},weapon,experimental:true},growthV3:true,traceFoes:false,restoreTick:0},content,prepareC02CampaignLevel(L),{campaignChapter:2,skillTiming:'contextual'});
    assert.ok(t.bossS!==null&&t.outcome==='lost',`L${L} ${weapon} ${t.outcome} with ${t.current}`);
  }
});
test('방어전: a town with only a tower and a barricade is not saved by a strong captain alone',async()=>{
  // APPROVED-DIFF 2026-12-29(사용자: 방어전 적이 너무 튼튼하다, 바리케이드가 길을 막게): the last night is held now, with less than half of the guard left.
  const g=await loadRaid();assert.equal(runRaid(g,2,5,{town:'few',hero:'fox',lv:7}).won,false,'2-5');
  const last=runRaid(g,2,12,{town:'few',hero:'fox',lv:7});assert.ok(!last.won||last.end<50,'2-12 '+last.end);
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
      for(const q of cues)if(q.kind==='loss'&&q.cause==='bomb'&&v.n>=40)blasts.push(q.raw/v.n);   // a blast takes at least two, whatever is left
    }
    near+=seen.size;
  }
  assert.ok(roads.every(l=>l.foes.every(f=>f.elite!=='bomb'||f.as==='bomb-dodge')));
  for(let L=1;L<=C1_LEVELS;L++)assert.ok(prepareC01CampaignLevel(L).foes.every(f=>f.as!=='bomb-dodge'),'chapter one keeps its own');
  assert.ok(near>=8,`${near} came near`);assert.ok(touched>=1,`${touched} touched`);
  assert.ok(blasts.length&&blasts.every(b=>b>=.07&&b<=.1),`${blasts.map(b=>(b*100).toFixed(1))}% a blast`);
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

test('시험판의 2장 패배 재도전만 같은 레벨로 바로 출격한다',async()=>{
  const {retryCampaign}=await import('../../testlab/play.js');
  const calls=[],event={preventDefault:()=>calls.push('prevent'),stopImmediatePropagation:()=>calls.push('stop')};
  const state={L:56,cyc:2,phase:'lost'},lab={mode:'result',state,app:{active:()=>null},startLevel:(...args)=>calls.push(args)};
  assert.equal(retryCampaign(event,lab),true);
  assert.deepEqual(calls,['prevent','stop',[56,{quick:true,cycle:2}]]);
  calls.length=0;
  for(const st of [{...state,phase:'won'},{...state,cyc:1},{...state,raid:{}},{...state,endless:{}}])assert.equal(retryCampaign(event,{...lab,state:st}),false);
  assert.equal(retryCampaign(event,{...lab,mode:'pause'}),false);
  assert.equal(retryCampaign(event,{...lab,app:{active:()=>({})}}),false);
  assert.deepEqual(calls,[]);
});

test('모래 고개 세 길은 첫 증원 뒤 서로 다른 선두와 피할 수 있는 함정을 만난다',()=>{
  for(const [L,leaders] of [[1,['leap','shield']],[2,['bomb','shield']],[6,['leap','bomb','shield']]]){
    const level=prepareC02CampaignLevel(L);
    assert.deepEqual(level,prepareC02CampaignLevel(L));
    for(const kind of leaders)assert.ok(level.foes.some(f=>f.elite===kind&&f.z>level.rows[0].z&&f.z<level.arenaZ),L+' '+kind);
    for(const f of level.foes.filter(f=>['leap','bomb'].includes(f.elite))){
      const line=level.foes.filter(o=>o.elite===f.elite&&Math.abs(o.z-f.z)<1);
      assert.ok(line.some(o=>o.x<-3)&&line.some(o=>o.x>3),L+' '+f.elite+' '+f.z);
    }
    const traps=L===2?level.rocks:level.mines;
    assert.ok(traps.length>=4);
    assert.ok(traps.every(t=>level.rows.every(r=>Math.abs(t.z-r.z)>9)));
    assert.ok([-3,-2,-1,0,1,2,3].some(x=>traps.every(t=>Math.abs(x-t.x)>1.2)));
  }
});

test('도약 예고는 전진할 곳에 고정된다. 직진하면 맞고 옆으로 비키면 피한다',async()=>{
  const g=await loadGame(),level=g.level(1,2);
  for(const dodge of [false,true]){
    const s=g.create({content:g.content,level,runId:'leap',biome:level.mapId,bossGap:g.core.BOSS_GAP,
      start:52,fire:20,weapon:'rifle',growthV3:g.growthV3Stage(1,2),troopPromotion:true,hero:{id:'mungchi',lv:7,charge:35}});
    let tx=0,loss=0,landings=0,side=0;
    const targets=new Map();
    while(!s.result()&&s.view().phase!=='arena'&&s.view().tick<3600){
      const v=s.view(),marks=v.telegraphs.filter(t=>t.kind==='leap');
      if(v.tick%15===0)tx=roadX(level,v,'medic');
      for(const mark of marks){
        if(!targets.has(mark.at)){
          assert.ok(mark.z>v.squad.z);
          targets.set(mark.at,mark);
        }
        assert.deepEqual(mark,targets.get(mark.at));
      }
      if(!marks.length)side=0;else tx=dodge?side||=marks[0].x>0?-4:4:v.squad.x; // one that walks straight on, whatever the next gate asks; one that dodges keeps its side until the last of them has landed
      s.step({tx,autoSkill:true});
      const due=marks.some(t=>Math.abs(t.at-v.t)<.02);
      for(const c of s.cues()){
        if(c.kind==='foeAct'&&c.act==='leap'&&c.ok&&due)landings++;
        if(c.kind==='loss'&&c.cause==='leap'){
          assert.ok(due);
          loss+=c.amount;
        }
      }
    }
    assert.ok(landings>0);
    assert.equal(loss>0,!dodge);
  }
});

test('모래 고개에서 도약과 자폭이 실제로 명중하고 움직이는 표준 부대가 통과한다',async()=>{
  const g=await loadGame();
  for(const L of [1,2,6]){
    const r=runEncounter(g,L);
    assert.ok(r.success,'L'+L);
    if(L>1)assert.ok(r.hurt.bomb>0,'L'+L);
    if(L===6)assert.ok(r.hurt.leap>0,'L'+L); // on L1 this bot happens to change lanes for a gate as they jump; the test above walks straight there
  }
});

// Production catalog, actual simulation: check the outcome, not merely foeAct.
test('대포·땅굴·도약·독침 예고는 전진 부대에 맞고 옆으로 피할 수 있다',async()=>{
  const {createBattle,restoreBattle}=await import('../../assets/battle/runtime.js');
  const content=await createProductBattleContent();
  for(const [def,z,cause] of [['cannon',26,'cannon'],['mole',16,'mole'],['leap',23,'leap'],['spit',16,'spit']]){
    const results=[];
    for(const dodge of [false,true]){
      let bt=createBattle({content,config:{runId:'gimmick:'+def,seed:7,squad:'bsquad:main',stage:{speed:8,rows:[],props:[],foes:[{def:'bfoe:'+def,x:0,z,hp:5000,attack:10}],window:{ahead:96,back:4}},mode:{win:'boss',kind:'campaign',level:5,spitLead:true,growthV3:30},initial:{troops:52},loadout:{specials:[],facilities:[],specialCap:4}}});
      let first=null,tx=0,loss=0,restored=false;
      for(let i=0;i<220&&!bt.result();i++){
        const v=bt.view();const warning=[...v.telegraphs.filter(t=>['leap','burrow'].includes(t.kind)),...v.spitFlights,...v.cannonFlights].sort((a,b)=>a.at-b.at)[0];
        if(warning){
          first??=warning;
          if(warning.at===first.at){assert.equal(warning.x,first.x);assert.equal(warning.z,first.z);}
          if(!restored){bt=restoreBattle({content,checkpoint:bt.checkpoint()});restored=true;}
          if(dodge)tx=warning.x>=0?-5:5;
        }
        bt.step({tx});
        for(const c of bt.cues())if(c.kind==='loss'&&c.cause===cause)loss+=c.amount;
      }
      assert.ok(first&&restored,def);results.push(loss);
    }
    assert.ok(results[0]>0,def+' straight');assert.equal(results[1],0,def+' evade');
  }
});


test('도약 좀비는 예고 중 웅크린 뒤 표시 좌표를 연속 이동하고 기존 착지 순간에만 피해를 준다',async()=>{
  const {createBattle,restoreBattle}=await import('../../assets/battle/runtime.js');
  const {newCampaignDisplay,syncCampaignView}=await import('../../assets/battle/campaign-view.js');
  const content=await createProductBattleContent();
  const config={runId:'leap-flight',seed:7,squad:'bsquad:main',stage:{speed:8,rows:[],props:[],foes:[{def:'bfoe:leap',x:0,z:23,hp:5000,attack:10}],window:{ahead:96,back:4}},mode:{win:'boss',kind:'campaign',level:5,spitLead:true,growthV3:30},initial:{troops:52},loadout:{specials:[],facilities:[],specialCap:4}};
  const level={L:5,speed:8,arenaZ:120,rows:[],params:{}};
  for(const dodge of [false,true]){
    const bt=createBattle({content,config});
    const screen=newCampaignDisplay(level), travel=[];
    let mark, crouch, restored, loss=0, landings=0, landingFx=0, tx=0;
    for(let i=0;i<220&&!bt.result();i++){
      const digest=bt.digest();
      syncCampaignView(screen,bt,{events:true});
      assert.equal(bt.digest(),digest,'display never changes battle');
      const v=bt.view(), f=v.foes.find(f=>f.def==='bfoe:leap'), drawn=screen.foes.find(f=>f.elite==='leap');
      if(screen.ev.some(e=>e.t==='leap')){landingFx++;assert.ok(screen.ev.some(e=>e.t==='leap'&&e.x===mark.x&&e.z===mark.z));}
      if(f?.leap){
        const warning=v.telegraphs.find(t=>t.kind==='leap');
        mark??=warning;assert.deepEqual(warning,mark);
        assert.equal(drawn.x,f.x);assert.equal(drawn.z,f.z);
        if(dodge)tx=mark.x>=0?-5:5;
        crouch??=[f.x,f.z];
        assert.deepEqual([f.x,f.z],crouch,'authoritative hurt box stays at departure until original judgement tick');
        if(drawn.lp===1){assert.deepEqual([drawn.lpX,drawn.lpZ,drawn.lpLift],[...crouch,0]);}
        if(drawn.lp===2){
          assert.equal(drawn.lpDuration,.35);
          travel.push([drawn.lpX,drawn.lpZ,drawn.lpLift]);
          if(!restored&&travel.length===10){
            restored=restoreBattle({content,checkpoint:bt.checkpoint()});
            const resumed=newCampaignDisplay(level);
            syncCampaignView(resumed,restored,{events:false});
            const r=resumed.foes.find(f=>f.elite==='leap');
            assert.deepEqual([r.lpX,r.lpZ,r.lpLift],travel.at(-1),'restore resumes the same visible midair frame');
            assert.ok(!resumed.ev.some(e=>e.t==='leap'),'restoring does not replay landing');
          }
        }
      }
      bt.step({tx});
      if(restored){restored.step({tx});assert.equal(restored.digest(),bt.digest());}
      for(const c of bt.cues()){
        if(c.kind==='foeAct'&&c.act==='leap'&&c.landing&&c.ok){landings++;assert.equal(c.x,mark.x);assert.equal(c.z,mark.z);}
        if(c.kind==='loss'&&c.cause==='leap'){assert.ok(Math.abs(bt.view().t-mark.at)<.02);loss+=c.amount;}
      }
    }
    assert.ok(crouch&&restored&&travel.length>=17);
    assert.ok(travel.at(-1)[1]<travel[0][1]);
    const distances=travel.slice(1).map((p,i)=>Math.hypot(p[0]-travel[i][0],p[1]-travel[i][1]));
    assert.ok(distances.every(d=>d<1),'no warp');
    assert.ok(Math.hypot(travel.at(-1)[0]-mark.x,travel.at(-1)[1]-mark.z)<1);
    assert.ok(Math.max(...travel.map(p=>p[2]))>1.9);
    assert.ok(travel.at(-1)[2]<.35,'arc comes back to ground at original landing');
    assert.equal(landings,1);assert.equal(landingFx,1);assert.equal(loss>0,!dodge);
  }
});

test('공중 도약 좀비의 실제 명중·사망 효과는 움직이는 몸에서 보이고 착지는 취소된다',async()=>{
  const {createBattle}=await import('../../assets/battle/runtime.js');
  const {newCampaignDisplay,syncCampaignView,leapDisplayPose}=await import('../../assets/battle/campaign-view.js');
  const content=await createProductBattleContent();
  const config={runId:'leap-flight',seed:7,squad:'bsquad:main',stage:{speed:8,rows:[],props:[],foes:[{def:'bfoe:leap',x:0,z:23,hp:50,attack:10}],window:{ahead:96,back:4}},mode:{win:'boss',kind:'campaign',level:5,spitLead:true,growthV3:30},initial:{troops:52},loadout:{specials:[],facilities:[],specialCap:4}};
  const bt=createBattle({content,config}),screen=newCampaignDisplay({L:5,speed:8,arenaZ:120,rows:[],params:{}});
  let hits=0,kills=0,mark,prior;
  for(let i=0;i<220&&!bt.result();i++){
    const v=bt.view();
    syncCampaignView(screen,bt,{events:true});
    const f=screen.foes.find(f=>f.elite==='leap');
    if(f?.lpMotion)mark??=f.lpMotion;
    const cues=bt.cues();
    for(const c of cues.filter(c=>c.kind==='shotHit'&&c.target==='foe')){
      const m=f?.lpMotion??prior?.lpMotion;
      if(!m||v.t<=m.at-m.duration||v.t>=m.at)continue;
      const pose=leapDisplayPose(m,v.t);
      const e=screen.ev.find(e=>e.t==='shotHit'&&e.proj===c.proj);
      assert.ok(e&&e.airY>0,'real shot hit has an airborne flash');
      assert.ok(Math.abs(e.z-(c.z+pose.lpZ-m.oz))<1e-9,'same hit tick, sprite-space effect rather than abandoned origin');
      hits++;
    }
    for(const c of cues.filter(c=>c.kind==='kill'&&c.def==='bfoe:leap')){
      assert.ok(prior?.lp===2&&!f&&v.t<mark.at);
      const pose=leapDisplayPose(prior.lpMotion,v.t), e=screen.ev.find(e=>e.t==='kill');
      assert.equal(c.z,prior.lpMotion.oz,'BR death point remains original');
      assert.ok(e&&e.airY>0&&Math.abs(e.z-pose.lpZ)<1e-9&&e.z<c.z-1,'death puff follows airborne body');
      kills++;
    }
    assert.ok(!cues.some(c=>c.kind==='foeAct'&&c.act==='leap'&&c.landing));
    assert.ok(!screen.ev.some(e=>e.t==='leap'),'a killed leap never lands');
    assert.ok(!cues.some(c=>c.kind==='loss'&&c.cause==='leap'));
    prior=f;bt.step({tx:0});
  }
  assert.ok(hits>0);assert.equal(kills,1);
});

test('2장 L47: 잠복 예고를 보고 늦게 들어가면 출현 피해, 반대편에 있으면 회피',async()=>{
  const game=await loadGame(),L=47,level=game.level(L,2),g=GEAR.low;
  const losses=[];
  for(const dodge of [false,true]){
    const s=game.create({content:game.content,level,runId:'mole:'+L,biome:level.mapId,bossGap:game.core.BOSS_GAP,star3Troops:game.core.starGoals(game.core.parFor(level),level).three,start:g.start,fire:g.fire,weapon:'rifle',growthV3:game.growthV3Stage(L,2),spitLead:true,troopPromotion:true,hero:{id:'mungchi',lv:g.lv,charge:35},traceFoes:true});
    let tx=0,loss=0,warn=false,emerge=false;
    while(!s.result()&&s.view().phase!=='arena'&&s.view().tick<12000){
      const v=s.view();if(v.tick%15===0)tx=roadX(level,v,'medic');
      const w=v.telegraphs.find(t=>t.kind==='burrow');
      if(w){warn=true;tx=dodge||w.at-v.t>.33?(w.x>0?-4.5:4.5):w.x;}
      s.step({tx,autoSkill:true});
      for(const c of s.cues()){
        if(c.kind==='loss'&&c.cause==='mole')loss+=c.amount;
        if(c.kind==='foeAct'&&c.act==='emerge'&&c.ok)emerge=true;
      }
    }
    assert.ok(warn&&emerge,'real L47');losses.push(loss);
  }
  assert.ok(losses[0]>0);assert.equal(losses[1],0);
});

// ---- 닿으면 실제로 아픈가 (사용자 2026-12-29: 승률보다 요소마다 효과가 있는지 먼저) ----
const lone=(def,troops,{hp=1e6,...stage}={})=>({runId:'lone:'+def,seed:7,squad:'bsquad:main',stage:{speed:8,rows:[],props:[],foes:def?[{def:'bfoe:'+def,x:0,z:26,hp}]:[],window:{ahead:96,back:14},...stage},
  mode:{win:'boss',kind:'campaign',level:5,spitLead:true,growthV3:105},initial:{troops},loadout:{specials:[],facilities:[],specialCap:4}});
const walk=(bt,ticks=480,tx=0)=>{const loss={};let side=0;for(let i=0;i<ticks&&!bt.result();i++){bt.step({tx});side=Math.max(side,Math.abs(bt.view().squad.x-tx));for(const c of bt.cues())if(c.kind==='loss')loss[c.cause]=(loss[c.cause]??0)+c.amount;}return {loss,side,bt};};
test('적의 공격은 큰 부대에도 아프다: 600명에게 닿으면 병력의 몫을 잃고 작은 부대의 피해는 그대로다',async()=>{
  const {createBattle}=await import('../../assets/battle/runtime.js'),content=await createProductBattleContent();
  const hit=(def,n,cause)=>walk(createBattle({content,config:lone(def,n)})).loss[cause]??0;
  for(const [def,cause,small,big] of [['cannon','cannon',[1,3],[22,26]],['leap','leap',[6,6],[28,32]],['mole','mole',[6,6],[34,38]],['spit','spit',[2,2],[10,26]],['brute','foe',[8,8],[23,25]],['grunt','foe',[3,3],[8,10]],['mycelium','mycelium',[11,11],[30,45]],['cart','prop',[4,4],[17,19]]]){
    const a=hit(def,50,cause),b=hit(def,600,cause);
    assert.ok(a>=small[0]&&a<=small[1],`${def} 50명 ${a}`);assert.ok(b>=big[0]&&b<=big[1],`${def} 600명 ${b}`);
  }
});
test('옆바람: 손가락을 가만히 두면 1m 넘게 밀리고, 반대로 끌면 버틴다',async()=>{
  const {createBattle}=await import('../../assets/battle/runtime.js'),content=await createProductBattleContent();
  const blown=lean=>{const bt=createBattle({content,config:lone(null,300,{winds:[{z0:20,z1:36,vx:3}]})});while(bt.view().squad.z<32){bt.step({tx:bt.view().squad.z>20?lean:0});}return bt.view().squad.x;};
  assert.ok(blown(0)>1.2&&blown(0)<1.7,String(blown(0)));assert.ok(Math.abs(blown(-1.45))<.1,String(blown(-1.45)));
});
test('분열 좀비의 새끼는 어미 체력의 4분의 1로 나온다',async()=>{
  const {createBattle}=await import('../../assets/battle/runtime.js'),content=await createProductBattleContent();
  const bt=createBattle({content,config:lone('split',300,{hp:400})}),born=bt.view().foes[0].maxHp;let kids=[];
  for(let i=0;i<240&&!kids.length;i++){bt.step({tx:0});kids=bt.view().foes.filter(f=>f.def==='bfoe:runner');}
  assert.equal(kids.length,2);assert.ok(kids.every(k=>Math.abs(k.maxHp-born/4)<1e-6),JSON.stringify(kids[0]));
});
test('뭉치의 충격파는 길에 적이 보이면 닿을 때까지 기다렸다가 나간다',async()=>{
  const g=await loadGame(),G=GEAR.high;let casts=0,met=0;
  for(const L of [5,30,50,70]){
    const level=g.level(L,2),s=g.create({content:g.content,level,runId:'horn:'+L,biome:level.mapId,bossGap:g.core.BOSS_GAP,star3Troops:g.core.starGoals(g.core.parFor(level),level).three,start:G.start,fire:G.fire,weapon:'rifle',growthV3:g.growthV3Stage(L,2),spitLead:true,troopPromotion:true,hero:{id:'mungchi',lv:G.lv,charge:35},traceFoes:true});
    let tx=0;
    while(!s.result()&&s.view().phase!=='arena'&&s.view().tick<12000){
      const v=s.view();if(v.tick%15===0)tx=roadX(level,v,'medic');s.step({tx,autoSkill:true});const cues=s.cues();
      if(cues.some(c=>c.kind==='allied'&&c.what==='skill'&&c.source==='hero'&&c.ok)){const ahead=v.foes.filter(f=>f.z>v.squad.z&&f.z<v.squad.z+40);if(!ahead.length)continue;casts++;if(ahead.some(f=>f.z<v.squad.z+20))met++;}
    }
  }
  assert.ok(casts>=3&&met===casts,`${met}/${casts}`);   // was 1 in 20
});
test('출격 카드의 길 유형: 2장이 한 가지로 읽히지 않는다',async()=>{
  const {prepareCampaignStageDefinition,stageTypeText}=await import('../../assets/mode/campaign-stage-definition.js');
  const names=new Map();for(let L=1;L<=90;L++){const n=stageTypeText(prepareCampaignStageDefinition(L,2)).name;names.set(n,(names.get(n)??0)+1);}
  assert.ok(names.size>=8);assert.ok(Math.max(...names.values())<=30,JSON.stringify([...names]));
});

/** One road walked by the bot at 표준: seconds a foe stands from the first hit to its death, and gates where a warning ran while the squad picked a cell. */
async function walkRoad(game,L,see){
  const level=game.level(L,2),par=game.core.parFor(level),G=GEAR.high;
  const s=game.create({content:game.content,level,runId:'walk:'+L,biome:level.mapId??game.biomeOf(L).id,bossGap:game.core.BOSS_GAP,star3Troops:game.core.starGoals(par,level).three,start:G.start,fire:G.fire,weapon:'rifle',
    growthV3:game.growthV3Stage(L,2),spitLead:true,troopPromotion:true,hero:{id:'fox',lv:G.lv,charge:35},supports:[{id:'nabi',lv:5}],ammo:[],traceFoes:true});
  let tx=0;
  while(!s.result()&&s.view().phase!=='arena'&&s.view().tick<60*220){const v=s.view();if(v.tick%15===0)tx=roadX(level,v,'medic');see(v,level);s.step({tx,autoSkill:true});}
  return s;
}
// 사용자 2026-12-29: "표준강화에서도 적의 체력이 너무 약하다 그래도 몇초는 맞아줘야하는데". 6f23b46에서 같은 셈으로 특수 좀비는 0.07~0.13초, 걷는 좀비는 0~0.07초였다. 사거리 24m와 다가오는 속도 때문에 1.6초쯤이 끝이다.
test('표준 강화의 사격을 맞고도 버틴다: 가운데 값으로 특수 좀비 0.3초, 걷는 좀비 0.1초를 넘는다',async()=>{
  const game=await loadGame(),plain=[],special=[];
  for(const L of [10,22,47]){
    const first=new Map(),full=new Map();let before=[];
    await walkRoad(game,L,v=>{
      const now=new Set(v.foes.map(f=>f.id));
      for(const f of before)if(!now.has(f.id)&&f.z>v.squad.z+2.5)(['mob','mob-runner'].includes(f.def.slice(5))?plain:special).push(first.has(f.id)?v.t-first.get(f.id):0);
      for(const f of v.foes){if(!full.has(f.id))full.set(f.id,f.hp);if(!first.has(f.id)&&f.hp<full.get(f.id)-1e-6)first.set(f.id,v.t);}
      before=v.foes.map(f=>({id:f.id,z:f.z,def:f.def}));
    });
  }
  assert.ok(plain.length>200&&special.length>30,plain.length+' '+special.length);
  assert.ok(median(plain)>=.1,'walkers '+median(plain));assert.ok(median(special)>=.3,'specials '+median(special));
});
// 독립 검증 2026-12-29: L1과 L74에서 도약 예고를 피하다 증원 게이트를 놓쳐 졌다. 게이트 너머의 도약 좀비가 20m 앞에서 뛰어, 예고가 게이트를 고르는 때에 떴다.
test('게이트를 고르는 동안에는 도약과 땅굴 예고가 뜨지 않는다',async()=>{
  const game=await loadGame();let leaps=0;
  for(const L of [71,74,86])await walkRoad(game,L,(v,level)=>{
    const gate=Math.min(...level.rows.map(r=>r.z).filter(z=>z>v.squad.z)),aimed=v.telegraphs.filter(t=>t.source==='foe'&&['leap','burrow'].includes(t.kind)&&t.at>v.t);
    leaps+=aimed.length;
    if(gate-v.squad.z<7)assert.equal(aimed.length,0,`L${L} gate ${gate}`);
  });
  assert.ok(leaps>0);
  for(const [L,hero] of [[1,'mungchi'],[74,'mungchi'],[74,'fox']])assert.ok(runEncounter(game,L,{gear:'high',hero,dodgeGimmicks:true}).won,`L${L} ${hero}`);
});

// CD-BAL §3.36: shots pass number gates, so these squads reached the boss a little bigger and beat it standing still (B7).
test('탄환이 게이트를 지나가도 2장 보스 앞에 서 있으면 지고 피하면 이긴다',async()=>{
  const game=await loadGame();
  for(const [L,o] of [[10,{team:'plain',hero:'puppy'}],[20,{team:'plain',hero:'penguin'}],[23,{team:'strong',hero:'penguin',weapon:'marksman'}],[73,{team:'strong',hero:'nabi'}],[87,{team:'plain',hero:'puppy'}]]){
    const still=runEncounter(game,L,{gear:'high',seed:2,...o,hold:0}),moving=runEncounter(game,L,{gear:'high',seed:2,...o});
    assert.ok(still.bossS>0&&!still.won,`L${L} standing`);assert.ok(moving.won,`L${L} moving`);
  }
});
// 2027-01-02 독립 확인: 강화 값을 이은 뒤 2장에는 15~17단계로 들어온다. 20단계에 맞춰 둔 판에서 그 부대가 피해도 지면 안 된다.
test('2장에 막 들어온 15단계 부대도 L8 · 14 · 20을 피하면 절반 넘게 이기고, 20단계라도 서 있으면 진다',async()=>{
  const {playStage}=await import('../../tools/map-type-check.mjs'),content=await createProductBattleContent();
  const run=(L,g,o)=>playStage(content,L,{unit:'medic',start:12+2*g,fire:g,heroLv:g<17?6:7,supports:[{id:'nabi',lv:5}],...o});
  // [판, 대장 둘 × 총 셋 × 시드 셋 가운데 이겨야 할 수]. 맞추기 전에는 8 · 5 · 9번이었다.
  for(const [L,least] of [[8,11],[14,9],[20,11]]){
    const moving=[1,2,3].flatMap(seed=>['rifle','shotgun','marksman'].flatMap(weapon=>['mungchi','fox'].map(hero=>run(L,15,{hero,weapon,seed}))));
    assert.ok(moving.filter(r=>r.won).length>=least,`L${L} ${moving.map(r=>r.left)}`);
    for(const weapon of ['rifle','shotgun','marksman'])assert.equal(run(L,20,{hero:'mungchi',weapon,hold:0}).won,false,`L${L} ${weapon}`);
  }
});
