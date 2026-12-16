"""UX-P before/after capture: the same real product flow on the PR base and head.

Each viewport runs the identical scenario against UXP_BEFORE_URL (base checkout) and
UXP_AFTER_URL (head checkout) in isolated contexts, then writes one side-by-side PNG per
screen: `{w}x{h}-uxp-{screen}.png` (left = before, right = after).
Optional CSS files in UXP_VARIANT_DIR add exploratory right-hand columns; they are
injected into the head page only and are never part of the product.

No product test hooks or DOM mutation: navigation uses the product's own buttons. The
only fixture is the existing A01 owner priming already used by dev/ux-r/mobile-review.py.
"""
import base64
import json
import os
import re
from pathlib import Path
from playwright.sync_api import TimeoutError as PWTimeout, sync_playwright

before_url = os.getenv("UXP_BEFORE_URL", "http://127.0.0.1:8025/squad/")
after_url = os.getenv("UXP_AFTER_URL", "http://127.0.0.1:8024/squad/")
out = Path(os.getenv("UX_REVIEW_DIR", "ux-p-review"))
out.mkdir(parents=True, exist_ok=True)
variant_dir = Path(os.getenv("UXP_VARIANT_DIR", "squad/dev/ux-p/variants"))
variants = sorted(variant_dir.glob("*.css")) if variant_dir.is_dir() else []

PRIME = Path(__file__).resolve().parent.parent.joinpath("ux-r", "mobile-review.py").read_text(encoding="utf-8")
PRIME = re.search(r'prime = """(.*?)"""', PRIME, re.S).group(1)

ALLOWED_NOTICES = {
    "난이도가 새로 맞춰졌어요": "알겠어요",
    "마을과 이야기가 생겼어요": "알겠어요",
    "1회차 엔딩": "확인",
    "진행을 지키는 방법": "다음에",
}

METRICS_JS = """(sel) => {
  const root=document.querySelector(sel); if(!root) return null;
  const vis=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'};
  const pick=e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);
    return {t:(e.innerText||'').trim().slice(0,14),w:Math.round(r.width),h:Math.round(r.height),
      fs:c.fontSize,fw:c.fontWeight,ov:e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1}};
  return {btn:[...root.querySelectorAll('button')].filter(vis).map(pick),
    h:[...root.querySelectorAll('h2,h3,b')].filter(vis).slice(0,4).map(pick)};
}"""


def log(kind, msg):
    print(f"::{kind}::{msg}" if os.getenv("GITHUB_ACTIONS") else f"[{kind}] {msg}")


