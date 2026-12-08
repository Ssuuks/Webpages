// Independent B02 evidence; no product code, data or acceptance changes.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {evidence} from './helpers/browser-evidence.mjs';
import {defaults,sceneReached,totalStars} from '../assets/store.js';
import {syncRaid} from '../assets/guard.js';
import {joinByProgress} from '../assets/mates.js';
import {heroesEarned} from '../assets/roster.js';
import {SCENES} from '../assets/story.js';
import {SIM} from '../assets/core.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),base=process.env.B02_BASELINE;
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.woff':'font/woff','.woff2':'font/woff2'};
async function serve(){
  const s=http.createServer(async(req,res)=>{
    try{
      let p=decodeURIComponent(new URL(req.url,'http://localhost').pathname),dir=root;
      if(p.startsWith('/baseline/')){p=p.slice('/baseline'.length);dir=base;}
      if(p.endsWith('/'))p+='index.html';
      if(p.endsWith('/__b02.html')){res.writeHead(200,{'content-type':'text/html'}).end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;background:#15121b;overflow:hidden}canvas{display:block;image-rendering:pixelated}</style><canvas id="cv"></canvas>');return;}
      const file=path.resolve(dir,'.'+p);if(!file.startsWith(dir+path.sep)){res.writeHead(403).end();return;}
      res.writeHead(200,{'content-type':MIME[path.extname(file)]||'application/octet-stream'}).end(await fs.readFile(file));
    }catch{res.writeHead(404).end();}
  });
  await new Promise(resolve=>s.listen(0,'127.0.0.1',resolve));return s;
}
const bossIds=['boss','boss_snow','boss_city','boss_forest','boss_lava','boss_park'];
const heroIds=['mungchi','bori','nabi','fox','penguin','cat','sprite','newt','puppy'];
const spIds=['medic','sniper','rocket','flame'];
async function context(browser){return browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});}
async function setup(page,url,candidate){
  await page.goto(url);
  return page.evaluate(async({candidate,bossIds,heroIds,spIds})=>{
    const C=await import('./assets/core.js'),R=await import('./assets/render.js'),A=await import('./assets/pix/atlas.js'),P=await import('./assets/pix/raster.js'),Art=await import('./assets/pix/art.js'),Roster=await import('./assets/roster.js');
    const cv=document.querySelector('#cv'),renderer=R.createRenderer(cv);
    renderer.resize(390,844,1);renderer.setShake(false);
    const boot=performance.now();await renderer.ready;
    const bootMs=performance.now()-boot;
    const scratch=document.createElement('canvas'),g=scratch.getContext('2d',{willReadFrequently:true});
    const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage;
    function bytes(img,x,y,w,h){scratch.width=w;scratch.height=h;draw.call(g,img,x,y,w,h,0,0,w,h);return g.getImageData(0,0,w,h).data;}
    function hash(a){let h=2166136261;for(let i=0;i<a.length;i++){h^=a[i];h=Math.imul(h,16777619);}return (h>>>0).toString(16);}
    const key=(a,w,h)=>w+'x'+h+':'+hash(a);
    const image=url=>new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=url;});
    const atlas=A.createAtlas({groupOf:n=>bossIds.includes(n)?n:null}),expected=new Map(),dims=new Set();
    const delta=[],sourceErrors=[];let verified=0,lods=0;
    if(candidate){
      // Original PNG vs decoded pixels, not merely its recorded Git SHA.
      const manifest=await (await fetch('./art-concepts/remaster/batches/B02/manifest.json')).json();
      for(const f of manifest.files.filter(f=>f.boss)){
        const png=await image('./'+f.path.replace(/^squad\//,''));
        if(png.naturalWidth!==432||png.naturalHeight!==312)throw Error('source dimensions '+f.path);
        for(let i=0;i<11;i++){
          const r=A.directBossRaster(f.boss,i,f.variant==='normal'?'':f.variant);
          const a=bytes(png,(i%4)*108,Math.floor(i/4)*104,108,104),rgba=P.toRGBA(r);
          // Ignore undefined RGB in transparent PNG cells, not alpha.
          let bad=0;for(let j=0;j<a.length;j+=4){if(a[j+3]!==rgba[j+3]||(a[j+3]&&(a[j]!==rgba[j]||a[j+1]!==rgba[j+1]||a[j+2]!==rgba[j+2])))bad++;}
          if(bad)sourceErrors.push({file:f.path,frame:i,bad});verified++;
        }
      }
      for(const name of bossIds){
        const a=A.directBossRaster(name,0),b=A.directBossRaster(name,0,'rage');let n=0,d=0,min=Infinity;
        for(let j=0;j<a.a.length;j++)if(a.a[j]){n++;d+=P.deltaE(a.a[j],b.a[j]);}
        for(const c of new Set(b.a.filter(Boolean)))for(const red of Art.SEMANTIC.bad)min=Math.min(min,P.deltaE(c,red));
        delta.push({name,mean:d/n,minSemanticRed:min});
      }
    }
    for(const name of bossIds){
      const sh=Art.SHEETS[name];
      for(const variant of ['', 'rage'])for(let i=0;i<11;i++)for(let j=0;j<4;j++){
        const q=atlas.get(name,i,j,variant);
        const a=bytes(q.img,q.sx,q.sy,q.w,q.h);
        if(!a.some((x,i)=>i%4===3&&x>0))throw Error('empty LOD '+name+i+j+variant);
        const k=key(a,q.w,q.h),ls=expected.get(k)||[];
        ls.push({name,frame:i,lod:j,variant});expected.set(k,ls);dims.add(q.w+'x'+q.h);lods++;
      }
    }
    const crowns=new Map();
    for(const name of ['crown_elite','crown_king'])for(let i=0;i<2;i++)for(let j=0;j<4;j++){
      const q=atlas.get(name,i,j);crowns.set(key(bytes(q.img,q.sx,q.sy,q.w,q.h),q.w,q.h),name);dims.add(q.w+'x'+q.h);
    }
    const portraits={},icons={},painted={};let portraitMismatch=[];
    const portraitImg=await image('./assets/town/portraits.webp');
    for(const [i,id] of heroIds.entries()){
      const c=renderer.portrait(id,1);
      portraits[id]=c.toDataURL();
      const ex=document.createElement('canvas');ex.width=32;ex.height=32;const x=ex.getContext('2d');
      x.fillStyle=Art.OUT;x.fillRect(0,0,32,32);x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';
      x.drawImage(portraitImg,(i%3)*192,Math.floor(i/3)*192,192,192,1,1,30,30);
      painted[id]=key(bytes(ex,0,0,32,32),32,32);
      const normalized=document.createElement('canvas');normalized.width=32;normalized.height=32;const ng=normalized.getContext('2d');ng.imageSmoothingEnabled=false;ng.drawImage(c,0,0,32,32);
      if(candidate&&key(bytes(normalized,0,0,32,32),32,32)!==painted[id])portraitMismatch.push(id);
    }
    for(const id of spIds){const c=renderer.icon(id,1);icons[id]=c.toDataURL();}
    let hits=[],cache=new WeakMap();
    function observe(){
      hits=[];cache=new WeakMap();
      proto.drawImage=function(img,...args){
        if(this.canvas===cv&&args.length===8){
          const [sx,sy,w,h]=args;
          if(dims.has(w+'x'+h)||w===32&&h===32){
            let m=cache.get(img);if(!m){m=new Map();cache.set(img,m);}
            const region=[sx,sy,w,h].join(',');let k=m.get(region);
            if(!k){k=key(bytes(img,sx,sy,w,h),w,h);m.set(region,k);}
            const match=expected.get(k),crown=crowns.get(k),face=Object.keys(painted).find(id=>painted[id]===k);
            if(match||crown||face)hits.push({match,crown,face});
          }
        }
        return draw.call(this,img,...args);
      };
    }
    function stop(){proto.drawImage=draw;}
    function snapshot(L,raid=false){
      const s=raid?C.newRaid({k:1,c:1,n:80,gun:10,armor:10,lead:{id:'mungchi'},fixedFront:true}):C.newGame(C.buildLevel(L,0,false,1),{start:600,fire:8,hero:{id:'mungchi',lv:5}});
      for(let i=0;i<14000&&!s.boss&&s.phase!=='lost';i++)C.step(s,C.botInput(s));
      if(!s.boss)throw Error('engine fixture did not reach arena '+L+' '+s.phase+' '+s.tick);
      return s;
    }
    window.__b02={renderer,observe,stop,snapshot,expected,painted,async show(L,raid,variant,pose){
      stop();renderer.reset();
      const s=snapshot(L,raid);const bid=Roster.biomeOf(s.L).id,name=Art.skinOf('boss',bid);
      await renderer.prepBiome(bid);
      // Controlled visual fixture derived from an actual engine-generated arena.
      // No claim that these pose/rage choices occurred naturally.
      s.boss.enraged=variant==='rage';s.boss.hitT=-9;s.boss.clash=false;s.boss.dash=null;
      s.boss.z=s.squad.z+(pose==='far'?24:10);s.boss.x=0;
      s.boss.slam=pose==='windup'?{x0:-1,x1:1,t:0.5,T:1}:null;
      observe();renderer.draw(s,1,0.06,s.squad.z);stop();
      const body=hits.flatMap(h=>h.match||[]).filter(h=>h.name===name&&h.variant===variant);
      const got={L:s.L,raid,variant,pose,name,body,all:hits,info:renderer.info,frame:cv.toDataURL()};
      const ms=[];
      for(let i=0;i<45;i++){s.t+=1/60;const t=performance.now();renderer.draw(s,1,1/60,s.squad.z);ms.push(performance.now()-t);}
      ms.sort((a,b)=>a-b);
      got.perf={median:ms[22],p95:ms[42],info:renderer.info};
      return got;
    },async cut(raid){
      stop();renderer.reset();const s=snapshot(5,raid);await renderer.prepBiome(Roster.biomeOf(s.L).id);
      s.hero.charge=1;s.hero.act=0;C.step(s,{dir:0,skill:true});
      const cast=s.ev.find(e=>e.t==='heroCast');
      if(!cast)throw Error('engine did not emit heroCast');
      renderer.events(s,s.ev);observe();renderer.draw(s,1,.08,s.squad.z);stop();
      return {event:cast,hits,frame:cv.toDataURL(),info:renderer.info};
    }};
    return {bootMs,verified,sourceErrors,lods,delta,portraitMismatch,portraits,icons,info:renderer.info};
  },{candidate,bossIds,heroIds,spIds});
}
test('B02 exact source, real atlas LOD, 390x844 renderer and before/after screenshots',{timeout:300000},async()=>{
  assert.ok(base,'baseline worktree required');
  const server=await serve(),browser=await chromium.launch({headless:true}),origin='http://127.0.0.1:'+server.address().port;
  try{
    const oldCtx=await context(browser),newCtx=await context(browser);
    const old=await oldCtx.newPage(),page=await newCtx.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));old.on('pageerror',e=>errors.push('baseline '+e.message));
    const rec=await evidence(newCtx,page,'b02','mobile-render',errors);
    try{
      const a=await setup(old,origin+'/baseline/squad/__b02.html',false),b=await setup(page,origin+'/squad/__b02.html',true);
      console.log('B02 source and boot',JSON.stringify({baseline:{bootMs:a.bootMs,info:a.info},candidate:{bootMs:b.bootMs,info:b.info,verified:b.verified,sourceErrors:b.sourceErrors,lods:b.lods,delta:b.delta,portraitMismatch:b.portraitMismatch}}));
      assert.equal(b.verified,132);assert.deepEqual(b.sourceErrors,[]);assert.equal(b.lods,528);
      for(const x of b.delta){assert.ok(x.mean>=20,x.name+' rage deltaE '+x.mean);assert.ok(x.minSemanticRed>=15,x.name+' semantic red '+x.minSemanticRed);}
      assert.deepEqual(b.portraitMismatch,[]);assert.equal(new Set(Object.values(b.portraits)).size,9);
      for(const id of heroIds)assert.notEqual(a.portraits[id],b.portraits[id],id+' unchanged portrait');
      assert.equal(new Set(Object.values(b.icons)).size,4);
      for(const id of spIds)assert.notEqual(a.icons[id],b.icons[id],id+' unchanged icon');
      for(const [L,raid] of [[10,false],[20,false],[30,false],[40,false],[50,false],[60,false],[5,true]]){
        for(const [variant,pose] of [['','far'],['rage','windup']]){
          const x=await old.evaluate(args=>window.__b02.show(...args),[L,raid,variant,pose]);
          const y=await page.evaluate(args=>window.__b02.show(...args),[L,raid,variant,pose]);
          console.log('B02 draw source',JSON.stringify({L,raid,variant,pose,name:y.name,body:y.body,crowns:y.all.filter(h=>h.crown),baseline:x.perf,candidate:y.perf}));
          assert.ok(x.body.length,'baseline boss sprite not actually drawn '+L);
          assert.ok(y.body.length,'new boss sprite not actually drawn '+L);
          if(pose==='windup')assert.ok(y.body.some(x=>x.frame===4),'windup frame absent');
          assert.notEqual(y.frame,x.frame,'unchanged actual canvas '+L+' '+variant);
          assert.equal(y.perf.info.lateBakes,0);assert.ok(y.perf.info.pages<=x.perf.info.pages+1);
          assert.ok(Number.isFinite(y.perf.p95));
          await rec.capture((raid?'fixed':'campaign')+'-'+L+'-'+(variant||'normal')+'-'+pose);
          await old.screenshot({path:path.join(process.env.SQUAD_BROWSER_ARTIFACTS||'/tmp','baseline-'+(raid?'fixed':'campaign')+'-'+L+'-'+(variant||'normal')+'.png')});
        }
      }
      for(const raid of [false,true]){
        const x=await page.evaluate(raid=>window.__b02.cut(raid),raid);
        assert.ok(x.hits.some(h=>h.face==='mungchi'),'new cut-in face not actually drawn');
        assert.equal(x.info.lateBakes,0);await rec.capture((raid?'fixed':'campaign')+'-skill-cut');
      }
      assert.deepEqual(errors,[]);
    }finally{await rec.finish();await oldCtx.close();await newCtx.close();}
  }finally{await browser.close();await new Promise(r=>server.close(r));}
});
function fixture(){
  const d=defaults();d.maxL=6;d.cur=5;d.plays=5;d.stars={1:2,2:2,3:2,4:2,5:2};joinByProgress(d);syncRaid(d);
  d.seenHeroes=heroesEarned(d.maxL,totalStars(d));d.story.seen=SCENES.filter(s=>sceneReached(d,s.when)).map(s=>s.id);d.seenSim=SIM;d.nagged=1;d.town.news=[];
  Object.assign(d.tips,{townStory:1,story:1,endgame:1,moved:1});d.guard.n=80;d.guard.gun=10;d.guard.armor=10;d.upg.start=10;d.upg.fire=10;d.deck.lead='mungchi';d.set.autoSkill=true;return d;
}
test('B02 actual mobile game boot, campaign and fixed raid, offline cache',{timeout:240000},async()=>{
  const server=await serve(),browser=await chromium.launch({headless:true}),origin='http://127.0.0.1:'+server.address().port;
  try{
    for(const raid of [false,true]){
      const ctx=await context(browser),page=await ctx.newPage(),errors=[];
      await ctx.addInitScript({content:'if(!localStorage.getItem("squad.v1"))localStorage.setItem("squad.v1",'+JSON.stringify(JSON.stringify(fixture()))+');'});
      page.on('pageerror',e=>errors.push(e.message));const rec=await evidence(ctx,page,'b02',raid?'live-fixed':'live-campaign',errors);
      try{
        await page.goto(origin+'/squad/');await page.locator('#scrTown').waitFor({state:'visible'});await page.waitForTimeout(2500);
        const initial=await page.evaluate(async()=>{const r=window.__squadRenderer;const t=performance.now();await r.ready;return {bootMs:performance.now()-t,info:r.info};});
        if(!raid){
          // localhost is a secure context; production auto-register is HTTPS only.
          await page.evaluate(async()=>{await navigator.serviceWorker.register('./sw.js');await navigator.serviceWorker.ready;});
          await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:30000});
          const cache=await page.evaluate(async()=>{const names=await caches.keys(),c=await caches.open(names.find(n=>n.startsWith('squad-')));const req=await c.keys();let bytes=0;for(const r of req)bytes+=(await (await c.match(r)).arrayBuffer()).byteLength;return {names,count:req.length,bytes,boss:req.some(r=>r.url.endsWith('/boss-direct.js')),portrait:req.some(r=>r.url.endsWith('/portraits.webp'))};});
          assert.ok(cache.boss&&cache.portrait);console.log('B02 actual cache',JSON.stringify(cache));
          await ctx.setOffline(true);await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!window.__squadRenderer);await page.evaluate(()=>window.__squadRenderer.ready);await page.locator('#scrTown').waitFor({state:'visible'});await rec.capture('offline-boot');await ctx.setOffline(false);
          await page.evaluate(()=>window.__squad.startLevel(5,{quick:true,cycle:1}));
        }else{await page.locator('#raidBand').tap();await page.locator('#rdGo').tap();}
        await page.waitForFunction(()=>window.__squad.mode==='play');await page.evaluate(()=>window.__squad.auto=true);
        const deadline=Date.now()+100000;let found=false;const samples=[];
        while(Date.now()<deadline){
          if(await page.locator('#guide').isVisible()){await page.locator('#guideOk').tap();continue;}
          const x=await page.evaluate(()=>{const a=window.__squad;return {mode:a.mode,phase:a.state.phase,boss:!!a.state.boss,rage:!!a.state.boss?.enraged,front:!!a.state.raid?.front,info:a.info};});
          if(x.mode!=='play')break;samples.push(x.info);
          if(x.boss&&!found){found=true;await rec.capture('actual-boss');assert.equal(x.front,raid);}
          if(x.rage){await rec.capture('actual-rage');break;}
          if(x.phase==='won'||x.phase==='lost')break;
          await page.waitForTimeout(100);
        }
        console.log('B02 live metrics',JSON.stringify({raid,found,initial,samples:samples.length,maxPages:Math.max(...samples.map(x=>x.pages)),maxLate:Math.max(...samples.map(x=>x.lateBakes)),p95Draw:samples.map(x=>x.drawMs).sort((a,b)=>a-b)[Math.floor(samples.length*.95)]}));
        assert.ok(found,'actual mobile boss not reached');assert.ok(samples.every(x=>x.lateBakes===0));assert.deepEqual(errors,[]);
      }finally{await rec.finish();await ctx.close();}
    }
  }finally{await browser.close();await new Promise(r=>server.close(r));}
});
