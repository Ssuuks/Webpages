// DRAW-VFX proposal probe: compare the actual pellet primitive on an opaque product-like canvas.
 // Run: node squad/tools/pellet-cache-parity.mjs
 // Same playwright dependencies as browser-perf.mjs. This is a manual adoption gate, not default CI.
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const req=createRequire(resolve(process.env.P01_BROWSER_DEPS??process.cwd(),'package.json'));
let chromium;
try { ({chromium}=req('playwright-core')); } catch { ({chromium}=req('playwright')); }
const source=await readFile(new URL('../assets/pix/bg3-vfx.js',import.meta.url),'utf8');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
try {
  const page=await browser.newPage();
  await page.addScriptTag({type:'module',content:source+'\nwindow.__pelletDraw=draw;'});
  await page.waitForFunction(()=>typeof window.__pelletDraw==='function');
  const result=await page.evaluate(()=>{
    function canvas(alpha,ps,bg){
      const c=document.createElement('canvas');c.width=c.height=128*ps;
      const g=c.getContext('2d',{alpha});g.setTransform(ps,0,0,ps,0,0);g.imageSmoothingEnabled=false;
      if(bg){g.fillStyle=bg;g.fillRect(0,0,128,128);}return g;
    }
    let total=0,mismatch=0,max=0,first=null;
    for(const ps of [1,2])for(const angle of [0,.1,-.25,.5])for(const seed of [0,7,123,999])for(const bg of ['#38524c','#b5a282','#101b30']){
      const opt={scale:.2,seed,angle,alpha:1};
      const direct=canvas(false,ps,bg),cached=canvas(false,ps,bg),off=canvas(true,ps);
      window.__pelletDraw(direct,'pellet',64,64,.23,opt);
      window.__pelletDraw(off,'pellet',64,64,.23,opt);
      cached.drawImage(off.canvas,0,0,128,128);
      const a=direct.getImageData(0,0,128*ps,128*ps).data,b=cached.getImageData(0,0,128*ps,128*ps).data;
      let diff=0;for(let i=0;i<a.length;i+=4){if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]||a[i+3]!==b[i+3])diff++;}
      total++;if(diff){mismatch++;max=Math.max(max,diff);first??={ps,angle,seed,bg,diff};}
    }
    return {total,mismatch,max,first};
  });
  console.log(JSON.stringify(result,null,2));
  if(result.mismatch)process.exitCode=1;
}finally{await browser.close();}
