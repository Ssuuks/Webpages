#!/usr/bin/env python3
"""Project ART-DELIVERY special troop art into the game and the LLM Wiki.
Run with Python 3 + Pillow. This does not approve or promote a candidate asset.
"""
import argparse
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw

SQUAD = Path(__file__).resolve().parent.parent
INPUT = 'art-concepts/bg3-sd-roster-v2/engine-pilots/soldier-motion-review'
RUNTIME = 'assets/pix/bg3-cage-heads.generated.js'
WIKI = 'work/base-remaster/wiki/art.md'
START = '<!-- special-art:begin -->'
END = '<!-- special-art:end -->'
CELL = 40

def checked(root, path, expected, size):
    file = (root / path).resolve()
    if not file.is_relative_to(root.resolve()):
        raise SystemExit(f'{path}: outside squad')
    raw = file.read_bytes()
    if sha256(raw).hexdigest() != expected:
        raise SystemExit(f'{path}: stale art or digest; re-review this binding')
    with Image.open(BytesIO(raw)) as image:
        if image.size != size:
            raise SystemExit(f'{path}: wrong art geometry')
    return raw

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--root', type=Path, default=SQUAD, help=argparse.SUPPRESS)
    args = parser.parse_args()
    root = args.root
    manifest = json.loads((root / INPUT / 'manifest.json').read_text())
    roster = {row['id']: row for row in manifest['roster']}
    delivery = json.loads((root / 'art-concepts/ART-DELIVERY.json').read_text())['specialArt']
    source_digest = sha256(json.dumps(delivery,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()
    roles = delivery['roles']
    if set(roles) != {'bspecial:medic', 'bspecial:sniper', 'bspecial:rocket', 'bspecial:flame'}:
        raise SystemExit('specialArt must cover the four catalog IDs')
    output = delivery['headOutput']
    captive = delivery['captiveSheet']
    shell = (root / 'sw.js').read_text()
    for rel in (output, captive['path'], RUNTIME):
        if not rel.startswith('assets/') or f"'./{rel}'" not in shell:
            raise SystemExit(f'{rel}: required in the existing offline shell')
    if not output.startswith('assets/battle-art/env/'):
        raise SystemExit('headOutput must be in the battle field art directory')
    checked(root, captive['path'], captive['sha256'], (captive['width'], captive['height']))
    sheet = Image.new('RGBA', (CELL * len(roles), CELL))
    sources, bindings, captive_cells, world_ids = {}, {}, set(), set()
    for slot, (id, art) in enumerate(roles.items()):
        kind = id.split(':')[1]
        front = art['front']
        source_id, box, polygon = front['manifestId'], front['crop'], front['mask']
        world = art['world']
        if world['id'] != source_id or world['id'] in world_ids or world['file'] != f"soldier-{source_id}-8x1.png":
            raise SystemExit(f'{id}: invalid world binding')
        world_ids.add(world['id'])
        if world['foot'] != world['cell'] - 2:
            raise SystemExit(f'{id}: invalid foot anchor')
        checked(root, 'assets/pix/native-actors/'+world['file'], world['sha256'], (world['cell']*8,world['cell']))
        cx,cy,cw,ch = art['captive']['rect']
        if (cw,ch)!=(40,64) or cx < 0 or cy != 0 or cx % cw or cx+cw > captive['width'] or ch != captive['height'] or cx in captive_cells:
            raise SystemExit(f'{id}: invalid captive cell')
        captive_cells.add(cx)
        if art['captive']['frontSha256'] != front['sha256']:
            raise SystemExit(f'{id}: re-review the captive derivation for the new approved front')
        bindings[id] = {'world':{k:v for k,v in world.items() if k!='sha256'},'captive':art['captive']['rect']}
        row = roster[source_id]
        if row['state'] != 'APPROVED_PIXEL_INPUT':
            raise SystemExit(f'{source_id}: requires approved pixel input')
        meta = row['assets']['frontNeutral']
        path = f"{INPUT}/{meta['path']}"
        raw = (root / path).read_bytes()
        if sha256(raw).hexdigest() != meta['sha256']:
            raise SystemExit(f'{source_id}: source does not match manifest SHA-256')
        # Guard against a new approved art snapshot silently reusing old crop shapes.
        expected = front['sha256']
        if meta['sha256'] != expected:
            raise SystemExit(f'{source_id}: approved input changed; re-review head mask/crop and pin the new digest')
        im = Image.open(BytesIO(raw)).convert('RGBA')
        if tuple(meta['size']) != im.size or im.width != im.height:
            raise SystemExit(f'{source_id}: unexpected source geometry')
        scale = lambda x: round(x * im.width / 300)
        matte = Image.new('L', im.size)
        ImageDraw.Draw(matte).polygon([(scale(x), scale(y)) for x,y in polygon],fill=255)
        im.putalpha(ImageChops.multiply(im.getchannel('A'), matte))
        im = im.crop(tuple(scale(x) for x in box))
        im.thumbnail((CELL-2, CELL-2), Image.Resampling.LANCZOS)
        sheet.paste(im,(slot*CELL+(CELL-im.width)//2,(CELL-im.height)//2))
        sources[kind] = {'x': slot*CELL, 'source':path, 'sha256':expected, 'crop':list(box)}
    png = BytesIO()
    sheet.save(png, format='PNG')
    generated = ("// Generated by tools/build-cage-heads.py; draft review, not ART-DELIVERY READY.\n"
                 f"export const CAGE_HEAD_IMAGE = {json.dumps(Path(output).name)};\n"
                 f"export const CAGE_HEAD_CELL = {CELL};\n"
                 f"export const CAGE_HEAD_SHA256 = {json.dumps(sha256(png.getvalue()).hexdigest())};\n"
                 f"export const CAGE_HEADS = Object.freeze({json.dumps(sources,ensure_ascii=False,indent=2)});\n"
                 f"export const SPECIAL_CAPTIVE_SHEET = Object.freeze({json.dumps(captive,ensure_ascii=False,indent=2)});\n"
                 f"export const SPECIAL_ART_SOURCE_SHA256 = {json.dumps(source_digest)};\n"
                 f"export const SPECIAL_ART = Object.freeze({json.dumps(bindings,ensure_ascii=False,indent=2)});\n"
                 "const resolved = new Map(Object.entries(SPECIAL_ART).map(([id,art]) => {\n"
                 "  const kind = id.slice('bspecial:'.length);\n"
                 "  return [id,Object.freeze({...art,kind,head:CAGE_HEADS[kind]})];\n"
                 "}));\n"
                 "export function specialArt(id) {\n"
                 "  if (typeof id !== 'string') return null;\n"
                 "  return resolved.get(id.startsWith('bspecial:') ? id : 'bspecial:'+id) ?? null;\n"
                 "}\n")
    wiki = (root / WIKI).read_text()
    lines = [START, '| 전투 병과 ID | 승인 정면 입력 | 후면 전투 시트 | 철창 안 전신 셀 | 공통 머리 셀 |',
             '| --- | --- | --- | --- | --- |']
    for id, art in bindings.items():
        src = sources[id.split(':')[1]]
        file = art['world']['file']
        lines.append(f"| `{id}` | [정면](../../../{src['source']}) | [8프레임](../../../assets/pix/native-actors/{file}) | [{art['captive'][0]},0](../../../{captive['path']}) | [{src['x']},0](../../../{output}) |")
    prefix, tail = wiki.split(START)
    _, suffix = tail.split(END)
    wiki_bytes = (prefix+'\n'.join([*lines, END])+suffix).encode()
    for rel, data in ((output,png.getvalue()),(RUNTIME,generated.encode()),(WIKI,wiki_bytes)):
        path = root / rel
        if args.check:
            if not path.is_file() or path.read_bytes() != data:
                raise SystemExit(f'{rel}: missing/stale. Run tools/build-cage-heads.py and review the result.')
        else:
            path.write_bytes(data)
    print(f'cage heads: {len(sources)} approved inputs verified; sheet SHA-256 = {sha256(png.getvalue()).hexdigest()}')

if __name__ == '__main__':
    main()
