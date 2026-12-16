#!/usr/bin/env python3
"""Build S05 special-foe sheets from 3x2 masters and explicit #437 contracts."""
from pathlib import Path
import hashlib
import json
from PIL import Image, ImageChops, ImageFilter

ROOT = Path(__file__).resolve().parents[7]
BASE = ROOT / 'squad/art-concepts/remaster/batches/BT-ART-01/ap2/s05'
STANDARD = json.loads((ROOT / 'squad/art-concepts/battle/sprite-standard/manifest.json').read_text())
SPECIAL = json.loads((ROOT / 'squad/art-concepts/remaster/batches/BT-ART-03/special/manifest.json').read_text())
STANDARD_BY_ID = {row['sheet']: row for row in STANDARD['sheets']}

UNITS = {
    'shield': {'master': 'special-shield-s05-master-r01.png', 'standard': 'grunt', 'offsets': [1, -1, 1, -1, 1, -5]},
    'ice': {'master': 'special-ice-s05-master-r01.png', 'standard': 'grunt', 'offsets': [1, -1, 1, -1, 1, -5]},
    'healer': {'master': 'special-healer-s05-master-r01.png', 'standard': 'grunt', 'offsets': [1, -1, 1, -1, 1, -5]},
    'officer': {'master': 'special-officer-s05-master-r01.png', 'standard': 'grunt', 'offsets': [1, -1, 1, -1, 1, -5]},
    'cannon': {'master': 'special-cannon-s05-master-r01.png', 'standard': 'spit', 'offsets': [0, 0, 0, 0, 0, 0], 'compatFrame': True},
    'bomb': {'master': 'special-bomb-s05-master-r01.png', 'standard': 'grunt', 'offsets': [1, -1, 1, -1, 1, -5]},
    'cart': {'master': 'special-cart-s05-master-r01.png', 'standard': 'grunt', 'offsets': [1, -1, 1, -1, 1, -5]},
    'toxic': {'master': 'special-toxic-s05-master-r01.png', 'standard': 'grunt', 'offsets': [1, -1, 1, -1, 1, -5]},
    'split': {'master': 'special-split-s05-master-r01.png', 'standard': 'grunt', 'offsets': [1, -1, 1, -1, 1, -5]},
    'mycelium': {'master': 'special-mycelium-s05-master-r01.png', 'standard': 'grunt', 'offsets': [1, -1, 1, -1, 1, -5]},
    'firez': {'master': 'special-firez-s05-master-r01.png', 'standard': 'grunt', 'offsets': [1, -1, 1, -1, 1, -5]},
    'mole': {'master': 'special-mole-s05-master-r01.png', 'standard': 'grunt', 'offsets': [1, -1, 1, -1, 1, -5]},
    'thief': {'master': 'special-thief-s05-master-r01.png', 'standard': 'grunt', 'offsets': [1, -1, 1, -1, 1, -5]},
}


def sha(data):
    return hashlib.sha256(data).hexdigest()


def keep_main_component(cell):
    rgba = cell.convert('RGBA')
    w, h = rgba.size
    alpha = rgba.getchannel('A').tobytes()
    seen = bytearray(w * h)
    largest = []
    for start, value in enumerate(alpha):
        if value < 64 or seen[start]:
            continue
        seen[start] = 1
        queue = [start]
        head = 0
        while head < len(queue):
            pos = queue[head]
            head += 1
            x, y = pos % w, pos // w
            for ny in range(max(0, y - 1), min(h, y + 2)):
                row = ny * w
                for nx in range(max(0, x - 1), min(w, x + 2)):
                    neighbor = row + nx
                    if not seen[neighbor] and alpha[neighbor] >= 64:
                        seen[neighbor] = 1
                        queue.append(neighbor)
        if len(queue) > len(largest):
            largest = queue
    if not largest:
        raise ValueError('empty generated frame')
    mask_data = bytearray(w * h)
    for pos in largest:
        mask_data[pos] = 255
    mask = Image.frombytes('L', (w, h), bytes(mask_data)).filter(ImageFilter.MaxFilter(5))
    bounds = mask.getbbox()
    rgba.putalpha(ImageChops.multiply(rgba.getchannel('A'), mask))
    return rgba.crop(bounds), bounds


def hard_alpha(image):
    rgba = image.convert('RGBA')
    px = rgba.load()
    for y in range(rgba.height):
        for x in range(rgba.width):
            r, g, b, a = px[x, y]
            px[x, y] = (r, g, b, 255) if a >= 112 else (0, 0, 0, 0)
    return rgba


def crop_cell(master, i):
    col, row = i % 3, i // 3
    x0, x1 = round(col * master.width / 3), round((col + 1) * master.width / 3)
    y0, y1 = round(row * master.height / 2), round((row + 1) * master.height / 2)
    return master.crop((x0, y0, x1, y1)), [x0, y0, x1 - x0, y1 - y0]


