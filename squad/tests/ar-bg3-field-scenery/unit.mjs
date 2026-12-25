import { test } from 'node:test';
import assert from 'node:assert/strict';
import { artCellBoxes, drawFieldArt, facilitySlot, FIELD_SCENERY_SHEETS, sceneSlot } from '../../assets/pix/bg3-field-scenery.js';

test('all 30 runtime roadside IDs map once to the production atlas cells', () => {
  const sets = {
    'sand-pass': ['cactus','rock','barrel','sign','bush'],
    snow: ['pine','snowman','ice','pine2','drift'],
    city: ['car','cone','lamp','rubble','bin'],
    forest: ['shroom','shroom2','fern','log','stump'],
    lava: ['lavarock','vent','spike','pool','deadtree'],
    park: ['balloon','booth','lamp2','popcorn','teddy'],
  };
  const all = Object.entries(sets).flatMap(([key, ids]) => ids.map(id => sceneSlot(key,id)));
  assert.equal(new Set(all.map(String)).size,30);
  for(const [sheet,cell] of all) {const [w,h]=FIELD_SCENERY_SHEETS[sheet];assert.ok(cell>=0&&cell<w*h);}
  assert.equal(sceneSlot('missing','rock'),null);
  assert.equal(sceneSlot('sand-pass','wall'),null);
});
test('all eight owned facility IDs have unique slots, unsupported IDs fall back', () => {
  const ids=['barricade','tower','lamp','bell','magazine','infirmary','mg_tower','mortar'];
  assert.equal(new Set(ids.map(id => String(facilitySlot(id)))).size,8);
  assert.equal(facilitySlot('entry3'),null);
});
test('transparent gutters and alpha core distinguish valid, empty, and contaminated cells', () => {
  const w=40,h=16,a=new Uint8ClampedArray(w*h*4);
  const fill=(x0,x1,y0,y1,alpha)=>{for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)a[(y*w+x)*4+3]=alpha;};
  fill(3,7,3,13,255);
  fill(24,29,2,8,255);
  fill(39,40,2,4,85);
  assert.deepEqual(artCellBoxes(a,w,h,4,1),[{sx:3,sy:3,w:4,h:10},null,{sx:24,sy:2,w:5,h:6},null]);
});
test('new graphics stay centered on original contact and fit height and width', () => {
  const calls=[],ctx={drawImage:(...args)=>calls.push(args)}, img={};
  const art={img,sx:2,sy:1,w:20,h:40};
  assert.equal(drawFieldArt(ctx,art,50,100,21,10),true);
  assert.deepEqual(calls[0],[img,2,1,20,40,48,90,5,10]);
  assert.equal(drawFieldArt(ctx,null,50,100,21,10),false);
});

// These ran only by hand before; each takes well under a second or guards the approved route data.
import './crate-hit.mjs';
