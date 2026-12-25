"""Village talk in the real product (390x844): L15 settlement, L16 morning, return, one scene per return, notice right after.
PARTS=c walks every C1 region boss: the first meeting, the companion scene and the last fight.
PARTS=r walks the four story roads L70, 85, 90 and 105.
Env: VN_PRODUCT_URL, CHROMIUM_EXECUTABLE, SHOTS (folder)."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

base=os.getenv('VN_PRODUCT_URL','http://127.0.0.1:8024/squad/')
shots=Path(os.getenv('SHOTS','/tmp/village-talk'));shots.mkdir(parents=True,exist_ok=True)
PRIME="""async ({clear,raids,alarm})=>{
  const {bootProductApp}=await import('/squad/assets/app/product.js');
  const {sceneNow}=await import('/squad/assets/app/commands.js');
  const {pendingAcquisitions}=await import('/squad/assets/br.js');
  const {raidDue}=await import('/squad/assets/guard.js');
  const {campaignFacts,campaignCtx,battleActive}=await import('/squad/tests/ar-a01/fixtures.mjs');
  const app=await bootProductApp({locks:null,Channel:null});
  const ok=r=>{if(!r.ok)throw Error(JSON.stringify(r));return r;};
  let n=0;
  const drain=async where=>{
    ok(await app.dispatch({type:'scene.enqueue',where}));
    for(;;){
      const route=app.game().app.sceneRoute;if(route)ok(await app.dispatch({type:'scene.route.ack',id:route.id}));
      const id=sceneNow(app.catalog,app.game()).nextId;if(!id)break;
      const sessionId='talk-prime-'+(++n);
      ok(await app.dispatch({type:'owner',owner:'N01',command:{type:'start-scene',id,sessionId}}));
      ok(await app.dispatch({type:'scene.finish',id,sessionId,read:false}));
    }
  };
  for(let L=1;L<=clear;L++){
    const runId='talk-'+L;
    ok(await app.dispatch({type:'run.launch',runId,source:'campaign',mode:'campaign',active:battleActive(runId),day:{expectedDay:app.game().village.town.day}}));
    ok(await app.settle({runId,source:'campaign',payload:{type:'campaign',facts:campaignFacts(runId,{L}),ctx:campaignCtx}}));
    await drain({kind:'after'});
    for(const {token} of pendingAcquisitions(app.view()))ok(await app.dispatch({type:'owner',owner:'N03',command:{type:'ack-acquisition',token,chooseLead:false}}));
    const due=raids&&!(alarm&&L===clear)&&raidDue(app.view());
    if(due){
      const k=due.k;
      ok(await app.dispatch({type:'defense.terminal',cmdId:'talk-raid-'+k,lineage:app.lineage,facts:{runId:'talk-raid-'+k,kind:'defense',fix:false,cycle:1,k,facilities:[],outcome:'won'},rec:{},rolls:[0.9],result:{won:true}}));
      await drain({kind:'after',safeVillage:true});
    }
    // Every earlier return was taken; the last stage leaves its scene for the screen.
    if(raids&&L>=15&&L<clear){const n0=n;await drain({kind:'event',event:'town-unlock',limit:1});if(n===n0)await drain({kind:'event',event:'town-talk',limit:1});}
  }
  // Every earlier notice was closed on the visit it belonged to.
  const {createMarks}=await import('/squad/assets/app/product.js'),{majorNotices}=await import('/squad/assets/br.js');
  const marks=createMarks(app);for(const x of majorNotices(app.view()))if(x.id!=='alarm')marks.tip(app.view(),x.tip);
  await marks.flush();
  ok(await app.dispatch({type:'owner',owner:'M02',command:{type:'set-lead',id:'mate:mungchi'}}));
  ok(await app.dispatch({type:'app.settings',key:'autoSkill',value:true}));
}"""
def open_game(browser,clear,raids,alarm=False):
    ctx=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True,service_workers='block')
    page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base.split('/squad/')[0]) else r.abort())
    # Later saves start in the village, so stand in for a finished sortie there.
    src=(Path(__file__).resolve().parents[2]/'assets/main.js').read_text(encoding='utf8')+'\nwindow.talkTest=()=>{townTalked=false;};'
    src=src.replace('({start:r.start,fire:r.fire','({start:window.talkTroops||r.start,fire:window.talkTroops?40:r.fire')
    page.route('**/assets/main.js*',lambda r:r.fulfill(body=src,content_type='text/javascript'))
    page.route(base+'dev/vn/test-prime',lambda r:r.fulfill(body='<html></html>',content_type='text/html'))
    page.goto(base+'dev/vn/test-prime');page.evaluate(PRIME,{'clear':clear,'raids':raids,'alarm':alarm})
    page.goto(base,wait_until='domcontentloaded');page.wait_for_function("window.__squad?.mode==='landing'",timeout=30000)
    return page,errors
scene=lambda p:p.evaluate("window.__squad.app.game().app.sceneSession?.occurrenceId??null")
def tap(p,sel):p.locator(sel).first.tap();p.wait_for_timeout(120)
def until(p,want,limit=90):
    """Close ordinary prompts until the wanted scene or selector shows."""
    for _ in range(limit*5):
        if want.startswith('#'):
            if p.locator(want).is_visible() and not p.locator('#storyVN .vn-panel').is_visible():return
        elif scene(p) in (want,'narrative-scene:'+want):return
        if p.locator('#storyVN [data-vn=skip]').is_visible():tap(p,'#storyVN [data-vn=skip]')
        elif p.locator('#scrNotice').is_visible():p.locator('#scrNotice button:visible').last.tap()
        elif p.locator('#guideOk').is_visible():tap(p,'#guideOk')
        elif p.locator('#joinConfirm').is_visible():tap(p,'#joinConfirm')
        p.wait_for_timeout(200)
    raise AssertionError((want,scene(p),p.evaluate('window.__squad.mode'),p.locator('body').inner_text()[-300:]))
def sortie(p,button):
    p.wait_for_timeout(1500)
    for _ in range(40):
        if p.locator('#scrNotice').is_visible():p.locator('#scrNotice button:visible').last.tap();p.wait_for_timeout(500);continue
        if p.locator(button).is_visible():tap(p,button);return
        p.wait_for_timeout(250)
    raise AssertionError(button)
def read(p,name,keep=None):
    """Read every beat with real taps; return the spoken lines and keep a few screenshots."""
    here=scene(p);total=p.evaluate("window.__squad.app.game().app.sceneSession.frames.length");lines=[]
    for i in range(total):
        p.wait_for_function("i=>window.__squad.app.game().app.sceneSession?.cursor===i",arg=i,timeout=8000)
        p.wait_for_timeout(900)
        f=p.evaluate("window.__squad.app.game().app.sceneSession.frames[window.__squad.app.game().app.sceneSession.cursor]")
        lines.append(f['who']+': '+f['text'])
        if keep is None or i in keep:p.screenshot(path=shots/f'{name}-{i:02d}.png')
        for _ in range(6):
            p.locator('#storyVN .vn-panel').tap();p.wait_for_timeout(260)
            cur=p.evaluate("(()=>{const a=window.__squad.app.game().app.sceneSession;return a?[a.occurrenceId,a.cursor]:null})()")
            if cur!=[here,i]:break
    return lines
def battle(p):
    until(p,'#cardGo') if p.evaluate("window.__squad.mode")!='play' else None
    if p.evaluate("window.__squad.mode")!='play':tap(p,'#cardGo')
    p.wait_for_function("window.__squad.mode==='play'");p.evaluate('window.__squad.auto=true')
    for _ in range(300):
        p.wait_for_timeout(700)
        if p.locator('#guideOk').is_visible():tap(p,'#guideOk')
        if p.evaluate('window.__squad.mode')=='result':break
    return p.evaluate('window.__squad.state.phase')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox'])
    parts=os.getenv('PARTS','ab')  # j: only the two scenes after a join
    # A. settlement → first village → L16 morning → real battle → return
    if 'a' in parts:
        p,errors=open_game(browser,14,False)
        tap(p,'#landingPlay');sortie(p,'#levelGrid .cur');until(p,'p01_boss');read(p,'a0-boss',[1])
        assert battle(p)=='won';until(p,'dawn1_1');assert p.locator('#scrResult').is_hidden();read(p,'a1-dawn',[4])
        until(p,'p01_settlement');print('\n'.join(read(p,'a2-settle')))
        until(p,'#scrResult');assert p.locator('#scrResult .result-actions button:visible').all_inner_texts()==['마을로'];p.screenshot(path=shots/'a2-result.png');tap(p,'#resPrimary')
        p.wait_for_function("window.__squad.mode==='title'");p.wait_for_timeout(1800)
        assert scene(p) is None,'the first village entry belongs to the guide';p.screenshot(path=shots/'a3-first-village.png')
        sortie(p,'#btnPlay');until(p,'c1p02_ep0');print('\n'.join(read(p,'a4-morning')))
        until(p,'#cardGo');p.wait_for_function("!document.querySelector('#cardGo').classList.contains('off')")
        tap(p,'#cardHero');until(p,'#ldOk');tap(p,'#ldOk');until(p,'#cardGo')
        tap(p,'#cardUpg');until(p,'#upgBack')
        assert p.locator('#scrUpg').get_attribute('data-ssd-train') is not None
        tap(p,'#upgBack');until(p,'#cardGo')
        assert p.evaluate("__squad.mode==='card' && __squad.state.L===16")
        outcome=battle(p);until(p,'#scrResult');p.wait_for_timeout(1500);p.screenshot(path=shots/'a5-result.png')
        assert p.locator('#scrResult .result-actions button:visible').all_inner_texts()==['다음 레벨' if outcome=='won' else '다시 도전','마을로']
        print('L16',outcome,p.locator('#scrResult').inner_text().replace('\n',' | ')[:500])
        tap(p,'#resMenu')
        p.wait_for_function("window.__squad.mode==='title'",timeout=9000)
        until(p,'c1p01_town_soup');print('\n'.join(read(p,'a6-soup')))
        p.wait_for_timeout(2500);assert scene(p) is None,'one scene per return'
        p.screenshot(path=shots/'a7-after.png');assert not errors,errors
    # Opening the app in the village leaves the menu alone.
    p,errors=open_game(browser,16,False);tap(p,'#landingPlay');p.wait_for_function("window.__squad.mode==='title'",timeout=15000)
    p.wait_for_timeout(2500);assert scene(p) is None,scene(p)
    # B. later saves: scene, then the matching notice in the same visit
    for clear,want,title in () if 'b' not in parts else ((30,'c1_unlock_sniper','저격조'),(29,'c1_unlock_mg_tower','기관총탑'),(31,'c1_unlock_engineer','공병조'),(32,'c1p02_town_bell','종탑'),(35,'c1p02_town_lamp','조명등'),
            (40,'c1p02_town_crater','중화기조'),(44,'c1_unlock_mortar','박격포'),(50,'c1_unlock_medic','의무조'),(60,'c1_unlock_scout','정찰조'),(66,'c1p04_infirmary_after','의무실')):
        p,errors=open_game(browser,clear,True)
        g=p.evaluate("({due:window.__squad.data.guard?.open,seen:window.__squad.data.story.seen.filter(x=>/town|training|chief|familiar/.test(x))})");print(clear,g)
        p.evaluate('talkTest()');tap(p,'#landingPlay');p.wait_for_function("window.__squad.mode==='title'",timeout=15000)
        for _ in range(60):
            if scene(p):break
            if p.locator('#scrNotice').is_visible():p.locator('#scrNotice button:visible').last.tap()
            p.wait_for_timeout(250)
        assert scene(p)=='narrative-scene:'+want,scene(p)
        print('\n'.join(read(p,f'b{clear}')))
        p.wait_for_timeout(1500);rows=p.locator('#scrNotice .notice-row').all_inner_texts()
        assert any(title in x for x in rows),(want,rows);print('->',p.locator('#noticeTitle').inner_text(),rows)
        p.screenshot(path=shots/f'b{clear}-notice.png');assert not errors,errors
    # D. a real defence: alarm -> hold the gate -> back in the village, the class that just opened has its scene and notice.
    def defend(clear):
        p,errors=open_game(browser,clear,True,True);tap(p,'#landingPlay');p.wait_for_function("window.__squad.mode==='title'",timeout=15000)
        for _ in range(80):
            if p.locator('#rdGo').is_visible():break
            if p.locator('#scrNotice').is_visible():p.locator('#scrNotice .notice-row',has_text='밤 행렬').locator('button').tap()
            elif p.locator('#storyVN [data-vn=skip]').is_visible():tap(p,'#storyVN [data-vn=skip]')
            p.wait_for_timeout(250)
        tap(p,'#rdGo');p.wait_for_function("window.__squad.mode==='play'");p.evaluate('window.__squad.auto=true')
        for _ in range(400):
            p.wait_for_timeout(500)
            if p.locator('#guideOk').is_visible():tap(p,'#guideOk')
            if p.locator('#rrTown').is_visible():break
        print(clear,p.locator('#rrTitle').inner_text(),p.evaluate("window.__squad.data.guard.open"));return p,errors
    if 'd' in parts:
        p,errors=defend(28);tap(p,'#rrTown');until(p,'c1_unlock_sniper');print('\n'.join(read(p,'d30')))
        p.wait_for_timeout(1500);assert any('저격조' in x for x in p.locator('#scrNotice .notice-row').all_inner_texts());p.screenshot(path=shots/'d30-notice.png')
        assert not errors,errors
    # E. straight from the result to the barracks: hiring first still plays the scene, then the class is hired.
    if 'e' in parts:
        p,errors=defend(28);tap(p,'#rrBarracks');p.wait_for_timeout(600)
        hire=p.locator('.upg',has_text='저격조').locator('button').first
        p.evaluate("[...document.querySelectorAll('[data-panel]')].filter(b=>!b.hidden&&/병과/.test(b.textContent)).forEach(b=>b.click())");p.wait_for_timeout(300)
        hire.scroll_into_view_if_needed();p.screenshot(path=shots/'e0-barracks.png');hire.tap();p.wait_for_timeout(500)
        assert scene(p)=='narrative-scene:c1_unlock_sniper',scene(p);assert p.evaluate("window.__squad.data.guard.units.length")==0
        read(p,'e30',[7]);p.wait_for_timeout(1200);p.screenshot(path=shots/'e1-hired.png')
        print('hired',p.evaluate("window.__squad.data.guard.units.map(u=>u.cls)"));assert p.evaluate("window.__squad.data.guard.units.some(u=>u.cls==='sniper')")
        assert not errors,errors
        # and building first, after reopening the app in the village
        p,errors=open_game(browser,31,True);tap(p,'#landingPlay');p.wait_for_function("window.__squad.mode==='title'",timeout=15000);p.wait_for_timeout(1500)
        for _ in range(6):
            if p.locator('#scrNotice').is_visible():p.locator('#scrNotice button:visible').last.tap();p.wait_for_timeout(400)
        assert scene(p) is None;p.evaluate("window.__squad.screen('fort')");p.wait_for_timeout(1200)
        build=p.locator('[data-facility=bell] button').first;build.scroll_into_view_if_needed();build.tap();p.wait_for_timeout(500)
        assert scene(p)=='narrative-scene:c1p02_town_bell',scene(p);tap(p,'#storyVN [data-vn=skip]');p.wait_for_timeout(1500)
        print('built',p.evaluate("window.__squad.data.fort.fac"));assert p.evaluate("window.__squad.data.fort.fac.bell")==1;p.screenshot(path=shots/'e2-built.png')
        assert not errors,errors
    # C. region bosses, R. the other story roads: enter the stage from the village and read the scene with real taps.
    BOSS=((19,'c1p02_bingsu_first'),(34,'c1p02_bingsu_before'),(39,'c1p03_jangchang_first'),(59,'c1p04_bogeul_first'),
            (64,'c1p04_bogeul_basket'),(74,'c1p04_bogeul_last'),(79,'c1p05_hareuruk_first'),(99,'c1p06_gomgom_first'))
    ROAD=((69,'c1p04_covered_road'),(84,'c1p05_cart_road'),(89,'c1p05_shutter_road'),(104,'c1p06_shortcut_road'))
    for clear,want in (BOSS if 'c' in parts else ())+(ROAD if 'r' in parts else ()):
        p,errors=open_game(browser,clear,True);tap(p,'#landingPlay');p.wait_for_function("window.__squad.mode==='title'",timeout=15000)
        sortie(p,'#btnPlay');until(p,want);print('##',clear+1,want);print('\n'.join(read(p,f'c{clear+1}')))
        until(p,'#cardGo');assert not errors,errors;p.context.close()
    # The two companions talk about Bingsu right after they join.
    for clear,want in () if not {'c','j'}&set(parts) else ((24,'c1p02_nabi_bingsu'),(29,'c1p02_penguin_bingsu')):
        p,errors=open_game(browser,clear,True);tap(p,'#landingPlay');p.wait_for_function("window.__squad.mode==='title'",timeout=15000)
        p.evaluate('window.talkTroops=400');sortie(p,'#btnPlay');outcome=battle(p);print('##',clear+1,outcome)  # extra soldiers: this checks the scene, not the balance
        assert outcome=='won',outcome
        until(p,want);assert p.locator('#scrResult').is_hidden();print('\n'.join(read(p,f'c{clear+1}-join')));until(p,'#scrResult');assert not errors,errors;p.context.close()
    browser.close()
