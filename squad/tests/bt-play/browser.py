"""BT 전투 제품 실제 플레이 검수(Chromium, Playwright).

저장소 루트를 / 로 띄운 정적 서버에서 실행한다(squad-bt-play 워크플로).
A. 제품 경로: 새 저장으로 /squad/ 를 열고 타이틀 → 출격 → 카드 → 전투(제품 봇 입력) → 결과 → 다음 레벨을
   P01 L1~L15(+첫 정착 화면)까지 실제 버튼으로 진행한다. 판마다 승패·별·보스·병력·오류를 기록한다.
B. 화면 조합: Test Lab 전투(같은 렌더러·제품 콘텐츠)를 휴대폰 크기 캔버스로 키워
   해상도(390×844 · 360×640 · 320×568) × 병력(11 · 50 · 205 · 1000) × 장면(진행 · 보스)을 찍는다.
C. 움직임: 같은 장면을 짧은 간격으로 여러 장 찍어 이어 붙인다(발 위치·흔들림 확인용).

화면 파일은 BT_PLAY_DIR에 남긴다. BT_PLAY_LOG_IMAGES=1이면 고른 화면을 작은 JPEG base64로 로그에 남긴다
(아티팩트를 받을 수 없는 검수 환경용 — 줄 머리 `IMG <이름> <base64>`).
페이지 오류는 실패로 센다. 결과 줄은 `PLAY <json>`.
"""
import base64
import io
import json
import os
import shutil
import sys
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

try:
    from PIL import Image
except Exception:  # pillow 없으면 몽타주·로그 이미지 생략
    Image = None

OUT = Path(os.getenv("BT_PLAY_DIR", "bt-play"))
OUT.mkdir(parents=True, exist_ok=True)
BASE = os.getenv("SQUAD_URL", "http://127.0.0.1:8070").rstrip("/")
LOG_IMAGES = os.getenv("BT_PLAY_LOG_IMAGES") == "1"
ONLY = set(filter(None, os.getenv("BT_PLAY_ONLY", "flow,views,motion").split(",")))
MAX_L = int(os.getenv("BT_PLAY_MAX_L", "15"))
errors = []
logged = set()


def report(kind, data):
    print("PLAY", json.dumps({"kind": kind, **data}, ensure_ascii=False), flush=True)


def log_image(name, png_bytes, width=360, quality=62):
    if not (LOG_IMAGES and Image):
        return
    im = Image.open(io.BytesIO(png_bytes)).convert("RGB")
    if im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, "JPEG", quality=quality)
    print("IMG", name, base64.b64encode(buf.getvalue()).decode(), flush=True)
    logged.add(name)


def shot(page, name, log=False, locator=None, width=360, near=None):
    path = OUT / f"{name}.png"
    target = locator if locator is not None else page
    png = target.screenshot(path=str(path))
    if log:
        log_image(name, png, width=width)
        if near and Image:
            log_image(name + "-near", crop_png(png, near), width=640, quality=72)
    return png


def crop_png(png, box):
    """box = (x0, y0, x1, y1) 비율. 잘라 PNG 바이트로."""
    im = Image.open(io.BytesIO(png))
    w, h = im.size
    c = im.crop((round(box[0] * w), round(box[1] * h), round(box[2] * w), round(box[3] * h)))
    buf = io.BytesIO()
    c.save(buf, "PNG")
    return buf.getvalue()


