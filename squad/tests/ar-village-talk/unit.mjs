// C1 village talk: optional everyday scenes shown on the way back, one at a time, with the matching notice right after.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {boot} from '../ar-a01/fixtures.mjs';
import {sceneUpcoming} from '../../assets/app/commands.js';
import {TOWN_TALK} from '../../assets/c02-scenes.js';
import {productNarrativeDefinitions} from '../../assets/catalog/narrative-product.js';
import {MAJOR_UNLOCKS,majorNotices} from '../../assets/br.js';
import {defaults,normalize} from '../../assets/store.js';
import {conditionValue} from '../../assets/domain/narrative-condition.js';

const defs=productNarrativeDefinitions(), bare=d=>d.id.slice('narrative-scene:'.length);
const rules=d=>d.data.condition.children??[];
const talk=defs.filter(d=>rules(d).some(x=>x.metric?.kind==='trigger-event'&&x.value===TOWN_TALK));
const WHERE={kind:'event',event:TOWN_TALK,limit:1};

test('village talk stays in the village, waits out an alarm and never gates another scene',()=>{
  assert.deepEqual(talk.map(bare).sort(),['br_p02_familiar_face','br_p02_roof','c1p01_town_clinic','c1p01_town_soup','c1p02_nabi_training',
    'c1p02_town_bell','c1p02_town_crater','c1p02_town_high_place','c1p02_town_lamp']);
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
    assert.doesNotMatch(f.text,/저격조|중화기조|종탑|조명등|방어 시설|해금|새로 열|마련하겠습니다/,bare(d)+': '+f.text);
  function ids(id){return talk.some(d=>bare(d)===id)||['p01_settlement','c1p02_ep0','dawn1_2','c1p03_ep3'].includes(id);}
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

test('the notice follows its scene only while the thing is really available and not yet taken',()=>{
  const linked=MAJOR_UNLOCKS.filter(x=>x.cls||x.facility);
  assert.deepEqual(linked.map(x=>x.id),['class-sniper','fac-bell','class-heavy','fac-lamp']);
  for(const x of linked)assert.ok(talk.some(d=>bare(d)===x.scene),x.id);
  const save=({seen=[],open=[],units=[],fac={},tips={}}={})=>{
    const d=normalize({...defaults(),maxL:36,tips});
    d.story={...d.story,seen:seen.map(id=>'narrative-scene:'+id)};
    d.guard={n:10,gun:1,armor:1,units,coins:0,parts:0,open,woke:0};
    d.fort={...d.fort,fac};
    return majorNotices(d).filter(x=>x.id!=='alarm').map(x=>x.id);
  };
  assert.deepEqual(save(),[]);
  assert.deepEqual(save({seen:['c1p02_town_bell','c1p02_town_lamp']}),['fac-bell','fac-lamp']);
  assert.deepEqual(save({seen:['c1p02_town_bell'],fac:{bell:1}}),[],'already built');
  assert.deepEqual(save({seen:['c1p02_nabi_training']}),[],'class still locked');
  assert.deepEqual(save({seen:['c1p02_nabi_training'],open:['sniper']}),['class-sniper']);
  assert.deepEqual(save({seen:['c1p02_nabi_training'],open:['sniper'],units:[{id:1,cls:'sniper'}]}),[],'already hired');
  assert.deepEqual(save({seen:['c1p02_town_bell'],tips:{'open:fac-bell':1}}),[],'shown once');
});

test('the return flow runs talk before the notice, only after a finished sortie',()=>{
  const main=readFileSync(new URL('../../assets/main.js',import.meta.url),'utf8');
  assert.match(main,/playTownEvent\(\(\)=>\{renderTitle\(\);offerMajorNotices\(\);\}\)/);
  assert.match(main,/const where = townEventDue\(\) \? \{ kind: 'event', event: TOWN_VISIT \} : townTalkDue\(\) \? TALK : null;/);
  assert.match(main,/const finishSettlement = \(\) => \{\s*townTalked = true;/);
  assert.match(main,/let townTalked = true;/,'opening the app never covers the village menu');
  assert.match(main,/if \(paid\) townTalked = false;/);
  assert.equal(conditionValue({kind:'fact',fact:{kind:'guard-class-open',id:'heavy'}},()=>undefined),undefined);
});
