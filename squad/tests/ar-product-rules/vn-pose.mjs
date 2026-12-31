import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
import {VN_POSE_ART,VN_UPPER_ART,VN_DIALOGUE_BASE_ART,VN_FULLBODY_ART,VN_BOSS_FORM_ART} from '../../assets/vn-pose-registry.js';
import {poseVisual,resolvePoseArt,VN_STILLS} from '../../assets/vn-pose.js';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../../..');
const read=p=>readFileSync(resolve(root,p));
const delivery=JSON.parse(read('squad/art-concepts/ART-DELIVERY.json'));
const sha=(bytes,algorithm='sha256')=>createHash(algorithm).update(bytes).digest('hex');
// Alpha can be carried by either extended WebP (VP8X) or lossless simple WebP (VP8L).
function assertAlphaWebp(bytes,width,height){
 assert.equal(bytes.toString('ascii',0,4),'RIFF');
 assert.equal(bytes.toString('ascii',8,12),'WEBP');
 const kind=bytes.toString('ascii',12,16);
 if(kind==='VP8L'){
  assert.equal(bytes[20],0x2f);
  const flags=bytes.readUInt32LE(21);
  assert.ok(flags&(1<<28),'alpha channel');
  assert.equal((flags&0x3fff)+1,width);
  assert.equal(((flags>>>14)&0x3fff)+1,height);
 }else{
  assert.equal(kind,'VP8X');
  assert.ok(bytes[20]&0x10,'alpha channel');
  assert.equal(bytes.readUIntLE(24,3)+1,width);
  assert.equal(bytes.readUIntLE(27,3)+1,height);
 }
}

test('44 hero poses and chief serious have distinct files, matching delivery and source hashes',()=>{
  const keys=['happy','sad','serious','signature'], hashes=new Set();
  assert.equal(Object.keys(VN_POSE_ART).length,12);
  for(const [actor,slots] of Object.entries(VN_POSE_ART)){
    const expected=actor==='chief'?['serious']:keys;
    assert.deepEqual(Object.keys(slots).sort(),[...expected].sort());
    for(const key of expected){
      const assetKey='fullbody.'+actor+'.vn.pose.'+key;
      const binding=delivery.bindings.find(x=>x.assetKey===assetKey);
      assert.equal(binding?.status,'APPROVED_ASSET');
      const asset=delivery.assets.find(x=>x.assetId===binding.assetId);
      assert.equal(asset.semantic.actorId,actor);
      assert.equal(asset.semantic.expression,key);
      assert.equal(asset.file.path,'squad/'+slots[key].slice(2));
      const bytes=read(asset.file.path);
      assert.equal(sha(bytes),asset.file.sha256);
      assert.equal(sha(Buffer.concat([Buffer.from('blob '+bytes.length),Buffer.from([0]),bytes]),'sha1'),asset.file.gitBlobSha);
      assertAlphaWebp(bytes,asset.file.width,asset.file.height);
      assert.ok(!hashes.has(asset.file.sha256),'duplicate image');
      hashes.add(asset.file.sha256);
      const source=asset.review.reviewedSourceRefs[0];
      const sourceSlot=JSON.parse(read(asset.sourceRef.path)).slots[key];
      assert.equal(sha(read(source.path)),sourceSlot.sourceSha256);
    }
  }
  assert.equal(hashes.size,45);
});
test('poses follow the speaker and preserve explicit art, motion and CG',()=>{
  const visual={actors:[{who:'mungchi',art:'clean:mungchi'},{who:'bori',art:'clean:bori'}]};
  const v=poseVisual(visual,{who:'mungchi',expression:'happy'});
  assert.equal(v.actors[0].art,'pose:mungchi:happy');
  assert.equal(v.actors[0].fallbackArt,'clean:mungchi');
  assert.equal(v.actors[1].art,'clean:bori');
  assert.equal(visual.actors[0].art,'clean:mungchi');
  assert.equal(poseVisual({cg:'scene',...visual},{who:'mungchi',expression:'happy'}).cg,'scene');
  const motion={actors:[{who:'mungchi',art:'mungchi',motion:'idle'}]};
  assert.deepEqual(poseVisual(motion,{who:'mungchi',expression:'sad'}),motion);
  const tagged={actors:[{who:'bori',art:'fullbody.bori.vn.sad',fallbackArt:'clean:bori'}]};
  assert.equal(poseVisual(tagged,{}).actors[0].art,'pose:bori:sad');
  assert.equal(poseVisual(tagged,{}).actors[0].fallbackArt,'clean:bori');
  assert.deepEqual(poseVisual(visual,{who:'mungchi',expression:'invalid'}),visual);
});

