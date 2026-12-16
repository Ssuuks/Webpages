import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createBG3PilotSource} from '../../testlab/bg3.js';
import {withBG3Field,fieldGateRail} from '../../testlab/bg3-field.js';
import {hdSheetSource} from '../../assets/pix/atlas.js';

test('Field candidate retains the accepted soldier and wraps only three existing P01 props', async ()=>{
  const base=createBG3PilotSource(), field=withBG3Field(base), extra=['rock','sign','barrel'];
  assert.deepEqual(field.names(),['soldier',...extra]);
  assert.deepEqual(field.boot(),field.names());
  assert.deepEqual(await field.load([...field.names(),'unknown']),field.names());
  assert.deepEqual(base.names(),['soldier']);
  assert.strictEqual(field.get('soldier'),base.get('soldier'));
  for(const id of extra){
    const asset=field.get(id);
    assert.equal(asset.s,3);
    assert.strictEqual(hdSheetSource(id,asset),asset);
  }
  assert.ok(field.hasEnv('sand-pass'));
  assert.ok(!field.hasEnv('snow'));
  assert.ok(!base.hasEnv('sand-pass'));
});

test('P01 gate beam is a bounded raster, and the PNGs match their existing environment contract', async ()=>{
  const rail=fieldGateRail();
  assert.equal(rail.w,96);
  assert.equal(rail.h,9);
  assert.ok(rail.count()>650);
  assert.equal(rail.a.slice(4*rail.w,5*rail.w).filter(Boolean).length,96);
  for (const [name,w,h] of [['far',576,192],['mid',648,96],['road',48,48]]) {
    const f=await readFile(new URL(`../../testlab/bg3-field/${name}.png`,import.meta.url));
    assert.deepEqual([f.readUInt32BE(16),f.readUInt32BE(20)],[w,h]);
  }
});
