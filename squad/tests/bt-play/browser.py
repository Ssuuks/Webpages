"""BT 전투 제품 실제 플레이 검수(Chromium, Playwright).

저장소 루트를 / 로 띄운 정적 서버에서 실행한다(squad-bt-play 워크플로).
A. 제품 경로: 새 저장으로 /squad/ 를 열고 첫 화면 → 시작 → 레벨 → 카드 → 전투(제품 봇 입력) → 결과 → 다음 레벨을
   P01 L1~L15(+첫 정착 마을)까지 실제 버튼으로 진행한다. 판마다 승패·별·보스·병력·오류를 기록한다.
R. 지역 대표판(BT_PLAY_REP): L-1까지 기존 owner fixture로 정착시키고(강화는 실제 코인으로 EXPECT까지 구매 시도)
   L을 실제 화면·제품 봇으로 1판 진행한다. 결과 화면 이후로는 가지 않는다.
B. 화면 조합: Test Lab 전투(같은 렌더러·제품 콘텐츠)를 휴대폰 크기 캔버스로 키워
   해상도(390×844 · 360×640 · 320×568) × 병력(50 · 100 · 200 · 1000, 390은 저화질도) × 장면(진행 · 보스)을 찍는다.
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
ONLY = set(filter(None, os.getenv("BT_PLAY_ONLY", "flow,views,motion,rep").split(",")))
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


PRIME = """async ({last, up}) => {
  const {bootProductApp}=await import('/squad/assets/app/product.js');
  const {sceneNow}=await import('/squad/assets/app/commands.js');
  const {pendingAcquisitions}=await import('/squad/assets/br.js');
  const {campaignFacts,campaignCtx,battleActive}=await import('/squad/tests/ar-a01/fixtures.mjs');
  const app=await bootProductApp({locks:null,Channel:null});
  const ok=r=>{if(!r.ok)throw Error(JSON.stringify(r));};
  const drain=async(tag)=>{
    for(let i=0;i<400;i++){
      const id=sceneNow(app.catalog,app.game()).nextId; if(!id)break;
      const sessionId='bt-play-'+tag+'-'+i;
      ok(await app.dispatch({type:'owner',owner:'N01',command:{type:'start-scene',id,sessionId}}));
      ok(await app.dispatch({type:'scene.finish',id,sessionId,read:false}));
      const route=app.game().app.sceneRoute; if(route)ok(await app.dispatch({type:'scene.route.ack',id:route.id}));
    }
    const c=app.game().app.sceneRoute; if(c)ok(await app.dispatch({type:'scene.route.ack',id:c.id}));
    for(const {token} of pendingAcquisitions(app.view()))
      ok(await app.dispatch({type:'owner',owner:'N03',command:{type:'ack-acquisition',token,chooseLead:false}}));
  };
  for(let L=1;L<=last;L++){
    const runId='bt-play-l'+L;
    ok(await app.dispatch({type:'run.launch',runId,source:'campaign',mode:'campaign',active:battleActive(runId),day:{expectedDay:app.game().village.town.day}}));
    ok(await app.settle({runId,source:'campaign',payload:{type:'campaign',facts:campaignFacts(runId,{L}),ctx:campaignCtx}}));
    ok(await app.dispatch({type:'scene.enqueue',where:{kind:'after'}}));
    await drain('l'+L);
  }
  await app.dispatch({type:'owner',owner:'M02',command:{type:'set-lead',id:'mate:mungchi'}});
  // 강화는 실제 코인으로 산다(테스트가 코인을 만들지 않는다). 기대 강화(EXPECT)까지 사 보고 실제로 오른 단계를 돌려준다.
  const got={};
  for(const id of ['start','fire','coin']){
    for(let i=0;i<(up[id]|0);i++){const r=await app.dispatch({type:'owner',owner:'M02',command:{type:'raise-upgrade',id}});if(!r.ok)break;}
  }
  for(let i=0;i<(up.heroLv|0)-1;i++){const r=await app.dispatch({type:'owner',owner:'M02',command:{type:'raise-lead',id:'mate:mungchi'}});if(!r.ok)break;}
  const g=app.game();
  return {upgrades:g.roster?.upgrades??null, lead:(g.roster?.members?.["mate:mungchi"]?.level)??null};
}"""


def advance(page):
    """VN·합류·알림·안내 한 단계 넘기기. 넘겼으면 이름, 아니면 None."""
    if page.evaluate(VISIBLE, "scrNotice"):
        btns = page.locator("#noticeBtns button")
        if btns.count():
            title = page.inner_text("#noticeTitle")[:40] if page.locator("#noticeTitle").count() else ""
            texts = [btns.nth(i).inner_text().strip() for i in range(btns.count())]
            # 백업·외부 이동 같은 곁가지로 빠지지 않게 '다음에/알겠어요/확인'을 먼저 누른다
            pick = next((i for want in ("다음에", "알겠어요", "확인", "닫기") for i, t in enumerate(texts) if t == want), None)
            if pick is None:
                prim = page.locator("#noticeBtns button.primary")
                (prim.first if prim.count() else btns.first).click(force=True)
            else:
                btns.nth(pick).click(force=True)
            return "notice:" + title
    if page.evaluate(VISIBLE, "scrStory"):
        vn = page.locator("#storyVN")
        if vn.count() and vn.is_visible():
            for sel in ("[data-vn=skip]", ".vn-options button", "[data-vn=next]", "[data-vn=exit]"):
                loc = page.locator(sel)
                for i in range(loc.count()):
                    el = loc.nth(i)
                    try:
                        if el.is_visible() and el.is_enabled():
                            el.click(timeout=1500, force=True)
                            return "story:" + sel
                    except Exception:
                        pass
            page.keyboard.press("Escape")
            return "story:esc"
        for sel in ("#storySkip", "#storyNext", "#storyBox"):
            if page.locator(sel).count() and page.locator(sel).first.is_visible():
                click(page, sel)
                return "story:" + sel
        return None
    if page.evaluate(VISIBLE, "scrJoin"):
        for sel in ("#joinSkip", "#joinMotionContinue", "#joinConfirm"):
            if page.evaluate(VISIBLE, sel[1:]) and click(page, sel):
                return "join"
        return None
    for vid, sel, name in (("guide", "#guideOk", "guide"), ("infoPop", "#infoOk", "info"), ("townNews", "#townNewsClose", "news"), ("tut", "#tut", "tut")):
        if page.evaluate(VISIBLE, vid):
            click(page, sel)
            return name
    return None


def drive(page, rec_levels, want_shots, stop, budget, tag):
    """제품 화면을 실제 버튼으로 진행한다. stop(rec, st, prim)이 True면 결과 화면에서 멈춘다."""
    t0 = time.time()
    cur, shots, last_mode, last_sig, stuck_since = None, {}, None, None, time.time()
    while time.time() - t0 < budget:
        st = page.evaluate(STATE)
        if not st:
            page.wait_for_timeout(200)
            continue
        sig = (st["mode"], tuple(st["screens"]), st["phase"], st["n"], st["z"])
        if sig != last_sig:
            last_sig, stuck_since = sig, time.time()
        elif time.time() - stuck_since > 45:
            report("stuck", {"tag": tag, "state": st})
            shot(page, f"{tag}-stuck-{st['mode']}", log=True)
            return "stuck"
        mode = st["mode"]
        if mode != last_mode:
            report("mode", {"tag": tag, "mode": mode, "screens": st["screens"], "maxL": st["maxL"], "hud": st["hud"]})
            last_mode = mode
        page.evaluate("window.__squad && (window.__squad.auto = true)")
        if mode == "play":
            L = int(st["hud"]) if (st["hud"] or "").isdigit() else None
            if L and L != cur:
                cur = L
                rec_levels.setdefault(L, {"L": L, "startN": st["n"], "bosses": set(), "minN": st["n"], "maxN": st["n"]})
                if "start" in want_shots.get(L, ()):
                    page.wait_for_timeout(1200)
                    shot(page, f"{tag}-L{L:03d}-start", log=True, width=390, near=(0.04, 0.40, 0.96, 0.98))
            rec = rec_levels.get(cur)
            if rec:
                if st["n"] is not None:
                    rec["minN"] = min(rec["minN"], st["n"]); rec["maxN"] = max(rec["maxN"], st["n"])
                if st["boss"]:
                    rec["bosses"].add(st["boss"]["def"])
                    if st["phase"] == "arena" and rec.get("arenaN") is None:
                        rec["arenaN"] = st["n"]; rec["bossMax"] = st["boss"]["max"]
                    if "boss" in want_shots.get(cur, ()) and not shots.get((cur, "boss")) and st["phase"] == "arena":
                        # 보스 첫 안내(판이 멈춘다)는 보스전 시작 뒤 조금 있다 뜬다. 뜰 때까지(최대 6초) 기다려 닫고 실제 보스전 화면을 찍는다
                        seen = False
                        for _ in range(30):
                            if page.evaluate(VISIBLE, "guide"):
                                seen = True
                                page.wait_for_timeout(400)
                                advance(page)
                            elif seen:
                                break
                            page.wait_for_timeout(200)
                        page.wait_for_timeout(1800)
                        shot(page, f"{tag}-L{cur:03d}-boss", log=True, width=390, near=(0.04, 0.10, 0.96, 0.70))
                        shots[(cur, "boss")] = 1
                if "gate" in want_shots.get(cur, ()) and not shots.get((cur, "gate")) and (st["t"] or 0) > 6:
                    shot(page, f"{tag}-L{cur:03d}-gate", log=True, width=390, near=(0.04, 0.40, 0.96, 0.98))
                    shots[(cur, "gate")] = 1
                if st["boss"] and st["phase"] == "arena":
                    rec["bossLeft"] = st["boss"]["hp"]
            if advance(page):
                page.wait_for_timeout(300)
            else:
                page.wait_for_timeout(250)
            continue
        ov = advance(page)
        if ov:
            report("overlay", {"tag": tag, "what": ov, "mode": mode, "maxL": st["maxL"]})
            page.wait_for_timeout(400)
            continue
        if mode == "result" or "scrResult" in st["screens"]:
            title = page.inner_text("#resTitle")
            page.wait_for_timeout(1400)  # 별은 350ms+300ms 간격으로 하나씩 켜진다
            stars = page.locator("#resStars span.on").count() if page.evaluate(VISIBLE, "resStars") else 0
            prim = page.inner_text("#resPrimary")
            rec = rec_levels.get(cur, {"L": cur})
            if not rec.get("done"):
                rec.update(done=True, title=title, stars=stars, primary=prim,
                           endN=st["n"], maxL=st["maxL"], coins=st["coins"], secs=round(time.time() - t0))
                rec["bosses"] = sorted(rec.get("bosses", set()))
                report("level", {"tag": tag, **rec})
                if "result" in want_shots.get(cur, ()):
                    shot(page, f"{tag}-L{cur:03d}-result", log=True)
            if stop(rec, st, prim):
                return "stop"
            click(page, "#resPrimary")
            page.wait_for_timeout(600)
            continue
        if page.locator("#levelGrid .lv.cur").count() and page.locator("#levelGrid .lv.cur").first.is_visible():
            click(page, "#levelGrid .lv.cur")
            page.wait_for_timeout(700)
            continue
        if mode == "title" and page.evaluate(VISIBLE, "btnPlay"):
            click(page, "#btnPlay")
            page.wait_for_timeout(700)
            continue
        if mode == "landing" and page.evaluate(VISIBLE, "landingPlay"):
            click(page, "#landingPlay")
            page.wait_for_timeout(700)
            continue
        if mode == "card":
            goal = page.evaluate("(document.getElementById('cardGoal')||{}).textContent||''")
            if goal and goal != shots.get("cardGoal"):
                shots["cardGoal"] = goal
                report("card", {"tag": tag, "goal": goal, "hud": st["hud"]})
            if page.evaluate("!document.getElementById('cardGo').classList.contains('off')") and page.evaluate(VISIBLE, "cardGo"):
                click(page, "#cardGo")
            page.wait_for_timeout(300)
            continue
        page.wait_for_timeout(300)
    report("timeout", {"tag": tag, "state": page.evaluate(STATE)})
    return "timeout"


def flow(browser):
    """새 저장으로 P01 L1~MAX_L을 실제 제품 화면으로 진행한다(첫 정착 마을까지)."""
    ctx, page = page_for(browser, 390, 844, "flow")
    page.goto(BASE + "/squad/", wait_until="domcontentloaded", timeout=120000)
    page.wait_for_function("window.__squad && window.__squad.mode && window.__squad.mode !== 'boot'", timeout=120000)
    shot(page, "flow-landing", log=True)
    levels = {}
    want = {1: ("start", "gate", "boss", "result"), 5: ("boss", "result"), 10: ("boss",), 15: ("start", "boss", "result")}
    t0 = time.time()
    r = drive(page, levels, want, lambda rec, st, prim: st["maxL"] > MAX_L or (rec.get("L") == MAX_L and "다시" not in prim), 2400, "flow")
    if r == "stop" and MAX_L >= 15:
        click(page, "#resPrimary")
        for _ in range(120):
            if page.evaluate(VISIBLE, "scrTown") and not advance(page):
                break
            advance(page)
            page.wait_for_timeout(400)
        page.wait_for_timeout(1500)
        shot(page, "flow-after-L15", log=True)
        report("end", {"state": page.evaluate(STATE)})
    done = [l for l in levels.values() if l.get("done")]
    report("flow-summary", {"levels": len(done), "won": [l["L"] for l in done if "승리" in (l.get("title") or "")],
                            "lost": [l["L"] for l in done if "승리" not in (l.get("title") or "")], "secs": round(time.time() - t0), "result": r})
    ctx.close()


REP = [int(x) for x in os.getenv("BT_PLAY_REP", "").split(",") if x.strip()]


def rep(browser):
    """지역 대표판: L-1까지 기존 fixture로 정착시킨 뒤(강화는 실제 코인으로 EXPECT까지 구매 시도) L을 실제 화면으로 1판 진행."""
    exp = json.loads(os.getenv("BT_PLAY_EXPECT", "{}") or "{}")
    for L in REP:
        ctx, page = page_for(browser, 390, 844, f"rep{L}")
        page.route(BASE + "/squad/dev/bt-play/prime", lambda r: r.fulfill(body="<html></html>", content_type="text/html"))
        page.goto(BASE + "/squad/dev/bt-play/prime")
        t0 = time.time()
        try:
            got = page.evaluate(PRIME, {"last": L - 1, "up": exp.get(str(L), {})})
        except Exception as e:  # noqa: BLE001
            report("rep-prime-fail", {"L": L, "err": str(e)[:300]})
            ctx.close()
            continue
        report("rep-prime", {"L": L, "secs": round(time.time() - t0), **(got or {})})
        page.goto(BASE + "/squad/", wait_until="domcontentloaded", timeout=120000)
        page.wait_for_function("window.__squad && window.__squad.mode && window.__squad.mode !== 'boot'", timeout=120000)
        # 지면 제품의 '다시 도전'으로 이어 간다. 세 번 지면 다음 판에 3패 지원 병력(supportFor)이 붙는다 — 진행이 막히지 않는지 실제 경로로 본다
        for attempt in range(1, 5):
            levels = {}
            want = {L: ("start", "boss", "result")} if attempt == 1 else {L: ("boss", "result")}
            r = drive(page, levels, want, lambda rec, st, prim: rec.get("L") == L, 420, f"rep{L}-{attempt}")
            rec = levels.get(L, {})
            report("rep", {"L": L, "attempt": attempt, "result": r, "title": rec.get("title"), "stars": rec.get("stars"), "bosses": rec.get("bosses"),
                           "startN": rec.get("startN"), "arenaN": rec.get("arenaN"), "endN": rec.get("endN"), "bossLeft": rec.get("bossLeft"), "bossMax": rec.get("bossMax")})
            if r != "stop" or "승리" in (rec.get("title") or "") or "다시" not in (rec.get("primary") or ""):
                break
            if page.evaluate(VISIBLE, "resHelp"):  # 3패 뒤 결과 화면의 '지원 +N명 받고 다시'
                report("rep-help", {"L": L, "attempt": attempt, "text": page.inner_text("#resHelp")})
                click(page, "#resHelp")
            else:
                click(page, "#resPrimary")
            page.wait_for_timeout(800)
        ctx.close()


LAB_CSS = "#frame{max-width:none!important;width:%dpx!important;height:%dpx!important;aspect-ratio:auto!important}"


def lab(browser, w, h, q, label):
    ctx, page = page_for(browser, w, h, label)
    page.add_init_script("document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent=%r;document.head.appendChild(s);});" % (LAB_CSS % (w, h)))
    page.goto(BASE + "/squad/testlab/index.html?" + q, wait_until="domcontentloaded", timeout=120000)
    page.wait_for_function("document.getElementById('status').textContent.startsWith('실행')", timeout=60000)
    return ctx, page


def views(browser):
    # 아군 4종(병사 1 · 장교 10 · 장갑차 100 · 전차 1000)이 대형에 섞여 보이는 병력 50 · 100 · 200 · 1000을 고화질·저화질로 찍는다
    cases = []
    for (w, h) in ((390, 844), (360, 640), (320, 568)):
        for n in (50, 100, 200, 1000):
            for lq in ((0, 1) if w == 390 else (0,)):
                cases.append((w, h, n, "stage", 1, 4500, lq))
        cases.append((w, h, 205, "boss", 15, 5500, 0))
        cases.append((w, h, 50, "boss", 5, 5000, 0))
    for w, h, n, sc, L, wait, lq in cases:
        q = f"level={L}&scenario={sc}&troops={n}&auto=1&speed=1&hdArt=1&lowq={lq}&hero=mungchi"
        ctx, page = lab(browser, w, h, q, f"lab{w}")
        page.wait_for_timeout(wait)
        name = f"view-{w}x{h}-{sc}-L{L}-n{n}" + ("-low" if lq else "")
        log = (w == 390) or (w == 320 and n in (100, 200)) or (sc == "boss" and w == 360)
        png = shot(page, name, log=log, locator=page.locator("#cv"), width=390)
        if Image and sc == "stage" and (w == 390 or (w == 320 and n in (100, 200))):
            log_image(name + "-near", crop_png(png, (0.08, 0.50, 0.92, 0.95)), width=640, quality=78)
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
        if "rep" in ONLY:
            rep(browser)
    finally:
        browser.close()

real = [e for e in errors if "favicon" not in e]
report("errors", {"count": len(real), "list": real[:40]})
if real:
    sys.exit(1)
