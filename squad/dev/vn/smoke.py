import os
from pathlib import Path
from urllib.parse import urlparse

URL = os.environ.get('VN_PREVIEW_URL', 'http://127.0.0.1:8019/squad/dev/vn/')
ARTIFACT_DIR = os.environ.get('VN_ARTIFACT_DIR')
EXE = os.environ.get('CHROMIUM_EXECUTABLE')
from playwright.sync_api import sync_playwright, expect
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=EXE,args=['--no-sandbox'])
 for w,h,reduce,fault in [(390,844,False,False),(360,640,True,False),(844,390,False,True)]:
  context=b.new_context(viewport={'width':w,'height':h},is_mobile=w<h,has_touch=True,device_scale_factor=2,reduced_motion='reduce' if reduce else 'no-preference')
  context.add_init_script("""window.storageAttempts=[]; for(const k of ['localStorage','sessionStorage','indexedDB','caches']) Object.defineProperty(window,k,{get(){storageAttempts.push(k); throw Error(k);}}); Object.defineProperty(navigator,'serviceWorker',{get(){storageAttempts.push('sw'); throw Error('sw');}});""")
  requests=[]; errors=[]
  page=context.new_page()
  page.on('pageerror',lambda e: errors.append(str(e)))
  page.on('request',lambda r: requests.append(r.url))
  local_file=urlparse(URL).scheme=='file'
  if fault and not local_file:
   page.route('**/newt-idle-v01.webp',lambda route: route.abort())
   page.route('**/newt-preview-sheet.webp',lambda route: route.abort())
  url=URL
  page.goto(url)
  page.locator('#start').tap()
  stage=page.locator('.vn-stage')
  def check_image(selector):
   page.wait_for_function("""s=>{let i=document.querySelector(s);return i && i.complete && i.naturalWidth>0;}""",arg=selector)
  check_image('.vn-bg')
  page.get_by_role('button',name='다음',exact=True).press('Enter')
  check_image('.vn-center')
  solo_width=page.locator('.vn-center').bounding_box()['width']
  if w==390 and ARTIFACT_DIR:page.screenshot(path=str(Path(ARTIFACT_DIR)/'vn01.png'),full_page=True)
  page.get_by_role('button',name='다음',exact=True).tap()
  check_image('.vn-right')
  assert abs(solo_width-page.locator('.vn-left').bounding_box()['width'])<1
  assert page.locator('.vn-speaking').get_attribute('data-actor')=='fixture'
  src=page.locator('.vn-right').get_attribute('src')
  static=reduce or (fault and not local_file)
  assert (src.startswith('data:image/'+'webp'+';') if local_file else src.endswith('newt-idle-preview-still.webp' if static else 'newt-idle-v01.webp'))
  if not fault or local_file:
   page.get_by_role('button',name='프레임 재생').tap()
   canvas=page.locator('canvas.vn-right')
   expect(canvas).to_be_visible()
   before=canvas.evaluate('c=>c.toDataURL()')
   page.wait_for_function('before=>{const c=document.querySelector("canvas.vn-right");return c&&c.toDataURL()!==before;}',arg=before,timeout=1600)
   page.get_by_role('button',name='모션 끄기').tap()
   expect(page.locator('img.vn-right')).to_be_visible()
  if w==390 and ARTIFACT_DIR:page.screenshot(path=str(Path(ARTIFACT_DIR)/'vn02.png'),full_page=True)
  page.go_back()
  page.locator('#resume').tap()
  expect(page.locator('.vn-tag')).to_have_text('바람이 잦아들면 · 3/6')
  page.get_by_role('button',name='건너뛰기').tap()
  assert not page.locator('[data-vn=next]').is_visible()
  assert page.get_by_role('button',name='잠깐 여기서 쉬자.').is_visible()
  if w==390 and ARTIFACT_DIR:page.screenshot(path=str(Path(ARTIFACT_DIR)/'vn03.png'),full_page=True)
  page.get_by_role('button',name='불빛 쪽으로 가 보자.').tap()
  check_image('.vn-cg')
  if w==390 and ARTIFACT_DIR:page.screenshot(path=str(Path(ARTIFACT_DIR)/'vn04.png'),full_page=True)
  page.get_by_role('button',name='다음',exact=True).tap()
  page.get_by_role('button',name='다음',exact=True).tap()
  page.get_by_role('button',name='닫기',exact=True).tap()
  page.get_by_role('button',name='나가기',exact=True).tap()
  page.locator('#replay').tap()
  for i in range(3):page.get_by_role('button',name='다음',exact=True).tap()
  assert page.get_by_role('button',name='불빛 쪽으로 가 보자. (기록된 선택)').is_disabled()
  assert not page.get_by_role('button',name='건너뛰기').is_visible()
  assert page.evaluate('storageAttempts')==[]
  origin=urlparse(URL)
  assert all((urlparse(x).scheme,urlparse(x).netloc)==(origin.scheme,origin.netloc) or x.startswith('data:image/') for x in requests)
  assert not errors,errors
  assert page.evaluate('document.documentElement.scrollWidth')<=w
  page.reload()
  expect(page.locator('#start')).to_be_visible(); expect(page.locator('#resume')).to_be_hidden()
  page.get_by_role('button',name='캐릭터 원화 비교 (9명)').tap()
  page.get_by_label('왼쪽·가운데').select_option(label='보리')
  page.get_by_label('오른쪽').select_option(label='나비')
  expect(page.locator('#gallery .vn-left')).to_be_visible()
  expect(page.locator('#gallery .vn-right')).to_be_visible()
  context.close()
  print(f"{w}x{h} PASS: actual N01 flow; {'static' if static else 'Animated WebP'}; zero persistent store calls; no overflow")
