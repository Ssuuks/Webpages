"""Make clean, non-destructive UI banner variants. Requires Pillow, numpy, scipy."""
from pathlib import Path
import hashlib
import json
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[3]
UI = ROOT / 'assets/ui'
MANIFEST = UI / 'manifest.json'
SPECS = {
    '14': [('button.sortie.clean','buttons/button-sortie-clean-v01.png',
            'art-concepts/remaster/batches/UX-A-14/sources/sortie-blank-v01.png',
            'button.sortie.hero','출격 V06 글자 제거 파생본')],
    '15': [('result.victory.clean','results/result-victory-clean-v01.png',
            'assets/ui/results/result-victory-banner.webp','result.victory.banner','승리 배너 외곽 정리'),
           ('result.defeat.clean','results/result-defeat-clean-v01.png',
            'assets/ui/results/result-defeat-banner.webp','result.defeat.banner','패배 배너 외곽 정리')]
}
def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def produce(batch):
    m = json.loads(MANIFEST.read_text())
    known = {a['id'] for a in m['assets']}
    for ident, rel, source, alternate, usage in SPECS[batch]:
        if ident in known:
            raise ValueError('Already registered: '+ident)
        src = ROOT / source
        rgba = np.array(Image.open(src).convert('RGBA'))
        alpha = rgba[:,:,3]
        labels, _ = ndimage.label(alpha > 10)
        sizes = np.bincount(labels.ravel())
        sizes[0] = 0
        largest = labels == int(sizes.argmax())
        support = ndimage.binary_dilation(largest, iterations=2)
        rgba[:,:,3][~support | (alpha < 3)] = 0
        rgba[:,:,:3][rgba[:,:,3] == 0] = 0
        ys, xs = np.where(rgba[:,:,3] > 0)
        x0,y0 = max(0,int(xs.min())-2),max(0,int(ys.min())-2)
        x1,y1 = min(rgba.shape[1],int(xs.max())+3),min(rgba.shape[0],int(ys.max())+3)
        rgba = rgba[y0:y1,x0:x1]
        out = UI / rel
        Image.fromarray(rgba).save(out, optimize=True)
        h,w = rgba.shape[:2]
        a = rgba[:,:,3]
        category = rel.split('/')[0]
        item = dict(id=ident,path=rel,category=category,usage=usage,
            source=dict(path='squad/'+source,version='v01',sha256=digest(src),
                crop=[x0,y0,w,h],method='alpha component cleanup'),
            width=w,height=h,aspectRatio=w/h,sha256=digest(out),transparent=True,
            alpha=dict(transparentPixels=int((a==0).sum()),partialPixels=int(((a>0)&(a<255)).sum())),
            recommendedDisplay=[270,90] if category=='buttons' else [round(w*.5),round(h*.5)],
            renderMode='fixed-ratio',contentSafeArea=None,containsBakedText=False,
            states={},alternateOf=alternate,
            status=dict(production='complete',review='candidate',userAccepted=False,productLinked=False))
        if category=='buttons':
            item['contentSafeArea']=[round(w*.28),round(h*.34),round(w*.44),round(h*.32)]
        m['assets'].append(item)
    MANIFEST.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n')
    print('UX-A-'+batch, len(SPECS[batch]))

if __name__ == '__main__':
    produce(sys.argv[1])
