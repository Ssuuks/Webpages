"""BG3 hero dot pilot (Bori) — real renderer captures in Chromium.

Test Lab product mode (same createProductBattleRenderer as the game) with the new
hero64 Bori versus the previous procedural Bori (?heroDot=0), identical BR session
and ticks. Also boots the game page once to confirm the product source loads the
sheet without errors. Screenshots are evidence for human review, not approval.

  HERO_DOT_REVIEW_DIR=out SQUAD_URL=http://127.0.0.1:8060/squad/ python squad/tests/hero-dot/browser.py
"""
import io, json, os
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

out = Path(os.environ.get('HERO_DOT_REVIEW_DIR', 'hero-dot-review'))
out.mkdir(parents=True, exist_ok=True)
base = os.environ.get('SQUAD_URL', 'http://127.0.0.1:8060/squad/').rstrip('/')
VIEWPORTS = [(320, 568), (360, 640), (390, 844)]
TROOPS = [10, 50, 200]
TICKS = 90
HAIR = (238, 72, 93)     # hero64 Bori palette 'h'
IVORY = (251, 228, 212)  # 'w'
errors, summary = [], {'runs': [], 'live': {}, 'game': None}


def font(size=18):
    for p in ('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc', '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc',
              '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'):
        if Path(p).exists():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def hero_box(im):
    """Bounding box of Bori's hair+ivory pixels in a canvas screenshot (device px)."""
    px = im.convert('RGB').load()
    w, h = im.size
    pts = []
    for y in range(0, h, 2):
        for x in range(0, w, 2):
            r, g, b = px[x, y]
            for c in (HAIR, IVORY):
                if abs(r - c[0]) < 12 and abs(g - c[1]) < 12 and abs(b - c[2]) < 12:
                    pts.append((x, y)); break
    if len(pts) < 20:
        return None
    xs = sorted(p[0] for p in pts); ys = sorted(p[1] for p in pts)
    cx, cy = xs[len(xs) // 2], ys[len(ys) // 2]
    return cx, cy


def open_lab(browser, w, h, hero_dot):
    ctx = browser.new_context(viewport={'width': w, 'height': h}, is_mobile=True, has_touch=True,
                              device_scale_factor=2, service_workers='block')
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append(f'{w}x{h} heroDot={hero_dot}: {e}'))
    page.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(status=200, content_type='text/css', body=''))
    q = ('scenario=stage&level=1&troops=10&weapon=rifle&hero=bori&charged=1&auto=0&hdArt=1&hold=1'
         + ('' if hero_dot else '&heroDot=0'))
    page.goto(f'{base}/testlab/index.html?{q}')
    page.wait_for_function("window.__bg3Lab?.()?.paused && document.getElementById('status').textContent.startsWith('실행')", timeout=60000)
    return ctx, page


def restart(page, n):
    page.locator('#troops').fill(str(n))
    page.locator('#run').click()
    page.wait_for_function("n=>{const r=window.__bg3Lab?.();return r?.paused&&r.display.tick===0&&r.display.n===n}", arg=n, timeout=15000)


def step(page, k):
    page.evaluate("k=>{for(let i=0;i<k;i++)document.getElementById('step').click()}", k)


def shot(page):
    return Image.open(io.BytesIO(page.locator('#cv').screenshot()))


shots = {}
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    for (w, h) in VIEWPORTS:
        # new first: the old procedural Bori has other colours, so its crops reuse the new run's hero position
        for hero_dot in (True, False):
            ctx, page = open_lab(browser, w, h, hero_dot)
            tag = 'new' if hero_dot else 'old'
            for n in TROOPS:
                restart(page, n)
                step(page, TICKS)
                info = page.evaluate('window.__bg3Lab()')
                assert info['paused'] and info['view']['tick'] == TICKS, info['view']['tick']
                baked = info['hd']['baked']
                assert info['info']['graphics'] == 'hd3', info['info']['graphics']
                assert ('hero_bori' in baked) == hero_dot, (tag, baked)
                assert not any(b.startswith('hero_') and b != 'hero_bori' for b in baked), baked
                anchors = [a for a in info['info'].get('bg3Vfx', {}).get('anchors', []) if a['owner'] == 'hero']
                im = shot(page)
                shots[(w, n, tag)] = im
                im.save(out / f'{w}x{h}-n{n}-{tag}.png')
                summary['runs'].append({'viewport': [w, h], 'troops': n, 'variant': tag, 'tick': TICKS,
                                        'baked': baked, 'heroMuzzleAnchor': anchors[0] if anchors else None,
                                        'squad': info['display']})
                print(w, h, tag, n, 'baked', baked, 'hero anchor', anchors[:1])
            if w == 390:
                # skill (heal) on the same run: hearts VFX with the cast slots
                restart(page, 10)
                step(page, 40)
                page.locator('#skill').click()
                step(page, 8)
                shots[(w, 'skill', tag)] = shot(page)
                shots[(w, 'skill', tag)].save(out / f'{w}x{h}-n10-skill-{tag}.png')
                # live playback crop around Bori (real requestAnimationFrame timing)
                restart(page, 10)
                step(page, 30)
                box = hero_box(shots[(w, 10, 'new')]) if (w, 10, 'new') in shots else None
                if box is None:
                    box = hero_box(shot(page))
                frames = []
                if box:
                    cx, cy = box
                    # crop from the canvas element shot (it scrolls the canvas into view; a page clip can fall
                    # below the fold of the Test Lab page)
                    clip = (cx - 120, cy - 160, cx + 120, cy + 80)
                    page.locator('#cv').scroll_into_view_if_needed()
                    page.locator('#pause').click()
                    for _ in range(36):
                        frames.append(shot(page).convert('RGB').crop(clip))
                        page.wait_for_timeout(20)
                    page.locator('#pause').click()
                    distinct = len({f.tobytes() for f in frames})
                    summary['live'][tag] = {'frames': len(frames), 'distinct': distinct, 'clip': clip}
                    frames[0].save(out / f'live-{tag}.gif', save_all=True, append_images=frames[1:], duration=50, loop=0)
                    print('live', tag, 'distinct crops', distinct)
            ctx.close()
    # game page boot: product source loads hero_bori, no page errors
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True,
                              device_scale_factor=2, service_workers='block')
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append(f'game: {e}'))
    page.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(status=200, content_type='text/css', body=''))
    page.goto(f'{base}/index.html')
    page.wait_for_function('window.__squadRenderer?.info?.hd', timeout=60000)
    page.wait_for_timeout(3000)
    hd = page.evaluate('window.__squadRenderer.info.hd')
    summary['game'] = {'hd': hd}
    page.screenshot(path=str(out / 'game-boot-390.png'))
    print('game hd', hd)
    assert 'hero_bori' in hd['loaded'], hd
    ctx.close()
    browser.close()

