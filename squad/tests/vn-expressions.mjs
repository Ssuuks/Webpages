import test from 'node:test';
import assert from 'node:assert/strict';
import {VN_EXPRESSIONS,expressionOf,expressionKey,expressionPath,expressionVisual} from '../assets/vn-expressions.js';
test('five VN expressions and deterministic fallback',()=>{
  assert.deepEqual(VN_EXPRESSIONS,['normal','happy','sad','serious','signature']);
  assert.equal(expressionOf('unknown'),'normal');
  assert.equal(expressionPath('fox','unknown','clean.png',{}),'clean.png');
  assert.equal(expressionPath('fox','happy','clean.png',{'fullbody.fox.vn.happy':'happy.webp'}),'happy.webp');
});
test('speaker only, explicit listener, motion and CG intact',()=>{
  const visual={actors:[{who:'fox',art:'clean:fox',slot:'left'},{who:'bori',art:'clean:bori',slot:'right'}]};
  const v=expressionVisual(visual,{who:'fox',expression:'serious'});
  assert.equal(v.actors[0].art,expressionKey('fox','serious'));
  assert.equal(v.actors[0].fallbackArt,'clean:fox');
  assert.equal(v.actors[1].art,'clean:bori');
  assert.equal(visual.actors[0].art,'clean:fox');
  const explicit={actors:[{who:'bori',art:'clean:bori',expression:'signature'}]};
  assert.equal(expressionVisual(explicit,{who:'fox'}).actors[0].art,'fullbody.bori.vn.signature');
  const motion={actors:[{who:'fox',art:'clean:fox',motion:'motion'}]};
  assert.deepEqual(expressionVisual(motion,{who:'fox',expression:'happy'}),motion);
  const cg={cg:'art'};
  assert.equal(expressionVisual(cg,{who:'fox',expression:'sad'}),cg);
});

import {readFileSync, existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {VN_EXPRESSION_ART} from '../assets/vn-expressions.js';
test('all delivered VN expressions resolve to distinct verified files',()=>{
  const delivery=JSON.parse(readFileSync(new URL('../art-concepts/ART-DELIVERY.json',import.meta.url),'utf8'));
  const actors=['mungchi','fox','bori','nabi','penguin','cat','sprite','newt','puppy','eutteum','click'];
  const paths=new Set();
  for(const actor of actors)for(const expr of ['happy','sad','serious','signature']){
    const key=expressionKey(actor,expr), path=VN_EXPRESSION_ART[key];
    assert.ok(path, key); assert.ok(!paths.has(path),path); paths.add(path);
    const url=new URL('../'+path.replace(/^\.\//,''),import.meta.url);assert.ok(existsSync(url),path);
    const binding=delivery.bindings.find(b=>b.assetKey===key);assert.equal(binding?.status,'APPROVED_ASSET',key);
    const asset=delivery.assets.find(a=>a.assetId===binding.assetId);assert.equal(asset?.semantic?.expression,expr);
    const bytes=readFileSync(url);assert.equal(bytes.length,asset.file.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),asset.file.sha256);
  }
  assert.equal(paths.size,44);
});

import {VN_CLEAN_ART} from '../assets/vn-expressions.js';
test('normal portraits match the adopted source and remain available for fallback',()=>{
  const delivery=JSON.parse(readFileSync(new URL('../art-concepts/ART-DELIVERY.json',import.meta.url),'utf8'));
  assert.equal(Object.keys(VN_CLEAN_ART).length,11);
  for(const [actor,path] of Object.entries(VN_CLEAN_ART)){
    const key=expressionKey(actor,'normal');
    assert.equal(expressionPath(actor,'normal',null),null);
    const binding=delivery.bindings.find(b=>b.assetKey===key);
    const asset=delivery.assets.find(a=>a.assetId===binding?.assetId);
    assert.equal(asset?.file.path,'squad/'+path.replace(/^\.\//,''),actor);
    const bytes=readFileSync(new URL('../'+path.replace(/^\.\//,''),import.meta.url));
    assert.equal(createHash('sha256').update(bytes).digest('hex'),asset.file.sha256,actor);
  }
});
