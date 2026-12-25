// C01: trusted owner schemas + inert data, no gameplay state or rule execution.
import { stableId, requireFinite, requireCount, ValidationError } from '../kernel/contracts.js';
import { hash } from '../kernel/hash.js';

const own = (o,k) => Object.hasOwn(o,k);
const record = v => v !== null && typeof v === 'object' && (Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null);
const cmp = (a,b) => a < b ? -1 : a > b ? 1 : 0;
/** 카탈로그의 어느 자료 · 칸이 잘못되었는지 담은 오류. */
export class CatalogError extends ValidationError {
  constructor(ctx, code, message) {
    super(ctx.field, message);
    this.name = 'CatalogError';
    Object.assign(this, ctx, {code});
  }
}
const fail = (ctx,code,msg) => { throw new CatalogError(ctx,code,msg); };
const at = (ctx,key) => ({...ctx,field:ctx.field ? ctx.field+'.'+key : String(key)});
const root = field => ({source:'catalog',namespace:null,id:null,field});
function kernel(fn,v,ctx) {
  try { return fn(v,ctx.field); } catch (e) {
    if (!(e instanceof ValidationError)) throw e;
    fail(ctx,'INVALID_VALUE',e.message);
  }
}
// Clone only JSON-like own data. Reject cycles, getters, symbols, sparse arrays and nonfinite values.
// Freeze the clone, never mutate the source or expose mutable Map indices.
function snapshot(v,ctx,stack=new Set(),depth=0) {
  if (depth>128) fail(ctx,'DEPTH','data nesting limit');
  if (v===null || typeof v==='boolean' || typeof v==='string') return v;
  if (typeof v==='number') {
    kernel(requireFinite,v,ctx);
    if (Object.is(v,-0)) fail(ctx,'INVALID_VALUE','negative zero is not canonical');
    if (Math.abs(v)>Number.MAX_SAFE_INTEGER) fail(ctx,'RANGE','numeric overflow');
    return v;
  }
  if (!Array.isArray(v) && !record(v)) fail(ctx,'TYPE','plain data required');
  if (stack.has(v)) fail(ctx,'CYCLE','cyclic source object');
  stack.add(v);
  const keys=Reflect.ownKeys(v);
  const array=Array.isArray(v);
  if (array && (keys.length!==v.length+1 || keys.some(k=>k!=='length' && (typeof k!=='string'||!/^(0|[1-9][0-9]*)$/.test(k)||Number(k)>=v.length))))
    fail(ctx,'TYPE','dense array required');
  const out=array?[]:Object.create(null);
  for (const k of keys) {
    if (array && k==='length') continue;
    const d=Object.getOwnPropertyDescriptor(v,k);
    if (typeof k!=='string'||!d.enumerable||!own(d,'value')) fail(typeof k==='string'?at(ctx,k):ctx,'TYPE','only enumerable data properties allowed');
    out[k]=snapshot(d.value,at(ctx,k),stack,depth+1);
  }
  stack.delete(v);
  return Object.freeze(out);
}
function canonical(v) {
  if (Array.isArray(v)) return '['+v.map(canonical).join(',')+']';
  if (record(v)) return '{'+Object.keys(v).sort(cmp).map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';
  return JSON.stringify(v);
}
function idNamespace(id,ctx) {
  if (typeof id!=='string') fail(ctx,'TYPE','ID must be string');
  const i=id.indexOf(':');
  try { stableId(id.slice(0,i),id.slice(i+1)); } catch(e) { fail(ctx,'ID','namespace:key required'); }
  if (i<1) fail(ctx,'ID','namespace:key required');
  return id.slice(0,i);
}
const units = new Set(['Sec','M','Px','Pct','Ticks','Fraction','Multiplier','Count','MPerSec','Coin']);
const comparisons = new Set(['eq','ne','lt','lte','gt','gte']);
const MAX_CONDITION_DEPTH=32;
function exact(v,fields,ctx,walk) {
  if (!record(v)) fail(ctx,'TYPE','object required');
  for (const key of Object.keys(v)) if (!own(fields,key)) fail(at(ctx,key),'UNKNOWN_FIELD','unregistered field');
  for (const [key,s] of Object.entries(fields)) {
    if (!own(v,key)) { if (!s.optional) fail(at(ctx,key),'REQUIRED','missing field'); }
    else walk(v[key],s,at(ctx,key));
  }
}
function validate(v,s,ctx,env,conditionDepth=0) {
  const next=(v,s,c)=>validate(v,s,c,env,conditionDepth);
  switch(s.type) {
    case 'string':
      if (typeof v!=='string'||!v.trim()) fail(ctx,'TYPE','nonblank string required'); break;
    case 'boolean': if(typeof v!=='boolean') fail(ctx,'TYPE','boolean required'); break;
    case 'number': {
      kernel(requireFinite,v,ctx);
      if(s.integer&&!Number.isSafeInteger(v)) fail(ctx,'TYPE','safe integer required');
      if(s.count) kernel(requireCount,v,ctx);
      if(s.divisor&&v<=0) fail(ctx,'DIVISOR','positive divisor required');
      if(s.probability&&(v<0||v>1)) fail(ctx,'PROBABILITY','expected [0,1]');
      if(s.weight&&v<0) fail(ctx,'WEIGHT','nonnegative weight required');
      if((s.min!==undefined&&v<s.min)||(s.max!==undefined&&v>s.max)) fail(ctx,'RANGE','outside allowed range');
      break;
    }
    case 'enum': if(!s.values.includes(v)) fail(ctx,'ENUM','unknown value'); break;
    case 'quantity':
      exact(v,{value:{type:'number',...s.numeric},unit:{type:'string'}},ctx,next);
      if(!units.has(s.unit)||v.unit!==s.unit) fail(at(ctx,'unit'),'UNIT','expected '+s.unit);
      break;
    case 'array':
      if(!Array.isArray(v)) fail(ctx,'TYPE','array required');
      if(v.length<(s.min??0)||v.length>(s.max??Infinity)) fail(ctx,'RANGE','array length');
      v.forEach((x,i)=>next(x,s.items,at(ctx,i)));
      if(s.positiveWeights && (!v.length || !v.some(x=>x>0))) fail(ctx,'WEIGHT','positive total weight required');
      break;
    case 'object': exact(v,s.fields,ctx,next); break;
    case 'ref': {
      const ns=idNamespace(v,ctx);
      if(ns!==s.namespace) fail(ctx,'REF_TYPE','expected '+s.namespace);
      if(!env.index.has(v)) fail(ctx,s.namespace==='asset'?'ASSET_MISSING':'REF_MISSING','unknown ID '+v);
      if(!s.allowCycle) env.edges.get(ctx.id)?.push({to:v,ctx});
      break;
    }
    case 'rule': {
      if(!record(v)||typeof v.kind!=='string') fail(ctx,'TYPE','tagged rule required');
      const family=env.rules[s.family];
      if(!family||!own(family,v.kind)) fail(at(ctx,'kind'),'RULE_KIND','unregistered '+s.family+' kind');
      exact(v,{kind:{type:'string'},...family[v.kind]},ctx,next);
      break;
    }
    case 'condition': condition(v,ctx,env,conditionDepth+1); break;
    default: fail(ctx,'SCHEMA','unknown schema descriptor '+s.type);
  }
}
function condition(v,ctx,env,depth) {
  if(depth>MAX_CONDITION_DEPTH) fail(ctx,'DEPTH','condition nesting limit');
  if(!record(v)||typeof v.kind!=='string') fail(ctx,'TYPE','tagged condition required');
  const walk=(v,s,c)=>validate(v,s,c,env,depth);
  const str={type:'string'}, child={type:'condition'};
  const fields={kind:str};
  switch(v.kind) {
    case 'always': exact(v,fields,ctx,walk); return;
    case 'fact':
    case 'compare': {
      const isFact=v.kind==='fact', name=isFact?'fact':'metric';
      const registry=env.variables?.[name],kind=v[name]?.kind;
      if(typeof kind==='string'&&(!registry||!own(registry,kind))) fail(at(at(ctx,name),'kind'),'CONDITION_KIND','unregistered variable');
      const spec=registry&&typeof kind==='string'&&own(registry,kind)?registry[kind]:undefined;
      const valueSchema=spec?.value??{type:'number'};
      if(!isFact&&!['number','string','boolean','enum'].includes(valueSchema.type)) fail(at(ctx,'value'),'SCHEMA','scalar comparison descriptor required');
      exact(v,{...fields,[name]:{type:'object',fields:{...spec?.fields,kind:str}},...(isFact?{}:{op:str,value:{...valueSchema,optional:false}})},ctx,walk);
      if(!isFact) {
        if(!['number','string','boolean'].includes(typeof v.value)) fail(at(ctx,'value'),'TYPE','scalar comparison value required');
        if(!comparisons.has(v.op)||(typeof v.value!=='number'&&v.op!=='eq'&&v.op!=='ne')) fail(at(ctx,'op'),'CONDITION_OP','invalid comparison for value type');
      }
      return;
    }
    case 'not': exact(v,{...fields,child},ctx,walk); return;
    case 'all': case 'any': exact(v,{...fields,children:{type:'array',min:1,items:child}},ctx,walk); return;
    default: fail(at(ctx,'kind'),'CONDITION_KIND','unregistered condition');
  }
}
function rejectCycles(edges) {
  const done=new Set(),active=new Set();
  // Iterative traversal avoids call stack growth on long reference chains.
  for(const id of edges.keys()) {
    if(done.has(id)) continue;
    active.add(id);
    const stack=[{id,i:0}];
    while(stack.length) {
      const top=stack[stack.length-1], links=edges.get(top.id);
      if(top.i===links.length) {done.add(top.id);active.delete(top.id);stack.pop();continue;}
      const link=links[top.i++];
      if(active.has(link.to)) fail(link.ctx,'REF_CYCLE','cycle through '+link.to);
      if(!done.has(link.to)){active.add(link.to);stack.push({id:link.to,i:0});}
    }
  }
}
/** Definitions are {namespace,id,source,data}; schemas/rules/variables are trusted owner code.
 * profile is explicit. Caller selects product or fixture explicitly; the product composition root must reject fixture catalogs and admit only its approved assembly source.
 * contentHash identifies canonical data + versions/profile (not a security checksum).
 */
