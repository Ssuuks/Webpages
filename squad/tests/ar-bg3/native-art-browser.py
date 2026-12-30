"""Mobile Chromium integration: native shared art gallery, size bindings and spinning saw."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

base = os.getenv("SQUAD_URL", "http://127.0.0.1:8060/squad/").rstrip("/")
out = Path(os.getenv("BG3_REVIEW_DIR", "bg3-review"))
out.mkdir(parents=True, exist_ok=True)
errors = []
watch_saw = """
window.__sawFrames = [];
const draw = CanvasRenderingContext2D.prototype.drawImage;
CanvasRenderingContext2D.prototype.drawImage = function(img,...args) {
  // Both the 48px fallback and 64px modeled strip share the 16-pose contract.
  const cell=img.height;
  if((cell===48||cell===64) && img.width===16*cell && args.length===8
      && args[2]===cell && args[3]===cell && args[1]===0) {
    window.__sawFrames.push([args[0]/cell,args[4]+args[6]/2,args[5]+args[7],cell]);
  }
  return draw.call(this,img,...args);
};
"""

def launch_lab(page, query):
    page.goto(f"{base}/testlab/index.html?hdArt=1&hold=1&{query}")
    # Normal and C02 launches have distinct ready labels. For C02 require the exact requested stage,
    # and never treat loading/error, or the wrong paused stage, as a successful launch.
    from urllib.parse import parse_qs
    stage = parse_qs(query).get('c02Stage', [None])[0]
    page.wait_for_function("""stage => {
      const lab = window.__bg3Lab?.(), status = document.getElementById('status')?.textContent;
      return !!lab?.paused && (stage
        ? lab.stageId === stage && status?.startsWith('C02 전투 초안 · ' + stage + ' (')
        : !lab.stageId && status?.startsWith('실행:'));
    }""", arg=stage, timeout=60000)

def new_context(browser, width, height, reduced="no-preference"):
    ctx = browser.new_context(viewport={"width":width,"height":height},
        device_scale_factor=2,is_mobile=True,has_touch=True,service_workers="block",
        reduced_motion=reduced)
    page = ctx.new_page()
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.route("https://fonts.googleapis.com/**",lambda r:r.fulfill(status=200,content_type="text/css",body=""))
    return ctx,page

with sync_playwright() as pw:
    args={}
    if os.getenv('BG3_CHROMIUM'): args['executable_path']=os.environ['BG3_CHROMIUM']
    browser = pw.chromium.launch(**args)
    for width,height in [(320,568),(360,640),(390,844)]:
        ctx,page = new_context(browser,width,height)
        page.goto(f"{base}/testlab/bg3-lines.html")
        page.wait_for_function("document.querySelectorAll('#cards figure').length===44",timeout=60000)
        assert page.locator('#status').inner_text().startswith('44/44')
        for id in ('cannon','cart','mole','bomb'):
            c=page.locator('figure').filter(has_text=f'enemy {id}')
            assert c.count()==1
            c.screenshot(path=str(out/f'{width}px-gallery-{id}.png'))
        # Gallery's default pixels are independently compared to default product
        # source pixels by the native roster tests; here verify all four actually draw.
        for id in ('cannon','cart','mole','bomb'):
            launch_lab(page,f"scenario=foe&level=6&foe={id}&foeCount=4&troops=18")
            # A configured enemy is a staged spawn; the paused tick-0 view can be empty.
            # Wait for the authored sheet, then advance the real session while collecting
            # actual draws rather than waiting on a paused simulation.
            key='bg3_px_enemy_'+id
            page.wait_for_function(
                "key=>window.__bg3Lab?.()?.hd?.baked.includes(key)",
                arg=key,timeout=45000)
            seen=page.evaluate("""key=>{
              for(let i=0;i<=180;i++){
                if(window.__bg3Lab?.()?.info?.pixelGridDrawn.includes(key))return true;
                document.getElementById('step').click();
              }
              return false;
            }""",key)
            assert seen, (width,id,page.evaluate("""()=>{const v=window.__bg3Lab();return {
              tick:v.display.tick, foes:v.view.foes.map(f=>f.def), drawn:v.info.pixelGridDrawn,
              failed:v.hd.failed};
            }"""))
            info=page.evaluate("window.__bg3Lab().info")
            assert info['graphics']=='hd3' and info['squad']['displayScale']==1,info
            page.locator('#cv').screenshot(path=str(out/f'{width}px-product-{id}.png'))
        # Product native sprite, not just a projected combat record: follow the
        # full jump while stepping the real renderer. Its world hitbox must stay
        # at the origin during the visual arc.
        launch_lab(page,"scenario=foe&level=6&foe=leap&foeCount=1&troops=18")
        page.wait_for_function("window.__bg3Lab?.()?.hd?.baked.includes('bg3_px_enemy_leap')",timeout=45000)
        leap=[]
        for i in range(120):
            v=page.evaluate("""()=>{const v=window.__bg3Lab();return {
                draw:v.info.leapDrawn[0],foe:v.view.foes.find(f=>f.def==='bfoe:leap'),n:v.display.n,tick:v.display.tick};}""")
            d=v.get('draw')
            if d:
                assert d['sheet']=='bg3_px_enemy_leap',d
                assert d['frame']==(2 if d['phase']==1 else 6),d
                if d['phase']==2:
                    leap.append((d,v['foe']))
                    if len(leap) in (1,5,10,15,20):
                        page.locator('#cv').screenshot(path=str(out/f'{width}px-leap-{len(leap):02d}.png'))
                elif not leap and i%15==0:
                    page.locator('#cv').screenshot(path=str(out/f'{width}px-leap-crouch.png'))
            elif leap:
                page.locator('#cv').screenshot(path=str(out/f'{width}px-leap-land.png'))
                break
            page.evaluate("document.getElementById('step').click()")
        assert 18<=len(leap)<=23,(width,len(leap))
        air=[x[0] for x in leap]
        assert max(d['lift'] for d in air)>1.9 and air[-1]['lift']<.4,air
        assert len({(d['px'],d['py']) for d in air})>=10,air
        assert len({(f['x'],f['z']) for d,f in leap})==1,leap
        assert all((a['x']-b['x'])**2+(a['z']-b['z'])**2<1.0 for a,b in zip(air,air[1:])),air
        assert v['n']<18,(width,v)
        print(width,'native leap: crouch, continuous lift and travel, stationary collision origin, landing',flush=True)
        if width in (320,390):
            launch_lab(page,"scenario=empty&level=6&troops=205&hero=mungchi&support=cat")
            page.wait_for_function("""()=>{const v=window.__bg3Lab?.();
                return v?.view?.supports?.some(k=>k.def==='bsupport:cat') &&
                    v?.info?.supportEscortDrawn?.some(k=>k.id==='cat'&&k.sheet==='hero_cat') &&
                    v?.info?.pixelGridDrawn?.includes('hero_cat');
            }""",timeout=45000)
            info=page.evaluate("window.__bg3Lab().info")
            assert len(info['supportEscortDrawn'])==1,info
            page.locator('#cv').screenshot(path=str(out/f'{width}px-product-support-cat.png'))
        ctx.close()
        print(width,'gallery 44 + default-rendered native cannon/cart/mole/bomb PASS',flush=True)
    # Shipped C02 stage captures, not stand-in drawings (original pilot plus newly enabled mid and region boss). Wait until
    # a visibly announced outer safe lane has the boss in the opposite lane,
    # then freeze the actual product renderer on that beat.
    for L,stage,troops in [(15,"C02-P01:15",150),(16,"C02-P02:1",150),(25,"C02-P02:10",150),(70,"C02-P05:15",52),(90,"C02-P06:20",52)]:
        ctx,page=new_context(browser,390,844)
        launch_lab(page,f"c02Stage={stage}&troops={troops}&fire=10&weapon=shotgun&hero=mungchi&heroLevel=5&auto=1&speed=4")
        page.locator('#pause').click()
        page.wait_for_function("""()=>{const v=window.__bg3Lab?.(), b=v?.view?.boss,c=b?.duel?.counter;
          if(c?.kind==='barrage' && c.progress>=.75 && Math.abs(c.x)>3 && Math.abs(b.x-c.x)>5.2){
            document.getElementById('pause').click();return true;
          }return false;
        }""",timeout=90000)
        page.wait_for_function("window.__bg3Lab?.()?.paused")
        pose=page.evaluate("""()=>{const {view,info}=window.__bg3Lab();return {
          boss:view.boss.x,safe:view.boss.duel.counter.x,progress:view.boss.duel.counter.progress,
          graphics:info.graphics,drawn:info.pixelGridDrawn};}""")
        assert pose['graphics']=='hd3' and abs(pose['boss']-pose['safe'])>5.2,pose
        page.locator('#cv').screenshot(path=str(out/f'390px-C02-L{L}-boss-opposite-safe-lane.png'))
        print('C02 L',L,'actual HD3 safe-lane separation',pose,flush=True)
        ctx.close()
    # The new tempo profiles must still show each boss's own attack on actual C02 stages.
    for L,stage,troops,roles in [(1,"C02-P01:1",95,[0,2]),(26,"C02-P03:1",200,[0,2]),(41,"C02-P04:1",200,[0,2,3])]:
        ctx,page=new_context(browser,390,844)
        launch_lab(page,f"c02Stage={stage}&troops={troops}&fire=10&weapon=shotgun&hero=mungchi&heroLevel=5&auto=1&speed=4")
        page.locator('#pause').click()
        page.wait_for_function("""roles=>{const l=window.__bg3Lab?.(),v=l?.view;
          if(v?.boss && v.telegraphs.some(t=>t.source==='boss'&&!t.quick&&roles.includes(t.pat))){
            document.getElementById('pause').click();return true;
          }return false;
        }""",arg=roles,timeout=90000)
        page.wait_for_function("window.__bg3Lab?.()?.paused")
        pose=page.evaluate("""()=>{const {view,info}=window.__bg3Lab();return {graphics:info.graphics, boss:view.boss.def,tele:view.telegraphs.filter(t=>t.source==='boss'),t:view.t};}""")
        assert pose['graphics']=='hd3' and any(t.get('pat') in roles and not t.get('quick') for t in pose['tele']),pose
        page.locator('#cv').screenshot(path=str(out/f'390px-C02-L{L}-signature-attack.png'))
        print('C02 L',L,'signature attack capture',pose,flush=True)
        ctx.close()
    # The three strengthened signature acts must be visible in a real
    # product stage, including all repeated bodies in the same frame.
    for L,stage,defid,count in [(16,"C02-P02:1","bfoe:snowball",2),(26,"C02-P03:1","bfoe:decoy",2),(56,"C02-P05:1","bfoe:wall",4)]:
        ctx,page=new_context(browser,390,844)
        launch_lab(page,f"c02Stage={stage}&troops=200&fire=10&weapon=shotgun&hero=mungchi&heroLevel=5&auto=1&speed=4")
        page.locator('#pause').click()
        page.wait_for_function("""([id,n])=>{const v=window.__bg3Lab?.()?.view;
          if(v?.foes.filter(f=>f.def===id).length>=n){document.getElementById('pause').click();return true;}
          return false;
        }""",arg=[defid,count],timeout=90000)
        page.wait_for_function("window.__bg3Lab?.()?.paused")
        pose=page.evaluate("""id=>{const {view,info}=window.__bg3Lab();return {graphics:info.graphics,boss:view.boss.def,foes:view.foes.filter(f=>f.def===id).map(f=>[f.x,f.z]),t:view.t};}""",defid)
        assert pose['graphics']=='hd3' and len(pose['foes'])>=count,pose
        page.locator('#cv').screenshot(path=str(out/f'390px-C02-L{L}-signature-group.png'))
        print('C02 L',L,'strengthened signature group capture',pose,flush=True)
        ctx.close()
    for reduce in ("no-preference","reduce"):
        ctx,page=new_context(browser,390,844,reduce)
        page.add_init_script(watch_saw)
        launch_lab(page,"scenario=stage&level=58&speed=4&auto=1&troops=205")
        page.locator('#pause').click()
        # Require the modeled strip: fallback draws alone must not pass this check.
        page.wait_for_function("window.__sawFrames?.filter(f=>f[3]===64).length>=12",timeout=60000)
        frames=page.evaluate("window.__sawFrames.filter(f=>f[3]===64)")
        phases={f[0] for f in frames}
        assert len({round(f[1],2) for f in frames})>1, 'left/right travel must still occur'
        if reduce=="reduce":
            assert len(phases)>=2, (reduce,phases)  # essential rotation continues at reduced speed
        else:
            assert len(phases)>=3,phases
        page.locator('#pause').click()
        page.locator('#cv').screenshot(path=str(out/f'390px-saw-{reduce}.png'))
        before=page.evaluate("window.__bg3Lab().display.tick")
        page.wait_for_timeout(200)
        assert before==page.evaluate("window.__bg3Lab().display.tick")
        print('L58 saw:',reduce,'phase count',len(phases),'moving on its track; pause stops the tick',flush=True)
        ctx.close()
    browser.close()
assert not errors, errors
