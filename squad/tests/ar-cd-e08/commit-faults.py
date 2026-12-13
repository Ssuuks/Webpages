# Chromium product checks for CD-E08 S05/S06. Run with a server at repository root.
import os,sys
from playwright.sync_api import sync_playwright

base=os.getenv('SQUAD_TEST_URL','http://127.0.0.1:8840/squad/')
pre='--before' in sys.argv
near_win="""async () => {
 const [{prepareLevel,BOSS_GAP,SIM},{createProductBattleContent},{createCampaignSession},{campaignBotInput,newCampaignDisplay,syncCampaignView}]=await Promise.all(['core','battle/product','battle/campaign-session','battle/campaign-view'].map(p=>import('/squad/assets/'+p+'.js')));
 const content=await createProductBattleContent(), lv=prepareLevel(1,1), id='e08-volatile-win';
 const init=()=>createCampaignSession({content,level:lv,runId:id,biome:'desert',bossGap:BOSS_GAP,start:300,fire:6});
 const step=(b,v)=>{syncCampaignView(v,b);b.step(campaignBotInput(v));};
 let b=init(), v=newCampaignDisplay(lv), ticks=0;
 while(ticks<4800&&!b.result()){step(b,v);ticks++;}
 if(b.result()?.outcome!=='won')throw Error('real battle must win');
 b=init();v=newCampaignDisplay(lv);
 for(let i=0;i<ticks-3;i++)step(b,v);
 return {v:2,sim:SIM,id,L:1,cycle:1,attempt:lv.attempt,bare:!!lv.bare,start:300,fire:6,support:0,hero:null,pets:[],ammo:'',state:b.checkpoint()};
}"""
init_fault="""(()=>{const P=Storage.prototype;const set=P.setItem, rm=P.removeItem;
 window.blockWrites=[];window.blockDeletes=[];
 P.setItem=function(k,v){if(this===localStorage&&window.blockWrites.includes(k))throw new DOMException('injected write failure','QuotaExceededError');return set.call(this,k,v);};
 P.removeItem=function(k){if(this===localStorage&&window.blockDeletes.includes(k))throw new DOMException('injected delete failure','SecurityError');return rm.call(this,k);};
})()"""
read="""()=>{const d=JSON.parse(localStorage.getItem('squad.v1')),r=JSON.parse(localStorage.getItem('squad.run.v1'));
 return {coins:d.coins,wins:d.stats?.wins??0,receipts:d.settledRuns??[],plays:d.plays,ticket:d.endless?.rtix??0,supply:d.supply??{},run:r?.id??null,phase:r?.state?.battle?.clock?.phase??null,mode:__squad.mode,stage:r?.launchPending??false};}"""
