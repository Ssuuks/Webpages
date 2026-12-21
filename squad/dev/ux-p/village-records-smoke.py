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
    page.locator("#btnTownLog").tap()
    view("scrPast", "past")
    page.locator('#scrPast [data-village-tab="bond"]').tap()
    view("scrSocial", "bond")
    page.locator("#socialBody summary").first.tap()
    view("scrSocial", "episode")
    page.locator('#scrSocial [data-village-tab="log"]').tap()
    view("scrLog", "log")
    page.locator('#scrLog [data-village-tab="past"]').tap()
    page.locator("#scrPast .back").tap()
    page.locator('#townFacilityList [data-group="social"]').tap()
    view("scrSocial", "camp")
    expect(page.locator("#socialBody .mate-bond")).to_have_count(0)
    expect(page.locator("#scrSocial .village-tabs")).to_be_hidden()

if __name__ == "__main__":
    helpers["run"](check)
