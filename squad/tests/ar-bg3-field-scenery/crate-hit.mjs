import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawCrateHit } from '../../assets/render.js';

test('crate hit with no canvas filter preserves outline alpha and transparent corners at HD3 density', () => {
  const rgba = new Uint8ClampedArray([0,0,0,0,100,80,60,255, 220,30,0,128]);
  const scratch = { width:0,height:0,getContext:()=>g };
  const g = {
    setTransform(...args){assert.deepEqual(args,[3,0,0,3,0,0]);},
    clearRect(...args){assert.deepEqual(args,[0,0,3,1]);},
    getImageData(...args){assert.deepEqual(args,[0,0,9,3]);return {data:rgba};},
    putImageData(img,x,y){assert.equal(img.data,rgba);assert.equal(x,0);assert.equal(y,0);}
  };
  const calls=[];
  const destination = {drawImage(...args){calls.push(args);}};
  assert.equal(drawCrateHit(destination,(dst,x,y)=>{
    assert.equal(dst,g);assert.equal(x,0);assert.equal(y,0);return true;
  },4,5,3,1,3,()=>scratch),true);
  assert.deepEqual([...rgba],[0,0,0,0,150,120,90,255,255,45,0,128]);
  assert.deepEqual(calls,[[scratch,4,5,3,1]]);
  assert.equal(drawCrateHit(destination,()=>false,4,5,3,1,3,()=>scratch),false);
  assert.equal(calls.length,1,'unloaded art delegates to the preexisting box fallback');
});
