"""Bori (보리) Hero64 battle dot art — the #531 canon mapped onto the grid as it is.

The pixels live in mapped.json, written by `herodot.py map bori` (mapping.py): each
master pixel is the canon's own colour under it, at one common scale, feet on the
anchor (32,62). Nothing here redraws pixels. This file only names the poses and
finds the muzzle points on the mapped gun.

The canon has three images (front-neutral, front-action, rear-advance 4×2), so
there is no left/right view and no blink frame; hero.json says which pose fills
each runtime slot.
"""
import json
from pathlib import Path

MAPPED = json.loads((Path(__file__).resolve().parent / 'mapped.json').read_text())
PALETTE = MAPPED['palette']
_IMG = MAPPED['images']
_CFG = json.loads((Path(__file__).resolve().parent / 'hero.json').read_text())['map']


def _pts(rows, box):
    x0, y0, x1, y1 = box
    return [(x, y) for y in range(y0, y1) for x in range(x0, x1) if rows[y][x] != '.']


def _muzzle_top(rows, box):
    """Rear view: the gun points up-screen, so the muzzle is the top of the gun inside box."""
    p = _pts(rows, box)
    top = min(y for _, y in p)
    xs = [x for x, y in p if y == top]
    return (round(sum(xs) / len(xs)), top)


def _muzzle_centre(rows, box):
    """Front view: the gun points at the camera, so the muzzle is the centre of the gun inside box."""
    p = _pts(rows, box)
    return (round(sum(x for x, _ in p) / len(p)), round(sum(y for _, y in p) / len(p)))


def views():
    box = _CFG['muzzleBox']
    down = _IMG['down']
    up = _IMG[f"rear:{_CFG['upFrame']}"]
    up_alt = _IMG[f"rear:{_CFG['upAltFrame']}"]
    return {
        'down': {'rows': down, 'muzzle': _muzzle_centre(down, box['front'])},
        'neutral': {'rows': _IMG['neutral'], 'muzzle': None},
        'up': {'rows': up, 'muzzle': _muzzle_top(up, box['rear'])},
        'up_alt': {'rows': up_alt, 'muzzle': _muzzle_top(up_alt, box['rear'])},
    }


def rear():
    """Rear advance attack frames in canon frame order 1..8."""
    n = sum(1 for k in _IMG if k.startswith('rear:'))
    return [{'rows': _IMG[f'rear:{i}'], 'muzzle': _muzzle_top(_IMG[f'rear:{i}'], _CFG['muzzleBox']['rear'])}
            for i in range(1, n + 1)]
