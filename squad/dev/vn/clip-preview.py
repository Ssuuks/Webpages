"""Before/after captures of the L5 Moru join rescue beat in the Test Lab VN page.

Usage: VN_CLIP_OUT=dir python clip-preview.py after=http://127.0.0.1:8061/squad/ [before=http://127.0.0.1:8062/squad/]
Writes per-variant frame PNGs, a contact sheet (sheet.png) and an animated preview (after.gif).
Review only: no save, no product state; Test Lab replays the scene read-only.
"""
import os, sys, time
from PIL import Image
from playwright.sync_api import sync_playwright, expect

out = os.environ.get('VN_CLIP_OUT', 'vn-clip-preview')
os.makedirs(out, exist_ok=True)
bases = dict(arg.split('=', 1) for arg in sys.argv[1:])
W, H = 360, 780
TIMES = [0.0, 0.6, 1.2, 1.8, 2.4, 3.0, 3.6]


def open_beat(page, base):
    page.goto(base + 'testlab/vn.html?scene=join_fox', wait_until='domcontentloaded')
    vn = page.locator('#storyVN')
    line = vn.locator('.vn-text')
    expect(line).to_contain_text('좀비가 밖으로 나온 사람에게 달려들었다', timeout=30000)
    nxt = vn.locator('[data-vn=next]')
    expect(nxt).to_be_visible(timeout=15000)
    nxt.click()
    expect(line).to_contain_text('좀비가 나가떨어졌다.', timeout=15000)
    still = vn.locator('img.vn-cg[src*="p01-rescue-cg-v01.webp"]')
    expect(still).to_be_visible()
    expect(still).to_have_js_property('complete', True)
    assert still.evaluate("image => image.naturalWidth > 0"), 'Moru rescue still failed to load'
    expect(vn.locator('.vn-clip')).to_have_count(0)
    return vn


def shot(target, path):
    target.screenshot(path=path, animations='allow')
    return path


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'), args=['--no-sandbox'])
    rows = []
    for name, base in bases.items():
        page = browser.new_page(viewport={'width': W, 'height': H}, device_scale_factor=2,
                                is_mobile=True, has_touch=True, service_workers='block')
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        vn = open_beat(page, base)
        t0 = time.monotonic()
        frames = []
        for t in TIMES:
            wait = t - (time.monotonic() - t0)
            if wait > 0:
                page.wait_for_timeout(int(wait * 1000))
            frames.append(shot(vn, f'{out}/{name}-{int(t * 10):02d}.png'))
        assert not errors, errors
        print(name, 'approved Moru rescue still, no page errors')
        rows.append((name, frames))
        page.close()
    browser.close()

# Contact sheet: one row per variant, frames scaled to half size.
thumbs = [[Image.open(p).convert('RGB') for p in frames] for _, frames in rows]
tw, th = thumbs[0][0].width // 2, thumbs[0][0].height // 2
cols = max(len(r) for r in thumbs)
sheet = Image.new('RGB', (cols * (tw + 8) + 8, len(thumbs) * (th + 8) + 8), (20, 24, 32))
for y, row in enumerate(thumbs):
    for x, im in enumerate(row):
        sheet.paste(im.resize((tw, th)), (8 + x * (tw + 8), 8 + y * (th + 8)))
sheet.save(f'{out}/sheet.png', optimize=True)
for name, frames in rows:
    if name == 'after':
        ims = [Image.open(p).convert('RGB').resize((W, H)) for p in frames]
        ims[0].save(f'{out}/after.gif', save_all=True, append_images=ims[1:], duration=600, loop=0, optimize=True)
print('rows:', [r[0] for r in rows], 'sheet:', sheet.size)
