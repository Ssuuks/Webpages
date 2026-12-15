"""Actual self-contained review, product renderer and UI assets. No saves or network."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
url=Path(os.environ['VN_REVIEW_HTML']).resolve().as_uri()
out=Path(os.environ.get('VN_ARTIFACT_DIR','.'));out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--no-sandbox'])
    for w,h in [(390,844),(320,568),(360,640)]:
        ctx=b.new_context(viewport={'width':w,'height':h},is_mobile=True,has_touch=True,device_scale_factor=2)
        errors=[];remote=[]
        ctx.add_init_script("""for(const k of ['localStorage','sessionStorage','indexedDB','caches'])Object.defineProperty(window,k,{get(){throw Error('forbidden '+k);}});""")
        p=ctx.new_page();p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:remote.append(r.url) if r.url.startswith(('http:','https:')) else None)
        p.clock.install()
        p.goto(url)
        expect(p.locator('#storyVN[data-cast="2"]')).to_be_visible()
        p.wait_for_function("Array.from(document.querySelectorAll('.vn-stage img')).every(im=>im.complete&&im.naturalWidth>0)&&document.querySelectorAll('.vn-stage img').length===3")
        box=p.locator('.vn-panel').bounding_box();assert box['y']>=0 and box['y']+box['height']<=h
        assert p.evaluate("document.documentElement.scrollWidth")<=w
        def actor_slots():
            boxes=[actor.bounding_box() for actor in p.locator('.vn-stage .vn-actor').all()]
            assert all(b['x']>=0 and b['x']+b['width']<=w+.5 and b['y']+b['height']<box['y'] for b in boxes),boxes
            assert p.locator('.vn-stage .vn-actor').evaluate_all("nodes=>nodes.every(n=>getComputedStyle(n).objectFit==='contain')")
            return [(b['width'],b['height']) for b in boxes]
        duo=actor_slots()
        assert len(duo)==2 and duo[0]==duo[1],duo
        p.screenshot(path=str(out/f'vn-duo-{w}x{h}.png'))
        p.locator('[data-vn=auto]').tap()
        expect(p.locator('[data-vn=auto]')).to_have_attribute('aria-pressed','true')
        delay=p.locator('.vn-text').evaluate("e=>Math.max(1800,Math.min(5500,800+e.textContent.length*65))")
        p.clock.run_for(delay+30)
        expect(p.locator('.vn-speaking')).to_have_attribute('data-actor','fox')
        p.locator('[data-vn=auto]').tap()
        expect(p.locator('[data-vn=auto]')).to_have_attribute('aria-pressed','false')
        p.locator('[data-vn=log]').tap()
        expect(p.locator('.vn-log-list p')).to_have_count(2)
        p.locator('[data-vn=log-close]').tap()
        expect(p.locator('.vn-log')).to_be_hidden()
        p.locator('[data-vn=next]').tap()
        p.locator('[data-vn=next]').tap()
        expect(p.locator('.vn-text')).to_contain_text('내일은 어떤 일을')
        long=p.locator('.vn-text')
        assert long.evaluate('e=>e.scrollHeight>e.clientHeight')
        p.locator('[data-vn=next]').tap()
        expect(long).to_contain_text('내일은 어떤 일을')
        assert long.evaluate('e=>e.scrollTop>0')
        p.locator('[data-vn=skip]').tap()
        expect(p.locator('.vn-options button')).to_have_count(2)
        expect(p.locator('[data-vn=next]')).to_be_hidden()
        p.locator('.vn-options button').first.tap()
        expect(p.locator('.vn-text')).to_have_text('좋아요. 그럼 그렇게 할게요.')
        p.locator('[data-vn=exit]').tap()
        p.locator('#reviewMode').select_option('solo')
        p.locator('#reviewStart').tap()
        expect(p.locator('#storyVN[data-cast="1"]')).to_be_visible()
        p.wait_for_function("document.querySelector('.vn-center')?.naturalWidth>0")
        assert actor_slots()==[duo[0]],(actor_slots(),duo)
        p.screenshot(path=str(out/f'vn-solo-{w}x{h}.png'))
        p.locator('[data-vn=exit]').tap()
        for surface,selector in [('camp','#storyVN'),('bond','#storyVN'),('past','#scrPast'),('roll','#scrRoll'),('band','#scrStory'),('ending','#scrEnding'),('retry','#scrStory')]:
            p.locator('#reviewSurface').select_option(surface)
            p.locator('#reviewStart').tap()
            expect(p.locator(selector)).to_be_visible()
            p.screenshot(path=str(out/f'vn-{surface}-{w}x{h}.png'))
            if surface in ('camp','bond'):p.locator('[data-vn=exit]').tap()
            elif surface in ('past','roll'):p.locator(selector+' .back').tap()
            elif surface=='ending':p.locator('#endMenu').tap()
            else:p.locator('#storyNext').tap()
            expect(p.locator('#reviewTools')).to_be_visible()
        assert not errors,errors
        assert not remote,remote
        ctx.close()
    b.close()
print('PASS: 3 mobile sizes; actual assets, cast, log, skip choice, solo, no persistent store/network')
