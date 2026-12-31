"""What the squads do in a defence, seen in the product: wall blocks / breaks / is rebuilt, flare slows, result list.
Run: python3 -m http.server 8031 (repo root), then python3 squad/dev/ux-p/defense-squads-smoke.py
Env: SQUAD_URL, CHROMIUM_PATH, SHOTS (folder), SIZE (390x844), CLEAR (C1 level just cleared: 110 = eleventh alarm),
TEAM (squads to send, as many as the slots allow)."""
import os
import re
from pathlib import Path
from playwright.sync_api import sync_playwright

base = os.getenv('SQUAD_URL', 'http://127.0.0.1:8031/squad/').rstrip('/') + '/'
root = Path(__file__).resolve().parents[2]
W, H = map(int, os.getenv('SIZE', '390x844').split('x'))
CLEAR = int(os.getenv('CLEAR', '110'))
TEAM = os.getenv('TEAM', '공병조,정찰조,의무조').split(',')
shots = Path(os.getenv('SHOTS', '/tmp/defense-squads')) / f'{W}x{H}'
shots.mkdir(parents=True, exist_ok=True)
PRIME = re.search(r'PRIME="""(.*?)"""', (root / 'dev/vn/village-talk-smoke.py').read_text(encoding='utf8'), re.S)[1]

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or None, args=['--no-sandbox'])
    ctx = browser.new_context(viewport={'width': W, 'height': H}, device_scale_factor=2, is_mobile=True, has_touch=True, service_workers='block')
    p = ctx.new_page()
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.route(base + 'dev/prime', lambda r: r.fulfill(body='<html></html>', content_type='text/html'))
    p.goto(base + 'dev/prime')
    p.evaluate(PRIME, {'clear': CLEAR, 'raids': True, 'alarm': True})
    tap = lambda sel: (p.locator(sel).first.tap(), p.wait_for_timeout(250))
    shot = lambda name: p.screenshot(path=shots / f'{name}.png')
    p.goto(base, wait_until='domcontentloaded')
    p.wait_for_function("window.__squad?.mode==='landing'", timeout=30000)
    tap('#landingPlay')
    p.wait_for_function("window.__squad.mode==='title'", timeout=15000)
    for _ in range(80):
        if p.locator('#scrRaid').is_visible() and not p.locator('#storyVN .vn-panel').is_visible():
            break
        if p.locator('#scrNotice').is_visible():
            row = p.locator('#scrNotice .notice-row', has_text='밤 행렬')
            (row.locator('button') if row.count() else p.locator('#scrNotice button:visible').last).tap()
        elif p.locator('#storyVN [data-vn=skip]').is_visible():
            tap('#storyVN [data-vn=skip]')
        elif p.locator('#raidBand').is_visible():
            tap('#raidBand')
        p.wait_for_timeout(250)
    tap('#rdTabs [data-panel=units]')
    names = p.evaluate("[...document.querySelectorAll('.rd-pick')].map(b=>b.getAttribute('aria-label'))")
    print(names)
    for label in names:   # stand everyone down, then send the wanted ones
        if '눌러서 대기' in label:
            p.locator(f".rd-pick[aria-label='{label}']").tap(); p.wait_for_timeout(500)
    for name in TEAM:
        b = p.locator(f".rd-pick[aria-label^='{name}'][aria-pressed=false]")
        if b.count(): b.tap(); p.wait_for_timeout(500)
    shot('1-prep-squads')
    tap('#rdGo')
    p.wait_for_function("window.__squad.mode==='play'")
    p.evaluate('window.__squad.auto=true')
    gear = "(c=>{const g=(__squad.state.crewGear||[]).find(g=>g.cls===c);return g&&{state:g.state,hp:g.hp,max:g.maxHp,n:g.contribution.absorbed,acts:g.contribution.activations,rebuilt:g.rebuilt}})"
    seen = {}
    def once(name, on, wait=0):
        if on and name not in seen:
            seen[name] = True
            if wait: p.wait_for_timeout(wait)
            shot(name)
    for _ in range(3000):
        p.wait_for_timeout(30)
        if p.locator('#guideOk').is_visible(): tap('#guideOk')
        if p.locator('#scrRaidRes').is_visible(): break
        e, f = p.evaluate(gear + "('engineer')"), p.evaluate(gear + "('scout')")
        slow = p.evaluate("__squad.state.foes?.filter(f=>f.slowT>__squad.state.t).length||0")
        if e:
            once('2-wall', e['state'] == 'READY' and p.evaluate('__squad.state.t') > 1.5)
            once('3-block', e['n'] > 0)
            once('4-broken', e['state'] == 'BROKEN' and (e.get('rebuilt') or 0) > .4)
            once('5-rebuilt', e['acts'] > 0)
        if f:
            once('6-flare', f['acts'] > 0)
            once('7-slowed', slow > 1)
    p.wait_for_timeout(900)
    assert p.locator('#rrBody .raid-contribution').count() == 4
    group = p.locator('#rrBody .raid-contribution[data-role=crew]')
    group.locator('summary').tap()
    lines = group.locator('li').all_inner_texts()
    print(p.locator('#rrTitle').inner_text(), lines, sorted(seen))
    group.scroll_into_view_if_needed(); p.wait_for_timeout(300); shot('8-result')
    assert p.locator('#scrRaidRes').evaluate('el=>el.scrollWidth<=el.clientWidth+1')
    assert len(lines) == p.evaluate("Object.keys(__squad.state.raid.crew).length"), lines
    assert not errors, errors
    print('ok', W, H)
