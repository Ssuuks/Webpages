"""L15 actual product sortie, victory settlement and first village. Only L1–14
are primed using the existing owner fixture; L15 uses the real UI and BR bot.
No candidate injection, no fabricated L15 settlement, no product test hook."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

base = os.getenv("SQUAD_URL", "http://127.0.0.1:8060/squad/").rstrip("/") + "/"
out = Path(os.getenv("BT_SPRITE_REVIEW_DIR", "bt-sprite-review"))
out.mkdir(parents=True, exist_ok=True)
prime = """async (last=1) => {
  const {bootProductApp}=await import('/squad/assets/app/product.js');
  const {sceneNow}=await import('/squad/assets/app/commands.js');
  const {pendingAcquisitions}=await import('/squad/assets/br.js');
  const {campaignFacts,campaignCtx,battleActive}=await import('/squad/tests/ar-a01/fixtures.mjs');
  const app=await bootProductApp({locks:null,Channel:null});
  const ok=r=>{if(!r.ok)throw Error(JSON.stringify(r));};
  for(let L=1;L<=last;L++){
    const runId='ux-review-l'+L;
    ok(await app.dispatch({type:'run.launch',runId,source:'campaign',mode:'campaign',
      active:battleActive(runId),day:{expectedDay:app.game().village.town.day}}));
    ok(await app.settle({runId,source:'campaign',payload:{type:'campaign',facts:campaignFacts(runId,{L}),ctx:campaignCtx}}));
  }
  ok(await app.dispatch({type:'scene.enqueue',where:{kind:'after'}}));
  for(let i=0;i<200;i++){
    const id=sceneNow(app.catalog,app.game()).nextId;
    if(!id)break;
    const sessionId='ux-review-prime-'+i;
    ok(await app.dispatch({type:'owner',owner:'N01',command:{type:'start-scene',id,sessionId}}));
    ok(await app.dispatch({type:'scene.finish',id,sessionId,read:false}));
    const route=app.game().app.sceneRoute;
    if(route)ok(await app.dispatch({type:'scene.route.ack',id:route.id}));
  }
  if(last>=15&&!app.game().scene.history.dawn1_1?.skipped)throw Error('settlement missing');
  const continuation=app.game().app.sceneRoute;
  if(continuation)ok(await app.dispatch({type:'scene.route.ack',id:continuation.id}));
  for(const {token} of pendingAcquisitions(app.view()))
    ok(await app.dispatch({type:'owner',owner:'N03',command:{type:'ack-acquisition',token,chooseLead:false}}));
  ok(await app.dispatch({type:'owner',owner:'M02',command:{type:'set-lead',id:'mate:mungchi'}}));
}"""

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--no-sandbox"])
    context = browser.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True,device_scale_factor=2,service_workers="block",reduced_motion="reduce")
    page = context.new_page()
    page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
    page.route(base+"dev/ux-r/test-prime",lambda r:r.fulfill(body="<html></html>",content_type="text/html"))
    errors=[]
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.goto(base+"dev/ux-r/test-prime")
    page.evaluate(prime,14)
    page.goto(base,wait_until="domcontentloaded")
    page.wait_for_function("window.__squad?.mode==='landing'",timeout=60000)
    assert page.evaluate("window.__squad.data.maxL")==15
    expect(page.locator("#scrTown")).to_be_hidden()
    def shot(name):
        page.screenshot(path=str(out/f"product-l15-{name}.png"),animations="disabled")
    allowed={"난이도가 새로 맞춰졌어요":"알겠어요","마을과 이야기가 생겼어요":"알겠어요","1회차 엔딩":"확인","진행을 지키는 방법":"다음에"}
    def advance_until(selector, *, accept_play=False):
        for _ in range(240):
            if page.locator("#scrNotice").is_visible():
                title=page.locator("#noticeTitle").inner_text()
                assert title in allowed, title
                page.locator("#scrNotice").get_by_role("button",name=allowed[title],exact=True).tap(timeout=3000)
            elif page.locator("#scrStory").is_visible():
                vn=page.locator("#storyVN")
                if vn.is_visible():
                    page.keyboard.press("Escape")
                    page.wait_for_timeout(250)
                    if vn.is_visible():
                        button=vn.get_by_role("button",name="건너뛰기",exact=False)
                        if button.count() and button.first.is_visible():
                            button.first.tap(timeout=2000)
                        else:
                            page.keyboard.press("Enter")
                elif page.locator("#storySkip").is_visible():
                    page.locator("#storySkip").tap(timeout=2000)
                else:
                    page.locator("#storyBox").tap(timeout=2000)
            elif page.locator("#scrJoin").is_visible():
                for btn in ("#joinSkip","#joinMotionContinue","#joinConfirm"):
                    loc=page.locator(btn)
                    if loc.is_visible() and loc.is_enabled():
                        loc.tap(timeout=2000)
                        break
            elif accept_play and page.evaluate("window.__squad?.mode === 'play'"):
                return "play"
            elif page.locator(selector).is_visible():
                return "selector"
            page.wait_for_timeout(250)
        raise AssertionError(("route did not reach",selector,page.evaluate("window.__squad?.mode")))
    advance_until("#landingPlay")
    page.locator("#landingPlay").tap()
    advance_until("#levelGrid .lv.cur")
    shot("pre-village")
    # Enable the existing BR bot before the sortie: normal cards without a
    # quest auto-launch, while quest cards require a ready button tap.
    page.evaluate("window.__squad.auto=true")
    page.locator("#levelGrid .lv.cur").tap()
    route = advance_until("#scrCard #cardGo:not(.off)", accept_play=True)
    if route == "selector":
        expect(page.locator("#cardL")).to_have_text("15")
        page.locator("#cardGo").tap()
    page.wait_for_function("window.__squad?.mode === 'play'", timeout=60000)
    expect(page.locator("#hudL")).to_have_text("15")
    print(f"BT-D L15 actual sortie via {route}", flush=True)
    page.wait_for_function("window.__squad.state?.boss?.def==='bboss:desert-king' && window.__squad.hd.baked.includes('bboss:desert-king')",timeout=180000)
    shot("king")
    expect(page.locator("#scrResult")).to_be_visible(timeout=240000)
    expect(page.locator("#resTitle")).to_have_text("승리!")
    expect(page.locator("#resPrimary")).to_have_text("마을로")
    assert page.evaluate("window.__squad.data.maxL")==16
    shot("victory")
    page.locator("#resPrimary").tap()
    advance_until("#scrTown[data-static-village]")
    expect(page.locator("#townWorld")).to_be_visible()
    assert page.evaluate("""() => {const h=window.__squad.app.game().scene.history.dawn1_1;return !!(h?.read||h?.skipped);}""")
    assert page.locator("#townFacilityList button").evaluate_all("els=>els.map(el=>el.dataset.group)")==["operations","training","social","administration"]
    shot("settled-village")
    assert not errors,errors
    print("BT-D actual product L15 victory, first settlement and village PASS",flush=True)
    context.close()
    browser.close()
