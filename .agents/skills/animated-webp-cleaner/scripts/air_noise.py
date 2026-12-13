#!/usr/bin/env python3
"""Approved Bori final alpha-only cleanup; no new outline or redraw."""
import argparse, json, os, tempfile
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

S8 = np.ones((3, 3), bool)


def clean_frame(a):
    al = a[:, :, 3].copy()
    labs, n = ndi.label(al >= 128, S8)
    if not n:
        raise ValueError('No majority-coverage foreground')
    counts = np.bincount(labs.ravel()); counts[0] = 0
    main = labs == counts.argmax()
    dist = ndi.distance_transform_edt(~main)
    # Exactly the user-approved Bori outer alpha taper.
    factor = np.clip((2.15 - dist) / (2.15 - np.sqrt(2)), 0, 1)
    new = np.rint(al.astype(float) * factor).astype(np.uint8)
    new[(new < 18) & (dist > 1)] = 0
    new[al >= 128] = al[al >= 128]
    labs, _ = ndi.label(new > 0, S8)
    counts = np.bincount(labs.ravel()); counts[0] = 0
    new[(labs != counts.argmax()) & (al < 128)] = 0
    out = a.copy(); out[:, :, 3] = new; out[new == 0] = 0
    if not np.array_equal(out[al >= 128], a[al >= 128]) or not np.array_equal(out[new > 0, :3], a[new > 0, :3]):
        raise ValueError('Protected pixels changed')
    stats = [int(np.count_nonzero((al > 0) & (new == 0))), int(np.count_nonzero(al != new)), int(np.count_nonzero((al > 0) & (al < 128) & (dist > 2))), int(np.count_nonzero((new > 0) & (new < 128) & (dist > 2)))]
    return out, stats


def run(source, output):
    if output.exists() or output.suffix.lower() != '.webp':
        raise ValueError('Use a new .webp output path')
    frames, times, stats = [], [], []
    with Image.open(source) as im:
        size, n, loop = im.size, im.n_frames, im.info.get('loop', 1)
        if n < 2:
            raise ValueError('Animated input required')
        for i in range(n):
            im.seek(i); a = np.array(im.convert('RGBA')); times.append(int(im.info.get('duration', 0)))
            if not np.any(a[:, :, 3] == 0):
                raise ValueError('Already transparent input required')
            b, s = clean_frame(a); frames.append(Image.fromarray(b)); stats.append(s)
    output.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(suffix='.webp', dir=output.parent); os.close(fd); tmp = Path(tmp)
    try:
        frames[0].save(tmp, save_all=True, append_images=frames[1:], duration=times, loop=loop, lossless=True, method=5)
        with Image.open(tmp) as check:
            merged = check.n_frames != n
        if merged:
            from clean import full_frame_webp
            full_frame_webp(tmp, frames, times, loop)
        with Image.open(tmp) as check:
            if check.size != size or check.n_frames != n or check.info.get('loop') != loop:
                raise ValueError('Output metadata mismatch')
            for i, expected in enumerate(frames):
                check.seek(i); b = np.array(check.convert('RGBA')); a = np.array(expected); m = a[:, :, 3] > 0
                if check.info.get('duration') != times[i] or not np.array_equal(a[:, :, 3], b[:, :, 3]) or not np.array_equal(a[m], b[m]):
                    raise ValueError(f'Frame {i}: duration or visible pixel mismatch')
        os.link(tmp, output)
    finally:
        tmp.unlink(missing_ok=True)
    return dict(size=size, frames=n, durations_ms=times, loop=loop, removed_pixels=sum(s[0] for s in stats), changed_alpha_pixels=sum(s[1] for s in stats), far_low_alpha_before=sum(s[2] for s in stats), far_low_alpha_after=sum(s[3] for s in stats), lossless_verified=True)


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('input', type=Path); p.add_argument('output', type=Path)
    args = p.parse_args()
    print(json.dumps(run(args.input, args.output)))
