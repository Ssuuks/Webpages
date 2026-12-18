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
