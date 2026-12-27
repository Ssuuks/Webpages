"""Build review boards from the preceding product files and real Test Lab captures."""
import argparse
from pathlib import Path
import json

from PIL import Image, ImageDraw, ImageFont

from render import HERE, ROOT, digest

ZOOMS = {
    'bori-bond03': [(43, 124), (181, 118)],
    'click-bond03': [(76, 88), (144, 235)],
    'fox-bond01': [(62, 73), (103, 247)],
    'mungchi-bond01': [(123, 99), (65, 165)],
    'newt-bond01': [(163, 90), (70, 166)],
}
FONT = ImageFont.truetype('DejaVuSans.ttf', 20)
DARK = '#131b27'


def label(board, x, y, text, color='#f2f6fa'):
    ImageDraw.Draw(board).text((x, y), text, fill=color, font=FONT)


def pilot(name, before, after, old_vn, new_vn):
    board = Image.new('RGB', (1600, 1430), DARK)
    for j, (title, image) in enumerate([
        ('#740   /   ' + name, before), ('Focus   /   WebP', after),
        ('VN   /   Before', old_vn), ('VN   /   Focus', new_vn)
    ]):
        label(board, 10 + j*400, 12, title)
        if j < 2:
            image = image.resize((390, 693), Image.Resampling.LANCZOS)
        board.paste(image, (5 + j*400, 118 if j < 2 else 44))
    for j, (x, y) in enumerate(ZOOMS[name]):
        rect = (4*x-100, 4*y-125, 4*x+100, 4*y+125)
        for k, image in enumerate([before, after]):
            left = j*800 + k*400
            board.paste(image.crop(rect).resize((400, 500)), (left, 918))
            label(board, left+10, 886, '2x   /   ' + ('Focus' if k else 'Before'))
    board.save(HERE / 'boards' / (name + '.webp'), quality=92)


def narrow(captures, target):
    sheet = Image.new('RGB', (1280, 568))
    for i, name in enumerate(['click-bond04', 'eutteum-bond01', 'puppy-bond02', 'bori-bond01']):
        sheet.paste(Image.open(captures / '320' / (name + '.png')), (320*i, 0))
    sheet.save(target / '320.webp', quality=92)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('previous', type=Path, help='town directory from 63249214')
    parser.add_argument('before', type=Path, help='pilot VN output before rendering')
    parser.add_argument('after', type=Path, help='full VN output after rendering')
    args = parser.parse_args()
    config = json.loads((HERE / 'scenes.json').read_text())
    groups = {}
    for name in config:
        actor = name.split('-')[0]
        groups.setdefault('fox' if actor == 'moru' else actor, []).append(name)
    (HERE / 'boards').mkdir(exist_ok=True)
    narrow(args.after, HERE / 'boards')
    for actor, names in groups.items():
        sheet = Image.new('RGB', (954, 60+618*len(names)), DARK)
        for j, title in enumerate(['01   /   Before', '02   /   Product', '03   /   VN   390 x 844']):
            label(sheet, 18 + j*326, 16, title)
        for i, name in enumerate(names):
            row = config[name]
            file = 'story-' + name + '.webp'
            assert digest((args.previous / file).read_bytes()) == row.get('comparisonPrevious', row['previous'])['sha256']
            before = Image.open(args.previous / file)
            after = Image.open(ROOT / 'squad/assets/town' / file)
            vn = Image.open(args.after / '390' / (name + '.png'))
            assert vn.size == (390, 844)
            if name in ZOOMS:
                old_vn = Image.open(args.before / '390' / (name + '.png'))
                pilot(name, before, after, old_vn, vn)
            y = 60 + i*618
            for col, im in enumerate([before, after, vn]):
                size = (315, 560) if col < 2 else (259, 560)
                sheet.paste(im.resize(size, Image.Resampling.LANCZOS), (12+col*330, y))
            label(sheet, 14, y+566, name)
            label(sheet, 345, y+566, row['level'].upper(), '#81e8c3')
        sheet.save(HERE / 'boards' / (actor + '.webp'), quality=86)


if __name__ == '__main__':
    main()
