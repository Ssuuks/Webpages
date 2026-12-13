import test from 'node:test';
import assert from 'node:assert/strict';
import {isPortraitAtlas,portraitAtlasTile,paintedPortrait,PORTRAIT_SLOTS} from '../../assets/settlementart.js';

test('U02 F32-02: absent, malformed or unknown portrait keeps the approved pixel fallback',()=>{
  const previousImage=Object.getOwnPropertyDescriptor(globalThis,'Image');
  const previousDocument=Object.getOwnPropertyDescriptor(globalThis,'document');
  Object.defineProperty(globalThis,'document',{configurable:true,value:{createElement:()=>({
    style:{setProperty(){}},children:[],append(...children){this.children.push(...children);},
  })}});
  const fallback=()=>({removed:false,remove(){this.removed=true;}});
  try{
    Object.defineProperty(globalThis,'Image',{configurable:true,value:undefined});
    const missing=fallback();assert.equal(paintedPortrait('mungchi',2,missing),missing);
    Object.defineProperty(globalThis,'Image',{configurable:true,value:class{style={};}});
    const unknown=fallback();assert.equal(paintedPortrait('unknown',2,unknown),unknown);
    const base=fallback(),wr=paintedPortrait('mungchi',2,base),img=wr.children[1];
    assert.equal(img.hidden,true);
    Object.assign(img,{naturalWidth:1,naturalHeight:1});img.onload();
    assert.equal(base.removed,false);assert.equal(img.hidden,true);
    Object.assign(img,{naturalWidth:576,naturalHeight:576});img.onload();
    assert.equal(base.removed,true);assert.equal(img.hidden,false);
    assert.equal(isPortraitAtlas(img),true);
    assert.equal(new Set(PORTRAIT_SLOTS.map(id=>portraitAtlasTile(id).join())).size,9);
    assert.deepEqual(portraitAtlasTile('puppy'),[384,384,192,192]);
  }finally{
    if(previousImage)Object.defineProperty(globalThis,'Image',previousImage);else delete globalThis.Image;
    if(previousDocument)Object.defineProperty(globalThis,'document',previousDocument);else delete globalThis.document;
  }
});

test('U03 F33-04: release a late wake grant and do not drop a newer active lock',async()=>{
  const {createWakeKeeper}=await import('../../assets/platform.js');
  const requests=[];
  let allowed=true;
  const k=createWakeKeeper({request:()=>new Promise(resolve=>requests.push(resolve)),canHold:()=>allowed});
  const fake=()=>({n:0,release(){this.n++;this.event?.();},addEventListener(type,fn){assert.equal(type,'release');this.event=fn;}});
  const prior=k.request();
  assert.equal(await k.request(),false);
  allowed=false;await k.release();
  allowed=true;const current=k.request();
  const fresh=fake();requests[1](fresh);assert.equal(await current,true);
  const late=fake();requests[0](late);assert.equal(await prior,false);
  assert.equal(late.n,1);assert.equal(fresh.n,0);
  late.event?.();
  assert.equal(await k.request(),false);
  await k.release();
  assert.equal(fresh.n,1);
});

test('U03 F33-04: unsupported, rejected or hidden wake acquisition leaves play usable',async()=>{
  const {createWakeKeeper}=await import('../../assets/platform.js');
  const missing=createWakeKeeper({request:async()=>undefined,canHold:()=>true});
  assert.equal(await missing.request(),false);
  const rejected=createWakeKeeper({request:async()=>{throw Error('disabled');},canHold:()=>true});
  assert.equal(await rejected.request(),false);
  assert.equal(await rejected.request(),false);
  let requests=0;
  const hidden=createWakeKeeper({request:()=>++requests,canHold:()=>false});
  assert.equal(await hidden.request(),false);
  assert.equal(requests,0);
});

