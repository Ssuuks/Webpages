import test from 'node:test';
import assert from 'node:assert/strict';
import {appCatalog} from '../../assets/app/catalog.js';
import {C1_LEVELS,RAID_AT,worldOf} from '../../assets/c1.js';
import {timeline,newEntry,changed,status,preview,emptyDraft,mergeDraft,validateDraft,clone,placementOf,proposedDefinition} from '../../testlab/vn-editor-model.js';
const defs=appCatalog.list('narrative-scene');
const rows=timeline(defs,appCatalog.list('mate'),{lastLevel:C1_LEVELS,raidAt:RAID_AT,worldOf});
test('discover every product scene once, fixed progression and current roster anchors',()=>{
  assert.equal(rows.length,defs.length);assert.equal(new Set(rows.map(r=>r.id)).size,defs.length);
  const main=rows.filter(r=>r.group==='main');assert.equal(main[0].id,'narrative-scene:prologue');
  for(let i=1;i<main.length;i++)assert.ok(main[i-1].L<=main[i].L);
  for(const r of main.filter(x=>x.event?.startsWith('join:'))){const mate=appCatalog.get('mate','mate:'+r.character);assert.equal(r.L,mate.data.joinAt);assert.equal(r.phase,3);}
  assert.equal(rows.find(r=>r.id==='narrative-scene:join_bori').group,'conditional');
  assert.equal(rows.find(r=>r.id==='narrative-scene:br_p02_chief').group,'conditional');
  assert.ok(main.some(r=>r.def.data.trigger==='ending'));
});
test('draft never changes frozen catalog; conflict detected and preview isolated',()=>{
  const def=defs[0],entry=newEntry(def,{product:'test',catalogHash:appCatalog.contentHash});
  assert.equal(changed(entry),false);const original=def.data.frames[0].text;
  entry.frames[0].frame.text='검수 수정';assert.equal(changed(entry),true);
  assert.equal(preview(def,entry).frames[0].text,'검수 수정');assert.equal(def.data.frames[0].text,original);
  const newer=clone(def);newer.data.frames[0].text='다른 수정';
  assert.equal(status(entry,newer),'conflict');assert.equal(preview(newer,entry).frames[0].text,'다른 수정');
  newer.data.frames[0].text='검수 수정';assert.equal(status(entry,newer),'reflected');
});
test('frame identities survive reorder and deletion, import merge rejects conflicting entries',()=>{
  const def=defs.find(d=>d.data.frames.length>=2),e=newEntry(def,{product:'test',catalogHash:'abc'});
  const key=e.frames[0].key;e.frames.reverse();assert.equal(e.frames.at(-1).key,key);
  e.frames.push({key:'nnew',frame:clone(e.frames[0].frame)});
  const a=emptyDraft();a.entries.push(e);
  const b=validateDraft(JSON.parse(JSON.stringify(a)));assert.deepEqual(mergeDraft(a,b),a);
  b.entries[0].frames[0].frame.text='conflicting';assert.throws(()=>mergeDraft(a,b),/충돌/);
  assert.throws(()=>validateDraft({...a,entries:[{...e,frames:[]}]}));
});

test('placement edit is a proposal only; invalid imported frame key is rejected',()=>{
  const def=defs[0],e=newEntry(def,{product:'test',catalogHash:'abc'}),draft=emptyDraft();draft.entries.push(e);
  e.placement={...placementOf(def.data),priority:def.data.priority+1};assert.equal(changed(e),true);assert.equal(proposedDefinition(e).priority,def.data.priority+1);assert.equal(status(e,def),'pending');
  const invalid=clone(draft);invalid.entries[0].frames[0].key='b999999';assert.throws(()=>validateDraft(invalid));
  assert.deepEqual(validateDraft(draft),draft);
});

import {parseVNJSON,vnSceneJSON} from '../../assets/catalog/narrative-data.js';
import {replaceVNContent} from '../../testlab/vn-editor-model.js';

test('all catalog VN content round-trips as JSON, separate from progression',()=>{
  for(const def of defs){
    const json=vnSceneJSON(def.data),scene=parseVNJSON(json);
    assert.deepEqual(scene,JSON.parse(json));
    assert.deepEqual(scene.frames,clone(def.data.frames));
    assert.deepEqual(scene.camp??null,clone(def.data.camp??null));
    assert.ok(!('condition' in scene));
    const entry=newEntry(def,{});
    assert.equal(changed(replaceVNContent(entry,scene,null,()=>assert.fail())),false);
  }
});
test('JSON single cut and scene reorder retain row IDs and do not mutate the original',()=>{
  const d=defs.find(x=>x.id.endsWith(':p01_boss')),e=newEntry(d,{});
  const clip=parseVNJSON('{"speaker":"지휘관","text":"출발."}',{single:true,resolveSpeaker:x=>x==='지휘관'?'cmd':x});
  const next=replaceVNContent(e,clip,'b1');
  assert.equal(next.frames[1].frame.who,'cmd');
  assert.equal(changed(e),false);
  const frames=[d.data.frames[1],{who:'narr',text:'새 컷'},d.data.frames[0],...d.data.frames.slice(2)];
  const moved=replaceVNContent(e,parseVNJSON(JSON.stringify(frames)),null,()=> 'new');
  assert.deepEqual(moved.frames.slice(0,3).map(x=>x.key),['b1','nnew','b0']);
});
test('invalid JSON and execution metadata cannot replace VN cuts',()=>{
  for(const s of ['{','[]','{"frames":[{"who":"cmd","text":"."}],"trigger":"after"}','[{"who":"cmd","text":"x","effects":[{"type":"invalid"}]}]','[{"type":"dialogue","who":"narr","text":"."}]'])assert.throws(()=>parseVNJSON(s));
});
