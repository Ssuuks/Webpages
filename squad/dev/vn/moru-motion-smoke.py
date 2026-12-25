"""Exercise the static L5 rescue beat through the real product join occurrence."""
import os
from playwright.sync_api import expect, sync_playwright

base = os.getenv('VN_PRODUCT_URL', 'http://127.0.0.1:8098/squad/')
clip_name = 'story-moru-first-meeting-v10.webp'
backdrop_name = 'p01-rescue-cg-v01.webp'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'), args=['--no-sandbox'])
    for width, height in [(390, 844), (320, 568)]:
        page = browser.new_page(viewport={'width': width, 'height': height},
                                device_scale_factor=2, is_mobile=True, has_touch=True,
                                service_workers='block', reduced_motion='reduce')
        page.set_default_timeout(15000)
        requests, errors = [], []
        page.on('request', lambda req: requests.append(req.url) if req.url.endswith('/'+clip_name) else None)
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.route('**/*', lambda route: route.continue_() if route.request.url.startswith(base) else route.abort())
        prime = base+'dev/vn/moru-test-prime'
        page.route(prime, lambda route: route.fulfill(body='<html></html>', content_type='text/html'))
        page.goto(prime)
        outcome = page.evaluate("""async () => {
          const {bootProductApp}=await import('/squad/assets/app/product.js');
          const {sceneNow}=await import('/squad/assets/app/commands.js');
          const {campaignFacts,campaignCtx,battleActive}=await import('/squad/tests/ar-a01/fixtures.mjs');
          const app=await bootProductApp({locks:null,Channel:null});
          const ok=r=>{if(!r.ok)throw Error(JSON.stringify(r));};
          for(let L=1;L<=5;L++){
            const runId='moru-test-'+L;
            ok(await app.dispatch({type:'run.launch',runId,source:'campaign',mode:'campaign',
              active:battleActive(runId),day:{expectedDay:app.game().village.town.day}}));
            ok(await app.settle({runId,source:'campaign',payload:{type:'campaign',facts:campaignFacts(runId,{L}),ctx:campaignCtx}}));
          }
          if(!app.view().mates.fox) throw Error('Moru was not granted by settlement');
          ok(await app.dispatch({type:'scene.enqueue',where:{kind:'event',event:'join:fox'}}));
          for(let i=0;i<24;i++){
            const id=sceneNow(app.catalog,app.game()).nextId;
            if(!id) break;
            const sessionId='moru-test-'+i;
            ok(await app.dispatch({type:'owner',owner:'N01',command:{type:'start-scene',id,sessionId}}));
            if((id==='join_fox'||id==='narrative-scene:join_fox')) return id;
            ok(await app.dispatch({type:'scene.finish',id,sessionId,read:false}));
          }
          throw Error('join_fox was not queued');
        }""")
        assert outcome.endswith('join_fox')
        page.goto(base, wait_until='domcontentloaded')
        start = page.get_by_role('button', name='게임 시작', exact=True)
        page.wait_for_function("window.__squad?.mode === 'landing'")
        if start.is_visible(): start.tap()
        line = page.locator('#storyVN .vn-text')
        expect(line).to_contain_text('좀비가 밖으로 나온 사람에게 달려들었다')
        assert not requests
        player = page.locator('#storyVN')
        still = player.locator('.vn-cg')
        clip = player.locator('.vn-clip')
        expect(still).to_have_count(0)
        expect(player.locator('.vn-actor')).to_be_visible()
        player.locator('[data-vn=next]').tap()
        expect(line).to_contain_text('좀비가 나가떨어졌다.')
        expect(still).to_be_visible()
        expect(still).to_have_js_property('naturalWidth', 768)
        assert (still.get_attribute('src') or '').endswith('/'+backdrop_name)
        expect(clip).to_have_count(0)
        expect(player.locator('.vn-bg')).to_be_visible()
        assert not requests
        page.emulate_media(reduced_motion='no-preference')
        expect(still).to_be_visible()
        expect(clip).to_have_count(0)
        assert not requests
        if width==390 and os.getenv('VN_MORU_SCREENSHOT'):
            page.screenshot(path=os.environ['VN_MORU_SCREENSHOT'])
        # Reload keeps the canonical occurrence at its saved impact beat.
        page.reload(wait_until='domcontentloaded')
        page.wait_for_function("window.__squad?.mode === 'landing'")
        if start.is_visible(): start.tap()
        expect(line).to_contain_text('좀비가 나가떨어졌다.')
        expect(still).to_be_visible()
        expect(clip).to_have_count(0)
        player.locator('[data-vn=next]').tap()
        expect(line).to_contain_text('다친 주민을 받쳤다')
        expect(still).to_have_count(0)
        expect(player.locator('.vn-actor')).to_be_visible()
        player.locator('[data-vn=skip]').tap()
        page.wait_for_function("window.__squad?.app.game().app.sceneSession?.occurrenceId !== "+repr(outcome))
        assert page.evaluate('!!window.__squad.data.mates.fox')
        assert not requests and not errors, (requests, errors)
        print(f'PASS {width}x{height}: L5 saved occurrence, static impact, motion setting, reload, tap and skip.')
        page.close()
    browser.close()
