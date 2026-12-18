"""Capture Mungchi in the real main-app battle renderer, isolated from user saves."""
import json
import os
import base64
from io import BytesIO
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

OUT = Path(os.environ.get(
    "BG3_MUNGCHI_REVIEW_DIR",
    "squad/art-concepts/bg3-sd-roster-v2/engine-pilots/mungchi-hero64-pilot/review",
))
PHASE = os.environ.get("BG3_MUNGCHI_PHASE", "after")
BASE = os.environ.get("SQUAD_URL", "http://127.0.0.1:8060/squad/").rstrip("/")


def canvas_frame(page) -> Image.Image:
    encoded = page.evaluate("""() => {
      const canvas=document.getElementById('cv'),rect=canvas.getBoundingClientRect();
      return {png:canvas.toDataURL('image/png'),width:Math.round(rect.width),height:Math.round(rect.height)};
    }""")
    raw = Image.open(BytesIO(base64.b64decode(encoded["png"].split(",", 1)[1]))).convert("RGB")
    return raw.resize((encoded["width"], encoded["height"]), Image.Resampling.NEAREST)


def main() -> None:
    if PHASE not in {"before", "after"}:
        raise ValueError("BG3_MUNGCHI_PHASE must be before or after")
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            executable_path=os.environ.get("PLAYWRIGHT_CHROMIUM_EXECUTABLE", "/usr/bin/chromium"),
            args=["--no-sandbox", "--disable-crash-reporter", "--disable-breakpad", "--disable-crashpad"],
        )
        context = browser.new_context(viewport={"width": 360, "height": 640},
                                      is_mobile=True, has_touch=True,
                                      device_scale_factor=1, service_workers="block")
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        legacy = "?battleArt=legacy" if PHASE == "before" else ""
        page.goto(f"{BASE}/{legacy}", wait_until="domcontentloaded")
        page.wait_for_function("window.__squad && window.__squad.info?.bufferW>0", timeout=60000)
        page.evaluate("""() => {
          const data=window.__squad.data;
          data.deck.lead='mungchi';
          data.heroes.lv.mungchi=1;
          data.tips.moved=true;
          window.__squad.auto=true;
          window.__squad.startLevel(window.__squad.UNLOCK.hero,{quick:true});
        }""")
        page.wait_for_function("window.__squad.mode==='play' && window.__squad.state?.hero?.id==='mungchi'",
                               timeout=60000)
        page.screenshot(path=str(OUT / f"engine-main-{PHASE}-screen-360x640.png"))
        page.locator("#btnPause").click()
        page.wait_for_function("window.__squad.mode==='pause'", timeout=5000)
        state = page.evaluate("""() => ({mode:window.__squad.mode,hero:window.__squad.state.hero,
          tick:window.__squad.state.tick,hd:window.__squad.hd,info:window.__squad.info})""")
        expected_scale = 2 if PHASE == "before" else 3
        if state["hero"]["id"] != "mungchi" or state["info"]["pixelScale"] != expected_scale:
            raise AssertionError(f"main-app battle not in the expected render state: {state}")
        baked = "hero_mungchi_hero64" in state["hd"].get("baked", [])
        if PHASE == "after" and not baked:
            raise AssertionError("Mungchi hero64 candidate is not baked in the main-app renderer")
        if PHASE == "before" and baked:
            raise AssertionError("legacy baseline unexpectedly baked the Mungchi hero64 candidate")
        image_path = OUT / f"engine-main-{PHASE}-360x640.png"
        canvas_frame(page).save(image_path)
        if PHASE == "after":
            page.locator("#pResume").click()
            page.wait_for_function("window.__squad.mode==='play'", timeout=5000)
            engine_frames = []
            for _ in range(8):
                page.wait_for_timeout(100)
                engine_frames.append(canvas_frame(page))
            engine_frames[0].save(OUT / "engine-main-after-10fps.gif", save_all=True,
                                  append_images=engine_frames[1:], duration=100,
                                  loop=0, disposal=2, optimize=False)
        print(json.dumps({"phase": PHASE, "hero": state["hero"], "tick": state["tick"],
                          "candidateBaked": baked, "pixelScale": state["info"]["pixelScale"],
                          "canvas": [state["info"]["bufferW"], state["info"]["bufferH"]]}, ensure_ascii=False))
        context.close()
        browser.close()
        if errors:
            raise AssertionError("browser errors: " + "; ".join(errors))


if __name__ == "__main__":
    main()
