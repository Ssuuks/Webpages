#!/usr/bin/env python3
"""BG3 hero battle dot pipeline, keyed by hero_id.

  python3 squad/tools/hero-dot/herodot.py verify   bori   # canon SHA-256 vs #531 manifest
  python3 squad/tools/hero-dot/herodot.py map      bori   # canon -> heroes/<id>/mapped.json (faithful grid mapping)
  python3 squad/tools/hero-dot/herodot.py build    bori   # mapped art -> master PNGs, engine module, metadata
  python3 squad/tools/hero-dot/herodot.py review   bori   # review boards, GIFs, size comparison
  python3 squad/tools/hero-dot/herodot.py validate bori   # automatic checks -> validation.json
  python3 squad/tools/hero-dot/herodot.py all      bori

Per-hero data: heroes/<id>/hero.json (slots, canon keys, map config) and
heroes/<id>/mapped.json (written by `map`: the canon mapped onto the 64px grid as it
is, no hand redraw). heroes/<id>/art.py turns mapped.json into named poses and finds
the muzzle points. The canon list,
rear rects, playback order and fps always come from the #531 manifest.
Needs Python 3 with numpy and Pillow (scipy not needed).
"""
import argparse, json, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import core  # noqa: E402
from core import REPO, SIZE, ANCHOR, CELL, CELL_ANCHOR, SCALE, SLOT_ORDER, SLOT_COUNT  # noqa: E402


# ------------------------------------------------------------------ verify
def cmd_verify(hero_id, quiet=False):
    cfg = core.load_config(hero_id)
    rows = core.verify_canon(cfg)
    ok = all(r[4] for r in rows)
    if not quiet:
        for key, path, exp, act, good in rows:
            print(f"{'OK ' if good else 'BAD'} {key:12s} {path}\n     expected {exp}\n     actual   {act}")
    if not ok:
        raise SystemExit('canon SHA-256 mismatch: stop (do not substitute other art)')
    return rows


# ------------------------------------------------------------------- build
def assemble(hero_id):
    cfg = core.load_config(hero_id)
    art = core.load_art(hero_id)
    _, entry = core.manifest_entry(cfg)
    rf = entry['rearFrames']
    views = art.views()
    rear = art.rear()
    if len(rear) != len(rf['rectsPxHalfOpen']):
        raise SystemExit('rear frame count differs from manifest rectsPxHalfOpen')
    named = dict(views)
    for i, f in enumerate(rear):
        named[f'rear:{i + 1}'] = f
    walk_names = [f'rear:{n}' for n in rf['playbackOrder']]
    slots = []
    for slot in SLOT_ORDER:
        names = walk_names if cfg['slots'][slot] == 'rear' else cfg['slots'][slot]
        if len(names) != SLOT_COUNT[slot]:
            raise SystemExit(f'slot {slot} needs {SLOT_COUNT[slot]} frames')
        slots += [(slot, n) for n in names]
    return cfg, art, entry, named, slots, walk_names


def cell_muzzle(m):
    # master -> 66px cell (+1 padding), relative to the cell anchor
    return None if m is None else [round(m[0] + 1 - CELL_ANCHOR[0], 2), round(m[1] + 1 - CELL_ANCHOR[1], 2)]


def js_object(module):
    """Readable JS literal: one art row per line, everything else compact."""
    d = lambda v: json.dumps(v, ensure_ascii=False, separators=(',', ':'))
    lines = ['{']
    for k, v in module.items():
        if k == 'art':
            lines.append('  "art":{')
            for name, rows in v.items():
                lines.append(f'    {d(name)}:[')
                lines += [f'      {d(r)},' for r in rows]
                lines.append('    ],')
            lines.append('  },')
        else:
            lines.append(f'  {d(k)}:{d(v)},')
    lines.append('}')
    return '\n'.join(lines)


