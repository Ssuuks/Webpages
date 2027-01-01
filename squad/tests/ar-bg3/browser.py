"""BG3-01: same real BR session and exact ticks, product versus code atlas.
No product boot or saved-game writes. Screenshots are evidence, not visual approval."""
import os
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

out=Path(os.environ.get("BG3_REVIEW_DIR","bg3-review"))
out.mkdir(parents=True,exist_ok=True)
base=os.environ.get("SQUAD_URL","http://127.0.0.1:8060/squad/").rstrip("/")
errors=[]
# Actual renderer before/after evidence for the raised count row.
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    for w,h in [(320,568),(360,640),(390,844)]:
        for n in [30,205,1000]:
            states={}
            for before in [True,False]:
                mode='before' if before else 'after'
                ctx=browser.new_context(viewport={"width":w,"height":h},device_scale_factor=2,
                    is_mobile=True,has_touch=True,service_workers="block")
                page=ctx.new_page()
                page.on("pageerror",lambda e:errors.append(str(e)))
                page.route("https://fonts.googleapis.com/**",lambda r:r.fulfill(status=200,content_type="text/css",body=""))
                if before:
                    # Compare only the previous fixed row; every other byte of the product renderer is current.
                    def old_row(route):
                        res=route.fetch()
                        source=res.text()
                        assert source.count('floor*.78-11')==1
                        route.fulfill(response=res,body=source.replace('floor*.78-11','floor*.82-11',1),content_type='text/javascript')
                    page.route("**/assets/render.js",old_row)
                page.goto(f"{base}/testlab/index.html?scenario=empty&troops={n}&hero=bori&support=nabi&heroLevel=7&hold=1")
                page.wait_for_function("window.__bg3Lab?.()?.paused && document.getElementById('status').textContent.startsWith('실행')",timeout=60000)
                # Test-only full-screen frame, with reserved bottom HUD space.
                page.add_style_tag(content=f'#frame{{width:{w}px!important;height:{h}px!important;max-width:none!important;position:fixed!important;left:0;top:0;z-index:9999}}')
                page.wait_for_function("([w,h])=>{const r=document.querySelector('#frame').getBoundingClientRect();return r.width===w && r.height===h}",arg=[w,h])
                page.evaluate("""h=>{const r=window.__squadRenderer;
                    r.setLiveHud(true);r.setFormationHudTop(h-60);
                    for(let i=0;i<30;i++)document.getElementById('step').click();
                }""",h)
                page.wait_for_function("window.__squadRenderer?.countHudAnchor && window.__bg3Lab()?.display.tick===30")
                state=page.evaluate("""()=>{const r=window.__squadRenderer, info=r.info, v=window.__bg3Lab();
                    return {view:v.view,display:v.display,anchor:r.countHudAnchor,
                         members:info.squad.members,cssPer:info.cssPer,graphics:info.graphics};
                }""")
                assert state['graphics']=='hd3' and state['members'],state
                assert state['anchor']['left']>=0 and state['anchor']['right']<=w+1,state['anchor']
                states[mode]=state
                page.locator('#frame').screenshot(path=str(out/f'badge-{w}-{n}-{mode}.png'))
                ctx.close()
            a,b=states['before'],states['after']
            assert a['view']==b['view'],(w,n,'combat state changed')
            assert b['anchor']['top']<a['anchor']['top'],(w,n,a['anchor'],b['anchor'])
            assert a['anchor']['side']==b['anchor']['side'],(w,n,a['anchor'],b['anchor'])
            front=min(m['foot'] for m in b['members'])*b['cssPer']
            # The badge's lower edge should meet the front sprites, not float
            # far above them in the bullet lane. The foot is below their heads.
            assert 8 <= front-b['anchor']['y'] <= 60,(w,n,front,b['anchor'])
            print('BADGE_PAIR '+json.dumps(dict(width=w,height=h,troops=n,front=front,before=a['anchor'],after=b['anchor'])),flush=True)
    browser.close()
assert not errors,errors
print("BADGE_RENDERER 9 same-tick before/after pairs PASS",flush=True)


