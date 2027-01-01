import assert from 'node:assert/strict';
import test from 'node:test';
import {matrixHDSource} from '../../assets/pix/matrix.js';
import {hdSheetSource} from '../../assets/pix/atlas.js';
import {createBG3PilotSource} from '../../testlab/bg3.js';
import runner from '../../testlab/bg3-candidates/p01-runner.mjs';
import brute from '../../testlab/bg3-candidates/p01-brute.mjs';
import shield from '../../testlab/bg3-candidates/p02-shield.mjs';
import ice from '../../testlab/bg3-candidates/p02-ice.mjs';
const candidate={runner,brute,bt_foe_shield:shield,bt_foe_ice:ice};
test('BG3-05 retains four gaits plus the two contact/death-source slots', () => {
  for (const [name, art] of Object.entries(candidate)) {
    const source=matrixHDSource(art);
    assert.equal(hdSheetSource(name,source),source);
    assert.equal(source.s,3);
    assert.equal(source.frames.length,name==='brute'?4:6);
    assert.ok(source.frames.every(f=>JSON.stringify(f.slice(2))===(name==='brute'?'[90,99,45,96]':'[42,45,21,42]')));
    assert.equal(new Set(art.frames.map(rows=>rows.join(''))).size,source.frames.length);
    assert.ok(art.frames.every(rows=>rows[0].match(/^\.+$/)&&rows.at(-1).match(/^\.+$/)));
  }
});
test('BG3-05 is opt-in only; no mixed assets on the baseline', () => {
  assert.deepEqual(createBG3PilotSource().names(),['soldier']);
  assert.deepEqual(createBG3PilotSource(candidate).names(),['soldier','runner','brute','bt_foe_shield','bt_foe_ice']);
});
test('rectangular matrices independently validate both axes', () => {
  assert.throws(()=>matrixHDSource({...runner,height:44}));
  assert.throws(()=>matrixHDSource({...runner,anchor:[21,45]}));
  assert.throws(()=>matrixHDSource({...runner,anchor:[42,42]}));
});

test('Rejected grunt stays off the candidate atlas', () => {
  assert.equal(createBG3PilotSource(candidate).get('grunt'),null);
});

test('product spit exposes its actual pending hit, renders on the matching foe, and restores in flight',async()=>{
  const {createProductBattleContent}=await import('../../assets/battle/product.js');
  const {createBattle,restoreBattle}=await import('../../assets/battle/runtime.js');
  const {newCampaignDisplay,syncCampaignView}=await import('../../assets/battle/campaign-view.js');
  const content=await createProductBattleContent();
  const config={runId:'spit-vfx',seed:7,squad:'bsquad:main',
    stage:{speed:8,rows:[],props:[],foes:[{def:'bfoe:spit',x:0,z:13,hp:5000,attack:10}],window:{ahead:96,back:4}},
    mode:{win:'boss',kind:'campaign',level:5,spitLead:true,growthV3:30},initial:{troops:30},loadout:{specials:[],facilities:[],specialCap:4}};
  const bt=createBattle({config,content});
  bt.step({});
  const before=bt.digest();
  const screen=newCampaignDisplay({L:5,speed:8,rows:[]});
  syncCampaignView(screen,bt);
  const [shot]=screen.spits,[foe]=screen.foes;
  assert.equal(shot.sourceId,foe.id);
  assert.equal(shot.sz,13); // station still controls collision and targeting
  assert.ok(Math.abs(shot.z - (screen.squad.z+7.2))<1e-8);
  assert.equal(shot.x,0);
  assert.equal(shot.r,1.2);
  assert.equal(foe.spitAge,0);
  assert.ok(Math.abs(shot.T-.9)<1e-8);
  assert.equal(bt.digest(),before);
  const restored=restoreBattle({checkpoint:bt.checkpoint(),content});
  assert.deepEqual(restored.view().spitFlights,bt.view().spitFlights);
  for(let i=0;i<60;i++){bt.step({});restored.step({});}
  assert.equal(bt.digest(),restored.digest());
  syncCampaignView(screen,bt);
  assert.equal(screen.spits.length,0);
  assert.equal(screen.foes[0].spitAge,undefined);
  assert.ok(bt.view().losses.spit>0);
  // A pre-feature checkpoint has no flag; it stays on the old fixed-current-position rule after restore.
  const legacy=createBattle({config:{...config,mode:{win:'boss',kind:'campaign',level:5}},content});
  const old=restoreBattle({checkpoint:legacy.checkpoint(),content});
  old.step({});
  assert.ok(Math.abs(old.view().spitFlights[0].z-old.view().squad.z)<1e-8);
  const dodge=createBattle({config,content});dodge.step({});
  const fixed=dodge.view().spitFlights[0];
  for(let i=0;i<57;i++){
    dodge.step({tx:4});
    if(i<25) assert.equal(dodge.view().spitFlights[0]?.z,fixed.z);
  }
  assert.equal(dodge.view().losses.spit??0,0);
});

