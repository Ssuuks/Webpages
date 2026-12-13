#!/usr/bin/env python3
"""Chroma-key / outline / isolated-component cleanup for character animations."""
import argparse, json, io, struct
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

S8 = np.ones((3,3), bool)

def remove_islands(a):
    labels, n = ndi.label(a[:,:,3]>0, structure=S8)
    counts = np.bincount(labels.ravel()); counts[0]=0
    if not n: raise ValueError('Empty foreground')
    largest=counts.argmax()
    other=counts.copy(); other[largest]=0
    if other.max()>=max(64,counts[largest]*.005):
        raise ValueError('Substantial detached foreground detected; inspect props or key mask before proceeding')
    keep = labels == largest
    # Keep only the primary connected silhouette (including diagonal contacts).
    removed = int(np.count_nonzero((a[:,:,3]>0)&~keep))
    a[~keep] = 0
    return a, removed

def key(rgb, bg, near=12, far=65):
    rgb=rgb.astype(np.float32); bg=np.asarray(bg,np.float32)
    # Key only saturated single-color backgrounds. For single dominant channel,
    # excess-channel matte is more reliable than raw chroma distance.
    chroma=lambda x: x-x.mean(axis=-1,keepdims=True)
    cb=chroma(bg); norm=np.linalg.norm(cb)
    if norm<30: raise ValueError('Background not saturated enough for reliable chroma-key')
    direction=cb/norm
    c=int(np.argmax(bg)); other=[i for i in range(3) if i!=c]
    excess=rgb[:,:,c]-np.max(rgb[:,:,other],axis=2)
    bg_excess=bg[c]-max(bg[other])
    dominant=bg_excess>=45
    if dominant:
        core=excess<=4
        clear=excess>=.81*bg_excess
    else:
        delta=norm-np.sum(chroma(rgb)*direction,axis=2)
        core=delta>=far; clear=delta<=near
    if not np.any(core): raise ValueError('No foreground core')
    dist, idx=ndi.distance_transform_edt(~core,return_indices=True)
    fg=rgb[idx[0],idx[1]]; v=fg-bg
    alpha=np.clip(np.sum((rgb-bg)*v,axis=2)/np.maximum(np.sum(v*v,axis=2),1),0,1)
    alpha[core]=1; alpha[clear|(dist>6)]=0
    alpha[alpha<.045]=0; alpha[alpha>.97]=1
    out=(rgb-(1-alpha[:,:,None])*bg)/np.maximum(alpha[:,:,None],.01)
    m=(alpha>0)&~core
    if dominant:
        out[:,:,c][m]=np.minimum(out[:,:,c][m],np.max(out[:,:,other],axis=2)[m]+3)
    else:
        spill=np.maximum(np.sum(chroma(out)*direction,axis=2)-np.maximum(np.sum(chroma(fg)*direction,axis=2),0),0)
        out[m]-=spill[m,None]*direction
    out[alpha==0]=0
    return np.rint(np.dstack((np.clip(out,0,255),alpha*255))).astype(np.uint8)

def outline(a,width,outer_alpha=.4):
    if not width: return a
    alpha=a[:,:,3].astype(np.float32)/255
    dist=ndi.distance_transform_edt(~(alpha>=.35))
    under=np.where(dist<=1,1,np.where(dist<=width,outer_alpha,0))
    oa=alpha+(1-alpha)*under
    factor=np.divide(alpha,oa,out=np.zeros_like(alpha),where=oa>0)
    out=np.empty_like(a); out[:,:,:3]=np.rint(a[:,:,:3]*factor[:,:,None]).astype(np.uint8)
    out[:,:,3]=np.rint(oa*255).astype(np.uint8)
    out[out[:,:,3]==0]=0
    return out

