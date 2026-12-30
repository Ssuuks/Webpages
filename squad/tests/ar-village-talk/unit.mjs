// C1 village talk: optional everyday scenes shown on the way back, one at a time, with the matching notice right after.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {newsRows} from '../../assets/brstate.js';
import {newsSeenAt} from '../../assets/newsview.js';
import {boot} from '../ar-a01/fixtures.mjs';
import {sceneUpcoming} from '../../assets/app/commands.js';
import {TOWN_TALK,TOWN_UNLOCK} from '../../assets/c02-scenes.js';
import {productNarrativeDefinitions} from '../../assets/catalog/narrative-product.js';
import {MAJOR_UNLOCKS,majorNotices} from '../../assets/br.js';
import {facUnlocked} from '../../assets/defense.js';
import {VILLAGE_FEATURES,featureNew} from '../../assets/unlocks.js';
import {defaults} from '../../assets/store.js';
import {conditionValue} from '../../assets/domain/narrative-condition.js';

const defs=productNarrativeDefinitions(), bare=d=>d.id.slice('narrative-scene:'.length);
const rules=d=>d.data.condition.children??[];
const talk=defs.filter(d=>rules(d).some(x=>x.metric?.kind==='trigger-event'&&x.value===TOWN_TALK));
const unlock=defs.filter(d=>rules(d).some(x=>x.metric?.kind==='trigger-event'&&x.value===TOWN_UNLOCK));
const UNLOCK={kind:'event',event:TOWN_UNLOCK,limit:1};
const WHERE={kind:'event',event:TOWN_TALK,limit:1};

