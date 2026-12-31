"""Render equal terminal facts from the real defence engine on base and head.
Fixture presentation only: no product save writes; real settlement covered by ar-product-flow.
"""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

root=Path(__file__).resolve().parents[3]
head_url=os.getenv('UXP_AFTER_URL','http://127.0.0.1:8024/squad/')
base_url=os.getenv('UXP_BEFORE_URL','http://127.0.0.1:8025/squad/')
base_root=Path(os.getenv('UXP_BASE_ROOT','uxp-base')).resolve()
shots=Path(os.getenv('UX_REVIEW_DIR','/tmp/qa-raid-contribution'))
shots.mkdir(parents=True,exist_ok=True)
driver="""
window.qaRaidTerminal=async()=>{
  const core=await import('./core.js');
  const c=2,k=10,row=core.raidRow(c,k),level=core.buildRaid(k,c);
  const st=core.newRaid({k,c,n:row.n,gun:row.gun,armor:row.armor,units:[
    {cls:'sniper',grade:2},{cls:'heavy',grade:2},{cls:'medic',grade:2},{cls:'engineer',grade:1},{cls:'scout',grade:2}],
    lead:{id:'bori',lv:7},fixedFront:true,flare:2,facilities:['barricade','tower','lamp','bell','magazine','infirmary','mg_tower','mortar'].map(id=>({id,level:2,active:true}))});
  const battle=createRaidSession({content:battleContent,level,screen:st,runId:'raid-ui-compare',
    biome:campaignBiome(level.L).id,bossGap:BOSS_GAP,armorPerLevel:RAID.armor});
  for(let i=0;i<9000&&!battle.result();i++){syncCampaignView(st,battle);battle.step(campaignBotInput(st));}
  syncCampaignView(st,battle);
  if(st.phase!=='won')throw Error('reference defence expected victory: '+st.phase);
  raidView.finish(st,{start:row.n},{coin:170,parts:2,open:[],rec:{},woke:2});
  return {n:st.squad.n,dmg:st.stats.dmg,healedBy:st.stats.healedBy,facilities:st.raid.facilities.map(f=>f.contribution)};
};
"""
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or None,args=['--no-sandbox'])
    for w,h in ((320,568),(360,640),(390,844)):
        prior=None
        for label,url,tree in (('before',base_url,base_root),('after',head_url,root)):
            source=(tree/'squad/assets/main.js').read_text(encoding='utf-8')
            ctx=browser.new_context(viewport={'width':w,'height':h},is_mobile=True,has_touch=True,service_workers='block',reduced_motion='reduce')
            p=ctx.new_page()
            errors=[]
            p.on('pageerror',lambda e:errors.append(str(e)))
            p.route('**/assets/main.js*',lambda r:r.fulfill(body=source+'\n'+driver,content_type='text/javascript'))
            p.goto(url,wait_until='domcontentloaded')
            p.wait_for_function("window.qaRaidTerminal && window.__squad?.mode==='landing'",timeout=30000)
            facts=p.evaluate('qaRaidTerminal()')
            expect(p.locator('#scrRaidRes')).to_be_visible()
            if label=='before':
                prior=facts
                p.locator('#rrBody h3').nth(1).scroll_into_view_if_needed()
            else:
                assert facts==prior,(w,prior,facts)
                groups=p.locator('#rrBody .raid-contribution')
                expect(groups).to_have_count(4)
                assert groups.locator('.raid-contribution-name').all_inner_texts()==['본대','대장·동료','지원분대','시설']
                assert groups.locator('summary').evaluate_all('els=>els.every(x=>x.getBoundingClientRect().height>=48)')
                assert all('%' in x for x in groups.locator('.raid-contribution-value').all_inner_texts())
                p.locator('#rrBody h3').nth(1).scroll_into_view_if_needed()
            p.screenshot(path=shots/f'{w}x{h}-qa-raid-{label}.png')
            if label=='after':
                for j in range(4):
                    group=groups.nth(j)
                    group.locator('summary').tap()
                    expect(group.locator('ul')).to_be_visible()
                    assert group.evaluate('el=>el.scrollWidth<=el.clientWidth+1')
                    group.locator('summary').tap()
                    expect(group.locator('ul')).to_be_hidden()
                groups.last.locator('summary').tap()
                groups.last.locator('li').last.scroll_into_view_if_needed()
                p.screenshot(path=shots/f'{w}x{h}-qa-raid-expanded.png')
                assert p.locator('#rrScroll').evaluate('el=>el.scrollWidth<=el.clientWidth+1')
                expect(p.locator('#rrTown')).to_be_in_viewport(ratio=1)
            assert not errors,errors
            print('PASS defence results',w,label,flush=True)
            ctx.close()
    browser.close()
