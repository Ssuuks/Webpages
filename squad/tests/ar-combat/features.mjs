// Manual B02–B05 requirement evidence: node squad/tests/ar-combat/features.mjs <clean T01 oracle worktree> [--json out]
// Every run is compared with the frozen product oracle on the same input tape (hash, RNG cursor and
// events every tick; full snapshot at intervals, on events and after a checkpoint restore). A feature
// is evidenced only when its own branch marker was observed in an exactly matching run, so a passing
// parity run that never reached the branch does not count. AR_FAST=1 uses a smaller campaign sample.
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import * as C from '../archived-pre-e07/core.js';
const sha='c8e037a9b3da520f09ee154a573154ffab7cd5df';
assert.ok(process.argv[2],'provide clean detached T01 oracle worktree');
const dir=resolve(process.argv[2]), git=(...args)=>execFileSync('git',['-C',dir,...args],{encoding:'utf8'}).trim();
assert.equal(git('rev-parse','HEAD'),sha);
assert.equal(git('status','--porcelain','--untracked-files=no'),'');
const O=await import(pathToFileURL(resolve(dir,'squad/assets/core.js')).href);
const jsonOut=process.argv.includes('--json')?process.argv[process.argv.indexOf('--json')+1]:null;

const FIELDS=['op','kind','elite','type','k','id','src','charge','line','cause','by','boss'];
const HEROES=['mungchi','bori','nabi','fox','penguin','cat','sprite','newt','puppy'];
const observed=new Map();   // marker -> run labels
const mark=(label,key)=>{if(!observed.has(key))observed.set(key,new Set());observed.get(key).add(label);};
let ticks=0,runs=0,restores=0;

function compare(label,make,{limit=6000,tags=[],input,restoreAt=178}={}){
 let c=make(C),o=make(O);
 for(const t of tags)mark(label,'run:'+t);
 for(let i=0;i<limit;i++){
  const inp=input?input(o,i):O.botInput(o);
  if(!input&&i%90===0)inp.skill=true;
  C.step(c,inp);O.step(o,inp);ticks++;
  const tag=`${label} tick ${i+1}`;
  try{
   assert.equal(C.stateHash(c),O.stateHash(o),tag);assert.equal(c.rs,o.rs,tag);assert.deepEqual(c.ev,o.ev,tag);
   if(i%60===0||o.ev.length&&i%5===0||o.phase==='won'||o.phase==='lost'||o.endless?.offer)assert.deepEqual(C.snapshot(c),O.snapshot(o),tag);
  }catch(e){console.error('first divergence:',tag);throw e;}
  for(const e of c.ev){mark(label,e.t);for(const f of FIELDS)if(e[f]!==undefined&&typeof e[f]!=='object')mark(label,`${e.t}:${f}=${e[f]}`);}
  if(c.boss?.pat)for(const k of c.boss.pat)mark(label,'bossHas:'+k);
  if(i===restoreAt){c=C.restore(C.snapshot(c));o=O.restore(O.snapshot(o));assert.ok(c&&o,tag);restores++;}
  if(o.endless?.offer){C.pickCard(c,0);O.pickCard(o,0);assert.deepEqual(C.snapshot(c),O.snapshot(o),tag+' pick');}
  if(o.phase==='won'||o.phase==='lost')break;
 }
 for(const [k,v] of Object.entries(c.stats?.mesh||{}))if(v>0)mark(label,'mesh:'+k);
 runs++;
}

// 1. Generated campaign stages (G01 output) with a rotating lead kit.
const levels=process.env.AR_FAST?[1,4,8,12,16,20,25,30,32,33,38,42,45,50,55,60]:Array.from({length:60},(_,i)=>i+1);
for(const cyc of [1,2,3])for(const L of levels)
 compare(`campaign ${L}/${cyc}`,M=>M.newGame(M.prepareLevel(L,cyc),{...M.expectLoadout(L,cyc),cycle:cyc,hero:{id:HEROES[(L+cyc)%9],lv:5}}),{limit:6000,tags:['campaign']});

