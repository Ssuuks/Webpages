"""C1 ending UI smoke: real A01/IndexedDB, seeded earlier wins instead of 115 manual battles."""
import os, re
from playwright.sync_api import sync_playwright, expect
base=os.getenv('VN_PRODUCT_URL','http://127.0.0.1:8073/squad/')
read_all=os.getenv('VN_ENDING_READ')=='1'
history='read' if read_all else 'skipped'
with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=['--no-sandbox'])
  ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block')
  page=ctx.new_page(); errors=[]
  page.on('pageerror',lambda exc:errors.append(str(exc)))
  page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
  page.route(base+'dev/vn/test-prime',lambda r:r.fulfill(body='<html></html>',content_type='text/html'))
  page.goto(base+'dev/vn/test-prime')
  parts=page.evaluate("""async () => {
    const {bootProductApp}=await import('/squad/assets/app/product.js');
    const {sceneNow}=await import('/squad/assets/app/commands.js');
    const {pendingAcquisitions}=await import('/squad/assets/br.js');
    const {campaignFacts,campaignCtx,battleActive}=await import('/squad/tests/ar-a01/fixtures.mjs');
    const a=await bootProductApp({locks:null,Channel:null});
    const ok=r=>{if(!r.ok)throw Error(JSON.stringify(r));};
    const drainAfter=async suffix=>{
      ok(await a.dispatch({type:'scene.enqueue',where:{kind:'after',safeVillage:true}}));
      for(let i=0;i<55;i++){
        const id=sceneNow(a.catalog,a.game()).nextId;if(!id)break;
        const sessionId='ending-prime-'+suffix+'-'+i;
        ok(await a.dispatch({type:'owner',owner:'N01',command:{type:'start-scene',id,sessionId}}));
        ok(await a.dispatch({type:'scene.finish',id,sessionId,read:false}));
      }
      const route=a.game().app.sceneRoute;if(route)ok(await a.dispatch({type:'scene.route.ack',id:route.id}));
    };
    for(let L=1;L<=115;L++){
      const runId='ending-verified-fixture-'+L;
      ok(await a.dispatch({type:'run.launch',runId,source:'campaign',mode:'campaign',active:battleActive(runId),day:{expectedDay:a.game().village.town.day}}));
      ok(await a.settle({runId,source:'campaign',payload:{type:'campaign',facts:campaignFacts(runId,{L}),ctx:campaignCtx}}));
      // The first village requires its own L15 aftermath, not merely a high level.
      if(L===15)await drainAfter('settle');
    }
    await drainAfter('ending');
    for(let i=0;i<20;i++){
      const head=pendingAcquisitions(a.view())[0];if(!head)break;
      ok(await a.dispatch({type:'owner',owner:'N03',command:{type:'ack-acquisition',token:head.token,chooseLead:false}}));
    }
    return a.view().parts;
  }""")
  page.goto(base,wait_until='domcontentloaded')
  page.locator('#landingPlay').tap()
  phase="id=>window.__squad?.app.game().app.sceneSession?.occurrenceId===id"
  empty='narrative-scene:c1p06_empty_costume_after'
  page.wait_for_function(phase,arg=empty,timeout=18000)
  expect(page.locator('#storyVN .vn-text')).to_contain_text('안은 비어 있다')
  assert page.evaluate("window.__squad.data.parts")==parts
  page.get_by_role('button',name='건너뛰기',exact=True).tap()
  get="window.__squad?.app.game().app.sceneSession?.occurrenceId==='ending1'"
  page.wait_for_function(get,timeout=18000)
  assert page.evaluate("window.__squad.data.parts")==parts
  page.reload(wait_until='domcontentloaded')
  page.locator('#landingPlay').tap()
  page.wait_for_function(get,timeout=18000)
  assert page.evaluate("window.__squad.data.parts")==parts
  expect(page.locator('#storyVN .vn-panel')).to_be_visible()
  if read_all:
    def cursor():
      return page.evaluate("window.__squad.app.game().app.sceneSession.cursor")
    length=page.evaluate("window.__squad.app.game().app.sceneSession.frames.length")
    for i in range(length):
      assert cursor()==i
      # A long authored beat can span several dialogue pages before the saved cursor advances.
      text=page.locator('#storyVN .vn-text')
      next_button=page.locator('#storyVN [data-vn=next]')
      for _ in range(12):
        if not text.evaluate('el=>el.scrollTop+el.clientHeight+1<el.scrollHeight'): break
        next_button.tap()
      next_button.tap()
      if i+1<length:
        page.wait_for_function("i=>window.__squad?.app.game().app.sceneSession?.cursor===i",arg=i+1)
        assert page.evaluate("window.__squad.data.parts")==parts
        if i==2:
          page.reload(wait_until='domcontentloaded')
          page.locator('#landingPlay').tap()
          page.wait_for_function("i=>window.__squad?.app.game().app.sceneSession?.cursor===i",arg=i+1)
  else:
    page.get_by_role('button',name='건너뛰기',exact=True).tap()
  page.wait_for_function(phase,arg='narrative-scene:br_eutteum_discover',timeout=18000)
  page.get_by_role('button',name='건너뛰기',exact=True).tap()
  page.wait_for_function(phase,arg='narrative-scene:c1p06_ep9',timeout=18000)
  page.get_by_role('button',name='건너뛰기',exact=True).tap()
  expect(page.locator('#scrEnding')).to_be_visible()
  expect(page.locator('#endNextInfo')).to_contain_text('준비 중')
  expect(page.locator('#endNext')).to_have_text('마을로')
  paid=page.evaluate("window.__squad.data.parts")
  assert paid>parts
  page.reload(wait_until='domcontentloaded')
  page.locator('#landingPlay').tap()
  page.wait_for_function("key=>window.__squad?.app.game().scene.history.ending1?.[key] && window.__squad?.mode==='title'",arg=history)
  assert page.evaluate("window.__squad.data.parts")==paid
  page.wait_for_timeout(1000)
  for _ in range(5):
    if not page.locator('#scrNotice').is_visible(): break
    page.locator('#scrNotice button').first.tap()
    page.wait_for_timeout(350)
  expect(page.locator('#scrNotice')).to_be_hidden()
  snapshot=page.evaluate("JSON.stringify(window.__squad.app.game().scene.history.ending1)")
  page.locator('#townFacilityList [data-group=operations]').tap()
  page.get_by_role('button',name='지난 이야기',exact=True).filter(visible=True).first.tap()
  page.get_by_role('button',name=re.compile('우리가 해냈다')).first.tap()
  expect(page.locator('#storyVN .vn-panel')).to_be_visible()
  expect(page.locator('#storyVN [data-vn=skip]')).to_be_hidden()
  page.locator('#storyVN [data-vn=next]').tap()
  assert page.evaluate("JSON.stringify(window.__squad.app.game().scene.history.ending1)")==snapshot
  assert page.evaluate("window.__squad.data.parts")==paid
  assert not errors,errors
  print(f'Mobile Chromium: L115 receipt fixture; resume; {history} pays once; C2 closed and replay read-only.')
