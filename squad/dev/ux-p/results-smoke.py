"""Presentation fixtures only. The real settlement path runs in ar-bt-sprite/product-village.py."""
import os
import re
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

base = os.getenv("SQUAD_URL", "http://127.0.0.1:8031/squad/").rstrip("/") + "/"
source = (Path(__file__).resolve().parents[2] / "assets/main.js").read_text()
# Append a view driver only in this isolated browser. No command or settlement is invoked.
driver = """
window.previewReady=()=>!hasTags()||data.seenSim>=SIM;
window.previewResult = variant => {
  if(variant==='pause'){
    mode='pause';run={mode:'endless'};
    s=newEndless({seed:42,start:38,fire:0,build:2,unl:3});
    $('pRestart').textContent='여기서 끝내고 새로 시작';
    renderPauseUnits();renderPauseRestart();show('scrPause');pSpMore();
    return;
  }
  const fall={c:1,k:1,how:'direct',breach:2,limit:5,gone:Math.min(3,townPop(data))};
  if(variant==='repair'){
    const broken={id:'barricade',level:1,state:'BROKEN',contribution:{absorbed:4}};
    raidView.finish({phase:'lost',raid:{c:1,k:1,front:true,facilities:[broken]},squad:{n:0}},{start:40},{fall});
    return;
  }
  if(variant.startsWith('raid')){
    raidView.finish({phase:variant==='raid-win'?'won':'lost',raid:{c:1,k:1,front:true},squad:{n:24}},
      {start:40},{coin:170,parts:2,open:[],rec:{},woke:2,fall:variant==='raid-win'?null:fall});
    return;
  }
  if(['pick','rest','rest-relic'].includes(variant)){
    s=newEndless({seed:42,start:38,fire:0,build:2,unl:3});
    s.endless.offer=[{k:'unit',u:'flame'},{k:'gun'},{k:'curse'}];
    if(variant.startsWith('rest')){
      if(variant==='rest-relic'){
        s.endless.seg=6;
        s.endless.offer=RELIC_IDS.slice(0,3).map(r=>({k:'relic',r}));
      }
      restInfo={seg:s.endless.seg,n0:180,add:25,cut:13,T:192,keep:192,coins:45,coin:13,secs:18,lost:5};
      restAck=0;restAt=performance.now();
      $('pickRest').hidden=false;
      $('scrPick').classList.add('rest');
      renderRest();
    }
    mode='pick';renderPick();show('scrPick');
    window.pickCount=0;
    pickActivate=()=>window.pickCount++;
    return;
  }
  const won=variant==='win',endless=variant==='endless';
  mode='result';
  $('scrResult').classList.toggle('lost',!won);
  $('resTitle').toggleAttribute('data-endless',endless);
  $('resTitle').textContent=endless?'침식 수색 끝':won?'승리!':'패배';
  $('resStars').hidden=!won;
  [...$('resStars').children].forEach((el,i)=>el.classList.toggle('on',i<2));
  $('resCause').hidden=won;
  $('resCause').innerHTML='<b>보스를 막지 못했어요</b><span>큰 숫자 게이트를 골라 병력을 늘려 보세요.</span>';
  $('resPrimary').textContent=won?'다음 레벨':endless?'다시 하기':'다시 도전';
  const lines=[['처치','75'],['획득 코인',won?'+170':'+12'],['최대 병력','129명']];
  if(won)lines.push(['남은 병력','98명'],['부품','+5 (대왕 첫 격파)']);
  if(endless)lines.push(['잡은 보스','12 · 최고 기록!'],['부품','+3'],['이정표 첫 보상','부품 +10 · 시작 유물 무료 1번'],['신호','뭉치 +1<br>모루 +1']);
  renderResultStats(lines,{stage:endless?'침식 수색 · 13구간':'1장 · 레벨 15 · 모래 고개',region:0,won,stars:won?2:0,hero:won?'fox':'mungchi'});
  show('scrResult');
};
"""
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'), args=['--no-sandbox'])
    for width,height in [(320,568),(360,640),(390,844)]:
        page = browser.new_page(is_mobile=True, has_touch=True, service_workers='block',
                                reduced_motion='reduce',viewport={'width':width,'height':height})
        errors = []
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.route("**/assets/main.js*", lambda r:r.fulfill(body=source+driver,content_type="text/javascript"))
        page.goto(base,wait_until="domcontentloaded")
        page.wait_for_function("window.previewResult && window.__squad?.mode==='landing' && previewReady()")
        before = page.evaluate("JSON.stringify(__squad.app.game())")
        for variant in ('win','loss','endless','raid-win','raid-loss','repair','rest','rest-relic','pick','pause'):
            page.evaluate("v=>previewResult(v)",variant)
            root = '#scrPause' if variant=='pause' else '#scrRaidRes' if variant.startswith('raid') or variant=='repair' else '#scrPick' if variant in ('rest','rest-relic','pick') else '#scrResult'
            screen = page.locator(root)
            expect(screen).to_be_visible()
            page.wait_for_timeout(450)
            if os.getenv('RESULT_SHOTS'):
                page.screenshot(path=f"{os.environ['RESULT_SHOTS']}/{variant}-{width}.png")
            assert screen.evaluate("""el=>{
              const sc=[...el.querySelectorAll('.ssd-scroll')].find(e=>e.clientHeight);
              return sc.clientHeight>70 && sc.scrollWidth<=sc.clientWidth+1 &&
                sc.parentElement.classList.contains('has-scroll')===(sc.scrollHeight>sc.clientHeight+1) &&
                el.scrollWidth<=el.clientWidth+1 && el.scrollHeight<=el.clientHeight+1;
            }"""), (variant,width,screen.inner_text())
            if root=='#scrResult':
                expect(page.locator('#resRewards [data-icon=coins]')).to_be_in_viewport(ratio=1)
                expect(page.locator('#resPrimary')).to_be_in_viewport(ratio=1)
                assert page.locator('#resPrimary').evaluate("e=>getComputedStyle(e).backgroundColor==='rgba(0, 0, 0, 0)'"), 'gold fallback must not extend outside button art'
                expect(page.locator('#resDetails')).not_to_have_attribute('open','')
                page.locator('#resDetails summary').tap()
                expect(page.locator('#resStats')).to_be_visible()
            elif root=='#scrPause':
                assert page.locator('#pSp .st-grid span').evaluate_all('els=>els.every(el=>el.clientHeight<30)')
                page.locator('#pSp .inv-cell').first.tap()
                expect(page.locator('#infoPop')).to_be_visible()
                page.locator('#infoOk').tap()
                expect(page.locator('#infoPop')).to_be_hidden()
                expect(page.locator('#pSaveQuit')).to_be_in_viewport(ratio=1)
                page.locator('#pSp').evaluate('el=>el.append(...Array.from({length:8},()=>el.firstElementChild.cloneNode(true)))')
                expect(page.locator('.pause-window')).to_have_class(re.compile('has-scroll'))
                fixed=page.locator('#pResume').bounding_box()
                page.locator('#pSp').evaluate('el=>el.scrollTop=el.scrollHeight')
                expect(page.locator('.pause-window')).to_have_class(re.compile('has-before'))
                assert page.locator('#pResume').bounding_box()==fixed
                offset=page.locator('#pSp').evaluate('el=>el.scrollTop')
                page.locator('#pSet').tap()
                expect(page.locator('#setBack')).to_be_in_viewport(ratio=1)
                page.locator('#setBack').tap()
                expect(page.locator('#scrPause')).to_be_visible()
                assert page.locator('#pSp').evaluate('el=>el.scrollTop')==offset
            elif root=='#scrRaidRes':
                if variant=='repair':
                    screen.locator('.raid-contribution[data-role=facilities] summary').tap()
                    expect(screen.locator('.raid-contribution[data-role=facilities] .facility-results')).to_contain_text('파손 (다음 방어전 자동 복구)')
                if variant=='raid-win':
                    for key in ('coins','parts'):
                        expect(page.locator('.raid-rewards .hud-'+key)).to_be_in_viewport(ratio=1)
                    for key in ('rrGuard','rrTown'):
                        expect(page.locator('#'+key)).to_be_in_viewport(ratio=1)
                    assert page.evaluate("getComputedStyle(rrGuard).borderImageSource === getComputedStyle(rrTown).borderImageSource")
                else:
                    for key in ('rrAgain','rrAccept'):
                        expect(page.locator('#'+key)).to_be_in_viewport(ratio=1)
                    expect(page.locator('#rrTown')).to_be_hidden()
            elif variant.startswith('rest'):
                expect(page.locator('#restOk')).to_contain_text('유물' if variant=='rest-relic' else '카드')
                if variant=='rest':
                    expect(page.locator('.rest-window')).not_to_have_class(re.compile('has-scroll'))
                expect(page.locator('#restTotal')).to_contain_text('192명')
                expect(page.locator('#restRows')).to_contain_text('+58')
                expect(page.locator('#restOk')).to_be_in_viewport(ratio=1)
                page.locator('#restLore').evaluate('el=>el.textContent=el.textContent.repeat(40)')
                expect(page.locator('.rest-window')).to_have_class(re.compile('has-scroll'))
                fixed = page.locator('#restTotal').bounding_box()
                page.locator('#restScroll').evaluate('el=>el.scrollTop=el.scrollHeight')
                expect(page.locator('.rest-window')).to_have_class(re.compile('has-before'))
                assert page.locator('#restTotal').bounding_box()==fixed
                page.wait_for_timeout(100)
                page.locator('#restOk').tap()
                expect(page.locator('#pickRest')).to_be_hidden()
                expect(page.locator('#pickList .pick-card')).to_have_count(3)
                assert page.evaluate('window.pickCount')==0
            else:
                expect(page.locator('#hudLiveStatus')).to_be_hidden()
                expect(page.locator('#btnPause')).to_be_visible()
                cards = page.locator('#pickList .pick-card')
                expect(cards).to_have_count(3)
                assert len({card.bounding_box()['height'] for card in cards.all()})==1
                assert cards.first.bounding_box()['height'] <= 92
                assert page.locator('#pickNext .boss-pats').evaluate('el=>el.getBoundingClientRect().top-document.getElementById("pickTitle").getBoundingClientRect().bottom>20')
                for card in cards.all():
                    info = card.locator('..').locator('.pick-info')
                    icon = info.locator('.pick-ic').bounding_box()
                    hit = info.bounding_box()
                    assert hit['x']+hit['width']<=card.bounding_box()['x']
                    body = card.locator('.pick-body').bounding_box()
                    assert icon['width'] >= 42 and body['x']-icon['x']-icon['width'] >= 17
                expect(cards.nth(1).locator('.pick-heading')).to_contain_text('최대 ★')
                expect(cards.first.locator('.pick-det')).to_contain_text('위력')
                assert cards.first.locator('.pick-det').evaluate('el=>el.scrollHeight<=el.clientHeight+1')
                expect(cards.last.locator('.pick-cost')).to_be_visible()
                assert cards.evaluate_all('els=>els.every(el=>el.scrollHeight<=el.clientHeight+1)')
                page.locator('#pickList .pick-info').first.tap()
                expect(page.locator('#scrNotice')).to_be_visible()
                page.keyboard.press('1')
                assert page.evaluate('window.pickCount') == 0
                page.locator('#noticeBtns button').first.tap()
                # Long offers keep the header and reroll fixed; dragging within one card never commits it.
                page.locator('#pickList').evaluate("el=>el.append(...[...el.children].flatMap(c=>[c.cloneNode(true),c.cloneNode(true)]))")
                expect(page.locator('#scrPick .pick-window')).to_have_class(re.compile('has-scroll'))
                start = cards.first.bounding_box()
                x,y = start['x']+90,start['y']+20
                page.mouse.move(x,y)
                page.mouse.down()
                page.mouse.move(x,y+20)
                page.mouse.up()
                assert page.evaluate('window.pickCount') == 0
                cards.first.tap()
                assert page.evaluate('window.pickCount') == 1
                fixed = page.locator('#pickTitle').bounding_box()
                page.locator('#pickScroll').evaluate("el=>el.scrollTop=el.scrollHeight")
                assert page.locator('#pickTitle').bounding_box()==fixed
                expect(page.locator('#pickReroll')).to_be_in_viewport(ratio=1)
            diff = page.evaluate("""prev=>Object.keys(__squad.app.game()).filter(k=>JSON.stringify(__squad.app.game()[k])!==JSON.stringify(JSON.parse(prev)[k]))""",before)
            assert not diff,(variant,diff)
        assert not errors, errors
        print('PASS',width,height,flush=True)
        page.close()
