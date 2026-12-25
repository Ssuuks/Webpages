#!/usr/bin/env python3
"""마을 그림 아틀라스 만들기 — art-src/town/*.webp(다른 AI가 그린 시트)에서 건물 · 소품 · 주민을 오려 assets/town/atlas.webp와 assets/townart.js를 만든다.

  python3 tools/townart.py            (squad/ 에서 실행 · Pillow 필요)

하는 일
  1. 시트의 바깥 배경(거의 한 색)을 가장자리에서 흘려 채워 투명하게 한다(TOL 안의 색만).
  2. 불투명한 픽셀을 덩어리로 나누고, 덩어리의 가운데가 SPEC의 사각형 안에 든 것만 모은다
     — 이웃 그림 · 워터마크(✦) · 작은 티끌(MIN 픽셀 미만)이 빠진다.
  3. 테두리에 남은 배경색 테(헤일로)를 두 번 깎는다.
  4. 세계 단위 크기(f배)의 2배(DPR 2)로 줄여(premultiplied — 테두리가 검어지지 않게) 한 장에 담는다.
     원본보다 크게 늘리지는 않는다(늘림은 그리는 쪽이 한다).

SPEC의 f = 세계 단위 / 원본 픽셀. 세계는 너비 400 단위(archive/assets/townworld.js WORLD_W).
새 시트를 더하면: art-src/town/에 넣고 SPEC에 줄을 더한 뒤 다시 돌린다. 옛 마을 지도(archive/assets/townworld.js)는 이름으로 찾는다(없는 이름은 그리지 않는다).
"""
import json, os, sys
from collections import deque
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'art-src', 'town')
OUT_IMG = os.path.join(ROOT, 'assets', 'town', 'atlas.webp')
OUT_JS = os.path.join(ROOT, 'assets', 'townart.js')
TOL = 30          # 배경으로 볼 색 차이(R+G+B 절댓값 합)
DPR = 2           # 아틀라스는 세계 단위의 2배
PAD = 2
# 지울 사각형(시트 좌표) — 그림에 붙은 워터마크(✦)
ERASE = {'radio': [(1228, 615, 1292, 680)]}

# 이름: (시트, (x0, y0, x1, y1) 원본 사각형, f, 최소 덩어리 픽셀)
SPEC = {}
def add(name, sheet, rect, f, mn=900):
    SPEC[name] = (sheet, rect, f, mn)

# 투명 시트는 연결된 덩어리 대신 고정 격자로 자른다. 폭은 월드 좌표 기준이다.
GRID_SPEC = {
    'facilities': (
        ('camp', (91, 97, 100, 111)),
        ('depot', (88, 97, 105, 113)),
        ('lodge', (97, 108, 117, 125)),
    ),
    'decor': (
        ('verge', (56, 70, 44, 62)),
        ('furnish', (56, 55, 55, 38)),
    ),
    'defenses': (
        ('entry', (74, 83, 92, 100)),
        ('lookout', (30, 35, 41, 45)),
        ('rampart', (28, 31, 36, 40)),
    ),
}

