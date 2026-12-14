import numpy as np,os
from PIL import Image as I, ImageFilter as F
def save(a,n):I.fromarray(np.clip(a,0,255).astype('uint8')).save('vd/'+n+'.png')
def tile(n):
 a=np.asarray(I.open('raw/'+n+'.png').convert('RGB').resize((1000,1000))).astype(float)
 if n in "CD":
  k=155 if n=="C" else 0; a=np.array(I.fromarray(a.astype("uint8")).crop((k,0,k+845,1000)).resize((1000,1000))).astype(float)
 a=a*[.91,1.02,1.09];save(a,n);return a
def join(a,b):
 u,v=a[:,-200:],b[:,:200];h=len(a)
 c=np.abs(u-v).mean(2)+.003*(np.arange(200)-100)**2
 links=[]
 for k in range(1,h):
  q=np.pad(c[k-1],1,constant_values=1e8);m=np.array([q[i:i+200] for i in range(3)]);links.append(m.argmin(0)-1);c[k]+=m.min(0)
 p=[c[-1].argmin()]
 for l in links[::-1]:p.append(p[-1]+l[p[-1]])
 mask=np.clip((np.arange(200)-np.array(p[::-1])[:,None])/9+.5,0,1)[:,:,None]
 return np.hstack((a[:,:-200],u*(1-mask)+v*mask,b[:,200:]))
ab=join(tile('A'),tile('B'));save(ab,'AB')
if os.path.exists('raw/D.png'):
 cd=join(tile('C'),tile('D'));base=join(ab.transpose(1,0,2),cd.transpose(1,0,2)).transpose(1,0,2);save(base,'base')
 far=I.open('raw/far.png').convert('RGB').resize((1800,790));far.save('vd/far.png')
 w=I.new('RGB',(1800,2520));w.paste(far);w.paste(I.open('vd/base.png'),(0,720));w.save('vd/world.png')
