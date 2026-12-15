"""Build runtime pixel data from the preserved AP-BT candidate PNGs (Pillow required)."""
from pathlib import Path
from PIL import Image
import base64, json, subprocess

ROOT = Path(__file__).resolve().parents[2]
B = ROOT / 'squad/art-concepts/remaster/batches'
OUT = ROOT / 'squad/assets/pix'
def manifest(path):
    return json.loads((B / path).read_text())
def b64(data):
    return base64.b64encode(data).decode('ascii')
def packed(frames):
    # Some source sheets contain more colors than the indexed runtime format.
    unique = set()
    for im in frames:
        unique.update(im.get_flattened_data())
        if len(unique) > 255: break
    if len(unique) > 255:
        w,h = frames[0].size
        strip = Image.new('RGBA',(w*len(frames),h))
        for i,im in enumerate(frames): strip.paste(im,(i*w,0))
        strip = strip.quantize(colors=192,method=Image.Quantize.FASTOCTREE).convert('RGBA')
        frames = [strip.crop((i*w,0,(i+1)*w,h)) for i in range(len(frames))]
    colors = [(0, 0, 0, 0)]
    lookup = {colors[0]: 0}
    encoded = []
    for image in frames:
        indices = bytearray()
        for rgba in image.convert('RGBA').get_flattened_data():
            if rgba[3] < 100:
                rgba = colors[0]
            else:
                rgba = (*rgba[:3], 255)
            if rgba not in lookup:
                if len(colors) >= 256:
                    raise ValueError('palette exceeds 256 colors')
                lookup[rgba] = len(colors)
                colors.append(rgba)
            indices.append(lookup[rgba])
        runs = bytearray()
        i = 0
        while i < len(indices):
            j = i + 1
            while j < len(indices) and indices[j] == indices[i] and j - i < 255:
                j += 1
            runs.extend((j - i, indices[i]))
            i = j
        encoded.append(b64(runs))
    return {'palette': [None if not i else '#%02x%02x%02x' % c[:3] for i, c in enumerate(colors)], 'frames': encoded}

