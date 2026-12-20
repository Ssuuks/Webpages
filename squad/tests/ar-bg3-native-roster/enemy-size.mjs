import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {pixelGridAssetUrl} from '../../testlab/pixel-grid/adapter.js';
import {createNativePixelGrid} from '../../assets/pix/bg3-native-roster.js';

test('HD3 enemy sizes are assigned by art role; runtime and Lab read the same eight-frame sheets',()=>{
  const roster=createNativePixelGrid(), rows=JSON.parse(readFileSync(new URL('../../testlab/pixel-grid/index.json',import.meta.url)));
  for(const [id,cell] of Object.entries({cannon:64,cart:64,mole:76,bomb:76,brute:76,split:76,grunt:64})){
    const name='enemy-'+id+'-8x1.png';
    const row=rows.find(r=>r.group==='enemy'&&r.id===id);
    assert.deepEqual([row.cell,row.foot],[cell,cell-2]);
    assert.deepEqual(roster.layout[roster.foes[id]],{cell:Math.ceil((cell+2)/3)*3,n:8,s:3});
    const src=readFileSync(new URL('../../assets/pix/native-actors/'+name,import.meta.url));
    assert.deepEqual([src.readUInt32BE(16),src.readUInt32BE(20)],[cell*8,cell]);
    assert.equal(pixelGridAssetUrl(row).href,new URL('../../assets/pix/native-actors/'+name,import.meta.url).href);
  }
});
