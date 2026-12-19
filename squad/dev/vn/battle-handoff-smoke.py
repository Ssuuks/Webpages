import re
"""Product VN-to-battle handoff, motion preference and restore (not a mock route)."""
import os
from playwright.sync_api import sync_playwright, expect

base = os.getenv("VN_PRODUCT_URL", "http://127.0.0.1:8098/squad/")
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_EXECUTABLE"), args=["--no-sandbox"])
    for w, h, motion in [(320, 568, "no-preference"), (390, 844, "no-preference"), (390, 844, "reduce")]:
        page = browser.new_page(viewport={"width": w, "height": h}, is_mobile=True, has_touch=True,
                                reduced_motion=motion, service_workers="block")
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(base) else r.abort())
        page.add_init_script("""window.veils = [];
          const original = Element.prototype.animate;
          Element.prototype.animate = function (frames, opts) {
            const result = original.call(this, frames, opts);
            if (this.id === 'vnBattleVeil') {
              veils.push({duration:opts.duration,frames,phase:__squad.mode,run:__squad.app.active()?.runId});
              if (window.captureVeil) window.veilAnimation = result;
            }
            return result;
          };""")
        page.goto(base, wait_until="domcontentloaded")
        page.wait_for_function("window.__squad?.mode==='landing'")
        page.locator("#landingPlay").tap()
        vn = page.locator("#storyVN")
        expect(vn).to_be_visible()
        vn.locator("[data-vn=next]").tap()
        page.wait_for_function("__squad.app.game().app.sceneSession?.cursor===1")
        line = vn.locator(".vn-text").text_content()
        if motion == "reduce":
            page.reload(wait_until="domcontentloaded")
            page.wait_for_function("window.__squad?.mode==='landing'")
            page.locator("#landingPlay").tap()
            expect(vn.locator(".vn-text")).to_have_text(line)
        # Exercise the real final dialogue action as well as Skip in a fresh
        # profile. Let the existing cursor writer own each advance.
        finish = motion != "reduce" and w == 390
        if finish:
            for _ in range(45):
                if "출격" in (vn.locator("[data-vn=next]").get_attribute("aria-label") or ""):
                    break
                old = page.evaluate("__squad.app.game().app.sceneSession.cursor")
                vn.locator("[data-vn=next]").tap()
                page.wait_for_function("__squad.app.game().app.sceneSession?.cursor!=="+str(old))
            expect(vn.locator("[data-vn=next]")).to_have_attribute("aria-label", re.compile("출격"))
        capture = os.getenv("VN_HANDOFF_SCREENSHOT_DIR") if motion != "reduce" else None
        if capture:
            vn.screenshot(path=f"{capture}/before-{w}.png")
            page.evaluate("window.captureVeil = true")
        # Skip is itself the stock transition action. Double-dispatch in the
        # same JS turn to ensure the existing story/launch guards still apply.
        vn.locator("[data-vn=next]" if finish else "[data-vn=skip]").evaluate("button=>{button.click();button.click()}")
        page.wait_for_function("__squad.mode==='play' || __squad.mode==='pause'")
        expect(vn).to_be_hidden()
        expect(page.locator("#scrCard")).to_be_hidden()
        run = page.evaluate("__squad.app.active()")
        assert run["payload"]["L"] == 1
        assert page.evaluate("__squad.data.town.day") == 1
        veils = page.evaluate("veils")
        if motion == "reduce":
            assert veils == []
        else:
            assert veils == [{"duration": 280, "frames": [{"opacity": .94}, {"opacity": 0}],
                              "phase": "play", "run": run["runId"]}], veils
            if capture:
                page.evaluate("veilAnimation.pause();veilAnimation.currentTime = 100")
                page.screenshot(path=f"{capture}/during-{w}.png")
                page.evaluate("veilAnimation.finish()")
                page.screenshot(path=f"{capture}/after-{w}.png")
        page.wait_for_function("getComputedStyle(document.querySelector('#vnBattleVeil')).opacity==='0'")
        page.reload(wait_until="domcontentloaded")
        page.wait_for_function("window.__squad?.mode==='landing'")
        page.locator("#landingPlay").tap()
        assert page.evaluate("__squad.app.active().runId") == run["runId"]
        page.locator("#resumeGo").tap()
        page.wait_for_function("__squad.mode==='play' || __squad.mode==='pause'")
        assert page.evaluate("__squad.app.active().runId") == run["runId"]
        assert page.evaluate("veils.length") == 0
        assert not errors, errors
        print(f"{w}px {motion}: real prologue → saved L1, one launch, reload keeps same run")
        page.close()
