"""Regenerate only the listed 9:16 derivatives, always from pinned originals."""
import argparse
import hashlib
import io
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import distance_transform_edt

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
DELIVERY = HERE.parents[1] / 'ART-DELIVERY.json'
SIZE = (900, 1600)
SIGMA = {'light': 3.2, 'medium': 4.8, 'strong': 6.0}
PILOTS = {'mungchi-bond01', 'fox-bond01', 'bori-bond03', 'newt-bond01', 'click-bond03'}


def digest(data):
    return hashlib.sha256(data).hexdigest()


def metadata(data):
    blob = b'blob %d\0' % len(data) + data
    return dict(bytes=len(data), sha256=digest(data), gitBlobSha=hashlib.sha1(blob).hexdigest())


def masks(scene):
    # Coordinates follow the 225 x 400 composition. Cut out visible background
    # between limbs, then add a full resolution guard band for fine outlines.
    matte = Image.new('L', SIZE)
    draw = ImageDraw.Draw(matte)
    for key, fill in [('protect', 255), ('gaps', 0), ('details', 255)]:
        for polygon in scene.get(key, []):
            assert len(polygon) >= 6 and len(polygon) % 2 == 0
            assert all(0 <= n <= SIZE[i % 2] / 4 for i, n in enumerate(polygon))
            draw.polygon([4 * n for n in polygon], fill=fill)
    distance = distance_transform_edt(np.asarray(matte) == 0)
    core = distance <= 4
    assert core.any() and not core.all()
    t = 1 - np.exp(-0.5 * (np.maximum(distance - 4, 0) / scene.get('feather', 19))**2)
    feather = Image.fromarray(np.rint(255 * t).astype('uint8'))
    return core, feather


def composite(source, scene):
    core, feather = masks(scene)
    # Blur premultiplied background and its coverage together. Unpremultiplying
    # normalizes the kernel at the silhouette without sampling foreground color.
    background = source.copy()
    background.putalpha(Image.fromarray(np.uint8(~core) * 255))
    premult = background.convert('RGBa')

    def layer(sigma):
        return premult.filter(ImageFilter.GaussianBlur(sigma)).convert('RGBA').convert('RGB')

    far, near = scene['depth']
    assert far < near
    depth = np.interp(np.arange(SIZE[1]), [4*far, 4*near], [1, 0])
    sigma = SIGMA[scene['level']]
    blurred = layer(1.3)
    for index, radius in enumerate([0.55*sigma, sigma]):
        weight = np.clip(depth*2 - index, 0, 1)
        mask = Image.fromarray(np.uint8(weight[:, None]*255)).resize(SIZE)
        blurred = Image.composite(layer(radius), blurred, mask)
    result = Image.composite(blurred, source, feather)
    assert np.array_equal(np.asarray(source)[core], np.asarray(result)[core])
    return result, core, feather


def render(source, scene):
    result, core, feather = composite(source, scene)
    stream = io.BytesIO()
    result.save(stream, 'WEBP', quality=95, method=5)
    data = stream.getvalue()
    decoded = Image.open(io.BytesIO(data))
    assert decoded.size == SIZE and len(data) < 700000
    error = np.asarray(decoded, dtype=np.float32) - np.asarray(result)
    mse = np.mean(error[core]**2)
    stats = dict(protectedPixels=int(core.sum()), changedBeforeEncoding=0,
                 protectedPSNR=round(float(10*np.log10(255**2/mse)), 2),
                 protectedMAE=round(float(np.abs(error[core]).mean()), 3))
    return data, stats, feather


def main():
    if not __debug__:
        raise RuntimeError("Run without -O so verification is enabled")
    parser = argparse.ArgumentParser()
    parser.add_argument('--write', action='store_true', help='replace products, delivery and manifest')
    parser.add_argument('--pilot', type=Path, help='render five samples into a scratch directory')
    parser.add_argument('--masks', type=Path)
    args = parser.parse_args()
    config = json.loads((HERE / 'scenes.json').read_text())
    delivery = json.loads(DELIVERY.read_text())
    assets = {a['semantic']['variant']: a for a in delivery['assets']
              if a['category'] == 'cg' and '-bond' in a['file']['path']}
    intake = json.loads((ROOT / 'squad/work/base-remaster/narrative-intake.json').read_text())
    links = {(e['id'], v['cg']) for e in intake['entries'] if '_bond_' in e['id']
             for v in e.get('visuals', []) if v.get('cg')}
    assert links == {(a['semantic']['sceneId'], key) for key, a in assets.items()}
    assert len(assets) == 57 and len({scene for scene, _ in links}) == 55
    if args.pilot:
        assert not args.write
        args.pilot.mkdir(parents=True, exist_ok=True)
    else:
        assert set(assets) == set(config)
    outputs, report = {}, {}
    for name in sorted(PILOTS if args.pilot else assets):
        scene, asset = config[name], assets[name]
        file = asset['file']
        product = ROOT / file['path']
        assert product == ROOT / f'squad/assets/town/story-{name}.webp'
        current = metadata(product.read_bytes())
        assert all(file[k] == v for k, v in current.items()), name
        source = ROOT / asset['sourceRef']['path']
        assert digest(source.read_bytes()) == scene['sourceSha256'], name
        assert Image.open(product).size == SIZE
        if name.startswith('sprite-') or scene['level'] == 'keep':
            assert scene['level'] == ('reference' if name.startswith('sprite-') else 'keep')
            assert current == scene['previous']
            continue
        original = Image.open(source).convert('RGB')
        assert original.size == SIZE
        data, stats, feather = render(original, scene)
        expected = metadata(data)
        print(name, len(data), stats, flush=True)
        if args.masks:
            args.masks.mkdir(parents=True, exist_ok=True)
            feather.save(args.masks / (name + '.png'))
        if args.pilot:
            (args.pilot / product.name).write_bytes(data)
            continue
        if args.write:
            outputs[product] = data
            file.update(expected)
        else:
            assert current == expected, name
        report[name] = {**expected, **stats}
    if args.pilot:
        return
    manifest = HERE / 'manifest.json'
    if args.write:
        for path, data in outputs.items():
            path.write_bytes(data)
        DELIVERY.write_text(json.dumps(delivery, ensure_ascii=False, indent=2) + '\n')
        manifest.write_text(json.dumps(report, indent=2) + '\n')
    else:
        assert json.loads(manifest.read_text()) == report
    print(f'{len(assets)} verified, {len(report)} rendered')


if __name__ == '__main__':
    main()