const productFile=path=>new URL('../../'+path,import.meta.url);
async function shellHarness({broken=false,activeResult=null}={}){
  const {readFileSync}=await import('node:fs');
  const {runInNewContext}=await import('node:vm');
  const scope='https://example.test/squad/';
  const events={}, opened=[],deleted=[],precache=[];
  let network=0,claimed=0;
  const sw=readFileSync(productFile('sw.js'),'utf8');
  const ctx={
    URL,Request,Response,fetch:async()=>{network++;return new Response('network');},
    caches:{
      open:async n=>{opened.push(n);return{
        match:async()=>activeResult,put:async()=>{},
        addAll:async a=>{precache.push(...a);if(broken)throw Error('missing critical asset');}
      };},
      match:async()=>{throw Error('must not use global cache lookup');},
      keys:async()=>['squad-v2.107.0','squad-v2.108.0','squad-art-private','other'],
      delete:async n=>deleted.push(n),
    },
    self:{registration:{scope},clients:{claim:async()=>{claimed++;}},addEventListener:(n,f)=>{events[n]=f;}},
  };
  runInNewContext(sw+'\nglobalThis.shellPaths=SHELL;globalThis.currentVersion=VERSION;',ctx);
  return {ctx,scope,events,opened,deleted,precache,readFileSync,
    network:()=>network,claimed:()=>claimed,
    event(n,fields={}){let result;events[n]({...fields,waitUntil:p=>{result=p;},respondWith:p=>{result=p;}});return result;},
  };
}

test('P03 F38-05/06: deployable shell contains the complete live ESM graph and matching versions',async()=>{
  const {existsSync}=await import('node:fs');
  const h=await shellHarness();
  const paths=new Set(h.ctx.shellPaths);
  for(const p of paths)assert.ok(existsSync(productFile(p)),p);
  const visited=new Set(),queue=['assets/main.js'];
  while(queue.length){
    const f=queue.pop();
    if(visited.has(f))continue;
    visited.add(f);
    assert.ok(!/^(tests|tools|squad-next)\//.test(f),f);
    assert.ok(paths.has('./'+f),'uncached import '+f);
    const text=h.readFileSync(productFile(f),'utf8');
    for(const m of text.matchAll(/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?)['"]([.][^'"]+)['"]/g)){
      const url=new URL(m[1],new URL(f,h.scope));
      assert.ok(url.href.startsWith(h.scope),url.href);
      const child=url.href.slice(h.scope.length);
      assert.ok(existsSync(productFile(child)),'missing import '+child);
      if(child.endsWith('.js'))queue.push(child);
    }
  }
  assert.ok(visited.size>=120);
  const {PATCH}=await import('../../assets/patch.js');
  assert.equal(h.ctx.currentVersion,'squad-v'+PATCH.ver);
  assert.ok(h.readFileSync(productFile('RULES.md'),'utf8').split('\n')[0].includes('v'+PATCH.ver));
});

test('P03 F38-05: broken install cannot activate; a shell request never mixes cache versions',async()=>{
  const broken=await shellHarness({broken:true});
  await assert.rejects(broken.event('install'),/missing critical/);
  assert.equal(broken.claimed(),0);
  const h=await shellHarness();
  await h.event('install');
  assert.ok(h.precache.every(req=>req.cache==='reload'));
  await h.event('activate');
  assert.deepEqual(h.deleted,['squad-v2.107.0']);
  assert.equal(h.claimed(),0,'do not attach a different worker to an already loaded document');
  const response=await h.event('fetch',{request:new Request(h.scope+'assets/platform.js?old-tab=1')});
  assert.equal(response.status,503);
  assert.equal(h.network(),0,'do not refill a critical file from a potentially new build');
  const hit=await shellHarness({activeResult:new Response('current-cache')});
  assert.equal(await(await hit.event('fetch',{request:new Request(hit.scope+'assets/main.js')})).text(),'current-cache');
  assert.deepEqual(hit.opened,['squad-v2.108.0']);
  assert.equal(hit.network(),0);
});

