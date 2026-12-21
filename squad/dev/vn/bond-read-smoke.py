"""Mobile Chromium / real IndexedDB: an unlocked original bond episode is read-only."""
import os
from playwright.sync_api import sync_playwright, expect
base=os.getenv('VN_PRODUCT_URL','http://127.0.0.1:8066/squad/')
with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=['--no-sandbox'])
  ctx=browser.new_context(viewport={'width':int(os.getenv('VN_WIDTH',390)),'height':int(os.getenv('VN_HEIGHT',844))},is_mobile=True,has_touch=True,service_workers='block')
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
    ok(await app.dispatch({type:'test.bond'}));
    const id='narrative-scene:br_mungchi_bond_01',sessionId='bond-prerequisite';
    ok(await app.dispatch({type:'scene.enqueue',where:{kind:'event',event:'bond:mungchi:1'}}));
    ok(await app.dispatch({type:'owner',owner:'N01',command:{type:'start-scene',id,sessionId}}));
    ok(await app.dispatch({type:'scene.finish',id,sessionId,read:true}));
    if(!app.game().scene.seen.includes(id))throw Error('missing saved bond prerequisite');
  }""")
  page.goto(base,wait_until='domcontentloaded')
  page.wait_for_function("window.__squad?.mode === 'landing'")
  page.locator('#landingPlay').tap()
  page.wait_for_function("window.__squad?.mode === 'title'")
  page.wait_for_timeout(1200)
  notice=page.locator('#scrNotice')
  for _ in range(10):
    if not notice.is_visible(): break
    notice.get_by_role('button').first.tap()
    page.wait_for_timeout(350)
  expect(notice).to_be_hidden()
  if page.locator('#scrJoin').is_visible():
    page.locator('#joinConfirm').tap()
  page.locator('#townFacilityList [data-group="social"]').tap()
  page.locator('#campRoster [data-mate="mungchi"]').tap()
  readable=page.locator('.ux-bond-stage:not([disabled])').first
  expect(readable).to_be_visible()
  assert page.locator('.ux-bond-stage[disabled]').count()>0
  player=page.locator('#storyVN .vn-panel')
  def read_bond():
    readable.tap()
    expect(player).to_be_visible()
    expect(page.locator('#storyVN .vn-text')).to_contain_text('광장 벤치')
    for _ in range(100):
      if not player.is_visible(): break
      page.locator('#storyVN [data-vn=next]').tap()
    expect(player).to_be_hidden()
  snapshot="JSON.stringify({state:window.__squad.app.game().relationship,scene:window.__squad.app.game().scene})"
  before=page.evaluate(snapshot)
  read_bond()
  assert page.evaluate(snapshot)==before
  assert not errors, errors
  print('mobile Chromium: previously recorded Mungchi bond 1 replays read-only; locked stages remain hidden.')
