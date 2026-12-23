import {test} from 'node:test';
import assert from 'node:assert/strict';
import {prepareLevel} from '../../assets/core.js';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {makeCandidate,runTrial,compareTrial,p01Samples} from '../../tools/combat-growth-sim.mjs';

test('CG-07 recipe is deterministic, independent of live objects and keeps story gates outside the generator',()=>{
  const source=prepareLevel(12), copy=structuredClone(source);
  const spec=p01Samples.find(x=>x.variant==='T1');
  const result=makeCandidate(source,spec);
  assert.deepEqual(result,makeCandidate(source,spec));
  assert.deepEqual(source,copy);
  assert.deepEqual(makeCandidate(source),copy);
  assert.equal(result.foes.length,120);
  assert.ok(result.foes.every((f,i)=>!i||f.z>=result.foes[i-1].z));
  assert.ok(result.foes.every(f=>f.z<result.arenaZ&&result.rows.every(r=>Math.abs(f.z-r.z)>=2.5-1e-9)));
  assert.equal(new Set(result.foes.map(f=>f.id)).size,result.foes.length);
  assert.equal(result.par,source.par);
  for(const L of [1,2,3,5,10,15])
    assert.throws(()=>makeCandidate(prepareLevel(L),{variant:'T2'}),/non-story-anchor/);
  assert.throws(()=>makeCandidate(source,{variant:'base',distanceM:170}),/does not accept/);
});

test('CG-07 compresses interval geometry and bounds optional trap and boss tuning',()=>{
  const raw=prepareLevel(12);
  const compared=makeCandidate(raw,{variant:'custom',distanceM:280,trapCount:2,bossProfile:{hpScale:.9}});
  const f=280/raw.arenaZ;
  assert.equal(compared.arenaZ,280);
  assert.equal(compared.bossHp,Math.round(raw.bossHp*900)/1000);
  assert.ok(Math.abs(compared.rows[0].z-f*raw.rows[0].z)<.001);
  assert.ok(Math.abs(compared.props[0].z-f*raw.props[0].z)<.001);
  assert.equal(compared.saws.length,2);
  assert.ok(compared.saws.every(x=>x.z<compared.arenaZ));
  assert.throws(()=>makeCandidate(prepareLevel(14),{variant:'custom',trapCount:1}),/missing from the authored level/);
  assert.throws(()=>makeCandidate(raw,{variant:'custom',specialRows:[{row:0,cell:0,id:'sniper'}]}),/authored special rows/);
});

test('CG-07 real product BR can resume a representative stage; distinguish timeout, true loss and release eligibility',async()=>{
  const content=await createProductBattleContent();
  const quick=await runTrial({...p01Samples[0],maxTicks:25,restoreTick:15},content);
  assert.equal(quick.outcome,'timeout');assert.equal(quick.stars,0);
  assert.equal(quick.restored,true);assert.equal(quick.nextStageEligible,false);
  const [rule,trial]=await Promise.all([
    runTrial({stageId:4},content),runTrial(p01Samples[0],content),
  ]);
  assert.equal(rule.outcome,'won');assert.equal(trial.outcome,'won');
  assert.ok(trial.distanceMm<rule.distanceMm);
  assert.equal(compareTrial(rule,trial).minimumClear,true);
  assert.equal(trial.nextStageEligible,true);
  assert.ok(trial.bossS>=0&&trial.durationS>=trial.bossS);
  assert.throws(()=>makeCandidate(prepareLevel(12),{variant:'T1',eliteShare:2}),/eliteShare/);
  await assert.rejects(runTrial({stageId:4,loadout:{hero:{id:'bori',lv:1}}},content),/experimental/);
});

