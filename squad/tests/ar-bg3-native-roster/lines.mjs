import {test} from 'node:test';
import assert from 'node:assert/strict';
import {inkNativeFrame,inkRefinedFrame,inkPreviousFrame,linePassFor} from '../../assets/pix/bg3-line-pass.js';
test('outer contour stays within its frame, and no existing opaque pixel loses alpha',()=>{
 const w=20,h=10,a=new Uint8ClampedArray(w*h*4),at=(x,y)=>(y*w+x)*4;
 for(let y=2;y<8;y++)for(let x=2;x<8;x++)a.set(x<5?[130,103,80,255]:[190,160,120,255],at(x,y));
 a.set([100,200,70,255],at(11,3));const original=a.slice();
 const result=inkNativeFrame(a,w,[0,0,10,10],'soldier');
 assert.ok(result.inside>0);assert.ok(result.outside>0);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=at(x,y);
   if(x>=10)assert.deepEqual(a.slice(i,i+4),original.slice(i,i+4));
   if(original[i+3])assert.equal(a[i+3],255);
   if(a[i+3]&&!original[i+3])assert.ok([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>original[at(x+dx,y+dy)+3]===255));
 }
 assert.ok(a[at(4,4)]<original[at(4,4)]); // existing internal equipment seam
 assert.equal(a[at(1,1)+3],0);
});
test('non-target groups and flat interiors do not gain internal seams',()=>{
 const a=new Uint8ClampedArray(9*9*4);
 for(let y=1;y<8;y++)for(let x=1;x<8;x++)a.set([120,110,100,255],(y*9+x)*4);
 const before=a.slice();assert.deepEqual(inkNativeFrame(a,9,[0,0,9,9],'hero'),{inside:0,outside:0});
 assert.deepEqual(a,before);
 const fx=inkNativeFrame(a,9,[0,0,9,9],'boss-mid');assert.equal(fx.inside,0);assert.ok(fx.outside>0);
});

test('an authored dark rim is not thickened and enclosed negative space stays transparent',()=>{
 const w=14,a=new Uint8ClampedArray(w*w*4), at=(x,y)=>(y*w+x)*4;
 for(let y=3;y<=10;y++)for(let x=3;x<=10;x++){
   if(x===6&&y===6)continue;
   const rim=x===3||x===10||y===3||y===10;
   a.set(rim?[82,62,54,255]:[168,139,111,255],at(x,y));
 }
 const before=a.slice(),res=inkRefinedFrame(a,w,[0,0,w,w],'enemy','grunt');
 assert.equal(res.outside,0);
 assert.equal(a[at(6,6)+3],0);
 for(let y=4;y<=9;y++)assert.deepEqual(a.slice(at(3,y),at(3,y)+4),before.slice(at(3,y),at(3,y)+4));
});
test('visually reviewed enemies keep authored pixels and silhouettes in every pose',()=>{
 const w=14,a=new Uint8ClampedArray(w*w*4);
 for(let y=3;y<=10;y++)for(let x=3;x<=10;x++)a.set([132,88,116,255],(y*w+x)*4);
 for(const id of ['leap','mole','thief','firez']){
   const img=a.slice();
   assert.deepEqual(inkNativeFrame(img,w,[0,0,w,w],'enemy',id),{inside:0,outside:0});
   assert.deepEqual(img,a);
 }
 const img=a.slice();
 assert.ok(inkNativeFrame(img,w,[0,0,w,w],'enemy','spit').outside>0);
});

test('mixed preview matches Previous pass except the four authored-line enemies',()=>{
 const w=14,a=new Uint8ClampedArray(w*w*4),frame=[0,0,w,w];
 for(let y=3;y<=10;y++)for(let x=3;x<=10;x++)a.set([132,88,116,255],(y*w+x)*4);
 for(const [group,id] of [['enemy','leap'],['enemy','mole'],['enemy','thief'],['enemy','firez'],['enemy','ice'],['enemy','officer'],['enemy','grunt'],['soldier','marksman'],['vehicle','tank'],['hero','mungchi']]){
   const actual=a.slice(),expected=a.slice();
   const refined=['leap','mole','thief','firez'].includes(id);
   assert.equal(linePassFor(group,id),refined?'refined':'previous');
   const pass=refined?inkRefinedFrame:inkPreviousFrame;
   assert.deepEqual(inkNativeFrame(actual,w,frame,group,id),pass(expected,w,frame,group,id));
   assert.deepEqual(actual,expected,id);
 }
});

test('the individually retouched Mycelium never receives a second layer of ink',()=>{
 const data=new Uint8ClampedArray(14*14*4).fill(155),before=data.slice();
 assert.equal(linePassFor('boss-mid','mid-mycelium'),'hand-retouched');
 assert.deepEqual(inkNativeFrame(data,14,[0,0,14,14],'boss-mid','mid-mycelium'),{inside:0,outside:0});
 assert.deepEqual(data,before);
});
