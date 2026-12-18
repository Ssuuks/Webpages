#!/usr/bin/env python3
"""Build and validate the BG3-04 Mungchi Hero64 pilot from locked inputs.

Pillow is used only for deterministic crop/scale/palette/export work. The
image-generation drafts are preserved beside the results; each motion frame
uses one shared scale and its manifest-defined source foot offset.
"""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
from typing import Iterable

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
PILOT = ROOT / "squad/art-concepts/bg3-sd-roster-v2/engine-pilots/mungchi-hero64-pilot"
CANON_MANIFEST = "squad/art-concepts/bg3-sd-roster-v2/engine-pilots/hero-motion-review/manifest.json"
DEFAULT_HERO_ID = "mungchi"
ALPHA_THRESHOLD = 192
MASTER_SIZE = 64
MASTER_ANCHOR = (32, 62)
ENGINE_CELL = 66
ENGINE_ANCHOR = (33, 63)
HD_SCALE = 3
PIXEL_HEIGHT = 56
PALETTE_COLORS = 48
MUNGCHI_REAR_MUZZLES_MASTER = [(42, 21)] * 8


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def load_rgba(path: Path) -> Image.Image:
    return Image.open(path).convert("RGBA")


def alpha_bbox(image: Image.Image) -> tuple[int, int, int, int]:
    alpha = image.getchannel("A").point(lambda value: 255 if value >= ALPHA_THRESHOLD else 0)
    box = alpha.getbbox()
    if box is None:
        raise ValueError("draft cell has no opaque character pixels")
    return box


def crop_character(image: Image.Image) -> Image.Image:
    box = alpha_bbox(image)
    cut = image.crop(box)
    alpha = cut.getchannel("A").point(lambda value: 255 if value >= ALPHA_THRESHOLD else 0)
    cut.putalpha(alpha)
    return cut


def resized_with_common_scale(image: Image.Image, scale: float) -> Image.Image:
    width = max(1, round(image.width * scale))
    height = max(1, round(image.height * scale))
    return image.resize((width, height), Image.Resampling.LANCZOS)


def place_at_anchor(image: Image.Image, *, bottom: int = 62, center_x: float = 32.0) -> Image.Image:
    canvas = Image.new("RGBA", (MASTER_SIZE, MASTER_SIZE), (0, 0, 0, 0))
    left = round(center_x - image.width / 2)
    top = bottom - image.height + 1
    canvas.alpha_composite(image, (left, top))
    return canvas


def common_palette(images: Iterable[Image.Image]) -> Image.Image:
    samples: list[tuple[int, int, int]] = []
    for image in images:
        rgba = image.convert("RGBA")
        pixels = list(rgba.getdata())
        samples.extend((r, g, b) for r, g, b, a in pixels if a)
    swatch = Image.new("RGB", (len(samples), 1))
    swatch.putdata(samples)
    quantized = swatch.quantize(colors=PALETTE_COLORS, method=Image.Quantize.MEDIANCUT,
                                dither=Image.Dither.NONE)
    palette = quantized.getpalette() or []
    palette = (palette + [0] * 768)[:768]
    result = Image.new("P", (1, 1))
    result.putpalette(palette)
    return result


def apply_palette(image: Image.Image, palette: Image.Image) -> Image.Image:
    rgba = image.convert("RGBA")
    alpha = rgba.getchannel("A").point(lambda value: 255 if value >= ALPHA_THRESHOLD else 0)
    rgb = rgba.convert("RGB").quantize(palette=palette, dither=Image.Dither.NONE).convert("RGB")
    rgb.putalpha(alpha)
    return rgb


