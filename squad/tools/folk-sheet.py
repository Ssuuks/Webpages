#!/usr/bin/env python3
"""홀린 주민 도트 시트를 만든다: assets/pix/folk-walk.webp (64칸 × 8프레임 × 3명, 무손실).

걸음은 게임의 걷는 좀비 시트(enemy-grunt-walk)의 다리 움직임을 그대로 따르고, 머리·옷·팔·등불은 새로 그린다.
빛은 왼쪽 위, 외곽선은 검정 대신 그 재질의 가장 어두운 색 — 병사·좀비 도트와 같은 규칙이다.
실행: python3 squad/tools/folk-sheet.py [--preview 파일]
"""
import colorsys, math, pathlib, sys
from PIL import Image

HERE = pathlib.Path(__file__).resolve().parent.parent
SRC = HERE / 'assets/pix/native-actors/enemy-grunt-walk-8x1.png'
OUT = HERE / 'assets/pix/folk-walk.webp'
C, N = 64, 8
h = lambda s: tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))
ramp = lambda *a: [h(x) for x in a]          # 어두움 → 밝음 다섯 단계
SKIN = ramp('6B3F35', '9C634C', 'CF9270', 'EDBB94', 'FFDDB8')
SHOE = ramp('2A1D1E', '46302B', '654539', '86614B', 'A87F60')
BRASS = ramp('4A331D', '7A5628', 'AD8237', 'D9AF53', 'F6DC8C')
INK = h('3A2429')

FOLK = [
    dict(hair=ramp('3B211C', '5E3527', '85502F', 'AB703F', 'CF9558'), top=ramp('7D6A5C', 'AD9880', 'D8C6A6', 'F0E3C6', 'FFF8E4'),
         leg=ramp('26402F', '37593F', '4F7A52', '6E9B69', '93BD86'), style='bun', skirt=True, apron=True),
    dict(hair=ramp('5D5A60', '87858A', 'B3B0AF', 'D8D5CE', 'F4F1E8'), top=ramp('3A2A22', '5A4030', '7E5B40', 'A27C57', 'C5A077'),
         leg=ramp('272C3D', '39415A', '525D7B', '6F7C9B', '93A0BB'), style='cap', shirt=ramp('85796C', 'B1A48F', 'D8CCB2', 'EEE5CF', 'FFFAEA')),
    dict(hair=ramp('1C1820', '2E2731', '453B47', '625665', '85798A'), top=ramp('6E3F1C', '9C6024', 'C98832', 'E8AE4C', 'FFD27A'),
         leg=ramp('22303B', '324755', '486576', '638698', '87A9B8'), style='bob', scarf=ramp('24504F', '35706B', '4C958B', '70B7A8', '9AD6C4')),
]


class Cell:
    def __init__(self, im, ox, oy): self.im, self.ox, self.oy = im, ox, oy

    def px(self, x, y, c):
        x, y = int(x), int(y)
        if 0 <= x < C and 0 <= y < C: self.im.putpixel((self.ox + x, self.oy + y), (*c, 255))

    def part(self, inside, box, tone, r):
        """모양 하나: 가장자리는 어두운 색(빛 받는 쪽은 한 단계 밝게), 안쪽은 tone(0~1)을 네 단계로 나눈다."""
        x0, y0, x1, y1 = box
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                if not inside(x, y): continue
                left, up = inside(x - 1, y), inside(x, y - 1)
                if not (inside(x + 1, y) and inside(x, y + 1)): self.px(x, y, r[0])
                elif not (left and up): self.px(x, y, r[1])
                else: self.px(x, y, r[1 + min(3, max(0, int(tone(x, y) * 4)))])

    def ball(self, cx, cy, rx, ry, r, bias=0.0):
        f = lambda x, y: ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1
        self.part(f, (int(cx - rx) - 1, int(cy - ry) - 1, int(cx + rx) + 1, int(cy + ry) + 1),
                  lambda x, y: .56 + bias - .34 * (x + .5 - cx) / rx - .46 * (y + .5 - cy) / ry, r)

    def quad(self, y0, y1, l0, r0, l1, r1, r, bias=0.0):
        """위 폭 l0~r0, 아래 폭 l1~r1인 천 조각."""
        k = lambda y: (y - y0) / max(1, y1 - y0)
        f = lambda x, y: y0 <= y <= y1 and l0 + (l1 - l0) * k(y) <= x + .5 <= r0 + (r1 - r0) * k(y)
        mid = (l0 + r0) / 2; half = max(1, (r0 - l0) / 2)
        self.part(f, (int(min(l0, l1)) - 1, y0, int(max(r0, r1)) + 1, y1), lambda x, y: .62 + bias - .3 * (x + .5 - mid) / half - .22 * k(y), r)

    def limb(self, x0, y0, x1, y1, w, r):
        """굵기 w의 팔(끝이 둥근 막대)."""
        L = math.hypot(x1 - x0, y1 - y0) or 1
        def d(x, y):
            t = max(0, min(1, ((x + .5 - x0) * (x1 - x0) + (y + .5 - y0) * (y1 - y0)) / L ** 2))
            return math.hypot(x + .5 - x0 - t * (x1 - x0), y + .5 - y0 - t * (y1 - y0))
        self.part(lambda x, y: d(x, y) <= w, (int(min(x0, x1) - w) - 1, int(min(y0, y1) - w) - 1, int(max(x0, x1) + w) + 1, int(max(y0, y1) + w) + 1),
                  lambda x, y: .6 - .3 * (x + .5 - (x0 + x1) / 2) / w, r)


