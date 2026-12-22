"""Product L2 opt-in on/off, saved setting, and cast with CDP-assisted real touch.
Set SQUAD_URL and CHROMIUM_PATH; L1 is primed by the existing owner fixture.
"""
import os
from playwright.sync_api import sync_playwright, expect

base = os.getenv("SQUAD_URL", "http://127.0.0.1:8060/squad/").rstrip("/") + "/"
prime = """async (last=1) => {
  const {bootProductApp}=await import('/squad/assets/app/product.js');
  const {sceneNow}=await import('/squad/assets/app/commands.js');
  const {pendingAcquisitions}=await import('/squad/assets/br.js');
  const {campaignFacts,campaignCtx,battleActive}=await import('/squad/tests/ar-a01/fixtures.mjs');
  const app=await bootProductApp({locks:null,Channel:null});
  const ok=r=>{if(!r.ok)throw Error(JSON.stringify(r));};
  for(let L=1;L<=last;L++){
    const runId='ux-review-l'+L;
    ok(await app.dispatch({type:'run.launch',runId,source:'campaign',mode:'campaign',
      active:battleActive(runId),day:{expectedDay:app.game().village.town.day}}));
    ok(await app.settle({runId,source:'campaign',payload:{type:'campaign',facts:campaignFacts(runId,{L}),ctx:campaignCtx}}));
  }
  ok(await app.dispatch({type:'scene.enqueue',where:{kind:'after'}}));
  for(let i=0;i<200;i++){
    const id=sceneNow(app.catalog,app.game()).nextId;
    if(!id)break;
    const sessionId='ux-review-prime-'+i;
    ok(await app.dispatch({type:'owner',owner:'N01',command:{type:'start-scene',id,sessionId}}));
    ok(await app.dispatch({type:'scene.finish',id,sessionId,read:false}));
    const route=app.game().app.sceneRoute;
    if(route)ok(await app.dispatch({type:'scene.route.ack',id:route.id}));
  }
  if(last>=15&&!app.game().scene.history.dawn1_1?.skipped)throw Error('settlement missing');
  const continuation=app.game().app.sceneRoute;
  if(continuation)ok(await app.dispatch({type:'scene.route.ack',id:continuation.id}));
  for(const {token} of pendingAcquisitions(app.view()))
    ok(await app.dispatch({type:'owner',owner:'N03',command:{type:'ack-acquisition',token,chooseLead:false}}));
  ok(await app.dispatch({type:'owner',owner:'M02',command:{type:'set-lead',id:'mate:mungchi'}}));
}"""


def capture(page,name):
    if os.getenv('RESULT_SHOTS'):
        page.screenshot(path=f"{os.environ['RESULT_SHOTS']}/skill-{name}-{page.viewport_size['width']}.png")

