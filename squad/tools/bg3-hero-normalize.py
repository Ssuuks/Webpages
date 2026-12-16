#!/usr/bin/env python3
"""Normalize image-based BG3 hero source to an anchored 54×66, 8-frame indexed strip."""
import argparse, hashlib, json
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage

p=argparse.ArgumentParser()
p.add_argument('source',type=Path); p.add_argument('out',type=Path)
p.add_argument('--order',default='0,1,2,3,4,5,6,7'); p.add_argument('--sheet',default='4,2')
p.add_argument('--size',nargs=2,type=int,default=[54,66]); p.add_argument('--height',type=float,default=59)
p.add_argument('--colors',type=int,default=48); p.add_argument('--anchor',nargs=2,type=int,default=[27,63])
p.add_argument('--head-centers',nargs='*',type=float)
p.add_argument('--actions',action='store_true')
p.add_argument('--freeze-source-scale',type=float)
p.add_argument('--body-only',action='store_true')
p.add_argument('--split-y',type=int)
a=p.parse_args()
original=Image.open(a.source).convert('RGBA')
cols,rows=map(int,a.sheet.split(','))
order=list(map(int,a.order.split(',')))
W,H = a.size; AX,AY = a.anchor
w,h=original.size
frames=[]
for idx in order:
    ix,iy=idx%cols,idx//cols
    tops=[0,a.split_y,h] if a.split_y and rows==2 else [round(n*h/rows) for n in range(rows+1)]
    ar=np.asarray(original.crop((round(ix*w/cols),tops[iy],round((ix+1)*w/cols),tops[iy+1]))).copy()
    r,g,b=ar[:,:,:3].transpose(2,0,1).astype(np.int16)
    # Chroma applies only to opaque green sources, never natural transparent green detail.
    if ar[:,:,3].min()==255:
        green=(g>130)&(g>r*1.27+15)&(g>b*1.26+15)
        ar[green,3]=0
    mask=ar[:,:,3] >= 127
    labels,n=ndimage.label(mask,structure=np.ones((3,3),dtype=int))
    sizes=np.bincount(labels.ravel()); sizes[0]=0
    main=sizes.argmax()
    if not main or sizes[main]<200: raise ValueError(('empty source cell',idx))
    # Remove background flecks, retaining any substantial disconnected prop or pose.
    fg=(labels==main) if a.body_only else (labels>0)&(sizes[labels]>=max(12,sizes[main]*.013))
    ar[~fg]=0
    y,x=np.where(fg)
    x0,y0,x1,y1 = x.min(),y.min(),x.max()+1,y.max()+1
    if x0<=1 or y0<=1 or x1>=ar.shape[1]-1 or y1>=ar.shape[0]-1: raise ValueError(('near-grid-border source',idx,(x0,y0,x1,y1)))
    headmin=y0+round((y1-y0)*(.84 if a.actions else .16))
    headmax=y0+round((y1-y0)*(.96 if a.actions else .32))
    heads=np.where(fg[headmin:headmax])[1]
    headx=np.median(heads) if len(heads) else (x0+x1)/2
    if a.head_centers: headx=a.head_centers[idx]
    frames.append((ar,(int(x0),int(y0),int(x1),int(y1)),float(headx)))
heights=[b[3]-b[1] for _,b,_ in frames]
if not a.actions and max(heights)>1.2*min(heights): raise ValueError(('scale mismatch',heights))
scale=min(a.height/np.median(heights),min((AX-1)/max(1,hx-b[0]) for _,b,hx in frames),min((W-AX-1)/max(1,b[2]-hx) for _,b,hx in frames))
if a.freeze_source_scale: scale=a.freeze_source_scale
headY=AY-round(np.median(heights)*scale)
out=[]
for ar,(x0,y0,x1,y1),hx in frames:
    im=Image.fromarray(ar[y0:y1,x0:x1]).resize((round((x1-x0)*scale),round((y1-y0)*scale)),Image.Resampling.BOX)
    canvas=Image.new('RGBA',(W,H))
    x = round(AX+(x0-hx)*scale)
    Y = AY - im.height if a.actions else headY
    canvas.paste(im,(x,Y))
    ap=np.array(canvas)
    ap[ap[:,:,3]<127]=0
    ap[ap[:,:,3]>=127,3]=255
    if np.any(ap[[0,-1],:,3]) or np.any(ap[:,[0,-1],3]): raise ValueError(('canvas clipping',x,headY))
    out.append(ap)
all_pixels=np.concatenate([ar[ar[:,:,3]==255,:3] for ar in out]).reshape(1,-1,3)
pal=Image.fromarray(all_pixels,'RGB').quantize(colors=a.colors,dither=Image.Dither.NONE).getpalette()
colors=np.array(pal[:a.colors*3]).reshape(-1,3)
canon='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
matrix=[]; normalized=[]
for ar in out:
    fg=ar[:,:,3]>0; ind=np.full((H,W),-1,dtype=int)
    values=ar[fg,:3].astype(int); pal_ind=((values[:,None,:]-colors[None,:,:])**2).sum(2).argmin(1)
    ind[fg]=pal_ind; ar[fg,:3]=colors[pal_ind]
    normalized.append(Image.fromarray(ar))
    matrix.append([''.join('.' if v<0 else canon[v] for v in row) for row in ind])
strip=Image.new('RGBA',(W*len(out),H))
for i,im in enumerate(normalized): strip.paste(im,(i*W,0))
prefix=a.out
strip.save(prefix.with_suffix('.png'))
animated=[]
for tile in normalized:
    bg=Image.new('RGBA',(W,H),'#25313b'); bg.alpha_composite(tile)
    animated.append(bg.convert('RGB').resize((W*4,H*4),Image.Resampling.NEAREST))
animated[0].save(prefix.with_suffix('.gif'),save_all=True,append_images=animated[1:],duration=100,loop=0,disposal=2)
meta={'sourceSha256':hashlib.sha256(a.source.read_bytes()).hexdigest(),'width':W,'height':H,'scale':3,'anchor':[AX,AY],'order':order,'sourceScale':scale,'sourceBounds':[b for _,b,_ in frames],
      'palette':{canon[i]:'#%02x%02x%02x'%tuple(c) for i,c in enumerate(colors)},'frames':matrix}
prefix.with_suffix('.json').write_text(json.dumps(meta,separators=(',',':')))
print(prefix, len(set(tuple(r) for r in matrix)), 'unique normalized frames', [im.getbbox() for im in normalized])
