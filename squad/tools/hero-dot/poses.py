"""Default pose namer for a hero whose pixels come straight from the canon mapping.

Used when heroes/<id>/art.py does not exist. It reads heroes/<id>/mapped.json (written
by `herodot.py map <id>`) and only names the poses; nothing is redrawn. A muzzle point
is found on the mapped weapon only when hero.json map.muzzleBox is set (firearm heroes);
heroes without one (melee, ability, radio) get no muzzle, so the engine draws no gun
flash or casing for them, the same as their procedural sheets.
"""
import json
from pathlib import Path


def _pts(rows, box):
    x0, y0, x1, y1 = box
    return [(x, y) for y in range(y0, y1) for x in range(x0, x1) if rows[y][x] != '.']


def muzzle_top(rows, box):
    """Rear view: the weapon points up-screen, so the muzzle is the top of it inside box."""
    p = _pts(rows, box)
    if not p:
        return None
    top = min(y for _, y in p)
    xs = [x for x, y in p if y == top]
    return (round(sum(xs) / len(xs)), top)


def muzzle_centre(rows, box):
    """Front view: the weapon points at the camera, so the muzzle is the centre inside box."""
    p = _pts(rows, box)
    if not p:
        return None
    return (round(sum(x for x, _ in p) / len(p)), round(sum(y for _, y in p) / len(p)))


class Art:
    def __init__(self, hero_dir):
        d = Path(hero_dir)
        self.MAPPED = json.loads((d / 'mapped.json').read_text())
        self.PALETTE = self.MAPPED['palette']
        self._img = self.MAPPED['images']
        self._cfg = json.loads((d / 'hero.json').read_text())['map']
        self.box = self._cfg.get('muzzleBox')

    def _mz(self, rows, kind):
        if not self.box:
            return None
        return (muzzle_centre if kind == 'front' else muzzle_top)(rows, self.box[kind])

    def views(self):
        c, img = self._cfg, self._img
        down, up, up_alt = img['down'], img[f"rear:{c['upFrame']}"], img[f"rear:{c['upAltFrame']}"]
        return {
            'down': {'rows': down, 'muzzle': self._mz(down, 'front')},
            'neutral': {'rows': img['neutral'], 'muzzle': None},
            'up': {'rows': up, 'muzzle': self._mz(up, 'rear')},
            'up_alt': {'rows': up_alt, 'muzzle': self._mz(up_alt, 'rear')},
        }

    def rear(self):
        n = sum(1 for k in self._img if k.startswith('rear:'))
        return [{'rows': self._img[f'rear:{i}'], 'muzzle': self._mz(self._img[f'rear:{i}'], 'rear')} for i in range(1, n + 1)]
