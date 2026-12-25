"""BG3 hero dots (roster) — one real renderer pass in Chromium for the battle heroes.

Test Lab product mode (createProductBattleRenderer, as in the game), each hero with the
new hero64 dot versus the previous procedural dot (?heroDot=0), same session and ticks.
The hero is found as the pixels that differ between the two runs. Also 320/360/390 px at
n50, and one game-page boot that must load every hero64 sheet. Evidence, not approval.

  HERO_DOT_REVIEW_DIR=out SQUAD_URL=http://127.0.0.1:8060/squad/ python squad/tests/hero-dot/roster_browser.py
"""
import io, json, os
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

out = Path(os.environ.get('HERO_DOT_REVIEW_DIR', 'hero-dot-review')) / 'roster'
out.mkdir(parents=True, exist_ok=True)
base = os.environ.get('SQUAD_URL', 'http://127.0.0.1:8060/squad/').rstrip('/')
HEROES = os.environ.get('HERO_DOT_HEROES', 'mungchi,fox,nabi,penguin,cat,sprite,newt,puppy').split(',')
NAMES = {'mungchi': '뭉치', 'fox': '모루', 'nabi': '나비', 'penguin': '방울', 'cat': '쪽지',
         'sprite': '이슬', 'newt': '영차', 'puppy': '짤랑', 'bori': '보리'}
TICKS = 90
errors, summary = [], {'runs': [], 'game': None}


def font(size=18):
    for p in ('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc', '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc',
              '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'):
        if Path(p).exists():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


F = font(18)


def open_lab(browser, w, h, hero, hero_dot):
    ctx = browser.new_context(viewport={'width': w, 'height': h}, is_mobile=True, has_touch=True,
                              device_scale_factor=2, service_workers='block')
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append(f'{hero} {w}x{h} heroDot={hero_dot}: {e}'))
    page.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(status=200, content_type='text/css', body=''))
    q = (f'scenario=stage&level=1&troops=10&weapon=rifle&hero={hero}&charged=1&auto=0&hdArt=1&hold=1'
         + ('' if hero_dot else '&heroDot=0'))
    page.goto(f'{base}/testlab/index.html?{q}')
    page.wait_for_function("window.__bg3Lab?.()?.paused && document.getElementById('status').textContent.startsWith('실행')", timeout=60000)
    return ctx, page


def run(page, n):
    page.locator('#troops').fill(str(n))
    page.locator('#run').click()
    page.wait_for_function("n=>{const r=window.__bg3Lab?.();return r?.paused&&r.display.tick===0&&r.display.n===n}", arg=n, timeout=15000)
    page.evaluate("k=>{for(let i=0;i<k;i++)document.getElementById('step').click()}", TICKS)
    info = page.evaluate('window.__bg3Lab()')
    assert info['paused'] and info['view']['tick'] == TICKS, info['view']['tick']
    assert info['info']['graphics'] == 'hd3', info['info']['graphics']
    return info, Image.open(io.BytesIO(page.locator('#cv').screenshot())).convert('RGB')


def hero_box(a, b):
    """Box of the pixels that differ between the new and old runs (the hero only)."""
    return ImageChops.difference(a, b).convert('L').point(lambda v: 255 if v > 24 else 0).getbbox()


