"""C1 L1 product journey with real IndexedDB and built-in combat driver."""
import os
from playwright.sync_api import sync_playwright, expect

base=os.getenv('VN_PRODUCT_URL','http://127.0.0.1:8098/squad/')
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=3,service_workers='block')
    p=ctx.new_page()
    p.set_default_timeout(12000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
    p.clock.install()
    p.goto(base,wait_until='domcontentloaded')
    p.locator('#landingPlay').tap()
    expect(p.locator('#storyVN')).to_be_visible()
    p.locator('#storyVN [data-vn=next]').tap()
    p.wait_for_function('window.__squad?.app.game().app.sceneSession?.cursor===1')
    line=p.locator('#storyVN .vn-text').text_content()
    p.reload(wait_until='domcontentloaded')
    p.locator('#landingPlay').tap()
    expect(p.locator('#storyVN .vn-text')).to_have_text(line)
    p.locator('#storyVN [data-vn=skip]').tap()
    p.wait_for_function("window.__squad?.mode==='play'")
    assert p.evaluate("window.__squad.data.town.day")==1
    p.evaluate('window.__squad.auto=true')
    for i in range(150):
        p.clock.run_for(650)
        if p.locator('#guideOk').is_visible():p.locator('#guideOk').tap()
        if p.evaluate("window.__squad.mode==='result'"):break
    p.wait_for_function("window.__squad?.mode==='result' && window.__squad.state.phase==='won'")
    p.evaluate('window.__squad.auto=false')
    snapshot=p.evaluate("""()=>{const g=window.__squad.app.game();return {members:g.roster.members,deck:g.roster.deck,coins:window.__squad.data.coins}}""")
    assert p.evaluate("!!window.__squad.data.mates.mungchi")
    expect(p.locator('#resPrimary')).to_have_text('다음 레벨')
    expect(p.locator('#resMenu')).to_have_text('출격 화면으로')
    prepare=os.getenv('VN_JOIN_PREPARE')=='1'
    for selector in ('#resReplay','#resHelp','#resUpg'):
        expect(p.locator(selector)).to_be_hidden()
    track_screens = """() => {
        window.__sortieScreensShown=[];
        for(const id of ['scrLevels','scrCard']) {
          const screen=document.getElementById(id);
          if(!screen.hidden) window.__sortieScreensShown.push(id);
          new MutationObserver(records=>{
            // Distinguish opening from hiding the map mounted behind a rebooted modal.
            if(records.some((r,i)=>r.oldValue!==null && (
              i+1<records.length ? records[i+1].oldValue===null : !screen.hidden
            ))) window.__sortieScreensShown.push(id);
          }).observe(screen,{attributes:true,attributeFilter:['hidden'],attributeOldValue:true});
        }
    }"""
    p.evaluate(track_screens)
    refresh = os.getenv('VN_JOIN_REFRESH','')
    def reopen_game():
        p.reload(wait_until='domcontentloaded')
        p.wait_for_function("window.__squad?.mode==='landing'")
        p.locator('#landingPlay').tap()
    p.locator('#resMenu' if prepare else '#resPrimary').tap()
    vn=p.locator('#storyVN')
    found_motion=False
    for _ in range(55):
        p.clock.run_for(180)
        if p.locator('#scrJoin').is_visible():
            break
        if vn.is_visible() and vn.locator('[data-vn=next]').is_visible():
            if '여기 자리 있어' in vn.locator('.vn-text').inner_text():
                motion=vn.locator('.vn-motion-window')
                expect(p.locator('#scrJoin')).to_be_hidden()
                expect(motion).to_be_visible()
                expect(vn.locator('.vn-bg')).to_be_visible()
                actor=vn.locator('.vn-actor[data-actor=mungchi]')
                expect(actor).to_have_count(1)
                expect(actor).to_be_hidden()
                box=motion.bounding_box()
                panel=vn.locator('.vn-who').bounding_box()
                toolbar=vn.locator('.vn-toolbar').bounding_box()
                assert 150<=box['width']<=175 and abs(box['height']/box['width']-4/3)<.03, box
                p.wait_for_function("document.querySelector('.vn-motion-window')?.naturalWidth===270 && document.querySelector('.vn-motion-window')?.naturalHeight===480")
                style=motion.evaluate("img=>{const s=getComputedStyle(img);return [s.objectFit,s.objectPosition]}")
                assert style == ['cover','50% 0%'], style
                assert toolbar['y']+toolbar['height']<box['y'] and box['y']+box['height']<panel['y'], (toolbar,box,panel)
                assert 'story-mungchi-join-motion.webp' in (motion.get_attribute('data-clip-src') or motion.get_attribute('src'))
                found_motion=True
                if refresh in ('motion-finish','motion-skip'):
                    choice=refresh
                    refresh=None
                    session=p.evaluate('window.__squad.app.game().app.sceneSession')
                    reopen_game()
                    expect(vn.locator('.vn-text')).to_contain_text('여기 자리 있어')
                    assert p.evaluate('window.__squad.app.game().app.sceneSession.sessionId')==session['sessionId']
                    assert p.evaluate('window.__squad.app.game().app.sceneSession.cursor')==session['cursor']
                    if choice=='motion-skip':
                        vn.locator('[data-vn=skip]').tap()
                        break
            vn.locator('[data-vn=next]').tap()
    assert found_motion, 'Mungchi motion did not play in the story before the acquisition card'
    expect(p.locator('#scrJoin')).to_be_visible()
    expect(p.locator('#joinMotion')).to_be_hidden()
    expect(p.locator('#joinName')).to_have_text('뭉치')
    p.wait_for_function("document.querySelector('#joinFace img')?.naturalWidth===1024")
    if refresh=='card':
        reopen_game()
        expect(p.locator('#scrJoin')).to_be_visible()
        expect(p.locator('#joinName')).to_have_text('뭉치')
        expect(p.locator('#storyVN')).to_be_hidden()
    if os.getenv('VN_JOIN_REFRESH'):
        # The title level list can be mounted behind the restored modal; it
        # must not require input or be selected to continue after confirmation.
        p.evaluate(track_screens)
        p.evaluate("window.__sortieScreensShown.length=0")
    old=p.evaluate('window.__squad.br.acquisitions()[0].token')
    p.locator('#joinInspect').tap()
    expect(p.locator('#joinDetails')).to_contain_text('패시브')
    assert not p.get_by_role('button',name='대장으로 출격',exact=True).is_visible()
    p.locator('#joinInspect').tap()
    expect(p.locator('#joinDetails')).to_be_hidden()
    p.locator('#joinConfirm').tap()
    expect(p.locator('#scrJoin')).to_be_hidden()
    p.wait_for_function("t=>!(window.__squad.br.acquisitions().some(a=>a.token===t && !a.acknowledged))",arg=old)
    assert p.evaluate("""()=>{const g=window.__squad.app.game();return {members:g.roster.members,deck:g.roster.deck,coins:window.__squad.data.coins}}""")==snapshot, (snapshot,p.evaluate("""()=>{const g=window.__squad.app.game();return {members:g.roster.members,deck:g.roster.deck,coins:window.__squad.data.coins}}"""))
    for _ in range(24):
        p.clock.run_for(250)
        if p.locator('#storyVN').is_visible():
            p.locator('#storyVN [data-vn=skip]').tap()
        if p.evaluate("['play','card'].includes(window.__squad.mode)"):break
    if prepare:
        expect(p.locator('#scrCard')).to_be_visible()
        expect(p.locator('#cardHero')).to_be_visible()
        p.clock.run_for(4000)
        expect(p.locator('#scrCard')).to_be_visible()
        p.locator('#cardHero').tap()
        expect(p.locator('#scrLoad')).to_be_visible()
        expect(p.locator('#ldHero')).to_contain_text('뭉치')
        p.locator('#ldOk').tap()
        expect(p.locator('#scrCard')).to_be_visible()
        p.locator('#cardGo').tap()
    p.wait_for_function("window.__squad.mode==='play' && window.__squad.app.active()?.payload?.L===2")
    assert set(p.evaluate("window.__sortieScreensShown")) == ({'scrCard'} if prepare else set())
    p.reload(wait_until='domcontentloaded')
    p.wait_for_function("window.__squad?.mode==='landing'")
    p.clock.run_for(900)
    expect(p.locator('#scrJoin')).to_be_hidden()
    assert p.evaluate("""()=>{const g=window.__squad.app.game();return {members:g.roster.members,deck:g.roster.deck,coins:window.__squad.data.coins}}""")==snapshot, (snapshot,p.evaluate("""()=>{const g=window.__squad.app.game();return {members:g.roster.members,deck:g.roster.deck,coins:window.__squad.data.coins}}"""))
    assert not errors,errors
    print('PASS: 390×844 DPR3. Prologue reload; real L1 win; next only; L2 without map; art/details/ack; no duplicate or deck/coins change after reload.')
