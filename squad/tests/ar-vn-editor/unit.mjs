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

import {batchRows,selectBatch,batchDocument,importBatch} from '../../testlab/vn-editor-model.js';
import {localVNProduct} from '../../assets/app/catalog.js';
const items=batchRows(rows,()=>null,worldOf);
const entry=id=>newEntry(defs.find(d=>d.id===id),{});
test('batch follows standard order, unions inside filters and intersects dimensions',()=>{
  assert.deepEqual(selectBatch(items).map(r=>r.id),rows.map(r=>r.id));
  const selected=selectBatch(items,{groups:['main','conditional'],characters:['bori','mungchi'],
    from:{C:1,P:1,L:1},to:{C:1,P:1,L:15}});
  assert.equal(selected.length,12); // 마을 귀환 장면 둘(뭉치·보리) 포함
  assert.equal(selected.reduce((sum,r)=>sum+r.content.frames.length,0),133);
  const c02=selectBatch(items,{from:{C:2}});
  assert.equal(c02.length,58); // 공원 전후 장면과 선택 대화, 합류, 지역 중간 단서 장면 열을 포함한 2장 묶음
  for(const [id,region] of [
    ['br_eutteum_progress_c2_01',2],['br_eutteum_progress_c2_02',3],
    ['br_eutteum_progress_c2_04',4],['br_eutteum_progress_c2_05',5],['br_eutteum_progress_c2_03',6],
  ]){
    assert.equal(c02.find(s=>s.id.endsWith(':'+id))?.P,region);
  }
  assert.ok(c02.some(s=>s.id.endsWith(':prologue2')));
  assert.ok(c02.some(s=>s.id.endsWith(':ending2')));
  assert.equal(c02.find(s=>s.id.endsWith(':c02p06_slot3'))?.P,6); // 첫 침식 수색 준비도 2장 끝에 놓인다
  assert.equal(c02.find(s=>s.id.endsWith(':deulkkak')).P,5);
  assert.throws(()=>selectBatch(items,{from:{L:5},to:{L:4}}));
  const loose=items.find(x=>x.L==null);
  assert.ok(!selectBatch(items,{from:{L:1}}).includes(loose));
  assert.ok(selectBatch(items,{from:{L:1},unplaced:true}).includes(loose));
});
test('AI batch accepts a subset, rejects duplicate, stale and invalid edits without touching input',()=>{
  const draft=emptyDraft(),doc=batchDocument(items.slice(0,2));
  const run=x=>importBatch(x,items,draft,entry,parseVNJSON,()=> 'test');
  assert.equal(run(doc).ids.length,0);
  const updated=clone(doc);
  updated.scenes[0].frames[0].text='새 대본';
  const result=run(updated);
  assert.deepEqual(result.ids,[items[0].id]);
  assert.equal(result.candidate.entries[0].frames[0].frame.text,'새 대본');
  assert.throws(()=>run({...updated,scenes:[updated.scenes[0],updated.scenes[0]]}),/중복/);
  const stale=clone(updated);stale.scenes[1].revision='stale';
  assert.throws(()=>run(stale),/변경된/);
  updated.scenes[1].frames=[];
  assert.throws(()=>run(updated),/최소/);
  assert.deepEqual(draft,emptyDraft());
});
test('blank optional VN properties fall back to existing narration and dialogue',()=>{
  assert.deepEqual(parseVNJSON('[{"who":"cmd","text":"가자","effects":"","type":null},{"type":"narration","text":"눈을 떴다."}]').frames,
    [{who:'cmd',text:'가자'},{who:'narr',type:'narration',text:'눈을 떴다.'}]);
});
test('local presentation changes preserve guards and camp gains, and respect version boundaries',()=>{
  const r=items.find(x=>x.group==='camp'),original=appCatalog.get('narrative-scene',r.id);
  const after=clone(r.content);
  after.frames[0].text='새 대사';
  after.camp.choices[0].gain=999;
  const event={catalog:appCatalog.contentHash,history:[{changes:[{id:r.id,after}]}]};
  const local=localVNProduct(appCatalog,event).get('narrative-scene',r.id);
  assert.equal(local.data.frames[0].text,'새 대사');
  assert.notEqual(original.data.frames[0].text,'새 대사');
  assert.deepEqual(local.data.condition,original.data.condition);
  assert.equal(local.data.camp.choices[0].gain,original.data.camp.choices[0].gain);
  assert.equal(localVNProduct(appCatalog,{...event,catalog:'old'}),appCatalog);
  after.frames[0].options=[{}];assert.throws(()=>localVNProduct(appCatalog,event));
});

