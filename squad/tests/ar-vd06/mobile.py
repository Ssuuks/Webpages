"""Mobile acceptance for the shipped first-settlement view, not the retired pin map."""
import os
import shutil
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

base = os.getenv("SQUAD_URL", "http://127.0.0.1:8060/squad/").rstrip("/")
groups = ["operations", "training", "social", "administration"]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page(is_mobile=True, has_touch=True, device_scale_factor=2,
                            viewport={"width":390,"height":844}, service_workers="block")
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.route("https://fonts.googleapis.com/**", lambda route: route.abort())
    page.goto(base + "/testlab/")
    # Use the current production owners with isolated IndexedDB.
    page.evaluate("""async () => {
      const {bootProductApp} = await import('./testlab/town.js');
      const {createIndexedDbAdapter} = await import('./assets/persistence/idb.js');
      const app = await bootProductApp({adapter:createIndexedDbAdapter()});
      await app.dispose?.();
    }""")
    town = page.locator("#scrTown[data-static-village]")
    menu = town.locator("#townFacilityList")
    buttons = menu.locator("button[data-group]")
    def drain_story():
        active = page.locator('#storyVN [data-vn=next]')
        page.wait_for_timeout(850)
        for _ in range(80):
            if not active.is_visible():
                break
            active.tap()
            page.wait_for_timeout(50)
        expect(page.locator("#scrStory")).to_be_hidden()
    def enter_village():
        page.wait_for_function("window.__squad?.mode === 'landing'")
        page.locator("#landingPlay").tap()
        expect(town).to_be_visible()
        drain_story()
        expect(menu).to_be_visible()
    page.goto(base + "/")
    enter_village()
    world = town.locator("#townWorld")
    expect(world).to_be_visible()
    artwork = world.evaluate("""async (element) => {
        const bg = getComputedStyle(element).backgroundImage;
        const expected = new URL('./assets/town/v1.webp', document.baseURI).href;
        if (bg !== 'url("' + expected + '")') return {bg, expected, width: 0};
        const image = new Image();
        image.src = expected;
        await image.decode();
        return {bg, expected, width: image.naturalWidth};
    }""")
    assert artwork["width"] > 0, artwork
    assert page.evaluate("window.__squad.data.maxL") == 16
    assert buttons.evaluate_all("els=>els.map(e=>e.dataset.group)") == groups
    expect(town.locator(".camp-pin")).to_have_count(0)
    page.evaluate("document.fonts.ready")
    for w,h in [(390,844),(360,640),(320,568)]:
        page.set_viewport_size({"width":w,"height":h})
        for button in buttons.all() + [town.locator('#btnPlay')]:
            box = button.bounding_box()
            assert box and min(box["width"],box["height"]) >= 44, box
            assert box["x"] >= 0 and box["x"]+box["width"] <= w+.1, box
            assert box["y"] >= 0 and box["y"]+box["height"] <= h+.1, box
        assert page.evaluate("document.documentElement.scrollWidth") <= w
        if os.getenv("VD07_REVIEW_DIR"):
            out = Path(os.environ["VD07_REVIEW_DIR"])
            out.mkdir(parents=True,exist_ok=True)
            page.screenshot(path=str(out/f"{w}x{h}.png"))
    def tap_group(group):
        drain_story()
        menu.locator(f'button[data-group="{group}"]').tap()
    drain_story()
    operations = menu.locator('button[data-group="operations"]')
    page.keyboard.press("Tab")
    operations.focus()
    assert operations.evaluate("""e=>e===document.activeElement&&e.matches(':focus-visible')&&
       getComputedStyle(e).outlineStyle==='none'""")
    page.keyboard.press("Enter")
    expect(page.locator("#scrLevels")).to_be_visible()
    page.locator("#scrLevels .back").tap()
    tap_group("social")
    expect(page.locator("#scrSocial")).to_be_visible()
    page.locator('#scrSocial [data-back="title"]').tap()
    tap_group("administration")
    expect(page.locator("#scrDeco")).to_be_visible()
    page.locator('#scrDeco [data-back="title"]').tap()
    tap_group("training")
    expect(page.locator("#scrHero")).to_be_visible()
    page.locator('#scrHero [data-village-tab="upg"]').tap()
    expect(page.locator("#scrUpg")).to_be_visible()
    before = page.evaluate("window.__squad.data.coins")
    page.locator("#upgList button:enabled").first.tap()
    page.wait_for_function("coins=>window.__squad.data.coins<coins",arg=before)
    after = page.evaluate("window.__squad.data.coins")
    page.reload()
    enter_village()
    assert page.evaluate("window.__squad.data.coins") == after
    assert not errors, errors
    print("First settlement: four real menus, three mobile sizes, training purchase and reload.")
    browser.close()
