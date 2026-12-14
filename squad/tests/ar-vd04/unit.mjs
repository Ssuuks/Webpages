import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {vdCamera,createVDMap} from '../../assets/vd04map.js';
import {VD04} from '../../assets/vd04/layout.js';
const dimensions={ 'base.webp':[2074,2132],'early1.webp':[1374,2031],'later2.webp':[1386,1426],'later3.webp':[679,1316],'later4.webp':[1386,1852],'later5.webp':[1790,926],'sprites0.webp':[2047,1306] };
const hashes={'base.webp':'823e6100a2ed667fa404f26ca781cc33209a88b5c480ddb570bb198ad4ba7a4b','early1.webp':'40f0eed2ee0c07370b0940c13e3ace9cf2a9882f5754ab7da06fbc0b37218be6','later2.webp':'e8099167039e074bef98177e33fdb4c0d1316d655fc7e0e71a2ef9561133adb6','later3.webp':'4833c978b1e7b55867885afd1cea9e421a015a73229e271dbce4ad1b9b2e5ebf','later4.webp':'84612c8f6930091c3cb07c1164de0806de6b7a2b429d46bb7932220879477db2','later5.webp':'e4de2e1227e0d245e9f39d29c4021dee236205dbbd9291ab5e8b874481af992c','sprites0.webp':'afc62ade6da4da8f83311ee74f339381acab9c497d97bd3fa60f69cf47f00166'};
for(const [f,h] of Object.entries(hashes))assert.equal(createHash('sha256').update(readFileSync(new URL('../../assets/vd04/'+f,import.meta.url))).digest('hex'),h);
for(const [n,[page,x,y,w,h]] of Object.entries(VD04.assets)){assert(dimensions[page],n);assert(x>=0&&y>=0&&w>0&&h>0&&x+w<=dimensions[page][0]&&y+h<=dimensions[page][1],n);}
assert.deepEqual(VD04.stages.map(s=>s.length),[43,69,127,111]);for(const s of VD04.stages)for(const [n,x,y,w,h] of s){assert(VD04.assets[n]);assert(!n.startsWith('npc'));assert([x,y,w,h].every(Number.isFinite)&&w>0&&h>0);}
for(const [w,h] of [[360,640],[390,844],[412,915],[360,800]])for(let stage=1;stage<=4;stage++){
 const a=vdCamera(stage,w,h,{x:-1e5,y:-1e5,z:1}),b=vdCamera(stage,w,h,{x:1e5,y:1e5,z:1});assert.equal(a.x===b.x,stage<3);assert.equal(a.y===b.y,stage===1);for(const c of [a,b])assert(c.left>=-1e-8&&c.top>=-1e-8&&c.left+w/c.scale<=2765+1e-8&&c.top+h/c.scale<=2843+1e-8);if(stage===2){assert(b.top+h/b.scale>=2843-1e-8);assert(a.left<235&&a.left+w/a.scale>1005);}if(stage>=3)assert(vdCamera(stage,w,h,{x:1480,y:1710,z:2}).scale>vdCamera(stage,w,h,{x:1480,y:1710,z:1}).scale);
}
assert.equal(vdCamera(1,0,640),null);
// Simulated DOM/canvas tests exercise the actual renderer/load and input paths.
let calls=[], handlers={}, errors=[];const ctx={setTransform(){},clearRect(){},save(){},scale(){},translate(){},restore(){},drawImage(...a){calls.push(a);}};const canvas={style:{},setAttribute(){},getContext(){return ctx;},addEventListener(n,f){handlers[n]=f;},setPointerCapture(){},remove(){}};
globalThis.document={createElement(){return canvas;}};globalThis.window={devicePixelRatio:2};globalThis.ResizeObserver=class{observe(){}disconnect(){}};globalThis.Image=class{set src(v){this.url=v;queueMicrotask(()=>this.onload());}};
const host={clientWidth:390,clientHeight:844,append(){}};const map=createVDMap(host,{onError:e=>errors.push(e)});
for(let s=1;s<=4;s++){calls=[];assert(await map.setStage(s));assert(map.ready);assert(calls.length>1);const before=map.camera;handlers.pointerdown({pointerId:1,clientX:300,clientY:400,button:0});handlers.pointermove({pointerId:1,clientX:100,clientY:200});handlers.pointerup({pointerId:1});assert.equal(before.x===map.camera.x,s<3);assert.equal(before.y===map.camera.y,s===1);}
const [old,latest]=await Promise.all([map.setStage(3),map.setStage(1)]);assert(!old&&latest&&map.stage===1);const n=calls.length;map.setActive(false);map.reset();assert.equal(calls.length,n);map.setActive(true);assert(calls.length>n);assert.equal(errors.length,0);map.dispose();
console.log('VD04: 7 binary hashes, 56 atlas entries, 350 layer placements, 16 viewport/stage camera cases, simulated canvas/drag/race/active PASS');
