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
