"""Isolated #445 reference/kit smoke and browser captures; not product acceptance."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

base = os.getenv("SQUAD_URL", "http://127.0.0.1:8060/squad/").rstrip("/")
out = Path(os.getenv("UX_REFERENCE_REVIEW_DIR", "/tmp/ux-reference-review"))
out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    for w, h in [(320,568), (360,640), (390,844)]:
        page = browser.new_page(viewport={"width":w,"height":h}, device_scale_factor=2,
                                is_mobile=True, has_touch=True)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        for state in ["stage","growth","village","village-guard"]:
            target = "village" if state == "village-guard" else state
            query = "?guard=1" if state == "village-guard" else ""
            page.goto(base + "/testlab/ux-reference.html" + query + "#" + target)
            page.reload()
            page.wait_for_selector(".ux445[data-ready=true]")
            page.wait_for_selector('#'+target, state='attached')
            assert page.locator('#'+target).get_attribute('hidden') is None
            page.evaluate("document.fonts.ready")
            page.wait_for_function("""() => [...document.images].every(i=>i.complete && i.naturalWidth>0)""")
            assert not errors, errors
            assert page.evaluate("document.documentElement.scrollWidth") <= w
            assert page.locator(".assetbtn:visible").count() == 1
            for button in page.locator("button:visible").all():
                r = button.bounding_box()
                assert min(r["width"], r["height"]) >= 47.9, (state, r)
                assert r["x"] >= -.1 and r["x"]+r["width"] <= w+.1, (state,r)
            cta = page.locator(".assetbtn:visible").bounding_box()
            assert cta["height"] >= 56 and cta["y"]+cta["height"] <= h
            assert page.locator(".nav:visible button").evaluate_all("""els=>{
              const rects=els.map(e=>e.getBoundingClientRect());
              return rects.every((a,i)=>rects.slice(i+1).every(b=>Math.max(b.left-a.right,a.left-b.right,b.top-a.bottom,a.top-b.bottom)>=7.9))
            }""")
            if target == "village":
                assert page.locator(".map-plane > img").get_attribute("src").endswith("v1.webp")
                assert page.locator(".village-nav button:visible").count() == (5 if query else 4)
                assert page.locator(".map-pin").evaluate_all("""els=>els.every(e=>{
                  const r=e.getBoundingClientRect(),m=e.closest('.village-map').getBoundingClientRect();
                  return r.left>=m.left-.1&&r.right<=m.right+.1&&r.top>=m.top-.1&&r.bottom<=m.bottom+.1
                })""")
            page.screenshot(path=str(out/f"{state}-{w}x{h}.png"))
            if target == "stage":
                page.locator(".stage").first.tap()
                assert page.locator("#sortie").inner_text() == "재도전"
            elif target == "growth":
                page.locator("#upgrade").tap()
                assert page.locator("#current").inner_text() == "138"
                assert page.locator("#coins").inner_text() == "1,950"
            else:
                page.locator(".map-pin").last.tap()
                assert page.locator("#growth").is_visible()
            assert not errors, errors
        page.close()
    browser.close()
print("Reference only: 12 layouts / original asset loads / tap and nav smoke PASS")
