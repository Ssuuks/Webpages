import os
import re
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

base = os.environ.get("UXP_AFTER_URL", "http://127.0.0.1:8024/squad/").rstrip("/") + "/"
source = Path(__file__).parent.parent / "ux-r" / "mobile-review.py"
prime = re.search(r'prime = """(.*?)"""', source.read_text(encoding="utf-8"), re.S).group(1)
fixture_url = base + "dev/ux-r/test-prime"
notices = {
    "난이도가 새로 맞춰졌어요": "알겠어요",
    "마을과 이야기가 생겼어요": "알겠어요",
    "1회차 엔딩": "확인",
    "진행을 지키는 방법": "다음에",
}

def home(page):
    page.goto(base, wait_until="domcontentloaded")
    page.wait_for_function("window.__squad?.mode === 'landing'")
    page.locator("#landingPlay").tap()
    expect(page.locator("#scrTown[data-static-village]")).to_be_visible()
    for _ in range(6):
        if not page.locator("#scrNotice").is_visible():
            break
        title = page.locator("#noticeTitle").inner_text()
        page.locator("#scrNotice").get_by_role("button", name=notices[title], exact=True).tap()
        page.wait_for_timeout(900)

def run(scenario):
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_EXECUTABLE"), args=["--no-sandbox"])
        for width, height in [(320, 568), (360, 640), (390, 844)]:
            context = browser.new_context(viewport={"width": width, "height": height}, is_mobile=True,
                                          has_touch=True, service_workers="block", reduced_motion="reduce")
            page = context.new_page()
            errors = []
            page.on("pageerror", lambda err: errors.append(str(err)))
            page.route(fixture_url, lambda route: route.fulfill(body="<!doctype html>", content_type="text/html"))
            page.goto(fixture_url)
            scenario(page)
            assert not errors, errors
            context.close()
            print(f"PASS: {width}×{height}", flush=True)

def scenario(page):
    more = (prime.replace("async (last=1) =>", "async ([first,last]) =>", 1)
                 .replace("for(let L=1;", "for(let L=first;", 1)
                 .replace("if(last>=15&&", "if(first===1&&last>=15&&", 1))
    page.evaluate(prime, 15)
    page.evaluate(more, [16, 21])
    raid = page.locator("#raidBand")
    news = page.locator("#townNews")
    close = page.locator("#townNewsClose")
    for _ in range(4):
        home(page)
        page.wait_for_timeout(700)
        if raid.is_visible() and news.is_visible():
            break
    expect(raid).to_be_visible()
    assert page.evaluate("__squad.data.town.news.length") >= 2
    expect(news).to_be_visible()
    a, b = raid.bounding_box(), news.bounding_box()
    assert a["y"] + a["height"] <= b["y"], (a, b)
    raid.tap(trial=True)
    count = page.evaluate("__squad.data.town.news.length")
    assert count > 0
    next_news = page.evaluate("""async () => {
      const {newsText} = await import('/squad/assets/village.js');
      return newsText(__squad.data.town.news[1]);
    }""")
    assert next_news
    close.tap()
    page.wait_for_function("count => __squad.data.town.news.length === count - 1", arg=count)
    expect(page.locator("#townNewsText")).to_have_text(next_news)
    expect(raid).to_be_visible()
    raid.tap()
    for _ in range(30):
        if page.locator("#scrRaid").is_visible():
            break
        next_cut = page.locator('#storyVN [data-vn="next"]')
        if next_cut.is_visible():
            next_cut.tap()
        else:
            page.wait_for_timeout(150)
    expect(page.locator("#scrRaid")).to_be_visible()

run(scenario)
