import test from 'node:test';
import assert from 'node:assert/strict';
import {createNativePixelGrid} from '../../assets/pix/bg3-native-roster.js';

test('the default HD3 decoder applies the chosen lines to the corrected sizes',async()=>{
 const saved=[globalThis.document,globalThis.Image];
 const cells={cannon:64,cart:64,mole:76,bomb:76};
 globalThis.Image=class{
   async decode(){
     const id=this.src.pathname.split('/').at(-1).split('-')[1], s=cells[id];
     this.naturalWidth=s*8;this.naturalHeight=s;
   }
 };
 globalThis.document={createElement:makeCanvas};
 function makeCanvas(){
   let target;
   const thisCanvas={width:0,height:0,getContext(){return {
     drawImage(_img,_sx,_sy,w,h,dx,dy){
       target??=new Uint8ClampedArray(thisCanvas.width*thisCanvas.height*4);
       for(let y=6;y<h-6;y++)for(let x=6;x<w-6;x++){
         target.set(x<w/2?[137,95,72,255]:[198,165,121,255],((dy+y)*thisCanvas.width+dx+x)*4);
       }
     },
     getImageData(){return {data:target};},
   };}};
   return thisCanvas;
 }
 try{
   const product=createNativePixelGrid(), compare=createNativePixelGrid({decorateFrame:null});
   const names=Object.keys(cells).map(id=>product.foes[id]);
   assert.deepEqual(await product.load(names),names);
   assert.deepEqual(await compare.load(names),names);
   for(const [id,cell] of Object.entries(cells)){
     const p=product.get(product.foes[id]), c=compare.get(compare.foes[id]);
     assert.equal(p.frames.length,8);
     assert.equal(p.frames[0][2],Math.ceil((cell+2)/3)*3);
     assert.deepEqual(p.frames,c.frames);
     if(id==='mole')assert.deepEqual(p.px.data,c.px.data,id);
     else assert.notDeepEqual(p.px.data,c.px.data,id);
   }
 } finally {
   for(const [i,k] of ['document','Image'].entries())if(saved[i]===undefined)delete globalThis[k];else globalThis[k]=saved[i];
 }
});