def montage(name, pngs, cols=4, width=1200):
    if not (Image and pngs):
        return
    ims = [Image.open(io.BytesIO(p)).convert("RGB") for p in pngs]
    w, h = ims[0].size
    rows = (len(ims) + cols - 1) // cols
    sheet = Image.new("RGB", (w * cols, h * rows), (0, 0, 0))
    for i, im in enumerate(ims):
        sheet.paste(im, ((i % cols) * w, (i // cols) * h))
    if sheet.width > width:
        sheet = sheet.resize((width, round(sheet.height * width / sheet.width)), Image.LANCZOS)
    buf = io.BytesIO()
    sheet.save(buf, "PNG")
    (OUT / f"{name}.png").write_bytes(buf.getvalue())
    log_image(name, buf.getvalue(), width=width, quality=70)


def page_for(browser, w, h, label):
    ctx = browser.new_context(viewport={"width": w, "height": h}, is_mobile=True, has_touch=True, device_scale_factor=2)
    page = ctx.new_page()
    page.on("pageerror", lambda e: errors.append(f"{label} pageerror: {e}"))
    page.on("console", lambda m: errors.append(f"{label} console.{m.type}: {m.text}") if m.type == "error" else None)
    page.route("https://fonts.googleapis.com/**", lambda r: r.fulfill(status=200, content_type="text/css", body=""))
    page.route("https://fonts.gstatic.com/**", lambda r: r.fulfill(status=404, body=""))
    return ctx, page


VISIBLE = """(id) => { const e = document.getElementById(id); if (!e) return false; if (e.hidden) return false;
  const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden') return false;
  const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }"""

STATE = """() => { const q = window.__squad; if (!q) return null; const s = q.state; const d = q.data || {};
  const b = s && s.boss; const vis = (id) => { const e = document.getElementById(id); if (!e || e.hidden) return false;
    const st = getComputedStyle(e); return st.display !== 'none' && st.visibility !== 'hidden' && e.getBoundingClientRect().height > 0; };
  return { mode: q.mode, L: s && s.L != null ? s.L : (s && s.lv ? s.lv.L : null), phase: s && s.phase, t: s && s.t,
    n: s && s.squad ? s.squad.n : null, z: s && s.squad ? Math.round(s.squad.z) : null,
    boss: b ? { def: b.def, name: b.name, hp: Math.ceil(b.hp || 0), max: Math.ceil(b.max || b.hpMax || 0), dead: !!b.dead, king: !!b.king } : null,
    maxL: d.maxL | 0, coins: d.coins | 0,
    screens: ['scrStory','scrJoin','scrNotice','guide','infoPop','scrCard','scrResult','scrTown','scrDawn','scrPick','scrPause','scrEnding','scrLoad','tut','townNews','scrRaid','scrRaidRes'].filter(vis),
    hud: (document.getElementById('hudL') || {}).textContent };
}"""


def click(page, sel):
    try:
        page.locator(sel).first.click(timeout=1500, force=True)
        return True
    except Exception:
        try:
            page.locator(sel).first.evaluate("b => b.click()")
            return True
        except Exception:
            return False


def advance_overlays(page, st):
    """VN·합류·알림·안내를 넘긴다. 넘긴 것이 있으면 이름을 돌려준다."""
    scr = st["screens"]
    if "scrStory" in scr:
        for sel in ("[data-vn=skip]", ".vn-options button", "[data-vn=next]", "#storySkip", "#storyNext", "[data-vn=exit]"):
            loc = page.locator(sel)
            for i in range(loc.count()):
                el = loc.nth(i)
                try:
                    if el.is_visible() and el.is_enabled():
                        el.click(timeout=1500, force=True)
                        return "story:" + sel
                except Exception:
                    pass
        return None
    if "scrJoin" in scr:
        for sel in ("#joinMotionContinue", "#joinSkip", "#joinConfirm"):
            if page.evaluate(VISIBLE, sel[1:]) and click(page, sel):
                return "join"
        return None
    if "scrNotice" in scr:
        btns = page.locator("#noticeBtns button")
        if btns.count():
            prim = page.locator("#noticeBtns button.primary")
            (prim.first if prim.count() else btns.first).click(force=True)
            return "notice"
    if "guide" in scr:
        click(page, "#guideOk") or click(page, "#guide")
        return "guide"
    if "infoPop" in scr:
        click(page, "#infoOk")
        return "info"
    if "townNews" in scr and page.evaluate(VISIBLE, "townNewsClose"):
        click(page, "#townNewsClose")
        return "news"
    if "tut" in scr:
        click(page, "#tut")
        return "tut"
    return None


def flow(browser):
    ctx, page = page_for(browser, 390, 844, "flow")
    page.goto(BASE + "/squad/", wait_until="domcontentloaded", timeout=120000)
    page.wait_for_function("window.__squad && ['title','play','card'].includes(window.__squad.mode) || document.getElementById('scrStory') && !document.getElementById('scrStory').hidden", timeout=120000)
    t0 = time.time()
    levels = {}
    cur = None
    shots = {}
    first_title = True
    last_mode = None
    stuck_since = time.time()
    last_sig = None
    want_shots = {1: ("start", "gate", "boss", "result"), 5: ("boss", "result"), 10: ("boss",), 15: ("start", "boss", "result")}
    while time.time() - t0 < 1500:
        st = page.evaluate(STATE)
        if not st:
            page.wait_for_timeout(200)
            continue
        sig = (st["mode"], tuple(st["screens"]), st["phase"], st["n"], st["z"])
        if sig != last_sig:
            last_sig, stuck_since = sig, time.time()
        elif time.time() - stuck_since > 45:
            report("stuck", {"state": st})
            shot(page, f"stuck-{st['mode']}", log=True)
            break
        mode = st["mode"]
        if mode != last_mode:
            report("mode", {"mode": mode, "screens": st["screens"], "maxL": st["maxL"], "hud": st["hud"]})
            last_mode = mode
        if mode == "play":
            page.evaluate("window.__squad.auto = true")
            L = int(st["hud"]) if (st["hud"] or "").isdigit() else None
            if L and L != cur:
                cur = L
                levels.setdefault(L, {"L": L, "startN": st["n"], "bosses": set(), "minN": st["n"], "maxN": st["n"]})
                if "start" in want_shots.get(L, ()):
                    page.wait_for_timeout(1200)
                    shot(page, f"flow-L{L:02d}-start", log=True, width=390, near=(0.04, 0.40, 0.96, 0.98))
            rec = levels.get(cur)
            if rec:
                if st["n"] is not None:
                    rec["minN"] = min(rec["minN"], st["n"]); rec["maxN"] = max(rec["maxN"], st["n"])
                if st["boss"]:
                    rec["bosses"].add((st["boss"]["def"], st["boss"]["name"]))
                    if "boss" in want_shots.get(cur, ()) and not shots.get((cur, "boss")) and st["phase"] == "arena":
                        page.wait_for_timeout(2500)
                        shot(page, f"flow-L{cur:02d}-boss", log=True, width=390, near=(0.04, 0.10, 0.96, 0.70))
                        shots[(cur, "boss")] = 1
                if "gate" in want_shots.get(cur, ()) and not shots.get((cur, "gate")) and (st["t"] or 0) > 6:
                    shot(page, f"flow-L{cur:02d}-gate", log=True, width=390, near=(0.04, 0.40, 0.96, 0.98))
                    shots[(cur, "gate")] = 1
            ov = advance_overlays(page, st)
            page.wait_for_timeout(250 if not ov else 300)
            continue
        ov = advance_overlays(page, st)
        if ov:
            report("overlay", {"what": ov, "mode": mode, "maxL": st["maxL"]})
            page.wait_for_timeout(400)
            continue
        if mode == "result" or "scrResult" in st["screens"]:
            title = page.inner_text("#resTitle")
            stars = page.locator("#resStars").inner_text() if page.evaluate(VISIBLE, "resStars") else ""
            prim = page.inner_text("#resPrimary")
            rec = levels.get(cur, {"L": cur})
            if not rec.get("done"):
                rec.update(done=True, title=title, stars=stars.strip(), primary=prim, endN=st["n"], maxL=st["maxL"], coins=st["coins"],
                           secs=round(time.time() - t0))
                rec["bosses"] = sorted(rec.get("bosses", set()))
                report("level", rec)
                if "result" in want_shots.get(cur, ()):
                    shot(page, f"flow-L{cur:02d}-result", log=True)
            if st["maxL"] >= MAX_L and ("마을" in prim):
                click(page, "#resPrimary")
                page.wait_for_timeout(2500)
                for _ in range(40):
                    s2 = page.evaluate(STATE)
                    if not advance_overlays(page, s2):
                        break
                    page.wait_for_timeout(500)
                shot(page, "flow-after-L15", log=True)
                report("end", {"state": page.evaluate(STATE)})
                break
            click(page, "#resPrimary")
            page.wait_for_timeout(600)
            continue
        if mode == "title":
            if first_title:
                shot(page, "flow-title", log=True)
                first_title = False
            if st["maxL"] >= MAX_L:
                report("end", {"state": st})
                break
            click(page, "#btnPlay")
            page.wait_for_timeout(700)
            continue
        if mode == "card":
            if page.evaluate("!document.getElementById('cardGo').classList.contains('off')") and page.evaluate(VISIBLE, "cardGo"):
                click(page, "#cardGo")
            page.wait_for_timeout(300)
            continue
        if mode == "pick":
            page.evaluate("window.__squad.auto = true")
        page.wait_for_timeout(300)
    report("flow-summary", {"levels": len([l for l in levels.values() if l.get("done")]),
                            "won": [l["L"] for l in levels.values() if l.get("done") and l.get("primary") != "다시 도전"],
                            "lost": [l["L"] for l in levels.values() if l.get("primary") == "다시 도전"],
                            "secs": round(time.time() - t0)})
    ctx.close()


LAB_CSS = "#frame{max-width:none!important;width:%dpx!important;height:%dpx!important;aspect-ratio:auto!important}"


def lab(browser, w, h, q, label):
    ctx, page = page_for(browser, w, h, label)
    page.add_init_script("document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent=%r;document.head.appendChild(s);});" % (LAB_CSS % (w, h)))
    page.goto(BASE + "/squad/testlab/index.html?" + q, wait_until="domcontentloaded", timeout=120000)
    page.wait_for_function("document.getElementById('status').textContent.startsWith('실행')", timeout=60000)
    return ctx, page


def views(browser):
    cases = []
    for (w, h) in ((390, 844), (360, 640), (320, 568)):
        for n in (11, 50, 205, 1000):
            cases.append((w, h, n, "stage", 1, 4500))
        cases.append((w, h, 205, "boss", 15, 5500))
        cases.append((w, h, 50, "boss", 5, 5000))
    for w, h, n, sc, L, wait in cases:
        q = f"level={L}&scenario={sc}&troops={n}&auto=1&speed=1&hdArt=1&lowq=0&hero=mungchi"
        ctx, page = lab(browser, w, h, q, f"lab{w}")
        page.wait_for_timeout(wait)
        name = f"view-{w}x{h}-{sc}-L{L}-n{n}"
        log = (w == 390) or (w == 320 and n in (50, 205)) or (sc == "boss" and w == 360)
        png = shot(page, name, log=log, locator=page.locator("#cv"), width=390)
        if Image and (w == 390 or (w == 320 and n in (11, 205))):
            log_image(name + "-near", crop_png(png, (0.08, 0.50, 0.92, 0.95)), width=640, quality=72)
        info = page.evaluate("() => { const m = document.getElementById('meter').textContent; return m; }")
        report("view", {"name": name, "meter": info})
        ctx.close()


def motion(browser):
    for (sc, L, n, wait, tag) in (("stage", 1, 11, 2500, "run11"), ("stage", 1, 205, 2500, "run205"), ("boss", 15, 50, 4200, "boss15")):
        ctx, page = lab(browser, 390, 844, f"level={L}&scenario={sc}&troops={n}&auto=1&speed=1&hdArt=1&lowq=0&hero=mungchi", "motion")
        page.wait_for_timeout(wait)
        cv = page.locator("#cv")
        frames = []
        for i in range(8):
            frames.append(crop_png(cv.screenshot(), (0.22, 0.62, 0.78, 0.92)))
            page.wait_for_timeout(40)
        montage(f"motion-{tag}", frames, cols=4, width=1100)
        ctx.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium") or None,
                                 args=["--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows"])
    try:
        if "views" in ONLY:
            views(browser)
        if "motion" in ONLY:
            motion(browser)
        if "flow" in ONLY:
            flow(browser)
    finally:
        browser.close()

real = [e for e in errors if "favicon" not in e]
report("errors", {"count": len(real), "list": real[:40]})
if real:
    sys.exit(1)