def fit(image, size):
    # Candidates already contain their outline. Keep their aspect and bottom contact.
    w, h = size
    ratio = min(w / image.width, h / image.height)
    nw, nh = max(1, round(image.width * ratio)), max(1, round(image.height * ratio))
    image = image.resize((nw, nh), Image.Resampling.NEAREST)
    result = Image.new('RGBA', size)
    result.paste(image, ((w - nw) // 2, h - nh))
    return result

# Existing outlined runtime cells are the geometry authority.
js = """import {SHEETS} from './squad/assets/pix/art.js';
import {frameRaster,outline} from './squad/assets/pix/raster.js';
let out={};for(let [n,s] of Object.entries(SHEETS)){let r=outline(frameRaster(s.frames[0],typeof s.pal==='string'?{}:s.pal),'#000000');out[n]=[r.w,r.h,s.frames.length];}console.log(JSON.stringify(out));"""
geo = json.loads(subprocess.check_output(['node','--input-type=module','-e',js], cwd=ROOT))
sprites = {}
def add(name, file, rects, logical, scale=2):
    source = Image.open(ROOT / file).convert('RGBA')
    high = []
    for rect in rects:
        x,y,w,h = rect
        high.append(fit(source.crop((x,y,x+w,y+h)), (logical[0]*scale, logical[1]*scale)))
    low = [im.resize(logical, Image.Resampling.BOX) for im in high]
    # Each source is separately quantized already. Box reduction may add colors.
    strip = Image.new('RGBA', (logical[0] * len(low), logical[1]))
    for i, im in enumerate(low): strip.paste(im, (i * logical[0], 0))
    strip = strip.quantize(colors=64, method=Image.Quantize.FASTOCTREE).convert('RGBA')
    low = [strip.crop((i*logical[0], 0, (i+1)*logical[0], logical[1])) for i in range(len(low))]
    sprites[name] = {'size': list(logical), 'scale': scale, 'source': file, 'high': packed(high), 'low': packed(low)}
def rect_dict(r):
    return [r['x'],r['y'],r['w'],r['h']] if isinstance(r,dict) else r
def production(name, a, logical=None, scale=2):
    p = a['production']
    rects = [rect_dict(f['rect']) for f in p['frameOrder']]
    add(name,p['file'],rects, logical or geo[name][:2], scale)

a = manifest('BT-ART-01/ap2/manifest.json')['units']
for name, item in zip(['soldier','sq10','sq100','sq1000','medic','sniper','rocket','flame'],a):
    add(name,item['path'],[rect_dict(f['rect']) for f in item['rects']],geo[name][:2])
for a in manifest('BT-ART-02/manifest.json')['assets']:
    name = 'hero_' + a['character']
    if name in geo:
        production(name,a)
for a in manifest('BT-ART-03/common/manifest.json')['assets']:
    name = a['type']
    production(name,a)
for a in manifest('BT-ART-03/special/manifest.json')['produced']:
    add('bt_foe_' + a['name'],a['path'],[rect_dict(f['rect']) for f in a['frameRects']],geo['grunt'][:2])
for a in manifest('BT-ART-04/manifest.json')['assets']:
    bid = a['catalogId'].split(':')[1]
    name = 'boss' if bid == 'desert' else 'boss_' + bid
    production(name,a,scale=1)
field = manifest('BT-ART-05/manifest.json')['assets']
for a in field:
    key = a['key']
    p = a['production']
    rects = [rect_dict(f['rect']) for f in a['frameOrder']]
    # Field PNGs have their own preview cells. Use half-size display cells.
    w,h = rects[0][2:]
    add('bt_field_' + key.replace('-','_'),p['file'],rects,[(w+1)//2,(h+1)//2])
    existing = {'rock':'boulder','drum':'drum','roll':'drumRoll','saw':'saw','mine':'landmine'}.get(key)
    if existing:
        add(existing,p['file'],rects,geo[existing][:2])

for a in manifest('BT-ART-06/manifest.json')['assets']:
    p = a['production']
    add('bt_fac_' + a['key'],p['file'],[rect_dict(a['frameOrder'][0]['rect'])],[32,32])

(OUT / 'bt-sprites-data.js').write_text('// Generated by squad/tools/build-bt-art.py. Source PNGs remain in the AP-BT batches.\nexport const BT_SPRITES = ' + json.dumps(sprites,separators=(',',':')) + ';\n')

# Environment data uses small repeating world textures and horizon strips.
# Indexed data retains alpha and is decoded once when a region is first used.
def plane(path, size, strip=False):
    im = Image.open(ROOT / path).convert('RGBA')
    im = im.resize(size, Image.Resampling.BOX)
    # Reduce color contrast so foreground actors and gates remain dominant.
    from PIL import ImageEnhance
    im = ImageEnhance.Color(im).enhance(.65)
    im = im.quantize(colors=48, method=Image.Quantize.FASTOCTREE).convert('RGBA')
    return packed([im])
env = {}
for region in manifest('BT-ART-09/manifest.json')['regions']:
    key = {'P02':'snow','P03':'city','P04':'forest','P05':'lava','P06':'park'}[region['regionId']]
    layers = region['assets']
    road = next(x for x in layers if x['class'] == 'road-tile')['additionalRepeatableVariant']
    env[key] = {
        'far': plane(layers[0]['hd2']['path'],[96,64]),
        'mid': plane(layers[1]['hd2']['path'],[96,32]),
        'road': plane(road['hd2']['path'],[64,64]),
        'sources': [layers[0]['hd2']['path'],layers[1]['hd2']['path'],road['hd2']['path']]
    }
    for i,a in enumerate([layers[2],layers[4],layers[5]]):
        name = 'bt_env_' + key + '_' + str(i)
        size = [40,14] if i == 0 else [24,26]
        add(name,a['hd2']['path'],[[0,0,a['hd2']['width'],a['hd2']['height']]],size)
(OUT / 'bt-sprites-data.js').write_text('// Generated by squad/tools/build-bt-art.py. Source PNGs remain in the AP-BT batches.\nexport const BT_SPRITES = ' + json.dumps(sprites,separators=(',',':')) + ';\n')
(OUT / 'bt-environment-data.js').write_text('// Generated by squad/tools/build-bt-art.py.\nexport const BT_ENV = ' + json.dumps(env,separators=(',',':')) + ';\n')
print('Built',len(sprites),'sprite sheets and',len(env),'regional textures')
