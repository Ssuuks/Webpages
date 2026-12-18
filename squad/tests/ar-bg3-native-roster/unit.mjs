import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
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
     assert.deepEqual(readFileSync(new URL('../../assets/pix/native-actors/'+row.file,import.meta.url)), readFileSync(new URL('../../testlab/pixel-grid/'+row.file,import.meta.url)));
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