def cmd_build(hero_id):
    canon = cmd_verify(hero_id, quiet=True)
    cfg, art, entry, named, slots, walk_names = assemble(hero_id)
    rf = entry['rearFrames']
    out = REPO / cfg['reviewDir']
    (out / 'master' / 'rear').mkdir(parents=True, exist_ok=True)
    pal = art.PALETTE
    views = [k for k in ('down', 'up', 'left', 'right', 'neutral') if k in named]
    for k in views:
        core.image(named[k]['rows'], pal).save(out / 'master' / f'{k}.png')
    for i in range(len(rf['rectsPxHalfOpen'])):
        core.image(named[f'rear:{i + 1}']['rows'], pal).save(out / 'master' / 'rear' / f'F{i + 1}.png')
    # engine sheet reference PNG: 15 cells × 66px, 1px transparent padding
    from PIL import Image
    sheet = Image.new('RGBA', (CELL * len(slots), CELL), (0, 0, 0, 0))
    for i, (_, n) in enumerate(slots):
        sheet.alpha_composite(core.image(named[n]['rows'], pal), (i * CELL + 1, 1))
    sheet.save(out / f"{cfg['sheet']}-hero64-sheet.png")
    # engine module (deduplicated art, slot -> art name)
    used = []
    for _, n in slots:
        if n not in used:
            used.append(n)
    for k in ('left', 'right', 'neutral'):
        if k in named and k not in used:
            used.append(k)
    muzzle_by_slot = [None if s == 'ko' else cell_muzzle(named[n]['muzzle']) for s, n in slots]
    module = {
        'heroId': hero_id, 'sheet': cfg['sheet'], 'format': 'bg3-hero64',
        'walkFPS': rf['fps'], 'anchor': list(ANCHOR), 'cellAnchor': list(CELL_ANCHOR),
        'slots': [n for _, n in slots], 'aimMuzzles': muzzle_by_slot,
        'palette': pal, 'art': {n: named[n]['rows'] for n in used},
        'canon': {k: exp for k, _, exp, _, _ in canon},
    }
    js = (f"// GENERATED by squad/tools/hero-dot/herodot.py build {hero_id} — do not edit by hand.\n"
          f"// Pixels: squad/tools/hero-dot/heroes/{hero_id}/mapped.json (the #531 canon mapped onto the grid as it is).\n"
          f"// slots follow FRAMES.hero: walk 0-7, idle 8-9, ko 10, cast 11-12, look 13, blink 14.\n"
          "import {hero64MatrixSource} from '../matrix.js';\n\n"
          f"export const HERO64 = Object.freeze({js_object(module)});\n\n"
          "/** 이 영웅의 64칸 도트 프레임과 총구 자리를 렌더러가 읽는 꼴로 돌려준다. */\n"
          "export function hero64Source(){\n"
          "  const frames=HERO64.slots.map(name=>HERO64.art[name]);\n"
          "  return {...hero64MatrixSource({frames,palette:HERO64.palette}),walkFPS:HERO64.walkFPS,\n"
          "    aimMuzzles:HERO64.aimMuzzles.map(m=>m?[...m]:null)};\n"
          "}\n")
    mod_path = REPO / cfg['engineModule']
    mod_path.parent.mkdir(parents=True, exist_ok=True)
    mod_path.write_text(js)
    meta = {
        'heroId': hero_id, 'sheet': cfg['sheet'], 'generatedBy': 'squad/tools/hero-dot/herodot.py build',
        'canon': [{'key': k, 'path': p, 'sha256': exp} for k, p, exp, _, _ in canon],
        'master': {'size': SIZE, 'anchor': list(ANCHOR)},
        'engine': {'format': 'bg3-hero64', 'cell': CELL, 'anchor': list(CELL_ANCHOR), 'scale': SCALE,
                   'module': cfg['engineModule']},
        'rear': {'rectsPxHalfOpen': rf['rectsPxHalfOpen'], 'playbackOrder': rf['playbackOrder'], 'fps': rf['fps'],
                 'frames': [{'frame': i + 1, 'muzzleMaster': named[f'rear:{i + 1}']['muzzle'] and list(named[f'rear:{i + 1}']['muzzle']),
                             'muzzleCell': cell_muzzle(named[f'rear:{i + 1}']['muzzle'])}
                            for i in range(len(rf['rectsPxHalfOpen']))]},
        'views': {k: {'muzzleMaster': named[k]['muzzle'] and list(named[k]['muzzle']), 'muzzleCell': cell_muzzle(named[k]['muzzle']),
                      **cfg['views'].get(k, {})} for k in views},
        'missingViews': {k: v.get('note') for k, v in cfg['views'].items() if k not in named},
        'mapping': art.MAPPED.get('cleanup'),
        'slots': [{'index': i, 'slot': s, 'art': n, 'aimMuzzle': muzzle_by_slot[i]} for i, (s, n) in enumerate(slots)],
        'slotNotes': cfg.get('slotNotes', {}), 'fireNote': cfg.get('fireNote'),
    }
    (out / 'metadata.json').write_text(json.dumps(meta, ensure_ascii=False, indent=2) + '\n')
    print(f'built {mod_path.relative_to(REPO)} and {out.relative_to(REPO)}/master, metadata.json')


# --------------------------------------------------------------------- map
def cmd_map(hero_id):
    import mapping
    cmd_verify(hero_id, quiet=True)
    cfg = core.load_config(hero_id)
    res = mapping.run(cfg)
    out = core.hero_dir(hero_id) / 'mapped.json'
    out.write_text(json.dumps(res, ensure_ascii=False, indent=1, default=float) + '\n')
    print(f'map -> {out.relative_to(REPO)}  clean-up {res["cleanup"]}')


# ------------------------------------------------------------------ review
def cmd_review(hero_id):
    import review
    cmd_verify(hero_id, quiet=True)
    cfg, art, entry, named, slots, walk_names = assemble(hero_id)
    review.run(cfg, art, entry, named, slots, walk_names)


# ---------------------------------------------------------------- validate
def cmd_validate(hero_id):
    import validate
    cfg, art, entry, named, slots, walk_names = assemble(hero_id)
    report = validate.run(cfg, art, entry, named, slots, walk_names)
    out = REPO / cfg['reviewDir'] / 'validation.json'
    out.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    bad = [c for c in report['checks'] if c['status'] == 'FAIL']
    for c in report['checks']:
        print(f"{c['status']:4s} {c['id']}: {c['detail']}")
    if bad:
        raise SystemExit(f'{len(bad)} check(s) failed')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('cmd', choices=['verify', 'map', 'build', 'review', 'validate', 'all'])
    ap.add_argument('hero')
    a = ap.parse_args()
    if a.cmd == 'all':
        for f in (cmd_verify, cmd_map, cmd_build, cmd_review, cmd_validate):
            f(a.hero)
    else:
        globals()['cmd_' + a.cmd](a.hero)


if __name__ == '__main__':
    main()