// 2. Generated endless segments (G02 output): every gun, every ammo effect, every mutation, picks taken.
const MUTS=['armor','swarm','rush','rage','thick','fog','sawroad','hurry','night','thieves','rollroad','fireroad','minefield','tunnel'];
const AMMO=[['pierce','shock'],['burst','acid'],['rapid','cure'],['frost','pierce']];
for(const [gi,gun] of ['rifle','shotgun','marksman'].entries())for(const [ai,pair] of AMMO.entries()){
 const muts=MUTS.slice((gi*4+ai)%MUTS.length).concat(MUTS).slice(0,4);
 compare(`endless ${gun}/${pair.join('+')}/${muts.join(',')}`,M=>{
  const s=M.newEndless({seed:311+gi*17+ai,unl:5,build:2,start:900,fire:5,flame:true,hero:{id:HEROES[(gi*4+ai)%9],lv:5,star:5},pets:[{id:'nabi',lv:10},{id:'fox',lv:10}]});
  Object.assign(s.endless.bld,{gt:gun,gl:{[gun]:10}});
  s.endless.fx[pair[0]]=10;s.endless.fx[pair[1]]=5;
  s.endless.mut=[...muts,muts[0]];
  return s;
 },{limit:16000,tags:['endless','gun:'+gun,...pair.map(a=>'ammo:'+a),...muts.map(m=>'mut:'+m)]});
}

// 3. Crafted fixtures for branches the generators rarely reach in a short tape.
const still=()=>({dir:0});
const crate=(s,reward,extra={})=>{const q=s.squad;s.props.push({id:99001,kind:'crate',x0:q.x-1,x1:q.x+1,z:q.z+3,hp:1e-9,max:1,alive:true,hitT:-9,reward,...extra});s.squad.fireAcc=.1;return s;};
const endlessBase=(M,tier)=>{const s=M.newEndless({seed:781,start:300,build:2,unl:4,flame:true,hero:{id:'fox',lv:5}});Object.assign(s.endless.bld,{gt:'shotgun',gl:{shotgun:3}});if(tier!==undefined)s.squad.tier=tier;return s;};
const campBase=(M,tier)=>{const s=M.newGame(M.prepareLevel(20),{start:120});if(tier!==undefined)s.squad.tier=tier;return s;};
for(const tier of [0,3,9])for(const [name,reward,extra] of [['gun',{type:'gun'}],['lucky0',{type:'lucky',size:0},{luck:true}],['lucky3',{type:'lucky',size:3},{luck:true}],['men',{type:'men',v:40}],['key',{type:'gun'},{key:true}]]){
 compare(`crate ${name} endless tier${tier}`,M=>crate(endlessBase(M,tier),reward,extra),{limit:120,input:still,tags:['fixture']});
 compare(`crate ${name} campaign tier${tier}`,M=>crate(campBase(M,tier),reward,extra),{limit:120,input:still,tags:['fixture']});
}
for(const gl of [undefined,{shotgun:9},{shotgun:10}])compare(`crate gunlv ${JSON.stringify(gl)}`,M=>{const s=endlessBase(M);if(gl)s.endless.bld.gl=gl;else delete s.endless.bld.gl;return crate(s,{type:'gunlv'});},{limit:120,input:still,tags:['fixture']});
compare('crate cage',M=>crate(campBase(M),{type:'unit',k:'medic'},{kind:'cage'}),{limit:120,input:still,tags:['fixture']});
for(const frozen of ['slowT','freezeT'])compare(`flame drum+thaw ${frozen}`,M=>{const s=M.newEndless({seed:5,start:300,build:2,unl:4,flame:true}),q=s.squad;
 s.flames=[{x:q.x+4,z:q.z+12,w:6,len:8,d:3,t:3,src:'flame'}];
 s.props.push({id:9800,kind:'drum',x0:q.x+3.55,x1:q.x+4.45,z:q.z+12,hp:5,max:5,alive:true,hitT:-9});
 s.foes.push({id:9900,kind:'grunt',x:q.x+4,z:q.z+12,hp:500,max:500,r:.6,spd:0,awake:true,alive:true,[frozen]:s.t+5});
 return s;},{limit:120,input:still,tags:['fixture','flame-fixture']});

