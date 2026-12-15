from PIL import Image
from pathlib import Path
import json,hashlib,sys
src=Path(sys.argv[1]); out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
for line in (src/'hashes.txt').read_text().splitlines():
 h,n=line.split(maxsplit=1);assert hashlib.sha256((src/n).read_bytes()).hexdigest()==h,n
stages=[];sizes={}
for i in range(1,5):
 rows=json.loads((src/f'stage{i}.json').read_text()); clean=[]
 for n,x,y,w,h in rows:
  if n.startswith('npc'):
   if clean and clean[-1][0]=='shadow.png':clean.pop()
   continue
  clean.append([n,x,y,w,h]);a,b=sizes.get(n,(0,0));sizes[n]=(max(w,a),max(h,b))
 stages.append(clean)
Image.open(src/'base.webp').convert('RGB').resize((2074,2132),Image.Resampling.LANCZOS).save(out/'base.webp',quality=92,method=6)
# Stage-ground images retain separate draw operations. Pack small sprites separately.
large={n for n,(w,h) in sizes.items() if w>1000 or h>1000 or n=='stairs.webp'}
assets={}; pages=[]
def pack(names,prefix):
 canvas=Image.new('RGBA',(2048,2048));x=y=height=0;entries=[]
 def flush():
  nonlocal canvas,x,y,height,entries
  if not entries:return
  name=f'{prefix}{len(pages)}.webp';canvas.crop((0,0,max(a[1]+a[3]+2 for a in entries),max(a[2]+a[4]+2 for a in entries))).save(out/name,quality=91,method=5)
  for n,x0,y0,w,h in entries:assets[n]=[name,x0,y0,w,h]
  pages.append(name);canvas=Image.new('RGBA',(2048,2048));x=y=height=0;entries=[]
 images=[]
 for n in names:
  w,h=sizes[n]; factor=.5 if n in large else 1
  if n.startswith('haze'):factor=.25
  if 'Trail' in n:factor=.75
  im=Image.open(src/n).convert('RGBA').resize((max(1,round(w*factor)),max(1,round(h*factor))),Image.Resampling.LANCZOS)
  images.append((n,im))
 for n,im in sorted(images,key=lambda x:x[1].height,reverse=True):
  w,h=im.size
  if x+w+4>2048:x=0;y+=height;height=0
  if y+h+4>2048:flush()
  canvas.paste(im,(x+2,y+2));entries.append((n,x+2,y+2,w,h));x+=w+4;height=max(height,h+4)
 flush()
pack(sorted(set(sizes)-large),'sprites')
pack(sorted(large & {'woodTrail.webp','haze1.webp','haze2.webp'}),'early')
pack(sorted(large-{'woodTrail.webp','haze1.webp','haze2.webp'}),'later')
(out/'layout.js').write_text('export const VD04 = '+json.dumps({'world':[2765,2843],'source':'405@bbef877','assets':assets,'stages':stages},separators=(',',':'))+';\n')
for p in sorted(out.glob('*.webp')): print(p.name, p.stat().st_size, Image.open(p).size, hashlib.sha256(p.read_bytes()).hexdigest())
print('sprites',len(assets),'placements',list(map(len,stages)))
