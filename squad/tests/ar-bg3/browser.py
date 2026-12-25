"""BG3-01: same real BR session and exact ticks, product versus code atlas.
No product boot or saved-game writes. Screenshots are evidence, not visual approval."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

out=Path(os.environ.get("BG3_REVIEW_DIR","bg3-review"))
out.mkdir(parents=True,exist_ok=True)
base=os.environ.get("SQUAD_URL","http://127.0.0.1:8060/squad/").rstrip("/")
errors=[]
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
