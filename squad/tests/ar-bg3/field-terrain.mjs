import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { BG3_TERRAIN,createBG3MatrixSource } from '../../assets/pix/bg3-source.js';
import { BIOME } from '../../assets/pix/art.js';
const read = file => readFile(new URL(file, import.meta.url));
const all=Object.entries(BG3_TERRAIN);
const flat=all.flatMap(([,layers])=>Object.values(layers));
test('every live C1 terrain has versioned PNGs with exact projection sampling dimensions and offline entries', async()=>{
 const shell=(await read('../../sw.js')).toString();
 const expected=['sand-pass','snow','city','forest','lava','park'];
 assert.deepEqual(all.map(([key])=>key),expected);
 for(const k of expected) assert(Object.values(BIOME).some(b=>b.terrainArt===k),k);
 for(const {src,w,h} of flat){
  const a=await read('../../'+src.slice(2));
  assert.equal(a.readUInt32BE(16),w);assert.equal(a.readUInt32BE(20),h);
  assert(shell.includes(`'${src}'`),src);
 }
});
test('HD3 requests each terrain layer once and still registers no actor HD2 sheets', async()=>{
 const requests=[];
 const loader=createBG3MatrixSource({}, {fieldArt:true,loadTerrainImage:async src=>{
  requests.push(src);
  const e=flat.find(x=>x.src===src);
  return {w:e.w,h:e.h,data:new Uint8ClampedArray(e.w*e.h*4)};
 }});
 assert.deepEqual(loader.names(),['soldier']);
 for(const [key] of all){
  assert(loader.hasEnv(key));const x=await loader.loadEnv(key), y=await loader.loadEnv(key);
  assert(x?.shoulder);assert.strictEqual(x.far,y.far);
 }
 assert.equal(requests.length,18);
 assert(!loader.hasEnv('unknown'));assert.equal(await loader.loadEnv('unknown'),null);
});
test('bad dimensions preserve existing HD3 procedural ground fallback', async()=>{
 const hd=createBG3MatrixSource({}, {fieldArt:true,loadTerrainImage:async()=>({w:0,h:0})});
 assert.equal(await hd.loadEnv('snow'),null);assert.equal(await hd.loadEnv('snow'),null);
 assert.equal(hd.names()[0],'soldier');
});

import { createGround } from '../../assets/pix/ground.js';
import { makeView, fitView, project, P } from '../../assets/view.js';
import { lensOpt } from '../../assets/render.js';
import { ROAD } from '../../assets/battle/geometry.js';

test('road silhouette reaches into distant fog continuously without changing legacy visuals',()=>{
 const plane=(w,h,alpha)=>({w,h,data:Uint8ClampedArray.from({length:w*h*4},(_,i)=>i%4===3?alpha:146)});
 const plates={far:plane(96,64,255),mid:plane(96,32,0),road:plane(64,64,255)};
 function diff(a,b) {
  return [0,8,16].reduce((sum,n)=>sum+Math.abs(((a>>>n)&255)-((b>>>n)&255)),0);
 }
 for(const [width,height] of [[320,568],[360,640],[390,844]])for(const [key] of all){
  const biome=Object.values(BIOME).find(b=>b.terrainArt===key);
  const view=makeView(), W=width*3,H=height*3;
  fitView(view,W,H,ROAD,0,lensOpt(width,height));
  const g=createGround();
  const sample=style=>{
   g.setEnv(key,{...plates,shoulder:style});const buf=new Uint32Array(W*H);
   g.draw(buf,W,H,view,biome,view.camX,'high',3);return buf;
  };
  const raw=sample(false), fresh=sample(true);
  const yOf=d=>{project(view,0,0,view.camZ+(view.far*d-view.camH*view.sin)/view.cos);return Math.round(P.y);};
  const mid=(b,d)=>b[yOf(d)*W+Math.round(view.cx+0.4*ROAD*view.F/(d*view.far))];
  const edge=(b,d)=>b[yOf(d)*W+3];
  assert.equal(mid(raw,1.45),edge(raw,1.45),key);
  const farContrast=diff(mid(fresh,1.45),edge(fresh,1.45));
  assert(farContrast>2,key);
  assert(diff(mid(fresh,5),edge(fresh,5))<farContrast,key);
  // Sand Pass keeps its road clear up to the horizon on purpose (#632), so all its haze sits at this seam.
  assert(diff(mid(fresh,.98),mid(fresh,1.02))<=(key==='sand-pass'?32:24),JSON.stringify({key,width, seam:diff(mid(fresh,.98),mid(fresh,1.02)),colors:[mid(fresh,.98).toString(16),mid(fresh,1.02).toString(16)]}));
  assert.equal(edge(raw,1.45),edge(fresh,1.45),key);
 }
});

