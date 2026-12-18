import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateFacilityRasters} from '../../testlab/bg3-field/defense-art.js';

test('only selected Lv1 facility pixels enter a review atlas; each has three anchored state poses',()=>{
  assert.equal(Object.keys(candidateFacilityRasters()).length,3);
  const ids=['tower','infirmary','bell'], art=candidateFacilityRasters(ids);
  assert.equal(Object.keys(art).length,9);
  for(const id of ids) {
    const r=['intact','damaged','broken'].map(key=>art[id+':1:'+key]);
    for(const m of r){
      assert.deepEqual([m.w,m.h],[96,96]);
      assert.ok(m.a.slice(95*m.w).some(Boolean));
    }
    assert.notDeepEqual(r[0].a,r[1].a);
    assert.ok(r[2].count()<r[0].count());
  }
});