test('spit only starts a point attack in front; its committed impact survives crossing',async()=>{const {createProductBattleContent}=await import('../../assets/battle/product.js');const {createL2Session}=await import('../../assets/battle/l2/engine.js');const {unitSpec}=await import('../ar-cd-e01/fixtures.mjs');const content=await createProductBattleContent(),ability='l2ability:c-spit';function session(z,vz=0,frontOnly=true){const l2=createL2Session({catalog:content.l2,affinity:content.affinity,seed:7});const target=l2.spawn(unitSpec({label:'squad',team:'ally',x:0,z,hp:1000,maxHp:1000,abilities:[]}));const source=l2.spawn(unitSpec({label:'foe',team:'enemy',x:0,z:4,abilities:[{ability,auto:true}]}));const lead={id:target,ability,vz,scale:.3,frontOnly};l2.step(lead);return {l2,target,source,lead};}const old=session(5,0,false);assert.equal(old.l2.pendingFixedImpacts(ability).length,1);for(const z of [4,4.1,5]){const {l2,source}=session(z);assert.equal(l2.pendingFixedImpacts(ability).length,0,'rear/equal center '+z);assert.equal(l2.slots(source)[0].next,0);}const far=session(1,1);const [pending]=far.l2.pendingFixedImpacts(ability);assert.ok(Math.abs(pending.z-1.9)<1e-8);far.l2.move(far.target,0,5);const next=far.l2.slots(far.source)[0].next;for(let i=0;i<40;i++){far.l2.step(far.lead);assert.deepEqual(far.l2.pendingFixedImpacts(ability),[pending]);}for(let i=40;i<165;i++)far.l2.step(far.lead);assert.equal(far.l2.pendingFixedImpacts(ability).length,0);assert.equal(far.l2.slots(far.source)[0].next,next);const near=session(3.8,1);assert.equal(near.l2.pendingFixedImpacts(ability)[0].z,4);});
test('campaign, endless and legacy product sessions suppress new rear spit but keep the first impact',async()=>{const {createProductBattleContent}=await import('../../assets/battle/product.js');const {createBattle,restoreBattle}=await import('../../assets/battle/runtime.js');const content=await createProductBattleContent();const modes=[{win:'boss',kind:'campaign',level:5,spitLead:true},{win:'none',kind:'endless',spitLead:true},{win:'boss',kind:'campaign',level:5}];for(const mode of modes){const config={runId:'spit-front-only-'+mode.kind,seed:7,squad:'bsquad:main',stage:{speed:1,rows:[],props:[],foes:[{def:'bfoe:spit',x:4,z:-1,hp:5000,attack:10},{def:'bfoe:spit',x:4,z:.5,hp:5000,attack:10}],window:{ahead:96,back:4}},mode,initial:{troops:30},loadout:{specials:[],facilities:[],specialCap:4}};const bt=createBattle({config,content});bt.step({});assert.equal(bt.view().bodies.filter(b=>b.team==='enemy').length,2);const first=bt.view().spitFlights;assert.equal(first.length,1);assert.equal(first[0].oz,.5);assert.ok(Math.abs(first[0].z-(mode.spitLead?.5:bt.view().squad.z))<1e-8);const restored=restoreBattle({content,checkpoint:bt.checkpoint()});for(let i=0;i<40;i++){bt.step({});restored.step({});}assert.ok(bt.view().squad.z>.5);assert.deepEqual(bt.view().spitFlights,first);assert.equal(bt.digest(),restored.digest());for(let i=40;i<165;i++){bt.step({});restored.step({});}assert.equal(bt.view().spitFlights.length,0);assert.equal(bt.view().bodies.filter(b=>b.team==='enemy').length,2);assert.equal(bt.digest(),restored.digest());}});

