/** Chapter 1 stage production flow (V3 campaign, L1..115): recipe -> deterministic candidate -> same-condition comparison -> approved export.
 *  Only an approved candidate is written, and only to the generated route table the product reads
 *  (assets/battle/stage-routes.js). The game and this tool read routes through the same mainStoryLevel(). */
import {readFile, writeFile} from 'node:fs/promises';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {START_N, expectAt, prepareLevel} from '../assets/core.js';
import {C1_LEVELS, P01_END, c1BossDef, isC1NamedEncounter, isWorldEnd} from '../assets/c1.js';
import {heroCap} from '../assets/roster.js';
import {chapterOneUpgradeCap} from '../assets/domain/roster.js';
import {c01Growth} from '../assets/mode/c01-campaign.js';
import {createProductBattleContent} from '../assets/battle/product.js';
import {STAGE_ROUTE_KEYS, STAGE_ROUTE_SCOPES, mainStoryLevel, stageRouteApprovalId, stageRouteFingerprint, stageRouteKey} from '../assets/battle/campaign-session.js';
import {STAGE_ROUTES} from '../assets/battle/stage-routes.js';
import {compareTrial, makeCandidate, runTrial} from './combat-growth-sim.mjs';

export const ROUTES_FILE = fileURLToPath(new URL('../assets/battle/stage-routes.js', import.meta.url));
const MAX_STAGE = C1_LEVELS;
// Story/tutorial anchors: the L1–3 tutorial, every named encounter and every region's king (P01: 1,2,3,5,10,15 · P02: 20,25,30,35).
const protectedStages = new Set(Array.from({length:MAX_STAGE},(_,i)=>i+1).filter(L=>L<=3||isC1NamedEncounter(L)||isWorldEnd(L)));
const types = new Set(['T0','T1','T2','T3','T4','T5']);
const trapKeys = ['saws','mines','rocks','fires'];
const isRecord = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const same = (a,b) => JSON.stringify(a)===JSON.stringify(b);
function fields(x, names, field) {
  if (!isRecord(x)) throw new TypeError(field+': object required');
  for (const k of Object.keys(x)) if (!names.includes(k)) throw new RangeError(field+': unknown field '+k);
}
function multiplier(x, field) {
  if (!Number.isFinite(x) || x < .25 || x > 2) throw new RangeError(field+': number 0.25–2 required');
  return x;
}
const num = (x, lo, hi, field) => {
  if (!Number.isFinite(x) || x < lo || x > hi) throw new RangeError(field+': number '+lo+'–'+hi+' required');
  return x;
};
/* ---------- Route levers: layout only, allowed on every V3 campaign stage (story anchors included) ----------
 * opening: the first wave (authored foes before `before` m) is respaced from `start` every `spacing` m.
 * firstSupply: the first positive add gate is raised to at least `value`.
 * moveSupply: the gate row authored at `from` m that holds a positive add gate is pulled forward to `z` m (values unchanged).
 * Enemy stats and behaviour stay on the shared enemy catalog; routes move and count existing foes only. */
