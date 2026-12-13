"""S9 residual actual mobile UI witnesses. Manual Playwright/Chromium, isolated localhost.
Run: python squad/tests/ar-s9-residual/mobile.py --chromium /path/to/chromium
Initial progress is seeded; all subsequent frames, card taps and HUD are real product.
Screenshots are evidence for visual review, not pixel-perfect golden comparisons.
A missed natural encounter is a failed witness, not proof that the feature is absent.
"""
import argparse, os, threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--chromium')
parser.add_argument('--out',default='/tmp/s9-residual-mobile')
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
 const [{createIndexedDbAdapter},{createRepository},{createGame},{appCatalog,appIdentity},{SIM}]=await Promise.all(
 ['persistence/idb.js','persistence/repository.js','app/game.js','app/catalog.js','core.js'].map(p=>import(dir+p)));
 const game=structuredClone(createGame(appCatalog));
 Object.assign(game.progress,{maxL:61,cur:60,endSeen:1,moved:true,stars:Object.fromEntries(Array.from({length:60},(_,i)=>[i+1,1]))});
 game.roster.members['mate:mungchi']={level:8,star:1,resonance:0};
 game.roster.deck.lead='mate:mungchi';
 game.roster.upgrades.start=20;game.roster.upgrades.fire=20;
 game.app.set.autoSkill=false;game.app.seenSim=SIM;
 Object.assign(game.app.tips,{townStory:1,story:1,endgame:1,moved:1});
 const db=createIndexedDbAdapter({indexedDB});
 const repo=createRepository({adapter:db,identity:await appIdentity(),writerId:'s9-fixture'});
 const r=await repo.create(game);if(!r.ok)throw Error(JSON.stringify(r));await db.close();
}"""
def open_game(b):
    c=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
    g=c.new_page();errors=[];g.on('pageerror',lambda e:errors.append(str(e)))
    g.goto(url+'/s9-fixture.html');g.evaluate(seed)
    g.goto(url+'/squad/?endless=1&unl=3',wait_until='domcontentloaded')
    g.wait_for_function('globalThis.__squad?.mode==="title"')
    for _ in range(30):
        if g.locator('#scrStory').is_visible():g.locator('#storySkip').tap()
        elif g.locator('#scrJoin').is_visible():g.locator('#joinLater').tap()
        elif g.locator('#scrNotice').is_visible():
            assert not any(x in g.locator('#noticeTitle').inner_text() for x in ['저장','오류','실패'])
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
    g.wait_for_function(cond,timeout=timeout,polling='raf')

with sync_playwright() as p:
    b=p.chromium.launch(executable_path=args.chromium,args=['--no-sandbox'])
    # Start a real campaign at a level where special units are available, using existing debug launch
    # and test bot only. No fake DOM, direct state edits or synthetic canvas.
    c,g,errors=open_game(b)
    g.evaluate("()=>{__squad.auto=true;__squad.startLevel(13,{cycle:1,quick:true})}")
    witness(g,'__squad.mode==="play"')
    witness(g,"__squad.state.rows.some(r=>!r.done&&r.z-__squad.state.squad.z>2&&r.z-__squad.state.squad.z<24)")
    canvas(g,'F31-01-gate')
    witness(g,"__squad.state.foes.some(f=>f.z-__squad.state.squad.z>1&&f.z-__squad.state.squad.z<24)")
    canvas(g,'F31-02-enemy')
    witness(g,"__squad.state.squad.sp.length>0&&document.querySelector('#spChips .sp-chip:not(.fx-chip):not(.off)')")
    chips=g.evaluate("""()=>({sp:__squad.state.squad.sp.map(x=>x.lv),chips:[...document.querySelectorAll('#spChips .sp-chip:not(.fx-chip):not(.off)')].map(x=>Number(x.querySelector('b')?.textContent))})""")
    assert all(lv in chips['chips'] for lv in chips['sp']),chips
    canvas(g,'F31-03-special-and-formation')
    witness(g,"__squad.state.boss&&document.querySelector('#bossBar').hidden===false&&document.querySelector('#bossPats').children.length>0")
    boss=g.evaluate("""()=>({p:Math.max(0,__squad.state.boss.hp)/__squad.state.boss.max,bar:Number(document.querySelector('#bossFill').style.transform.match(/scaleX\\(([^)]+)\\)/)[1])})""")
    assert abs(boss['p']-boss['bar'])<0.02,boss
    canvas(g,'F31-05-boss-hud')
    assert not errors,errors
    c.close()
    # Real endless mode, stop only the verification bot before the card can be auto-selected.
    c,g,errors=open_game(b)
    g.evaluate("""()=>{__squad.auto=true;
      const watch=()=>{if(__squad.mode==='pick'){__squad.auto=false;return;}requestAnimationFrame(watch)};
      requestAnimationFrame(watch);__squad.startEndless({quick:true});}""")
    witness(g,'__squad.mode==="pick"',timeout=120000)
    if g.locator('#pickRest').is_visible():
        assert g.locator('#restRows').inner_text().strip()
        canvas(g,'F29-05-rest')
        g.locator('#restOk').tap()
    witness(g,"document.querySelector('#pickList .pick-card')!==null")
    cards=g.locator('#pickList .pick-card')
    assert cards.count()>=2
    assert cards.first.inner_text().strip()
    before=g.evaluate('__squad.state.endless.seg')
    canvas(g,'F29-05-offer')
    g.wait_for_timeout(700);cards.first.tap()
    # A full build can ask for a drop choice or multiple cards. Use actual visible card buttons.
    for _ in range(8):
        if g.evaluate('__squad.state.endless.seg')>before:break
        g.wait_for_timeout(750)
        if g.locator('#pickRest').is_visible():g.locator('#restOk').tap()
        if cards.first.is_visible():cards.first.tap()
    witness(g,f'__squad.state.endless.seg>{before}',timeout=15000)
    assert not errors,errors
    c.close();b.close()
print('F29-05 and F31-01/02/03/05 live UI witnesses collected; visual screenshots still require inspection.')
