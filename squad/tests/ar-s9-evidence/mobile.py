"""S9 residual actual mobile UI witnesses. Manual Playwright/Chromium, isolated localhost.
Run: python squad/tests/ar-s9-evidence/mobile.py --chromium /path/to/chromium
Initial progress is seeded; all subsequent frames, card taps and HUD are real product.
Screenshots are evidence for visual review, not pixel-perfect golden comparisons.
A missed natural encounter is a failed witness, not proof that the feature is absent.
"""
import argparse, os, threading, time, json
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--chromium')
parser.add_argument('--out',default='/tmp/s9-proof-mobile')
args=parser.parse_args()
out=Path(args.out).resolve();out.mkdir(parents=True,exist_ok=True)
os.chdir(Path(__file__).resolve().parents[3])

class Local(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
    def do_GET(self):
        if self.path=='/s9-fixture.html':
            self.send_response(200);self.send_header('Content-Type','text/html')
            self.end_headers();self.wfile.write(b'<!doctype html>')
        else: super().do_GET()
server=ThreadingHTTPServer(('127.0.0.1',0),Local)
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}'
seed="""async ()=>{
 const dir='/squad/assets/';
 const [{createIndexedDbAdapter},{createRepository},{createGame,validGame},{appCatalog,appIdentity},{SIM}]=await Promise.all(
 ['persistence/idb.js','persistence/repository.js','app/game.js','app/catalog.js','core.js'].map(p=>import(dir+p)));
 const game=structuredClone(createGame(appCatalog));
 Object.assign(game.progress,{maxL:61,cur:60,endSeen:1,moved:true,stars:Object.fromEntries(Array.from({length:60},(_,i)=>[i+1,1]))});
 game.progress.cyc[2]={maxL:36,cur:35,stars:{},best:{},fails:{},roll:{}};
 game.roster.members['mate:mungchi']={level:8,star:1,resonance:0};
 game.roster.deck.lead='mate:mungchi';
 game.roster.upgrades.start=20;game.roster.upgrades.fire=10;
 game.app.set.autoSkill=false;game.app.seenSim=SIM;
 Object.assign(game.app.tips,{townStory:1,story:1,endgame:1,moved:1});
 if(!validGame(appCatalog,game))throw Error("invalid seed fixture");
 const db=createIndexedDbAdapter({indexedDB});
 const repo=createRepository({adapter:db,identity:await appIdentity(),writerId:'s9-fixture'});
 const r=await repo.create(game);if(!r.ok)throw Error(JSON.stringify(r));await db.close();
}"""
def open_game(b):
    c=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
    g=c.new_page();errors=[];g.on('pageerror',lambda e:errors.append(str(e)))
    g.goto(url+'/s9-fixture.html');g.evaluate(seed)
    g.goto(url+'/squad/?endless=1&unl=3',wait_until='domcontentloaded')
    g.wait_for_function('globalThis.__squad?.mode==="title"');g.wait_for_timeout(1500)
    for _ in range(30):
        if g.locator('#scrStory').is_visible():g.locator('#storySkip').tap()
        elif g.locator('#scrJoin').is_visible():g.locator('#joinLater').tap()
        elif g.locator('#scrNotice').is_visible():
            assert not any(x in g.locator('#noticeTitle').inner_text() for x in ['저장','오류','실패']),g.locator('#scrNotice').inner_text()
            g.locator('#noticeBtns button').first.tap()
        else:break
        g.wait_for_timeout(300)
    else:raise AssertionError('boot overlays block the witness')
    return c,g,errors
def canvas(g,name):
    # Actual live canvas must contain a nontrivial rendered scene. Screenshot is for human visual review.
    info=g.evaluate("""()=>{const c=document.querySelector('#cv'),v=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      const colors=new Set();for(let i=0;i<v.length;i+=28)colors.add(v[i]*65536+v[i+1]*256+v[i+2]);
      return {w:c.width,h:c.height,colors:colors.size}}""")
    assert info['w']>0 and info['h']>0 and info['colors']>12,info
    g.screenshot(path=str(out/(name+'.png')))
def witness(g,cond,timeout=90000):
    until=time.monotonic()+timeout/1000
    while time.monotonic()<until:
        if g.evaluate(cond):return
        if g.locator('#guideOk').is_visible():g.locator('#guideOk').tap(timeout=3000)
        g.wait_for_timeout(70)
    raise AssertionError(f'live witness not reached: {cond}; '+str(g.evaluate(
        '({mode:window.__squad?.mode,tick:window.__squad?.state?.tick,z:window.__squad?.state?.squad?.z,cycle:window.__squad?.state?.cyc})')))

with sync_playwright() as p:
    b=p.chromium.launch(executable_path=args.chromium,args=['--no-sandbox'])
    c,g,errors=open_game(b)
    g.evaluate("()=>{__squad.auto=true;__squad.startLevel(35,{cycle:2,quick:true})}")
    witness(g,'__squad.mode==="play"&&__squad.state.cyc===2',20000)
    witness(g,"__squad.state.newTelegraphs?.some(x=>x.kind==='floorFire'&&x.radius===0.8&&x.z-__squad.state.squad.z>7&&x.z-__squad.state.squad.z<28)",40000)
    seen=g.evaluate("""()=>{const s=__squad.state;return {squadZ:s.squad.z,tick:s.tick,cycle:s.cyc,level:s.L,
      enemy:s.foes.filter(e=>e.elite==='firez').map(e=>[e.x,e.z]),
      hazards:s.newTelegraphs.filter(x=>x.kind==='floorFire').map(o=>({x:o.x,z:o.z,radius:o.radius,judgeAt:o.judgeAt})),
      hud:{level:document.querySelector('#hudL').textContent,coins:__squad.data.coins,n:s.squad.n}}}""")
    assert any(x['radius']==0.8 for x in seen['hazards']),seen
    assert seen['hud']['level']=='35' and seen['hud']['n']>0,seen
    canvas(g,'F05-11-world-fire')
    (out/'F05-11.json').write_text(json.dumps(seen,indent=2))
    assert not errors,errors
    print('F05-11',json.dumps(seen),flush=True)
    c.close();b.close()
