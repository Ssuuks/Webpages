"""Automatic first pass (rough). Reference only — never shipped.

Each approved canon image is scaled so that the hero's cap width (hero.json
rough.capWidthSrc, measured in source px) becomes rough.capWidthTarget master px,
foot-aligned to the master anchor, then down-sampled by weighted mode voting
into the hero palette (CIELAB nearest). The result shows where things are; the
final art is hand-placed in heroes/<id>/art.py.
"""
import numpy as np
import core

WEIGHT = {'o': 1.7, 'O': 1.3, 'e': 2.0, 'y': 1.6, 'u': 1.4}


def rgb2lab(rgb):
    c = rgb / 255.0
    c = np.where(c > 0.04045, ((c + 0.055) / 1.055) ** 2.4, c / 12.92)
    M = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
    xyz = c @ M.T / np.array([0.95047, 1.0, 1.08883])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


def quantize(a, palette):
    keys = list(palette)
    lab_p = rgb2lab(np.array([core.hex_rgb(palette[k]) for k in keys], float))
    lab = rgb2lab(a[..., :3].astype(float))
    idx = ((lab[..., None, :] - lab_p) ** 2).sum(-1).argmin(-1)
    idx[a[..., 3] <= 128] = -1
    return idx, keys


def foot(alpha, box):
    """Centre x of the lowest 6 % of the silhouette and its bottom y (source px)."""
    x0, y0, x1, y1 = box
    ys, xs = np.where(alpha[y0:y1, x0:x1] > 128)
    b = ys.max()
    sel = ys > b - (b - ys.min()) * 0.06
    return x0 + (xs[sel].min() + xs[sel].max() + 1) / 2, y0 + b + 1


def downsample(idx, keys, scale, src_foot, out=core.SIZE, dst_foot=(core.ANCHOR[0], core.ANCHOR[1] - 1)):
    H, W = idx.shape
    fx, fy = src_foot
    grid = np.full((out, out), -1)
    for ty in range(out):
        for tx in range(out):
            sx0 = (tx - dst_foot[0]) * scale + fx
            sy0 = (ty - dst_foot[1] - 1) * scale + fy
            a0, a1 = max(int(round(sx0)), 0), min(int(round(sx0 + scale)), W)
            b0, b1 = max(int(round(sy0)), 0), min(int(round(sy0 + scale)), H)
            if a1 <= a0 or b1 <= b0:
                continue
            blk = idx[b0:b1, a0:a1].ravel()
            op = blk[blk >= 0]
            if len(op) < 0.45 * len(blk):
                continue
            cnt = np.bincount(op, minlength=len(keys)).astype(float)
            for k, w in WEIGHT.items():
                if k in keys:
                    cnt[keys.index(k)] *= w
            grid[ty, tx] = cnt.argmax()
    return [''.join('.' if v < 0 else keys[v] for v in r) for r in grid]


def run(cfg, palette):
    r = cfg['rough']
    res = {}
    for key, name in (('frontAction', 'down'), ('frontNeutral', 'neutral')):
        a = np.array(core.canon_image(cfg, key)).astype(np.int32)
        idx, keys = quantize(a, palette)
        scale = r['capWidthSrc'][key] / r['capWidthTarget']
        res[name] = downsample(idx, keys, scale, foot(a[..., 3], (0, 0, a.shape[1], a.shape[0])))
    cells, rf = core.rear_cells(cfg)
    a = np.array(core.canon_image(cfg, 'rearAdvance')).astype(np.int32)
    idx, keys = quantize(a, palette)
    rects = rf['rectsPxHalfOpen']
    ref = rects[r['rearFootFrame'] - 1]
    fx, fy = foot(a[..., 3], ref)
    fx, fy = fx - ref[0], fy - ref[1]    # one foot point for all cells: no per-frame re-centring
    scale = r['capWidthSrc']['rearAdvance'] / r['capWidthTarget']
    for i, rc in enumerate(rects):
        res[f'rear:{i + 1}'] = downsample(idx[rc[1]:rc[3], rc[0]:rc[2]], keys, scale, (fx, fy))
    return res
