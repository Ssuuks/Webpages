"""Full-screen dialogue input through the shipped game and the choice fixture."""
import os
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

BASE = os.getenv('VN_PRODUCT_URL', 'http://127.0.0.1:8024/squad/')
ORIGIN = urlsplit(BASE).netloc
EXE = os.getenv('CHROMIUM_EXECUTABLE')
CURSOR = 'window.__squad?.app.game().app.sceneSession?.cursor'

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=EXE, args=['--no-sandbox'])
    for w, h, mobile in [(320, 568, True), (360, 640, True), (390, 844, True), (960, 780, False)]:
        context = browser.new_context(viewport={'width': w, 'height': h}, is_mobile=mobile,
                                      has_touch=mobile, service_workers='block')
        page = context.new_page()
        page.route('**/*', lambda r: r.continue_() if urlsplit(r.request.url).netloc == ORIGIN else r.abort())
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))

        def activate(locator):
            (locator.tap if mobile else locator.click)()

        def point(x, y):
            (page.touchscreen.tap if mobile else page.mouse.click)(x, y)

        def cursor(index):
            page.wait_for_function(f'{CURSOR} === {index}')
            expect(page.locator('#storyVN [data-vn=next]')).to_be_enabled()
            assert page.evaluate(CURSOR) == index

        page.goto(BASE, wait_until='domcontentloaded')
        activate(page.locator('#landingPlay'))
        cursor(0)
        assert page.evaluate('window.__squad.app.active()') is None
        point(24, h // 4)  # portrait: artwork; desktop: area outside the art pane
        cursor(1)
        point(w // 2, h // 2)  # centered caption
        cursor(2)
        assert page.evaluate("getComputedStyle(document.querySelector('#storyVN [data-vn=next]')).outlineStyle") == 'none'
        point(w - 24, h // 3)  # normal dialogue stage (portrait) or right surround (desktop)
        cursor(3)
        activate(page.locator('#storyVN [data-vn=log]'))
        log = page.locator('#storyVN .vn-log')
        expect(log).to_be_visible()
        point(w // 2, h // 2)
        assert page.evaluate(CURSOR) == 3, 'log taps must not advance or close'
        expect(log).to_be_visible()
        activate(page.locator('#storyVN [data-vn=log-close]'))
        expect(log).to_be_hidden()
        cursor(3)
        activate(page.locator('#storyVN [data-vn=next]'))
        cursor(4)  # one click on Next must not also fire the surrounding handler
        activate(page.locator('#storyVN [data-vn=auto]'))
        expect(page.locator('#storyVN [data-vn=auto]')).to_have_attribute('aria-pressed', 'true')
        activate(page.locator('#storyVN [data-vn=auto]'))
        cursor(4)
        activate(page.locator('#storyVN [data-vn=skip]'))
        page.wait_for_function("window.__squad?.mode === 'play'")
        assert page.evaluate('window.__squad.app.game().scene.history.prologue?.skipped')
        assert page.evaluate('window.__squad.data.town.day') == 1
        assert not errors, errors
        print(f'{w}×{h}: stage/caption, control isolation, one beat per input, no keyboard outline, and L1', flush=True)
        context.close()

    context = browser.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    page = context.new_page()
    page.goto(BASE + 'dev/vn/', wait_until='domcontentloaded')
    page.locator('#start').tap()
    page.locator('[data-vn=skip]').tap()
    choice = page.get_by_role('button', name='불빛 쪽으로 가 보자.')
    expect(choice).to_be_visible()
    page.touchscreen.tap(180, 130)
    expect(choice).to_be_visible()
    expect(page.locator('[data-vn=next]')).to_be_hidden()
    choice.tap()
    expect(choice).to_be_hidden()
    expect(page.locator('.vn-cg')).to_be_visible()
    print('390×844 choice: background tap cannot bypass; explicit option advances once', flush=True)
