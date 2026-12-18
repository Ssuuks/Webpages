#!/usr/bin/env python3
"""Frame the nine BT-S05 hero masters against hero_mungchi's explicit 15-frame contract."""
from collections import deque
from pathlib import Path
import hashlib, json
from PIL import Image

ROOT = Path(__file__).resolve().parents[7]
BASE = ROOT / 'squad/art-concepts/remaster/batches/BT-ART-01/ap2/s05'
STANDARD_DIR = ROOT / 'squad/art-concepts/battle/sprite-standard'
STANDARD = json.loads((STANDARD_DIR / 'manifest.json').read_text())
SHEET = next(s for s in STANDARD['sheets'] if s['sheet'] == 'hero_mungchi')

HEROES = ['hero_mungchi','hero_fox','hero_bori','hero_nabi','hero_penguin','hero_cat','hero_sprite','hero_newt','hero_puppy']

def digest(b): return hashlib.sha256(b).hexdigest()

def remove_edge_white(img):
    """Clear white/gray matte connected to the outer edge; preserve enclosed white clothes."""
    rgba = img.convert('RGBA')
    px = rgba.load(); w,h = rgba.size
    seen = bytearray(w*h); q = deque()
    def bg(x,y):
        r,g,b,a = px[x,y]
        return a > 0 and min(r,g,b) >= 226 and max(r,g,b)-min(r,g,b) <= 30
    for x in range(w):
        for y in (0,h-1):
            if bg(x,y): seen[y*w+x]=1; q.append((x,y))
    for y in range(h):
        for x in (0,w-1):
            if bg(x,y) and not seen[y*w+x]: seen[y*w+x]=1; q.append((x,y))
    while q:
        x,y=q.popleft(); px[x,y]=(0,0,0,0)
        for nx,ny in ((x-1,y),(x+1,y),(x,y-1),(x,y+1)):
            if 0<=nx<w and 0<=ny<h:
                i=ny*w+nx
                if not seen[i] and bg(nx,ny): seen[i]=1; q.append((nx,ny))
    return rgba

def remove_small_components(frame):
    """Suppress isolated comic flecks/effects while retaining main connected character art."""
    px=frame.load(); w,h=frame.size; seen=bytearray(w*h); comps=[]
    for y in range(h):
        for x in range(w):
            i=y*w+x
            if seen[i] or px[x,y][3] < 32: continue
            q=[(x,y)]; seen[i]=1; comp=[]
            while q:
                cx,cy=q.pop(); comp.append((cx,cy))
                for ny in range(max(0,cy-1),min(h,cy+2)):
                    for nx in range(max(0,cx-1),min(w,cx+2)):
                        j=ny*w+nx
                        if not seen[j] and px[nx,ny][3] >= 32: seen[j]=1; q.append((nx,ny))
            comps.append(comp)
    if not comps: return frame
    largest=max(map(len,comps))
    for comp in comps:
        if len(comp) < max(12, largest*0.018):
            for x,y in comp: px[x,y]=(0,0,0,0)
    return frame

def alpha_bbox(im):
    a=im.getchannel('A').point(lambda v: 255 if v>=32 else 0)
    return a.getbbox()

def resample(im,w,h): return im.resize((w,h),Image.Resampling.LANCZOS)

std_png=Image.open(STANDARD_DIR/'hero_mungchi.png').convert('RGBA')
for hero in HEROES:
    master_path=BASE/'source'/f'{hero}-s05-master-r01.png'
    raw=Image.open(master_path).convert('RGBA')
    cleaned=remove_edge_white(raw)
    if cleaned.size[0] != 1619 or cleaned.size[1] not in (971,972): raise ValueError(f'{hero}: unexpected generated master dimensions {cleaned.size}')
    sw,sh=cleaned.size
    cells=[]; bounds=[]
    for i in range(15):
        col=i%5; row=i//5
        x0=round(col*sw/5); x1=round((col+1)*sw/5)
        y0=round(row*sh/3); y1=round((row+1)*sh/3)
        cell=cleaned.crop((x0,y0,x1,y1))
        cell=remove_small_components(cell)
        box=alpha_bbox(cell)
        if not box: raise ValueError(f'{hero}: empty frame {i}')
        cells.append((cell,box,(x0,y0,x1-x0,y1-y0)))
        bounds.append(box)
    first_h=bounds[0][3]-bounds[0][1]
    max_w=max(b[2]-b[0] for b in bounds)
    scale=min(40/first_h,34/max_w)
    product=Image.new('RGBA',tuple(SHEET['size']),(0,0,0,0))
    frame_records=[]
    for i,(f,box,cellrect) in enumerate(cells):
        spec=SHEET['frames'][i]; x,y,rw,rh=spec['rect']; ax,ay=spec['anchor']
        local_std=std_png.crop((x,y,x+rw,y+rh)); std_box=alpha_bbox(local_std)
        standard_bottom=std_box[3]-1
        x0,y0,x1,y1=box; bw=x1-x0; bh=y1-y0
        fs=min(scale,(rw-2)/bw,(rh-2)/bh)
        ww=max(1,round(bw*fs)); hh=max(1,round(bh*fs))
        sprite=resample(f.crop(box),ww,hh)
        # Pixel art output must have binary alpha and transparent RGB cleared.
        data=sprite.load()
        for yy in range(hh):
            for xx in range(ww):
                r,g,b,a=data[xx,yy]
                data[xx,yy]=(r,g,b,255 if a>=128 else 0)
                if data[xx,yy][3] == 0: data[xx,yy]=(0,0,0,0)
        dx=round(ax-(ww/2)); dy=standard_bottom-(hh-1)
        tile=Image.new('RGBA',(rw,rh),(0,0,0,0)); tile.alpha_composite(sprite,(dx,dy))
        product.alpha_composite(tile,(x,y))
        frame_records.append({'id':spec['id'],'sourceCellRect':cellrect,'sourceContentRect':[cellrect[0]+x0,cellrect[1]+y0,bw,bh],'productRect':spec['rect'],'anchor':spec['anchor'],'durationMs':111 if i<8 else (500 if i in (8,9) else 1000),'sourceScale':round(fs,5),'groundAlignPx':dy,'productBottom':standard_bottom})
    # Ensure every output pixel satisfies the engine's binary-alpha contract.
    px=product.load()
    for y in range(product.height):
        for x in range(product.width):
            r,g,b,a=px[x,y]
            if a<128: px[x,y]=(0,0,0,0)
            elif a<255: px[x,y]=(r,g,b,255)
    out=BASE/'product'/f'{hero}-s05-hd2-r01.png'; out.parent.mkdir(parents=True,exist_ok=True); product.save(out,optimize=True)
    b=out.read_bytes(); mb=master_path.read_bytes()
    transparent=sum(1 for p in product.getdata() if p[3]==0); opaque=product.width*product.height-transparent
    print(json.dumps({'hero':hero,'masterBytes':len(mb),'masterSha256':digest(mb),'product':str(out.relative_to(ROOT)),'productBytes':len(b),'productSha256':digest(b),'productSize':product.size,'alpha':{'transparent':transparent,'opaque':opaque},'frames':frame_records},ensure_ascii=False))
