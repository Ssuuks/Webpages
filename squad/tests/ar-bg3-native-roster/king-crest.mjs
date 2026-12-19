import test from 'node:test';
import assert from 'node:assert/strict';
import {tintKingCrest} from '../../assets/pix/bg3-native-roster.js';

test('only the six true bosses get locally colored head props; alpha and body remain unchanged',()=>{
 const sample=new Uint8ClampedArray(944*118*4);
 for(let i=0;i<sample.length;i+=4)sample.set([168,107,127,255],i);
 for(const name of ['desert','city','forest','lava','park','snow']){
  const rgb=name==='snow'?[142,112,172,255]:[168,107,127,255];
  for(let i=0;i<sample.length;i+=4)sample.set(rgb,i);
  const a=sample.slice(),changed=tintKingCrest(a,944,118,0,0,name+'-king');
  assert.ok(changed>=100,name);
  for(let i=0;i<a.length;i+=4)assert.equal(a[i+3],sample[i+3]);
  assert.deepEqual(a.slice(944*76*4),sample.slice(944*76*4),name);
  const ordinary=sample.slice();
  assert.equal(tintKingCrest(ordinary,944,118,0,0,name),0);
  assert.deepEqual(ordinary,sample);
 }
});
