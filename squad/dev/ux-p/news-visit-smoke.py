"""어느 단추로 들어가든 그 화면의 소식만 읽음이 된다. 먼저 `node dev/ux-p/c02-prime.mjs DIR`로 저장을 만든다.

연구 소식은 6단계 연구를 고른 원정에서만 나오므로, 저장을 만드는 빈 화면에서만 마을 명령이 소식을 하나 더 내게 한다.
제품 화면은 실제 코드 그대로 연다."""
from pathlib import Path
import os, sys
from playwright.sync_api import expect, sync_playwright

base = os.environ.get("UXP_AFTER_URL", "http://127.0.0.1:8024/squad/").rstrip("/") + "/"
root = Path(__file__).resolve().parents[2]
backup = (Path(sys.argv[1]) / "stage-90.json").read_text()
seed = (root / "assets/domain/village.js").read_text(encoding="utf-8")
mark = "case 'boot-village':"
assert seed.count(mark) == 1
seed = seed.replace(mark, mark + "news.push({k:'lab',coin:12,sig:0},{k:'send',id:'bori',to:0,coin:5,sig:1,parts:0,deco:''},{k:'quest',L:1});")
left = "[...new Set(__squad.data.town.news.map(n => n.k))].filter(k => ['lab','send','quest'].includes(k)).sort().join()"

def settle(page):
    quiet = 0
    while quiet < 6:
        page.wait_for_timeout(150)
        for sel in ("#scrNotice button:visible", '#storyVN [data-vn="skip"]:visible', "#joinSkip:visible", "#joinMotionContinue:visible", "#joinConfirm:visible"):
            if page.locator(sel).count():
                page.locator(sel).last.tap()
                quiet = 0
                break
        else:
            quiet += 1

def tab(page, name):
    page.locator(f'.screen:not([hidden]):not([inert]) [data-village-tab="{name}"]').tap()

def board_to_lab(page):
    page.locator('#townFacilityList [data-group="operations"]').tap()
    tab(page, "quests")
    page.wait_for_function(f"{left} === 'lab,send'")
    page.locator("#fieldQuestLab").tap()
    expect(page.locator("#scrLab")).to_be_visible()
    page.wait_for_function(f"{left} === 'send'")

def by_tabs(page):
    page.locator('#townFacilityList [data-group="training"]').tap()
    assert page.evaluate(left) == "lab,quest,send"
    tab(page, "lab")
    page.wait_for_function(f"{left} === 'quest,send'")
    page.locator('#scrLab [data-nav-group="operations"]').tap()
    assert page.evaluate(left) == "quest,send"
    tab(page, "pet")
    page.wait_for_function(f"{left} === 'quest'")

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_EXECUTABLE"), args=["--no-sandbox"])
    for check in (board_to_lab, by_tabs):
        for width, height in [(320, 568), (360, 640), (390, 844)]:
            context = browser.new_context(viewport={"width": width, "height": height}, is_mobile=True,
                                          has_touch=True, service_workers="block", reduced_motion="reduce")
            page = context.new_page()
            page.set_default_timeout(8000)
            errors = []
            page.on("pageerror", lambda err: errors.append(str(err)))
            blank, village = base + "dev/ux-p/prime", "**/assets/domain/village.js"
            page.route(blank, lambda r: r.fulfill(body="<!doctype html>", content_type="text/html"))
            page.route(village, lambda r: r.fulfill(body=seed, content_type="text/javascript"))
            page.goto(blank)
            page.evaluate("""async backup => {
              const {bootProductApp} = await import('/squad/assets/app/product.js');
              const app = await bootProductApp({locks: null, Channel: null});
              for (const r of [await app.restoreBackup(backup), await app.dispatch({type: 'app.boot'})])
                if (!r.ok) throw Error(JSON.stringify(r));
            }""", backup)
            page.unroute(village)
            page.goto(base, wait_until="domcontentloaded")
            page.wait_for_function("window.__squad?.mode === 'landing'", timeout=30000)
            page.locator("#landingPlay").tap()
            settle(page)
            expect(page.locator("#scrTown[data-static-village]")).to_be_visible()
            assert page.evaluate(left) == "lab,quest,send", page.evaluate("JSON.stringify(__squad.data.town.news)")
            check(page)
            assert not errors, errors
            context.close()
            print(f"PASS: {check.__name__} {width}×{height}", flush=True)
