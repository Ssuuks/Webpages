"""Browser compatibility witness for A01 single writer across actual product versions.
Pass a separate checkout of the baseline commit (v2.107.1), not a copy of current assets.
Both app versions use the same real IndexedDB origin. See offline-browser.py for SW activation.
"""
import argparse
import functools
import threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--chromium')
parser.add_argument('--old-root',type=Path,required=True)
args=parser.parse_args()
old_root=args.old_root.resolve(strict=True)
current_root=Path(__file__).resolve().parents[3]
class Local(SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
 def translate_path(self,path):
  if path.startswith('/old/'):
   root,rel=old_root,path[4:]
  elif path.startswith('/new/'):
   root,rel=current_root,path[4:]
  else:
   return str(current_root/'__test_not_found__')
  return str(root/Path(super().translate_path(rel)).relative_to(self.directory))
s=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Local,directory=str(current_root)))
threading.Thread(target=s.serve_forever,daemon=True).start()
u=f'http://127.0.0.1:{s.server_port}'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=args.chromium,args=['--no-sandbox'])
 c=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
 old=c.new_page(); old.goto(u+'/old/squad/index.html');old.wait_for_function('window.__squad?.mode==="play"')
 assert old.evaluate('async()=> (await import("./assets/patch.js")).PATCH.ver')=='2.107.1'
 old.locator('#btnPause').tap();old.locator('#pSaveQuit').tap();old.wait_for_function('__squad.mode==="title"')
 rid=old.evaluate('__squad.app.active().runId')
 new=c.new_page();new.goto(u+'/new/squad/index.html');new.wait_for_function('window.__squad?.mode==="title"')
 assert new.evaluate('async()=> (await import("./assets/patch.js")).PATCH.ver')=='2.108.0'
 assert new.evaluate('__squad.app.readOnly && !!__squad.app.active()')
 new.locator('#resumeGo').tap();new.get_by_role('button',name='이 탭에서 계속하기',exact=True).tap()
 new.wait_for_function('!__squad.app.readOnly')
 old.wait_for_function('__squad.app.readOnly')
 old.locator('#btnTownMenu').tap()
 old.locator('#btnSet').tap()
 # Takeover/unlock reconciliation can commit on its own. Capture the revision after it is idle.
 for _ in range(12):
  if new.evaluate("async()=> {const r=__squad.app.revision; await new Promise(ok=>setTimeout(ok,350));return __squad.app.revision===r}"): break
 else: raise AssertionError('takeover reconciliation did not settle')
 rev=new.evaluate('__squad.app.revision')
 # Force the handler after takeover as a defensive check; a normal tap is covered by the takeover notice.
 old.locator('#set-sound').evaluate("e=>{e.checked=false;e.dispatchEvent(new Event('change',{bubbles:true}));}")
 old.get_by_role('button',name='이 탭에서 계속하기',exact=True).wait_for(state='visible')
 assert new.evaluate('__squad.app.revision')==rev
 assert new.evaluate('__squad.app.game().app.set.sound') is True
 assert old.evaluate('__squad.app.game().app.set.sound') is True
 assert old.evaluate('__squad.app.readOnly')
 new.reload(wait_until='domcontentloaded')
 new.wait_for_function('window.__squad?.mode==="title"&&!__squad.app.readOnly')
 assert new.evaluate('__squad.app.game().app.set.sound') is True
 assert new.evaluate('__squad.app.revision')>=rev  # re-acquiring ownership can advance the revision
 new.locator('#btnTownMenu').tap();assert new.locator('#tVer').inner_text()=='2.108.0';new.locator('#townMenuClose').tap()
 assert new.evaluate('__squad.app.active().runId')==rid
 new.bring_to_front()
 new.wait_for_function("!document.hidden&&document.hasFocus()")
 assert new.locator('#resumeGo').inner_text()=='처음부터 다시'
 permanent=new.evaluate('({coins:__squad.data.coins,maxL:__squad.data.maxL,receipts:__squad.app.receipts()})')
 new.locator('#resumeGo').tap()
 n=new.locator('#scrNotice')
 assert '전투 규칙이 바뀌었어요' in n.inner_text()
 n.get_by_role('button',name='취소',exact=True).tap()
 assert new.evaluate('__squad.app.active().runId')==rid
 new.locator('#resumeGo').tap()
 n.get_by_role('button',name='처음부터 다시',exact=True).tap()
 new.wait_for_function('__squad.app.active()?.runId!=='+repr(rid))
 assert new.evaluate('({coins:__squad.data.coins,maxL:__squad.data.maxL,receipts:__squad.app.receipts()})')==permanent
 print('actual v2.107.1→v2.108.0: stale writer blocked; incompatible checkpoint retained until explicit restart, no loss/debit/receipt',flush=True)
