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
for title, button in re.findall(r'"([^"]+)": "([^"]+)",', (source.parent / "late_save.py").read_text(encoding="utf-8").split("BOOT_NOTICES")[1]):
    notices.setdefault(title, button)

def home(page, query=""):
    page.goto(base + query, wait_until="domcontentloaded")
    page.wait_for_function("window.__squad?.mode === 'landing'")
    page.locator("#landingPlay").tap()
    expect(page.locator("#scrTown[data-static-village]")).to_be_visible()
    quiet = 0   # 안내는 앞 안내를 닫은 뒤 늦게 이어서 뜰 수 있다
    while quiet < 5:
        page.wait_for_timeout(300)
        skip = page.locator('#storyVN [data-vn="skip"]')
        if page.locator("#scrNotice").is_visible():
            title = page.locator("#noticeTitle").inner_text().replace("\u00a0", " ")
            page.locator("#scrNotice").get_by_role("button", name=notices[title], exact=True).tap()
        elif skip.is_visible():
            skip.tap()
        else:
            quiet += 1
            continue
        quiet = 0

def run(scenario, sizes=((320, 568), (360, 640), (390, 844))):
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_EXECUTABLE"), args=["--no-sandbox"])
        for width, height in sizes:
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

def check_resources(page, root):
    hint = page.locator("#resourceHint")
    for key, text in [("coins", "코인"), ("parts", "부품"), ("stars", "별")]:
        trigger = page.locator(f'{root} button[data-resource="{key}"]')
        trigger.tap()
        expect(hint).to_contain_text(text)
        expect(hint).to_be_in_viewport(ratio=1)
        expect(trigger).to_have_attribute("aria-expanded", "true")
    trigger.tap()
    expect(hint).to_be_hidden()
    trigger.tap()
    page.keyboard.press("Escape")
    expect(hint).to_be_hidden()

def scenario(page):
    page.evaluate(prime.replace("set-lead',id:'mate:mungchi", "set-lead',id:'mate:fox"), 15)
    home(page)
    check_resources(page, ".town-res")
    page.locator('#townFacilityList [data-group="training"]').tap()
    expect(page.locator('#scrHero [data-village-tab="status"][aria-current="page"]')).to_be_visible()
    check_resources(page, '#scrHero .ssd-wallet')
    page.locator('#scrHero .ssd-item').filter(has_text='상세').first.tap()
    # 상세와 레벨업은 모닥불의 성장 항목이고, 뒤로는 고르던 편성으로 돌아온다.
    camp, hero = page.locator("#scrSocial"), page.locator("#scrHero")
    growing = camp.locator('#campTabs [aria-pressed="true"]')
    expect(growing).to_have_text("성장")
    expect(camp.locator("#campScene h3")).to_have_text("모루")
    notes = camp.locator(".ssd-abilities")
    for text in ["5처치마다", "−45% → −47.8%", "5% 확률", "지원일 때", "공격력 +13.5%"]:
        expect(notes).to_contain_text(text)
    camp.locator("[data-back]").tap()
    expect(hero.locator('[data-village-tab="status"][aria-current="page"]')).to_be_visible()
    hero.locator('[data-village-tab="hero"]').tap()
    expect(hero.get_by_text("대장 강화")).to_have_count(0)
    hero.locator('.ssd-pick[data-mate="mungchi"]').tap()
    hero.get_by_role("button", name=re.compile("상세 · 레벨업")).tap()
    before = page.evaluate("[__squad.data.coins, __squad.data.heroes.lv.mungchi]")
    up = camp.locator("#socialBody .ssd-item")
    expect(up).to_contain_text("Lv1 → 2")
    up.tap()
    expect(up).to_contain_text("Lv2 → 3")
    after = page.evaluate("[__squad.data.coins, __squad.data.heroes.lv.mungchi]")
    assert after[1] == before[1] + 1 and after[0] < before[0], (before, after)
    expect(camp.locator('[data-resource="coins"] b')).to_have_text(f"{after[0]:,}")
    expect(growing).to_have_text("성장")
    camp.locator('#campTabs button', has_text="대화·인연").tap()
    expect(notes).to_have_count(0)
    camp.locator("[data-back]").tap()
    expect(hero.locator('[data-village-tab="hero"][aria-current="page"]')).to_be_visible()

def check_candidate_rows(root):
    assert root.locator(".ssd-pick").evaluate_all("""rows => rows.length > 0 && rows.every(row => {
        const title = row.querySelector('.ssd-candidate-title');
        const desc = row.querySelector('small');
        return row.offsetHeight >= 44 && desc.offsetTop > title.offsetTop && desc.scrollHeight <= desc.clientHeight + 1 &&
            [row, title, title.lastElementChild, desc].every(el => el.scrollWidth <= el.clientWidth + 1);
    })""")