// Product BR, not a renderer mock: mobile allied shot admission and exactly-one
// explosion cue, with ordinary contact/cull and checkpoint restores excluded.
const qaContent = async()=> (await import('../../assets/battle/product.js')).createProductBattleContent();
async function qaBattle(content,{foes=[],props=[],hero='bhero:mungchi',specials=[],mode={win:'none',kind:'endless'},speed=0}={}){
  const {createBattle}=await import('../../assets/battle/runtime.js');
  return createBattle({content,config:{runId:'ally-front-vfx',seed:7,squad:'bsquad:main',
    stage:{speed,rows:[],props,foes,window:{ahead:96,back:8}},mode,initial:{troops:100},
    loadout:{hero,specials,facilities:[],specialCap:4}}});
}
test('allied directed projectiles choose the front, not the closer rear enemy',async()=>{
  const content=await qaContent(),rear={def:'bfoe:spit',x:4,z:-2,hp:5000,speed:0},front={...rear,z:12};
  for(const mode of [{win:'boss',kind:'campaign',level:5},{win:'none',kind:'endless'}])
  for(const hero of ['mungchi','bori','nabi','cat','eutteum']){
    for(const foes of [[rear],[rear,front]]){
      const bt=await qaBattle(content,{foes,hero:'bhero:'+hero,specials:['bspecial:sniper','bspecial:rocket'],mode});
      bt.step({});
      const shots=bt.view().projectiles.filter(o=>o.team==='ally'&&o.source!=='body');
      assert.ok(shots.every(o=>o.dz>0),hero+' '+mode.kind);
      assert.equal(shots.length,foes.length===1?0:3,hero+' '+mode.kind);
    }
  }
});
test('drum and bomb explosions bridge real kills and contact, without replay on restore',async()=>{
  const content=await qaContent(),{newCampaignDisplay,syncCampaignView}=await import('../../assets/battle/campaign-view.js');
  const {restoreBattle}=await import('../../assets/battle/runtime.js');
  for(const def of ['bprop:drum','bprop:roll','bfoe:bomb','bfoe:cart','bfoe:rolling-drum'])
  for(const z of [0,12]){
    const o={def,x:0,z,hp:z===0?100000:1,speed:0},bt=await qaBattle(content,{[def.startsWith('bprop:')?'props':'foes']:[o]});
    const s=newCampaignDisplay({L:1,rows:[],speed:0});
    const session={...bt,rewardInfo:()=>null};
    syncCampaignView(s,session);
    let count=0;
    for(let i=0;i<80;i++){
      bt.step({});syncCampaignView(s,session,{events:true});
      const blast=s.ev.filter(e=>e.t==='blast'||e.t==='bomb');
      if(!blast.length)continue;
      count+=blast.length;
      const c=bt.cues().find(c=>c.def===def&&['contact','kill'].includes(c.kind));
      assert.ok(c);assert.equal(blast[0].x,c.x);assert.equal(blast[0].z,c.z);
      assert.equal(blast[0].t,def==='bfoe:bomb'?'bomb':'blast');
      syncCampaignView(s,session,{events:true});
      assert.equal(s.ev.some(e=>e.t==='blast'||e.t==='bomb'),false);
      const restored=restoreBattle({content,checkpoint:bt.checkpoint()});
      const restoredScreen=syncCampaignView(newCampaignDisplay({L:1,rows:[],speed:0}),{...restored,rewardInfo:()=>null},{events:false});
      assert.equal(restoredScreen.ev.some(e=>e.t==='blast'||e.t==='bomb'),false);
    }
    assert.equal(count,1,def+' '+z);
  }
  const passed=await qaBattle(content,{foes:[{def:'bfoe:bomb',x:4,z:-7.9,hp:100000,speed:6}],props:[{def:'bprop:roll',x:4,z:-7.9,hp:100000}]});
  const s=newCampaignDisplay({L:1,rows:[],speed:0}),session={...passed,rewardInfo:()=>null};
  syncCampaignView(s,session);
  for(let i=0;i<40;i++){passed.step({});syncCampaignView(s,session,{events:true});assert.equal(s.ev.some(e=>e.t==='blast'||e.t==='bomb'),false);}
  assert.equal(passed.view().foes.length+passed.view().field.props.length,0);
});
test('runner and cart actual movement speeds stand out, authored zero speed is preserved',async()=>{
  const content=await qaContent();
  const foes=['grunt','runner','cart'].map((key,i)=>({def:'bfoe:'+key,x:i-1,z:70,hp:50000}));
  foes.push({def:'bfoe:cart',x:3,z:80,hp:50000,speed:0});
  const bt=await qaBattle(content,{foes});
  for(let i=0;i<60;i++)bt.step({});
  const by=(def,x)=>bt.view().foes.find(o=>o.def==='bfoe:'+def&&(x===undefined||o.x===x));
  assert.ok(Math.abs(70-by('grunt').z-2.56)<1e-6);
  assert.ok(Math.abs(70-by('runner').z-5.58)<1e-6);
  assert.ok(Math.abs(70-by('cart',1).z-4)<1e-6);
  assert.equal(by('cart',3).z,80);
});

