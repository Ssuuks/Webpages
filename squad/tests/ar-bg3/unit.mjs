import test from 'node:test';
import assert from 'node:assert/strict';
import {createBG3CodeSource} from '../../testlab/bg3.js';
test('BG3-01 does not load product HD PNGs or environment images',async()=>{
  const s=createBG3CodeSource();
  assert.equal(s.enabled,false);
  assert.deepEqual(s.names(),[]);
  assert.deepEqual(s.boot(),[]);
  assert.deepEqual(await s.load(['soldier','boss','grunt']),[]);
  assert.equal(s.get('soldier'),null);
  assert.equal(s.hasEnv('sand-pass'),false);
  assert.equal(await s.loadEnv('sand-pass'),null);
  assert.deepEqual(s.loaded,[]);
  assert.deepEqual(s.failed,[]);
});