// Compare only scalar values so a failure never formats two full pixel buffers.
function assertPixelsEqual(actual, expected, context) {
  assert.equal(actual.length, expected.length, context + ' pixel count');
  assert.equal(actual.findIndex((pixel, i) => pixel !== expected[i]), -1, context + ' first different pixel');
}

test('pixel comparison detects length and first/last pixel changes without dumping buffers',()=>{
  const expected=Uint32Array.of(11,22,33);
  assert.doesNotThrow(()=>assertPixelsEqual(expected.slice(),expected,'same'));
  assert.throws(()=>assertPixelsEqual(Uint32Array.of(11,22),expected,'short'),/short pixel count/);
  assert.throws(()=>assertPixelsEqual(Uint32Array.of(11,22,33,44),expected,'long'),/long pixel count/);
  assert.throws(()=>assertPixelsEqual(Uint32Array.of(99,22,33),expected,'first'),/first first different pixel/);
  assert.throws(()=>assertPixelsEqual(Uint32Array.of(11,22,99),expected,'last'),/last first different pixel/);
});

test('cached sky matches a fresh draw after shake, camera, scale and palette changes',()=>{
 const ground=createGround(), view=makeView();
 const biome=Object.values(BIOME).find(b=>b.terrainArt==='sand-pass');
 const night={...biome,sky:biome.sky.map((color,i)=>i===0?color:'#102030')};
 const draw=(g,b,k)=>{
  const w=160*k,h=284*k,buf=new Uint32Array(w*h);
  g.draw(buf,w,h,view,b,view.camX,'high',k);
  return buf;
 };
 for(const k of [2,3,1,2]){
  fitView(view,160*k,284*k,ROAD,0,lensOpt(160,284));
  for(const [b,x,shake] of [[biome,0,0],[biome,0,3],[biome,0,-3],[biome,2,0],[night,2,0]]){
   view.camX=x;view.shakeY=shake;
   assertPixelsEqual(draw(ground,b,k),draw(createGround(),b,k),JSON.stringify({k,x,shake,night:b===night}));
  }
 }
});

test('lava flows beside the road with a fixed camera and leaves other regions still',()=>{
  const w=390,h=844,view=makeView(),ground=createGround();
  fitView(view,w,h,ROAD,0,lensOpt(w,h));
  for(const key of ['lava','forest']){
    const sample=time=>{
      const pixels=new Uint32Array(w*h);
      ground.draw(pixels,w,h,view,BIOME[key],0,'high',1,time);
      return pixels;
    };
    const first=sample(0),next=sample(.7);
    assertPixelsEqual(first,sample(0),JSON.stringify({key,time:0}));
    let changed=0;
    for(let i=0;i<first.length;i++)if(first[i]!==next[i]){
      changed++;
      const y=Math.floor(i/w)+.5;
      const scale=(view.F*view.sin+(y-view.cy)*view.cos)/view.camH;
      assert.ok(Math.abs(i%w-view.cx)>=ROAD*scale-1);
    }
    assert.ok(key==='lava'?changed>100:changed===0);
  }
});
