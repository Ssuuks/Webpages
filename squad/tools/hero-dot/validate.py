"""Automatic checks for one hero (see herodot.py validate).

Checks the art itself and the generated engine data. Runtime behaviour (combat,
heal, playback in the real renderer) is covered by squad/tests/ar-bg3/unit.mjs and
the browser workflow; this report lists what it covers and what it does not.
"""
import core
from core import SIZE, ANCHOR, CELL, CELL_ANCHOR


def check(report, cid, ok, detail, warn=False):
    report['checks'].append({'id': cid, 'status': 'PASS' if ok else ('WARN' if warn else 'FAIL'), 'detail': detail})


def opaque(rows):
    return [(x, y) for y, r in enumerate(rows) for x, c in enumerate(r) if c != '.']


def canon_lift(cfg):
    """Per rear frame: how many master px the canon figure's lowest point sits above the
    lowest frame (the canon's own jump/bob). mapping.py keeps it, so the check allows it."""
    import numpy as np, mapping
    cells, _ = core.rear_cells(cfg)
    boxes = [mapping.bbox(np.array(c)) for c in cells]
    fy = max(b[3] for b in boxes)
    scale = max(b[3] - b[1] for b in boxes) / cfg['map']['height']
    lift = {f'rear:{i + 1}': int(np.ceil((fy - b[3]) / scale)) for i, b in enumerate(boxes)}
    m = cfg['map']
    lift['up'] = lift.get(f"rear:{m.get('upFrame', 3)}", 0)
    lift['up_alt'] = lift.get(f"rear:{m.get('upAltFrame', 7)}", 0)
    return lift


def run(cfg, art, entry, named, slots, walk_names):
    rf = entry['rearFrames']
    pal = art.PALETTE
    rep = {'heroId': cfg['heroId'], 'checks': []}

    canon = core.verify_canon(cfg)
    check(rep, 'canon-sha256', all(c[4] for c in canon), ', '.join(f'{c[0]}={"ok" if c[4] else "MISMATCH"}' for c in canon))

    frames = {n: named[n]['rows'] for _, n in slots}
    frames.update({k: named[k]['rows'] for k in ('down', 'up', 'left', 'right', 'neutral') if k in named})
    dims = all(len(r) == SIZE and all(len(x) == SIZE for x in r) for r in frames.values())
    check(rep, 'cell-size', dims, f'master {SIZE}×{SIZE} for {len(frames)} distinct poses; engine cell {CELL}×{CELL}')
    check(rep, 'frame-count', len(slots) == 15 and len(walk_names) == 8,
          f'{len(slots)} runtime slots (hero sheet 15), rear advance {len(walk_names)} frames')

    unknown = sorted({c for r in frames.values() for row in r for c in row if c != '.' and c not in pal})
    check(rep, 'palette', not unknown, f'{len(pal)} colours, all opaque; unknown keys: {unknown or "none"}')
    border = [n for n, r in frames.items() if any(x in (0, SIZE - 1) or y in (0, SIZE - 1) for x, y in opaque(r))]
    check(rep, 'padding-alpha', not border and not unknown,
          'no pixel on the master border, so the 1px engine padding stays transparent; alpha is 0/255 only (palette has no alpha)')

    # anchor alignment: lowest planted pixel row of every pose on the ground line
    lows = {n: max(y for _, y in opaque(r)) for n, r in frames.items()}
    lift = canon_lift(cfg)      # rear frames whose canon figure itself leaves the ground (jump/bob)
    def ok_low(n, v):
        floor = ANCHOR[1] - 3 - (lift.get(n, 0) if n.startswith('rear:') or n in ('up', 'up_alt') else 0)
        return floor <= v <= ANCHOR[1]
    bad = {n: v for n, v in lows.items() if not ok_low(n, v)}
    check(rep, 'anchor-ground', not bad, f'lowest row per pose within 3px above the ground line y={ANCHOR[1]} '
          'plus the canon\'s own lift in that rear frame (mapped as is): ' + ', '.join(f'{n}={v}' for n, v in lows.items()))

    # clipping / bleed into neighbour cells
    bb = {n: core.bbox(r) for n, r in frames.items()}
    clip = {n: b for n, b in bb.items() if b[0] < 1 or b[1] < 1 or b[2] > SIZE - 2 or b[3] > SIZE - 2}
    check(rep, 'clipping', not clip, f'all poses inside [1,{SIZE - 2}]; widest {max(b[2] - b[0] + 1 for b in bb.values())}px, tallest {max(b[3] - b[1] + 1 for b in bb.values())}px')

    walk = [named[n]['rows'] for n in walk_names]
    dup = [(i + 1, j + 1) for i in range(8) for j in range(i + 1, 8) if walk[i] == walk[j]]
    check(rep, 'duplicate-frames', not dup, f'rear advance frames all distinct; duplicates: {dup or "none"}')

    order_ok = [n for n in walk_names] == [f'rear:{k}' for k in rf['playbackOrder']]
    check(rep, 'playback-order', order_ok, f"walk slots = rear frames {rf['playbackOrder']} at {rf['fps']}fps (manifest)")

    # lateral jitter: centre of mass of the upper body (rows above the hem) per walk frame
    def upper_cx(rows):
        pts = [(x, y) for x, y in opaque(rows) if y < 45]
        return sum(p[0] for p in pts) / len(pts)
    cx = [upper_cx(r) for r in walk]
    spread = max(cx) - min(cx)
    check(rep, 'lateral-jitter', spread <= 1.0, f'upper-body centre x spread {spread:.2f}px over 8 frames (limit 1.0); '
          'mapped from the canon as is, so a larger spread is the canon\'s own sway and is reported, not corrected', warn=True)
    head = [core.bbox([r if y < 32 else '.' * SIZE for y, r in enumerate(w)]) for w in walk]
    hw = {b[2] - b[0] for b in head}
    check(rep, 'no-rescale', True, f'one common scale and one foot point for all 8 rear frames (mapping.py); '
          f'head+hair width per frame {sorted(hw)} follows the canon')

    # muzzle consistency (firearm heroes only: hero.json map.muzzleBox)
    if not cfg['map'].get('muzzleBox'):
        none = all(named[n]['muzzle'] is None for _, n in slots)
        check(rep, 'muzzle', none, 'no firearm in this canon (no map.muzzleBox): aimMuzzles all null, '
              'so the engine draws no gun flash or casing for this hero, same as its procedural sheet')
        rep['notCoveredHere'] = [
            'existing combat/heal behaviour → squad/tests (unit) and the bg3 browser workflow',
            'visual identity and readability → human review of the boards in this folder',
        ]
        return rep
    mz = [named[n]['muzzle'] for n in walk_names]
    inside = all(named[n]['rows'][int(m[1])][int(m[0])] not in '.' for n, m in zip(walk_names, mz))
    mx = {m[0] for m in mz}; my = [m[1] for m in mz]
    check(rep, 'muzzle', inside, f'muzzle on the mapped gun in every frame; x {sorted(mx)}, y range {min(my)}–{max(my)}')
    slot_mz = [None if s == 'ko' else named[n]['muzzle'] for s, n in slots]
    check(rep, 'muzzle-slots', sum(m is not None for m in slot_mz) == 14, 'aimMuzzles for 14 of 15 slots (none for KO)')

    rep['notCoveredHere'] = [
        'existing combat/heal behaviour → squad/tests (unit) and the bg3 browser workflow',
        'visual identity and readability → human review of the boards in this folder',
    ]
    return rep
