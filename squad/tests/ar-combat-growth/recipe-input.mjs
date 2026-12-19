import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareLevel} from '../../assets/core.js';
import {buildStageRecipes,checkStageRecipes} from '../../tools/combat-stage-recipes.mjs';

const row = (stageId,type='T0',variables={})=>({stageId,type,variables,difficulty:'original',storyGoal:'목적지까지 안전한 길을 연다'});
const plan = (...stages)=>({difficultyProfiles:{},stages});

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
  assert.equal(result.rows[2].bossId,'bboss:mid-lost-giant');
  assert.ok(result.rows[2].candidate.distanceM>result.rows[2].baseline.distanceM);
  assert.equal(result.rows[2].level.bossHp,base.bossHp);
  assert.deepEqual(prepareLevel(14),base);
});
test('difficulty changes HP, not routes, composition, boss identity or other stats',()=>{
  const input=plan(row(4,'T4'));const normal=buildStageRecipes(input).rows[0];
  input.difficultyProfiles.demo={enemyHpMul:.9,bossHpMul:1.1};
  input.stages[0].difficulty='demo';
  const adjusted=buildStageRecipes(input).rows[0];
  assert.equal(adjusted.bossId,normal.bossId);
  assert.equal(adjusted.level.bossHp,normal.level.bossHp*1.1);
  assert.deepEqual(adjusted.level.rows,normal.level.rows);
  assert.deepEqual(adjusted.level.foes.map(({hp,max,...x})=>x),normal.level.foes.map(({hp,max,...x})=>x));
  for(const [i,f] of adjusted.level.foes.entries())assert.equal(f.hp,normal.level.foes[i].hp*.9);
});
test('invalid profile, duplicate, short T2, missing templates and protected overrides fail explicitly',()=>{
  assert.throws(()=>buildStageRecipes(plan(row(4),row(4))),/unique level/);
  assert.throws(()=>buildStageRecipes(plan(row(5,'T5',{foeCount:5,eliteShare:1}))),/story\/tutorial anchor/);
  assert.throws(()=>buildStageRecipes(plan(row(14,'T2',{distanceM:195}))),/extend the original distance/);
  assert.throws(()=>buildStageRecipes(plan(row(14,'T2',{distanceM:720,foeCount:20}))),/unknown field/);
  assert.throws(()=>buildStageRecipes(plan(row(14,'T3',{trapCount:1}))),/missing from the authored level/);
  assert.throws(()=>buildStageRecipes(plan(row(4,'T5',{foeCount:10,eliteShare:.5}))),/foe class is missing/);
  assert.throws(()=>buildStageRecipes({stages:[row(4)],difficultyProfiles:{demo:{enemyHpMul:0,bossHpMul:1}}}),/0.25/);
});
test('optional headless check consumes the generated geometry and preserves protected rows',async()=>{
  const batch=buildStageRecipes(plan(row(4,'T4',{distanceM:155}),row(5)));
  const [sample,anchor]=await checkStageRecipes(batch);
  assert.equal(sample.candidate.distanceM,batch.rows[0].level.arenaZ);
  assert.equal(sample.candidate.outcome,'won');
  assert.equal(sample.baseline.distanceM,batch.rows[0].baseline.distanceM);
  assert.deepEqual(anchor,{stageId:5,locked:true});
});
