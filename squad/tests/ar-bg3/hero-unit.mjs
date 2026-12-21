import test from 'node:test';
import assert from 'node:assert/strict';
import {createBG3PilotSource} from '../../testlab/bg3.js';
import {BG3_HERO_WALK_NAMES,heroWalkSource} from '../../testlab/bg3-hero-walk.js';
import {hdSheetSource} from '../../assets/pix/atlas.js';
import {HERO_ART} from '../../assets/pix/art.js';

test('BG3-04 opt-in maps existing heroes to native 3x source; default pilot stays infantry-only',()=>{
  assert.deepEqual(createBG3PilotSource().names(),['soldier']);
  const entries=BG3_HERO_WALK_NAMES.map(n=>[n,heroWalkSource(n)]);
  const source=createBG3PilotSource({heroWalkSources:entries});
  assert.deepEqual(new Set(entries.map(([n])=>n)),new Set(Object.entries(HERO_ART).filter(([id])=>id!=='eutteum'&&id!=='click').map(([,h])=>h.back)));
  for(const [n,src] of entries){
    assert.equal(source.get(n),src);
    assert.equal(hdSheetSource(n,src),src,n);
    assert.equal(src.s,3);
    assert.equal(src.frames.length,15);
    assert.equal(src.walkFPS,10);
    assert.equal(src.aimMuzzles.length,8);
    const coneOnly=['hero_mungchi','hero_fox','hero_newt'].includes(n);
    assert.ok(src.aimMuzzles.every(m=>coneOnly?m===null:
      Array.isArray(m)&&m.length===2&&Number.isInteger(m[0])&&Number.isInteger(m[1])&&
      m[0]>0&&m[0]<27&&m[1]>=-63&&m[1]<0),n+': muzzle metadata');
    const candidates=new Set();
    for(const [i,[x0,y0,w,h,ax,ay]] of src.frames.entries()){
      assert.equal(w,54,n);assert.equal(h,i===10?48:66,n);
      assert.equal(ax,27,n);
      assert.equal(ay,i===10?45:63,n);
      let opaque=0,hash=0;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const p=((y0+y)*src.px.w+x0+x)*4,a=src.px.data[p+3];
        assert.ok(a===0||a===255);
        if(a===255){opaque++;hash=Math.imul(hash+src.px.data[p]*37+src.px.data[p+1]*13+src.px.data[p+2]+y+x,31)|0;}
      }
      assert.ok(opaque>150,n+': empty pose '+i);
      if(i<8)candidates.add(hash);
    }
    assert.equal(candidates.size,8,n+': walking poses must differ in native pixels');
  }
  assert.equal(source.get('eutteum'),null);
});

import {bg3NewHeroShots} from '../../assets/render.js';
test('BG3-04 reacts only to new real projectiles from the current hero basic',()=>{
  const seen=new Set([10]);
  const bullets=[
    {id:10,source:'hero',ability:'l2ability:ally-basic-bori'},
    {id:11,source:'body',ability:'l2ability:ally-basic-bori'},
    {id:12,source:'hero',ability:'l2ability:ally-hero-bori'},
    {id:13,source:'hero',ability:'l2ability:ally-basic-nabi'},
    {id:14,source:'hero',ability:'l2ability:ally-basic-bori'},
  ];
  const first=bg3NewHeroShots(bullets,'bori',seen);
  assert.equal(first.fired,1);
  assert.deepEqual([...first.ids],[10,14]);
  assert.equal(bg3NewHeroShots(bullets,'bori',first.ids).fired,0);
  assert.equal(bg3NewHeroShots([],'mungchi',new Set()).fired,0);
});
