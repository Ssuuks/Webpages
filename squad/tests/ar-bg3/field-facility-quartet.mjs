import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateFacilityRasters} from '../../testlab/bg3-field/defense-art.js';

test('remaining four Lv1 facility IDs have normal, damaged, and bottom-anchored debris rasters',()=>{
  const ids=['lamp','magazine','mg_tower','mortar'], art=candidateFacilityRasters(ids);
  assert.equal(Object.keys(art).length,12);
  for(const id of ids){
    const r=['intact','damaged','broken'].map(key=>art[id+':1:'+key]);
    for(const m of r){
      assert.deepEqual([m.w,m.h],[96,96]);
      assert.ok(m.a.slice(95*m.w).some(Boolean));
    }
    assert.notDeepEqual(r[0].a,r[1].a);
    assert.ok(r[2].count()<r[0].count());
  }
  const lit = c => c && Number.parseInt(c.slice(1,3),16)>193 && Number.parseInt(c.slice(3,5),16)>165 && Number.parseInt(c.slice(5,7),16)<188;
  assert.ok(art['lamp:1:intact'].a.some(lit));
  assert.ok(!art['lamp:1:broken'].a.some(lit));
});
