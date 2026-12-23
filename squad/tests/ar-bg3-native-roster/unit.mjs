import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {pixelGridAssetUrl} from '../../testlab/pixel-grid/adapter.js';
import {createNativePixelGrid,BIOMES} from '../../assets/pix/bg3-native-roster.js';
const sw=readFileSync(new URL('../../sw.js',import.meta.url),'utf8');
const rows=JSON.parse(readFileSync(new URL('../../testlab/pixel-grid/index.json',import.meta.url)));
test('production avoids eagerly decoding unselected bosses and does not enable held candidates',()=>{
 const a=createNativePixelGrid();
 assert.equal(a.names().length,44);
 assert.equal(a.boot().length,8);
 assert.equal(a.common().length,18);
 assert.deepEqual(a.loaded,[]);
 for(const b of BIOMES){
   assert.equal(a.byBiome(b).length,3);
   assert(a.byBiome(b).every(k=>a.regionOf(k)===b));
 }
 assert.equal(a.foes.grunt,'bg3_px_enemy_grunt');
 assert.equal(a.foes.healer,'bg3_px_enemy_healer');
 assert(!a.army.walker);
});
test('all admitted source PNGs and the runtime loader are included in the offline cache',()=>{
 assert(sw.includes('./assets/pix/bg3-native-roster.js'));
 const a=createNativePixelGrid();
 for(const row of rows){
   const key='bg3_px_'+row.group.replaceAll('-','_')+'_'+row.id.replaceAll('-','_');
   if(a.names().includes(key)){
     assert(sw.includes('./assets/pix/native-actors/'+row.file));
     const canonical = new URL('../../assets/pix/native-actors/'+row.file,import.meta.url);
     assert.equal(pixelGridAssetUrl(row).href,canonical.href);
     assert.ok(existsSync(canonical),'asset exists in canonical product path');
     assert.equal(existsSync(new URL('../../testlab/pixel-grid/'+row.file,import.meta.url)),false,'no copied Lab asset');
   }
 }
});
test('unavailable decode preserves fallback without repeated asset calls',async()=>{
 const a=createNativePixelGrid(), key=a.boot()[0];
 assert.equal(a.get(key),null);
 assert.deepEqual(await a.load([key,key]),[]);
 assert.deepEqual(a.failed,[key]);
 assert.equal(a.get(key),null);
});

test('native walk aliases add offline poses without adding foe types',()=>{
 const a=createNativePixelGrid();
 assert.deepEqual(Object.keys(a.foeWalks),['grunt','runner']);
 assert.deepEqual(a.walks(),['bg3_px_enemy_grunt_walk','bg3_px_enemy_runner_walk']);
 for(const k of ['grunt','runner']){
   const name=a.foeWalks[k], rel='./assets/pix/native-actors/enemy-'+k+'-walk-8x1.png';
   assert(!a.names().includes(name));
   assert(!a.common().includes(name));
   assert.equal(a.foes[k],'bg3_px_enemy_'+k);
   assert.equal(a.foes[k+'-walk'],undefined);
   assert.deepEqual(a.layout[name],{cell:66,n:8,s:3});
   assert(sw.includes(rel));
   const png=readFileSync(new URL('../../'+rel.slice(2),import.meta.url));
   assert.equal(png.readUInt32BE(16),512);
   assert.equal(png.readUInt32BE(20),64);
 }
});

test('Lab preserves its distinct walker and original HOLD policy after de-duplication',()=>{
 assert.deepEqual(rows.filter(x=>x.source==='candidate').map(x=>x.id),['walker']);
 assert.deepEqual(rows.filter(x=>x.hold).map(x=>x.id).sort(),['grunt','healer']);
 assert.equal(rows.filter(x=>x.source==='product').length,44);
 assert.ok(existsSync(pixelGridAssetUrl(rows.find(x=>x.id==='walker'))));
 assert.throws(()=>pixelGridAssetUrl({id:'bad',file:'../a-8x1.png',source:'product'}),/Invalid/);
});

// These ran only by hand before; each takes well under a second or guards the approved route data.
import './enemy-size.mjs';
import './king-crest.mjs';
import './lines.mjs';
import './matte.mjs';
import './product-lines.mjs';
