import json,sys,os
from pathlib import Path
from playwright.sync_api import sync_playwright
BASE=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8822'
ROOT=Path(__file__).resolve().parents[3]
URL=BASE+'/squad/'
RAW=(ROOT/'squad/assets/main.js').read_text()
tick='br.step({dir:inp.dir??0,...(Number.isFinite(inp.tx)?{tx:inp.tx}:{}),skill:!!inp.skill});'
assert RAW.count(tick)==1
PATCHED=RAW.replace(tick, """const tick0=performance.now();"""+tick+"""if(window.__e08Perf?.active&&!attract)window.__e08Perf.steps.push(performance.now()-tick0);""")
projection='if(!br.endless)syncCampaignView(s,br,{events:true});'
draw='renderer.draw(s, Math.min(1, acc / DT), dtReal, prevZ);'
assert PATCHED.count(projection)==1 and PATCHED.count(draw)==1
PATCHED=PATCHED.replace(projection, "const proj0=performance.now();"+projection+"if(window.__e08Perf?.active&&!attract&&!br.endless)window.__e08Perf.projection.push(performance.now()-proj0);")
PATCHED=PATCHED.replace(draw, "const draw0=performance.now();"+draw+"if(window.__e08Perf?.active&&!attract)window.__e08Perf.renderer.push(performance.now()-draw0);")
INIT="""(() => {
  const out=window.__e08Perf={active:false,gaps:[],steps:[],projection:[],renderer:[],whole:[],counts:[],boss:[],draw:[]};
  const raf=window.requestAnimationFrame.bind(window); let last=null, n=0;
  window.requestAnimationFrame=(cb)=>raf((t)=>{
    if(cb.name!=='frame')return cb(t);
    const t0=performance.now(), active=out.active&&window.__squad?.mode==='play';
    if(active&&last!==null)out.gaps.push(t-last);
    last=active?t:null;
    cb(t);
    if(!active)return;
    out.whole.push(performance.now()-t0);
    if(++n%10===0){
      const q=window.__squad, s=q.state, r=q.info;
      out.counts.push({n:s.squad.n, foes:s.foes.filter(x=>!x.dead).length,
       targetBodies:s.foes.filter(x=>!x.dead).length+s.props.filter(x=>!x.dead).length+(s.boss&&!s.boss.dead?1:0),
       projectile:s.bullets.filter(x=>!x.dead).length+s.rockets.filter(x=>!x.dead).length+s.spits.filter(x=>!x.dead).length,
       sprites:r.squad.units, composition:r.squad.comp,quality:r.quality});
      out.draw.push(r.drawMs);
      if(s.boss)out.boss.push({phase:s.phase,pattern:s.boss.pat,warning:s.boss.patWarn,beam:s.boss.beam,keys:Object.keys(s.boss)});
    }
  });
})();"""
CFGJS="""async ({dense,cases})=>{
const imp=id=>import('/squad/assets/battle/'+id+'.js');
const [{createProductBattleContent,projectWeaponModifiers,projectComboModifiers,productBindings},{createBattle,FOLLOW_MAX}]=await Promise.all([imp('product'),imp('runtime')]);
const C=await createProductBattleContent();
const all=(ns)=>C.battle.list(ns).map(x=>x.id);
const results=[];
for(const {name,walls,foes,iterations,mode} of cases){
 let special=all('bspecial');
 const hero=all('bhero')[0], supports=all('bsupport').slice(0,4);
 const types=all('bfoe');
 const fac=mode==='defense'?all('bfacility').map((def,i)=>({def,x:i-4,z:i%2?8:2,level:3})):[];
 const start={troops:dense?9999:400,weapon:'bweapon:rifle'};
 const props=Array.from({length:walls},(_,i)=>({def:'bprop:wall',x:(i%2?4:-4),z:30+i%17*.5,hp:10000000})).sort((a,b)=>a.z-b.z);
 const e=Array.from({length:foes},(_,i)=>({def:i%17===0?'bfoe:archer':'bfoe:grunt',x:((i*37)%17)*.5-4,z:8+(i%50)*.4,hp:10000000,speed:0})).sort((a,b)=>a.z-b.z);
 const config={runId:name,seed:81520,squad:'bsquad:main',initial:start,
  mode:{win:'none'},stage:{rows:[],foes:e,props,speed:0,window:{ahead:125,back:14}},
  loadout:{hero,supports,specials:special,specialCap:4,referenceTroops:start.troops,facilities:fac,kitMode:mode,
  kitLevels:Object.fromEntries([hero,...supports].map(id=>[id,10])),
  specialLevels:Object.fromEntries(special.map(id=>[id,1]))}};
 let bt;
 try{bt=createBattle({config,content:C});}catch(error){results.push({name,error:String(error),types});continue;}
 const ammo=[{id:'pierce',tier:2},{id:'frost',tier:2},{id:'shock',tier:2}];
 let mods=[];
 for(const src of ['relic:resonator','relic:cryo','relic:ap','relic:powder','relic:boots','enh:flame.legend','enh:rifle.legend'])
  for(const mod of productBindings[src]||[])mods.push({mod,src});
 for(const mod of new Set([...projectWeaponModifiers({weapon:'rifle',gunTier:4,ammo}),...projectComboModifiers({ammo,specials:special,hero})]))
  mods.push({mod,src:'perf'});
 const modResult=bt.command({kind:'setMods',add:mods});
 const samples=[]; const maxima={entities:0,targetBodies:0,projectiles:0,pending:0,multipleCircles:0,K:0,deferred:0};
 for(let i=0;i<iterations+120&&!bt.result();i++){
  const t0=performance.now();
  bt.step({dir:0,skill:i%36===0});
  if(i>=120)samples.push(performance.now()-t0);
  if(i%10===0){
   const l2=bt.l2view(), ids=l2.ids(), es=ids.map(id=>l2.entity(id));
   const row={entities:ids.length,targetBodies:es.filter(a=>a.team!==0&&a.hittable!==false).length,projectiles:l2.projectiles().length,pending:l2.pending().length,K:Math.max(0,...es.map(a=>a.circles?.length||1)),multipleCircles:es.reduce((s,a)=>s+(a.circles?.length||0),0),deferred:bt.checkpoint().deferred.length};
   for(const k of Object.keys(row))maxima[k]=Math.max(row[k],maxima[k]);
  }
 }
 const diag=bt.checkpoint().diagnostics;
 results.push({name,walls,foes,iterations: samples.length, outcome:bt.result()?.outcome||'running', n:bt.facts().n, facilities:fac.length, special, supports, hero, loadout:modResult, maxima,FOLLOW_MAX,diag,samples});
}
return results;
}"""
def dist(l):
 l=sorted(l)
 if not l:return {'n':0}
 def p(k):return round(l[min(len(l)-1,int(len(l)*k))],3)
 return dict(n=len(l),p50=p(.5),p95=p(.95),p99=p(.99),max=round(max(l),3),over16_7=sum(x>16.7 for x in l),over33_4=sum(x>33.4 for x in l),over50=sum(x>50 for x in l))