test('CG-07 tallies authored foes separately from the boss and preserves attribution through a real campaign restore',async()=>{
  const content=await createProductBattleContent();
  const spec={...p01Samples.find(x=>x.variant==='T1'),loadout:{hero:{id:'fox',lv:1}}};
  const [withTrace,withoutTrace]=await Promise.all([runTrial(spec,content),runTrial({...spec,traceFoes:false},content)]);
  const {foeTrace:t,...result}=withTrace;
  assert.deepEqual({...result,foeTrace:null},withoutTrace);
  assert.equal(withTrace.restored,true);
  assert.equal(withTrace.outcome,'won');
  assert.equal(t.authoredNotResolved,0);
  assert.equal(Object.values(t.byOrigin.stage).reduce((a,b)=>a+b),t.authoredStageFoes);
  assert.ok(t.byOrigin.stage.contactConsumed>0&&t.byOrigin.stage.passed>0);
  assert.equal(t.byOrigin.boss.kill,1);
  assert.equal(Object.values(t.creditedKillsByRole).reduce((a,b)=>a+b),withTrace.eligibleKills);
  assert.ok(t.creditedKillsByRole['hero:모루']>0&&t.creditedKillsByRole['hero:모루']<withTrace.eligibleKills);
  assert.equal(t.heroKillDistanceM.measurements,t.actualKillsByRole['hero:모루']);
  assert.ok(t.heroKillDistanceM.min>=0&&t.heroKillDistanceM.max>=t.heroKillDistanceM.min);
});

test('T2 is a longer distance-only comparison; compressed L14 is exploratory',()=>{
  const raw=prepareLevel(14);
  assert.equal(p01Samples.find(x=>x.stageId===14).variant,'custom');
  assert.throws(()=>makeCandidate(raw,{variant:'T2',distanceM:195}),/extend the original distance/);
  assert.throws(()=>makeCandidate(raw,{variant:'T2',distanceM:750,foeCount:raw.foes.length}),/non-distance overrides/);
  const longer=makeCandidate(raw,{variant:'T2',distanceM:750});
  assert.ok(longer.arenaZ>raw.arenaZ);
  assert.equal(longer.bossHp,raw.bossHp);
  assert.deepEqual(longer.foes.map(x=>x.kind),raw.foes.map(x=>x.kind));
  assert.deepEqual(longer.rows.map(x=>x.cells),raw.rows.map(x=>x.cells));
});
test('CG-07 CLI covers the V3 campaign range: --recipes prints a P02 stage (L18) and refuses L116',async()=>{
  const {execFileSync}=await import('node:child_process');
  const {mkdtempSync,writeFileSync}=await import('node:fs');
  const {tmpdir}=await import('node:os');const {join}=await import('node:path');
  const dir=mkdtempSync(join(tmpdir(),'cg07-cli-')), cli=new URL('../../tools/combat-growth-sim.mjs',import.meta.url).pathname;
  const run=(stageId)=>{const f=join(dir,stageId+'.json');writeFileSync(f,JSON.stringify([{stageId}]));
    try{return {code:0,out:execFileSync(process.execPath,[cli,f,'--recipes'],{encoding:'utf8'})};}catch(e){return {code:e.status,out:e.stdout};}};
  const ok=run(18), line=JSON.parse(ok.out.trim());
  assert.equal(ok.code,0);assert.equal(line.stageId,18);assert.equal(line.candidate.L,18);
  const bad=run(116);
  assert.equal(bad.code,1);assert.match(JSON.parse(bad.out.trim()).invalid,/stageId: integer 1–115 required/);
  assert.deepEqual(makeCandidate(prepareLevel(18)),prepareLevel(18));
});

