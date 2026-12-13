import json,os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
BASE=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8822'
ROOT=Path(__file__).resolve().parents[3]
URL=BASE+'/squad/'
RAW=(ROOT/'squad/assets/main.js').read_text()
tick='br.step({dir:inp.dir??0,...(Number.isFinite(inp.tx)?{tx:inp.tx}:{}),skill:!!inp.skill});'
assert RAW.count(tick)==1
PATCHED=RAW.replace(tick, """const tick0=performance.now();"""+tick+"""if(window.__e08Perf?.active&&!attract)window.__e08Perf.steps.push(performance.now()-tick0);""")
INIT="""(() => {
  const out=window.__e08Perf={active:false,gaps:[],steps:[],whole:[],counts:[],boss:[],draw:[]};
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
 const e=Array.from({length:foes},(_,i)=>({def:i%17===0?'bfoe:spit':'bfoe:grunt',x:((i*37)%17)*.5-4,z:8+(i%50)*.4,hp:10000000,speed:0})).sort((a,b)=>a.z-b.z);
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
 for(const mod of new Set([...projectWeaponModifiers({weapon:'rifle',gunTier:2,ammo}),...projectComboModifiers({ammo,specials:special,hero})]))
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
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('SQUAD_CHROMIUM'),headless=True,args=['--no-sandbox','--single-process','--disable-gpu','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows'])
 c=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
 c.add_init_script(INIT)
 p=c.new_page();errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
 p.route('**/squad/assets/main.js',lambda route:route.fulfill(body=PATCHED,content_type='application/javascript'))
 s=c.new_cdp_session(p)
 report('env',{'browser':b.version,'url':URL,'viewport':'390x844','cpuThrottle':4,'device':'cloud','gpu':'disabled'})
 s.send('Emulation.setCPUThrottlingRate',{'rate':4})
 p.goto(URL,wait_until='domcontentloaded',timeout=120000)
 p.evaluate('window.__e08Perf.active=false')
 out=p.evaluate(CFGJS,{'dense':True,'cases':[{'name':'full-8-facilities-150-foes','walls':8,'foes':150,'iterations':300,'mode':'defense'}, {'name':'near-shape-budget','walls':63,'foes':150,'iterations':300,'mode':'attack'}]})
 for row in out:
  if 'samples' in row:row['stats']=dist(row.pop('samples'))
  report('fixtureCPU4',row)
 report('consoleError',errs)
 b.close()
