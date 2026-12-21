import assert from 'node:assert/strict';
import test from 'node:test';
import {C02_LEVELS,C02_REGIONS,c02RegionAt,c02ChaptersCleared,c02Playable} from '../../assets/c02.js';
import {prepareC02CampaignLevel,c02StageAt} from '../../assets/mode/c02-campaign.js';
import {createCampaignSession,mainStoryLevel} from '../../assets/battle/campaign-session.js';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {newCampaignDisplay} from '../../assets/battle/campaign-view.js';
import {prepareLevel} from '../../assets/core.js';

test('C02 independent region indices and blocked finale',()=>{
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
  assert.equal(c02Playable(90),false);
  assert.throws(()=>prepareC02CampaignLevel(90),/퍼레이드 차/);
});

test('89 real G01/BR sessions retain donor routes but have C02 stage identity',async()=>{
  const content=await createProductBattleContent();
  for(let L=1;L<C02_LEVELS;L++){
    const profile=c02StageAt(L), level=prepareC02CampaignLevel(L);
    const donor=mainStoryLevel(prepareLevel(profile.sourceLevel,1));
    assert.deepEqual(level.foes,donor.foes);
    assert.deepEqual(level.rows,donor.rows);
    assert.deepEqual(level.props,donor.props);
    assert.equal(newCampaignDisplay(level).mapId,profile.mapId);
    const session=createCampaignSession({level,content,runId:'c02-test',bossGap:8,start:30,biome:level.mapId});
    const mode=session.checkpoint().battle.config.mode;
    assert.equal(mode.level,L);
    assert.equal(mode.cycle,2);
    assert.equal(mode.arena.boss,profile.bossId);
    session.step({dir:0});
    assert.equal(session.view().tick,1);
  }
});

import {createProgress,levelValid} from '../../assets/domain/progress.js';
import {planCampaignSettlement,planEnding} from '../../assets/domain/settlement.js';
import {ammoOpenOf,chapterUnlocks} from '../../assets/store.js';
import {campaignCtx,campaignFacts} from '../ar-a01/fixtures.mjs';
import {publishedCatalog} from '../../assets/app/catalog.js';
import {narrativeSceneId} from '../../assets/domain/scene.js';
import {c02NarrativeDefinitions} from '../../assets/catalog/c02-scenes.js';
test('actual settlement owner unlocks the next C02 level, pays once and never skips a region',()=>{
  let p=structuredClone(createProgress());
  p.maxL=116;p.endSeen=1;p.cycle=2;
  for(let L=1;L<=89;L++){
    assert.equal(levelValid(p,2,L),true);
    assert.equal(levelValid(p,2,L+1),false);
    const id='c02-test-'+L, facts=campaignFacts(id,{L,cycle:2});
    const result=planCampaignSettlement(p,facts,{...campaignCtx,receipt:false});
    assert.equal(result.ok,true);
    assert.equal(result.progress.cyc[2].maxL,L+1);
    assert.equal(planCampaignSettlement(result.progress,facts,{receipt:true}).already,true);
    if(L===15)assert.equal(chapterUnlocks(result.progress).slots,2);
    if(L===39)assert.equal(ammoOpenOf(result.progress,'acid'),false);
    if(L===40)assert.equal(ammoOpenOf(result.progress,'acid'),true);
    if(L===55)assert.equal(chapterUnlocks(result.progress).slots,3);
    if(L===70)assert.ok(chapterUnlocks(result.progress).ammo.includes('shock'));
    p=result.progress;
  }
  assert.equal(levelValid(p,2,90),false);
  assert.equal(planEnding(p,2).ok,false);
});
test('the product receives the compiled C02 introductions and ending without an extra set of frames',()=>{
  const defs=c02NarrativeDefinitions();
  for(const def of defs)assert.ok(publishedCatalog.get('narrative-scene',def.id),narrativeSceneId(def));
  const start=defs.find(x=>x.id.endsWith(':prologue2'));
  assert.deepEqual(start.data.condition.children.map(x=>x.value),[2,1]);
  const last=defs.find(x=>x.id.endsWith(':ending2'));
  assert.deepEqual(last.data.condition.children.slice(0,2).map(x=>x.value),[2,90]);
});