test('S9 trace retains every authoritative ID once, the 30 S8 IDs, and proof for any accepted row',async()=>{
  const {readFileSync}=await import('node:fs');
  const spec='work/base-remaster/br-c-functional-analysis/';
  const read=file=>readFileSync(productFile(spec+file),'utf8');
  const ids=text=>[...text.matchAll(/^\| (F\d\d-\d\d) \|/gm)].map(m=>m[1]);
  const asis=ids(read('ASIS-FEATURE-MAP.md'));
  assert.equal(asis.length,247);assert.equal(new Set(asis).size,247);
  assert.deepEqual(ids(read('AR-FEATURE-OWNERSHIP.md')).sort(),[...asis].sort());
  const rows=read('AR-EQ-TRACE.tsv').trimEnd().split('\n').slice(1).map(l=>l.split('\t'));
  assert.equal(rows.length,247);
  assert.deepEqual(rows.map(r=>r[0]).sort(),[...asis].sort());
  const s8=ids(read('AR-U01-U03-P03-HANDOFF.md'));
  assert.equal(s8.length,30);
  assert.deepEqual([...s8].sort(),rows.filter(r=>/^(U01|U02|U03|P03)\./.test(r[3])).map(r=>r[0]).sort());
  for(const row of rows){
    assert.equal(row.length,11,row[0]);assert.ok(row.every(Boolean),row[0]);
    assert.ok(['PASS','APPROVED-DIFF','FAIL','UNVERIFIED','P2-DEFERRED'].includes(row[9]),row[0]);
    if(row[9]!=='UNVERIFIED')assert.notEqual(row[8],'—',row[0]);
    if(row[9]==='APPROVED-DIFF')assert.notEqual(row[6],'별도 승인 차이 미기록',row[0]);
  }
});

test('U02 skill ring derives the full modified window through checkpoint restoration',async()=>{
 const [{prepareLevel,BOSS_GAP},{createProductBattleContent},{createCampaignSession,restoreCampaignSession},{newCampaignDisplay,syncCampaignView}]=await Promise.all([
   import('../../assets/core.js'),import('../../assets/battle/product.js'),
   import('../../assets/battle/campaign-session.js'),import('../../assets/battle/campaign-view.js'),
 ]);
 const content=await createProductBattleContent(),level=prepareLevel(3,1);
 const make=supports=>createCampaignSession({content,level,runId:'skill-ring',biome:'desert',bossGap:BOSS_GAP,
   start:100,fire:1,hero:{id:'mungchi',lv:2,charge:100},supports});
 const regular=make([]), boosted=make([{id:'newt',lv:6}]);
 for(const b of [regular,boosted])b.step({skill:true});
 assert.equal(regular.heroActiveDuration(),5);
 const duration=boosted.heroActiveDuration();
 assert.ok(duration>5&&duration<10,duration);
 for(let i=0;i<120;i++)boosted.step({dir:0});
 const cp=boosted.checkpoint(),restored=restoreCampaignSession({content,checkpoint:JSON.parse(JSON.stringify(cp))});
 assert.deepEqual(restored.checkpoint(),cp);
 for(const b of [boosted,restored]){
   const screen=newCampaignDisplay(level,{hero:{id:'mungchi',lv:2}});
   syncCampaignView(screen,b);
   assert.ok(screen.hero.act>0&&screen.hero.act<duration);
   assert.ok(Math.abs(screen.hero.T-duration)<1e-9,screen.hero);
   assert.ok(screen.hero.act/screen.hero.T<0.85);
 }
});

test('U02 F04-14/15 generated hidden wall stays hidden in the live view and JSON continuation',async()=>{
 const [{prepareLevel,BOSS_GAP},{biomeOf},{createProductBattleContent},{createCampaignSession,restoreCampaignSession},{newCampaignDisplay,syncCampaignView}]=await Promise.all([
   import('../../assets/core.js'),import('../../assets/roster.js'),import('../../assets/battle/product.js'),
   import('../../assets/battle/campaign-session.js'),import('../../assets/battle/campaign-view.js'),
 ]);
 const content=await createProductBattleContent(),level=prepareLevel(27,2),prop=level.props.find(x=>x.hide===true);
 assert.ok(prop);
 const run=createCampaignSession({content,level,runId:'hidden-wall',biome:biomeOf(27).id,bossGap:BOSS_GAP,start:9999,fire:25});
 function look(b){
   const screen=newCampaignDisplay(level);syncCampaignView(screen,b);
   const q=screen.props.find(x=>x.z===prop.z&&x.kind===prop.kind);
   return [q,q?.z-screen.squad.z];
 }
 let observed=false;
 for(let i=0;i<2000;i++){
   const [p,d]=look(run);
   if(p&&d>45){
     assert.equal(p.hp,372);
     assert.equal(p.hide,true);
     const cp=run.checkpoint();const next=restoreCampaignSession({content,checkpoint:JSON.parse(JSON.stringify(cp))});
     assert.equal(look(next)[0]?.hide,true);
     assert.deepEqual(next.checkpoint(),cp);
     observed=true;break;
   }
   run.step({dir:0});
 }
 assert.ok(observed,'real BR prop admitted before reaching the reveal distance');
});
