import test from 'node:test';
import assert from 'node:assert/strict';
import { bg3SpecialSlotPos, slotPos } from '../../assets/render.js';

test('front and rear specialist lanes are stable regardless of rescue order', () => {
  const q = {z:100,sp:[{k:'sniper'},{k:'rocket'},{k:'medic'},{k:'flame'}]};
  for (const R of [1,2,4]) {
    const pos = q.sp.map((_,i)=>bg3SpecialSlotPos(q,i,R,3));
    const [sniper,rocket,medic,flame] = pos;
    assert.equal(flame.z,rocket.z);
    assert.equal(medic.z,sniper.z);
    assert.ok(flame.z>q.z && medic.z<q.z);
    assert.ok(flame.x<3 && medic.x<3 && rocket.x>3 && sniper.x>3);
    assert.deepEqual(bg3SpecialSlotPos({...q,sp:[{k:'rocket'}]},0,R,3),rocket);
    assert.deepEqual(bg3SpecialSlotPos({...q,sp:[]},3,R,3,'medic'),medic);
  }
});

test('unrecognized specialists use the existing composition slot', () => {
  const q={z:100,sp:[{k:'mg'}]};
  assert.deepEqual(bg3SpecialSlotPos(q,0,2,0),slotPos(q,0,2,0));
});