def apply_muzzle_pixel_touchups(frames: list[Image.Image],
                               muzzles_master: list[tuple[int, int]],
                               highlight: str | None) -> int:
    if highlight is None:
        return 0
    if len(highlight) != 7 or not highlight.startswith("#"):
        raise ValueError("--muzzle-highlight must be a #RRGGBB color")
    color = tuple(int(highlight[index:index + 2], 16) for index in (1, 3, 5)) + (255,)
    for index, (image, (x, y)) in enumerate(zip(frames, muzzles_master)):
        if image.getpixel((x, y))[3] != 255:
            raise ValueError(f"muzzle touchup misses opaque weapon pixel in frame {index + 1}")
        # One hand-selected gold glint makes the exact weapon tip legible at 64px.
        image.putpixel((x, y), color)
    return len(frames)


def panel_bounds(width: int, height: int, cols: int, rows: int, index: int) -> tuple[int, int, int, int]:
    col, row = index % cols, index // cols
    return (round(col * width / cols), round(row * height / rows),
            round((col + 1) * width / cols), round((row + 1) * height / rows))


def verify_canon(manifest_path: Path, canon_root: Path, hero_id: str) -> tuple[dict, dict]:
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    hero = next((item for item in manifest["roster"] if item["id"] == hero_id), None)
    if hero is None:
        raise ValueError("mungchi missing from approved source manifest")
    source_records = {}
    for key in ("frontNeutral", "frontAction", "rearAdvance"):
        record = hero["assets"][key]
        source = canon_root / record["path"]
        actual = sha256(source) if source.is_file() else None
        if actual != record["sha256"]:
            raise ValueError(f"approved source missing or SHA-256 mismatch: {record['path']}")
        image = load_rgba(source)
        if list(image.size) != record["sourceNativeSize"]:
            raise ValueError(f"approved source dimensions mismatch: {record['path']}")
        source_records[key] = {**record, "verifiedPath": record["path"]}
    frames = hero["rearFrames"]
    if len(frames["rectsPxHalfOpen"]) != 8 or sorted(frames["playbackOrder"]) != list(range(1, 9)):
        raise ValueError("rear frame coordinates/order are not a valid eight-frame source")
    return hero, source_records


def extract_rear_frames(draft: Image.Image, canonical: Image.Image, hero: dict,
                        pixel_height: int = PIXEL_HEIGHT) -> tuple[list[Image.Image], list[Image.Image]]:
    frames = hero["rearFrames"]
    rects = frames["rectsPxHalfOpen"]
    visible = frames["visibleBoundsAlphaGt48"]
    if len(rects) != 8 or len(visible) != 8:
        raise ValueError("rear manifest must provide eight rects and visible bounds")
    # One scale from canonical cell geometry is shared by every frame; poses
    # are never independently fitted to their own bounding boxes.
    cell_extent = max(max(rect[2] - rect[0], rect[3] - rect[1]) for rect in rects)
    scale = pixel_height / cell_extent
    physical: list[Image.Image] = []
    baseline = visible[0][3]
    for index, rect in enumerate(rects):
        # Validate the approved SD source crop at its exact manifest half-open
        # rect. Canonical visible bounds below provide the foot travel metadata.
        approved_cell = canonical.crop(tuple(rect))
        if approved_cell.size != (rect[2] - rect[0], rect[3] - rect[1]):
            raise ValueError(f"manifest rear rect {index + 1} is outside its source sheet")
        cell = draft.crop(panel_bounds(draft.width, draft.height, 4, 2, index))
        character = crop_character(cell)
        scaled = resized_with_common_scale(character, scale)
        source_bottom_delta = visible[index][3] - baseline
        target_bottom = MASTER_ANCHOR[1] + round(source_bottom_delta * scale)
        # The horizontal axis is the canonical source center. Per-frame center
        # drift is intentionally removed; only source-defined motion remains.
        physical.append(place_at_anchor(scaled, bottom=target_bottom))
    order = frames["playbackOrder"]
    return physical, [physical[source_index - 1] for source_index in order]


def static_sprite(panel: Image.Image, *, size_reference: float | None = None,
                  pixel_height: int = PIXEL_HEIGHT) -> Image.Image:
    character = crop_character(panel)
    scale = pixel_height / (size_reference or character.height)
    return place_at_anchor(resized_with_common_scale(character, scale))