// Requirement → branch markers. Each alternative is a conjunction that must hold within one matching run.
const R={
 'F02-04':[['shot','kill:by=gun']],
 'F03-01':[['gate:op=add']], 'F03-02':[['gate:op=add','loss:cause=gate']], 'F03-03':[['gate:op=mul']], 'F03-04':[['gate:op=div']],
 'F03-05':[['tick','flip']], 'F03-06':[['gate','fork']], 'F03-09':[['gate:op=unit','spGet']],
 'F04-01':[['wallBreak'],['wallCrash']], 'F04-02':[['crate:type=gun'],['crate:type=men'],['crate:type=lucky']], 'F04-03':[['run:fixture','crate:type=gun']],
 'F04-04':[['cageOpen']], 'F04-05':[['wallBreak:kind=door']], 'F04-06':[['blast:by=shot'],['blast:by=touch']], 'F04-07':[['sawBite'],['loss:cause=saw']],
 'F04-08':[['zone:k=gaunt']], 'F04-16':[['mesh:roll'],['bossRoll'],['run:mut:rollroad','blast']], 'F04-17':[['shutPass']], 'F04-18':[['loss:cause=fire'],['fireHit']],
 'F04-19':[['rockWarn','rockFall']], 'F04-20':[['blast:by=mine']], 'F04-22':[['zone:k=gaunt','blast'],['run:endless','rockFall','blast']], 'F04-24':[['run:mut:fog','loss:cause=fog'],['run:mut:fog','loss:cause=pool']],
 'F04-25':[['sawFoe']],
 'F05-01':[['kill:kind=grunt','bite:kind=grunt']], 'F05-02':[['spitFire','spitHit']], 'F05-03':[['kill:elite=toxic','pool']], 'F05-04':[['split']],
 'F05-05':[['kill:elite=shield']], 'F05-06':[['bomb']], 'F05-07':[['kill:elite=cart','blast']], 'F05-08':[['leapWarn','leap']], 'F05-09':[['kill:elite=healer']],
 'F05-10':[['drain']], 'F05-11':[['kill:elite=firez']], 'F05-12':[['moleWarn','moleUp']], 'F05-13':[['kill:elite=cannon','blast:by=shell']], 'F05-14':[['kill:elite=ice'],['shatter']],
 'F05-15':[['boss','bossDead']], 'F05-16':[['clash','stomp']], 'F05-17':[['enrage']], 'F05-18':[['bossKnock']], 'F05-19':[['slamWarn','slam']],
 'F05-20':[['bossPat:k=volley','spitFire:boss=true']], 'F05-21':[['bossChargeWarn','bossCharge']], 'F05-22':[['summon:line=true']], 'F05-23':[['bossPat:k=wide'],['bossPat:k=double']],
 'F05-24':[['bossPat:k=drumroll'],['bossPat:k=firespray']], 'F05-25':[['bossPhase']], 'F05-26':[['slamWarn','slam','loss:cause=boss']],
 'F05-27':[['kill:kind=runner']], 'F05-28':[['kill:kind=brute']],
 'F06-01':[['heroReady','heroCast','heroEnd']], 'F06-03':[['run:endless','snipe:src=hero']],
 'F06-04':[['spGet','spUp']], 'F06-05':[['spGet:k=medic','heal']], 'F06-06':[['snipe:src=sniper']], 'F06-07':[['rocket','kill:by=rocket']], 'F06-08':[['flame','kill:by=flame']],
 'F07-01':[['run:gun:rifle','shot']], 'F07-07':[['run:gun:shotgun','shot']], 'F07-08':[['run:gun:marksman','shot']],
 'F07-02':[['run:ammo:pierce','shot']], 'F07-03':[['run:ammo:shock','mesh:chain']], 'F07-04':[['run:ammo:acid','shot']], 'F07-05':[['run:ammo:cure','shot']],
 'F07-09':[['run:ammo:burst','boom']], 'F07-10':[['run:ammo:rapid','shot']], 'F07-11':[['run:ammo:frost','shot']],
};
for(const h of HEROES)R['F06-02:'+h]=[['heroCast:id='+h]];
const evidence={};
for(const [id,alts] of Object.entries(R)){
 let found=null;
 for(const alt of alts){
  const sets=alt.map(k=>observed.get(k)||new Set());
  const common=[...sets[0]].filter(label=>sets.every(s=>s.has(label)));
  if(common.length){found={markers:alt,runs:common.length,example:common[0]};break;}
 }
 evidence[id]=found;
}
const missing=Object.entries(evidence).filter(([,v])=>!v).map(([k])=>k);
console.log(JSON.stringify({oracle:sha,runs,ticks,restores,evidenced:Object.keys(evidence).length-missing.length,of:Object.keys(evidence).length,missing}));
if(jsonOut)writeFileSync(jsonOut,JSON.stringify({evidence,markers:Object.fromEntries([...observed].map(([k,v])=>[k,v.size]))},null,1));
assert.deepEqual(missing,[],'requirements without an executed, oracle-equal branch');