def smooth_head(a,ratio,strength):
    if not ratio or not strength: return a
    alpha=a[:,:,3].astype(np.float32)/255
    yy,xx=np.where(alpha>=.5)
    if not len(yy): return a
    bottom=int(yy.min()+ratio*(yy.max()-yy.min()+1))
    mask=alpha>=.5
    # Smooth one-pixel bumps without eroding the silhouette as a whole.
    signed=ndi.distance_transform_edt(mask)-ndi.distance_transform_edt(~mask)
    field=ndi.gaussian_filter(signed,sigma=.7)
    target=np.clip(.5+field/1.5,0,1)
    band=(np.abs(signed)<=2)&(np.indices(alpha.shape)[0]<bottom)
    blend=np.where(band,strength,0)
    new=alpha*(1-blend)+target*blend
    new[band&(new<.035)]=0; new[band&(new>.985)]=1
    out=a.copy(); out[:,:,3]=np.rint(new*255).astype(np.uint8)
    # New coverage is black outline; unchanged interior color is retained.
    add=(new>alpha)&band
    fac=np.divide(alpha,new,out=np.zeros_like(alpha),where=new>0)
    out[:,:,:3][add]=np.rint(a[:,:,:3][add]*fac[add,None]).astype(np.uint8)
    out[out[:,:,3]==0]=0
    return out

