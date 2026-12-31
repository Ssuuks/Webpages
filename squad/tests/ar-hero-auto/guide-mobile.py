"""Product L2: first skill guide spotlight, deliberate touch and portrait at 320/360/390.
Set SQUAD_URL and CHROMIUM_PATH. Start each viewport in a separate test-only save.
The first direct mode tap must dismiss AND change the persisted setting exactly once.
At 390px also check first direct skill tap, not a synthetic guide event.
"""
import ast
import os
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

base = os.getenv("SQUAD_URL", "http://127.0.0.1:8060/squad/").rstrip("/") + "/"
# Reuse the existing L2 owner fixture without importing and running its different smoke.
prime = next(ast.literal_eval(n.value) for n in ast.parse(Path(__file__).with_name("mobile.py").read_text()).body
             if isinstance(n, ast.Assign) and any(isinstance(t, ast.Name) and t.id == "prime" for t in n.targets))
allowed = {"난이도가 새로 맞춰졌어요":"알겠어요","마을과 이야기가 생겼어요":"알겠어요","진행을 지키는 방법":"다음에"}

def capture(page, tag):
    if os.getenv("RESULT_SHOTS"):
        page.screenshot(path=str(Path(os.environ["RESULT_SHOTS"]) / f"guide-{tag}-{page.viewport_size['width']}.png"))

def enter(page):
    page.route(base+"dev/ux-r/test-prime",lambda r:r.fulfill(body="<html></html>",content_type="text/html"))
    page.clock.install()
    page.goto(base+"dev/ux-r/test-prime")
    page.evaluate(prime,1)
    page.goto(base,wait_until="domcontentloaded")
    page.wait_for_function("window.__squad?.mode==='landing'",timeout=30000)
    page.locator("#landingPlay").tap()
    for _ in range(180):
        if page.locator("#scrNotice").is_visible():
            title=page.locator("#noticeTitle").inner_text()
            assert title in allowed,title
            page.locator("#scrNotice").get_by_role("button",name=allowed[title],exact=True).tap()
        elif page.locator('#storyVN [data-vn="skip"]').is_visible():
            page.locator('#storyVN [data-vn="skip"]').tap()
        elif page.locator("#scrJoin").is_visible():
            for selector in ("#joinSkip","#joinMotionContinue","#joinConfirm"):
                p=page.locator(selector)
                if p.is_visible() and p.is_enabled():p.tap();break
        elif page.evaluate("window.__squad?.mode==='play'"):
            break
        elif page.locator("#scrCard #cardGo:not(.off)").is_visible():
            page.locator("#cardGo").tap()
        elif page.locator("#levelGrid .lv.cur").is_visible():
            page.locator("#levelGrid .lv.cur").tap()
        page.clock.run_for(180)
    assert page.evaluate("__squad.mode==='play' && __squad.state.L===2 && __squad.state.hero.id==='mungchi' && !__squad.auto")
    assert page.evaluate("!__squad.data.set.autoSkill"), "test must begin in manual mode"

def wait_skill_guide(page, context):
    cdp=context.new_cdp_session(page)
    touching=False
    try:
        for _ in range(180):
            if page.locator("#guideOk").is_visible():
                if touching:
                    cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]});touching=False
                if page.locator("#guideHead").inner_text()=="대장 스킬":
                    page.clock.run_for(300) # guide's existing 250ms protection; battle remains paused
                    return
                page.clock.run_for(300)
                page.locator("#guideOk").tap()
            p=page.evaluate("""() => {
              const {state:s,mode}=window.__squad,q=s?.squad;
              const row=s?.rows.find(r=>!r.done&&r.z>=q.z&&r.z-q.z<15);
              const best=row?.cells.filter(c=>['add','mul','unit'].includes(c.op)).sort((a,b)=>(b.op==='mul'?b.v*q.n:b.v)-(a.op==='mul'?a.v*q.n:a.v))[0];
              return {mode,x:q?.x,target:best?(best.x0+best.x1)/2:null};
            }""")
            assert p["mode"]=="play",p
            if p["target"] is not None:
                w,h=page.viewport_size["width"],page.viewport_size["height"]
                x=max(30,min(w-30,w/2+(p["target"]-p["x"])*45));y=h*.77
                if not touching:
                    cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[{"x":w/2,"y":y,"id":1}]});touching=True
                cdp.send("Input.dispatchTouchEvent",{"type":"touchMove","touchPoints":[{"x":x,"y":y,"id":1}]})
            elif touching:
                cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]});touching=False
            page.clock.run_for(240)
        raise AssertionError("first skill guide not seen")
    finally:
        if touching:cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})

