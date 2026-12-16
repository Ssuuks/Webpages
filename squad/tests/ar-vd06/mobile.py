"""Run against a local static server with the repository root mounted at /."""
import base64
import os
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

# Sample the worst contrasting background pixel behind each text range with glyphs and shadows hidden.
CONTRAST = """async bytes=>{
    const img=new Image();img.src='data:image/png;base64,'+bytes;await img.decode();
    const c=document.createElement('canvas');c.width=img.width;c.height=img.height;
    const ctx=c.getContext('2d');ctx.drawImage(img,0,0);
    const lum=rgb=>[.2126,.7152,.0722].reduce((v,k,i)=>{const n=rgb[i]/255;return v+k*(n<=.04045?n/12.92:((n+.055)/1.055)**2.4)},0);
    const read=(el)=>{
      const fg=lum(getComputedStyle(el).color.match(/[0-9]+/g));
      const range=new Range();range.selectNodeContents(el);
      let max=0,min=1;const d=devicePixelRatio;
      for(const r of range.getClientRects()){
        if(!r.width||!r.height)continue;
        const a=ctx.getImageData(r.x*d,r.y*d,r.width*d,r.height*d).data;
        for(let i=0;i<a.length;i+=4){ const l=lum(a.subarray(i,i+3)); max=Math.max(max,l); min=Math.min(min,l); }
      }
      return [el.innerText,(fg >= max ? (fg+.05)/(max+.05) : (min+.05)/(fg+.05)).toFixed(2)]
    }
    return [...document.querySelectorAll('#townStage,.town-visit-list button,.camp-pin span,#sortieLevel,#tParts')].map(read)
   }"""

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page(is_mobile=True, has_touch=True, device_scale_factor=2)
    page.route("https://fonts.googleapis.com/**", lambda route: route.abort())
    base = os.getenv("SQUAD_URL", "http://127.0.0.1:8060/squad/").rstrip("/")
    page.goto(base + "/testlab/")
    # Only this disposable browser context receives the Lab fixture.
    page.evaluate("""async () => {
      const {bootProductApp} = await import('./testlab/town.js');
      const {createIndexedDbAdapter} = await import('./assets/persistence/idb.js');
      await bootProductApp({adapter:createIndexedDbAdapter()});
    }""")
    page.goto(base + "/")
    page.wait_for_selector(".camp-pin")
    page.evaluate("document.fonts.ready")
    for w, h, top, bottom in [(390,844,0,0), (390,844,47,34), (360,640,44,34), (360,640,0,0), (320,568,0,0), (320,568,24,24)]:
        page.set_viewport_size({"width":w, "height":h})
        page.evaluate("""([t,b]) => {
          const style = document.querySelector('#scrTown').style;
          style.setProperty('--safe-t', t+'px');
          style.setProperty('--safe-b', b+'px');
        }""", [top,bottom])
        for button in page.locator(".town-visit-list button:visible,.camp-pin,.town-dock button:visible").all():
            box = button.bounding_box()
            assert min(box["width"], box["height"]) >= 48, box
            assert box["x"] >= 0 and box["x"] + box["width"] <= w + .1, box
            assert box["y"] >= top and box["y"] + box["height"] <= h - bottom, box
        assert page.locator(".town-chips > #townPop").is_visible()
        title = page.locator(".town-top").bounding_box()
        resources = page.locator(".town-res").bounding_box()
        assert title["x"] + title["width"] <= resources["x"]
        assert resources["x"] + resources["width"] <= w
        assert len(set(page.locator(".town-res > span").evaluate_all(
            "items => items.map(e => e.getBoundingClientRect().top)"))) == 1
        badge = page.locator(".town-chips > #sortieLevel")
        assert badge.is_visible() and "레벨" in badge.inner_text()
        play = page.locator("#btnPlay")
        assert badge.bounding_box()["y"] + badge.bounding_box()["height"] < page.locator(".camp-pin").first.bounding_box()["y"]
        assert play.bounding_box()["height"] >= 56
        assert play.evaluate("e => getComputedStyle(e).backgroundImage.includes('camp-sortie-v06.webp')")
        assert play.bounding_box()["width"] >= 88
        assert play.evaluate("e => getComputedStyle(e).backgroundSize === 'contain'")
        assert page.locator(".town-dock .town-shortcut i").first.evaluate(
          "e => getComputedStyle(e).backgroundImage.includes('camp-nav-icons-v06.webp')")
        assert page.get_by_role("button", name="출격", exact=False).count() >= 1
        assert page.locator(".camp-pin[data-camp-id]").count() == 2
        assert page.locator(".town-dock button:visible").evaluate_all("""buttons => {
          const boxes = buttons.map(e => e.getBoundingClientRect());
          return boxes.every((a,i) => boxes.slice(i+1).every(b =>
            Math.max(b.left-a.right,a.left-b.right,b.top-a.bottom,a.top-b.bottom) >= 7.5));
        
        }""")
        assert page.locator(".camp-pin span").first.evaluate(
          "e => getComputedStyle(e).backgroundImage.includes('camp-plaque-v06.webp')")
        assert not page.locator(".town-dock #sortieLevel").count()
        visit = page.locator(".town-visit-list").bounding_box()
        assert visit["y"] + visit["height"] + 8 <= page.locator(".camp-pin").first.bounding_box()["y"]
        style = page.add_style_tag(content="[data-camp] * {-webkit-text-fill-color:transparent!important;text-shadow:none!important}")
        blank = base64.b64encode(page.screenshot()).decode()
        style.evaluate("e => e.remove()")
        values = page.evaluate(CONTRAST, blank)
        if os.getenv('VD07_REVIEW_DIR'):
            out = Path(os.environ['VD07_REVIEW_DIR'])
            out.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=str(out / f'{w}x{h}-safe{top}.png'))
        print(w, top, values)
        assert len(values) >= 6 and all(float(ratio) >= 4.5 for _, ratio in values)
    page.set_viewport_size({"width":390,"height":844})
    page.evaluate("""() => { const s=document.querySelector("#scrTown").style;s.setProperty("--safe-t","0px");s.setProperty("--safe-b","0px"); }""")
    assert page.locator("#btnTownGuard").is_hidden()
    page.locator("#btnFacilities").tap()
    assert page.locator("#townFacilitiesClose").bounding_box()["height"] >= 48
    assert page.locator("#townFacilitiesClose").bounding_box()["width"] >= 48
    page.locator("#townFacilitiesClose").tap()
    page.locator(".camp-pin").first.tap()
    page.locator("#scrLevels .back").tap()
    assert page.locator(".camp-workshop").is_hidden()
    page.locator(".camp-pin").last.tap()
    balance = page.locator("#uCoins").inner_text()
    page.locator("#upgList button:enabled").first.tap()
    page.wait_for_function("balance => document.querySelector('#uCoins').innerText !== balance", arg=balance)
    page.reload()
    page.wait_for_selector(".camp-workshop:visible")
    browser.close()
