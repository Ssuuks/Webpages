# BT-V sq100 — 6륜 장갑차(100명) 전투 시트를 도트로 직접 그린다(AA 없음, 알파 0/255).
# 왜: BT-S05 시트(sq100-s05-hd2-r01)는 승인 원화(v13/allies/sq100/ap2-representative-v01.png)를 44px로 줄이며
#     바퀴 여섯 개가 검은 덩어리로 뭉치고 포신이 꼭대기 뿔처럼 남아, 실기에서 예전 전차처럼 보였다(2026-12-16 사용자 지적).
# 무엇: 승인 원화의 시점(뒤 + 오른쪽 옆) · 색(올리브 차체, 금색 테두리·바퀴 허브, 붉은 후미등)을 따르고,
#     44px 칸에서 오른쪽 바퀴 세 개와 왼쪽 뒷바퀴가 따로 보이게, 포신은 오른쪽 위(총구 불꽃 자리 art.js muzzles)로 그린다.
# 약속: 기존 제품 시트와 같은 6칸 44x44, 접지 (22,44), walk 0~3(바퀴 회전 + 차체 1px 흔들림) · idle 4~5.
#     외곽선은 아틀라스가 덧그린다(atlas.js hdSteps).
# 실행: python3 make-sq100-apc.py sq100-btv-hd2-r02.png
import sys, math
from PIL import Image, ImageDraw
P = {
 'o':(43,29,46),     # outline (art.js OUT)
 'k':(30,26,24),     # deep line
 'O1':(58,70,32),'O2':(86,102,44),'O3':(116,134,58),'O4':(148,166,80),
 'G1':(140,98,26),'G2':(206,156,44),'G3':(246,206,96),
 'T1':(34,32,40),'T2':(60,58,68),'T3':(92,90,102),
 'R1':(200,36,28),'R2':(255,120,96),
}
NAMES=list(P); IDX={n:i+1 for i,n in enumerate(NAMES)}
W=H=44
def blank(): return Image.new('P',(W,H),0)
def pal_img(im):
  flat=[0,0,0]
  for n in NAMES: flat+=list(P[n])
  im.putpalette(flat+[0]*(768-len(flat)))
  return im
def poly(d,pts,c): d.polygon(pts,fill=IDX[c])
def rect(d,x0,y0,x1,y1,c): d.rectangle([x0,y0,x1,y1],fill=IDX[c])
def ell(d,cx,cy,rx,ry,c): d.ellipse([cx-rx,cy-ry,cx+rx,cy+ry],fill=IDX[c])
def px(d,x,y,c): d.point((x,y),fill=IDX[c])
def line(d,pts,c,w=1): d.line(pts,fill=IDX[c],width=w)

def wheel(d,cx,cy,r,ph,far=False):
  ell(d,cx,cy,r,r,'k')
  ell(d,cx,cy,r-1,r-1,'T2' if not far else 'T1')
  # tread notches on rim, rotate with phase
  n=8
  for i in range(n):
    a=(i/n+ph/16)*2*math.pi
    x=cx+round((r-1)*math.cos(a)); y=cy+round((r-1)*math.sin(a))
    px(d,x,y,'T1')
  # rim light upper-left
  for a in (200,225,250):
    t=math.radians(a); px(d,cx+round((r-1)*math.cos(t)),cy+round((r-1)*math.sin(t)),'T3')
  hr=max(1,r-3)
  ell(d,cx,cy,hr,hr,'G1')
  if hr>=2: ell(d,cx,cy,hr-1,hr-1,'G2')
  if hr>=3: px(d,cx-1,cy-1,'G3')
  px(d,cx,cy,'k')
  # rotating bolt glint
  a=(ph/4)*2*math.pi
  px(d,cx+round(hr*0.9*math.cos(a)),cy+round(hr*0.9*math.sin(a)),'G3')

