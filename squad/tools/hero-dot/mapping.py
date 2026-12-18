"""Faithful canon -> 64px mapping (the shipped base art).

The approved canon is mapped onto the master grid as it is: one common scale per
source (figure height -> hero.json map.height px), feet on the master anchor,
each master pixel = the alpha-weighted average colour of the canon block under
it (opaque when the block is at least half covered). All mapped images then share
one palette (k-means in CIELAB over every mapped pixel). Clean-up only removes
noise that the grid creates (lone specks, one-pixel holes); it adds, moves or
redraws nothing. Every clean-up pixel is counted in the output.
"""
import string
import numpy as np
import core

INK_L = 32        # CIELAB lightness below which a canon pixel counts as line work
INK_SHARE = 0.7   # inside the figure a master pixel becomes line only when most of its block is line
INK_EDGE = 0.2    # on the silhouette edge a smaller share is enough, so the canon outline stays closed
KEYS = string.ascii_letters + string.digits + '#$%&*+-=?@^~'


def rgb2lab(rgb):
    c = rgb / 255.0
    c = np.where(c > 0.04045, ((c + 0.055) / 1.055) ** 2.4, c / 12.92)
    M = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
    xyz = c @ M.T / np.array([0.95047, 1.0, 1.08883])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


def bbox(a):
    ys, xs = np.where(a[..., 3] > 128)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def foot_x(a, box):
    x0, y0, x1, y1 = box
    ys, xs = np.where(a[y0:y1, x0:x1, 3] > 128)
    b = ys.max()
    sel = ys > b - (b - ys.min()) * 0.06
    return x0 + (xs[sel].min() + xs[sel].max() + 1) / 2


def map_image(a, scale, fx, fy, head=None):
    """Box-average the canon onto 64×64 with source point (fx, fy) at the master foot line.

    head=(neck_y, head_cx, k): optional head balance. Source rows above neck_y are sampled
    with blocks k times larger, centred on head_cx and joined at the neck, so the head comes
    out 1/k of its canon size. Still a mapping of the canon (nothing is drawn by hand).
    """
    ax, ay = core.ANCHOR
    out = np.zeros((core.SIZE, core.SIZE, 4))
    H, W = a.shape[:2]
    al = a[..., 3] / 255.0
    pm = a[..., :3].astype(float) * al[..., None]
    ink = (rgb2lab(a[..., :3].astype(float))[..., 0] < INK_L) & (al > 0.5)
    tn = None
    if head:
        neck_y, hcx, hscale = head
        tn = ay + 1 + (neck_y - fy) / scale            # master row of the neck (float)
        tn_i = int(np.floor(tn))
        hcx_t = ax + (hcx - fx) / scale                # master column of the head centre
    for ty in range(core.SIZE):
        for tx in range(core.SIZE):
            bs = scale
            sx0 = (tx - ax) * scale + fx
            sy0 = (ty - ay - 1) * scale + fy
            if tn is not None and ty < tn_i:
                bs = scale * hscale
                sx0 = (tx - hcx_t) * bs + hcx
                sy0 = neck_y - (tn_i - ty) * bs
            x0, x1 = max(int(round(sx0)), 0), min(int(round(sx0 + bs)), W)
            y0, y1 = max(int(round(sy0)), 0), min(int(round(sy0 + bs)), H)
            if x1 <= x0 or y1 <= y0:
                continue
            A = al[y0:y1, x0:x1]
            if A.mean() < 0.5:
                continue
            k = ink[y0:y1, x0:x1]
            edge = A.mean() < 0.999        # block touches the canon's outside: its outline sits here
            if k.mean() >= (INK_EDGE if edge else INK_SHARE):   # keep the canon's line work as lines
                out[ty, tx, :3] = a[y0:y1, x0:x1, :3][k].mean(0)
            else:                          # otherwise the average of the non-line colour under the block
                w = A * ~k
                out[ty, tx, :3] = (pm[y0:y1, x0:x1] * (~k)[..., None]).reshape(-1, 3).sum(0) / max(w.sum(), 1e-6)
            out[ty, tx, 3] = 255
    return out


