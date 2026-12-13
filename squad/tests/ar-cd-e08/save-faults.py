# Manual E08 actual Chromium test; serve repo root on SQUAD_TEST_URL.
from playwright.sync_api import sync_playwright
import os,sys
url=os.getenv('SQUAD_TEST_URL','http://127.0.0.1:8810/squad/')
report_only='--report-only' in sys.argv
f="""async () => {
 const [{prepareLevel,BOSS_GAP,SIM},{createProductBattleContent},{createCampaignSession},{campaignBotInput,newCampaignDisplay,syncCampaignView}]=await Promise.all(['core','battle/product','battle/campaign-session','battle/campaign-view'].map(p=>import('/squad/assets/'+p+'.js')));
 const content=await createProductBattleContent(),lv=prepareLevel(1,1),runId='e08-win-fault';
 const br=createCampaignSession({content,level:lv,runId,biome:'desert',bossGap:BOSS_GAP,start:300,fire:6});
 const v=newCampaignDisplay(lv);
 for(let i=0;i<4800&&!br.result();i++){syncCampaignView(v,br);br.step(campaignBotInput(v));}
 if(br.result()?.outcome!=='won')throw Error('fixture battle must actually win');
 return {v:2,sim:SIM,id:runId,at:Date.now(),L:1,cycle:1,attempt:lv.attempt,bare:!!lv.bare,start:300,fire:6,support:0,hero:null,pets:[],ammo:'',state:br.checkpoint()};
}"""
def click(p,s): p.locator(s).evaluate('e=>e.click()')
with sync_playwright() as w:
 browser=w.chromium.launch(executable_path=os.getenv('SQUAD_CHROMIUM'),headless=True,args=['--no-sandbox','--disable-gpu','--single-process','--disable-background-timer-throttling'])
 c=browser.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
 c.add_init_script("""if(location.protocol==='http:'&&!localStorage.getItem('squad.v1'))localStorage.setItem('squad.v1',JSON.stringify({plays:1,coins:100,seenSim:11,tips:{story:1,endgame:1,townStory:1}}));""")
 p=c.new_page(); errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(url,wait_until='domcontentloaded')
 p.wait_for_function("window.__squad?.mode==='title'")
 win=p.evaluate(f)
 for failure in ['SecurityError','QuotaExceededError']:
   p.evaluate("""snap=> {localStorage.setItem('squad.v1',JSON.stringify({plays:1,coins:100,seenSim:11,tips:{story:1,endgame:1,townStory:1}}));localStorage.setItem('squad.run.v1',JSON.stringify(snap));}""",win)
   p.reload(wait_until='domcontentloaded')
   p.wait_for_function("window.__squad?.mode==='title'")
   p.evaluate("""failure=>{const write=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='squad.v1'&&this===localStorage)throw new DOMException('E08 injected durable write failure',failure);return write.call(this,k,v)}}""",failure)
   click(p,'#resumeGo')
   p.wait_for_function("""__squad.mode==='result'||document.querySelector('#toast').textContent.includes('정산을 저장하지 못했어요')""")
   after=p.evaluate("""()=>{const d=JSON.parse(localStorage.getItem('squad.v1')), r=JSON.parse(localStorage.getItem('squad.run.v1'));return [d.coins,d.stats?.wins??0,(d.settledRuns||[]).length,r?.state?.battle?.clock?.phase??null,__squad.mode,__squad.data.coins,document.querySelector('#toast').textContent]}""")
   print(failure,after,flush=True)
   if not report_only: assert after[:6]==[100,0,0,"won","title",100],after
   p.reload(wait_until='domcontentloaded')
   p.wait_for_function("window.__squad?.mode==='title'")
   can_resume=not p.locator('#resumeGo').is_hidden()
   print('reload can resume',can_resume,flush=True)
   if not report_only: assert can_resume
   if can_resume:
     click(p,'#resumeGo');p.wait_for_function("__squad.mode==='result'")
     settled=p.evaluate("()=>[__squad.data.coins,__squad.data.stats.wins,__squad.data.settledRuns.filter(x=>x==='e08-win-fault').length,!!localStorage.getItem('squad.run.v1')]")
     print('retry',settled,flush=True)
     if not report_only: assert settled==[187,1,1,False],settled
 if not report_only:
   # Corrupt progress is never a normal mutation base, but a verified and explicitly
   # imported backup can replace the unchanged corrupt durable value.
   code=p.evaluate("""async()=>{const [{encodeBackup},{normalize}]=await Promise.all([import('/squad/assets/save.js'),import('/squad/assets/store.js')]);return encodeBackup(normalize({plays:8,coins:333,maxL:3,seenSim:11}));}""")
   p.evaluate("localStorage.setItem('squad.v1','{BROKEN')")
   p.reload(wait_until='domcontentloaded');p.wait_for_function("window.__squad?.mode==='title'")
   p.get_by_role('button',name='알겠어요',exact=True).first.evaluate('e=>e.click()')
   click(p,'#btnSet');click(p,'#bkEnter');p.locator('#bkInput').fill(code);click(p,'#bkCheck')
   p.wait_for_function("!document.querySelector('#bkCompare').hidden")
   click(p,'#bkApply')
   p.wait_for_function("!__squad.data.corrupt && JSON.parse(localStorage.getItem('squad.v1')).coins===333")
   assert p.evaluate("localStorage.getItem('squad.corrupt')")== '{BROKEN'
   print('explicit backup replaces the corrupt record and preserves the raw quarantine',flush=True)
 assert not errors, errors