def fit_direction_sprites(side_draft: Image.Image, front_draft: Image.Image,
                          rear_physical: list[Image.Image],
                          pixel_height: int = PIXEL_HEIGHT) -> dict[str, Image.Image]:
    left_panel = side_draft.crop((0, 0, side_draft.width // 2, side_draft.height))
    right_panel = side_draft.crop((side_draft.width // 2, 0, side_draft.width, side_draft.height))
    # Directions are separate static artworks, so each full-body view is fitted
    # once to the approved common 56px reference height. Animation frames share
    # the single fixed scale in extract_rear_frames().
    return {
        "UP": rear_physical[0],
        "DOWN": static_sprite(front_draft, pixel_height=pixel_height),
        "LEFT": static_sprite(left_panel, pixel_height=pixel_height),
        "RIGHT": static_sprite(right_panel, pixel_height=pixel_height),
    }


def unique_frames(frames: list[Image.Image]) -> bool:
    return len({hashlib.sha256(frame.tobytes()).hexdigest() for frame in frames}) == len(frames)


def palette_rows(frames: list[Image.Image]) -> tuple[dict[str, str], list[list[str]]]:
    palette: dict[str, str] = {}
    key_chars = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"
    encoded_frames: list[list[str]] = []
    color_to_key: dict[tuple[int, int, int], str] = {}
    for image in frames:
        rgba = image.convert("RGBA")
        encoded: list[str] = []
        for y in range(64):
            row = []
            for x in range(64):
                r, g, b, a = rgba.getpixel((x, y))
                if not a:
                    row.append(".")
                    continue
                color = (r, g, b)
                key = color_to_key.get(color)
                if key is None:
                    if len(color_to_key) >= len(key_chars):
                        raise ValueError("palette exceeds the supported 62 matrix keys")
                    key = key_chars[len(color_to_key)]
                    color_to_key[color] = key
                    palette[key] = "#%02x%02x%02x" % color
                row.append(key)
            encoded.append("".join(row))
        encoded_frames.append(encoded)
    return palette, encoded_frames


def review_board(sprites: dict[str, Image.Image], frames: list[Image.Image],
                 muzzles_master: list[tuple[int, int]], out: Path) -> None:
    bg = (31, 34, 45, 255)
    board = Image.new("RGBA", (2 * 528, 2 * 292), bg)
    draw = ImageDraw.Draw(board)
    font = ImageFont.load_default()
    for i, name in enumerate(("UP", "DOWN", "LEFT", "RIGHT")):
        x, y = (i % 2) * 528, (i // 2) * 292
        enlarged = sprites[name].resize((256, 256), Image.Resampling.NEAREST)
        board.alpha_composite(enlarged, (x + 136, y + 18))
        draw.text((x + 24, y + 270), name, fill=(245, 240, 223, 255), font=font)
    board.save(out / "review/directions-4way.png")
    frames_board = Image.new("RGBA", (4 * 264, 2 * 292), bg)
    draw = ImageDraw.Draw(frames_board)
    for index, frame in enumerate(frames):
        x, y = (index % 4) * 264, (index // 4) * 292
        enlarged = frame.resize((256, 256), Image.Resampling.NEAREST)
        frames_board.alpha_composite(enlarged, (x + 4, y + 4))
        draw.text((x + 12, y + 270), f"{index + 1:02d} 10 fps", fill=(245, 240, 223, 255), font=font)
    frames_board.save(out / "review/rear-advance-4x2.png")
    muzzle_board = Image.new("RGBA", (4 * 256, 2 * 280), bg)
    draw = ImageDraw.Draw(muzzle_board)
    for index, frame in enumerate(frames):
        x, y = (index % 4) * 256, (index // 4) * 280
        enlarged = frame.resize((256, 256), Image.Resampling.NEAREST)
        muzzle_board.alpha_composite(enlarged, (x, y))
        mx, my = muzzles_master[index]
        px, py = x + mx * 4, y + my * 4
        draw.line((px - 12, py, px + 12, py), fill=(0, 255, 255, 255), width=2)
        draw.line((px, py - 12, px, py + 12), fill=(0, 255, 255, 255), width=2)
        draw.ellipse((px - 5, py - 5, px + 5, py + 5), outline=(255, 0, 255, 255), width=2)
        draw.text((x + 6, y + 260), f"{index + 1:02d} muzzle {mx},{my}", fill=(245, 240, 223, 255), font=font)
    muzzle_board.save(out / "review/rear-muzzle-check.png")


def save_gif(frames: list[Image.Image], path: Path, duration_ms: int) -> None:
    enlarged = [frame.resize((192, 192), Image.Resampling.NEAREST).convert("RGBA") for frame in frames]
    palette = common_palette(enlarged)
    raw_palette = palette.getpalette() or []
    gif_palette = [0, 0, 0] + raw_palette[:762]
    gif_palette = (gif_palette + [0] * 768)[:768]
    indexed_palette = Image.new("P", (1, 1))
    indexed_palette.putpalette(gif_palette)
    quantized = []
    for frame in enlarged:
        indexed = frame.convert("RGB").quantize(palette=indexed_palette, dither=Image.Dither.NONE)
        alpha = frame.getchannel("A").point(lambda value: 255 if value >= ALPHA_THRESHOLD else 0)
        indexed.paste(0, mask=alpha.point(lambda value: 255 - value))
        quantized.append(indexed)
    quantized[0].save(path, save_all=True, append_images=quantized[1:], duration=duration_ms,
                      loop=0, disposal=2, transparency=0, optimize=False)


def make_comparison(canon_root: Path, hero: dict, sprites: dict[str, Image.Image], out: Path) -> None:
    base = canon_root / "squad/art-concepts/bg3-sd-roster-v2/engine-pilots/hero-motion-review"
    neutral = load_rgba(base / "mungchi/front-neutral.png")
    action = load_rgba(base / "mungchi/front-action.png")
    rear = load_rgba(base / "mungchi/rear-advance-4x2.png")
    x0, y0, x1, y1 = hero["rearFrames"]["rectsPxHalfOpen"][0]
    rear_first = rear.crop((x0, y0, x1, y1))
    rows = [
        ("Neutral identity reference", neutral, sprites["DOWN"]),
        ("Approved front-action -> DOWN", action, sprites["DOWN"]),
        ("Approved rear frame 1 -> UP", rear_first, sprites["UP"]),
    ]
    width, height = 920, 3 * 340
    board = Image.new("RGBA", (width, height), (31, 34, 45, 255))
    draw = ImageDraw.Draw(board)
    font = ImageFont.load_default()
    for index, (label, source, target) in enumerate(rows):
        top = index * 340
        draw.text((16, top + 10), label, fill=(245, 240, 223, 255), font=font)
        source.thumbnail((340, 288), Image.Resampling.LANCZOS)
        board.alpha_composite(source, (24, top + 36))
        target_big = target.resize((192, 192), Image.Resampling.NEAREST)
        board.alpha_composite(target_big, (640, top + 58))
        draw.text((24, top + 324), "approved SD source", fill=(210, 214, 225, 255), font=font)
        draw.text((640, top + 260), "64px sprite x3", fill=(210, 214, 225, 255), font=font)
    board.save(out / "review/source-to-dot.png")


def save_source_module(hero_id: str, frames: list[Image.Image],
                       muzzles: list[tuple[int, int]], output: Path) -> None:
    palette, rows = palette_rows(frames)
    lines = [
        "// Generated by squad/tools/bg3-hero64-pilot.py from reviewed 64px PNG frames.",
        "import {hero64MatrixSource} from './matrix.js';",
        f"const palette={json.dumps(palette, separators=(',', ':'))};",
        f"const frames={json.dumps(rows, separators=(',', ':'))};",
        f"const aimMuzzles={json.dumps(muzzles, separators=(',', ':'))};",
        "export const " + hero_id.upper() + "_HERO_HD3=Object.freeze({...hero64MatrixSource({frames,palette}),walkFPS:10,aimMuzzles});",
        "export const " + hero_id.upper() + "_HERO_MUZZLES=Object.freeze(aimMuzzles.map(point=>Object.freeze([...point])));",
        "",
    ]
    output.write_text("\n".join(lines), encoding="utf-8")


def write_manifest(path: Path, hero_id: str, hero: dict, source_records: dict,
                    drafts: dict[str, Path], frames: list[Image.Image],
                    muzzles_master: list[tuple[int, int]]) -> None:
    rear = hero["rearFrames"]
    manifest = {
        "schemaVersion": 1,
        "heroId": hero_id,
        "workId": f"BG3-04-{hero_id.upper()}-HERO64-PILOT",
        "status": "CANDIDATE_REQUIRES_VISUAL_APPROVAL",
        "productApplied": True,
        "sources": source_records,
        "generatorDrafts": {name: {"path": str(path.relative_to(ROOT)), "sha256": sha256(path)} for name, path in drafts.items()},
        "spec": {
            "masterCellPx": [64, 64], "masterFootAnchorPx": [32, 62],
            "engineCellPx": [66, 66], "engineFootAnchorPx": [33, 63],
            "transparentPaddingPx": 1, "hdScale": 3, "hdFilter": "nearest-neighbor",
            "alphaValues": [0, 255], "rearFrameCount": 8, "rearPlaybackFps": 10,
            "comparisonSizesPx": [48, 64, 192],
        },
        "rearFrames": {
            "rectsPxHalfOpen": rear["rectsPxHalfOpen"],
            "playbackOrder": rear["playbackOrder"],
            "fps": rear["fps"],
            "sourceOrder": rear["sourceOrder"],
            "embeddedEffects": False,
        },
        "muzzlesMasterCellPx": muzzles_master,
        "muzzlesRelativeToAnchorPx": [[x - MASTER_ANCHOR[0], y - MASTER_ANCHOR[1]] for x, y in muzzles_master],
        "checks": {
            "sourceSha256": "PASS", "frameCount": len(frames),
            "frameHashesUnique": unique_frames(frames),
            "manualTouchups": ["Added one hand-selected muzzle-tip highlight pixel per rear frame and the static UP pose."] if hero_id == DEFAULT_HERO_ID else [],
        },
    }
    path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def build(args: argparse.Namespace) -> None:
    canon_root = Path(args.canon_root).resolve()
    manifest_path = Path(args.canon_manifest).resolve()
    hero, source_records = verify_canon(manifest_path, canon_root, args.hero_id)
    if args.muzzles_json:
        muzzles_master = json.loads(Path(args.muzzles_json).read_text(encoding="utf-8"))
    elif args.hero_id == DEFAULT_HERO_ID:
        muzzles_master = MUNGCHI_REAR_MUZZLES_MASTER
    else:
        raise ValueError("non-Mungchi heroes require --muzzles-json with eight character-specific master-cell coordinates")
    if len(muzzles_master) != 8 or any(not isinstance(point, (list, tuple)) or len(point) != 2 or
                                       any(not isinstance(value, int) for value in point)
                                       for point in muzzles_master):
        raise ValueError("--muzzles-json must contain eight [x,y] integer coordinates")
    muzzles_master = [tuple(point) for point in muzzles_master]
    muzzle_highlight = args.muzzle_highlight or ("#fde589" if args.hero_id == DEFAULT_HERO_ID else None)
    if not 1 <= args.pixel_height <= MASTER_SIZE:
        raise ValueError("--pixel-height must be between 1 and 64")
    out = Path(args.output_dir).resolve()
    drafts_dir = Path(args.draft_dir).resolve()
    rear_draft_path = drafts_dir / "rear-advance-draft.png"
    side_draft_path = drafts_dir / "side-views-draft.png"
    front_draft_path = drafts_dir / "front-action-draft.png"
    drafts = {"rearAdvance": rear_draft_path, "sideViews": side_draft_path, "frontAction": front_draft_path}
    for path in drafts.values():
        if not path.is_file():
            raise ValueError(f"missing generated pixel-art draft: {path}")
    approved_rear = load_rgba(canon_root / hero["assets"]["rearAdvance"]["path"])
    physical, frames = extract_rear_frames(load_rgba(rear_draft_path), approved_rear, hero, args.pixel_height)
    sprites = fit_direction_sprites(load_rgba(side_draft_path), load_rgba(front_draft_path), physical, args.pixel_height)
    palette = common_palette([*sprites.values(), *frames])
    sprites = {name: apply_palette(image, palette) for name, image in sprites.items()}
    frames = [apply_palette(image, palette) for image in frames]
    apply_muzzle_pixel_touchups(frames, muzzles_master, muzzle_highlight)
    apply_muzzle_pixel_touchups([sprites["UP"]], [muzzles_master[0]], muzzle_highlight)
    if not unique_frames(frames):
        raise ValueError("duplicate rear animation frames")
    out.mkdir(parents=True, exist_ok=True)
    (out / "sprites").mkdir(exist_ok=True)
    (out / "review").mkdir(exist_ok=True)
    for direction, image in sprites.items():
        image.save(out / f"sprites/{direction.lower()}-64.png", optimize=True)
    strip = Image.new("RGBA", (ENGINE_CELL * len(frames), ENGINE_CELL), (0, 0, 0, 0))
    master_strip = Image.new("RGBA", (MASTER_SIZE * len(frames), MASTER_SIZE), (0, 0, 0, 0))
    for index, frame in enumerate(frames):
        strip.alpha_composite(frame, (index * ENGINE_CELL + 1, 1))
        master_strip.alpha_composite(frame, (index * MASTER_SIZE, 0))
    strip.save(out / "sprites/rear-advance-engine-8f.png", optimize=True)
    master_strip.save(out / "sprites/rear-advance-master-8f.png", optimize=True)
    review_board(sprites, frames, muzzles_master, out)
    save_gif(frames, out / "review/rear-advance-10fps.gif", 100)
    save_gif(frames, out / "review/rear-advance-5fps.gif", 200)
    sizes = Image.new("RGBA", (780, 270), (31, 34, 45, 255))
    draw = ImageDraw.Draw(sizes)
    font = ImageFont.load_default()
    for x, size in zip((18, 190, 390), (48, 64, 192)):
        art = sprites["DOWN"].resize((size, size), Image.Resampling.NEAREST)
        sizes.alpha_composite(art, (x, 44))
        draw.text((x, 20), f"{size}px", fill=(245, 240, 223, 255), font=font)
    sizes.save(out / "review/size-comparison.png")
    make_comparison(canon_root, hero, sprites, out)
    # Weapon-specific tips are supplied per hero and recorded in the manifest.
    muzzles = [[x - MASTER_ANCHOR[0], y - MASTER_ANCHOR[1]] for x, y in muzzles_master]
    save_source_module(args.hero_id, frames, muzzles, Path(args.asset_module).resolve())
    write_manifest(out / "manifest.json", args.hero_id, hero, source_records, drafts, frames, muzzles_master)
    validate_output(out, frames, muzzles_master)


def validate_output(out: Path, expected_frames: list[Image.Image] | None = None,
                    muzzles_master: list[tuple[int, int]] | None = None,
                    canon_hero: dict | None = None) -> None:
    if muzzles_master is None:
        muzzles_master = MUNGCHI_REAR_MUZZLES_MASTER
    output_manifest = json.loads((out / "manifest.json").read_text(encoding="utf-8"))
    if output_manifest.get("spec", {}).get("rearFrameCount") != 8:
        raise ValueError("manifest rear frame count is not eight")
    if canon_hero is not None:
        expected_rear = canon_hero["rearFrames"]
        actual_rear = output_manifest.get("rearFrames", {})
        if actual_rear.get("rectsPxHalfOpen") != expected_rear["rectsPxHalfOpen"] or actual_rear.get("playbackOrder") != expected_rear["playbackOrder"]:
            raise ValueError("output manifest differs from canonical rear frame crops or playback order")
    if output_manifest.get("muzzlesMasterCellPx") != [list(point) for point in muzzles_master]:
        raise ValueError("output manifest muzzle points differ from the configured coordinates")
    frames = [load_rgba(out / "sprites/rear-advance-master-8f.png").crop((i * 64, 0, (i + 1) * 64, 64))
              for i in range(8)]
    if expected_frames is not None:
        for actual, expected in zip(frames, expected_frames):
            actual_pixels = list(actual.getdata())
            expected_pixels = list(expected.getdata())
            if any(a != e for a, e in zip(actual_pixels, expected_pixels) if a[3] or e[3]):
                raise ValueError("master strip and individual frames differ")
    if not unique_frames(frames):
        raise ValueError("duplicate rear frames")
    for path in [out / f"sprites/{name}-64.png" for name in ("up", "down", "left", "right")]:
        image = load_rgba(path)
        if image.size != (64, 64):
            raise ValueError(f"direction cell is not 64x64: {path.name}")
        alpha_values = set(image.getchannel("A").getdata())
        if not alpha_values.issubset({0, 255}):
            raise ValueError(f"non-binary alpha: {path.name}")
    strip = load_rgba(out / "sprites/rear-advance-engine-8f.png")
    if strip.size != (528, 66):
        raise ValueError("engine strip is not 8 x 66x66")
    for index in range(8):
        cell = strip.crop((index * 66, 0, (index + 1) * 66, 66))
        alpha = cell.getchannel("A")
        if any(alpha.crop(box).getbbox() for box in ((0, 0, 66, 1), (0, 65, 66, 66), (0, 0, 1, 66), (65, 0, 66, 66))):
            raise ValueError(f"engine cell missing transparent 1px border: frame {index + 1}")
    if len(muzzles_master) != 8 or any(not (0 <= x < 64 and 0 <= y < 64) for x, y in muzzles_master):
        raise ValueError("muzzle coordinate outside master cell")
    for index, (x, y) in enumerate(muzzles_master):
        if frames[index].getpixel((x, y))[3] != 255:
            raise ValueError(f"muzzle coordinate is not on an opaque weapon pixel: frame {index + 1}")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--canon-root", default=str(ROOT))
    parser.add_argument("--canon-manifest", default=str(ROOT / CANON_MANIFEST))
    parser.add_argument("--hero-id", default=DEFAULT_HERO_ID)
    parser.add_argument("--muzzles-json", help="JSON file with eight hero-specific [x,y] points in master-cell pixels")
    parser.add_argument("--muzzle-highlight", help="optional character-specific #RRGGBB pixel accent at each muzzle coordinate")
    parser.add_argument("--pixel-height", type=int, default=PIXEL_HEIGHT)
    parser.add_argument("--draft-dir", default=str(PILOT / "sources"))
    parser.add_argument("--output-dir", default=str(PILOT))
    parser.add_argument("--asset-module", default=str(ROOT / "squad/assets/pix/bg3-hero-mungchi.js"))
    parser.add_argument("--build", action="store_true")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    if args.build:
        build(args)
    elif args.check:
        hero, _ = verify_canon(Path(args.canon_manifest), Path(args.canon_root), args.hero_id)
        if args.muzzles_json:
            muzzles_master = json.loads(Path(args.muzzles_json).read_text(encoding="utf-8"))
        elif args.hero_id == DEFAULT_HERO_ID:
            muzzles_master = MUNGCHI_REAR_MUZZLES_MASTER
        else:
            parser.error("--check for non-Mungchi heroes requires --muzzles-json")
        validate_output(Path(args.output_dir), muzzles_master=[tuple(point) for point in muzzles_master], canon_hero=hero)
    else:
        parser.error("choose --build or --check")


if __name__ == "__main__":
    main()
