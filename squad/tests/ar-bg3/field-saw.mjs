import test from 'node:test';
import assert from 'node:assert/strict';
import {fieldSawPose,rasterFieldSaw} from '../../assets/pix/bg3-field-art.js';

test('the HD3 saw visibly cycles without moving its pivot or animating reduced motion',()=>{
 const frames=Array.from({length:16},(_,i)=>rasterFieldSaw(i));
 assert.equal(new Set(frames.map(a=>Buffer.from(a).toString('base64'))).size,16);
 const first=frames[0];
 for(const a of frames){
   assert.equal(a.length,48*48*4);
   const center=(24*48+24)*4; assert.deepEqual(a.slice(center,center+4),first.slice(center,center+4));
   for(let i=3;i<a.length;i+=4)assert.ok(a[i]===0||a[i]===255);
   assert.equal(a[3],0);
 }
 assert.equal(fieldSawPose(0),0);
 assert.equal(fieldSawPose(.05),1);
 assert.equal(fieldSawPose(16/22),0);
 for(let i=0;i<60;i++)assert.equal(fieldSawPose(i/22,true),0);
});
