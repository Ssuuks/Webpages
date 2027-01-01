import {readFileSync} from 'node:fs';
import {sendOpen} from '../../assets/send.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import {C02_LEVELS,C02_REGIONS,c02RegionAt,c02ChaptersCleared,c02Playable} from '../../assets/c02.js';
import {c02BalanceIds,c02BossHpMul,c02RoadHp,C02_MAP_TYPES,C02_FOE_REPLACEMENTS,reuseC02Foes} from '../../assets/mode/c02-balance.js';
import {prepareC02CampaignLevel,c02StageAt} from '../../assets/mode/c02-campaign.js';
import {createCampaignSession,mainStoryLevel,projectCampaignStage} from '../../assets/battle/campaign-session.js';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {newCampaignDisplay} from '../../assets/battle/campaign-view.js';
import {prepareDonorLevel,prepareLevel} from '../../assets/core.js';

test('C02 independent region indices and a separate final boss',()=>{
  assert.equal(C02_LEVELS,90);
  assert.deepEqual(C02_REGIONS.map(r=>[r.mapId,r.start,r.end]),[
    ['desert',1,15],['snow',16,25],['forest',26,40],['lava',41,55],['city',56,70],['park',71,90],
  ]);
  assert.equal(c02RegionAt(26).mapId,'forest');
  assert.equal(c02RegionAt(91),undefined);
  assert.equal(c02ChaptersCleared(15),0);
  assert.equal(c02ChaptersCleared(16),1);
  assert.equal(c02ChaptersCleared(90),5);
  assert.equal(c02Playable(89),true);
  assert.equal(c02Playable(90),true);
  assert.equal(prepareC02CampaignLevel(90).bossId,'bboss:last-parade');
  assert.throws(()=>prepareC02CampaignLevel(91),/Unknown C02 stage/);
});

