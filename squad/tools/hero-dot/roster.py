"""Roster review board: canon vs mapped dot for several heroes on one sheet, plus a
rear-advance GIF of all of them at 10 fps. Used for heroes whose hero.json trims the
per-hero boards (reviewBoards).

    python3 roster.py mungchi,fox,nabi [outdir]
"""
import sys, json
sys.path.insert(0, str(__import__('pathlib').Path(__file__).resolve().parent))
import core, review
from PIL import Image
from review import fit_height, label
IDS = sys.argv[1].split(',')
OUT = sys.argv[2] if len(sys.argv) > 2 else str(core.REPO / 'squad/art-concepts/bg3-sd-roster-v2/engine-pilots/hero-dot/roster')
import os; os.makedirs(OUT, exist_ok=True)
H=200; BG=(78,96,84,255)
def dotH(rows,pal):
    im=core.image(rows,pal); im=im.crop(im.getbbox())
    s=max(1,H//im.height)
    im=im.resize((im.width*s,im.height*s),Image.NEAREST)
    return im
rows=[];gif=[]
for i in IDS:
    cfg=core.load_config(i); art=core.load_art(i); pal=art.PALETTE
    v=art.views(); r=art.rear()
    cells,rf=core.rear_cells(cfg)
    up=cfg['map']['upFrame']
    tiles=[fit_height(core.canon_image(cfg,'frontNeutral'),H),dotH(v['neutral']['rows'],pal),
           fit_height(core.canon_image(cfg,'frontAction'),H),dotH(v['down']['rows'],pal),
           fit_height(cells[up-1],H),dotH(v['up']['rows'],pal)]
    W=120+sum(t.width+14 for t in tiles)
    row=Image.new('RGBA',(W,H+40),(30,30,30,255))
    label(row,f"{cfg['name']} ({i})",(8,8),20); label(row,cfg['action'],(8,40),14)
    x=120
    for k,t in enumerate(tiles):
        bgc=BG if k%2 else (52,62,56,255)
        b=Image.new('RGBA',(t.width+8,H+8),bgc); b.alpha_composite(t,(4,4+H-t.height)); row.alpha_composite(b,(x,16)); x+=t.width+14
    rows.append(row)
    gif.append((cfg['name'],[core.image(r[n-1]['rows'],pal,3) for n in rf['playbackOrder']]))
W=max(r.width for r in rows)
hdr=36
sheet=Image.new('RGBA',(W,hdr+sum(r.height for r in rows)),(30,30,30,255))
label(sheet,'정본 기본정면 → 도트 | 정본 공격정면 → 도트(DOWN) | 정본 후면 → 도트(UP)   · 도트는 64px 매핑을 정수배 확대',(8,8),16)
y=hdr
for r in rows: sheet.alpha_composite(r,(0,y)); y+=r.height
sheet.convert('RGB').save(OUT+'/roster-canon-vs-dot.png')
# rear walk gif 5x2
C=192; frames=[]
for f in range(8):
    im=Image.new('RGB',(5*C,2*(C+24)),(78,96,84))
    for k,(nm,fr) in enumerate(gif):
        x,y=(k%5)*C,(k//5)*(C+24)
        im.paste(fr[f],(x,y+24),fr[f]); label(im,nm,(x+6,y+2),16)
    frames.append(im)
frames[0].save(OUT+'/roster-rear-10fps.gif',save_all=True,append_images=frames[1:],duration=100,loop=0)
print('ok')