test('cart and heavy bomber tuning preserves authored map pacing and raises only bomb HP',async()=>{
  const content=await qaContent(),{projectCampaignStage}=await import('../../assets/battle/campaign-session.js');
  const level={speed:5,arenaZ:100,rows:[],props:[],foes:[
    {kind:'grunt',elite:'cart',x:0,z:20,spd:3.2,hp:100},
    {kind:'runner',elite:'bomb',x:1,z:21,spd:4.4,hp:120},
    {kind:'grunt',elite:'bomb',x:2,z:22,spd:0,hp:80},
    {kind:'runner',elite:'bomb',x:3,z:23,spd:6.6,hp:120},
    {kind:'grunt',x:4,z:24,spd:3.2,hp:100}
  ]};
  const {stage}=projectCampaignStage(content,level);
  assert.deepEqual(stage.foes.map(f=>[Math.round(f.speed*100)/100,f.hp]),[[4,100],[3.5,150],[0,100],[5.25,150],[3.2,100]]);
  const bomber=content.battle.require('bfoe','bfoe:bomb').data;
  assert.equal(bomber.hp,45);assert.ok(Math.abs(bomber.speed*bomber.moveScale-2.8)<1e-8);
  assert.ok(Math.abs(bomber.speed*bomber.moveScale*bomber.steer.rush.mul-4.48)<1e-8);
});

test('toxic zombie warning, harmful puddle and expiry follow the actual BR queue, including restore',async()=>{
  const {launchLab,labContent}=await import('../../testlab/encounter.js');
  const {syncCampaignView,newCampaignDisplay}=await import('../../assets/battle/campaign-view.js');
  const {restoreCampaignSession}=await import('../../assets/battle/campaign-session.js');
  const {hitShapes}=await import('../../assets/core.js');
  const opts={scenario:'foe',level:40,foe:'toxic',foeCount:5,troops:80,fire:5};
  const {session,screen,level}=launchLab(labContent,opts);
  let warning=false,active=false,expired=false,checkedRestore=false;const seen=new Set();
  for(let i=0;i<250&&!session.result();i++){
    session.step({tx:0});const v=session.view(),digest=session.checkpoint();
    syncCampaignView(screen,session,{events:true});
    assert.deepEqual(session.checkpoint(),digest,'presentation cannot change checkpoint');
    const areas=v.toxicZones??[];
    assert.equal(screen.pools.length,areas.length);
    for(const a of areas){
      const p=screen.pools.find(x=>x.id===a.id);assert.ok(p);
      assert.equal(p.radius,1.5);assert.equal(p.x,a.x);assert.equal(p.z,a.z);
      assert.ok(Math.abs(p.T-.8)<1e-9);assert.ok(Math.abs(a.until-a.from-2)<1e-9);
      assert.equal(p.t,Math.max(0,a.from-v.t));assert.equal(p.life,Math.max(0,a.until-v.t));
      const cue=screen.ev.filter(e=>e.t==='pool'&&e.x===a.x&&e.z===a.z);
      assert.equal(cue.length,seen.has(a.id)?0:1);seen.add(a.id);
      if(p.t>0)warning=true;else {
        active=true;assert.ok(hitShapes(screen).some(h=>h.k==='pool'&&h.x0===a.x-a.radius&&h.x1===a.x+a.radius&&h.z0===a.z-a.radius&&h.z1===a.z+a.radius));
      }
    }
    if(warning&&active&&!areas.length)expired=true;
    if(active&&!checkedRestore&&areas.length){
      const restored=restoreCampaignSession({content:labContent,checkpoint:session.checkpoint()});
      const fresh=newCampaignDisplay(level);syncCampaignView(fresh,restored);
      assert.deepEqual(fresh.pools,screen.pools);assert.ok(!fresh.ev.some(e=>e.t==='pool'));
      checkedRestore=true;
    }
  }
  assert.ok(warning&&active&&expired&&checkedRestore);assert.ok(seen.size>=1);assert.ok(session.view().losses.toxin>0);
});

