"""마을 방어 화면: 첫 경보 준비 · 분대 · 시설(짓기 한 번) · 경보 뒤 마을 화면을 실제로 눌러 본다. RESULT_SHOTS에 화면을 남긴다."""
from pathlib import Path
from runpy import run_path
import os
from playwright.sync_api import expect
helpers=run_path(str(Path(__file__).with_name('training-detail-smoke.py')))

def check(page):
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    prime=helpers['prime']
    more=(prime.replace('async (last=1) =>','async ([first,last]) =>',1)
          .replace('for(let L=1;', 'for(let L=first;',1)
          .replace('if(last>=15&&','if(first===1&&last>=15&&',1))
    page.evaluate(prime,15)
    page.evaluate(more,[16,21])
    helpers['home'](page)
    loc=page.locator
    def shot(name,screen=None):
        page.wait_for_timeout(350)
        if os.getenv('RESULT_SHOTS'):
            page.screenshot(path=f"{os.environ['RESULT_SHOTS']}/{name}-{page.viewport_size['width']}.png")
        if screen:
            assert loc(screen+' .sheet').evaluate("""el=>{
              const sc=el.querySelector('.ssd-scroll');
              return sc.clientHeight>95 && sc.scrollWidth<=sc.clientWidth+1 && el.scrollHeight<=el.clientHeight+1 && el.scrollWidth<=el.clientWidth+1;
            }"""),name
            small=page.evaluate("""s=>[...document.querySelectorAll(s+' button')].filter(b=>b.offsetParent).map(b=>[b.textContent,b.getBoundingClientRect().height]).filter(x=>x[1]<43.5)""",screen)
            assert not small,(name,small)
            assert loc('#rdTabs [aria-pressed=true]').evaluate("""tab=>{
              const style=getComputedStyle(tab);
              return tab.offsetHeight>=48 && style.borderBottomColor===style.color && style.borderBottomWidth==='2px';
            }"""),name
    def talk(until):
        """이야기가 나오면 끝까지 넘긴다."""
        for _ in range(140):
            nxt=loc('#storyVN [data-vn="skip"]').first
            if nxt.is_visible():nxt.tap()
            elif loc(until).is_visible() and not loc("#storyVN").is_visible():return
            else:page.wait_for_timeout(150)
    expect(loc('#townPop')).to_contain_text('주민')
    loc('#townPop').tap()
    for part in ['레벨에서 구한 사람','되찾은 지역에서 온 사람','밤 행렬에서 구한 사람']:
        expect(loc('#resourceHint')).to_contain_text(part)
    shot('village-folk'); loc('#townPop').tap(); expect(loc('#resourceHint')).to_be_hidden()
    shot('village-alarm')
    assert page.evaluate("""()=>{
      const pop = document.querySelector('#townPop').getBoundingClientRect();
      return pop.height >= 48 && document.querySelector('#raidBand').getBoundingClientRect().top - pop.bottom >= 8;
    }"""), '주민과 경보 터치 영역'
    loc('#raidBand').tap()
    talk('#scrRaid')
    expect(loc('#scrRaid .village-tabs')).to_be_hidden()
    expect(loc('#rdGo')).to_be_in_viewport(ratio=1)
    expect(loc('#rdAuto')).to_be_disabled()
    assert loc('#rdGo').evaluate("""b=>{   // 금색은 표준 3-slice: 높이 56 · 양옆 45, 처리 중에도 그대로
      const ok=()=>{const s=getComputedStyle(b);return s.borderImageSource.includes('button-primary-gold')&&s.borderLeftWidth==='45px'&&s.borderRightWidth==='45px'&&b.offsetHeight===56;};
      const idle=ok();b.disabled=true;const busy=ok();b.disabled=false;return idle&&busy;
    }""")
    shot('night','#scrRaid')
    loc('#rdTabs [data-panel="units"]').tap(); shot('units','#scrRaid')
    loc('#rdTabs [data-panel="facs"]').tap(); shot('facs','#scrRaid')
    wall=loc('#rdBody [data-facility="barricade"] .buy')
    if wall.is_enabled():
        wall.tap()
        expect(loc('#toast.raid-only')).to_be_visible()
        expect(loc('#rdBody [data-facility="barricade"] b')).to_have_text('바리케이드 1단계')
        expect(loc('#rdTabs [data-panel="facs"]')).to_have_attribute('aria-pressed','true')
        shot('facs-built','#scrRaid')
    loc('#rdBack').tap()
    assert not loc('#toast.raid-only').is_visible()
    expect(loc('#raidBand')).to_be_visible()
    # 7번째 밤까지 진행한 마을: 지나간 밤의 분대가 모두 합류해 있고, 고를 분대가 자리보다 많다
    page.evaluate(more,[22,70])
    helpers['home'](page)
    shot('village-late')
    loc('#raidBand').tap()
    expect(loc('#rdAutoOdds')).to_contain_text('막을 확률')
    shot('late-night','#scrRaid')
    expect(loc('#rdBody .rd-good [data-state="wait"]')).to_have_text('정찰조 대기')
    tops=[]   # 탭을 바꿔도 탭 줄은 제자리, 목록과 자동 방어 사이는 8px
    for panel in ['units','facs','night']:
        loc(f'#rdTabs [data-panel="{panel}"]').tap(); tops.append(loc('#rdTabs').bounding_box()['y'])
        assert loc('#rdAuto').evaluate("b=>b.getBoundingClientRect().top-document.querySelector('#rdScroll').getBoundingClientRect().bottom")>=8
    assert max(tops)-min(tops)<1,tops
    for key in ['guard','gear','folk']:
        loc(f'#scrRaid .raid-readiness [data-about="{key}"]').tap(); expect(loc('#resourceHint')).to_be_visible()
    shot('late-folk'); loc('#rdTitle').tap(); expect(loc('#resourceHint')).to_be_hidden()
    loc('#rdTabs [data-panel="units"]').tap()
    leaders=loc('#rdBody .rd-lead')
    if leaders.count()>1:
        leader = leaders.last
        leader.tap()
        expect(leader).to_have_attribute('aria-pressed','true')
        detail=loc('.rd-lead-skill')
        expect(detail).to_contain_text(leader.inner_text().strip()+' Lv')
        expect(detail).to_be_in_viewport(ratio=1)
        shot('leader','#scrRaid')
    picks=loc('#rdBody .rd-pick')
    expect(loc('#rdBody .rd-pick[aria-pressed="true"]')).to_have_count(2)
    picks.first.scroll_into_view_if_needed()
    assert picks.first.evaluate("""b=>{
      // 출전 체크는 이름 줄에 있고, 대장 목록을 지나 분대가 보이면 구매 버튼과 겹치지 않는다
      const r=b.getBoundingClientRect(),view=document.querySelector('#rdScroll').getBoundingClientRect(),buy=b.parentElement.querySelector('.buy').getBoundingClientRect();
      return r.height>=48 && r.bottom<=view.bottom && r.bottom<=buy.top+1;
    }""")
    expect(loc('#rdBody .rd-slots')).to_contain_text('출전 2/2')
    picks.first.tap(); page.wait_for_timeout(500)
    expect(loc('#rdBody .rd-pick[aria-pressed="true"]')).to_have_count(1)
    expect(loc('#rdBody .rd-slots')).to_contain_text('출전 1/2')
    shot('late-units','#scrRaid')
    loc('#rdTabs [data-panel="facs"]').tap()
    for _ in range(12):
        buy=loc('#rdBody [data-section="facs"] .buy:enabled').first
        if not buy.count():break
        buy.tap(); page.wait_for_timeout(450); talk('#scrRaid')
    page.wait_for_timeout(2400)
    talk('#scrRaid')
    expect(loc('#storyVN')).to_be_hidden()
    shot('late-facs','#scrRaid')
    # 경보가 없는 마을: 이기거나 질 때까지 자동 방어를 누르고, 막으면 마을 화면으로
    for _ in range(12):
        if not loc('#rdAuto').is_enabled():break
        loc('#rdAuto').tap(); expect(loc('#scrRaidRes')).to_be_visible(); page.wait_for_timeout(300)
        assert page.evaluate("""()=>{
          const guard = document.querySelector('#rrGuard'), town = document.querySelector('#rrTown');
          const a = getComputedStyle(guard), b = getComputedStyle(town);
          return a.borderImageSource.includes('button-compact-navy') &&
            a.borderImageSource === b.borderImageSource && guard.offsetHeight === town.offsetHeight && a.fontSize === b.fontSize &&
            (document.querySelector('#rrAgain').hidden || getComputedStyle(document.querySelector('#rrAgain')).borderImageSource.includes('button-primary-gold'));
        }"""), '방어 결과의 주 버튼과 보조 버튼'
        if loc('#rrTitle.won').count():break
        shot('auto-lost'); loc('#rrAgain').tap(); page.wait_for_timeout(300)
    expect(loc('#scrRaidRes')).to_be_visible()
    shot('auto-result')
    if not loc('#rrTitle.won').count():return
    expect(loc('#rrBody')).to_contain_text('감시탑 설계도를 얻었어요')   # 자동으로 막아도 그 밤의 설계도
    loc('#rrTown').tap(); page.wait_for_timeout(900)
    talk('#scrTown'); page.wait_for_timeout(900); talk('#scrTown')
    page.evaluate("()=>{document.querySelector('#scrNotice').hidden=true}")   # 한꺼번에 지나온 레벨의 해금 안내
    loc('#townFacilityList [data-group="operations"]').tap(); page.wait_for_timeout(300)
    loc('[data-village-tab="guard"]:visible').tap()
    expect(loc('#rdActions')).to_be_hidden()
    expect(loc('#rdTabs [data-panel="night"]')).to_be_hidden()
    shot('calm','#scrRaid')
    assert not errors,errors

helpers['run'](check)
