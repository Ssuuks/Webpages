import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {SLOTS,readySlots,slotAssetKey,slotBeats,slotPath,applySlots} from '../../tools/lib/vn-art-slots.mjs';
import {imageInfo,problems} from '../../tools/vn-art-slots.mjs';
import {productNarrativeDefinitions} from '../../assets/catalog/narrative-product.js';
import {C02_PREVIEW_REGIONS} from '../../assets/catalog/c02-vn.generated.js';
import {resolvePoseArt} from '../../assets/vn-pose.js';
const root=fileURLToPath(new URL('../../',import.meta.url));
const scenes=new Map([...productNarrativeDefinitions().map(d=>[d.id.slice('narrative-scene:'.length),d.data.frames]),
  ...C02_PREVIEW_REGIONS.flatMap(r=>r.scenes.map(s=>[s.id,s.frames]))]);
const each=fn=>{for(const slot of SLOTS)for(const place of slot.place){const frames=scenes.get(place.scene);assert.ok(frames,place.scene);fn(slot,place,frames);}};

test('every reserved picture has a unique place in the shipped scenes',()=>{
  assert.deepEqual(SLOTS.map(s=>s.no),SLOTS.map((_,i)=>i+1));
  assert.equal(new Set(SLOTS.map(slotPath)).size,SLOTS.length);
  assert.equal(new Set(SLOTS.map(slotAssetKey)).size,SLOTS.length);
  const used=new Map();
  each((slot,place,frames)=>{for(const i of slotBeats(place,frames)){const key=place.scene+':'+i;assert.ok(!used.has(key),key);used.set(key,slot.no);}});
});
test('a missing picture leaves the scene alone and a delivered one is shown on its lines only',()=>{
  const ready=readySlots();
  each((slot,place,frames)=>{
    const beats=slotBeats(place,frames), shown=f=>slot.kind==='background'?f.visual.background===slot.key:slot.kind==='cg'?f.visual.cg===slot.key:
      f.visual.actors?.some(a=>a.art===slotAssetKey(slot));
    if(ready.includes(slot)){assert.ok(existsSync(root+slotPath(slot)));assert.ok(beats.every(i=>shown(frames[i])),slot.title);}
    else assert.ok(!frames.some(shown),slot.title);
    const next=applySlots(place.scene,frames,[slot]);
    assert.deepEqual(next.flatMap((f,i)=>shown(f)?[i]:[]),beats);
    assert.deepEqual(next.map(({who,text,effects})=>({who,text,effects})),frames.map(({who,text,effects})=>({who,text,effects})));
    if(slot.kind==='cg')assert.ok(beats.every(i=>!next[i].visual.actors));
  });
});
test('picture checks reject the wrong shape, format and missing transparency',()=>{
  const png=(w,h,type)=>{const b=Buffer.alloc(33);b.writeUInt32BE(0x89504e47,0);b.writeUInt32BE(w,16);b.writeUInt32BE(h,20);b[25]=type;return b;};
  const webp=(w,h)=>{const b=Buffer.alloc(40);b.write('RIFF',0);b.write('WEBPVP8 ',8);b.writeUInt16LE(w,26);b.writeUInt16LE(h,28);return b;};
  const by=kind=>SLOTS.find(s=>s.kind===kind);
  assert.deepEqual(imageInfo(webp(1672,941)),{type:'webp',width:1672,height:941,alpha:false});
  for(const [kind,good,bad] of [['background',webp(1672,941),webp(900,1600)],['background',webp(1536,864),png(1672,941,2)],['cg',webp(900,1600),webp(1024,1536)],
    ['cg',webp(864,1536),webp(450,800)],['human',png(1024,1536,6),png(1024,1536,2)]]){
    assert.deepEqual(problems(by(kind),good),[],kind);assert.ok(problems(by(kind),bad).length,kind);
  }
});
test('an unregistered person form resolves to nothing instead of the boss',()=>{
  const slot=SLOTS.find(s=>s.kind==='human'), art=resolvePoseArt(slotAssetKey(slot));
  assert.equal(art,readySlots().includes(slot)?'./'+slotPath(slot):null);
});

