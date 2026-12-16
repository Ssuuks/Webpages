#!/usr/bin/env python3
"""Split boss pose boards and fit them to the explicit BT-S05 boss contract."""
from collections import deque
from pathlib import Path
import hashlib
import json
from PIL import Image, ImageChops, ImageFilter

ROOT = Path(__file__).resolve().parents[7]
BASE = ROOT / 'squad/art-concepts/remaster/batches/BT-ART-01/ap2/s05'
STANDARD = json.loads((ROOT / 'squad/art-concepts/battle/sprite-standard/manifest.json').read_text())
SPEC = next(row for row in STANDARD['sheets'] if row['sheet'] == 'boss')

BOSSES = {
    'urak': {'source': 'boss-urak-s05-master-r01.png', 'offsets': [0, -1, 0, -1, -1, 0, -1, -1, -1, 0, 0]},
    'bingsu': {'source': 'boss-bingsu-s05-master-r01.png', 'offsets': [0, -1, 0, -1, -1, 0, -1, -1, -1, 0, 0]},
    'jangchang': {'source': 'boss-jangchang-s05-master-r01.png', 'offsets': [0, -1, 0, -1, -1, 0, -1, -1, -1, 0, 0]},
    'bogeul': {'source': 'boss-bogeul-s05-master-r01.png', 'offsets': [0, -1, 0, -1, -1, 0, -1, -1, -1, 0, 0]},
    'hareuruk': {'source': 'boss-hareuruk-s05-master-r01.png', 'offsets': [0, -1, 0, -1, -1, 0, -1, -1, -1, 0, 0]},
    'gomgom': {'source': 'boss-gomgom-s05-master-r01.png', 'offsets': [0, -1, 0, -1, -1, 0, -1, -1, -1, 0, 0]},
}


def sha(data):
    return hashlib.sha256(data).hexdigest()


def main_component(cell):
    """Retain the largest alpha-connected character and a small AA fringe."""
    rgba = cell.convert('RGBA')
    w, h = rgba.size
    alpha = rgba.getchannel('A').tobytes()
    seen = bytearray(w * h)
    largest = []
    for start, value in enumerate(alpha):
        if value < 40 or seen[start]:
            continue
        seen[start] = 1
        queue = [start]
        head = 0
        while head < len(queue):
            pos = queue[head]
            head += 1
            x = pos % w
            y = pos // w
            for ny in range(max(0, y - 1), min(h, y + 2)):
                row = ny * w
                for nx in range(max(0, x - 1), min(w, x + 2)):
                    neighbor = row + nx
                    if not seen[neighbor] and alpha[neighbor] >= 40:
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


def binary_alpha(image):
    rgba = image.convert('RGBA')
    px = rgba.load()
    for y in range(rgba.height):
        for x in range(rgba.width):
            r, g, b, a = px[x, y]
            px[x, y] = (r, g, b, 255) if a >= 112 else (0, 0, 0, 0)
    return rgba


def crop_cell(master, index):
    col, row = index % 4, index // 4
    x0, x1 = round(col * master.width / 4), round((col + 1) * master.width / 4)
    y0, y1 = round(row * master.height / 3), round((row + 1) * master.height / 3)
    return master.crop((x0, y0, x1, y1)), [x0, y0, x1 - x0, y1 - y0]


def process(name, config):
    master_path = BASE / 'source' / config['source']
    master = Image.open(master_path).convert('RGBA')
    count = len(SPEC['frames'])
    if count != 11 or len(config['offsets']) != count:
        raise ValueError('boss standard must contain 11 frames')
    cells, source_cells, source_bounds = [], [], []
    for i in range(count):
        cell, rect = crop_cell(master, i)
        figure, bounds = main_component(cell)
        cells.append(figure)
        source_cells.append(rect)
        source_bounds.append([rect[0] + bounds[0], rect[1] + bounds[1], bounds[2] - bounds[0], bounds[3] - bounds[1]])

    # Preserve one common figure scale through the sequence. The art must stay
    # inside the standard's 1px silhouette margin and above its explicit ground anchor.
    max_w = max(frame.width for frame in cells)
    max_h = max(frame.height for frame in cells)
    frame_w, frame_h = SPEC['frames'][0]['rect'][2:]
    anchor_x, anchor_y = SPEC['frames'][0]['anchor']
    scale = min((frame_w - 2) / max_w, (anchor_y - 1) / max_h)
    product = Image.new('RGBA', tuple(SPEC['size']), (0, 0, 0, 0))
    records = []
    for i, (figure, spec) in enumerate(zip(cells, SPEC['frames'])):
        sx, sy, sw, sh = spec['rect']
        ax, ay = spec['anchor']
        fw, fh = max(1, round(figure.width * scale)), max(1, round(figure.height * scale))
        # Resize in premultiplied alpha to avoid a fringe from transparent RGB.
        sprite = figure.convert('RGBa').resize((fw, fh), Image.Resampling.LANCZOS).convert('RGBA')
        sprite = binary_alpha(sprite)
        dx = round(ax - fw / 2)
        bottom = ay + config['offsets'][i]
        dy = bottom - fh + 1
        if dx < 1 or dx + fw > sw - 1 or dy < 1 or dy + fh > sh:
            raise ValueError(f'{name} frame {i}: sprite exceeds explicit rect')
        product.alpha_composite(sprite, (sx + dx, sy + dy))
        records.append({
            'index': i,
            'id': spec['id'],
            'sourceCellRect': source_cells[i],
            'sourceContentRect': source_bounds[i],
            'productRect': spec['rect'],
            'anchor': spec['anchor'],
            'uniformScale': round(scale, 7),
            'groundOffsetPx': config['offsets'][i],
        })
    product = binary_alpha(product)
    out_path = BASE / 'product' / f'boss-{name}-s05-hd1-r01.png'
    out_path.parent.mkdir(parents=True, exist_ok=True)
    product.save(out_path, optimize=True)
    master_bytes, product_bytes = master_path.read_bytes(), out_path.read_bytes()
    return {
        'boss': name,
        'master': str(master_path.relative_to(ROOT)),
        'masterSize': list(master.size),
        'masterBytes': len(master_bytes),
        'masterSha256': sha(master_bytes),
        'product': str(out_path.relative_to(ROOT)),
        'productSize': list(product.size),
        'productBytes': len(product_bytes),
        'productSha256': sha(product_bytes),
        'frameCount': count,
        'frameRects': records,
        'clips': SPEC['clips'],
        'alpha': 'binary 0/255; RGB cleared where transparent; largest connected figure retained',
    }


if __name__ == '__main__':
    report = [process(name, config) for name, config in BOSSES.items()]
    report_path = BASE / 'bosses-processing-report.json'
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps(report, ensure_ascii=False))
