// CG-07: offline candidates only. The shipped stage cache, main, save and progression stay untouched.
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
import {BOSS_GAP, parFor, prepareLevel, starGoals, starsFor} from '../assets/core.js';
import {biomeOf} from '../assets/roster.js';
import {createProductBattleContent} from '../assets/battle/product.js';
import {createCampaignSession, restoreCampaignSession, mainStoryLevel, stageRouteFingerprint} from '../assets/battle/campaign-session.js';
import {WORLD_UNIT_MM} from '../assets/battle/growth.js';
import {C02_LEVELS} from '../assets/c02.js';
import {C1_LEVELS, P01_END, isC1NamedEncounter, isWorldEnd} from '../assets/c1.js';

// Named encounters and region kings of chapter 1 are story anchors, never recipe variants.
const bossAnchors = new Set(Array.from({length:C1_LEVELS},(_,i)=>i+1).filter(L=>isC1NamedEncounter(L)||isWorldEnd(L)));
const placeKeys = ['rows','foes','props','saws','rocks','mines','fires','flames','pads','winds','divs','lanes','marks'];
const trapKeys = ['saws','rocks','mines','fires'];
export const p01Samples = Object.freeze([
  Object.freeze({stageId:4,variant:'T4',distanceM:155,gateProfile:'reinforcement'}),
  Object.freeze({stageId:12,variant:'T1',distanceM:170,foeCount:120,density:.55,eliteShare:0,foeHpScale:.24,gateProfile:'reinforcement'}),
  Object.freeze({stageId:14,variant:'custom',distanceM:195,foeCount:27,density:.18,trapCount:0}),
]);

const integer = (v,min,max,key)=>{
  if(!Number.isSafeInteger(v)||v<min||v>max)throw new RangeError(`${key}: integer ${min}–${max} required`);
  return v;
};
const number = (v,min,max,key)=>{
  if(!Number.isFinite(v)||v<min||v>max)throw new RangeError(`${key}: number ${min}–${max} required`);
  return v;
};
const q=v=>Math.round(v*1000)/1000;
const sortZ=(a,b)=>(a.z??a.z0)-(b.z??b.z0);
const sum = iter=>iter.reduce((a,b)=>a+b,0);
const plainClone = x=>structuredClone(x);
const phaseRef = x=>x.z??x.z0;
const trapCountOf = stage=>sum(trapKeys.map(k=>stage[k]?.length??0));
function random(seed, layer) {
  let x=(seed+layer*0x9e3779b9)>>>0;
  return ()=>{ x=(Math.imul(x,1664525)+1013904223)>>>0; return x/4294967296; };
}
const far = (list,z,gap)=>list.every(x=>Math.abs(x-z)>=gap);

function scaleGeometry(level, distanceM){
  const ratio=distanceM/level.arenaZ;
  const z=v=>q(v*ratio);
  for(const key of placeKeys) for(const item of level[key]??[]){
    for(const k of ['z','z0','z1','za','zb'])if(Number.isFinite(item[k]))item[k]=z(item[k]);
    if(['fires','flames','pads'].includes(key)&&Number.isFinite(item.len))item.len=z(item.len);
    if(key==='foes'&&Number.isFinite(item.at))item.at=z(item.at);
  }
  if(Number.isFinite(level.stopZ)) level.stopZ=z(level.stopZ);
  level.arenaZ=distanceM;
}

