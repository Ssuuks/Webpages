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



test('125 residual road/obstacle coverage and cache revisit, same workload memory', {timeout:180000},async()=>{
 assert.ok(chromium);
 const server=await serve(),browser=await chromium.launch({headless:true,args:['--enable-precise-memory-info']});
 const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const dir=process.env.SQUAD_BROWSER_ARTIFACTS||'artifacts/browser';fs.mkdirSync(dir,{recursive:true});
 const cdp=await context.newCDPSession(page);
 try{
   await page.goto('http://127.0.0.1:'+server.address().port+'/squad/');
   await page.waitForFunction(()=>!!window.__squad);
   const boot=await page.evaluate(async()=>{
     const C=await import('./assets/core.js');
     const {createRenderer}=await import('./assets/render.js');
     const {BIOMES}=await import('./assets/roster.js');
     const canvas=document.createElement('canvas');canvas.style.cssText='position:fixed;inset:0;z-index:99999;width:390px;height:844px;image-rendering:pixelated';document.body.append(canvas);
     const r=createRenderer(canvas);await r.ready;r.resize(390,844,1);r.setShake(false);
     window.__uxProbe={C,r,BIOMES,canvas};
     return r.info;
   });
   await cdp.send('HeapProfiler.collectGarbage');const before=await cdp.send('Runtime.getHeapUsage');
   const rounds=[],shots={};
   for(let round=0;round<2;round++){
     const result=await page.evaluate(async({round,baseline})=>{
       const {C,r,BIOMES,canvas}=window.__uxProbe;
       const rows=[],shots={};let last=[];
       for(const [i,b] of BIOMES.entries()){
         await r.prepBiome(b.id);
         r.reset();r.setQuality('high');r.setFrozen(false);
         const L=i*10+5,lv=C.buildLevel(L,0,false,1);
         const s=C.newGame(lv,{start:100,fire:lv.fireE||0,hero:{id:'mungchi',lv:5}});
         // Controlled camera position on a real obstacle in the actual level layout.
         const p=s.props.find(x=>x.alive&&x.z>5) || s.saws.find(x=>x.z>5);
         if(p)s.squad.z=Math.max(0,p.z-10);
         s.t=1;
         for(let k=0;k<4;k++){s.t+=1/60;r.draw(s,0,1/60,s.squad.z);}
         const info=r.info;const px=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
         const colors=new Set();for(let k=0;k<px.length;k+=404)colors.add(px[k]*65536+px[k+1]*256+px[k+2]);
         const row={L,id:b.id,obstacle:p?.kind|| (p?'saw':null),obstacleDistance:p?p.z-s.squad.z:null,colors:colors.size,info,evicted:last.filter(x=>!info.biomes.includes(x))};rows.push(row);last=info.biomes.slice();
         if(!baseline&&round===0){
           shots[b.id]=canvas.toDataURL('image/png');
         }
       }
       return {rows,shots};
     },{round,baseline:process.env.UX_BASELINE==='1'});
     for(const [key,url] of Object.entries(result.shots)){shots[key]=url;fs.writeFileSync(path.join(dir,key+'-road-obstacle.png'),Buffer.from(url.split(',')[1],'base64'));}
     await cdp.send('HeapProfiler.collectGarbage');
     rounds.push({round,rows:result.rows,heap:await cdp.send('Runtime.getHeapUsage')});
   }
   const report={boot,before,rounds,errors};
   fs.writeFileSync(path.join(dir,'residual.json'),JSON.stringify(report,null,2));
   console.log('RESIDUAL '+JSON.stringify(report));
   // Small individual contact thumbnails keep logs below connector truncation limits.
   if(process.env.UX_BASELINE!=='1'){
     for(const [key,url] of Object.entries(shots)){
       const b64=await page.evaluate(async url=>{const im=new Image();im.src=url;await im.decode();const cv=document.createElement('canvas');cv.width=112;cv.height=243;cv.getContext('2d').drawImage(im,0,0,112,243);return cv.toDataURL('image/jpeg',.45).split(',')[1]},url);
       for(let i=0;i<b64.length;i+=1500)console.log('ROAD '+key+' '+(i/1500)+' '+b64.slice(i,i+1500));
     }
   }
   for(const round of rounds){
     assert.equal(round.rows.length,6);
     for(const row of round.rows){
       assert.ok(row.obstacle&&row.colors>8,JSON.stringify(row));
       assert.ok(row.info.pages<=boot.pages+3&&row.info.biomes.length<=3&&row.info.lateBakes===0,JSON.stringify(row));
       if(row.id!=='desert')assert.ok(row.info.biomes.includes(row.id),JSON.stringify(row));
     }
   }
   assert.ok(rounds[0].rows.some(x=>x.evicted.includes('snow')),'snow was evicted on first cycle');
   assert.ok(rounds[1].rows.find(x=>x.id==='snow').info.biomes.includes('snow'),'evicted snow loaded again');
   assert.deepEqual(errors,[]);
 }finally{await context.close();await browser.close();await new Promise(resolve=>server.close(resolve));}
});
