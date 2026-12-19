import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {BG3_FIELD_FILENAMES,FIELD_SAW_ART,fieldSawPose,createFieldArt,fieldAlphaBounds,cageHeadBadge,cageCaptiveRect} from '../../assets/pix/bg3-field-art.js';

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

test('cage head stays centered, rounded to canvas pixels and entirely above the outlined health number',()=>{
  for(const cssPer of [1,1.5,2,2.25,3]){
    const cx=81.4, hpTop=42.1;
    const {x,y,w,h}=cageHeadBadge(cx,hpTop,11,11,cssPer);
    assert.ok([x,y,w,h].every(Number.isInteger));
    assert.ok(Math.abs(x+w/2-cx)<=.5);
    assert.ok(Math.abs(w*cssPer-25) <= cssPer/2);
    assert.ok(w*cssPer>=16);
    assert.ok(y+h+3 <= hpTop-2);
  }
});

test('full captive cell fits the front of the cage without crossing the right wall or floor',()=>{
  assert.equal(cageCaptiveRect(0,0,2,10),null);
  for(const [w,h] of [[25,22],[42,34],[73,55],[13,31]]){
    const [x,y,bw,bh]=cageCaptiveRect(0,0,w,h);
    assert.ok(x>=0 && y>=0 && x+bw <= .7*w && y+bh<=h);
    assert.ok(Math.abs(bw-bh*40/64) <= 1);
  }
});

test('beveled saw: 128px transparent sprite, offline entry and reduced-motion frame',()=>{
  const asset=readFileSync(new URL('../../assets/battle-art/env/'+FIELD_SAW_ART,import.meta.url));
  assert.equal(asset.toString('ascii',1,4),'PNG');
  assert.deepEqual([asset.readUInt32BE(16),asset.readUInt32BE(20),asset[25]],[128,128,6]);
  const shell=readFileSync(new URL('../../sw.js',import.meta.url),'utf8');
  assert.ok(shell.includes("'./assets/battle-art/env/"+FIELD_SAW_ART+"'"));
  assert.equal(new Set(Array.from({length:16},(_,i)=>fieldSawPose((i+.2)/22))).size,16);
  assert.equal(fieldSawPose(.5,true),0);
});
