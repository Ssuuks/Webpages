import test from 'node:test';
import assert from 'node:assert/strict';
import {createBG3CodeSource} from '../../testlab/bg3.js';
test('BG3-01 does not load product HD PNGs or environment images',async()=>{
  const s=createBG3CodeSource();
  assert.equal(s.enabled,false);
  assert.deepEqual(s.names(),[]);
  assert.deepEqual(s.boot(),[]);
  assert.deepEqual(await s.load(['soldier','boss','grunt']),[]);
  assert.equal(s.get('soldier'),null);
  assert.equal(s.hasEnv('sand-pass'),false);
  assert.equal(await s.loadEnv('sand-pass'),null);
  assert.deepEqual(s.loaded,[]);
  assert.deepEqual(s.failed,[]);
});

import {createBG3PilotSource} from '../../testlab/bg3.js';
import {ENGINE,FRAMES,INFANTRY_MATRIX,INFANTRY_ANIMATION,infantrySource} from '../../testlab/bg3-infantry.js';
import {matrixHDSource} from '../../assets/pix/matrix.js';
import {hdSheetSource} from '../../assets/pix/atlas.js';
import {advanceFireFrame,formGeom,crowdArrange,formPositions,TIER} from '../../assets/render.js';
test('BG3-02 preoutlined eight-frame matrix is accepted at native HD3 size',()=>{
  assert.deepEqual([ENGINE,FRAMES],[42,8]);
  const src=infantrySource();
  assert.equal(src.preoutlined,true);
  assert.deepEqual(src.animation,INFANTRY_ANIMATION);
  assert.equal(src.px.data.length,42*42*8*4);
  assert.equal(hdSheetSource('soldier',src),src);
  assert.ok(src.frames.every(f=>f[2]===42&&f[3]===42&&f[4]===21&&f[5]===39));
  for(let i=3;i<src.px.data.length;i+=4)assert.ok(src.px.data[i]===0||src.px.data[i]===255);
  assert.equal(hdSheetSource('soldier',{...src,animation:null,preoutlined:false}),null);
  assert.equal(hdSheetSource('soldier',{...src,frames:src.frames.slice(0,6)}),null);
  assert.equal(hdSheetSource('soldier',{...src,frames:src.frames.map((f,i)=>i===3?[...f.slice(0,4),18,39]:f)}),null);
});
test('BG3-02 matrix input rejects invalid dimensions, palette symbols, and loop',()=>{
  assert.throws(()=>matrixHDSource({...INFANTRY_MATRIX,size:41}));
  assert.throws(()=>matrixHDSource({...INFANTRY_MATRIX,anchor:[20,39]}));
  assert.throws(()=>matrixHDSource({...INFANTRY_MATRIX,frames:INFANTRY_MATRIX.frames.slice(0,7)}));
  assert.throws(()=>matrixHDSource({...INFANTRY_MATRIX,frames:INFANTRY_MATRIX.frames.map((f,i)=>i?f:['!'+f[0].slice(1),...f.slice(1)])}));
});
test('BG3-02 every frame is visited, stable 3/4 groups, stop holds neutral pose',()=>{
  const a=INFANTRY_ANIMATION;
  assert.equal(new Set(Array.from({length:8},(_,i)=>advanceFireFrame(a,(i+.1)/a.fps,1,true))).size,8);
  for(const groups of [3,4]){
    const anim={...a,phaseGroups:groups};
    const offsets=groups===3?[0,3,5]:[0,2,4,6];
    assert.deepEqual(Array.from({length:groups},(_,id)=>advanceFireFrame(anim,0,id,true)),offsets);
    for(const n of [11,50,100,205]){
      const phase=Array(8).fill(0);
      for(let id=1;id<=n;id++)phase[advanceFireFrame(anim,0,id,true)]++;
      const active=phase.filter(Boolean);
      assert.equal(active.length,groups);
      assert.ok(Math.max(...active)-Math.min(...active)<=1);
      const ids=Array.from({length:n},(_,i)=>i+1);
      const before=new Map(ids.map(id=>[id,advanceFireFrame(anim,1,id,true)]));
      for(const id of ids.reverse().slice(1))assert.equal(advanceFireFrame(anim,1,id,true),before.get(id));
    }
  }
  assert.throws(()=>matrixHDSource({...INFANTRY_MATRIX,animation:{...a,phaseGroups:8}}));
  assert.equal(advanceFireFrame(a,1e6,205,false),0);
});
test('BG3-02 one cached soldier only, no product HD or painted environment',async()=>{
  const src=createBG3PilotSource();
  assert.deepEqual(src.names(),['soldier']);
  assert.equal(src.get('soldier'),src.get('soldier'));
  assert.equal(src.get('sq10'),null);
  assert.equal(src.hasEnv('sand-pass'),false);
  assert.deepEqual(await src.load(['soldier','sq10','boss']),['soldier']);
});

test('BG3-02 existing crowd keeps sprite size and compresses slots in a fixed footprint',()=>{
  const g={...formGeom(2.5,16,10,11,17),D:1.5,S:31.5};
  assert.equal(TIER[0].w,14);
  assert.equal(TIER[0].h,14);
  const dense=[];
  for(const n of [13,50,100,205]){
    const arr=crowdArrange(n,g), pos=formPositions(arr,g);
    assert.equal(arr.scale,1);
    assert.ok(pos.every(p=>p.scale===1&&Math.abs(p.x)<=g.R+1e-8&&Math.abs(p.z)<=g.D+1e-8));
    const rows=new Map();
    for(const p of pos){if(!rows.has(p.r))rows.set(p.r,[]);rows.get(p.r).push(p);}
    const gaps=[];
    for(const row of rows.values())for(let j=1;j<row.length;j++)gaps.push(Math.abs(row[j].x-row[j-1].x));
    dense.push(gaps.length?Math.min(...gaps):Infinity);
  }
  // Row topology changes at different counts; minimum gap is not monotonic.
  assert.ok(dense[2]<dense[1] && dense[3]<=dense[2]);
});

test('BG3-02 wide gait keeps four transparent center pixels and shoulder-width stance',()=>{
  const {frames,animation}=INFANTRY_MATRIX;
  assert.equal(animation.fps,10);
  assert.equal(animation.phaseGroups,4);
  for(const f of frames){
    assert.ok(f.slice(34).every(r=>r.slice(19,23)==='....'));
    const xs=f.slice(34).flatMap(r=>[...r].flatMap((k,x)=>k==='.'?[]:[x]));
    assert.equal(Math.max(...xs)-Math.min(...xs)+1,15);
  }
  const footY=(frame,side)=>Math.max(...frame.flatMap((r,y)=>y<34?[]:[...r.slice(side?23:0,side?42:19)].some(k=>k!=='.')?[y]:[]));
  for(let i=0;i<4;i++){
    assert.equal(footY(frames[i],false),footY(frames[i+4],true));
    assert.equal(footY(frames[i],true),footY(frames[i+4],false));
  }
  const src=infantrySource();
  let hash=2166136261>>>0;
  for(const b of src.px.data)hash=Math.imul(hash^b,16777619)>>>0;
  assert.equal(hash,0x4658d812);
});