def legs(src, cell, f, leg, shoe):
    """걷는 좀비의 다리를 바지와 구두로 다시 칠한다. 밝기는 원본을 따라 앞뒤 다리가 구분된다."""
    foot = [max((y for y in range(C) if src.getpixel((f * C + x, y))[3]), default=0) for x in range(C)]
    for y in range(42, C):
        for x in range(24, 38):
            r, g, b, a = src.getpixel((f * C + x, y))
            if not a: continue
            v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)[2]
            near = max(foot[max(0, x - 2):x + 3])
            boot = y >= near - 6 and colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)[1] > .24
            cell.px(x, y, (shoe if boot else leg)[min(4, int(max(0, v - .16) / .115))])


def head(c, p, cx, y):
    hair, s = p['hair'], p['style']
    if s == 'bun': c.ball(cx + 1, y + 2.4, 4.6, 3.8, hair, .05)
    c.ball(cx, y + 11, 10.6, 9.6, hair)                             # 뒷머리
    if s == 'bob': c.quad(y + 11, y + 19, cx - 10, cx + 10, cx - 9, cx + 9, hair, -.12)
    c.ball(cx, y + 13.2, 8.4, 7.4, SKIN, .1)                        # 얼굴
    if s != 'cap':
        # 앞머리: 가르마에서 양옆으로 흘러내리는 한 덩어리. 끝만 가닥으로 갈라진다
        part, tips = cx - 2, (6, 5, 6, 4, 3, 2, 1, 1, 2, 3, 3, 4, 5, 4, 6, 7, 6, 8)
        for k, n in enumerate(tips):
            x = cx - 9 + k
            for q in range(y + 5, y + 7 + n):
                t = 3 - (q > y + 8) - (x > cx + 4) - (q >= y + 6 + n)
                c.px(x, q, hair[max(1, t)])
        for q in range(4): c.px(part + q // 2, y + 4 + q, hair[1])
        for k in range(6): c.px(cx - 7 + k, y + 5 - (1 < k), hair[4]); c.px(cx + 2 + k, y + 4 + (k > 3), hair[4 if k < 3 else 3])
    e = y + 14                                                      # 감긴 눈 — 홀려서 걷는다
    for sx in (-4, 3):
        x = cx + sx - (sx < 0)
        for k in range(4): c.px(x + k - (sx < 0), e + (k in (1, 2)), INK)
        if s == 'cap': c.px(x, e - 2, hair[3]); c.px(x + 1, e - 3, hair[3]); c.px(x + 2, e - 3, hair[2])
    blush = h('E79A84'); c.px(cx - 6, e + 3, blush); c.px(cx - 5, e + 3, blush); c.px(cx + 5, e + 3, blush); c.px(cx + 6, e + 3, blush)
    c.px(cx, e + 2, SKIN[1])
    if s == 'cap':
        for k in range(-4, 5): c.px(cx + k, e + 3 + (abs(k) > 2), hair[3 if k < 1 else 2]);
        for k in range(-3, 4): c.px(cx + k, e + 4, hair[2 if k < 1 else 1])
        cap = ramp('2E3A2F', '465843', '64795A', '859B75', 'A9BD96')
        c.ball(cx, y + 5.2, 11, 6, cap, .08)
        c.quad(y + 8, y + 10, cx - 11, cx + 9, cx - 9.5, cx + 7.5, cap, -.3)
        for k in (-9, 8):
            for j in range(4): c.px(cx + k, y + 11 + j, hair[3 if k < 0 else 2])
    else:
        for k in (-1, 0, 1): c.px(cx + k, e + 4, h('A8564B'))
    if s == 'bun':
        for k in range(-2, 4): c.px(cx + k, y + 5, h('C98F3A' if k < 2 else '9C6A2A'))


def lantern(c, x, y):
    for k in range(3): c.px(x, y + k, BRASS[1])
    c.quad(y + 3, y + 4, x - 1, x + 2, x - 3, x + 4, BRASS, .2)
    for j in range(6):
        for i in range(-3, 4):
            edge = abs(i) == 3
            c.px(x + i, y + 5 + j, BRASS[2 if i < 0 else 1] if edge else h(('FFF9DC', 'FFE99B', 'FFC95C', 'E79A3C')[min(3, abs(i) + (j in (0, 5)))]))
    for i in range(-3, 4): c.px(x + i, y + 11, BRASS[0])


def draw(src, im, row, p):
    for f in range(N):
        c = Cell(im, f * C, row * C)
        top = min(y for y in range(C) for x in range(24, 40) if src.getpixel((f * C + x, y))[3])
        y, cx = top + 1, 31
        sway = math.sin((f + .5) / N * 2 * math.pi)
        legs(src, c, f, p['leg'], SHOE)
        cloth, sleeve = p['top'], p.get('shirt', p['top'])
        c.limb(cx - 6.5, y + 22, cx - 9 - sway, y + 30, 2.6, sleeve); c.ball(cx - 9.2 - sway * 1.3, y + 32.4, 2.3, 2.3, SKIN, .05)   # 왼팔은 걸음 따라
        if p.get('skirt'):
            c.quad(y + 29, y + 44, cx - 6.5, cx + 6.5, cx - 9.5 - sway * .7, cx + 9.5 - sway * .7, p['leg'])
            for k, dx in enumerate((-5, 0, 4)):
                for j in range(5, 14): c.px(cx + dx * (1 + j * .025) - sway * .5, y + 29 + j, p['leg'][1 if k else 2])
        c.quad(y + 19, y + 32, cx - 6.5, cx + 6.5, cx - 6.8, cx + 6.8, cloth)                                    # 몸통
        if p.get('apron'):
            a = ramp('8E7A72', 'BFAE9C', 'E9DDC8', 'FAF3E2', 'FFFFFF')
            c.quad(y + 25, y + 40, cx - 4, cx + 4, cx - 5.5 - sway * .4, cx + 5.5 - sway * .4, a, .05)
            for k in range(-6, 7): c.px(cx + k, y + 27, h('B5714A'))
            for k in (0, 1, 2): c.px(cx + 1 + k, y + 34, a[1])
        if p.get('shirt'):
            for j in range(9): [c.px(cx + k, y + 20 + j, p['shirt'][3 if k < 1 else 2]) for k in range(-2 + j // 4, 3 - j // 4)]   # 조끼 사이 셔츠
            for j in (30, 31): c.px(cx, y + j, cloth[0])
            c.px(cx + 1, y + 26, BRASS[3]); c.px(cx + 1, y + 29, BRASS[3])
        if p.get('scarf'):
            c.quad(y + 18, y + 22, cx - 6, cx + 6, cx - 5, cx + 5, p['scarf'], .1); c.quad(y + 22, y + 28, cx + 1, cx + 5, cx + 2 - sway * .5, cx + 5 - sway * .5, p['scarf'])
            for k in range(-4, 5): c.px(cx + k, y + 30, cloth[1])
        hx, hy = cx + 12, y + 27 + round(.5 * sway)                                                             # 등불 든 팔
        c.limb(cx + 6.5, y + 22, hx - 1.5, hy, 2.5, sleeve); c.ball(hx, hy, 2.3, 2.3, SKIN)
        lantern(c, hx, hy + 1)
        head(c, p, cx, y)


def main():
    src = Image.open(SRC).convert('RGBA')
    im = Image.new('RGBA', (C * N, C * len(FOLK)), (0, 0, 0, 0))
    for i, p in enumerate(FOLK): draw(src, im, i, p)
    im.save(OUT, lossless=True, quality=100, method=6, exact=False)
    print(OUT.relative_to(HERE), im.size, OUT.stat().st_size, 'bytes')
    if '--preview' in sys.argv:
        o = Image.new('RGBA', im.size, (82, 72, 88, 255)); o.alpha_composite(im)
        o.resize((im.width * 3, im.height * 3), 0).save(sys.argv[sys.argv.index('--preview') + 1])


main()
