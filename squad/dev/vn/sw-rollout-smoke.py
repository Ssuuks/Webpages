"""VN-05 same-origin service worker rollout, no previous game save or migration.

CHROMIUM_EXECUTABLE=/path/to/chrome python sw-rollout-smoke.py BASE_TREE CANDIDATE_TREE
Both directories must be repository roots. The base's game is never run.
Set VN_ROLLOUT_CHECK_REJECT=1 to first interrupt a required download.
"""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit
import os
import sys
from time import monotonic, sleep
from playwright.sync_api import sync_playwright, expect

base, candidate = [Path(p).resolve() for p in sys.argv[1:3]]
current = [base]
missing = [False]
class FixtureHandler(SimpleHTTPRequestHandler):
    def do_GET(self):
        self.directory = str(current[0])
        path=urlsplit(self.path).path
        if missing[0] and path == '/squad/assets/catalog/narrative-product.js':
            self.send_error(404)
        elif path == '/sw-rollout-prime':
            self.send_response(200)
            self.send_header('Content-Type', 'text/html')
            self.send_header('Cache-Control', 'no-store')
            self.end_headers()
            self.wfile.write(b'<!doctype html><title>Cache-only fixture</title>')
        else:
            try:
                super().do_GET()
            except (BrokenPipeError, ConnectionResetError):
                # Cache.addAll cancels pending downloads after the injected 404.
                if not missing[0]:
                    raise

    def log_message(self, *args):
        pass

server=ThreadingHTTPServer(('127.0.0.1',0), FixtureHandler)
Thread(target=server.serve_forever, daemon=True).start()
origin=f'http://127.0.0.1:{server.server_port}'
try:
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),args=['--no-sandbox'])
        ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,
                                service_workers='allow',reduced_motion='reduce')
        page=ctx.new_page()
        page.set_default_timeout(24000)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(origin+'/sw-rollout-prime')
        page.evaluate("navigator.serviceWorker.register('/squad/sw.js').then(()=>true)")
        def poll(expression):
            limit=monotonic()+24
            while monotonic()<limit:
                if page.evaluate(expression): return
                sleep(.15)
            raise AssertionError(expression)
        poll('''async () => {
          const r=await navigator.serviceWorker.getRegistration('/squad/');
          return r?.active?.state==='activated' && !!await caches.match('/squad/assets/domain/scene.js');
        }''')
        assert page.evaluate("async()=>!await caches.match('/squad/assets/catalog/narrative-product.js')")
        before=page.evaluate('''async()=>await (await caches.match('/squad/assets/domain/scene.js'))?.text()''')
        assert before and 'export function sceneHasUpcoming' not in before, str(before)[:100]
        assert page.evaluate("async()=>!await indexedDB.databases().then(db=>db.length)")
        current[0]=candidate
        if os.getenv('VN_ROLLOUT_CHECK_REJECT')=='1':
            missing[0]=True
            state=page.evaluate('''async()=>{
              const r=await navigator.serviceWorker.getRegistration('/squad/');
              
              await r.update();
              const installing=r.installing;
              if(!installing)throw Error('No installing release worker');
              await new Promise((resolve,reject)=>{
                const check=()=>{
                  if(installing.state==='redundant')resolve();
                  else if(installing.state==='activated')reject(Error('Incomplete shell activated'));
                };
                installing.addEventListener('statechange',check);
                check();
              });
              const shell=await caches.match('/squad/assets/domain/scene.js');
              return {active:r.active?.state, hasShell:!!shell, first:shell?(await shell.clone().text()).slice(0,30):'',
                      newAsset:!!await caches.match('/squad/assets/catalog/narrative-product.js'),
                      previousShell:!!shell && !(await shell.text()).includes('export function sceneHasUpcoming')};
            }''')
            assert state['active']=='activated' and not state['newAsset'] and state['previousShell'],state
            missing[0]=False
            print('PASS: one failed required download left the previous worker and shell intact.',flush=True)
        page.evaluate("async()=>{const r=await navigator.serviceWorker.getRegistration('/squad/');await r.update();}")
        poll('''async () => {
          const r=await navigator.serviceWorker.getRegistration('/squad/');
          return !r?.installing && !r?.waiting && r?.active?.state==='activated' &&
            !!await caches.match('/squad/assets/catalog/narrative-product.js');
        }''')
        page.goto(origin+'/squad/',wait_until='domcontentloaded')
        player=page.locator('#storyVN .vn-panel')
        try:
            expect(player).to_be_visible()
        except AssertionError:
            print(page.title(),page.url,errors,page.locator('body').inner_text()[:1300],flush=True)
            raise
        page.locator('#storyVN [data-vn=next]').tap()
        page.wait_for_function("window.__squad?.app.game().app.sceneSession?.cursor===1")
        text=page.locator('#storyVN .vn-text').text_content()
        ctx.set_offline(True)
        page.reload(wait_until='domcontentloaded')
        try:
            expect(player).to_be_visible()
        except AssertionError:
            print(page.title(),page.url,errors,page.locator('body').inner_text()[:1300],flush=True)
            raise
        assert page.evaluate("window.__squad?.app.game().app.sceneSession?.cursor") == 1
        assert page.locator('#storyVN .vn-text').text_content()==text
        page.get_by_role('button',name='건너뛰기',exact=True).tap()
        page.wait_for_function("window.__squad?.mode==='play' && window.__squad.app.game().scene.history.prologue?.skipped")
        assert page.evaluate("window.__squad.data.town.day")==1
        assert not errors,errors
        ctx.set_offline(False)
        preview=ctx.new_page()
        preview.goto(origin+'/squad/dev/vn/')
        expect(preview.get_by_role('button',name='대표 장면 시작')).to_be_visible()
        assert preview.evaluate('''async()=>!(await caches.match('/squad/dev/vn/')) &&
          !(await caches.match('/squad/dev/vn/fixture.js')) &&
          !(await caches.match('/squad/dev/vn/preview.js'))'''),'developer routes must not leak into the product cache'
        print('PASS: old shell only, same-origin SW update, candidate-only fresh save, offline VN resume and a single L1.')
finally:
    server.shutdown()
