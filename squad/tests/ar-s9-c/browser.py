"""Focused S9-C real Chromium checks. Run with --chromium PATH [--out DIR].
The compatibility inputs are frozen old product envelopes; only seeding touches
the adapter directly. Recovery, navigation, rendering and settlement are real UI.
"""
import argparse
import base64
import gzip
import json
import os
import statistics
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

p=argparse.ArgumentParser(description=__doc__)
p.add_argument('--chromium')
p.add_argument('--out',default='/tmp/s9-c-browser')
p.add_argument('--case',choices=['all','compat','measure','fresh','charge','backup','offer'],default='all')
args=p.parse_args()
out=Path(args.out).resolve();out.mkdir(parents=True,exist_ok=True)
os.chdir(Path(__file__).resolve().parents[3])
class Site(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
    def do_GET(self):
        if self.path=='/fixture':
            self.send_response(200);self.send_header('Content-Type','text/html')
            self.end_headers();self.wfile.write(b'<!doctype html>')
        else: super().do_GET()
server=ThreadingHTTPServer(('127.0.0.1',0),Site)
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}'

def frozen(name):
    return json.loads(gzip.decompress(base64.b64decode(Path(f'squad/tests/ar-s9-save-compat/{name}.json.gz.b64').read_text())))
def mobile(b, size=(390,844)):
    c=b.new_context(viewport={'width':size[0],'height':size[1]},has_touch=True,is_mobile=True,device_scale_factor=3)
    g=c.new_page(); errors=[]
    g.on('pageerror',lambda e:errors.append(str(e)))
    return c,g,errors
def tap(g,css):
    g.locator(css).tap(timeout=6000)
def resume(g):
    for _ in range(14):
        drain(g)
        try: g.locator('#resumeGo').tap(timeout=900); return
        except Exception:
            if not g.locator('#resumeGo').is_visible(): raise
    raise AssertionError('resume was covered by an unresolved dialog')
def drain(g):
    selectors=('#storySkip','#joinLater','#guideOk')
    for _ in range(50):
        top=g.evaluate("""ids=>ids.find(sel=>{const e=document.querySelector(sel);const r=e.getBoundingClientRect();return r.height>0&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));})||null""",selectors)
        if top:
            tap(g,top);g.wait_for_timeout(180)
        elif g.locator('#scrNotice').is_visible() and g.locator('#noticeBtns button').count()==1 and g.locator('#noticeBtns button').inner_text()=='알겠어요':
            tap(g,'#noticeBtns button');g.wait_for_timeout(180)
        elif any(g.locator(x).is_visible() for x in selectors):
            g.wait_for_timeout(150)
        else:return
    raise AssertionError('Could not dismiss the frontmost ordinary overlay')
def seed(g,e):
    g.goto(url+'/fixture')
    g.evaluate("""async e=>{
        const {createIndexedDbAdapter}=await import('/squad/assets/persistence/idb.js');
        const db=createIndexedDbAdapter();if(!(await db.compareAndSwap(undefined,e)).applied)throw Error('seed rejected');await db.close();
    }""",e)
def read(g):
    return g.evaluate("""async()=>{const {createIndexedDbAdapter}=await import('/squad/assets/persistence/idb.js');
       const db=createIndexedDbAdapter();const v=await db.read();await db.close();return v;}""")
def snap(g,name):
    g.screenshot(path=str(out/(name+'.png')),animations='disabled')
