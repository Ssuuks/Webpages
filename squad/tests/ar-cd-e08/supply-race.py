from playwright.sync_api import sync_playwright
import os
url=os.getenv('SQUAD_TEST_URL','http://127.0.0.1:8810/squad/?endless=1&unl=3')
with sync_playwright() as w:
 browser=w.chromium.launch(executable_path=os.getenv('SQUAD_CHROMIUM'),headless=True,args=['--no-sandbox','--disable-gpu','--single-process','--disable-background-timer-throttling','--disable-renderer-backgrounding'])
 c=browser.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
 c.add_init_script("""if(location.protocol==='http:'&&!localStorage.getItem('squad.v1'))localStorage.setItem('squad.v1',JSON.stringify({plays:1,coins:300,maxL:61,cur:3,stars:Object.fromEntries(Array.from({length:65},(_,i)=>[i+1,3])),seenSim:11,ammo:{selE:'cure'},endless:{best:5,unl:3,kings:5},supply:{men:true,relic:''},tips:{moved:1,story:1,endgame:1,townStory:1}}));""")
 errors=[]
 def page():
   p=c.new_page();p.on('pageerror',lambda e:errors.append(str(e)));p.goto(url,wait_until='domcontentloaded')
   p.wait_for_function("window.__squad?.mode==='title'")
   return p
 def click(p,s):p.locator(s).evaluate('e=>e.click()')
 a,b=page(),page()
 b.evaluate('__squad.startEndless()')
 b.locator('#cardUpg').wait_for(state='visible')
 click(b,'#cardUpg')
 a.evaluate('__squad.startEndless()')
 a.wait_for_function("__squad.mode==='card' && __squad.state?.endless")
 assert a.evaluate("__squad.state.squad.n")>12
 # A's card is already prepared. B buys normal +1 start for 40 coins in the real live UI.
 b.locator('#scrUpg .ssd-train button.ssd-item:enabled').first.evaluate('e=>e.click()')
 b.wait_for_function("JSON.parse(localStorage.getItem('squad.v1')).coins===260")
 # A starts automatically after its card (2.2s); the payment still must be checked against B’s write.
 a.wait_for_function("__squad.mode==='title' || __squad.mode==='play' || __squad.mode==='pause'")
 result=a.evaluate("""()=>{const d=JSON.parse(localStorage.getItem('squad.v1'));return [__squad.mode,d.coins,d.plays,d.supply.men,!!localStorage.getItem('squad.run.v1'),document.querySelector('#toast').textContent]}""")
 print(result,flush=True)
 assert result[:5]==['title',260,1,True,False] and '보급품을 살 조건' in result[5],result
 # Opening a new card with refreshed purchasing conditions shows the real ammo contract.
 a.evaluate('__squad.startEndless()')
 a.wait_for_function("__squad.mode==='card' && __squad.state?.endless")
 click(a,'#cardHero')
 a.wait_for_function("__squad.mode==='load'")
 desc=a.locator('#ldAmmoInfo').text_content()
 assert '10% 이하' in desc and '보스에는 적용되지' in desc and '소멸탄' in a.locator('#ldAmmo').text_content(),desc
 print('PASS stale paid supply rejected without charge or launch; preserved cure ID displays execute',flush=True)
 assert not errors,errors
