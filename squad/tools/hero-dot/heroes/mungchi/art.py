"""Navy cap cloth on the existing Mungchi battle pixels.

The mapped art/SD masters, hold animations, and muzzle positions remain
unmodified. Reuse four palette entries private to the cap, so this
derivative keeps the same 74-entry budget.
"""
from pathlib import Path
from poses import Art

_BASE = Art(Path(__file__).resolve().parent)
MAPPED = _BASE.MAPPED
_CAP_LAST_Y = {'down': 17, 'neutral': 17, 'rear:3': 20, 'rear:7': 20}
_COLORS = {'0': '#485b80', '+': '#35486e', 'f': '#293959', 'J': '#1a233b'}
_IN_CAP = {
    '0': '0', '+': '+', 'f': 'f', 'J': 'J',
    'e': 'f', 'i': 'f', 'Q': 'J', 'U': 'J', '9': 'J',
    'G': 'J', 'C': 'J', 'p': 'f', 'v': 'J', 'T': 'J', 'H': 'J',
}

def _cap_mask(name, x, y):
    return 19 <= x <= 48 and y <= _CAP_LAST_Y.get(name, 18)

def _recolor(name, rows):
    out = []
    for y, row in enumerate(rows):
        new = []
        for x, token in enumerate(row):
            inside = _cap_mask(name, x, y)
            if token in _COLORS and not inside:
                raise ValueError(f'Mungchi cap palette shared outside the cap: {name}:{x},{y}')
            new.append(_IN_CAP.get(token, token) if inside else token)
        out.append(''.join(new))
    return out

PALETTE = {**_BASE.PALETTE, **_COLORS}

def views():
    poses = _BASE.views()
    source = {'down': 'down', 'neutral': 'neutral',
              'up': f"rear:{_BASE._cfg['upFrame']}", 'up_alt': f"rear:{_BASE._cfg['upAltFrame']}"}
    return {name: {**pose, 'rows': _recolor(source[name], pose['rows'])}
            for name, pose in poses.items()}

def rear():
    return [{**pose, 'rows': _recolor(f'rear:{i}', pose['rows'])}
            for i, pose in enumerate(_BASE.rear(), 1)]
