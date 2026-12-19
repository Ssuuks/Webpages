import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inflateSync} from 'node:zlib';
import {clearMyceliumMatte,finishMyceliumContour} from '../../assets/pix/bg3-native-roster.js';

test('Mid Mycelium clears just the reviewed matte on all eight authored poses',()=>{
  const png=readFileSync(new URL('../../assets/pix/native-actors/boss-mid-mid-mycelium-8x1.png',import.meta.url));
  const w=752,h=94;
  const compressed=[];
  let palette,alpha;
  for(let i=8;i<png.length;){
    const n=png.readUInt32BE(i);
    const tag=png.toString('ascii',i+4,i+8);
    const bytes=png.subarray(i+8,i+8+n);
    if(tag==='IHDR'){
      assert.deepEqual([bytes.readUInt32BE(0),bytes.readUInt32BE(4),...bytes.subarray(8)],[w,h,8,3,0,0,0]);
    }else if(tag==='PLTE')palette=bytes;
    else if(tag==='tRNS')alpha=bytes;
    else if(tag==='IDAT')compressed.push(bytes);
    i+=n+12;
  }
  const rows=inflateSync(Buffer.concat(compressed));
  const data=new Uint8ClampedArray(w*h*4);
  for(let y=0;y<h;y++){
    assert.equal(rows[y*(w+1)],0,'locked sheet uses unfiltered indexed rows');
    for(let x=0;x<w;x++){
      const entry=rows[y*(w+1)+x+1],c=entry*3;
      data.set([palette[c],palette[c+1],palette[c+2],alpha?.[entry]??255],(y*w+x)*4);
    }
  }
  const before=data.slice();
  assert.equal(clearMyceliumMatte(data,w,94,0,0),1633);
  const perPose=Array(8).fill(0);
  const bounds=rgba=>Array.from({length:8},(_,frame)=>{
    let l=94,r=-1,t=94,b=-1;
    for(let y=0;y<h;y++)for(let x=0;x<h;x++)if(rgba[(y*w+frame*h+x)*4+3]){
      l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
    }
    return [l,r,t,b];
  });
  for(let i=0;i<data.length;i+=4){
    if(before[i+3]===255&&data[i+3]===0)perPose[Math.floor((i/4%w)/h)]++;
    else if(data[i]!==before[i]||data[i+1]!==before[i+1]||data[i+2]!==before[i+2]){
      assert.deepEqual([...before.slice(i,i+4)],[176,168,147,255]);
      assert.equal(data[i+3],255);
    }else assert.equal(data[i+3],before[i+3]);
  }
  assert.deepEqual(perPose,[228,240,203,167,163,186,244,202]);
  assert.deepEqual(bounds(data),bounds(before));
  const clean=data.slice(), stats=finishMyceliumContour(data,w,94,0,0);
  assert.deepEqual(stats.map(s=>s.trim),[1,0,0,0,0,0,0,1]);
  assert.ok(stats.every(s=>s.rim>0&&s.inside>0));
  for(let i=0;i<data.length;i+=4)assert.ok(data[i+3]<=clean[i+3],'ink must not expand the contour');
  assert.deepEqual(bounds(data),bounds(clean),'toe contact and all silhouette extents stay in place');
  const changed=before.slice();
  changed[(48*w+17)*4]=255; // Seed does not belong to the current matte.
  const copy=changed.slice();
  assert.equal(clearMyceliumMatte(changed,w,94,0,0),0);
  assert.deepEqual(changed,copy,'a changed sheet must not be partially corrected');
});
