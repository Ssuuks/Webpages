"""Browser smoke for the shipped entry point, played by the built-in test driver."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

BASE = os.getenv('VN_PRODUCT_URL', 'http://127.0.0.1:8024/squad/')
EXE = os.getenv('CHROMIUM_EXECUTABLE')

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=EXE, args=['--no-sandbox'])
    context = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, service_workers='block')
    page = context.new_page()
    page.route('**/*', lambda route: route.continue_() if route.request.url.startswith(BASE) else route.abort())
    errors = []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    page.clock.install()
    page.goto(BASE, wait_until='domcontentloaded')
    page.wait_for_function('() => window.__squad?.mode === "play"')
    page.evaluate('() => { window.__squad.auto = true; }')
    for _ in range(160):
        page.clock.run_for(1000)
        if page.get_by_role('button', name='확인 · 눌러서 계속').is_visible():
            page.get_by_role('button', name='확인 · 눌러서 계속').tap()
        if page.evaluate('window.__squad.mode') == 'result':
            break
    expect(page.locator('#resMenu')).to_be_visible(timeout=7000)
    assert page.evaluate('window.__squad.state.phase') == 'won'
    assert page.evaluate('window.__squad.data.maxL') == 2
    coins = page.evaluate('window.__squad.data.coins')
    page.locator('#resMenu').tap()
    expect(page.locator('#storyVN')).to_be_visible()
    assert page.evaluate('window.__squad.app.game().app.sceneSession.occurrenceId') == 'prologue'
    assert not page.get_by_role('button', name='나가기', exact=True).is_visible()
    panel = page.locator('#storyVN .vn-panel')
    expect(panel).to_be_visible()
    text = page.locator('#storyVN .vn-text')
    intro = text.text_content()
    page.locator('#storyVN .vn-stage').tap()
    assert text.text_content() == intro, 'outside the dialogue is not an advance tap'
    lines = []
    for _ in range(9):
        lines.append(text.text_content())
        if '오늘부터 지휘관' in lines[-1]:
            page.wait_for_function('document.querySelector("#storyVN .vn-actor")?.naturalWidth>0')
            assert page.locator('#storyVN .vn-bg').count() == 0, 'old illustration must not duplicate a speaking portrait'
            if os.getenv('VN_PRODUCT_SCREEN'):
                page.screenshot(path=os.environ['VN_PRODUCT_SCREEN'])
        if '첫 출격에서 돌아온' in lines[-1]:
            break
        panel.tap(position={'x': 6, 'y': 12})
    else:
        raise AssertionError('did not reach the end by tapping the dialogue text')
    assert len(set(lines)) == 9
    assert any('숫자부대, 돌격' in x for x in lines)
    panel.tap(position={'x': 6, 'y': 12})
    expect(page.locator('#storyVN')).to_be_hidden()
    page.wait_for_function('() => window.__squad.mode === "title" && !window.__squad.app.game().app.sceneSession')
    assert page.evaluate('window.__squad.data.coins') == coins, 'scene did not pay or charge again'
    assert not errors, errors
    print('390x844: live product L1 victory → nine VN lines by panel taps → town; scene closed, coins unchanged.')