test('BR toxic warning and active outline project the actual world radius, with or without art',async()=>{
  const {drawBattleToxicPool,lensOpt}=await import('../../assets/render.js');
  const {makeView,fitView,project,P}=await import('../../assets/view.js');
  const {ROAD}=await import('../../assets/core.js');
  function canvas(){
    let path=[],state=[];const strokes=[],fills=[],clips=[],pixels=[];
    const ctx={globalAlpha:1,fillStyle:'before',strokeStyle:'before',lineWidth:2,
      save(){state.push({globalAlpha:this.globalAlpha,fillStyle:this.fillStyle,strokeStyle:this.strokeStyle,lineWidth:this.lineWidth});},
      restore(){Object.assign(this,state.pop());},beginPath(){path=[];},moveTo(x,y){path=[[x,y]];},lineTo(x,y){path.push([x,y]);},closePath(){},
      fill(){fills.push({points:path.slice(),style:this.fillStyle,alpha:this.globalAlpha});},
      stroke(){strokes.push({points:path.slice(),style:this.strokeStyle,alpha:this.globalAlpha,width:this.lineWidth});},
      clip(){clips.push(path.slice());},fillRect(x,y,w,h){pixels.push([x,y,w,h]);}};
    return {ctx,strokes,fills,clips,pixels,state};
  }
  const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-7);
  for(const [w,h] of [[390,844],[320,568],[360,640]])for(const dolly of [0,1])
  for(const x of [-3,0,3])for(const dz of [-1,0,5,25,60])for(const phase of ['warning','active'])for(const art of [false,true]){
    const view=makeView(),opt=lensOpt(w,h,dolly);if(!art)opt.far=150;
    fitView(view,w,h,ROAD,dolly,opt);view.camX=.2;view.camZ=100-view.back;view.shakeX=1;view.shakeY=-1;
    const pl={id:17,x,z:100+dz,radius:1.5,T:.8,t:phase==='warning'?.4:0,life:2,brToxic:true,hit:false};
    const c=canvas(),texture=[];
    drawBattleToxicPool(c.ctx,view,pl,.1,0,{has:key=>art&&key==='zone-poison',fill(_ctx,...args){texture.push(args);}});
    assert.equal(c.strokes.length,1);const rim=c.strokes[0],pts=rim.points;
    assert.equal(rim.alpha,1);assert.equal(rim.width,1);
    for(let i=0;i<4;i++){const a=i*Math.PI/2;assert.ok(project(view,pl.x+pl.radius*Math.cos(a),.02,pl.z+pl.radius*Math.sin(a)));close(pts[i*10][0],P.x);close(pts[i*10][1],P.y);}
    if(phase==='warning'){
      assert.equal(c.fills.length,1);assert.equal(c.clips.length,0);assert.equal(texture.length,0);
      assert.ok(project(view,pl.x+pl.radius*.5,.02,pl.z));close(c.fills[0].points[0][0],P.x);close(c.fills[0].points[0][1],P.y);
    }else{
      assert.equal(c.fills.length,3);assert.deepEqual(c.fills[0].points,pts);assert.equal(c.pixels.length,9);
      assert.equal(c.clips.length,art?1:0);assert.equal(texture.length,art?1:0);
      if(art){assert.deepEqual(c.clips[0],pts);assert.equal(texture[0][0],'zone-poison');const ys=pts.map(p=>p[1]);close(texture[0][4],Math.max(...ys)-Math.min(...ys));}
    }
    assert.equal(c.ctx.globalAlpha,1);assert.equal(c.ctx.strokeStyle,'before');assert.equal(c.state.length,0);
    if(phase==='active'){
      const f1=canvas(),f2=canvas(),artNone={has:()=>false};
      drawBattleToxicPool(f1.ctx,view,pl,.1,0,artNone,true);drawBattleToxicPool(f2.ctx,view,pl,.8,0,artNone,true);
      assert.deepEqual(f1.pixels,f2.pixels,'reduced toxic bubbles stay visible and stationary');
      assert.deepEqual(f1.strokes,f2.strokes,'reduced toxic outline remains stable');
    }
  }
});

