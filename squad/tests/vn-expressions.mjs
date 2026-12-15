import test from 'node:test';
import assert from 'node:assert/strict';
import {VN_EXPRESSIONS,expressionOf,expressionKey,expressionPath,expressionVisual} from '../assets/vn-expressions.js';
test('five VN expressions and deterministic fallback',()=>{
  assert.deepEqual(VN_EXPRESSIONS,['normal','happy','sad','serious','signature']);
  assert.equal(expressionOf('unknown'),'normal');
  assert.equal(expressionPath('fox','happy','clean.png'),'clean.png');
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
