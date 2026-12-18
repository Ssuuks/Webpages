import assert from 'node:assert/strict';
import {test} from 'node:test';
import {BG3_FIELD_FILENAMES,createFieldArt,fieldAlphaBounds} from '../../assets/pix/bg3-field-art.js';

const make = (w,h,rect) => {
  const data=new Uint8ClampedArray(w*h*4);
  if(rect)for(let y=rect[1]; y<rect[3];y++)for(let x=rect[0];x<rect[2];x++)data[(y*w+x)*4+3]=255;
  return data;
};

test('keeps alphas inside the owned grid cell; no opaque backgrounds or edge-crossing art', ()=>{
  assert.deepEqual(fieldAlphaBounds(make(20,20,[4,4,16,16]),20,0,0,20,20),[3,3,14,14]);
  assert.equal(fieldAlphaBounds(make(20,20),20,0,0,20,20),null);
  assert.equal(fieldAlphaBounds(make(20,20,[0,0,20,20]),20,0,0,20,20),null);
  assert.equal(fieldAlphaBounds(make(20,20,[4,0,16,10]),20,0,0,20,20),null);
  assert.equal(fieldAlphaBounds(make(40,20,[26,4,36,16]),40,0,0,20,20),null);
  assert.deepEqual(fieldAlphaBounds(make(40,20,[26,4,36,16]),40,20,0,40,20),[25,3,12,14]);
});

test('clean visual fallback with no browser Image or with HD3 disabled', async ()=>{
  assert.equal(BG3_FIELD_FILENAMES.length,4);
  const art=createFieldArt(false,()=>assert.fail('disabled should not load'));
  assert.deepEqual(art.info,{loaded:[],drawn:[]});
  assert.equal(art.fill({},'wall',0,0,20,10),false);
  assert.equal(art.sprite({},'mine',0,0,20,10),null);
  assert.equal(art.has('gate-good'),false);
  art.setEnabled(true);
  assert.equal(art.has('gate-good'),false);
});
