"""C01 ending → C02 live campaign smoke with legal fixture clears and isolated IndexedDB."""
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
  expect(page.locator('#storyVN')).to_contain_text('안은 비어 있')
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
  expect(page.locator('#endNext')).to_contain_text('미러월드')
  paid=page.evaluate('window.__squad.data.parts')
  assert paid>parts
  page.locator('#endNext').tap()
  wait=lambda id:page.wait_for_function(phase,arg=id,timeout=20000)
  wait('narrative-scene:prologue2')
  assert page.evaluate('window.__squad.data.cycle')==2
  page.reload(wait_until='domcontentloaded')
  page.locator('#landingPlay').tap()
  wait('narrative-scene:prologue2')
  page.get_by_role('button',name='건너뛰기',exact=True).tap()
  wait('narrative-scene:c02p01_crossing')
  page.get_by_role('button',name='건너뛰기',exact=True).tap()
  for _ in range(40):
    if page.evaluate("window.__squad?.mode")=="play":break
    if page.locator("#cardGo:not(.off)").is_visible():page.locator("#cardGo").tap()
    page.wait_for_timeout(250)
  assert page.evaluate("window.__squad?.mode")== "play", (errors,page.locator("body").aria_snapshot()[-3000:])
  assert page.evaluate("window.__squad.app.active().payload.state.battle.config.mode.cycle") == 2
  assert page.evaluate("window.__squad.app.active().payload.state.battle.config.mode.level") == 1
  assert page.evaluate("window.__squad.state.mapId") == 'desert'
  assert page.evaluate("window.__squad.app.game().progress.firstEndingGift")
  paid_after_launch=page.evaluate("window.__squad.data.parts")
  # A mature seeded village can pay its normal first festival on C02 launch.
  festival=page.evaluate("""async () => {const {DECO}=await import('/squad/assets/deco.js');
    const t=window.__squad.data.town;return t.fest===t.day?DECO.festParts:0;}""")
  assert paid_after_launch == paid+festival
  print('C02 live battle: chapter 1 gift once, settlement day applied.')
  page.evaluate('window.__squad.auto = true')
  for attempt in range(400):
    if page.locator('#scrResult').is_visible():break
    if page.locator('#guideOk').is_visible():page.locator('#guideOk').tap()
    if attempt in [0,80,160]:
      print(page.evaluate("({mode:window.__squad.mode,t:window.__squad.state.t,phase:window.__squad.state.phase})"))
    page.wait_for_timeout(220)
  else:raise AssertionError((errors,page.locator('body').aria_snapshot()[-1600:]))
  assert page.evaluate("window.__squad.data.cyc[2].maxL") == 2
  assert page.evaluate("window.__squad.data.cyc[2].stars[1]") >= 1
  coins=page.evaluate('window.__squad.data.coins')
  page.reload(wait_until='domcontentloaded')
  page.locator('#landingPlay').tap()
  page.wait_for_function("window.__squad?.mode==='title'")
  assert page.evaluate("window.__squad.data.cyc[2].maxL") == 2
  assert page.evaluate("window.__squad.data.coins") == coins
  assert page.evaluate("window.__squad.data.parts") == paid_after_launch
  assert not errors, errors
  print('PASS: C01 settlement fixture, C02 actual VN+reload, actual L1 BR bot win and L2 unlock, durable coins and no double payment.')
