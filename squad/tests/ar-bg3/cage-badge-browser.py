"""L5/L7 cage role badge and live arithmetic text: real BR session + HD3 renderer.
Run against the checked-out product with SQUAD_URL=http://127.0.0.1:8060/squad/.
Test-only route instrumentation records *actual* draw calls (including the head
image, not just an intersecting projected rectangle outside the render window).
No product save, mock combat data, map changes, or permanent instrumentation.
"""
import base64
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

base = os.getenv('SQUAD_URL', 'http://127.0.0.1:8060/squad/').rstrip('/')
out = Path(os.getenv('BG3_REVIEW_DIR', 'bg3-review'))
out.mkdir(parents=True, exist_ok=True)
source = (Path(__file__).resolve().parents[2] / 'assets/render.js').read_text(encoding='utf-8')
head = 'ctx.drawImage(cageHeadArt, rec.x, 0, CAGE_HEAD_CELL, CAGE_HEAD_CELL, x, y, w, h);'
label = 'const {size,scale,t,lw,lh}=numeric;'
assert source.count(head) == 1 and source.count(label) == 1
source = source.replace(head, head + 'globalThis.cageProbe?.badges.push({x,y,w,h,original,kind});')
source = source.replace(label, label + 'globalThis.cageProbe?.labels.push({t,x0:mx-lw/2-1,x1:mx+lw/2+1,y0:my-lh/2-1,y1:my+lh/2+1});')
fixture = '''<!doctype html><html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0"><canvas id="cv"></canvas><script type="module">
import {launchLab,labContent} from './encounter.js';
import {syncCampaignView,campaignBotInput} from '../assets/battle/campaign-view.js';
import {createProductBattleRenderer} from '../assets/pix/bg3-source.js';
const cv=document.querySelector('canvas'),r=createProductBattleRenderer(cv);
await r.ready;await r.prepBiome('desert');r.setShake(false);
for(let i=0;i<120&&!r.info.fieldArt.loaded.includes('cage');i++)await new Promise(resolve=>setTimeout(resolve,50));
await new Promise(resolve=>setTimeout(resolve,250));
window.check=async (level,w,h)=>{
 r.reset();r.resize(w,h,devicePixelRatio);
 const run=launchLab(labContent,{level,troops:30,scenario:'stage',v3:true,hero:'mungchi'});
 let last=-100,prev=0,observed=0,remaining=0,shot=null;
 const hit=(b,l)=>b.x-2<l.x1&&b.x+b.w+2>l.x0&&b.y-2<l.y1&&b.y+b.h+3>l.y0;
 for(let i=0;i<5000&&run.screen.phase==='run'&&run.screen.squad.z<240;i++){
   const s=run.screen,inp=s.squad.z<100?campaignBotInput(s):{tx:3.4};
   run.session.step({tx:inp.tx??0,dir:inp.dir??0,skill:!!inp.skill});syncCampaignView(s,run.session,{events:true});
   if(s.squad.z<125||s.squad.z-last<2)continue;
   last=s.squad.z;globalThis.cageProbe={badges:[],labels:[]};r.draw(s,1,1/60,prev);prev=s.squad.z;
   for(const b of cageProbe.badges){
     if(b.kind!=='medic'||!r.info.fieldArt.drawn.includes('cage'))continue;
     const target=cageProbe.labels.filter(l=>l.t===(level===5?'-7':'-25'));
     if(!target.some(l=>hit(b.original,l)))continue;
     observed++;
     if(target.some(l=>hit(b,l))||b.w!==b.original.w||b.h!==b.original.h)remaining++;
     else if(!shot)shot=cv.toDataURL('image/png').split(',')[1];
   }
   // Let the authored plates/heads finish loading on slower browsers.
   if(i%12===0)await new Promise(resolve=>requestAnimationFrame(resolve));
 }
 return {observed,remaining,shot};
};
</script></body></html>'''

with sync_playwright() as pw:
    browser = pw.chromium.launch(**({'executable_path': os.environ['BG3_CHROMIUM']} if os.getenv('BG3_CHROMIUM') else {}))
    for w, h in [(320,568),(360,640),(390,844)]:
        page = browser.new_page(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True,service_workers='block')
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.route('**/assets/render.js*',lambda r:r.fulfill(content_type='text/javascript',body=source))
        page.route('**/testlab/cage-badge-regression.html',lambda r:r.fulfill(content_type='text/html',body=fixture))
        page.goto(base+'/testlab/cage-badge-regression.html')
        page.wait_for_function('typeof window.check === "function"',timeout=60000)
        for level in (5,7):
            result=page.evaluate('([l,w,h])=>window.check(l,w,h)',[level,w,h])
            assert result['observed']>0,(w,h,level,'vacuous: no visible cage was originally overlapping')
            assert result['remaining']==0,(w,h,level,result['remaining'])
            assert result['shot'] and not errors,(w,h,level,errors)
            (out/f'cage-badge-L{level}-{w}x{h}.png').write_bytes(base64.b64decode(result['shot']))
            print(w,h,level,result['observed'],'actual overlap frames cleared',flush=True)
        page.close()
    browser.close()
