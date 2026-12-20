"""Mobile Chromium / real IndexedDB: existing N02 campfire choice commits exactly once through the VN."""
import os
from playwright.sync_api import sync_playwright, expect
base=os.getenv('VN_PRODUCT_URL','http://127.0.0.1:8072/squad/')
with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=['--no-sandbox'])
  ctx=browser.new_context(viewport={'width':int(os.getenv('VN_WIDTH','390')),'height':int(os.getenv('VN_HEIGHT','844'))},is_mobile=True,has_touch=True,service_workers='block')
  page=ctx.new_page()
  page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
  page.route(base+'dev/vn/test-prime',lambda r:r.fulfill(body='<html></html>',content_type='text/html'))
  errors=[]
  page.on('pageerror',lambda exc:errors.append(str(exc)))
  page.goto(base+'dev/vn/test-prime')
  page.evaluate("""async () => {
    const {createApp}=await import('/squad/assets/app/app.js');
    const {appCatalog}=await import('/squad/assets/app/catalog.js');
    const {createCommands,sceneNow}=await import('/squad/assets/app/commands.js');
    const {createIndexedDbAdapter}=await import('/squad/assets/persistence/idb.js');
    const {pendingAcquisitions}=await import('/squad/assets/br.js');
    const {campaignFacts,campaignCtx,battleActive}=await import('/squad/tests/ar-a01/fixtures.mjs');
    const {handlers,settlers}=createCommands({catalog:appCatalog});
    const app=await createApp({adapter:createIndexedDbAdapter(),settlers,handlers:{...handlers,'test.bond'(tx){
      tx.run('N02',{type:'scene-points',id:'mate:mungchi',points:25},{internal:true});
      tx.run('N02',{type:'sync-relationship'},{internal:true});
      return {};
    }},lock:{held:true,acquire:async()=>true,steal:async()=>true,release(){},onLost(){}}});
    const ok=r=>{if(!r.ok)throw Error(JSON.stringify(r));};
    for(let L=1;L<=15;L++){
      const runId='vn-bond-prime-'+L;
      ok(await app.dispatch({type:'run.launch',runId,source:'campaign',mode:'campaign',active:battleActive(runId),day:{expectedDay:app.game().village.town.day}}));
      ok(await app.settle({runId,source:'campaign',payload:{type:'campaign',facts:campaignFacts(runId,{L}),ctx:campaignCtx}}));
    }
    ok(await app.dispatch({type:'scene.enqueue',where:{kind:'after'}}));
    for(let i=0;i<20;i++){
      const id=sceneNow(app.catalog,app.game()).nextId;if(!id)break;
      const sessionId='vn-bond-prime-scene-'+i;
      ok(await app.dispatch({type:'owner',owner:'N01',command:{type:'start-scene',id,sessionId}}));
      ok(await app.dispatch({type:'scene.finish',id,sessionId,read:['dawn1_1','narrative-scene:dawn1_1'].includes(id)}));
    }
    const route=app.game().app.sceneRoute;if(route)ok(await app.dispatch({type:'scene.route.ack',id:route.id}));
    for(let i=0;i<6;i++){
      const runId='camp-replay-'+i;
      ok(await app.dispatch({type:'run.launch',runId,source:'campaign',mode:'campaign',active:battleActive(runId),day:{expectedDay:app.game().village.town.day}}));
      ok(await app.settle({runId,source:'campaign',payload:{type:'campaign',facts:campaignFacts(runId,{L:15}),ctx:campaignCtx}}));
    }
    for(let i=0;i<20;i++){
      const head=pendingAcquisitions(app.view())[0];if(!head)break;
      ok(await app.dispatch({type:'owner',owner:'N03',command:{type:'ack-acquisition',token:head.token,chooseLead:false}}));
    }
  }""")
  page.goto(base,wait_until='domcontentloaded')
  page.wait_for_function("['landing', 'title'].includes(window.__squad?.mode)")
  launch=page.get_by_role("button",name="게임 시작",exact=True)
  if launch.is_visible(): launch.tap()
  page.wait_for_timeout(1000)
  for _ in range(5):
    if not page.locator('#scrNotice').is_visible(): break
    page.locator('#scrNotice button').first.tap()
    page.wait_for_timeout(350)
  expect(page.locator('#scrNotice')).to_be_hidden()
  player=lambda:page.locator('#storyVN .vn-panel')
  camp=page.locator('#btnTownCamp')
  before=page.evaluate("JSON.stringify(window.__squad.app.game().relationship)")
  assert page.evaluate("window.__squad.village.camp().due")
  assert not camp.is_visible()  # The legacy shortcut is intentionally hidden; use the settled social screen.
  page.evaluate("window.__squad.screen('campfire')")
  page.locator('#socialBody button').tap()
  expect(player()).to_be_visible()
  assert page.locator('#storyVN .vn-options button').count()==2
  expect(page.get_by_role('button',name='나중에',exact=True)).to_be_visible()
  page.get_by_role('button',name='나중에',exact=True).tap()
  expect(player()).to_be_hidden()
  assert page.evaluate("JSON.stringify(window.__squad.app.game().relationship)")==before
  page.evaluate("window.__squad.screen('campfire')")
  page.locator('#socialBody button').tap()
  # campInfo intentionally exposes no authored answer text; the VN catalog owns the visible options.
  page.locator('#storyVN .vn-options button').nth(0).tap()
  page.wait_for_function("!window.__squad.village.camp().due")
  next_beat=page.locator('#storyVN [data-vn="next"]')
  reward=page.locator('#storyVN .vn-caption')
  if not reward.is_visible():
    expect(page.locator('#storyVN .vn-text')).not_to_contain_text('인연 +')
    next_beat.tap()
  expect(reward).to_contain_text('인연 +')
  expect(page.locator('#storyVN .vn-stage.vn-black')).to_be_visible()
  expect(page.locator('#storyVN .vn-actor')).to_have_count(0)
  after=page.evaluate("JSON.stringify(window.__squad.app.game().relationship)")
  assert after!=before
  next_beat.tap()
  expect(player()).to_be_hidden()
  page.reload(wait_until='domcontentloaded')
  page.wait_for_function("['landing', 'title'].includes(window.__squad?.mode)")
  assert page.evaluate("JSON.stringify(window.__squad.app.game().relationship)")==after
  assert not errors,errors
  page.wait_for_load_state('networkidle')
  page.unroute_all(behavior='wait')
  ctx.close()
  browser.close()
  print('PASS mobile camp: reply, separate black reward, saved one-time gain, reload.')
