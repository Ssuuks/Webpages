"""Actual mobile-sized Chromium skill input with isolated progress only.
Run: python squad/tests/ar-s8/skill-browser.py --chromium /path/to/chromium
Runs use a natural BR charge, not injected hero state or the debug battle bot.
"""
import argparse
import os
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright, TimeoutError as PlaywrightTimeout

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--chromium')
args=parser.parse_args()
os.chdir(Path(__file__).resolve().parents[3])

class Local(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
    def do_GET(self):
        if self.path=='/skill-fixture.html':
            self.send_response(200); self.send_header('Content-Type','text/html')
            self.end_headers(); self.wfile.write(b'<!doctype html>')
        else: super().do_GET()

server=ThreadingHTTPServer(('127.0.0.1',0),Local)
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}'

seed="""async (automatic)=> {
  const dir='/squad/assets/';
  const [{createIndexedDbAdapter},{createRepository},{createGame},{appCatalog,appIdentity},{SIM}]=await Promise.all(
    ['persistence/idb.js','persistence/repository.js','app/game.js','app/catalog.js','core.js'].map(p=>import(dir+p)));
  const game=structuredClone(createGame(appCatalog));
  Object.assign(game.progress,{maxL:3,cur:3,moved:true,stars:{1:1,2:1}});
  game.roster.members['mate:mungchi']={level:2,star:1,resonance:0};
  game.roster.deck.lead='mate:mungchi';
  game.roster.upgrades.start=10;
  game.app.set.autoSkill=automatic;
  Object.assign(game.app,{seenSim:SIM});
  Object.assign(game.app.tips,{townStory:1,story:1,endgame:1,moved:1});
  const db=createIndexedDbAdapter({indexedDB});
  const repo=createRepository({adapter:db,identity:await appIdentity(),writerId:'skill-fixture'});
  const r=await repo.create(game); if(!r.ok)throw Error(JSON.stringify(r));
  await db.close();
}"""

with sync_playwright() as p:
    b=p.chromium.launch(executable_path=args.chromium,args=['--no-sandbox'])
    for automatic in [False,True]:
        c=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
        g=c.new_page();errors=[];g.on('pageerror',lambda e:errors.append(str(e)))
        g.goto(url+'/skill-fixture.html');g.evaluate(seed,automatic)
        g.goto(url+'/squad/',wait_until='domcontentloaded')
        g.wait_for_function('window.__squad?.mode==="title"')
        g.wait_for_timeout(1050)
        for _ in range(20):
            if g.locator('#scrStory').is_visible(): g.locator('#storySkip').tap(timeout=5000)
            elif g.locator('#scrJoin').is_visible(): g.locator('#joinLater').tap(timeout=5000)
            elif g.locator('#scrNotice').is_visible():
                assert not any(x in g.locator('#noticeTitle').inner_text() for x in ['저장','오류','실패'])
                g.locator('#noticeBtns button').first.tap(timeout=5000)
            else:
                try:
                    g.locator('#btnPlay').tap(timeout=1600)
                    break
                except PlaywrightTimeout:
                    if not any(g.locator('#'+name).is_visible() for name in ('scrStory','scrJoin','scrNotice')):
                        raise
            g.wait_for_timeout(450)
        else: raise AssertionError('launch was blocked by town overlays')
        assert g.evaluate('__squad.app.game().app.set.autoSkill')==automatic
        g.wait_for_function('__squad.mode==="play"&&__squad.state?.hero?.id==="mungchi"')
        g.wait_for_function('__squad.state.tick>12')
        assert not g.evaluate('__squad.auto')
        assert not g.evaluate('__squad.data.set.autoSkill')
        assert g.locator('#set-autoSkill').count()==0
        assert g.locator('#skillBtn').is_visible()
        assert g.evaluate('__squad.state.stats.heroUses')==0
        if not automatic:
            g.locator('#skillBtn').tap()
            assert g.evaluate('__squad.state.stats.heroUses')==0
        for _ in range(120):
            if g.locator('#guide').is_visible():g.locator('#guideOk').tap(timeout=2500)
            if g.evaluate('__squad.state.hero.charge>=1'):
                break
            g.wait_for_timeout(225)
        else: raise AssertionError(g.evaluate('({mode:__squad.mode,t:__squad.state.t,hero:__squad.state.hero,phase:__squad.state.phase,uses:__squad.state.stats.heroUses})'))
        g.wait_for_function('document.querySelector("#skillBtn").classList.contains("ready")')
        assert g.locator('#skillLbl').inner_text()=='준비!'
        g.wait_for_timeout(400)
        assert g.evaluate('__squad.state.stats.heroUses')==0
        # The ready button is deliberately animated, so tap inside its actual bounds.
        box=g.locator('#skillBtn').bounding_box()
        g.touchscreen.tap(box['x']+box['width']/2,box['y']+box['height']/2)
        g.keyboard.down('Space');g.keyboard.down('Space');g.keyboard.up('Space')
        g.wait_for_function('__squad.state.stats.heroUses===1 && document.querySelector("#skillBtn").classList.contains("active")')
        assert g.locator('#skillLbl').inner_text()=='발동 중'
        first=g.evaluate('({uses:__squad.state.stats.heroUses,act:__squad.state.hero.act,charge:__squad.state.hero.charge,p:Number(document.querySelector("#skillBtn").style.getPropertyValue("--p"))})')
        assert first['act']>0 and first['charge']<1
        assert 0.85 < first['p'] <= 1,first
        g.wait_for_timeout(450)
        last=g.evaluate('({uses:__squad.state.stats.heroUses,act:__squad.state.hero.act,p:Number(document.querySelector("#skillBtn").style.getPropertyValue("--p"))})')
        assert last['uses']==1 and last['act']<first['act'] and not errors,(first,last,errors)
        assert 0 < last['p'] < first['p'] <= 1,(first,last)
        assert abs(last['p'] - last['act'] / 5) < 0.006,last
        if not automatic:
            g.locator('#btnPause').tap();g.wait_for_function('__squad.mode==="pause"')
            frozen=g.evaluate('({id:__squad.app.active().runId,act:__squad.state.hero.act,T:__squad.state.hero.T})')
            g.locator('#pSaveQuit').tap();g.wait_for_function('__squad.mode==="title"')
            g.reload(wait_until='domcontentloaded');g.wait_for_function('window.__squad?.mode==="title"')
            g.locator('#resumeGo').tap();g.wait_for_function('__squad.mode==="pause"')
            got=g.evaluate('({id:__squad.app.active().runId,act:__squad.state.hero.act,T:__squad.state.hero.T})')
            assert got==frozen,(frozen,got)
            g.locator('#pResume').tap()
            g.wait_for_function('__squad.mode==="play"&&document.querySelector("#skillBtn").classList.contains("active")')
            p_after=g.evaluate('Number(document.querySelector("#skillBtn").style.getPropertyValue("--p"))')
            assert 0 < p_after <= last['p'],(last,p_after)
            print('active duration and partial ring persist through IndexedDB reload',flush=True)
        assert not errors,errors
        print(f'legacy autoSkill={automatic}, force OFF; one manual cast, real ready/active UI, authoritative use counter; active ring start={first["p"]:.2f}, after 450ms={last["p"]:.2f}',flush=True)
        c.close()
