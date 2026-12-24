"""Run c02-prime.mjs DIR first. Test-only driver advances BR ticks between real UI actions."""
from pathlib import Path
import os, sys
from playwright.sync_api import sync_playwright, expect

base=os.environ['SQUAD_URL'].rstrip('/')+'/'
out=Path(os.getenv('RESULT_SHOTS','/tmp'))
src=Path(__file__).resolve().parents[2]/'assets/main.js'
driver="""
window.uxTest={
  read:()=>({L:run?.L,cycle:run?.cycle,map:lv?.mapId,boss:lv?.bossId,tag:lv?.tag,
    gun:gunForRun(),ammo:run?.ammo,lead:run?.hero?.id,pets:run?.pets?.map(p=>p.id),
    eutteum:!!ownedHero('eutteum'),support:canSup(data,'eutteum'),click:!!ownedHero('click'),
    shock:campaignAmmoEligible('shock')&&ammoOpenOf(data,'shock'),lab:!!labInfo(data).open,slots:data.pets.slots,reach:reachText(data)}),
  play:()=>{
    const br=brFor(s);
    for(let i=0;i<20000 && !['won','lost'].includes(s.phase);i++){
      br.step(campaignBotInput(s));
      syncCampaignView(s,br,{events:true});
    }
    const report=[s.phase,s.squad.n,starsFor(par,s.squad.n,true,lv)];
    finish();
    return report;
  }
};
"""
sizes=[(320,568),(360,640),(390,844)]
def run(browser,L):
    ctx=browser.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce',service_workers='block')
    page=ctx.new_page()
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_default_timeout(20000)
    loc=page.locator
    def tap(sel):loc(sel).tap()
    def read():return page.evaluate('uxTest.read()')
    def shot(name,button):
        for w,h in sizes:
            page.set_viewport_size({'width':w,'height':h})
            if name=='map':
                tap('#mapCurrent')
                expect(loc('#levelGrid .cur')).to_be_in_viewport(ratio=1)
            page.wait_for_timeout(220)
            expect(loc(button)).to_be_in_viewport(ratio=1)
            page.screenshot(path=out/f'c02-{name}-{w}.png',style='textarea.code{-webkit-text-security:disc!important}')
            if loc('#cardMix').is_visible():
                assert loc('#cardMix').evaluate('e=>e.scrollWidth<=e.clientWidth')
                expect(loc('#cardMix')).to_be_in_viewport(ratio=1)
                expect(loc('#cardHero')).to_be_in_viewport(ratio=1)
    def advance(sel):
        for _ in range(160):
            if loc('#scrNotice').is_visible():
                title=loc('#noticeTitle').inner_text()
                print('notice',title,flush=True)
                if title not in ['난이도가 새로 맞춰졌어요','마을과 이야기가 생겼어요','1회차 엔딩','1장 엔딩','비상!','지을 수 있어요','새로 열렸어요!','진행을 지키는 방법']:break
                loc('#scrNotice button:visible').last.tap()
            elif loc('#storyVN [data-vn="skip"]').is_visible():tap('#storyVN [data-vn="skip"]')
            elif loc('#scrJoin').is_visible():
                for b in ['#joinSkip','#joinMotionContinue','#joinConfirm']:
                    if loc(b).is_visible() and loc(b).is_enabled():tap(b);break
            elif loc(sel).is_visible():
                if sel!='#btnPlay':return
                # 마을 알림은 화면이 뜨고 0.6초 뒤에 나온다. 그 전에 누르면 알림이 누름을 가로막는다.
                page.wait_for_timeout(900)
                if not any(loc(x).is_visible() for x in ['#scrNotice','#scrJoin','#storyVN']):return
            else:page.wait_for_timeout(120)
        raise AssertionError((sel,loc('body').inner_text()[-600:],errors))
    url=base+'dev/ux-p/prime'
    page.route(url,lambda r:r.fulfill(body='<html></html>',content_type='text/html'))
    page.route('**/assets/main.js*',lambda r:r.fulfill(body=src.read_text()+driver,content_type='text/javascript'))
    page.goto(url)
    result=page.evaluate("""async backup=>{
      const {bootProductApp}=await import('/squad/assets/app/product.js');
      const app=await bootProductApp({locks:null,Channel:null});
      return app.restoreBackup(backup);
    }""",(Path(sys.argv[1])/f'stage-{L}.json').read_text())
    assert result['ok'],result
    page.goto(base+('?endless=1&unl=3&relics=all' if L==91 else ''),wait_until='domcontentloaded')
    page.wait_for_function("window.__squad?.mode==='landing'",timeout=30000)
    tap('#landingPlay')
    advance('#btnPlay')
    print('start',L,read(),flush=True)
    if L==91:
        page.evaluate('__squad.startEndless()')
        tap('#cardHero')
        tap('#ldTabs [aria-controls="ldGunWrap"]')
        gun=read()['gun']
        loc('#ldGun button:enabled:not(.on)').first.tap()
        expect(loc('#ldGun .on')).to_have_count(1)
        tap('#ldOk')
        expect(loc('#cardMix')).to_be_hidden()
        assert gun!=read()['gun'] and not errors
        print('PASS gun',gun,read()['gun'])
        ctx.close()
        return
    tap('[data-group="operations"]')
    expect(loc('#levelGrid .lv')).to_have_count(L)
    expect(loc('#levelGrid .cur b').first).to_have_text(str(L))
    if L==90:
        expect(loc('#levelGrid .ux-region')).to_have_count(6)
        for i,label in enumerate(['버섯','용암','도시','놀이공원'],2):
            expect(loc('#levelGrid .ux-region').nth(i)).to_contain_text(label)
        shot('map','#levelsBack')
    tap('#levelGrid .cur')
    advance('#cardGo:not(.off)')
    page.wait_for_timeout(500)   # 새 탄종·지원 자리 알림은 카드가 뜬 바로 뒤에 나온다
    advance('#cardGo:not(.off)')
    before=read()
    print('card',before,loc('#cardMix').inner_text(),flush=True)
    assert before['L']==L and before['cycle']==2 and not before['eutteum'] and not before['click']
    if L in (42,70,75,80,90):assert before['map']=={42:'lava',70:'city',75:'park',80:'park',90:'park'}[L]
    shot(f'brief-{L}','#cardGo')
    if L==42:
        expect(loc('#cardMix')).to_have_text('정예 등장 · 병력·상자 적음')
        page.wait_for_timeout(3200)
        tap('#cardHero')
        tap('#ldFormation [data-slot="0"]')
        tap('#ldHero [data-mate="bori"]')
        expect(loc('#ldFormation [data-slot="0"]')).to_contain_text('보리')
        tap('#ldFormation [data-slot="1"]')
        loc('#ldHero .ssd-pick:enabled[aria-pressed="false"][data-mate]:not([data-mate=""])').first.tap()
        shot('formation','#ldOk')
        tap('#ldTabs [aria-controls="ldAmmoWrap"]')
        loc('#ldAmmo button:enabled:not(.on)').first.tap()
        expect(loc('#ldAmmo .on')).not_to_contain_text('기본')
        tap('#ldOk')
        after=read()
        print('changed',after,flush=True)
        assert after['L']==42 and after['lead']=='bori' and after['ammo'] and after['pets']
        expect(loc('#cardMix')).to_have_text('정예 등장 · 병력·상자 적음')
        shot('return','#cardGo')
    tap('#cardGo')
    page.wait_for_function("__squad.mode==='play'")
    if loc('#guideOk').is_visible():tap('#guideOk')
    if L==42:
        tap('#btnPause')
        tap('#pSaveQuit')
        advance('#resumeGo')
        tap('#resumeGo')
        advance('#pResume')
        assert read()['L']==42 and read()['cycle']==2 and read()['map']==before['map']
        print('PASS resume',read(),flush=True)
    else:
        print('BR',page.evaluate('uxTest.play()'),flush=True)
        advance('#scrResult')
        print('settled',read(),loc('#resRewards').inner_text(),flush=True)
        shot(f'result-{L}','#resPrimary')
        expect(loc('#resTitle')).to_have_text('승리!')
        if L==10:
            assert read()['slots']>before['slots']
            expect(loc('#resRewards')).to_contain_text('지원 편성')
        if L==70:
            assert not before['shock'] and not before['lab']
            expect(loc('#resRewards')).not_to_contain_text('연구소')
            expect(loc('#resRewards')).not_to_contain_text('전격탄')
            expect(loc('#resRewards')).not_to_contain_text('무한모드')
            assert not read()['lab'] and not read()['shock']
        if L==80:
            assert before['shock'] and not before['lab']
            expect(loc('#resRewards')).to_contain_text('연구소')
            assert read()['lab']
        if L==75:
            assert not before['lab'] and not before['shock']
            # 탄종 소개는 마을이 아니라 출격 카드 위에서 나온다.
            expect(loc('#resRewards')).to_contain_text('으뜸이 새 탄을 완성했어요')
            assert not read()['shock']
            tap('#resMenu')
            advance('#btnPlay')
            assert not read()['shock']
            tap('#btnPlay')
            page.wait_for_function("__squad.app.game().app.sceneSession?.occurrenceId==='narrative-scene:br_eutteum_progress_c2_03'")
            assert page.evaluate("__squad.mode")=='card'
            advance('#cardGo:not(.off)')
            page.wait_for_function("!document.querySelector('#scrNotice').hidden")
            expect(loc('#noticeRows')).to_contain_text('전격탄')
            loc('#noticeBtns button').tap()
            assert read()['shock']
            expect(loc('#cardL')).to_have_text('76')
            expect(loc('#cardHero .alert-mark')).to_have_attribute('data-alert','event')
            tap('#cardHero')
            tap('#ldTabs [aria-controls="ldAmmoWrap"]')
            expect(loc('#ldAmmo button',has_text='전격탄').locator('.alert-mark')).to_have_count(1)
            loc('#ldAmmo button:enabled',has_text='전격탄').tap()
            tap('#ldOk')
            assert read()['ammo']=='shock'
            expect(loc('#cardHero .alert-mark')).to_have_count(0)
        if L==90:
            assert not read()['eutteum'] and read()['click']
            expect(loc('#resRewards')).not_to_contain_text('으뜸')
            expect(loc('#resRewards')).not_to_contain_text('지원 편성')
            expect(loc('#resPrimary')).to_have_text('엔딩 보기')
            tap('#resPrimary')
            advance('#endNext')
            print('ending',read(),flush=True)
            shot('ending','#endNext')
            assert all(read()[k] for k in ['eutteum','support','click'])
            tap('#endNext')
            advance('#btnPlay')
            page.reload(wait_until='domcontentloaded')
            page.wait_for_function("window.__squad?.mode==='landing'",timeout=30000)
            assert read()['reach']=='2장 완료' and read()['click'] and read()['eutteum']
            tap('#landingSave')
            tap('#bkMake')
            page.wait_for_function("document.getElementById('bkCode').value.startsWith('SQD')")
            code=loc('#bkCode').input_value()
            tap('#bkBack')
            tap('#bkEnter')
            loc('#bkInput').fill(code)
            tap('#bkCheck')
            expect(loc('#bkRows')).to_contain_text('2장 완료')
            shot('backup','#bkBack')
    assert not errors,errors
    print('PASS',L,flush=True)
    ctx.close()

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for stage in sys.argv[2:] or [10,42,70,75,80,90,91]:run(browser,int(stage))
    browser.close()
