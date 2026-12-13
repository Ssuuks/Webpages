"""Actual Chromium/IndexedDB with a one-operation delay, no injected product state after boot."""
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
        if self.path=='/defense-fixture.html':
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
  Object.assign(game.progress,{maxL:61,cur:19,endSeen:1,firstEndingGift:true,moved:true,stars:Object.fromEntries(Array.from({length:60},(_,i)=>[i+1,1]))});
  game.roster.members['mate:mungchi']={level:2,star:1,resonance:0};
  game.roster.deck.lead='mate:mungchi';
  game.wallet.balances['currency:coins']=50000; game.wallet.balances['currency:parts']=100;
  game.app.set.autoSkill=automatic;
  Object.assign(game.app,{seenSim:SIM});
  Object.assign(game.app.tips,{townStory:1,story:1,endgame:1,moved:1});
  const db=createIndexedDbAdapter({indexedDB});
  const repo=createRepository({adapter:db,identity:await appIdentity(),writerId:'defense-fixture'});
  const r=await repo.create(game); if(!r.ok)throw Error(JSON.stringify(r));
  await db.close();
}"""

with sync_playwright() as p:
    b=p.chromium.launch(executable_path=args.chromium,args=['--no-sandbox'])
    c=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
    g=c.new_page();errors=[];g.on('pageerror',lambda e:errors.append(str(e)))
    def tap(id):g.locator(id).tap(timeout=5500)
    def drain(m=None):
        for _ in range(32):
            if g.locator('#scrStory').is_visible():tap('#storySkip')
            elif g.locator('#scrJoin').is_visible():tap('#joinLater')
            elif g.locator('#scrNotice').is_visible():g.locator('#noticeBtns button').first.tap(timeout=5500)
            elif m is None or g.evaluate('__squad.mode')==m:return
            g.wait_for_timeout(420)
        raise AssertionError('pending overlays / '+str(g.evaluate('__squad.mode')))
    def state():
        return g.evaluate('({coins:__squad.data.coins,parts:__squad.data.parts,rev:__squad.app.revision,mode:__squad.mode,prep:__squad.app.game().app.defensePrep,active:__squad.app.active()})')
    g.goto(url+'/defense-fixture.html');g.evaluate(seed,False)
    g.goto(url+'/squad/',wait_until='domcontentloaded')
    g.wait_for_function('window.__squad?.mode==="title"')
    g.wait_for_timeout(1550);drain();tap('#raidBand');drain('raid')
    tap('#rdConsBox summary');g.locator('#rdCons button:enabled').first.tap()
    assert g.locator('#rdCons button[aria-pressed="true"]').count()==1
    before=state()
    g.evaluate("""() => {
       const proto=SubtleCrypto.prototype,original=proto.digest;
       proto.digest=function(...xs){
          proto.digest=original;
          return new Promise((resolve,reject)=>{window.releaseDigest=()=>original.apply(this,xs).then(resolve,reject);});
       };
    }""")
    tap('#rdGo'); g.wait_for_function('typeof window.releaseDigest==="function"')
    tap('#rdBack')
    assert state()['mode']=='title'
    tap('#btnPlay')
    assert state()['mode']=='title' and state()['active'] is None and state()['coins']==before['coins']
    tap('#btnFacilities')
    g.wait_for_function('!document.querySelector("#townFacilities").hidden')
    g.evaluate('releaseDigest()')
    g.wait_for_function('!!__squad.app.game().app.defensePrep')
    prep=state()
    assert prep['mode']=='title' and prep['coins']==before['coins'] and prep['parts']==before['parts']
    g.reload(wait_until='domcontentloaded');g.wait_for_function('window.__squad?.mode==="title"')
    assert state()['prep']==prep['prep'] and state()['coins']==before['coins']
    g.wait_for_timeout(900);drain();tap('#raidBand');drain('raid')
    assert g.locator('#rdGo b').inner_text()=='방어전 시작'
    g.locator('#rdGo').evaluate('e=>{e.click();e.click();}')
    g.wait_for_function('__squad.mode==="play"&&__squad.state.mode==="raid"')
    after=state()
    assert after['prep'] is None and after['coins']==before['coins']-266 and after['parts']==before['parts']
    assert not errors,errors
    print('delayed preparation blocks only sorties, allows town facilities; no debit until explicit start; reload and rapid double launch charge exactly once',flush=True)
