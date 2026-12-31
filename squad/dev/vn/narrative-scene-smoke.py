"""Exercise authored C1 beats in the product storyview at mobile sizes."""
import re
import json
import os
import socket
import subprocess
import sys
import time
from pathlib import Path
from shutil import which
from urllib.error import URLError
from urllib.parse import quote, urlsplit
from urllib.request import urlopen

from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[2]
out = Path(os.environ.get("VN_SCENE_ARTIFACT_DIR", "/tmp/vn-i03-scenes"))
out.mkdir(parents=True, exist_ok=True)
boss_manifest = json.loads((root / "art-concepts/br-character/ap-boss-vn-manifest.json").read_text())
boss_files = {(item["actorId"], item["form"]): Path(item["path"]).name for item in boss_manifest["mapping"]}

all_sizes = [(390, 844), (360, 640), (320, 568)]
wide = [(390, 844)]
boss_links = [
    ("boss-p01-l05", "boss_p01_l05", "urak", "p01-rest-stop"),
    ("boss-p01-l10", "boss_p01_l10", "urak", "p01-infirmary"),
    ("boss-p02-l05", "boss_p02_l05", "bingsu", "p02-watchtower"),
    ("boss-p02-l10", "boss_p02_l10", "bingsu", "p02-watchtower"),
    ("boss-p02-l15", "boss_p02_l15", "bingsu", "p02-comms"),
    ("boss-p03-l05", "boss_p03_l05", "jangchang", "p03-street"),
    ("boss-p03-l10", "boss_p03_l10", "jangchang", "p03-street"),
    ("boss-p03-l15", "boss_p03_l15", "jangchang", "p03-street"),
    ("boss-p04-l05", "boss_p04_l05", "bogeul", "p04-forest"),
    ("boss-p04-l10", "boss_p04_l10", "bogeul", "p04-forest"),
    ("boss-p04-l16", "boss_p04_l16", "bogeul", "p04-forest"),
    ("boss-p05-l05", "boss_p05_l05", "hareuruk", "p05-workshop"),
    ("boss-p05-l10", "boss_p05_l10", "hareuruk", "p05-plant"),
    ("boss-p05-l16", "boss_p05_l16", "hareuruk", "p05-plant"),
    ("boss-p06-l05", "boss_p06_l05", "gomgom", "p06-entrance"),
    ("boss-p06-l11", "boss_p06_l11", "gomgom", "p06-plaza"),
    ("boss-p06-l15", "boss_p06_l15", "gomgom", "p06-plaza"),
]
# Final-stage scenes: the usual form shouts, then turns into the king on screen and stays that way.
turns = [
    ("king-p01", "narrative-scene:p01_boss", "urak", "p01-shuttle", "아직 안 왔어!!", "온몸의 금마다 보랏빛이 번졌다", "다 모일 때까지"),
    ("king-p02-turn", "narrative-scene:c1p02_bingsu_before", "bingsu", "p02-watchtower", "점호!! 하나!!", "얼음 속으로 보랏빛이 번졌다", "둘은 남아라"),
    ("king-p03", "narrative-scene:c1p03_ep4", "jangchang", "p03-office", "원래대로!! 돌려놔!!", "창문마다 보랏빛 불이 켜졌다", "누가 허락했지"),
    ("king-p04-turn", "narrative-scene:c1p04_bogeul_last", "bogeul", "p04-forest", "잊어~ 잊어~", "갓 아래로 보랏빛이 번졌다", "하나도 안 아파"),
    ("king-p05", "narrative-scene:c1p05_ep5", "hareuruk", "p05-plant", "곱슬머리!! 돌려!!", "철판 틈마다 보랏빛이 번졌다", "덜 해서 그래"),
    ("king-p06", "br_p06_empty_costume", "gomgom", "p06-plaza", "허리를 숙이고 손을 내밀었다", "실밥마다 보랏빛이 번지고", "늘어난 팔이 또 손을 흔들었다"),
]
finals = [
    ("king-p02", "dawn1_2", "bingsu", "p02-watchtower", "빙수가 길을 비켰다"),
    ("king-p04", "narrative-scene:c1p04_ep6", "bogeul", "p04-forest", "뽀글이가 푹 꺼졌다"),
]
cases = [
    {"name": "prologue", "scene": "prologue", "sizes": all_sizes, "steps": [
        {"text": "서른아홉", "background": "black", "actors": [], "first": True, "caption": True},
        {"text": "치지직", "cg": "prologue-awakening", "count": 0, "caption": True},
        {"text": "일어나라고", "cg": "prologue-awakening", "count": 0},
        {"text": "방금 숫자 셌어", "cg": "prologue-awakening", "count": 0},
        {"text": "잘됐네", "background": "p01-dawn", "actor": "mungchi"},
        {"text": "함성이 터졌다", "background": "p01-dawn", "count": 0},
    ]},
    {"name": "raid-form", "scene": "raid_form", "sizes": all_sizes, "steps": [
        {"text": "부상자를 옮기던 참이었다", "background": "town-yard-fire", "actor": "resident", "first": True},
        {"text": "원정대는 지금 싸울 여력도 없잖아요", "background": "town-yard-fire", "actor": "resident"},
        {"text": "마을은 저희가 지킬게요", "cg": "p02-village-volunteers", "fallback": "town-yard-fire", "count": 0},
    ]},
    {"name": "park-guide", "scene": "narrative-scene:c1p06_ep1", "sizes": all_sizes, "steps": [
        {"text": "오늘 안내를 맡은", "background": "p06-entrance", "actor": "mungchi"},
    ]},
    {"name": "city-map", "scene": "narrative-scene:br_p03_city_entry", "sizes": wide, "steps": [
        {"text": "기지에서 가져온 지도를 펼쳤다", "background": "town-camp-soup", "actor": "penguin"},
    ]},
    {"name": "power-return", "scene": "dawn1_5", "sizes": all_sizes, "steps": [
        {"text": "불이 하나씩 켜졌다", "background": "town-lit", "actor": None},
    ]},
]
for name, scene, who, background in boss_links:
    cases.append({"name": name, "scene": "narrative-scene:" + scene, "sizes": wide, "steps": [
        {"text": "", "background": background, "actor": who,
         "form": "general", "file": boss_files[(who, "general")]},
    ]})
