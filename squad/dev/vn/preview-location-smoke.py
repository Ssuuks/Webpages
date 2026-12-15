"""Check the committed preview entry on loopback and an intercepted release URL."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

local=os.environ.get('VN_PREVIEW_URL','http://127.0.0.1:8019/squad/dev/vn/')
remote='https://release.example.invalid/squad/dev/vn/'
html=Path(__file__).with_name('index.html').read_text()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),args=['--no-sandbox'])
    ctx=browser.new_context(ignore_https_errors=True,viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    page=ctx.new_page()
    reqs=[]
    def routes(route):
        reqs.append(route.request.url)
        if route.request.url==remote:
            route.fulfill(status=200,content_type='text/html',body=html)
        else:
            route.abort()
    page.route('https://release.example.invalid/**',routes)
    page.goto(remote)
    expect(page.get_by_text('개발용 미리보기는 로컬 실행에서만 열려요.')).to_be_visible()
    expect(page.locator('#menu')).to_be_hidden()
    expect(page.locator('#player')).to_be_hidden()
    assert not any(url.endswith(('/preview.js','/fixture.js','/portrait-gallery.js')) for url in reqs),reqs
    page.goto(local)
    expect(page.locator('#preview-unavailable')).to_be_hidden()
    page.get_by_role('button',name='대표 장면 시작').tap()
    expect(page.locator('.vn-panel')).to_be_visible()
    print('PASS: same HTML; remote origin has no operable menu or fixture imports; loopback opens the preview.')
