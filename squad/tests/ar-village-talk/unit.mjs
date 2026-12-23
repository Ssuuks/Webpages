// C1 village talk: optional everyday scenes shown on the way back, one at a time, with the matching notice right after.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {boot} from '../ar-a01/fixtures.mjs';
import {sceneUpcoming} from '../../assets/app/commands.js';
import {TOWN_TALK,TOWN_UNLOCK} from '../../assets/c02-scenes.js';
import {productNarrativeDefinitions} from '../../assets/catalog/narrative-product.js';
import {MAJOR_UNLOCKS,majorNotices} from '../../assets/br.js';
import {facUnlocked} from '../../assets/defense.js';
import {VILLAGE_FEATURES,featureNew} from '../../assets/unlocks.js';
import {defaults,normalize} from '../../assets/store.js';
import {conditionValue} from '../../assets/domain/narrative-condition.js';

const defs=productNarrativeDefinitions(), bare=d=>d.id.slice('narrative-scene:'.length);
const rules=d=>d.data.condition.children??[];
const talk=defs.filter(d=>rules(d).some(x=>x.metric?.kind==='trigger-event'&&x.value===TOWN_TALK));
const unlock=defs.filter(d=>rules(d).some(x=>x.metric?.kind==='trigger-event'&&x.value===TOWN_UNLOCK));
const UNLOCK={kind:'event',event:TOWN_UNLOCK,limit:1};
const WHERE={kind:'event',event:TOWN_TALK,limit:1};

test('village talk stays in the village, waits out an alarm and never gates another scene',()=>{
  assert.deepEqual(talk.map(bare).sort(),['br_p02_familiar_face','br_p02_roof','c1p01_town_clinic','c1p01_town_soup','c1p02_town_high_place']);
  const ids=new Set(talk.flatMap(d=>[bare(d),d.id]));
  for(const d of talk){
    assert.equal(d.data.trigger,'event',bare(d));
    assert.ok(d.data.frames.every(f=>f.visual.background.startsWith('town-')),bare(d));
    assert.ok(rules(d).some(x=>x.fact?.kind==='no-alarm'),bare(d));
    assert.ok(rules(d).some(x=>x.op==='lt'),bare(d)+' has an end');
  }
  for(const d of defs)assert.doesNotMatch(JSON.stringify(d.data.condition),new RegExp('"id":"('+[...ids].join('|')+')"'),bare(d)+' depends on optional talk');
  // Before the elder takes the job she is just a resident; those scenes end at the first procession.
  for(const d of talk.filter(d=>d.data.frames.some(f=>f.who==='p01Elder')||bare(d).startsWith('c1p01_')))assert.equal(rules(d).find(x=>x.op==='lt').value,20,bare(d));
});

test('nobody announces a feature in village talk or in the scenes it was taken from',()=>{
  for(const d of defs.filter(d=>ids(bare(d))))for(const f of d.data.frames)
    assert.doesNotMatch(f.text,/저격조|중화기조|공병조|의무조|정찰조|의무실|기관총탑|종탑|조명등|방어 시설|해금|새로 열|마련하겠습니다/,bare(d)+': '+f.text);
  function ids(id){return [...talk,...unlock].some(d=>bare(d)===id)||['p01_settlement','c1p02_ep0','dawn1_2','c1p03_ep3'].includes(id);}
});

test('one return plays one scene; the next one waits for the next return',async()=>{
  const app=await boot(), g=structuredClone(app.game());
  g.progress.maxL=17; g.scene.seen=['dawn1_1'];
  assert.equal(sceneUpcoming(app.catalog,g,WHERE),true);
  g.scene.seen=[]; assert.equal(sceneUpcoming(app.catalog,g,WHERE),false,'settlement first');
  const {reduceScene}=await import('../../assets/domain/scene.js');
  const {narrativeCtx}=await import('../../assets/app/owners.js');
  g.scene.seen=['dawn1_1'];
  const r=reduceScene(g.scene,{...narrativeCtx(app.catalog,g,{active:null}),internal:true},{type:'enqueue-scenes',where:WHERE},app.catalog);
  assert.equal(r.ok,true);assert.deepEqual(r.scene.queue.map(x=>x.id),['narrative-scene:c1p01_town_soup']);
});