test('CD-BAL §3.7 evidence: the committed balance matrix still reproduces from the product (sampled rows) and its summary matches',async()=>{
  const {readFileSync}=await import('node:fs');
  const {runMatrix,summarize,parseArgs,line}=await import('../../tools/combat-balance-matrix.mjs');
  const dir=new URL('../../work/combat-design/cd-bal-cd-hr2-2026-12-21/',import.meta.url);
  const lines=readFileSync(new URL('matrix.jsonl',dir),'utf8').trim().split('\n'), rows=lines.map(x=>JSON.parse(x));
  assert.equal(rows.length,2*2*9*34*2);
  assert.equal(summarize(rows)+'\n',readFileSync(new URL('summary.md',dir),'utf8'));
  // The historical matrix predates predictive spit and the boss duels (v2.123.0: every stage boss fights its own way), so
  // its exact stored evidence stays intact as history. What must still hold: the tool is deterministic, writes the same
  // row shape, and no sampled stage it recorded as won is lost now. Boss evidence: work/combat-design/boss-duel-2026-12-22.
  const o=parseArgs(['--stages','14-14','--heroes','fox,nabi','--policy','greedy']);
  const content=await createProductBattleContent();
  for(const L of [14,18]){
    const once=async()=>(await runMatrix({...o,stages:[L,L],spitLead:false},content)).map(line);
    const fresh=await once(),saved=rows.filter(r=>r.L===L&&r.policy==='greedy'&&(r.hero==='fox'||r.hero==='nabi'));
    assert.deepEqual(await once(),fresh,'L'+L);assert.equal(fresh.length,saved.length);
    fresh.map(x=>JSON.parse(x)).forEach((r,i)=>{
      assert.deepEqual(Object.keys(r),Object.keys(saved[i]));
      for(const k of ['rules','hero','L','profile','start','fire','heroLv'])assert.deepEqual(r[k],saved[i][k],k);
      if(saved[i].outcome==='won')assert.equal(r.outcome,'won',JSON.stringify(r));
    });
  }
  // Current evidence: every chapter 1 stage under the product rule, four captains. The comparison rows (main before V3 past L35,
  // with main's own boss HP table) are a frozen record: this product no longer holds that table.
  const now=new URL('../../work/combat-design/cd-bal-v3-all-2026-12-22/',import.meta.url);
  const priorLines=readFileSync(new URL('matrix.jsonl',now),'utf8').trim().split('\n');
  assert.equal(priorLines.length,2*4*114*2);
  assert.equal(summarize(priorLines.map(x=>JSON.parse(x)))+'\n',readFileSync(new URL('summary.md',now),'utf8'));
  // The approved rear-spit guard changes the road outcome. Keep prior full evidence as history.
  const spit=new URL('../../work/combat-design/cd-bal-v3-spit-2026-12-23/',import.meta.url);
  assert.equal(summarize(readFileSync(new URL('matrix.jsonl',spit),'utf8').trim().split('\n').map(x=>JSON.parse(x)))+'\n',readFileSync(new URL('summary.md',spit),'utf8'));
  // Three midbosses fight in their own way (v2.130.0): the yeti, the coal worker and the conductor.
  const midboss=new URL('../../work/combat-design/cd-bal-midboss-2026-12-23/',import.meta.url);
  assert.equal(summarize(readFileSync(new URL('matrix.jsonl',midboss),'utf8').trim().split('\n').map(x=>JSON.parse(x)))+'\n',readFileSync(new URL('summary.md',midboss),'utf8'));
  // Hero traits (v2.134.0) and the percent recovery (v2.133.0) change 나비 and 보리.
  const traits=new URL('../../work/combat-design/cd-bal-hero-traits-2026-12-23/',import.meta.url);
  assert.equal(summarize(readFileSync(new URL('matrix.jsonl',traits),'utf8').trim().split('\n').map(x=>JSON.parse(x)))+'\n',readFileSync(new URL('summary.md',traits),'utf8'));
  // Bosses walk up to the squad (v2.135.0).
  const advance=new URL('../../work/combat-design/cd-bal-boss-advance-2026-12-23/',import.meta.url);
  assert.equal(summarize(readFileSync(new URL('matrix.jsonl',advance),'utf8').trim().split('\n').map(x=>JSON.parse(x)))+'\n',readFileSync(new URL('summary.md',advance),'utf8'));
  // Road hazards cost a share of the squad and boulders and mines land in time (v2.136.0, user decision 2026-12-23).
  const current=new URL('../../work/combat-design/cd-bal-traps-2026-12-23/',import.meta.url);
  const nowLines=readFileSync(new URL('matrix.jsonl',current),'utf8').trim().split('\n');
  assert.equal(nowLines.length,2*4*114*2);
  assert.equal(readFileSync(new URL('matrix-before-main.jsonl',now),'utf8').trim().split('\n').length,2*4*80*2);
  assert.equal(summarize(nowLines.map(x=>JSON.parse(x)))+'\n',readFileSync(new URL('summary.md',current),'utf8'));
  for(const L of [18,57,79,99]){
    const fresh=(await runMatrix({...o,rules:['v3'],heroes:['nabi'],stages:[L,L]},content)).map(line);
    assert.deepEqual(fresh,nowLines.filter(x=>{const r=JSON.parse(x);return r.L===L&&r.policy==='greedy'&&r.hero==='nabi';}),'L'+L);
  }
  assert.throws(()=>parseArgs(['--stages','2-116']),/--stages/);
  assert.throws(()=>parseArgs(['--heroes','nobody']),/--heroes/);
});