test('90 real G01/BR sessions retain donor routes but have C02 stage identity',async()=>{
  const content=await createProductBattleContent();
  for(let L=1;L<=C02_LEVELS;L++){
    const profile=c02StageAt(L), level=prepareC02CampaignLevel(L);
    const donor=mainStoryLevel(prepareDonorLevel(profile.sourceLevel));
    const plan=C02_FOE_REPLACEMENTS[profile.id],changedIds=new Set(plan?.ids??(plan?[plan.id]:[]));
    if(!c02BalanceIds.includes(profile.id)&&!C02_MAP_TYPES[profile.id]){
      // APPROVED-DIFF (2026-12-26, full balance): C02 is fitted to the squad its open upgrades allow, so road foes carry one HP curve. Bodies, places and kinds stay the donor's.
      const hard=x=>Math.max(1,Math.round(x*c02RoadHp(L)));
      // APPROVED-DIFF 2026-12-29 (user: 2장은 1장 끝 속도에서 이어진다): every kind walks by the chapter's one pace; nothing else changes.
      const spd=v=>v>0?Math.round(v*(1.7+.5*(L-1)/89)*1000)/1000:v;
      const own=donor.foes.map(f=>({...f,spd:spd(f.spd),hp:hard(f.hp),...(Number.isFinite(f.max)?{max:hard(f.max)}:{})}));
      const scaled=own;
      // APPROVED-DIFF 2026-12-28 (user: 적 병력을 늘려 쓸어버리는 쾌감, CD-BAL §3.27): hordes are added behind the donor's ids, and its plain walkers keep 60% of their HP. APPROVED-DIFF 2026-12-28 (user): 추격전 is gone.
      const thin=f=>f.z<level.arenaZ&&!f.elite&&!f.as&&(f.kind==='grunt'||f.kind==='runner')?{...f,hp:Math.max(1,Math.round(f.hp*600)/1000),max:Math.max(1,Math.round(f.max*600)/1000)}:f;
      // APPROVED-DIFF 2026-12-29 (user: 표준강화에서도 적의 체력이 너무 약하다): the donor's own road foes stand as long as the horde next to them (HP only goes up),
      // and its plain walkers bite like horde bodies. Bodies, places, kinds and pace stay the donor's.
      const lifted=(got,was)=>{for(const w of was){const f=got.find(x=>x.id===w.id);if(f&&f.z<level.arenaZ)assert.ok(f.hp>=w.hp-1e-9&&f.hp===f.max,`L${L} ${f.id}`);}};
      const same=(got,was)=>{lifted(got,was);const road=f=>{const {hp,max,as,...rest}=f;return f.z<level.arenaZ?{...rest,...(as&&!as.startsWith('mob')?{as}:{})}:f;};assert.deepEqual(got.map(road),was.map(road));};
      const kept=level.foes.filter(f=>f.id<donor.nextId);
      if(!plan)same(kept,scaled.map(thin));
      else{
        for(const id of changedIds){
          const original=scaled.find(f=>f.id===id),replacement=level.foes.find(f=>f.id===id);
          assert.equal(replacement.elite,plan.to);assert.equal(replacement.spd,spd(plan.speed));
          assert.ok(replacement.hp>=original.hp&&replacement.max===replacement.hp);
        }
        same(kept.filter(f=>!changedIds.has(f.id)),scaled.filter(f=>!changedIds.has(f.id)).map(thin));
      }
      // APPROVED-DIFF 2026-12-30 (user: 병력을 막판 x2 대신 중후반부에 달성하고 유지): the donor's gates keep their cells and order and move up the road; holding gates follow (ar-c02-hordes).
      const gates=level.rows.filter(r=>r.id<donor.nextId);
      assert.deepEqual(gates.map(({z,...r})=>r),[...donor.rows].sort((a,b)=>a.z-b.z||a.id-b.id).map(({z,...r})=>r));
      assert.ok(gates.every(r=>r.z<=donor.rows.find(o=>o.id===r.id).z+14));
    }
    // APPROVED-DIFF (2026-12-22/23, user): twelve stages are drawn by map type instead of a donor road (ar-map-types).
    if(!C02_MAP_TYPES[profile.id]){
      // APPROVED-DIFF (2026-12-22): V3 covers all of C02, so every boss is fitted by one per-stage table.
      assert.equal(level.bossHp,Math.max(1,Math.round(donor.bossHp*c02BossHpMul(L))));
      const pathIdentity=x=>[x.id,x.x,x.z,x.kind];
      const kept=level.foes.filter(f=>f.id<donor.nextId);
      // APPROVED-DIFF 2026-12-31: only the final parade road grows from 336m
      // to 636m. All donor bodies remain, with z transformed after the first gate.
      const finalZ=z=>L===90&&z>64?Math.round((64+(z-64)*(636-64)/(336-64))*1000)/1000:z;
      assert.deepEqual(kept.filter(x=>!(plan?.gate&&x.id===plan.id)).map(pathIdentity),donor.foes.filter(x=>!(plan?.gate&&x.id===plan.id)).map(x=>pathIdentity({...x,z:finalZ(x.z)})));
      assert.deepEqual(level.rows.filter(x=>x.id<donor.nextId).map(x=>[x.id,x.cells.length]),donor.rows.map(x=>[x.id,x.cells.length]));
      assert.deepEqual(level.props,donor.props.map(p=>({...p,z:finalZ(p.z)})));
    }
    assert.equal(newCampaignDisplay(level).mapId,profile.mapId);
    const session=createCampaignSession({level,content,runId:'c02-test',bossGap:8,start:30,biome:level.mapId});
    const mode=session.checkpoint().battle.config.mode;
    assert.equal(mode.level,L);
    assert.equal(mode.cycle,2);
    assert.equal(mode.arena.boss,profile.bossId);
    if(plan){
      const projected=projectCampaignStage(content,level).stage;
      assert.ok(projected.foes.filter(f=>f.def==='bfoe:'+plan.to).length>=changedIds.size);
      if(plan.gate){const f=level.foes.find(x=>x.id===plan.id),r=level.rows.find(x=>x.id===plan.gate.id),c=r.cells[plan.gate.cell];
        assert.equal(f.x,(c.x0+c.x1)/2);assert.equal(f.z,r.z-3);assert.equal(f.spd,0);assert.ok(r.cells.some((x,i)=>i!==plan.gate.cell&&(x.op==='add'&&x.v>0||x.op==='mul'&&x.v>1)));}
    }
    session.step({dir:0});
    assert.equal(session.view().tick,1);
  }
});

