"""Actual trial L13, guide target and desktop troop badge; no persistent save writes."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

root=Path(__file__).resolve().parents[3]
base_root=Path(os.getenv('UXP_BASE_ROOT','uxp-base')).resolve()
shots=Path(os.getenv('UX_REVIEW_DIR','/tmp/qa-battle-readability'))
shots.mkdir(parents=True,exist_ok=True)
urls={'before':os.getenv('UXP_BEFORE_URL','http://127.0.0.1:8025/squad/'),'after':os.getenv('UXP_AFTER_URL','http://127.0.0.1:8024/squad/')}
driver="""
window.qaGuideRead=()=>{
  const at=guidePoint?.at,r=renderer,sr=document.getElementById('guideSpot'),box=sr.hidden?null:sr.getBoundingClientRect().toJSON();
  return {at,box,visible:at?.foeId!==undefined?r.foeGuideBox?.(at.foeId):null,alive:at?.foeId!==undefined?s.foes.some(f=>f.id===at.foeId&&f.elite==='cannon'&&f.alive):null};
};
window.qaBadgeRead=()=>{
  const r=renderer,info=r.info,members=info.squad.members.map(m=>m.x*info.cssPer),badge=r.countHudAnchor;
  return {badge,members,center:s.squad.x,t:s.t,n:s.squad.n,
    gap:badge&&members.length?Math.min(...members.map(x=>Math.max(badge.left-x,x-badge.right,0))):null};
};
"""
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or None,args=['--no-sandbox'])
    for w,h in ((320,568),(360,640),(390,844),(1363,936)):
        old=None
        for label in (('before','after') if w>=390 else ('after',)):
            tree=base_root if label=='before' else root
            src=(tree/'squad/assets/main.js').read_text(encoding='utf-8')
            pctx=browser.new_context(viewport={'width':w,'height':h},is_mobile=w<600,has_touch=w<600,service_workers='block',reduced_motion='reduce')
            p=pctx.new_page()
            errors=[]
            p.on('pageerror',lambda e:errors.append(str(e)))
            p.route('**/assets/main.js*',lambda r:r.fulfill(body=src+'\n'+driver,content_type='text/javascript'))
            p.goto(urls[label]+'testlab/play.html?stage=13&gear=high&hero=mungchi',wait_until='domcontentloaded')
            p.wait_for_function("window.qaBadgeRead && __squad.mode==='play' && qaBadgeRead().badge && qaBadgeRead().members.length",timeout=60000)
            badge=p.evaluate('qaBadgeRead()')
            p.screenshot(path=shots/f'{w}x{h}-qa-badge-{label}.png')
            if label=='before':old=badge
            if w>=600 and label=='after':
                assert badge['gap']+50<old['gap'],(old,badge)
                assert abs(badge['badge']['top']-old['badge']['top'])<6,(old,badge)
            for i in range(350):
                p.wait_for_timeout(120)
                if p.locator('#guideOk').is_visible():
                    if '대포' in p.locator('#guideHead').inner_text():
                        break
                    p.wait_for_timeout(300)
                    p.locator('#guideOk').click()
            else:raise AssertionError(('cannon guide not observed',w,label,p.evaluate('__squad.mode')))
            info=p.evaluate('qaGuideRead()')
            if label=='after':
                assert info['at']['foeId'] is not None and info['alive'],info
                if info['box']:
                    a,b=info['box'],info['visible']
                    assert b and a['left']>=b['left']-1 and a['right']<=b['right']+1 and a['top']>=b['top']-1 and a['bottom']<=b['bottom']+1,info
                else: assert info['visible'] is None or (info['visible']['right']-info['visible']['left']<=14 or info['visible']['bottom']-info['visible']['top']<=14),info
            p.screenshot(path=shots/f'{w}x{h}-qa-cannon-{label}.png')
            print('PASS readability',w,label,badge,info,flush=True)
            assert not errors,errors
            pctx.close()
    browser.close()