def compat(b):
    c,g,err=mobile(b)
    e=frozen('v1-terminal')['envelope']
    seed(g,e)
    g.goto(url+'/squad/')
    g.locator('#resumeGo').wait_for()
    drain(g)
    assert g.locator('#resumeGo').inner_text()=='결과 보기'
    assert g.evaluate('__squad.data.coins')==700
    g.wait_for_timeout(450)
    if g.locator('#scrStory').is_visible():
        for sel in ['#storyIllustration','#storyBox','#storyFace','#storyText','#storySkip']:
            print('story CSS',sel,g.locator(sel).bounding_box(),flush=True)
        snap(g,'old-story-recall')
    drain(g);snap(g,'old-result-entry')
    resume(g)
    g.locator('#resTitle').wait_for()
    g.wait_for_function('window.__squad?.data.coins===775')
    snap(g,'old-result-75')
    assert len(g.evaluate('__squad.app.receipts()'))==1
    g.reload()
    g.wait_for_function('window.__squad?.data.coins===775')
    assert len(g.evaluate('__squad.app.receipts()'))==1 and not g.locator('#resumeGo').is_visible()
    assert not err,err
    drain(g)
    for sel in ['#townWorld','#townOverview','#townVisitList','#btnFacilities','#resumeCard']:
        print('town CSS',sel,g.locator(sel).bounding_box(),flush=True)
    snap(g,'town-after-claim')
    print('old terminal result-only, 700→775; reload 775, one receipt',flush=True)
    c.close()
    for key,e in frozen('v1-saves')['cases'].items():
        c,g,err=mobile(b)
        seed(g,e)
        g.goto(url+'/squad/')
        g.wait_for_function('window.__squad?.app.status==="ready"')
        if key=='campaign':
            g.locator('#resumeGo').wait_for()
            drain(g)
            assert g.locator('#resumeGo').inner_text()=='이어서 하기'
            resume(g);g.wait_for_function('["play","pause"].includes(__squad.mode)')
            assert g.evaluate('__squad.app.active().runId')==e['active']['runId']
        else:
            n=g.get_by_text('원정 전투 규칙이 바뀌어 하던 판은 다시 시작해요. 영구 성장·보유 재화는 그대로예요.',exact=True)
            n.wait_for(timeout=12000)
            assert g.evaluate('__squad.app.active()') is None
            snap(g,f'old-{key}-restart')
            assert g.evaluate('__squad.data.coins')==700
        assert not err,err
        print(f'old {key}: '+('same campaign run resumed' if key=='campaign' else 'explicit restart and balance unmodified'),flush=True)
        c.close()
def measure(b):
    for width,height in [(390,844),(320,640)]:
        c,g,err=mobile(b,(width,height))
        g.goto(url+'/squad/')
        g.wait_for_function('window.__squad?.mode==="play"')
        g.keyboard.down('ArrowRight');g.wait_for_timeout(300);g.keyboard.up('ArrowRight')
        drain(g)
        g.wait_for_function('__squad.state.tick>20')
        snap(g,f'battle-{width}x{height}')
        info=g.evaluate("""()=>({dpr:devicePixelRatio,vp:[innerWidth,innerHeight],
          boxes:Object.fromEntries(['cv','btnPause','btnSkill','hudL','hudCoins','bossBar','storyPortrait','storyCG','townWorld'].map(id=>{
          const el=document.getElementById(id);if(!el)return [id,null];const r=el.getBoundingClientRect();return [id,[r.x,r.y,r.width,r.height]]})),
          buffer:[document.querySelector('#cv').width,document.querySelector('#cv').height],renderer:__squad.info,
          sample:{troops:__squad.state.squad.n,foes:__squad.state.foes.length,bullets:__squad.state.bullets.length}})""")
        cd=c.new_cdp_session(g)
        for rate in [1,4]:
            cd.send('Emulation.setCPUThrottlingRate',{'rate':rate})
            result=g.evaluate("""()=>new Promise(resolve=>{const rows=[]; let last;function f(t){if(last)rows.push(t-last);last=t;
                if(rows.length===105)resolve({rows,render:__squad.info,mode:__squad.mode});else requestAnimationFrame(f)}requestAnimationFrame(f)})""")
            intervals=sorted(result['rows'][5:]);info[f'cpu{rate}']={'p50':round(statistics.median(intervals),2),'p95':round(intervals[94],2),'over50':sum(t>50 for t in intervals),'mode':result['mode'],'renderer':result['render']}
        assert not err,err
        print(json.dumps(info,ensure_ascii=False),flush=True)
        c.close()
def fresh(b):
    c,g,err=mobile(b)
    g.goto(url+'/squad/')
    g.wait_for_function('window.__squad?.mode==="play"')
    # Real launch and frame loop, with the existing steering bot; no state edits.
    g.evaluate('__squad.auto=true')
    for _ in range(480):
        drain(g)
        if g.locator('#scrResult').is_visible():break
        g.wait_for_timeout(220)
    else: raise AssertionError(g.evaluate('({mode:__squad.mode,tick:__squad.state?.tick,phase:__squad.state?.phase})'))
    g.evaluate('__squad.auto=false')
    g.wait_for_timeout(550)
    snap(g,'campaign-l1-result')
    print('Fresh campaign outcome:',g.locator('#scrResult').inner_text(),flush=True)
    assert '승리' in g.locator('#resTitle').inner_text()
    assert g.evaluate('__squad.data.maxL')>=2 and len(g.evaluate('__squad.app.receipts()'))==1
    assert not err,err
    c.close()
