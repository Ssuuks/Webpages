"""HTTPS service-worker offline smoke (390×844, reduced motion, real IndexedDB)."""
import os
from playwright.sync_api import sync_playwright, expect
base=os.getenv('VN_PRODUCT_URL','https://127.0.0.1:8070/squad/')
with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=['--no-sandbox','--ignore-certificate-errors'])
  ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,
                          ignore_https_errors=True,reduced_motion='reduce',service_workers='allow')
  page=ctx.new_page()
  errors=[]
  page.on('pageerror',lambda exc:errors.append(str(exc)))
  page.goto(base,wait_until='domcontentloaded')
  expect(page.locator('#storyVN .vn-panel')).to_be_visible()
  page.wait_for_function("""async () => {
    if(!navigator.serviceWorker.controller)return false;
    return !!(await caches.match('./assets/catalog/narrative-product.js'));
  }""",timeout=18000)
  blobs=page.evaluate("""async ()=>(await (await caches.open((await caches.keys()).find(x=>x.startsWith('squad-')))).keys()).length""")
  page.locator('#storyVN .vn-panel').tap(position={'x':12,'y':22})
  page.wait_for_function("window.__squad?.app.game().app.sceneSession?.cursor===1")
  line=page.locator('#storyVN .vn-text').text_content()
  ctx.set_offline(True)
  page.reload(wait_until='domcontentloaded')
  expect(page.locator('#storyVN .vn-panel')).to_be_visible()
  assert page.evaluate("window.__squad.app.game().app.sceneSession.cursor")==1
  assert page.locator('#storyVN .vn-text').text_content()==line
  page.get_by_role('button',name='건너뛰기').tap()
  page.wait_for_function("window.__squad?.mode==='play' && window.__squad.app.game().scene.history.prologue?.skipped")
  assert page.evaluate("window.__squad.data.town.day")==1
  assert not errors,errors
  print('Offline mobile Chromium: SW shell, saved beat resume, explicit skip and single L1. Cache entries:',blobs)
