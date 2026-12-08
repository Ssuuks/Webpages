/* node --test squad/tests/town-flow.mjs — 390×844 화면 흐름과 브라우저 오류 확인(작업판 X-T2)
   - 새 저장: 마을을 거치지 않고 바로 레벨 1 전투가 열린다(6a-E1 첫 출격)
   - 첫 승리 뒤 저장 · 수비대 저장: 마을 드래그 → 전체 보기 → 시설에서 건물 열기/닫기
   저장은 '이미 본 것'(지난 장면 · 합류 안내 · 난이도 · 한 번 안내)을 채워 둔다. 늦게 뜨는 창이 클릭을 가로채면 결과가 그때그때 달라지기 때문이다.
   그 뒤에도 창이 뜨면 시험이 실패한다(마을을 덮는 창이 새로 생겼다는 뜻). */
import test from 'node:test';
import { evidence, touchPan } from './helpers/browser-evidence.mjs';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defaults, sceneReached, totalStars } from '../assets/store.js';
import { syncRaid } from '../assets/guard.js';
import { joinByProgress } from '../assets/mates.js';
import { heroesEarned } from '../assets/roster.js';
import { SCENES } from '../assets/story.js';
import { SIM } from '../assets/core.js';

let chromium;
try { ({ chromium } = await import('playwright')); }
catch (error) { if (process.env.CI || error.code !== 'ERR_MODULE_NOT_FOUND') throw error; }

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav' };
const OVERLAYS = ['#scrStory', '#scrJoin', '#scrNotice'];
const SETTLE = 2500;   // 늦게 뜨는 창(이야기 · 합류 · 안내)은 몇백 ms 뒤에 뜬다 — 그보다 넉넉히 기다린다