def charge(b):
    for dodge in [False,True]:
        c,g,err=mobile(b)
        g.goto(url+'/fixture')
        made=g.evaluate("""async game=>{
          const path='/squad/assets/';
          const [{createIndexedDbAdapter},{createRepository},{createApp},{createCommands},{appCatalog,appIdentity},
             {createProductBattleContent},{makeEndlessProduct},{newEndless,buildSegment,SIM}] =
            await Promise.all(['persistence/idb.js','persistence/repository.js','app/app.js','app/commands.js','app/catalog.js',
              'battle/product.js','battle/endless-product.js','core.js'].map(x=>import(path+x)));
          const content=await createProductBattleContent(), db=createIndexedDbAdapter();
          const repo=createRepository({adapter:db,identity:await appIdentity(),writerId:'fixture'});
          const made=await repo.create(game);if(!made.ok)throw Error(JSON.stringify(made));
          const commands=createCommands({catalog:appCatalog});
          const app=await createApp({adapter:db,catalog:appCatalog,writerId:'fixture',channel:null,
            lock:{acquire:async()=>true},handlers:commands.handlers,settlers:commands.settlers,log:null});
          const seed=531,start=55,seg=5;
          const s=newEndless({seed,start,build:2,unl:3});
          const lv=buildSegment(seed,seg,start,1,0,{bk:true,terrain:true,obs:true});
          s.endless.seg=seg;
          Object.assign(s,{L:60,params:lv.params,arenaZ:0.4,stopZ:0.4,speed:3,bossHp:15000,
             bossRef:lv.arrive,refFire:lv.fireE,refMul:lv.refMul,learn:['charge']});
          for(const k of ['rows','foes','props','saws','marks','divs','lanes','pads','zones','flames','rocks','mines','winds'])s[k]=[];
          const runId='s9-c-charge-'+seg, p=makeEndlessProduct({content,screen:s,runId});
          let seen;
          for(let i=0;i<1900&&!p.result();i++){
            p.step({tx:0});const b=p.checkpoint().battle;const t=b.foes.boss?.tele.find(x=>x.kind==='charge');
            if(t){seen={origin:t.oz,at:t.at,go:t.goAt,role:t.kind};break;}
          }
          if(!seen)throw Error('No real charge reached: '+JSON.stringify(p.screen.boss));
          const state=p.checkpoint(),active={kind:'battle',runId,source:'endless',payload:{v:3,sim:SIM,mode:'endless',id:runId,at:Date.now(),L:s.L,seed,start,fire:0,support:0,hero:null,state},rng:state.battle.rng};
          const r=await app.dispatch({type:'run.launch',runId,source:'endless',mode:'endless',active});
          if(!r.ok)throw Error(JSON.stringify(r));await db.close();return {seen,runId};
        }""",frozen('v1-terminal')['envelope']['game'])
        g.on('console',lambda m: print('charge-console',m.type,m.text,flush=True) if m.type in ['error','warning'] else None)
        g.goto(url+'/squad/?endless=1&unl=3');g.locator('#resumeGo').wait_for()
        g.wait_for_timeout(600);drain(g)
        resume(g)
        g.wait_for_timeout(850)
        print('charge-post-resume',g.evaluate('({mode:__squad.mode,active:__squad.app.active()?.kind,boss:__squad.state?.boss,toast:document.querySelector("#toast").innerText})'),flush=True)
        g.wait_for_function('["play","pause"].includes(window.__squad?.mode)',timeout=7000)
        if g.locator('#pResume').is_visible():tap(g,'#pResume')
        watch="""()=>{window.chargeFrames=[];function f(t){const s=window.__squad?.state;if(s){
            const a=s.newTelegraphs?.find(x=>x.role==='charge');if(a||s.boss)window.chargeFrames.push([t,s.t,s.tick,s.squad.x,s.squad.n,s.boss?.z,s.boss?.stun,a?.judgeAt,s.stats.lostBy.boss??0,a?.shape,a?.width,s.boss?.hp]);}
            if(window.chargeFrames.length<240)requestAnimationFrame(f);}requestAnimationFrame(f)}"""
        g.evaluate(watch)
        g.wait_for_function('window.chargeFrames.some(x=>x[7]!=null)',timeout=5000)
        label='dodge' if dodge else 'center'
        snap(g,'charge-'+label+'-warning')
        if dodge:g.keyboard.down('ArrowRight')
        g.wait_for_function('(z)=>window.chargeFrames.some(x=>x[5]!=null&&x[5]<z-3)',arg=made['seen']['origin'],timeout=11000)
        snap(g,'charge-'+label+'-moving')
        g.wait_for_function('(t)=>window.chargeFrames.some(x=>x[1]>t+.15)',arg=made['seen']['at'],timeout=7000)
        if dodge:g.keyboard.up('ArrowRight')
        frames=g.evaluate('window.chargeFrames')
        before=min(f[8] for f in frames);after=max(f[8] for f in frames)
        assert (after==before) if dodge else (after>before), (before,after)
        assert not err,err
        (out/f'charge-{label}.json').write_text(json.dumps({'fixture':made,'frames':frames},indent=1))
        print(f'charge {label}: engine warning, multiple rendered positions, boss loss {before}→{after}',flush=True)
        c.close()

