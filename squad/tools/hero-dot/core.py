"""Shared helpers for the BG3 hero dot pipeline (hero_id keyed).

Nothing here is hero specific: palettes, art and slot maps live in heroes/<id>/.
"""
import hashlib, importlib.util, json
from pathlib import Path
import numpy as np
from PIL import Image

TOOL = Path(__file__).resolve().parent
REPO = TOOL.parents[2]
SIZE = 64            # master art (BG3-SPRITE-PRODUCTION-STANDARD Hero64)
ANCHOR = (32, 62)    # master foot anchor
CELL, CELL_ANCHOR, SCALE = 66, (33, 63), 3   # engine 'bg3-hero64' cell
SLOT_COUNT = {'walk': 8, 'idle': 2, 'ko': 1, 'cast': 2, 'look': 1, 'blink': 1}
SLOT_ORDER = ['walk', 'idle', 'ko', 'cast', 'look', 'blink']   # render.js FRAMES.hero order


def hero_dir(hero_id):
    d = TOOL / 'heroes' / hero_id
    if not (d / 'hero.json').exists():
        raise SystemExit(f'unknown hero {hero_id!r}: {d}/hero.json missing')
    return d


def load_config(hero_id):
    cfg = json.loads((hero_dir(hero_id) / 'hero.json').read_text())
    if cfg['heroId'] != hero_id:
        raise SystemExit('hero.json heroId mismatch')
    return cfg


def load_art(hero_id):
    path = hero_dir(hero_id) / 'art.py'
    if not path.exists():               # default: name the mapped poses, no hand art (poses.py)
        import poses
        return poses.Art(hero_dir(hero_id))
    spec = importlib.util.spec_from_file_location(f'herodot_art_{hero_id}', path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def manifest_entry(cfg):
    m = json.loads((REPO / cfg['canonManifest']).read_text())
    for h in m['roster']:
        if h['id'] == cfg['heroId']:
            return m, h
    raise SystemExit(f"{cfg['heroId']} not in {cfg['canonManifest']}")


def sha256(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def verify_canon(cfg):
    """Return [(key, path, expected, actual, ok)] for every approved input."""
    m, h = manifest_entry(cfg)
    out = []
    for key in m['approvedInputs']:
        a = h['assets'][key]
        p = REPO / a['path']
        actual = sha256(p) if p.exists() else None
        out.append((key, a['path'], a['sha256'], actual, actual == a['sha256']))
    return out


def canon_image(cfg, key):
    _, h = manifest_entry(cfg)
    return Image.open(REPO / h['assets'][key]['path']).convert('RGBA')


def rear_cells(cfg):
    """Approved rear frames cut with manifest rectsPxHalfOpen, in playbackOrder."""
    _, h = manifest_entry(cfg)
    rf = h['rearFrames']
    im = canon_image(cfg, 'rearAdvance')
    cells = [im.crop(tuple(r)) for r in rf['rectsPxHalfOpen']]
    return cells, rf


def hex_rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def to_rgba(rows, palette):
    a = np.zeros((len(rows), len(rows[0]), 4), np.uint8)
    for y, r in enumerate(rows):
        for x, c in enumerate(r):
            if c != '.':
                a[y, x] = (*hex_rgb(palette[c]), 255)
    return a


def image(rows, palette, scale=1, bg=None):
    im = Image.fromarray(to_rgba(rows, palette), 'RGBA')
    if scale != 1:
        im = im.resize((im.width * scale, im.height * scale), Image.NEAREST)
    if bg is not None:
        b = Image.new('RGBA', im.size, bg)
        b.alpha_composite(im)
        im = b
    return im


class Canvas:
    """64×64 char grid. '.' transparent. Art scripts paint with p() / m()."""
    def __init__(self, n=SIZE):
        self.n = n
        self.g = [['.'] * n for _ in range(n)]

    def p(self, y, x, st, skip=' '):
        if not 0 <= y < self.n:
            return
        for i, c in enumerate(st):
            if c != skip and 0 <= x + i < self.n:
                self.g[y][x + i] = c

    def m(self, y, x, st, skip=' '):
        """Paint and mirror about the vertical axis through x=32 (x -> 64-x)."""
        self.p(y, x, st, skip)
        self.p(y, SIZE - (x + len(st) - 1), st[::-1], skip)

    def outline(self, c='o'):
        n, g = self.n, self.g
        out = [r[:] for r in g]
        for y in range(n):
            for x in range(n):
                if g[y][x] == '.':
                    for yy, xx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                        if 0 <= yy < n and 0 <= xx < n and g[yy][xx] not in '.' + c:
                            out[y][x] = c
                            break
        self.g = out

    def rows(self):
        return [''.join(r) for r in self.g]


def flip(rows):
    """Horizontal flip about x=32 (keeps the anchor column)."""
    return [r[::-1][-1:] + r[::-1][:-1] for r in rows]


def bbox(rows):
    ys = [y for y, r in enumerate(rows) if r.strip('.')]
    xs = [x for r in rows for x, c in enumerate(r) if c != '.']
    return (min(xs), ys[0], max(xs), ys[-1]) if ys else None
