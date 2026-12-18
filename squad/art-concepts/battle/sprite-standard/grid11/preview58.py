"""58px display samples. Only the preview draws muzzle effects."""
from PIL import Image, ImageDraw
from pixels import draw, heroes

groups = [('nabi','mungchi','bori','penguin','cat','fox'),
          ('sprite','newt','puppy','eutteum','click')]
assert sorted(sum(groups, ())) == sorted(heroes)
height = 58
width = round(18 * height / 22)
anchor = round(21 * height / 22)


def frame(names, j):
    board = Image.new('RGB', (360, 228), '#b7c4cb')
    pen = ImageDraw.Draw(board)
    pen.rectangle((0, 70, 359, 139), fill='#95a5b4')
    pen.rectangle((0, 140, 359, 227), fill='#554054')
    for y in range(140 + j * 4, 228, 32):
        pen.line((0, y, 359, y), fill='#60495b')
    for i, name in enumerate(names):
        x = 180 + 60*i - 30*(len(names)-1)
        for sole, pose in [(62, ('base', None, None)), (132, ('DOWN', None, None)),
                           (217, ('UP', j, j))]:
            im, muzzle, _ = draw(name, *pose)
            left, top = x - width//2, sole - anchor
            tile = im.resize((width, height), Image.Resampling.NEAREST)
            assert tile.getbbox()[3] == anchor
            if pose[0] == 'UP':
                pen.ellipse((x-12, sole-4, x+12, sole+2), fill='#382838')
            board.paste(tile, (left, top), tile)
            if muzzle:
                u = left + round((muzzle[0]+.5)*width/18)
                v = top + round(muzzle[1]*height/22)
                if name == 'cat':
                    pen.line((u,v-12,u,v-5),fill='#edc196',width=2)
                    pen.polygon([(u,v-15),(u-2,v-11),(u+2,v-11)],fill='#ffefd6')
                else:
                    pen.polygon([(u,v-14),(u+2,v-7),(u+6,v-8),(u+2,v-3),
                                 (u,v),(u-2,v-3),(u-6,v-8),(u-2,v-7)],fill='#ffad39')
                    pen.line((u,v-9,u,v-2),fill='#fff9cc',width=2)
    return board


for names, key in zip(groups, ('a', 'b')):
    frames = [frame(names, j) for j in range(8)]
    path = f'preview58-{key}.gif'
    frames[0].save(path, save_all=True, append_images=frames[1:], duration=100, loop=0)
    with Image.open(path) as gif:
        assert gif.n_frames == 8
        for j, original in enumerate(frames):
            gif.seek(j)
            assert gif.convert('RGB').tobytes() == original.tobytes()
