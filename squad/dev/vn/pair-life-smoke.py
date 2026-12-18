"""Mobile product/N02: a daily visit pays once; the existing pair dialogue is read-only VN."""
import os
from playwright.sync_api import sync_playwright, expect

base=os.environ.get('VN_PRODUCT_URL','http://127.0.0.1:8072/squad/')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),args=['--no-sandbox'])
    ctx=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=3,is_mobile=True,has_touch=True,service_workers='block')
    page=ctx.new_page()
    errors=[]
    page.on('pageerror',lambda exc:errors.append(str(exc)))
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
    prime=base+'dev/vn/test-prime'
    page.route(prime,lambda r:r.fulfill(body='<html></html>',content_type='text/html'))
    page.goto(prime)
    page.evaluate("""async () => {
      const {createApp}=await import('/squad/assets/app/app.js');
      const {appCatalog}=await import('/squad/assets/app/catalog.js');
      const {createCommands,sceneNow}=await import('/squad/assets/app/commands.js');
      const {createIndexedDbAdapter}=await import('/squad/assets/persistence/idb.js');
      const {pendingAcquisitions}=await import('/squad/assets/br.js');
      const {campaignFacts,campaignCtx,battleActive}=await import('/squad/tests/ar-a01/fixtures.mjs');
      const {handlers,settlers}=createCommands({catalog:appCatalog});
      const ids=['mate:nabi','mate:penguin'];
      const a=await createApp({adapter:createIndexedDbAdapter(),settlers,handlers:{...handlers,'test.releasedStages'(tx){
        for(const id of ids)tx.run('N02',{type:'scene-points',id,points:31},{internal:true});
        tx.run('N02',{type:'sync-relationship'},{internal:true});
        return {};
      }},lock:{held:true,acquire:async()=>true,steal:async()=>true,release(){},onLost(){}}});
      const ok=r=>{if(!r.ok)throw Error(JSON.stringify(r));};
      for(let L=1;L<=115;L++){
        const runId='pair-fixture-'+L;
        ok(await a.dispatch({type:'run.launch',runId,source:'campaign',mode:'campaign',active:battleActive(runId),day:{expectedDay:a.game().village.town.day}}));
        ok(await a.settle({runId,source:'campaign',payload:{type:'campaign',facts:campaignFacts(runId,{L}),ctx:campaignCtx}}));
      }
      const play=async id=>{
        const sessionId='pair-fixture-scene-'+id;
        ok(await a.dispatch({type:'owner',owner:'N01',command:{type:'start-scene',id,sessionId}}));
        ok(await a.dispatch({type:'scene.finish',id,sessionId,read:false}));
        const route=a.game().app.sceneRoute;
        if(route)ok(await a.dispatch({type:'scene.route.ack',id:route.id}));
      };
      ok(await a.dispatch({type:'scene.enqueue',where:{kind:'after',safeVillage:true}}));
      for(let i=0;i<55;i++){const id=sceneNow(a.catalog,a.game()).nextId;if(!id)break;await play(id);}
      ok(await a.dispatch({type:'scene.enqueue',where:{kind:'ending',cycle:1}}));
      await play('ending1');
      ok(await a.dispatch({type:'campaign.ending',cycle:1}));
      for(let i=0;i<20;i++){
        const item=pendingAcquisitions(a.view())[0];if(!item)break;
        ok(await a.dispatch({type:'owner',owner:'N03',command:{type:'ack-acquisition',token:item.token,chooseLead:false}}));
      }
      ok(await a.dispatch({type:'test.releasedStages'}));
      for(const id of ids)if(a.game().relationship.members[id]?.s<3)throw Error('pair not released: '+id);
      ok(await a.dispatch({type:'owner',owner:'M02',command:{type:'set-lead',id:ids[0]}}));
      ok(await a.dispatch({type:'owner',owner:'M02',command:{type:'toggle-support',id:ids[1]}}));
    }""")
    page.goto(base,wait_until='domcontentloaded')
    page.wait_for_function("window.__squad?.mode==='title'")
    notice=page.locator('#scrNotice')
    def clear_notices():
        # Boot/owner commit may schedule this announcement after the town appears.
        page.wait_for_timeout(1200)
        for _ in range(12):
            if not notice.is_visible(): break
            notice.get_by_role('button').first.tap()
            page.wait_for_timeout(400)
        expect(notice).to_be_hidden()
    clear_notices()
    snap=lambda:page.evaluate("""JSON.stringify({
      rel:window.__squad.app.game().relationship,deck:window.__squad.data.deck,
      scenes:window.__squad.app.game().scene.history,coins:window.__squad.data.coins})""")
    visitors=page.locator('#townVisitList button')
    expect(visitors.first).to_be_visible()
    old=snap()
    visitor=page.evaluate("window.__squad.village.plaza().who[0].id")
    person=page.locator(f'#townWorld [data-visitor="{visitor}"]')
    visitors.first.tap()  # center the map before tapping the real visitor
    person.tap()
    expect(visitors.first).to_contain_text('대화 완료')
    clear_notices()
    after=snap()
    assert after!=old
    person.tap()
    assert snap()==after
    page.locator('#townFacilityList [data-group="social"]').tap()
    expect(page.locator('#scrSocial')).to_be_visible()
    pair=page.locator('#socialBody').get_by_role('button',name='동료 이야기',exact=True)
    expect(pair).to_be_visible()
    vn=page.locator('#storyVN')
    pair.tap()
    expect(vn.locator('.vn-text')).to_contain_text('표적 좌표')
    expect(vn.locator('.vn-actor')).to_have_count(2)
    vn.locator('[data-vn=next]').tap()
    expect(vn.locator('.vn-text')).to_contain_text('대신 작게')
    vn.locator('[data-vn=next]').tap()
    expect(vn).to_be_hidden()
    expect(pair).to_be_visible()
    assert snap()==after
    pair.tap()
    expect(vn.locator('.vn-text')).to_contain_text('표적 좌표')
    vn.locator('[data-vn=next]').tap()
    vn.locator('[data-vn=next]').tap()
    assert snap()==after
    page.reload(wait_until='domcontentloaded')
    page.wait_for_function("window.__squad?.mode==='title'")
    assert snap()==after and not errors,errors
    print('Mobile Chromium: daily visit once; current-deck pair two-speaker VN, revisit and reload without state changes.')
