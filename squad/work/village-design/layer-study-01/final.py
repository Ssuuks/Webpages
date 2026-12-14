from PIL import Image as I
from pathlib import Path
import json,hashlib
p=Path('vd');m=I.new('RGB',(1440,640));r=I.new('RGB',(1800,630));c=I.new('RGB',(1080,640))
for k in range(4):
 a=I.open(p/f'V{k+1}.png')
 m.paste(a.crop((192,0,1609,2520)).resize((360,640),1),(360*k,0));r.paste(a.resize((450,630),1),(450*k,0))
c.paste(a.crop((540,1040,1260,1680)));c.paste(m.crop((1080,0,1440,640)),(720,0))
for n,i in [('mobile',m),('review',r),('detail',c)]:
 i.save(p/(n+'.jpg'),quality=94)
for n in ['world','V4']:
 I.open(p/(n+'.png')).save(p/(n+'.webp'),quality=88)
