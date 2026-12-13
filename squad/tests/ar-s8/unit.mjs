import test from 'node:test';
import assert from 'node:assert/strict';
import {isPortraitAtlas,portraitAtlasTile,paintedPortrait,PORTRAIT_SLOTS} from '../../assets/settlementart.js';

test('U02 F32-02: absent, malformed or unknown portrait keeps the approved pixel fallback',()=>{
  const previousImage=Object.getOwnPropertyDescriptor(globalThis,'Image');
  const previousDocument=Object.getOwnPropertyDescriptor(globalThis,'document');
  Object.defineProperty(globalThis,'document',{configurable:true,value:{createElement:()=>({
    style:{setProperty(){}},children:[],append(...children){this.children.push(...children);},
  })}});
  const fallback=()=>({removed:false,remove(){this.removed=true;}});
  try{
    Object.defineProperty(globalThis,'Image',{configurable:true,value:undefined});
    const missing=fallback();assert.equal(paintedPortrait('mungchi',2,missing),missing);
    Object.defineProperty(globalThis,'Image',{configurable:true,value:class{style={};}});
    const unknown=fallback();assert.equal(paintedPortrait('unknown',2,unknown),unknown);
    const base=fallback(),wr=paintedPortrait('mungchi',2,base),img=wr.children[1];
    assert.equal(img.hidden,true);
    Object.assign(img,{naturalWidth:1,naturalHeight:1});img.onload();
    assert.equal(base.removed,false);assert.equal(img.hidden,true);
    Object.assign(img,{naturalWidth:576,naturalHeight:576});img.onload();
    assert.equal(base.removed,true);assert.equal(img.hidden,false);
    assert.equal(isPortraitAtlas(img),true);
    assert.equal(new Set(PORTRAIT_SLOTS.map(id=>portraitAtlasTile(id).join())).size,9);
    assert.deepEqual(portraitAtlasTile('puppy'),[384,384,192,192]);
  }finally{
    if(previousImage)Object.defineProperty(globalThis,'Image',previousImage);else delete globalThis.Image;
    if(previousDocument)Object.defineProperty(globalThis,'document',previousDocument);else delete globalThis.document;
  }
});

test('U03 F33-04: release a late wake grant and do not drop a newer active lock',async()=>{
  const {createWakeKeeper}=await import('../../assets/platform.js');
  const requests=[];
  let allowed=true;
  const k=createWakeKeeper({request:()=>new Promise(resolve=>requests.push(resolve)),canHold:()=>allowed});
  const fake=()=>({n:0,release(){this.n++;this.event?.();},addEventListener(type,fn){assert.equal(type,'release');this.event=fn;}});
  const prior=k.request();
  assert.equal(await k.request(),false);
  allowed=false;await k.release();
  allowed=true;const current=k.request();
  const fresh=fake();requests[1](fresh);assert.equal(await current,true);
  const late=fake();requests[0](late);assert.equal(await prior,false);
  assert.equal(late.n,1);assert.equal(fresh.n,0);
  late.event?.();
  assert.equal(await k.request(),false);
  await k.release();
  assert.equal(fresh.n,1);
});

test('U03 F33-04: unsupported, rejected or hidden wake acquisition leaves play usable',async()=>{
  const {createWakeKeeper}=await import('../../assets/platform.js');
  const missing=createWakeKeeper({request:async()=>undefined,canHold:()=>true});
  assert.equal(await missing.request(),false);
  const rejected=createWakeKeeper({request:async()=>{throw Error('disabled');},canHold:()=>true});
  assert.equal(await rejected.request(),false);
  assert.equal(await rejected.request(),false);
  let requests=0;
  const hidden=createWakeKeeper({request:()=>++requests,canHold:()=>false});
  assert.equal(await hidden.request(),false);
  assert.equal(requests,0);
});
