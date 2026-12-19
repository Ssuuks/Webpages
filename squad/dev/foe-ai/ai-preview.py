"""Before/after captures of enemy pursuit (CD-BAL AI P0·P1) in the real Test Lab renderer (360 px wide).

before = the PR base checkout served under /_base/, after = the PR head. Same stage, same loadout,
same auto-play input, same tick, so only enemy movement differs. Nothing is saved. Usage:
  python squad/dev/foe-ai/ai-preview.py http://127.0.0.1:8062/ OUT_DIR
"""
import json, sys, pathlib
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont

ROOT, OUT = sys.argv[1].rstrip('/') + '/', pathlib.Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
# Stage, moments (squad z, m) around a dense walker group. Standard unfavorable formation: 12 troops, 뭉치 Lv1, auto-play.
CASES = [
    (8, [(88, '일반병 무리 접근'), (100, '일반병 무리 근접')]),
    (14, [(186, '일반병·돌격병 접근'), (198, '일반병·돌격병 근접')]),
]
SIDES = (('before', '_base/squad/', '지금(main)'), ('after', 'squad/', 'PR 적용 후'))
FONT = next((p for p in ['/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc', '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'] if pathlib.Path(p).exists()), None)
font = ImageFont.truetype(FONT, 22) if FONT else ImageFont.load_default()

STEP_TO = """async (z) => {
  const step = document.getElementById('step');
  for (let i = 0; i < 9000; i++) {
    if (i % 5 === 0) { const s = window.__bg3Lab(); if (!s || s.view.squad.z >= z || ['won','lost'].includes(s.view.phase)) break; }
    step.click();
  }
  const s = window.__bg3Lab();
  const near = (s.view.foes || []).filter(f => Math.abs(f.z - s.view.squad.z) < 12).length;
  return {z: s.view.squad.z, n: s.view.n, phase: s.view.phase, tick: s.view.tick, near};
}"""
FINISH = """async () => {
  document.getElementById('speed').value = '4';
  document.getElementById('pause').click();
  const t0 = performance.now();
  while (performance.now() - t0 < 300000) {
    const s = window.__bg3Lab();
    if (s && ['won','lost'].includes(s.view.phase)) return {phase: s.view.phase, n: s.view.n, tick: s.view.tick};
    await new Promise(r => setTimeout(r, 250));
  }
  const s = window.__bg3Lab(); return {phase: 'timeout', n: s.view.n, tick: s.view.tick};
}"""

def url(prefix, L):
    q = f'level={L}&scenario=stage&troops=12&fire=0&hero=mungchi&heroLevel=1&auto=1&hold=1&charged=0&hitbox=1&speed=1'
    return ROOT + prefix + 'testlab/index.html?' + q

results, shots = [], {}
with sync_playwright() as p:
    browser = p.chromium.launch()
    for L, moments in CASES:
        for side, prefix, _ in SIDES:
            page = browser.new_page(viewport={'width': 360, 'height': 900}, device_scale_factor=2)
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.goto(url(prefix, L), wait_until='load', timeout=120000)
            page.wait_for_function("document.getElementById('status').textContent.startsWith('실행')", timeout=120000)
            page.locator('#frame').scroll_into_view_if_needed()
            for z, what in moments:
                st = page.evaluate(STEP_TO, z)
                path = OUT / f'L{L}-{side}-z{z}.png'
                page.locator('#frame').screenshot(path=str(path))
                shots[(L, z, side)] = (path, st)
            end = page.evaluate(FINISH)
            results.append({'stage': L, 'side': side, 'moments': [shots[(L, z, side)][1] for z, _ in moments], 'end': end, 'errors': errors})
            page.close()
    browser.close()

imgs = []
for L, moments in CASES:
    for z, what in moments:
        imgs.append((f'L{L} {what}', [(Image.open(shots[(L, z, s)][0]), tag, shots[(L, z, s)][1]) for s, _, tag in SIDES]))
w = max(i.width for _, row in imgs for i, *_ in row)
h = max(i.height for _, row in imgs for i, *_ in row)
pad, head = 12, 74
sheet = Image.new('RGB', (pad + 2 * (w + pad), len(imgs) * (h + head + pad) + pad), (16, 20, 32))
d = ImageDraw.Draw(sheet)
for r, (title, row) in enumerate(imgs):
    y = pad + r * (h + head + pad)
    for c, (im, tag, st) in enumerate(row):
        x = pad + c * (w + pad)
        d.text((x, y), f'{title} · {tag}', fill=(250, 220, 120), font=font)
        d.text((x, y + 30), f"병력 {st['n']} · {st['z']:.0f}m · {st['tick']}틱 · 12m 안 적 {st['near']}", fill=(220, 230, 255), font=font)
        sheet.paste(im, (x, y + head))
sheet.save(OUT / 'sheet.png', optimize=True)
(OUT / 'results.json').write_text(json.dumps(results, ensure_ascii=False, indent=1))
print(json.dumps(results, ensure_ascii=False))
if any(r['errors'] for r in results):
    sys.exit(1)