# ----------------------------------------------------------------- boards
F = font(18)


def labelled(ims, titles, pad=12):
    W = sum(i.width for i in ims) + pad * (len(ims) + 1)
    H = max(i.height for i in ims) + 40
    b = Image.new('RGB', (W, H), (30, 30, 30))
    d = ImageDraw.Draw(b)
    x = pad
    for im, t in zip(ims, titles):
        b.paste(im.convert('RGB'), (x, 36)); d.text((x, 8), t, font=F, fill=(240, 236, 228)); x += im.width + pad
    return b


def crop_hero(im, scale=3, half=70, box=None):
    box = box or hero_box(im)
    if not box:
        return im
    cx, cy = box
    c = im.crop((cx - half, cy - half - 30, cx + half, cy + half - 30))
    return c.resize((c.width * scale // 2, c.height * scale // 2), Image.NEAREST)


labelled([shots[(390, 10, 'old')], shots[(390, 10, 'new')], shots[(390, 50, 'old')], shots[(390, 50, 'new')]],
         ['기존 n10', '새 도트 n10', '기존 n50', '새 도트 n50']).save(out / '07-battle-old-vs-new.png')
labelled([shots[(390, n, 'new')] for n in TROOPS] + [crop_hero(shots[(390, n, 'new')]) for n in TROOPS],
         [f'새 도트 n{n}' for n in TROOPS] + [f'n{n} 보리 주변 확대' for n in TROOPS]).save(out / '08-readability-troops.png')
labelled([shots[(w, 50, 'new')] for w, _ in VIEWPORTS], [f'{w}px n50' for w, _ in VIEWPORTS]).save(out / '11-mobile-320-360-390.png')
if (390, 'skill', 'new') in shots:
    run_box, skill_box = hero_box(shots[(390, 10, 'new')]), hero_box(shots[(390, 'skill', 'new')])
    labelled([crop_hero(shots[(390, 10, 'new')]), crop_hero(shots[(390, 'skill', 'new')]),
              crop_hero(shots[(390, 10, 'old')], box=run_box), crop_hero(shots[(390, 'skill', 'old')], box=skill_box)],
             ['새: 사격 전진', '새: 회복 스킬', '기존: 사격 전진', '기존: 회복 스킬']).save(out / '12-fire-vs-heal.png')
def gif_frames(path):
    g, fr = Image.open(path), []
    try:
        while True:
            fr.append(g.convert('RGB').copy()); g.seek(g.tell() + 1)
    except EOFError:
        pass
    return fr


if (out / 'live-new.gif').exists():
    new_fr = gif_frames(out / 'live-new.gif')
    old_fr = gif_frames(out / 'live-old.gif') if (out / 'live-old.gif').exists() else []
    fr = []
    for k, f in enumerate(new_fr):
        parts = ([old_fr[k % len(old_fr)]] if old_fr else []) + [f]
        fr.append(labelled([p.resize((p.width * 2, p.height * 2), Image.NEAREST) for p in parts],
                           (['기존(절차형)'] if old_fr else []) + ['새 도트 (실제 재생)']))
    fr[0].save(out / '09-engine-playback.gif', save_all=True, append_images=fr[1:], duration=50, loop=0)

summary['errors'] = errors
(out / 'capture.json').write_text(json.dumps(summary, ensure_ascii=False, indent=2))
assert not errors, errors
print('ok', len(summary['runs']), 'runs')
