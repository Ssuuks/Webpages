import test from 'node:test';
import assert from 'node:assert/strict';
import { bg3HeroDrawX, bg3HeroDrawZ, bg3SpecialSlotPos, heroZ, slotPos } from '../../assets/render.js';

test('front and rear specialist lanes are stable regardless of rescue order', () => {
  const q = {z:100,sp:[{k:'sniper'},{k:'rocket'},{k:'medic'},{k:'flame'}]};
  for (const R of [1,2,4]) {
    const pos = q.sp.map((_,i)=>bg3SpecialSlotPos(q,i,R,3));
    const [sniper,rocket,medic,flame] = pos;
    assert.ok(flame.z>q.z && rocket.z>q.z && medic.z<q.z && sniper.z<q.z);
    assert.ok(flame.z<rocket.z && medic.z>sniper.z);
    assert.ok(pos.every(p=>p.x>=3-R && p.x<3));
    assert.ok(flame.x<rocket.x && medic.x<sniper.x);
    assert.deepEqual(bg3SpecialSlotPos({...q,sp:[{k:'rocket'}]},0,R,3),rocket);
    assert.deepEqual(bg3SpecialSlotPos({...q,sp:[]},3,R,3,'medic'),medic);
  }
});

test('unrecognized specialists use the existing composition slot', () => {
  const q={z:100,sp:[{k:'mg'}]};
  assert.deepEqual(bg3SpecialSlotPos(q,0,2,0),slotPos(q,0,2,0));
});

test('rear hero stays inside the left half; neutral and front heroes stay centered', () => {
  for (const R of [.65,1,2.4]) {
    const qx=4.3;
    const rear=bg3HeroDrawX(qx,R,{offsetZ:-2});
    assert.ok(rear>qx-R && rear<qx);
    const q = {z:100};
    assert.ok(bg3HeroDrawZ(q,R,{offsetZ:-2}) < heroZ(q,R,{offsetZ:-2}));
    for (const offsetZ of [undefined,0,2]) {
      assert.equal(bg3HeroDrawX(qx,R,{offsetZ}),qx);
      assert.equal(bg3HeroDrawZ(q,R,{offsetZ}),heroZ(q,R,{offsetZ}));
    }
  }
});
