"""Fresh isolated contexts. Compare a generated save, never apply it or erase anything."""
import os
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

base = os.getenv('SQUAD_URL','http://127.0.0.1:8031/squad/').rstrip('/')+'/'
src = (Path(__file__).resolve().parents[2]/'assets/main.js').read_text()
# Only the log read in this browser can see the synthetic runs.
src = src.replace('const q = diag ? diag.query() : { runs: [], parts: [] };',
                  'const q = window.testLog || (diag ? diag.query() : { runs: [], parts: [] });')
src += """
window.managementReady=()=>!hasTags()||data.seenSim>=SIM;
window.previewLog=()=>{
  window.testLog={parts:[],runs:[
    {mode:'campaign',v:'0.1',L:2,won:false},
    {mode:'repair',v:PATCH.ver,won:true},
    {mode:'defense',v:PATCH.ver,won:false},
    {mode:'campaign',v:PATCH.ver,L:10,won:true},
    {mode:'endless',v:PATCH.ver,bosses:3,quit:true,gun:'rifle',star:2,dmg:{hero:60,gun:40}}]};
  renderLog();
};
"""
def run(page,width):
    loc=page.locator
    def tap(selector):
        loc(selector).tap(timeout=4000)
    def view(screen,label,back):
        page.wait_for_timeout(180)
        expect(loc(back)).to_be_in_viewport(ratio=1)
        assert loc(screen+' > .sheet').evaluate("""s=>{
          const el=s.querySelector('.ssd-scroll');
          return el.clientHeight>60 && el.scrollWidth<=el.clientWidth+1 &&
            s.scrollWidth<=s.clientWidth+1 && s.scrollHeight<=s.clientHeight+1 &&
            el.parentElement.classList.contains('has-scroll')===(el.scrollHeight>el.clientHeight+1);
        }"""),(width,label)
        if os.getenv('RESULT_SHOTS'):
            page.screenshot(path=f"{os.environ['RESULT_SHOTS']}/{label}-{width}.png",style='textarea.code{-webkit-text-security:disc!important}')
    page.route('**/assets/main.js*',lambda r:r.fulfill(body=src,content_type='text/javascript'))
    page.goto(base,wait_until='domcontentloaded')
    page.wait_for_function("window.managementReady && __squad?.mode==='landing' && managementReady()")
    tap('#landingSet')
    view('#scrSet','settings','#setBack')
    prev=loc('#set-sound').is_checked()
    for value in [not prev,prev]:
        tap('#setList .set-row:first-child b')
        page.wait_for_function('v=>document.getElementById("set-sound").checked===v',arg=value)
        page.wait_for_timeout(180)
    tap('#setJump')
    expect(loc('#bkEnter')).to_be_in_viewport(ratio=1)
    tap('#setLog')
    expect(loc('#logEmpty')).to_be_visible()
    page.evaluate('previewLog()')
    expect(loc('#logList li')).to_have_count(4)
    tap('#logAll')
    expect(loc('#logList li')).to_have_count(5)
    view('#scrLog','records','#logClose')
    expect(loc('#logList li:visible')).to_have_count(3)
    tap('#logMore')
    expect(loc('#logList li:visible')).to_have_count(5)
    expect(loc('#logList')).to_contain_text('방어전')
    expect(loc('#logList')).to_contain_text('수리 의뢰')
    expect(loc('#logList')).not_to_contain_text('undefined')
    tap('#logMore')
    tap('#logActions summary')
    tap('#logClear')
    loc('#noticeBtns').get_by_text('취소',exact=True).tap()
    expect(loc('#logList li')).to_have_count(5)
    tap('#logClose')
    expect(loc('#setLog')).to_be_in_viewport()
    tap('#setBack')
    tap('#landingSave')
    view('#scrSet','saves','#setBack')
    expect(loc('#setList')).to_be_hidden()
    tap('#resetAsk')
    view('#scrSet','reset','#setBack')
    expect(loc('#resetNo')).to_be_in_viewport(ratio=1)
    tap('#resetNo')
    tap('#bkMake')
    page.wait_for_function("document.getElementById('bkCode').value.startsWith('SQD')")
    expect(loc('#bkCopy')).to_be_enabled()
    view('#scrBackup','export','#bkBack')
    code=loc('#bkCode').input_value()
    tap('#bkBack')
    tap('#bkEnter')
    view('#scrBackup','backup','#bkBack')
    tap('#bkCheck')
    expect(loc('#bkErr')).not_to_be_empty()
    loc('#bkInput').fill(code)
    tap('#bkCheck')
    expect(loc('#bkRows tr')).to_have_count(4)
    view('#scrBackup','compare','#bkBack')
    expect(loc('#bkApply')).to_be_in_viewport(ratio=1)
    loc('#bkInput').fill('modified')
    expect(loc('#bkCompare')).to_be_hidden()
    tap('#bkCheck')
    expect(loc('#bkErr')).not_to_be_empty()
    expect(loc('#bkApply')).to_be_hidden()
    tap('#bkBack')
    expect(loc('#setTitle')).to_have_text('세이브 관리')
    tap('#setBack')
    page.evaluate("document.getElementById('btnNotes').click()")
    view('#scrNotes','notes','#scrNotes [data-back]')
    loc('#notesBody summary').nth(1).tap()
    expect(loc('#notesBody ul').nth(1)).to_be_visible()

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox'])
    for w,h in [(320,568),(360,640),(390,844)]:
        page=browser.new_page(viewport={'width':w,'height':h},is_mobile=True,has_touch=True,service_workers='block',reduced_motion='reduce')
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        run(page,w)
        assert not errors,errors
        print('PASS',w,h,flush=True)
        page.close()
