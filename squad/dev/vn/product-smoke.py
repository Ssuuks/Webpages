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
    panel = page.locator('#storyVN .vn-panel')
    text = page.locator('#storyVN .vn-text')
    expect(panel).to_be_visible()
    assert page.evaluate("window.__squad.app.game().app.sceneSession?.occurrenceId") == 'prologue'
    assert page.evaluate("window.__squad.app.active()") is None, 'no L1 before the opening ends'
    assert not page.get_by_role('button', name='나가기', exact=True).is_visible()
    first = text.text_content()
    page.locator('#storyVN .vn-stage').tap()
    assert text.text_content() == first
    panel.tap(position={'x':6,'y':12})
    assert text.text_content() != first
    page.reload(wait_until='domcontentloaded')
    expect(panel).to_be_visible()
    assert page.evaluate("window.__squad.app.game().app.sceneSession?.occurrenceId") == 'prologue'
    assert page.evaluate("window.__squad.app.active()") is None
    for _ in range(12):
        if not panel.is_visible():
            break
        panel.tap(position={'x':6,'y':12})
        page.clock.run_for(80)
    expect(panel).to_be_hidden()
    page.wait_for_function('() => window.__squad.mode === "play"')
    assert page.evaluate("window.__squad.data.town.day") == 1, 'exactly one first sortie'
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
    assert page.evaluate("!!window.__squad.data.mates.mungchi"), 'L1 grants combat ownership before the scene'
    coins = page.evaluate('window.__squad.data.coins')
    page.locator('#resMenu').tap()
    expect(panel).to_be_visible()
    assert page.evaluate('window.__squad.app.game().app.sceneSession.occurrenceId') == 'join_mungchi'
    lines = []
    for _ in range(12):
        if not panel.is_visible():
            break
        lines.append(text.text_content())
        panel.tap(position={'x':6,'y':12})
        page.clock.run_for(80)
    expect(panel).to_be_hidden()
    assert len(set(lines)) == 10
    assert any('아무도 빠뜨리지' in line for line in lines)
    page.wait_for_function('() => window.__squad.mode === "title" && !window.__squad.app.game().app.sceneSession')
    assert page.evaluate('window.__squad.data.coins') == coins, 'the scene did not pay or charge again'
    assert not errors, errors
    print('390x844: fresh prologue, reload, one L1, victory, Mungchi ownership, ten join lines; no duplicated payment.')
