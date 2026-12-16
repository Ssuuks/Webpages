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
  assert.deepEqual(new Set(entries.map(([n])=>n)),new Set(Object.values(HERO_ART).map(h=>h.back)));
  for(const [n,src] of entries){
    assert.equal(source.get(n),src);
    assert.equal(hdSheetSource(n,src),src,n);
    assert.equal(src.s,3);
    assert.equal(src.frames.length,15);
    assert.equal(src.walkFPS,10);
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
