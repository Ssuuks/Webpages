from PIL import Image as I,ImageDraw as D,ImageFilter as F
import numpy as np
from scipy.ndimage import label
for src,ys,names in [('camp',[0,342,627,936,1248],'bench shed tank timber barrels cargo cook radio wash sand rope lantern'),('life',[0,384,714,1031,1448],'clinic store power veg flower cart truck stop bike seat post bins'),('blight',[0,349,660,1024],'blightPine thorn crack ridge mist bare')]:
 sheet=I.open(src+'.png').convert('RGBA');cols=2 if src=='blight' else 3;w=sheet.width//cols
 for j,n in enumerate(names.split()):
  x=j%cols*w;v=j//cols
  a=sheet.crop((x,ys[v],x+w,ys[v+1]));al=np.array(a.getchannel('A'))
  if cols==2:
   yy,xx=np.mgrid[-1:1:complex(a.height),-1:1:complex(w)]
   al=(np.clip(np.minimum(1-abs(xx),1-abs(yy))*6,0,1)*np.clip((al.astype(float)-25)*1.25,0,255)).astype('uint8')
  else:
   labs,count=label(al>35);al[np.bincount(labs.ravel())[labs]<90]=0;al[al<36]=0
  a.putalpha(I.fromarray(al));a.crop(a.getbbox()).save(n+'.png')
for name in ['wood','stone']:
 a=I.open(name+'.png').convert('RGBA').resize((900,1750),1);m=I.new('L',a.size);d=D.Draw(m)
 d.line([(477,259),(521,321),(312,371),(360,414),(208,473)],255,123,joint='curve')
 d.polygon([(15,493),(336,420),(337,988),(57,963),(20,623)],255)
 d.line([(200,924),(490,970),(793,1059)],255,149)
 d.polygon([(460,1005),(783,968),(890,980),(881,1417),(657,1570),(475,1520),(554,1314)],255)
 d.line([(478,971),(769,865),(482,780)],255,143,joint='curve')
 if name=='wood':d.rectangle((678,212,900,643),255)
 a.putalpha(m.filter(F.GaussianBlur(18)));a.save(name+'Trail.webp',lossless=True)