def kmeans_palette(pixels, k, iters=30, seed=1):
    lab = rgb2lab(pixels)
    rng = np.random.default_rng(seed)
    # k-means++ seeding
    c = [lab[rng.integers(len(lab))]]
    for _ in range(1, k):
        d = np.min(((lab[:, None] - np.array(c)[None]) ** 2).sum(-1), 1)
        c.append(lab[rng.choice(len(lab), p=d / d.sum())])
    c = np.array(c)
    for _ in range(iters):
        idx = ((lab[:, None] - c[None]) ** 2).sum(-1).argmin(1)
        for j in range(k):
            sel = idx == j
            if sel.any():
                c[j] = lab[sel].mean(0)
    idx = ((lab[:, None] - c[None]) ** 2).sum(-1).argmin(1)
    rgb = np.array([pixels[idx == j].mean(0) if (idx == j).any() else [0, 0, 0] for j in range(k)])
    return np.clip(np.round(rgb), 0, 255).astype(int)


def cleanup(grid):
    """Remove lone opaque specks (≤1 opaque 8-neighbour) and fill one-pixel holes. Returns counts."""
    g = grid.copy()
    n = g.shape[0]
    removed = filled = 0
    op = g >= 0
    for y in range(n):
        for x in range(n):
            nb = [(y + dy, x + dx) for dy in (-1, 0, 1) for dx in (-1, 0, 1) if (dy or dx) and 0 <= y + dy < n and 0 <= x + dx < n]
            if op[y, x] and sum(op[p] for p in nb) <= 1:
                g[y, x] = -1; removed += 1
            elif not op[y, x]:
                four = [(y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)]
                if all(0 <= p[0] < n and 0 <= p[1] < n and op[p] for p in four):
                    vals = [g[p] for p in four]
                    g[y, x] = max(set(vals), key=vals.count); filled += 1
    return g, removed, filled


def head_arg(a, box, frac, k):
    """(neck_y, head_cx, k) for map_image: neck at frac of the figure height from its top."""
    if not k:
        return None
    x0, y0, x1, y1 = box
    neck = y0 + (y1 - y0) * frac
    xs = np.where(a[int(y0):int(neck), :, 3] > 128)[1]
    return (neck, (xs.min() + xs.max() + 1) / 2, 1 / k)


def run(cfg):
    m = cfg['map']
    H = m['height']
    hb = m.get('headBalance') or {}
    hk = hb.get('headScale')
    imgs = {}
    for key, name in (('frontAction', 'down'), ('frontNeutral', 'neutral')):
        a = np.array(core.canon_image(cfg, key)).astype(np.int32)
        b = bbox(a)
        imgs[name] = map_image(a, (b[3] - b[1]) / H, foot_x(a, b), b[3],
                               head_arg(a, b, hb.get('neckFront', 0), hk))
    cells, rf = core.rear_cells(cfg)
    arrs = [np.array(c).astype(np.int32) for c in cells]
    boxes = [bbox(a) for a in arrs]
    ref = m['rearFootFrame'] - 1
    fx = foot_x(arrs[ref], boxes[ref])          # one foot point and one scale for all 8 frames
    fy = max(b[3] for b in boxes)
    scale = max(b[3] - b[1] for b in boxes) / H
    for i, a in enumerate(arrs):
        b = boxes[i]
        imgs[f'rear:{i + 1}'] = map_image(a, scale, fx, fy,
                                          head_arg(a, (b[0], b[1], b[2], fy), hb.get('neckRear', 0), hk))
    allpx = np.concatenate([v[v[..., 3] > 0][:, :3] for v in imgs.values()])
    pal = kmeans_palette(allpx, m['paletteSize'])
    lab_p = rgb2lab(pal.astype(float))
    palette = {KEYS[j]: '#%02x%02x%02x' % tuple(pal[j]) for j in range(len(pal))}
    out, log = {}, {}
    for name, v in imgs.items():
        idx = ((rgb2lab(v[..., :3])[..., None, :] - lab_p) ** 2).sum(-1).argmin(-1)
        idx[v[..., 3] == 0] = -1
        g, rem, fil = cleanup(idx)
        out[name] = [''.join('.' if c < 0 else KEYS[c] for c in r) for r in g]
        log[name] = {'specksRemoved': int(rem), 'holesFilled': int(fil), 'opaque': int((g >= 0).sum())}
    return {'palette': palette, 'images': out, 'cleanup': log,
            'scale': {'front': 'figure height -> %d px' % H, 'rearSourcePxPerMasterPx': round(scale, 3)}}