test('village talk stays in the village, waits out an alarm and never gates another scene',()=>{
  assert.deepEqual(talk.map(bare).sort(),['br_p02_familiar_face','br_p02_roof','c1p01_town_clinic','c1p01_town_soup','c1p02_nabi_training','c1p02_town_high_place','c1p03_town_bricks','c1p04_scout_after','c2_town_relics']);
  const ids=new Set(talk.flatMap(d=>[bare(d),d.id]));
  for(const d of talk){
    assert.equal(d.data.trigger,'event',bare(d));
    assert.ok(d.data.frames.every(f=>f.visual.background.startsWith('town-')),bare(d));
    assert.ok(rules(d).some(x=>x.fact?.kind==='no-alarm'),bare(d));
    if(bare(d)!=='c2_town_relics')assert.ok(rules(d).some(x=>x.op==='lt'),bare(d)+' has an end');   // after the ending no later chapter can be flooded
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

const FEATURES=['sniper','heavy','engineer','medic','scout','bell','lamp','infirmary','mg_tower','mortar','magazine','endless','dispatch','quests','lab'];
const village=({L=36,C2=1,seen=[],open=[],units=[],fac={},tips={}}={})=>{
  const d={...defaults(),maxL:L,tips};
  if(C2>1){d.maxL=116;d.endSeen=1;d.cyc={2:{maxL:C2}};}
  d.story={...d.story,seen:seen.map(id=>'narrative-scene:'+id)};
  d.guard={units,open,uid:units.length};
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
    assert.ok(rules(d).some(r=>r.metric?.kind==='ended-cycles'),x.id);
    assert.ok(d.data.frames.every(f=>f.visual.background.startsWith('town-')&&f.visual.background!=='town-lit'),x.id);
    // Whoever talks has joined by then; Mungchi, Moru, Bori and the residents already live there.
    for(const who of new Set(d.data.frames.map(f=>f.who)))if(['nabi','penguin','cat','sprite','newt'].includes(who))
      assert.ok(rules(d).some(r=>r.fact?.kind==='member-owned'&&r.fact.id==='mate:'+who),x.id+' '+who);
  }
});
test('으뜸이 현상에 이름을 붙인 뒤 뭉치가 작전명을 정한다',()=>{
  const {frames}=unlock.find(d=>bare(d)==='c2_unlock_endless').data;
  const name=frames.findIndex(f=>f.who==='eutteum'&&f.text.includes('침식이라고'));
  const search=frames.findIndex(f=>f.text.includes('침식 수색'));
  assert.ok(name>=0 && search>name);
  assert.equal(frames[search].who,'mungchi');
  assert.ok(frames[name].visual.actors.some(a=>a.who==='eutteum'));
});

test('a feature is new from the moment it opens until it is promoted or built',()=>{
  assert.equal(featureNew(village(),'sniper'),false,'still locked');
  assert.equal(featureNew(village({open:['sniper']}),'sniper'),true);
  assert.equal(featureNew(village({open:['sniper'],units:[{id:'u1',cls:'sniper',grade:1}]}),'sniper'),true,'just joined');
  assert.equal(featureNew(village({open:['sniper'],units:[{id:'u1',cls:'sniper',grade:2}]}),'sniper'),false,'already promoted');
  assert.equal(featureNew(village(),'bell'),true);assert.equal(featureNew(village({fac:{bell:1}}),'bell'),false,'already built');
  assert.equal(featureNew(village({L:116}),'mg_tower'),false);
  assert.equal(featureNew(village({C2:15}),'mg_tower'),false);assert.equal(featureNew(village({C2:16}),'mg_tower'),true);
  // APPROVED-DIFF (2026-12-28, user: "박격포 2장 마지막 밤 이전으로 해금 앞당기기"): L70 -> L40.
  assert.equal(featureNew(village({C2:40}),'mortar'),false);assert.equal(featureNew(village({C2:41}),'mortar'),true);
  for(const id of ['mg_tower','mortar'])assert.ok(facUnlocked(village({L:21,fac:{[id]:1}}),id),'legacy built facility remains available');
  // Story order: the bell comes with Bangul (L30), the lamp after the watch lights die (L35), the infirmary mid-forest (L66).
  for(const [id,L] of [['bell',34],['lamp',36],['infirmary',67],['tower',25],['magazine',81]]){
    assert.equal(featureNew(village({L:L-1}),id),false,id);assert.equal(featureNew(village({L}),id),true,id);
    assert.equal(facUnlocked(village({L:21,fac:{[id]:1}}),id),true,id+' built earlier keeps working and upgrading');
    assert.equal(facUnlocked(village({L:21}),id),false,id);
  }
  assert.equal(facUnlocked(village({L:21}),'barricade'),true);
  const before=village();before.guard=null;for(const id of FEATURES.filter(x=>!['endless','dispatch','quests','lab'].includes(x)))assert.equal(featureNew(before,id),false,id+' before the guard exists');
});
test('field requests stay out of sight until their scene is seen: board, sortie card, judgement and notice',async()=>{
  const {questsReady,questsOpen,QUEST}=await import('../../assets/quest.js');
  const {boardOpen}=await import('../../assets/fieldview.js');
  const {villageGroups}=await import('../../assets/townview.js');
  const at=(endSeen,seen=[],tips={})=>({...village({C2:91,seen,tips}),endSeen});
  const tab=d=>villageGroups(d,{settled:true})[0].tabs.some(x=>x.id==='quests'), told=d=>majorNotices(d).some(x=>x.id==='quests');
  // They are a reason to go back out, so they wait for the C02 ending even when every stage is won.
  for(const [n,ready] of [[1,false],[2,true]]){
    const d=at(n);assert.equal(questsReady(d),ready,'ending '+n);
    assert.deepEqual([questsOpen(d),boardOpen(d),tab(d),told(d)],[false,false,false,false],'ending '+n+' before the scene');
    assert.equal(featureNew(d,'quests'),ready);
  }
  const open=at(2,['c2_unlock_quests']);
  assert.deepEqual([questsOpen(open),boardOpen(open),tab(open),told(open)],[true,true,true,true]);
  assert.equal(questsOpen(at(1,['c2_unlock_quests'])),false);
  assert.equal(told(at(2,['c2_unlock_quests'],{'open:quests':1})),false,'announced once');
  // The laboratory follows the first finished request, never the ending alone.
  const {labOpen}=await import('../../assets/lab.js');
  for(const [d,open] of [[at(2),false],[{...at(1),quest:{1:1}},false],[{...at(2),quest:{1:1}},true]]){assert.equal(labOpen(d),open);assert.equal(featureNew(d,'lab'),open);}
  assert.ok(majorNotices({...at(2,['c2_unlock_quests','c2_unlock_lab']),quest:{1:1}}).some(x=>x.id==='research'));
  assert.equal(QUEST.scene,'narrative-scene:c2_unlock_quests');
  // Endless opens with its own scene after the chapter-two ending, one return before the requests.
  const {endlessReady,endlessEntered}=await import('../../assets/store.js');
  for(const [n,seen,ready,entered] of [[1,['c2_unlock_endless'],false,false],[2,[],true,false],[2,['c2_unlock_endless'],true,true]]){
    const d=at(n,seen);assert.deepEqual([endlessReady(d),endlessEntered(d),majorNotices(d).some(x=>x.id==='endless')],[ready,entered,entered]);}
  const first=id=>unlock.find(d=>bare(d)===id).data.priority;assert.ok(first('c2_unlock_endless')<first('c2_unlock_dispatch')&&first('c2_unlock_dispatch')<first('c2_unlock_quests'));
  // Dispatch follows the first boss beaten there; until then neither the tab name nor the notice mentions it.
  for(const [best,open] of [[0,false],[1,true]]){
    const d={...at(2,['c2_unlock_endless','c2_unlock_dispatch']),endless:{best}};
    assert.equal(featureNew(d,'dispatch'),open);assert.equal(majorNotices(d).some(x=>x.id==='dispatch'),open);
    assert.equal(villageGroups(d,{settled:true})[0].tabs.find(x=>x.id==='pet')?.name,open?'호출·파견':undefined);}
});
test('winning the defence that opens a class makes its scene due, whatever the stage; one per return',async()=>{
  const app=await boot(), g=structuredClone(app.game());
  g.progress.maxL=31;g.scene.seen=['br_p02_chief'];
  g.defense.guard={units:[],open:[],uid:0};
  g.defense.fort={...g.defense.fort,fac:{bell:1,lamp:1,infirmary:1,mg_tower:1}};
  g.defense.raid={...g.defense.raid,c:1,done:{5:'direct',10:'direct',15:'direct'}};
  assert.equal(sceneUpcoming(app.catalog,g,UNLOCK),false);
  g.defense.guard.open=['heavy','engineer'];
  const {reduceScene}=await import('../../assets/domain/scene.js');
  const {narrativeCtx}=await import('../../assets/app/owners.js');
  const next=()=>reduceScene(g.scene,{...narrativeCtx(app.catalog,g,{active:null}),internal:true},{type:'enqueue-scenes',where:UNLOCK},app.catalog).scene.queue.map(x=>x.id);
  assert.deepEqual(next(),['narrative-scene:c1p02_town_crater']);
  g.scene.seen.push('narrative-scene:c1p02_town_crater');assert.deepEqual(next(),['narrative-scene:c1_unlock_engineer']);
  g.progress.maxL=90;g.defense.guard.units=[{id:'u1',cls:'engineer',grade:2}];g.defense.fort.fac.mortar=1;g.defense.fort.fac.magazine=1;
  assert.equal(sceneUpcoming(app.catalog,g,UNLOCK),false,'nothing new is left');
});
// User decision: Sniper now opens after Nabi (L25), at the third raid (L30). Scout is unchanged. Settle every stage and
// defence in order, and look at each feature in the very moment it opens: its scene must be playable then, both on the way back
// and for a player who hires or builds first.
for(const mode of ['read on return','hire or build at once'])test('sequential settlement: no unlock scene is late or lost, '+mode,async()=>{
  const {campaignFacts,campaignCtx,battleActive}=await import('../ar-a01/fixtures.mjs');
  const {sceneNow}=await import('../../assets/app/commands.js');
  const {raidDue}=await import('../../assets/guard.js');
  const app=await boot(), ok=r=>{assert.ok(r.ok,JSON.stringify(r).slice(0,300));return r;};
  let n=0;const opened=new Map(), seen=[];
  const drain=async where=>{
    ok(await app.dispatch({type:'scene.enqueue',where}));
    for(;;){
      const route=app.game().app.sceneRoute;if(route)ok(await app.dispatch({type:'scene.route.ack',id:route.id}));
      const id=sceneNow(app.catalog,app.game()).nextId;if(!id)break;
      const sessionId='seq-'+(++n);
      ok(await app.dispatch({type:'owner',owner:'N01',command:{type:'start-scene',id,sessionId}}));
      ok(await app.dispatch({type:'scene.finish',id,sessionId,read:true}));seen.push(id);
    }
  };
  const visit=async L=>{
    await drain({kind:'after'});
    for(const id of FEATURES)if(featureNew(app.view(),id)&&!opened.has(id)){
      opened.set(id,L);
      const only={...UNLOCK,only:'narrative-scene:'+MAJOR_UNLOCKS.find(x=>x.feature===id).scene};
      assert.equal(sceneUpcoming(app.catalog,app.game(),only),true,id+' opened after L'+L+' and its scene is not playable yet');
      if(mode!=='read on return'){await drain(only);assert.equal(seen.at(-1),only.only,id);}
    }
    if(mode==='read on return'&&!raidDue(app.view()))await drain(UNLOCK);
  };
  for(let L=1;L<=80;L++){
    const runId='seq-run-'+L;
    ok(await app.dispatch({type:'run.launch',runId,source:'campaign',mode:'campaign',active:battleActive(runId),day:{expectedDay:app.game().village.town.day}}));
    ok(await app.settle({runId,source:'campaign',payload:{type:'campaign',facts:campaignFacts(runId,{L}),ctx:campaignCtx}}));
    await visit(L);
    const due=raidDue(app.view());
    if(due){
      ok(await app.dispatch({type:'defense.terminal',cmdId:'seq-raid-'+due.k,lineage:app.lineage,facts:{runId:'seq-raid-'+due.k,kind:'defense',fix:false,cycle:1,k:due.k,facilities:[],outcome:'won'},rec:{},rolls:[0.9],result:{won:true}}));
      await drain({kind:'after',safeVillage:true});await visit(L);
    }
    if(L<28)assert.ok(!app.view().guard?.open?.includes('sniper'),'sniper not open before third defence');
    if(L<43)assert.ok(!app.view().guard?.open?.includes('heavy'),'heavy not open before fourth defence');
    if(L===25)assert.ok(app.view().mates?.nabi,'Nabi acquired before sniper unlock');
  }
  assert.equal(opened.get('sniper'),28);assert.equal(opened.get('heavy'),43);assert.equal(opened.get('scout'),60);assert.equal(opened.get('engineer'),22);assert.equal(opened.get('bell'),33);assert.equal(opened.get('magazine'),80);
  assert.deepEqual([...opened.keys()].sort(),FEATURES.filter(id=>!['mg_tower','mortar','endless','dispatch','quests','lab'].includes(id)).sort());
  for(const x of MAJOR_UNLOCKS.filter(x=>x.feature&&x.cycle===1))assert.equal(seen.filter(id=>id==='narrative-scene:'+x.scene).length,1,x.scene);
});
test('the notice follows its scene only while the thing is really available and not yet taken',()=>{
  const rows=o=>majorNotices(village(o)).filter(x=>x.id!=='alarm').map(x=>x.id);
  assert.deepEqual(rows(),[]);
  assert.deepEqual(rows({seen:['c1p02_town_bell','c1p02_town_lamp']}),['fac-bell','fac-lamp']);
  assert.deepEqual(rows({seen:['c1p02_town_bell'],fac:{bell:1}}),[],'already built');
  assert.deepEqual(rows({seen:['c1_unlock_sniper']}),[],'class still locked');
  assert.deepEqual(rows({seen:['c1_unlock_sniper'],open:['sniper']}),['class-sniper']);
  assert.deepEqual(rows({C2:16,seen:['c1_unlock_mg_tower']}),['mg_tower']);
  assert.deepEqual(rows({seen:['c1p02_town_bell'],tips:{'open:fac-bell':1}}),[],'shown once');
});

test('using a feature for the first time plays its scene first, from every door',()=>{
  const main=readFileSync(new URL('../../assets/main.js',import.meta.url),'utf8');
  assert.match(readFileSync(new URL('../../assets/raidview.js',import.meta.url),'utf8'),/await ctx\.storyFirst\(u\.cls\); return ctx\.defense\(\{ type: 'promote'/);
  assert.match(main,/if \(!expectedLv\) await storyFirst\(id\);\s*const r = await ownerAct\('M03', \{ type: 'build-facility'/);
});
test('the return flow runs talk before the notice, only after a finished sortie',()=>{
  const main=readFileSync(new URL('../../assets/main.js',import.meta.url),'utf8');
  assert.match(main,/playTownEvent\(\(\)=>\{renderTitle\(\);offerMajorNotices\(\);\}\)/);
  assert.match(main,/const where = townEventDue\(\) \? \{ kind: 'event', event: TOWN_VISIT \} : townScene\(\);/);
  assert.match(main,/function enterFirstTown\(\) \{\s*townTalked = true;/);
  assert.match(main,/goTitle\(true, false, true\);/,'the village scene opens on arrival, before the menu shows');
  assert.match(main,/let townTalked = true;/,'opening the app never covers the village menu');
  assert.match(main,/if \(paid\) townTalked = false;/);
  assert.match(main,/\(!townTalked \|\| unlockOwed\) && story\.hasDue\(TOWN_NEW\) \? TOWN_NEW : !townTalked && story\.hasDue\(TALK\)/,
    'unlock scenes come first and survive a restart; daily talk stays return-only');
  assert.match(main,/let unlockOwed = true;/);
  assert.match(main,/clearRaidSettlement\(p\.id\);townTalked=false;/,'a defence win counts as a return');
  const endless=main.slice(main.indexOf('async function settleEndless('),main.indexOf('function unlockedBy('));
  assert.match(endless,/if \(!got\.ok\)[^\n]*return[^\n]*\n\s*townTalked = false;/,'so does a settled endless run, never a failed one');
  assert.equal(conditionValue({kind:'fact',fact:{kind:'feature-new',id:'heavy'}},()=>undefined),undefined);
});

test('a squad joins by itself the moment its night is held; a new guard starts empty and squads already there remain',async()=>{
 const {formGuard,openClass,CLASS,syncRaid,unitsOut}=await import('../../assets/guard.js');
 assert.equal(CLASS.sniper.k,2);assert.equal(CLASS.heavy.k,4);assert.deepEqual(formGuard(),{units:[],open:[],uid:0});
 const d=village({L:29});assert.equal(openClass(d,'sniper'),true);assert.equal(openClass(d,'sniper'),false);
 assert.deepEqual(d.guard,{units:[{id:'u1',cls:'sniper',grade:1,out:true}],open:['sniper'],uid:1});
 openClass(d,'heavy');openClass(d,'medic');assert.deepEqual(unitsOut(d).map(u=>u.cls),['sniper','heavy'],'the village has two places for now');
 const existing=village({L:26,open:['sniper'],units:[{id:'u1',cls:'sniper',grade:1,out:true}]});
 syncRaid(existing);assert.ok(existing.guard.open.includes('sniper'));assert.equal(existing.guard.units[0].cls,'sniper');
});

test('a place that opens later is taken once by a waiting squad; a squad sent to wait stays waiting',async()=>{
 const {syncRaid,unitsOut,unitSlots}=await import('../../assets/guard.js');
 const {autoCalc}=await import('../../assets/defense.js');
 const unit=(id,cls,out)=>({id,cls,grade:2,out}),units=[unit('u1','sniper',false),unit('u2','heavy',true),unit('u3','engineer',true),unit('u4','medic',false)];
 const names=d=>unitsOut(d).map(u=>u.cls),grow=d=>Object.assign(structuredClone(d),{maxL:116,endSeen:1,cyc:{2:{maxL:1}}});
 const first=village({L:80,open:units.map(u=>u.cls),units:structuredClone(units)});
 syncRaid(first);assert.equal(unitSlots(first),2);assert.deepEqual(names(first),['heavy','engineer'],'full: the choice stays');
 const second=grow(first);assert.equal(unitSlots(second),3);assert.deepEqual(names(second),['heavy','engineer']);
 syncRaid(second);assert.deepEqual(names(second),['sniper','heavy','engineer'],'the grown place is filled');
 // The player sends one to wait: a reload, a finished stage and automatic defense keep it, and the shown chance is the one that rolls.
 for(const u of second.guard.units)u.out=u.cls==='heavy';
 const shown=autoCalc(second,2,1).p;
 for(let i=0;i<3;i++)assert.equal(syncRaid(second),false);
 assert.deepEqual(names(second),['heavy']);assert.equal(autoCalc(second,2,1).p,shown);
 // Growth fills only the places that grew: the one emptied before stays empty.
 const benched=structuredClone(first);for(const u of benched.guard.units)u.out=u.cls==='engineer';
 const grown=grow(benched);syncRaid(grown);assert.deepEqual(names(grown),['sniper','engineer']);
 // A save from before this record: remember the count, change nobody.
 const all=[...units,unit('u5','scout',false)],old=grow(village({L:80,open:all.map(u=>u.cls),units:structuredClone(all)}));
 syncRaid(old);assert.deepEqual(names(old),['heavy','engineer']);assert.equal(syncRaid(old),false);
});

test('C01 sniper and rocket cages follow their hero and precede the village squad',async()=>{
  const {prepareCampaignStageDefinition}=await import('../../assets/mode/campaign-stage-definition.js');
  const first={};
  for(let L=1;L<=31;L++){
    const d=prepareCampaignStageDefinition(L,1);
    for(const p of d.props??[])if(p.kind==='cage'&&p.reward?.type==='unit')first[p.reward.k]??=L;
  }
  assert.equal(first.sniper,26);
  assert.equal(first.rocket,31);
});

test('C1 missed raids still unlock classes at the next alarm; guard and owned facilities are preserved',async()=>{
 const {syncDefense,autoOpen}=await import('../../assets/defense.js');
 const {raidDue,classReward}=await import('../../assets/guard.js');
 const d=defaults();d.maxL=21;syncDefense(d);assert.equal(raidDue(d).k,1);
 assert.equal(classReward(d,1).length,0);assert.equal(autoOpen(d),false);
 d.maxL=23;syncDefense(d);assert.ok(d.guard.open.includes('engineer'));
 d.maxL=25;syncDefense(d);assert.equal(autoOpen(d),true);
 d.maxL=29;syncDefense(d);assert.equal(raidDue(d).k,2);assert.ok(!d.guard.open.includes('sniper'));assert.deepEqual(classReward(d,2).map(x=>x.id),['sniper']);
 d.maxL=39;syncDefense(d);assert.equal(raidDue(d).k,3);assert.ok(d.guard.open.includes('sniper'));
 d.maxL=44;syncDefense(d);assert.equal(raidDue(d).k,4);assert.ok(!d.guard.open.includes('heavy'));
 d.maxL=51;syncDefense(d);assert.ok(d.guard.open.includes('heavy'));assert.equal(new Set(d.guard.open).size,d.guard.open.length);
 const prior=structuredClone(d.guard.open);syncDefense(d);assert.deepEqual(d.guard.open,prior);
});
test('C02 attack facility story guards follow the actual reward level, not C1 progress',async()=>{
 const {narrativeFacts}=await import('../../assets/domain/narrative-condition.js');
 const d=defs.find(x=>bare(x)==='c1_unlock_mg_tower'),m=defs.find(x=>bare(x)==='c1_unlock_mortar');
 for(const x of [d,m])assert.ok(rules(x).some(r=>r.metric?.kind==='ended-cycles'&&r.op==='gte'&&r.value===1));
 for(const [id,L,def] of [['mg_tower',15,d],['mortar',40,m]]){
   const check=C2=>{const v=village({C2});v.mates={nabi:{}};return conditionValue(def.data.condition,narrativeFacts(v,{event:TOWN_UNLOCK}));};
   assert.equal(check(L),false);assert.equal(check(L+1),true);
   assert.equal(featureNew(village({C2:L}),id),false);
   assert.equal(featureNew(village({C2:L+1}),id),true);
   assert.equal(featureNew(village({C2:L+1,fac:{[id]:1}}),id),false);
 }
});

test('a pending raid blocks only levels that are not cleared yet, and every way of ending it opens them',async()=>{
 const {raidBlocks,raidDue,RAID_AT}=await import('../../assets/guard.js');
 const {syncDefense}=await import('../../assets/defense.js');
 const d=defaults();d.maxL=RAID_AT[0];syncDefense(d);
 assert.equal(raidBlocks(d,1,d.maxL),false,'no raid before the first alarm');
 d.maxL=RAID_AT[0]+1;syncDefense(d);const {k}=raidDue(d);
 assert.equal(raidBlocks(d,1,d.maxL),true);
 for(const L of [1,d.maxL-1])assert.equal(raidBlocks(d,1,L),false,'a cleared level stays open for coins and recovery');
 for(const how of ['direct','auto','hire','lost']){const e=structuredClone(d);e.raid.done[5*k]=how;assert.equal(raidBlocks(e,1,e.maxL),false,how);}
 const main=readFileSync(new URL('../../assets/main.js',import.meta.url),'utf8');
 const start=main.slice(main.indexOf('function tryStart('),main.indexOf('const withRunSettlement'));
 assert.match(start,/if \(!opts\.sceneRoute && raidBlocks\(data, cyc, L\)\) \{ openForcedRaid\(\); return; \}/);
 assert.ok(start.indexOf('raidBlocks')<start.indexOf('startLevel('),'checked before any battle starts');
});


test('a fast inbox shortcut still acknowledges the destination while the read mark is saving',async()=>{
  const main=readFileSync(new URL('../../assets/main.js',import.meta.url),'utf8');
  const code=main.slice(main.indexOf('function readNewsAt(screen)'),main.indexOf('let renderingSceneRoute = false;'));
  assert.ok(code.includes('async function settleNews'));
  const data={town:{news:[{k:'quest',L:1},{k:'send',id:'mungchi'}],newsIds:[7,8],newsSerial:8}};
  const questToken=newsRows(data)[0].token;
  let release;const mark=new Promise(resolve=>release=resolve),calls=[];
  const app={readOnly:false};
  const fixture={mode:'quest',newsWritePending:false,shownTownNews:null,app,data,
    BR:{newsRows},newsSeenAt,bondWaiting:()=>true,renderTitle(){},showTownNews(){},toast(){},
    brActions:{confirmNewsRows(tokens){calls.push([...tokens]);return mark;}}};
  const api=vm.runInNewContext(code+';({readNewsAt,settleNews})',fixture);
  const saving=api.settleNews(()=>mark);
  assert.equal(fixture.newsWritePending,true);
  api.readNewsAt('scrQuests');
  assert.deepEqual(calls,[[questToken]],'queue only the quest row even if marking the inbox read is still pending');
  app.readOnly=true;api.readNewsAt('scrPet');
  assert.equal(calls.length,1,'read-only tabs cannot acknowledge rows');
  release({ok:true});await saving;
  assert.equal(fixture.newsWritePending,false);
});
