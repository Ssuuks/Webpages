"""Join motion controller: real product assets and an isolated 320×640 crop contract."""
import os
import re
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
base=os.getenv('VN_PRODUCT_URL','http://127.0.0.1:8098/squad/')
source=(Path(__file__).resolve().parents[2]/'index.html').read_text(encoding='utf-8')
styles=''.join(re.findall(r'<style[^>]*>[\s\S]*?</style>',source))
section=re.search(r'<section id="scrJoin"[\s\S]*?</section>',source).group(0)
fixture='<html><head><meta name="viewport" content="width=device-width, initial-scale=1">'+styles+'</head><body>'+section+'</body></html>'
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=['--no-sandbox'])
    for viewport in [{'width':390,'height':844},{'width':320,'height':568}]:
        p=b.new_page(viewport=viewport,device_scale_factor=3,is_mobile=True,has_touch=True)
        stub=base+'join-art-test'
        p.route(stub,lambda route:route.fulfill(body=fixture,content_type='text/html'))
        p.goto(stub)
        p.evaluate("""async () => {
          const {createJoinPresentation,presentJoinArt,joinCrop}=await import('./assets/join-art.js');
          const root=document.querySelector('#scrJoin');root.hidden=false;root.querySelector('#joinName').textContent='영차';
          presentJoinArt(root.querySelector('#joinFace'),'newt',()=>document.createElement('b'));
          window.testJoin=createJoinPresentation(root,{id:'newt'});
          root.querySelector('#joinSkip').onclick=()=>window.testJoin.skip();
          root.querySelector('#joinReplay').onclick=()=>window.testJoin.play();
          const crop=joinCrop(320,640);if(crop.width!==320||crop.height!==520||crop.bottom!==120)throw Error('crop');
          window.testJoin.start();
        }""")
        def expect_full_width():
            root=p.locator('#scrJoin').bounding_box()
            sheet=p.locator('.join-sheet').bounding_box()
            assert abs(root['width']-viewport['width'])<1 and abs(sheet['width']-root['width'])<1,(root,sheet)
            assert abs(root['x']-sheet['x'])<1 and abs(root['height']-sheet['height'])<1,(root,sheet)
        expect(p.locator('#joinMotion')).to_be_visible()
        expect_full_width()
        expect(p.locator('#joinName')).not_to_be_visible()
        p.wait_for_function("document.querySelector('#joinMotionFrame img')?.naturalWidth===360")
        dims=p.locator('#joinMotionFrame').bounding_box()
        assert dims['width']<=322 and dims['height']<=viewport['height']*.5+4
        expect(p.locator('#joinMotion')).to_be_hidden(timeout=6000)
        expect(p.locator('#joinName')).to_be_visible()
        expect_full_width()
        expect(p.locator('#joinReplay')).to_be_visible()
        p.locator('#joinReplay').tap()
        expect(p.locator('#joinMotion')).to_be_visible()
        p.locator('#joinSkip').tap()
        expect(p.locator('#joinMotion')).to_be_hidden()
        p.evaluate("window.testJoin.destroy()")
        p.close()
    b.close()
print('PASS: full game width across motion and still, crop, auto reveal, replay and skip')
