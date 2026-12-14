"""Actual join picture adapter with native motion; no development save."""
import os
from playwright.sync_api import sync_playwright, expect
base=os.getenv('VN_PRODUCT_URL','http://127.0.0.1:8098/squad/')
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=['--no-sandbox'])
    for still, reject_motion, reject_still, width in [(False,False,False,360),(True,False,False,1024),(False,True,False,1024),(False,True,True,0)]:
        ctx=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
        p=ctx.new_page()
        stub=base+'join-art-test'
        p.route(stub,lambda r:r.fulfill(body='<html><main></main></html>',content_type='text/html'))
        if reject_motion:p.route('**/newt-idle-v01.webp',lambda r:r.abort())
        if reject_still:p.route('**/newt-fullbody-v08-transparent.png',lambda r:r.abort())
        p.goto(stub)
        p.evaluate("""async still=>{const {presentJoinArt}=await import('./assets/join-art.js');
          presentJoinArt(document.querySelector('main'),'newt',
            ()=>Object.assign(document.createElement('b'),{textContent:'기존 초상'}),still);}""",still)
        if width:
            p.wait_for_function("w=>document.querySelector('img')?.naturalWidth===w",arg=width,timeout=9000)
            assert p.locator('img').get_attribute('src').endswith('newt-idle-v01.webp' if width==360 else 'newt-fullbody-v08-transparent.png')
        else:
            expect(p.locator('main')).to_have_text('기존 초상')
        ctx.close()
    print('PASS: native motion, reduced-motion still, motion network failure to still, both missing to product fallback.')
