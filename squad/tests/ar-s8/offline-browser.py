"""P03 integration on real Chromium (Python Playwright; install Chromium separately).
Usage: python squad/tests/ar-s8/offline-browser.py [--chromium /path/to/chromium]
The second version is simulated by the local server; production is never modified.
"""
import argparse
import os
import threading
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--chromium')
args=parser.parse_args()
os.chdir(Path(__file__).resolve().parents[3])
def wait_async(page,predicate):
 for _ in range(100):
  if page.evaluate(predicate):return
  page.wait_for_timeout(150)
 raise AssertionError("timed out: "+predicate)
state={'v2':False}
class H(SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
 def do_GET(self):
  path=urlparse(self.path).path
  if path=='/p03-local-probe.html':
   self.send_response(200);self.send_header('Content-Type','text/html');self.end_headers();self.wfile.write(b'<!doctype html>')
  elif path in ('/squad/sw.js','/squad/assets/patch.js'):
   f='.'+path
   body=open(f,'rb').read()
   if state['v2']:body=body.replace(b'2.108.0',b'2.108.1')
   self.send_response(200);self.send_header('Content-Type','text/javascript');self.send_header('Cache-Control','no-store')
   self.send_header('Content-Length',str(len(body)));self.end_headers();self.wfile.write(body)
  else:super().do_GET()
s=ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=s.serve_forever,daemon=True).start()
u=f'http://127.0.0.1:{s.server_port}/squad/'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=args.chromium,args=['--no-sandbox'])
 c=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
 c.add_init_script("if(location.pathname.startsWith('/squad/')) navigator.serviceWorker?.register('./sw.js').catch(console.warn)")
 g=c.new_page();errs=[];g.on('pageerror',lambda e:errs.append(str(e)))
 g.goto(u,wait_until='domcontentloaded');g.wait_for_function('window.__squad?.mode==="play"')
 g.evaluate('async()=>await navigator.serviceWorker.ready.then(()=>true)')
 print('installed from complete shell',flush=True)
 g.locator('#btnPause').tap();g.locator('#pSaveQuit').tap();g.wait_for_function('__squad.mode==="title"')
 run=g.evaluate('__squad.app.active().runId')
 g.reload(wait_until='domcontentloaded');g.wait_for_function('window.__squad?.mode==="title"&&!!navigator.serviceWorker.controller'); c.set_offline(True);g.reload(wait_until='domcontentloaded');g.wait_for_function('window.__squad?.mode==="title"')
 assert g.evaluate('__squad.app.active().runId')==run
 assert g.evaluate('async()=> (await import("./assets/patch.js")).PATCH.ver')=='2.108.0'
 c.set_offline(False)
 print('offline reload restores same active run',flush=True)
 g.evaluate("caches.open('other-app-cache')")
 state['v2']=True
 g.evaluate("async()=> (await navigator.serviceWorker.getRegistration()).update()")
 wait_async(g,'async()=> !!(await navigator.serviceWorker.getRegistration()).waiting')
 assert g.evaluate('async()=> (await (await fetch("./assets/patch.js")).text()).includes("2.108.0")')
 print('waiting worker cannot mix updated module into current tab',flush=True)
 g.close()
 h=c.new_page()
 h.goto(u.replace('/squad/','/')+'p03-local-probe.html',wait_until='domcontentloaded')
 wait_async(h,'async()=> (await navigator.serviceWorker.getRegistration("/squad/"))?.active?.state==="activated" && !(await caches.keys()).includes("squad-v2.108.0")')
 h.goto(u,wait_until='domcontentloaded')
 h.wait_for_function('window.__squad?.mode==="title"',timeout=18000)
 wait_async(h,'async()=> (await (await fetch("./assets/patch.js")).text()).includes("2.108.1")')
 assert h.evaluate('__squad.app.active().runId')==run
 wait_async(h,'async()=> !!navigator.serviceWorker.controller && !(await navigator.serviceWorker.getRegistration()).waiting && !(await caches.keys()).includes("squad-v2.108.0")')
 ls=h.evaluate('caches.keys()')
 assert 'squad-v2.108.1' in ls and 'squad-v2.108.0' not in ls and 'other-app-cache' in ls,ls
 assert not errs,errs
 print('update after closing old clients; same run and scoped cache cleanup',flush=True)