def frame(ph, bob):
  im=blank(); d=ImageDraw.Draw(im)
  b=bob
  # far-side (left) rear wheel peeking under the back
  wheel(d,6,38,4,ph,far=True)
  # ---- hull side face (right side), long, rising to the front
  side=[(13,18+b),(39,14+b),(42,17+b),(42,30+b),(13,34+b)]
  poly(d,side,'O2')
  poly(d,[(13,18+b),(40,14+b),(41,16+b),(14,20+b)],'O3')     # upper bevel light
  poly(d,[(13,30+b),(42,26+b),(42,30+b),(13,34+b)],'O1')     # lower shade
  # ---- rear face (towards camera)
  rect(d,2,17+b,13,35+b,'O2')
  rect(d,2,17+b,13,18+b,'O3')
  rect(d,4,21+b,11,31+b,'O1')                    # rear door
  rect(d,5,22+b,10,30+b,'O2')
  for (x,y) in ((5,22),(10,22),(5,30),(10,30)): px(d,x,y+b,'G2')
  rect(d,6,26+b,9,27+b,'G2'); px(d,6,26+b,'G3')  # handle
  rect(d,2,22+b,3,25+b,'R1'); px(d,2,22+b,'R2')  # tail lights
  rect(d,12,22+b,13,25+b,'R1'); px(d,12,22+b,'R2')
  rect(d,1,33+b,14,35+b,'G2'); rect(d,1,35+b,14,36+b,'G1')   # rear bumper
  rect(d,2,33+b,13,33+b,'G3')
  line(d,[(13,18+b),(13,34+b)],'k')               # corner edge
  # ---- top deck
  poly(d,[(2,17+b),(13,17+b),(39,13+b),(34,11+b),(8,13+b)],'O4')
  # gold armour blocks along rear-top edge and side-top edge
  for x in (3,8): rect(d,x,15+b,x+3,16+b,'G2'); px(d,x,15+b,'G3')
  for i,x in enumerate((15,22,29)):
    y=16-round(i*1.3)
    rect(d,x,y+b,x+4,y+1+b,'G2'); px(d,x,y+b,'G3')
  # ---- gold side band with wheel arches
  for x in range(13,43):
    y=29-round((x-13)*4/30)
    px(d,x,y+b,'G2'); px(d,x,y+1+b,'G1')
  # winged star emblem
  ex,ey=31,21+b
  px(d,ex,ey,'G3'); px(d,ex-1,ey,'G2'); px(d,ex+1,ey,'G2'); px(d,ex,ey-1,'G2'); px(d,ex,ey+1,'G2')
  line(d,[(ex-4,ey-1),(ex-2,ey)],'G2'); line(d,[(ex+2,ey),(ex+4,ey-1)],'G2')
  # side vent
  rect(d,37,19+b,40,19+b,'G2')
  # ---- right side wheels (3, on the ground)
  for i,(cx,cy,r) in enumerate(((17,37,6),(27,36,6),(37,35,5))):
    wheel(d,cx,cy,r,ph+i*2)
  # ---- turret
  poly(d,[(17,13+b),(31,11+b),(31,6+b),(27,4+b),(19,5+b),(16,8+b)],'O2')
  poly(d,[(16,8+b),(19,5+b),(27,4+b),(31,6+b),(28,8+b),(18,9+b)],'O4')   # turret top
  rect(d,17,9+b,26,12+b,'O3')                        # turret rear face
  rect(d,19,10+b,23,11+b,'G2'); px(d,19,10+b,'G3')   # gold viewport
  line(d,[(26,9+b),(26,12+b)],'k')
  ell(d,22,4+b,2,1,'G2'); px(d,21,3+b,'G3')          # hatch dome
  # barrel up-right to muzzle (38,7)
  line(d,[(29,9+b),(36,6+b)],'T2',2)
  line(d,[(29,8+b),(36,5+b)],'T3',1)
  rect(d,36,4+b,39,7+b,'k'); rect(d,37,5+b,39,6+b,'T2'); px(d,39,5+b,'T3')
  return im

def outline(im):
  a=im.load(); w,h=im.size; o=IDX['o']
  out=im.copy(); b=out.load()
  for y in range(h):
    for x in range(w):
      if a[x,y]==0:
        for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
          X,Y=x+dx,y+dy
          if 0<=X<w and 0<=Y<h and a[X,Y]!=0: b[x,y]=o; break
  return out

def sheet():
  # walk 0..3 (wheel phase 0..3, hull bob on 1,3), idle 4,5
  specs=[(0,0),(1,-1),(2,0),(3,-1),(0,0),(0,1)]
  s=Image.new('P',(W*6,H),0)
  for i,(ph,bob) in enumerate(specs):
    s.paste(frame(ph,bob),(i*W,0))
  return pal_img(s)

if __name__=='__main__':
  s=sheet(); im=s.convert('RGBA'); a=im.load(); r=s.load()
  for y in range(im.height):
    for x in range(im.width):
      if r[x,y]==0: a[x,y]=(0,0,0,0)
  im.save(sys.argv[1], optimize=True)
