"""L15 actual product sortie, victory settlement and first village. Only L1–14
are primed using the existing owner fixture; L15 uses the real UI and BR bot.
No candidate injection, no fabricated L15 settlement, no product test hook."""
import os
import re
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
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox","--disable-dev-shm-usage"])
    width = int(os.getenv("BT_SPRITE_WIDTH", "390"))
    height = int(os.getenv("BT_SPRITE_HEIGHT", "844"))
    context = browser.new_context(viewport={"width":width,"height":height},is_mobile=True,has_touch=True,device_scale_factor=2,service_workers="block",reduced_motion="reduce")
    page = context.new_page()
    page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
    page.route(base+"dev/ux-r/test-prime",lambda r:r.fulfill(body="<html></html>",content_type="text/html"))
    page.clock.install()
    errors=[]
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.goto(base+"dev/ux-r/test-prime")
    page.evaluate(prime,14)
    page.goto(base,wait_until="domcontentloaded")
    page.wait_for_function("window.__squad?.mode==='landing'",timeout=60000)
    assert page.evaluate("window.__squad.data.maxL")==15
    assert page.evaluate("!window.__squad.app.game().scene.history.dawn1_1")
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
    def run_battle(milliseconds):
        page.clock.run_for(milliseconds)
        guide = page.locator("#guideOk")
        if guide.is_visible():
            page.clock.run_for(300)
            guide.tap(timeout=2000)
        if page.locator("#scrResult").is_visible():
            assert page.locator("#resTitle").inner_text() == "승리!", page.locator("#resTitle").inner_text()

    # Run Chromium's animation frames through the existing BR bot; do not inject combat state.
    for _ in range(220):
        if page.evaluate("window.__squad.state?.boss?.def==='bboss:desert-king'"): break
        run_battle(1000)

    page.wait_for_function("window.__squad.state?.boss?.def==='bboss:desert-king' && window.__squad.info.pixelGridDrawn.includes('bg3_px_boss_named_desert_king')",timeout=180000)
    shot("king")
    for _ in range(180):
        if page.locator("#scrResult").is_visible(): break
        run_battle(500)
    expect(page.locator("#scrResult")).to_be_visible(timeout=15000)
    expect(page.locator("#resTitle")).to_have_text("승리!")
    expect(page.locator("#resPrimary")).to_have_text("마을로")
    assert page.evaluate("window.__squad.data.maxL")==16
    expect(page.locator("#resRewards [data-icon=coins] b")).to_have_text(re.compile(r"^\+\d+"))
    expect(page.locator("#resStars .on").first).to_be_visible()
    expect(page.locator("#resPrimary")).to_be_in_viewport(ratio=1)
    shot("victory")
    saved = page.evaluate("JSON.stringify(__squad.app.game())")
    page.locator("#resDetails summary").tap()
    expect(page.locator("#resStats")).to_be_visible()
    assert page.evaluate("JSON.stringify(__squad.app.game())") == saved
    page.locator("#resScroll").evaluate("el => el.scrollTop=el.scrollHeight")
    expect(page.locator("#resPrimary")).to_be_in_viewport(ratio=1)
    page.locator("#resPrimary").tap()
    advance_until("#scrTown[data-static-village]")
    expect(page.locator("#townWorld")).to_be_visible()
    assert page.evaluate("""() => {const h=window.__squad.app.game().scene.history.dawn1_1;return !!(h?.read||h?.skipped);}""")
    assert page.locator("#townFacilityList button").evaluate_all("els=>els.map(el=>el.dataset.group)")==["operations","training","social"]
    menu = page.locator("#townFacilityList")
    first, second, last = [menu.locator("button").nth(i).bounding_box() for i in range(3)]
    assert all(b and b["x"] >= 0 and b["x"] + b["width"] <= width + .5 for b in (first, second, last))
    # SSD7 uses three equal buttons in one row.
    assert first["x"] + first["width"] <= second["x"] and second["x"] + second["width"] <= last["x"]
    assert all(abs(b["y"]-first["y"]) <= .5 and abs(b["width"]-first["width"]) <= .5 for b in (second,last))
    assert page.evaluate("document.documentElement.scrollWidth") <= width
    shot("settled-village")
    advance_until('[data-group="training"]')
    page.locator('[data-group="training"]').tap()
    expect(page.locator("#scrHero")).to_be_visible()
    page.locator('#scrHero [data-village-tab="upg"]').tap()
    expect(page.locator("#scrUpg")).to_be_visible()
    page.locator("#upgBack").tap()
    advance_until('[data-group="social"]')
    page.locator('[data-group="social"]').tap()
    expect(page.locator("#scrSocial")).to_be_visible()
    page.locator('#scrSocial [data-back="title"]').tap()
    advance_until('[data-group="operations"]')
    page.locator('[data-group="operations"]').tap()
    expect(page.locator("#scrLevels")).to_be_visible()
    expect(page.locator("#btnRoll")).to_have_count(0)
    expect(page.locator("#btnTownDecor")).to_have_count(0)
    assert not errors,errors
    print("BT-D actual product L15 victory, first settlement and village PASS",flush=True)
    context.close()
    browser.close()
