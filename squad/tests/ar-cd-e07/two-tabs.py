from playwright.sync_api import sync_playwright
import json
import os
core_fixture="""async () => {
 const [{newEndless,prepareLevel,BOSS_GAP,SIM},{createProductBattleContent},{makeEndlessProduct},{createCampaignSession},{campaignBotInput,newCampaignDisplay,syncCampaignView}]=await Promise.all(['core','battle/product','battle/endless-product','battle/campaign-session','battle/campaign-view'].map(p=>import('/squad/assets/'+p+'.js')));
 const content=await createProductBattleContent();
 const p=makeEndlessProduct({content,screen:newEndless({seed:531,start:900,fire:21,build:2,unl:3,gun:'rifle',ammoOpen:['pierce','rapid','frost']}),runId:'two-offers'});
 const rows=[];
 for(let j=0;j<2;j++){
   for(let i=0;i<6500&&p.facts().phase!=='offer'&&!p.session.result();i++)p.step(campaignBotInput(p.screen));
   if(p.facts().phase!=='offer')throw Error('endless fixture failed '+JSON.stringify(p.facts()));
   rows.push({v:3,sim:SIM,mode:'endless',id:'two-offers',at:Date.now(),L:p.screen.L,start:900,fire:21,seed:531,state:p.checkpoint()});
   if(j===0&&!p.choose(0))throw Error('fixture choice failed');
 }
 const lv=prepareLevel(1,1),runId='terminal-fixture';
 const br=createCampaignSession({content,level:lv,runId,biome:'desert',bossGap:BOSS_GAP,start:300,fire:6});
 const v=newCampaignDisplay(lv);
 const campaign=battle=>({v:2,sim:SIM,id:runId,at:Date.now(),L:1,cycle:1,attempt:lv.attempt,bare:!!lv.bare,start:300,fire:6,support:0,hero:null,pets:[],ammo:'',state:battle.checkpoint()});
 const live=campaign(br);
 for(let i=0;i<4800&&!br.result();i++){syncCampaignView(v,br);br.step(campaignBotInput(v));}
 if(br.result().outcome!=='won')throw Error('campaign fixture failed');
 return {first:rows[0],second:rows[1],live,terminal:campaign(br)};
}"""
def click(p,sel): p.locator(sel).evaluate('(x)=>x.click()')
with sync_playwright() as w:
 browser=w.chromium.launch(executable_path=os.getenv('SQUAD_CHROMIUM'),headless=True,args=['--no-sandbox','--single-process','--disable-gpu','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows'])
 c=browser.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
 c.add_init_script("""if(location.protocol==='http:'&&!localStorage.getItem('squad.v1'))localStorage.setItem('squad.v1',JSON.stringify({plays:1,seenSim:11,tips:{story:1,endgame:1,townStory:1}}));""")
 url=os.getenv('SQUAD_TEST_URL','http://127.0.0.1:8799/squad/?endless=1'); errors=[]
 def page():
   p=c.new_page()
   p.on('pageerror',lambda e:(errors.append(str(e)),print(str(e),flush=True)))
   p.goto(url,wait_until='domcontentloaded');p.wait_for_function('window.__squad?.mode==="title"');return p
 def setrun(p,row): p.evaluate('(row)=>localStorage.setItem("squad.run.v1",JSON.stringify(row))',row)
 def snap(p): return p.evaluate('JSON.parse(localStorage.getItem("squad.run.v1"))')
 def title(p): p.reload(wait_until='domcontentloaded');p.wait_for_function('window.__squad?.mode==="title"')
 a=page(); b=page()
 rows=a.evaluate(core_fixture)
 setrun(a,rows['first']);title(a);click(a,'#btnPlay')
 a.get_by_role('button',name='끝내고 시작').wait_for()
 # A's notice has cached the old snapshot. B gets the newer one and legitimately owns/saves it.
 setrun(b,rows['second']);title(b);click(b,'#resumeGo')
 b.wait_for_function('__squad.mode==="pause"')
 a.get_by_role('button',name='끝내고 시작').evaluate('(e)=>e.click()')
 a.wait_for_function("document.querySelector('#toast').textContent.includes('다른 탭에서 전투')")
 assert len(snap(b)['state']['mode']['ledger'])==2
 click(b,'#pSaveQuit');b.wait_for_function('__squad.mode==="title"')
 # Reconstruct the exact stale notice capture, then change the durable snapshot in B before confirm.
 setrun(a,rows['first']);title(a);click(a,'#btnPlay')
 a.get_by_role('button',name='끝내고 시작').wait_for()
 setrun(b,rows['second'])
 a.get_by_role('button',name='끝내고 시작').evaluate('(e)=>e.click()')
 a.wait_for_function('__squad.data.settledRuns.includes("two-offers")')
 assert a.evaluate('__squad.data.endless.best')==2
 print('PASS A stale confirmation / B saves 2 bosses, 2 credited once; in-use slot denies competing settlement',flush=True)
 # Separate context avoids an active new campaign owned by A's automatic new sortie.
 browser.close()
 browser=w.chromium.launch(executable_path=os.getenv('SQUAD_CHROMIUM'),headless=True,args=['--no-sandbox','--single-process','--disable-gpu','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows'])
 c=browser.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
 c.add_init_script("""if(location.protocol==='http:'&&!localStorage.getItem('squad.v1'))localStorage.setItem('squad.v1',JSON.stringify({plays:1,seenSim:11,tips:{story:1,endgame:1,townStory:1}}));""")
 a=page();b=page();setrun(a,rows['live']);title(a);click(a,'#resumeGo');a.wait_for_function('__squad.mode==="pause"')
 title(b);click(b,'#resumeGo');b.wait_for_function("document.querySelector('#toast').textContent.includes('다른 탭에서 전투')")
 # A pagehide releases its writer synchronously and leaves its old JS instance paused.
 a.evaluate("window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}))")
 setrun(b,rows['terminal']);title(b)
 assert b.locator('#resumeDrop').is_hidden()
 # Same browser context, old A's pagehide and restart must not modify B's terminal.
 a.evaluate("window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));document.querySelector('#pRestart').click()")
 assert snap(b)['state']['battle']['clock']['phase']=='won'
 click(b,'#resumeGo');b.wait_for_function('__squad.mode==="result"')
 assert b.evaluate('__squad.data.stats.wins')==1 and snap(b) is None
 coin=b.evaluate('__squad.data.coins')
 b.evaluate('__squad.startLevel(1,{quick:true,cycle:1})');b.wait_for_function('__squad.mode==="play"')
 new=snap(b)
 assert new is not None and new['id']!='terminal-fixture'
 a.evaluate("window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));document.querySelector('#pRestart').click()")
 assert snap(b)['id']==new['id'] and b.evaluate('__squad.data.coins')==coin
 # Current owner restart is legal and only replaces its own run.
 click(b,'#btnPause');b.wait_for_function('__squad.mode==="pause"')
 click(b,'#pRestart');b.wait_for_function('__squad.mode==="play"')
 assert snap(b)['id']!=new['id']
 assert not errors, errors
 print('PASS stale pagehide / restart preserve terminal and successor; terminal win credited once; owned restart proceeds',flush=True)
