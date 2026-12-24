// 도트 그림판(hero-fx-*.js · common-fx.js): 장면마다 모양이 달라지고, 공용 신호마다 그림이 있고, 맞은 몸의 디테일이 남는다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {HeatRaster,DENSITY,createFxSheets} from '../../assets/pix/hero-fx-sheet.js';
import {FX_CLIPS,FX_RAMPS} from '../../assets/pix/hero-fx-clips.js';
import {createCommonFx} from '../../assets/pix/common-fx.js';
import {createVfxBinding} from '../../assets/pix/bg3-vfx-binding.js';
import {HERO_FX,createHeroVfx} from '../../assets/pix/hero-vfx.js';
import {Raster,heated,rgb} from '../../assets/pix/raster.js';

const S=16*DENSITY;
const bake=(name,k,v=1)=>{const c=FX_CLIPS[name],m=Math.ceil(c.box*S)+2,r=new HeatRaster(m*2+1,m*2+1,m,m);c.frames[k][1](r,S,0,v);return r;};

test('every clip is a real flipbook: each frame paints, differs from the one before it, and stays inside its box',()=>{
  for(const [name,clip] of Object.entries(FX_CLIPS)){
    let last=null;
    clip.frames.forEach(([ms],k)=>{
      assert.ok(ms>0,name);
      const r=bake(name,k);
      assert.ok(r.px.some(Boolean),`${name} ${k} paints`);
      if(last)assert.notDeepEqual(r.px,last,`${name} ${k} is a new drawing`);
      last=r.px;
      assert.ok(Math.max(...r.px)<=12,name);
    });
  }
});

test('all eleven heroes use the pixel sheet, own their cast, and name only clips and ramps that exist',()=>{
  const vfx=createHeroVfx();
  assert.equal(Object.keys(HERO_FX).length,11);
  for(const [id,h] of Object.entries(HERO_FX)){
    assert.equal(vfx.ownsCast(id),true,id);
    for(const [ramp,clip] of h.clips){assert.ok(FX_RAMPS[ramp],`${id} ${ramp}`);assert.ok(FX_CLIPS[clip],`${id} ${clip}`);}
  }
});

test('shared signals have a pixel scene; an unknown signal falls back to the old drawing',()=>{
  const fx=createCommonFx(), g={};
  for(const key of ['hit','armorHit','heavyHit','snipeHit','bossImpact','explosion','death','dustHit','heal','reinforce']){
    assert.equal(fx.paint(g,key,0,0,.02,14,{seed:3}),true,key);
    assert.ok(fx.seconds(key)>.1&&fx.seconds(key)<=.7,key);
  }
  assert.equal(fx.paint(g,'shield',0,0,.02,14),false);
  assert.equal(fx.seconds('shield'),0);
});

test('the binding hands signals to the sheet once, and an explosion the renderer already draws is not doubled',()=>{
  const run=sheet=>{
    const b=createVfxBinding(undefined,{sheet}), s={tick:1,bullets:[],foes:[{id:1,hp:5,x:0,z:5}],squad:{x:0,z:0}};
    b.consume(s,[],0);
    b.consume({...s,tick:2,foes:[{id:1,hp:3,x:0,z:5}]},[{t:'boom',x:0,z:5,r:2},{t:'kill',x:1,z:5},{t:'kill',x:1,z:15}],.05);
    const g=new Proxy({},{get:()=>()=>{},set:()=>true});b.world(g,(x,y,z)=>({x,y,s:12}),.06);return b;
  };
  const keys=[];
  run({seconds:()=>.2,paint:(g,key,x,y,sec,s)=>{assert.equal(s,12);assert.ok(sec>=0);keys.push(key);return true;}});
  assert.deepEqual(keys.sort(),['death','hit']);
  assert.doesNotThrow(()=>run(null));
});

test('the power-up light is made of short pixel pieces, never a full-width see-through pillar',()=>{
  const rects=[],g={fillStyle:'',fillRect:(x,y,w,h)=>rects.push([w,h])};
  for(let t=.02;t<.9;t+=.05)createCommonFx().surge(g,100,200,14,1.5,t,.9,'#ff7ad9',true);
  assert.ok(rects.length>50);
  assert.ok(rects.every(([w,h])=>w<=4&&h>0&&h<14*7));
  assert.ok(rects.length/18<130,'draw calls per frame stay small');
});

test('a struck body heats up but keeps its outline and shading',()=>{
  const R=new Raster(4,1);['#120a14','#5a3050','#c89a80',0].forEach((c,i)=>{R.a[i]=c;});
  const H=heated(R), lum=c=>rgb(c).reduce((a,b)=>a+b,0);
  assert.ok(lum(H.a[0])<160,'outline stays dark');
  assert.ok(lum(H.a[1])>lum(R.a[1])&&lum(H.a[2])>lum(H.a[1]),'light sides rise in order');
  assert.ok(!H.a[3]);assert.equal(R.a[1],'#5a3050');
});

test('without a document (tests, server) the sheet draws nothing and never throws',()=>{
  const s=createFxSheets();
  assert.equal(s.play({},'fox','punch',.01,0,0,16),false);
  assert.doesNotThrow(()=>s.warm([['fox','punch',16,0,0]]));
});
