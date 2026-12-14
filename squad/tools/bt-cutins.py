"""BT-B 고화질 컷인 파생: 사용자 채택 Clean 전신(투명 1024x1536 내외)에서 상반신 정사각 crop을 만든다.
원본은 그대로 두고 squad/assets/battle-art/cutin-<heroId>.webp(384x384, 알파 보존)만 쓴다. 다시 돌려도 같은 결과.
python3 squad/tools/bt-cutins.py"""
import os
from PIL import Image
ROOT = os.path.join(os.path.dirname(__file__), '..')
SRC = {  # 제품 영웅 ID -> 채택 Clean (art-concepts/br-character/*/manifest.json, defaultGenerationReference)
  'mungchi': 'mungchi/mungchi-hero-v07-transparent.png',
  'fox': 'moru-sol/moru-fullbody-sol-v06-transparent.png',
  'bori': 'bori/bori-rework-fullbody-v06-transparent.png',
  'penguin': 'penguin/penguin-fullbody-v07-transparent.png',
  'nabi': 'nabi/nabi-fullbody-v23-transparent.png',
  'cat': 'cat/cat-fullbody-v14-transparent.png',
  'sprite': 'sprite/sprite-fullbody-v08-transparent.png',
  'newt': 'newt/newt-fullbody-v08-transparent.png',
  'puppy': 'puppy/puppy-fullbody-v04-transparent.png',
}
SIZE = 384
def bust(path):
  im = Image.open(path).convert('RGBA')
  a = im.split()[3].point(lambda v: 255 if v > 24 else 0)
  x0, y0, x1, y1 = a.getbbox()
  w, h = x1 - x0, y1 - y0
  side = int(min(w * 1.0, h * 0.46))
  # 머리 쪽 1/3 띠의 불투명 픽셀 가로 중심(무기·꼬리 같은 옆 돌출에 끌려가지 않게)
  top = a.crop((x0, y0, x1, y0 + max(1, h // 3)))
  data = top.tobytes()
  cols = [sum(1 for r in range(top.height) if data[r * top.width + i]) for i in range(top.width)]
  tot = sum(cols) or 1
  cx = x0 + sum(i * c for i, c in enumerate(cols)) / tot
  left = int(round(cx - side / 2))
  box = (left, y0 - int(side * 0.04), left + side, y0 - int(side * 0.04) + side)
  out = Image.new('RGBA', (side, side))
  out.paste(im.crop(box), (0, 0))
  return out.resize((SIZE, SIZE), Image.LANCZOS)
if __name__ == '__main__':
  for hid, rel in SRC.items():
    src = os.path.join(ROOT, 'art-concepts', 'br-character', rel)
    dst = os.path.join(ROOT, 'assets', 'battle-art', f'cutin-{hid}.webp')
    bust(src).save(dst, 'WEBP', quality=86, method=6)
    print(hid, os.path.getsize(dst))