test('approved power-restoration and shutdown CGs occupy the witnessed beats only',()=>{
  const ledger=JSON.parse(readFileSync(root+'art-concepts/ART-DELIVERY.json','utf8'));
  const manifest=JSON.parse(readFileSync(root+'art-concepts/review-773/manifest.json','utf8'));
  const sw=readFileSync(root+'sw.js','utf8');
  const cases=[
    ['dawn1_5','c01-p05-wheel-power','wheel',[25,26,27,28],'town-lit',26,'brightness'],
    ['c02p04_evidence','c02-p04-breaker-shutdown','breaker',[1,2,3,4],'p05-control',2,'fade'],
  ];
  for(const [scene,key,candidate,beats,bg,effectAt,effect] of cases){
    const frames=scenes.get(scene),slot=SLOTS.find(s=>s.key===key);
    assert.ok(readySlots().includes(slot),key);
    assert.deepEqual(slotBeats(slot.place[0],frames),beats,key);
    assert.deepEqual(frames.flatMap((f,i)=>f.visual.cg===key?[i]:[]),beats,key);
    for(const i of beats){assert.deepEqual(frames[i].visual,{background:bg,cg:key},key);assert.ok(!frames[i].framing,key);}
    assert.ok(frames[effectAt].effects.some(e=>e.type===effect),key);
    assert.ok(frames[beats[0]-1].visual.cg!==key && frames[beats.at(-1)+1].visual.cg!==key,key);
    const binding=ledger.bindings.find(x=>x.assetKey===slotAssetKey(slot));
    assert.equal(binding.status,'APPROVED_ASSET');
    assert.equal(binding.visibilityRef,'scene:'+scene);
    const asset=ledger.assets.find(x=>x.assetId===binding.assetId);
    const source=manifest.records.find(x=>x.id===candidate);
    const bytes=readFileSync(root+slotPath(slot));
    assert.deepEqual([asset.file.width,asset.file.height],[900,1600]);
    assert.equal(asset.file.sha256,createHash('sha256').update(bytes).digest('hex'));
    assert.equal(asset.file.sha256,source.webp.sha256);
    const id='product.assets.town.story-'+key;
    assert.equal(ledger.runtimeImages.find(x=>x.id===id).source,'delivery:'+asset.assetId);
    assert.ok(sw.includes("'./"+slotPath(slot)+"'"));
  }
  assert.ok(!ledger.bindings.some(x=>x.assetKey==='background.vn.c02-town-memorial'),'plaza proposal stays unapproved');
});

test('approved farewell CGs preserve the name-call actors, count and center broadcast',()=>{
  const frames=scenes.get('ending2');
  const windows=[
    ['broadcast',[14,15,16,17]],['lights',[18,21]],['farewell',[28,29,30,31,32]],['mask',[35,39,40]],
  ];
  const ledger=JSON.parse(readFileSync(root+'art-concepts/ART-DELIVERY.json','utf8'));
  const manifest=JSON.parse(readFileSync(root+'art-concepts/review-806/manifest.json','utf8'));
  const sw=readFileSync(root+'sw.js','utf8');
  for(const [name,beats] of windows){
    const key='c02-p06-'+name, slot=SLOTS.find(s=>s.key===key);
    assert.ok(readySlots().includes(slot),key);
    assert.deepEqual(slotBeats(slot.place[0],frames),beats,key);
    assert.deepEqual(frames.flatMap((f,i)=>f.visual.cg===key?[i]:[]),beats,key);
    const bytes=readFileSync(root+slotPath(slot));
    assert.deepEqual(problems(slot,bytes),[]);
    assert.ok(sw.includes("'./"+slotPath(slot)+"'"));
    if(name!=='farewell'){
      const hash=createHash('sha256').update(bytes).digest('hex');
      const binding=ledger.bindings.find(b=>b.assetKey===slotAssetKey(slot));
      const asset=ledger.assets.find(a=>a.assetId===binding.assetId);
      assert.equal(binding.approvalRef,'https://github.com/Ssuuks/Webpages/pull/806');
      assert.equal(asset.review.adoption,'APPROVED');
      assert.equal(asset.file.sha256,hash);
      assert.equal(manifest.records.find(r=>r.id===name).webp.sha256,hash);
      assert.ok(sw.includes("['./"+slotPath(slot)+"', '"+hash.slice(0,16)+"']"));
    }
  }
  for(const i of [19,20]){
    assert.deepEqual(frames[i].visual.actors.map(a=>a.who),['chief','sprite']);
    assert.ok(!frames[i].visual.cg);
  }
  assert.equal(frames[22].type,'center_text');
  assert.equal(frames[22].text,'1, 2, 3… 41');
  assert.ok(frames[34].effects.some(e=>e.type==='fade'));
  for(const i of [36,37,38]){
    assert.equal(frames[i].type,'center_text');
    assert.ok(!frames[i].visual.cg);
  }
  assert.equal(frames[41].visual.background,'c02-p06-exit-morning');
});
