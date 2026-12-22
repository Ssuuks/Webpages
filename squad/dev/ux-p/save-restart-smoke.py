"""Mobile product smoke: a confirmed fresh game leaves damaged progress untouched."""
import os
import re

from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get("UX_PRODUCT_URL", "http://127.0.0.1:8024/squad/").rstrip("/") + "/"
FIXTURE = BASE + "dev/ux-p/save-restart-fixture"
SEED = """async () => {
  const {bootProductApp}=await import('/squad/assets/app/product.js');
  const {createIndexedDbAdapter}=await import('/squad/assets/persistence/idb.js');
  const {campaignFacts,campaignCtx,battleActive}=await import('/squad/tests/ar-a01/fixtures.mjs');
  const app=await bootProductApp({locks:null,Channel:null});
  const ok=r=>{if(!r.ok)throw Error(JSON.stringify(r));};
  const runId='isolated-recovery-smoke';
  ok(await app.dispatch({type:'run.launch',runId,source:'campaign',mode:'campaign',
    active:battleActive(runId),day:{expectedDay:app.game().village.town.day}}));
  ok(await app.settle({runId,source:'campaign',payload:{type:'campaign',
    facts:campaignFacts(runId,{L:1}),ctx:campaignCtx}}));
  const adapter=createIndexedDbAdapter();
  const prior=await adapter.read();
  if(!prior.receipts?.length)throw Error('missing fixture receipt');
  const raw={...prior,game:{...prior.game,app:{...prior.game.app,backupAt:876}}};
  if(!(await adapter.compareAndSwap(prior,raw)).applied)throw Error('fixture write failed');
  localStorage.setItem('squad.raid.result.v2','untouched original outbox');
  return raw;
}"""
READ = """async () => (await import('/squad/assets/persistence/idb.js')).createIndexedDbAdapter().read()"""
FRESH = """async () => {
  const {createIndexedDbAdapter}=await import('/squad/assets/persistence/idb.js');
  const {SAVE_NAMESPACE}=await import('/squad/assets/persistence/envelope.js');
  return createIndexedDbAdapter({name:SAVE_NAMESPACE+'.fresh'}).read();
}"""


def run(browser, width, height):
    ctx = browser.new_context(viewport={"width": width, "height": height}, is_mobile=True,
                              has_touch=True, service_workers="block", reduced_motion="reduce")
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route(FIXTURE, lambda route: route.fulfill(body="<!doctype html>", content_type="text/html"))
    page.goto(FIXTURE)
    original = page.evaluate(SEED)
    page.goto(BASE)
    notice = page.locator("#scrNotice")
    start_fresh = notice.get_by_role("button", name="새 게임 시작", exact=True)
    expect(notice.get_by_role("button", name="데이터 설정 열기")).to_be_visible()
    start_fresh.tap()
    expect(notice).to_contain_text("기존 저장은 그대로")
    notice.get_by_role("button", name="취소", exact=True).tap()
    expect(notice.get_by_role("button", name="데이터 설정 열기")).to_be_visible()
    expect(start_fresh).to_be_visible()
    assert not re.search(r"saveSlot=fresh", page.url)
    assert page.evaluate("""async () => !(await indexedDB.databases()).some(
        db => db.name === 'numbers-squad.ar.save.v1.fresh')""")
    assert page.evaluate(READ) == original
    start_fresh.tap()
    expect(notice).to_contain_text("기존 저장은 그대로")
    start_fresh.tap()
    expect(page).to_have_url(re.compile(r"saveSlot=fresh"))
    expect(page.locator("#landingPlay")).to_be_visible()
    expect(page.locator("#scrNotice")).to_be_hidden()
    fresh = page.evaluate(FRESH)
    assert fresh["lineage"] != original["lineage"] and fresh["receipts"] == []
    # Persist a real change via product settings and check default URL resumes this slot.
    page.locator("#landingSet").tap()
    sound = page.locator("#set-sound")
    was_on = sound.is_checked()
    sound.tap()
    expect(sound).to_be_checked(checked=not was_on)
    page.wait_for_function(
        """async (before) => {
          const {createIndexedDbAdapter}=await import('/squad/assets/persistence/idb.js');
          const {SAVE_NAMESPACE}=await import('/squad/assets/persistence/envelope.js');
          return (await createIndexedDbAdapter({name:SAVE_NAMESPACE+'.fresh'}).read()).revision>before;
        }""", arg=fresh["revision"])
    page.goto(BASE)
    expect(page.locator("#landingPlay")).to_be_visible()
    page.locator("#landingSet").tap()
    expect(sound).to_be_checked(checked=not was_on)
    page.locator("#saveSlotOther").tap()
    expect(notice.get_by_role("button", name="새 게임 이어하기", exact=True)).to_be_visible()
    notice.get_by_role("button", name="데이터 설정 열기").tap()
    expect(page.locator("#bkEnter")).to_be_visible()
    expect(page.locator("#resetAsk")).to_have_text("새 게임 이어하기")
    assert page.evaluate(READ) == original
    assert page.evaluate("localStorage.getItem('squad.raid.result.v2')") == "untouched original outbox"
    page.locator("#resetAsk").tap()
    page.locator("#resetYes").tap()
    page.locator("#landingPlay").tap()
    expect(page.locator("#scrStory")).to_be_visible()
    assert page.evaluate(FRESH)["lineage"] == fresh["lineage"]
    assert not errors, errors
    ctx.close()
    print(f"PASS {width}×{height}: direct cancel/start, recovery visible, reload, original intact, opening VN", flush=True)


if __name__ == "__main__":
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_EXECUTABLE"), args=["--no-sandbox"])
        for viewport in [(320, 568), (360, 640), (390, 844)]:
            run(browser, *viewport)