function serve() {
  const server = http.createServer((req, res) => {
    let pathname;
    try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
    catch { res.writeHead(400).end(); return; }
    if (pathname.endsWith('/')) pathname += 'index.html';
    const file = path.resolve(root, `.${pathname}`);
    if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
    fs.readFile(file, (err, body) => {
      if (err) { res.writeHead(err.code === 'ENOENT' ? 404 : 500).end(); return; }
      res.writeHead(200, { 'content-type': mime[path.extname(file)] || 'application/octet-stream' }).end(body);
    });
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}


test('125: six-region production renderer and bounded cache/LOD, mobile Chromium', {timeout:300000}, async () => {
  assert.ok(chromium,'Playwright required');
  const server=await serve(), browser=await chromium.launch({headless:true,args:['--enable-precise-memory-info']});
  const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
  const page=await context.newPage(), errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400 && r.url().includes('127.0.0.1')) errors.push(r.status()+' '+r.url())});
  const dir=process.env.SQUAD_BROWSER_ARTIFACTS||'artifacts/browser';
  fs.mkdirSync(dir,{recursive:true});
  const cdp=await context.newCDPSession(page);
  try {
    await page.goto('http://127.0.0.1:'+server.address().port+'/squad/');
    await page.waitForFunction(()=>!!window.__squad);
    await cdp.send('HeapProfiler.collectGarbage');
    const heapBefore=await cdp.send('Runtime.getHeapUsage');
    const data=await page.evaluate(async ({baseline})=>{
      const C=await import('./assets/core.js');
      const {createRenderer}=await import('./assets/render.js');
      const {BIOMES,LEAD_IDS,biomeOf}=await import('./assets/roster.js');
      const canvas=document.createElement('canvas');
      canvas.style.cssText='position:fixed;inset:0;z-index:99999;width:390px;height:844px;image-rendering:pixelated';
      document.body.append(canvas);
      const r=createRenderer(canvas);
      await r.ready; r.resize(390,844,1); r.setShake(false);
      const initial=r.info, rows=[], shots={}, bench=[];
      const shot=(key)=>{shots[key]=canvas.toDataURL('image/png');};
      const colors=()=>{const x=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data, set=new Set();for(let i=0;i<x.length;i+=4*101)set.add(x[i]*65536+x[i+1]*256+x[i+2]);return set.size;};
      const pct=(v,p)=>v.slice().sort((a,b)=>a-b)[Math.min(v.length-1,Math.floor(v.length*p))];
      const make=(L,n,hero='mungchi')=>{const lv=C.buildLevel(L,0,false,1);return C.newGame(lv,{start:n??Math.round(lv.params.P||12),fire:lv.fireE||0,hero:{id:hero,lv:5}})};
      if(!baseline){
        for(let j=0;j<BIOMES.length;j++){
          const L=j*10+5,bid=biomeOf(L).id;
          await r.prepBiome(bid);
          r.reset();r.setQuality('high');r.setFrozen(false);
          const s=make(L), events={}, captured=new Set();
          const obstacleKinds=new Set(), foeKinds=new Set();
          let elapsed=0, frames=0, maxPages=0, maxGroups=0, minColors=999999;
          for(let i=0;i<7200&&!['won','lost'].includes(s.phase);i++){
            const prev=s.squad.z;
            C.step(s,C.botInput(s));
            for(const e of s.ev)events[e.t]=(events[e.t]||0)+1;
            r.events(s,s.ev);elapsed+=C.DT;
            const ev=s.ev.find(e=>['boss','enrage','slamWarn','bossChargeWarn','slam','bossRam','wallBreak','crate','cageOpen','kill','horn','blast'].includes(e.t)&&!captured.has(e.t));
            if(i%4!==0&&!ev)continue;
            r.draw(s,0,elapsed,prev);elapsed=0;frames++;
            const inf=r.info;maxPages=Math.max(maxPages,inf.pages);maxGroups=Math.max(maxGroups,inf.biomes.length);
            const q=s.squad.z;
            const near=o=>o.z>q+1&&o.z<q+20&&!o.passed&&o.alive!==false;
            const obs=s.props.filter(near),foes=s.foes.filter(near);
            for(const o of obs)obstacleKinds.add(o.kind);
            for(const o of foes)foeKinds.add(o.kind);
            if(!captured.has('road')&&obs.length&&foes.length){shot(bid+'-road');captured.add('road');minColors=Math.min(minColors,colors());}
            if(s.boss&&s.boss.hp>0&&!s.boss.enraged&&s.boss.t>1&&!captured.has('normal')){shot(bid+'-normal');captured.add('normal');minColors=Math.min(minColors,colors());}
            if(s.boss&&s.boss.hp>0&&s.boss.enraged&&!captured.has('rage')){shot(bid+'-rage');captured.add('rage');minColors=Math.min(minColors,colors());}
            if(ev){shot(bid+'-event-'+ev.t);captured.add(ev.t);}
          }
          rows.push({L,bid,phase:s.phase,events,captured:[...captured],obstacleKinds:[...obstacleKinds],foeKinds:[...foeKinds],frames,maxPages,maxGroups,minColors,info:r.info});
        }
        // Revisit a previously evicted region. The same renderer/cache survives all transitions.
        await r.prepBiome(BIOMES[0].id);r.reset();const revisit=make(5,100);r.draw(revisit,0,1/60,0);
        shot('revisit-first-region');
      }
      // Same benchmark workload on baseline and remaster; real RAF pacing, not accelerated tick time.
      await r.prepBiome(biomeOf(35).id);
      for(const quality of ['high','low'])for(const n of [1,10,100,1000]){
        r.reset();r.setQuality(quality);r.setFrozen(false);
        const s=make(35,n);
        const prev=s.squad.z;
        let hashUnchanged=true;
        const frames=[],cost=[];
        let last;
        await new Promise(resolve=>{let i=0;function tick(now){
          // Advance the controlled clock outside draw so the frozen-frame optimization cannot skew timing.
          s.t+=1/60;
          const before=C.stateHash(s);
          const start=performance.now();
          r.draw(s,0,1/60,prev);
          const end=performance.now();
          hashUnchanged &&= before===C.stateHash(s);
          if(i>=12){if(last!==undefined)frames.push(now-last);cost.push(end-start);}
          last=now;if(++i<102)requestAnimationFrame(tick);else resolve();
        }requestAnimationFrame(tick);});
        const inf=r.info;
        bench.push({quality,n,frames:frames.length,median:pct(frames,.5),p95:pct(frames,.95),drawP95:pct(cost,.95),info:inf,hashUnchanged});
        if(!baseline)shot('lod-'+quality+'-'+n);
      }
      return {initial,rows,bench,shots,final:r.info};
    },{baseline:process.env.UX_BASELINE==='1'});
    await cdp.send('HeapProfiler.collectGarbage');
    const heapAfter=await cdp.send('Runtime.getHeapUsage');
    const {shots,...report}=data;
    for(const [name,url] of Object.entries(shots))fs.writeFileSync(path.join(dir,name+'.png'),Buffer.from(url.split(',')[1],'base64'));
    const summary={...report,heapBefore,heapAfter,errors,environment:'390x844 Chromium CI, render-only RAF benchmark; not physical device'};
    fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(summary,null,2));
    console.log('UX_REPORT '+JSON.stringify(summary));
    // A small review contact sheet from actual captured canvas pixels, split into log chunks.
    if(process.env.UX_BASELINE!=='1'){
      for(const type of ['road','normal','rage']){
        const keys=Object.keys(shots).filter(k=>k.endsWith('-'+type));
        if(!keys.length)continue;
        const b64=await page.evaluate(async ({keys,shots})=>{
          const cv=document.createElement('canvas');cv.width=600;cv.height=2*433;
          const g=cv.getContext('2d');g.fillStyle='#222';g.fillRect(0,0,cv.width,cv.height);
          for(let i=0;i<keys.length;i++){const im=new Image();im.src=shots[keys[i]];await im.decode();const x=i%3*200,y=Math.floor(i/3)*433;g.imageSmoothingEnabled=false;g.drawImage(im,x,y,195,422);g.fillStyle='white';g.font='10px sans-serif';g.fillText(keys[i],x+4,y+430);}
          return cv.toDataURL('image/jpeg',.72).split(',')[1];
        },{keys,shots});
        for(let i=0;i<b64.length;i+=4000)console.log('CONTACT '+type+' '+(i/4000)+' '+b64.slice(i,i+4000));
      }
      assert.equal(report.rows.length,6);
      for(const row of report.rows){
        assert.ok(row.frames>0&&row.minColors>8,JSON.stringify(row));
        assert.ok(row.captured.includes('road')&&row.captured.includes('normal')&&row.captured.includes('rage'),JSON.stringify(row));
        assert.ok(row.events.slamWarn||row.events.bossChargeWarn,JSON.stringify(row));
        assert.ok(row.maxGroups<=3&&row.maxPages<=6&&row.info.lateBakes===0,JSON.stringify(row));
      }
    }
    for(const b of report.bench){
      assert.ok(b.hashUnchanged&&b.info.lateBakes===0&&b.info.biomes.length<=3&&b.info.pages<=6,JSON.stringify(b));
      assert.ok(b.frames>=80&&b.info.squad.units<=b.n,JSON.stringify(b));
      const comp=b.info.squad.comp.split(',').map(Number);
      assert.equal(comp.reduce((sum,v,i)=>sum+v*10**i,0),b.n,JSON.stringify(b));
    }
    assert.deepEqual(errors,[]);
  } finally {await context.close();await browser.close();await new Promise(resolve=>server.close(resolve));}
});
