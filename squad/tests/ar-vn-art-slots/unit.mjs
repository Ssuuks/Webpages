import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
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
