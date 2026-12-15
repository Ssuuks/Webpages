"""BT-S03 실제 브라우저 검수(Chromium): Test Lab 스프라이트 표준 탭과 전투 탭 ?std=1.
저장소 루트를 / 로 띄운 정적 서버에서 실행한다(squad-bt-sprite-preview 워크플로).
- 표준 탭: manifest 23시트가 모두 HD 경로로 구워지고, 시트마다 전 프레임 캔버스와 재생 줄 네 칸(예전 도트·지금 제품·표준 정속·표준 저속)에 그림이 있다.
- 전투 탭: 같은 판을 표준 끔/켬으로 실제 렌더러에서 몇 초 재생해 화면을 남긴다(사람이 보는 비교 자료).
- 페이지 오류·콘솔 오류가 없어야 한다. 화면 파일은 BT_SPRITE_REVIEW_DIR에 남긴다."""
import os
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

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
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
        page.close()

    # 실제 전투: 같은 판을 표준 끔/켬
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, device_scale_factor=2)
    page.on("pageerror", lambda e: errors.append(f"battle pageerror: {e}"))
    page.on("console", lambda m: errors.append(f"battle console.{m.type}: {m.text}") if m.type == "error" else None)
    page.on("requestfailed", lambda r: errors.append(f"battle requestfailed: {r.url} {r.failure}"))
    page.route("https://fonts.googleapis.com/**", lambda route: route.fulfill(status=200, content_type="text/css", body=""))  # 외부 글꼴 대신 빈 CSS(중단하면 콘솔 오류로 남는다)
    for scenario, extra in [("stage", "&level=1&special=rocket&hero=mungchi"), ("foe", "&level=1&foe=runner&foeCount=12"), ("boss", "&level=15")]:
        for std in ("0", "1"):
            page.goto(f"{base}/testlab/index.html?scenario={scenario}{extra}&std={std}&hdArt=1&auto=1")
            page.wait_for_function("document.getElementById('status').textContent.startsWith('실행')", timeout=40000)
            page.wait_for_timeout(2500)
            page.locator("#frame").screenshot(path=str(out / f"battle-{scenario}-std{std}.png"))
            print("battle", scenario, "std", std, page.inner_text("#status"), "|", page.inner_text("#meter"))
    browser.close()

if errors:
    print("\n".join(errors))
    raise SystemExit(f"브라우저 오류 {len(errors)}건")
print("ok", len(list(out.glob("*.png"))), "screens")