def scenario(browser, base, width, height, css=None):
    """Return {screen: png bytes} and metrics for one product origin."""
    shots, metrics, errors = {}, {}, []
    context = browser.new_context(viewport={"width": width, "height": height},
                                  device_scale_factor=2, is_mobile=True, has_touch=True,
                                  service_workers="block", reduced_motion="reduce")
    def new_page():
        page = context.new_page()
        page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(base) else r.abort())
        page.route(base + "dev/ux-r/test-prime", lambda r: r.fulfill(body="<html></html>", content_type="text/html"))
        page.on("pageerror", lambda exc: errors.append(str(exc)[:160]))
        return page
    page = new_page()

    def settle():
        if css:
            page.add_style_tag(content=css)
        page.evaluate("document.fonts.ready")
        page.wait_for_timeout(250)

    def shot(name, sel=None):
        settle()
        shots[name] = page.screenshot(animations="disabled")
        if sel:
            metrics[name] = page.evaluate(METRICS_JS, sel)

    def visible(sel):
        loc = page.locator(sel)
        return loc.count() > 0 and loc.first.is_visible()

    def clear_notices():
        for _ in range(6):
            if not visible("#scrNotice"):
                return
            title = page.locator("#noticeTitle").inner_text()
            if title not in ALLOWED_NOTICES:
                return
            page.locator("#scrNotice").get_by_role("button", name=ALLOWED_NOTICES[title], exact=True).tap()
            page.wait_for_timeout(200)

    def tap(sel, timeout=4000):
        clear_notices()
        for attempt in range(2):
            try:
                page.locator(sel).first.tap(timeout=timeout)
                break
            except PWTimeout as exc:
                if attempt == 0 and visible("#scrNotice"):
                    clear_notices()  # a boot notice can open just after the check
                    continue
                raise PWTimeout(f"tap {sel}: {str(exc).splitlines()[0]}") from None
        page.wait_for_timeout(250)

    def step(name, fn):
        try:
            fn()
        except Exception as exc:  # keep later screens; report the broken step
            try:
                where = page.evaluate("""() => window.__squad?.mode + ' ' + [...document.querySelectorAll('section.screen')]
                  .filter(s => !s.hidden && getComputedStyle(s).display !== 'none').map(s => s.id).join(',')
                  + ' notice=' + (document.querySelector('#scrNotice:not([hidden]) #noticeTitle')?.textContent || '')""")
            except Exception:
                where = "?"
            msg = str(exc).splitlines()[0][:160]
            log("warning", f"{width}x{height} {base} step {name}: {type(exc).__name__}: {msg} | {where}")

    page.goto(base + "dev/ux-r/test-prime")
    page.evaluate(PRIME, 1)
    page.goto(base, wait_until="domcontentloaded")
    page.wait_for_function("window.__squad?.mode === 'landing'")

    def settings():
        tap("#landingSet")
        page.locator("#scrSet").wait_for(state="visible")
        shot("settings", "#scrSet")
        tap("#setLog")
        page.locator("#scrLog").wait_for(state="visible")
        shot("log", "#scrLog")
        tap('#scrLog [data-back="set"]')
        tap("#bkEnter")
        page.locator("#scrBackup").wait_for(state="visible")
        shot("backup", "#scrBackup")
        tap("#bkBack")
        page.locator("#scrSet").wait_for(state="visible")
        tap("#setBack")
    step("settings", settings)

    def save_management():
        tap("#landingSave")
        page.locator("#scrSet[data-save-only]").wait_for(state="visible")
        shot("save", "#scrSet")
        tap("#setBack")
    step("save", save_management)

    def levels():
        tap("#landingPlay")
        page.wait_for_function("window.__squad?.mode === 'title'")
        clear_notices()
        page.locator("#scrLevels").wait_for(state="visible")
        shot("levels", "#scrLevels")
    step("levels", levels)

    def battle():
        tap("#levelGrid .lv.cur")
        for _ in range(120):
            mode = page.evaluate("window.__squad?.mode")
            if mode == "play":
                break
            if visible("#scrCard"):
                if "card" not in shots:
                    page.wait_for_timeout(600)
                    shot("card", "#scrCard")
                if visible("#cardGo:not(.off)"):
                    tap("#cardGo")
                else:
                    page.wait_for_timeout(250)
            elif visible('#storyVN [data-vn="next"]'):
                page.locator('#storyVN [data-vn="next"]').first.tap(timeout=3000)
            elif visible("#storySkip"):
                tap("#storySkip")
            elif visible("#joinConfirm"):
                tap("#joinConfirm")
            else:
                page.wait_for_timeout(250)
        page.wait_for_function("window.__squad?.mode === 'play'", timeout=5000)
        page.wait_for_timeout(1500)
        tap("#btnPause")
        page.locator("#scrPause").wait_for(state="visible")
        shot("pause", "#scrPause")
        tap("#pSaveQuit")
        page.wait_for_function("window.__squad?.mode === 'title'", timeout=8000)
        clear_notices()
        page.locator("#resumeCard").wait_for(state="visible")
        shot("resume", "#resumeCard")
        tap("#resumeDrop")
        page.locator("#resumeConfirm").wait_for(state="visible")
        shot("resume-drop", "#resumeCard")
        tap("#resumeDropNo")
    step("battle", battle)


    def second_tab():
        nonlocal page
        page = new_page()
        page.goto(base, wait_until="domcontentloaded")
        page.wait_for_function("window.__squad?.mode === 'landing'")
        tap("#landingPlay")
        page.wait_for_timeout(600)
        clear_notices()
        for sel in ("#resumeGo", "#levelGrid .lv.cur"):
            if visible("#scrNotice") and "다른 탭" in page.locator("#noticeTitle").inner_text():
                break
            if visible(sel):
                page.locator(sel).first.tap(timeout=4000)
                page.wait_for_timeout(600)
        page.locator("#scrNotice").wait_for(state="visible", timeout=4000)
        shot("tab-notice", "#scrNotice")
    step("tab-notice", second_tab)

    if errors:
        log("warning", f"{width}x{height} {base} page errors: {errors[:3]}")
    context.close()
    return shots, metrics


TERMINAL = """async () => {
  const [{prepareLevel,BOSS_GAP,SIM},{createProductBattleContent},{createCampaignSession},{campaignBotInput,newCampaignDisplay,syncCampaignView}]=
    await Promise.all(['core','battle/product','battle/campaign-session','battle/campaign-view'].map(p=>import('/squad/assets/'+p+'.js')));
  const content=await createProductBattleContent();
  const lv=prepareLevel(1,1),runId='uxp-terminal';
  const br=createCampaignSession({content,level:lv,runId,biome:'desert',bossGap:BOSS_GAP,start:300,fire:6});
  const v=newCampaignDisplay(lv);
  for(let i=0;i<4800&&!br.result();i++){syncCampaignView(v,br);br.step(campaignBotInput(v));}
  if(br.result()?.outcome!=='won')throw Error('terminal fixture failed');
  localStorage.setItem('squad.run.v1',JSON.stringify({v:2,sim:SIM,id:runId,at:Date.now(),L:1,cycle:1,attempt:lv.attempt,bare:!!lv.bare,
    start:300,fire:6,support:0,hero:null,pets:[],ammo:'',state:br.checkpoint()}));
}"""


