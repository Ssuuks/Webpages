import test from 'node:test';
import assert from 'node:assert/strict';
import {encounterMix,prepareCampaignStageDefinition} from '../../assets/mode/campaign-stage-definition.js';
import {C02_STAGES,prepareC02CampaignLevel} from '../../assets/mode/c02-campaign.js';
import {prepareLevel} from '../../assets/core.js';
import {campaignGrowthV3} from '../../assets/mode/campaign.js';
import {mainStoryLevel,stageRouteFingerprint} from '../../assets/battle/campaign-session.js';

test('same-route scout data covers every product C01/C02 encounter; never changes playable routes',()=>{
  const levels=[...Array.from({length:115},(_,i)=>[i+1,1]),
    ...C02_STAGES.filter(x=>x.status==='candidate').map(x=>[x.chapterLevel,2])];
  assert.equal(levels.length,205);
  const labels=new Set();
  for(const [L,cycle] of levels){
    const original=cycle===2?prepareC02CampaignLevel(L):
      mainStoryLevel(prepareLevel(L,1),{growthV3:campaignGrowthV3({cycle:1,L})});
    const withScout=prepareCampaignStageDefinition(L,cycle);
    const {encounterMix:mix,...same}=withScout;
    assert.deepEqual(same,original);
    assert.equal(stageRouteFingerprint(withScout),stageRouteFingerprint(original));
    assert.deepEqual(mix,prepareCampaignStageDefinition(L,cycle).encounterMix);
    assert.equal(mix.metrics.metres,original.arenaZ);
    assert.equal(mix.traits.length,5);
    assert.ok(mix.traits.every(t=>Number.isInteger(t.score)&&t.score>=0&&t.score<=100));
    assert.ok(mix.secondary===null||(mix.secondary.id!==mix.primary.id&&mix.secondary.score<=mix.primary.score));
    assert.ok(Object.isFrozen(mix)&&Object.isFrozen(mix.traits)&&Object.isFrozen(mix.metrics));
    labels.add(mix.primary.id);
    if(mix.secondary)labels.add(mix.secondary.id);
  }
  assert.deepEqual([...labels].sort(),['T0','T1','T2','T3','T4','T5']);
});

test('no elite warning for token presence; mixed route keeps several axes',()=>{
  const template={arenaZ:600,props:[],rows:[],foes:Array.from({length:78},(_,i)=>
    ({z:7*i+10,hp:10,...(i===0?{elite:'shield'}:{})}))};
  const mix=encounterMix(template);
  assert.equal(mix.traits.find(t=>t.id==='T5').score,0);
  assert.equal(mix.primary.id,'T4');
  assert.equal(mix.primary.direction,'scarce');
  assert.equal(mix.secondary.id,'T1');
  const withHeavy={...template,foes:template.foes.map((f,i)=>i<4?{...f,hp:95,elite:'shield'}:f)};
  assert.ok(encounterMix(withHeavy).traits.find(t=>t.id==='T5').score>=90);
});

test('branches and same position are opportunities, not guaranteed pickups; arena not counted',()=>{
  const route={arenaZ:420,foes:[{z:12,hp:1},{z:420,hp:999999,elite:'shield'}],
    rows:[{z:40,cells:[{op:'unit'},{op:'unit'},{op:'add',v:50}]},{z:420,cells:[{op:'unit'}]}],
    props:[{z:47,reward:{type:'unit'}},{z:65,reward:{type:'coin'}}],saws:[{z:15},{z:18}]};
  const {metrics}=encounterMix(route);
  assert.equal(metrics.specialSupplyBands,1);
  assert.equal(metrics.reinforcementRows,1);
  assert.equal(metrics.foes,1);
  assert.equal(metrics.eliteFoes,0);
  assert.equal(metrics.hazardBands,1);
  assert.throws(()=>prepareCampaignStageDefinition(1,3),RangeError);
  for(const [L,cycle] of [[0,1],[116,1],[91,2]])assert.throws(()=>prepareCampaignStageDefinition(L,cycle),RangeError);
});
