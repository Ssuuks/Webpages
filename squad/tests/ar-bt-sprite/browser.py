"""BT-S03 실제 브라우저 검수(Chromium): Test Lab 스프라이트 표준 탭과 전투 탭 ?std=1.
저장소 루트를 / 로 띄운 정적 서버에서 실행한다(squad-bt-sprite-preview 워크플로).
- 표준 탭: manifest 23시트가 모두 HD 경로로 구워지고, 시트마다 전 프레임 캔버스와 재생 줄 네 칸(예전 도트·지금 제품·표준 정속·표준 저속)에 그림이 있다.
- 전투 탭: 같은 판을 표준 끔/켬으로 실제 렌더러에서 몇 초 재생해 화면을 남긴다(사람이 보는 비교 자료).
- 페이지 오류·콘솔 오류가 없어야 한다. 화면 파일은 BT_SPRITE_REVIEW_DIR에 남긴다."""
import os
import re
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

out = Path(os.getenv("BT_SPRITE_REVIEW_DIR", "bt-sprite-review"))
out.mkdir(parents=True, exist_ok=True)
base = os.getenv("SQUAD_URL", "http://127.0.0.1:8060/squad/").rstrip("/")
errors = []

PANEL_INK = """() => {
  const c = document.getElementById('anim'), g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height).data;
  const n = 4, w = c.width / n, ink = new Array(n).fill(0);
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 0) ink[Math.min(n - 1, Math.floor(x / w))]++;
  const f = document.getElementById('frames'), fd = f.getContext('2d').getImageData(0, 0, f.width, f.height).data;
  let fi = 0; for (let i = 3; i < fd.length; i += 4) if (fd[i]) fi++;
  return { ink, frames: fi };
}"""

