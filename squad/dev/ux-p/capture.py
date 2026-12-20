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
# The review gallery publishes at most 60 PNGs (mobile-review.py already writes 16), so a capture
# round writes one screen group: 3 sizes x 10 screens fits next to the mobile-review set. Earlier groups stay in their own galleries.
SCREEN_GROUPS = {
    "menus": ("landing", "settings", "log", "backup", "save", "levels", "card", "pause",
              "resume", "resume-drop", "hero", "tab-notice"),
    "rest": ("landing", "village", "village-resume", "training-status", "training-hero",
             "training-upg", "social", "late-status", "late-hero", "late-upg"),
}
FOCUS = SCREEN_GROUPS[os.getenv("UXP_GROUP", "rest")]

PRIME = Path(__file__).resolve().parent.parent.joinpath("ux-r", "mobile-review.py").read_text(encoding="utf-8")
PRIME = re.search(r'prime = """(.*?)"""', PRIME, re.S).group(1)
# Same fixture, continuing from an already settled save (no settlement re-check): levels first..last.
PRIME_MORE = (PRIME.replace("async (last=1) =>", "async ([first,last]) =>", 1)
              .replace("for(let L=1;", "for(let L=first;", 1)
              .replace("if(last>=15&&", "if(first===1&&last>=15&&", 1))