test('fire zombie trail and death use the exact hostile pulse areas, separate from allied flame',async()=>{
  const {launchLab,labContent}=await import('../../testlab/encounter.js');
  const {syncCampaignView,newCampaignDisplay}=await import('../../assets/battle/campaign-view.js');
  const {restoreBattle}=await import('../../assets/battle/runtime.js');
  const {restoreCampaignSession}=await import('../../assets/battle/campaign-session.js');
  const {hitShapes}=await import('../../assets/core.js');
  const content=await qaContent();
  const trail=await qaBattle(content,{foes:[{def:'bfoe:firez',x:0,z:1.5,hp:50000,speed:0,attack:10}]});
  const level={L:60,speed:0,rows:[]},trailScreen=newCampaignDisplay(level);
  const death=launchLab(labContent,{scenario:'foe',level:60,foe:'firez',foeCount:5,troops:80,fire:5});
  for(const [kind,session,screen,map,restore,radius,delay,span] of [
    ['fire-trail',trail,trailScreen,level,()=>restoreBattle({content,checkpoint:trail.checkpoint()}),.8,.1,1.5],
    ['fire-death',death.session,death.screen,death.level,()=>restoreCampaignSession({content:labContent,checkpoint:death.session.checkpoint()}),1.2,.2,2],
  ]){
    const seen=new Map();let warning=false,active=false,expired=false,restored=false;
    for(let i=0;i<350&&!session.result();i++){
      session.step({tx:0});const v=session.view(),digest=session.checkpoint();
      syncCampaignView(screen,session,{events:true});
      assert.deepEqual(session.checkpoint(),digest);
      assert.deepEqual(screen.enemyFireZones,v.enemyFireZones??[]);
      assert.equal(screen.battleFlameZones.length,0);
      assert.ok(!screen.ev.some(e=>e.t==='flame'),'no allied bottle animation');
      const areas=screen.enemyFireZones.filter(a=>a.kind===kind);
      for(const a of areas){
        assert.equal(a.radius,radius);assert.equal(a.warning,delay);assert.ok(Math.abs(a.until-a.from-span)<1e-8);
        const prev=seen.get(a.id);if(prev)assert.deepEqual(a,prev);else seen.set(a.id,a);
        if(v.t<a.from)warning=true;
        else if(v.t<=a.until){active=true;assert.ok(hitShapes(screen).some(h=>h.k==='fire'&&h.ell&&h.x0===a.x-radius&&h.x1===a.x+radius&&h.z0===a.z-radius&&h.z1===a.z+radius));}
      }
      if([...seen.values()].some(a=>a.until<v.t&&!areas.some(b=>b.id===a.id)))expired=true;
      if(active&&!restored&&areas.length){
        const copy=restore(),fresh=newCampaignDisplay(map);syncCampaignView(fresh,copy);
        assert.deepEqual(fresh.enemyFireZones,screen.enemyFireZones);
        assert.equal(fresh.ev.length,0);restored=true;
      }
    }
    assert.ok(warning&&active&&expired&&restored,kind);
    assert.ok(session.view().losses.fire>0,kind);
  }
});