def process(name, config):
    row = next(x for x in SPECIAL['produced'] if x['name'] == name)
    standard = STANDARD_BY_ID[config['standard']]
    master_path = BASE / 'source' / config['master']
    master = Image.open(master_path).convert('RGBA')
    std_frames = standard['frames']
    contract_count = len(row['frameRects'])
    if len(config['offsets']) != contract_count:
        raise ValueError(f'{name}: engine cell/offset count mismatch')
    source_map = list(range(len(std_frames)))
    if config.get('compatFrame'):
        if len(std_frames) != contract_count - 1:
            raise ValueError(f'{name}: expected one engine-only compatibility cell')
        source_map.append(len(std_frames) - 1)
    elif len(std_frames) != contract_count:
        raise ValueError(f'{name}: #437 frame count does not match existing engine cells')

    cells, cellspec, contentrects = [], [], []
    for i, source_idx in enumerate(source_map):
        cell, source_rect = crop_cell(master, source_idx)
        figure, bounds = keep_main_component(cell)
        cells.append(figure)
        cellspec.append(source_rect)
        contentrects.append([source_rect[0] + bounds[0], source_rect[1] + bounds[1], bounds[2] - bounds[0], bounds[3] - bounds[1]])

    count = contract_count
    max_w = max(x.width for x in cells)
    frame_w, frame_h = std_frames[0]['rect'][2:]
    ax, ay = std_frames[0]['anchor']
    y_fits = [(ay + config['offsets'][i] - 1) / cells[i].height for i in range(count)]
    scale = min((frame_w - 2) / max_w, *y_fits)
    output_size = (frame_w * count, frame_h)
    product = Image.new('RGBA', output_size, (0, 0, 0, 0))
    records = []
    for i, source_idx in enumerate(source_map):
        spec = std_frames[source_idx] if source_idx < len(std_frames) else std_frames[-1]
        sx, sy, sw, sh = [i * frame_w, 0, frame_w, frame_h]
        this_ax, this_ay = spec['anchor']
        fig = cells[i]
        fw, fh = max(1, round(fig.width * scale)), max(1, round(fig.height * scale))
        sprite = fig.convert('RGBa').resize((fw, fh), Image.Resampling.LANCZOS).convert('RGBA')
        sprite = hard_alpha(sprite)
        dx = round(this_ax - fw / 2)
        bottom = this_ay + config['offsets'][i]
        dy = bottom - fh + 1
        if dx < 1 or dx + fw > sw - 1 or dy < 1 or dy + fh > sh:
            raise ValueError(f'{name} frame {i}: sprite outside the standard cell')
        product.alpha_composite(sprite, (sx + dx, sy + dy))
        frame_id = spec['id'] if not config.get('compatFrame') or i < len(std_frames) else 'unused_compat'
        records.append({
            'index': i, 'id': frame_id, 'sourceFrameIndex': source_idx,
            'sourceCellRect': cellspec[i], 'sourceContentRect': contentrects[i],
            'standardRect': spec['rect'], 'productRect': [sx, sy, sw, sh],
            'anchor': spec['anchor'], 'uniformScale': round(scale, 7),
            'groundOffsetPx': config['offsets'][i],
            'usedByRuntime': not config.get('compatFrame') or i < len(std_frames),
        })
    product = hard_alpha(product)
    out_path = BASE / 'product' / f'special-{name}-s05-hd2-r01.png'
    out_path.parent.mkdir(parents=True, exist_ok=True)
    product.save(out_path, optimize=True)
    master_bytes, product_bytes = master_path.read_bytes(), out_path.read_bytes()
    return {
        'name': name, 'master': str(master_path.relative_to(ROOT)), 'masterSize': list(master.size),
        'masterBytes': len(master_bytes), 'masterSha256': sha(master_bytes),
        'product': str(out_path.relative_to(ROOT)), 'productSize': list(product.size),
        'productBytes': len(product_bytes), 'productSha256': sha(product_bytes),
        'frameCount': count, 'standardSheet': config['standard'],
        'standardManifestPath': 'squad/art-concepts/battle/sprite-standard/manifest.json',
        'standardFrames': [x['id'] for x in std_frames], 'frameRects': records,
        'clips': standard['clips'], 'alpha': 'binary 0/255; transparent RGB cleared; largest alpha-connected subject retained',
        'exception': 'sixth cannon cell duplicates final consumed spit pose for intake geometry; renderer consumes only standard spit frames 0-4' if config.get('compatFrame') else None,
    }


if __name__ == '__main__':
    report = [process(name, config) for name, config in UNITS.items()]
    (BASE / 'special-processing-report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps(report, ensure_ascii=False))