def check_preview_positions(hero):
    rows = hero.locator(".ssd-pick:enabled")
    count = rows.count()
    assert count >= 3
    for index in (0, count // 2, count - 1):
        row = rows.nth(index)
        mate = row.get_attribute("data-mate")
        detail = hero.locator(f'[data-mate="{mate}"] + .ssd-skill-detail')
        if not detail.count():
            row.tap()
        expect(hero.locator(".ssd-skill-detail")).to_have_count(1)
        expect(detail).to_be_in_viewport(ratio=1)
        expect(row).to_be_in_viewport(ratio=1)
    row.tap()
    expect(hero.locator(".ssd-skill-detail")).to_have_count(0)

def loadout(page):
    # M02 requires a completed first cycle for endless equipment changes.
    capture = (source.parent / "late_save.py").read_text(encoding="utf-8")
    late = re.search(r'LATE = """(.*?)"""', capture, re.S).group(1)
    page.evaluate(late, 115)
    home(page, "?endless=1&unl=3&relics=all")
    page.wait_for_timeout(800)
    page.locator("#toast").wait_for(state="hidden", timeout=15000)
    page.locator('#townFacilityList [data-group="training"]').tap()
    hero = page.locator("#scrHero")
    hero.locator('.ssd-supports [data-slot="2"]').tap()
    expect(hero.locator(".ssd-slot")).to_have_count(4)
    expect(hero.locator('[data-slot="2"]')).to_have_attribute("aria-pressed", "true")
    hero.locator('[data-slot="3"]').tap()
    expect(hero.locator('[data-slot="3"]')).to_have_attribute("aria-pressed", "true")
    hero.locator('[data-slot="2"]').tap()
    check_candidate_rows(hero)
    check_preview_positions(hero)
    cat = hero.locator('.ssd-pick[data-mate="cat"]')
    cat.tap()
    detail = hero.locator('[data-mate="cat"] + .ssd-skill-detail')
    expect(detail).to_contain_text("다른 동료의 지원 스킬 +40% 강화")
    expect(detail).to_be_in_viewport(ratio=1)
    cat.tap()
    expect(detail).to_have_count(0)
    hero.locator('.ssd-pick[data-mate="bori"]').tap()
    hero.locator(".ssd-assign").tap()
    expect(hero.locator('[data-slot="2"]')).to_contain_text("빈 칸")
    expect(hero.locator('[data-slot="3"]')).to_contain_text("나비")
    # The middle gap survives a real save and reload.
    home(page, "?endless=1&unl=3&relics=all")
    page.evaluate("window.__squad.startEndless()")
    page.locator("#cardHero").tap()
    panel = page.locator("#ldPanels")
    done = page.locator("#ldOk")
    slots = page.locator("#ldFormation")
    expect(done).to_be_in_viewport(ratio=1)
    expect(slots.locator('[data-slot="2"]')).to_contain_text("빈 칸")
    expect(slots.locator('[data-slot="3"]')).to_contain_text("나비")
    tabs = page.locator("#ldTabs")
    expect(tabs.locator("button")).to_have_count(4)
    assert tabs.evaluate("el => el.scrollWidth <= el.clientWidth")
    bori = page.locator('#ldHero [data-mate="bori"]')
    check_candidate_rows(panel)
    expect(bori.locator(".ssd-candidate-title")).to_contain_text("Lv1 · 괜찮아 주사")
    expect(bori.locator(".ssd-pick-state")).to_have_text("선택")
    assert page.locator("#ldHero").evaluate("""el => [...el.children].every((row, i) =>
        row.scrollWidth <= row.clientWidth && (!i || row.offsetTop >= el.children[i-1].offsetTop + el.children[i-1].offsetHeight))""")
    # Stress the layout only, without adding members to the real save.
    page.locator("#ldHero").evaluate("""el => {
        while (el.children.length < 44) el.append(el.firstElementChild.cloneNode(true))
    }""")
    track = page.locator("#scrLoad .ld-list")
    expect(track).to_have_class(re.compile("has-after"))
    origin = slots.bounding_box()
    panel.evaluate("el => el.scrollTop = (el.scrollHeight - el.clientHeight) / 2")
    expect(track).to_have_class(re.compile("has-before"))
    expect(track).to_have_class(re.compile("has-after"))
    panel.evaluate("el => el.scrollTop = el.scrollHeight")
    expect(track).not_to_have_class(re.compile("has-after"))
    assert slots.bounding_box() == origin
    slots.locator('[data-slot="2"]').tap()
    check_candidate_rows(panel)
    page.locator('#ldHero [data-mate="bori"]').tap()
    expect(slots.locator('[data-slot="2"]')).to_contain_text("보리")
    expect(panel.locator('[data-mate="bori"] + .ssd-skill-detail')).to_contain_text("지원 스킬")
    slots.locator('[data-slot="1"]').tap()
    page.locator('#ldHero .ssd-pick:enabled[aria-pressed="false"]').first.tap()
    expect(slots.locator('[data-slot="1"]')).not_to_contain_text("모루")
    expect(slots.locator('[data-slot="2"]')).to_contain_text("보리")
    expect(slots.locator('[data-slot="3"]')).to_contain_text("나비")
    slots.locator('[data-slot="0"]').tap()
    page.locator('#ldHero [data-mate="fox"]').tap()
    expect(panel.locator('[data-mate="fox"] + .ssd-skill-detail')).to_contain_text("카운터")
    expect(panel.locator('.ssd-skill-detail')).to_have_count(1)
    expect(slots.locator('[data-slot="0"]')).to_contain_text("모루")
    for section in ["ldGunWrap", "ldSupWrap", "ldAmmoWrap"]:
        page.locator(f'#ldTabs [aria-controls="{section}"]').tap()
        expect(tabs.locator('[aria-pressed="true"]')).to_be_in_viewport(ratio=1)
        expect(panel.locator("#" + section)).to_be_visible()
        expect(panel.locator(".ld-current")).to_have_count(1)
        assert panel.evaluate("el => el.scrollWidth <= el.clientWidth")

    page.locator("#ldAmmo button").filter(has_text="관통탄").tap()
    expect(page.locator("#ldAmmo .on")).to_contain_text("관통탄")
    expect(done).to_be_in_viewport(ratio=1)
    done.tap()
    expect(page.locator("#cardHero")).to_contain_text("관통탄")

if __name__ == "__main__":
    run(scenario)
    run(loadout)
