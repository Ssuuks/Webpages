import sys
from PIL import Image, ImageDraw
from collections import Counter
OUT=(43,29,46,255)
def load(p): return Image.open(p).convert('RGBA')
def outline(im):
  w,h=im.size; o=Image.new('RGBA',(w+2,h+2),(0,0,0,0)); o.alpha_composite(im,(1,1)); a=o.load(); b=o.copy(); bb=b.load()
  for y in range(h+2):
    for x in range(w+2):
      if a[x,y][3]==0 and any(0<=x+dx<w+2 and 0<=y+dy<h+2 and a[x+dx,y+dy][3] for dx,dy in((1,0),(-1,0),(0,1),(0,-1))): bb[x,y]=OUT
  return b
def low(im):
  w,h=im.size; o=Image.new('RGBA',(w//2,h//2),(0,0,0,0)); a=im.load(); q=o.load()
  for y in range(h//2):
    for x in range(w//2):
      c=[a[2*x+i,2*y+j] for i in (0,1) for j in (0,1)]; nz=[v for v in c if v[3]]
      if len(nz)>=2: q[x,y]=Counter(nz).most_common(1)[0][0]
  return o
def cells(sheet,n=6):
  w=sheet.width//n; return [sheet.crop((i*w,0,i*w+w,sheet.height)) for i in range(n)]
BG=(196,186,156,255)
def show(im,k):
  b=Image.new('RGBA',im.size,BG); b.alpha_composite(im); return b.resize((im.width*k,im.height*k),Image.NEAREST)
def row(ims,gap=6,bg=(52,48,56,255)):
  w=sum(i.width for i in ims)+gap*(len(ims)+1); h=max(i.height for i in ims)+gap*2
  r=Image.new('RGBA',(w,h),bg); x=gap
  for i in ims: r.alpha_composite(i,(x,gap+(h-2*gap-i.height)//2)); x+=i.width+gap
  return r
def col(rs,gap=6,bg=(52,48,56,255)):
  w=max(r.width for r in rs); h=sum(r.height for r in rs)+gap*(len(rs)-1)
  c=Image.new('RGBA',(w,h),bg); y=0
  for r in rs: c.alpha_composite(r,(0,y)); y+=r.height+gap
  return c
def label(im,t):
  o=Image.new('RGBA',(im.width,im.height+16),(52,48,56,255)); o.alpha_composite(im,(0,16)); ImageDraw.Draw(o).text((4,2),t,fill=(240,230,200,255)); return o
A='art-concepts/remaster/v13/allies/'
mode=sys.argv[1]
if mode=='sq100':
  ap=load(A+'sq100/ap2-representative-v01.png').resize((330,220))
  old=cells(load('art-concepts/remaster/batches/BT-ART-01/ap2/s05/product/sq100-s05-hd2-r01.png'))
  new=cells(load('art-concepts/remaster/batches/BT-V/sq100/sq100-btv-hd2-r02.png'))
  rs=[label(row([ap]),'approved original (v13 ap2-representative-v01)'),
      label(row([show(outline(c),4) for c in old[:4]]),'before: BT-S05 sq100-s05-hd2-r01, HD x4 (walk 0-3)'),
      label(row([show(outline(c),4) for c in new[:4]]),'after: BT-V sq100-btv-hd2-r02, HD x4 (walk 0-3)'),
      label(row([show(outline(c),4) for c in new[4:]]+[show(outline(low(c)),8) for c in new[:2]]),'after: idle 4-5 HD x4 | low quality 1x cells x8'),
      label(row([show(outline(c),1) for c in old]+[show(outline(c),1) for c in new]+[show(outline(low(c)),1) for c in new]),'actual size: before HD | after HD | after low')]
  col(rs).convert('RGB').save(sys.argv[2])
else:
  rs=[]
  for t in ('soldier','sq10','sq100','sq1000'):
    ap=load(A+f'{t}/ap2-representative-v01.png').resize((240,160))
    c=cells(load(f'assets/battle-art/hd/battle.ally.{t}.default.png'))
    k=max(1,160//c[0].height)
    rs.append(label(row([ap,show(outline(c[0]),k),show(outline(c[1]),k),show(outline(low(c[0])),k*2)]),f'{t}: approved | product HD walk0, walk1 | low 1x'))
  col(rs).convert('RGB').save(sys.argv[2])
