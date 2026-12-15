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
 if v>=3:place('stairs.webp',846,1150,800,650)
 if v>1:place(f'paths{v}.webp',0,1000,2765,1843)
 if v>=3:place('road.webp',0,0,*base.size)
 place(('wood' if v<3 else 'stone')+'Trail.webp',190,950,900,1750)
 if v<3:
  yy,xx=np.ogrid[:2843,:2765]
  if v==1:field=(yy-1500+np.sin(xx*.011)*27)/235
  else:field=np.maximum.reduce([(yy-2550+np.sin(xx*.012)*33)/180,(xx-985+np.cos(yy*.015)*35)/130,(307-xx+np.sin(yy*.02)*21)/160])
  field=np.maximum(field,(1000-yy+np.cos(xx*.012)*26)/220)*np.clip((yy-620)/120,0,1)
  haze=I.new('RGBA',base.size,(33,9,80));haze.putalpha(I.fromarray((np.clip(field,0,1)*167).astype('uint8')));haze.save(f'haze{v}.webp',lossless=True);place(f'haze{v}.webp',0,0,*base.size)
  def fx(n,x,y,z):
   a=I.open(n+'.png');h=round(a.height*z/a.width);place(n+'.png',x-z//2,y-h,z,h)
  for r in [('crack',461,907,360),('mist',717,924,420),('blightPine',1054,1045,385),('thorn',222,1005,373)]:fx(*r)
  if v==1:
   for r in [('ridge',897,1667,518),('blightPine',362,1758,528),('bare',777,1835,414),('thorn',1002,1836,371),('crack',503,1873,561),('mist',763,1827,827)]:fx(*r)
  else:
   for r in [('thorn',1111,1512,293),('ridge',1085,1742,241),('mist',1101,1865,319),('bare',196,2055,305),('crack',221,2271,271),('blightPine',357,2710,418),('thorn',968,2763,416),('crack',678,2800,624),('mist',584,2850,912)]:fx(*r)
 def decor(n,x,y,z):
  a=I.open(n+'.png');q.append((y,x,n,z,round(a.height*z/a.width)))
 if v==1:
  items=[('bench',381,1226,208),('cargo',476,1255,70),('timber',327,1304,104),('tank',899,1205,120),('cook',866,1325,155),('radio',747,1314,58),('sand',362,1365,76),('lantern',448,1366,31),('rope',836,1374,110),('wash',527,1145,96),('barrels',280,1243,61),('fence',965,1318,96)]
 else:
  items=[('bench',298,1273,153),('cargo',383,1290,54),('radio',794,1316,58),('lantern',459,1370,32),('rope',841,1373,106),('flower',664,1355,61),('wash',695,2410,85),('veg',539,2467,98),('lantern',654,2491,26),('seat',859,2574,78),('cart',705,1755,128),('seat',742,1806,77),('lantern',626,1833,29),('flower',528,1771,67),('sand',498,2572,111)]
  if v==2:items.extend([('clinic',772,2341,145),('cook',1014,2492,113),('rope',675,2596,90),('sand',969,2585,85)])
  else:items.extend([('bike',1066,1896,71),('post',1159,1877,38),('bins',2142,2406,61),('truck',2018,2343,114),('power',2448,2268,144),('store',1192,1811,147),('stop',1565,2420,133),('clinic',772,2341,145),('flower',1465,1924,87),('post',1310,1906,46),('veg',1157,2537,104)])
 for r in items:decor(*r)
 for n,x,y,z,h in json.load(open(f'V{v}.json')):
  if n in ['shadow','light','fire'] or v<3 and n.startswith('npc'):continue
  if v<3 and n in ["pine","cherry","rock"] and (y>2400 or y<1400 and x<550):continue
  if x>2040 and 2140<y<2410 and n in ['rock','cherry','pine','lamp']:continue
  if y<1400 and n in ['red','rock','pine','cherry','lamp']:continue
  if 1450<y<2260 and x<1030:continue
  if y>2240 and x<1100 and n in ['pine','cherry','rock','apt']:continue
  if n=='blue' and y>2300:x=605
  if n=='red' and y>2300:x=1020;y=2534
  if n=='hq':z=295;h=295
  if n=='container' and y<1400:n='shed';h=205
  if v==1 and y>1450:continue
  if v==2 and x>1200:continue
  if v==4 and n in ['garden','blue','apt','red'] and [x,y] not in [r[1:3] for r in json.load(open('V3.json'))]:continue
  if n=='lamp' and x<1400 and y<1750:continue
  q.append((y,x,n,z,h))
 if v>=2:q.append((1191,385,'relay',162,150))
 if False:q.extend([(1240,409,'container',206,150),(1365,330,'van',129,81),(1346,887,'fence',115,55)])
 x,y=[(631,1394),(765,2510),(1499,1819),(1499,1819)][min(v-1,3)]
 if v<3:q.extend([(y-12,x+100,'npc0',24,37),(y-4,x+130,'npc1',24,36),(y-33,x-102,'npc2',24,36)])
 q.append((y,x,'fire',139,100))
 for y,x,n,z,h in sorted(q):
  place('shadow.png',x-int(z*.85),y-int(z*.32),int(z*1.5),int(z*.43))
  if n=='fire':place('light.png',x-165,y-139,330,200)
  place(n+'.png',x-z//2,y-h,z,h)
 w.convert('RGB').save('world%d.webp'%v,quality=93);w.crop((190,950,1090,2700)).resize((450,875),1).convert('RGB').save('trail%d.jpg'%v,quality=96)
 json.dump(ops,open('stage%d.json'%v,'w'))
 x,y=[(640,1060),(640,2043),(840,1510),(1920,2043)][v-1]
 out.paste(w.crop((x-450,y-800,x+450,y+800)).resize((360,640),1),((v-1)*360,0))
 b=io.BytesIO();w.convert('RGB').save(b,'WEBP',quality=82);imgs.append('data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode())
out.save('stages.jpg',quality=94)
html=open('preview.py').read().split('"""')[1]+json.dumps(imgs)+open('preview.py').read().split('"""')[3]
html=html.replace('720,innerHeight/1280','900,innerHeight/1600').replace('map.style.width=', 'if(stage<3){s=Math.max(innerWidth/900,innerHeight/1940);a=innerWidth/s/2;b=innerHeight/s/2;if(b>1421){s=innerHeight/2843;b=1421.5;a=innerWidth/s/2}x=640;y=stage==1?Math.max(b,1060):Math.min(2843-b,Math.max(b,1060,y))}map.style.width=').replace('stage=i;', 'stage=i;drag=null;z=1;x=i<3?640:1480;y=i<3?1060:1710;[...bar.children].slice(4,6).forEach(el=>el.hidden=i<3);').replace('x=1480;y=1710;z=1','x=1480;y=stage<3?1060:1710;z=1').replace('change(4)','change(1)').replace('inset:0;','inset:0;max-width:62vh;margin:auto;').replace('innerWidth','view.clientWidth')
open('../VD04.html','w').write(html)
