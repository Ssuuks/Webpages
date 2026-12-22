import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { compileCatalog, CatalogError } from '../../assets/catalog/compile.js';
import { representativeDefinitions, createRepresentativeCatalog } from '../../archive/assets/catalog/sample-data.js';
import { sampleContracts } from '../../archive/assets/catalog/sample-schema.js';
import { stableId, ValidationError } from '../../assets/kernel/contracts.js';
import { HEROES, HERO_MAX_LV, heroesEarned, heroVal } from '../../assets/roster.js';
import { FOE_BASE, UNLOCK, levelParams, applyOp } from '../archived-pre-e07/core.js';
import { FACILITY_TRIAL, facilityMoveRate, getDefenseLayout } from '../archived-pre-e07/facilities.js';

const d=(namespace,key,data)=>({namespace,id:stableId(namespace,key),source:'unit fixture',data});
const n=(extra={})=>({type:'number',...extra});
const ref=(namespace,extra={})=>({type:'ref',namespace,...extra});
const optional=s=>({...s,optional:true});
const schemas={
  asset:{fields:{path:{type:'string'}}},
  thing:{fields:{count:n({count:true}),p:n({probability:true}),divisor:n({divisor:true}),weights:{type:'array',items:n({weight:true}),positiveWeights:true},
    time:{type:'quantity',unit:'Sec',numeric:{min:0}},assetId:ref('asset'),next:optional(ref('thing')),
    action:{type:'rule',family:'effect'},condition:{type:'condition'}}}
};
const contracts={schemas,rules:{effect:{scale:{factor:n({min:0,max:10})}}},variables:{fact:{owned:{fields:{id:ref('thing',{allowCycle:true})}}},metric:{stars:{fields:{},value:n({count:true})}}}};
const thing=(key='new-id')=>d('thing',key,{count:1,p:.2,divisor:2,weights:[0,1],time:{value:5,unit:'Sec'},assetId:'asset:icon',action:{kind:'scale',factor:2},condition:{kind:'always'}});
const fixture=()=>[d('asset','icon',{path:'assets/icon.svg'}),thing()];
const compile=(definitions=fixture(),overrides={})=>compileCatalog({schemaVersion:1,rulesVersion:1,profile:'fixture',definitions,...overrides},contracts);
function rejects(mutator,code,field) {
  const defs=fixture();mutator(defs,defs[1].data);
  assert.throws(()=>compile(defs),e=>e instanceof CatalogError && e instanceof ValidationError && e.code===code && (!field||e.field===field) && e.source==='unit fixture');
}
test('compile, namespaced lookup, read-only index and explicit profile',()=>{
  const defs=fixture(),c=compile(defs);
  assert.equal(c.profile,'fixture');assert.equal(c.require('thing','thing:new-id').data.count,1);
  assert.equal(c.get('asset','thing:new-id'),undefined);assert.equal(c.get('thing','thing:missing'),undefined);
  assert.equal(c.list('asset').length,1);assert.equal(c.list('missing').length,0);
  assert.throws(()=>c.require('asset','thing:new-id'),{code:'REF_TYPE'});
  assert.throws(()=>compile(defs,{profile:'other'}),{code:'ENUM'});
  assert.throws(()=>compile(defs,{schemaVersion:0}),{code:'RANGE'});
  assert.doesNotThrow(()=>readFileSync(new URL('../../assets/icon.svg',import.meta.url)));
});
test('duplicate, wrong namespace, missing typed and mandatory asset refs',()=>{
  rejects(ds=>ds.push(ds[1]),'DUPLICATE_ID','id');
  rejects((ds,x)=>x.assetId='thing:new-id','REF_TYPE','data.assetId');
  rejects((ds,x)=>x.assetId='asset:missing','ASSET_MISSING','data.assetId');
  rejects((ds,x)=>delete x.assetId,'REQUIRED','data.assetId');
  rejects((ds,x)=>x.next='thing:missing','REF_MISSING','data.next');
  rejects(ds=>ds[1].namespace='asset','ID','id');
});
test('required, type, nonfinite, count, ranges, weights, divisor, unit',()=>{
  rejects((ds,x)=>delete x.count,'REQUIRED','data.count');
  rejects((ds,x)=>x.count='1','INVALID_VALUE','data.count');
  rejects((ds,x)=>x.count=-1,'INVALID_VALUE','data.count');
  rejects((ds,x)=>x.count=NaN,'INVALID_VALUE','data.count');
  rejects((ds,x)=>x.count=Infinity,'INVALID_VALUE','data.count');
  rejects((ds,x)=>x.count=Number.MAX_SAFE_INTEGER+1,'RANGE','data.count');
  rejects((ds,x)=>x.p=1.01,'PROBABILITY','data.p');
  rejects((ds,x)=>x.divisor=0,'DIVISOR','data.divisor');
  rejects((ds,x)=>x.weights=[0,0],'WEIGHT','data.weights');
  rejects((ds,x)=>x.weights=[1,-1],'WEIGHT','data.weights.1');
  rejects((ds,x)=>x.time.unit='Ticks','UNIT','data.time.unit');
  rejects((ds,x)=>x.action.factor=11,'RANGE','data.action.factor');
  rejects((ds,x)=>x.extra=1,'UNKNOWN_FIELD','data.extra');
  rejects((ds,x)=>x.action.kind='invented','RULE_KIND','data.action.kind');
});
test('reference cycle and raw object cycle',()=>{
  rejects((ds,x)=>x.next='thing:new-id','REF_CYCLE','data.next');
  rejects((ds,x)=>{const b=thing('b'); x.next=b.id;b.data.next=ds[1].id;ds.push(b);},'REF_CYCLE');
  rejects((ds,x)=>x.self=x,'CYCLE','data.self');
});
test('structural reference cycles reject before owner semantic callbacks',()=>{
  const a=thing('a'),b=thing('b'),asset=fixture()[0];
  a.data.next=b.id;b.data.next=a.id;
  let calls=0;
  const owned={...contracts,schemas:{...schemas,thing:{...schemas.thing,semantic(){calls++;}}}};
  const run=()=>compileCatalog({schemaVersion:1,rulesVersion:1,profile:'fixture',definitions:[asset,a,b]},owned);
  assert.throws(run,{code:'REF_CYCLE'});assert.equal(calls,0);
  delete b.data.next;assert.doesNotThrow(run);assert.equal(calls,2);
});
test('deep freeze, clone isolation, reject code/getters',()=>{
  const defs=fixture(),c=compile(defs),v=c.require('thing','thing:new-id').data;
  defs[1].data.count=10;assert.equal(v.count,1);
  assert.throws(()=>v.count=9,TypeError);assert.throws(()=>v.weights.push(9),TypeError);
  assert.throws(()=>c.list('thing').pop(),TypeError);assert.ok(Object.isFrozen(v.time));
  rejects((ds,x)=>x.action=()=>{},'TYPE','data.action');
  let called=false;rejects((ds,x)=>Object.defineProperty(x,'count',{enumerable:true,get(){called=true;return 1;}}),'TYPE','data.count');assert.equal(called,false);
});
test('canonical order and hash sensitivity',()=>{
  const defs=fixture(),a=compile(defs);
  const reverse=v=>Array.isArray(v)?v.map(reverse):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).reverse().map(([k,x])=>[k,reverse(x)])):v;
  assert.equal(a.contentHash,compile(reverse(defs).reverse()).contentHash);
  assert.match(a.contentHash,/^[0-9a-f]{8}$/);
  defs[1].data.weights.reverse();assert.notEqual(a.contentHash,compile(defs).contentHash);
  assert.notEqual(a.contentHash,compile(fixture(),{rulesVersion:2}).contentHash);
  assert.notEqual(a.contentHash,compile(fixture(),{profile:'product'}).contentHash);
});
test('declarative variable registry, logic, typed refs and depth',()=>{
  const defs=fixture();
  defs[1].data.condition={kind:'all',children:[{kind:'fact',fact:{kind:'owned',id:'thing:new-id'}},{kind:'not',child:{kind:'compare',metric:{kind:'stars'},op:'gte',value:3}}]};
  assert.doesNotThrow(()=>compile(defs));
  rejects((ds,x)=>x.condition={kind:'compare',metric:{kind:'unknown'},op:'eq',value:1},'CONDITION_KIND','data.condition.metric.kind');
  rejects((ds,x)=>x.condition={kind:'compare',metric:{kind:'stars'},op:'eval',value:1},'CONDITION_OP','data.condition.op');
  rejects((ds,x)=>x.condition={kind:'fact',fact:{kind:'owned',id:'thing:absent'}},'REF_MISSING','data.condition.fact.id');
  rejects((ds,x)=>x.condition={kind:'any',children:[]},'RANGE','data.condition.children');
  rejects((ds,x)=>{let c={kind:'always'};for(let i=0;i<32;i++)c={kind:'not',child:c};x.condition=c;},'DEPTH');
});
test('AR-03 typed compare accepts numeric, string, boolean and enum values without coercion',()=>{
  const typed={...contracts,variables:{...contracts.variables,metric:{...contracts.variables.metric,
    status:{fields:{},value:{type:'string'}},seen:{fields:{},value:{type:'boolean'}},
    mode:{fields:{},value:{type:'enum',values:['campaign','raid']}}
  }}};
  const run=(kind,op,value)=>{
    const defs=fixture();
    defs[1].data.condition={kind:'compare',metric:{kind},op,value};
    return compileCatalog({schemaVersion:1,rulesVersion:1,profile:'fixture',definitions:defs},typed);
  };
  for(const [kind,op,value] of [['stars','gte',2],['status','eq','ready'],['status','ne','locked'],['seen','eq',false],['seen','ne',true],['mode','eq','raid']]){
    const c=run(kind,op,value);assert.equal(c.require('thing','thing:new-id').data.condition.value,value);
  }
  assert.throws(()=>run('status','gte','ready'),{code:'CONDITION_OP',field:'data.condition.op'});
  assert.throws(()=>run('seen','lt',true),{code:'CONDITION_OP'});
  assert.throws(()=>run('seen','eq',0),{code:'TYPE',field:'data.condition.value'});
  assert.throws(()=>run('status','eq',1),{code:'TYPE'});
  assert.throws(()=>run('stars','eq','2'),{code:'INVALID_VALUE'});
  assert.throws(()=>run('stars','eq',1.5),{code:'INVALID_VALUE'});
  assert.throws(()=>run('mode','eq','unknown'),{code:'ENUM'});
  assert.throws(()=>run('constructor','eq','x'),{code:'CONDITION_KIND'});
  const defs=fixture();defs[1].data.condition={kind:'compare',metric:{kind:'seen'},op:'eq'};
  assert.throws(()=>compileCatalog({schemaVersion:1,rulesVersion:1,profile:'fixture',definitions:defs},typed),{code:'REQUIRED',field:'data.condition.value'});
});
test('legacy source-backed actor, skill, effects and enemy behavior parameters',()=>{
  const c=createRepresentativeCatalog(),a=c.require('actor','actor:mungchi').data;
  const s=c.require('skill',a.kitIds[0]).data,e=c.require('effect',s.effects[0]).data;
  assert.equal(c.profile,'fixture');
  assert.equal(a.unlock.value,HEROES.mungchi.unlock.L);
  for(const maxL of [1,2,3,4]) assert.equal(maxL-1>=a.unlock.value,heroesEarned(maxL,0).includes('mungchi'));
  assert.equal(a.unlock.metric.kind,'max-cleared-level');assert.equal(a.unlock.op,'gte');
  assert.equal(s.cooldown.value,HEROES.mungchi.skill.cd);assert.equal(s.duration.value,HEROES.mungchi.skill.dur);
  assert.deepEqual(e.rule.levelEndpoints,HEROES.mungchi.num.dmg);
  assert.deepEqual(e.rule.endpointLevels,[1,HERO_MAX_LV]);
  e.rule.endpointLevels.forEach((lv,i)=>assert.equal(e.rule.levelEndpoints[i],heroVal('mungchi','dmg',lv)));
  const f=c.require('enemy','enemy:grunt').data;
  assert.equal(f.radius.value,FOE_BASE.grunt.r);assert.equal(f.speed.value,FOE_BASE.grunt.spd);
  assert.equal(f.home.value,FOE_BASE.grunt.home);assert.equal(f.homeDist.value,FOE_BASE.grunt.homeDist);
  assert.equal(f.behavior.kind,'walk-home');
});
test('legacy stage availability and facility growth/effect equivalence',()=>{
  const c=createRepresentativeCatalog(),s=c.require('stage','stage:campaign-3').data;
  assert.equal(levelParams(s.level).L,s.level);
  const g=c.require('gate',s.gateIds[0]).data,w=c.require('obstacle',s.obstacleIds[0]).data;
  assert.equal(g.introducedAt,UNLOCK.mul);assert.ok(levelParams(s.level).maxMul>0);assert.equal(applyOp(3,'mul',2,100),6);
  assert.equal(w.introducedAt,UNLOCK.wall);assert.equal(s.level,UNLOCK.wall);
  assert.equal(c.require('enemy',s.enemyIds[0]).id,'enemy:grunt');
  const f=c.require('facility','facility:lamp').data,e=c.require('effect',f.effects[0]).data.rule,b=c.require('growth',f.growthId).data;
  const legacy=FACILITY_TRIAL.lamp;
  assert.equal(f.hp,legacy.hp);assert.equal(f.auto,legacy.auto);assert.equal(e.range.value,legacy.range);assert.equal(e.fraction,legacy.slow);
  assert.equal(getDefenseLayout({fort:{fac:{lamp:99}}})[0].level,b.maxLevel);
  for(let level=1;level<=b.maxLevel;level++){
    const state={raid:{facilities:[{id:'lamp',state:'READY',z:8,level,spec:legacy}]}};
    for(const x of [0,-5,5,-5.01,5.01]) for(const dz of [0,-12,12,-12.01,12.01]){
      const expected=Math.abs(x)>e.maxAbsX.value||Math.abs(dz)>e.range.value?1:1-Math.min(e.max,e.fraction*(1+b.perLevelMultiplier*(level-1)));
      assert.equal(facilityMoveRate(state,{x,z:8+dz}),expected);
    }
  }
});
test('new content ID reuses existing definition and rule; no content ID dispatch',()=>{
  const defs=representativeDefinitions();
  defs.push(d('actor','future-actor',{kitIds:['skill:mungchi-horn'],unlock:{kind:'always'}}));
  const c=compileCatalog({schemaVersion:1,rulesVersion:1,profile:'fixture',definitions:defs},sampleContracts);
  assert.equal(c.require('skill',c.require('actor','actor:future-actor').data.kitIds[0]).data.effects[0],'effect:horn-bullet-damage');
  assert.equal(c.list('actor').length,2);
});
test('dependency direction and SW registration',()=>{
  const dir=new URL('../../assets/catalog/',import.meta.url);
  const sw=readFileSync(new URL('../../sw.js',import.meta.url),'utf8');
  for(const f of readdirSync(dir).filter(x=>x.endsWith('.js'))){
    const src=readFileSync(new URL(f,dir),'utf8');
    for(const m of src.matchAll(/\b(?:import|export)\s+[^;]*?\bfrom\s+['"]([^'"]+)['"]/g))
      assert.match(m[1],/^(?:\.\/[^/]+\.js|\.\.\/kernel\/[^/]+\.js)$/);
    assert.ok(sw.includes('./assets/catalog/'+f));
  }
  const source=readFileSync(new URL('compile.js',dir),'utf8');
  assert.match(source,/from '\.\.\/kernel\/contracts\.js'/);assert.match(source,/from '\.\.\/kernel\/hash\.js'/);
});