def crop(im, box, scale=3, pad=24):
    x0, y0, x1, y1 = box
    cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
    half = max(x1 - x0, y1 - y0) // 2 + pad
    c = im.crop((cx - half, cy - half, cx + half, cy + half))
    return c.resize((c.width * scale // 2, c.height * scale // 2), Image.NEAREST)


def labelled(ims, titles, pad=12):
    W = sum(i.width for i in ims) + pad * (len(ims) + 1)
    H = max(i.height for i in ims) + 40
    b = Image.new('RGB', (W, H), (30, 30, 30))
    d = ImageDraw.Draw(b)
    x = pad
    for im, t in zip(ims, titles):
        b.paste(im, (x, 36)); d.text((x, 8), t, font=F, fill=(240, 236, 228)); x += im.width + pad
    return b


def stack(rows, pad=10):
    W = max(r.width for r in rows); H = sum(r.height for r in rows) + pad * (len(rows) - 1)
    b = Image.new('RGB', (W, H), (20, 20, 20)); y = 0
    for r in rows:
        b.paste(r, (0, y)); y += r.height + pad
    return b


crops, mobile = [], []
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    for hero in HEROES:
        shots = {}
        for hero_dot in (True, False):
            tag = 'new' if hero_dot else 'old'
            ctx, page = open_lab(browser, 390, 844, hero, hero_dot)
            for n in (10, 50):
                info, im = run(page, n)
                baked = info['hd']['baked']
                assert (f'hero_{hero}' in baked) == hero_dot, (hero, tag, baked)
                anchors = [a for a in info['info'].get('bg3Vfx', {}).get('anchors', []) if a['owner'] == 'hero']
                shots[(n, tag)] = im
                im.save(out / f'{hero}-390-n{n}-{tag}.png')
                summary['runs'].append({'hero': hero, 'viewport': [390, 844], 'troops': n, 'variant': tag, 'tick': TICKS,
                                        'heroSheetBaked': f'hero_{hero}' in baked,
                                        'heroMuzzleAnchor': anchors[0] if anchors else None})
            ctx.close()
        box = hero_box(shots[(10, 'new')], shots[(10, 'old')])
        box50 = hero_box(shots[(50, 'new')], shots[(50, 'old')]) or box   # the hero stands elsewhere in a bigger squad
        assert box, f'{hero}: new and old runs look the same'
        crops.append(labelled([crop(shots[(10, 'old')], box), crop(shots[(10, 'new')], box),
                               crop(shots[(50, 'old')], box50), crop(shots[(50, 'new')], box50)],
                              [f'{NAMES[hero]} 기존 n10', '새 도트 n10', '기존 n50', '새 도트 n50']))
        print(hero, 'box', box)
    # mobile widths: every hero at n50 for 320/360 (390 above)
    for w, h in ((320, 568), (360, 640)):
        row = []
        for hero in HEROES:
            ctx, page = open_lab(browser, w, h, hero, True)
            _, im = run(page, 50)
            im.save(out / f'{hero}-{w}-n50-new.png')
            row.append(im); ctx.close()
        mobile.append(labelled(row, [f'{NAMES[x]} {w}px' for x in HEROES]))
    mobile.append(labelled([Image.open(out / f'{x}-390-n50-new.png') for x in HEROES], [f'{NAMES[x]} 390px' for x in HEROES]))
    # game boot: the product source carries every battle hero's hero64 sheet
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True,
                              device_scale_factor=2, service_workers='block')
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append(f'game: {e}'))
    page.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(status=200, content_type='text/css', body=''))
    page.goto(f'{base}/index.html')
    page.wait_for_function('window.__squadRenderer?.info?.hd', timeout=60000)
    page.wait_for_timeout(3000)
    hd = page.evaluate('window.__squadRenderer.info.hd')
    missing = [x for x in HEROES + ['bori'] if f'hero_{x}' not in hd.get('loaded', [])]
    summary['game'] = {'hd': hd, 'heroSheetsNotLoadedAtBoot': missing}
    page.screenshot(path=str(out / 'game-boot-390.png'))
    print('game boot, hero sheets not loaded yet:', missing)
    ctx.close()
    browser.close()

stack(crops).save(out / 'R1-roster-battle-old-vs-new.png')
stack(mobile).save(out / 'R2-roster-mobile-320-360-390.png')
summary['errors'] = errors
(out / 'capture.json').write_text(json.dumps(summary, ensure_ascii=False, indent=2))
assert not errors, errors
print('ok', len(summary['runs']), 'runs')
