"""Extract product UI layers from UX-R-ART-03 source sheets."""
from pathlib import Path
from PIL import Image, ImageDraw
import hashlib, json, re

ROOT = Path(__file__).resolve().parents[2]
BATCH = ROOT / 'art-concepts/remaster/batches/UX-R-ART-03'
OUT = ROOT / 'assets/ux-r-art/painted'
SOURCES = {
    'ui': 'ui-ornament-user-v01.webp',
    'management': 'management-user-v01.webp',
    'battle': 'battle-user-v01.webp',
    'extra': 'companion-records-generated-v01.png',
    'icons': 'menu-icons-generated-v01.png',
}
# Coordinates are in the original 1536 x 1024 sheets.
SLICES = {
    'menu-camp': ('icons',(109,109,443,443)),
    'menu-map': ('icons',(601,109,936,443)),
    'menu-mates': ('icons',(1092,109,1428,443)),
    'menu-coins': ('icons',(109,582,443,918)),
    'menu-settings': ('icons',(601,582,936,918)),
    'menu-records': ('icons',(1092,582,1428,918)),
    'button-navy': ('ui',(12,14,378,107)),
    'button-gold': ('ui',(12,108,377,194)),
    'button-parchment': ('ui',(12,197,376,279)),
    'button-disabled': ('ui',(13,281,375,346)),
    'control-next': ('ui',(389,17,495,100)),
    'control-back': ('ui',(389,108,495,189)),
    'control-close': ('ui',(389,196,495,269)),
    'control-check': ('ui',(390,274,496,344)),
    'panel-parchment': ('ui',(5,350,600,610)),
    'panel-navy': ('ui',(603,350,1095,605)),
    'panel-landscape': ('ui',(1104,309,1531,569)),
    'dialogue-plate': ('ui',(10,624,470,798)),
    'footer-plate': ('ui',(10,800,470,890)),
    'divider': ('ui',(1170,923,1502,956)),
    'icon-chat': ('ui',(1120,65,1221,161)),
    'icon-mail': ('ui',(1224,62,1325,162)),
    'icon-bell': ('ui',(1327,62,1427,163)),
    'icon-settings': ('ui',(1429,64,1529,163)),
    'icon-flag': ('ui',(1109,683,1190,763)),
    'icon-book': ('ui',(1193,683,1276,765)),
    'icon-mates': ('ui',(1277,684,1358,765)),
    'icon-bag': ('ui',(1361,684,1443,765)),
    'badge-star': ('ui',(1103,793,1215,897)),
    'badge-guard': ('ui',(1215,794,1317,897)),
    'progress-blue': ('ui',(1128,176,1523,217)),
    'progress-gold': ('ui',(1127,231,1524,275)),
    'management-button-navy': ('management',(1207,511,1532,593)),
    'management-button-paper': ('management',(1207,594,1533,671)),
    'management-level': ('management',(307,585,728,759)),
    'management-row': ('management',(306,762,727,843)),
    'management-locked': ('management',(307,845,728,921)),
    'management-divider': ('management',(1165,928,1493,958)),
    'result-victory': ('management',(733,550,1209,775)),
    'result-defeat': ('management',(736,775,1204,1006)),
    'battle-pause': ('battle',(1387,15,1526,157)),
    'battle-card-blue': ('battle',(253,185,485,476)),
    'battle-card-gold': ('battle',(493,185,726,480)),
    'battle-card-flag': ('battle',(734,185,968,480)),
    'battle-card-green': ('battle',(972,185,1208,480)),
    'battle-chest': ('battle',(43,490,192,607)),
    'battle-bag': ('battle',(374,492,482,603)),
    'battle-star': ('battle',(866,494,969,595)),
    'battle-lock': ('battle',(1276,492,1374,599)),
    'extra-portrait-frame': ('extra',(8,6,767,324)),
    'extra-growth-frame': ('extra',(812,8,1495,320)),
    'extra-reward': ('extra',(12,335,762,560)),
    'extra-record': ('extra',(808,365,1497,551)),
    'extra-bond': ('extra',(91,572,683,855)),
    'extra-star': ('extra',(936,600,1371,826)),
    'extra-progress': ('extra',(31,881,745,992)),
    'extra-button': ('extra',(810,855,1499,1014)),
}
# The battle sheet has an opaque background. Keep only the illustrated tile outlines.
BATTLE_POLYS = {
    'battle-pause': [(0.5,0),(0.78,.06),(.96,.25),(1,.5),(.95,.77),(.75,.95),(.5,1),(.23,.94),(.05,.75),(0,.5),(.05,.24),(.25,.05)],
}
def main():
    OUT.mkdir(parents=True,exist_ok=True)
    images={k:Image.open(BATCH/'sources'/v).convert('RGBA') for k,v in SOURCES.items()}
    entries=[]
    css=(ROOT/'assets/ux-r-painted.css').read_text()
    bound=set(re.findall(r'painted/([a-z0-9-]+)-v01\.webp',css))
    for name,(source,box) in SLICES.items():
        if name not in bound: continue
        im=images[source].crop(box)
        if source=='battle':
            w,h=im.size
            mask=Image.new('L',im.size)
            d=ImageDraw.Draw(mask)
            if name in BATTLE_POLYS:
                d.polygon([(round(x*(w-1)),round(y*(h-1))) for x,y in BATTLE_POLYS[name]],fill=255)
            elif name.startswith('battle-card'):
                d.polygon([(int(w*.06),int(h*.06)),(int(w*.44),int(h*.06)),(w//2,0),(int(w*.56),int(h*.06)),(int(w*.94),int(h*.06)),(w-2,int(h*.11)),(w-2,int(h*.94)),(int(w*.56),int(h*.97)),(w//2,h-2),(int(w*.44),int(h*.97)),(2,int(h*.94)),(2,int(h*.11))],fill=255)
            else:
                d.ellipse((5,4,w-5,h-5),fill=255) if name=='battle-star' else d.polygon([(int(w*.15),int(h*.12)),(int(w*.8),int(h*.06)),(w-3,int(h*.25)),(w-5,int(h*.87)),(int(w*.12),h-3),(2,int(h*.35))],fill=255)
            im.putalpha(mask)
        else:
            px=im.load()
            for y in range(im.height):
                for x in range(im.width):
                    r,g,b,a=px[x,y]
                    # Remove low-alpha fringe and saturated red matte pixels.
                    if a<70 or (r>175 and g<85 and r>g*2.1 and r>b*1.5):
                        px[x,y]=(r,g,b,0)
        bounds=im.getchannel('A').getbbox()
        if bounds: im=im.crop(bounds)
        path=OUT/(name+'-v01.webp')
        im.save(path,'WEBP',quality=94,method=6,exact=True)
        entries.append({'path':str(path.relative_to(ROOT.parent)),'source':SOURCES[source],'box':box,'size':im.size,'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'status':'PRODUCT_BOUND'})
    (BATCH/'manifest.json').write_text(json.dumps({'batch':'UX-R-ART-03','sources':SOURCES,'assets':entries},ensure_ascii=False,indent=2)+'\n')
if __name__=='__main__': main()