def backup(b):
    contexts=[]
    pages=[]
    for coins in [508,1199]:
        c,g,err=mobile(b);contexts.append(c);pages.append((g,err))
        game=frozen('v1-terminal')['envelope']['game']
        game['wallet']['balances']['currency:coins']=coins
        game['notice']['acquisitions']=[]
        game['progress']['maxL']=2
        game['progress']['endSeen']=0
        game['progress']['moved']=True
        game['progress']['fails']={'1': 1}
        game['roster']['members']={}
        game['roster']['deck']['lead']=None
        game['app']['tips'].update({'townStory':1,'story':1,'endgame':1})
        g.goto(url+'/fixture');g.evaluate("""async game=>{
          const [{createIndexedDbAdapter},{createRepository},{appIdentity}]=await Promise.all(
            ['persistence/idb.js','persistence/repository.js','app/catalog.js'].map(p=>import('/squad/assets/'+p)));
          const db=createIndexedDbAdapter(),repo=createRepository({adapter:db,identity:await appIdentity(),writerId:'fixture'});
          const r=await repo.create(game);if(!r.ok)throw Error(JSON.stringify(r));await db.close();
        }""",game)
        g.goto(url+'/squad/')
        g.wait_for_function('window.__squad?.mode==="title"')
        g.wait_for_timeout(650);drain(g)
    source,target=pages[0][0],pages[1][0]
    def settings(g):
        g.bring_to_front();g.wait_for_timeout(450)
        for selector in ['#btnTownMenu','#btnSet']:
            for _ in range(14):
                drain(g)
                if g.locator('#scrNotice').is_visible():
                    title=g.locator('#noticeTitle').inner_text()
                    assert not any(w in title for w in ['저장','오류','실패','이어받']),title
                    g.locator('#noticeBtns button').first.tap()
                    continue
                try:g.locator(selector).tap(timeout=800);break
                except Exception:
                    if not g.locator(selector).is_visible():raise
            else:raise AssertionError('settings remained covered')
    settings(source)
    tap(source,'#bkMake')
    source.wait_for_function("document.querySelector('#bkCode').value.startsWith('SQD')")
    code=source.locator('#bkCode').input_value()
    settings(target)
    before=read(target)
    tap(target,'#bkEnter');target.locator('#bkInput').fill(code);tap(target,'#bkCheck')
    target.locator('#bkApply').wait_for()
    assert read(target)==before
    snap(target,'backup-confirm')
    tap(target,'#bkApply')
    target.wait_for_function('window.__squad?.data.coins===508')
    prev=target.evaluate("""async()=>{const {createIndexedDbAdapter}=await import('/squad/assets/persistence/idb.js');const db=createIndexedDbAdapter();const v=await db.readPrevious();await db.close();return v}""")
    assert prev['lineage']==before['lineage'] and prev['game']['wallet']['balances']['currency:coins']==1199
    settings(target);tap(target,'#bkUndo')
    target.locator('#scrNotice').get_by_role('button',name='되돌리기',exact=True).tap()
    target.wait_for_function('window.__squad?.data.coins===1199')
    target.reload();target.wait_for_function('window.__squad?.data.coins===1199')
    assert read(target)['lineage']==before['lineage']
    assert all(not err for _,err in pages),pages
    print('F35-04 1199→508 only on explicit consent, preserved original and restored→1199 across reload',flush=True)
    for c in contexts:c.close()


