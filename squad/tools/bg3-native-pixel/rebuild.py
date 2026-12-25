from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from collections import Counter
import numpy as np, json, math, hashlib, re, sys
ROOT=Path(__file__).resolve().parents[3]
if len(sys.argv) != 2:
 raise SystemExit('Usage: rebuild.py NEW_REVIEW_DIRECTORY_OUTSIDE_REPOSITORY')
OUT=Path(sys.argv[1]).resolve()
if OUT.is_relative_to(ROOT):
 raise SystemExit('Create review candidates outside the product checkout')
OUT.mkdir(parents=True,exist_ok=False)
GH='squad/art-concepts/bg3-sd-roster-v2/engine-pilots'
H='68cf0a5d4f004542aca3494c8339d0c177d5f9e7'
MASTER_PX=1
def readj(p): return json.loads(p.read_text())
def hsh(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def checked(p,d):
 assert hsh(p)==d['sha256'],p
 return Image.open(p).convert('RGBA')
def bounds(i):
 t=i.getchannel('A').point(lambda x:255 if x>=140 else 0).getbbox()
 if not t:raise ValueError('empty pixels')
 return t
def is_binary(i):return set(np.unique(np.array(i.getchannel('A'))).tolist())<={0,255}
def pixel_sample(src,size):
 # Each destination pixel is averaged from its own footprint; coverage is snapped to 0/255.
 # Premultiplied BOX keeps clear background RGB from contaminating edge colors.
 s=src.convert('RGBa').resize(size,Image.Resampling.BOX).convert('RGBA')
 a=np.array(s); a[:,:,3]=np.where(a[:,:,3]>=132,255,0); a[a[:,:,3]==0]=0
 return Image.fromarray(a)
def pack(i,cell,ax,fy,source_base):
 b=bounds(i); x0,y0,x1,y1=b
 w,h=max(1,round((x1-x0)/source_base)),max(1,round((y1-y0)/source_base))
 # Gap to the floor is taken from the original eight-frame cycle, not reset per frame.
 # Keep absolute contact phase; all output shares the same integer grid.
 lift=max(0,round((fy-y1)/source_base))
 # Body centering is common for a given sheet rather than a separate scale per frame.
 x=ax-round((x1-x0)/2/source_base); y=cell-2-h-lift
 if x<1 or y<1 or x+w>cell-1 or y+h>cell-1:raise ValueError((cell,x,y,w,h))
 z=Image.new('RGBA',(cell,cell));z.paste(pixel_sample(i.crop(b),(w,h)),(x,y));return z
def shared_palette(frames, budget=74):
    # One palette for every frame of this subject. Reserve transparency outside
    # the color budget; no dithering or per-frame palette flicker.
    rgba=np.stack([np.array(f) for f in frames])
    opaque=rgba[...,3] == 255
    colors=rgba[opaque,:3]
    if len(np.unique(colors,axis=0))>budget:
        source=Image.fromarray(colors.reshape(1,-1,3))
        mapped=source.quantize(colors=budget,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE).convert('RGB')
        rgba[opaque,:3]=np.array(mapped).reshape(-1,3)
    return [Image.fromarray(x) for x in rgba]
def same_cell(original,cell):
 assert original.size==(cell,cell)
 return original
def profile(group,id):
 if group=='soldier': return (64,52)
 if group=='vehicle': return {'tractor':(76,56),'tank':(94,72),'walker':(94,78)}[id]
 if group=='enemy':
  return (76,66) if id in ('brute','split','mole','bomb') else (64,52)
 if group=='boss-mid':return (94,76)
 if group=='boss-named':return (118,96) if id.endswith('-king') else (106,86)
 raise ValueError(group)
def save(group,i,n,state,inputs,frames,source_art,notes):
 assert len(frames)==8 and all(f.size==frames[0].size and is_binary(f) for f in frames)
 c=frames[0].width; assert all(f.width==f.height for f in frames)
 out=OUT
 if group!='hero':
  assert all(bounds(f)[0]>=1 and bounds(f)[1]>=1 and bounds(f)[2]<=c-1 and bounds(f)[3]<=c-1 for f in frames)
 sheet=Image.new('RGBA',(c*8,c))
 for k,f in enumerate(frames):sheet.paste(f,(k*c,0))
 path=out/(group+'-'+i+'-8x1.png')
 # A lossless indexed PNG is smaller than RGBA. Reserve index 0 for transparent.
 a=np.asarray(sheet); key=(a[...,0].astype('uint32')<<16)|(a[...,1].astype('uint32')<<8)|a[...,2]
 sel=a[...,3]>0; colors=np.unique(key[sel]); idx=np.zeros(key.shape,dtype=np.uint8)
 idx[sel]=np.searchsorted(colors,key[sel])+1
 q=Image.fromarray(idx).convert('P')
 pal=[0,0,0]
 for x in colors:pal.extend([int(x>>16),int((x>>8)&255),int(x&255)])
 q.putpalette(pal); q.save(path,transparency=0,bits=8,optimize=True)
 assert np.array_equal(a,np.asarray(Image.open(path).convert('RGBA'))),path
 distinct=len({f.tobytes() for f in frames})
 engine=math.ceil((c+2)/3)*3
 return dict(group=group,id=i,name=n,sourceState=state,pixelPitch=MASTER_PX,masterCell=[c,c],engineCandidateCell=[engine,engine],sheet=str(path.relative_to(OUT)),pixelArtSha256=hsh(path),source=inputs,sourceFrameOrder=source_art,bounds=[bounds(f) for f in frames],distinct=distinct,paletteColors=len({p[:3] for f in frames for p in f.get_flattened_data() if p[3]}),notes=notes)
def normalize(root,info,group,is_allied):
 i=info['id']; cell,target=profile(group,i)
 a=info['assets']['rearAdvance' if is_allied else 'advanceAction']
 img=checked(root/a['path'],a)
 rects=info['rearSourceCellRectsPx' if is_allied else 'framesPxHalfOpen']
 order=info['rearPlaybackOrder1Based' if is_allied else 'playbackOrder1Based']
 assert set(order)==set(range(1,9)) and len(rects)==8,(group,i)
 frames=[img.crop(tuple(rects[j-1])) for j in order]
 bb=[bounds(im) for im in frames]; fy=max(y1 for _,_,_,y1 in bb)
 maxwidth=max(x1-x0 for x0,_,x1,_ in bb); span=fy-min(y0 for _,y0,_,_ in bb)
 divisor=max(span/target,maxwidth/(cell-4))
 result=shared_palette([pack(f,cell,cell//2,fy,divisor) for f in frames])
 return save(group,i,info['name'],info['state'],a, result,order,
     ['common pixel grid; uniform source scale and up to 74 colors shared across the loop; external VFX, old poses and hitboxes not replaced','draft: gameplay pose/anchor integration and visual review not implied'])
results=[]
for folder,group in [('soldier-motion-review','soldier'),('vehicle-motion-review','vehicle')]:
 root=ROOT/GH/folder
 for info in readj(root/'manifest.json')['roster']:results.append(normalize(root,info,group,True))
for p in sorted((ROOT/GH/'enemy-boss-motion-review').glob('*/*/manifest.json')):
 g=p.parent.parent.name
 results.append(normalize(p.parent,readj(p),'enemy' if g.startswith('enemy-') else g,False))
names=dict(mungchi='뭉치',bori='보리',nabi='나비',fox='모루',penguin='방울',cat='쪽지',sprite='이슬',newt='영차',puppy='짤랑',eutteum='으뜸',click='딸깍')
for i,n in names.items():
 module=ROOT/f'squad/assets/pix/hero64/{i}.js'
 data=module.read_bytes(); text=data.decode()
 start=text.index('Object.freeze({')+len('Object.freeze(')
 end=text.index('\n});',start)+2
 o=json.loads(re.sub(r',\s*([}\]])',lambda m:m.group(1),text[start:end]))
 o['sha']=hashlib.sha1(f'blob {len(data)}\0'.encode()+data).hexdigest()
 slots=o['slots'][:8]
 order=[int(slot.split(':')[1]) for slot in slots]
 o['frames']=[o['art'][n] for n in slots]
 frozen={k:tuple(bytes.fromhex(v[1:]))+(255,) for k,v in o['palette'].items()}
 frozen['.']=(0,0,0,0)
 fs=[]
 for grid in o['frames']:
  assert len(grid)==64 and all(len(row)==64 for row in grid)
  im=Image.fromarray(np.array([[frozen[pixel] for pixel in row] for row in grid],dtype=np.uint8))
  fs.append(im)
 rec=save('hero',i,n,'EXACT_MASTER',{'head':H,'moduleBlobSha':o['sha'],'canon':o['canon']},fs,order,['64 master pixels exactly decoded; no resampling','game roster excludes eutteum and click even though their masters are included'])
 # Keep the existing canonical engine modules as the hero deliverables.
 (OUT/rec.pop('sheet')).unlink()
 results.append(rec)
assert Counter(x['group'] for x in results)==dict(soldier=6,vehicle=3,enemy=18,**{'boss-mid':6,'boss-named':12,'hero':11})
assert all(x['distinct']>=2 and x['paletteColors']<=74 for x in results)
(OUT/'coverage.json').write_text(json.dumps({'description':'Native 1px-grid draft atlas comparison; not production binding','heroRef':H,'entries':results},ensure_ascii=False,indent=2)+'\n')
rows=[dict(id=e['id'],group=e['group'],file=e['sheet'],cell=e['masterCell'][0],foot=e['masterCell'][0]-2,hold=e['sourceState'].startswith('HOLD')) for e in results if e['group']!='hero']
(OUT/'index.json').write_text(json.dumps(rows,separators=(',',':'))+'\n')
print(Counter(x['group'] for x in results), len(results)*8)
for x in results:
 print(x['group'],x['id'],x['masterCell'][0],x['distinct'],x['sourceState'],x['bounds'])
