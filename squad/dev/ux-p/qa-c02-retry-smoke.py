"""C02 isolated trial: use the real loss settlement and click the real retry action.
The test driver advances the real BR session against stationary input for speed.
It never touches the persistent product save.
"""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

base=os.getenv('SQUAD_URL','http://127.0.0.1:8024/squad/').rstrip('/')+'/'
shots=Path(os.getenv('UX_REVIEW_DIR','/tmp/qa-c02-retry'))
shots.mkdir(parents=True,exist_ok=True)
source=(Path(__file__).resolve().parents[2]/'assets/main.js').read_text(encoding='utf-8')
driver="""
window.qaTrialRead=()=>({id:run?.id,L:s?.L,cyc:s?.cyc,hero:s?.hero?.id,level:s?.hero?.lv,
    auto:data.set.autoSkill,phase:s?.phase,t:s?.t,mode,active:app.active()?.runId,
    start:run?.start,fire:run?.fire});
window.qaTrialLose=()=>{
    const b=brFor(s);
    for(let i=0;i<20000&&!b.result();i++){b.step({tx:0,skill:false});syncCampaignView(s,b,{events:true});}
    if(s.phase!=='lost')throw Error('stationary trial did not lose: '+s.phase);
    finish();
};
"""
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or None,args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block')
    p=ctx.new_page()
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route('**/assets/main.js*',lambda r:r.fulfill(body=source+'\n'+driver,content_type='text/javascript'))
    p.goto(base+'testlab/play.html?stage=56&gear=low&hero=mungchi',wait_until='domcontentloaded')
    p.wait_for_function("window.qaTrialRead && qaTrialRead().mode==='play'",timeout=60000)
    if p.locator('#guideOk').is_visible():p.locator('#guideOk').tap()
    before=p.evaluate('qaTrialRead()')
    assert before['L']==56 and before['cyc']==2 and before['hero']=='mungchi',before
    p.evaluate('qaTrialLose()')
    expect(p.locator('#scrResult')).to_be_visible(timeout=30000)
    expect(p.locator('#resPrimary')).to_have_text('다시 도전')
    terminal=p.evaluate('qaTrialRead()')
    assert terminal['phase']=='lost',terminal
    p.screenshot(path=shots/'390x844-qa-trial-loss.png')
    p.locator('#resPrimary').tap()
    p.wait_for_function("qaTrialRead().mode==='play'",timeout=60000)
    after=p.evaluate('qaTrialRead()')
    assert after['id']!=before['id'] and after['phase']=='run', (before,after)
    for k in ('L','cyc','hero','level','auto','start','fire'):assert before[k]==after[k],(k,before,after)
    assert after['t']<5,after
    expect(p.locator('#scrTown')).to_be_hidden()
    p.screenshot(path=shots/'390x844-qa-trial-retry.png')
    assert not errors,errors
    print('PASS retry',before,terminal,after,flush=True)
    ctx.close()
    b.close()