// Prefer small, deterministically spaced waves. Never add new species or change per-enemy stats.
function replaceFoes(level, count, density, eliteShare, seed, hpScale, timedWaves){
  if(!count){level.foes=[];return;}
  const types=level.foes.filter(x=>!x.elite), elites=level.foes.filter(x=>x.elite);
  const eliteN=eliteShare===undefined?Math.round(count*elites.length/Math.max(1,level.foes.length)):Math.round(count*eliteShare);
  if((eliteN&&!elites.length)||(eliteN<count&&!types.length))throw new RangeError('requested foe class is missing from this authored recipe');
  const rng=random(seed,11);
  const open=level.rows.filter(row=>row.cells.some(c=>c.op==='add'&&c.v>0||c.op==='mul'&&c.v>1));
  const firstOpen=(count>=100?open[1]?.z:undefined)??open[0]?.z??0;
  const first=Math.max(12,firstOpen+12), end=level.arenaZ-8;
  if(end-first<10)throw new RangeError('not enough road after first supply');
  const chunks=Math.max(2,Math.ceil(count/(1+Math.round(density*4))));
  const gates=level.rows.map(x=>x.z);
  let id=Math.max(level.nextId??1, ...[...level.foes,...level.props,...level.rows].map(x=>(x.id??0)+1));
  const output=[];
  const recipe=units=>units[Math.floor(rng()*units.length)];
  for(let i=0;i<count;i++){
    const wave=Math.floor(i*chunks/count), previous=Math.ceil(wave*count/chunks);
    const elite=Math.floor((i+1)*eliteN/count)>Math.floor(i*eliteN/count);
    const f=recipe(elite?elites:types);
    let z=first+(end-first)*wave/Math.max(1,chunks-1);
    const spread=(i-previous)*(1-density)*1.1;
    z=Math.min(end,z+spread);
    if(!far(gates,z,2.5)){
      z=gates.flatMap(g=>[g-2.501,g+2.501])
        .filter(y=>y>=first&&y<=end&&far(gates,y,2.5)).sort((a,b)=>Math.abs(a-z)-Math.abs(b-z))[0];
      if(z===undefined)throw new RangeError('no safe gate clearance for a generated wave');
    }
    // Preserve the original lateral lane or use a small deterministic offset inside the authored envelope.
    const x=q(Math.max(-4,Math.min(4,f.x+(rng()-.5)*.3)));
    const {at,...rest}=f;
    const hp=q(f.hp*hpScale);
    output.push({...rest,id:id++,hp,max:hp,x,z:q(z),...(timedWaves?{at:q(Math.max(0,(z-14)/level.speed))}:{})});
  }
  level.nextId=id;
  level.foes=output.sort(sortZ);
}

function tuneTraps(level, target){
  const original=trapKeys.flatMap(key=>(level[key]??[]).map(thing=>({key,thing}))).sort((a,b)=>sortZ(a.thing,b.thing));
  if(!original.length&&target>0)throw new RangeError('cannot add a trap type missing from the authored level');
  const chosen=target<original.length
    ? Array.from({length:target},(_,i)=>original[Math.floor((i+.5)*original.length/target)]) : [...original];
  if(target>original.length){
    const templates=original.filter(o=>o.key!=='fires');
    if(!templates.length)throw new RangeError('new traps require a point-hazard template');
    const avoid=[...level.rows,...level.props,...original.map(o=>o.thing)].map(phaseRef).filter(Number.isFinite);
    let id=Math.max(level.nextId??1,...original.map(o=>(o.thing.id??0)+1));
    for(let j=0;j<target-original.length;j++){
      const src=templates[j%templates.length], wanted=(j+1)*level.arenaZ/(target-original.length+1);
      const z=Array.from({length:Math.floor(level.arenaZ)-20},(_,i)=>10+i)
        .filter(a=>far(avoid,a,9)).sort((a,b)=>Math.abs(a-wanted)-Math.abs(b-wanted))[0];
      if(z===undefined) throw new RangeError('no safe trap space');
      chosen.push({key:src.key,thing:{...src.thing,id:id++,z}});avoid.push(z);
    }
    level.nextId=id;
  }
  for(const k of trapKeys) level[k]=chosen.filter(o=>o.key===k).map(o=>o.thing).sort(sortZ);
}