test('upper-body framing survives scene and single-cut JSON without changing legacy defaults',()=>{
  const frame={who:'mungchi',text:'가자!',framing:'upper'};
  const json=vnSceneJSON({frames:[frame,{who:'narr',text:'손을 들었다.'}]});
  const {frames}=parseVNJSON(json);
  assert.deepEqual(frames[0],parseVNJSON(JSON.stringify(frame),{single:true}).frames[0]);
  assert.equal(frames[0].framing,'upper');
  assert.equal(frames[1].framing,undefined);
  assert.throws(()=>parseVNJSON(json.replace('upper','bad')),/framing/);
});

import {commitVN} from '../../testlab/vn-github.js';
test('full, thigh and upper are portable solo framings',()=>{
  for(const framing of ['full','thigh','upper']){
    const f={who:'mungchi',text:'출발!',framing};
    assert.deepEqual(parseVNJSON(vnSceneJSON({frames:[f]})).frames[0],f);
  }
});
const sampleRecord={catalog:'12345678',history:[{changes:[{id:'test',before:{frames:[]},after:{frames:[{who:'cmd',text:'출발'}]}}]}]};
test('GitHub save creates a separate branch and sends only the Korean change record',async()=>{
  const calls=[],sha='a'.repeat(40);
  const r=await commitVN(sampleRecord,'github_pat_fixture',async(url,opt)=>{
    assert.ok(url.startsWith('https://api.github.com/repos/Ssuuks/Webpages/'));
    assert.equal(opt.redirect,'error');
    assert.equal(opt.credentials,'omit');
    calls.push(opt.method);
    if(url.endsWith('/heads/vn-editor-history'))return new Response(null,{status:404});
    if(url.endsWith('/heads/main'))return Response.json({object:{sha}});
    const body=JSON.parse(opt.body);
    if(url.endsWith('/git/refs')){
      assert.deepEqual(body,{ref:'refs/heads/vn-editor-history',sha});
      return Response.json({});
    }
    assert.equal(body.branch,'vn-editor-history');
    assert.deepEqual(JSON.parse(Buffer.from(body.content,'base64').toString('utf8')),sampleRecord);
    const path=url.split('/contents/')[1];
    assert.match(path,/^squad\/work\/base-remaster\/vn-inbox\/[a-f0-9]{64}\.json$/);
    return Response.json({commit:{sha},content:{path}});
  });
  assert.equal(r.existing,false);
  assert.deepEqual(calls,['GET','GET','POST','PUT']);
});
test('GitHub save stops on auth errors and never rewrites existing snapshots',async()=>{
  await assert.rejects(commitVN(sampleRecord,'github_pat_fixture',async()=>new Response(null,{status:401})),/401/);
  await assert.rejects(commitVN({},'github_pat_fixture',()=>assert.fail()),/기록/);
  const result=await commitVN(sampleRecord,'github_pat_fixture',async(url,opt)=>{
    assert.equal(opt.method,'GET');
    return Response.json({path:url.split('/contents/')[1]?.split('?')[0],size:Buffer.byteLength(JSON.stringify(sampleRecord,null,2)+'\n')});
  });
  assert.equal(result.existing,true);
});
