"""Real product finale with legal fixture clears for C01 and C02 L1–89."""
import os
from playwright.sync_api import sync_playwright, expect, TimeoutError as PlaywrightTimeout

base = os.getenv('VN_PRODUCT_URL','http://127.0.0.1:8073/squad/')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=['--no-sandbox'])
    ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block')
    p=ctx.new_page()
    errors=[]
    p.on('pageerror',lambda error:errors.append(str(error)))
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
    p.route(base+'dev/vn/prime-finale',lambda r:r.fulfill(body='<html></html>',content_type='text/html'))
    p.goto(base+'dev/vn/prime-finale')
    p.evaluate("""async () => {
      const {bootProductApp}=await import('/squad/assets/app/product.js');
      const {sceneNow}=await import('/squad/assets/app/commands.js');
      const {pendingAcquisitions}=await import('/squad/assets/br.js');
      const {campaignFacts,campaignCtx,battleActive}=await import('/squad/tests/ar-a01/fixtures.mjs');
      const a=await bootProductApp({locks:null,Channel:null});
      const ok=r=>{if(!r.ok)throw Error(JSON.stringify(r));return r;};
      const dispatch=async cmd=>ok(await a.dispatch(cmd));
      const owner=(owner,command)=>dispatch({type:'owner',owner,command});
      const drain=async (where,label)=>{
        await dispatch({type:'scene.enqueue',where});
        for(let i=0;i<55;i++){
          const id=sceneNow(a.catalog,a.game()).nextId;if(!id)break;
          const sessionId='finale-prime-'+label+'-'+i;
          await owner('N01',{type:'start-scene',id,sessionId});
          await dispatch({type:'scene.finish',id,sessionId,read:false});
        }
        if(where.kind==='ending')await dispatch({type:'campaign.ending',cycle:where.cycle});
        const route=a.game().app.sceneRoute;if(route)await dispatch({type:'scene.route.ack',id:route.id});
      };
      const win=async (cycle,L)=>{
        const runId='fixture-'+cycle+'-'+L;
        await dispatch({type:'run.launch',runId,source:'campaign',mode:'campaign',active:battleActive(runId),day:{expectedDay:a.game().village.town.day}});
        ok(await a.settle({runId,source:'campaign',payload:{type:'campaign',facts:{...campaignFacts(runId,{L,cycle}),questFacts:{end:60,peak:70,specials:1,flips:0,crates:0,treasure:0,luck:[0,0,0,0],kills:12,healed:0,heroUses:0,specialUp:0,rocketCrates:0,gateGain:0,drums:0,walls:0,specialKills:0,specialBossDamage:0,companionBossDamage:0,teamBossShare:0,lossesByCause:{}}},ctx:campaignCtx}}));
      };
      for(let L=1;L<=115;L++){await win(1,L);if(L===15)await drain({kind:'after',safeVillage:true},'first-town');}
      await drain({kind:'after',safeVillage:true},'c01-return');
      await drain({kind:'ending',cycle:1},'c01-ending');
      await owner('M01',{type:'select-cycle',cycle:2});
      const earlyCard={15:'c02p01_roadblock',16:'c02p02_relay',26:'c02p03_approach',75:'c02p06_bear',85:'c02p06_cart'};
      for(let L=1;L<=89;L++){
        if([1,15,16,26,40,41,55,56,70,71,75,85].includes(L))await drain({kind:'card',cycle:2,L},'card-'+L);
        if(earlyCard[L]&&!a.game().scene.history['narrative-scene:'+earlyCard[L]]?.skipped)
          throw Error('Missing authored card before sortie '+L);
        await win(2,L);
        if([5,10,15,18,19,20,25,28,30,35,40,45,48,50,55,60,65,70,73,75,78,83,85,87].includes(L)){await drain({kind:'after',safeVillage:true},'return-'+L);await drain({kind:'event',event:'town-visit'},'town-'+L);await drain({kind:'event',event:'sortie-prep'},'prep-'+L);}
        const reaction={20:'br_eutteum_progress_c2_01',30:'br_eutteum_progress_c2_02',45:'br_eutteum_progress_c2_04',60:'br_eutteum_progress_c2_05',75:'br_eutteum_progress_c2_03',87:'c02p06_haru'}[L];
        if(reaction&&!a.game().scene.history['narrative-scene:'+reaction]?.skipped)
          throw Error('Missing regional research reaction after stage '+L);
      }
      const {raidDue}=await import('/squad/assets/guard.js');
      const due=raidDue(a.view());
      if(due){
        const {c,k}=due,runId='fixture-defense';
        await dispatch({type:'defense.terminal',cmdId:'raid:'+runId,lineage:a.lineage,rec:{},lead:'mungchi',rolls:[.9,.1],result:{},
          facts:{runId,kind:'defense',cycle:c,k,facilities:[],outcome:'won',breach:3,breachLimit:13}});
      }
      for(const {token} of pendingAcquisitions(a.view()))await owner('N03',{type:'ack-acquisition',token,chooseLead:false});
      for(const id of ['start','fire']){
        for(let n=0;n<20;n++){
          const r=await a.dispatch({type:'owner',owner:'M02',command:{type:'raise-upgrade',id}});
          if(!r.ok)break;
        }
      }
      if(a.game().roster.members['mate:mungchi'])await owner('M02',{type:'set-lead',id:'mate:mungchi'});
      // The #762 road now needs a late-game squad. Buy levels and equip earned support through M02.
      for(const [id,target] of [['mate:mungchi',7],['mate:nabi',5]]){
        while(a.game().roster.members[id].level<target)await owner('M02',{type:'raise-lead',id});
      }
      if(!a.game().roster.deck.support.includes('mate:nabi'))await owner('M02',{type:'toggle-support',id:'mate:nabi'});
      await owner('M02',{type:'set-ammo',mode:'campaign',id:'roster-ammo:pierce'});
      if(!a.game().scene.history['narrative-scene:c02p01_crossing']?.skipped)throw Error('Missing Click NPC appearance after P01');
      if(a.game().roster.members['mate:eutteum'])throw Error('Eutteum the NPC must not be granted before the ending');
      if(a.game().roster.members['mate:click'])throw Error('Click must not be granted before all actual stages are cleared');
      if(!a.game().scene.history['narrative-scene:chief56'])throw Error('Missing prior finale entry scene');
    }""")
    def capture(name):
        if os.getenv('VN_ARTIFACT_DIR'):
            p.wait_for_timeout(650)
            p.screenshot(path=os.path.join(os.environ['VN_ARTIFACT_DIR'],name+'.png'))
    p.goto(base,wait_until='domcontentloaded')
    p.locator('#landingPlay').tap()
    p.wait_for_function("window.__squad?.mode==='title'",timeout=20000)
    for _ in range(20):
        p.wait_for_timeout(800)
        if p.locator('#storyVN [data-vn=skip]').is_visible():p.locator('#storyVN [data-vn=skip]').tap()
        elif p.locator('#scrNotice').is_visible():p.locator('#scrNotice button:visible').last.tap()
        else:
            try:
                p.locator('#btnPlay').tap(timeout=1000)
                break
            except PlaywrightTimeout:continue
    else:raise AssertionError('Cannot start finale')
    p.wait_for_function("window.__squad?.app.game().app.sceneSession?.occurrenceId==='narrative-scene:parade'",timeout=20000)
    p.locator('#storyVN .vn-bg').wait_for(state='visible')
    capture('parade')
    p.locator('#storyVN [data-vn=skip]').tap()
    for _ in range(50):
        if p.evaluate("window.__squad?.mode")=='play':break
        if p.locator('#scrNotice').is_visible():p.locator('#scrNotice button:visible').last.tap()
        elif p.locator('#storyVN [data-vn=skip]').is_visible():p.locator('#storyVN [data-vn=skip]').tap()
        elif p.locator('#cardGo:not(.off)').is_visible():p.locator('#cardGo').evaluate('button=>button.click()')
        p.wait_for_timeout(200)
    assert p.evaluate("window.__squad.mode==='play'")
    active=p.evaluate("window.__squad.app.active().payload.state.battle.config.mode")
    assert active['cycle']==2 and active['level']==90 and active['arena']['boss']=='bboss:last-parade',active
    p.evaluate('window.__squad.auto=true')
    seen_slow=seen_pair=False
    for _ in range(520):
        if p.locator('#scrNotice').is_visible():p.locator('#scrNotice button:visible').last.tap()
        if p.locator('#guideOk').is_visible():p.locator('#guideOk').tap()
        if p.locator('#scrResult').is_visible():break
        if not seen_slow and p.evaluate('window.__squad.state.bossCorrosion?.length>0'):capture('battle')
        if not seen_pair and p.evaluate("window.__squad.state.newTelegraphs?.filter(t=>t.source==='boss').length>=2"):
            seen_pair=True
            if os.getenv('VN_ARTIFACT_DIR'):p.screenshot(path=os.path.join(os.environ['VN_ARTIFACT_DIR'],'double.png'))
        seen_slow=seen_slow or p.evaluate('window.__squad.state.bossCorrosion?.length>0')
        p.wait_for_timeout(210)
    assert seen_pair,p.evaluate('({phase:window.__squad.state.phase,n:window.__squad.state.squad.n,slow:!!window.__squad.state.bossCorrosion?.length})')
    assert seen_slow,p.evaluate('({mode:window.__squad.mode,phase:window.__squad.state.phase,b:window.__squad.state.boss,n:window.__squad.state.squad.n})')
    result=p.evaluate("({phase:window.__squad.state.phase,p:window.__squad.data.cyc[2],n:window.__squad.state.squad.n})")
    assert result['phase']=='won' and result['p']['maxL']==91,result
    p.locator('#resPrimary').tap()
    p.wait_for_function("window.__squad?.app.game().app.sceneSession?.occurrenceId==='narrative-scene:ending2'",timeout=20000)
    p.locator('#storyVN .vn-bg').wait_for(state='visible')
    capture('ending2')
    p.locator('#storyVN [data-vn=skip]').tap()
    order=[]
    for _ in range(45):
        p.wait_for_timeout(500)
        if p.locator('#storyVN [data-vn=skip]').is_visible():
            order.append(p.evaluate("window.__squad.app.game().app.sceneSession.occurrenceId.split(':')[1]"))
            capture(order[-1])
            p.locator('#storyVN [data-vn=skip]').tap()
        elif p.locator('#joinSkip').is_visible():p.locator('#joinSkip').tap()
        elif p.locator('#joinConfirm').is_visible():
            order.append('card-'+p.locator('#scrJoin').get_attribute('data-id'))
            capture(order[-1])
            p.locator('#joinConfirm').tap()
        elif p.locator('#scrNotice').is_visible():p.locator('#scrNotice button:visible').last.tap()
        elif 'card-eutteum' in order and (result['p']['stars']['90']!=3 or 'card-click' in order):break
    print(order)
    assert order.index('c2_unlock_endless')<order.index('br_eutteum_join')<order.index('card-eutteum'),order
    if result['p']['stars']['90']==3:assert order.index('br_click_join')<order.index('card-click'),order
    expect(p.locator('#scrEnding')).to_be_visible(timeout=20000)
    assert p.evaluate("window.__squad.data.endSeen")==2
    expect(p.locator('#endNext')).to_have_text('마을로')
    p.locator('#endNext').tap()
    # Fixture clears can leave unrelated unlock notices waiting for the first village visit.
    # Acknowledge only those notices, never a story or join overlay.
    p.add_locator_handler(p.locator('#scrNotice'), lambda: p.locator('#scrNotice button:visible').last.tap())
    p.locator('#btnTownMenu').tap()
    p.locator('#btnSet').tap()
    p.locator('#bkMake').tap()
    expect(p.locator('#bkSummary')).to_contain_text('2장 완료')
    assert '3회차' not in p.locator('#bkSummary').inner_text()
    assert p.evaluate("!!window.__squad.app.game().roster.members['mate:eutteum']")
    assert p.evaluate("!!window.__squad.app.game().roster.members['mate:click']")== (result['p']['stars']['90']==3)
    p.reload(wait_until='domcontentloaded')
    p.wait_for_function("window.__squad?.app.game()?.progress.endSeen===2")
    assert p.evaluate("window.__squad.app.game().progress.cyc[2].maxL")==91
    assert p.evaluate("!!window.__squad.app.game().roster.members['mate:eutteum']")
    assert p.evaluate("!!window.__squad.app.game().roster.members['mate:click']")== (result['p']['stars']['90']==3)
    print('PASS: actual L90, corrosion, N01 ending, both grant conditions and reload.',result['p']['stars']['90'],result['n'])
    assert not errors,errors
    p.wait_for_load_state('networkidle')
    ctx.close()
    browser.close()
