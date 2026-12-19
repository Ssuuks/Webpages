import assert from 'node:assert/strict';
import {test} from 'node:test';
import {squadCountBadge} from '../../assets/render.js';

test('count is tucked beside the upper ranks with a CSS gap and full glyph/tier room', () => {
  const out={side:0};
  assert.equal(squadCountBadge(out,{left:65,right:124,front:332,rear:378},195,396,34,20,5,0,2,null),true);
  assert.deepEqual(out,{x:27,y:318,side:-1});
  assert.equal((65-(out.x+34))*2,8);
  assert.ok(out.y+20+3 <= 396-3);
});

test('at the left edge the count chooses right; return margin suppresses one-pixel re-flips', () => {
  const out={side:0}, place=left=>squadCountBadge(out,{left,right:88,front:202,rear:252},160,255,34,20,0,0,2,null);
  assert.equal(place(35),true);
  assert.deepEqual(out,{x:92,y:188,side:1});
  assert.equal(place(42),true);
  assert.equal(out.side,1);
  assert.equal(place(44),true);
  assert.equal(out.side,-1);
});

test('keep the live skill control clear and leave space for legacy recovery tag', () => {
  const out={side:1}, bounds={left:45,right:88,front:233,rear:248}, skill={left:178,right:314,top:420,bottom:497};
  assert.equal(squadCountBadge(out,bounds,160,255,34,20,5,0,2,skill),true);
  assert.equal(out.side,-1);
  const extra=19;
  assert.equal(squadCountBadge(out,bounds,160,255,34,20,5,extra,2,skill),false);
  assert.equal(squadCountBadge(out,bounds,160,255,34,20,5,extra,2,null),true);
  assert.equal(out.side,1);
  assert.ok(out.x+34+extra <= 157);
});

test('if both sides are tight, use space below without crossing bottom HUD; signal readable original fallback otherwise', () => {
  const out={side:0}, bounds={left:27,right:141,front:161,rear:180};
  assert.equal(squadCountBadge(out,bounds,160,246,34,20,5,0,2,null),true);
  assert.deepEqual(out,{x:67,y:189,side:0});
  assert.equal(squadCountBadge(out,bounds,160,207,34,20,5,0,2,null),false);
  assert.equal(squadCountBadge(out,{...bounds,front:Infinity},160,255,34,20,5,0,2,null),false);
});

test('selected gate label takes precedence with the original overlap fallback available', () => {
  const out={side:0};
  const bounds={left:61,right:105,front:204,rear:246}, gate={x0:19,x1:58,y0:185,y1:219};
  assert.equal(squadCountBadge(out,bounds,180,268,34,20,0,0,2,null,gate),true);
  assert.equal(out.side,1);
  assert.deepEqual(out,{x:109,y:190,side:1});
});
