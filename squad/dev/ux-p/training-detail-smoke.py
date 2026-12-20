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
        page.wait_for_timeout(200)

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
    page.evaluate(prime.replace("set-lead',id:'mate:mungchi", "set-lead',id:'mate:fox"), 15)
    home(page)
    page.locator('#townFacilityList [data-group="training"]').tap()
    expect(page.locator('#scrHero [data-village-tab="status"][aria-current="page"]')).to_be_visible()
    page.locator('#scrHero .ssd-item').filter(has_text='상세').first.tap()
    hero = page.locator("#scrHero")
    expect(hero.locator('[data-village-tab="hero"][aria-current="page"]')).to_be_visible()
    expect(hero.get_by_role("button", name=re.compile("상세 닫기"))).to_be_visible()
    notes = hero.locator(".ssd-abilities")
    for text in ["P01–P02", "새 무한", "45% 감소", "5% 확률로 추가 피해", "지원일 때", "공격력 +13.5%"]:
        expect(notes).to_contain_text(text)
    expect(notes).not_to_contain_text("병사를 안 잃어요")
    hero.get_by_role("button", name=re.compile("상세 닫기")).tap()
    expect(notes).to_have_count(0)

run(scenario)
