"""UX-R review: actual product boot and touch navigation in isolated Chromium contexts.

Fixtures: one previous victory and first settlement via existing A01 owners. No product
test hooks, fake DOM, or persistent user saves. Screenshots go to UX_REVIEW_DIR.
"""
import os
import re
from pathlib import Path
from playwright.sync_api import TimeoutError as PlaywrightTimeoutError, expect, sync_playwright
from late_save import BOOT_NOTICES, LATE

base = os.getenv("UX_PRODUCT_URL", "http://127.0.0.1:8024/squad/")
out = Path(os.getenv("UX_REVIEW_DIR", "ux-r-review"))
out.mkdir(parents=True, exist_ok=True)

prime = """async (last=1) => {
  const {bootProductApp}=await import('/squad/assets/app/product.js');
  const {sceneNow}=await import('/squad/assets/app/commands.js');
  const {pendingAcquisitions}=await import('/squad/assets/br.js');
  const {campaignFacts,campaignCtx,battleActive}=await import('/squad/tests/ar-a01/fixtures.mjs');
  const app=await bootProductApp({locks:null,Channel:null});
  const ok=r=>{if(!r.ok)throw Error(JSON.stringify(r));};
  async function finishAfter(level){
    ok(await app.dispatch({type:'scene.enqueue',where:{kind:'after'}}));
    for(let i=0;i<200;i++){
      const id=sceneNow(app.catalog,app.game()).nextId;
      if(!id)break;
      const sessionId='ux-review-prime-'+level+'-'+i;
      ok(await app.dispatch({type:'owner',owner:'N01',command:{type:'start-scene',id,sessionId}}));
      ok(await app.dispatch({type:'scene.finish',id,sessionId,read:false}));
      const route=app.game().app.sceneRoute;
      if(route)ok(await app.dispatch({type:'scene.route.ack',id:route.id}));
    }
  }
  for(let L=1;L<=last;L++){
    const runId='ux-review-l'+L;
    ok(await app.dispatch({type:'run.launch',runId,source:'campaign',mode:'campaign',
      active:battleActive(runId),day:{expectedDay:app.game().village.town.day}}));
    ok(await app.settle({runId,source:'campaign',payload:{type:'campaign',facts:campaignFacts(runId,{L}),ctx:campaignCtx}}));
    if(L===15&&last>15)await finishAfter(L);
  }
  await finishAfter(last);
  if(last>=15&&!app.game().scene.history.dawn1_1?.skipped)throw Error('settlement missing');
  const continuation=app.game().app.sceneRoute;
  if(continuation)ok(await app.dispatch({type:'scene.route.ack',id:continuation.id}));
  for(const {token} of pendingAcquisitions(app.view()))
    ok(await app.dispatch({type:'owner',owner:'N03',command:{type:'ack-acquisition',token,chooseLead:false}}));
  ok(await app.dispatch({type:'owner',owner:'M02',command:{type:'set-lead',id:'mate:mungchi'}}));
}"""

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_EXECUTABLE"), args=["--no-sandbox"])
    for width,height in [(390,844),(360,640),(320,568)]:
        context = browser.new_context(viewport={"width":width,"height":height},
                                      device_scale_factor=2,is_mobile=True,has_touch=True,
                                      service_workers="block",reduced_motion="reduce")
        page = context.new_page()
        page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
        page.route(base+"dev/ux-r/test-prime",lambda r:r.fulfill(body="<html></html>",content_type="text/html"))
        errors=[]
        page.on("pageerror",lambda exc:errors.append(str(exc)))
        page.goto(base+"dev/ux-r/test-prime")
        page.evaluate(prime,1)
        page.goto(base,wait_until="domcontentloaded")
        page.wait_for_function("window.__squad?.mode === 'landing'")
        expect(page.locator("#scrLanding")).to_be_visible()
        expect(page.locator("#scrLanding h1")).to_have_count(0)
        expect(page.locator("#landingPlay")).to_be_visible()
        assert page.evaluate("window.__squad.data.maxL")==2
        page.wait_for_function("Array.from(document.styleSheets).some(s=>s.href?.endsWith('/assets/ux-r.css'))")
        page.evaluate("document.fonts.ready")
        # The landing art includes the logo; its entire aspect ratio must fit.
        assert page.evaluate("""async () => {
          const el=document.querySelector('#scrLanding'), css=getComputedStyle(el);
          const url=css.backgroundImage.match(/url\(["']?([^"')]+)["']?\)/)?.[1];
          if(!url || !url.endsWith('/ux-r-title-mungchi-v01.webp'))return false;
          const img=new Image(); img.src=url; await img.decode();
          const scale=Math.min(el.clientWidth/img.naturalWidth,el.clientHeight/img.naturalHeight);
          return css.backgroundSize.split(',').at(-1).trim()==='contain' &&
            img.naturalWidth===864 && img.naturalHeight===1536 &&
            img.naturalWidth*scale<=el.clientWidth && img.naturalHeight*scale<=el.clientHeight;
        }""")
        expect(page.locator("#scrTown")).to_be_hidden()
        expect(page.locator("#townWorld")).to_be_hidden()
        def shot(name):
            safe_name = re.sub(r"[^A-Za-z0-9._-]+", "-", name).strip("-")
            page.screenshot(path=str(out/f"{width}x{height}-{safe_name}.png"),animations="disabled")
        # A progressed fixture may show a normal existing boot notice. Use its
        # real button, not forced clicks or mutation of the product DOM.
        allowed_notices = {
            "난이도가 새로 맞춰졌어요": "알겠어요",
            "마을과 이야기가 생겼어요": "알겠어요",
            "1장 엔딩": "확인",
            "진행을 지키는 방법": "다음에",
        }
        notice = page.locator("#scrNotice")
        def tap(selector, before=None):
            for i in range(8):
                if notice.is_visible():
                    title = page.locator("#noticeTitle").inner_text()
                    assert title in allowed_notices, f"Unexpected boot notice: {title}"
                    shot(f"boot-notice-{selector.lstrip('#')}-{i}")
                    notice.get_by_role("button", name=allowed_notices[title], exact=True).tap()
                    expect(notice).to_be_hidden()
                try:
                    page.locator(selector).tap(trial=True, timeout=1800)
                    if before:
                        shot(before)
                    page.locator(selector).tap(timeout=1800)
                    return
                except PlaywrightTimeoutError:
                    if not notice.is_visible():
                        raise
            raise AssertionError("Boot notices never settled: " + selector)
        tap("#landingSet", "title")
        expect(page.locator("#scrSet")).to_be_visible()
        tap("#setBack", "settings")
        expect(page.locator("#scrLanding")).to_be_visible()
        tap("#landingSave")
        expect(page.locator("#scrSet[data-save-only]")).to_be_visible()
        tap("#setBack", "save-management")
        expect(page.locator("#scrLanding")).to_be_visible()
        tap("#landingPlay")
        page.wait_for_function("window.__squad?.mode === 'title'")
        expect(page.locator("#scrLevels[data-root]")).to_be_visible()
        expect(page.locator("#scrTown")).to_be_hidden()
        expect(page.locator("#btnPast")).to_be_hidden()
        expect(page.locator("#btnRoll")).to_have_count(0)
        assert page.evaluate("window.__squad.data.maxL")==2
        expect(page.locator("#levelGrid .lv")).to_have_count(2)
        # The sortie roster exposes recruited teammates only, without story links.
        tap("#scrLevels .camp-roster")
        expect(page.locator("#scrHero")).to_be_visible()
        expect(page.locator("#heroList .hero-pick")).to_have_count(1)
        expect(page.locator("#heroList .hero-pick")).to_contain_text("뭉치")
        expect(page.locator("#heroDetail .mate-bond")).to_have_count(0)
        # With reduced motion the detail shows the whole approved still, not the old atlas crop.
        pic = page.locator("#heroDetail .formation-face--detail img:not(.formation-face-motion)")
        expect(pic).to_be_visible()
        assert pic.evaluate("""async im => {
          const {VN_STILLS}=await import('/squad/assets/vn-pose.js');
          const frame=im.parentElement.getBoundingClientRect(), box=im.getBoundingClientRect();
          const css=getComputedStyle(im);
          return im.currentSrc===new URL(VN_STILLS.mungchi,document.baseURI).href &&
            im.complete && im.naturalWidth>0 && im.naturalHeight>0 &&
            css.objectFit==='contain' && css.transform==='none' &&
            Math.abs(box.width-frame.width)<1 && Math.abs(box.height-frame.height)<1;
        }""")
        tap("#heroBack")
        expect(page.locator("#scrLevels")).to_be_visible()
        # Exercise the real sortie entry; an authored VN/join may precede the card.
        tap("#levelGrid .lv.cur", "sortie")
        page.wait_for_function("['scrCard','scrStory','scrJoin'].some(id=>!document.getElementById(id).hidden)")
        if page.locator("#scrCard").is_visible():
            expect(page.locator("#cardL")).to_have_text("2")
            shot("pre-sortie")
        elif page.locator("#scrStory").is_visible():
            shot("sortie-story")
        else:
            shot("sortie-join")
        assert not errors, errors
        print(f"{width}x{height}: actual landing/settings/save management/sortie, existing owner fixture, no page errors")
        context.close()
    # Clean saves: the same Play tap opens the first VN, then starts L1.
    # Observe DOM mutations so even a one-frame map flash fails this check.
    for width,height in [(390,844),(360,640),(320,568)]:
        context = browser.new_context(viewport={"width":width,"height":height},
                                      is_mobile=True,has_touch=True,service_workers="block")
        page = context.new_page()
        page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
        errors = []
        page.on("pageerror",lambda exc:errors.append(str(exc)))
        page.goto(base,wait_until="domcontentloaded")
        page.wait_for_function("window.__squad?.mode === 'landing'")
        page.evaluate("""() => {
          const map = document.getElementById('scrLevels');
          window.__mapShown = !map.hidden;
          new MutationObserver(records => {
            if (!map.hidden || records.some(r => r.oldValue === null)) window.__mapShown = true;
          }).observe(map,{attributes:true,attributeFilter:['hidden'],attributeOldValue:true});
        }""")
        page.locator("#landingPlay").tap()
        vn = page.locator("#storyVN")
        expect(vn).to_be_visible()
        expect(vn).to_contain_text("서른아홉")
        if width == 320:
            for _ in range(24):
                if not vn.is_visible():
                    break
                vn.locator('[data-vn="next"]').tap()
        else:
            vn.locator('[data-vn="skip"]').tap()
        expect(vn).to_be_hidden()
        page.wait_for_function("window.__squad?.mode === 'play'")
        assert page.evaluate("window.__squad.app.active()?.payload?.L") == 1
        assert page.evaluate("window.__mapShown") is False
        assert not errors, errors
        page.screenshot(path=str(out/f"{width}x{height}-fresh-l1.png"),animations="disabled")
        context.close()
        print(f"{width}x{height}: start → first story → L1, no map flash")

    # Functional village smoke: existing owners settle the first 15 stages and
    # finish the authored scene; the real product renders the unlocked menus.
    width,height=360,640
    context = browser.new_context(viewport={"width":width,"height":height},
                                  device_scale_factor=2,is_mobile=True,has_touch=True,
                                  service_workers="block",reduced_motion="reduce")
    page = context.new_page()
    page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
    page.route(base+"dev/ux-r/test-prime",lambda r:r.fulfill(body="<html></html>",content_type="text/html"))
    errors=[]
    page.on("pageerror",lambda exc:errors.append(str(exc)))
    page.goto(base+"dev/ux-r/test-prime")
    page.evaluate(prime,15)
    page.goto(base,wait_until="domcontentloaded")
    page.wait_for_function("window.__squad?.mode === 'landing'")
    notice = page.locator("#scrNotice")
    tap("#landingPlay")
    page.wait_for_function("window.__squad?.mode === 'title'")
    expect(page.locator("#scrTown[data-static-village]")).to_be_visible()
    expect(page.locator("#townWorld")).to_be_visible()
    assert page.evaluate("window.__squad.data.maxL")==16
    assert page.locator("#townFacilityList button").evaluate_all("els=>els.map(el=>el.dataset.group)")==["home","operations","training","social"]
    expect(page.locator("#townOverview")).to_have_count(0)
    # The village smoke uses a new page/context after closing the title fixtures.
    notice = page.locator("#scrNotice")
    tap('[data-group="training"]', "village")
    expect(page.locator("#scrHero")).to_be_visible()
    tap('#scrHero [data-village-tab="upg"]')
    expect(page.locator("#scrUpg")).to_be_visible()
    # No special ammo opens in chapter 1 (user decision): the tab must not exist yet.
    # The unlocked tab itself is exercised on the after-ending save below.
    expect(page.locator('#scrUpg [data-village-tab="ammo"]')).to_have_count(0)
    expect(page.locator("#upgAmmoBox")).to_be_hidden()
    expect(page.locator("#scrUpg").get_by_role("button", name="시작 병력")).to_be_visible()
    tap("#upgBack")
    expect(page.locator("#townFacilityList")).to_be_visible()
    tap('[data-group="social"]')
    expect(page.locator("#scrSocial")).to_be_visible()
    expect(page.locator('#scrSocial #socialHeading')).to_have_text('모닥불')
    expect(page.locator('#campScene .mate-bond')).to_be_visible()
    tap('#scrSocial [data-back="title"]')
    expect(page.locator('#townFacilityList [data-group="administration"]')).to_have_count(0)
    expect(page.locator("#scrDeco")).to_be_hidden()
    expect(page.locator("#decoSlots")).to_have_count(0)
    # Returning to town replays the skipped after-scene from the fixture.
    # The open VN is expected over the town screen; finish it with the real
    # next button before entering the operations center.
    vn = page.locator("#storyVN")
    try:
        vn.wait_for(state="visible", timeout=1600)
    except PlaywrightTimeoutError:
        pass
    if vn.is_visible():
        assert "주민 둘이 남은 목재를 두고 실랑이했다." in vn.inner_text()
        expect(page.locator("#scrTown[data-static-village]")).to_be_visible()
        expect(page.locator("#scrLevels")).to_be_hidden()
        for _ in range(80):
            if not vn.is_visible():
                break
            page.locator('#storyVN [data-vn="next"]').tap()
        expect(vn).to_be_hidden()
        page.wait_for_function("window.__squad?.mode === 'title'")
    tap('[data-group="operations"]')
    expect(page.locator("#scrLevels")).to_be_visible()
    # The level number and the nested rest label use separate type scales.
    rest = page.locator("#levelGrid .lv.tag-rest")
    for w,h in [(390,844),(360,640),(320,568)]:
        page.set_viewport_size({"width": w, "height": h})
        cards = rest.evaluate_all("""cards => cards.map(card => {
          const number = card.querySelector(':scope > b'), badge = card.querySelector('.tagb.tag-rest');
          const range = new Range();
          range.selectNodeContents(number);
          const n = range.getBoundingClientRect(), b = badge.getBoundingClientRect();
          return {level:number.textContent, label:badge.textContent, access:card.getAttribute('aria-label'),
            overlap:n.left < b.right && b.left < n.right && n.top < b.bottom && b.top < n.bottom,
            tappable:!card.disabled && card.getBoundingClientRect().width >= 44 &&
              card.getBoundingClientRect().height >= 44};
        })""")
        assert {'6','11'} <= {c['level'] for c in cards}, cards
        assert all(c['label']=='쉼' and '쉼' in c['access'] and not c['overlap'] and c['tappable']
                   for c in cards), (w, cards)
        page.screenshot(path=str(out/f"{w}x{h}-map-rest-badge.png"),animations="disabled")
    page.set_viewport_size({"width": width, "height": height})
    expect(page.locator('#scrLevels [data-village-tab="past"]')).to_have_count(0)
    tap('#levelsBack')
    expect(page.locator("#scrTown")).to_be_visible()
    tap('#btnTownLog')
    expect(page.locator("#scrPast")).to_be_visible()
    assert not errors, errors
    print("360x640: real settled village, menu unlock and training/collection navigation")
    context.close()
    # The chapter 1 ending opens the first special ammo. Same product menus, on a save that
    # really reached it (same fixture as the UX-P late capture), so the tab is still tapped.
    context = browser.new_context(viewport={"width":width,"height":height},
                                  device_scale_factor=2,is_mobile=True,has_touch=True,
                                  service_workers="block",reduced_motion="reduce")
    page = context.new_page()
    page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
    page.route(base+"dev/ux-r/test-prime",lambda r:r.fulfill(body="<html></html>",content_type="text/html"))
    errors=[]
    page.on("pageerror",lambda exc:errors.append(str(exc)))
    page.goto(base+"dev/ux-r/test-prime")
    page.evaluate(LATE,115)
    page.goto(base,wait_until="domcontentloaded")
    page.wait_for_function("window.__squad?.mode === 'landing'")
    page.locator("#landingPlay").tap()
    notice = page.locator("#scrNotice")
    vn = page.locator("#storyVN")
    training = page.locator('#townFacilityList [data-group="training"]')
    for _ in range(200):
        if notice.is_visible():
            title = page.locator("#noticeTitle").inner_text()
            assert title in BOOT_NOTICES, f"Unexpected late notice: {title}"
            notice.get_by_role("button", name=BOOT_NOTICES[title], exact=True).tap()
        elif vn.is_visible():
            vn.locator('[data-vn="next"]').tap()
        elif training.is_visible():
            try:
                training.tap(timeout=1800)
                break
            except PlaywrightTimeoutError:
                pass
        page.wait_for_timeout(100)
    expect(page.locator("#scrHero")).to_be_visible()
    page.locator('#scrHero [data-village-tab="upg"]').tap()
    expect(page.locator("#scrUpg")).to_be_visible()
    page.locator('#scrUpg [data-village-tab="ammo"]').tap()
    expect(page.locator("#upgAmmoBox")).to_be_visible()
    expect(page.locator("#upgList")).to_be_hidden()
    expect(page.locator("#scrUpg").get_by_role("button", name="시작 병력")).to_have_count(0)
    page.screenshot(path=str(out/f"{width}x{height}-ammo-unlocked.png"),animations="disabled")
    assert not errors, errors
    print("360x640: chapter 1 ending opens the ammo tab")
    context.close()
    # Fresh profiles, not the pre-cleared fixture above. Reproduce the P1
    # race on the actual browser UI in one event turn, then use real touch
    # on the VN controls. Reload uses the same browser IndexedDB.
    for width,height,scenario in [(390,844,"rapid"),(360,640,"normal"),(320,568,"reload")]:
        context = browser.new_context(viewport={"width":width,"height":height},
                                      device_scale_factor=2,is_mobile=True,has_touch=True,
                                      service_workers="block",reduced_motion="reduce")
        page = context.new_page()
        page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
        errors=[]
        page.on("pageerror",lambda exc:errors.append(str(exc)))
        page.goto(base,wait_until="domcontentloaded")
        page.wait_for_function("window.__squad?.mode === 'landing'",timeout=60000)
        assert page.evaluate("window.__squad.data.maxL") == 1

        def no_battle():
            assert page.evaluate("""() => {
              const s=window.__squad;
              return !s.app.active() && !['card','play'].includes(s.mode);
            }"""), "battle/card before prologue completion"

        def fast_entry():
            # Synchronous click dispatch, deliberately earlier than the 600ms
            # prompt. Real DOM listeners, not a debug startLevel call.
            assert page.evaluate("""() => {
              const start=document.querySelector('#landingPlay');
              for(let i=0;i<6;i++){
                start.click();
                const s=window.__squad;
                if(!document.querySelector('#scrLevels').hidden || s.app.active() || ['card','play'].includes(s.mode))return false;
              }
              return true;
            }"""), "repeated Start activated the map or battle before the prologue"

        if scenario=="normal":
            page.locator("#landingPlay").tap()
        else:
            fast_entry()
        page.wait_for_function("window.__squad.app.game().app.sceneSession?.occurrenceId==='prologue'")
        vn=page.locator("#storyVN")
        expect(vn).to_be_visible(timeout=15000)
        no_battle()
        page.screenshot(path=str(out/f"{width}x{height}-first-prologue.png"),animations="disabled")
        if scenario=="reload":
            # Advance one short prologue line and wait for the persisted scene
            # plus the real button's acknowledgement before reloading.
            next_beat = vn.locator('[data-vn="next"]')
            next_beat.tap()
            page.wait_for_function("window.__squad.app.game().app.sceneSession?.cursor === 1")
            expect(next_beat).to_be_enabled()
            saved=page.evaluate("""() => {
              const a=window.__squad.app.game().app.sceneSession;
              return {sessionId:a.sessionId,cursor:a.cursor};
            }""")
            page.reload(wait_until="domcontentloaded")
            page.wait_for_function("window.__squad?.mode === 'landing'",timeout=60000)
            fast_entry()
            expect(vn).to_be_visible(timeout=15000)
            assert page.evaluate("""() => {
              const a=window.__squad.app.game().app.sceneSession;
              return {sessionId:a.sessionId,cursor:a.cursor};
            }""")==saved
            no_battle()
        if scenario=="normal":
            for _ in range(150):
                # N01 may hide the shell while committing the last beat.
                # Wait for the actual completion or a clickable next beat,
                # not an element that has already been destroyed.
                page.wait_for_function("""() => {
                  if(window.__squad.app.game().scene.history.prologue)return true;
                  const b=document.querySelector('#storyVN [data-vn=next]');
                  return !!b && !b.disabled && b.getClientRects().length>0;
                }""")
                if page.evaluate("!!window.__squad.app.game().scene.history.prologue"):
                    break
                no_battle()
                try:
                    vn.locator('[data-vn="next"]').tap(timeout=3000)
                except PlaywrightTimeoutError:
                    if not page.evaluate("!!window.__squad.app.game().scene.history.prologue"):
                        raise
            else:
                raise AssertionError("prologue did not finish")
        else:
            vn.locator('[data-vn="skip"]').tap()
        page.wait_for_function("""() => {
          const g=window.__squad.app.game();
          return !!g.scene.history.prologue && !g.app.sceneSession && !g.app.sceneRoute;
        }""",timeout=30000)
        result=page.evaluate("window.__squad.app.game().scene.history.prologue")
        assert result["read"]==(scenario=="normal") and result["skipped"]==(scenario!="normal")
        page.wait_for_function("window.__squad.mode==='play' && window.__squad.app.active()?.kind==='battle'",timeout=60000)
        assert page.evaluate("window.__squad.data.town.day")==1
        assert page.evaluate("window.__squad.app.active()?.payload?.L")==1
        expect(page.locator("#scrLevels")).to_be_hidden()
        assert not errors,errors
        print(f"{width}x{height}: fresh first sortie {scenario} PASS; durable prologue before L1")
        context.close()
    browser.close()
