"""S9 browser check of the #363 post-scene continuation. Local Chromium and real IndexedDB.
Only the finishing route acknowledgement's first write fails; no product source injection.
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
        if self.path=='/scene-fixture.html':
            self.send_response(200); self.send_header('Content-Type','text/html')
            self.end_headers(); self.wfile.write(b'<!doctype html>')
        else: super().do_GET()

server=ThreadingHTTPServer(('127.0.0.1',0),Local)
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}'
seed="""async where=>{
  const root='/squad/assets/';
  const [{createIndexedDbAdapter},{createApp},{createCommands},{appCatalog}]=await Promise.all(
    ['persistence/idb.js','app/app.js','app/commands.js','app/catalog.js'].map(p=>import(root+p)));
  const c=createCommands({catalog:appCatalog});
  const app=await createApp({adapter:createIndexedDbAdapter({indexedDB}),catalog:appCatalog,channel:null,
    lock:{acquire:async()=>true},handlers:{...c.handlers,seed(tx){
      tx.editProgress(p=>{p.maxL=61;p.cur=60;p.endSeen=where.kind==='card'?1:0;p.cycle=where.kind==='card'?2:1;
        if(where.kind==='card')p.cyc[2]={maxL:60,cur:1,stars:{},best:{},fails:{},roll:{}};
      });return {};
    }},settlers:c.settlers,log:null});
  const send=async cmd=>{const r=await app.dispatch(cmd);if(!r.ok)throw Error(JSON.stringify(r));return r;};
  await send({type:'seed'});
  await send({type:'scene.enqueue',where});
  for(let i=0;i<12&&!app.game().app.sceneRoute;i++){
    const id=app.game().scene.queue.find(x=>!app.game().scene.seen.includes(x.id))?.id;
    if(!id)throw Error('no queued scene');
    const sessionId='seed-scene-'+i;
    await send({type:'owner',owner:'N01',command:{type:'start-scene',id,sessionId}});
    await send({type:'scene.finish',id,sessionId,read:false});
  }
  const id=app.game().app.sceneRoute?.id;
  if(!id)throw Error('no continuation');
  return id;
}"""
fault="""(()=>{
  window.__testRouteFailures=0;
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){
    if(key==='current'&&value?.commands?.at(-1)?.outcome?.value===null&&
      value.game?.app?.sceneRoute===null&&window.__squad?.app.game().app.sceneRoute&&
      ++window.__testRouteFailures===1) throw new DOMException('test route ack','QuotaExceededError');
    return put.apply(this,arguments);
  };
})();"""
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=args.chromium,args=['--no-sandbox'])
    for mode,where in [('card',{'kind':'card','cycle':2,'L':1}),('ending',{'kind':'ending','cycle':1})]:
        c=browser.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
        g=c.new_page()
        errors=[]
        g.on('pageerror',lambda e:errors.append(str(e)))
        g.goto(url+'/scene-fixture.html')
        route=g.evaluate(seed,where)
        c.add_init_script(fault)
        g.goto(url+'/squad/',wait_until='domcontentloaded')
        g.locator('#scrNotice').get_by_text('이야기 진행을 아직 저장하지 못했어요',exact=True).wait_for()
        assert g.evaluate('__testRouteFailures')==1
        assert g.evaluate('__squad.mode')==mode
        assert g.evaluate('__squad.app.game().app.sceneRoute.id')==route
        assert g.evaluate('__squad.app.active()') is None
        before=g.evaluate('({ rev:__squad.app.revision, wallet:__squad.app.game().wallet, endSeen:__squad.app.game().progress.endSeen })')
        g.locator('#scrNotice').get_by_role('button',name='다시 저장',exact=True).tap()
        g.wait_for_function('__squad.app.game().app.sceneRoute===null && document.querySelector("#scrNotice").hidden')
        after=g.evaluate('({ rev:__squad.app.revision, wallet:__squad.app.game().wallet, endSeen:__squad.app.game().progress.endSeen })')
        assert after=={**before,'rev':before['rev']+1},(before,after)
        assert g.evaluate('__squad.mode')==mode
        assert g.evaluate('__testRouteFailures')==2
        assert not errors,errors
        print(mode+': exact destination, one ack retry; wallet and progress unchanged',flush=True)
        c.close()