# Late save for layouts that must hold up to the C2 ending: the same owner fixture through the
# whole of C1 (115 levels), scenes and join acknowledgements on the way, then the product's own
# M02 commands buy the two remaining support slots, fill them and raise the leader.
LATE = """async (last=115) => {
  const {bootProductApp}=await import('/squad/assets/app/product.js');
  const {sceneNow}=await import('/squad/assets/app/commands.js');
  const {pendingAcquisitions}=await import('/squad/assets/br.js');
  const {campaignFacts,campaignCtx,battleActive}=await import('/squad/tests/ar-a01/fixtures.mjs');
  const app=await bootProductApp({locks:null,Channel:null});
  const ok=(r,w)=>{if(!r.ok)throw Error(w+' '+JSON.stringify(r));};
  let n=0;
  const scenes=async()=>{
    const r0=app.game().app.sceneRoute; if(r0)ok(await app.dispatch({type:'scene.route.ack',id:r0.id}),'route');
    await app.dispatch({type:'scene.enqueue',where:{kind:'after'}});
    for(let i=0;i<300;i++){
      const id=sceneNow(app.catalog,app.game()).nextId; if(!id)break;
      const sessionId='ux-late-'+(n++);
      ok(await app.dispatch({type:'owner',owner:'N01',command:{type:'start-scene',id,sessionId}}),'start');
      ok(await app.dispatch({type:'scene.finish',id,sessionId,read:false}),'finish');
      const r=app.game().app.sceneRoute; if(r)ok(await app.dispatch({type:'scene.route.ack',id:r.id}),'ack');
    }
    for(const {token} of pendingAcquisitions(app.view()))
      ok(await app.dispatch({type:'owner',owner:'N03',command:{type:'ack-acquisition',token,chooseLead:false}}),'acq');
  };
  for(let L=1;L<=last;L++){
    const runId='ux-late-l'+L;
    ok(await app.dispatch({type:'run.launch',runId,source:'campaign',mode:'campaign',
      active:battleActive(runId),day:{expectedDay:app.game().village.town.day}}),'launch '+L);
    ok(await app.settle({runId,source:'campaign',payload:{type:'campaign',facts:campaignFacts(runId,{L,end:90,peak:120}),ctx:campaignCtx}}),'settle '+L);
    if(L%5===0)await scenes();
  }
  await scenes();
  // The C1 ending acknowledged (as the ending screen does) opens the post-ending support slots.
  {const r=app.game().app.sceneRoute; if(r)ok(await app.dispatch({type:'scene.route.ack',id:r.id}),'route');}
  ok(await app.dispatch({type:'scene.enqueue',where:{kind:'ending',cycle:1}}),'enqueue ending');
  for(let i=0;i<20;i++){
    const id=sceneNow(app.catalog,app.game()).nextId; if(!id)break;
    const sessionId='ux-late-end-'+i;
    ok(await app.dispatch({type:'owner',owner:'N01',command:{type:'start-scene',id,sessionId}}),'start end');
    ok(await app.dispatch({type:'scene.finish',id,sessionId,read:false}),'finish end');
    const r=app.game().app.sceneRoute; if(r)ok(await app.dispatch({type:'scene.route.ack',id:r.id}),'ack end');
  }
  ok(await app.dispatch({type:'campaign.ending',cycle:1}),'ending');
  const M=c=>app.dispatch({type:'owner',owner:'M02',command:c});
  ok(await M({type:'set-lead',id:'mate:mungchi'}),'lead');
  ok(await M({type:'buy-slot'}),'slot'); ok(await M({type:'buy-slot'}),'slot');
  for(const id of ['fox','bori','nabi'])ok(await M({type:'toggle-support',id:'mate:'+id}),'sup');
  for(let i=0;i<6;i++)ok(await M({type:'raise-lead',id:'mate:mungchi'}),'raise');
  for(const id of ['start','fire','coin'])for(let i=0;i<4;i++)await M({type:'raise-upgrade',id});
}"""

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

    def landing():
        page.locator("#scrLanding").wait_for(state="visible")
        clear_notices()
        shot("landing", "#scrLanding")
    step("landing", landing)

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
                if "vn" not in shots:
                    page.wait_for_timeout(600)
                    shot("vn", "#storyVN")
                page.locator('#storyVN [data-vn="next"]').first.tap(timeout=3000)
            elif visible("#storySkip"):
                tap("#storySkip")
            elif visible("#joinConfirm"):
                tap("#joinConfirm")
            else:
                page.wait_for_timeout(250)
        page.wait_for_function("window.__squad?.mode === 'play'", timeout=5000)
        page.wait_for_timeout(1500)
        shot("battle", "#hud")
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

    def hero():
        clear_notices()
        tap("#scrLevels .camp-roster")
        page.locator("#scrHero").wait_for(state="visible")
        page.wait_for_timeout(400)
        shot("hero", "#scrHero")
    step("hero", hero)

    def result():
        # Finish the saved L2 run with the existing verification bot (window.__squad.auto,
        # already used by tests/town-flow.mjs) to reach the real result screen.
        clear_notices()
        if visible("#scrHero"):
            tap("#heroBack")
        page.locator("#resumeGo").wait_for(state="visible", timeout=4000)
        tap("#resumeGo")
        page.wait_for_function("window.__squad?.mode === 'pause'", timeout=8000)
        page.evaluate("window.__squad.auto = true")
        tap("#pResume")
        for _ in range(900):
            if visible("#scrResult"):
                break
            if visible("#scrPick") and "pick" not in shots:
                shot("pick", "#scrPick")
            if visible("#guide"):
                page.wait_for_timeout(350)
                page.locator("#guideOk").tap(timeout=3000)
            page.wait_for_timeout(200)
        page.locator("#scrResult").wait_for(state="visible", timeout=2000)
        page.wait_for_timeout(1200)
        shot("result", "#scrResult")
    step("result", result)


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

    # Settled village (existing owner fixture through L15, as in dev/ux-r/mobile-review.py).
    context = browser.new_context(viewport={"width": width, "height": height},
                                  device_scale_factor=2, is_mobile=True, has_touch=True,
                                  service_workers="block", reduced_motion="reduce")
    page = new_page()

    def village():
        page.goto(base + "dev/ux-r/test-prime")
        page.evaluate(PRIME, 15)
        page.goto(base, wait_until="domcontentloaded")
        page.wait_for_function("window.__squad?.mode === 'landing'")
        tap("#landingPlay")
        page.wait_for_function("window.__squad?.mode === 'title'")
        clear_notices()
        page.locator("#scrTown[data-static-village]").wait_for(state="visible")
        page.wait_for_timeout(600)
        clear_notices()
        shot("village", "#scrTown")
        # 훈련소: the group opens its first tab (부대 현황 after SSD7, 영웅 편성 before), then 영웅 편성 and 부대 강화.
        tap('#townFacilityList [data-group="training"]')
        page.locator("#scrHero").wait_for(state="visible")
        page.wait_for_timeout(500)
        if page.locator('#scrHero [data-village-tab="status"]').count():
            shot("training-status", "#scrHero")
            tap('#scrHero [data-village-tab="hero"]')
            page.locator('#scrHero [data-village-tab="hero"][aria-current="page"]').wait_for(timeout=4000)
            page.wait_for_timeout(500)
        shot("training-hero", "#scrHero")
        if page.locator('#scrHero [data-village-tab="upg"]').count():
            tap('#scrHero [data-village-tab="upg"]')
            page.locator("#scrUpg").wait_for(state="visible")
            page.wait_for_timeout(300)
            shot("training-upg", "#scrUpg")
            tap('#scrUpg [data-back="title"]')
        else:
            tap('#scrHero [data-back="title"]')
        page.locator("#scrTown[data-static-village]").wait_for(state="visible")
        clear_notices()
        for group, name, sel in (("social", "social", "#scrSocial"), ("administration", "admin", "#scrDeco")):
            # A historical before capture can still have the fourth group.
            if group == "administration" and not page.locator('[data-group="administration"]').count():
                continue
            tap(f'#townFacilityList [data-group="{group}"]')
            page.locator(sel).wait_for(state="visible")
            page.wait_for_timeout(300)
            shot(name, sel)
            tap(f'{sel} [data-back="title"]')
        vn = page.locator("#storyVN")
        try:
            vn.wait_for(state="visible", timeout=1600)
        except PWTimeout:
            pass
        if vn.is_visible():
            page.wait_for_timeout(600)
            shot("vn-town", "#storyVN")
            for _ in range(80):
                if not vn.is_visible():
                    break
                page.locator('#storyVN [data-vn="next"]').tap()
        tap('#townFacilityList [data-group="operations"]')
        page.locator("#scrLevels").wait_for(state="visible")
        shot("operations", "#scrLevels")
    step("village", village)

    def village_resume():
        # Same settled save: start the next sortie from the village, save-quit from pause,
        # and capture the village holding a resumable run (resume tab / card).
        clear_notices()
        if visible("#scrLevels"):
            tap("#levelsBack")  # the operations capture leaves 지역 선택 open over the village
        page.locator("#scrTown[data-static-village]").wait_for(state="visible")
        tap("#btnPlay")
        for _ in range(160):
            if page.evaluate("window.__squad?.mode") == "play":
                break
            if visible("#cardGo:not(.off)"):
                tap("#cardGo")
            elif visible('#storyVN [data-vn="next"]'):
                page.locator('#storyVN [data-vn="next"]').first.tap(timeout=3000)
            elif visible("#storySkip"):
                tap("#storySkip")
            elif visible("#joinConfirm"):
                tap("#joinConfirm")
            else:
                page.wait_for_timeout(250)
        page.wait_for_function("window.__squad?.mode === 'play'", timeout=5000)
        page.wait_for_timeout(1200)
        tap("#btnPause")
        page.locator("#scrPause").wait_for(state="visible")
        tap("#pSaveQuit")
        page.wait_for_function("window.__squad?.mode === 'title'", timeout=8000)
        clear_notices()
        page.locator("#scrTown[data-static-village]").wait_for(state="visible")
        page.locator("#resumeCard").wait_for(state="visible", timeout=6000)
        page.wait_for_timeout(800)
        clear_notices()  # a boot/difficulty notice can open after the return
        try:
            page.locator("#toast").wait_for(state="hidden", timeout=5000)
        except PWTimeout:
            pass
        shot("village-resume", "#scrTown")
        if visible("#resumeDrop"):
            tap("#resumeDrop")  # give-up asks first; nothing is abandoned here
            page.locator("#resumeConfirm").wait_for(state="visible")
            shot("village-resume-drop", "#scrTown")
    step("village-resume", village_resume)
    context.close()

    # Night raid: the first raid alert opens once L21 is reached (RAID_AT[0]+1), with the
    # guard formed by the same sync. Same owner fixture, settled one region further.
    context = browser.new_context(viewport={"width": width, "height": height},
                                  device_scale_factor=2, is_mobile=True, has_touch=True,
                                  service_workers="block", reduced_motion="reduce")
    page = new_page()

    def raid():
        page.goto(base + "dev/ux-r/test-prime")
        page.evaluate(PRIME, 15)
        page.evaluate(PRIME_MORE, [16, 21])
        page.goto(base, wait_until="domcontentloaded")
        page.wait_for_function("window.__squad?.mode === 'landing'")
        tap("#landingPlay")
        page.locator("#scrTown[data-static-village]").wait_for(state="visible")
        page.wait_for_timeout(600)
        clear_notices()
        page.locator("#raidBand").wait_for(state="visible", timeout=3000)
        tap("#raidBand")
        for _ in range(120):
            if visible("#scrRaid"):
                break
            if visible('#storyVN [data-vn="next"]'):
                page.locator('#storyVN [data-vn="next"]').first.tap(timeout=3000)
            else:
                clear_notices()
                page.wait_for_timeout(250)
        page.locator("#scrRaid").wait_for(state="visible", timeout=3000)
        page.wait_for_timeout(400)
        shot("raid", "#scrRaid")
    step("raid", raid)
    context.close()

    # Late save (whole of C1, three supports): training tabs as they look toward the C2 ending.
    # 115 settled levels take minutes per viewport, so only the head page plays them (the
    # before column shows 없음) and the job stays inside its time limit.
    if base == before_url:
        return shots, metrics
    context = browser.new_context(viewport={"width": width, "height": height},
                                  device_scale_factor=2, is_mobile=True, has_touch=True,
                                  service_workers="block", reduced_motion="reduce")
    page = new_page()

    def late():
        page.goto(base + "dev/ux-r/test-prime")
        page.evaluate(LATE, 115)
        page.goto(base, wait_until="domcontentloaded")
        page.wait_for_function("window.__squad?.mode === 'landing'")
        tap("#landingPlay")
        for _ in range(160):
            if visible("#scrTown[data-static-village]") and not visible("#storyVN"):
                break
            if visible('#storyVN [data-vn="next"]'):
                page.locator('#storyVN [data-vn="next"]').first.tap(timeout=3000)
            else:
                clear_notices()
                page.wait_for_timeout(250)
        page.locator("#scrTown[data-static-village]").wait_for(state="visible")
        clear_notices()
        page.locator("#toast").wait_for(state="hidden", timeout=15000)   # a raid report from the fast-forward
        tap('#townFacilityList [data-group="training"]')
        page.locator("#scrHero").wait_for(state="visible")
        page.wait_for_timeout(500)
        page.locator("#toast").wait_for(state="hidden", timeout=15000)
        if page.locator('#scrHero [data-village-tab="status"]').count():
            shot("late-status", "#scrHero")
            tap('#scrHero [data-village-tab="hero"]')
            page.locator('#scrHero [data-village-tab="hero"][aria-current="page"]').wait_for(timeout=4000)
            page.wait_for_timeout(500)
        shot("late-hero", "#scrHero")
        if page.locator('#scrHero [data-village-tab="upg"]').count():
            tap('#scrHero [data-village-tab="upg"]')
            page.locator("#scrUpg").wait_for(state="visible")
            page.wait_for_timeout(300)
            shot("late-upg", "#scrUpg")
    step("late", late)
    context.close()
    return shots, metrics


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
        for path in (variants if width != 360 else []):
            runs.append((path.stem, *scenario(browser, after_url, width, height, path.read_text(encoding="utf-8"))))
        names = []
        for _, shots, _ in runs:
            names += [n for n in shots if n not in names and n in FOCUS]
        for name in names:
            composite(browser, width, height, [(label, shots.get(name)) for label, shots, _ in runs], name)
        if width == 390:
            for label, _, metrics in runs:
                for screen in ("pause", "tab-notice", "resume", "card", "settings", "landing", "hero", "result", "vn", "battle", "village", "pick", "raid", "social", "admin", "operations", "vn-town"):
                    if screen in metrics:
                        log("notice", f"{label} {screen} {json.dumps(metrics[screen], ensure_ascii=False)[:900]}")
        print(f"{width}x{height}: {len(names)} screens {names}, columns={[r[0] for r in runs]}")
    browser.close()
