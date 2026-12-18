import sys, json
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage
file=Path(sys.argv[1]); that=sys.argv[2];cols, rows=map(int,that.split(','))
p=Image.open(file).convert('RGBA');a=np.array(p); H,W=a.shape[:2]
key=None
if a[:,:,3].min()==255:
 border=np.concatenate([a[0,:,:3],a[-1,:,:3],a[:,0,:3],a[:,-1,:3]]).astype(int)
 key=np.median(border,axis=0)
 assert np.quantile(np.linalg.norm(border-key,axis=1),.85)<21,('non-plain backdrop',file,key)
 near=np.linalg.norm(a[:,:,:3].astype(int)-key,axis=2)<33
 assert near.mean()>.28,('cannot safely key backdrop',file,key)
 a[near]=0
 p=Image.fromarray(a)
g=a[:,:,3]>=127
def seams(arr,n):
 vals=arr.sum(0);size=len(vals);out=[0]
 for i in range(1,n):
  mid=i*size/n; radius=int(size/n*.17)
  indices=np.arange(max(1,round(mid)-radius),min(size-1,round(mid)+radius)+1)
  best=min(indices,key=lambda k:(int(vals[max(0,k-1):k+2].sum()),abs(k-mid)))
  out.append(int(best))
 return out+[size]
ys=seams(g.T,rows);xs=seams(g,cols); output=[]
for y in range(rows):
 for x in range(cols):
  b=g[ys[y]:ys[y+1],xs[x]:xs[x+1]]
  l,n=ndimage.label(b,structure=np.ones((3,3),dtype=np.uint8));sizes=np.bincount(l.ravel());sizes[0]=0
  assert sizes.max()>100,(file,x,y)
  yy,xx=np.where(l==sizes.argmax())
  output.append([int(xx.min()),int(yy.min()),int(xx.max()+1),int(yy.max()+1)])
print(json.dumps({'filename':file.name,'size':[W,H],'alphaExtreme':p.getchannel('A').getextrema(),'plainKey':None if key is None else key.tolist(),'x':xs,'y':ys,'boxes':output,'bodyHeights':[v[3]-v[1] for v in output]},ensure_ascii=False))
if len(sys.argv)>3:
 # Preserve pixels and maintain frame crops side-by-side without resizing.
 cells=[p.crop((xs[x],ys[y],xs[x+1],ys[y+1])) for y in range(rows) for x in range(cols)]
 cw=max(c.width for c in cells)+4
 ch=max(c.height for c in cells)+4
 dest=Image.new('RGBA',(cw*cols,ch*rows))
 for i,c in enumerate(cells):dest.paste(c,(i%cols*cw+(cw-c.width)//2,i//cols*ch+(ch-c.height)//2))
 dest.save(sys.argv[3])
