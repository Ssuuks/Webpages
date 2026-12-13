#!/usr/bin/env python3
"""Reconstruct the final medium-plus blend from two aligned transparent candidates."""
import argparse
from pathlib import Path
import numpy as np
from PIL import Image
from clean import remove_islands, full_frame_webp


def decode(path):
    with Image.open(path) as im:
        loop = im.info.get('loop', 1)
        frames, times = [], []
        for i in range(im.n_frames):
            im.seek(i)
            frame = im.convert('RGBA')
            frames.append(frame)
            times.append(int(im.info.get('duration', 0)))
        return frames, times, loop


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('medium', type=Path)
    p.add_argument('strong', type=Path)
    p.add_argument('output', type=Path)
    args = p.parse_args()
    if args.output.exists():
        p.error('Output must be a new file; never overwrite an existing asset')
    medium, mt, ml = decode(args.medium)
    strong, st, sl = decode(args.strong)
    if (len(medium), medium[0].size, mt, ml) != (len(strong), strong[0].size, st, sl):
        p.error('Candidates must be aligned versions of the same animation')
    result = []
    for m, s in zip(medium, strong):
        m, s = (np.asarray(f).astype(np.float32) / 255 for f in (m, s))
        a = s[:, :, 3] * .3 + m[:, :, 3] * .7
        rgb = (s[:, :, :3] * s[:, :, 3:] * .3 + m[:, :, :3] * m[:, :, 3:] * .7) / np.maximum(a[:, :, None], 1e-8)
        rgba = np.clip(np.rint(np.dstack((rgb, a)) * 255), 0, 255).astype(np.uint8)
        rgba, _ = remove_islands(rgba)
        result.append(Image.fromarray(rgba))
    args.output.parent.mkdir(parents=True, exist_ok=True)
    try:
        if len(result) > 1:
            full_frame_webp(args.output, result, mt, ml)
        else:
            result[0].save(args.output, lossless=True)
        actual, at, al = decode(args.output)
        if len(actual) != len(result) or actual[0].size != result[0].size or (len(result) > 1 and (at, al) != (mt, ml)):
            raise ValueError('Output metadata mismatch')
        for x, y in zip(actual, result):
            x, y = np.asarray(x), np.asarray(y)
            if not np.array_equal(x[:, :, 3], y[:, :, 3]) or not np.array_equal(x[y[:, :, 3] > 0], y[y[:, :, 3] > 0]):
                raise ValueError('Lossless pixel verification failed')
    except Exception:
        args.output.unlink(missing_ok=True)
        raise
    print(f'PASS metadata and encoding: {result[0].size}, {len(result)} frames, {sum(mt)} ms; visual approval still required')


if __name__ == '__main__':
    main()
