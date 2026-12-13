"""Actual Chromium/IndexedDB damaged-save export/recovery and storage-unavailable UI.
All test data is synthetic, isolated to an ephemeral localhost origin.
"""
import argparse
import json
import os
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

p=argparse.ArgumentParser(description=__doc__)
p.add_argument('--chromium')
args=p.parse_args()
os.chdir(Path(__file__).resolve().parents[3])

class Local(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
    def do_GET(self):
        if self.path=='/save-fixture.html':
            self.send_response(200); self.send_header('Content-Type','text/html')
            self.end_headers(); self.wfile.write(b'<!doctype html>')
        else: super().do_GET()

server=ThreadingHTTPServer(('127.0.0.1',0),Local)
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}'
seed="""async ()=>{
  const a='/squad/assets/';
  const [{createIndexedDbAdapter},{createApp},{createCommands},{appCatalog},{encodeBackupCode}]=
    await Promise.all(['persistence/idb.js','app/app.js','app/commands.js','app/catalog.js','app/backup.js'].map(p=>import(a+p)));
  const db=createIndexedDbAdapter({indexedDB});
  const c=createCommands({catalog:appCatalog});
  const app=await createApp({adapter:db,catalog:appCatalog,channel:null,lock:{acquire:async()=>true},
    handlers:{...c.handlers,seed(tx){
      tx.editProgress(p=>{p.maxL=3;p.cur=3;p.stars={1:1,2:1};});
      tx.run('M04',{type:'wallet.change',changes:[{id:'currency:coins',delta:740}]},{internal:true});
      return {};
    }},settlers:c.settlers,log:null});
  const r=await app.dispatch({type:'seed'});if(!r.ok)throw Error(JSON.stringify(r));
  const b=await app.exportBackup();if(!b.ok)throw Error(JSON.stringify(b));
  const orig=await db.read();
  const raw={...orig,integrity:'deliberately-invalid-benchmark-fixture'};
  const saved=await db.compareAndSwap(orig,raw);if(!saved.applied)throw Error('fixture did not replace');
  await db.close();
  return {code:await encodeBackupCode(b.backup),raw};
}"""
slots="""async ()=>{
 const {createIndexedDbAdapter}=await import('/squad/assets/persistence/idb.js');
 const db=createIndexedDbAdapter({indexedDB});
 const result={cur:await db.read(),old:await db.readQuarantine()};
 await db.close();return result;
}"""
with sync_playwright() as q:
    browser=q.chromium.launch(executable_path=args.chromium,args=['--no-sandbox'])
    c=browser.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,accept_downloads=True)
    g=c.new_page(); errors=[];g.on('pageerror',lambda e:errors.append(str(e)))
    g.goto(url+'/save-fixture.html')
    f=g.evaluate(seed)
    g.goto(url+'/squad/',wait_until='domcontentloaded')
    g.wait_for_function('window.__squad?.app.status==="damaged"')
    assert g.evaluate(slots)['cur']==f['raw']
    g.locator('#scrNotice').get_by_role('button',name='데이터 설정 열기').tap()
    assert g.locator('#bkMake').inner_text()=='손상된 저장 내보내기'
    with g.expect_download() as dl:
        g.locator('#bkMake').tap()
    assert json.loads(Path(dl.value.path()).read_text())==f['raw']
    assert g.evaluate(slots)['cur']==f['raw'],'export must not rewrite the damaged save'
    g.locator('#bkEnter').tap();g.locator('#bkInput').fill(f['code']);g.locator('#bkCheck').tap()
    g.locator('#bkApply').wait_for(state='visible')
    g.locator('#bkApply').tap()
    assert g.evaluate(slots)['cur']==f['raw'],'only explicit second consent changes the save'
    g.locator('#scrNotice').get_by_role('button',name='백업으로 복구',exact=True).tap()
    g.wait_for_function('window.__squad?.app.status==="ready" && __squad.data.maxL===3 && __squad.data.coins===740')
    assert g.evaluate(slots)['old']==f['raw']
    g.reload(wait_until='domcontentloaded')
    g.wait_for_function('window.__squad?.app.status==="ready"&&__squad.data.maxL===3&&__squad.data.coins===740')
    assert not errors,errors
    print('damaged save: original JSON export, confirmed backup restore, quarantine preserved, reload intact',flush=True)
    c.close()
    c=browser.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
    c.add_init_script("Object.defineProperty(window,'indexedDB',{value:undefined});")
    g=c.new_page(); g.goto(url+'/squad/',wait_until='domcontentloaded')
    g.get_by_text('이 브라우저에서는 진행이 저장되지 않아요. 백업 코드를 만들어 두세요.',exact=True).wait_for(timeout=10000)
    g.wait_for_function('window.__squad?.mode==="play"')
    g.locator('#btnPause').tap(); g.locator('#pSet').tap()
    assert '저장 꺼짐' in g.locator('#dataInfo').inner_text()
    print('unavailable storage: actual fallback rendered a warning',flush=True)
