// Browser boundary test: actual pinned main handler/store/save/core, only test hook appended in HTTP response.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
import {execFileSync} from 'node:child_process';
import {chromium} from 'playwright';
const root=resolve(process.argv[2]||'.');
const expected=JSON.parse(readFileSync(new URL('./baseline.json',import.meta.url),'utf8'));
assert.equal(execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),expected.productSha);
assert.equal(execFileSync('git',['-C',root,'status','--porcelain','--untracked-files=no'],{encoding:'utf8'}).trim(),'');
const hook=`
window.__arReward={
 setup(st,d,id){s=st;data=d;attract=false;mode='pause';run={id,mode:'endless',seed:st.endless.seed,L:st.L,start:100,fire:10,hero:st.hero};},
 checkpoint:saveRunNow, pending:pendingRun, receive:handleEvents,
 settle(id){return settleEndless(s,id);}, abandon:abandonRun,
 live(){return {parts:data.parts,coins:data.coins,sig:data.mates.mungchi?.sig||0,pick:data.call.pick,best:data.endless.best,runs:data.endless.runs,last:data.lastRunId,eggs:run?.eggs||0};}
};
`;
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.mp3':'audio/mpeg'};
const server=createServer((req,res)=>{
 try{
  let path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  if(path.endsWith('/'))path+='index.html';
  const f=resolve(root,'.'+path);
  if(!f.startsWith(root+sep)){res.writeHead(403).end();return;}
  let bytes=readFileSync(f);
  if(path==='/squad/assets/main.js')bytes=Buffer.concat([bytes,Buffer.from(hook)]);
  res.writeHead(200,{'content-type':mime[extname(f)]||'application/octet-stream'}).end(bytes);
 }catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 browser=await chromium.launch({headless:true});
 const page=await browser.newPage({viewport:{width:390,height:844}});
 const url='http://127.0.0.1:'+server.address().port+'/squad/';
 await page.goto(url);await page.waitForFunction(()=>!!window.__arReward);
 const first=await page.evaluate(async()=>{
   const C=await import('/squad/assets/core.js'), S=await import('/squad/assets/store.js'), R=await import('/squad/assets/roster.js'), M=await import('/squad/assets/mates.js');
   const A=window.__arReward;
   const d=S.defaults();d.maxL=61;d.cur=61;d.endSeen=1;d.set.sound=false;d.set.music=false;M.joinByProgress(d);S.save(d);
   const st=C.newEndless({seed:21,start:100,fire:10,hero:{id:'mungchi',lv:1},unl:1});
   for(let i=0;i<12000&&!st.boss&&st.phase==='run';i++)C.step(st,C.botInput(st));
   if(!st.boss||st.phase!=='arena')throw Error('arena fixture unreachable');
   // Force only terminal HP, then execute actual bossUpdate via step. Not a natural-win test.
   st.boss.hp=0;
   A.setup(st,d,'ar-normal');A.checkpoint();
   const pre=C.snapshot(st),before=A.live();
   C.step(st,C.botInput(st));const events=st.ev.filter(e=>e.t==='segClear');
   if(events.length!==1)throw Error('expected one real segClear');
   const orig=Math.random;Math.random=()=>0;try{A.receive(events);}finally{Math.random=orig;}
   const after=A.live(),saved=JSON.parse(localStorage.getItem('squad.v1')),checkpoint=JSON.parse(localStorage.getItem('squad.run.v1'));
   return {pre,before,after,saved:{parts:saved.parts,coins:saved.coins,sig:saved.mates.mungchi.sig},checkpoint:{bosses:checkpoint.state.endless.bosses,dead:checkpoint.state.boss.dead,eggs:checkpoint.eggs??null,events:checkpoint.state.ev},event:events[0],egg:R.CALL.egg,bank:st.endless.bank};
 });
 assert.equal(first.after.parts-first.before.parts,first.egg);assert.equal(first.after.sig-first.before.sig,1);
 assert.equal(first.after.coins,first.before.coins);assert.equal(first.saved.parts,first.after.parts);assert.equal(first.saved.sig,first.after.sig);
 assert.equal(first.checkpoint.bosses,1);assert.equal(first.checkpoint.dead,true);assert.deepEqual(first.checkpoint.events,[]);
 await page.reload();await page.waitForFunction(()=>!!window.__arReward);
 const second=await page.evaluate(async()=>{
   const C=await import('/squad/assets/core.js'),S=await import('/squad/assets/store.js');
   const A=window.__arReward,r=A.pending(),st=C.restore(r.state);A.setup(st,S.load(),r.id);
   const resumed=A.live();C.step(st,C.botInput(st));const events=st.ev.filter(e=>e.t==='segClear');A.receive(events);
   A.abandon({...r,state:C.snapshot(st)});const after=A.live(),pending=A.pending();
   const again=A.settle(r.id);return {resumed,events,after,pending,again,final:A.live()};
 });
 assert.deepEqual(second.events,[]);assert.equal(second.resumed.parts,first.after.parts);assert.equal(second.resumed.sig,first.after.sig);
 assert.equal(second.after.parts,first.after.parts);assert.equal(second.after.sig,first.after.sig);assert.ok(second.after.coins>first.after.coins);
 assert.equal(second.after.last,'ar-normal');assert.equal(second.pending,null);assert.equal(second.again.paid,false);assert.equal(second.final.coins,second.after.coins);
 // Deliberately simulate interruption between permanent save and run checkpoint.
 const gap=await page.evaluate(async({pre,egg})=>{
   const C=await import('/squad/assets/core.js'),S=await import('/squad/assets/store.js');
   const A=window.__arReward,st=C.restore(structuredClone(pre));A.setup(st,S.load(),'ar-gap');A.checkpoint();
   const before=A.live(),orig=Storage.prototype.setItem,rand=Math.random;
   Storage.prototype.setItem=function(k,v){if(k==='squad.run.v1')throw Error('test checkpoint failure');return orig.call(this,k,v);};
   Math.random=()=>0;
   try{C.step(st,C.botInput(st));A.receive(st.ev.filter(e=>e.t==='segClear'));}finally{Storage.prototype.setItem=orig;Math.random=rand;}
   return {before,after:A.live(),checkpoint:JSON.parse(localStorage.getItem('squad.run.v1')).state.endless.bosses};
 },first);
 assert.equal(gap.after.parts-gap.before.parts,first.egg);assert.equal(gap.checkpoint,0);
 await page.reload();await page.waitForFunction(()=>!!window.__arReward);
 const duplicate=await page.evaluate(async()=>{
   const C=await import('/squad/assets/core.js'),S=await import('/squad/assets/store.js');
   const A=window.__arReward,r=A.pending(),st=C.restore(r.state);A.setup(st,S.load(),r.id);
   const resumedBosses=st.endless.bosses,before=A.live(),rand=Math.random;Math.random=()=>0;try{C.step(st,C.botInput(st));A.receive(st.ev.filter(e=>e.t==='segClear'));}finally{Math.random=rand;}
   return {resumedBosses,before,after:A.live()};
 });
 assert.equal(duplicate.before.parts,gap.after.parts);
 // Graceful reload: the product pagehide handler (main.js:256) re-saves the checkpoint after the
 // failed write, so the resumed state is already past the boss and nothing is paid twice.
 assert.equal(duplicate.resumedBosses,1,'pagehide re-saved checkpoint');
 assert.equal(duplicate.after.parts-duplicate.before.parts,0,'graceful reload: no duplicate');
 assert.equal(duplicate.after.sig-duplicate.before.sig,0);
 // Hard interruption: checkpoint writes keep failing until the page is gone (pagehide save fails too),
 // modelling a crash between permanent save and run checkpoint.
 const crash=await page.evaluate(async({pre})=>{
   const C=await import('/squad/assets/core.js'),S=await import('/squad/assets/store.js');
   const A=window.__arReward,st=C.restore(structuredClone(pre));A.setup(st,S.load(),'ar-crash');A.checkpoint();
   const before=A.live(),orig=Storage.prototype.setItem,rand=Math.random;
   Storage.prototype.setItem=function(k,v){if(k==='squad.run.v1')throw Error('test checkpoint failure (persists until unload)');return orig.call(this,k,v);};
   Math.random=()=>0;
   try{C.step(st,C.botInput(st));A.receive(st.ev.filter(e=>e.t==='segClear'));}finally{Math.random=rand;}
   return {before,after:A.live()};
 },first);
 assert.equal(crash.after.parts-crash.before.parts,first.egg);
 await page.reload();await page.waitForFunction(()=>!!window.__arReward);
 const replay=await page.evaluate(async()=>{
   const C=await import('/squad/assets/core.js'),S=await import('/squad/assets/store.js');
   const A=window.__arReward,r=A.pending(),st=C.restore(r.state);A.setup(st,S.load(),r.id);
   const resumedBosses=st.endless.bosses,before=A.live(),rand=Math.random;Math.random=()=>0;try{C.step(st,C.botInput(st));A.receive(st.ev.filter(e=>e.t==='segClear'));}finally{Math.random=rand;}
   return {id:r.id,resumedBosses,before,after:A.live()};
 });
 assert.equal(replay.id,'ar-crash');assert.equal(replay.resumedBosses,0);
 assert.equal(replay.before.parts,crash.after.parts);
 // Existing defect is recorded, not fixed here: hard interruption pays the boss reward twice.
 assert.equal(replay.after.parts-replay.before.parts,first.egg,'existing hard-interruption duplicate behavior');
 assert.equal(replay.after.sig-replay.before.sig,1);
 console.log(JSON.stringify({first:{...first,pre:undefined},second,gap,duplicate,crash,replay},null,2));
 console.error('AR-T01 reward normal reload/abandon/repeat PASS; graceful-reload no duplicate PASS; hard-interruption duplicate REPRODUCED');
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