test('every normal and emotional art key resolves through the product resolver',()=>{
  assert.ok(Object.keys(VN_STILLS).length>11);
  assert.ok(!Object.hasOwn(VN_STILLS,'cmd'));
  for(const [who,sourceStill] of Object.entries(VN_STILLS)){
    const still=VN_DIALOGUE_BASE_ART[who]??sourceStill;
    assert.equal(resolvePoseArt('clean:'+who),still);
    assert.equal(resolvePoseArt('fullbody.'+who+'.vn.normal'),still);
    assert.ok(read('squad/'+still.slice(2)).length);
    for(const expression of ['happy','sad','serious','signature']){
      const key='fullbody.'+who+'.vn.pose.'+expression;
      const v=poseVisual({actors:[{who,art:key}]},{who});
      if(VN_POSE_ART[who]?.[expression]){
        assert.equal(resolvePoseArt(v.actors[0].art),VN_POSE_ART[who][expression]);
        assert.equal(resolvePoseArt(v.actors[0].fallbackArt),still);
      }else assert.equal(resolvePoseArt(v.actors[0].art),still);
    }
  }
});

test('approved NPC and boss portraits resolve, ship, and keep form separate from emotion',()=>{
 const npc=JSON.parse(read('squad/art-concepts/br-character/ap-npc-manifest.json'));
 const bosses=JSON.parse(read('squad/art-concepts/br-character/ap-boss-vn-manifest.json'));
 const bindings=new Map(delivery.bindings.map(x=>[x.assetKey,x]));
 const shipped=read('squad/sw.js').toString('utf8');
 for(const item of npc.assets){
  if(item.characterId==='cmd')continue;
  const key='fullbody.'+item.characterId+'.vn.base',path='./'+item.path.replace(/^squad\//,'');
  const binding=bindings.get(key),asset=delivery.assets.find(x=>x.assetId===binding?.assetId),bytes=read(item.path);
  assert.equal(binding?.status,'APPROVED_ASSET');assert.equal(asset?.file.path,item.path);
  assert.equal(VN_FULLBODY_ART[item.characterId],path);assert.equal(sha(bytes),item.sha256);
  assert.ok(shipped.includes("'"+path+"'"),item.characterId+' offline shell');
 }
 assert.ok(!Object.hasOwn(VN_FULLBODY_ART,'cmd'));
 assert.ok(!shipped.includes("'./"+npc.assets.find(x=>x.characterId==='cmd').path.replace(/^squad\//,'')+"'"));
 assert.equal(bosses.mapping.length,12);
 for(const item of bosses.mapping){
  const path='./'+item.path.replace(/^squad\//,''),record=bosses.assets.find(x=>x.artKey===item.artKey),binding=bindings.get(item.artKey);
  const asset=delivery.assets.find(x=>x.assetId===binding?.assetId),bytes=read(item.path);
  assert.ok(record,item.artKey);assert.equal(record.path,item.path);assert.equal(record.actorId,item.actorId);
  assert.equal(binding?.status,'APPROVED_ASSET');assert.equal(asset?.file.path,item.path);
  assert.equal(sha(bytes),record.sha256);assert.ok(shipped.includes("'"+path+"'"),item.artKey+' offline shell');
  assert.equal(resolvePoseArt(item.artKey),VN_BOSS_FORM_ART[item.actorId][item.form]);
 }
 for(const [actor,forms] of Object.entries(VN_BOSS_FORM_ART)){
  assert.equal(resolvePoseArt('fullbody.'+actor+'.vn.general'),forms.general);
  assert.equal(resolvePoseArt('fullbody.'+actor+'.vn.king'),forms.king);
  assert.equal(VN_STILLS[actor],forms.general);
  const final=poseVisual({actors:[{who:actor,art:'fullbody.'+actor+'.vn.king'}]},{who:actor,expression:'happy'});
  assert.equal(final.actors[0].art,'fullbody.'+actor+'.vn.king');
 }
});

test('Moru V07 is the join and VN neutral, mood fallback, and combat face family', async()=>{
  const {JOIN_ART}=await import('../../assets/join-art.js');
  const still=JOIN_ART.fox.still;
  assert.match(still,/moru-fullbody-sol-v07-transparent\.png$/);
  assert.equal(VN_STILLS.fox,still);
  const sw=read('squad/sw.js').toString('utf8');
  assert.ok(sw.includes("'"+still+"'"),'V07 neutral is available offline');
  const pose=poseVisual({actors:[{who:'fox',art:'pose:fox:serious'}]}, {}).actors[0];
  assert.equal(resolvePoseArt(pose.art),VN_POSE_ART.fox.serious);
  assert.equal(resolvePoseArt(pose.fallbackArt),still);
  // main.js names product pictures by key; the generated map turns the key into the file.
  const key=/"fox": productImage\('([^']+)'\)/.exec(read('squad/assets/main.js').toString('utf8'))?.[1];
  assert.ok(read('squad/assets/product-image-art.generated.js').toString('utf8').includes(`"${key}": "${VN_POSE_ART.fox.serious}"`),'combat face');
  assert.ok(read('squad/tools/bt-cutins.py').toString('utf8').includes(still.split('/').pop()));
  const cutin=delivery.assets.find(x=>x.assetId.startsWith('product.battle.cutin.fox.'));
  assert.equal(sha(read(cutin.file.path)),cutin.file.sha256);
});

test('Mungchi VN has a normalized neutral and four poses, while join and portrait crop keep the original',async()=>{
 const {JOIN_ART}=await import('../../assets/join-art.js');
 const m=JSON.parse(read('squad/art-concepts/br-character/mungchi/vn-pose-manifest.json'));
 const d=m.normal.vnDerived;
 assert.equal(VN_STILLS.mungchi,JOIN_ART.mungchi.still);
 assert.equal(sha(read(m.normal.path)),m.normal.sha256);
 assert.equal(resolvePoseArt('mungchi'),VN_DIALOGUE_BASE_ART.mungchi);
 assert.equal(resolvePoseArt('fullbody.mungchi.vn.base'),VN_DIALOGUE_BASE_ART.mungchi);
 assert.equal(sha(read(d.path)),d.sha256);
 const ship=read('squad/sw.js').toString();
 for(const s of [d,...Object.values(m.slots)]){
  assert.deepEqual(s.dimensions,[1024,1536]);
  assert.ok(ship.includes("'./"+s.path.slice(6)+"'"));
 }
 for(const s of Object.values(m.slots)){
  assert.equal(s.normalizedFrom.scale,d.scale);
  assert.deepEqual(s.normalizedFrom.offset,d.offset);
  assert.equal(sha(read(s.normalizedFrom.path)),s.normalizedFrom.sha256);
 }
});

test('Bangul, Iseul and Yeongcha use new static VN-only proportion sets, keeping join art and original sources',async()=>{
 const {JOIN_ART}=await import('../../assets/join-art.js');
 const limits={penguin:[1390,1470],sprite:[1360,1460],newt:[1470,1520]};
 const ship=read('squad/sw.js').toString();
 for(const [actor,[min,max]] of Object.entries(limits)){
  const m=JSON.parse(read('squad/art-concepts/br-character/'+actor+'/vn-pose-manifest.json'));
  const base=m.normal.vnDerived;
  assert.equal(VN_STILLS[actor],JOIN_ART[actor].still);
  assert.equal(sha(read(m.normal.path)),m.normal.sha256);
  assert.equal(resolvePoseArt('clean:'+actor),VN_DIALOGUE_BASE_ART[actor]);
  for(const [expression,s] of [['base',base],...Object.entries(m.slots)]){
   const path='./'+s.path.slice(6), bytes=read(s.path);
   assert.equal(sha(bytes),s.sha256);
   assert.equal(sha(read(s.sourcePath)),s.sourceSha256);
   assert.deepEqual(s.dimensions,[1024,1536]);
   assertAlphaWebp(bytes,1024,1536);
   assert.match(s.generatedPngSha256,/^[0-9a-f]{64}$/);
   const [x0,y0,x1,y1]=s.opaqueBoundsAlpha128;
   assert.ok(x0>0&&y0>0&&x1<1024&&y1<1536);
   assert.ok(y1-y0>=min&&y1-y0<max);
   assert.equal(s.anchor.y,y1-1);
   assert.ok(ship.includes("'"+path+"'"));
   const binding=delivery.bindings.find(x=>x.assetKey===s.assetKey);
   const asset=delivery.assets.find(x=>x.assetId===binding.assetId);
   assert.equal(asset.file.path,s.path);
   assert.equal(asset.file.sha256,s.sha256);
   if(expression==='base')assert.equal(path,VN_DIALOGUE_BASE_ART[actor]);
   else{
    assert.equal(path,VN_POSE_ART[actor][expression]);
    assert.equal(sha(read(s.referencePose.path)),s.referencePose.sha256);
   }
  }
 }
});

test('chief serious resolves independently and is staged only in the grave C02 scenes',async()=>{
 const p=VN_POSE_ART.chief.serious;
 const base=VN_FULLBODY_ART.chief;
 const actor=poseVisual({actors:[{who:'chief',art:'clean:chief'}]},{who:'chief',expression:'serious'}).actors[0];
 assert.equal(resolvePoseArt(actor.art),p);
 assert.equal(resolvePoseArt(actor.fallbackArt),base);
 assert.equal(resolvePoseArt('fullbody.chief.vn.pose.happy'),base);
 assert.ok(read('squad/sw.js').toString().includes(p));
 const {C02_PREVIEW_REGIONS}=await import('../../assets/catalog/c02-vn.generated.js');
 const grave=new Set();
 for(const s of C02_PREVIEW_REGIONS.flatMap(r=>r.scenes))for(const f of s.frames)
  for(const a of f.visual.actors??[])if(a.who==='chief'){assert.equal(a.expression,'serious',s.id);grave.add(s.id);}
 assert.deepEqual([...grave].sort(),['c02p05_depart','c02p06_slot2','chief56','ending2','parade']);
});

test('Kongi ships as a small standee, only where the text has her awake, and keeps the canon original out of the product',async()=>{
 const sw=read('squad/sw.js').toString();
 const canon=JSON.parse(read('squad/art-concepts/br-character/kongi/canon-manifest.json')).asset;
 assert.equal(sha(read(canon.path)),canon.sha256);
 assertAlphaWebp(read(canon.path),...canon.dimensions);
 assert.ok(!sw.includes(canon.path.slice(6)));
 const m=JSON.parse(read('squad/art-concepts/br-character/kongi/vn-pose-manifest.json')),s=m.normal.vnDerived;
 const path='./'+s.path.slice(6),bytes=read(s.path);
 assert.equal(sha(bytes),s.sha256);
 assert.equal(sha(read(s.sourcePath)),s.sourceSha256);
 assertAlphaWebp(bytes,1024,1536);
 assert.equal(resolvePoseArt('kongi'),path);
 assert.ok(sw.includes("'"+path+"'"));
 assert.ok(!Object.hasOwn(VN_POSE_ART,'kongi'));
 // she never speaks: the player keys listener dimming on the speaker name, so she has none
 const {WHO}=await import('../../assets/story.js');
 assert.ok(!WHO.kongi);
 assert.match(read('squad/assets/vn-player.js').toString(),/vn-listening'.*safeName\(img\.dataset\.actor\)/);
 const binding=delivery.bindings.find(x=>x.assetKey===s.assetKey);
 assert.equal(binding?.status,'APPROVED_ASSET');
 assert.equal(delivery.assets.find(x=>x.assetId===binding.assetId)?.file.sha256,s.sha256);
 const {C02_PREVIEW_REGIONS}=await import('../../assets/catalog/c02-vn.generated.js');
 const seen=new Set();
 for(const scene of C02_PREVIEW_REGIONS.flatMap(r=>r.scenes))for(const f of scene.frames){
  if(!(f.visual.actors??[]).some(a=>a.who==='kongi'))continue;
  seen.add(scene.id);
  // a close shot is scaled for people and would push her off screen
  assert.ok(!f.framing,scene.id);
 }
 assert.deepEqual([...seen].sort(),['c02p03_kong','c02p03_tail','c02p06_bite']);
});


test('55 separately generated solo upper portraits are distinct, approved, and exported',()=>{
 const actors=['bori','cat','click','eutteum','fox','mungchi','nabi','newt','penguin','puppy','sprite'];
 assert.deepEqual(Object.keys(VN_UPPER_ART).sort(),actors);
 const sw=read('squad/sw.js').toString('utf8'), hashes=new Set();
 for(const who of actors){
  const set=VN_UPPER_ART[who], moods=['base','happy','sad','serious','signature'];
  assert.deepEqual(Object.keys(set).sort(),moods);
  for(const exp of moods){
   const key='fullbody.'+who+'.vn.upper.'+exp;
   const binding=delivery.bindings.find(x=>x.assetKey===key);
   assert.equal(binding?.status,'APPROVED_ASSET');
   const asset=delivery.assets.find(x=>x.assetId===binding.assetId);
   assert.equal(asset.semantic.variant,'vn-upper');
   assert.equal(asset.semantic.actorId,who);
   assert.equal(asset.semantic.expression,exp);
   assert.equal(asset.file.path,'squad/'+set[exp].slice(2));
   const m=JSON.parse(read(asset.sourceRef.path)).upperSlots[exp], bytes=read(asset.file.path);
   assert.equal(m.sha256,sha(bytes));assert.equal(asset.file.sha256,m.sha256);
   assert.equal(sha(read(m.sourcePath)),m.sourceSha256);
   assert.equal(sha(Buffer.concat([Buffer.from('blob '+bytes.length),Buffer.from([0]),bytes]),'sha1'),asset.file.gitBlobSha);
   assertAlphaWebp(bytes,asset.file.width,asset.file.height);
   assert.ok(asset.file.width>=1024&&asset.file.width===asset.file.height);
   assert.match(m.originalPngSha256,/^[a-f0-9]{64}$/);
   assert.ok(!hashes.has(m.sha256));hashes.add(m.sha256);
   assert.ok(sw.includes("'"+set[exp]+"'"));
   assert.ok(delivery.runtimeImages.some(x=>x.source==='delivery:'+asset.assetId));
   assert.equal(resolvePoseArt('upper:'+who+':'+exp),set[exp]);
   const original={who,slot:'center',art:'clean:'+who};
   const visual={background:'camp',actors:[original]};
   const frame={who,expression:exp==='base'?'normal':exp};
   const normal=poseVisual(visual,frame);
   const upper=poseVisual(visual,{...frame,framing:'upper'});
   assert.equal(upper.actors[0].art,'upper:'+who+':'+exp);
   assert.equal(upper.actors[0].fallbackArt,normal.actors[0].art);
   for(const framing of ['full','thigh'])assert.deepEqual(poseVisual(visual,{...frame,framing}),normal);
   assert.deepEqual(poseVisual({...visual,cg:'cg'},{...frame,framing:'upper'}),{...visual,cg:'cg'});
   const withMotion={actors:[{...original,motion:'idle'}]};
   assert.deepEqual(poseVisual(withMotion,{...frame,framing:'upper'}),withMotion);
  }
 }
 assert.equal(hashes.size,55);
 assert.equal(resolvePoseArt('upper:cmd:base'),null);
 const pair={actors:[{who:'nabi',art:'clean:nabi',slot:'left'},{who:'click',art:'clean:click',slot:'right'}]};
 assert.deepEqual(poseVisual(pair,{who:'nabi',expression:'happy',framing:'upper'}),poseVisual(pair,{who:'nabi',expression:'happy'}));
 const explicit={actors:[{who:'nabi',art:'fullbody.nabi.vn.pose.sad',slot:'center'}]};
 assert.equal(poseVisual(explicit,{who:'nabi',framing:'upper'}).actors[0].art,'upper:nabi:sad');
 const other={actors:[{who:'nabi',art:'some-explicit-cg',slot:'center'}]};
 assert.deepEqual(poseVisual(other,{who:'nabi',framing:'upper'}),other);
});


test('Puppy VN presentation keeps the approved fullbody and join originals and scales all five fullbody slots consistently', async()=>{
 const {JOIN_ART}=await import('../../assets/join-art.js');
 const manifest=JSON.parse(read('squad/art-concepts/br-character/puppy/vn-pose-manifest.json'));
 const {normal,slots}=manifest;
 assert.equal(sha(read(normal.path)),normal.sha256);
 assert.equal(normal.vnDerived.scale,.96);
 assert.equal(normal.vnDerived.sourcePath,normal.path);
 assert.equal(sha(read(normal.vnDerived.path)),normal.vnDerived.sha256);
 assert.equal(VN_DIALOGUE_BASE_ART.puppy,'./'+normal.vnDerived.path.slice(6));
 assert.equal(JOIN_ART.puppy.still,'./'+normal.path.slice(6));
 for(const [pose,slot] of Object.entries(slots)){
  assert.equal(slot.normalizedFrom.scale,.96);
  assert.equal(sha(read(slot.normalizedFrom.path)),slot.normalizedFrom.sha256);
  assert.equal(VN_POSE_ART.puppy[pose],'./'+slot.path.slice(6));
  assert.deepEqual(slot.dimensions,[1024,1536]);
 }
});

test('standing height carries into thigh crops and leaning portraits stay shorter',async()=>{
  const {vnPortraitScale:scale}=await import('../../assets/vn-player.js');
  for(const id of Object.keys(VN_UPPER_ART)){
    assert.equal(scale(id),scale('fullbody.'+id+'.vn.normal'));
    for(const mood of Object.keys(VN_UPPER_ART[id])){
      const full=scale('fullbody.'+id+'.vn.'+mood);
      assert.ok(full>0 && full<=1);
      assert.equal(scale('pose:'+id+':'+mood),full);
      assert.ok(scale('upper:'+id+':'+mood)<=1);
    }
  }
  for(const id of ['bori','penguin','sprite']){
    assert.ok(scale('pose:'+id+':signature')<scale('clean:'+id));
    assert.ok(scale('upper:'+id+':signature')<scale('upper:'+id+':base'));
  }
  assert.equal(scale('fullbody.urak.vn.king'),1);
  assert.equal(scale('fullbody.fox.vn.human'),1);
});

test('native close-ups keep a comparable apparent eye spacing across the cast',async()=>{
  const {vnPortraitScale:scale}=await import('../../assets/vn-player.js');
  // Approximate pupil distances in the base upper art at scale 1, measured
  // on a 360x640 stage at 0.65 output scale. Recheck when replacing artwork.
  const distances={fox:28,newt:32,nabi:31,mungchi:32,eutteum:34,bori:32,
    click:31,cat:36,penguin:29,puppy:37,sprite:31};
  assert.deepEqual(Object.keys(distances).sort(),Object.keys(VN_UPPER_ART).sort());
  const widths=Object.entries(distances).map(([id,d])=>d*scale('upper:'+id+':base'));
  assert.ok(Math.max(...widths)/Math.min(...widths)<1.23);
  assert.ok(scale('puppy')>scale('eutteum'));
  // Eye-to-floor spans in the default art at scale 1 (360×640 stage).
  const eyes={fox:482,cat:483,puppy:458};
  const height=id=>eyes[id]*scale(id);
  assert.ok(height('fox')>height('cat') && height('cat')>height('puppy'));
});