const FEATURES=['sniper','heavy','engineer','medic','scout','bell','lamp','infirmary','mg_tower','mortar'];
const village=({L=36,seen=[],open=[],units=[],fac={},tips={}}={})=>{
  const d=normalize({...defaults(),maxL:L,tips});
  d.story={...d.story,seen:seen.map(id=>'narrative-scene:'+id)};
  d.guard={n:10,gun:1,armor:1,units,coins:0,parts:0,open,woke:0};
  d.fort={...d.fort,fac};
  return d;
};
test('every C1 village feature has one scene and one notice, both on the same unlock rule and never on a stage',()=>{
  assert.deepEqual([...VILLAGE_FEATURES],FEATURES);
  assert.deepEqual(MAJOR_UNLOCKS.filter(x=>x.feature).map(x=>x.feature),FEATURES);
  assert.deepEqual(unlock.map(d=>rules(d).find(x=>x.fact?.kind==='feature-new').fact.id).sort(),[...FEATURES].sort());
  for(const x of MAJOR_UNLOCKS.filter(x=>x.feature)){
    const d=unlock.find(d=>bare(d)===x.scene);
    assert.ok(d,x.id);assert.equal(rules(d).find(x=>x.fact?.kind==='feature-new').fact.id,x.feature,x.id);
    assert.doesNotMatch(JSON.stringify(d.data.condition),/cleared-level|trigger-level/,x.id);
    assert.ok(rules(d).some(r=>r.fact?.kind==='no-alarm')&&rules(d).some(r=>r.metric?.kind==='ended-cycles'),x.id);
    assert.ok(d.data.frames.every(f=>f.visual.background.startsWith('town-')&&f.visual.background!=='town-lit'),x.id);
    // Whoever talks has joined by then; Mungchi, Moru, Bori and the residents already live there.
    for(const who of new Set(d.data.frames.map(f=>f.who)))if(['nabi','penguin','cat','sprite','newt'].includes(who))
      assert.ok(rules(d).some(r=>r.fact?.kind==='member-owned'&&r.fact.id==='mate:'+who),x.id+' '+who);
  }
});
test('a feature is new from the moment it opens until it is hired or built',()=>{
  assert.equal(featureNew(village(),'sniper'),false,'still locked');
  assert.equal(featureNew(village({open:['sniper']}),'sniper'),true);
  assert.equal(featureNew(village({open:['sniper'],units:[{id:1,cls:'sniper'}]}),'sniper'),false,'already hired');
  assert.equal(featureNew(village(),'bell'),true);assert.equal(featureNew(village({fac:{bell:1}}),'bell'),false,'already built');
  assert.equal(featureNew(village({L:29}),'mg_tower'),false);assert.equal(featureNew(village({L:30}),'mg_tower'),true);
  assert.equal(featureNew(village({L:44}),'mortar'),false);assert.equal(featureNew(village({L:45}),'mortar'),true);
  // Story order: the bell comes with Bangul (L30), the lamp after the watch lights die (L35), the infirmary mid-forest (L66).
  for(const [id,L] of [['bell',31],['lamp',36],['infirmary',67]]){
    assert.equal(featureNew(village({L:L-1}),id),false,id);assert.equal(featureNew(village({L}),id),true,id);
    assert.equal(facUnlocked(village({L:21,fac:{[id]:1}}),id),true,id+' built earlier keeps working and upgrading');
    assert.equal(facUnlocked(village({L:21}),id),false,id);
  }
  for(const id of ['barricade','tower','magazine'])assert.equal(facUnlocked(village({L:21}),id),true,id+' is open from the first night');
  const before=village();before.guard=null;for(const id of FEATURES)assert.equal(featureNew(before,id),false,id+' before the guard exists');
});
test('winning the defence that opens a class makes its scene due, whatever the stage; one per return',async()=>{
  const app=await boot(), g=structuredClone(app.game());
  g.progress.maxL=31;g.scene.seen=['br_p02_chief'];
  g.defense.guard={n:10,gun:1,armor:1,units:[],coins:0,parts:0,open:[],woke:0,bp:{}};
  g.defense.fort={...g.defense.fort,fac:{bell:1,lamp:1,infirmary:1,mg_tower:1}};
  g.defense.raid={...g.defense.raid,c:1,done:{5:'direct',10:'direct',15:'direct'}};
  assert.equal(sceneUpcoming(app.catalog,g,UNLOCK),false);
  g.defense.guard.open=['heavy','engineer'];
  const {reduceScene}=await import('../../assets/domain/scene.js');
  const {narrativeCtx}=await import('../../assets/app/owners.js');
  const next=()=>reduceScene(g.scene,{...narrativeCtx(app.catalog,g,{active:null}),internal:true},{type:'enqueue-scenes',where:UNLOCK},app.catalog).scene.queue.map(x=>x.id);
  assert.deepEqual(next(),['narrative-scene:c1p02_town_crater']);
  g.scene.seen.push('narrative-scene:c1p02_town_crater');assert.deepEqual(next(),['narrative-scene:c1_unlock_engineer']);
  g.progress.maxL=90;g.defense.guard.units=[{id:1,cls:'engineer'}];g.defense.fort.fac.mortar=1;
  assert.equal(sceneUpcoming(app.catalog,g,UNLOCK),false,'nothing new is left');
});
test('the notice follows its scene only while the thing is really available and not yet taken',()=>{
  const rows=o=>majorNotices(village(o)).filter(x=>x.id!=='alarm').map(x=>x.id);
  assert.deepEqual(rows(),[]);
  assert.deepEqual(rows({seen:['c1p02_town_bell','c1p02_town_lamp']}),['fac-bell','fac-lamp']);
  assert.deepEqual(rows({seen:['c1p02_town_bell'],fac:{bell:1}}),[],'already built');
  assert.deepEqual(rows({seen:['c1p02_nabi_training']}),[],'class still locked');
  assert.deepEqual(rows({seen:['c1p02_nabi_training'],open:['sniper']}),['class-sniper']);
  assert.deepEqual(rows({seen:['c1_unlock_mg_tower']}),['mg_tower']);
  assert.deepEqual(rows({seen:['c1p02_town_bell'],tips:{'open:fac-bell':1}}),[],'shown once');
});

test('the return flow runs talk before the notice, only after a finished sortie',()=>{
  const main=readFileSync(new URL('../../assets/main.js',import.meta.url),'utf8');
  assert.match(main,/playTownEvent\(\(\)=>\{renderTitle\(\);offerMajorNotices\(\);\}\)/);
  assert.match(main,/const where = townEventDue\(\) \? \{ kind: 'event', event: TOWN_VISIT \} : townScene\(\);/);
  assert.match(main,/const finishSettlement = \(\) => \{\s*townTalked = true;/);
  assert.match(main,/let townTalked = true;/,'opening the app never covers the village menu');
  assert.match(main,/if \(paid\) townTalked = false;/);
  assert.match(main,/story\.hasDue\(TOWN_NEW\) \? TOWN_NEW : story\.hasDue\(TALK\)/,'unlock scenes come first');
  assert.match(main,/clearRaidSettlement\(p\.id\);townTalked=false;/,'a defence win counts as a return');
  assert.equal(conditionValue({kind:'fact',fact:{kind:'feature-new',id:'heavy'}},()=>undefined),undefined);
});