test('C02 reuses six existing specialist foes and spreads cannon fire across the city without extra bodies',()=>{
  const counts={};for(const plan of Object.values(C02_FOE_REPLACEMENTS))counts[plan.to]=(counts[plan.to]??0)+(plan.ids?.length??1);
  assert.deepEqual(counts,{officer:2,healer:2,leap:2,mole:2,cannon:11,thief:2});
  assert.equal(Object.keys(C02_FOE_REPLACEMENTS).length,17);
  const first=prepareC02CampaignLevel(1);assert.equal(reuseC02Foes(first),first);
  const stage=prepareC02CampaignLevel(73);
  const donor=stage.foes.find(f=>f.id===C02_FOE_REPLACEMENTS[stage.stageId].id);
  assert.throws(()=>reuseC02Foes({...stage,foes:stage.foes.filter(f=>f!==donor)}),/Unexpected C02 foe donor/);
});

test('C02 is fitted to the upgrades its opening sells, and a defeat below them recommends upgrading',async()=>{
  const {C02_GEAR,C02_START}=await import('../../assets/mode/c02-balance.js'),{START_N}=await import('../../assets/core.js'),{CAPS}=await import('../../assets/roster.js');
  assert.deepEqual(C02_GEAR,{start:CAPS.upgOpen,fire:CAPS.upgOpen});assert.equal(C02_START,START_N+2*C02_GEAR.start);
  assert.match(readFileSync(new URL('../../assets/main.js',import.meta.url),'utf8'),/cyc===2\?C02_GEAR:expectAt\(L,cyc\)/);
});
// 2026-12-26 (v2.152.0): on these stages a fully upgraded squad won standing still with one gun or more.
test('full upgrades standing still lose to the gate-keepers that were made to hit harder; moving wins',async()=>{
  const {playStage}=await import('../../tools/map-type-check.mjs'),product=await createProductBattleContent();
  for(const L of [27,51,76,85,90])for(const weapon of ['rifle','shotgun','marksman']){
    const run=hold=>playStage(product,L,{hero:'mungchi',unit:'sniper',weapon,ammo:'pierce',supports:[{id:'bori',lv:1}],hold});
    for(const x of (L>=76?[-4,0,4]:[0])){
      const still=run(x);
      assert.ok(still.troops>0&&!still.won&&still.left===0,`L${L} ${weapon} x=${x} ${still.left}/${still.troops}`);
    }
    assert.ok(run(null).stars>=1,`L${L} ${weapon} moving`);
  }
});
// 2026-12-27: L59 carried an ease that its map-type build never read.
test('an eased road is only named on stages that read it',()=>{
  for(let L=1;L<=90;L++)if(c02RoadHp(L)<1.2+.3*(L-1)/89-1e-9)assert.ok(!C02_MAP_TYPES[c02StageAt(L).id],`L${L} is a map-type stage`);
});
test('C02 targeted tuning changes only declared encounters and preserves donor geometry',()=>{
  // 42 (2026-12-26, v2.152.0): both cells of one row cost troops, and a squad without upgrades fell there.
  const expected={20:21,38:69,41:76,42:77,44:79,45:81,85:110,90:115};
  assert.deepEqual([...c02BalanceIds].sort(),Object.keys(expected).map(L=>c02StageAt(+L).id).sort());
  for(const [L,source] of Object.entries(expected)){
    const level=prepareC02CampaignLevel(+L),base=mainStoryLevel(prepareLevel(source,1));
    assert.equal(level.sourceLevel,source);
    assert.equal(level.arenaZ,+L===90?636:base.arenaZ);
    if(+L===90)assert.equal(base.arenaZ,336);
    const kept=level.foes.filter(f=>f.id<base.nextId); // hordes are added behind the donor's ids (CD-BAL §3.27)
    assert.equal(kept.length,base.foes.length);
    assert.equal(level.rows.filter(r=>r.id<base.nextId).length,base.rows.length); // holding gates come behind them (c02-growth.js)
    if(+L===44)assert.ok(kept.some((f,i)=>f.elite&&f.hp<Math.round(base.foes[i].hp*c02RoadHp(44))));
  }
  assert.equal(prepareLevel(110,1).bossHp,10596);
});