def full_frame_webp(path, frames, durations, loop):
    """Fallback: encode full lossless frames individually, preventing frame merging."""
    def chunk(tag, payload):
        return tag+struct.pack('<I',len(payload))+payload+(b'\0' if len(payload)%2 else b'')
    def u24(n): return int(n).to_bytes(3,'little')
    w,h=frames[0].size
    data=chunk(b'VP8X',bytes([0x12,0,0,0])+u24(w-1)+u24(h-1))
    data+=chunk(b'ANIM',b'\0'*4+struct.pack('<H',loop))
    for frame,ms in zip(frames,durations):
        b=io.BytesIO(); frame.save(b,format='WEBP',lossless=True,method=5)
        raw=b.getvalue(); pos=12; payload=b''
        while pos+8<=len(raw):
            tag=raw[pos:pos+4]; size=struct.unpack_from('<I',raw,pos+4)[0]; end=pos+8+size+(size%2)
            if tag in (b'VP8L',b'VP8 ',b'ALPH'): payload+=raw[pos:end]
            pos=end
        if not payload: raise RuntimeError('No WebP image bitstream')
        header=b'\0'*6+u24(w-1)+u24(h-1)+u24(ms)+b'\x02' # no blend
        data+=chunk(b'ANMF',header+payload)
    path.write_bytes(b'RIFF'+struct.pack('<I',len(data)+4)+b'WEBP'+data)

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('input',type=Path); p.add_argument('output',type=Path)
    p.add_argument('--mode',choices=['auto','key','alpha'],default='auto')
    p.add_argument('--key-rgb',nargs=3,type=int,metavar=('R','G','B'))
    p.add_argument('--outline',type=int,default=None,choices=[0,1,2],help='Default 2 (solid 1px plus soft outer band) for key mode, 0 for alpha mode')
    p.add_argument('--outer-alpha',type=float,default=.4,help='Outer band coverage 0–1; medium-plus default 0.4')
    p.add_argument('--head-ratio',type=float,default=.19,help='Top fraction of subject height to smooth; 0 disables')
    p.add_argument('--strength',type=float,default=.65,help='Head edge smoothing blend 0–1')
    p.add_argument('--report',type=Path); p.add_argument('--preview',type=Path)
    p.add_argument('--experimental', action='store_true', help='Opt in to the rejected #370 pipeline for review candidates only')
    args=p.parse_args()
    if not args.experimental: p.error('Automatic cleanup HOLD: #370 output was rejected. Use --experimental only for review candidates; see SKILL.md.')
    if args.output.exists(): p.error('Output must be a new file; never overwrite an existing asset')
    if args.input.resolve()==args.output.resolve(): p.error('Use a different output path')
    if not 0<=args.head_ratio<=1 or not 0<=args.strength<=1 or not 0<=args.outer_alpha<=1: p.error('Ratio/strength must be 0–1')
    if args.key_rgb and not all(0<=v<=255 for v in args.key_rgb): p.error('RGB must be 0–255')
    im=Image.open(args.input); n=getattr(im,'n_frames',1); loop=im.info.get('loop',1)  # no loop extension means play once
    # Inspect border across frames; transparent source can be GIF or WebP.
    frames=[]; durations=[]; backgrounds=[]; transparent=[]
    for i in range(n):
        im.seek(i); a=np.array(im.convert('RGBA')); frames.append(a); durations.append(int(im.info.get('duration',0)))
        edge=np.concatenate([a[0],a[-1],a[:,0],a[:,-1]])
        transparent.append(float(np.mean(edge[:,3]<10)))
        backgrounds.append(np.median(edge[:,:3],axis=0))
    mode=args.mode if args.mode!='auto' else ('alpha' if np.median(transparent)>.85 else 'key')
    bg=np.array(args.key_rgb if args.key_rgb else np.median(backgrounds,axis=0))
    width=args.outline if args.outline is not None else (2 if mode=='key' else 0)
    result=[]; stats=[]
    for i,a in enumerate(frames):
        a=key(a[:,:,:3],bg) if mode=='key' else a.copy()
        a,r1=remove_islands(a); a=outline(a,width,args.outer_alpha); a=smooth_head(a,args.head_ratio,args.strength); a,r2=remove_islands(a)
        result.append(Image.fromarray(a,'RGBA')); stats.append(r1+r2)
    args.output.parent.mkdir(parents=True,exist_ok=True)
    result[0].save(args.output,format='WEBP',save_all=n>1,append_images=result[1:],duration=durations,loop=loop,lossless=True,method=5)
    check=Image.open(args.output)
    if n>1 and check.n_frames!=n:
        check.close(); full_frame_webp(args.output,result,durations,loop); check=Image.open(args.output)
    out_d=[]; components=[]; exact=True
    for i in range(check.n_frames):
        check.seek(i); b=np.array(check.convert('RGBA')); check.load(); out_d.append(check.info.get('duration',0)); components.append(ndi.label(b[:,:,3]>0,structure=S8)[1]); expected=np.array(result[i]); exact &= np.array_equal(b[:,:,3],expected[:,:,3]) and np.array_equal(b[expected[:,:,3]>0],expected[expected[:,:,3]>0])
    report=dict(input=str(args.input),output=str(args.output),mode=mode,key_rgb=bg.tolist() if mode=='key' else None,size=list(im.size),input_frames=n,output_frames=check.n_frames,input_duration_ms=sum(durations),output_duration_ms=sum(out_d),loop=loop,output_loop=check.info.get('loop',0),removed_island_pixels=sum(stats),island_pixels_per_frame=stats,max_components=max(components),lossless_pixels_verified=bool(exact),frame_durations_ms=durations,output_frame_durations_ms=out_d,outline_px=width,outer_alpha=args.outer_alpha,bytes=args.output.stat().st_size)
    if check.n_frames!=n or (n>1 and durations!=out_d) or (n>1 and check.info.get('loop',0)!=loop) or max(components)!=1 or not exact or check.size!=im.size: raise RuntimeError(f'Output validation failed: {report}')
    if args.report: args.report.write_text(json.dumps(report,indent=2),encoding='utf-8')
    if args.preview:
        picks=sorted(set([0,n//4,n//2,3*n//4,n-1])); w,h=im.size; sheet=Image.new('RGB',(w*len(picks),h*2))
        for j,i in enumerate(picks):
            for k,color in enumerate(['white','#333333']):
                base=Image.new('RGBA',(w,h),color); base.alpha_composite(result[i]); sheet.paste(base.convert('RGB'),(j*w,k*h))
        sheet.save(args.preview)
    print(json.dumps(report,indent=2))
if __name__=='__main__': main()
