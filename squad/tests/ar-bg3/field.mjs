import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createBG3PilotSource} from '../../testlab/bg3.js';
import {withBG3Field,fieldGateRail} from '../../testlab/bg3-field.js';
import {hdSheetSource} from '../../assets/pix/atlas.js';

test('Field candidate retains the accepted soldier and wraps only three existing P01 props', async ()=>{
  const base=createBG3PilotSource(), field=withBG3Field(base), extra=['rock','sign','barrel'];
  const snow=['bt_env_snow_0','bt_env_snow_1','bt_env_snow_2'];
  assert.deepEqual(field.names(),['soldier',...extra,...snow]);
  assert.deepEqual(field.boot(),['soldier',...extra]);
  assert.deepEqual(field.loaded,field.boot());
  for(const id of snow)assert.equal(field.regionOf(id),'snow');
  assert.deepEqual(await field.load([...field.names(),'unknown']),field.names());
  assert.deepEqual(field.loaded,field.names());
  assert.deepEqual(base.names(),['soldier']);
  assert.strictEqual(field.get('soldier'),base.get('soldier'));
  for(const id of [...extra,...snow]){
    const asset=field.get(id);
    assert.equal(asset.s,3);
    assert.strictEqual(hdSheetSource(id,asset),asset);
  }
  assert.ok(field.hasEnv('sand-pass'));
  assert.ok(field.hasEnv('snow'));
  assert.ok(!field.hasEnv('city'));
  assert.ok(!base.hasEnv('sand-pass'));
});

test('P01 gate beam is a bounded raster, and the PNGs match their existing environment contract', async ()=>{
  const rail=fieldGateRail();
  assert.equal(rail.w,96);
  assert.equal(rail.h,9);
  assert.ok(rail.count()>650);
  assert.equal(rail.a.slice(4*rail.w,5*rail.w).filter(Boolean).length,96);
  for (const [name,w,h] of [['far',576,192],['mid',648,96],['road',48,48],['p02-far',315,192],['p02-mid',315,96],['p02-road',48,48]]) {
    const f=await readFile(new URL(`../../testlab/bg3-field/${name}.png`,import.meta.url));
    assert.deepEqual([f.readUInt32BE(16),f.readUInt32BE(20)],[w,h]);
  }
});

test('Barricade uses a narrow 3× shape catalog for intact, damaged, broken without modifying product data', async ()=>{
  const {candidateFacilityRasters}=await import('../../testlab/bg3-field/defense-art.js');
  const r=candidateFacilityRasters(), full=r['barricade:1:intact'], stress=r['barricade:1:damaged'], broken=r['barricade:1:broken'];
  assert.deepEqual(Object.keys(r),['barricade:1:intact','barricade:1:damaged','barricade:1:broken']);
  for(const f of [full,stress,broken]){
    assert.equal(f.w,96);
    assert.equal(f.h,96);
    assert.ok(f.a.slice(95*f.w,96*f.w).some(Boolean));
  }
  assert.notDeepEqual(full.a,stress.a);
  assert.ok(broken.count()<full.count());
});
