"""Actual join picture adapter; sample motion injected only into Chromium."""
import io
import os
from PIL import Image
from playwright.sync_api import sync_playwright, expect

base=os.getenv('VN_PRODUCT_URL','http://127.0.0.1:8098/squad/')
buffer=io.BytesIO()
red,blue=(Image.new('RGB',(360,640),color) for color in ['red','blue'])
red.save(buffer,format='WEBP',save_all=True,append_images=[blue],duration=100,loop=0)
sample=buffer.getvalue()
assert b'ANIM' in sample
cases=[
    ('newt',False,False,False,False,1024),
    ('sprite',False,False,False,False,1024),
    ('newt',True,False,False,False,360),
    ('newt',True,True,False,False,1024),
    ('newt',True,False,True,False,1024),
    ('newt',True,False,True,True,0),
]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=['--no-sandbox'])
    for id,inject,still,reject_motion,reject_still,width in cases:
        ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=3,is_mobile=True,has_touch=True)
        p=ctx.new_page()
        stub=base+'join-art-test'
        actual=[]
        p.on('request',lambda req:actual.append(req.url))
        p.route(stub,lambda r:r.fulfill(body='<html><main></main></html>',content_type='text/html'))
        if inject:
            def setup_sample(r):
                original=r.fetch()
                source=original.text()
                old="newt: { still: dir+'newt/newt-fullbody-v08-transparent.png' }"
                assert old in source
                return r.fulfill(response=original,body=source.replace(old,old[:-2]+", motion:'./motion-sample.webp' }"))
            p.route('**/assets/join-art.js',setup_sample)
            p.route(base+'motion-sample.webp',lambda r:r.abort() if reject_motion else r.fulfill(body=sample,content_type='image/webp'))
        if reject_still:p.route('**/newt-fullbody-v08-transparent.png',lambda r:r.abort())
        p.goto(stub)
        p.evaluate("""async ([id,still])=>{const {presentJoinArt}=await import('./assets/join-art.js');
          presentJoinArt(document.querySelector('main'),id,
            ()=>Object.assign(document.createElement('b'),{textContent:'기존 초상'}),still);}""",[id,still])
        if width:
            p.wait_for_function("w=>document.querySelector('img')?.naturalWidth===w",arg=width,timeout=9000)
            assert p.locator('img').get_attribute('src').endswith('motion-sample.webp' if width==360 else f'{id}-fullbody-v08-transparent.png')
            assert p.locator('img').evaluate('im=>im.naturalHeight')==(640 if width==360 else 1536)
        else:
            expect(p.locator('main')).to_have_text('기존 초상')
        assert not any('idle-v01.webp' in url for url in actual),actual
        ctx.close()
    print('PASS: adopted sprite/newt full-body exact pixels, no reference motion request; test-only native motion, low-motion still, failed motion to still, both missing to fallback.')
