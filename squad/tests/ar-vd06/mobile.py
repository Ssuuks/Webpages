"""VD V1 actual product visual review, using the existing isolated owner fixture.
Run with a static HTTP server; screenshots feed the existing UX-R gallery.
A screenshot is evidence, not user visual approval.
"""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

base = os.getenv("SQUAD_URL", "http://127.0.0.1:8060/squad/").rstrip("/")
out = Path(os.getenv("VD07_REVIEW_DIR", "vd-review"))
out.mkdir(parents=True, exist_ok=True)
prime = """async () => {
  const {bootProductApp} = await import('./testlab/town.js');
  const {createIndexedDbAdapter} = await import('./assets/persistence/idb.js');
  await bootProductApp({adapter:createIndexedDbAdapter()});
}"""
rects = """elements => {
  const r = elements.map(e => e.getBoundingClientRect());
  return r.map((a,i) => ({
    size: Math.min(a.width,a.height),
    inside: a.left>=-.5 && a.right<=innerWidth+.5 && a.top>=-.5 && a.bottom<=innerHeight+.5,
    separate: r.slice(i+1).every(b=>Math.max(b.left-a.right,a.left-b.right,b.top-a.bottom,a.top-b.bottom)>=7.5)
  }));
}"""
failures=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_EXECUTABLE"),args=["--no-sandbox"])
    for w,h in [(390,844),(360,640),(320,568)]:
        context=browser.new_context(viewport={"width":w,"height":h},device_scale_factor=2,
            is_mobile=True,has_touch=True,service_workers="block",reduced_motion="reduce")
        page=context.new_page()
        page.route("https://fonts.googleapis.com/**",lambda route:route.abort())
        errors=[]
        page.on("pageerror",lambda error:errors.append(str(error)))
        def shot(name):
            page.screenshot(path=str(out/f"{w}x{h}-vd-{name}.png"),animations="disabled")
        def check_hits(selector,spacing=False):
            hits=page.locator(selector).evaluate_all(rects)
            assert hits and all(r["size"]>=47.9 and r["inside"] for r in hits), (selector,hits)
            if spacing: assert all(r["separate"] for r in hits), (selector,hits)
        try:
            page.goto(base+"/testlab/")
            page.evaluate(prime)
            page.goto(base+"/")
            page.wait_for_selector("#scrTown[data-camp] .camp-pin:visible")
            page.evaluate("document.fonts.ready")
            # Capture before assertions so partial visual evidence survives a failed check.
            shot("main")
            check_hits("#scrTown .town-dock button:visible",True)
            check_hits("#scrTown .camp-pin:visible")
            assert page.locator("#townWorld").is_hidden()
            assert page.locator("#btnTownGuard").is_hidden()
            assert page.locator("#btnPlay").evaluate("e=>getComputedStyle(e).backgroundImage.includes('button-primary-gold.png')"), "missing sortie artwork"
            assert page.locator("#btnPlay").evaluate("e=>getComputedStyle(e).borderTopWidth==='0px'"), "extra artwork frame"
            assert page.locator("#btnPlay b").evaluate("e=>getComputedStyle(e).fontFamily.includes('Gogae Jua')"), "inconsistent UI font"
            assert page.evaluate("document.fonts.check('16px \"Gogae Jua\"', '출격')"), "local font unavailable"
            assert page.locator("#btnPlay").get_by_text("출격",exact=True).is_visible()
            assert page.locator("#townStage").is_visible()
            assert page.locator("#townPop").is_visible()
            # Check all CSS image URLs in the visible VD controls really resolve.
            assert page.evaluate("""async () => {
              const scope=document.querySelector('#scrTown');
              const urls=new Set();
              for (const el of scope.querySelectorAll('*')) {
                if(!el.getClientRects().length)continue;
                for(const pseudo of [null,'::before','::after']){
                  const s=getComputedStyle(el,pseudo);
                  for(const m of s.backgroundImage.matchAll(/url\\(["']?(.*?)["']?\\)/g))urls.add(m[1]);
                }
              }
              const results=await Promise.all([...urls].map(async url=>{try{const im=new Image();im.src=url;await im.decode();return true}catch{return false}}));
              return results.every(Boolean)
            }""")
            page.evaluate("""() => {
              const s=document.querySelector('#scrTown').style;
              s.setProperty('--safe-t','24px');s.setProperty('--safe-b','24px');
            }""")
            shot("safe")
            check_hits("#scrTown .town-dock button:visible",True)
            page.evaluate("""() => {
              const s=document.querySelector('#scrTown').style;
              s.setProperty('--safe-t','0px');s.setProperty('--safe-b','0px');
            }""")
            page.locator("#btnFacilities").tap()
            expect(page.locator("#townFacilities")).to_be_visible()
            shot("facilities")
            check_hits("#townFacilitiesClose:visible")
            page.locator("#townFacilitiesClose").tap()
            page.locator(".camp-pin[data-camp-id=hq]").tap()
            expect(page.locator("#scrLevels")).to_be_visible()
            shot("levels")
            assert page.locator("#levelGrid .lv").first.evaluate("e=>getComputedStyle(e,'::before').backgroundImage.includes('stage-medal')")
            assert page.locator("#levelGrid .lv").first.bounding_box()["width"]>=48
            assert page.locator(".vd-level-go").is_visible()
            assert page.locator(".vd-chapter").is_visible()
            page.locator("#levelGrid .lv:enabled").first.tap()
            assert page.locator("#levelGrid .lv[aria-pressed=true]").count()==1
            page.locator("#scrLevels .back").tap()
            page.locator(".camp-pin[data-camp-id=camp]").tap()
            expect(page.locator("#scrUpg")).to_be_visible()
            shot("growth")
            assert page.locator("#upgList .upg[data-vd-upgrade]:visible").count()==1
            assert page.locator(".vd-upg-choices .stat[aria-pressed=true]").count()==1
            balance=page.locator("#uCoins").inner_text()
            page.locator("#upgList .buy:enabled:visible").first.tap()
            page.wait_for_function("balance => document.querySelector('#uCoins').innerText !== balance",arg=balance)
            page.reload()
            page.wait_for_selector(".camp-workshop:visible")
            shot("growth-persisted")
            page.locator("#btnPlay").tap()
            page.wait_for_function("['scrCard','scrStory','scrJoin'].some(id=>!document.getElementById(id).hidden)")
            if page.locator("#scrCard").is_visible():
                shot("sortie")
                if page.locator("#cardHero").is_visible():
                    page.locator("#cardHero").tap(timeout=1500)
                    expect(page.locator("#scrLoad")).to_be_visible()
                    shot("loadout")
            elif page.locator("#scrStory").is_visible():
                shot("sortie-story")
            else:
                shot("sortie-join")
            assert not errors, errors
            print(f"{w}x{h}: real V1/menu/levels/growth/upgrade persisted/sortie capture")
        except Exception as exc:
            shot("failure")
            import traceback
            failures.append(f"{w}x{h}: {traceback.format_exc()}")
        finally:
            context.close()
    browser.close()
if failures:
    raise AssertionError("\n".join(failures))