test('hostile fire shows true warning and active world circle even in low quality',async()=>{
  const {drawBattleEnemyFire,drawBattleAllyFire,lensOpt}=await import('../../assets/render.js');
  const {makeView,fitView,project,P}=await import('../../assets/view.js');
  const {ROAD}=await import('../../assets/core.js');
  for(const [w,h] of [[320,568],[360,640],[390,844]])for(const kind of ['fire-trail','fire-death'])for(const reduce of [false,true]){
    const radius=kind==='fire-death'?1.2:.8;
    const view=makeView();fitView(view,w,h,ROAD,0,lensOpt(w,h,0));view.camX=.2;view.camZ=100-view.back;
    const area={id:42,x:1,z:104,radius,kind,from:1,until:3,warning:.2};
    const draws=[],pixels=[];let path=[],saved=0;
    const ctx={save(){saved++;},restore(){saved--;},beginPath(){path=[];},moveTo(x,y){path=[[x,y]];},lineTo(x,y){path.push([x,y]);},closePath(){},fill(){draws.push({k:'fill',path:[...path],color:this.fillStyle,alpha:this.globalAlpha});},stroke(){draws.push({k:'stroke',path:[...path],color:this.strokeStyle});},fillRect(...a){pixels.push([...a,this.fillStyle]);}};
    for(const t of [.9,1,2.9,3.1]){
      draws.length=pixels.length=0;drawBattleEnemyFire(ctx,view,area,t,reduce);assert.equal(saved,0);
      if(t>area.until){assert.equal(draws.length,0);assert.equal(pixels.length,0);continue;}
      const rim=draws.find(d=>d.k==='stroke');assert.equal(rim.path.length,40);
      assert.ok(['#FF7347','#FF5A36'].includes(rim.color));
      const teeth=draws.filter(d=>d.k==='fill'&&d.color==='#35141C');assert.equal(teeth.length,8);assert.ok(teeth.every(d=>d.path.length===3));
      for(let i=0;i<4;i++){const a=i*Math.PI/2;assert.ok(project(view,area.x+radius*Math.cos(a),.02,area.z+radius*Math.sin(a)));assert.ok(Math.abs(rim.path[i*10][0]-P.x)<1e-7);assert.ok(Math.abs(rim.path[i*10][1]-P.y)<1e-7);}
      if(t<area.from)assert.equal(pixels.length,0);else {assert.ok(pixels.length>20&&pixels.length<800);assert.equal(draws[0].color,kind==='fire-death'?'#61291C':'#AA2B1D');}
      if(t>=area.from)assert.ok(pixels.some(p=>p[4]==='#FFE384'));
    }
    // Both visual states use the exact same real radius; friendly art remains
    // visible even when optional VFX/motion is reduced.
    draws.length=pixels.length=0;drawBattleAllyFire(ctx,view,area,.9,reduce);assert.equal(draws.length,0);
    drawBattleAllyFire(ctx,view,area,1,reduce);assert.equal(saved,0);
    assert.equal(draws.find(d=>d.k==='stroke').color,'#FFF0BA');
    assert.equal(draws[0].color,'#20575C');assert.ok(!draws.some(d=>d.color==='#35141C'));
    assert.equal(draws.find(d=>d.k==='stroke').path.length,40);
    assert.ok(pixels.length>20&&pixels.length<600);assert.ok(pixels.some(p=>p[4]==='#FFF3B6'));
    const first=JSON.stringify({draws,pixels});
    draws.length=pixels.length=0;drawBattleAllyFire(ctx,view,area,1.4,reduce);
    assert.equal(reduce,JSON.stringify({draws,pixels})===first,'reduced flames are still visible but stable');
    draws.length=pixels.length=0;drawBattleAllyFire(ctx,view,area,3.1,reduce);assert.equal(draws.length,0);assert.equal(pixels.length,0);
  }
});

test('lava crust and molten pockets stay inside the real projected rectangle; reduced motion is stable',async()=>{
  const {drawBattleLavaFloor,lensOpt}=await import('../../assets/render.js');
  const {makeView,fitView,project,P}=await import('../../assets/view.js');
  const {ROAD}=await import('../../assets/core.js');
  for(const width of [320,390]){
    const view=makeView();fitView(view,width,844,ROAD,0,lensOpt(width,844,0));view.camZ=100-view.back;
    const zone={id:3,x:0,z:105,w:4.8,len:5,t:9};
    const bounds=[];
    for(const [x,z] of [[zone.x-zone.w/2,zone.z-zone.len/2],[zone.x+zone.w/2,zone.z-zone.len/2],[zone.x-zone.w/2,zone.z+zone.len/2],[zone.x+zone.w/2,zone.z+zone.len/2]]){assert.ok(project(view,x,.02,z));bounds.push([P.x,P.y]);}
    const xs=bounds.map(a=>a[0]),ys=bounds.map(a=>a[1]);
    let pixels=[],saved=0;
    const ctx={save(){saved++;},restore(){saved--;},fillRect(x,y,w,h){pixels.push([x,y,w,h,this.fillStyle,this.globalAlpha]);}};
    drawBattleLavaFloor(ctx,view,zone,1,true);
    assert.equal(saved,0); assert.ok(pixels.length>100);
    assert.ok(pixels.some(p=>p[4]==='#B63216'));assert.ok(pixels.some(p=>p[4]==='#FFAC43'));
    assert.ok(pixels.some(p=>p[4]==='#FFBF41'));assert.ok(pixels.some(p=>['#3B2219','#4D2C1E'].includes(p[4])));
    for(const [x,y,w,h] of pixels){
      assert.ok(x>=Math.floor(Math.min(...xs))-1&&x+w<=Math.ceil(Math.max(...xs))+1);
      assert.ok(y>=Math.floor(Math.min(...ys))-1&&y+h<=Math.ceil(Math.max(...ys))+1);
    }
    const first=JSON.stringify(pixels);pixels=[];drawBattleLavaFloor(ctx,view,zone,1.8,true);assert.equal(JSON.stringify(pixels),first);
    pixels=[];drawBattleLavaFloor(ctx,view,zone,1.8,false);assert.notEqual(JSON.stringify(pixels),first);
    const geometry=()=>pixels.map(p=>p.slice(0,4));
    const flowing=geometry();
    pixels=[];drawBattleLavaFloor(ctx,view,zone,2.2,false);
    assert.notDeepEqual(geometry(),flowing,'the crust moves even ignoring color and opacity');
    pixels=[];drawBattleLavaFloor(ctx,view,{...zone,t:0},1,true);assert.equal(pixels.length,0);
  }
});