def report(k,v): print(k,json.dumps(v,ensure_ascii=False),flush=True)
ADVGEN="""async () => {
 const imp=id=>import('/squad/assets/'+id+'.js');
 const [{prepareLevel,SIM,BOSS_GAP},{createProductBattleContent},{createCampaignSession},{newCampaignDisplay,syncCampaignView,campaignBotInput}]=await Promise.all(['core','battle/product','battle/campaign-session','battle/campaign-view'].map(imp));
 const C=await createProductBattleContent();
 const hero={id:'bori',lv:8,charge:100}, pets=[{id:'fox',lv:9},{id:'puppy',lv:9},{id:'nabi',lv:9}];
 const {biomeOf}=await imp('roster');
 const fixtures={};
 for(const m of [{kind:'field',L:60,c:2,z:431,n:72},{kind:'fieldMax',L:60,c:2,z:431,n:9999},{kind:'arena',L:10,c:1,z:Infinity,n:220}]){
   if(m.kind!==window.e08Case)continue;
   const {kind,L,c,z,n}=m, lv=prepareLevel(L,c), runId='e08d-'+kind;
   const br=createCampaignSession({content:C,level:lv,runId,kind:c===1?'campaign':'learning',biome:biomeOf(L).id,bossGap:BOSS_GAP,start:n,fire:c===1?0:20,hero,supports:pets,coinSupports:pets,ammo:[{id:'pierce'}]});
   const screen=newCampaignDisplay(lv,{start:n,fire:0,hero,pets});syncCampaignView(screen,br);
   for(let i=0;i<8500&&!br.result()&&(kind.startsWith('field')?screen.squad.z<z:screen.phase!=='arena');i++){
      const input=campaignBotInput(screen); if(kind==='arena')input.skill=false;
      br.step(input);syncCampaignView(screen,br);
   }
   if(br.result()||(kind.startsWith('field')?screen.squad.z<z:screen.phase!=='arena')){fixtures[kind]={err:'fixture terminated',L,c,t:screen.t,z:screen.squad.z,n:screen.squad.n,phase:screen.phase,result:br.result()};continue;}
   const state=br.checkpoint();
   if(kind==='fieldMax'){
     const {restoreBattle}=await imp('battle/runtime');
     const session=restoreBattle({content:C,checkpoint:state.battle});
     const r=session.command({kind:'grantTroops',n:9999});if(!r.ok)throw Error(JSON.stringify(r));
     state.battle=session.checkpoint();
   }
   const row={v:2,sim:SIM,id:runId,at:Date.now(),L,cycle:c,attempt:lv.attempt,bare:!!lv.bare,start:n,fire:0,support:0,hero,pets,ammo:'pierce',state};
   fixtures[kind]={row,peek:{L,c,t:screen.t,z:screen.squad.z,n:state.battle.squad.n,phase:screen.phase,foes:screen.foes.length,boss:screen.boss?.def}};
 }
 return fixtures;
}"""
INIT=INIT.replace("if(s.boss)out.boss.push({phase:s.phase,pattern:s.boss.pat,warning:s.boss.patWarn,beam:s.boss.beam,keys:Object.keys(s.boss)});", """if(s.boss&&(s.newTelegraphs??[]).length)out.boss.push({phase:s.phase,t:s.t,n:s.squad.n,x:s.squad.x,z:s.squad.z,w:s.newTelegraphs});""").replace("s.spits.filter(x=>!x.dead).length","s.spits.filter(x=>!x.dead).length+(s.battleHostileShots??[]).length")
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('SQUAD_CHROMIUM'),headless=True,args=['--no-sandbox','--single-process','--disable-gpu','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows'])
 c=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
 c.add_init_script(INIT)
 p=c.new_page();errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
 p.on('console',lambda m: print('console',m.type,m.text,flush=True) if m.type in ['warning','error'] else None)
 p.route('**/squad/assets/main.js',lambda route:route.fulfill(body=PATCHED,content_type='application/javascript'))
 s=c.new_cdp_session(p)
 p.goto(URL,wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function("window.__squad",timeout=120000)
 p.evaluate('(a)=>window.e08Case=a',os.environ.get('E08_CASE','field'))
 rows=p.evaluate(ADVGEN)
 report('fixtures',{k:(v['peek'] if 'peek' in v else {a:b for a,b in v.items() if a!='result'}) for k,v in rows.items()})
 for k,fi in rows.items():
  if 'row' not in fi:continue
  s.send('Emulation.setCPUThrottlingRate',{'rate':1})
  p.evaluate("""data=>{window.dispatchEvent(new PageTransitionEvent('pagehide'));localStorage.setItem('squad.run.v1',JSON.stringify(data));localStorage.setItem('squad.v1',JSON.stringify({plays:1,coins:1000,maxL:61,stars:{1:3},cyc:{2:{maxL:60,cur:60}},seenSim:11,seenHeroes:['mungchi','fox','bori','nabi','penguin','cat','sprite','newt','puppy','eutteum','click'],tips:{moved:1,story:1,endgame:1,townStory:1}}));}""",fi['row'])
  p.reload(wait_until='domcontentloaded',timeout=120000)
  p.wait_for_function("window.__squad?.mode==='title'",timeout=120000)
  p.locator('#resumeGo').evaluate('b=>b.click()')
  try:p.wait_for_function("__squad.mode==='pause'",timeout=6000)
  except Exception as e:report('resume-debug',{'state':p.evaluate("({mode:__squad.mode,toast:document.querySelector('#toast').textContent,notice:document.querySelector('#scrNotice').hidden,run:JSON.parse(localStorage.getItem('squad.run.v1'))?.id})"),'errs':errs});raise
  p.locator('#pResume').tap()
  p.wait_for_function("__squad.mode==='play'")
  s.send('Emulation.setCPUThrottlingRate',{'rate':4})
  p.evaluate('window.__e08Perf.active=true')
  hero0=p.evaluate("({uses:__squad.state.stats.heroUses,charge:__squad.state.hero?.charge})")
  if k=='arena':
   try:
    p.locator('#skillBtn').tap(timeout=1500);p.wait_for_timeout(350)
   except Exception as e:report('tap_error',str(e))
  else:p.evaluate('__squad.auto=true')
  for i in range(4):
   p.wait_for_timeout(2000)
   if p.locator('#guide').is_visible():
    p.locator('#guide').tap(force=True)
  p.evaluate('window.__e08Perf.active=false')
  real=p.evaluate('window.__e08Perf')
  hero1=p.evaluate("({uses:__squad.state.stats.heroUses,charge:__squad.state.hero?.charge,mode:__squad.mode})")
  report(k+'CPU4',dict(gaps=dist(real['gaps']),frameWork=dist(real['whole']),tick=dist(real['steps']),projection=dist(real['projection']),renderer=dist(real['renderer']),counts={a:max(q[a] for q in real['counts']) for a in ('n','foes','targetBodies','projectile','sprites')} if real['counts'] else {},comp=list({x['composition'] for x in real['counts']})[:10],modes=sorted({j['quality'] for j in real['counts']}),draw=dist(real['draw']),warnings=real['boss'][:3],hero0=hero0,hero1=hero1,errs=errs))
 b.close()