export function makeCandidate(source, spec={}){
  const {variant='base',seed=source.seed,distanceM,foeCount,density,eliteShare,trapCount,gateProfile,specialRows,bossProfile,foeHpScale}=spec;
  integer(source.L,1,C1_LEVELS,'stageId');integer(seed,0,0xffffffff,'seed');
  const l=plainClone(source);l.seed=seed;
  if(variant==='base'){
    if([distanceM,foeCount,density,eliteShare,trapCount,gateProfile,specialRows,bossProfile,foeHpScale].some(v=>v!==undefined))
      throw new RangeError('base does not accept recipe overrides');
    return l;
  }
  if(!['T1','T2','T4','custom'].includes(variant)||(l.cycle??1)!==1||l.L<4||bossAnchors.has(l.L))throw new RangeError('use a non-story-anchor chapter 1 stage starting at L4');
  if(variant==='T2' && (distanceM===undefined || distanceM*1000/WORLD_UNIT_MM<=source.arenaZ ||
    [foeCount,density,eliteShare,trapCount,gateProfile,specialRows,bossProfile,foeHpScale].some(v=>v!==undefined)))
    throw new RangeError('T2 must extend the original distance without non-distance overrides');
  if(distanceM!==undefined)scaleGeometry(l,number(distanceM,80,900,'distanceM')*1000/WORLD_UNIT_MM);
  if(foeCount!==undefined||density!==undefined||eliteShare!==undefined||foeHpScale!==undefined)
    replaceFoes(l,integer(foeCount??l.foes.length,0,220,'foeCount'),number(density??.3,0,.9,'density'),eliteShare===undefined?undefined:number(eliteShare,0,1,'eliteShare'),seed,number(foeHpScale??1,.15,2,'foeHpScale'),variant==='T1');
  if(trapCount!==undefined)tuneTraps(l,integer(trapCount,0,24,'trapCount'));
  if(gateProfile!==undefined){
    if(!['reinforcement','existing'].includes(gateProfile))throw new RangeError('unknown gateProfile');
    if(gateProfile==='reinforcement')for(const row of l.rows.slice(0,2)) for(const cell of row.cells) if(cell.op==='add'&&cell.v>0){
      cell.v=Math.round(cell.v*1.4);
      if(Number.isFinite(cell.v0))cell.v0=cell.v;
      if(Number.isFinite(cell.cap))cell.cap=Math.max(cell.cap,cell.v);
    }
  }
  if(specialRows!==undefined){
    if(!Array.isArray(specialRows)||specialRows.length>4)throw new RangeError('at most four specialRows');
    // Only replace an existing special choice with the same authored kind. No new unlocks.
    const moved=new Set();
    for(const {row,cell,id,z} of specialRows){
      integer(row,0,l.rows.length-1,'specialRows.row');
      const c=l.rows[row]?.cells[cell];
      if(c?.op!=='unit'||c.k!==id||moved.has(row))throw new RangeError('specialRows references must identify distinct authored special rows');
      moved.add(row);
      if(z!==undefined){
        const zAt=number(z,8,l.arenaZ-8,'specialRows.z');
        const before=l.rows[row-1]?.z??0,after=l.rows[row+1]?.z??l.arenaZ;
        if(zAt-before<6||after-zAt<6||!far(l.props.map(phaseRef),zAt,3))
          throw new RangeError('specialRows relocation overlaps or reorders encounters');
        l.rows[row].z=q(zAt);
      }
    }
  }
  if(bossProfile!==undefined){
    if(!bossProfile||Object.keys(bossProfile).some(k=>k!=='hpScale'))throw new RangeError('bossProfile accepts hpScale only');
    l.bossHp=q(l.bossHp*number(bossProfile.hpScale,.25,2,'bossProfile.hpScale'));
  }
  return l;
}

