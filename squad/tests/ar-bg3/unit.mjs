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

import {createBG3PilotSource} from '../../testlab/bg3.js';
import {MASTER,FRAME,ENGINE,FRAMES,infantryFrames,infantrySource} from '../../testlab/bg3-infantry.js';
import {hdSheetSource} from '../../assets/pix/atlas.js';
test('BG3-02 six authored RGBA poses, transparent backgrounds and HD3 adapter',()=>{
  assert.deepEqual([MASTER,FRAME,ENGINE,FRAMES],[64,48,42,6]);
  for(const size of [MASTER,FRAME,ENGINE]){
    const frames=infantryFrames(size);
    assert.equal(frames.length,6);
    assert.equal(new Set(frames.map(f=>Buffer.from(f).toString('base64'))).size,6);
    for(const f of frames){
      assert.equal(f.length,size*size*4);
      let ink=0,clear=0,colors=new Set();
      for(let i=0;i<f.length;i+=4){
        assert.ok(f[i+3]===0||f[i+3]===255);
        if(f[i+3]){ink++;colors.add(f.slice(i,i+3).join(','));}else clear++;
      }
      assert.ok(ink>size*size*.25 && clear>0 && colors.size>=15);
    }
  }
  const src=infantrySource();
  assert.equal(hdSheetSource('soldier',src),src);
  assert.ok(src.frames.every(f=>f[2]===42&&f[3]===42&&f[4]===21&&f[5]===39));
});
test('BG3-02 one cached soldier only, no product HD or painted environment',async()=>{
  const src=createBG3PilotSource();
  assert.deepEqual(src.names(),['soldier']);
  assert.equal(src.get('soldier'),src.get('soldier'));
  assert.equal(src.get('sq10'),null);
  assert.equal(src.hasEnv('sand-pass'),false);
  assert.deepEqual(await src.load(['soldier','sq10','boss']),['soldier']);
});
