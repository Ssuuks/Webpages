import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildProduct,sourceBlock,parseSource,fingerprint,makeDefinitions} from '../../tools/build-narrative.mjs';
import {productNarrativeDefinitions} from '../../assets/catalog/narrative-product.js';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const manifest=JSON.parse(read('work/base-remaster/narrative-intake.json'));
test('runtime definitions match approved sources + staged visuals',()=>{
 assert.equal(buildProduct(),read('assets/catalog/narrative-product.js'));
 const defs=productNarrativeDefinitions();
 assert.equal(defs.length,manifest.entries.length);
 assert.equal(defs.length,285);
 assert.ok(manifest.entries.filter(e=>e.source.kind==='cast').every(e=>e.source.approval==='VN-I02-user-approved-C1'));
 for(const d of defs){
  assert.equal(d.namespace,'narrative-scene');
  assert.ok(d.data.frames.every(f=>f.visual.background||f.visual.cg));
 }
 for(const id of ['narrative-scene:prologue','narrative-scene:c1p02_ep0','narrative-scene:br_p03_city_entry','narrative-scene:br_p04_forest_entry','narrative-scene:br_p05_volcano_entry','narrative-scene:c1p06_ep1'])
  assert.ok(defs.some(d=>d.id===id),id);
 for(const id of ['br_cat_discover','br_sprite_discover','br_puppy_discover'])
  assert.ok(defs.some(d=>d.id==='narrative-scene:'+id),id);
 for(const id of ['br_mungchi_discover','br_newt_discover','br_nabi_bond_04','br_nabi_bond_05','br_nabi_camp_03','br_eutteum_discover'])
  assert.ok(!defs.some(d=>d.id==='narrative-scene:'+id),id);
 const first=manifest.entries[0],rows=parseSource(sourceBlock(read(first.source.path),first),first,manifest.voices);
 assert.deepEqual(defs[0].data.frames.map(({who,text})=>({who,text})),rows);
 assert.deepEqual(defs[0].data.condition,{kind:'all',children:[
  {kind:'compare',metric:{kind:'max-cleared-level'},op:'eq',value:0},
  {kind:'compare',metric:{kind:'trigger-cycle'},op:'eq',value:1},
 ]});
});
test('source edits and duplicate or misaligned stage IDs fail closed',()=>{
 const readChanged=p=>read(p).replace('저도 식당을 좀 넓히고 싶어요.','수정된 대사.');
 assert.throws(()=>makeDefinitions(manifest,readChanged,()=>36,()=>{}),/Source changed/);
 const duplicate=structuredClone(manifest);duplicate.entries.push(duplicate.entries[0]);
 assert.throws(()=>makeDefinitions(duplicate,read,()=>36,()=>{}),/duplicate ID/);
 const bad=structuredClone(manifest);bad.entries[0].visuals.pop();
 assert.throws(()=>makeDefinitions(bad,read,()=>36,()=>{}),/Frame\/visual count mismatch/);
});
test('real cast YAML parses approved original lines and rejects reference-only',()=>{
 const path='work/base-remaster/cast/mungchi.md',raw=read(path);
 const e={id:'join_mungchi',source:{kind:'cast',path}};
 const block=sourceBlock(raw,e),rows=parseSource(block,e,manifest.voices);
 assert.ok(rows.length>1);assert.equal(rows[2].who,'mungchi');
 assert.equal(rows[2].text,'어? 한 명 더 있었어?');
 const other={id:'br_mungchi_discover',source:{kind:'cast',path}};
 assert.throws(()=>parseSource(sourceBlock(raw,other),other,manifest.voices),/not approved/);
 const entry={...e,publish:true,source:{...e.source,fingerprint:fingerprint(block.text)},runtime:{title:'fixture',trigger:'after',priority:0,condition:{kind:'always'}},visuals:rows.map(()=>({background:'camp',actors:[]}))};
 const defs=makeDefinitions({...manifest,entries:[entry]},read,()=>1,()=>{});
 assert.deepEqual(defs[0].data.frames.map(({who,text})=>({who,text})),rows);
});
