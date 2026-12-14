from PIL import Image as I,ImageDraw as D,ImageFilter as F,ImageOps as O
import json,io,base64
from scipy.interpolate import CubicSpline
import numpy as np
base=I.open('base.webp').convert('RGBA')
a=I.open('steps.png').convert('RGBA').resize((800,650),1);m=I.new('L',a.size);D.Draw(m).polygon([(36,110),(325,17),(760,442),(740,595),(439,595),(55,222)],255);a.putalpha(m.filter(F.GaussianBlur(15)));a.save('stairs.webp',lossless=True)
t=I.open('ground.png');line=np.array([(2380,2843),(2090,2740),(1790,2643),(1700,2560),(1800,2460),(1885,2380),(1820,2290),(1715,2241),(1900,2305),(2110,2290)])
def path(p):return list(map(tuple,CubicSpline(range(len(p)),p)(np.linspace(0,len(p)-1,250)).astype(int)))
def layer(name,pts,width,src):
 g=I.new('RGBA',base.size);mask=I.new('L',base.size);d=D.Draw(mask)
 for p in pts:d.line(path(p),245,width)
 for x in range(0,2765,src.width):
  for y in range(0,2843,src.height):g.paste(src,(x,y))
 g.putalpha(mask.filter(F.GaussianBlur(9 if name=='dirt' else 3)));g.save(name+'.webp',lossless=True)
layer('dirt',[[(346,1220),(480,1275),(625,1332),(784,1306),(965,1287)]],70,t.crop((15,15,600,600)))
layer('road',[line[:8],line[6:]],102,t.crop((10,644,610,1244)))
out=I.new('RGB',(1440,640));imgs=[]
for v in range(1,5):
 w=base.copy();q=[];ops=[]
 def place(n,x,y,z,h):
  a=I.open(n).convert('RGBA').resize((z,h),1);w.alpha_composite(a,(x,y));ops.append([n,x,y,z,h])
 place('stairs.webp',846,1150,800,650);place('dirt.webp',0,0,*base.size)
 if v>1:place(f'paths{v}.webp',0,1000,2765,1843)
 if v>=3:place('road.webp',0,0,*base.size)
 for n,x,y,z,h in json.load(open(f'V{v}.json')):
  if n in ['shadow','light','fire'] or v<3 and n.startswith('npc'):continue
  if v<3 and n in ["pine","cherry","rock"] and (y>2400 or y<1400 and x<550):continue
  if n=="red" and y<1400:x=400
  if v==1 and y>1450:continue
  if v==2 and x>1200:continue
  if v==4 and n in ['garden','blue','apt','red'] and [x,y] not in [r[1:3] for r in json.load(open('V3.json'))]:continue
  if n=='lamp' and x<1400 and y<1750:continue
  q.append((y,x,n,z,h))
 if v>=2:q.append((1191,385,'relay',162,150))
 if v==1:q.extend([(1240,409,'container',206,150),(1365,330,'van',129,81),(1346,887,'fence',115,55)])
 x,y=[(572,1377),(820,2540),(1499,1819),(1499,1819)][min(v-1,3)]
 if v<3:q.extend([(y-12,x+100,'npc0',24,37),(y-4,x+130,'npc1',24,36),(y-33,x-102,'npc2',24,36)])
 q.append((y,x,'fire',139,100))
 for y,x,n,z,h in sorted(q):
  place('shadow.png',x-int(z*.85),y-int(z*.32),int(z*1.5),int(z*.43))
  if n=='fire':place('light.png',x-165,y-139,330,200)
  place(n+'.png',x-z//2,y-h,z,h)
 json.dump(ops,open('stage%d.json'%v,'w'))
 x,y=[(640,1060),(640,2043),(1160,1510),(1820,2043)][v-1]
 out.paste(w.crop((x-450,y-800,x+450,y+800)).resize((360,640),1),((v-1)*360,0))
 b=io.BytesIO();w.convert('RGB').save(b,'WEBP',quality=82);imgs.append('data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode())
out.save('stages.jpg',quality=94)
html=open('preview.py').read().split('"""')[1]+json.dumps(imgs)+open('preview.py').read().split('"""')[3]
html=html.replace('720,innerHeight/1280','900,innerHeight/1600').replace('map.style.width=', 'if(stage<3){s=innerWidth/900;a=450;b=innerHeight/s/2;if(b>1421){s=innerHeight/2843;b=1421.5;a=innerWidth/s/2}x=640;y=stage==1?Math.max(b,1060):Math.min(2843-b,Math.max(b,1060,y))}map.style.width=').replace('stage=i;', 'stage=i;drag=null;z=1;x=i<3?640:1480;y=i<3?1060:1710;[...bar.children].slice(4,6).forEach(el=>el.hidden=i<3);').replace('x=1480;y=1710;z=1','x=1480;y=stage<3?1060:1710;z=1').replace('change(4)','change(1)').replace('inset:0;','inset:0;max-width:62vh;margin:auto;').replace('innerWidth','view.clientWidth')
open('../VD03.html','w').write(html)
