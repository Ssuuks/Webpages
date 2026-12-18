"""Chromium touch smoke for P01 L5, L10 or L15 (VN_SMOKE_LEVEL)."""
import os
from playwright.sync_api import expect, sync_playwright

base = os.getenv('VN_PRODUCT_URL', 'http://127.0.0.1:8024/squad/')
exe = os.getenv('CHROMIUM_EXECUTABLE')
level = int(os.getenv('VN_SMOKE_LEVEL', '5'))
assert level in (5,10,15)
before = {5:('p01_ep2','br_fox_discover'),10:('p01_ep3',),15:('p01_boss',)}[level]
after = {5:('boss_p01_l05',),10:('boss_p01_l10','br_bori_discover'),15:('dawn1_1','p01_settlement')}[level]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=exe, args=['--no-sandbox'])
    context = browser.new_context(viewport={'width':390,'height':844}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, service_workers='block')
    page = context.new_page()
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(base) else r.abort())
    errors = []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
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
        page.wait_for_timeout(ms)
    def read():
        return page.evaluate("window.__squad.app.game().app.sceneSession?.occurrenceId")
    def occurrence(scene_id):
        legacy = {'br_fox_discover', 'join_fox', 'br_bori_discover', 'dawn1_1'}
        return scene_id if scene_id in legacy else f'narrative-scene:{scene_id}'
    def own():
        return level!=15 and page.evaluate("id=>!!window.__squad.data.mates[id]", "fox" if level==5 else "bori")
    def tap(selector):
        page.locator(selector).click()
        advance()
    expect(page.locator('#btnPlay')).to_be_visible()
    assert page.evaluate("window.__squad.data.maxL") == level
    assert not page.evaluate('window.__squad.app.readOnly')
    tap('#btnPlay')
    expect(page.locator('#storyVN .vn-panel')).to_be_visible()
    try:
        page.wait_for_function('id=>window.__squad.app.game().app.sceneSession?.occurrenceId===id',arg=occurrence(before[0]),timeout=9000)
    except Exception:
        print('P01 state at expected card:', page.evaluate("() => ({mode:window.__squad.mode,active:window.__squad.app.game().app.sceneSession?.occurrenceId,cursor:window.__squad.app.game().app.sceneSession?.cursor,route:window.__squad.app.game().app.sceneRoute,maxL:window.__squad.data.maxL,readOnly:window.__squad.app.readOnly,level:window.__squad.state.L})"))
        raise
    assert not own()
    assert page.evaluate('window.__squad.app.active()') is None
    page.reload(wait_until='domcontentloaded')
    expect(page.locator('#storyVN .vn-panel')).to_be_visible()
    page.wait_for_function('id=>window.__squad.app.game().app.sceneSession?.occurrenceId===id',arg=occurrence(before[0]),timeout=9000)
    for i,expected in enumerate(before):
        page.wait_for_function('id=>window.__squad.app.game().app.sceneSession?.occurrenceId===id',arg=occurrence(expected),timeout=9000)
        assert not own()
        tap('#storyVN [data-vn=skip]')
        if i+1 < len(before):
            page.wait_for_function('id=>window.__squad.app.game().app.sceneSession?.occurrenceId===id',arg=occurrence(before[i+1]),timeout=9000)
    for _ in range(20):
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
            confirm.click()
        if page.evaluate('window.__squad.mode') == 'result':
            break
    assert page.evaluate("window.__squad.state.phase") == 'won', page.evaluate("({L:window.__squad.state.L,phase:window.__squad.state.phase,n:window.__squad.state.squad.n,boss:window.__squad.state.boss?.hp,mode:window.__squad.mode})")
    assert page.evaluate("window.__squad.data.maxL") == level+1 and own() == (level==5)
    coins = page.evaluate('window.__squad.data.coins')
    tap('#resPrimary')
    for expected in after:
        expect(page.locator('#storyVN .vn-panel')).to_be_visible()
        page.wait_for_function('id=>window.__squad.app.game().app.sceneSession?.occurrenceId===id',arg=occurrence(expected),timeout=9000)
        frames=page.evaluate('window.__squad.app.game().app.sceneSession.frames')
        if expected.startswith('boss_p01'):
            assert any(a.get('art')=='fullbody.urak.vn.general' for f in frames for a in f.get('visual',{}).get('actors',[])), expected
        if expected=='dawn1_1':
            assert any(a.get('art')=='fullbody.urak.vn.king' for f in frames for a in f.get('visual',{}).get('actors',[])), expected
        tap('#storyVN [data-vn=skip]')
    if level==5:
        expect(page.locator('#scrJoin')).to_be_visible(timeout=9000)
        tap('#joinConfirm')
        page.wait_for_function("window.__squad.app.game().app.sceneSession?.occurrenceId==='join_fox'",timeout=9000)
        assert own()
        tap('#storyVN [data-vn=skip]')
    if level==15:
        page.wait_for_function("window.__squad?.mode==='title' && !document.querySelector('#scrTown').hasAttribute('data-presettle')")
        expect(page.locator('#btnPlay')).to_be_visible()
        assert page.evaluate('window.__squad.app.game().app.sceneSession') is None
        tap('#btnPlay')
        for _ in range(3):
            expect(page.locator('#storyVN .vn-panel')).to_be_visible(timeout=9000)
            current=read()
            if current=='narrative-scene:br_p02_roof':
                tap('#storyVN [data-vn=skip]')
                continue
            assert current=='narrative-scene:c1p02_ep0', current
            break
        else:
            raise AssertionError(f'P02 first-sortie story was not reached: {read()}')
        assert page.evaluate('window.__squad.app.active()') is None
        tap('#storyVN [data-vn=skip]')
        for _ in range(20):
            if page.evaluate("window.__squad.mode==='play'"):
                break
            if page.locator('#cardGo:not(.off)').is_visible():
                tap('#cardGo:not(.off)')
                break
            advance(400)
        page.wait_for_function("window.__squad.mode==='play'")
        assert page.evaluate('window.__squad.state.L')==16

    assert own() == (level==5)
    assert page.evaluate('window.__squad.data.coins') == coins
    assert not errors, errors
    print(f'390x844 L{level}: touch story, reload/skip, real battle, after-story order and boss form, ownership/settlement, no duplicate payment.')
