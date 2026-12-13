from clean import key, remove_islands, smooth_head, full_frame_webp
from pathlib import Path
import argparse, json, os, tempfile
from PIL import Image
import numpy as np
from scipy import ndimage as ndi
def layer(a, under, color=0):
 alpha=a[:,:,3]/255.; oa=alpha+(1-alpha)*under; f=np.divide(alpha,oa,out=np.zeros_like(alpha),where=oa>0); rgb=a[:,:,:3]*f[:,:,None]+color*(1-f[:,:,None]); return np.rint(np.dstack((rgb,oa*255))).clip(0,255).astype('uint8')
def refined(rgb,bg):
 rgb=rgb.astype(np.float32);bg=np.array(bg,np.float32); c=np.argmax(bg); other=[i for i in range(3) if i!=c];d=rgb[:,:,c]-np.max(rgb[:,:,other],axis=2);ex=bg[c]-max(bg[other]);core=d<=4; dist,idx=ndi.distance_transform_edt(~core,return_indices=True); fg=rgb[idx[0],idx[1]];v=fg-bg;proj=np.clip(np.sum((rgb-bg)*v,axis=2)/np.maximum(np.sum(v*v,axis=2),1),0,1);fex=fg[:,:,c]-np.max(fg[:,:,other],axis=2);exproj=np.clip((ex-d)/np.maximum(ex-fex,1),0,1);p=(proj+exproj)/2; alpha=ndi.gaussian_filter(np.clip((115-(1-p)*138)/(115-10),0,1),.42);alpha[(d>ex*.88)|(dist>6)]=0;alpha[alpha<.008]=0;alpha[alpha>.999]=1
 # reconstruct unpolluted edge color via foreground sample, not bright inverse matte for low alpha
 color=(rgb-(1-p[:,:,None])*bg)/np.maximum(p[:,:,None],.05);color=np.clip(color,0,255); mix=np.clip((d-8)/45,0,1);color=color*(1-mix[:,:,None])+fg*mix[:,:,None];color[core]=rgb[core];m=~core;color[:,:,c][m]=np.minimum(color[:,:,c][m],np.max(color[:,:,other],axis=2)[m]+3)
 out=np.rint(np.dstack((color,alpha*255))).astype('uint8');out[out[:,:,3]==0]=0;return out

def blend(a,b,k):
 a,b=a.astype(float)/255,b.astype(float)/255;al=a[:,:,3]*(1-k)+b[:,:,3]*k;rgb=(a[:,:,:3]*a[:,:,3:]*(1-k)+b[:,:,:3]*b[:,:,3:]*k)/np.maximum(al[:,:,None],1e-8);return np.rint(np.dstack((rgb,al))*255).clip(0,255).astype('uint8')
def weak(rgb,bg):
 a,_=remove_islands(key(rgb,bg));alpha=a[:,:,3]/255.; under=ndi.maximum_filter(np.where(alpha>=.35,alpha,0),footprint=ndi.generate_binary_structure(2,1));a=layer(a,np.maximum(alpha,under));a=smooth_head(a,.19,.65);return remove_islands(a)[0]
def strong(rgb,bg):
 a=refined(rgb,bg);a,_=remove_islands(a);alpha=a[:,:,3]/255.; y,x=np.where(alpha>.5);head=np.indices(alpha.shape)[0]<y.min()+.19*(y.max()-y.min()+1)
 # additional hair edge support, soften transition via a small coverage band
 dil=ndi.maximum_filter(alpha,size=3);dist,idx=ndi.distance_transform_edt(~(alpha>.5),return_indices=True);near=a[idx[0],idx[1],:3];new=np.where(head, np.maximum(alpha,alpha+(dil-alpha)*.35),alpha);rgb2=a[:,:,:3].copy();m=(new>alpha)&(alpha<.5);rgb2[m]=near[m];a=np.rint(np.dstack((rgb2,new*255))).astype('uint8');a,_=remove_islands(a);alpha=a[:,:,3]/255.;a=layer(a,ndi.maximum_filter(alpha,size=3));a=smooth_head(a,.19,.65);return remove_islands(a)[0]

def main():
    parser=argparse.ArgumentParser(description="Reconstructed medium-plus candidate; manual review required")
    parser.add_argument('input',type=Path)
    parser.add_argument('output',type=Path)
    parser.add_argument('--key-rgb',nargs=3,type=int)
    args=parser.parse_args()
    if args.output.exists() or args.output.suffix.lower()!='.webp':
        parser.error('Use a new .webp output path')
    if args.key_rgb and not all(0<=v<=255 for v in args.key_rgb):
        parser.error('RGB must be 0–255')
    with Image.open(args.input) as im:
        size=im.size; loop=im.info.get('loop',1); n=im.n_frames
        if n<2: parser.error('Animated input required')
        source=[]; times=[]; borders=[]
        for i in range(n):
            im.seek(i); a=np.array(im.convert('RGBA')); times.append(int(im.info.get('duration',0)))
            if np.any(a[:,:,3]!=255): parser.error('Opaque keyed input required; never re-key transparent art')
            rgb=a[:,:,:3]; source.append(rgb)
            borders.append(np.concatenate([rgb[0],rgb[-1],rgb[:,0],rgb[:,-1]]))
    bg=np.asarray(args.key_rgb if args.key_rgb else np.median(np.concatenate(borders),axis=0)).round().astype(int)
    c=int(bg.argmax()); other=[j for j in range(3) if j!=c]
    if c!=1 or bg[c]-max(bg[other])<80:
        parser.error('Only saturated green backdrop is validated; other keys HOLD')
    if any(np.mean(np.max(abs(edge.astype(int)-bg),axis=1)<=35)<.95 for edge in borders):
        parser.error('Backdrop not consistent or subject touches border; review mask')
    result=[]
    for rgb in source:
        a=blend(weak(rgb,bg),strong(rgb,bg),.65)
        a,_=remove_islands(a);result.append(Image.fromarray(a))
    args.output.parent.mkdir(parents=True,exist_ok=True)
    fd, temp=tempfile.mkstemp(suffix='.webp',dir=args.output.parent);os.close(fd);temp=Path(temp)
    try:
        full_frame_webp(temp,result,times,loop)
        with Image.open(temp) as check:
            if check.size!=size or check.n_frames!=n or check.info.get('loop')!=loop:
                raise ValueError('Output metadata mismatch')
            for i,expected in enumerate(result):
                check.seek(i);a=np.array(check.convert('RGBA'));b=np.array(expected);m=b[:,:,3]>0
                if check.info.get('duration')!=times[i] or not np.array_equal(a[:,:,3],b[:,:,3]) or not np.array_equal(a[m],b[m]):
                    raise ValueError(f'Frame {i}: duration or visible pixel mismatch')
        # Refuse overwrites even if the output path appeared during processing.
        os.link(temp,args.output)
    finally:
        temp.unlink(missing_ok=True)
    print(json.dumps(dict(size=size,frames=n,durations_ms=times,loop=loop,key_rgb=bg.tolist(),lossless_verified=True,status='REVIEW_CANDIDATE')))

if __name__=='__main__': main()