for name, scene, who, background, text in finals:
    cases.append({"name": name, "scene": scene, "sizes": wide, "steps": [
        {"text": text, "background": background, "actor": who,
         "form": "king", "file": boss_files[(who, "king")], "count": 1}]})
for name, scene, who, background, shout, turn, words in turns:
    cases.append({"name": name, "scene": scene, "sizes": all_sizes if name == "king-p05" else wide, "steps": [
        {"text": text, "background": background, "actor": who, "form": form, "file": boss_files[(who, form)], "count": 1, "settle_motion": True}
        for text, form in ((shout, "general"), (turn, "king"), (words, "king"))]})

cases.extend([
    {"name": "p01-moru-closed-door", "scene": "br_fox_discover", "sizes": all_sizes, "steps": [
        {"text": "닫힌 문이 안쪽에서", "background": "p01-rest-stop", "count": 0},
        {"text": "거기 사람 있어요", "background": "p01-rest-stop", "count": 0},
    ]},
    {"name": "p01-bori-care", "scene": "br_bori_discover", "sizes": all_sizes, "steps": [
        {"text": "팔 좀 보여 주세요", "background": "p01-infirmary", "actor": "bori",
         "file": "bori-rework-fullbody-v06-transparent.png"},
    ]},
])
cases.extend([
    {"name": "p01-moru-hit-first", "scene": "join_fox", "sizes": all_sizes, "steps": [
        {"text": "문이 열리자", "background": "p01-rest-stop", "actor": "fox", "first": True, "settle_motion": True},
        {"text": "원투 한 번에", "cg": "moru-p01-rescue", "cg_file": "p01-rescue-cg-v01.webp", "fallback": "p01-rest-stop", "count": 0, "settle_motion": True, "no_motion_clip": True},
        {"text": "다친 주민을 받쳤다", "background": "p01-rest-stop", "actor": "fox", "framing": "thigh"},
    ]},
    {"name": "mungchi-old-photo", "scene": "narrative-scene:br_mungchi_bond_02", "sizes": all_sizes, "steps": [
        {"text": "낡은 사진 한 장", "cg": "mungchi-bond02-old-photo", "fallback": "town-plaza-open", "count": 0, "first": True},
        {"text": "반짝이는 푸른 옷", "cg": "mungchi-bond02-old-photo", "fallback": "town-plaza-open", "count": 0, "caption": True},
        {"text": "이게 언제였는진 모르겠어", "background": "town-plaza-open", "actor": "mungchi", "framing": "upper"},
        {"text": "사인이 큼직하게 남았다", "background": "town-plaza-open", "actor": "mungchi", "framing": "upper"},
        {"text": "나중에 내가 더 유명해지면", "background": "town-plaza-open", "actor": "mungchi"},
    ]},
    {"name": "bori-bond05-doodles", "scene": "narrative-scene:br_bori_bond_05", "sizes": all_sizes, "steps": [
        {"text": "보리와 눈이 마주쳤다.", "cg": "bori-bond05", "fallback": "town-plaza-bench", "count": 0},
        {"text": "보리의 눈이 점점 반짝였다.", "cg": "bori-bond05-doodles", "fallback": "town-plaza-bench", "count": 0},
        {"text": "오히려 좋은데요?", "cg": "bori-bond05-doodles", "fallback": "town-plaza-bench", "count": 0},
    ]},
    {"name": "p06-empty-quiet", "scene": "narrative-scene:c1p06_empty_costume_after", "sizes": all_sizes, "steps": [
        {"text": "안은 비어 있었다", "cg": "p06-empty-costume", "fallback": "p06-plaza", "count": 0, "caption": True, "first": True},
        {"text": "하하. 원래 없었나 봐", "background": "p06-plaza", "actor": "mungchi", "framing": "upper"},
        {"text": "나도 그 자리에 섰다", "background": "p06-plaza", "actor": "fox", "count": 2},
    ]},
    {"name": "l15-settlement-bag", "scene": "narrative-scene:p01_settlement", "sizes": all_sizes, "steps": [
        {"text": "보따리를 내려놓고", "cg": "p01-settlement-bag", "fallback": "town-first-site", "count": 0},
    ]},
    {"name": "moru-bond05-carry", "scene": "narrative-scene:br_fox_bond_05", "sizes": all_sizes, "steps": [
        {"text": "모루 어깨에 기댔다", "cg": "moru-bond05-carry", "fallback": "town-training-dusk", "count": 0},
    ]},
    {"name": "p02-village-volunteers", "scene": "narrative-scene:raid_form", "sizes": all_sizes, "steps": [
        {"text": "우리 아직 경비대 없지?", "background": "town-yard-fire", "actor": "mungchi", "count": 1, "framing": "upper"},
        {"text": "출격을 말렸던 주민이 먼저 손을 들었다.", "background": "town-yard-fire", "actor": "resident", "count": 1},
        {"text": "멀리 가는 건 여전히 싫어요. 그래도 여긴 제 집이잖아요.", "background": "town-yard-fire", "actor": "resident", "count": 1},
        {"text": "모닥불 양쪽에서 손이 잇달아 올라왔다. 먼저 길목에 설 사람을 셌다.", "cg": "p02-village-volunteers", "fallback": "town-yard-fire", "count": 0},
        {"text": "여덟, 아홉, 열", "cg": "p02-village-volunteers", "fallback": "town-yard-fire", "count": 0},
        {"text": "오늘부터 너희는 우리 마을 수비대야", "cg": "p02-village-volunteers", "fallback": "town-yard-fire", "count": 0},
    ]},
    {"name": "p04-drying-cloth", "scene": "narrative-scene:c1p04_ep8", "sizes": all_sizes, "steps": [
        {"text": "이슬의 천이 깨끗하게 널려 있었다", "cg": "p04-drying-cloth", "fallback": "p04-memorial", "count": 0, "first": True},
    ]},
    {"name": "p05-same-village-lights", "scene": "narrative-scene:dawn1_5", "sizes": all_sizes, "steps": [
        {"text": "마을에 돌아오자 불이 하나씩 켜졌다.", "background": "town-lit", "count": 0},
        {"text": "저 집도 켜졌어!", "background": "town-lit", "actor": "sprite", "count": 2},
    ]},
    {"name": "p06-a-seat-awaits", "scene": "ending1", "sizes": all_sizes, "steps": [
        {"text": "자리 비워 놨잖아요", "background": "town-lit", "actor": "fox", "count": 1, "framing": "thigh"},
        {"text": "내 앞에 의자 하나", "cg": "p06-empty-chair", "fallback": "town-lit", "count": 0, "caption": True},
        {"text": "따뜻한 그릇", "background": "town-lit", "actor": "mungchi", "count": 2},
    ]},
])
# Real product lines with authored upper framing: assert the new native square
# file (not a blown-up fullbody crop), at all three mobile viewports.
cases.extend([
    {"name": "native-upper-cat", "scene": "narrative-scene:boss_p03_l10", "sizes": all_sizes, "steps": [
        {"text": "…저한테요.", "background": "p03-street", "actor": "cat", "framing": "upper",
         "file": "cat-vn-upper-base-v02-roster.webp", "native_upper": True, "count": 1},
    ]},
    {"name": "native-upper-sprite", "scene": "narrative-scene:boss_p04_l10", "sizes": all_sizes, "steps": [
        {"text": "이슬은 이 일을 기억할 것입니다.", "background": "p04-forest", "actor": "sprite", "framing": "upper",
         "file": "sprite-vn-upper-serious-v02-roster.webp", "native_upper": True, "count": 1},
    ]},
])
cases.extend([
    {"name": "native-upper-mungchi", "scene": "prologue", "sizes": all_sizes, "steps": [
        {"text": "좋아, 너 오늘부터 지휘관!", "background": "p01-dawn", "actor": "mungchi", "framing": "upper",
         "file": "mungchi-vn-upper-base-v02-roster.webp", "native_upper": True, "count": 1},
    ]},
    {"name": "native-upper-bori", "scene": "narrative-scene:c1p01_town_clinic", "sizes": all_sizes, "steps": [
        {"text": "어머, 정말 나으셨네!", "background": "town-infirmary", "actor": "bori", "framing": "upper",
         "file": "bori-vn-upper-happy-v02-roster.webp", "native_upper": True, "count": 1},
    ]},
    {"name": "native-upper-puppy", "scene": "narrative-scene:c1p06_ep3", "sizes": all_sizes, "steps": [
        {"text": "역시 단골손님이 최고예요~", "background": "p06-entrance", "actor": "puppy", "framing": "upper",
         "file": "puppy-vn-upper-signature-v02-roster.webp", "native_upper": True, "count": 1},
    ]},
])
selection = os.environ.get("VN_SCENE_CASES")
if selection:
    names = set(selection.split(","))
    cases = [case for case in cases if case["name"] in names]
    assert {case["name"] for case in cases} == names

