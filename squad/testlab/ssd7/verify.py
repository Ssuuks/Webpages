"""Run with Playwright and a local HTTP server at the repository root."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys, shutil

out = Path(sys.argv[1] if len(sys.argv)>1 else '/tmp/ssd7')
base = 'http://127.0.0.1:8167/squad/testlab/ssd7/'
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(has_touch=True, reduced_motion='reduce')
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('response',lambda r: errors.append(r.url) if r.status>=400 else None)
    page.on('requestfailed',lambda r: errors.append(r.url+' '+r.failure) if 'ABORTED' not in r.failure else None)
    page.set_default_timeout(6000)
    page.goto(base+'#lab')
    keys = page.locator('[data-do^="demo:"]').evaluate_all("els=>els.map(el=>el.dataset.do.slice(5))")
    assert len(keys)>=36,errors
    def show(k, url=base):
        page.goto(url+'#'+k)
        page.wait_for_function("!!document.querySelector('.shell')")
        page.wait_for_timeout(100)
        page.evaluate('document.fonts.ready')
    for width,height in [(390,844),(320,568),(360,640)]:
        page.set_viewport_size(dict(width=width,height=height))
        folder = out/str(width)
        folder.mkdir(parents=True,exist_ok=True)
        for k in keys+['lab']:
            show(k)
            checks = page.evaluate("""() => {
              const bad=[]
              for(const el of document.querySelectorAll('.shell, .scroll, .rail, dialog[open],button')){
                const r=el.getBoundingClientRect()
                if(!r.width)continue
                if(el.scrollWidth>el.clientWidth+1 || el.matches('.shell') && el.scrollHeight>el.clientHeight+1 ||
                  el.matches('button') && (r.width<47.99 || r.height<47.99))
                  bad.push([el.dataset.do||el.className,r.width,r.height,el.scrollWidth,el.scrollHeight])
              }
              for(const img of document.images) if(img.complete&&!img.naturalWidth)bad.push(img.src)
              return bad
            }""")
            if checks: errors.append((width,k,checks))
            page.screenshot(path=folder/(k+'.png'))
        print(width,len(keys)+1,errors,flush=True)
        show('weapons')
        rects=[]
        for i in range(4):
            page.locator(f'dialog [data-do="gearTab:{i}"]').tap()
            rects.append([page.locator(sel).bounding_box() for sel in ('dialog','#sheetTitle','dialog .primary')])
            assert page.locator('dialog .primary').evaluate("el=>getComputedStyle(el).position!=='static'")
        assert all(r==rects[0] for r in rects),rects
        show('end')
        page.locator('nav [data-do="camp"]').tap()
        for i in range(3):
            assert page.locator('.camp').evaluate('el=>el.scrollHeight<=el.clientHeight && el.scrollWidth<=el.clientWidth')
            page.get_by_label('다음 동료').tap()
        print(width,'정비 고정 · 모닥불 3쪽 OK',flush=True)
    page.set_viewport_size(dict(width=390,height=844))
    for k in ['title','home','train','camp','fight','win','gear','vn']:
        show(k,base.replace('ssd7','ssd6'))
        page.screenshot(path=out/('before-'+k+'.png'))
    routes = {
      'home':'gear gearTab:1 ammo:1 close launch fight skill pause continue finish return advance advance advance advance log memory rewatch skip leave',
      'early':'train tab:1 select:1 lead train tab:1 upgrade tab:2 up:0 home levels level:16 home',
      'camp':'select:1 talk advance select:0 question answer:1 advance advance home log memory pairScene advance advance past replay history close skip leave log home',
      'title':'settings title backup generate close intro skip leave finish return joined level:2 fight pause stop resume',
      'map':'level:15 fight finish return settled',
      'save':'saved drop close launch replaceGo fight pause settings pause continue',
      'pending':'resume return skip leave',
      'raid':'brief supply supplySet:1 defbattle pause continue finish return',
      'defense':'defTab:1 facility:1 defbattle finish return',
      'end':'radio radioItem:0 close home train tab:1 support supportSet:1 close select:8 detail trainBack lead launch fight skill',
      'expedition':'gear gearTab:3 gun:1 close endless pause provisions pack:1 continue finish card:0',
      'boss':'pause loss retry finish return',
      'cycle':'menu research extra:1 close lab demo:camp',
      'settings':'toggle:0 log settings backup import mock close',
    }
    routes.update({
      'join':'detail trainBack joined',
      'summary':'leaderDetail trainBack gear close tab:2 up:0 tab:0',
      'call':'call radioItem:1 give:0 close radioItem:2 resonate:0 radioItem:2 close radioItem:3 buy',
      'dispatch':'send:1 home menu quest extra:0 close level:1 fight',
      'guard':'recruit defTab:1 facility:0 build:0',
      'research':'extra:0 choose:0 lab demo:early',
      'detail':'motion trainBack',
    })
    page.set_viewport_size(dict(width=320,height=568))
    for start,steps in routes.items():
        show(start)
        for key in steps.split():
            selector='[data-do="'+key+'"]'
            selector='dialog '+selector if page.locator('dialog[open]').count() else '#view '+selector
            page.locator(selector).first.tap()
        print(start,'OK',flush=True)
    show('fight')
    page.wait_for_function('''() => {
      const canvas = document.querySelector('#squad canvas')
      return canvas && canvas.getContext('2d').getImageData(0,0,66,66).data.some(n=>n>0)
    }''')
    page.mouse.move(160,310)
    page.mouse.down()
    page.mouse.move(110,310,steps=5)
    page.mouse.up()
    assert page.locator('#squad').evaluate("el=>el.style.left")=='34.375%'
    for state,expected in [('early',0),('home',1),('end',2)]:
        show(state)
        assert page.locator('[data-do="defense"],[data-do="radio"]').count()==expected
    for index in range(9):
        show('late')
        page.locator(f'[data-do="select:{index}"]').tap()
        page.locator('[data-do="detail"]').tap()
        page.locator('.reveal').wait_for()
        page.locator('[data-do="trainBack"]').first.tap()
        show('home')
    print('드래그 · 도트 · 해금 · 영웅 9명 상세 OK',flush=True)
    browser.close()
assert not errors,errors
