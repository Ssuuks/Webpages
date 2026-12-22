"""Turn a generated picture into the exact file a reserved VN place expects.
usage: python3 squad/tools/vn-art-prepare.py <number> <picture>   (needs Pillow)
Only trims edges and shrinks; it never stretches, enlarges or repaints.
"""
import io, json, sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    slots = json.loads((ROOT / 'work/base-remaster/vn-art-slots.json').read_text(encoding='utf-8'))['slots']
    slot = next((s for s in slots if str(s['no']) == sys.argv[1]), None)
    if not slot:
        sys.exit('멈춤: 그런 번호가 없어요')
    im = Image.open(sys.argv[2])
    if slot['kind'] == 'human':
        im = im.convert('RGBA')
        if im.getchannel('A').getpixel((0, 0)) != 0:
            sys.exit('멈춤: 배경이 투명하지 않아요. 투명 배경으로 다시 만들어 주세요')
        if im.width * 3 != im.height * 2 or im.width < 1024:
            sys.exit(f'멈춤: 1024×1536(또는 같은 비율로 더 큰 그림)이 필요해요. 지금은 {im.width}×{im.height}예요')
        if im.size != (1024, 1536):
            im = im.resize((1024, 1536), Image.LANCZOS)
        out = ROOT / slot['path']
        im.save(out)
    else:
        im = im.convert('RGB')
        w, h, target = (9, 16, (900, 1600)) if slot['kind'] == 'cg' else (16, 9, (1672, 941))
        cw, ch = min(im.width, round(im.height * w / h)), min(im.height, round(im.width * h / w))
        left, top = (im.width - cw) // 2, (im.height - ch) // 2
        im = im.crop((left, top, left + cw, top + ch))
        if im.width > target[0]:
            im = im.resize(target, Image.LANCZOS)
        if max(im.size) < 1280:
            sys.exit(f'멈춤: 그림이 너무 작아요 ({im.width}×{im.height}). 더 크게 만들어 주세요')
        out = ROOT / f"assets/town/story-{slot['key']}.webp"
        for quality in (92, 88, 84, 80, 75, 70):
            data = io.BytesIO()
            im.save(data, 'WEBP', quality=quality, method=6)
            if data.tell() <= 690 * 1024:
                break
        out.write_bytes(data.getvalue())
    print(f'저장 완료: squad/{out.relative_to(ROOT).as_posix()} ({im.width}×{im.height})')


main()