const planInput=(level,session,policy)=>{
  const v=session.view(),q=v.squad,n=v.n;
  const row=level.rows.find(r=>r.z>=q.z && r.z-q.z<14);
  if(policy==='center')return {tx:0,skill:true};
  if(!row){
    if(policy!=='engage')return {tx:0,skill:true};
    const targets=v.foes.filter(f=>f.z>=q.z+7 && f.z<=q.z+28);
    const best=targets.sort((a,b)=>a.z-b.z || a.id-b.id)[0];
    return {tx:best?.x??0,skill:true};
  }
  // sloppy: a careless player — greedy on two gate rows out of three, nearest cell on every third row (deterministic by row index).
  if(policy==='nearest'||policy==='sloppy'&&level.rows.indexOf(row)%3===2){
    const sorted=[...row.cells].sort((a,b)=>Math.abs((a.x0+a.x1)/2-q.x)-Math.abs((b.x0+b.x1)/2-q.x));
    return {tx:(sorted[0].x0+sorted[0].x1)/2,skill:true};
  }
  const score=c=>c.op==='mul'?n*c.v:c.op==='add'?n+c.v:n+1;
  const pick=row.cells.filter(c=>['add','mul','unit'].includes(c.op))
    .reduce((a,b)=>!a||score(b)>score(a)?b:a,null);
  return {tx:pick?(pick.x0+pick.x1)/2:0,skill:true};
};

function foeDamage(byRole={}){
  const totals={body:0,special:0,hero:0,other:0};
  for(const [role,defs] of Object.entries(byRole)) {
    const family=role==='squad'?'body':role.startsWith('special:')?'special':role.startsWith('hero:')?'hero':'other';
    for(const [id,n] of Object.entries(defs))if(id.startsWith('bfoe:')||id.startsWith('bboss:'))totals[family]+=n;
  }
  return totals;
}
function foeTraceSummary(authored, rows){
  const empty=()=>({kill:0,contactConsumed:0,passed:0,passedBeforeSpawn:0,arenaClear:0,segmentClear:0});
  const byOrigin={stage:empty(),boss:empty(),summon:empty(),split:empty()};
  const creditedKillsByRole={}, actualKillsByRole={}, heroDistances=[];
  for(const {origin,reason,role,growthCredit,heroKillDistance} of rows){
    const end=byOrigin[origin]??=empty();
    end[reason]++;
    if(reason!=='kill')continue;
    actualKillsByRole[role]=(actualKillsByRole[role]??0)+1;
    if(growthCredit)creditedKillsByRole[role]=(creditedKillsByRole[role]??0)+1;
    if(heroKillDistance!==null)heroDistances.push(heroKillDistance*WORLD_UNIT_MM/1000);
  }
  return {authoredStageFoes:authored,authoredNotResolved:authored-sum(Object.values(byOrigin.stage)),byOrigin,
    actualKillsByRole,creditedKillsByRole,heroKillDistanceM:{measurements:heroDistances.length,
      min:heroDistances.length?q(Math.min(...heroDistances)):null,max:heroDistances.length?q(Math.max(...heroDistances)):null}};
}

