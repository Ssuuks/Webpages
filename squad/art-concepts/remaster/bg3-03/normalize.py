"""Convert art-directed transparent poses to indexed native HD3, keep the model source unchanged."""
import argparse,json,string,hashlib
from pathlib import Path
from PIL import Image
P=argparse.ArgumentParser()
P.add_argument('source',type=Path); P.add_argument('key')
P.add_argument('--cols',type=int,default=4);P.add_argument('--rows',type=int,default=2)
P.add_argument('--bounds',type=Path,help='optional JSON eight source rectangles, left top right bottom')
P.add_argument('--out',type=Path,required=True)
args=P.parse_args()
spec={
 'sq10':(54,54,(27,51),(50,48),10), 
 'sq100':(66,66,(33,63),(63,60),8),
 'sq1000':(90,66,(45,63),(84,63),8)
}
size,height,(ax,ay),(maxw,maxh),fps=spec[args.key]
out=args.out;out.mkdir(parents=True,exist_ok=True)
src=Image.open(args.source).convert('RGBA')
w,h=src.size
rects=json.loads(args.bounds.read_text()) if args.bounds else [
 (round(i%args.cols*w/args.cols),round(i//args.cols*h/args.rows),round((i%args.cols+1)*w/args.cols),round((i//args.cols+1)*h/args.rows)) for i in range(args.cols*args.rows)]
if len(rects)!=8: raise ValueError('eight frames required')
frames=[]
for box in rects:
 z=src.crop(box)
 mask=z.getchannel('A').point(lambda a: 255 if a>=160 else 0)
 l,t,r,b=mask.getbbox() or (0,0,0,0)
 if l<3 or t<3 or r>z.width-3 or b>z.height-3 or r-l<20 or b-t<20:
  raise ValueError(f'empty or clipped pose {box}: {l,t,r,b}')
 q=z.crop((l,t,r,b)); frames.append(q)
# Use ONE scale for all poses, and fixed anchor. Bottom = actual grounded contact.
scale=min(maxw/max(f.width for f in frames),maxh/max(f.height for f in frames))
small=[]
for f in frames:
 q=f.resize((round(f.width*scale),round(f.height*scale)),Image.Resampling.LANCZOS)
 q.putalpha(q.getchannel('A').point(lambda a:255 if a>=140 else 0))
 o=Image.new('RGBA',(size,height));o.paste(q,(ax-q.width//2,ay+1-q.height))
 small.append(o)
# Train a shared palette from opaque pixels only. Quantization only after the
# pose design and true HD3 silhouette sampling, not scaling an older sprite.
colors=[p[:3] for im in small for p in im.getdata() if p[3]]
atlas=Image.new('RGB',(len(colors),1));atlas.putdata(colors)
quant=atlas.quantize(colors=46,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE)
lut=quant.getpalette()
raw=list(quant.getdata())
chars=string.digits+string.ascii_letters
pal={chars[i]:'#'+''.join(f'{v:02x}' for v in lut[i*3:i*3+3]) for i in sorted(set(raw))}
rows=[]
ix=0
sheet=Image.new('RGBA',(size*8,height))
for i,f in enumerate(small):
 px=[]
 for p in f.getdata():
  if not p[3]:px.append('.');continue
  a=raw[ix];ix+=1;px.append(chars[a])
 g=[''.join(px[k:k+size]) for k in range(0,size*height,size)]
 rows.append(g)
 f.putdata([tuple(lut[raw_index*3:raw_index*3+3])+ (255,) if k!='.' else (0,0,0,0) for k,raw_index in ((k,chars.index(k) if k!='.' else 0) for k in px)])
 sheet.paste(f,(i*size,0))
if len({tuple(f) for f in rows})!=8: raise ValueError('duplicate raster pose')
sheet.save(out/f'{args.key}-hd3.png',optimize=True)
(out/f'{args.key}.json').write_text(json.dumps({'size':size,'height':height,'scale':3,'anchor':[ax,ay],'palette':pal,'frames':rows,'animation':{'mode':'advance-fire','fps':fps,'idle':0,'phaseGroups':4}},separators=(',',':'))+'\n')
(out/f'{args.key}-meta.json').write_text(json.dumps({'source':args.source.name,'sha256':hashlib.sha256(args.source.read_bytes()).hexdigest(),'rects':rects,'scale':scale,'pal':len(pal),'bounds':[f.getbbox() for f in small]},indent=2)+'\n')
print(args.key,size,[f.getbbox() for f in small])
