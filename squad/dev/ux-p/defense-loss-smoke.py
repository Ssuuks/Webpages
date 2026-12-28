"""Defence lost -> retry / accept the loss / rescue, played with real taps in the product.
Run: python3 -m http.server 8031 (repo root), then python3 squad/dev/ux-p/defense-loss-smoke.py
Env: SQUAD_URL, CHROMIUM_PATH, SHOTS (folder), SIZE (390x844), CLEAR (C1 level just cleared: 80 = eighth alarm),
VIA=result accepts on the result screen instead of reloading first."""
import os
import re
from pathlib import Path
from playwright.sync_api import sync_playwright

base = os.getenv('SQUAD_URL', 'http://127.0.0.1:8031/squad/').rstrip('/') + '/'
root = Path(__file__).resolve().parents[2]
W, H = map(int, os.getenv('SIZE', '390x844').split('x'))
CLEAR = int(os.getenv('CLEAR', '80'))
shots = Path(os.getenv('SHOTS', '/tmp/defense-loss')) / f'{W}x{H}'
shots.mkdir(parents=True, exist_ok=True)
# The save is prepared through the product's own commands (village-talk-smoke owns the recipe).
PRIME = re.search(r'PRIME="""(.*?)"""', (root / 'dev/vn/village-talk-smoke.py').read_text(encoding='utf8'), re.S)[1]
# A player who keeps away from everything: the case that used to win although a third of the wave walked into the village.
BOT = """
window.raidBot=s=>{const near=s.foes.filter(f=>f.z>-2&&f.z<22);let best=0,score=-1;
  for(let x=-4.4;x<=4.4;x+=.4){const d=Math.min(9,...near.map(f=>Math.abs(f.x-x)+f.z*.18))-Math.abs(x-s.squad.x)*.1;if(d>score){score=d;best=x;}}
  return {tx:best,skill:false};};"""

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or None, args=['--no-sandbox'])
    ctx = browser.new_context(viewport={'width': W, 'height': H}, device_scale_factor=2, is_mobile=True, has_touch=True, service_workers='block')
    p = ctx.new_page()
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    src = (root / 'assets/main.js').read_text(encoding='utf8').replace('campaignBotInput(s):currentInput()', '(window.dodge?raidBot(s):campaignBotInput(s)):currentInput()') + BOT
    p.route('**/assets/main.js*', lambda r: r.fulfill(body=src, content_type='text/javascript'))
    p.route(base + 'dev/prime', lambda r: r.fulfill(body='<html></html>', content_type='text/html'))
    p.goto(base + 'dev/prime')
    p.evaluate(PRIME, {'clear': CLEAR, 'raids': True, 'alarm': True})
    tap = lambda sel: (p.locator(sel).first.tap(), p.wait_for_timeout(250))
    shot = lambda name: p.screenshot(path=shots / f'{name}.png')
    D = lambda js: p.evaluate(f"(()=>{{const d=window.__squad.data;return {js};}})()")
    rev = lambda: p.evaluate('window.__squad.app.revision')

    def enter():
        p.goto(base, wait_until='domcontentloaded')
        p.wait_for_function("window.__squad?.mode==='landing'", timeout=30000)
        tap('#landingPlay')
        p.wait_for_function("window.__squad.mode==='title'", timeout=15000)

    def prep():
        """Close ordinary prompts until the defence preparation is open."""
        for _ in range(80):
            if p.locator('#scrRaid').is_visible() and not p.locator('#storyVN .vn-panel').is_visible():
                return
            if p.locator('#scrNotice').is_visible():
                row = p.locator('#scrNotice .notice-row', has_text='밤 행렬')
                (row.locator('button') if row.count() else p.locator('#scrNotice button:visible').last).tap()
            elif p.locator('#storyVN [data-vn=skip]').is_visible():
                tap('#storyVN [data-vn=skip]')
            elif p.locator('#raidBand').is_visible():
                tap('#raidBand')
            p.wait_for_timeout(250)
        raise AssertionError('preparation did not open')

    def fight(dodge, name=''):
        p.evaluate('v=>{window.dodge=v}', dodge)
        tap('#rdGo')
        p.wait_for_function("window.__squad.mode==='play'")
        p.evaluate('window.__squad.auto=true')
        took = False
        for _ in range(600):
            p.wait_for_timeout(250)
            if p.locator('#guideOk').is_visible():
                tap('#guideOk')
            if name and not took and p.evaluate('window.__squad.state.breach>=2'):
                shot(name)
                took = True
            if p.locator('#scrRaidRes').is_visible():
                break
        p.wait_for_timeout(700)
        return p.evaluate("({phase:__squad.state.phase,cause:__squad.state.cause,breach:__squad.state.breach,limit:__squad.state.breachLimit,left:__squad.state.squad.n,hero:__squad.state.hero?.id})")

    def fits(sel):
        assert p.locator(sel).evaluate("""el=>el.scrollWidth<=el.clientWidth+1&&[...el.querySelectorAll('button')].filter(b=>b.offsetParent)
          .every(b=>{const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.height>=43;})"""), sel

    pop = "d.raid.gone|0"
    enter(); prep(); p.wait_for_timeout(500)
    shot('1-prep-night'); fits('#scrRaid')
    assert p.locator('.rd-accept').count() == 0, 'no way out before a defeat'
    lead0 = D('d.deck.lead')
    tap('#rdTabs [data-panel=units]'); shot('2-prep-lead'); fits('#scrRaid')
    # 1. first defeat by breach
    a = fight(True, '3-breach-hud'); print('first', a)
    assert a['phase'] == 'lost' and a['cause'] == 'breach' and a['left'] > 0, a
    shot('4-lost'); fits('#scrRaidRes')
    assert p.locator('#scrRaidRes button:visible b').all_inner_texts() == ['재도전', '피해 감수']
    f1 = D('d.raid.fall'); assert D(pop) == 0, 'nothing is taken before the choice'
    # 2. retry: preparation again, another captain, from the start
    r0 = rev(); tap('#rrAgain'); p.wait_for_timeout(400)
    assert p.locator('#scrRaid').is_visible() and rev() == r0, 'retry writes nothing'
    pick = p.locator('.rd-lead[aria-pressed=false]').first; name = pick.inner_text(); pick.tap(); p.wait_for_timeout(400)
    # upgrades during the retry: the next battle uses them
    grades = "d.guard.units.reduce((n,u)=>n+u.grade,0)"
    g0 = D(grades); c0 = D('d.coins')
    p.locator('.gd-sec[data-section=units] .buy:enabled').first.tap(); p.wait_for_timeout(900)
    if p.locator('#storyVN [data-vn=skip]').is_visible(): tap('#storyVN [data-vn=skip]'); p.wait_for_timeout(700)
    assert D(grades) == g0 + 1 and D('d.coins') < c0, 'a squad grows between tries'
    p.locator('#rdScroll').evaluate('e=>e.scrollTop=0'); shot('5-retry-prep')
    # the pause menu starts over the same way
    p.evaluate('window.dodge=true'); tap('#rdGo'); p.wait_for_function("window.__squad.mode==='play'"); p.wait_for_timeout(800)
    if p.locator('#guideOk').is_visible(): tap('#guideOk')
    tap('#btnPause'); p.wait_for_timeout(500); shot('5b-pause'); tap('#pRestart'); p.wait_for_timeout(500)
    assert p.locator('#scrRaid').is_visible() and p.locator('.rd-lead').first.is_visible(), 'pause restart opens the preparation'
    b = fight(True); print('second', b, name)
    assert b['hero'] != a['hero'] and D('d.deck.lead') == lead0, 'only the defence captain changes'
    f2 = D('d.raid.fall'); assert f2['n'] == f1['n'] + 1 and D(pop) == 0, (f1, f2)
    # 3. reload on the choice: the same question waits in the preparation
    direct = os.getenv('VIA') == 'result'
    if not direct:
        enter(); shot('6-town-pending'); prep(); p.wait_for_timeout(500); shot('7-prep-pending'); fits('#scrRaid')
    assert D('d.raid.fall') == f2
    # 4. accept with repeated taps: one commit
    r1 = rev(); before = D('d.coins')
    p.locator('#rrAccept' if direct else '.rd-accept').tap(); p.wait_for_timeout(250); shot('8-confirm')
    p.evaluate("()=>{const b=document.querySelector('#noticeBtns .primary');b.click();b.click();b.click();}")
    p.wait_for_function("window.__squad.mode==='title'"); p.wait_for_timeout(900); shot('9-town-after')
    k = f2['k']
    assert D(pop) == f2['gone'] and D(f'd.raid.done[{5*k}]') == 'lost' and D('d.raid.fall??null') is None and D('d.coins') == before
    print('accepted', f2, 'revisions', rev() - r1)
    enter(); p.wait_for_timeout(1500)
    assert D(pop) == f2['gone'], 'reload keeps the loss once'
    # 5. the story goes on: no alarm, the next level opens
    for _ in range(12):
        if p.locator('#storyVN [data-vn=skip]').is_visible(): tap('#storyVN [data-vn=skip]')
        elif p.locator('#scrNotice').is_visible(): p.locator('#scrNotice button:visible').last.tap()
        p.wait_for_timeout(250)
    assert '출격' in p.locator('#btnPlay').inner_text(), p.locator('#btnPlay').inner_text()
    # 6. rescue
    p.evaluate("window.__squad.screen('guard')"); p.wait_for_timeout(600)
    shot('10-rescue'); fits('#scrRaid')
    if p.locator('.rd-gone .buy').is_enabled():
        c0 = D('d.coins'); p.evaluate("()=>{const b=document.querySelector('.rd-gone .buy');b.click();b.click();}"); p.wait_for_timeout(900)
        assert D(pop) == 0 and D('d.coins') < c0; shot('11-rescued'); print('rescued for', c0 - D('d.coins'), 'of', c0)
    assert not errors, errors
    print('ok', W, H)