def result_shot(browser, base, width, height):
    """Win result via the existing A01 owner prime plus the AR-CD-E07 terminal campaign fixture."""
    context = browser.new_context(viewport={"width": width, "height": height}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, service_workers="block", reduced_motion="reduce")
    page = context.new_page()
    page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(base) else r.abort())
    page.route(base + "dev/ux-r/test-prime", lambda r: r.fulfill(body="<html></html>", content_type="text/html"))
    png, metrics = None, None
    try:
        page.goto(base + "dev/ux-r/test-prime")
        page.evaluate(PRIME, 1)
        page.evaluate(TERMINAL)
        page.goto(base, wait_until="domcontentloaded")
        page.wait_for_function("window.__squad?.mode === 'landing'")
        page.locator("#landingPlay").tap()
        page.wait_for_function("window.__squad?.mode === 'title'")
        for _ in range(8):
            if page.locator("#scrNotice").is_visible():
                title = page.locator("#noticeTitle").inner_text()
                if title in ALLOWED_NOTICES:
                    page.locator("#scrNotice").get_by_role("button", name=ALLOWED_NOTICES[title], exact=True).tap()
                    page.wait_for_timeout(250)
                    continue
            if page.evaluate("window.__squad?.mode") == "result":
                break
            if page.locator("#resumeGo").is_visible():
                page.locator("#resumeGo").tap(timeout=4000)
            page.wait_for_timeout(600)
        page.wait_for_function("window.__squad?.mode === 'result'", timeout=8000)
        page.locator("#scrResult").wait_for(state="visible")
        page.evaluate("document.fonts.ready")
        page.wait_for_timeout(1800)
        png = page.screenshot(animations="disabled")
        metrics = page.evaluate(METRICS_JS, "#scrResult")
    except Exception as exc:
        log("warning", f"{width}x{height} {base} result: {type(exc).__name__}: {str(exc).splitlines()[0][:200]}")
    context.close()
    return png, metrics


def composite(browser, width, height, columns, name):
    cells = "".join(
        f'<figure><figcaption>{label}</figcaption>'
        + (f'<img src="data:image/png;base64,{base64.b64encode(png).decode()}">' if png else '<div class="none">없음</div>')
        + "</figure>" for label, png in columns)
    html = f"""<html><body style="margin:0;background:#2b2f38;font:600 14px sans-serif;color:#fff">
<div style="display:flex;gap:12px;padding:8px">{cells}</div>
<style>figure{{margin:0}}figcaption{{padding:2px 0 6px}}img,.none{{display:block;width:{width}px;height:{height}px}}
.none{{display:grid;place-items:center;background:#000}}</style></body></html>"""
    ctx = browser.new_context(viewport={"width": len(columns) * (width + 12) + 8, "height": height + 40},
                              device_scale_factor=2)
    page = ctx.new_page()
    page.set_content(html)
    page.screenshot(path=str(out / f"{width}x{height}-uxp-{name}.png"), full_page=True)
    ctx.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_EXECUTABLE"), args=["--no-sandbox"])
    for width, height in [(390, 844), (360, 640), (320, 568)]:
        runs = [("변경 전", *scenario(browser, before_url, width, height)),
                ("변경 후", *scenario(browser, after_url, width, height))]
        for (_, shots, metrics), url in zip(runs, (before_url, after_url)):
            png, m = result_shot(browser, url, width, height)
            if png:
                shots["result"], metrics["result"] = png, m
        for path in (variants if width != 360 else []):
            runs.append((path.stem, *scenario(browser, after_url, width, height, path.read_text(encoding="utf-8"))))
        names = []
        for _, shots, _ in runs:
            names += [n for n in shots if n not in names]
        for name in names:
            composite(browser, width, height, [(label, shots.get(name)) for label, shots, _ in runs], name)
        if width == 390:
            for label, _, metrics in runs:
                for screen in ("pause", "tab-notice", "resume", "result", "card", "settings"):
                    if screen in metrics:
                        log("notice", f"{label} {screen} {json.dumps(metrics[screen], ensure_ascii=False)[:900]}")
        print(f"{width}x{height}: {len(names)} screens, columns={[r[0] for r in runs]}")
    browser.close()