server = None
base = os.environ.get("VN_SCENE_BASE_URL")
if not base:
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    server = subprocess.Popen(
        [sys.executable, "-m", "http.server", str(port), "--bind", "127.0.0.1", "--directory", str(root)],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    base = f"http://127.0.0.1:{port}"
screens = 0
try:
    for _ in range(50):
        try:
            with urlopen(base + "/testlab/vn.html", timeout=1):
                break
        except (URLError, TimeoutError) as error:
            if server and server.poll() is not None:
                raise RuntimeError(f"TestLab HTTP server exited ({server.returncode}): {error}") from error
            time.sleep(0.1)
    else:
        raise RuntimeError("TestLab HTTP server did not become ready")

    with sync_playwright() as pw:
        chromium = os.environ.get("CHROMIUM_EXECUTABLE") or which("chromium") or which("chromium-browser")
        browser = pw.chromium.launch(executable_path=chromium, args=["--no-sandbox"])
        for case in cases:
            for width, height in case["sizes"]:
                context = browser.new_context(
                    viewport={"width": width, "height": height},
                    is_mobile=True,
                    has_touch=True,
                    device_scale_factor=2,
                )
                page = context.new_page()
                errors = []
                remotes = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                page.on("request", lambda request: remotes.append((request.url, request.resource_type))
                        if request.url.startswith(("http://", "https://")) and "127.0.0.1" not in request.url else None)
                page.goto(f"{base}/testlab/vn.html?scene={quote(case['scene'], safe='')}", wait_until="networkidle")
                # Test Lab selects the canonical catalog ID (e.g. "prologue" -> "narrative-scene:prologue").
                expect(page.locator("#scene")).to_have_value(re.compile(r"^(narrative-scene:)?" + re.escape(case["scene"].removeprefix("narrative-scene:")) + "$"))
                # The editor waits for the product renderer before starting playback.
                expect(page.locator("#storyVN")).to_be_visible(timeout=30000)
                expect(page.locator("#storyVN .vn-stage")).to_be_visible()
                for index, step in enumerate(case["steps"]):
                    text = page.locator("#storyVN .vn-caption" if step.get("caption") else "#storyVN .vn-text")
                    if step.get("first"):
                        expect(text).to_contain_text(step["text"])
                    for _ in range(80):
                        if text.is_visible() and step["text"] in (text.text_content() or ""):
                            break
                        next_button = page.locator('#storyVN [data-vn="next"]')
                        expect(next_button, f"{case['name']} {width}×{height}: expected VN beat {step['text']!r}").to_be_visible()
                        next_button.click()
                        page.wait_for_timeout(25)
                    else:
                        raise AssertionError(f"{case['name']} missing dialogue {step['text']!r}")

                    stage = page.locator("#storyVN .vn-stage")
                    if step.get("cg"):
                        cg = page.locator("#storyVN .vn-cg")
                        expect(cg).to_be_visible()
                        expect(cg).to_have_js_property("complete", True)
                        assert cg.evaluate("img => img.naturalWidth > 0")
                        expected_cg = step.get("cg_file", f"story-{step['cg']}.webp")
                        assert (cg.get_attribute("src") or "").endswith(expected_cg), (case["name"], expected_cg)
                        bg = page.locator("#storyVN .vn-bg")
                        if step.get("fallback"):
                            expect(bg).to_be_visible()
                            expect(bg).to_have_js_property("complete", True)
                            assert f"story-{step['fallback']}.webp" in (bg.get_attribute("src") or "")
                        else:
                            expect(bg).to_have_count(0)
                    elif step["background"] == "black":
                        assert "vn-black" in (stage.get_attribute("class") or ""), case["name"]
                        assert page.locator("#storyVN .vn-bg").count() == 0
                    else:
                        bg = page.locator("#storyVN .vn-bg")
                        expect(bg).to_be_visible()
                        expect(bg).to_have_js_property("complete", True)
                        assert f"story-{step['background']}.webp" in (bg.get_attribute("src") or ""), case["name"]

                    if step.get("no_motion_clip"):
                        expect(page.locator("#storyVN .vn-clip")).to_have_count(0)
                    if step.get("motion_clip"):
                        motion = page.locator("#storyVN .vn-clip img")
                        expect(motion).to_be_visible()
                        expect(motion).to_have_js_property("complete", True)
                        assert motion.evaluate("img => img.naturalWidth > 0"), case["name"]
                        expect(stage).to_have_class(re.compile(r"\bvn-clip-on\b"))
                    if step.get("settle_motion"):
                        # Bounds describe the resting layout, not offsets during authored movement.
                        stage.evaluate("node => Promise.allSettled(node.getAnimations({subtree:true}).filter(a=>a.playState==='running').map(a=>a.finished))")

                    actors = page.locator("#storyVN .vn-stage .vn-actor")
                    expected_actor = step.get("actor")
                    if expected_actor:
                        actor = page.locator(f'#storyVN .vn-actor[data-actor="{expected_actor}"]')
                        if step.get("motion_clip"):
                            expect(actor).to_be_attached()
                            expect(actor).to_be_hidden()
                        else:
                            expect(actor).to_be_visible()
                        expect(actor).to_have_js_property("complete", True)
                        assert actor.evaluate("img => img.naturalWidth > 0"), case["name"]
                        if step.get("file"):
                            assert step["file"] in (actor.get_attribute("src") or ""), case["name"]
                        assert actor.evaluate("img => getComputedStyle(img).objectFit") == "contain", case["name"]
                        if step.get("native_upper"):
                            expect(actor).to_have_class(re.compile(r"\bvn-upper-native\b"))
                            assert actor.evaluate("img => img.naturalWidth === img.naturalHeight && img.naturalWidth >= 1024")
                            bounds, clip_bounds = actor.bounding_box(), stage.bounding_box()
                            # A close-up fills most of the stage height, centred; hands may leave the sides.
                            assert bounds and clip_bounds
                            ratio = bounds["height"] / clip_bounds["height"]
                            # Check the three wider compositions, including puppy’s leaning pose.
                            target = {"cat": .84, "puppy": .84 * .96, "sprite": .87}.get(step["actor"])
                            if target:
                                assert abs(ratio - .84 * target) < .005, (case["name"], ratio)
                            else:
                                assert ratio >= .7
                            assert abs(bounds["x"] + bounds["width"] / 2 - clip_bounds["x"] - clip_bounds["width"] / 2) <= 1
                            assert bounds["y"] >= clip_bounds["y"] - 1
                            assert bounds["y"] + bounds["height"] <= clip_bounds["y"] + clip_bounds["height"] + 1
                    else:
                        assert actors.count() == 0, case["name"]
                    assert page.locator('#storyVN .vn-actor[data-actor="cmd"]').count() == 0
                    assert actors.count() <= 2
                    for actor in ([] if step.get("motion_clip") else actors.all()):
                        box = actor.bounding_box()
                        assert box and box["y"] >= -1 and box["x"] < width and box["x"] + box["width"] > 0, (case["name"], width, box)
                        if actors.count() == 1:
                            shot = step.get("framing")
                            if shot:
                                # Intentional close shots center the portrait and clip its edges at the stage.
                                expect(actor).to_have_class(re.compile(r"\bvn-" + re.escape(shot) + r"\b"))
                                clip = stage.bounding_box()
                                assert clip and stage.evaluate("el => getComputedStyle(el).overflowX") == "hidden"
                                assert abs((box["x"] + box["width"] / 2) - (clip["x"] + clip["width"] / 2)) <= 1
                                visible_w = min(box["x"] + box["width"], clip["x"] + clip["width"]) - max(box["x"], clip["x"])
                                assert visible_w >= min(box["width"], clip["width"]) - 1
                            else:
                                assert box["x"] >= -1 and box["x"] + box["width"] <= width + 1, (case["name"], width, box)
                    if step.get("count") is not None:
                        expect(actors).to_have_count(step["count"])
                    if step.get("form"):
                        expect(page.locator(f'#storyVN .vn-boss.vn-center[data-actor="{expected_actor}"]')).to_be_visible()
                        expect(actors).to_have_count(1)
                        expect(page.locator("#storyVN")).to_have_attribute("data-cast", "1")
                    if not step.get("cg") and step["background"] != "black":
                        bg_filter = bg.evaluate("e=>getComputedStyle(e).filter")
                        if actors.count():
                            assert "brightness(0.75)" in bg_filter and "blur(1.2px)" in bg_filter, case["name"]
                        else:
                            assert bg_filter == "none", (case["name"], bg_filter)

                    panel = page.locator("#storyVN .vn-panel").bounding_box()
                    assert panel and panel["y"] >= 0 and panel["y"] + panel["height"] <= height, (case["name"], width, panel)
                    assert page.evaluate("document.documentElement.scrollWidth") <= width, (case["name"], width)
                    page.locator("#storyVN").screenshot(path=str(out / f"vn-i03-{case['name']}-{index}-{width}x{height}.png"))
                    screens += 1
                page.locator("#stop").click()
                expect(page.locator("#storyVN")).to_be_hidden()
                assert not errors, (case["name"], errors)
                unexpected = [(url, kind) for url, kind in remotes
                              if urlsplit(url).hostname not in {"fonts.googleapis.com", "fonts.gstatic.com"}
                              or kind not in {"stylesheet", "font"}]
                assert not unexpected, (case["name"], unexpected)
                context.close()
        browser.close()
finally:
    if server:
        server.terminate()
        server.wait(timeout=5)

print(f"PASS: {screens} product storyview screens across 390×844, 360×640 and 320×568; cases: {len(cases)}; {out}")
