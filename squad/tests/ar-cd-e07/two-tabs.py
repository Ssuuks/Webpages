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
 # P1-07: same origin, delay delivery of progress notifications to B/C only.
 # Legacy race fixture starts after settlement so training is accessible; use the product screen route, not a removed result button.
 # This LocalStorage fixture is historical; current app ownership races are covered by ar-a01/unit.mjs.
 # Do not modify the durable save in the race: A settles through the product's resume UI.
 browser.close()
 browser=w.chromium.launch(executable_path=os.getenv('SQUAD_CHROMIUM'),headless=True,args=['--no-sandbox','--single-process','--disable-gpu','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows'])
 c=browser.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
 c.add_init_script("""if(location.protocol==='http:'&&!localStorage.getItem('squad.v1'))localStorage.setItem('squad.v1',JSON.stringify({plays:1,coins:100,maxL:16,stars:Object.fromEntries(Array.from({length:15},(_,i)=>[i+1,3])),story:{seen:['dawn1_1']},seenSim:11,tips:{story:1,endgame:1,townStory:1}}));""")
 def stored(p): return p.evaluate('JSON.parse(localStorage.getItem("squad.v1"))')
 c.add_init_script("window.addEventListener('storage', e=>{if(window.holdProgressEvent&&e.key==='squad.v1')e.stopImmediatePropagation();},true)")
 def stale(p): p.evaluate("window.holdProgressEvent=true")
 a=page(); b=page(); d=page(); stale(b); stale(d)
 click(b,'#btnSet');d.evaluate("__squad.screen('upg','ammo')")
 d.wait_for_function('__squad.mode==="upg"')
 setrun(a,rows['terminal']);title(a);click(a,'#resumeGo')
 a.wait_for_function('__squad.mode==="result"')
 won=stored(a)
 assert won['coins']>100 and won['stats']['wins']==1 and won['settledRuns'].count('terminal-fixture')==1
 assert [p.evaluate('__squad.data.coins') for p in [b,d]]==[100,100], [p.evaluate('__squad.data.coins') for p in [b,d]]
 click(b,'#set-sound')
 b.wait_for_function("JSON.parse(localStorage.getItem('squad.v1')).set.sound===false")
 after=stored(a)
 assert [after[k] for k in ['coins','stats','settledRuns']]==[won[k] for k in ['coins','stats','settledRuns']], after
 # A legacy optimistic save (ammo picker) must reject a stale full snapshot.
 ammo=d.locator('#ammoList .buy:not([disabled])').first
 assert ammo.count()==1
 ammo.evaluate('e=>e.click()')
 d.wait_for_function("document.querySelector('#toast').textContent.includes('다른 탭에서 진행이 바뀌었어요')")
 assert stored(a)==after
 # Re-open the purchase using a fourth stale view that missed settlement and setting.
 g=page()
 # Force this viewport's read to go stale with a real save from A under the run lock next.
 stale(g);g.evaluate("__squad.screen('upg')")
 g.wait_for_function('__squad.mode==="upg"')
 a.evaluate('__squad.startLevel(1,{quick:true,cycle:1})');a.wait_for_function('__squad.mode==="play"')
 click(a,'#btnPause');a.wait_for_function('__squad.mode==="pause"')
 b.wait_for_function('__squad.mode==="set"')
 click(b,'#set-music')
 b.wait_for_function("document.querySelector('#toast').textContent.includes('다른 탭이 저장을 사용')")
 assert stored(a)['set']['music'] is True
 # The owning tab can write settings from pause (same lock, no self-deadlock).
 click(a,'#pSet');click(a,'#set-music')
 a.wait_for_function("JSON.parse(localStorage.getItem('squad.v1')).set.music===false")
 click(a,'#setBack');click(a,'#pSaveQuit')
 a.wait_for_function('__squad.mode==="title"')
 before=stored(a)
 assert g.evaluate('__squad.data.set.music') is True
 g.locator('#scrUpg .ssd-train button.ssd-item:enabled').filter(has_text='시작 병력').evaluate('e=>e.click()')
 g.wait_for_function("JSON.parse(localStorage.getItem('squad.v1')).upg.start===1")
 final=stored(a)
 assert final['coins']==before['coins']-40 and final['set']['music'] is False
 assert final['stats']['wins']==1 and final['settledRuns'].count('terminal-fixture')==1
 assert not errors, errors
 print('PASS stale settings and growth preserve win/coins/receipt; stale legacy write rejected; non-owner blocked and owner reenters',flush=True)
 # Clean startup must not compete with its own initial progress write.
 browser.close()
 browser=w.chromium.launch(executable_path=os.getenv('SQUAD_CHROMIUM'),headless=True,args=['--no-sandbox','--single-process','--disable-gpu'])
 c=browser.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
 fresh=c.new_page()
 fresh.on('pageerror',lambda e:errors.append(str(e)))
 fresh.goto(url,wait_until='domcontentloaded')
 fresh.wait_for_function("""['play','pause'].includes(window.__squad?.mode)
   && JSON.parse(localStorage.getItem('squad.run.v1'))?.L===1""")
 initial=stored(fresh)
 assert initial['plays']==1 and initial['seenSim']==rows['live']['sim'] and not errors, (initial,errors)
 print('PASS pristine startup auto-launches L1 with a single initial progress commit',flush=True)
