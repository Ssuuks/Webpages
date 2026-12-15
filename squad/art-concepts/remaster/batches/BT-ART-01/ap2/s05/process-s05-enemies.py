#!/usr/bin/env python3
"""Split S05 enemy ImageGen strips and frame them to the explicit BT-S05 standard contract."""
from collections import deque
from pathlib import Path
import hashlib
import json
from PIL import Image, ImageChops, ImageFilter

ROOT = Path(__file__).resolve().parents[7]
BASE = ROOT / 'squad/art-concepts/remaster/batches/BT-ART-01/ap2/s05'
STANDARD_DIR = ROOT / 'squad/art-concepts/battle/sprite-standard'
STANDARD = json.loads((STANDARD_DIR / 'manifest.json').read_text())

# Vertical placement is relative to each standard anchor. The standard's
# contact/pass/leap phase order remains authoritative; offsets preserve the
# lifted foot in pass and leap frames while keeping the anchor fixed.
ENEMIES = {
    'grunt': {'offsets': [1, -1, 1, -1, 1, -5]},
    'runner': {'offsets': [2, -1, 2, -1, 1, -5]},
    'spit': {'offsets': [0, 0, 0, 0, 0]},
    # The engine's brute cell is 28x31 logical px. Keep its existing 2x HD
    # atlas contract while mapping back to #437's 30x33 standard rects.
    'brute': {'offsets': [1, -1, 1, -1], 'outputScale': 2},
}


def sha(data):
    return hashlib.sha256(data).hexdigest()


def keep_main_component(cell):
    """Keep the largest alpha-connected figure and a 2px AA fringe around it."""
    rgba = cell.convert('RGBA')
    w, h = rgba.size
    alpha = rgba.getchannel('A').tobytes()
    seen = bytearray(w * h)
    largest = []
    for start, value in enumerate(alpha):
        if value < 32 or seen[start]:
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
                    if not seen[neighbor] and alpha[neighbor] >= 32:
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


def binary_alpha(img):
    rgba = img.convert('RGBA')
    px = rgba.load()
    for y in range(rgba.height):
        for x in range(rgba.width):
            r, g, b, a = px[x, y]
            px[x, y] = (r, g, b, 255) if a >= 128 else (0, 0, 0, 0)
    return rgba


for name, config in ENEMIES.items():
    standard = next(row for row in STANDARD['sheets'] if row['sheet'] == name)
    master_path = BASE / 'source' / f'{name}-s05-master-r01.png'
    master = Image.open(master_path).convert('RGBA')
    count = len(standard['frames'])
    output_scale = config.get('outputScale', 1)
    if len(config['offsets']) != count:
        raise ValueError(f'{name}: offset/frame contract mismatch')
    cells = []
    source_cells = []
    cell_bounds = []
    for i in range(count):
        x0 = round(i * master.width / count)
        x1 = round((i + 1) * master.width / count)
        source_cell = master.crop((x0, 0, x1, master.height))
        figure, content = keep_main_component(source_cell)
        cells.append((figure, content))
        source_cells.append([x0, 0, x1 - x0, master.height])
        cell_bounds.append(content)

    max_w = max(frame.width for frame, _ in cells)
    max_h = max(frame.height for frame, _ in cells)
    frame_w = standard['frames'][0]['rect'][2] * output_scale
    frame_h = standard['frames'][0]['rect'][3] * output_scale
    anchor_y = min(frame['anchor'][1] for frame in standard['frames']) * output_scale
    scale = min((frame_w - 2) / max_w, (anchor_y - 1) / max_h)
    product_size = (standard['size'][0] * output_scale, standard['size'][1] * output_scale)
    product = Image.new('RGBA', product_size, (0, 0, 0, 0))
    frame_records = []

    for i, ((figure, content), spec) in enumerate(zip(cells, standard['frames'])):
        sx, sy, sw, sh = spec['rect']
        sax, say = spec['anchor']
        x, y, rw, rh = sx * output_scale, sy * output_scale, sw * output_scale, sh * output_scale
        ax, ay = sax * output_scale, say * output_scale
        fw = max(1, round(figure.width * scale))
        fh = max(1, round(figure.height * scale))
        sprite = binary_alpha(figure.resize((fw, fh), Image.Resampling.LANCZOS))
        dx = round(ax - fw / 2)
        bottom = ay + config['offsets'][i]
        dy = bottom - fh + 1
        if dx < 0 or dx + fw > rw or dy < 0 or dy + fh > rh:
            raise ValueError(f'{name}: frame {i} exceeds the manifest rect')
        product.alpha_composite(sprite, (x + dx, y + dy))
        cx, cy, right, bottom_source = content
        cw, ch = right - cx, bottom_source - cy
        frame_records.append({
            'id': spec['id'],
            'sourceCellRect': source_cells[i],
            'sourceContentRect': [source_cells[i][0] + cx, cy, cw, ch],
            'standardRect': spec['rect'],
            'standardAnchor': spec['anchor'],
            'productRect': [x, y, rw, rh],
            'anchor': [ax, ay],
            'sourceScale': round(scale, 6),
            'groundOffsetPx': config['offsets'][i] * output_scale,
        })

    product = binary_alpha(product)
    out_path = BASE / 'product' / f'{name}-s05-hd2-r01.png'
    out_path.parent.mkdir(parents=True, exist_ok=True)
    product.save(out_path, optimize=True)
    source_bytes = master_path.read_bytes()
    product_bytes = out_path.read_bytes()
    print(json.dumps({
        'sheet': name,
        'master': str(master_path.relative_to(ROOT)),
        'masterSize': list(master.size),
        'masterBytes': len(source_bytes),
        'masterSha256': sha(source_bytes),
        'product': str(out_path.relative_to(ROOT)),
        'productSize': list(product.size),
        'outputScale': output_scale,
        'productBytes': len(product_bytes),
        'productSha256': sha(product_bytes),
        'frameCount': count,
        'clips': standard['clips'],
        'frameRects': frame_records,
        'alpha': 'binary; transparent RGB cleared; isolated components suppressed',
    }, ensure_ascii=False))
