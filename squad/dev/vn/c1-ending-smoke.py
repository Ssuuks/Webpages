"""C1 ending UI smoke: real A01/IndexedDB, seeded earlier wins instead of 115 manual battles."""
import os
from playwright.sync_api import sync_playwright, expect
base=os.getenv('VN_PRODUCT_URL','http://127.0.0.1:8073/squad/')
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
    for(let L=1;L<=115;L++){
      const runId='ending-verified-fixture-'+L;
      ok(await a.dispatch({type:'run.launch',runId,source:'campaign',mode:'campaign',active:battleActive(runId),day:{expectedDay:a.game().village.town.day}}));
      ok(await a.settle({runId,source:'campaign',payload:{type:'campaign',facts:campaignFacts(runId,{L}),ctx:campaignCtx}}));
    }
    ok(await a.dispatch({type:'scene.enqueue',where:{kind:'after',safeVillage:true}}));
    for(let i=0;i<55;i++){
      const id=sceneNow(a.catalog,a.game()).nextId;if(!id)break;
      const sessionId='ending-prime-'+i;
      ok(await a.dispatch({type:'owner',owner:'N01',command:{type:'start-scene',id,sessionId}}));
      ok(await a.dispatch({type:'scene.finish',id,sessionId,read:false}));
    }
    const route=a.game().app.sceneRoute;if(route)ok(await a.dispatch({type:'scene.route.ack',id:route.id}));
    for(let i=0;i<20;i++){
      const head=pendingAcquisitions(a.view())[0];if(!head)break;
      ok(await a.dispatch({type:'owner',owner:'N03',command:{type:'ack-acquisition',token:head.token,chooseLead:false}}));
    }
    return a.view().parts;
  }""")
  page.goto(base,wait_until='domcontentloaded')
  get="window.__squad?.app.game().app.sceneSession?.occurrenceId==='ending1'"
  page.wait_for_function(get,timeout=18000)
  assert page.evaluate("window.__squad.data.parts")==parts
  page.reload(wait_until='domcontentloaded')
  page.wait_for_function(get,timeout=18000)
  assert page.evaluate("window.__squad.data.parts")==parts
  expect(page.locator('#storySkip')).to_be_visible()
  page.locator('#storySkip').tap()
  expect(page.locator('#scrEnding')).to_be_visible()
  expect(page.locator('#endNextInfo')).to_contain_text('준비 중')
  expect(page.locator('#endNext')).to_have_text('마을로')
  paid=page.evaluate("window.__squad.data.parts")
  assert paid>parts
  page.reload(wait_until='domcontentloaded')
  page.wait_for_function("window.__squad?.app.game().scene.history.ending1?.skipped && window.__squad?.mode==='title'")
  assert page.evaluate("window.__squad.data.parts")==paid
  assert not errors,errors
  print('Mobile Chromium: L115 receipt fixture; ending resumes without payout; skip pays once, C2 stays closed.')