// options.stageRoutes: a route table read through the product's mainStoryLevel (the same path a sortie uses).
// options.skillTiming: compare the old fire-on-ready bot with the product contextual option or no press.
// options.arenaSteer: optionally steer only in the arena using the visible player projection; preserve the road policy.
export async function runTrial(spec, content=undefined, preparedLevel=undefined, options={}){
  const chapter=options.campaignChapter??1;
  if(chapter!==1&&chapter!==2)throw new RangeError('unknown simulation chapter');
  const stageId=integer(spec.stageId,1,chapter===2?C02_LEVELS:C1_LEVELS,'stageId');
  const {policy='greedy',maxTicks=9500,growthV3=true,loadout={},restoreTick=170,traceFoes=true}=spec;
  if(typeof traceFoes!=='boolean')throw new RangeError('traceFoes must be boolean');
  const traces=[];
  const skillTiming=options.skillTiming??'immediate';
  if(!['immediate','contextual','off'].includes(skillTiming))throw new RangeError('unknown skill timing');
  if(!['greedy','nearest','center','engage','sloppy'].includes(policy))throw new RangeError('unknown policy');
  integer(maxTicks,1,20000,'maxTicks');integer(restoreTick,0,maxTicks,'restoreTick');
  const {start=12,fire=0,weapon='rifle',ammo=null,hero=stageId>=2?{id:'mungchi',lv:1}:null,supports=[],specials=[],experimental=false}=loadout;
  const standardHero=hero===null || (hero.lv===1 && (hero.id==='mungchi' && stageId>=2 || hero.id==='fox' && stageId>=6));
  if(!experimental&&(start!==12||fire!==0||!standardHero||supports.length||specials.length||weapon!=='rifle'||ammo))
    throw new RangeError('outside conservative P01 loadout: explicitly set loadout.experimental');
  if((chapter===2&&!preparedLevel?.battleProfile)||preparedLevel!==undefined&&(preparedLevel.L!==stageId||(preparedLevel.cycle??1)!==chapter))
    throw new RangeError('prepared candidate must match the stage and chapter');
  const authored=preparedLevel===undefined?makeCandidate(prepareLevel(stageId),spec):plainClone(preparedLevel);
  // The bot, the report and the battle all read the routed level when an approved/simulated route applies.
  const level=mainStoryLevel(authored,{growthV3,...(options.stageRoutes?{routes:options.stageRoutes}:{})});
  content??=await createProductBattleContent();
  let s=createCampaignSession({content,level,runId:`cg07:${stageId}:${level.seed}:${spec.variant??'base'}`,biome:level.mapId??biomeOf(stageId).id,
    bossGap:BOSS_GAP,star3Troops:starGoals(parFor(level),level).three,start,fire,weapon,growthV3,traceFoes,spitLead:options.spitLead,...(ammo?{ammo:[{id:ammo}]}:{}),...(hero?{hero}:{}),supports,specials,
    ...(options.stageRoutes?{stageRoutes:options.stageRoutes}:{})});
  let arenaAt=null,stagger=0,peakActive=0,restored=false,lastLoss=null,lowest=Infinity,heroActivations=0,heroWasted=0,heroIdleTicks=0;
  for(let t=0;t<maxTicks&&!s.result();t++){
    const input=planInput(level,s,policy);
    if(options.arenaSteer) {const v=s.view();if(v.phase==='arena')input.tx=options.arenaSteer(v);}
    if(skillTiming==='contextual'){input.skill=false;input.autoSkill=true;}
    if(skillTiming==='off')input.skill=false;
    s.step(input);
    const v=s.view();options.onTick?.(v,s);peakActive=Math.max(peakActive,v.foes.length);if(t>=30)lowest=Math.min(lowest,v.n);
    if(v.phase==='arena'&&arenaAt===null)arenaAt=v.tick;
    let castNow=false;
    for(const c of s.cues()){options.onCue?.(c);
      if(c.kind==='foeTrace')traces.push(c);
      if(c.kind==='allied'&&c.source==='hero'&&c.what==='skill'&&c.ok){heroActivations++;castNow=true;}
      if(c.kind==='skillSkipped'&&c.action==='l2Activate')heroWasted++;
      if(c.kind==='bossStagger'&&c.charge)stagger++;
      if(c.kind==='loss'||c.kind==='gate'&&c.n<c.before)lastLoss=c.kind==='gate'?'gate':c.cause;
    }
    if(!castNow&&s.facts().hero?.ready)heroIdleTicks++;
    if(t+1===restoreTick&&!s.result()){
      s=restoreCampaignSession({content,traceFoes,checkpoint:JSON.parse(JSON.stringify(s.checkpoint()))});
      restored=true;
    }
  }
  const v=s.view(), result=s.result(), g=s.growth(), won=result?.outcome==='won';
  const grow={role:g.role,step:g.step,bonusPct:g.bonusPct};
  const byRole=result?.stats?.damage??s.checkpoint().battle.stats.damage;
  const healing=result?.stats?.healing??s.checkpoint().battle.stats.healing;
  const foeTrace=traceFoes?foeTraceSummary(level.foes.length,traces):null;
  if(foeTrace && (foeTrace.authoredNotResolved<0 || sum(Object.values(foeTrace.creditedKillsByRole))!==g.eligibleKills))
    throw new Error('inconsistent foe trace accounting');
  return {stageId,seed:level.seed,variant:spec.variant??'base',policy,growthV3,levelFingerprint:stageRouteFingerprint(level),foeTrace,
    loadout:{start,fire,weapon,...(ammo?{ammo}:{}),hero,supports,specials,experimental},distanceM:q(level.arenaZ*WORLD_UNIT_MM/1000),foeCount:level.foes.length,
    trapCount:trapCountOf(level),peakActive,outcome:result?.outcome??'timeout',
    stars:starsFor(parFor(level),v.n,won,level),
    failure:won?null:{cause:result?.cause==='wipe'?(lastLoss??'wipe'):(result?.cause??'timeout'),positionM:q(v.squad.z*WORLD_UNIT_MM/1000),boss:Boolean(v.boss?.hp>0)},
    current:v.n,lowestTroops:Number.isFinite(lowest)?lowest:v.n,segmentPeak:g.segmentPeak,eligibleKills:g.eligibleKills,distanceMm:g.distanceMm,heroGrowth:grow,
    enemyDamage:foeDamage(byRole),healedTroops:v.ledger.healed,healingByRole:healing,chargeInterrupts:stagger,
    // A combat projection, not an application save write or a town/story-flow proof.
    nextStageEligible:won&&stageId<C1_LEVELS,settlementCandidate:won&&stageId===P01_END,
    durationS:q(v.tick/60),bossS:arenaAt===null?null:q((v.tick-arenaAt)/60),restored,
    ...(options.skillTiming===undefined?{}:{skillTiming,heroActivations,heroWasted,heroIdleS:q(heroIdleTicks/60)})};
}

