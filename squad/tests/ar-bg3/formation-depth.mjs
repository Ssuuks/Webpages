import test from 'node:test';
import assert from 'node:assert/strict';
import {bg3FormationDepthScale,bg3FormationFootY} from '../../assets/render.js';

test('native foot depth stays within the bottom HUD clearance', () => {
  assert.equal(bg3FormationDepthScale(230,242,280),3.8);
  const scale = bg3FormationDepthScale(230,242,263);
  assert.equal(scale,2.75);
  assert.equal(230+(242-230)*scale,263);
});
test('small viewports and absent rows do not shrink the old layout', () => {
  assert.equal(bg3FormationDepthScale(230,242,240),1);
  assert.equal(bg3FormationDepthScale(230,230,280),1);
});

test('taper enlarges front gaps without moving the front or rear endpoints', () => {
  const rows=[200,210,220,230,240].map(y=>bg3FormationFootY(y,200,240,3.8));
  assert.equal(rows[0],200);
  assert.equal(rows[4],352);
  const gaps=rows.slice(1).map((y,i)=>y-rows[i]);
  assert.ok(gaps.every((gap,i)=>gap>10 && (!i || gap<gaps[i-1])));
  assert.equal(bg3FormationFootY(220,200,240,1),220);
});

test('a soldier interpolating beyond the new rear row is never shifted under the HUD', () => {
  assert.equal(bg3FormationFootY(243,200,240,1.2),248);
  assert.equal(bg3FormationFootY(260,200,240,1.2),260);
});
