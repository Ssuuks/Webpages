from PIL import Image as I, ImageDraw as D, ImageFilter as F,ImageOps as O
import numpy as np,os,json
os.chdir(os.path.dirname(os.path.abspath(__file__)))
def tile(n):return np.array(I.open(n+'.png').convert('RGB').resize((1534,1022))).astype('float32')
def join(a,b,N,center):
 u,v=a[:,-N:],b[:,:N];c=np.abs(u-v).mean(2)+.004*(np.arange(N)-center)**2
 links=[]
 for k in range(1,len(c)):
  q=np.pad(c[k-1],1,constant_values=1e8);m=np.array([q[i:i+N] for i in range(3)]);links.append(m.argmin(0)-1);c[k]+=m.min(0)
 p=[c[-1].argmin()]
 for l in links[::-1]:p.append(p[-1]+l[p[-1]])
 mask=np.clip((np.arange(N)-np.array(p[::-1])[:,None])/7+.5,0,1)[:,:,None]
 return np.hstack((a[:,:-N],u*(1-mask)+v*mask,b[:,N:]))
ab=join(tile('A'),tile('B'),303,193);I.fromarray(ab.astype('uint8')).resize((850,315)).save('ab.jpg')
if not os.path.exists('D.png'):quit()
cd=join(tile('C'),tile('D'),303,138)
land=I.fromarray(join(ab.transpose(1,0,2),cd.transpose(1,0,2),201,115).transpose(1,0,2).astype('uint8'))
far=I.open('far.png').convert('RGB').resize((2765,1180));bg=I.new('RGB',(2765,2843));bg.paste(far)
mask=I.new('L',land.size,255);d=D.Draw(mask)
for x in range(2765):
 y=round(21+15*np.sin(x/120)+5*np.cos(x/19));d.line((x,0,x,y),0)
bg.paste(land,(0,1000),mask.filter(F.GaussianBlur(12)))
bg.resize((810,833)).save('map.jpg',quality=93);bg.save('base.webp',quality=94)
sheet=I.open('sites.png').convert('RGBA')
for j,n in enumerate('hq garage shop blue apt red gate wall garden'.split()):
 x=j%3*418;y=[0,429,830][j//3];a=sheet.crop((x,y,x+418,[429,830,1254][j//3]))
 a.putalpha(a.getchannel('A').point(lambda k:0 if k<45 else k));a=a.crop(a.getbbox());a.save(n+'.png')
s=2765/810
for v in [4,3,2,1]:
 w=bg.convert('RGBA');q=[];log=[]
 def add(n,x,y,z):q.append((y,x,n,z))
 add(['','tent','container','hq','hq'][v],196,377,[0,77,84,106,106][v])
 add('fire',439,533,48)
 add('shop' if v>1 else 'container',293,538,88)
 add('blue' if v>1 else 'tent',589,539,67)
 for x,y in [(284,391),(386,499),(513,566),(529,699),(568,455),(208,583),(357,550),(687,656)]:
  if v>2:add('lamp',x,y,21)
 for k,(x,y) in enumerate([(401,528),(472,544),(480,546),(255,388),(337,554),(543,526),(503,661),(330,707),(369,711),(572,496),(649,689)][:v*3]):
  add('npc'+str(k%3),x,y,8)
 for x,y,z in [(111,410,37),(266,342,28),(189,567,34),(668,549,29),(383,582,29),(535,500,31),(305,739,25),(736,658,34)]:add('rock',x,y,z)
 for x,y,z in [(100,383,52),(332,518,33),(673,536,52),(421,692,46),(715,697,39),(610,744,52),(270,756,46),(728,426,47),(243,683,30)]:add('cherry' if x in (100,421,610,728) else 'pine',x,y,z)
 if v>1:
  add('garage',645,680,97);add('garden',355,702,79)
  add('red',257,719,64);add('blue',191,698,60)
 else:
  add('van',547,556,41)
 if v>=3:
  add('apt',296,689,76);add('red',645,544,58);add('blue',227,552,64);add('red',134,406,60)
  add('gate',539,781,106)
  for x,y,z in [(291,355,70),(494,763,45),(609,770,55),(737,393,52)]:
   add('wall',x,y,z)
   add('rock',x+z*.36,y+4,21)
 else:
  add('fence',434,581,43);add('fence',513,576,44)
 if v==4:
  add('red',612,451,53);add('garden',609,381,58);add('apt',686,718,76);add('garden',235,761,62);add('blue',398,727,51)
 for a,b,t,u,stage in [(171,654,416,756,2),(575,642,716,713,2),(568,364,614,454,4),(651,690,715,727,4),(83,365,129,406,3),(195,735,253,768,4),(368,718,406,735,4)]:
  if v<stage:
   rng=np.random.default_rng(a)
   for y in range(b,u+10,36):
    for x in range(a,t+1,38):add(rng.choice(['pine','pine','cherry','rock']),x+int(rng.integers(-10,10)),y+int(rng.integers(-7,8)),int(rng.integers(55,91)))
 ground=I.new('L',w.size);pen=D.Draw(ground)
 def road(width,*pts):pen.line([(round(x*s),round(y*s)) for x,y in pts],220,round(width*s),joint='curve')
 road(10,(149,398),(173,394),(230,377),(265,372),(302,377))
 road(13,(221,543),(260,549),(298,538),(332,540),(375,537))
 road(10,(540,520),(572,540),(631,550),(656,538))
 if v>=2:
  road(16,(546,706),(478,690),(423,692),(390,708),(302,722),(247,732),(206,706),(190,693))
  road(10,(275,727),(295,693),(295,683));road(11,(247,730),(235,759))
  road(15,(553,699),(596,683),(634,670));road(10,(597,681),(631,712),(666,718))
 if v==4:road(9,(388,706),(403,730))
 texture=I.open('ground.png').crop((10,10,610,610)).convert('RGB').resize((395,245))
 g=I.new('RGBA',w.size)
 for xx in range(0,w.width,395):
  for yy in range(1000,w.height,245):g.paste(texture,(xx,yy))
 g.putalpha(ground.filter(F.GaussianBlur(7)));g=g.crop((0,1000,w.width,w.height));g.save(f'paths{v}.webp',lossless=True);w.alpha_composite(g,(0,1000))
 def put(n,x,y,z,h):
  a=I.open(n+'.png').convert('RGBA').resize((z,h),1);w.alpha_composite(a,(x-z//2,y-h));log.append([str(n),x,y,z,h])
 for y,x,n,z in sorted(q):
  x,y,z=[round(i*s) for i in (x,y,z)];a=I.open(n+'.png');h=round(z*a.height/a.width)
  put('shadow',x-z//10,y+z//9,int(z*1.5),int(z*.43))
  if n=='fire':put('light',x,y+80,360,213)
  put(n,x,y,z,h)
 json.dump(log,open(f'V{v}.json','w'));w.convert('RGB').save(f'V{v}.webp',quality=93);w.resize((810,833)).convert('RGB').save(f'V{v}.jpg',quality=94)
