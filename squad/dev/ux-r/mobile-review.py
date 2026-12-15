"""UX-R review: actual product boot and touch navigation in isolated Chromium contexts.

Fixture: one previous campaign victory via the existing A01 owners. No product
test hooks, fake DOM, or persistent user saves. Screenshots go to UX_REVIEW_DIR.
"""
import os
from pathlib import Path
from playwright.sync_api import TimeoutError as PlaywrightTimeoutError, expect, sync_playwright

base = os.getenv("UX_PRODUCT_URL", "http://127.0.0.1:8024/squad/")
out = Path(os.getenv("UX_REVIEW_DIR", "ux-r-review"))
out.mkdir(parents=True, exist_ok=True)

prime = """async () => {
  const {bootProductApp}=await import('/squad/assets/app/product.js');
  const {sceneNow}=await import('/squad/assets/app/commands.js');
  const {pendingAcquisitions}=await import('/squad/assets/br.js');
  const {campaignFacts,campaignCtx,battleActive}=await import('/squad/tests/ar-a01/fixtures.mjs');
  const app=await bootProductApp({locks:null,Channel:null});
  const ok=r=>{if(!r.ok)throw Error(JSON.stringify(r));};
  const runId='ux-review-l1';
  ok(await app.dispatch({type:'run.launch',runId,source:'campaign',mode:'campaign',
    active:battleActive(runId),day:{expectedDay:app.game().village.town.day}}));
  ok(await app.settle({runId,source:'campaign',payload:{type:'campaign',facts:campaignFacts(runId,{L:1}),ctx:campaignCtx}}));
  ok(await app.dispatch({type:'scene.enqueue',where:{kind:'after'}}));
  for(let i=0;i<20;i++){
    const id=sceneNow(app.catalog,app.game()).nextId;
    if(!id)break;
    const sessionId='ux-review-prime-'+i;
    ok(await app.dispatch({type:'owner',owner:'N01',command:{type:'start-scene',id,sessionId}}));
    ok(await app.dispatch({type:'scene.finish',id,sessionId,read:false}));
  }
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
        page.evaluate(prime)
        page.goto(base,wait_until="domcontentloaded")
        page.wait_for_function("window.__squad?.mode === 'title'")
        expect(page.locator("#scrTown[data-presettle]")).to_be_visible()
        expect(page.locator("#btnPlay")).to_be_visible()
        assert page.evaluate("window.__squad.data.maxL")==2
        assert page.evaluate("document.querySelector('#tLeaderFace').dataset.id")=="mungchi"
        page.wait_for_function("Array.from(document.styleSheets).some(s=>s.href?.endsWith('/assets/ux-r.css'))")
        page.evaluate("document.fonts.ready")
        def shot(name):
            page.screenshot(path=str(out/f"{width}x{height}-{name}.png"),animations="disabled")
        # A progressed fixture may show a normal existing boot notice. Use its
        # real button, not forced clicks or mutation of the product DOM.
        allowed_notices = {
            "난이도가 새로 맞춰졌어요": "알겠어요",
            "마을과 이야기가 생겼어요": "알겠어요",
            "1회차 엔딩": "확인",
            "진행을 지키는 방법": "다음에",
        }
        notice = page.locator("#scrNotice")
        for i in range(6):
            if notice.is_visible():
                title = page.locator("#noticeTitle").inner_text()
                assert title in allowed_notices, f"Unexpected boot notice: {title}"
                shot(f"boot-notice-{i}")
                notice.get_by_role("button", name=allowed_notices[title], exact=True).tap()
                expect(notice).to_be_hidden()
            try:
                # A boot notice may appear after title rendering. Trial checks
                # hit-testing; retry the real touch only for the known popup.
                page.locator("#btnTownMenu").tap(trial=True, timeout=1800)
                shot("title")
                page.locator("#btnTownMenu").tap(timeout=1800)
                break
            except PlaywrightTimeoutError:
                if not notice.is_visible():
                    raise
        else:
            raise AssertionError("Boot notices never settled")
        expect(page.locator("#townMenu")).to_be_visible()
        shot("menu")
        page.locator("#btnSet").tap()
        expect(page.locator("#scrSet")).to_be_visible()
        shot("settings")
        page.locator("#setBack").tap()
        expect(page.locator("#btnPlay")).to_be_visible()
        assert page.evaluate("window.__squad.data.maxL")==2
        assert not errors, errors
        print(f"{width}x{height}: actual title/menu/settings/back, existing owner fixture, no page errors")
        context.close()
    browser.close()
