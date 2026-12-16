#!/usr/bin/env python3
"""Build the twelve new BT-S boss products with the accepted BT-S05 pipeline."""
from pathlib import Path
import hashlib
import json

from PIL import Image, ImageChops, ImageFilter

ROOT = Path(__file__).resolve().parents[5]
BATCH = ROOT / "squad/art-concepts/remaster/batches/BT-S-BOSS-18"
HD_DIR = ROOT / "squad/assets/battle-art/hd"
STANDARD_PATH = ROOT / "squad/art-concepts/battle/sprite-standard/manifest.json"
STANDARD = json.loads(STANDARD_PATH.read_text())
SPEC = next(row for row in STANDARD["sheets"] if row["sheet"] == "boss")
FRAMES = SPEC["frames"]
OFFSETS = [0, -1, 0, -1, -1, 0, -1, -1, -1, 0, 0]
# The #437 motion sheet defines frame identity/order; durations follow the
# accepted #446 boss product timing where single-state clips have no FPS.
DURATIONS = [250, 250, 250, 250, 100, 100, 125, 125, 167, 167, 100]

BOSSES = {
    "desert.general": "boss-desert-general-master-r01.png",
    "snow.general": "boss-snow-general-master-r01.png",
    "city.general": "boss-city-general-master-r01.png",
    "forest.general": "boss-forest-general-master-r01.png",
    "lava.general": "boss-lava-general-master-r01.png",
    "park.general": "boss-park-general-master-r01.png",
    "mid-lost-giant": "boss-mid-lost-giant-master-r01.png",
    "mid-yeti": "boss-mid-yeti-master-r01.png",
    "mid-demolition": "boss-mid-demolition-master-r01.png",
    "mid-mycelium": "boss-mid-mycelium-master-r01.png",
    "mid-coal": "boss-mid-coal-master-r01.png",
    "mid-conductor": "boss-mid-conductor-master-r01.png",
}


def sha(data):
    return hashlib.sha256(data).hexdigest()


def main_component(cell):
    """Retain the largest alpha-connected character and a small AA fringe."""
    rgba = cell.convert("RGBA")
    w, h = rgba.size
    alpha = rgba.getchannel("A").tobytes()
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
            x, y = pos % w, pos // w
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
        raise ValueError("empty generated frame")
    mask_data = bytearray(w * h)
    for pos in largest:
        mask_data[pos] = 255
    mask = Image.frombytes("L", (w, h), bytes(mask_data)).filter(ImageFilter.MaxFilter(5))
    bounds = mask.getbbox()
    rgba.putalpha(ImageChops.multiply(rgba.getchannel("A"), mask))
    return rgba.crop(bounds), bounds


def binary_alpha(image):
    rgba = image.convert("RGBA")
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


def product_path(key):
    return HD_DIR / f"battle.boss.{key}.png"


def process(key, source_file):
    master_path = BATCH / "source" / source_file
    master = Image.open(master_path).convert("RGBA")
    if len(FRAMES) != 11 or len(OFFSETS) != len(FRAMES):
        raise ValueError("boss standard must contain exactly 11 frames")

    cells, source_cells, source_bounds = [], [], []
    for i in range(len(FRAMES)):
        cell, rect = crop_cell(master, i)
        figure, bounds = main_component(cell)
        cells.append(figure)
        source_cells.append(rect)
        source_bounds.append([rect[0] + bounds[0], rect[1] + bounds[1], bounds[2] - bounds[0], bounds[3] - bounds[1]])

    max_w, max_h = max(f.width for f in cells), max(f.height for f in cells)
    frame_w, frame_h = SPEC["frames"][0]["rect"][2:]
    anchor_x, anchor_y = SPEC["frames"][0]["anchor"]
    scale = min((frame_w - 2) / max_w, (anchor_y - 1) / max_h)
    product = Image.new("RGBA", tuple(SPEC["size"]), (0, 0, 0, 0))
    records = []
    for i, (figure, spec) in enumerate(zip(cells, FRAMES)):
        sx, sy, sw, sh = spec["rect"]
        ax, ay = spec["anchor"]
        fw, fh = max(1, round(figure.width * scale)), max(1, round(figure.height * scale))
        sprite = figure.convert("RGBa").resize((fw, fh), Image.Resampling.LANCZOS).convert("RGBA")
        sprite = binary_alpha(sprite)
        dx = round(ax - fw / 2)
        bottom = ay + OFFSETS[i]
        dy = bottom - fh + 1
        if dx < 1 or dx + fw > sw - 1 or dy < 1 or dy + fh > sh:
            raise ValueError(f"{key} frame {i}: sprite exceeds explicit rect")
        product.alpha_composite(sprite, (sx + dx, sy + dy))
        records.append({
            "index": i,
            "id": spec["id"],
            "sourceCellRect": source_cells[i],
            "sourceContentRect": source_bounds[i],
            "productRect": [sx, sy, sw, sh],
            "anchor": [ax, ay],
            "uniformScale": round(scale, 7),
            "contentSize": [fw, fh],
            "groundOffsetPx": OFFSETS[i],
            "durationMs": DURATIONS[i],
        })

    path = product_path(key)
    path.parent.mkdir(parents=True, exist_ok=True)
    product.save(path, format="PNG", optimize=False)
    content = path.read_bytes()
    loaded = Image.open(path).convert("RGBA")
    alphas = set(loaded.getchannel("A").tobytes())
    if alphas != {0, 255}:
        raise ValueError(f"{key}: non-binary product alpha {sorted(alphas)}")
    if loaded.size != tuple(SPEC["size"]):
        raise ValueError(f"{key}: product size mismatch {loaded.size}")
    for frame in records:
        x, y, w, h = frame["productRect"]
        if loaded.crop((x, y, x + w, y + h)).getchannel("A").getbbox() is None:
            raise ValueError(f"{key}: empty frame {frame['id']}")

    return {
        "objectKey": key,
        "master": {
            "path": str(master_path.relative_to(ROOT)),
            "dimensions": list(master.size),
            "format": "RGBA PNG",
            "bytes": master_path.stat().st_size,
            "sha256": sha(master_path.read_bytes()),
        },
        "product": {
            "path": str(path.relative_to(ROOT)),
            "dimensions": list(product.size),
            "format": "RGBA PNG",
            "bytes": len(content),
            "sha256": sha(content),
            "frameRects": records,
        },
    }


def main():
    if len(BOSSES) != 12:
        raise ValueError("exactly twelve new sprites are required")
    records = [process(key, source) for key, source in BOSSES.items()]
    report = {
        "schemaVersion": 1,
        "method": "BT-ART-01/ap2/s05/process-s05-bosses.py adaptation: largest alpha component, per-object uniform scale, binary alpha threshold 112, explicit #437 rects and common ground anchor",
        "standard": {
            "path": "squad/art-concepts/battle/sprite-standard/manifest.json",
            "sheet": "boss",
            "size": SPEC["size"],
            "anchor": FRAMES[0]["anchor"],
            "frames": [
                {"id": f["id"], "rect": f["rect"], "anchor": f["anchor"], "durationMs": DURATIONS[i]}
                for i, f in enumerate(FRAMES)
            ],
            "clips": SPEC["clips"],
        },
        "products": records,
    }
    (BATCH / "processing-report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps({"products": len(records), "paths": [x["product"]["path"] for x in records]}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