def offer(b):
    c,g,err=mobile(b)
    game=frozen('v1-terminal')['envelope']['game']
    game['app']['tips'].update({'townStory':1,'story':1,'endgame':1,'moved':1})
    g.goto(url+'/fixture')
    g.evaluate("""async game=>{
      const path='/squad/assets/';
      const [{createIndexedDbAdapter},{createRepository},{appIdentity},{createProductBattleContent},
        {makeEndlessProduct},{newEndless,SIM}] =
        await Promise.all(['persistence/idb.js','persistence/repository.js','app/catalog.js','battle/product.js',
        'battle/endless-product.js','core.js'].map(x=>import(path+x)));
      const db=createIndexedDbAdapter(),repo=createRepository({adapter:db,identity:await appIdentity(),writerId:'offer-fixture'});
      const initial=await repo.create(game);if(!initial.ok)throw Error(JSON.stringify(initial));
      const content=await createProductBattleContent(),screen=newEndless({seed:471,start:60,fire:5,build:2,unl:3});
      Object.assign(screen,{arenaZ:0.4,stopZ:0.4,speed:3,bossHp:150});
      for(const k of ['rows','foes','props','saws','marks','divs','lanes','pads','zones','flames','rocks','mines','winds'])screen[k]=[];
      const runId='s9-c-offer',p=makeEndlessProduct({content,screen,runId});
      for(let i=0;i<1200;i++){p.step({tx:0});if(p.screen.phase==='arena')break;}
      if(p.screen.phase!=='arena')throw Error('Did not reach actual arena');
      const state=p.checkpoint(),active={kind:'battle',runId,source:'endless',payload:{v:3,sim:SIM,mode:'endless',id:runId,at:Date.now(),L:screen.L,seed:471,start:60,fire:5,support:0,hero:null,state},rng:state.battle.rng};
      const r=await repo.start(initial.token,active);if(!r.ok){
        const bad=[];const scan=(v,k)=>{if(v===undefined||typeof v==='number'&&!Number.isFinite(v))bad.push([k,String(v)]);
          else if(v&&typeof v==='object')for(const [n,x] of Object.entries(v))scan(x,k+'.'+n);};scan(active,'active');
        throw Error(JSON.stringify({r,bad}));}await db.close();
    }""",game)
    g.goto(url+'/squad/?endless=1&unl=3');g.locator('#resumeGo').wait_for()
    g.wait_for_timeout(650);drain(g);resume(g)
    g.wait_for_function('window.__squad?.mode==="pause"')
    tap(g,'#pResume')
    g.wait_for_function('window.__squad?.mode==="pick"')
    before=g.evaluate('__squad.state.endless.seg')
    g.locator('#pickRest').wait_for(timeout=7000)
    assert g.locator('#restRows').inner_text().strip()
    snap(g,'endless-rest')
    g.wait_for_function('window.__squad.app.active()?.payload.state?.battle.clock.phase==="offer"',timeout=9000)
    saved=g.evaluate('__squad.app.active()')
    assert saved['runId']=='s9-c-offer'
    assert any(e.get('t')=='bossDead' and isinstance(e.get('x'),(int,float)) and isinstance(e.get('z'),(int,float))
               for e in saved['payload']['state']['mode']['events'])
    g.reload();g.locator('#resumeGo').wait_for();g.wait_for_timeout(550);drain(g);resume(g)
    tap(g,'#pResume')
    g.wait_for_function('window.__squad?.mode==="pick"')
    cards=g.locator('#pickList .pick-card')
    assert cards.count()>=2 and cards.first.inner_text().strip()
    snap(g,'endless-offer')
    g.wait_for_timeout(700)
    if g.locator('#pickRest').is_visible():tap(g,'#restOk')
    cards.first.tap()
    g.wait_for_function('s=>__squad.state.endless.seg>s',arg=before,timeout=12000)
    assert not err,err
    print('real boss → rest → durable offer → reload → card tap → next segment',flush=True)
    c.close()


with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=args.chromium,args=['--no-sandbox'])
    for case,fn in [('compat',compat),('measure',measure),('fresh',fresh),('charge',charge),('backup',backup),('offer',offer)]:
        if args.case in ('all',case):fn(b)
    b.close()
