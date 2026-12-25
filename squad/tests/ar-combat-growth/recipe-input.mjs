import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {prepareLevel} from '../../assets/core.js';
import {C1_LEVELS} from '../../assets/c1.js';
import {mainStoryLevel, stageRouteApprovalId, stageRouteFingerprint, STAGE_ROUTE_KEYS} from '../../assets/battle/campaign-session.js';
import {STAGE_ROUTES} from '../../assets/battle/stage-routes.js';
import {buildStageRecipes,checkStageRecipes,exportRoutes,routesModule,routeTableProblems,standardFormations,matrixMarkdown,ROUTES_FILE} from '../../tools/combat-stage-recipes.mjs';

const row = (stageId,type='T0',variables={},extra={})=>({stageId,type,variables,difficulty:'original',storyGoal:'목적지까지 안전한 길을 연다',...extra});
const plan = (...stages)=>({difficultyProfiles:{},stages});
const p01Plan = JSON.parse(await readFile(new URL('../../tools/stage-plans/p01.json',import.meta.url),'utf8'));
const p02Plan = JSON.parse(await readFile(new URL('../../tools/stage-plans/p02.json',import.meta.url),'utf8'));
const c01V3Plan = JSON.parse(await readFile(new URL('../../tools/stage-plans/c01-v3.json',import.meta.url),'utf8'));