def click(p,s):p.locator(s).evaluate('e=>e.click()')
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('SQUAD_CHROMIUM'),headless=True,args=['--no-sandbox','--single-process','--disable-gpu','--disable-background-timer-throttling','--disable-renderer-backgrounding'])
 c=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
 c.add_init_script(init_fault)
 c.add_init_script("""if(location.protocol==='http:'&&!localStorage.getItem('squad.v1'))localStorage.setItem('squad.v1',JSON.stringify({plays:1,coins:100,seenSim:11,tips:{moved:1,story:1,endgame:1,townStory:1}}));""")
 p=c.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(base,wait_until='domcontentloaded');p.wait_for_function("window.__squad?.mode==='title'")
 seed=p.evaluate(near_win)
 def load_title():
  p.reload(wait_until='domcontentloaded');p.wait_for_function("window.__squad?.mode==='title'")
 def seed_win():
  p.evaluate("""snap=>{window.blockWrites=[];window.blockDeletes=[];localStorage.setItem('squad.v1',JSON.stringify({plays:1,coins:100,seenSim:11,tips:{moved:1,story:1,endgame:1,townStory:1}}));localStorage.setItem('squad.run.v1',JSON.stringify(snap));}""",seed)
  load_title();click(p,'#resumeGo');p.wait_for_function("__squad.mode==='pause'")
  p.evaluate("""()=>{window.blockWrites=['squad.v1','squad.run.v1'];__squad.auto=true;}""")
  click(p,'#pResume')
  p.wait_for_function("""document.querySelector('#noticeTitle').textContent.includes('결과를 아직 저장하지 못했어요')
      || document.querySelector('#toast').textContent.includes('정산을 저장하지 못했어요')""",timeout=15000)
 seed_win()
 fail=p.evaluate(read); print('S05 both writes rejected',fail,flush=True)
 if not pre:
  assert fail['phase'] in ('run','arena') and fail['coins']==100 and not fail['receipts'] and fail['mode']=='result',fail
  assert p.get_by_role('button',name='다시 저장',exact=True).is_visible()
  other=c.new_page();other.goto(base,wait_until='domcontentloaded')
  other.wait_for_function("window.__squad?.mode==='title'")
  click(other,'#resumeGo')
  other.wait_for_function("document.querySelector('#toast').textContent.includes('다른 탭에서 전투')")
  other.close()
  p.evaluate("window.blockWrites=[]")
  p.get_by_role('button',name='다시 저장',exact=True).evaluate('e=>e.click()')
  p.wait_for_function("__squad.mode==='result' && __squad.data.stats.wins===1")
  ok=p.evaluate(read);assert ok['coins']>100 and ok['wins']==1 and ok['receipts']==[seed['id']] and ok['run'] is None,ok
  print('S05 stays in same tab, restores payment exactly once',ok,flush=True)
  seed_win()
  # On exit checkpoint storage recovers but progress storage remains blocked.
  p.evaluate("""()=>{window.blockWrites=['squad.v1'];window.dispatchEvent(new PageTransitionEvent('pagehide'));}""")
  assert p.evaluate(read)['phase']=='won'
  load_title();click(p,'#resumeGo');p.wait_for_function("__squad.mode==='result' && __squad.data.stats.wins===1")
  assert p.evaluate(read)['receipts']==[seed['id']]
  print('S05 restored checkpoint on exit, new page settles exactly once',flush=True)
  seed_win()
  # Other direction: checkpoint writes remain blocked; permanent settlement can finish on exit.
  p.evaluate("""()=>{window.blockWrites=['squad.run.v1'];window.dispatchEvent(new PageTransitionEvent('pagehide'));}""")
  ok=p.evaluate(read)
  assert ok['wins']==1 and ok['receipts']==[seed['id']] and ok['run'] is None,ok
  load_title();assert not p.locator('#resumeGo').is_visible()
  print('S05 permanent-only recovery on exit does not reopen an already-settled run',flush=True)
 def seed_supply():
  p.evaluate("""()=>{window.blockWrites=[];window.blockDeletes=[];localStorage.removeItem('squad.run.v1');localStorage.setItem('squad.v1',JSON.stringify({plays:1,coins:600,maxL:61,cur:3,seenSim:11,endless:{best:5,unl:3,kings:5,rtix:1},supply:{men:true,relic:'resonator'},tips:{moved:1,story:1,endgame:1,townStory:1}}));}""")
  p.goto(base+'?endless=1&unl=3&relics=resonator',wait_until='domcontentloaded')
  p.wait_for_function("window.__squad?.mode==='title'")
 def launch():
  p.evaluate('__squad.startEndless({quick:true})')
  p.wait_for_function("""['play','pause'].includes(__squad.mode)||(__squad.mode==='title'&&document.querySelector('#toast').textContent.includes('출격 준비를 저장하지 못했어요'))""")
 seed_supply()
 p.evaluate("window.blockWrites=['squad.run.v1']")
 launch();fail=p.evaluate(read); print('S06 run-write only rejected',fail,flush=True)
 if not pre:
  assert [fail[k] for k in ['coins','ticket','plays','run','mode']]==[600,1,1,None,'title'],fail
  assert fail['supply']['men'] and fail['supply']['relic']=='resonator'
  seed_supply()
  p.evaluate("window.blockWrites=['squad.v1'];window.blockDeletes=['squad.run.v1']")
  launch(); orphan=p.evaluate(read);assert orphan['run'] and orphan['stage'] and orphan['coins']==600 and orphan['ticket']==1,orphan
  load_title();assert not p.locator('#resumeGo').is_visible()
  print('S06 progress-write and rollback-delete rejected; staged run is not resumable',orphan,flush=True)
  launch(); ok=p.evaluate(read);assert [ok[k] for k in ['coins','ticket','plays','stage']]==[300,0,2,True],ok
  load_title();click(p,'#resumeGo');p.wait_for_function("__squad.mode==='pause'")
  again=p.evaluate(read)
  assert (again['coins'],again['ticket'],again['plays'],again['run'])==(300,0,2,ok['run']),again
  print('S06 retry charge and ticket exactly once, checkpoint survives reload',again,flush=True)
 assert not errors,errors