def inspect_pause(page,enable):
    loc=page.locator
    for _ in range(4):
        if not loc('#guideOk').is_visible():break
        loc('#guideOk').tap()
    mode='자동' if enable else '수동'
    expect(loc('#skillMode')).to_have_text(mode)
    expect(loc('#skillMode')).to_have_attribute('aria-pressed',str(enable).lower())
    # Project three simultaneous warnings into a disposable HUD node (PR #611).
    # The real skill button and viewport are measured without changing the battle.
    for w,h in [(320,568),(360,640),(390,844)]:
        page.set_viewport_size({'width':w,'height':h})
        page.clock.run_for(90)
        gap=page.evaluate('''async () => {
          const {mountBossStatus}=await import('./assets/battle/hud-status.js');
          const root=document.createElement('div'), button=document.getElementById('skillBtn');
          document.body.append(root);
          try {
            const toggle=document.getElementById('skillMode');
            const render=mountBossStatus(root,null,button,toggle);
            const s={phase:'arena',L:15,t:1,boss:{hp:10,patternRoles:['charge','slam','beam']},
              newTelegraphs:[0,1,2].map(pat=>({source:'boss',pat}))};
            render(s,{x:innerWidth-20,y:button.offsetTop-10});
            const right=Math.max(...Array.from(root.children,e=>e.getBoundingClientRect().right));
            const bounds=[button,toggle,...button.querySelectorAll('#skillLbl,.live-hud-level-effect:not([hidden]),.live-hud-leader-lv:not([hidden])')].map(e=>e.getBoundingClientRect());
            if(root.childElementCount!==3||bounds.some(b=>b.right>innerWidth || b.bottom>innerHeight))return -1;
            return Math.min(...bounds.map(b=>b.left))-right;
          } finally {root.remove()}
        }''')
        assert gap>=8,(w,h,gap)
        capture(page,'auto' if enable else 'manual')
    loc('#btnPause').tap()
    expect(loc('#pauseSkill')).to_contain_text(mode)
    before=page.evaluate('JSON.stringify([__squad.state.t,__squad.state.hero,__squad.state.stats.heroUses])')
    for w,h in [(320,568),(360,640),(390,844)]:
        page.set_viewport_size({'width':w,'height':h})
        page.clock.run_for(180)
        expect(loc('#pauseSkill')).to_be_in_viewport(ratio=1)
        expect(loc('#pResume')).to_be_in_viewport(ratio=1)
        if enable:capture(page,'pause')
        loc('#pauseSkill').tap()
        expect(loc('#infoHead')).to_contain_text('돌격 나팔')
        expect(loc('#infoBody')).to_contain_text(mode)
        expect(loc('#infoOk')).to_be_in_viewport(ratio=1)
        if enable:capture(page,'detail')
        loc('#infoOk').tap()
    for expected in [not enable,enable]:
        loc('#pSet').tap()
        loc('#set-autoSkill').tap()
        page.wait_for_function('__squad.data.set.autoSkill==='+str(expected).lower())
        loc('#setBack').tap()
        expect(loc('#pauseSkill')).to_contain_text('자동' if expected else '수동')
    assert page.evaluate('JSON.stringify([__squad.state.t,__squad.state.hero,__squad.state.stats.heroUses])')==before
    loc('#pResume').tap()

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox','--disable-dev-shm-usage'])
    for enable in [False,True]:
        context=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=1,service_workers='block',reduced_motion='reduce')
        page=context.new_page()
        page.set_default_timeout(8000)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.route(base+"dev/ux-r/test-prime",lambda r:r.fulfill(body="<html></html>",content_type="text/html"))
        page.clock.install()
        page.goto(base+"dev/ux-r/test-prime")
        page.evaluate(prime,1)
        page.goto(base,wait_until="domcontentloaded")
        page.wait_for_function("window.__squad?.mode==='landing'",timeout=30000)
        page.locator('#landingSet').tap()
        toggle=page.locator('#set-autoSkill')
        expect(toggle).to_be_visible()
        expect(toggle).not_to_be_checked()
        if enable:
            toggle.tap()
            expect(toggle).to_be_checked()
        page.locator('#setBack').tap()
        page.reload(wait_until='domcontentloaded')
        page.wait_for_function("window.__squad?.mode==='landing'",timeout=30000)
        assert page.evaluate("window.__squad.data.set.autoSkill") == enable
        page.locator('#landingPlay').tap()
        allowed={"난이도가 새로 맞춰졌어요":"알겠어요","마을과 이야기가 생겼어요":"알겠어요","진행을 지키는 방법":"다음에"}
        selected=False; went=False
        for _ in range(160):
            if page.locator('#scrNotice').is_visible():
                title=page.locator('#noticeTitle').inner_text()
                assert title in allowed,title
                page.locator('#scrNotice').get_by_role('button',name=allowed[title],exact=True).tap()
            elif page.locator('#storyVN [data-vn="skip"]').is_visible():
                page.locator('#storyVN [data-vn="skip"]').tap()
            elif page.locator('#scrJoin').is_visible():
                for btn in ('#joinSkip','#joinMotionContinue','#joinConfirm'):
                    p=page.locator(btn)
                    if p.is_visible() and p.is_enabled():
                        p.tap();break
            elif page.evaluate("window.__squad?.mode==='play'"):
                went=True;break
            elif page.locator('#scrCard #cardGo:not(.off)').is_visible():
                page.locator('#cardGo').tap()
            elif not selected and page.locator('#levelGrid .lv.cur').is_visible():
                page.locator('#levelGrid .lv.cur').tap();selected=True
            page.clock.run_for(160)
        assert went,page.evaluate("window.__squad?.mode")
        assert not page.evaluate("window.__squad.auto"),"product bot must stay disabled"
        assert page.evaluate("window.__squad.state.hero.id")=='mungchi'
        assert page.evaluate("window.__squad.state.L")==2
        inspect_pause(page,enable)
        # Watch only product's existing view; do not inject events or change combat state.
        activations=[]; elapsed=0; snapshots=[]; manual=False
        cdp=context.new_cdp_session(page)
        touching=False
        cooldown=False
        for i in range(150):
            if page.locator('#guideOk').is_visible():page.locator('#guideOk').tap()
            p=page.evaluate("""() => {
              const {state:s,mode}=window.__squad,q=s?.squad;
              const row=s?.rows.find(r=>!r.done&&r.z>=q.z&&r.z-q.z<15);
              const best=row?.cells.filter(c=>['add','mul','unit'].includes(c.op)).sort((a,b)=>(b.op==='mul'?b.v*q.n:b.v)-(a.op==='mul'?a.v*q.n:a.v))[0];
              const ahead=o=>o.z>q.z && o.z-q.z<=25;
              const gate=s?.rows.some(r=>!r.done&&ahead(r)&&r.cells.some(c=>c.step>0&&c.v!==c.cap));
              const prop=s?.props.some(o=>o.alive&&ahead(o));
              return {mode,gate,prop,z:q?.z,t:s?.t,n:q?.n,x:q?.x,k:s?.stats?.heroUses,charge:s?.hero?.charge,
                foe:s?.foes?.some(x=>x.alive&&Math.abs(x.z-q.z)<=18),target:best?(best.x0+best.x1)/2:null};
            }""")
            if p['mode']!='play':break
            if p['k'] and not activations:
                activations.append(p)
                expect(page.locator('#skillBtn')).to_have_attribute('aria-label',__import__('re').compile('발동'))
                expect(page.locator('#skillLbl')).to_have_text('돌격 나팔')
                capture(page,'cast-auto' if enable else 'cast-manual')
            if activations and not cooldown and ' · 대기 ' in page.locator('#skillBtn').get_attribute('aria-label'):
                capture(page,'cooldown-auto' if enable else 'cooldown-manual')
                cooldown=True
            if not enable and p['charge']>=.999 and not manual:
                assert not p['k'],p
                if page.locator('#skillBtn').is_visible():
                    # Release the movement finger before tapping the real skill control.
                    if touching:
                        cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
                        touching=False
                    page.locator('#skillBtn').tap()
                    manual=True
            if p['target'] is not None:
                x=max(30,min(360,195+(p['target']-p['x'])*45))
                if not touching:
                    cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':195,'y':510,'id':1}]});touching=True
                cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x,'y':510,'id':1}]})
            elif touching:
                cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});touching=False
            page.clock.run_for(240)
        if touching:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        assert not errors,errors
        assert bool(activations) and cooldown,p
        assert enable or manual
        if enable:
            first = activations[0]
            assert first['foe'] or first['gate'] or first['prop'], first
        print('PASS 390x844 L2',{'enabled':enable,'manualTap':manual,'firstCast':activations,'last':p,'errors':errors},flush=True)
        context.close()
    browser.close()
