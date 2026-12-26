"""QA: pre-settlement return and captain count in non-destructive backup preview."""
import os,re
from pathlib import Path
from playwright.sync_api import TimeoutError as PlaywrightTimeoutError, expect,sync_playwright
base=os.getenv("UX_PRODUCT_URL","http://127.0.0.1:8072/squad/").rstrip("/")+"/"
prime=re.search(r'prime = """(.*?)"""',(Path(__file__).parent.parent/"ux-r"/"mobile-review.py").read_text(),re.S).group(1)
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_EXECUTABLE"),args=["--no-sandbox"])
    for width,height in [(390,844),(320,568),(360,640)]:
        ctx=br.new_context(viewport={"width":width,"height":height},is_mobile=True,has_touch=True,service_workers="block",reduced_motion="reduce")
        page=ctx.new_page(); errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.route("**/*",lambda route:route.continue_() if route.request.url.startswith(base) else route.abort())
        fixture=base+"dev/ux-r/test-prime"
        page.route(fixture,lambda route:route.fulfill(body="<!doctype html>",content_type="text/html"))
        page.goto(fixture);page.evaluate(prime,9)
        page.goto(base,wait_until="domcontentloaded")
        page.wait_for_function("window.__squad?.mode === 'landing'",timeout=60000)
        expect(page.locator("#landingPlay")).to_be_visible(timeout=15000)
        notice=page.locator("#scrNotice")
        allowed_notices={
            "난이도가 새로 맞춰졌어요":"알겠어요",
            "마을과 이야기가 생겼어요":"알겠어요",
            "1장 엔딩":"확인",
            "진행을 지키는 방법":"다음에",
        }
        def dismiss_notice():
            if not notice.is_visible():return False
            title=page.locator("#noticeTitle").inner_text()
            assert title in allowed_notices, f"Unexpected QA notice: {title}"
            notice.get_by_role("button",name=allowed_notices[title],exact=True).tap(timeout=5000)
            expect(notice).to_be_hidden()
            return True
        def tap(sel):
            for _ in range(8):
                dismiss_notice()
                try:
                    page.locator(sel).tap(timeout=1800)
                    return
                except PlaywrightTimeoutError:
                    if not notice.is_visible():raise
            raise AssertionError("Notices never settled: "+sel)
        tap("#landingSave");tap("#bkMake")
        expect(page.locator("#bkCode")).to_have_value(re.compile(r"^SQD2\."),timeout=15000)
        code=page.locator("#bkCode").input_value()
        tap("#bkBack");tap("#bkEnter");page.locator("#bkInput").fill(code);tap("#bkCheck")
        expect(page.locator("#bkCompare")).to_be_visible(timeout=5000)
        row=page.locator("#bkRows tr").filter(has_text="대장")
        counts=row.locator("td").all_text_contents()[1:]
        print(f"{width}: backup counts={counts}",flush=True)
        if os.getenv("BASELINE")!="1":assert counts==["2","2"],counts
        if os.getenv("SHOTS"):page.screenshot(path=f"{os.environ['SHOTS']}/{width}x{height}-qa-backup.png",animations="disabled")
        tap("#bkBack");tap("#setBack");tap("#landingPlay")
        for _ in range(8):
            if not dismiss_notice():break
        expect(page.locator("#scrLevels")).to_be_visible()
        page.locator("#levelGrid .lv").nth(9).tap()
        for _ in range(50):
            if dismiss_notice():continue
            if page.locator("#cardQuestBack").is_visible():break
            nxt=page.locator('#storyVN [data-vn="next"]').first
            if nxt.is_visible():nxt.tap()
            else:page.wait_for_timeout(100)
        tap("#cardQuestBack")
        expect(page.locator("#scrLevels")).to_be_visible()
        label=page.locator("#levelsBack").inner_text()
        if os.getenv("SHOTS"):page.screenshot(path=f"{os.environ['SHOTS']}/{width}x{height}-qa-region.png",animations="disabled")
        tap("#levelsBack")
        if os.getenv("BASELINE")!="1":expect(page.locator("#scrLanding")).to_be_visible(timeout=5000)
        landing=page.locator("#scrLanding").is_visible()
        print(f"{width}: count={counts}, label={label}, lands={landing}, errors={errors}",flush=True)
        if os.getenv("BASELINE")!="1":
            assert counts==["2","2"],counts
            assert label=="타이틀로" and landing,(label,landing)
            assert not errors,errors
        ctx.close()
    br.close()