test('cannon warning, flight and actual impact use the same committed tile; stopping is hit, moving sideways evades',async()=>{
  const {createProductBattleContent}=await import('../../assets/battle/product.js');
  const {createBattle,restoreBattle}=await import('../../assets/battle/runtime.js');
  const {newCampaignDisplay,syncCampaignView}=await import('../../assets/battle/campaign-view.js');
  const content=await createProductBattleContent();
  const config={runId:'cannon-qa',seed:7,squad:'bsquad:main',
    stage:{speed:8,rows:[],props:[],foes:[{def:'bfoe:cannon',x:0,z:23,hp:500000,attack:3}],window:{ahead:96,back:8}},
    mode:{win:'boss',kind:'campaign',level:5,spitLead:true},initial:{troops:30},
    loadout:{specials:[],facilities:[],specialCap:4}};
  for(const evade of [false,true]){
    const bt=createBattle({config,content}),screen=newCampaignDisplay({L:5,speed:8,rows:[]});
    syncCampaignView(screen,bt);
    bt.step({});syncCampaignView(screen,bt,{events:true});
    const [shot]=bt.view().cannonFlights;
    assert.ok(shot);assert.ok(Math.abs(shot.z-(bt.view().squad.z+8*1.2))<1e-8);
    assert.equal(shot.radius,2);assert.equal(screen.spits.filter(s=>s.shell).length,1);
    assert.equal(screen.ev.filter(e=>e.t==='foeCannonFire').length,1);
    const restored=restoreBattle({checkpoint:bt.checkpoint(),content});
    assert.deepEqual(restored.view().cannonFlights,bt.view().cannonFlights);
    const restoredScreen=newCampaignDisplay({L:5,speed:8,rows:[]});
    syncCampaignView(restoredScreen,restored,{events:false});
    assert.ok(!restoredScreen.ev.some(e=>e.t==='foeCannonFire'));
    let impact;
    for(let i=0;i<75;i++){
      const input=evade?{tx:4}:{};
      bt.step(input);restored.step(input);
      syncCampaignView(screen,bt,{events:true});
      if(bt.view().cannonFlights.length)assert.equal(bt.view().cannonFlights[0].z,shot.z);
      const cue=screen.ev.find(e=>e.t==='foeCannonImpact');
      if(cue){assert.equal(impact,undefined);impact=cue;}
      assert.equal(bt.digest(),restored.digest());
    }
    assert.ok(impact);assert.equal(impact.x,shot.x);assert.equal(impact.z,shot.z);
    assert.equal(impact.hit,!evade);
    assert.equal((bt.view().losses.cannon??0)>0,!evade);
    assert.equal(screen.spits.filter(s=>s.shell).length,0);
  }
});

// The oldest live damage number rises above the newer one. Even ignoring
// colour the glyph bounds cannot overlap (max punched big font height = 18).
test('boss damage numbers have non-overlapping vertical paths at emission cadence',async()=>{
 const {bossDamageY}=await import('../../assets/render.js');
 for(let age=0;age<.5;age+=.01){
   const newer=bossDamageY(100,age),older=bossDamageY(100,age+.5);
   assert.ok(newer-older>=21-1e-9);
 }
});
