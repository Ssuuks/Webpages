from PIL import Image as I
import json,hashlib,io,glob
for i in range(1,5):
 a=I.open('base.webp').convert('RGBA');rows=json.load(open('stage%d.json'%i))
 for f,x,y,w,h in rows:
  o=I.open(f).convert('RGBA');assert o.getchannel('A').getextrema()[0]==0,f
  a.alpha_composite(o.resize((w,h),1),(x,y))
 b=io.BytesIO();a.convert('RGB').save(b,'WEBP',quality=93)
 assert b.getvalue()==open('world%d.webp'%i,'rb').read()
 print(i,len(rows),'PASS')
