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
const cam=near=>(x,y,z)=>{const s=near*18/(18+z);return {x:97+x*s,y:300-(y+z*.5)*s,s};};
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
    const rec=createFxSheets().rehearsal();vfx.rehearse(id,[cam(16)],rec);rec.plan.forEach(f=>f());
    const jobs=[...rec.jobs.values()].filter(j=>!j.glove);
    assert.ok(jobs.length>20&&jobs.length<400,`${id} ${jobs.length} scenes`);
    for(const j of jobs){assert.ok(FX_RAMPS[j.ramp],`${id} ${j.ramp}`);assert.ok(FX_CLIPS[j.name].frames[j.k],`${id} ${j.name}`);}
    assert.equal(h.sheet,true);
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
  assert.doesNotThrow(()=>s.prepare(s.rehearsal()));
});

/* 화소를 받는 가짜 캔버스: 굽는 수를 센다 */
async function withCanvas(run){
  const had=globalThis.document;
  globalThis.document={createElement:()=>({width:0,height:0,getContext(){return {createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){},fillRect(){},set fillStyle(v){}};}})};
  try{return await run();}finally{if(had===undefined)delete globalThis.document;else globalThis.document=had;}
}
const screen=()=>({n:0,save(){},restore(){},translate(){},scale(){},drawImage(){this.n++;},fillRect(){},beginPath(){},measureText:()=>({width:0}),strokeText(){},fillText(){}});

test('once a hero is prepared, a whole fight bakes nothing new for any hero',()=>withCanvas(async()=>{
  for(const id of Object.keys(HERO_FX)){
    const sheets=createFxSheets(1e9),vfx=createHeroVfx(sheets),project=cam(16.3),rec=sheets.rehearsal();
    vfx.rehearse(id,[project],rec);await sheets.prepare(rec);
    const ready=sheets.stats().baked,g=screen(),reach=HERO_FX[id].reach??18;
    assert.equal(sheets.stats().missed,0);
    for(let i=0,act=0;i<240;i++){
      const t=i/60,ev=[];
      if(i===30)ev.push({t:'heroCast',id,x:.4,z:2});
      if(i%12===0){act++;const z=2.6+(i*.37)%(reach-1),x=((i*.71)%5)-2.5;for(const phase of ['instant','pulse','hit','hit'])for(const k of ['heroBasicVfx','heroSkillVfx'])ev.push({t:k,phase,act,x,z});}
      sheets.frame(true);vfx.events({hero:{id},foes:[]},ev,t,{shake(){},flash(){}});
      vfx.draw(g,project,t,{id,act:i>30?1:0,R:1.3+(i%60)/60,squad:{x:.2,z:0},hero:{x:.3,z:2}});
    }
    assert.ok(g.n>50,id+' draws');
    assert.ok(sheets.stats().baked-ready<=1,`${id} baked ${sheets.stats().baked-ready} in battle`);
  }
}));

test('without preparation at most one scene is baked per frame, and the memory cap holds',()=>withCanvas(async()=>{
  const sheets=createFxSheets(2e5),g=screen();
  for(let i=0;i<60;i++){
    const before=sheets.stats().baked;sheets.frame(true);
    for(const [ramp,clip] of [['fox','punch'],['nabi','pierce'],['fire','blast'],['lead','chip'],['lead','poof']])sheets.play(g,ramp,clip,(i%8)/60,50,50,8+i%9,0,i%3);
    assert.ok(sheets.stats().baked-before<=1);
    assert.ok(sheets.stats().bytes<=2e5);
  }
  assert.ok(g.n>0);
}));

test('cold gloves share the frame budget and remain visible even after it is spent',()=>withCanvas(async()=>{
  const sheets=createFxSheets(),g=screen();let pixels=0;
  g.fillRect=()=>{pixels++;};
  sheets.frame(true);
  assert.equal(sheets.play(g,'fox','punch',.01,50,50,16),true);
  sheets.glove(g,50,50,16,true,0,true);
  sheets.glove(g,50,50,18,false,.22,false);
  assert.equal(sheets.stats().baked,1,'gloves cannot bypass the common budget');
  assert.ok(pixels>0,'cold gloves still draw their original pixel silhouette');
  sheets.frame(true);
  const before=sheets.stats().baked,n=g.n;
  sheets.glove(g,50,50,16,true,0,true);
  assert.equal(sheets.stats().baked-before,1);
  assert.equal(g.n,n+1,'next frame uses the baked glove');
  const prep=sheets.rehearsal();
  prep.glove(null,0,0,18,false,.22,false);await sheets.prepare(prep);
  sheets.frame(true);
  const ready=sheets.stats().baked,draws=g.n;
  sheets.glove(g,50,50,17,true,0,true);
  sheets.glove(g,50,50,19,false,.22,false);
  assert.equal(sheets.stats().baked,ready,'nearby sizes reuse matching orientation and palette');
  assert.equal(g.n,draws+2,'both cached silhouettes remain visible');
}));

test('a missing size borrows its nearest neighbour instead of baking',()=>withCanvas(async()=>{
  const sheets=createFxSheets(),g=screen(),rec=sheets.rehearsal();
  rec.play(null,'fox','punch',0,0,0,16);await sheets.prepare(rec);
  const {baked}=sheets.stats();sheets.frame(true);
  assert.equal(sheets.play(g,'fox','punch',.01,0,0,12),true);
  assert.equal(sheets.stats().baked,baked);assert.equal(sheets.stats().missed,1);
}));

test('leftover preparation waits for idle time while the battle is moving',()=>withCanvas(async()=>{
  const sheets=createFxSheets(),rec=sheets.rehearsal();for(const s of [8,12,16,22])rec.play(null,'fire','blast',0,0,0,s);
  let idle=null;globalThis.requestIdleCallback=f=>{idle=f;};
  try{
    sheets.frame(true);const done=sheets.prepare(rec,true);
    assert.equal(sheets.stats().baked,0);
    idle({timeRemaining:()=>1});assert.equal(sheets.stats().baked,0,'no room, no baking');
    for(let i=0;i<200&&sheets.stats().baked<rec.jobs.size;i++)idle({timeRemaining:()=>40});
    assert.equal(await done,rec.jobs.size);
  }finally{delete globalThis.requestIdleCallback;}
}));
