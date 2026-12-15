import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
import {VN_POSE_ART} from '../assets/vn-pose-registry.js';
import {poseVisual,resolvePoseArt,VN_STILLS} from '../assets/vn-pose.js';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const read=p=>readFileSync(resolve(root,p));
const delivery=JSON.parse(read('squad/art-concepts/ART-DELIVERY.json'));
const sha=(bytes,algorithm='sha256')=>createHash(algorithm).update(bytes).digest('hex');
test('44 full-body poses have distinct files, matching delivery and source hashes',()=>{
  const keys=['happy','sad','serious','signature'], hashes=new Set();
  assert.equal(Object.keys(VN_POSE_ART).length,11);
  for(const [actor,slots] of Object.entries(VN_POSE_ART)){
    assert.deepEqual(Object.keys(slots).sort(),[...keys].sort());
    for(const key of keys){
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
      assert.equal(bytes.toString('ascii',0,4),'RIFF');
      assert.equal(bytes.toString('ascii',12,16),'VP8X');
      assert.ok(bytes[20]&0x10,'alpha channel');
      assert.equal(bytes.readUIntLE(24,3)+1,asset.file.width);
      assert.equal(bytes.readUIntLE(27,3)+1,asset.file.height);
      assert.ok(!hashes.has(asset.file.sha256),'duplicate image');
      hashes.add(asset.file.sha256);
      const source=asset.review.reviewedSourceRefs[0];
      const sourceSlot=JSON.parse(read(asset.sourceRef.path)).slots[key];
      assert.equal(sha(read(source.path)),sourceSlot.sourceSha256);
    }
  }
  assert.equal(hashes.size,44);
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
  assert.equal(Object.keys(VN_STILLS).length,11);
  for(const [who,still] of Object.entries(VN_STILLS)){
    assert.equal(resolvePoseArt('clean:'+who),still);
    assert.equal(resolvePoseArt('fullbody.'+who+'.vn.normal'),still);
    assert.ok(read('squad/'+still.slice(2)).length);
    for(const expression of ['happy','sad','serious','signature']){
      const key='fullbody.'+who+'.vn.pose.'+expression;
      const v=poseVisual({actors:[{who,art:key}]},{who});
      assert.equal(resolvePoseArt(v.actors[0].art),VN_POSE_ART[who][expression]);
      assert.equal(resolvePoseArt(v.actors[0].fallbackArt),still);
    }
  }
});