import {totalStars} from '../../assets/store.js';
import {createProgress,levelValid} from '../../assets/domain/progress.js';
import {planCampaignSettlement,planEnding} from '../../assets/domain/settlement.js';
import {ammoOpenOf,chapterUnlocks} from '../../assets/store.js';
import {campaignCtx,campaignFacts} from '../ar-a01/fixtures.mjs';
import {publishedCatalog} from '../../assets/app/catalog.js';
import {narrativeSceneId} from '../../assets/domain/scene.js';
import {c02NarrativeDefinitions} from '../../assets/c02-scenes.js';
test('actual settlement owner unlocks the next C02 level, pays once and never skips a region',()=>{
  let p=structuredClone(createProgress());
  p.maxL=116;p.endSeen=1;p.cycle=2;
  for(let L=1;L<=90;L++){
    assert.equal(levelValid(p,2,L),true);
    assert.equal(levelValid(p,2,L+1),false);
    const id='c02-test-'+L, facts=campaignFacts(id,{L,cycle:2});
    const result=planCampaignSettlement(p,facts,{...campaignCtx,receipt:false});
    assert.equal(result.ok,true);
    assert.equal(result.progress.cyc[2].maxL,L+1);
    assert.equal(planCampaignSettlement(result.progress,facts,{receipt:true}).already,true);
    // Slot 2 follows the city, slot 3 waits for ending acknowledgement.
    assert.equal(chapterUnlocks(result.progress).slots,L<70?0:2);
    if(L===44)assert.equal(ammoOpenOf(result.progress,'acid'),false);
    if(L===45)assert.equal(ammoOpenOf(result.progress,'acid'),true);
    assert.deepEqual(chapterUnlocks(result.progress).ammo,L>=45?['acid']:[]);
    p=result.progress;
  }
  assert.equal(levelValid(p,2,91),false);
  assert.equal(p.cyc[2].maxL,91);
  assert.equal(planEnding(p,2).ok,true);
  assert.equal(chapterUnlocks(planEnding(p,2).progress).slots,3);
  // Dispatch only goes to regions beaten in endless, so no chapter-two stage opens it.
  assert.equal(sendOpen(p),false);assert.equal(sendOpen({...p,endless:{best:1}}),true);
});
test('the product receives the compiled C02 introductions and ending without an extra set of frames',()=>{
  const defs=c02NarrativeDefinitions();
  for(const def of defs)assert.ok(publishedCatalog.get('narrative-scene',def.id),narrativeSceneId(def));
  const start=defs.find(x=>x.id.endsWith(':prologue2'));
  assert.deepEqual(start.data.condition.children.map(x=>x.value),[2,1]);
  const last=defs.find(x=>x.id.endsWith(':ending2'));
  assert.deepEqual(last.data.condition.children.slice(0,2).map(x=>x.value),[2,90]);
});

test('C02 grade controls BR, renderer data, and exact coin multipliers',async()=>{
  const {c02StageTag}=await import('../../assets/mode/c02-campaign.js');
  const {coinsFor}=await import('../../assets/core.js');
  const content=await createProductBattleContent();
  const noBonus={stats:{kills:0,coins:0},squad:{sp:[]}};
  assert.equal(coinsFor({L:10,cycle:1,tag:''},noBonus,true,1),53);
  assert.equal(coinsFor({L:10,cycle:3,tag:''},noBonus,true,1),70);
  for(let L=1;L<=C02_LEVELS;L++){
    const lv=prepareC02CampaignLevel(L);
    const tag=c02StageTag(L);
    assert.equal(lv.tag,tag.tag);
    assert.equal(lv.tag==='super',L===C02_LEVELS);
    assert.equal(newCampaignDisplay(lv).battleTag,lv.tag);
    assert.equal(coinsFor(lv,noBonus,true,1),Math.round((15+2*L)*tag.coinMul));
    const {mode}=createCampaignSession({level:lv,content,runId:'tag-test',bossGap:8,start:30,biome:lv.mapId}).checkpoint().battle.config;
    assert.equal(mode.grade,tag.tag==='super'?'king':tag.tag==='hard'?'elite':'normal');
  }
  for(const L of [15,25,40,55,70])assert.equal(c02StageTag(L).tag,'hard');
});

test('old cycle2 L60 never substitutes the parade skin on a reordered C02 stage',async()=>{
  const {bossLookOf,PARADE_BOSS}=await import('../../assets/pix/bosses.js');
  assert.equal(bossLookOf({cyc:2,L:60},'city'),PARADE_BOSS);
  assert.notEqual(bossLookOf({cyc:2,L:60,mapId:'city'},'city'),PARADE_BOSS);
});

