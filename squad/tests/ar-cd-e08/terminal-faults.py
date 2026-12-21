# Manual CD-E08 terminal regression. Serve the repo root over HTTP.
# The test route fixes the direction of player input and injects checkpoint
# errors in browser memory only; no source or durable save handler is replaced.
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
url=os.getenv('SQUAD_TEST_URL','http://127.0.0.1:8843/squad/')
root=Path(__file__).resolve().parents[3]
src=(root/'squad/assets/main.js').read_text()
key="function saveRunNow(terminal=false,launchPending=false) {"
assert src.count(key)==1
src=src.replace(key,key+"""
  if(terminal && window.reviewCheckpointErrors>0){
    window.reviewCheckpointErrors--;
    throw Error('E08 intentional terminal checkpoint failure');
  }
""")
src=src.replace("function currentInput() {","function currentInput() { if (window.reviewFixedDirection) return {dir:1};")
mk="""async () => {
 const [core, {createProductBattleContent}, {createCampaignSession}, {makeEndlessProduct}]=await Promise.all(['core','battle/product','battle/campaign-session','battle/endless-product'].map(p=>import('/squad/assets/'+p+'.js')));
 const content=await createProductBattleContent(), lv=core.prepareLevel(1,1), id='review-gate-wipe', seed=3;
 const campaign=()=>createCampaignSession({content,level:lv,runId:id,biome:'desert',bossGap:core.BOSS_GAP,start:1,fire:0});
 let c=campaign(), c0=null, n=0;
 while(n++<4800&&!c.result()){c0=c.checkpoint(); c.step({dir:1});}
 if(c.result()?.cause!=='wipe'||!c.cues().some(x=>x.kind==='gate')) throw Error('Expected actual campaign gate wipe '+JSON.stringify(c.result()));
 const e=makeEndlessProduct({content,screen:core.newEndless({seed,start:1,fire:0,build:2,unl:3,gun:'rifle',ammoOpen:[]}),runId:'review-endless-loss'});
 let e0=null; n=0;
 while(n++<10000&&!e.session.result()){
  e0=e.checkpoint(); e.step({dir:1}); if(e.facts().phase==='offer')e.choose(0);
 }
 if(e.session.result()?.outcome!=='lost') throw Error('Expected actual endless loss '+JSON.stringify(e.session.result()));
 return [
 {v:2,sim:core.SIM,id,L:1,cycle:1,attempt:lv.attempt,bare:!!lv.bare,start:1,fire:0,support:0,hero:null,pets:[],ammo:'',state:c0},
 {v:3,sim:core.SIM,id:'review-endless-loss',L:e.screen.L,mode:'endless',seed,start:1,fire:0,support:0,hero:null,state:e0}];
}"""
data={'plays':1,'coins':100,'seenSim':11,'maxL':61,'cur':3,'endless':{'best':5,'unl':3},'tips':{'moved':1,'story':1,'endgame':1,'townStory':1}}
status="""()=>{let d=JSON.parse(localStorage.getItem('squad.v1'));return {mode:__squad.mode,receipt:d.settledRuns||[],coin:d.coins,win:d.stats?.wins??0,disk:localStorage.getItem('squad.run.v1'),title:document.querySelector('#resTitle').textContent,phase:__squad.state.phase,end:__squad.state.endT}}"""
def click(p,s): p.locator(s).evaluate('e=>e.click()')
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('SQUAD_CHROMIUM'),headless=True,args=['--no-sandbox','--single-process','--disable-gpu','--disable-software-rasterizer','--disable-gl'])
 ctx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
 ctx.add_init_script("if(!localStorage.getItem('squad.v1'))localStorage.setItem('squad.v1',JSON.stringify("+str(data).replace("'",'"')+"));")
 ctx.route('**/squad/assets/main.js',lambda r:r.fulfill(body=src,content_type='text/javascript'))
 p=ctx.new_page(); errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
 p.goto(url,wait_until='domcontentloaded');p.wait_for_function("__squad.mode==='title'")
 cam, end=p.evaluate(mk)
 def start(s,fault=0):
  p.evaluate("""([s,d])=>{localStorage.setItem('squad.v1',JSON.stringify(d));localStorage.setItem('squad.run.v1',JSON.stringify({...s,at:Date.now()}));}""",[s,data])
  p.reload(wait_until='domcontentloaded');p.wait_for_function("__squad.mode==='title'")
  click(p,'#resumeGo');p.wait_for_function("__squad.mode==='pause'")
  p.evaluate("n=>{window.reviewCheckpointErrors=n;window.reviewFixedDirection=true;}",fault)
  p.keyboard.down("ArrowRight")
  click(p,'#pResume')
  try:
   for _ in range(12):
    p.wait_for_function("__squad.mode==='result'||!document.querySelector('#guide').hidden",timeout=6500)
    if p.evaluate("__squad.mode==='result'"):break
    p.wait_for_timeout(260);click(p,'#guideOk')
   else: raise AssertionError('guides did not clear')
  except Exception: print('DEBUG',{k:v for k,v in p.evaluate(status).items() if k!='disk'},p.evaluate('()=>[__squad.state.t,__squad.state.squad.z,document.visibilityState]'),errs[:4],flush=True);raise
  p.keyboard.up("ArrowRight")
 def notice(p): assert p.get_by_role('button',name='다시 저장',exact=True).is_visible()
 def settle(s,title):
  p.wait_for_function("title=>document.querySelector('#resTitle').textContent===title",arg=title)
  a=p.evaluate(status); assert a['receipt'].count(s['id'])==1 and a['win']==0 and a['disk'] is None,a
  p.evaluate("dispatchEvent(new PageTransitionEvent('pagehide'))")
  assert p.evaluate(status)['receipt'].count(s['id'])==1
  return a['coin']
 start(cam); print('campaign actual gate loss and single receipt',settle(cam,'패배'),flush=True)
 start(end); print('endless actual loss and single receipt',settle(end,'무한모드 끝'),flush=True)
 start(cam,1); notice(p); a=p.evaluate(status); assert a['coin']==100 and not a['receipt'] and a['disk'] and a['phase']=='lost',a
 p.wait_for_function("window.reviewCheckpointErrors===0")
 p.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
 assert p.evaluate(status)==a
 p.get_by_role('button',name='다시 저장',exact=True).evaluate('e=>e.click()')
 print('pause/failure notice/durable checkpoint/no invalid receipt/same-tab retry',settle(cam,'패배'),flush=True)
 start(cam,2);notice(p);p.get_by_role('button',name='타이틀로',exact=True).evaluate('e=>e.click()')
 p.wait_for_function("__squad.mode==='title'"); assert p.locator('#resumeGo').is_visible()
 print('return to title with last checkpoint',flush=True)
 start(cam,2);notice(p);p.evaluate("dispatchEvent(new PageTransitionEvent('pagehide'))")
 a=p.evaluate(status); assert a['disk'] and not a['receipt'] and a['coin']==100,a
 q=ctx.new_page();q.goto(url,wait_until='domcontentloaded');q.wait_for_function("__squad.mode==='title'")
 click(q,'#resumeGo');q.wait_for_function("__squad.mode==='pause'")
 print('pagehide fault releases writer; other tab resumes durable checkpoint',flush=True)
 assert not errs,errs