# Fixed-front raid uses the very same production BR session and renderer, with
# real authored facilities. A separate canvas keeps the normal Lab RAF from
# advancing the comparison. The only before/after difference is the raid row.
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    for w,h in [(320,568),(360,640),(390,844)]:
        for night in [1,12]:
            states={}
            for before in [True,False]:
                mode='before' if before else 'after'
                ctx=browser.new_context(viewport={"width":w,"height":h},device_scale_factor=2,
                    is_mobile=True,has_touch=True,service_workers="block")
                page=ctx.new_page()
                page.on("pageerror",lambda e:errors.append(str(e)))
                page.route("https://fonts.googleapis.com/**",lambda r:r.fulfill(status=200,content_type="text/css",body=""))
                if before:
                    def old_raid_row(route):
                        res=route.fetch()
                        source=res.text()
                        assert source.count('floor*.63-11+clamp((floor-320)*.1-2,-2,8)')==1
                        route.fulfill(response=res,body=source.replace('floor*.63-11+clamp((floor-320)*.1-2,-2,8)','floor*.78-11',1),content_type='text/javascript')
                    page.route("**/assets/render.js",old_raid_row)
                page.goto(f"{base}/testlab/index.html?scenario=empty&hold=1")
                page.wait_for_function("window.__bg3Lab?.()?.paused && document.getElementById('status').textContent.startsWith('실행')",timeout=60000)
                state=page.evaluate("""async ({w,h,night})=>{
                    const root=new URL('../',location.href);
                    const core=await import(new URL('assets/core.js',root).href);
                    const {biomeOf}=await import(new URL('assets/roster.js',root).href);
                    const {createRaidSession}=await import(new URL('assets/battle/raid-session.js',root).href);
                    const {syncCampaignView}=await import(new URL('assets/battle/campaign-view.js',root).href);
                    const {createProductBattleRenderer}=await import(new URL('assets/pix/bg3-source.js',root).href);
                    const {labContent}=await import(new URL('testlab/encounter.js',root).href);
                    const row=core.raidRow(2,night),level=core.buildRaid(night,2);
                    const ids=['barricade','tower','bell','lamp','infirmary','magazine',
                        ...(night>=3?['mg_tower']:[]),...(night>=9?['mortar']:[])];
                    const screen=core.newRaid({k:night,c:2,n:row.n,gun:row.gun,armor:row.armor,units:row.units,
                        lead:{id:'mungchi',lv:7},fixedFront:true,facilities:ids.map(id=>({id,level:2,active:true}))});
                    const session=createRaidSession({content:labContent,level,screen,runId:'raid-count-proof',
                        biome:biomeOf(level.L).id,bossGap:core.BOSS_GAP,armorPerLevel:core.RAID.armor});
                    syncCampaignView(screen,session);
                    const cv=document.createElement('canvas');cv.id='raid-proof';
                    cv.style.cssText='position:fixed;left:0;top:0;z-index:99999';document.body.append(cv);
                    const r=createProductBattleRenderer(cv); await r.ready;
                    r.resize(w,h,2);r.setLiveHud(true); r.setFormationHudTop(h);
                    r.setSkillAvoidRect({left:w-84,right:w-8,top:h*.56,bottom:h*.56+94});
                    r.setRaidGate(1,{});r.prepBiome(biomeOf(level.L).id);
                    await r.prepareEntryArt(screen);
                    for(let i=0;i<30;i++){
                        session.step({dir:0,tx:0,skill:false});
                        syncCampaignView(screen,session,{events:true});r.events(screen,screen.ev);
                        r.draw(screen,1,core.DT,screen.squad.z);
                    }
                    r.setFrozen(true);r.draw(screen,1,0,screen.squad.z);
                    const info=r.info;
                    return {view:structuredClone(session.view()),anchor:r.countHudAnchor,
                        members:info.squad.members,cssPer:info.cssPer,graphics:info.graphics,facilities:info.raidFacilities.drawn};
                }""",dict(w=w,h=h,night=night))
                assert state['graphics']=='hd3' and state['members'] and state['facilities'],state
                assert state['anchor']['left']>=0 and state['anchor']['right']<=w+1,state['anchor']
                states[mode]=state
                page.locator('#raid-proof').screenshot(path=str(out/f'raid-badge-{w}-night{night}-{mode}.png'))
                ctx.close()
            a,b=states['before'],states['after']
            assert a['view']==b['view'],(w,night,'combat state changed')
            assert a['facilities']==b['facilities'],(w,night,'facilities changed')
            assert b['anchor']['top']<a['anchor']['top'],(w,night,a['anchor'],b['anchor'])
            front=min(m['foot'] for m in b['members'])*b['cssPer']
            assert abs(front-b['anchor']['y'])<abs(front-a['anchor']['y']),(w,night,front,a['anchor'],b['anchor'])
            print('RAID_BADGE_PAIR '+json.dumps(dict(width=w,height=h,night=night,front=front,before=a['anchor'],after=b['anchor'])),flush=True)
    browser.close()
assert not errors,errors
print("RAID_BADGE_RENDERER 6 same-tick before/after pairs PASS",flush=True)


