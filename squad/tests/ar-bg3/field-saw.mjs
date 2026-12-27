import test from 'node:test';
import assert from 'node:assert/strict';
import {fieldSawPose,fieldSawFallbackPose,rasterFieldSaw} from '../../assets/pix/bg3-field-art.js';

test('the HD3 saw visibly cycles without moving its pivot, with slower reduced motion',()=>{
 const frames=Array.from({length:16},(_,i)=>rasterFieldSaw(i));
 assert.equal(new Set(frames.map(a=>Buffer.from(a).toString('base64'))).size,16);
 const first=frames[0];
 for(const a of frames){
   assert.equal(a.length,48*48*4);
   const center=(24*48+24)*4; assert.deepEqual(a.slice(center,center+4),first.slice(center,center+4));
   for(let i=3;i<a.length;i+=4)assert.ok(a[i]===0||a[i]===255);
   assert.equal(a[3],0);
 }
 assert.equal(fieldSawPose(0),0);
 assert.equal(fieldSawPose(.05),1);
 assert.equal(fieldSawPose(16/22),0);
 assert.equal(new Set(Array.from({length:16},(_,i)=>fieldSawPose((i+.2)/11,true))).size,16);
 assert.equal(fieldSawPose(.1,true),1);assert.equal(fieldSawPose(.1,false),2);
 for(const reduced of [false,true])assert.equal(new Set(Array.from({length:4},(_,i)=>fieldSawFallbackPose((i+.2)/(reduced?15:30),reduced))).size,4);
});

import {createProductBattleContent} from '../../assets/battle/product.js';
import {createCampaignSession,restoreCampaignSession} from '../../assets/battle/campaign-session.js';
import {newCampaignDisplay,syncCampaignView} from '../../assets/battle/campaign-view.js';
import {prepareLevel,BOSS_GAP} from '../../assets/core.js';
import {EDGE} from '../../assets/battle/geometry.js';
test('saw rails expose actual fixed sway bounds incl clipped edge and after restore',async()=>{const content=await createProductBattleContent(),level=structuredClone(prepareLevel(6,1));for(const k of ['rows','foes','props','saws','marks','divs','lanes','pads','winds','fires','rocks','mines','zones'])level[k]=[];level.saws=[{x:0,z:55},{x:EDGE-.2,z:56}];level.arenaZ=250;level.stopZ=250;let s=createCampaignSession({content,level,runId:'saw-rails',biome:'desert',bossGap:BOSS_GAP,start:64,fire:0,weapon:'rifle'});const screen=newCampaignDisplay(level),amp=content.battle.require('bprop','bprop:saw').data.move.amp;let n=0;const positions=new Map();for(let i=0;i<700&&!s.result();i++){const v=s.view();syncCampaignView(screen,s);const saws=v.field.props.filter(p=>p.def==='bprop:saw');if(saws.length===2){n++;for(const p of saws){const x0=p.z===55?0:EDGE-.2;const expected=[Math.max(-EDGE,x0-amp),Math.min(EDGE,x0+amp)];const q=screen.saws.find(q=>q.id===p.id);assert.ok(q);assert.deepEqual([q.xa,q.xb],expected);assert.equal(q.x,p.x);assert.ok(q.x>=q.xa-1e-9&&q.x<=q.xb+1e-9);if(!positions.has(p.z))positions.set(p.z,new Set());positions.get(p.z).add(p.x);}if(n===60)s=restoreCampaignSession({content,checkpoint:JSON.parse(JSON.stringify(s.checkpoint()))});if(n===240)break;}s.step({tx:-EDGE});}assert.equal(n,240);assert.ok([...positions.values()].every(xs=>xs.size>10));});

test('authored saw bakes rotating blade and wear, restores fixed hub, and reads only advancing render clock',async()=>{const oldI=globalThis.Image,oldD=globalThis.document;const draws=[],wear=[],stack=[];let angle=0,tx=0,ty=0;const ctx={save(){stack.push([angle,tx,ty]);},restore(){[angle,tx,ty]=stack.pop();},translate(x,y){tx+=x;ty+=y;},rotate(a){angle+=a;},drawImage(){draws.push({angle,tx,ty});},fillRect(...rect){wear.push({angle,tx,ty,rect,fill:this.fillStyle});},beginPath(){},arc(){},clip(){}};try{globalThis.Image=class{naturalWidth=128;naturalHeight=128;decode(){return Promise.resolve();}};globalThis.document={createElement:tag=>{assert.equal(tag,'canvas');return {getContext:()=>ctx};}};const {createFieldArt,fieldSawPose}=await import('../../assets/pix/bg3-field-art.js?modeled-saw-test');let ready;const loaded=new Promise(r=>{ready=r;});const art=createFieldArt(true,ready);await loaded;assert.equal(draws.length,32);assert.equal(wear.length,32);for(let i=0;i<16;i++){const a=i*Math.PI*2/16;assert.equal(draws[2*i].angle,a);assert.equal(draws[2*i+1].angle,0);for(const mark of wear.slice(2*i,2*i+2)){assert.equal(mark.angle,a);assert.equal(mark.tx,64*(i+.5));assert.ok(mark.rect[0]>64*.17);}assert.notEqual(wear[2*i].fill,wear[2*i+1].fill);}const calls=[],draw={drawImage(...a){calls.push(a);}};for(const [t,reduce] of [[0,false],[.1,false],[.1,false],[.1,true]])assert.equal(art.saw(draw,60,70,18,t,reduce),true);assert.deepEqual(calls.map(a=>a[1]),[0,64*fieldSawPose(.1),64*fieldSawPose(.1),64*fieldSawPose(.1,true)]);assert.ok(calls.every(a=>a[5]===51&&a[6]===52&&a[7]===18&&a[8]===18));}finally{if(oldI===undefined)delete globalThis.Image;else globalThis.Image=oldI;if(oldD===undefined)delete globalThis.document;else globalThis.document=oldD;}});