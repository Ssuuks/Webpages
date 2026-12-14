"""Chromium, isolated IndexedDB: research controls, dispatch and stacked back.
Run: python squad/tests/ar-s8/village-services-browser.py --chromium /path/to/chromium
Only baseline progress/roster and already-earned notes are fixture data.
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
        if self.path=='/services-fixture.html':
            self.send_response(200); self.send_header('Content-Type','text/html')
            self.end_headers(); self.wfile.write(b'<!doctype html>')
        else: super().do_GET()

server=ThreadingHTTPServer(('127.0.0.1',0),Local)
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}'

seed="""async ({maxL=31,best=1}={})=> {
  const dir='/squad/assets/';
  const [{createIndexedDbAdapter},{createRepository},{createGame},{appCatalog,appIdentity},{SIM}]=await Promise.all(
    ['persistence/idb.js','persistence/repository.js','app/game.js','app/catalog.js','core.js'].map(p=>import(dir+p)));
  const game=structuredClone(createGame(appCatalog));
  Object.assign(game.progress,{maxL:61,cur:3,endSeen:1,firstEndingGift:true,
    cyc:{2:{maxL,cur:maxL,stars:{},best:{},fails:{},roll:{}}}});
  game.progress.stars={1:3,2:3}; game.progress.endless.best=best;
  for(const id of ['mungchi','fox']) game.roster.members['mate:'+id]={level:1,star:1,resonance:0};
  game.roster.deck.lead='mate:mungchi';
  game.village.quest={1:1,2:1,3:1,4:1,5:1};
  Object.assign(game.app,{seenSim:SIM});
  Object.assign(game.app.tips,{townStory:1,story:1,endgame:1,moved:1});
  const db=createIndexedDbAdapter({indexedDB});
  const repo=createRepository({adapter:db,identity:await appIdentity(),writerId:'services-fixture'});
  const r=await repo.create(game); if(!r.ok)throw Error(JSON.stringify(r));
  await db.close();
}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=args.chromium,args=['--no-sandbox'])
    c=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
    g=c.new_page(); errors=[]; g.on('pageerror',lambda e:errors.append(str(e)))
    def tap(sel): g.locator(sel).tap(timeout=5500)
    def mode(value): g.wait_for_function('m=>__squad?.mode===m',arg=value)
    def drain():
        for _ in range(20):
            if g.locator('#scrStory').is_visible() and g.locator('#storySkip').is_visible(): tap('#storySkip')
            elif g.locator('#scrJoin').is_visible(): tap('#joinLater')
            elif g.locator('#scrNotice').is_visible():
                title=g.locator('#noticeTitle').inner_text()
                assert not any(w in title for w in ['저장','오류','실패']),title
                g.locator('#noticeBtns button').first.tap(timeout=5500)
            else: return
            g.wait_for_timeout(350)
        raise AssertionError('overlays not drained')
    def boot():
        g.goto(url+'/squad/',wait_until='domcontentloaded')
        g.wait_for_function('window.__squad?.mode==="title"')
        g.wait_for_timeout(1100); drain()
    def facility(label):
        drain();tap('#btnFacilities')
        g.locator('#townFacilityList').get_by_role('button').filter(has_text=label).tap(timeout=5500)
    g.goto(url+'/services-fixture.html'); g.evaluate(seed,{});boot()

    facility('의뢰 게시판')
    mode('quests')
    assert '5 /' in g.locator('#fieldQuestCount').inner_text()
    tap('#fieldQuestLab');mode('lab')
    choices=g.locator('#fieldLabRows .field-research').first.get_by_role('button')
    assert choices.count()==2 and choices.first.is_enabled()
    assert all(x.is_disabled() for x in g.locator('#fieldLabRows .field-research').nth(1).get_by_role('button').all())
    before=g.evaluate('__squad.data.coins')
    for i,key in [(0,'card4'),(1,'rr')]:
        choices.nth(i).tap()
        g.wait_for_function('id=>__squad.data.lab[0]===id',arg=key)
        assert choices.nth(i).get_attribute('aria-pressed')=='true'
        assert choices.nth(1-i).get_attribute('aria-pressed')=='false'
    assert g.evaluate('__squad.data.coins')==before
    g.evaluate('history.back()');mode('quests')
    g.evaluate('history.back()');mode('title')
    print('board → research: 5-note available, 12-note locked, swap free and browser-back returns in order',flush=True)

    facility('무전탑'); mode('pet')
    mates=g.locator('#sendBoard [aria-label="파견할 동료"] button')
    assert mates.count()>=1
    assert all('뭉치' not in x.inner_text() for x in mates.all())
    choice=g.locator('#sendBoard button.send-land')
    assert choice.count()==1 and choice.is_enabled()
    before=g.evaluate('({day:__squad.data.town.day,coins:__squad.data.coins})')
    choice.tap();g.wait_for_function('__squad.data.send.length===1')
    trip=g.evaluate('__squad.data.send[0]')
    assert trip['to']==0 and trip['at']==before['day'] and trip['back']==before['day']+3
    assert '귀환까지 출격 3번' in g.locator('#sendBoard').inner_text()
    assert g.evaluate('__squad.data.coins')==before['coins']
    boot();facility('무전탑');mode('pet')
    assert g.evaluate('__squad.data.send[0]')==trip
    assert g.evaluate('__squad.data.lab[0]')=='rr'
    assert '귀환까지 출격 3번' in g.locator('#sendBoard').inner_text()
    tap('#petBack');mode('title');drain()
    print('radio: deck leader excluded, tapped an earned land, trip and research persisted after real reload',flush=True)

    tap('#btnPlay');mode('play')
    g.wait_for_function('d=>__squad.data.town.day===d+1',arg=before['day'])
    run=g.evaluate('__squad.app.active().runId')
    g.evaluate('history.back()');mode('pause')
    tap('#pSet'); mode('set');tap('#bkMake');mode('backup')
    for dst in ['set','pause']:
        g.evaluate('history.back()');mode(dst)
    assert g.evaluate('__squad.app.active().runId')==run
    tap('#pResume');mode('play')
    assert g.evaluate('__squad.app.active().runId')==run
    print('browser-back: play → pause; backup → settings → pause → resumed same run',flush=True)

    for n in [2,3]:
        assert g.evaluate('__squad.data.send.length')==1
        tap('#btnPause');mode('pause')
        old_run=g.evaluate('__squad.app.active().runId')
        tap('#pRestart');g.wait_for_function('([d,run])=>__squad.mode==="play"&&__squad.app.active()?.runId!==run&&__squad.data.town.day===d',
                                            arg=[before['day']+n,old_run])
    got=g.evaluate('(id)=>({out:__squad.data.send,coin:__squad.data.coins,sig:__squad.data.mates[id].sig,news:__squad.data.town.news.filter(x=>x.k==="send")})',trip['id'])
    assert not got['out'] and got['coin']==before['coins']+300 and got['sig']==2 and len(got['news'])==1,got
    tap('#btnPause');mode('pause');tap('#pSaveQuit');mode('title');boot()
    assert g.evaluate('(id)=>({out:__squad.data.send,coin:__squad.data.coins,sig:__squad.data.mates[id].sig,news:__squad.data.town.news.filter(x=>x.k==="send")})',trip['id'])==got
    assert not errors,errors
    print('third real launch returns trip, one reward and notice; save/reload keeps exact balance',flush=True)


    for maxL,best,why in [(20,1,'2회차 2장을 끝내면'),(30,0,'빛을 되찾은 땅이 없어요')]:
        locked=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
        g=locked.new_page();g.on('pageerror',lambda e:errors.append(str(e)))
        g.goto(url+'/services-fixture.html');g.evaluate(seed,{'maxL':maxL,'best':best});boot()
        facility('의뢰 게시판');mode('quests')
        assert g.locator('#fieldQuestLab').is_disabled()
        assert '2회차 3장' in g.locator('#fieldQuestLab').inner_text()
        g.evaluate('history.back()');mode('title')
        facility('무전탑');mode('pet')
        assert why in g.locator('#sendBoard').inner_text()
        assert g.locator('#sendBoard button.send-land').count()==0
        assert not errors,errors
        locked.close()
    print('negative gates: dispatch chapter and earned land; research locked before chapter 3 completion',flush=True)
