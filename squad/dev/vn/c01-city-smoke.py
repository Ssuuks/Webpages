"""Mobile product smoke for C01 world entry using real A01/IndexedDB fixtures."""
import os
from playwright.sync_api import sync_playwright, expect
base=os.getenv('VN_PRODUCT_URL','http://127.0.0.1:8067/squad/')
level=int(os.getenv('VN_WORLD_ENTRY_LEVEL','36'))
key,head,line={
  36:('br_p03_city_entry','눈보라 기지','이젠 천막 말고 제대로 된 집을 좀 지어야겠구나.'),
  56:('br_p04_forest_entry','도시를 벗어나','아, 이제 좀 살 것 같네. 도시에서는 먼지만 먹었잖아요.'),
  76:('br_p05_volcano_entry','저녁,','언니! 혹시 여기 불도 꺼졌어요?'),
}[level]
id='narrative-scene:'+key
with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=['--no-sandbox'])
  ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block')
  page=ctx.new_page()
  page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
  page.route(base+'dev/vn/test-prime',lambda r:r.fulfill(body='<html></html>',content_type='text/html'))
  errors=[]
  page.on('pageerror',lambda exc:errors.append(str(exc)))
  page.goto(base+'dev/vn/test-prime')
  page.evaluate("""async level => {
    const {bootProductApp}=await import('/squad/assets/app/product.js');
    const {sceneNow}=await import('/squad/assets/app/commands.js');
    const {raidDue}=await import('/squad/assets/guard.js');
    const {pendingAcquisitions}=await import('/squad/assets/br.js');
    const {campaignFacts,campaignCtx,battleActive}=await import('/squad/tests/ar-a01/fixtures.mjs');
    const a=await bootProductApp({locks:null,Channel:null});
    const ok=r=>{if(!r.ok)throw Error(JSON.stringify(r));};
    for(let L=1;L<level;L++){
      const runId='c01-browser-'+L;
      ok(await a.dispatch({type:'run.launch',runId,source:'campaign',mode:'campaign',active:battleActive(runId),day:{expectedDay:a.game().village.town.day}}));
      ok(await a.settle({runId,source:'campaign',payload:{type:'campaign',facts:campaignFacts(runId,{L}),ctx:campaignCtx}}));
      const alarm=raidDue(a.view());
      if(alarm){
        const id='c01-before-'+L;
        ok(await a.dispatch({type:'defense.terminal',cmdId:id,lineage:a.lineage,
          facts:{runId:id,kind:'defense',fix:false,cycle:alarm.c,k:alarm.k,facilities:[],outcome:'won'},
          rec:{},rolls:[0.9],result:{won:true}}));
      }
    }
    ok(await a.dispatch({type:'scene.enqueue',where:{kind:'after',safeVillage:true}}));
    for(let i=0;i<25;i++){
      const id=sceneNow(a.catalog,a.game()).nextId;if(!id)break;
      const sessionId='c01-browser-after-'+i;
      ok(await a.dispatch({type:'owner',owner:'N01',command:{type:'start-scene',id,sessionId}}));
      ok(await a.dispatch({type:'scene.finish',id,sessionId,read:false}));
    }
    const r=a.game().app.sceneRoute;if(r)ok(await a.dispatch({type:'scene.route.ack',id:r.id}));
    for(const {token} of pendingAcquisitions(a.view()))
      ok(await a.dispatch({type:'owner',owner:'N03',command:{type:'ack-acquisition',token,chooseLead:false}}));
  }""",level)
  page.goto(base,wait_until='domcontentloaded')
  page.wait_for_function("window.__squad?.mode==='title'")
  page.wait_for_timeout(800)
  for _ in range(12):
    if page.get_by_role('button',name='건너뛰기',exact=True).is_visible():
      page.get_by_role('button',name='건너뛰기',exact=True).tap()
      page.wait_for_timeout(180)
      continue
    if page.locator('#scrNotice').is_visible():
      page.locator('#scrNotice button').first.tap()
      page.wait_for_timeout(180)
      continue
    if page.locator('#scrJoin').is_visible():
      page.locator('#joinConfirm').tap()
      page.wait_for_timeout(180)
      continue
    break
  page.locator('#btnPlay').tap(timeout=7000)
  page.wait_for_function("id=>window.__squad?.app.game().app.sceneSession?.occurrenceId===id",arg=id)
  expect(page.locator('#storyVN .vn-panel')).to_be_visible()
  assert page.locator('#storyVN .vn-text').text_content().startswith(head)
  page.locator('#storyVN .vn-panel').tap(position={'x':12,'y':22})
  page.wait_for_function("window.__squad.app.game().app.sceneSession.cursor===1")
  page.reload(wait_until='domcontentloaded')
  expect(page.locator('#storyVN .vn-panel')).to_be_visible()
  assert page.evaluate("window.__squad.app.game().app.sceneSession.cursor")==1
  assert page.locator('#storyVN .vn-text').text_content()==line
  if level in (56,76):
    expect(page.locator('#storyVN .vn-speaking')).to_have_count(1)
    expect(page.locator('#storyVN .vn-listening')).to_have_count(1)
    assert 'brightness' in page.locator('#storyVN .vn-listening').evaluate('e=>getComputedStyle(e).filter')
    assert page.locator('#storyVN .vn-speaking').evaluate('e=>getComputedStyle(e).filter')=='none'

  page.get_by_role('button',name='건너뛰기').tap()
  page.wait_for_function("id=>window.__squad.app.game().scene.history[id]?.skipped",arg=id)
  assert not errors,errors
  print(f'Mobile 390×844: {id} selected from L{level} card, frozen beat resumes, skip records once.')