export function compileCatalog({schemaVersion,rulesVersion,profile,definitions}, {schemas,rules={},variables={}}) {
  for(const [key,val] of Object.entries({schemaVersion,rulesVersion})) {
    kernel(requireCount,val,root(key)); if(val<1) fail(root(key),'RANGE','positive version required');
  }
  if(profile!=='product'&&profile!=='fixture') fail(root('profile'),'ENUM','explicit product or fixture profile required');
  if(!Array.isArray(definitions)) fail(root('definitions'),'TYPE','array required');
  const index=new Map(),edges=new Map();
  for(const raw of definitions) {
    const meta=k=>raw && typeof raw==='object' ? Object.getOwnPropertyDescriptor(raw,k)?.value : undefined;
    const ctx={source:typeof meta('source')==='string'?meta('source'):'catalog',namespace:meta('namespace')??null,id:meta('id')??null,field:''};
    const d=snapshot(raw,ctx);
    exact(d,{namespace:{type:'string'},id:{type:'string'},source:{type:'string'},data:{type:'object'}},ctx,(v,s,c)=>{
      if(c.field==='data'){if(!record(v)) fail(c,'TYPE','object required');}
      else validate(v,s,c,{});
    });
    const ns=idNamespace(d.id,at(ctx,'id'));
    if(ns!==d.namespace) fail(at(ctx,'id'),'ID','namespace mismatch');
    if(!own(schemas,ns)) fail(ctx,'NAMESPACE','unregistered namespace');
    if(index.has(d.id)) fail(at(ctx,'id'),'DUPLICATE_ID','duplicate definition');
    index.set(d.id,d); edges.set(d.id,[]);
  }
  const ordered=[...index.values()].sort((a,b)=>cmp(a.id,b.id));
  const env={index,edges,rules,variables};
  for(const d of ordered) {
    const ctx={source:d.source,namespace:d.namespace,id:d.id,field:'data'};
    const schema=schemas[d.namespace];
    validate(d.data,{type:'object',fields:schema.fields},ctx,env);
  }
  rejectCycles(edges);
  for(const d of ordered) {
    const schema=schemas[d.namespace],ctx={source:d.source,namespace:d.namespace,id:d.id,field:'data'};
    // Trusted schema owners may check cross-field semantics, never execute content-provided code.
    if(schema.semantic) schema.semantic(d.data,{get:id=>index.get(id)?.data,fail:(field,code,msg)=>fail(at(ctx,field),code,msg)});
  }
  const byNamespace=new Map();
  for(const d of ordered) {
    if(!byNamespace.has(d.namespace)) byNamespace.set(d.namespace,[]);
    byNamespace.get(d.namespace).push(d);
  }
  for(const list of byNamespace.values()) Object.freeze(list);
  const empty=Object.freeze([]);
  const contentHash=hash(canonical({schemaVersion,rulesVersion,profile,definitions:ordered})).toString(16).padStart(8,'0');
  return Object.freeze({schemaVersion,rulesVersion,profile,contentHash,
    // Exact immutable canonical definitions used by the legacy fingerprint.
    definitions:Object.freeze(ordered),
    get:(namespace,id)=>idNamespace(id,root('lookup'))===namespace?index.get(id):undefined,
    require:(namespace,id)=>{
      const ctx={source:'lookup',namespace,id,field:'id'};
      if(idNamespace(id,ctx)!==namespace) fail(ctx,'REF_TYPE','wrong namespace');
      const d=index.get(id); if(!d) fail(ctx,'REF_MISSING','unknown ID'); return d;
    },
    list:namespace=>byNamespace.get(namespace)??empty});
}