def grid_sprites():
    for sheet, rows in GRID_SPEC.items():
        im = Image.open(os.path.join(SRC, sheet + '.webp')).convert('RGBA')
        for row, (prefix, widths) in enumerate(rows):
            for col, width in enumerate(widths):
                cell = im.crop((col * im.width // 4, row * im.height // len(rows),
                                (col + 1) * im.width // 4, (row + 1) * im.height // len(rows)))
                alpha = cell.getchannel('A')
                bounds = alpha.point(lambda a: 255 if a >= 48 else 0).getbbox()
                if not bounds:
                    raise ValueError(f'빈 그림: {sheet} {row},{col}')
                cell = cell.crop(bounds)
                height = round(width * cell.height / cell.width, 1)
                sprite = cell.convert('RGBa').resize((width * DPR, round(height * DPR)), Image.LANCZOS).convert('RGBA')
                yield f'{prefix}{col}', sprite, width, height


# 원화 속 성문을 방어 브리핑과 전장에서도 쓴다. 좌표는 마을 검수 격자(768×512) 기준.
GATES = (
    ('tent', [(264, 369), (332, 351), (375, 349), (421, 357), (461, 375), (466, 471), (266, 471)],
     [(336, 471), (337, 412), (352, 392), (374, 386), (397, 393), (411, 412), (412, 471)]),
    ('wood', [(288, 373), (331, 348), (359, 337), (425, 368), (442, 472), (285, 472)],
     [(337, 472), (334, 404), (345, 384), (361, 378), (385, 391), (398, 410), (399, 472)]),
    ('stone', [(250, 363), (296, 365), (329, 374), (401, 361), (439, 383), (439, 501), (249, 501)],
     [(303, 501), (305, 433), (320, 413), (344, 407), (367, 417), (386, 437), (386, 501)]),
    ('steel', [(225, 371), (265, 357), (314, 349), (368, 360), (391, 356), (418, 372), (423, 488), (226, 488)],
     [(277, 488), (277, 422), (294, 394), (318, 386), (341, 395), (360, 425), (360, 488)]),
)


def bake_scene_gates():
    sheet = Image.new('RGBA', (224 * 4, 174))
    out = os.path.dirname(OUT_IMG)
    for i, (name, outline, opening) in enumerate(GATES):
        source = Image.open(os.path.join(out, f'scene-{name}.webp')).convert('RGBA')
        project = lambda points: [(round(x * source.width / 768), round(y * source.height / 512)) for x, y in points]
        mask = Image.new('L', source.size)
        draw = ImageDraw.Draw(mask)
        draw.polygon(project(outline), fill=255)
        draw.polygon(project(opening), fill=0)
        source.putalpha(mask)
        sprite = source.crop(mask.getbbox()).convert('RGBa')
        sprite.thumbnail((224, 174), Image.LANCZOS)
        sprite = sprite.convert('RGBA')
        sheet.alpha_composite(sprite, (i * 224 + (224 - sprite.width) // 2, 174 - sprite.height))
    sheet.save(os.path.join(out, 'scene-gates.webp'), quality=88, alpha_quality=100, method=6)


def bake_companions():
    source = Image.open(os.path.join(SRC, 'cast.webp')).convert('RGBA')
    sheet = Image.new('RGBA', (216, 288))
    for i in range(9):
        x, y = i % 3, i // 3
        cell = source.crop((x * source.width // 3, y * source.height // 3,
                            (x + 1) * source.width // 3, (y + 1) * source.height // 3))
        bounds = cell.getchannel('A').point(lambda a: 255 if a >= 48 else 0).getbbox()
        if not bounds:
            raise ValueError(f'빈 동료 그림: {x},{y}')
        sprite = cell.crop(bounds).convert('RGBa')
        sprite.thumbnail((68, 93), Image.LANCZOS)
        sprite = sprite.convert('RGBA')
        sheet.alpha_composite(sprite, (x * 72 + (72 - sprite.width) // 2, (y + 1) * 96 - sprite.height - 1))
    sheet.save(os.path.join(os.path.dirname(OUT_IMG), 'town-cast.webp'), quality=89, alpha_quality=100, method=6)

# 건물 넷 단계(천막 → 나무 → 돌 → 강철)
for i, r in enumerate([(43, 264, 314, 508), (351, 196, 658, 516), (687, 124, 970, 524), (1001, 92, 1355, 538)]):
    add(f'hq{i}', 'hq', r, 0.40)
for i, r in enumerate([(22, 384, 257, 601), (283, 275, 549, 592), (571, 87, 924, 625), (957, 8, 1348, 671)]):
    add(f'forge{i}', 'forge', r, 0.34)
for i, r in enumerate([(100, 430, 226, 726), (338, 240, 556, 726), (692, 120, 903, 703), (1033, 28, 1280, 703)]):
    add(f'radio{i}', 'radio', r, 0.25)
for i, r in enumerate([(14, 312, 315, 581), (327, 321, 663, 579), (679, 181, 1012, 587), (1025, 76, 1358, 588)]):
    add(f'lab{i}', 'lab', r, 0.36)

# 큰 시트: 건물 하나씩 · 소품
add('post', 'sheet', (600, 60, 772, 245), 0.60)
add('castle', 'sheet', (786, 55, 992, 262), 0.58)
add('watch', 'sheet', (1005, 10, 1140, 265), 0.55)
add('house', 'sheet', (1150, 60, 1360, 262), 0.56)
add('wheel', 'sheet', (600, 260, 790, 520), 0.66)
add('stallR', 'sheet', (796, 286, 988, 418), 0.44)
add('stallB', 'sheet', (806, 420, 970, 552), 0.44)
add('scaffold', 'sheet', (995, 280, 1100, 424), 0.46)
add('bench', 'sheet', (995, 424, 1088, 508), 0.46)
add('boothStar', 'sheet', (1105, 305, 1200, 488), 0.48)
add('boothSkull', 'sheet', (1214, 336, 1360, 510), 0.46)
add('fenceBroken', 'sheet', (14, 565, 158, 642), 0.5)
add('fence', 'sheet', (14, 678, 158, 754), 0.5)
add('gateOpen', 'sheet', (160, 536, 330, 645), 0.5)
add('gate', 'sheet', (160, 646, 330, 756), 0.5)
add('lamp', 'sheet', (340, 565, 422, 752), 0.30)
add('lamp2', 'sheet', (408, 576, 490, 752), 0.30)
add('treeP', 'sheet', (470, 562, 600, 750), 0.45)
add('treeD', 'sheet', (598, 545, 714, 752), 0.42)
add('sandbag', 'sheet', (708, 608, 832, 682), 0.40)
add('crates', 'sheet', (714, 686, 826, 752), 0.37)
add('chest', 'sheet', (836, 598, 936, 672), 0.37)
add('crate', 'sheet', (842, 672, 928, 756), 0.37)
add('bearKing', 'sheet', (520, 246, 572, 318), 0.95, 300)
add('bear', 'sheet', (527, 460, 574, 522), 0.80, 300)

# 주민(앞 · 뒤): 열 x 범위 · 줄 y 범위
COLS = [(10, 95), (95, 160), (160, 235), (235, 310), (310, 380), (380, 445), (445, 510)]
ROWS = [(18, 118), (118, 220), (220, 322), (322, 426), (426, 530)]
def ch(name, r, c):
    add(name, 'sheet', (COLS[c][0], ROWS[r][0], COLS[c][1], ROWS[r][1]), 0.30, 300)
for name, r, c in [
    ('pinkF', 0, 4), ('pinkB', 0, 5), ('pink2F', 1, 4), ('pink2B', 1, 5), ('greenF', 2, 4), ('greenB', 2, 5),
    ('helmF', 1, 1), ('helmB', 1, 3), ('armorF', 2, 1), ('armorB', 2, 3), ('capF', 3, 2), ('capB', 3, 6),
    ('boyF', 0, 0), ('boy2F', 0, 1), ('boy3F', 0, 2), ('officerF', 1, 0), ('girlF', 3, 1), ('cap2F', 4, 2), ('cap2B', 4, 6),
]:
    ch(name, r, c)


def key_out(im):
    """가장자리에서 흘려 채워 배경을 투명하게."""
    w, h = im.size
    px = im.load()
    bg = px[2, 2][:3]
    near = lambda c: abs(c[0] - bg[0]) + abs(c[1] - bg[1]) + abs(c[2] - bg[2]) <= TOL
    seen = bytearray(w * h)
    q = deque()
    for x in range(w):
        q.append((x, 0)); q.append((x, h - 1))
    for y in range(h):
        q.append((0, y)); q.append((w - 1, y))
    while q:
        x, y = q.popleft()
        if x < 0 or y < 0 or x >= w or y >= h or seen[y * w + x]:
            continue
        seen[y * w + x] = 1
        if not near(px[x, y]):
            continue
        px[x, y] = (0, 0, 0, 0)
        q.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
    # 테두리의 배경색 테를 깎는다(두 번)
    for _ in range(2):
        kill = []
        for y in range(1, h - 1):
            for x in range(1, w - 1):
                c = px[x, y]
                if c[3] and (not px[x + 1, y][3] or not px[x - 1, y][3] or not px[x, y + 1][3] or not px[x, y - 1][3]):
                    if abs(c[0] - bg[0]) + abs(c[1] - bg[1]) + abs(c[2] - bg[2]) <= TOL * 2.4:
                        kill.append((x, y))
        for x, y in kill:
            px[x, y] = (0, 0, 0, 0)
    return im


def components(im):
    w, h = im.size
    px = im.load()
    lab = [0] * (w * h)
    comps = []
    for y in range(h):
        for x in range(w):
            if px[x, y][3] and not lab[y * w + x]:
                n = len(comps) + 1
                q = deque([(x, y)]); lab[y * w + x] = n
                x0, y0, x1, y1, cnt = x, y, x, y, 0
                while q:
                    a, b = q.popleft(); cnt += 1
                    if a < x0: x0 = a
                    if a > x1: x1 = a
                    if b < y0: y0 = b
                    if b > y1: y1 = b
                    for c, d in ((a + 1, b), (a - 1, b), (a, b + 1), (a, b - 1)):
                        if 0 <= c < w and 0 <= d < h and px[c, d][3] and not lab[d * w + c]:
                            lab[d * w + c] = n; q.append((c, d))
                comps.append((cnt, (x0, y0, x1, y1)))
    return lab, comps


def main():
    sheets = {}
    for name, (sheet, rect, f, mn) in SPEC.items():
        if sheet not in sheets:
            im = key_out(Image.open(os.path.join(SRC, sheet + '.webp')).convert('RGBA'))
            for r in ERASE.get(sheet, []):
                im.paste((0, 0, 0, 0), r)
            sheets[sheet] = (im, *components(im))
            print('keyed', sheet, file=sys.stderr)
    sprites = list(grid_sprites())
    for name, (sheet, rect, f, mn) in SPEC.items():
        im, lab, comps = sheets[sheet]
        w = im.size[0]
        pick = set()
        bb = None
        for i, (cnt, (x0, y0, x1, y1)) in enumerate(comps):
            cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
            if cnt >= mn and rect[0] <= cx <= rect[2] and rect[1] <= cy <= rect[3]:
                pick.add(i + 1)
                bb = (x0, y0, x1, y1) if bb is None else (min(bb[0], x0), min(bb[1], y0), max(bb[2], x1), max(bb[3], y1))
        if not pick:
            print('!! 비었다', name, file=sys.stderr); continue
        # 사각형 밖으로 나간 부분(줄 · 이웃과 이어진 덩어리)은 자른다
        bb = (max(bb[0], rect[0]), max(bb[1], rect[1]), min(bb[2], rect[2]), min(bb[3], rect[3]))
        cw, chh = bb[2] - bb[0] + 1, bb[3] - bb[1] + 1
        out = Image.new('RGBA', (cw, chh), (0, 0, 0, 0))
        sp, op = im.load(), out.load()
        for y in range(chh):
            for x in range(cw):
                gx, gy = bb[0] + x, bb[1] + y
                if lab[gy * w + gx] in pick:
                    op[x, y] = sp[gx, gy]
        s = min(1.0, f * DPR)
        tw, th = max(1, round(cw * s)), max(1, round(chh * s))
        if (tw, th) != (cw, chh):
            out = out.convert('RGBa').resize((tw, th), Image.LANCZOS).convert('RGBA')
        sprites.append((name, out, round(cw * f, 1), round(chh * f, 1)))
    # 선반 담기(높이 큰 순)
    sprites.sort(key=lambda t: -t[1].size[1])
    AW = 2048
    x = y = rowh = 0
    place = {}
    for name, img, ww, wh in sprites:
        iw, ih = img.size
        if x + iw + PAD > AW:
            x, y, rowh = 0, y + rowh + PAD, 0
        place[name] = (x, y, iw, ih, ww, wh)
        x += iw + PAD
        rowh = max(rowh, ih)
    AH = y + rowh
    atlas = Image.new('RGBA', (AW, AH), (0, 0, 0, 0))
    for name, img, ww, wh in sprites:
        p = place[name]
        atlas.alpha_composite(img, (p[0], p[1]))
    os.makedirs(os.path.dirname(OUT_IMG), exist_ok=True)
    atlas.save(OUT_IMG, quality=78, method=6, alpha_quality=90)
    names = sorted(place)
    lines = ',\n'.join(f'  {n}: {json.dumps(list(place[n]))}' for n in names)
    js = ('/* tools/townart.py가 만든다 — 손으로 고치지 않는다. 마을 그림 아틀라스(assets/town/atlas.webp)의 칸.\n'
          '   이름: [x, y, w, h(아틀라스 픽셀), ww, wh(세계 단위 — 그릴 크기)] */\n'
          f"export const ATLAS_SRC = './assets/town/atlas.webp';\nexport const ATLAS_W = {AW};\nexport const ATLAS_H = {AH};\n"
          f'export const SPRITES = {{\n{lines},\n}};\n')
    with open(OUT_JS, 'w') as fh:
        fh.write(js)
    print(f'atlas {AW}x{AH} · {len(place)} sprites · {os.path.getsize(OUT_IMG)//1024} KB', file=sys.stderr)


if __name__ == '__main__':
    main()
    bake_scene_gates()
    bake_companions()