test('P02 frost subject is an actual BR roadside foe in the donor\'s place, not a C01 change',async()=>{
  const base=mainStoryLevel(prepareLevel(21,1)), frost=prepareC02CampaignLevel(20);
  assert.equal(base.foes.find(f=>f.id===4).elite,'toxic');
  assert.deepEqual(frost.foes.filter(f=>f.id<base.nextId).map(({hp,max,as,spd,...f})=>f),base.foes.map(({hp,max,spd,...f})=>f.id===4?{...f,elite:'ice'}:f));
  const content=await createProductBattleContent();
  const {stage}=projectCampaignStage(content,frost);
  assert.ok(stage.foes.some(f=>f.def==='bfoe:ice'&&f.z<stage.arenaZ));
});

test('C02 completion ranks above arriving at L90 without admitting a third campaign',async()=>{
  const {campaignReach,endedCycles,maxCycle}=await import('../../assets/store.js');
  const {appCatalog}=await import('../../assets/app/catalog.js');
  const {createGame,legacyView,validGame}=await import('../../assets/app/game.js');
  const {levelValid,reduceProgress}=await import('../../assets/domain/progress.js');
  const game=structuredClone(createGame(appCatalog));
  const p=game.progress;
  p.maxL=116;
  p.endSeen=1;
  p.cyc[2]={maxL:90,cur:90,stars:{},best:{},fails:{},roll:{}};
  const before=campaignReach(p);
  assert.deepEqual(before,{cycle:2,level:90,complete:false,rank:2090});
  p.cyc[2].maxL=91;
  assert.ok(validGame(appCatalog,game));
  const view=legacyView(appCatalog,game);
  assert.equal(endedCycles(p),2);
  assert.equal(maxCycle(p),2);
  assert.equal(view.cyc[3],undefined);
  assert.deepEqual(campaignReach(view),{cycle:2,level:90,complete:true,rank:2091});
  assert.equal(levelValid(p,2,90),true);
  assert.equal(levelValid(p,2,91),false);
  assert.equal(levelValid(p,3,1),false);
  assert.equal(reduceProgress(p,{type:'select-cycle',cycle:3}).ok,false);
  assert.equal(reduceProgress(p,{type:'select-cycle',cycle:1}).ok,true);
});

test('a stage keeps only its best star record: at most three, and replays add only the improvement',()=>{
  let p=structuredClone(createProgress()),n=0;
  p.maxL=116;p.endSeen=1;p.cycle=2;
  const play=(L,end,cycle=2)=>{const r=planCampaignSettlement(p,campaignFacts('star-'+(++n),{L,cycle,end,peak:500}),{...campaignCtx,receipt:false});assert.equal(r.ok,true);p=r.progress;return [r.result.stars,r.result.newStars,totalStars(p)];};
  const low=[1,5,10,20,30,40].find(end=>planCampaignSettlement(p,campaignFacts('probe-'+end,{L:1,cycle:2,end,peak:500}),{...campaignCtx,receipt:false}).result.stars===1);
  assert.deepEqual(play(1,low),[1,1,1]);
  assert.deepEqual(play(1,low),[1,0,1],'the same record adds nothing');
  assert.deepEqual(play(1,500),[3,2,3],'a better record adds only the difference');
  for(let i=0;i<5;i++)assert.deepEqual(play(1,500),[3,0,3]);
  assert.deepEqual(play(1,low),[1,0,3],'a worse replay never lowers the record');
  assert.deepEqual(play(2,500),[3,3,6]);
  assert.deepEqual(play(1,500,1),[3,3,9],'chapter one keeps its own record');
});

test('park story encounters use their own identity without turning the retreat into a finale',async()=>{
  const {bossBand}=await import('../../assets/chronicle.js');
  const {bossLookOf,PARADE_BOSS,FESTIVAL_CART}=await import('../../assets/pix/bosses.js');
  for(let L=71;L<=90;L++){
    const stage=prepareC02CampaignLevel(L);
    const [id,label]=({75:['park','곰곰이'],85:['parade','퍼레이드 차'],90:['last-parade','마지막 퍼레이드 차']})[L]??['mid-conductor','악단 지휘자'];
    assert.equal(stage.bossId,'bboss:'+id);
    assert.equal(bossBand(2,L,stage.tag,stage.bossId).name,label);
    assert.equal(bossBand(2,L).name,label);
    const look=bossLookOf({cyc:2,L,bossId:stage.bossId},'park');
    assert.equal(look===PARADE_BOSS,L===90);
    assert.equal(look===FESTIVAL_CART,L===85);
    if(L===75||L===85)assert.equal(stage.tag,'hard');
  }
  assert.equal(bossBand(2,90,'','bboss:park').name,'곰곰이');
});
