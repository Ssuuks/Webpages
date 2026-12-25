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
    "1장 엔딩": "확인",
    "비상!": "확인",
    "새로 열렸어요!": "확인",
    "진행을 지키는 방법": "다음에",
}

def settle(page):
    quiet = 0   # 안내는 앞 안내를 닫은 뒤 늦게 이어서 뜰 수 있다
    while quiet < 4:
        page.wait_for_timeout(400)
        if not page.locator("#scrNotice").is_visible():
            quiet += 1
            continue
        quiet = 0
        title = page.locator("#noticeTitle").inner_text().replace("\u00a0", " ")
        page.locator("#scrNotice").get_by_role("button", name=notices[title], exact=True).tap()

def home(page):
    page.goto(base, wait_until="domcontentloaded")
    page.wait_for_function("window.__squad?.mode === 'landing'")
    page.locator("#landingPlay").tap()
    expect(page.locator("#scrTown[data-static-village]")).to_be_visible()
    settle(page)

def run(scenario):
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_EXECUTABLE"), args=["--no-sandbox"])
        sizes = [(320, 568), (360, 640), (390, 844)] + ([(960, 844)] if scenario.__name__ == 'bottom_home' else [])
        for width, height in sizes:
            context = browser.new_context(viewport={"width": width, "height": height}, is_mobile=width < 520,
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
      const {newsBand} = await import('/squad/assets/village.js');
      return newsBand(__squad.data.town.news.at(-2));
    }""")
    assert next_news
    # ×는 지우지 않고 본 것으로만 표시한다. 띠는 다음으로 새 소식을 보인다.
    close.tap()
    page.wait_for_function("(__squad.data.town.newsSeen || []).length === 1")
    assert page.evaluate("__squad.data.town.news.length") == count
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

def primed(page):
    more = (prime.replace("async (last=1) =>", "async ([first,last]) =>", 1)
                 .replace("for(let L=1;", "for(let L=first;", 1)
                 .replace("if(last>=15&&", "if(first===1&&last>=15&&", 1))
    page.evaluate(prime, 15)
    page.evaluate(more, [16, 21])
    home(page)
    page.wait_for_timeout(700)

KINDS = "__squad.data.town.news.map(n => n.k)"
ROUTED = "__squad.data.town.news.length && __squad.data.town.news.every(n => ['bond','quest','send','lab'].includes(n.k))"

def news_list(page):
    """목록을 열면 갈 곳 없는 소식만 지워진다. 갈 곳이 있는 소식은 띠와 점에 남는다."""
    primed(page)
    opener, sheet = page.locator("#townNewsOpen"), page.locator("#scrNotice")
    box = opener.bounding_box()
    assert box["height"] >= 48 and page.locator("#townNewsClose").bounding_box()["height"] >= 48, box
    assert "bond" in page.evaluate(KINDS)
    opener.tap()
    expect(sheet).to_be_visible()
    expect(page.locator("#noticeTitle")).to_have_text("마을 소식")
    expect(page.locator("#noticeRows")).not_to_contain_text("꾸미기")
    assert sheet.evaluate("""s => {
      const list=s.querySelector('.ssd-scroll'), sheet=s.querySelector('.sheet').getBoundingClientRect();
      return sheet.top>=0 && sheet.bottom<=innerHeight && list.scrollWidth<=list.clientWidth+1 &&
        list.parentElement.classList.contains('has-scroll')===(list.scrollHeight>list.clientHeight+1);
    }""")
    page.wait_for_function(ROUTED)
    row = page.locator('#noticeRows button[data-news="bond"]').first
    name = row.locator("b").inner_text().split(" · ")[0]
    row.tap()
    expect(page.locator("#scrSocial")).to_be_visible()
    expect(page.locator("#campScene h3")).to_have_text(name)
    page.locator("#scrSocial [data-back]").tap()
    settle(page)
    expect(page.locator("#townNews")).to_be_visible()

def news_back(page):
    """뒤로 가기로 닫아도 같다."""
    primed(page)
    page.locator("#townNewsOpen").tap()
    page.wait_for_function(ROUTED)
    page.evaluate("history.back()")
    expect(page.locator("#scrNotice")).to_be_hidden()
    expect(page.locator("#scrTown")).to_be_visible()
    expect(page.locator("#townNews")).to_be_visible()

def alert_path(page):
    """아래 줄 → 이름 옆 → 이야기 줄로 점이 이어지고, 들어가기만 해서는 꺼지지 않는다. 이야기를 보면 그 동료의 점과 소식이 사라진다."""
    primed(page)
    bonds = "__squad.data.town.news.filter(n => n.k === 'bond').map(n => n.id)"
    before = page.evaluate(bonds)
    event = '.alert-mark[data-alert="event"]'
    expect(page.locator(f'#townFacilityList [data-group="social"] {event}')).to_have_count(1)
    page.locator('#townFacilityList [data-group="social"]').tap()
    page.wait_for_timeout(400)
    assert page.evaluate(bonds) == before
    expect(page.locator(f'#scrSocial [data-nav-group="social"] {event}')).to_have_count(1)
    ready = None
    for mate in before:
        face = page.locator(f'#campRoster [data-mate="{mate}"]')
        if not face.count():
            page.locator("#campRoster .camp-page").last.tap()
        face.tap()
        story = page.locator("#socialBody [data-bond]").filter(has=page.locator(event)).first
        if story.count():
            ready = mate
            break
        # 밤 행렬 등으로 지금 볼 수 없으면 까닭을 적고 점을 찍지 않는다.
        expect(page.locator('#socialBody [data-bond="1"] span')).not_to_have_text("이야기 보기")
    assert ready, before
    expect(page.locator(f'#campRoster [data-mate="{ready}"] .camp-name {event}')).to_have_count(1)
    story.tap()
    page.locator('#storyVN [data-vn="skip"]').tap()
    page.wait_for_function(f"!{bonds}.includes('{ready}')")
    expect(page.locator(f"#socialBody [data-bond] {event}")).to_have_count(0)

def bottom_home(page):
    """아래 줄의 홈은 어느 화면에서든 마을로. 타이틀은 톱니 메뉴에서."""
    primed(page)
    town = page.locator("#townFacilityList")
    assert town.locator("button").all_inner_texts() == ["마을", "작전본부", "훈련소", "모닥불"]
    expect(town.locator('[aria-current="page"]')).to_have_text("마을")
    def geometry(nav):
        return [nav.bounding_box()] + [item.bounding_box() for item in nav.locator("button, .village-group-icon").all()]
    home_geometry = geometry(town)
    for group in ("operations", "training", "social"):
        town.locator(f'[data-nav-group="{group}"]').tap()
        nav = page.locator(".screen:not([hidden]):not([inert]) .village-groups")
        assert nav.locator("button").all_inner_texts() == ["마을", "작전본부", "훈련소", "모닥불"]
        for a, b in zip(home_geometry, geometry(nav)):
            assert all(abs(a[k] - b[k]) <= 1 for k in ("x", "y", "width", "height")), (group, a, b)
        box = nav.locator('[data-nav-group="home"]').bounding_box()
        assert box["width"] >= 48 and box["height"] >= 48
        nav.locator('[data-nav-group="home"]').tap()
        settle(page)
        expect(town).to_be_visible()
        expect(nav).to_have_count(1)   # 홈의 아래 줄도 같은 부품이다
    page.locator("#btnTownMenu").tap()
    page.locator("#btnLanding").tap()
    expect(page.locator("#scrLanding")).to_be_visible()
    page.locator("#landingPlay").tap()
    expect(page.locator("#scrTown[data-static-village]")).to_be_visible()

for check in ((bottom_home,) if os.getenv("UXP_BOTTOM_NAV_ONLY") else (scenario, news_list, news_back, alert_path, bottom_home)):
    run(check)
