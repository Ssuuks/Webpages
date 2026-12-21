"""Browser smoke for the shipped entry point, played by the built-in test driver."""
import os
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
    page.goto(BASE, wait_until='domcontentloaded')
    panel = page.locator('#storyVN .vn-panel')
    page.locator('#landingPlay').tap()
    expect(panel).to_be_visible()
    assert page.evaluate("window.__squad.app.game().app.sceneSession?.occurrenceId") == 'prologue'
    assert page.evaluate("window.__squad.app.active()") is None, 'no L1 before the opening ends'
    assert not page.get_by_role('button', name='나가기', exact=True).is_visible()
    page.touchscreen.tap(24, 150)
    page.wait_for_function("window.__squad.app.game().app.sceneSession?.cursor === 1")
    page.reload(wait_until='domcontentloaded')
    page.locator('#landingPlay').tap()
    expect(panel).to_be_visible()
    assert page.evaluate("window.__squad.app.game().app.sceneSession?.occurrenceId") == 'prologue'
    assert page.evaluate("window.__squad.app.active()") is None
    for _ in range(12):
        if not panel.is_visible():
            break
        page.locator('#storyVN [data-vn=next]').click()
        page.wait_for_timeout(80)
    expect(panel).to_be_hidden()
    page.wait_for_function('() => window.__squad.mode === "play"')
    assert page.evaluate("window.__squad.data.town.day") == 1, 'exactly one first sortie'
    page.evaluate('() => { window.__squad.auto = true; }')
    for tick in range(160):
        page.wait_for_timeout(1000)
        if tick % 10 == 0:
            print('L1 bot', tick, page.evaluate("""() => ({mode:window.__squad.mode,phase:window.__squad.state?.phase,
                level:window.__squad.state?.L,t:window.__squad.state?.t,endT:window.__squad.state?.endT,
                soldiers:window.__squad.state?.squad?.n,alive:window.__squad.state?.foes?.filter(x=>x.alive).length,
                boss:window.__squad.state?.boss?.hp,guide:!document.querySelector('#guide').hidden,
                tutorial:!document.querySelector('#tut').hidden})"""), flush=True)
        if page.locator('#guideOk').is_visible():
            page.locator('#guideOk').click()
        if page.evaluate('window.__squad.mode') == 'result':
            break
    primary = page.locator('#resPrimary')
    expect(primary).to_be_visible(timeout=7000)
    expect(primary).to_have_text('다음 레벨')
    assert page.evaluate('window.__squad.state.phase') == 'won'
    assert page.evaluate('window.__squad.data.maxL') == 2
    assert page.evaluate("!!window.__squad.data.mates.mungchi"), 'L1 grants combat ownership before the scene'
    primary.tap()
    for _ in range(20):
        if page.evaluate("window.__squad.state?.L === 2"):
            break
        skip = page.locator('#storyVN [data-vn=skip]')
        confirm = page.locator('#joinConfirm')
        if skip.is_visible():
            skip.tap()
        elif confirm.is_visible():
            confirm.tap()
        else:
            page.wait_for_timeout(150)
    page.wait_for_function('window.__squad.state?.L === 2')
    assert not errors, errors
    print('390x844: fresh prologue, reload, one L1, victory, Mungchi ownership, result-to-next-level continuation.')
