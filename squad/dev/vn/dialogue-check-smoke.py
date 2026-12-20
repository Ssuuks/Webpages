"""Actual self-contained review, product renderer and UI assets. No saves or network."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
url=Path(os.environ['VN_REVIEW_HTML']).resolve().as_uri()
out=Path(os.environ.get('VN_ARTIFACT_DIR','.'));out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=['--no-sandbox'])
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
        assert p.locator('.vn-who').evaluate("e=>{const s=getComputedStyle(e,'::before'),w=e.getBoundingClientRect(),panel=e.closest('.vn-panel').getBoundingClientRect();return s.content==='\"\"'&&s.width==='3px'&&w.left-panel.left<24&&w.width>9;}")
        def actor_slots():
            panel=p.locator('.vn-panel').bounding_box()
            boxes=[actor.bounding_box() for actor in p.locator('.vn-stage .vn-actor').all()]
            stage=p.locator('.vn-stage').bounding_box()
            # The full canvas may extend past the sides. Keep fixed slots with the panel over the lower body.
            # The intentional Mungchi duo adjustment is checked below.
            assert all(b['y']>=-1 and b['height']>0 and b['x']<w and b['x']+b['width']>0
                       and abs(b['y']+b['height']-stage['y']-stage['height'])<=3
                       and b['y']<panel['y']<b['y']+b['height'] for b in boxes),boxes
            assert p.locator('.vn-stage .vn-actor').evaluate_all("nodes=>nodes.every(n=>getComputedStyle(n).objectFit==='contain'&&getComputedStyle(n).clipPath==='none')")
            if len(boxes)==2:
                assert all(abs(b['x']+b['width']/2-w*f)<=3 for b,f in zip(boxes,(.2,.8))),boxes
            return [(b['width'],b['height']) for b in boxes]
        duo=actor_slots()
        assert len(duo)==2,duo
        def check_speaker(who):
            speaking=p.locator('.vn-speaking')
            listening=p.locator('.vn-listening')
            expect(speaking).to_have_attribute('data-actor',who)
            expect(listening).to_have_count(1)
            p.clock.run_for(200)
            assert speaking.evaluate("e=>getComputedStyle(e).zIndex")=='1'
            assert listening.evaluate("e=>getComputedStyle(e).zIndex")=='0'
            assert 'brightness(0.54)' in listening.evaluate("e=>getComputedStyle(e).filter")
            assert 'brightness(1.05)' in speaking.evaluate("e=>getComputedStyle(e).filter")
            assert actor_slots()==duo
        check_speaker('mungchi')
        assert p.locator('.vn-panel footer').evaluate("e=>getComputedStyle(e,'::before').content==='none'")
        next_button=p.locator('[data-vn=next]')
        next_button.focus()
        # Force keyboard modality before testing focus-visible on touch contexts.
        p.keyboard.press('Tab')
        next_button.focus()
        assert next_button.evaluate("e=>e===document.activeElement&&e.matches(':focus-visible')&&getComputedStyle(e).outlineStyle==='solid'&&getComputedStyle(e).outlineWidth==='2px'")
        next_button.blur()
        p.screenshot(path=str(out/f'vn-duo-{w}x{h}.png'))
        p.locator('[data-vn=auto]').tap()
        expect(p.locator('[data-vn=auto]')).to_have_attribute('aria-pressed','true')
        delay=p.locator('.vn-text').evaluate("e=>Math.max(1800,Math.min(5500,800+e.textContent.length*65))")
        p.clock.run_for(delay+30)
        check_speaker('fox')
        p.locator('[data-vn=auto]').tap()
        expect(p.locator('[data-vn=auto]')).to_have_attribute('aria-pressed','false')
        p.locator('[data-vn=log]').tap()
        expect(p.locator('.vn-log-list p')).to_have_count(2)
        p.locator('[data-vn=log-close]').tap()
        expect(p.locator('.vn-log')).to_be_hidden()
        p.locator('[data-vn=next]').tap()
        expect(p.locator('.vn-speaking')).to_have_count(0)
        expect(p.locator('.vn-listening')).to_have_count(0)
        assert actor_slots()==duo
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
        solo=actor_slots()
        assert len(solo)==1 and len(duo)==2 and .84<=duo[0][0]/(1.09*solo[0][0])<=1.01 and .84<=duo[0][1]/(1.09*solo[0][1])<=1.01,(solo,duo)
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
