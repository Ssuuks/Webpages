"""Verification-only: real v2.107 rollout across changed battle identity; permanent save survives."""
import argparse
import os
import ssl
import subprocess
from tempfile import TemporaryDirectory
import threading
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--chromium')
parser.add_argument('--old-root',required=True)
args=parser.parse_args()
os.chdir(Path(__file__).resolve().parents[3])
def wait_async(page,predicate):
 for _ in range(100):
  if page.evaluate(predicate):return
  page.wait_for_timeout(150)
 raise AssertionError("timed out: "+predicate)

old=Path(args.old_root).resolve()
new=Path.cwd()
state={'stage':'old','bad':False,'hit':0}
class H(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):
  super().__init__(*a,directory=str(old if state['stage']=='old' else new),**kw)
 def log_message(self,*a): pass
 def end_headers(self):
  self.send_header('Cache-Control','no-store');super().end_headers()
 def do_GET(self):
  path=urlparse(self.path).path
  if path=='/probe.html':
   self.send_response(200);self.send_header('Content-Type','text/html');self.end_headers();self.wfile.write(b'<!doctype html>')
  elif state['bad'] and path=='/squad/assets/platform.js':
   state['hit']+=1;self.send_error(503)
  else:super().do_GET()
s=ThreadingHTTPServer(('127.0.0.1',0),H)
with TemporaryDirectory() as cert_dir:
 cert,key=Path(cert_dir)/'cert.pem',Path(cert_dir)/'key.pem'
 subprocess.run(['openssl','req','-x509','-newkey','rsa:2048','-nodes','-keyout',str(key),'-out',str(cert),'-days','1',
                 '-subj','/CN=127.0.0.1','-addext','subjectAltName=IP:127.0.0.1'],check=True,capture_output=True)
 tls=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER);tls.load_cert_chain(cert,key)
s.socket=tls.wrap_socket(s.socket,server_side=True)
threading.Thread(target=s.serve_forever,daemon=True).start()
u=f'https://127.0.0.1:{s.server_port}/squad/'

with sync_playwright() as p:
 b=p.chromium.launch(executable_path=args.chromium,args=['--no-sandbox','--ignore-certificate-errors'])
 c=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
 g=c.new_page();errs=[];g.on('pageerror',lambda e:errs.append(str(e)))
 g.goto(u,wait_until='domcontentloaded');g.wait_for_function('window.__squad?.mode==="play"',timeout=20000)
 g.evaluate('navigator.serviceWorker.ready.then(()=>true)')
 g.locator('#btnPause').tap();g.locator('#pSaveQuit').tap();g.wait_for_function('__squad.mode==="title"')
 run=g.evaluate('__squad.app.active().runId')
 durable='()=>{const g=__squad.app.game();return {progress:g.progress,roster:g.roster,wallet:g.wallet}}'
 before=g.evaluate(durable)
 g.reload(wait_until='domcontentloaded')
 g.wait_for_function('window.__squad?.mode==="title"&&!!navigator.serviceWorker.controller')
 auth='async()=> (await import("./assets/patch.js")).PATCH.ver'
 assert g.evaluate(auth)=='2.107.0'
 state['stage']='new';state['bad']=True
 g.evaluate('async()=> (await navigator.serviceWorker.getRegistration()).update()')
 wait_async(g,'async()=>!(await navigator.serviceWorker.getRegistration()).installing')
 assert state['hit']>0,state
 assert (g.evaluate('async()=> (await navigator.serviceWorker.getRegistration()).waiting?.state??null')) is None
 assert g.evaluate(auth)=='2.107.0'
 m=c.new_page();m.goto(u,wait_until='domcontentloaded')
 m.locator('#bootRecovery').wait_for(state='visible')
 assert m.locator('#bootRetry').is_visible()
 assert m.evaluate('window.__squad?.mode??null') is None
 assert g.evaluate('__squad.app.active().runId')==run
 print('partial deploy: new game displays recovery, no candidate starts on old worker; old run intact',flush=True)
 m.close()
 state['bad']=False
 g.evaluate('async()=> (await navigator.serviceWorker.getRegistration()).update()')
 wait_async(g,'async()=> (await navigator.serviceWorker.getRegistration()).waiting?.state==="installed"')
 g.close()
 k=c.new_page();k.on('pageerror',lambda e:errs.append(str(e)));k.goto(u.replace('/squad/','/')+'probe.html')
 wait_async(k,'async()=>!!(await navigator.serviceWorker.getRegistration("/squad/"))?.active&&!(await navigator.serviceWorker.getRegistration("/squad/"))?.waiting')
 k.goto(u,wait_until='domcontentloaded')
 k.wait_for_function('window.__squad?.mode==="title"')
 assert k.evaluate(auth)=='2.108.0'
 assert k.evaluate('__squad.app.active().runId')==run and not errs,errs
 assert k.evaluate(durable)==before, 'permanent owners changed during rollout'
 # Old active run bytes survive the rollout. Resume must reject the changed battle
 # catalog instead of interpreting the old rifle slot as the new long-range gun.
 k.locator('#resumeGo').tap()
 k.wait_for_function('__squad.mode==="title"&&__squad.app.active()===null',timeout=20000)
 assert k.evaluate(durable)==before and not errs,errs
 print('old active checkpoint rejected only on explicit resume; permanent owners unchanged',flush=True)