with sync_playwright() as pw:
    browser=pw.chromium.launch()
    for w,h in [(320,568),(360,640),(390,844)]:
        snapshots={}
        for mode in ["product","bg3-code","bg3-pilot"]:
            context=browser.new_context(viewport={"width":w,"height":h},
                is_mobile=True,has_touch=True,device_scale_factor=2,service_workers="block")
            page=context.new_page()
            page.on("pageerror",lambda e:errors.append(str(e)))
            page.route("https://fonts.googleapis.com/**",lambda route:route.fulfill(
                status=200,content_type="text/css",body=""))
            page.goto(f"{base}/testlab/index.html?scenario=stage&level=1&troops=11&weapon=rifle&auto=0&hdArt=1&hold=1&bg3={int(mode=='bg3-code')}&pilot={int(mode=='bg3-pilot')}")
            page.wait_for_function("window.__bg3Lab?.()?.paused && document.getElementById('status').textContent.startsWith('실행')",timeout=60000)
            for count in [11,50,100,205]:
                page.locator("#troops").fill(str(count))
                page.locator("#run").click()
                if mode=="bg3-pilot":
                    # Reset clears presentation until the next RAF; wait for the
                    # newly launched run's first paint, not a fixed sleep.
                    page.wait_for_function("""count=>{
                        const run=window.__bg3Lab?.();
                        return run?.paused && run.display.tick===0 &&
                            run.display.n===count && run.info.bg3Formation != null;
                    }""",arg=count,timeout=15000)
                start=page.evaluate("window.__bg3Lab()")
                assert start["mode"]==mode and start["paused"],start
                assert start["view"]["n"]==count,start
                assert start["display"]["n"]==count,start
                # Native product art is authored at scale 1; legacy/pilot comparison retains 1.5.
                expected_size=1 if mode=="product" else 1.5
                assert start["info"]["squad"]["displayScale"]==expected_size,start["info"]
                if mode=="bg3-code":
                    assert not start["hd"]["enabled"] and not start["hd"]["on"],start["hd"]
                    assert not start["hd"]["sheets"] and not start["hd"]["loaded"],start["hd"]
                    assert page.locator("#std").is_disabled() and page.locator("#hdArt").is_disabled()
                elif mode=="bg3-pilot":
                    assert start["hd"]["enabled"] and start["hd"]["on"],start["hd"]
                    assert start["hd"]["loaded"]==["soldier"] and start["hd"]["baked"]==["soldier"],start["hd"]
                    assert start["info"]["pixelScale"]==3,start["info"]
                    assert start["info"]["bg3Frames"]==8 and start["info"]["bg3Loop"]["mode"]=="advance-fire",start["info"]
                    assert start["info"]["bg3Loop"]["phaseGroups"]==4,start["info"]
                    formation=start["info"]["bg3Formation"]
                    assert formation["kind"]=="square-loose",formation
                    assert len(formation["slots"])==start["info"]["squad"]["units"],formation
                    assert all(u["scale"]==1 and abs(u["x"])<=formation["R"]+1e-7 and abs(u["z"])<=formation["D"]+1e-7 for u in formation["slots"]),formation
                    assert len(set(round(u["z"],5) for u in formation["slots"]))>len(start["info"]["squad"]["rows"].split(".")),formation
                else:
                    assert start["hd"]["enabled"] and start["hd"]["on"],start["hd"]
                    assert "bg3Formation" not in start["info"]
                page.locator("#cv").screenshot(path=str(out/f"{w}x{h}-{mode}-n{count}-tick0.png"))
                step_ms=page.evaluate("() => {const t=performance.now();for(let i=0;i<60;i++)document.getElementById('step').click();return (performance.now()-t)/60;}")
                end=page.evaluate("window.__bg3Lab()")
                assert end["paused"] and end["view"]["tick"]==start["view"]["tick"]+60,end
                assert end["display"]["tick"]==end["view"]["tick"],end
                assert end["info"]["squad"]["displayScale"]==expected_size,end["info"]
                ink=page.locator("#cv").evaluate("""c=>{
                    const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
                    const colors=new Set(); for(let i=0;i<d.length;i+=64)
                    colors.add(d[i]+','+d[i+1]+','+d[i+2]); return colors.size;
                }""")
                assert ink>8,(w,h,mode,count,ink)
                page.locator("#cv").screenshot(path=str(out/f"{w}x{h}-{mode}-n{count}-tick60.png"))
                key=(count,mode)
                snapshots[key]=(start["view"],end["view"])
                print(w,h,mode,count,"tick",end["view"]["tick"],"camera",end["info"]["camera"],"colors",ink,"step+draw ms",round(step_ms,2),"buffer",end["info"]["bufferW"],end["info"]["bufferH"],"atlas pages",end["info"]["pages"])
                if mode=="bg3-pilot":
                    assert end["hd"]["baked"]==["soldier"],end["hd"]
                    assert end["info"]["bg3Frames"]==8,end["info"]
                    assert end["info"]["bg3Formation"]["kind"]=="square-loose",end["info"]
                    assert end["info"]["lateBakes"]==start["info"]["lateBakes"],end["info"]
                    page.locator("#pause").click()
                    raf=page.evaluate("""()=>new Promise(resolve=>{const dt=[];let last=0;function f(t){if(last)dt.push(t-last);last=t;if(dt.length===60){resolve(dt);return;}requestAnimationFrame(f);}requestAnimationFrame(f);})""")
                    print("LIVE RAF",w,h,count,"mean_ms",round(sum(raf)/len(raf),2),"p95_ms",round(sorted(raf)[56],2))
                    page.locator("#pause").click()
            assert page.evaluate("localStorage.length")==0
            assert page.evaluate("sessionStorage.length")==0
            assert page.evaluate("async()=> (await indexedDB.databases()).length")==0
            context.close()
        for count in [11,50,100,205]:
            assert snapshots[count,"product"]==snapshots[count,"bg3-code"]==snapshots[count,"bg3-pilot"],(w,h,count,"BR projection mismatch")
    browser.close()
assert not errors,errors
print("BG3-01/02 same-tick projection parity + HD3 canvas + storage isolation PASS")