const openingCount = (l, before) => { const i=l.foes.findIndex(f=>f.z>=before); return i<0?l.foes.length:i; };
const SUPPLY_GAP = 24; // m kept clear from the previous gate row and the boss arena
const supplyRow = r => r.cells.some(c=>c.op==='add'&&c.v>0);
function firstSupplyCell(l) {
  const row=l.rows.find(r=>r.cells.some(c=>c.op==='add'&&c.v>0));
  return row?.cells.find(c=>c.op==='add'&&c.v>0);
}
function stats(l) {
  return {distanceM:l.arenaZ,foeCount:l.foes.length,eliteCount:l.foes.filter(x=>x.elite).length,
    trapCount:trapKeys.reduce((n,key)=>n+(l[key]?.length??0),0),gateRows:l.rows.length,bossHp:l.bossHp,
    firstSupply:firstSupplyCell(l)?.v??null,supplyZ:l.rows.filter(supplyRow).map(r=>r.z),firstFoeZ:l.foes[0]?.z??null};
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
function applyRoute(l, route, fail) {
  fields(route,['opening','firstSupply','moveSupply'],'route');
  if (route.opening!==undefined) {
    fields(route.opening,['before','start','spacing'],'route.opening');
    const before=num(route.opening.before,10,l.arenaZ,'route.opening.before');
    const start=num(route.opening.start,8,l.arenaZ,'route.opening.start');
    const spacing=num(route.opening.spacing,0.5,40,'route.opening.spacing');
    if (l.foes.some((f,i)=>i&&f.z<l.foes[i-1].z)) fail('authored foes must be sorted by z');
    const count=openingCount(l,before);
    if (!count) fail('route.opening: no authored foe before '+before);
    const end=start+(count-1)*spacing, next=l.foes[count]?.z??Infinity;
    if (end>=Math.min(l.arenaZ,next)) fail('route.opening overlaps the next wave or the boss arena');
    l.foes=l.foes.map((f,i)=>i<count?{...f,z:start+i*spacing}:f);
  }
  if (route.firstSupply!==undefined) {
    fields(route.firstSupply,['value'],'route.firstSupply');
    const value=route.firstSupply.value;
    if (!Number.isSafeInteger(value)||value<1||value>500) fail('route.firstSupply.value: integer 1–500');
    const c=firstSupplyCell(l);
    if (!c) fail('route.firstSupply: the authored level has no positive add gate');
    if (value<=c.v) fail('route.firstSupply must raise the first positive add gate ('+c.v+')');
    c.v=value;
    if (Number.isFinite(c.v0)) c.v0=c.v;
    if (Number.isFinite(c.cap)) c.cap=Math.max(c.cap,c.v);
  }
  if (route.moveSupply!==undefined) {
    fields(route.moveSupply,['from','z'],'route.moveSupply');
    const {from,z}=route.moveSupply;
    if (!Number.isSafeInteger(from)||!Number.isSafeInteger(z)) fail('route.moveSupply.from/z: integer m required');
    if (l.rows.some((r,i)=>i&&r.z<l.rows[i-1].z)) fail('authored gate rows must be sorted by z');
    const i=l.rows.findIndex(r=>Math.round(r.z)===from);
    if (i<0||!supplyRow(l.rows[i])) fail('route.moveSupply: no authored positive add gate row at '+from+' m (rows with one: '+l.rows.filter(supplyRow).map(r=>Math.round(r.z)).join(', ')+')');
    const row=l.rows[i], prev=l.rows[i-1]?.z??0;
    if (z>=row.z) fail('route.moveSupply must pull the row ('+from+' m) forward');
    if (z<prev+SUPPLY_GAP) fail('route.moveSupply: keep '+SUPPLY_GAP+' m after the previous gate row ('+Math.round(prev)+' m)');
    if (z>l.arenaZ-SUPPLY_GAP) fail('route.moveSupply overlaps the boss arena');
    row.z=z;
  }
}

/* Patch = route keys that differ from the generated base. Export refuses anything but layout. */
function patchOf(base, level) {
  const patch={};
  for (const k of STAGE_ROUTE_KEYS) if (!same(base[k],level[k])) patch[k]=structuredClone(level[k]);
  return patch;
}
const foeStat = f => JSON.stringify([f.kind,f.elite??null,f.hp,f.r??null,f.spd]);
function exportProblem(row) {
  if (row.difficulty!=='original') return 'difficulty profiles change enemy/boss HP and are preview-only';
  if (!Object.keys(row.patch).length) return 'candidate equals the current base';
  for (const k of ['L','cycle','speed','par','bossHp','seed','tag','params']) if (!same(row.base[k],row.level[k])) return k+' is not a route field';
  if (row.patch.foes) {
    const allowed=new Set(row.base.foes.map(foeStat));
    if (row.patch.foes.some(f=>!allowed.has(foeStat(f)))) return 'foe stats must come from the shared enemy settings (only placement and count may change)';
  }
  return null;
}

export function buildStageRecipes(plan) {
  fields(plan,['difficultyProfiles','stages','growthV3'],'plan');
  const {difficultyProfiles={}, stages}=plan;
  if (!isRecord(difficultyProfiles) || !Array.isArray(stages) || stages.length<1 || stages.length>60)
    throw new RangeError('provide difficultyProfiles and 1–60 campaign candidate rows');
  if (plan.growthV3!==undefined&&typeof plan.growthV3!=='boolean') throw new RangeError('plan.growthV3: boolean');
  const profiles = new Map([['original',{enemyHpMul:1,bossHpMul:1}]]);
  for (const [id,p] of Object.entries(difficultyProfiles)) {
    if (id==='original' || !/^[a-z][a-z0-9-]{0,39}$/.test(id)) throw new RangeError('invalid or reserved difficulty id '+id);
    fields(p,['enemyHpMul','bossHpMul'],'difficulty profile '+id);
    profiles.set(id,{enemyHpMul:multiplier(p.enemyHpMul,id+'.enemyHpMul'),bossHpMul:multiplier(p.bossHpMul,id+'.bossHpMul')});
  }
  const used=new Set(), rows=[], retired=[];
  for (const row of stages) {
    if (row?.retire===true) {
      fields(row,['id','stageId','retire'],'retire row');
      if (!Number.isInteger(row.stageId)||row.stageId<1||row.stageId>MAX_STAGE) throw new RangeError('retire: stageId 1–'+MAX_STAGE);
      retired.push(row.stageId); continue;
    }
    fields(row,['id','stageId','type','difficulty','storyGoal','variables','route','seed','scope','approved','replace'],'stage');
    const {stageId,type='T0',difficulty='original',storyGoal,variables={},route,seed,scope='growthV3',approved,replace=false}=row;
    const id=row.id??'L'+stageId;
    const fail = reason=>{throw new RangeError('L'+stageId+' '+id+': '+reason);};
    if (!Number.isInteger(stageId)||stageId<1||stageId>MAX_STAGE) fail('stageId 1–'+MAX_STAGE);
    if (typeof id!=='string'||!/^[A-Za-z0-9][A-Za-z0-9_-]{0,47}$/.test(id)||used.has(id)) fail('use a unique candidate id');
    used.add(id);
    if (!types.has(type)||!profiles.has(difficulty)) fail('unknown type or difficulty');
    if (typeof storyGoal!=='string'||!storyGoal.trim()||storyGoal.length>200) fail('storyGoal: 1–200 characters');
    if (!isRecord(variables)) fail('variables must be an object');
    if (!STAGE_ROUTE_SCOPES.includes(scope)) fail('scope: '+STAGE_ROUTE_SCOPES.join(' | '));
    if (approved!==undefined&&(typeof approved!=='string'||!/^[0-9a-f]{8}$/.test(approved))) fail('approved: the 8-character candidateId from the check output (it covers the road and its scope)');
    if (typeof replace!=='boolean') fail('replace: boolean');
    const base=prepareLevel(stageId,1), locked=protectedStages.has(stageId);
    if (locked&&(type!=='T0'||difficulty!=='original'||Object.keys(variables).length||seed!==undefined))
      fail('story/tutorial anchor: type stays T0/original; only route levers (opening, firstSupply, moveSupply) may change the road');
    const recipe=locked?{variant:'base'}:typeSpec(type,variables,base,fail);
    let level;
    try { level=makeCandidate(base,{...recipe,seed:seed??base.seed}); }
    catch (e) { fail(e.message); }
    const generationSeed=level.seed;
    level.seed=base.seed; // the battle seed stays the product stage seed; `seed` only drives generation
    const d=profiles.get(difficulty);
    if (d.enemyHpMul!==1) for (const f of level.foes) {
      f.hp*=d.enemyHpMul;
      if (Number.isFinite(f.max)) f.max*=d.enemyHpMul;
    }
    if (d.bossHpMul!==1) level.bossHp*=d.bossHpMul;
    if (route!==undefined) applyRoute(level,route,fail);
    const patch=patchOf(base,level);
    const out={id, stageId, type, difficulty, storyGoal, locked, scope, bossId:c1BossDef(stageId,1),
      input:{...recipe,seed:generationSeed,...(route?{route}:{})}, routed:stageRouteFingerprint(level), candidateId:stageRouteApprovalId(stageRouteFingerprint(level),scope),
      baseline:stats(base), candidate:stats(level), changed:Object.keys(patch), level, base, patch,
      ...(approved?{approved}:{}), ...(replace?{replace}:{})};
    out.exportProblem=exportProblem(out);
    rows.push(out);
  }
  rows.sort((a,b)=>a.stageId-b.stageId||(a.id<b.id?-1:a.id>b.id?1:0));
  return {schemaVersion:2,scope:'campaign-authoring-preview',growthV3:plan.growthV3??true,rows,retired};
}

/* ---------- Standard formations (no per-hero matrix; detailed compositions are a follow-up) ----------
 * Defined from existing progression data so any later stage reuses them unchanged:
 *   unfavorable: no upgrades (start 12, fire 0), first captain 뭉치 Lv1
 *   average:     EXPECT(L), the upgrades expected at that stage (core.expectAt); 뭉치 at its expected level (min Lv1)
 *   favorable:   the shop's limit (domain/roster.chapterOneUpgradeCap), the most a player can have bought by that stage; 뭉치 at the region hero cap (roster.heroCap)
 * All use the greedy gate bot. L1 has no captain (unlocked from L2). */
/* `locked` = what a player can really own: before the first settlement upgrades and captain levels are closed, so all three are the
 * same. The committed §3.7 evidence of the older roads was measured without it; the chapter one roads (§3.14) are fitted with it. */
export function standardFormations(L,{locked=false}={}) {
  const camp=locked&&L<=P01_END, e=camp?c01Growth(L):expectAt(L), cap=camp?0:chapterOneUpgradeCap(L), captain=lv=>L>=2?{id:'mungchi',lv:Math.max(1,lv)}:null;
  return [
    {profile:'favorable',label:'유리',loadout:{start:START_N+2*cap,fire:cap,hero:captain(camp?1:heroCap(L)),experimental:true}},
    {profile:'average',label:'평범',loadout:{start:START_N+2*e.start,fire:e.fire,hero:captain(e.heroLv),experimental:true}},
    {profile:'unfavorable',label:'불리',loadout:{start:START_N,fire:0,hero:captain(1)}},
  ];
}
const brief = t => ({outcome:t.outcome,stars:t.stars,troops:t.current,lowest:t.lowestTroops,bossS:t.bossS,durationS:t.durationS,
  failure:t.failure,eligibleKills:t.eligibleKills,growthStep:t.heroGrowth.step});
export const routeOf = row => ({scope:row.scope,base:stageRouteFingerprint(row.base),routed:row.routed,candidate:row.candidateId,patch:row.patch,
  recipe:{id:row.id,type:row.type,difficulty:row.difficulty,storyGoal:row.storyGoal,input:row.input}});

export async function checkStageRecipes(batch, content=undefined, current=STAGE_ROUTES) {
  content??=await createProductBattleContent();
  const output=[];
  for (const row of batch.rows) {
    const key=stageRouteKey(row.stageId), trial={growthV3:batch.growthV3,traceFoes:false,policy:'greedy'};
    const cells=[];
    for (const f of standardFormations(row.stageId)) {
      const spec={stageId:row.stageId,...trial,loadout:f.loadout};
      // Original = the current main story (generated base + already-approved routes), read exactly as a sortie reads it.
      const original=await runTrial(spec,content,undefined,{stageRoutes:current});
      // Candidate = the same base through a route table holding this candidate (the product read path);
      // preview-only candidates (difficulty profiles) run as a prepared level.
      const candidate=row.exportProblem===null?await runTrial(spec,content,undefined,{stageRoutes:{...current,[key]:routeOf(row)}}):
        await runTrial({...spec,variant:row.input.variant},content,row.level,{stageRoutes:{}});
      // Applied = the run actually read this candidate's road (a growthV3-scoped route is not read with V3 off).
      const applied=candidate.levelFingerprint===row.routed;
      cells.push({profile:f.profile,label:f.label,loadout:f.loadout,applied,original:brief(original),candidate:brief(candidate),
        checks:applied?compareTrial(original,candidate):null});
    }
    output.push({id:row.id,stageId:row.stageId,type:row.type,scope:row.scope,growthV3:batch.growthV3,candidateId:row.candidateId,changed:row.changed,exportProblem:row.exportProblem,cells});
  }
  return output;
}

const starText = c => c.outcome==='won'?'★'+c.stars:'패';
/** Map type × standard formation star matrix (Markdown), plus per-candidate original→candidate cells. */
export function matrixMarkdown(checks) {
  const profiles=['favorable','average','unfavorable'], label={favorable:'유리',average:'평범',unfavorable:'불리'};
  const lines=['| 후보 | 판 | 유형 | '+profiles.map(p=>label[p]+' 원본→후보 (남은·최저 병력)').join(' | ')+' | 내보내기 |','| --- | --- | --- | '+profiles.map(()=>'---').join(' | ')+' | --- |'];
  for (const c of checks) {
    const cell=p=>{const x=c.cells.find(y=>y.profile===p);const o=`${starText(x.original)} ${x.original.troops}(최저 ${x.original.lowest})`;
      return x.applied?`${o} → ${starText(x.candidate)} ${x.candidate.troops}(최저 ${x.candidate.lowest})`:`${o} → 후보 미적용(${c.scope} 길, V3 ${c.growthV3?'켬':'끔'})`;};
    lines.push(`| ${c.id} \`${c.candidateId}\` | L${c.stageId} | ${c.type} | ${profiles.map(cell).join(' | ')} | ${c.exportProblem?'불가: '+c.exportProblem:'가능'} |`);
  }
  const byType=new Map();
  for (const c of checks) for (const x of c.cells) {
    const k=c.type+'|'+x.profile, s=byType.get(k)??{'★3':0,'★2':0,'★1':0,'패':0,'미적용':0};
    s[x.applied?starText(x.candidate):'미적용']++; byType.set(k,s);
  }
  const typeList=[...new Set(checks.map(c=>c.type))].sort();
  lines.push('','| 맵 유형 | '+profiles.map(p=>label[p]+' 후보 ★3/★2/★1/패/미적용').join(' | ')+' |','| --- | '+profiles.map(()=>'---').join(' | ')+' |');
  for (const t of typeList) lines.push(`| ${t} | ${profiles.map(p=>{const s=byType.get(t+'|'+p);return `${s['★3']}/${s['★2']}/${s['★1']}/${s['패']}/${s['미적용']}`;}).join(' | ')} |`);
  return lines.join('\n');
}

/* ---------- Export: approved candidates only, never a silent overwrite ---------- */
const byStageKey = ([a],[b]) => { const [ca,la]=a.split(':').map(Number), [cb,lb]=b.split(':').map(Number); return ca-cb||la-lb; };
/** Every route in a table must apply to the current base as exactly the approved road, with shared enemy stats. */
export function routeTableProblems(routes) {
  const out=[];
  for (const [key,route] of Object.entries(routes)) {
    const [cycle,L]=key.split(':').map(Number), base=prepareLevel(L,cycle), bad=m=>out.push(key+': '+m);
    if (!route||typeof route!=='object'||!route.patch||typeof route.patch!=='object'||Array.isArray(route.patch)) { bad('damaged route record'); continue; }
    if (!STAGE_ROUTE_SCOPES.includes(route.scope)) { bad('unknown scope'); continue; }
    if (stageRouteApprovalId(route.routed,route.scope)!==route.candidate) { bad('approval does not cover this road and scope'); continue; }
    if (stageRouteFingerprint(base)!==route.base) { bad('generated base changed; regenerate and re-approve'); continue; }
    if (Object.keys(route.patch).some(k=>!STAGE_ROUTE_KEYS.includes(k))) { bad('patch has a non-road field'); continue; }
    const applied=mainStoryLevel(base,{growthV3:true,routes:{[key]:route}});
    if (applied===base||stageRouteFingerprint(applied)!==route.routed) { bad('applied road differs from the approved road'); continue; }
    if (route.patch.foes) {
      const allowed=new Set(base.foes.map(foeStat));
      if (route.patch.foes.some(f=>!allowed.has(foeStat(f)))) bad('foe stats differ from the shared enemy settings');
    }
  }
  return out;
}
export function exportRoutes(batch, current=STAGE_ROUTES) {
  const next=structuredClone(current), written=[], seen=new Set();
  const both=batch.rows.filter(r=>r.approved&&batch.retired.includes(r.stageId)).map(r=>r.stageId);
  if (both.length) throw new RangeError('export: L'+[...new Set(both)].join(', L')+' is both retired and approved in one plan; retire and approve in separate exports, or use replace:true');
  for (const L of batch.retired) { const k=stageRouteKey(L); if (next[k]) { delete next[k]; written.push({stageId:L,retired:true}); } }
  for (const row of batch.rows) {
    if (!row.approved) continue;
    const fail = reason=>{throw new RangeError('export '+row.id+': '+reason);};
    if (row.approved!==row.candidateId) fail('approved '+row.approved+' does not match the regenerated candidate '+row.candidateId+' (road or scope changed: re-approve)');
    if (row.exportProblem) fail(row.exportProblem);
    const k=stageRouteKey(row.stageId);
    if (seen.has(k)) fail('only one approved candidate per stage');
    seen.add(k);
    const old=next[k];
    if (old&&old.candidate!==row.candidateId&&!row.replace) fail('L'+row.stageId+' already has an approved route '+old.candidate+'; set replace:true to change it');
    next[k]=routeOf(row);
    written.push({stageId:row.stageId,id:row.id,candidate:row.candidateId});
  }
  const problems=routeTableProblems(next);
  if (problems.length) throw new RangeError('export refused, final check failed: '+problems.join('; '));
  return {routes:Object.fromEntries(Object.entries(next).sort(byStageKey)),written};
}
export function routesModule(routes) {
  return `// GENERATED by \`node squad/tools/combat-stage-recipes.mjs <plan.json> --export\`. Edit the plan file, not this file.
// Approved main-story routes: only the road to the existing boss (geometry, foe placement, traps, gates).
export const STAGE_ROUTES_VERSION = 1;
const freeze = x => { if (x && typeof x === 'object') { Object.values(x).forEach(freeze); Object.freeze(x); } return x; };
export const STAGE_ROUTES = freeze(${JSON.stringify(routes)});
`;
}

if (process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  const args=process.argv.slice(2), files=args.filter(x=>!x.startsWith('--')), flags=new Set(args.filter(x=>x.startsWith('--')));
  const known=['--check','--matrix','--export','--export-dry'];
  if (files.length!==1||[...flags].some(f=>!known.includes(f))||(flags.has('--export')&&flags.has('--export-dry')))
    throw new RangeError('usage: node squad/tools/combat-stage-recipes.mjs plan.json [--check | --matrix | --export | --export-dry]');
  const batch=buildStageRecipes(JSON.parse(await readFile(files[0],'utf8')));
  if (flags.has('--export')||flags.has('--export-dry')) {
    const {routes,written}=exportRoutes(batch);
    if (flags.has('--export')) await writeFile(ROUTES_FILE,routesModule(routes));
    else console.log(routesModule(routes));
    console.error(JSON.stringify({written,file:flags.has('--export')?'squad/assets/battle/stage-routes.js':'(dry run)'}));
  } else if (flags.has('--check')||flags.has('--matrix')) {
    const checks=await checkStageRecipes(batch);
    if (flags.has('--matrix')) console.log(matrixMarkdown(checks));
    else console.log(JSON.stringify({schemaVersion:batch.schemaVersion,growthV3:batch.growthV3,checks},null,2));
  } else {
    console.log(JSON.stringify({...batch,rows:batch.rows.map(({base,level,patch,...r})=>r)},null,2));
  }
}
