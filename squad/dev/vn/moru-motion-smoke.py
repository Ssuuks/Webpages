"""Exercise the real L5 join occurrence from a legal synthetic A01 save."""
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
        expect(line).to_contain_text('좀비 하나가 달려든다')
        assert not requests
        player = page.locator('#storyVN')
        clip = player.locator('.vn-clip')
        backdrop = player.locator('.vn-clip-backdrop')
        expect(backdrop).to_have_count(0)
        player.locator('[data-vn=next]').tap()
        expect(line).to_contain_text('좀비가 나가떨어진다.')
        expect(player.locator('.vn-actor')).to_be_visible()
        assert not requests
        expect(backdrop).to_have_count(0)
        pattern = '**/'+clip_name
        page.route(pattern, lambda route: route.abort())
        with page.expect_event('requestfailed', predicate=lambda r: r.url.endswith('/'+clip_name)):
            page.emulate_media(reduced_motion='no-preference')
        expect(clip).to_have_count(0)
        expect(backdrop).to_have_count(0)
        expect(player.locator('.vn-actor')).to_be_visible()
        page.unroute(pattern)
        if width == 390:
            # A failed still must not stop v10 or leave the ordinary art obscured.
            backdrop_pattern = '**/'+backdrop_name
            page.route(backdrop_pattern, lambda route: route.abort())
            page.reload(wait_until='domcontentloaded')
            page.wait_for_function("window.__squad?.mode === 'landing'")
            if start.is_visible(): start.tap()
            expect(clip).to_be_visible()
            expect(backdrop).to_have_count(0)
            expect(player.locator('.vn-clip-framed')).to_have_count(0)
            page.unroute(backdrop_pattern)
        page.reload(wait_until='domcontentloaded')
        page.wait_for_function("window.__squad?.mode === 'landing'")
        if start.is_visible(): start.tap()
        expect(clip).to_be_visible()
        expect(backdrop).to_be_visible()
        assert backdrop.evaluate('img => img.naturalWidth') == 768
        assert clip.evaluate('el => el.getBoundingClientRect().width / el.parentElement.getBoundingClientRect().width') < 0.72
        # Bottom 120/640 band is cropped: the box shows the top 360x520 of the 360x640 source.
        size = clip.evaluate('box => {const img=box.querySelector("img"),r=box.getBoundingClientRect(),i=img.getBoundingClientRect();return [img.naturalWidth,img.naturalHeight,Math.round(1000*r.width/r.height),Math.round(1000*r.height/i.height),i.top===r.top]}')
        assert size[:2] == [360,640] and abs(size[2]-692) <= 3 and abs(size[3]-812) <= 3 and size[4], size
        if width==390:
            start = clip.screenshot(animations='allow')
            # The timing itself is the contract: native WebP plays once, then holds.
            page.wait_for_timeout(3300)
            final = clip.screenshot(animations='allow')
            page.wait_for_timeout(1050)
            assert final != start and clip.screenshot(animations='allow') == final
            if os.getenv('VN_MORU_SCREENSHOT'):
                page.screenshot(path=os.environ['VN_MORU_SCREENSHOT'])
        player.locator('[data-vn=next]').tap()
        expect(line).to_contain_text('주민을 부축한다')
        expect(clip).to_have_count(0)
        expect(backdrop).to_have_count(0)
        # Skip still exits the normal story. The optional overlay owns no state.
        player.locator('[data-vn=skip]').tap()
        page.wait_for_function("window.__squad?.app.game().app.sceneSession?.occurrenceId !== "+repr(outcome))
        assert page.evaluate('!!window.__squad.data.mates.fox')
        assert not errors, errors
        print(f'PASS {width}x{height}: L5 join via real saved occurrence, scene-start preload, bottom-cropped clip, reduced motion, failed-load fallback, reload, tap and skip.')
        page.close()
    browser.close()