def assert_spot(page):
    page.wait_for_function("document.querySelector('#skillFace canvas')?.width===128")
    info=page.evaluate("""() => {
      const box=id=>{const r=document.getElementById(id).getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom}};
      const guide=box('guideSpot'),mode=box('skillMode'),face=box('skillBtn');
      const portrait=document.querySelector('#skillFace canvas'), r=portrait.getBoundingClientRect();
      const inner=document.getElementById('skillFace');
      return {guide,mode,face,portrait:[r.width,r.height],
        faceCanvas:[portrait.width,portrait.height],innerContent:[inner.clientWidth,inner.clientHeight],target:document.elementFromPoint((mode.left+mode.right)/2,(mode.top+mode.bottom)/2).id,
        opaque:getComputedStyle(document.getElementById('skillMode')).visibility};
    }""")
    assert info["faceCanvas"]==[128,128] and abs(info["portrait"][0]-info["portrait"][1])<1,info
    assert all(abs(a-b)<1 for a,b in zip(info["portrait"],info["innerContent"])),info
    assert info["opaque"]=="visible" and info["target"]=="guide",info
    assert page.locator('#guide .guide-card').evaluate("e=>e.getBoundingClientRect().bottom <= document.getElementById('guideSpot').getBoundingClientRect().top - 1"), info
    for id in ("mode","face"):
        for k in ("left","top"):assert info["guide"][k]<=info[id][k]+1,info
        for k in ("right","bottom"):assert info["guide"][k]>=info[id][k]-1,info
    assert info["face"]["top"]>=info["mode"]["bottom"],info

def wait_mode(page, enabled):
    # The battle clock stays frozen; the real settings transaction can still
    # complete asynchronously (IndexedDB). Poll by wall time, not simulated RAF.
    deadline=time.monotonic()+8
    while time.monotonic()<deadline:
        info=page.evaluate("""() => ({auto:__squad.data.set.autoSkill,
            pressed:document.getElementById('skillMode').getAttribute('aria-pressed'),
            busy:document.getElementById('skillMode').disabled})""")
        if info=={"auto":enabled,"pressed":str(enabled).lower(),"busy":False}:return
        time.sleep(.05)
    raise AssertionError(f"mode not committed: expected {enabled}, got {info}")

def tap_control(page, selector):
    box=page.locator(selector).bounding_box()
    page.touchscreen.tap(box["x"]+box["width"]/2,box["y"]+box["height"]/2)

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"],args=["--no-sandbox","--disable-dev-shm-usage"])
    for w,h,action in [(320,568,"mode"),(360,640,"mode"),(390,844,"mode"),(390,844,"skill")]:
        context=browser.new_context(viewport={"width":w,"height":h},is_mobile=True,has_touch=True,device_scale_factor=1,service_workers="block",reduced_motion="reduce")
        page=context.new_page()
        page.set_default_timeout(8000)
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        enter(page);wait_skill_guide(page,context);assert_spot(page)
        capture(page,"before-"+action)
        # Freeze while the guide already holds battle. Otherwise auto can
        # correctly cast during Playwright's asynchronous assertion window.
        page.clock.pause_at(page.evaluate("Date.now()/1000")+1)
        before=page.evaluate("({uses:__squad.state.stats.heroUses,t:__squad.state.t})")
        # Coordinate tap is intentional: the guide owns hit testing.
        tap_control(page,"#skillMode" if action=="mode" else "#skillBtn")
        assert page.locator("#guide").is_hidden()
        if action=="mode":
            wait_mode(page,True)
            assert page.evaluate("({uses:__squad.state.stats.heroUses,t:__squad.state.t})")==before
            # Turn auto back off before any battle tick. A wrongly queued
            # manual cast from the initial mode tap would now fire even in manual.
            tap_control(page,"#skillMode")
            wait_mode(page,False)
            page.clock.run_for(160)
            assert page.evaluate("__squad.state.stats.heroUses")==before["uses"]
            assert page.evaluate("__squad.state.t")>before["t"]
            # Restore auto using the real button for the after capture.
            tap_control(page,"#skillMode")
            wait_mode(page,True)
        else:
            assert not page.evaluate("__squad.data.set.autoSkill")
            page.clock.run_for(160)
            assert page.evaluate("__squad.state.stats.heroUses")==before["uses"]+1
        page.clock.resume()
        capture(page,"after-"+action)
        assert not errors,errors
        print(f"PASS {w}x{h} first guide {action}",flush=True)
        context.close()
    browser.close()
