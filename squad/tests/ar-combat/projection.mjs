// Optional cross-PR check. Uses a separate, clean checkout of M02, not a product dependency.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import * as C from '../archived-pre-e07/core.js';
assert.ok(process.argv[2],'provide M02 checkout');
const dir=resolve(process.argv[2]);
const git=(...args)=>execFileSync('git',['-C',dir,...args],{encoding:'utf8'}).trim();
assert.equal(git('status','--porcelain','--untracked-files=no'),'');
const load=p=>import(pathToFileURL(resolve(dir,'squad/'+p)).href);
const {catalog,late}=await load('tests/ar-m02/fixtures.mjs');
const {createRoster}=await load('assets/domain/roster.js');
const {projectLoadout}=await load('archive/assets/domain/loadout.js');
const legacyComparable=state=>{
 const clean=C.snapshot(state);
 if(clean.hero)delete clean.hero.projected;
 if(clean.pet){delete clean.pet.projectedChance;delete clean.pet.projectedSupport;}
 for(const pet of clean.pets||[]){delete pet.projectedChance;delete pet.projectedSupport;}
 return clean;
};
let cases=0,ticks=0;
for(const mode of ['campaign','endless'])for(const def of catalog.list('mate')){
 const id=def.id.split(':')[1],support=id==='nabi'?'fox':'nabi';
 const roster=structuredClone(createRoster());
 roster.members[def.id]={level:5,star:5,resonance:2};
 roster.members['mate:'+support]={level:1,star:5,resonance:1};
 roster.deck={lead:def.id,support:['mate:'+support]};
 roster.upgrades={start:12,fire:5,coin:0};
 const projectedLoadout=projectLoadout(catalog,roster,late,{mode,level:12,cycle:1});
 const common={build:2,unl:3,seed:111,flame:true};
 const make=options=>mode==='endless'
  ? C.newEndless({...common,...options})
  : C.newGame(C.prepareLevel(12),options);
 const candidate=make({projectedLoadout});
 const control=make({start:36,fire:5,hero:{id,lv:5,star:5},pets:[{id:support,lv:10}],...(mode==='endless'?{sdef:12,res:{[id]:2,[support]:1}}:{})});
 candidate.hero.charge=control.hero.charge=1;
 const liveSupports=candidate.pet?[candidate.pet,...(candidate.pets||[])]:[];
 assert.equal(liveSupports.length,projectedLoadout.supports.length);
 for(const [i,p] of liveSupports.entries()){
  const d=projectedLoadout.supports[i];
  assert.deepEqual(p.projectedSupport,{effect:d.effect,params:d.effectParams});
  assert.equal(p.projectedChance,d.chance);
 }
 assert.deepEqual(legacyComparable(candidate),legacyComparable(control),mode+' '+id+' initial');
 for(let i=0;i<420;i++){
  const input={skill:i===0,tx:i%100>30?2:-2};
  C.step(candidate,input);C.step(control,input);
  const where=mode+' '+id+' tick '+i;
  assert.equal(C.stateHash(candidate),C.stateHash(control),where);
  assert.deepEqual(candidate.ev,control.ev,where);
  assert.deepEqual(legacyComparable(candidate),legacyComparable(control),where);
  ticks++;
 }
 cases++;
}
console.log(JSON.stringify({m02Sha:git('rev-parse','HEAD'),cases,ticks}));
