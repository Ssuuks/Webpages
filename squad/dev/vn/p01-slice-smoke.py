"""Chromium touch smoke for P01 L5, L10 or L15 (VN_SMOKE_LEVEL)."""
import os
from playwright.sync_api import expect, sync_playwright

base = os.getenv('VN_PRODUCT_URL', 'http://127.0.0.1:8024/squad/')
exe = os.getenv('CHROMIUM_EXECUTABLE')
level = int(os.getenv('VN_SMOKE_LEVEL', '5'))
assert level in (5,10,15)
before, after = {5:('br_fox_discover','join_fox'),10:('br_infirmary_approach','br_bori_discover'),15:('br_urak_standoff','dawn1_1')}[level]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=exe, args=['--no-sandbox'])
    context = browser.new_context(viewport={'width':390,'height':844}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, service_workers='block')
    page = context.new_page()
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(base) else r.abort())
    errors = []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    page.clock.install()
    # Prime preceding wins with real A01 owners on a test-only blank page.
    # The tested sortie uses the normal game, its live IndexedDB, and touch UI.
    page.route(base+'dev/vn/test-prime', lambda r: r.fulfill(body='<html></html>',content_type='text/html'))
    page.goto(base+'dev/vn/test-prime')
    page.evaluate("""async (level) => {
      const {bootProductApp}=await import('/squad/assets/app/product.js');
      const {sceneNow}=await import('/squad/assets/app/commands.js');
      const {pendingAcquisitions}=await import('/squad/assets/br.js');
      const {campaignFacts,campaignCtx,battleActive}=await import('/squad/tests/ar-a01/fixtures.mjs');
      const app=await bootProductApp({locks:null,Channel:null});
      const ok=r=>{if(!r.ok)throw Error(JSON.stringify(r));};
      for(let L=1;L<level;L++){
        const runId='vn-l5-browser-prime-'+L;
        ok(await app.dispatch({type:'run.launch',runId,source:'campaign',mode:'campaign',
          active:battleActive(runId),day:{expectedDay:app.game().village.town.day}}));
        ok(await app.settle({runId,source:'campaign',payload:{type:'campaign',facts:campaignFacts(runId,{L}),ctx:campaignCtx}}));
      }
      ok(await app.dispatch({type:'scene.enqueue',where:{kind:'after'}}));
      for(let i=0;i<20;i++){
        const id=sceneNow(app.catalog,app.game()).nextId;
        if(!id)break;
        const sessionId='l5-prime-'+i;
        ok(await app.dispatch({type:'owner',owner:'N01',command:{type:'start-scene',id,sessionId}}));
        ok(await app.dispatch({type:'scene.finish',id,sessionId,read:false}));
      }
      const continuation=app.game().app.sceneRoute;
      if(continuation)ok(await app.dispatch({type:'scene.route.ack',id:continuation.id}));
      for(const {token} of pendingAcquisitions(app.view()))
        ok(await app.dispatch({type:'owner',owner:'N03',command:{type:'ack-acquisition',token,chooseLead:false}}));
      if (level===15) {
        // A deliberate, legal pre-sortie selection; acknowledgment never equips.
        ok(await app.dispatch({type:'owner',owner:'M02',command:{type:'set-lead',id:'mate:mungchi'}}));
        ok(await app.dispatch({type:'app.settings',key:'autoSkill',value:true}));
      }
    }""",level)
    page.goto(base,wait_until='domcontentloaded')
    def advance(ms=80):
        page.clock.run_for(ms)
    def read():
        return page.evaluate("window.__squad.app.game().app.sceneSession?.occurrenceId")
    def own():
        return level!=15 and page.evaluate("id=>!!window.__squad.data.mates[id]", "fox" if level==5 else "bori")
    def tap(selector):
        page.locator(selector).tap()
        advance()
    expect(page.locator('#btnPlay')).to_be_visible()
    assert page.evaluate("window.__squad.data.maxL") == level
    assert not page.evaluate('window.__squad.app.readOnly')
    tap('#btnPlay')
    expect(page.locator('#storyVN .vn-panel')).to_be_visible()
    page.wait_for_function('id=>window.__squad.app.game().app.sceneSession?.occurrenceId===id',arg=before,timeout=9000)
    assert not own()
    assert page.evaluate('window.__squad.app.active()') is None
    page.reload(wait_until='domcontentloaded')
    expect(page.locator('#storyVN .vn-panel')).to_be_visible()
    page.wait_for_function('id=>window.__squad.app.game().app.sceneSession?.occurrenceId===id',arg=before,timeout=9000)
    assert not own()
    tap('#storyVN [data-vn=skip]')
    for _ in range(15):
        if page.evaluate("window.__squad.mode") == 'play':
            break
        if page.locator('#cardGo:not(.off)').is_visible():
            tap('#cardGo:not(.off)')
            break
        advance(400)
    page.wait_for_function('window.__squad.mode === "play"')
    page.evaluate('window.__squad.auto = true')
    for _ in range(200):
        advance(1000)
        confirm = page.locator('#guideOk')
        if confirm.is_visible():
            confirm.tap()
        if page.evaluate('window.__squad.mode') == 'result':
            break
    assert page.evaluate("window.__squad.state.phase") == 'won', page.evaluate("({L:window.__squad.state.L,phase:window.__squad.state.phase,n:window.__squad.state.squad.n,boss:window.__squad.state.boss?.hp,mode:window.__squad.mode})")
    assert page.evaluate("window.__squad.data.maxL") == level+1 and own() == (level==5)
    coins = page.evaluate('window.__squad.data.coins')
    tap('#resMenu' if level==15 else '#resPrimary')
    expect(page.locator('#storyVN .vn-panel')).to_be_visible()
    page.wait_for_function('id=>window.__squad.app.game().app.sceneSession?.occurrenceId===id',arg=after,timeout=9000)
    if level==15:
        page.reload(wait_until='domcontentloaded')
        page.wait_for_function('id=>window.__squad?.app.game().app.sceneSession?.occurrenceId===id',arg=after)
        expect(page.locator('#storyVN .vn-panel')).to_be_visible()
        state=page.evaluate("({maxL:window.__squad.data.maxL,cycle:window.__squad.data.cycle,history:window.__squad.app.game().scene.history.dawn1_1??null,locked:document.querySelector('#scrTown').hasAttribute('data-presettle')})")
        assert state['locked'] and not (state['history'] or {}).get('read') and not (state['history'] or {}).get('skipped'),state
    tap('#storyVN [data-vn=skip]')
    page.wait_for_function('id=>window.__squad.app.game().app.sceneSession?.occurrenceId!==id',arg=after)
    if level==15:
        page.wait_for_function("window.__squad?.mode==='title' && !document.querySelector('#scrTown').hasAttribute('data-presettle')")
        page.reload(wait_until='domcontentloaded')
        page.wait_for_function("window.__squad?.mode==='title' && !document.querySelector('#scrTown').hasAttribute('data-presettle')")
        assert page.evaluate("window.__squad.data.maxL")==16

    assert own() == (level==5)
    assert page.evaluate('window.__squad.data.coins') == coins
    assert not errors, errors
    print(f'390x844 L{level}: seeded earlier wins; touch card, reload/skip before scene, win via battle driver, observe after scene and ownership, no duplicate coins.')
