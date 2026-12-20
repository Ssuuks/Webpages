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
# before = 기준(main) 제품 무한모드, after = PR 제품 무한모드(v2.117.0부터 새 출격은 V3 성장),
# v3 = Test Lab 메모리 프로필(testlab/town.html)의 ?v3=1 표준 출격(64명·화력 10). 제품 페이지는 ?v3=1을 무시하고, 시험판 정산은 메모리 앱에만 남는다.
SIDES = (('before', '_base/squad/', '', '지금(main)'), ('after', 'squad/', '', 'PR 제품'), ('v3', 'squad/testlab/town.html', '&v3=1', 'Test Lab V3 출격'))
SEGS = (2, 4, 6)
LIMIT_S = 420
FONT = next((p for p in ['/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc', '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'] if pathlib.Path(p).exists()), None)
font = ImageFont.truetype(FONT, 22) if FONT else ImageFont.load_default()
INIT = """(()=>{let x=20261220>>>0;Math.random=()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};})();"""
PROBE = "()=>{const s=__squad.state;return s&&s.endless?{mode:__squad.mode,seg:s.endless.seg,n:s.squad.n,z:Math.round(s.squad.z),phase:s.phase}:{mode:__squad.mode}}"

def run_side(browser, prefix, extra=''):
    ctx = browser.new_context(viewport={'width': 360, 'height': 780}, device_scale_factor=2, has_touch=True, is_mobile=True)
    ctx.add_init_script(INIT)
    page, errors = ctx.new_page(), []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(ROOT + prefix + '?endless=1&unl=3' + extra, wait_until='domcontentloaded', timeout=120000)
    tag = (prefix.strip('/').replace('/', '-').replace('.html', '') or 'head') + ('-v3' if extra else '')
    page.bring_to_front()
    try:
        page.wait_for_function("window.__squad && window.__squad.app && window.__squad.app.status==='ready'", timeout=120000)
        for _ in range(3):
            page.evaluate("()=>{const g=document.getElementById('guide');if(g&&!g.hidden)g.click();}")
            time.sleep(0.5)
        page.evaluate('__squad.startEndless()')
        page.wait_for_function("['play','pick','card','pause'].includes(__squad.mode)", timeout=60000)
        if page.evaluate('__squad.mode') == 'card':
            page.locator('#cardGo').evaluate('e=>e.click()')
            page.wait_for_function("['play','pick','pause'].includes(__squad.mode)", timeout=60000)
    except Exception as e:
        page.screenshot(path=str(OUT / f'{tag}-boot-fail.png'))
        diag = page.evaluate("()=>({mode:window.__squad?.mode,status:window.__squad?.app?.status,title:document.title,visible:[...document.querySelectorAll('[id]')].filter(e=>!e.hidden&&e.offsetParent).slice(0,40).map(e=>e.id)})")
        print('BOOT FAIL', tag, diag, errors[:5], repr(e)[:300], flush=True)
        ctx.close()
        return {'shots': {}, 'log': [], 'errors': errors or ['boot failed']}
    page.evaluate('__squad.auto=true')
    log, shots, seen, t0 = [], {}, {}, time.time()
    while time.time() - t0 < LIMIT_S:
        st = page.evaluate(PROBE)
        st['t'] = round(time.time() - t0, 1); log.append(st)
        seg = st.get('seg')
        if seg in SEGS and seg not in shots:
            seen.setdefault(seg, st['t'])
            if st['t'] - seen[seg] >= 10 and st.get('mode') == 'play':
                path = OUT / f"{tag}-seg{seg}.png"
                page.screenshot(path=str(path)); shots[seg] = (path, st)
        if len(log) == 15:
            page.screenshot(path=str(OUT / f'{tag}-t15.png'))
        page.evaluate("()=>{const g=document.getElementById('guide');if(g&&!g.hidden){(g.querySelector('button')||g).click();}}")
        if st.get('mode') == 'pause':
            page.evaluate("()=>{window.dispatchEvent(new Event('focus'));const b=document.getElementById('pResume');if(b)b.click();}")
        if st.get('mode') in ('pick',):
            page.evaluate("()=>{const g=document.getElementById('guide');if(g&&!g.hidden)g.click();}")
        if st.get('mode') in ('title', 'result') and len(log) > 5:
            break
        if len(shots) == len(SEGS):
            break
        time.sleep(1)
    ctx.close()
    return {'shots': shots, 'log': log, 'errors': errors}

with sync_playwright() as p:
    browser = p.chromium.launch(args=['--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'])
    res = {side: run_side(browser, prefix, extra) for side, prefix, extra, _ in SIDES}
    browser.close()

def first_n(log):
    out = {}
    for l in log:
        if l.get('seg'): out.setdefault(str(l['seg']), l['n'])
    return out

rows = [k for k in SEGS if any(k in res[s]['shots'] for s, _, _, _ in SIDES)]
w, h, pad, head = 720, 1560, 12, 74
sheet = Image.new('RGB', (pad + len(SIDES) * (w + pad), max(1, len(rows)) * (h + head + pad) + pad), (16, 20, 32))
d = ImageDraw.Draw(sheet)
for r, k in enumerate(rows):
    y = pad + r * (h + head + pad)
    for c, (side, _, _, tag) in enumerate(SIDES):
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
                  'modes': sorted({str(l.get('mode')) + '/' + str(l.get('phase')) for l in res[side]['log']}),
                  'z_samples': [l.get('z') for l in res[side]['log'][::30]],
                  'errors': res[side]['errors']} for side, _, _, _ in SIDES}
(OUT / 'endless-results.json').write_text(json.dumps(summary, ensure_ascii=False, indent=1))
print(json.dumps(summary, ensure_ascii=False))
if any(v['errors'] for v in summary.values()):
    sys.exit(1)