PRODUCT_LANE_HASH = """() => {
  const c = document.getElementById('anim'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  const x0 = Math.floor(c.width / 4), x1 = Math.floor(c.width / 2); let h = 2166136261;
  for (let y = 8; y < c.height; y++) for (let x = x0; x < x1; x++) {
    const i = (y * c.width + x) * 4; for (let k = 0; k < 4; k++) h = Math.imul(h ^ d[i + k], 16777619);
  }
  return h >>> 0;
}"""

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    mode = os.getenv('BT_SPRITE_REVIEW_MODE', 'all')
    if mode in ('all', 'boss'):
        # #461: exercise the actual atlas with all held candidates, without activating them.
        page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, device_scale_factor=2)
        page.on("pageerror", lambda e: errors.append(f"boss candidate pageerror: {e}"))
        page.on("console", lambda m: errors.append(f"boss candidate console.{m.type}: {m.text}") if m.type == "error" else None)
        page.route("https://fonts.googleapis.com/**", lambda route: route.fulfill(status=200, content_type="text/css", body=""))
        page.goto(base + "/testlab/sprites.html?bossArt=1")
        page.wait_for_function("window.__sprites && window.__sprites().candidateHD", timeout=30000)
        ids = page.eval_on_selector_all("#sheet option", "o => o.map(x => x.value)")
        assert len(ids) == len(set(ids)) == 18, ids
        candidate_hash = """() => {
          const c = document.getElementById('anim'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
          let h = 2166136261, ink = 0;
          for (let y = 18; y < c.height - 12; y++) for (let x = Math.floor(c.width / 2); x < Math.floor(c.width * 3 / 4); x++) {
            const i = (y * c.width + x) * 4;
            if (d[i+3]) ink++;
            for (let k = 0; k < 4; k++) h = Math.imul(h ^ d[i+k], 16777619);
          }
          return {hash:h>>>0, ink};
        }"""
        for name in ids:
            page.select_option("#sheet", name)
            page.wait_for_function("(id) => window.__sprites().sheet === id && window.__sprites().candidateHD", arg=name)
            assert page.evaluate("window.__sprites().candidateFrames") == 11
            page.select_option("#clip", "*")
            for quality in ("high", "low"):
                page.click(f'button[data-q="{quality}"]')
                hashes = []
                for i in range(11):
                    if i == 0:
                        # setClip resets to frame zero; stop if the previous pass left playback running.
                        page.select_option("#clip", "*")
                        if page.evaluate("window.__sprites().playing"):
                            page.click("#play")
                    else:
                        page.click("#next")
                    page.wait_for_timeout(100)
                    sample = page.evaluate(candidate_hash)
                    assert sample["ink"] > 100, (name, quality, i, sample)
                    hashes.append(sample["hash"])
                assert len(set(hashes)) >= 4, (name, quality, hashes)
                page.locator("#anim").screenshot(path=str(out / f"boss-candidate-{name.replace(':','-')}-{quality}.png"))
            print("BT-D candidate atlas", name, "11 frames HD+low PASS", flush=True)
        page.close()

    if mode in ('all', 'product'):
        # With the generated registry, test actual product resolution (no candidate injection).
        preview = 'bossArt=1&' if mode == 'all' else ''
        page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, device_scale_factor=2)
        page.on("pageerror", lambda e: errors.append(f"boss battle pageerror: {e}"))
        page.on("console", lambda m: errors.append(f"boss battle console.{m.type}: {m.text}") if m.type == "error" else None)
        page.route("https://fonts.googleapis.com/**", lambda route: route.fulfill(status=200, content_type="text/css", body=""))
        page.goto(base + f"/testlab/index.html?{preview}scenario=boss&level=1&troops=50&hdArt=1&auto=1")
        page.wait_for_function("window.__bossReview && document.getElementById('status').textContent.startsWith('실행')", timeout=40000)
        reps = page.evaluate("""async () => {
          const { c1BossDef, C1_LEVELS } = await import('./assets/c1.js');
          const seen = new Map();
          for (let L = 1; L <= C1_LEVELS; L++) if (!seen.has(c1BossDef(L))) seen.set(c1BossDef(L), L);
          return [...seen.entries()];
        }""")
        assert len(reps) == 18, reps
        for name, level in reps:
            page.select_option("#level", str(level))
            page.select_option("#scenario", "boss")
            page.select_option("#speed", "1")
            page.locator("#run").click()
            page.wait_for_function("(id) => {const r=window.__bossReview();return r.def===id && r.hd.baked.includes(id);}", arg=name, timeout=30000)
            for low in (False, True):
                page.locator("#lowq").set_checked(low)
                page.wait_for_timeout(200)
                state = page.evaluate("window.__bossReview()")
                assert state["def"] == name and name in state["hd"]["baked"], state
                suffix = "low" if low else "high"
                page.locator("#frame").screenshot(path=str(out / f"boss-battle-l{level}-{suffix}.png"))
            print("BT-D battle candidate", level, name, "HD+low atlas PASS", flush=True)
        page.close()

        # P01 full production stage generation and BR session (not the boss-only fixture).
        page = browser.new_page(viewport={"width":390,"height":844},is_mobile=True,has_touch=True,device_scale_factor=2)
        page.on("pageerror", lambda e: errors.append(f"P01 pageerror: {e}"))
        page.on("console", lambda m: errors.append(f"P01 console.{m.type}: {m.text}") if m.type == "error" else None)
        page.route("https://fonts.googleapis.com/**", lambda route: route.fulfill(status=200, content_type="text/css", body=""))
        for level in (1,5,10,14,15):
            page.goto(f"{base}/testlab/index.html?{preview}scenario=stage&level={level}&troops=11&fire=0&weapon=rifle&hdArt=1&auto=1&speed=4")
            page.wait_for_function("window.__bossReview && document.getElementById('status').textContent.startsWith('실행')", timeout=40000)
            page.wait_for_function("window.__bossReview().phase==='arena'||window.__bossReview().phase==='won'||window.__bossReview().phase==='lost'", timeout=90000)
            state=page.evaluate("window.__bossReview()")
            assert state["def"] and state["def"] in state["hd"]["baked"], (level,state)
            page.locator("#frame").screenshot(path=str(out/f"p01-stage-l{level}-arena.png"))
            page.wait_for_function("['won','lost'].includes(window.__bossReview().phase)&&!!window.__bossReview().settlement", timeout=90000)
            state=page.evaluate("window.__bossReview()")
            assert state["phase"]=="won", (level,state["phase"],state["stats"])
            page.locator("#frame").screenshot(path=str(out/f"p01-stage-l{level}-terminal.png"))
            print("BT-D P01 actual stage",level,state["def"],state["phase"],"settlement",state["settlement"],flush=True)
        page.close()

    if mode in ('all', 'legacy'):
        for label, opts in [("mobile", dict(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, device_scale_factor=2)),
                            ("desktop", dict(viewport={"width": 1280, "height": 900}, device_scale_factor=1))]:
            page = browser.new_page(**opts)
            page.on("pageerror", lambda e, l=label: errors.append(f"{l} pageerror: {e}"))
            page.on("console", lambda m, l=label: errors.append(f"{l} console.{m.type}: {m.text}") if m.type == "error" else None)
            page.route("https://fonts.googleapis.com/**", lambda route: route.fulfill(status=200, content_type="text/css", body=""))  # 외부 글꼴 대신 빈 CSS(중단하면 콘솔 오류로 남는다)
            page.goto(base + "/testlab/sprites.html")
            page.wait_for_function("document.getElementById('status').textContent.includes('모두 HD 경로로 구움')", timeout=30000)
            print(label, "status:", page.inner_text("#status"))
            sheets = page.eval_on_selector_all("#sheet option", "o => o.map(x => x.value)")
            assert len(sheets) == 23, sheets
            for name in sheets:
                page.select_option("#sheet", name)
                page.wait_for_timeout(350)
                ink = page.evaluate(PANEL_INK)
                assert ink["frames"] > 0, (name, ink)
                # 예전 도트·지금 제품·표준 정속·표준 저속 — 네 칸 모두 그림이 있다
                assert all(v > 0 for v in ink["ink"]), (name, ink)
                if label == "mobile":
                    page.locator("#frames").screenshot(path=str(out / f"std-{name}-frames.png"))
                    page.locator("#anim").screenshot(path=str(out / f"std-{name}-play.png"))
            if label == "mobile":
                # 저속·한 프레임 넘기기: 멈추고 넘기면 재생 줄이 바뀐다
                # 멈춘 뒤 그리기 한 바퀴가 돌 때까지 기다리고, 재생 줄 캔버스 픽셀을 직접 비교한다
                page.select_option("#sheet", sheets[0])
                page.wait_for_timeout(300)
                snap = lambda: page.evaluate("() => { const c = document.getElementById('anim'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 0; i < d.length; i++) h = (h * 31 + d[i]) | 0; return [h, window.__sprites()]; }")
                page.click("#play"); page.wait_for_timeout(300)
                a = snap()
                page.click("#next"); page.wait_for_timeout(300)
                b = snap()
                page.click("#prev"); page.wait_for_timeout(300)
                c = snap()
                print("step check:", a, b, c)
                if errors: print("errors so far:", *errors[:10], sep="\n  ")
                assert not a[1]["playing"] and b[1]["step"] == a[1]["step"] + 1, ("버튼 상태", a, b)
                assert a[0] != b[0], ("한 프레임 넘기기", a, b)
                assert a[0] == c[0], ("한 프레임 되돌리기", a, c)
                page.screenshot(path=str(out / "sprites-page-mobile.png"), full_page=True)

                # D–F product assets: select each runtime target through the standard manifest,
                # then play the approved product atlas at normal and quarter speed.
                registry_targets = page.evaluate("""async () => {
                  const { HD_SHEETS } = await import('./assets/pix/hd-sheets.js');
                  return Object.entries(HD_SHEETS)
                    .filter(([n, a]) => /^(grunt|runner|spit|brute|boss(?:_.*)?|bt_foe_.*)$/.test(n) && a.src.includes('/battle-art/hd/'))
                    .map(([name]) => name).sort();
                }""")
                target_to_sheet = {}
                for name in sheets:
                    page.select_option("#sheet", name)
                    page.wait_for_timeout(30)
                    state = page.evaluate("window.__sprites()")
                    for target in state["targets"]:
                        if target in registry_targets:
                            target_to_sheet[target] = name
                assert len(registry_targets) == 23, registry_targets
                exceptions = set(registry_targets) - set(target_to_sheet)
                assert exceptions == {"bt_foe_cannon", "bt_foe_cart"}, (exceptions, target_to_sheet)
                print("D-F product targets:", ", ".join(registry_targets), "| #437 exceptions:", ", ".join(sorted(exceptions)))
                for target in sorted(target_to_sheet):
                    name = target_to_sheet[target]
                    page.goto(f"{base}/testlab/sprites.html?sheet={name}&target={target}")
                    page.wait_for_function("window.__sprites && window.__sprites().productHD")
                    state = page.evaluate("window.__sprites()")
                    assert state["target"] == target and state["productHD"], (target, state)
                    clips = page.evaluate("window.__sprites().clips")
                    moving = [c for c in clips if len(c["frames"]) > 1]
                    walk = next((c for c in moving if re.search(r"walk|run", c["id"], re.I)), None)
                    clip = walk or (moving[0] if moving else clips[0])
                    page.select_option("#clip", clip["id"])
                    page.click('button[data-q="high"]')
                    # Sample a time series: an exact whole-cycle gap can make a healthy
                    # four-frame walk appear frozen when only two frames are compared.
                    page.click('button[data-speed="1"]')
                    normal_hashes = []
                    for _ in range(9):
                        page.wait_for_timeout(170)
                        normal_hashes.append(page.evaluate(PRODUCT_LANE_HASH))
                    assert len(set(normal_hashes)) > 1, (target, clip["id"], "정속 재생이 움직이지 않음", normal_hashes)
                    page.locator("#anim").screenshot(path=str(out / f"df-{target}-normal.png"))
                    page.click('button[data-speed="0.25"]')
                    slow_hashes = []
                    for _ in range(10):
                        page.wait_for_timeout(210)
                        slow_hashes.append(page.evaluate(PRODUCT_LANE_HASH))
                    assert len(set(slow_hashes)) > 1, (target, clip["id"], "저속 재생이 움직이지 않음", slow_hashes)
                    page.locator("#anim").screenshot(path=str(out / f"df-{target}-slow.png"))
                    print("replay", target, clip["id"], "normal+0.25x PASS")
            page.close()

        # Integrated #443 + #446 product playback sweep. Current Test Lab supports
        # campaign, boss, foe and gate fixtures; it has no fixed-defense session adapter.
        for w, h in [(320, 568), (360, 640), (390, 844)]:
            page = browser.new_page(viewport={"width": w, "height": h}, is_mobile=True, has_touch=True, device_scale_factor=2)
            page.on("pageerror", lambda e, size=f"{w}x{h}": errors.append(f"battle {size} pageerror: {e}"))
            page.on("console", lambda m, size=f"{w}x{h}": errors.append(f"battle {size} console.{m.type}: {m.text}") if m.type == "error" else None)
            page.on("requestfailed", lambda r, size=f"{w}x{h}": errors.append(f"battle {size} requestfailed: {r.url} {r.failure}"))
            page.route("https://fonts.googleapis.com/**", lambda route: route.fulfill(status=200, content_type="text/css", body=""))
            page.goto(f"{base}/testlab/index.html?scenario=stage&level=1&troops=11&hdArt=1&auto=1&hero=mungchi&special=rocket&specialLevel=3&charged=1")
            page.wait_for_function("document.getElementById('status').textContent.startsWith('실행')", timeout=40000)
            scenarios = [("stage", 1), ("foe", 1), ("boss", 15), ("gate", 1)]
            for scenario, level in scenarios:
                for count in (11, 50, 100, 205, 500):
                    for low in (False, True):
                        page.select_option("#scenario", scenario)
                        page.select_option("#level", str(level))
                        page.locator("#troops").fill(str(count))
                        page.locator("#hdArt").check()
                        page.locator("#lowq").set_checked(low)
                        if scenario == "foe": page.select_option("#foe", "brute")
                        page.locator("#run").click()
                        page.wait_for_function("document.getElementById('status').textContent.startsWith('실행')", timeout=10000)
                        fps = page.evaluate("""() => new Promise(resolve => {
                          let count = 0, start = performance.now();
                          const sample = now => { count++; if (now - start >= 700) resolve(Math.round(count * 1000 / (now - start))); else requestAnimationFrame(sample); };
                          requestAnimationFrame(sample);
                        })""")
                        meter = page.inner_text("#meter")
                        assert f"병력 {count}" in meter, (w, h, scenario, count, meter)
                        assert fps >= 10, (w, h, scenario, count, "RAF", fps)
                        if not low or count == 500:
                            suffix = "low" if low else "hd"
                            page.locator("#frame").screenshot(path=str(out / f"battle-{scenario}-n{count}-{w}x{h}-{suffix}.png"))
                        print("battle", w, h, scenario, count, "low" if low else "HD", f"RAF={fps}", "|", meter)
            page.close()

        # Exercise every S05 basic/special enemy in the product battle renderer,
        # and the six regional boss skins through their existing campaign levels.
        page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, device_scale_factor=2)
        page.on("pageerror", lambda e: errors.append(f"product battle pageerror: {e}"))
        page.on("console", lambda m: errors.append(f"product battle console.{m.type}: {m.text}") if m.type == "error" else None)
        page.on("requestfailed", lambda r: errors.append(f"product battle requestfailed: {r.url} {r.failure}"))
        page.route("https://fonts.googleapis.com/**", lambda route: route.fulfill(status=200, content_type="text/css", body=""))
        page.goto(f"{base}/testlab/index.html?scenario=foe&level=1&troops=50&foe=grunt&foeCount=12&hdArt=1&auto=1")
        page.wait_for_function("document.getElementById('status').textContent.startsWith('실행')", timeout=40000)
        df_foes = page.evaluate("""async () => {
          const { HD_SHEETS } = await import('./assets/pix/hd-sheets.js');
          return Object.keys(HD_SHEETS).filter(n => /^(grunt|runner|spit|brute|bt_foe_.*)$/.test(n) && HD_SHEETS[n].src.includes('/battle-art/hd/')).sort();
        }""")
        assert len(df_foes) == 17, df_foes
        for sheet in df_foes:
            foe = sheet.removeprefix("bt_foe_")
            page.select_option("#scenario", "foe")
            page.select_option("#foe", foe)
            page.locator("#troops").fill("50")
            for speed, suffix in (("1", "normal"), (".5", "slow")):
                page.select_option("#speed", speed)
                page.locator("#run").click()
                page.wait_for_function("document.getElementById('status').textContent.startsWith('실행')", timeout=10000)
                page.wait_for_timeout(600)
                assert "병력 50" in page.inner_text("#meter"), (sheet, speed, page.inner_text("#meter"))
                page.locator("#frame").screenshot(path=str(out / f"battle-product-{sheet}-{suffix}.png"))
            print("product foe", sheet, "=>", foe, "normal+0.5x PASS")
        for level in (15, 35, 55, 75, 95, 115):
            page.select_option("#scenario", "boss")
            page.select_option("#level", str(level))
            page.select_option("#speed", "4")
            page.locator("#run").click()
            page.wait_for_function("document.getElementById('meter').textContent.includes('보스 HP')", timeout=20000)
            page.wait_for_timeout(900)
            meter = page.inner_text("#meter")
            assert "보스 HP" in meter, (level, meter)
            page.locator("#frame").screenshot(path=str(out / f"battle-boss-l{level}.png"))
            print("product boss", level, meter)
        page.select_option("#scenario", "boss")
        page.select_option("#level", "15")
        page.select_option("#speed", "4")
        page.locator("#run").click()
        page.wait_for_function("document.getElementById('meter').textContent.includes('보스 HP')", timeout=20000)
        for i in range(4):
            page.wait_for_timeout(350)
            page.locator("#frame").screenshot(path=str(out / f"boss-urak-windup-impact-{i + 1}.png"))
        for ammo in ("", "pierce", "burst", "rapid"):
            page.select_option("#scenario", "stage")
            page.select_option("#level", "1")
            page.select_option("#weapon", "rifle")
            page.select_option("#ammo", ammo)
            page.locator("#run").click()
            page.wait_for_function("document.getElementById('status').textContent.startsWith('실행')", timeout=10000)
            page.wait_for_timeout(1200)
            page.locator("#frame").screenshot(path=str(out / f"vfx-rifle-{ammo or 'plain'}.png"))
        for special, weapon in (("sniper", "marksman"), ("rocket", "rifle"), ("flame", "rifle")):
            page.select_option("#scenario", "stage")
            page.select_option("#level", "1")
            page.select_option("#weapon", weapon)
            page.select_option("#ammo", "")
            page.select_option("#special", special)
            page.locator("#run").click()
            page.wait_for_function("document.getElementById('status').textContent.startsWith('실행')", timeout=10000)
            page.wait_for_timeout(1200)
            page.locator("#frame").screenshot(path=str(out / f"vfx-special-{special}.png"))
        print("VFX visual captures: rifle plain/pierce/burst/rapid, sniper/rocket/flame, charged hero, boss wind-up/impact")
    browser.close()

if errors:
    print("\n".join(errors))
    raise SystemExit(f"브라우저 오류 {len(errors)}건")
print("ok", len(list(out.glob("*.png"))), "screens")
