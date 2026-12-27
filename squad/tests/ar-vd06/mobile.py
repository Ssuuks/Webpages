"""Mobile acceptance for the shipped first-settlement view, not the retired pin map."""
import os
import shutil
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

base = os.getenv("SQUAD_URL", "http://127.0.0.1:8060/squad/").rstrip("/")
groups = ["home", "operations", "training", "social"]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_EXECUTABLE") or shutil.which("chromium"))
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
    expect(town).to_have_attribute("data-tier", "tent")
    def check_art(file, size):
        artwork = world.evaluate("""async (element, file) => {
            const bg = getComputedStyle(element, "::before").backgroundImage;
            const expected = new URL('./assets/town/' + file, document.baseURI).href;
            if (!bg.endsWith('url("' + expected + '")')) return {bg, expected, width: 0};
            const image = new Image();
            image.src = expected;
            await image.decode();
            return {bg, expected, width: image.naturalWidth, height: image.naturalHeight};
        }""", file)
        assert (artwork["width"],artwork["height"]) == size, artwork
    plates = {"home-v1-day":(733,1071),"v1":(590,860),"home-v1-night":(733,1071)}
    plate = town.get_attribute("data-plate")
    check_art(("town-b-" if plate == "v1" else "") + plate + ".webp", plates[plate])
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
    expect(menu.locator('[data-group="administration"]')).to_have_count(0)
    tap_group("training")
    expect(page.locator("#scrHero")).to_be_visible()
    page.locator('#scrHero [data-village-tab="upg"]').tap()
    expect(page.locator("#scrUpg")).to_be_visible()
    before = page.evaluate("window.__squad.data.coins")
    page.locator("#scrUpg button.ssd-item:visible:enabled").first.tap()
    page.wait_for_function("coins=>window.__squad.data.coins<coins",arg=before)
    after = page.evaluate("window.__squad.data.coins")
    page.reload()
    enter_village()
    assert page.evaluate("window.__squad.data.coins") == after
    # Isolated projections of previously reached campaign stages: do not alter the production save.
    tiers = page.evaluate("""async () => {
        const {createTownView} = await import('/squad/assets/townview.js');
        const root = document.querySelector('#scrTown').cloneNode(true);
        const view = createTownView({root,host:root.querySelector('#townWorld'),onOpen(){}});
        const data = JSON.parse(JSON.stringify(window.__squad.data));
        const states = [
            data,
            {...data,maxL:46,cyc:{},stars:{}},
            {...data,maxL:96,cyc:{},stars:{}},
            {...data,maxL:116,cyc:{},stars:Object.fromEntries(Array.from({length:115},(_,i)=>[i+1,3]))},
            {...data,maxL:116,cyc:{2:{maxL:54,stars:{}}},stars:{}},
            {...data,maxL:116,cyc:{2:{maxL:91,stars:{}}},stars:{}}
        ];
        return states.flatMap(x=>[0,1,2,3].map(day=>{
            view.render({...x,town:{...x.town,day}},{settled:true});
            const world = root.querySelector('#townWorld');
            return {tier:root.dataset.tier,plate:root.dataset.plate,art:world.style.getPropertyValue('--town-stage-art'),glow:world.hasAttribute('data-glow')};
        }));
    }""")
    assert [t["tier"] for t in tiers[::4]] == ["tent","wood","wood","stone","steel","city"], tiers
    assert len({t["plate"] for t in tiers}) == 18, tiers
    for w,h in [(390,844),(360,640),(320,568)]:
        page.set_viewport_size({"width":w,"height":h})
        for state in tiers:
            shown = town.evaluate("""async (root,s)=>{
                root.dataset.tier=s.tier;
                const world=root.querySelector('#townWorld');
                world.style.setProperty('--town-stage-art',s.art);world.toggleAttribute('data-glow',s.glow);
                const css=getComputedStyle(world,'::before'), image=new Image();
                image.src=css.backgroundImage.match(/url\\("([^"]+)"\\)/)[1];
                await image.decode();
                const top=world.getBoundingClientRect().top+new DOMMatrix(css.transform).m42;
                const play=root.querySelector('#btnPlay').getBoundingClientRect().top;
                return {ratio:image.naturalWidth/image.naturalHeight,width:parseFloat(css.width),height:parseFloat(css.height),top,play};
            }""",state)
            assert shown["width"] <= w+1, (w,h,state,shown)
            assert abs(shown["width"]/shown["height"]-shown["ratio"]) < .02, (w,h,state,shown)
            if state["tier"] in ("stone", "steel", "city"):
                # The gate and shopfronts lie in the bottom fifth of the painting.
                assert shown["top"] + .90 * shown["height"] <= shown["play"], (w,h,state,shown)
            if os.getenv("VD07_REVIEW_DIR"):
                page.screenshot(path=str(out/f"{state['plate']}-{w}x{h}.png"))
    town.evaluate("(root)=>root.dataset.tier='tent'")
    assert not errors, errors
    print("Village: six stage states across four day phases at three mobile sizes, first-settlement menus, training purchase and reload.")
    browser.close()
