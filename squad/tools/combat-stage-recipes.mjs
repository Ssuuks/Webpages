/** Offline P01 authoring. Converts authored input to deterministic candidates; never writes product data. */
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {prepareLevel} from '../assets/core.js';
import {c1BossDef} from '../assets/c1.js';
import {createProductBattleContent} from '../assets/battle/product.js';
import {compareTrial, makeCandidate, runTrial} from './combat-growth-sim.mjs';

const protectedStages = new Set([1,2,3,5,10,15]);
const types = new Set(['T0','T1','T2','T3','T4','T5']);
const trapKeys = ['saws','mines','rocks','fires'];
const isRecord = x => x !== null && typeof x === 'object' && !Array.isArray(x);
function fields(x, names, field) {
  if (!isRecord(x)) throw new TypeError(field+': object required');
  for (const k of Object.keys(x)) if (!names.includes(k)) throw new RangeError(field+': unknown field '+k);
}
function multiplier(x, field) {
  if (!Number.isFinite(x) || x < .25 || x > 2) throw new RangeError(field+': number 0.25–2 required');
  return x;
}
function stats(l) {
  return {distanceM:l.arenaZ,foeCount:l.foes.length,eliteCount:l.foes.filter(x=>x.elite).length,
    trapCount:trapKeys.reduce((n,key)=>n+(l[key]?.length??0),0),gateRows:l.rows.length,bossHp:l.bossHp};
}
function typeSpec(type, v, base, fail) {
  if (type==='T0') fields(v,['distanceM','foeCount','density','trapCount','gateProfile'],'variables');
  if (type==='T1') {
    fields(v,['distanceM','foeCount','density','eliteShare'],'variables');
    if (v.foeCount===undefined || v.density===undefined) fail('T1 requires foeCount and density');
  }
  if (type==='T2') {
    fields(v,['distanceM'],'variables');
    if (v.distanceM===undefined) fail('T2 requires distanceM longer than the base');
  }
  if (type==='T3') {
    fields(v,['trapCount'],'variables');
    if (!Number.isInteger(v.trapCount) || v.trapCount<1 || v.trapCount===stats(base).trapCount)
      fail('T3 requires a positive trapCount different from the base');
  }
  if (type==='T4') fields(v,['distanceM'],'variables');
  if (type==='T5') {
    fields(v,['distanceM','foeCount','eliteShare','density'],'variables');
    if (!(v.foeCount>0) || !(v.eliteShare>0) || Math.round(v.foeCount*v.eliteShare)<1)
      fail('T5 requires foeCount and an eliteShare that retains at least one existing elite');
  }
  return {...v,...(type==='T4'?{gateProfile:'reinforcement'}:{}),
    variant:type==='T1'||type==='T2'||type==='T4'?type:'custom'};
}
export function buildStageRecipes(plan) {
  fields(plan,['difficultyProfiles','stages'],'plan');
  const {difficultyProfiles, stages}=plan;
  if (!isRecord(difficultyProfiles) || !Array.isArray(stages) || stages.length<1 || stages.length>15)
    throw new RangeError('provide difficultyProfiles and 1–15 P01 rows');
  const profiles = new Map([['original',{enemyHpMul:1,bossHpMul:1}]]);
  for (const [id,p] of Object.entries(difficultyProfiles)) {
    if (id==='original' || !/^[a-z][a-z0-9-]{0,39}$/.test(id)) throw new RangeError('invalid or reserved difficulty id '+id);
    fields(p,['enemyHpMul','bossHpMul'],'difficulty profile '+id);
    profiles.set(id,{enemyHpMul:multiplier(p.enemyHpMul,id+'.enemyHpMul'),bossHpMul:multiplier(p.bossHpMul,id+'.bossHpMul')});
  }
  const used=new Set(), rows=[];
  for (const row of stages) {
    fields(row,['stageId','type','difficulty','storyGoal','variables','seed'],'stage');
    const {stageId,type,difficulty,storyGoal,variables={},seed}=row;
    const fail = reason=>{throw new RangeError('P01 L'+stageId+': '+reason);};
    if (!Number.isInteger(stageId)||stageId<1||stageId>15||used.has(stageId)) fail('use a unique level 1–15');
    used.add(stageId);
    if (!types.has(type)||!profiles.has(difficulty)) fail('unknown type or difficulty');
    if (typeof storyGoal!=='string'||!storyGoal.trim()||storyGoal.length>200) fail('storyGoal: 1–200 characters');
    if (!isRecord(variables)) fail('variables must be an object');
    const base=prepareLevel(stageId,1), locked=protectedStages.has(stageId);
    if (locked&&(type!=='T0'||difficulty!=='original'||Object.keys(variables).length||seed!==undefined))
      fail('story/tutorial anchor: only unchanged T0/original is accepted');
    const recipe=locked?{variant:'base'}:typeSpec(type,variables,base,fail);
    let level;
    try { level=makeCandidate(base,{...recipe,seed:seed??base.seed}); }
    catch (e) { fail(e.message); }
    const d=profiles.get(difficulty);
    if (d.enemyHpMul!==1) for (const f of level.foes) {
      f.hp*=d.enemyHpMul;
      if (Number.isFinite(f.max)) f.max*=d.enemyHpMul;
    }
    if (d.bossHpMul!==1) level.bossHp*=d.bossHpMul;
    rows.push({stageId, type, difficulty, storyGoal, locked, bossId:c1BossDef(stageId,1), input:{...recipe,seed:level.seed},
      baseline:stats(base), candidate:stats(level), level});
  }
  return {schemaVersion:1,scope:'P01-authoring-preview',rows:rows.sort((a,b)=>a.stageId-b.stageId)};
}
export async function checkStageRecipes(batch) {
  const content=await createProductBattleContent(), output=[];
  for (const row of batch.rows) {
    if (row.locked) {output.push({stageId:row.stageId,locked:true});continue;}
    const spec={stageId:row.stageId,seed:row.level.seed,traceFoes:false};
    const baseline=await runTrial(spec,content);
    const candidate=await runTrial({...spec,variant:row.input.variant},content,row.level);
    output.push({stageId:row.stageId,baseline,candidate,checks:compareTrial(baseline,candidate)});
  }
  return output;
}
if (process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [file,flag,...rest]=process.argv.slice(2);
  if (!file||rest.length||(flag!==undefined&&flag!=='--check')) throw new RangeError('usage: node squad/tools/combat-stage-recipes.mjs plan.json [--check]');
  const batch=buildStageRecipes(JSON.parse(await readFile(file,'utf8')));
  if (flag==='--check') batch.checks=await checkStageRecipes(batch);
  console.log(JSON.stringify(batch,null,2));
}
