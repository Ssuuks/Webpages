"""Review boards and GIFs for one hero (see herodot.py review)."""
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import core

BG = (78, 96, 84, 255)       # neutral green-grey review backdrop
FIELD = (196, 170, 122, 255)  # sand field (P01 tone) for size/readability boards
INK = (240, 236, 228, 255)
GUIDE = (120, 230, 255, 255)
_FONT = None


def font(size=16):
    for p in ('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc',
              '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'):
        if Path(p).exists():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def label(im, text, xy, size=16, fill=INK):
    ImageDraw.Draw(im).text(xy, text, font=font(size), fill=fill)


def fit_height(im, h):
    """Canon images: scale to a common review height (LANCZOS, review only)."""
    bb = im.getbbox()
    im = im.crop(bb) if bb else im
    w = max(1, round(im.width * h / im.height))
    return im.resize((w, h), Image.LANCZOS)


def dot(rows, pal, s, bg=None):
    return core.image(rows, pal, s, bg)


def dot_cropped(rows, pal, s):
    """Dot cropped to its visible box, scaled by s (nearest)."""
    im = core.image(rows, pal)
    im = im.crop(im.getbbox())
    return im.resize((im.width * s, im.height * s), Image.NEAREST)


def guides(im, s, rows, x0=0, y0=0):
    """Anchor cross + head/body guide lines on a 1:1-per-s board cell."""
    d = ImageDraw.Draw(im)
    ax, ay = core.ANCHOR
    d.line([(x0 + ax * s + s // 2, y0 + (ay - 3) * s), (x0 + ax * s + s // 2, y0 + (ay + 1) * s)], fill=GUIDE, width=2)
    d.line([(x0 + (ax - 3) * s, y0 + ay * s), (x0 + (ax + 4) * s, y0 + ay * s)], fill=GUIDE, width=2)
    bb = core.bbox(rows)
    d.line([(x0, y0 + bb[1] * s), (x0 + 64 * s, y0 + bb[1] * s)], fill=(255, 200, 80, 160), width=1)


def board_sd_vs_dot(cfg, named, pal, out):
    H = 448
    cells, rf = core.rear_cells(cfg)
    up_frame = cfg['views']['up'].get('frame', 3)
    pairs = [('front-neutral (정체성 기준)', core.canon_image(cfg, 'frontNeutral'), None),
             ('front-action → DOWN', core.canon_image(cfg, 'frontAction'), 'down'),
             (f'rear F{up_frame} → UP', cells[up_frame - 1], 'up')]
    tiles = []
    for title, canon, key in pairs:
        c = fit_height(canon, H)
        if key:
            d = dot_cropped(named[key]['rows'], pal, 1)
            d = d.resize((round(d.width * H / d.height), H), Image.NEAREST)
            t = Image.new('RGBA', (c.width + d.width + 36, H + 40), BG)
            t.alpha_composite(c, (8, 32)); t.alpha_composite(d, (c.width + 28, 32))
            label(t, title + '  (왼쪽 SD 원화 · 오른쪽 64px 도트, 높이 맞춤 확대)', (8, 6))
        else:
            t = Image.new('RGBA', (c.width + 16, H + 40), BG)
            t.alpha_composite(c, (8, 32)); label(t, title, (8, 6))
        tiles.append(t)
    W = sum(t.width for t in tiles) + 8 * (len(tiles) + 1)
    b = Image.new('RGBA', (W, H + 56), (30, 30, 30, 255))
    x = 8
    for t in tiles:
        b.alpha_composite(t, (x, 8)); x += t.width + 8
    b.save(out)


def board_four_dir(named, pal, out, s=6):
    order = ['left', 'down', 'right', 'up']
    W = 64 * s
    b = Image.new('RGBA', (len(order) * (W + 16) + 16, W + 64 * 2 + 120), (30, 30, 30, 255))
    for i, k in enumerate(order):
        x = 16 + i * (W + 16)
        t = dot(named[k]['rows'], pal, s, BG)
        guides(t, s, named[k]['rows'])
        b.alpha_composite(t, (x, 36))
        label(b, {'left': 'LEFT (추론)', 'down': 'DOWN (정면)', 'right': 'RIGHT (추론)', 'up': 'UP (후면)'}[k], (x, 8), 20)
        # 1× and 2× native previews on the sand field
        f = Image.new('RGBA', (W, 64 * 2 + 16), FIELD)
        f.alpha_composite(dot(named[k]['rows'], pal, 1), (8, 64 + 8))
        f.alpha_composite(dot(named[k]['rows'], pal, 2), (88, 8))
        b.alpha_composite(f, (x, 36 + W + 8))
    label(b, '하늘색 십자: 발 앵커(32,62) · 주황선: 최상단(모자 끝). 아래: 1× · 2× 원래 크기', (16, W + 64 * 2 + 80), 16)
    b.save(out)


def board_rear8(cfg, named, pal, out, s=6):
    cells, rf = core.rear_cells(cfg)
    n = len(cells)
    W = 64 * s
    b = Image.new('RGBA', (n * (W + 8) + 8, W * 2 + 140), (30, 30, 30, 255))
    for i, c in enumerate(cells):
        x = 8 + i * (W + 8)
        t = Image.new('RGBA', (W, W), BG)
        cc = c.resize((W, W), Image.LANCZOS)
        t.alpha_composite(cc)
        b.alpha_composite(t, (x, 32))
        label(b, f'원화 F{i + 1}', (x, 6))
        f = named[f'rear:{i + 1}']
        d = dot(f['rows'], pal, s, BG)
        guides(d, s, f['rows'])
        mx, my = f['muzzle']
        ImageDraw.Draw(d).rectangle([mx * s, my * s, mx * s + s - 1, my * s + s - 1], outline=(255, 255, 0, 255), width=2)
        b.alpha_composite(d, (x, W + 72))
        label(b, f'도트 F{i + 1}  총구 {mx},{my}', (x, W + 46))
    label(b, f"재생 순서 {rf['playbackOrder']} · {rf['fps']}fps · 노란 사각형 = 프레임별 총구 좌표(마스터 px)", (8, W * 2 + 100), 16)
    b.save(out)


def gif_rear(cfg, named, walk_names, pal, out, fps, s=6):
    cells, rf = core.rear_cells(cfg)
    frames = []
    W = 64 * s
    for name in walk_names:
        i = int(name.split(':')[1]) - 1
        t = Image.new('RGBA', (W * 2 + 24, W + 40), (30, 30, 30, 255))
        a = Image.new('RGBA', (W, W), BG); a.alpha_composite(cells[i].resize((W, W), Image.LANCZOS))
        t.alpha_composite(a, (8, 32))
        t.alpha_composite(dot(named[name]['rows'], pal, s, BG), (W + 16, 32))
        label(t, f'원화 · 도트  F{i + 1}  {fps}fps', (8, 6))
        frames.append(t.convert('RGB'))
    frames[0].save(out, save_all=True, append_images=frames[1:], duration=round(1000 / fps), loop=0, optimize=False)


def board_sizes(named, walk_names, pal, out):
    keys = [('down', 'DOWN'), ('up', 'UP'), (walk_names[0], 'F1'), (walk_names[4], 'F5'), ('left', 'LEFT'), ('right', 'RIGHT')]
    sizes = [48, 64, 192]
    b = Image.new('RGBA', (len(keys) * 208 + 16, 48 + 64 + 192 + 140), FIELD)
    y = 36
    for sz in sizes:
        label(b, f'{sz}px', (4, y + sz // 2 - 8), 14, (40, 30, 20, 255))
        y += sz + 16
    for i, (k, title) in enumerate(keys):
        x = 56 + i * 200
        label(b, title, (x, 8), 14, (40, 30, 20, 255))
        y = 36
        im = dot(named[k]['rows'], pal, 1)
        for sz in sizes:
            r = im.resize((sz, sz), Image.NEAREST)
            b.alpha_composite(r, (x, y)); y += sz + 16
    label(b, '64×64 마스터 셀을 48·64·192px 정사각형으로 표시(nearest). 48px은 축소 표시라 일부 픽셀이 빠진다', (8, 48 + 64 + 192 + 100), 14, (40, 30, 20, 255))
    b.save(out)


def board_auto_vs_final(cfg, named, pal, out, s=5):
    p = core.REPO / cfg['reviewDir'] / 'auto' / 'auto-pass.json'
    if not p.exists():
        return None
    auto = json.loads(p.read_text())
    pairs = [('down', 'down')] + [(f'rear:{i}', f'rear:{i}') for i in (1, 3, 5)]
    W = 64 * s
    b = Image.new('RGBA', (len(pairs) * (W * 2 + 24) + 8, W + 70), (30, 30, 30, 255))
    stats = {}
    for i, (a, f) in enumerate(pairs):
        x = 8 + i * (W * 2 + 24)
        b.alpha_composite(dot(auto[a], pal, s, BG), (x, 32))
        b.alpha_composite(dot(named[f]['rows'], pal, s, BG), (x + W + 8, 32))
        fr = named[f]['rows']
        diff = sum(1 for y in range(64) for xx in range(64) if auto[a][y][xx] != fr[y][xx])
        opaque = sum(1 for r in fr for c in r if c != '.')
        stats[f] = {'changedPixels': diff, 'finalOpaquePixels': opaque}
        label(b, f'{f}: 자동 1차 · 최종 수작업  (다른 픽셀 {diff})', (x, 6))
    label(b, '자동 1차 변환은 위치 참고용이며 최종 도트는 heroes/<id>/art.py에 손으로 찍었다', (8, W + 40))
    b.save(out)
    return stats


def run(cfg, art, entry, named, slots, walk_names):
    out = core.REPO / cfg['reviewDir']
    out.mkdir(parents=True, exist_ok=True)
    pal = art.PALETTE
    board_sd_vs_dot(cfg, named, pal, out / '01-sd-vs-dot.png')
    board_four_dir(named, pal, out / '02-four-direction.png')
    board_rear8(cfg, named, pal, out / '03-rear-8f-sheet.png')
    gif_rear(cfg, named, walk_names, pal, out / '04-rear-advance-10fps.gif', 10)
    gif_rear(cfg, named, walk_names, pal, out / '05-rear-advance-5fps.gif', 5)
    board_sizes(named, walk_names, pal, out / '06-size-48-64-192.png')
    stats = board_auto_vs_final(cfg, named, pal, out / '10-auto-vs-manual.png')
    if stats:
        (out / 'auto' / 'diff-stats.json').write_text(json.dumps(stats, indent=2) + '\n')
    print(f'review -> {out.relative_to(core.REPO)}')
