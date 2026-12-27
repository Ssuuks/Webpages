"""Capture real product CG beats via Test Lab. Serve squad/ on localhost:3021."""
import argparse
import json
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
parser = argparse.ArgumentParser()
parser.add_argument('out', type=Path)
parser.add_argument('--pilot', action='store_true')
parser.add_argument('--only', nargs='+', help='capture selected variants and any paired CGs')
parser.add_argument('--preview', type=Path, help='serve pilot files from this directory')
args = parser.parse_args()
assets = json.loads((root / 'art-concepts/ART-DELIVERY.json').read_text())['assets']
scenes = {}
for asset in assets:
    if '-bond' in asset.get('file', {}).get('path', '') and asset['category'] == 'cg':
        info = asset['semantic']
        scenes.setdefault(info['sceneId'], set()).add(info['variant'])
assert len(scenes) == 55 and sum(map(len, scenes.values())) == 57
pilot = {'mungchi-bond01', 'fox-bond01', 'bori-bond03', 'newt-bond01', 'click-bond03'}
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(is_mobile=True, has_touch=True, service_workers='block')
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.route('https://**', lambda route: route.abort())
    if args.preview:
        assert args.pilot
        for name in pilot:
            file = 'story-' + name + '.webp'
            page.route('**/' + file, lambda route: route.fulfill(path=args.preview / Path(route.request.url).name))
    page.goto('http://127.0.0.1:3021/testlab/vn.html')
    page.wait_for_function("!document.querySelector('#stop').disabled")
    page.select_option('#group', 'bond')
    vn = page.locator('#storyVN')
    for scene, expected in scenes.items():
        if args.only and not expected.intersection(args.only):
            continue
        if args.pilot and not expected & pilot:
            continue
        print(scene, flush=True)
        page.select_option('#scene', 'narrative-scene:' + scene)
        page.locator('#play').click()
        vn.wait_for(state='visible')
        missing = expected.copy()
        for _ in range(120):
            cg = vn.locator('.vn-cg')
            if cg.count():
                name = Path(cg.get_attribute('src')).stem.removeprefix('story-')
                assert name in expected, (scene, name)
                if name in missing:
                    missing.remove(name)
                    cg.evaluate('img => img.decode()')
                    assert cg.evaluate('img => img.naturalWidth===900 && img.naturalHeight===1600')
                    for w, h in [(320, 568), (360, 640), (390, 844)]:
                        page.set_viewport_size({'width': w, 'height': h})
                        page.wait_for_timeout(100)
                        assert page.evaluate('document.documentElement.scrollWidth') <= w
                        assert cg.is_visible() and vn.locator('.vn-panel').is_visible()
                        vn.screenshot(path=args.out / str(w) / (name + '.png'), animations='disabled')
            if not missing:
                break
            vn.locator('[data-vn="next"]').click(timeout=3500)
        assert not missing, missing
        page.locator('#stop').click()
        vn.wait_for(state='hidden')
    browser.close()
assert not errors, errors
