"""Actual 390x844 Chromium/mobile product navigation, settings and basic upgrades.
Run: python squad/tests/ar-s8/town-platform-browser.py --chromium /path/to/chromium
Only initial progress/budget is seeded in isolated localhost IndexedDB.
"""
import argparse
import os
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--chromium')
args=parser.parse_args()
os.chdir(Path(__file__).resolve().parents[3])

class Local(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
    def do_GET(self):
        if self.path=='/town-fixture.html':
            self.send_response(200); self.send_header('Content-Type','text/html')
            self.end_headers(); self.wfile.write(b'<!doctype html>')
        else: super().do_GET()

server=ThreadingHTTPServer(('127.0.0.1',0),Local)
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}'
seed="""async ()=>{
  const dir='/squad/assets/';
  const [{createIndexedDbAdapter},{createApp},{createCommands},{appCatalog},{SIM}]=await Promise.all(
    ['persistence/idb.js','app/app.js','app/commands.js','app/catalog.js','core.js'].map(p=>import(dir+p)));
  const c=createCommands({catalog:appCatalog});
  const db=createIndexedDbAdapter({indexedDB});
  const app=await createApp({adapter:db,catalog:appCatalog,channel:null,lock:{acquire:async()=>true},
    handlers:{...c.handlers,seed(tx){
      tx.editProgress(p=>{p.maxL=3;p.cur=3;p.stars={1:1,2:1};});
      tx.patchApp(a=>{a.seenSim=SIM;Object.assign(a.tips,{townStory:1,story:1,endgame:1,moved:1});});
      tx.run('M04',{type:'wallet.change',changes:[{id:'currency:coins',delta:10000}]},{internal:true});
      return {};
    }},settlers:c.settlers,log:null});
  const r=await app.dispatch({type:'seed'}); if(!r.ok)throw Error(JSON.stringify(r));
  await db.close();
}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=args.chromium,args=['--no-sandbox'])
    c=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
    c.add_init_script("""if(!('vibrate' in navigator)) Object.defineProperty(navigator,'vibrate',{value:()=>true});
      if(!('wakeLock' in navigator)) Object.defineProperty(navigator,'wakeLock',{value:undefined});""")
    g=c.new_page(); errors=[]; g.on('pageerror',lambda e:errors.append(str(e)))
    g.goto(url+'/town-fixture.html')
    g.evaluate(seed)
    g.goto(url+'/squad/',wait_until='domcontentloaded')
    g.wait_for_function('window.__squad?.mode==="title"')
    def drain_overlays():
        for _ in range(16):
            if g.locator('#scrStory').is_visible() and g.locator('#storySkip').is_visible():
                g.locator('#storySkip').tap(timeout=3500)
            elif g.locator('#scrJoin').is_visible():
                g.locator('#joinLater').tap(timeout=3500)
            elif g.locator('#scrNotice').is_visible():
                title=g.locator('#noticeTitle').inner_text()
                assert not any(word in title for word in ['저장','오류','실패']),title
                g.locator('#noticeBtns button').first.tap(timeout=3500)
            else:
                return
            g.wait_for_timeout(350)
        raise AssertionError('story or acquisition did not finish')
    drain_overlays()

    # Current town backdrop deliberately suspends the background combat renderer.
    g.wait_for_function('window.__squad?.state')
    snapshot='({rev:__squad.app.revision,day:__squad.data.town.day,coins:__squad.data.coins,active:__squad.app.active(),tick:__squad.state.tick})'
    for _ in range(15):
        if g.evaluate('async()=>{const r=__squad.app.revision;await new Promise(ok=>setTimeout(ok,450));return __squad.app.revision===r}'): break
    else: raise AssertionError('boot did not settle')
    before=g.evaluate(snapshot)
    g.wait_for_timeout(650)
    after=g.evaluate(snapshot)
    assert before['active'] is None and after['active'] is None
    assert {k:v for k,v in before.items() if k!='tick'}=={k:v for k,v in after.items() if k!='tick'},(before,after)
    assert before['tick']==after['tick'],(before,after)
    drain_overlays()
    print('town backdrop idles without running combat or mutating save, day or coins',flush=True)

    for key,label in [('start','훈련소'),('fire','대장간'),('coin','보급창')]:
        drain_overlays()
        print('opening '+label,flush=True)
        g.locator('#btnFacilities').tap(timeout=6000)
        g.locator('#townFacilityList').get_by_role('button').filter(has_text=label).tap(timeout=6000)
        g.wait_for_function('window.__squad?.mode==="upg"')
        assert g.locator('#upgTitle').inner_text()==label
        button=g.locator('#upgList .buy')
        cost=int(''.join(x for x in button.inner_text() if x.isdigit()))
        expected=g.evaluate('async k=>{const s=await import("/squad/assets/store.js");return s.upgCost(__squad.data.upg[k]);}',key)
        assert cost==expected
        before=g.evaluate('k=>[__squad.data.upg[k],__squad.data.coins]',key)
        # Two synchronous events on the exact same visible row, modeling a fast repeat before re-render.
        button.evaluate('el=>{el.click();el.click();}')
        g.wait_for_function('([k,n,c])=>__squad.data.upg[k]===n&&__squad.data.coins===c',
                            arg=[key,before[0]+1,before[1]-cost])
        g.locator('#upgBack').tap()
        g.wait_for_function('window.__squad?.mode==="title"')
    print('all three upgrade buttons charge displayed costs once and advance their own levels',flush=True)

    g.locator('#btnTownMenu').tap();g.locator('#btnSet').tap()
    settings=['sound','music','vibe','autoSkill','shake','preview','low','hitbox']
    wanted={}
    for key in settings:
        box=g.locator('#set-'+key); new=not box.is_checked()
        box.set_checked(new)
        g.wait_for_function('([k,v])=>__squad.app.game().app.set[k]===v',arg=[key,new])
        wanted[key]=new
    assert g.evaluate('__squad.hitbox')==wanted['hitbox']
    saved=g.evaluate('({coins:__squad.data.coins,upg:__squad.data.upg})')
    g.reload(wait_until='domcontentloaded')
    g.wait_for_function('window.__squad?.mode==="title"')
    assert g.evaluate('({coins:__squad.data.coins,upg:__squad.data.upg})')==saved
    assert all(g.evaluate('(k)=>__squad.app.game().app.set[k]',key)==val for key,val in wanted.items())
    assert g.evaluate('__squad.hitbox')==wanted['hitbox']
    print('eight settings and all upgrade balances survive actual IndexedDB reload',flush=True)

    drain_overlays()
    g.locator('#btnPlay').tap()
    if g.locator('#scrStory').is_visible(): drain_overlays()
    g.wait_for_function('window.__squad?.mode==="play"')
    g.wait_for_function('__squad.state?.tick>15')
    assert g.locator('#hudL').inner_text()=='3'
    assert g.evaluate('({start:__squad.app.active().payload.start, fire:__squad.app.active().payload.fire})')=={'start':14,'fire':1}
    hud=g.evaluate(r"""()=>({real:__squad.data.coins+__squad.state.stats.coins,
      aria:document.querySelector('#hudCoins').getAttribute('aria-label'),
      fill:Number(document.querySelector('#hudBar').style.transform.match(/scaleX\(([^)]+)\)/)[1])})""")
    assert int(''.join(x for x in hud['aria'] if x.isdigit()))==hud['real'],hud
    assert 0<hud['fill']<1,hud
    g.wait_for_function('p=>Number(document.querySelector("#hudBar").style.transform.match(/scaleX\\(([^)]+)\\)/)[1])>p',arg=hud['fill'])
    assert not errors,errors
    print('actual L3 HUD exposes authoritative coins, level and ascending progress',flush=True)
