"""Exercise the first raid and both preparation screens without buying or settling."""
from pathlib import Path
from runpy import run_path
import os
from playwright.sync_api import expect
helpers=run_path(str(Path(__file__).with_name('training-detail-smoke.py')))

def check(page):
    prime=helpers['prime']
    more=(prime.replace('async (last=1) =>','async ([first,last]) =>',1)
          .replace('for(let L=1;', 'for(let L=first;',1)
          .replace('if(last>=15&&','if(first===1&&last>=15&&',1))
    page.evaluate(prime,15)
    page.evaluate(more,[16,21])
    helpers['home'](page)
    loc=page.locator
    def tap(sel):
        loc(sel).tap(timeout=4500)
    def shot(screen,name):
        page.wait_for_timeout(220)
        if os.getenv('RESULT_SHOTS'):
            page.screenshot(path=f"{os.environ['RESULT_SHOTS']}/{name}-{page.viewport_size['width']}.png")
        assert loc(screen+' .sheet').evaluate("""el=>{
          const sc=el.querySelector('.ssd-scroll');
          return sc.clientHeight>95 && sc.scrollWidth<=sc.clientWidth+1 && el.scrollHeight<=el.clientHeight+1 &&
            el.scrollWidth<=el.clientWidth+1 && sc.parentElement.classList.contains('has-scroll')===(sc.scrollHeight>sc.clientHeight+1);
        }"""),name
    tap('#raidBand')
    for _ in range(70):
        if loc('#scrRaid').is_visible():break
        nxt=loc('#storyVN [data-vn="next"]').first
        if nxt.is_visible():nxt.tap()
        else:page.wait_for_timeout(150)
    expect(loc('#scrRaid')).to_be_visible()
    state="JSON.stringify([__squad.data.coins,__squad.data.parts,__squad.data.guard,__squad.data.fort,__squad.data.raid])"
    before=page.evaluate(state)
    shot('#scrRaid','briefing')
    tap('#rdConsBox summary')
    loc('#rdConsBox').evaluate('el=>el.scrollIntoView({block:"start"})')
    tap('#rdCons button:first-child')
    expect(loc('#rdConsN')).to_have_text('1/3 선택')
    shot('#scrRaid','consumables')
    tap('#rdConsBox summary')
    tap('#rdIntel summary')
    loc('#rdScroll').evaluate('el=>el.scrollTop=el.scrollHeight')
    page.wait_for_timeout(150)
    offset=loc('#rdScroll').evaluate('el=>el.scrollTop')
    for key,prefix,screen,panels in [('rdBarracks','gd','#scrGuard',['team','units','kits','plans']),('rdFort','ft','#scrFort',['base','attack'])]:
        tap('#'+key)
        expect(loc(screen+' .village-tabs')).to_be_hidden()
        for panel in panels:
            tap(f'#{prefix}Tabs [data-panel="{panel}"]')
            shot(screen,panel)
            expect(loc(f'#{prefix}Body [data-section="{panel}"]').first).to_be_visible()
            expect(loc('#'+prefix+'Back')).to_be_in_viewport(ratio=1)
        for name in ['coins','parts','stars']:
            button=f'{screen} [data-resource="{name}"]'
            tap(button)
            expect(loc('#resourceHint')).to_be_visible()
            tap(button)
        tap('#'+prefix+'Back')
        expect(loc('#scrRaid')).to_be_visible()
        expect(loc('#rdConsN')).to_have_text('1/3 선택')
        assert abs(loc('#rdScroll').evaluate('el=>el.scrollTop')-offset)<2
    assert page.evaluate(state)==before
    tap('#rdBack')
    tap('#btnTownDefense')
    shot('#scrGuard','town-guard')

    tap('#scrGuard [data-village-tab="fort"]')
    shot('#scrFort','town-fort')
    expect(loc('#ftTabs [data-panel="repair"]')).to_be_hidden()
    assert page.evaluate(state)==before
    # Temporary damage in the isolated test page only. No purchase or repair command.
    tap('#scrFort [data-village-tab="guard"]')
    page.evaluate('''() => {
      const f=__squad.data.fort;
      f.sleep=3; f.scar=['tower']; f.fac.tower=1;
    }''')
    tap('#scrGuard [data-village-tab="fort"]')
    shot('#scrFort','repair-options')
    expect(loc('#ftBody .row2 button')).to_have_count(2)
    expect(loc('#ftTabs [data-panel="repair"]')).to_have_attribute('aria-pressed','true')

helpers['run'](check)