export function compareTrial(base,candidate){
  return {progressionRegression:base.outcome==='won'&&candidate.outcome!=='won',
    bossTimeDeltaS:base.bossS===null||candidate.bossS===null?null:q(candidate.bossS-base.bossS),
    durationDeltaS:q(candidate.durationS-base.durationS),minimumClear: candidate.outcome==='won',
    growthMismatch:{distanceCap:candidate.heroGrowth.role==='defense'&&candidate.heroGrowth.step===20,
      belowFirstAttackStep:candidate.heroGrowth.role==='attack'&&candidate.heroGrowth.step===0}};
}

async function main(args){
  const flags=new Set(args.filter(x=>x.startsWith('--')));
  const file=args.filter(x=>!x.startsWith('--'));
  const requireClear=flags.has('--require-clear')||flags.has('--strict');
  if(file.length>1||[...flags].some(x=>!['--recipes','--require-clear','--strict'].includes(x))||
      (flags.has('--recipes')&&requireClear))
    throw new RangeError('usage: node squad/tools/combat-growth-sim.mjs [trials.json] [--recipes | --require-clear (--strict alias; candidate victory only)]');
  const data=file[0]?JSON.parse(await readFile(file[0],'utf8')):p01Samples;
  if(!Array.isArray(data)||!data.length||data.length>60)throw new RangeError('expected 1–60 trial objects');
  const content=flags.has('--recipes')?null:await createProductBattleContent();
  for(const spec of data){
    try{
      if(flags.has('--recipes')){
        const level=makeCandidate(prepareLevel(integer(spec.stageId,1,C1_LEVELS,'stageId')),spec);
        console.log(JSON.stringify({stageId:level.L,seed:level.seed,variant:spec.variant??'base',candidate:level}));
        continue;
      }
      const candidate=await runTrial(spec,content);
      const baseline=candidate.variant==='base'?candidate:await runTrial({stageId:spec.stageId,seed:candidate.seed,
        policy:spec.policy,loadout:spec.loadout,maxTicks:spec.maxTicks,restoreTick:spec.restoreTick,growthV3:spec.growthV3,traceFoes:spec.traceFoes},content);
      const checks=compareTrial(baseline,candidate);
      console.log(JSON.stringify({experiment:'offline-candidate-not-campaign-assignment',
        exitGate:requireClear?'candidate-victory-only':'none',baseline,candidate,checks}));
      if(requireClear&&!checks.minimumClear)process.exitCode=1;
    }catch(e){console.log(JSON.stringify({spec,invalid:e.message}));process.exitCode=1;}
  }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main(process.argv.slice(2));