test('batch is deterministic, sorted and leaves original/locked stages and bosses untouched',()=>{
  const input=plan(row(14,'T2',{distanceM:720}),row(5),row(4,'T4'));
  const base=structuredClone(prepareLevel(14));
  const result=buildStageRecipes(input);
  assert.deepEqual(result,buildStageRecipes(input));
  assert.deepEqual(result.rows.map(x=>x.stageId),[4,5,14]);
  assert.equal(result.rows[0].input.gateProfile,'reinforcement');
  assert.equal(result.rows[1].locked,true);
  assert.equal(result.rows[1].bossId,'bboss:desert');
  assert.deepEqual(result.rows[1].level,prepareLevel(5));
  assert.equal(result.rows[1].exportProblem,'candidate equals the current base');
  assert.equal(result.rows[2].bossId,'bboss:mid-lost-giant');
  assert.ok(result.rows[2].candidate.distanceM>result.rows[2].baseline.distanceM);
  assert.equal(result.rows[2].level.bossHp,base.bossHp);
  assert.deepEqual(prepareLevel(14),base);
});
test('difficulty changes HP, not routes, composition, boss identity or other stats, and stays preview-only',()=>{
  const input=plan(row(4,'T4',{distanceM:155}));const normal=buildStageRecipes(input).rows[0];
  input.difficultyProfiles.demo={enemyHpMul:.9,bossHpMul:1.1};
  input.stages[0].difficulty='demo';
  const adjusted=buildStageRecipes(input).rows[0];
  assert.equal(adjusted.bossId,normal.bossId);
  assert.equal(adjusted.level.bossHp,normal.level.bossHp*1.1);
  assert.deepEqual(adjusted.level.rows,normal.level.rows);
  assert.deepEqual(adjusted.level.foes.map(({hp,max,...x})=>x),normal.level.foes.map(({hp,max,...x})=>x));
  for(const [i,f] of adjusted.level.foes.entries())assert.equal(f.hp,normal.level.foes[i].hp*.9);
  assert.match(adjusted.exportProblem,/preview-only/);
  assert.equal(normal.exportProblem,null);
});
test('invalid profile, duplicate id, short T2, missing templates and protected overrides fail explicitly',()=>{
  assert.throws(()=>buildStageRecipes(plan(row(4),row(4))),/unique candidate id/);
  assert.throws(()=>buildStageRecipes(plan(row(5,'T5',{foeCount:5,eliteShare:1}))),/story\/tutorial anchor/);
  assert.throws(()=>buildStageRecipes(plan(row(14,'T2',{distanceM:195}))),/extend the original distance/);
  assert.throws(()=>buildStageRecipes(plan(row(14,'T2',{distanceM:720,foeCount:20}))),/unknown field/);
  assert.throws(()=>buildStageRecipes(plan(row(14,'T3',{trapCount:1}))),/missing from the authored level/);
  assert.throws(()=>buildStageRecipes(plan(row(4,'T5',{foeCount:10,eliteShare:.5}))),/foe class is missing/);
  assert.throws(()=>buildStageRecipes({stages:[row(4)],difficultyProfiles:{demo:{enemyHpMul:0,bossHpMul:1}}}),/0.25/);
  assert.throws(()=>buildStageRecipes(plan(row(14,'T0',{},{route:{firstSupply:{value:10}}}))),/must raise/);
  assert.throws(()=>buildStageRecipes(plan(row(10,'T0',{},{route:{opening:{before:150,start:100,spacing:40}}}))),/overlaps the next wave/);
  assert.throws(()=>buildStageRecipes(plan(row(10,'T0',{},{route:{enemy:{hp:1}}}))),/unknown field enemy/);
});
test('several candidates of one stage share the product battle seed; route levers move existing foes and raise one gate only',()=>{
  const b=buildStageRecipes(plan(row(14,'T0',{},{id:'a',route:{firstSupply:{value:24}}}),row(14,'T0',{},{id:'b',route:{opening:{before:150,start:100,spacing:8}}}),
    row(10,'T0',{},{id:'c',route:{opening:{before:150,start:100,spacing:5}}})));
  const [c,a,bb]=b.rows, base10=prepareLevel(10), base14=prepareLevel(14);
  assert.deepEqual(b.rows.map(r=>r.id),['c','a','b']);
  assert.ok(b.rows.every(r=>r.level.seed===prepareLevel(r.stageId).seed));
  assert.deepEqual(c.changed,['foes']);
  assert.deepEqual(c.level.foes.slice(0,17).map(f=>f.z),Array.from({length:17},(_,i)=>100+5*i));
  assert.deepEqual(c.level.foes.slice(17),base10.foes.slice(17));
  assert.deepEqual(c.level.foes.map(({z,...f})=>f),base10.foes.map(({z,...f})=>f));
  assert.deepEqual(a.changed,['rows']);
  assert.equal(a.candidate.firstSupply,24);
  assert.equal(a.baseline.firstSupply,17);
  assert.deepEqual(a.level.foes,base14.foes);
  assert.deepEqual(bb.changed,['foes']);
  for(const r of b.rows)assert.equal(r.exportProblem,null);
});
test('moveSupply pulls one authored supply gate row forward on a story anchor; values, foes and boss stay',()=>{
  const r=buildStageRecipes(plan(row(15,'T0',{},{route:{moveSupply:{from:308,z:230}}}))).rows[0], base=prepareLevel(15);
  assert.deepEqual(r.changed,['rows']);
  assert.deepEqual(r.baseline.supplyZ,[308]);
  assert.deepEqual(r.candidate.supplyZ,[230]);
  assert.deepEqual(r.level.rows.map(x=>x.z),[64,160,230]);
  assert.deepEqual(r.level.rows.map(({z,...x})=>x),base.rows.map(({z,...x})=>x),'gate values and kinds unchanged');
  for (const k of ['foes','marks','arenaZ','bossHp','par']) assert.deepEqual(r.level[k],base[k]);
  assert.equal(r.exportProblem,null);
  assert.equal(r.candidateId,'54dbaf1a','same road as the approved L15 route');
  assert.throws(()=>buildStageRecipes(plan(row(15,'T0',{},{route:{moveSupply:{from:308,z:320}}}))),/forward/);
  assert.throws(()=>buildStageRecipes(plan(row(15,'T0',{},{route:{moveSupply:{from:308,z:170}}}))),/after the previous gate row/);
  assert.throws(()=>buildStageRecipes(plan(row(15,'T0',{},{route:{moveSupply:{from:308,z:230.5}}}))),/integer/);
  assert.throws(()=>buildStageRecipes(plan(row(15,'T0',{},{route:{moveSupply:{from:160,z:120}}}))),/no authored positive add gate row at 160/);
  assert.throws(()=>buildStageRecipes(plan(row(15,'T0',{},{route:{moveSupply:{z:230}}}))),/integer/);
  assert.throws(()=>buildStageRecipes(plan(row(15,'T0',{},{route:{moveSupply:{from:308,z:230,value:9}}}))),/unknown field value/);
});
test('P02 joins the V3 campaign tool: L16–115 accepted, named encounters and every king are anchors, L116 refused',()=>{
  const r=buildStageRecipes(plan(row(18,'T0',{},{route:{moveSupply:{from:386,z:312}}}))).rows[0];
  assert.deepEqual(r.level.rows.map(x=>x.z),[64,160,212,288,312,560]);
  assert.deepEqual(r.level.foes,prepareLevel(18).foes);
  assert.equal(r.candidateId,STAGE_ROUTES['1:18'].candidate);
  for (const L of [20,25,30,35,45,55,95,115]) assert.throws(()=>buildStageRecipes(plan(row(L,'T1',{foeCount:20,density:.3}))),/story\/tutorial anchor/,'L'+L);
  assert.equal(buildStageRecipes(plan(row(22,'T1',{foeCount:30,density:.3}))).rows[0].stageId,22);
  assert.throws(()=>buildStageRecipes(plan(row(116))),/stageId 1–115/);
  assert.equal(standardFormations(27).length,3);
});
test('approved routes: committed data equals the plan export, bases are current and the product reads them only where scoped',()=>{
  // One plan file per region (P01, P02), then the later-chapter V3 corrections; the committed table is their exports applied in order from empty.
  const p01=exportRoutes(buildStageRecipes(p01Plan),{}).routes;
  const p02=exportRoutes(buildStageRecipes(p02Plan),p01).routes;
  assert.equal(routesModule(exportRoutes(buildStageRecipes(c01V3Plan),p02).routes),routesModule(STAGE_ROUTES));
  assert.ok(Object.keys(STAGE_ROUTES).every(k=>+k.split(':')[1]<=C1_LEVELS));
  return readFile(ROUTES_FILE,'utf8').then(text=>{
    assert.equal(text,routesModule(STAGE_ROUTES));
    for(const [key,route] of Object.entries(STAGE_ROUTES)){
      const [cycle,L]=key.split(':').map(Number), base=prepareLevel(L,cycle);
      assert.equal(stageRouteFingerprint(base),route.base,`L${L}: generated base changed; re-run the plan`);
      assert.ok(Object.keys(route.patch).every(k=>STAGE_ROUTE_KEYS.includes(k)));
      const routed=mainStoryLevel(base,{growthV3:route.scope==='growthV3'});
      assert.equal(stageRouteFingerprint(routed),route.routed);
      assert.equal(route.candidate,stageRouteApprovalId(route.routed,route.scope),'approval covers the road and its scope');
      assert.equal(mainStoryLevel(routed,{growthV3:true}),routed,'already routed level is not routed twice');
      assert.equal(mainStoryLevel(base,{kind:'learning',growthV3:true}),base);
      if(route.scope==='growthV3')assert.equal(mainStoryLevel(base,{growthV3:false}),base,'ordinary sorties stay on the base');
      assert.equal(routed.bossHp,base.bossHp);assert.equal(routed.par,base.par);assert.equal(routed.seed,base.seed);
      assert.deepEqual(prepareLevel(L,cycle),base,'the cached base is never mutated');
    }
  });
});
test('export: approval must match the regenerated candidate; no silent overwrite; retire removes',()=>{
  const id=buildStageRecipes(plan(row(14,'T0',{},{route:{firstSupply:{value:30}}}))).rows[0].candidateId;
  assert.throws(()=>exportRoutes(buildStageRecipes(plan(row(14,'T0',{},{route:{firstSupply:{value:30}},approved:'00000000'}))),{}),/does not match/);
  assert.throws(()=>exportRoutes(buildStageRecipes(plan(row(14,'T0',{},{route:{firstSupply:{value:30}},approved:id}))),STAGE_ROUTES),/already has an approved route/);
  const replaced=exportRoutes(buildStageRecipes(plan(row(14,'T0',{},{route:{firstSupply:{value:30}},approved:id,replace:true}))),STAGE_ROUTES).routes;
  assert.equal(replaced['1:14'].candidate,id);assert.equal(replaced['1:10'].candidate,STAGE_ROUTES['1:10'].candidate);
  assert.deepEqual(exportRoutes(buildStageRecipes(plan(row(14,'T0',{},{route:{firstSupply:{value:30}}}))),STAGE_ROUTES).routes,structuredClone(STAGE_ROUTES),'unapproved rows write nothing');
  const retired=exportRoutes(buildStageRecipes(plan({stageId:14,retire:true},row(4,'T4'))),STAGE_ROUTES).routes;
  assert.equal(retired['1:14'],undefined);
  const both=plan(row(14,'T0',{},{id:'x',route:{firstSupply:{value:30}},approved:id,replace:true}),row(14,'T0',{},{id:'y',route:{firstSupply:{value:30}},approved:id,replace:true}));
  assert.throws(()=>exportRoutes(buildStageRecipes(both),STAGE_ROUTES),/one approved candidate per stage/);
  const hp=plan({...row(12,'T1',{foeCount:60,density:.55}),difficulty:'soft',approved:'00000000'});hp.difficultyProfiles.soft={enemyHpMul:.9,bossHpMul:1};
  assert.throws(()=>exportRoutes(buildStageRecipes(hp),{}),/does not match|preview-only/);
});
test('standard formations come from existing progression data',()=>{
  const [fav,avg,low]=standardFormations(10);
  assert.deepEqual(low.loadout,{start:12,fire:0,hero:{id:'mungchi',lv:1}});
  assert.ok(avg.loadout.start>=low.loadout.start&&fav.loadout.start>=avg.loadout.start&&fav.loadout.fire>=avg.loadout.fire);
  assert.equal(standardFormations(1)[0].loadout.hero,null);
});
test('check compares original and candidate through the product route path under three formations',async()=>{
  const batch=buildStageRecipes(plan(row(4,'T4',{distanceM:155}),row(10,'T0',{},{route:{opening:{before:150,start:100,spacing:5}}})));
  const [sample,routed]=await checkStageRecipes(batch);
  assert.deepEqual(sample.cells.map(c=>c.profile),['favorable','average','unfavorable']);
  assert.ok(sample.cells.every(c=>c.candidate.outcome==='won'&&[1,2,3].includes(c.candidate.stars)));
  // The committed L10 route equals this candidate, so the current main story already reads it.
  for(const c of routed.cells) assert.deepEqual(c.candidate,c.original);
  const md=matrixMarkdown([sample,routed]);
  assert.match(md,/\| T4 \|/);assert.match(md,/불리/);
});
test('approval covers the scope: a scope change needs re-approval, and a hand-edited scope is never read',()=>{
  const [v3]=buildStageRecipes(p01Plan).rows.filter(r=>r.id==='L10-opening-5m');
  const scoped=structuredClone(p01Plan);scoped.stages.find(r=>r.id==='L10-opening-5m').scope='all';
  const [all]=buildStageRecipes(scoped).rows.filter(r=>r.id==='L10-opening-5m');
  assert.equal(all.routed,v3.routed);assert.notEqual(all.candidateId,v3.candidateId);
  assert.throws(()=>exportRoutes(buildStageRecipes(scoped),STAGE_ROUTES),/re-approve/);
  scoped.stages.find(r=>r.id==='L10-opening-5m').approved=all.candidateId;
  assert.throws(()=>exportRoutes(buildStageRecipes(scoped),STAGE_ROUTES),/already has an approved route/);
  const base=prepareLevel(10), edited={...structuredClone(STAGE_ROUTES),'1:10':{...structuredClone(STAGE_ROUTES['1:10']),scope:'all'}};
  assert.equal(mainStoryLevel(base,{growthV3:false,routes:edited}),base,'scope edited in the data without re-approval');
  assert.equal(mainStoryLevel(base,{growthV3:true,routes:edited}),base);
  const approvedAll={...structuredClone(STAGE_ROUTES),'1:10':{...structuredClone(STAGE_ROUTES['1:10']),scope:'all',candidate:all.candidateId}};
  assert.equal(stageRouteFingerprint(mainStoryLevel(base,{growthV3:false,routes:approvedAll})),all.routed);
});
test('check marks a candidate the run did not read (growthV3 road with V3 off) instead of reporting it as a result',async()=>{
  const off={...plan(row(10,'T0',{},{id:'v3',route:{opening:{before:150,start:100,spacing:6}}}),row(10,'T0',{},{id:'all',scope:'all',route:{opening:{before:150,start:100,spacing:6}}})),growthV3:false};
  const [all,v3]=await checkStageRecipes(buildStageRecipes(off));
  assert.ok(v3.cells.every(c=>c.applied===false&&c.checks===null));
  assert.ok(all.cells.every(c=>c.applied===true));
  const md=matrixMarkdown([all,v3]);
  assert.match(md,/후보 미적용\(growthV3 길, V3 끔\)/);
  assert.match(md,/\| T0 \| \d+\/\d+\/\d+\/\d+\/1 \|/);
});
test('final check: data changed after approval is neither exported nor read, and retire+approve of one stage is refused',()=>{
  assert.deepEqual(routeTableProblems(STAGE_ROUTES),[]);
  const base=prepareLevel(10), edited=structuredClone(STAGE_ROUTES);
  edited['1:10'].patch.foes[0].hp=330; edited['1:10'].patch.foes[0].max=330;
  assert.equal(mainStoryLevel(base,{growthV3:true,routes:edited}),base,'edited road is not applied');
  assert.match(routeTableProblems(edited).join(),/1:10: applied road differs/);
  assert.throws(()=>exportRoutes(buildStageRecipes(plan(row(4,'T4',{distanceM:155}))),edited),/final check failed/);
  for(const damaged of [null,[],'x']){const d=structuredClone(STAGE_ROUTES);d['1:10'].patch=damaged;
    assert.equal(mainStoryLevel(base,{growthV3:true,routes:d}),base);assert.match(routeTableProblems(d).join(),/damaged route record/);}
  assert.equal(mainStoryLevel(base,{growthV3:true,routes:{'1:10':null}}),base);
  const nonRoad=structuredClone(STAGE_ROUTES); nonRoad['1:10'].patch.bossHp=1;
  assert.equal(mainStoryLevel(base,{growthV3:true,routes:nonRoad}),base);
  // A candidate whose patch was changed after its approval id was computed.
  const batch=buildStageRecipes(p01Plan);
  batch.rows.find(r=>r.id==='L10-opening-5m').patch.foes[0].hp=330;
  assert.throws(()=>exportRoutes(batch,{}),/final check failed: 1:10: applied road differs/);
  const id=buildStageRecipes(plan(row(14,'T0',{},{route:{firstSupply:{value:30}}}))).rows[0].candidateId;
  assert.throws(()=>exportRoutes(buildStageRecipes(plan({stageId:14,retire:true},row(14,'T0',{},{route:{firstSupply:{value:30}},approved:id}))),STAGE_ROUTES),/both retired and approved/);
  assert.equal(exportRoutes(buildStageRecipes(plan(row(14,'T0',{},{route:{firstSupply:{value:30}},approved:id,replace:true}))),STAGE_ROUTES).routes['1:14'].candidate,id);
});
