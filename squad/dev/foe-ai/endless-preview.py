"""Before/after of an endless run in the real game (360 px wide): base checkout under /_base/ vs PR head.

Same seeded Math.random on both sides (same map), same save, auto-play bot (__squad.auto). Captures the field
10 s into segments 2, 4 and 6 and logs troops each second. Nothing is uploaded. Usage:
  python squad/dev/foe-ai/endless-preview.py http://127.0.0.1:8062/ OUT_DIR
"""
import json, sys, pathlib, time
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont

ROOT, OUT = sys.argv[1].rstrip('/') + '/', pathlib.Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
SIDES = (('before', '_base/squad/', '지금(main)'), ('after', 'squad/', 'PR 적용 후'))
SEGS = (2, 4, 6)
LIMIT_S = 420
FONT = next((p for p in ['/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc', '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'] if pathlib.Path(p).exists()), None)
font = ImageFont.truetype(FONT, 22) if FONT else ImageFont.load_default()
SAVE = {"plays": 1, "coins": 300, "maxL": 61, "cur": 3, "stars": {str(i + 1): 3 for i in range(65)}, "seenSim": 11,
        "endless": {"best": 5, "unl": 3, "kings": 5}, "tips": {"moved": 1, "story": 1, "endgame": 1, "townStory": 1}}
INIT = """(()=>{let x=20261220>>>0;Math.random=()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};
if(location.protocol==='http:'&&!localStorage.getItem('squad.v1'))localStorage.setItem('squad.v1',%s);})();""" % json.dumps(json.dumps(SAVE))
PROBE = "()=>{const s=__squad.state;return s&&s.endless?{mode:__squad.mode,seg:s.endless.seg,n:s.squad.n,lost:s.stats?.lost??null}:{mode:__squad.mode}}"

def run_side(browser, prefix):
    ctx = browser.new_context(viewport={'width': 360, 'height': 780}, device_scale_factor=2, has_touch=True, is_mobile=True)
    ctx.add_init_script(INIT)
    page, errors = ctx.new_page(), []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(ROOT + prefix + '?endless=1&unl=3', wait_until='domcontentloaded', timeout=120000)
    page.wait_for_function("window.__squad?.mode==='title'", timeout=120000)
    page.evaluate('__squad.startEndless()')
    page.wait_for_function("__squad.mode==='card' && __squad.state?.endless", timeout=60000)
    page.locator('#cardGo').evaluate('e=>e.click()')
    page.wait_for_function("['play','pause'].includes(__squad.mode)", timeout=60000)
    page.evaluate('__squad.auto=true')
    log, shots, seen, t0 = [], {}, {}, time.time()
    while time.time() - t0 < LIMIT_S:
        st = page.evaluate(PROBE)
        st['t'] = round(time.time() - t0, 1); log.append(st)
        seg = st.get('seg')
        if seg in SEGS and seg not in shots:
            seen.setdefault(seg, st['t'])
            if st['t'] - seen[seg] >= 10 and st.get('mode') == 'play':
                path = OUT / f"{prefix.strip('/').replace('/', '-') or 'head'}-seg{seg}.png"
                page.screenshot(path=str(path)); shots[seg] = (path, st)
        if st.get('mode') in ('title', 'result', 'over') and len(log) > 5 and st.get('seg') is None:
            break
        if len(shots) == len(SEGS):
            break
        time.sleep(1)
    ctx.close()
    return {'shots': shots, 'log': log, 'errors': errors}

with sync_playwright() as p:
    browser = p.chromium.launch()
    res = {side: run_side(browser, prefix) for side, prefix, _ in SIDES}
    browser.close()

def first_n(log):
    out = {}
    for l in log:
        if l.get('seg'): out.setdefault(str(l['seg']), l['n'])
    return out

rows = [k for k in SEGS if any(k in res[s]['shots'] for s, _, _ in SIDES)]
w, h, pad, head = 720, 1560, 12, 74
sheet = Image.new('RGB', (pad + 2 * (w + pad), max(1, len(rows)) * (h + head + pad) + pad), (16, 20, 32))
d = ImageDraw.Draw(sheet)
for r, k in enumerate(rows):
    y = pad + r * (h + head + pad)
    for c, (side, _, tag) in enumerate(SIDES):
        x = pad + c * (w + pad)
        shot = res[side]['shots'].get(k)
        d.text((x, y), f'{k}구간 · {tag}', fill=(250, 220, 120), font=font)
        if shot:
            d.text((x, y + 30), f"병력 {shot[1]['n']} · 시작 후 {shot[1]['t']:.0f}초", fill=(220, 230, 255), font=font)
            sheet.paste(Image.open(shot[0]).resize((w, h)), (x, y + head))
        else:
            d.text((x, y + 30), '이 구간까지 못 감', fill=(255, 140, 140), font=font)
sheet.save(OUT / 'endless-sheet.png', optimize=True)
summary = {side: {'reached': max([l.get('seg') or 0 for l in res[side]['log']] or [0]),
                  'seconds': res[side]['log'][-1]['t'] if res[side]['log'] else 0,
                  'troops_by_seg_start': first_n(res[side]['log']),
                  'errors': res[side]['errors']} for side, _, _ in SIDES}
(OUT / 'endless-results.json').write_text(json.dumps(summary, ensure_ascii=False, indent=1))
print(json.dumps(summary, ensure_ascii=False))
if any(v['errors'] for v in summary.values()):
    sys.exit(1)
