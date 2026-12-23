"""Mobile product smoke: when the alternate (fresh) slot is unreadable too, a new game can still start."""
import os

from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get("UX_PRODUCT_URL", "http://127.0.0.1:8024/squad/").rstrip("/") + "/"
SHOTS = os.environ.get("SHOTS")
FIXTURE = BASE + "dev/ux-p/save-restart-fixture"
SEED = """async ({hash}) => {
  const {createIndexedDbAdapter}=await import('/squad/assets/persistence/idb.js');
  const {createRepository}=await import('/squad/assets/persistence/repository.js');
  const {SAVE_NAMESPACE}=await import('/squad/assets/persistence/envelope.js');
  const {createGame}=await import('/squad/assets/app/game.js');
  const {appCatalog,appIdentity}=await import('/squad/assets/app/catalog.js');
  const v2128={rulesVersion:1,catalogHash:'b06e61be',
    catalogDigest:'5c69e00ac0ad41879c8bc52b0b824a651bdc53443c61acdf7c47f2480f881a91'};
  const identity=hash==='v2.128'?v2128:{...await appIdentity(),catalogHash:hash};
  for(const name of [SAVE_NAMESPACE,SAVE_NAMESPACE+'.fresh']){
    const game=structuredClone(createGame(appCatalog));game.progress.maxL=6;game.progress.cur=6;
    const r=await createRepository({adapter:createIndexedDbAdapter({name}),identity,writerId:'old'}).create(game);
    if(!r.ok)throw Error(JSON.stringify(r));
  }
  localStorage.setItem('numbers-squad.fresh-created','yes');
  localStorage.setItem('numbers-squad.save-slot','fresh');
}"""
READ = """async (suffix) => {
  const {createIndexedDbAdapter}=await import('/squad/assets/persistence/idb.js');
  const {SAVE_NAMESPACE}=await import('/squad/assets/persistence/envelope.js');
  return createIndexedDbAdapter({name:SAVE_NAMESPACE+suffix}).read();
}"""

# Real IndexedDB: another connection repairs the slot (level 12) just before each storage call of start over.
RACE = """async () => {
  const {createIndexedDbAdapter}=await import('/squad/assets/persistence/idb.js');
  const {createRepository}=await import('/squad/assets/persistence/repository.js');
  const {createApp}=await import('/squad/assets/app/app.js');
  const {createGame}=await import('/squad/assets/app/game.js');
  const {createWriterLock}=await import('/squad/assets/app/writer.js');
  const {appCatalog,appIdentity}=await import('/squad/assets/app/catalog.js');
  const identity=await appIdentity(),levels=[];
  for(let n=1;;n++){
    const name='race-'+n,mine=createIndexedDbAdapter({name}),other=createIndexedDbAdapter({name});
    const game=structuredClone(createGame(appCatalog));game.progress.maxL=12;game.progress.cur=12;
    await createRepository({adapter:other,identity,writerId:'other'}).create(game);
    const repaired=await other.read(),raw={...repaired,catalogHash:'00000000'};
    await other.compareAndSwap(repaired,raw);
    let armed=false,calls=0;
    const step=async()=>{if(armed&&++calls===n)await other.compareAndSwap(raw,repaired,{rawMatch:true,preserveQuarantine:true});};
    const adapter={...mine,read:async()=>{await step();return mine.read();},
      compareAndSwap:async(...a)=>{await step();return mine.compareAndSwap(...a);}};
    const app=await createApp({adapter,lock:createWriterLock({locks:null})});
    armed=true;const r=await app.restartDamaged({confirm:'discard-current-progress'});armed=false;
    const level=(await other.read()).game.progress.maxL;
    await mine.close();await other.close();
    if(calls<n)return {levels,restarted:r.ok,level};
    if(level!==12||r.code!=='recovery-conflict')throw Error(`repair before call ${n}: level ${level}, ${JSON.stringify(r)}`);
    levels.push(level);
  }
}"""


def race(browser):
    ctx = browser.new_context(service_workers="block")
    page = ctx.new_page()
    page.route(FIXTURE, lambda route: route.fulfill(body="<!doctype html>", content_type="text/html"))
    page.goto(FIXTURE)
    result = page.evaluate(RACE)
    assert len(result["levels"]) >= 2 and result["restarted"] and result["level"] != 12, result
    ctx.close()
    print("PASS race", result, flush=True)


def run(browser, width, height, via):
    ctx = browser.new_context(viewport={"width": width, "height": height}, is_mobile=True, has_touch=True,
                              device_scale_factor=2, service_workers="block", reduced_motion="reduce")
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route(FIXTURE, lambda route: route.fulfill(body="<!doctype html>", content_type="text/html"))

    def shot(name):
        if SHOTS and width == 390:
            page.wait_for_timeout(500)
            page.screenshot(path=f"{SHOTS}/{via}-{name}.png")

    page.goto(FIXTURE)
    page.evaluate(SEED, {"hash": "v2.128" if via == "carry" else "00000000"})
    original = page.evaluate(READ, "")
    page.goto(BASE)
    notice = page.locator("#scrNotice")
    expect(page.locator("#landingPlay")).to_be_visible(timeout=60000)
    if via == "carry":
        expect(notice).to_be_hidden()
        shot("1-title")
        assert page.evaluate(READ, ".fresh")["game"]["progress"]["maxL"] == 6
    else:
        expect(notice).to_contain_text("저장을 읽지 못했어요")
        shot("1-notice")
        start = notice.get_by_role("button", name="새 게임 시작", exact=True)
        if via == "notice":
            start.tap()
            expect(notice).to_contain_text("새 게임을 시작할까요?")
            shot("2-confirm")
            start.tap()
        else:
            notice.get_by_role("button", name="데이터 설정 열기").tap()
            expect(page.locator("#resetAsk")).to_have_text("새 게임 시작")
            shot("2-settings")
            page.locator("#resetAsk").tap()
            shot("3-confirm")
            page.locator("#resetYes").tap()
        expect(notice).to_be_hidden()
        page.wait_for_function("document.querySelector('#landingPlay').offsetParent")
        assert page.evaluate(READ, ".fresh")["game"]["progress"]["maxL"] != 6
        page.goto(BASE)
        expect(page.locator("#landingPlay")).to_be_visible(timeout=60000)
        expect(notice).to_be_hidden()
        page.locator("#landingPlay").tap()
        expect(page.locator("#scrStory")).to_be_visible(timeout=30000)
        shot("4-started")
    assert page.evaluate(READ, "") == original
    assert not errors, errors
    ctx.close()
    print(f"PASS {width}x{height} {via}", flush=True)


if __name__ == "__main__":
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_EXECUTABLE"), args=["--no-sandbox"])
        race(browser)
        for size in [(320, 568), (360, 640), (390, 844)]:
            for path in ("notice", "settings", "carry"):
                run(browser, *size, path)
