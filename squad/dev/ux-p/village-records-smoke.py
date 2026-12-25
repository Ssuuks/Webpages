"""Exercise the settled village's records and campfire against the product save."""
from pathlib import Path
from runpy import run_path
import os
from playwright.sync_api import expect

helpers = run_path(str(Path(__file__).with_name("training-detail-smoke.py")))

def check(page):
    page.evaluate(helpers["prime"], 15)
    helpers["home"](page)
    def view(screen, label):
        sheet = page.locator(f"#{screen} > .sheet")
        expect(sheet).to_be_visible()
        page.wait_for_timeout(180)
        assert sheet.evaluate("""s => {
          const list=s.querySelector('.ssd-scroll');
          return s.scrollWidth<=s.clientWidth+1 && s.scrollHeight<=s.clientHeight+1 &&
            list.clientHeight>100 && list.scrollWidth<=list.clientWidth+1 &&
            list.parentElement.classList.contains('has-scroll')===(list.scrollHeight>list.clientHeight+1);
        }"""), (label, sheet.inner_text()[:80])
        if os.getenv("RECORD_SHOTS"):
            page.screenshot(path=f"{os.environ['RECORD_SHOTS']}/{label}-{page.viewport_size['width']}.png")
    page.locator('#townFacilityList [data-group="operations"]').tap()
    expect(page.locator('#scrLevels [data-village-tab="levels"]')).to_be_visible()
    expect(page.locator('#scrLevels [data-village-tab="past"], #scrLevels [data-village-tab="log"]')).to_have_count(0)
    page.locator('#levelsBack').tap()
    expect(page.locator('#scrTown')).to_be_visible()
    page.locator("#btnTownLog").tap()
    view("scrPast", "past")
    expect(page.locator('#scrPast .record-tab')).to_have_count(2)
    page.locator('#scrPast [data-village-tab="log"]').tap()
    view("scrLog", "log")
    page.locator('#scrLog [data-village-tab="past"]').tap()
    page.locator("#scrPast .back").tap()
    page.locator('#townFacilityList [data-group="social"]').tap()
    view("scrSocial", "camp")
    expect(page.locator("#campScene .mate-bond")).to_be_visible()
    expect(page.locator("#socialBody .ux-bond-stage")).to_have_count(5)
    selected = page.locator('#campRoster [aria-pressed="true"]')
    expect(selected).to_have_count(1)
    other = page.locator('#campRoster [aria-pressed="false"]').first
    name = other.inner_text()
    other.tap()
    expect(page.locator("#campScene h3")).to_have_text(name)
    expect(selected).to_have_text(name)
    view("scrSocial", "bond")
    before = selected.bounding_box()
    page.locator("#scrSocial .ssd-scroll").evaluate("s=>s.scrollTop=s.scrollHeight")
    assert selected.bounding_box() == before
    view("scrSocial", "episode")
    expect(page.locator("#scrSocial .village-tabs")).to_be_hidden()

def late(page):
    page.evaluate(helpers["prime"], 95)
    helpers["home"](page)
    page.locator('#townFacilityList [data-group="social"]').tap()
    roster = page.locator("#campRoster")
    expect(roster.locator(".camp-page")).to_have_count(2)
    page.wait_for_timeout(1000)  # Defense news is scheduled 600 ms after acknowledgement.
    expect(page.locator("#toast")).to_be_hidden(timeout=15000)
    visited = set()
    for i in range(3):
        faces = roster.locator(".camp-face")
        assert 1 <= faces.count() <= 4
        assert roster.evaluate("el=>el.scrollWidth<=el.clientWidth+1")
        for face in faces.all():
            face.tap()
            visited.add(face.get_attribute("data-mate"))
            expect(page.locator("#campScene h3")).to_have_text(face.inner_text())
        if os.getenv("RECORD_SHOTS"):
            page.screenshot(path=f"{os.environ['RECORD_SHOTS']}/camp-late-{i}.png")
        page.get_by_role("button", name="다음 동료").tap()
    page.get_by_role("button", name="이전 동료").tap()
    print(f"Verified {len(visited)} companions", flush=True)
    assert len(visited) > 4

if __name__ == "__main__":
    helpers["run"](late, [(320, 568)])
    helpers["run"](check)
