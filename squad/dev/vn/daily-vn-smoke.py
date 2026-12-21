"""Mobile Chromium / real IndexedDB: one plaza visit is awarded once in the town UI."""
import os
from playwright.sync_api import sync_playwright, expect

base=os.getenv('VN_PRODUCT_URL','http://127.0.0.1:8072/squad/')
with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=['--no-sandbox'])
  ctx=browser.new_context(viewport={'width':int(os.getenv('VN_WIDTH',390)),'height':int(os.getenv('VN_HEIGHT',844))},is_mobile=True,has_touch=True,service_workers='block')
  page=ctx.new_page()
  page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
  prime=base+'dev/vn/test-prime'
  page.route(prime,lambda r:r.fulfill(body='<html></html>',content_type='text/html'))
  errors=[]
  page.on('pageerror',lambda exc:errors.append(str(exc)))
  page.goto(prime)
  page.evaluate("""async () => {
    const {createApp}=await import('/squad/assets/app/app.js');
    const {appCatalog}=await import('/squad/assets/app/catalog.js');
    const {createCommands,sceneNow}=await import('/squad/assets/app/commands.js');
    const {createIndexedDbAdapter}=await import('/squad/assets/persistence/idb.js');
    const {pendingAcquisitions}=await import('/squad/assets/br.js');
    const {campaignFacts,campaignCtx,battleActive}=await import('/squad/tests/ar-a01/fixtures.mjs');
    const {handlers,settlers}=createCommands({catalog:appCatalog});
    const app=await createApp({adapter:createIndexedDbAdapter(),settlers,handlers,
      lock:{held:true,acquire:async()=>true,steal:async()=>true,release(){},onLost(){}}});
    const ok=r=>{if(!r.ok)throw Error(JSON.stringify(r));};
    for(let L=1;L<=15;L++){
      const runId='vn-daily-prime-'+L;
      ok(await app.dispatch({type:'run.launch',runId,source:'campaign',mode:'campaign',active:battleActive(runId),day:{expectedDay:app.game().village.town.day}}));
      ok(await app.settle({runId,source:'campaign',payload:{type:'campaign',facts:campaignFacts(runId,{L}),ctx:campaignCtx}}));
    }
    ok(await app.dispatch({type:'scene.enqueue',where:{kind:'after'}}));
    for(let i=0;i<20;i++){
      const id=sceneNow(app.catalog,app.game()).nextId;if(!id)break;
      const sessionId='vn-daily-prime-scene-'+i;
      ok(await app.dispatch({type:'owner',owner:'N01',command:{type:'start-scene',id,sessionId}}));
      ok(await app.dispatch({type:'scene.finish',id,sessionId,read:['dawn1_1','narrative-scene:dawn1_1'].includes(id)}));
    }
    const route=app.game().app.sceneRoute;if(route)ok(await app.dispatch({type:'scene.route.ack',id:route.id}));
    for(let i=0;i<20;i++){
      const item=pendingAcquisitions(app.view())[0];if(!item)break;
      ok(await app.dispatch({type:'owner',owner:'N03',command:{type:'ack-acquisition',token:item.token,chooseLead:false}}));
    }
    const where={kind:'event',event:'daily:mungchi'},id='narrative-scene:br_mungchi_daily_01',sessionId='daily-prerequisite';
    ok(await app.dispatch({type:'scene.enqueue',where}));
    ok(await app.dispatch({type:'owner',owner:'N01',command:{type:'start-scene',id,sessionId}}));
    ok(await app.dispatch({type:'scene.finish',id,sessionId,read:true}));
    if(!app.game().scene.seen.includes(id))throw Error('missing saved daily prerequisite');
  }""")
  page.goto(base,wait_until='domcontentloaded')
  page.wait_for_function("window.__squad?.mode==='landing'")
  page.locator('#landingPlay').tap()
  page.wait_for_function("window.__squad?.mode==='title'")
  notice=page.locator('#scrNotice')
  for _ in range(10):
    if not notice.is_visible(): break
    notice.get_by_role('button').first.tap()
    page.wait_for_timeout(350)
  expect(notice).to_be_hidden()
  if page.locator('#scrJoin').is_visible(): page.locator('#joinConfirm').tap()
  page.evaluate("window.__squad.screen('daily')")
  visitors=page.locator('#socialBody .camp-talk:not(.special)').filter(has_text='뭉치')
  expect(visitors.first).to_be_visible()
  visitor="mungchi"
  old=page.evaluate("JSON.stringify({relationship:window.__squad.app.game().relationship,visitors:window.__squad.village.plaza().who})")
  visitors.first.tap()
  page.wait_for_timeout(500)
  player=page.locator('#storyVN .vn-panel')
  expect(player).to_be_visible()
  expect(page.locator('#storyVN .vn-text')).to_contain_text('확성기 건전지 갈았어!')
  for _ in range(100):
    if not player.is_visible(): break
    page.locator('#storyVN [data-vn=next]').tap()
  expect(player).to_be_hidden()
  page.wait_for_function("window.__squad.app.game().scene.seen.includes('narrative-scene:br_mungchi_daily_02')")
  visitors=page.locator('#socialBody .camp-talk:not(.special)').filter(has_text='뭉치')
  expect(visitors.first).to_contain_text('대화 완료')
  after=page.evaluate("JSON.stringify({relationship:window.__squad.app.game().relationship,visitors:window.__squad.village.plaza().who})")
  assert after!=old
  assert visitors.first.is_disabled()
  duplicate=page.evaluate("id=>window.__squad.village.tap(id)",visitor)
  assert not duplicate['ok']
  assert page.evaluate("JSON.stringify({relationship:window.__squad.app.game().relationship,visitors:window.__squad.village.plaza().who})")==after
  page.locator('#scrSocial [data-back="title"]').tap()
  page.locator('#btnTownLog').tap()
  page.locator('#scrPast [data-village-tab="bond"]').tap()
  page.locator('#socialBody summary').filter(has_text='뭉치').tap()
  snapshot="JSON.stringify(window.__squad.app.game())"
  before_replay=page.evaluate(snapshot)
  page.get_by_role('button',name='뭉치 · 일상 대화 2',exact=True).tap()
  expect(player).to_be_visible()
  expect(page.locator('#storyVN .vn-text')).to_contain_text('확성기 건전지 갈았어!')
  for _ in range(100):
    if not player.is_visible(): break
    page.locator('#storyVN [data-vn=next]').tap()
  expect(player).to_be_hidden()
  assert page.evaluate(snapshot)==before_replay
  page.reload(wait_until='domcontentloaded')
  page.wait_for_function("window.__squad?.mode==='landing'")
  page.locator('#landingPlay').tap()
  page.wait_for_function("window.__squad?.mode==='title'")
  assert page.evaluate("JSON.stringify({relationship:window.__squad.app.game().relationship,visitors:window.__squad.village.plaza().who})")==after
  assert not errors,errors
  print('Mobile Chromium: town plaza daily visit grants points once; duplicate visit and reload preserve state.')
