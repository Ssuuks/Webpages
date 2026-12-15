from PIL import Image as I,ImageDraw as D,ImageFilter as F,ImageOps as O,ImageEnhance as E
import json,random,numpy as np
S={}
for m,names in enumerate(['hq home garage tent container van apt market hall','pine cherry rock wall gate fence fire lamp people']):
 sheet=I.open('raw/'+['homes','props'][m]+'.png').convert('RGBA')
 for j,n in enumerate(names.split()):
  x=j%3*418;y=[0,450,805][j//3];a=sheet.crop((x,y,x+418,[450,805,1254][j//3]))
  b=a.getchannel('A').point(lambda k:255 if k>42 else 0).getbbox();a=a.crop(b);S[n]=a
for n,a in list(S.items()):
 if n=='gate':
  for k in range(2):S['gate'+str(k)]=a.crop((k*a.width//2,0,(k+1)*a.width//2,a.height))
for k,(x1,x2) in enumerate([(0,115),(115,225),(225,350)]):
 a=S['people'];S['npc'+str(k)]=a.crop((x1,0,min(a.width,x2),a.height))
Y,X=np.mgrid[-1:1:200j,-1:1:400j]
for n,c in [('shadow',(23,17,46,185)),('light',(255,145,39,135))]:
 a=I.new('RGBA',(400,200),c);a.putalpha(I.fromarray((c[3]*np.maximum(0,1-X*X-Y*Y)**2).astype('uint8')));S[n]=a
for n,a in S.items():a.save('vd/'+n+'.png')
T=I.open('raw/ground.png').convert('RGB')
def tex(x,y,w,h):return E.Color(T.crop((x,y,x+596,y+596)).resize((w,h))).enhance(.61)
def repeat(a):
 b=I.new('RGB',(1800,2520))
 for y in range(720,2520,a.height):
  for x in range(0,1800,a.width):b.paste(O.flip(a) if x//a.width%2 else a,(x,y))
 return b
for v in [4,3,2,1]:
 random.seed(41); w=I.open('vd/world.png').convert('RGBA');q=[];log=[]
 l=[0,400,240,140,70][v];bottom=[0,1730,1870,1980,2100][v];top=[0,1090,960,870,790][v]
 g=I.new('RGBA',w.size);mask=I.new('L',w.size);d=D.Draw(mask)
 d.rounded_rectangle((l,top,1800-l,bottom),135,255)
 g.paste(repeat(tex(642 if v>=3 else 12,12,290,170)),mask=mask.filter(F.GaussianBlur(24)))
 mask=I.new('L',w.size);d=D.Draw(mask);r=93 if v>=3 else 69
 d.rectangle((900-r,1180,900+r,2520),255);d.rounded_rectangle((l+65,1450,1735-l,1580),45,255)
 if v>=3:
  for x in (425,1375):d.rectangle((x-44,1040,x+44,1520),255)
  d.rounded_rectangle((280,1850,1520,1940),45,255)
 g.paste(repeat(tex(10,640 if v>=3 else 12,500,350)),mask=mask.filter(F.GaussianBlur(1 if v>=3 else 18)))
 if v>=2:
  a=tex(644,641,580,320);b=I.new('L',a.size);D.Draw(b).ellipse((1,1,578,318),255,outline=160,width=6);g.paste(a,(610,1360),b.filter(F.GaussianBlur(1)))
 if v>=3:
  for x in [815,985]:D.Draw(g).line((x,bottom,x,2520),(235,198,145,255),4)
 g.save('vd/GROUND%d.png'%v);w.alpha_composite(g)
 def add(n,x,y,z,h=0):q.append((y,x,n,z,h))
 for x in range(30,1900,172):add('pine',x,top+random.randint(-35,40),random.randint(225,340))
 for yy in range(810,top-40,125):
  for x in range(0,1890,150):add('pine' if random.random()<.85 else 'cherry',x,yy+random.randint(-36,36),random.randint(235,340))
 if v>=3:
  for x in [815,985]:
   D.Draw(g).line((x,1676,x,2520),(230,192,136,235),4)
  for y in range(1720,2520,78):D.Draw(g).line((900,y,900,y+33),(241,218,169,223),5)
  g.save('vd/GROUND%d.png'%v);w=I.open('vd/world.png').convert('RGBA');w.alpha_composite(g)
 add("wall" if v>=3 else "fence",900,top+76,228,88)
 for sign in [-1,1]:
  def side(x):return 900+sign*(900-x)
  for y in range(855,2260,146):
   for x in range(15,l+35,165):
    if y>2080 and x<160:continue
    add(random.choice(['pine','pine','pine','cherry','rock']),side(x+random.randint(-45,45)),y+random.randint(-24,24),random.randint(220,349))
  for yy in range(top+115,bottom-46,63):add("fence" if v<3 else "wall",side(l+10),yy,61,93 if v>=3 else 69)
  if v<=2:
   for xx,yy in [(310,940),(610,895),(780,842),(460,842),(95,840)]:add("pine",side(xx),yy,286)
  if v==2:add("pine",side(410),1730,195)
  if v>=3:add("rock",side(718),1438,93)
  for y in range(top+68,bottom,141):add('rock',side(l),y,139)
  for x in range(l+60,790,165):add('fence' if v<3 else 'wall',side(x),top+76,189)
  for x in range(634,l-15,-170):add('fence' if v<3 else 'wall',side(x),bottom,188,104 if v==4 else 80)
  for x,y,z in [(160,2245,308),(406,2320,283),(645,2500,235),(545,2270,190),(750,2220,112)]:add('pine' if x in [160,406,645] else 'rock',side(x),y,z)
  if v>=3:
   for x,y,z in [(564,1190,136),(165,1260,265),(160,1800,180),(435,1810,147),(617,1730,141),(732,1110,108),(302,1490,103),(530,1440,102),(585,1640,124),(730,2070,136),(339,2035,143)]:
    add('cherry' if x in (564,435,165) else 'rock',side(x),y,z)
   add('pine',side(108),1900,250)
   add('cherry',side(102),1120,200)
  if v==2:
   add('pine',side(650),1150,173);add('rock',side(600),1600,158)
  if v==1:add('rock',side(500),1530,125)
  if v>=2:add('gate'+str(int(sign>0)),900+sign*145,bottom+15,117)
  for x in range(170,731,180):
   for y in range(bottom+190,2440,170):
    if x<380 and y>2160:continue
    add(random.choice(['pine','pine','rock','cherry']),side(x),y+random.randint(-30,30),random.randint(210,310))
  if v>=3:
   for x,y in [(645,1430),(760,1890),(225,1590)]:add('lamp',side(x),y,93)
   add('home',side(580),1070,244);add('apt' if sign<0 else 'home',side(280),1070,255)
   add('apt' if sign>0 else 'home',side(580),1860,254)
   add(('hall' if sign<0 else 'apt') if v==4 else 'pine',side(275),1860,291)
  if v==2:
   add('home',side(451),1130,255);add('tent' if sign<0 else 'home',side(490),1770,250)
  add('rock',side(l+85),bottom+53,167)
  add('cherry',side(75),1580,286)
  add('pine',side(720),2350,137)
 add(['','tent','container','hq','hq'][v],900,1260,[0,320,346,446,446][v])
 add('market' if v>=3 else 'tent',395 if v>=3 else (504 if v==2 else 580),1390,350 if v>=3 else 255)
 add('garage' if v>=2 else 'container',1405 if v>=3 else (1280 if v==2 else 1230),1390,355 if v>=3 else 282)
 if v<3:add('van',1240 if v==1 else 1150,1630,168)
 add('fire',900,1555,180)
 for k,(x,y) in enumerate([(1060,1540),(730,1440),(942,1320),(512,1480),(1200,1760),(690,1920),(1420,1425)][:v+2]):
  add('npc'+str(k%3),x,y,28)
  if k%2==0:add('npc'+str((k+1)%3),x+32,y+10,28)
 def put(n,x,y,z,h):
  a=S[n].resize((z,h),I.Resampling.LANCZOS);w.alpha_composite(a,(x-z//2,y-h));log.append([n,x,y,z,h])
 for y,x,n,z,h in sorted(q):
  h=h or round(z*S[n].height/S[n].width)
  put('shadow',x-8,y+z//10,int(z*1.48),int(z*.32))
  if n=='fire':put('light',x,y+100,485,275)
  put(n,x,y,z,h)
 w.convert('RGB').save('vd/V%d.png'%v);json.dump(log,open('vd/V%d.json'%v,'w'))
