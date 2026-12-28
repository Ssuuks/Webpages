"""Exercise the chapter shortcuts and resource hint without changing progress."""
from pathlib import Path
from runpy import run_path
import os
from playwright.sync_api import expect

helpers=run_path(str(Path(__file__).with_name('training-detail-smoke.py')))

def check(page):
    loc=page.locator
    def tap(sel):
        loc(sel).tap(timeout=4000)
    def shot(name):
        page.wait_for_timeout(230)
        if os.getenv('RESULT_SHOTS'):
            page.screenshot(path=f"{os.environ['RESULT_SHOTS']}/{name}-{page.viewport_size['width']}.png")
    page.evaluate(helpers['prime'],15)
    helpers['home'](page)
    state='JSON.stringify([__squad.data.cur,__squad.data.stars,__squad.data.coins])'
    before=page.evaluate(state)
    tap('[data-group="operations"]')
    expect(loc('#levelGrid .cur')).to_be_in_viewport(ratio=1)
    assert loc('#mapScroll').evaluate('el=>el.scrollWidth<=el.clientWidth+1')
    expect(loc('#scrLevels .village-home')).to_be_hidden()
    shot('map')
    tap('#scrLevels [data-resource="stars"]')
    expect(loc('#resourceHint')).to_be_in_viewport(ratio=1)
    shot('map-stars')
    tap('#scrLevels [data-resource="stars"]')
    loc('#mapChapter').select_option(index=1,timeout=3000)
    shot('map-first')
    tap('#mapHelp')
    expect(loc('#resourceHint')).to_be_in_viewport(ratio=1)
    shot('map-help')
    tap('#mapHelp')
    tap('#mapCurrent')
    expect(loc('#levelGrid .cur')).to_be_in_viewport(ratio=1)
    loc('#mapChapter').select_option(index=1)
    assert page.evaluate(state)==before
    loc('#levelGrid .lv').nth(14).tap()
    for _ in range(70):
        if loc('#cardHero').is_visible():break
        nxt=loc('#storyVN [data-vn="next"]').first
        if nxt.is_visible():nxt.tap()
        else:page.wait_for_timeout(100)
    expect(loc('#cardHero')).to_be_visible(timeout=2000)
    tap('#cardHero')
    shot('map-load')
    tap('#ldOk')
    shot('map-card')
    assert loc('#cardUpg').evaluate("""button=>{
      const text = new Range();
      text.selectNodeContents(button.firstChild);
      const arrow = button.querySelector('.alert-mark').getBoundingClientRect();
      return arrow.height > 0 && arrow.bottom <= text.getBoundingClientRect().top;
    }"""), '강화 글자와 화살표 간격'
    expect(loc('#cardGo')).to_be_in_viewport(ratio=1)
    expect(loc('#cardL')).to_have_text('15')
    assert page.evaluate(state)==before
    # Stress the detail area without changing the battle or save.
    loc('#cardStory').evaluate('el=>{el.hidden=false;el.textContent="테스트 ".repeat(160)}')
    expect(loc('#scrCard .ld-list.has-scroll')).to_be_visible()
    loc('#briefScroll').evaluate('el=>el.scrollTop=el.scrollHeight')
    expect(loc('#cardGo')).to_be_in_viewport(ratio=1)
    expect(loc('#cardHero')).to_be_in_viewport(ratio=1)
    tap('#cardGo')
    page.wait_for_function("__squad.mode==='play'",timeout=5000)

def early(page):
    page.evaluate(helpers['prime'],1)
    page.goto(helpers['base'],wait_until='domcontentloaded')
    page.wait_for_function("window.__squad?.mode==='landing'")
    page.locator('#landingPlay').tap()
    expect(page.locator('#scrLevels[data-root]')).to_be_visible()
    for _ in range(6):
        if not page.locator('#scrNotice').is_visible():break
        title=page.locator('#noticeTitle').inner_text()
        page.locator('#scrNotice').get_by_role('button',name=helpers['notices'][title],exact=True).tap()
        page.wait_for_timeout(200)
    expect(page.locator('#scrNotice')).to_be_hidden()
    expect(page.locator('#mapJumps')).to_be_hidden()
    expect(page.locator('#mapHelp')).to_be_hidden()
    expect(page.locator('#levelGrid .lv')).to_have_count(2)
    expect(page.locator('#levelGrid .cur')).to_be_in_viewport(ratio=1)
    page.wait_for_timeout(350)
    if os.getenv('RESULT_SHOTS'):
        page.screenshot(path=f"{os.environ['RESULT_SHOTS']}/map-early-{page.viewport_size['width']}.png")

    page.locator('#scrLevels .camp-roster').tap(timeout=3000)
    expect(page.locator('#scrHero')).to_be_visible()

def late(page):
    page.evaluate(helpers['prime'],15)
    helpers['home'](page)
    # In-memory display fixture only, no combat or commands.
    page.evaluate("Object.assign(__squad.data,{cur:115,maxL:115});void 0")
    page.locator('[data-group="operations"]').tap()
    expect(page.locator('#levelGrid .cur')).to_be_in_viewport(ratio=1)
    expect(page.locator('#scrLevels .ld-list.has-scroll')).to_be_visible()
    expect(page.locator('#mapChapter option')).to_have_count(7)
    page.locator('#mapChapter').select_option(index=3)
    expect(page.locator('#levelGrid .lv').nth(35)).to_be_in_viewport(ratio=1)
    page.locator('#mapCurrent').tap()
    expect(page.locator('#levelGrid .lv').nth(114)).to_be_in_viewport(ratio=1)
    page.wait_for_timeout(350)
    if os.getenv('RESULT_SHOTS'):
        page.screenshot(path=f"{os.environ['RESULT_SHOTS']}/map-late-{page.viewport_size['width']}.png")

helpers['run'](check)
helpers['run'](early)
helpers['run'](late)
