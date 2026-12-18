"""Capture Mungchi's actual product-renderer pilot at mobile sizes and crowd counts.

Run with the static repository server on localhost, as in squad-bg3-preview.yml.
The Test Lab uses the same createProductBattleRenderer as the main app.
"""
import json
import os
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

OUT = Path(os.environ.get(
    "BG3_MUNGCHI_REVIEW_DIR",
    "squad/art-concepts/bg3-sd-roster-v2/engine-pilots/mungchi-hero64-pilot/review",
))
PHASE = os.environ.get("BG3_MUNGCHI_PHASE", "after")
BASE = os.environ.get("SQUAD_URL", "http://127.0.0.1:8060/squad/").rstrip("/")
COUNTS = (10, 50, 200)
VIEWPORTS = ((320, 568), (360, 640), (390, 844))


def capture(browser, width: int, height: int, count: int) -> tuple[Path, dict]:
    context = browser.new_context(viewport={"width": width, "height": height},
                                  is_mobile=True, has_touch=True,
                                  device_scale_factor=1, service_workers="block")
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route("https://fonts.googleapis.com/**", lambda route: route.fulfill(
        status=200, content_type="text/css", body=""))
    page.goto(f"{BASE}/testlab/index.html?scenario=stage&level=1&troops={count}&hero=mungchi&weapon=rifle&auto=1&charged=1&hdArt=1&hold=0&bg3=0&pilot=0",
              wait_until="domcontentloaded")
    page.wait_for_function(
        "window.__bg3Lab?.()?.display?.tick >= 24 && document.getElementById('status').textContent.startsWith('실행')",
        timeout=60000,
    )
    engine_frames = None
    if PHASE == "after" and width == 320 and count == 10:
        # Capture the moving product renderer at eight successive 10fps steps.
        engine_frames = []
        for _ in range(8):
            page.wait_for_timeout(100)
            engine_frames.append(Image.open(BytesIO(page.locator("#frame").screenshot())).convert("RGB"))
    page.locator("#pause").click()
    page.wait_for_function("window.__bg3Lab?.()?.paused === true", timeout=5000)
    state = page.evaluate("window.__bg3Lab()")
    if state["mode"] != "product" or not state["paused"]:
        raise AssertionError(f"unexpected renderer state: {state}")
    if PHASE == "after" and "hero_mungchi_hero64" not in state["hd"].get("baked", []):
        raise AssertionError("Mungchi hero64 candidate was not baked by the product renderer")
    if state["view"].get("n") != count or state["display"].get("n") != count:
        raise AssertionError(f"requested crowd count {count} was not rendered: {state['view']}")
    path = OUT / f"engine-{PHASE}-{width}x{height}-n{count}.png"
    path.parent.mkdir(parents=True, exist_ok=True)
    page.locator("#frame").screenshot(path=str(path))
    if engine_frames is not None:
        engine_path = OUT / "engine-after-product-10fps.gif"
        engine_frames[0].save(engine_path, save_all=True, append_images=engine_frames[1:],
                              duration=100, loop=0, disposal=2, optimize=False)
    context.close()
    if errors:
        raise AssertionError("browser errors: " + "; ".join(errors))
    return path, {"width": width, "height": height, "count": count,
                  "tick": state["display"]["tick"], "mode": state["mode"],
                  "candidateBaked": "hero_mungchi_hero64" in state["hd"].get("baked", []),
                  "pixelScale": state["info"].get("pixelScale"),
                  "canvas": {"width": state["info"].get("bufferW"), "height": state["info"].get("bufferH")}}


def composite(paths: list[Path], labels: list[str], destination: Path, *, columns: int) -> None:
    images = [Image.open(path).convert("RGBA") for path in paths]
    cell_w = max(image.width for image in images)
    cell_h = max(image.height for image in images)
    rows = (len(images) + columns - 1) // columns
    pad = 30
    board = Image.new("RGBA", (columns * cell_w, rows * (cell_h + pad)), (31, 34, 45, 255))
    draw = ImageDraw.Draw(board)
    font = ImageFont.load_default()
    for index, (image, label) in enumerate(zip(images, labels)):
        x, y = (index % columns) * cell_w, (index // columns) * (cell_h + pad)
        board.alpha_composite(image, (x, y + pad))
        draw.text((x + 8, y + 8), label, fill=(245, 240, 223, 255), font=font)
    destination.parent.mkdir(parents=True, exist_ok=True)
    board.save(destination)


def main() -> None:
    if PHASE not in {"before", "after"}:
        raise ValueError("BG3_MUNGCHI_PHASE must be before or after")
    OUT.mkdir(parents=True, exist_ok=True)
    snapshots = {}
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            executable_path=os.environ.get("PLAYWRIGHT_CHROMIUM_EXECUTABLE", "/usr/bin/chromium"),
            args=["--no-sandbox", "--disable-crash-reporter", "--disable-breakpad", "--disable-crashpad"],
        )
        for width, height in VIEWPORTS:
            for count in COUNTS:
                path, state = capture(browser, width, height, count)
                snapshots[(width, height, count)] = path
                print(json.dumps(state, ensure_ascii=False))
        browser.close()
    crowd = [snapshots[(360, 640, count)] for count in COUNTS]
    composite(crowd, [f"{count} soldiers · 360x640" for count in COUNTS],
              OUT / f"engine-{PHASE}-crowd-10-50-200.png", columns=3)
    mobile = [snapshots[(width, height, 10)] for width, height in VIEWPORTS]
    composite(mobile, [f"{width}x{height} · 10 soldiers" for width, height in VIEWPORTS],
              OUT / f"engine-{PHASE}-mobile-320-360-390.png", columns=3)


if __name__ == "__main__":
    main()
