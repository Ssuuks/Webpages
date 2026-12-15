"""Mobile Chromium check: VN committed cursor, reload, and explicit skip."""
import os
from playwright.sync_api import sync_playwright, expect

base=os.getenv('VN_PRODUCT_URL','http://127.0.0.1:8065/squad/')
with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=['--no-sandbox'])
  ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block')
  page=ctx.new_page()
  page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
  errors=[]
  page.on('pageerror',lambda exc:errors.append(str(exc)))
  page.goto(base,wait_until='domcontentloaded')
  expect(page.locator('#storyVN .vn-panel')).to_be_visible()
  page.wait_for_function("window.__squad?.app.game().app.sceneSession?.cursor===0")
  page.locator('#storyVN .vn-panel').tap(position={'x':12,'y':22})
  page.wait_for_function("window.__squad?.app.game().app.sceneSession?.cursor===1")
  frame=page.locator('#storyVN .vn-text').text_content()
  page.reload(wait_until='domcontentloaded')
  expect(page.locator('#storyVN .vn-panel')).to_be_visible()
  assert page.evaluate("window.__squad.app.game().app.sceneSession.cursor")==1
  assert page.locator('#storyVN .vn-text').text_content()==frame
  assert page.evaluate("window.__squad.app.active()") is None
  page.get_by_role('button',name='건너뛰기').tap()
  page.wait_for_function("window.__squad?.mode==='play' && window.__squad.app.game().scene.history.prologue?.skipped")
  assert page.evaluate("window.__squad.data.town.day")==1
  assert not errors,errors
  print('390×844 Chromium: advanced beat persists across reload; explicit skip launches L1 once.')
