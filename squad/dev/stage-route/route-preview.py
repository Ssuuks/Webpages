"""Before/after captures of approved stage routes in the real Test Lab renderer (360 px wide).

before = V3 sortie with route reading off, after = the same sortie reading stage-routes.js.
Both use the product BR session and renderer; nothing is saved. Usage:
  python squad/dev/stage-route/route-preview.py http://127.0.0.1:8061/squad/ OUT_DIR
"""
import json, sys, pathlib
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont

BASE, OUT = sys.argv[1].rstrip('/') + '/', pathlib.Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
# Stage, moments (squad z, m) and what to look at. Formation: unfavorable standard (12 troops, no upgrades, 뭉치 Lv1).
CASES = [
    (10, [(62, '첫 파동 직전'), (92, '첫 파동 교전')]),
    (14, [(40, '첫 증원 게이트'), (90, '첫 파동 교전')]),
]
FONT = next((p for p in ['/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc', '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'] if pathlib.Path(p).exists()), None)
font = ImageFont.truetype(FONT, 22) if FONT else ImageFont.load_default()

STEP_TO = """async (z) => {
  const step = document.getElementById('step');
  for (let i = 0; i < 6000; i++) {
    if (i % 5 === 0) { const s = window.__bg3Lab(); if (!s || s.view.squad.z >= z || ['won','lost'].includes(s.view.phase)) break; }
    step.click();
  }
  const s = window.__bg3Lab();
  return {z: s.view.squad.z, n: s.view.n, phase: s.view.phase, tick: s.view.tick};
}"""
FINISH = """async () => {
  document.getElementById('speed').value = '4';
  document.getElementById('pause').click();
  const t0 = performance.now();
  while (performance.now() - t0 < 240000) {
    const s = window.__bg3Lab();
    if (s && ['won','lost'].includes(s.view.phase)) return {phase: s.view.phase, n: s.view.n, tick: s.view.tick};
    await new Promise(r => setTimeout(r, 250));
  }
  const s = window.__bg3Lab(); return {phase: 'timeout', n: s.view.n, tick: s.view.tick};
}"""

def url(L, route):
    q = f'level={L}&scenario=stage&troops=12&fire=0&hero=mungchi&heroLevel=1&auto=1&hold=1&charged=0&v3=1&route={route}&speed=1'
    return BASE + 'testlab/index.html?' + q

results, shots = [], {}
with sync_playwright() as p:
    browser = p.chromium.launch()
    for L, moments in CASES:
        for label, route in (('before', 0), ('after', 1)):
            page = browser.new_page(viewport={'width': 360, 'height': 900}, device_scale_factor=2)
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.goto(url(L, route), wait_until='load', timeout=120000)
            page.wait_for_function("document.getElementById('status').textContent.startsWith('실행')", timeout=120000)
            page.locator('#frame').scroll_into_view_if_needed()
            for z, what in moments:
                st = page.evaluate(STEP_TO, z)
                path = OUT / f'L{L}-{label}-z{z}.png'
                page.locator('#frame').screenshot(path=str(path))
                shots[(L, z, label)] = (path, st, what)
            end = page.evaluate(FINISH)
            results.append({'stage': L, 'mode': label, 'end': end, 'errors': errors})
            page.close()
    browser.close()

# Contact sheet: one row per moment, before | after.
cells = []
for L, moments in CASES:
    for z, what in moments:
        b, a = shots[(L, z, 'before')], shots[(L, z, 'after')]
        cells.append((f'L{L} {what}', b, a))
imgs = [(t, Image.open(b[0]), Image.open(a[0]), b[1], a[1]) for t, b, a in cells]
w = max(i.width for _, i, *_ in imgs)
h = max(i.height for _, i, *_ in imgs)
pad, head = 12, 74
sheet = Image.new('RGB', (pad + 2 * (w + pad), len(imgs) * (h + head + pad) + pad), (16, 20, 32))
d = ImageDraw.Draw(sheet)
for r, (title, bi, ai, bs, as_) in enumerate(imgs):
    y = pad + r * (h + head + pad)
    for c, (im, tag, st) in enumerate(((bi, '원본(길 데이터 끔)', bs), (ai, '승인 길(stage-routes)', as_))):
        x = pad + c * (w + pad)
        d.text((x, y), f'{title} · {tag}', fill=(250, 220, 120), font=font)
        d.text((x, y + 30), f"병력 {st['n']} · {st['z']:.0f}m · {st['tick']}틱", fill=(220, 230, 255), font=font)
        sheet.paste(im, (x, y + head))
sheet.save(OUT / 'sheet.png', optimize=True)
(OUT / 'results.json').write_text(json.dumps(results, ensure_ascii=False, indent=1))
print(json.dumps(results, ensure_ascii=False))
if any(r['errors'] for r in results):
    sys.exit(1)
