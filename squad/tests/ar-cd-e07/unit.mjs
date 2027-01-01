import {test} from 'node:test';
import assert from 'node:assert/strict';
import {prepareLevel, BOSS_GAP} from '../../assets/core.js';
import {biomeOf} from '../../assets/roster.js';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {createCampaignSession,projectCampaignStage,restoreCampaignSession} from '../../assets/battle/campaign-session.js';

const content=await createProductBattleContent();
const launch = (L,cycle=1,alt={}) => createCampaignSession({content,runId:'e07:test:'+L+':'+cycle,
  level:prepareLevel(L,cycle),biome:biomeOf(L).id,bossGap:BOSS_GAP,start:12,...alt});
const tick = (session,n,input={tx:0,skill:true})=>{for(let i=0;i<n&&!session.result();i++)session.step(input);};
const restore = s=>restoreCampaignSession({content,checkpoint:JSON.parse(JSON.stringify(s.checkpoint()))});

test('E07 A: launch projection consumes existing generated campaign, learning and patrol levels',()=>{
  let signature=[];
  for(let cycle=1;cycle<=3;cycle++) for(const L of [1,5,10,30,60]){
    const lv=prepareLevel(L,cycle);
    const kind=['campaign','learning','patrol'][cycle-1];
    const b=launch(L,cycle,{kind});
    const {config}=b.checkpoint().battle;
    assert.equal(config.mode.kind,kind);
    assert.equal(config.mode.arena.hp,lv.bossHp*(kind==='campaign'?c1BossHpMul(L,cycle):1));
    assert.equal(config.stage.rows.length,lv.rows.length);
    assert.equal(config.stage.foes.length,lv.foes.length);
    // Resolved road HP/pace is preserved except the explicitly approved bomber
    // durability/speed and cart speed multipliers at the product boundary.
    const foeKind=f=>f.elite??f.kind;
    const expectedHp=lv.foes.map(f=>f.hp*(foeKind(f)==='bomb'?1.25:1));
    const expectedSpeed=lv.foes.map(f=>f.spd*(foeKind(f)==='cart'?1.25:foeKind(f)==='bomb'?3.5/4.4:1));
    assert.deepEqual(config.stage.foes.map(f=>f.hp).sort((a,b)=>a-b),expectedHp.sort((a,b)=>a-b));
    assert.deepEqual(config.stage.foes.map(f=>f.speed).sort((a,b)=>a-b),expectedSpeed.sort((a,b)=>a-b));
    assert.ok(Object.keys(b.checkpoint().rewards).every(k=>config.stage.props.some(p=>p.rewardKey===k)));
    if(L===30) signature.push(config.mode.arena.hp);
  }
  assert.equal(new Set(signature).size,3);
  assert.equal(launch(1,1,{kind:'attract'}).checkpoint().battle.config.mode.kind,'attract');
});
test('E07 A: actual starting quantity, weapon, fire bonus, specials, charge and ledger survive restore',()=>{
  const opt={start:55,cap:110,weapon:'shotgun',ammo:[{id:'pierce'}],hero:{id:'mungchi',lv:4,charge:35},specials:[{id:'medic',lv:2}]};
  const base=launch(1,1,opt), boosted=launch(1,1,{...opt,fire:4});
  const a=base.checkpoint().battle,b=boosted.checkpoint().battle;
  assert.equal(b.squad.n,55);
  assert.equal(b.squad.ledger.gained,0);
  assert.equal(b.forces.body.weapon,'bweapon:shotgun');
  assert.ok(Math.abs(b.forces.body.atk/a.forces.body.atk-1.2)<1e-12);
  assert.equal(b.forces.hero.charge,35);
  assert.equal(b.squad.sp[0].lv,2);
  const resumed=restore(boosted);
  tick(boosted,320,{tx:-2});tick(resumed,320,{tx:-2});
  assert.deepEqual(boosted.checkpoint(),resumed.checkpoint());
  assert.equal(boosted.abort().ok,true);
  assert.equal(boosted.result().troops.start,55);
  assert.equal(boosted.result().outcome,'aborted');
});
test('E07 A: both real success and loss pass through the Runtime terminal result',()=>{
  const win=launch(1,1,{start:300,fire:5});
  const lv=prepareLevel(1);
  for(let i=0;i<4500&&!win.result();i++) {
    const {z}=win.view().squad;
    const row=lv.rows.find(r=>r.z>=z && r.z-z<16);
    const c=row&&row.cells.reduce((a,b)=>b.v>a.v?b:a);
    win.step({tx:c?(c.x0+c.x1)/2:0});
  }
  assert.equal(win.result()?.outcome,'won');
  assert.equal(win.result()?.troops.start,300);
  const loss=createCampaignSession({content,level:{...lv,rows:[{z:0,cells:[{x0:-5,x1:5,op:'add',v:-50}]}],foes:[],props:[]},
    runId:'loss',biome:'desert',bossGap:BOSS_GAP,start:12});
  tick(loss,4);
  assert.equal(loss.result()?.outcome,'lost');
  assert.equal(loss.result()?.cause,'wipe');
});
test('E07 A: invalid instance config and unknown content do not silently spawn baseline data',()=>{
  assert.throws(()=>launch(1,1,{start:20,cap:10}),/troops and cap/);
  assert.throws(()=>launch(1,1,{specials:[{id:'medic',lv:99}]}),/specialLevels/);
  const lv=prepareLevel(1);
  assert.throws(()=>projectCampaignStage(content,{...lv,foes:[{...lv.foes[0],kind:'unknown'}]}),/unknown/i);
  const c=launch(60,3).checkpoint();
  c.battle.config.stage.foes[0].hp=-1;
  assert.throws(()=>restoreCampaignSession({content,checkpoint:c}),/foes.hp/);
  const wrong=launch(60,3).checkpoint();
  wrong.battle.contentIdentity={};
  assert.throws(()=>restoreCampaignSession({content,checkpoint:wrong}),/content identity/);
});
test('E07 A: recovered real coin/supply crate receipts project settlement without mutating the run',()=>{
  const level=prepareLevel(1), props=[
    {kind:'crate',x0:-2,x1:2,z:4,hp:1,id:91,reward:{type:'coin',v:23}},
    {kind:'crate',x0:-2,x1:2,z:7,hp:1,id:92,reward:{type:'men',v:17}},
    {kind:'cage',x0:-2,x1:2,z:10,hp:1,id:93,reward:{type:'unit',k:'medic'}},
  ];
  const b=createCampaignSession({content,runId:'receipt',level:{...level,speed:0,foes:[],props,rows:[]},biome:'desert',bossGap:BOSS_GAP,start:80});
  assert.equal(b.settlementFacts(),null);
  tick(b,400,{tx:0});
  const online=b.checkpoint().battle;
  assert.equal(online.stats.rewards?.length,3);
  assert.equal(online.squad.n,97);
  assert.equal(online.squad.sp[0].kind,'bspecial:medic');
  const r=restore(b);
  assert.equal(r.abort().ok,true);
  assert.equal(r.settlementFacts()?.crateCoins,23);
  assert.equal(r.settlementFacts()?.kills,0);
  assert.deepEqual(r.settlementFacts()?.unresolved,[]);
  const cp=r.checkpoint();
  assert.deepEqual(r.settlementFacts(),r.settlementFacts());
  assert.deepEqual(r.checkpoint(),cp);
});
test('E07 B4: actual fixed-front and repair plans execute in BR, keeping permanent writers outside',async()=>{
  const {newRaid,buildRaid,RAID}=await import('../../assets/core.js');
  const {createRaidSession}=await import('../../assets/battle/raid-session.js');
  const layout=['barricade','tower','lamp','bell','magazine','infirmary','mg_tower','mortar'].map((id,i)=>({id,level:2,active:i!==7}));
  const launchRaid=fix=>{
    const opt={k:1,c:1,n:120,gun:3,armor:3,fix,fixedFront:!fix,facilities:layout};
    const level=buildRaid(opt.k,opt.c,{fix}), screen=newRaid(opt);
    const b=createRaidSession({content,level,screen,runId:'raid:'+fix,biome:biomeOf(level.L).id,bossGap:BOSS_GAP,armorPerLevel:RAID.armor});
    return {b,screen};
  };
  const {b,screen}=launchRaid(false);
  assert.equal(b.checkpoint,undefined,'fixed raid is not resumable in product');
  assert.equal(b.view().facilities.length,8);
  assert.equal(b.view().facilities.find(f=>f.def==='bfacility:mortar').state,'INACTIVE');
  assert.equal(b.view().facilities.find(f=>f.def==='bfacility:barricade').durMax,156);   // 120 × 1.3(2단계), 병력과 상관없다
  assert.equal(b.view().foes.length,0);
  let emptyBodyFire=false;
  for(let i=0;i<140&&!b.result();i++){
    b.step({tx:0});
    const v=b.view();
    if(!v.foes.length&&v.projectiles.some(p=>p.source==='body'))emptyBodyFire=true;
  }
  assert.ok(emptyBodyFire,'fixed-front defense fires before the first wave');
  assert.equal(b.view().squad.z,0);
  assert.ok(b.view().foes.length>0);
  tick(b,70*60);
  assert.ok(['won','lost'].includes(b.result()?.outcome),JSON.stringify(b.facts()));
  assert.equal(b.result().troops.start,screen.squad.n);
  assert.equal(b.result().facilities.length,8);
  assert.ok(b.result().facilities.some(f=>f.acts>0));
  const repair=launchRaid(true);
  assert.ok(repair.b.view().squad.z===0);
  tick(repair.b,120);
  assert.ok(repair.b.view().squad.z>0);
  assert.equal(repair.b.checkpoint,undefined);
});
test('E07 B1/B2: selected legacy loadout facts reach E06 as one command; run/segment stamps survive JSON',async()=>{
  const {createBattle,restoreBattle}=await import('../../assets/battle/runtime.js');
  const {planEndlessLoadout}=await import('../../assets/battle/endless-loadout.js');
  const make=()=>createBattle({content,config:{runId:'g02',seed:119,squad:'bsquad:main',mode:{win:'none'},initial:{troops:120},
    loadout:{specialCap:4,specials:['bspecial:medic'],specialLevels:{'bspecial:medic':10},facilities:[]},
    stage:{rows:[],props:[],foes:[],speed:0,window:{ahead:120,back:10}}}});
  const b=make(),input={content,facts:{segment:1,weapon:'rifle',weaponLevel:10,ammoLevels:{pierce:5,cure:10},
    specialLevels:{medic:10},enh:{medic:{l:1},rifle:{l:1}},relics:['guard','resonator','pouch','ladder'],scoped:['supply:revive']}};
  const plan=(battle,issued,facts=input.facts)=>planEndlessLoadout({...input,facts,activeMods:battle.checkpoint().mods,issued});
  const first=plan(b,{});
  assert.deepEqual(first.unmapped,['relic:ladder']);
  assert.deepEqual(first.issued,{'spevo2:medic':1,'supply:revive':0,'enh:medic.legend':1,'relic:guard':1});
  assert.equal(b.command(first.command).ok,true);
  const copy=restoreBattle({content,checkpoint:JSON.parse(JSON.stringify(b.checkpoint()))});
  assert.equal(plan(copy,first.issued).command,null);
  const step2=plan(copy,first.issued,{...input.facts,segment:2,ammoLevels:{frost:5}});
  assert.equal(step2.issued['spevo2:medic'],2);
  assert.equal(step2.issued['supply:revive'],0);
  assert.equal(copy.command(step2.command).ok,true);
  const check=copy.checkpoint();
  assert.equal(check.mods.filter(x=>x.src==='supply:revive').length,1);
  assert.ok(!check.mods.some(x=>x.mod.includes('execute')));
  assert.ok(check.mods.some(x=>x.mod.includes('frost')));
});
test('E07 B3: fixed boss reward terms resolve once, in segment order, with independent entropy',async()=>{
  const {recordEndlessBoss}=await import('../../assets/battle/endless-ledger.js');
  const args={runId:'ab',seed:889,segment:1,def:'bboss:desert',grade:'normal',coin:110,parts:4,eggChance:0.45};
  const one=recordEndlessBoss([],args);
  const restored=JSON.parse(JSON.stringify(one));
  assert.deepEqual(restored,recordEndlessBoss([],args));
  assert.equal(recordEndlessBoss(restored,args),restored);
  assert.throws(()=>recordEndlessBoss(restored,{...args,segment:3}),/order/);
  const two=recordEndlessBoss(restored,{...args,segment:2,grade:'super',eggChance:0});
  assert.equal(two.at(-1).parts,4);
  assert.equal(two.reduce((n,x)=>n+x.coin,0),220);
});
test('E07 C: telegraphs consume the declared circle, line and cone geometry; body radius caps at 1.4',async()=>{
  const {telegraphOutline}=await import('../../assets/battle/telegraph-view.js');
  const p=telegraphOutline({shape:'line',x:3,z:8,ox:1,oz:1,dx:0,dz:1,length:7,width:4});
  assert.deepEqual(p,[[-1,1],[-1,8],[3,8],[3,1]]);
  const circle=telegraphOutline({shape:'circle',x:3,z:5,radius:4});
  assert.ok(circle.every(([x,z])=>Math.abs(Math.hypot(x-3,z-5)-4)<1e-10));
  const cone=telegraphOutline({shape:'cone',x:2,z:4,ox:1,oz:4,dx:1,dz:0,radius:5,angle:90});
  assert.deepEqual(cone[0],[1,4]);
  assert.ok(cone.slice(1).every(([x,z])=>x>1&&Math.abs(Math.hypot(x-1,z-4)-5)<1e-10));
  for(const start of [1,10,35,150,1500,9999]){
    const s=launch(1,1,{start});
    const v=s.view();
    assert.equal(v.n,start);assert.ok(v.squad.radius<=1.4);
    assert.ok(v.bodies.some(x=>x.team==='ally'&&x.circles.length>=1));
    assert.throws(()=>{v.bodies[0].circles[0].r=5;},TypeError);
  }
});
test('E07 B3: actual BR boss opens an atomic offer; save, reroll, choice and road transition keep one ledger entry',async()=>{
  const {createEndlessSession}=await import('../../assets/battle/endless-session.js');
  const {buildSegment,segCoins}=await import('../../assets/core.js');
  const seed=222,runId='g02:transition';
  const seg=buildSegment(seed,2,100,0);
  const bProj=projectCampaignStage(content,seg);
  const next={segment:2,ledger:[],issued:{},rewards:bProj.rewards,
    arena:{kind:'enterArena',boss:'bboss:snow',hp:seg.bossHp,dz:20}};
  const stage={rows:[],foes:[],props:[],speed:1,arenaZ:0,window:{ahead:120,back:10}};
  const cfg={squad:'bsquad:main',runId,seed,stage,mode:{win:'none',kind:'endless'},
    initial:{troops:140},loadout:{specialCap:3,specials:[],facilities:[]}};
  const meta={segment:1,ledger:[],issued:{},rewards:{},arena:{kind:'enterArena',boss:'bboss:desert',hp:10,dz:6}};
  const option=n=>({commands:[{kind:'grantTroops',n},{kind:'beginSegment',stage:bProj.stage}],next});
  const policy={
    bossTerms:()=>({grade:'normal',coin:segCoins(1),parts:4,eggChance:0.25}),
    offer:()=>({id:'s1',options:[option(2)]}),
    reroll:()=>({id:'s1',options:[option(4)]}),
  };
  const b=createEndlessSession({content,policy,config:cfg,meta});
  for(let i=0;i<1200&&b.facts().phase!=='offer';i++)b.step({tx:0});
  assert.equal(b.facts().phase,'offer');
  assert.equal(b.mode().ledger.length,1);
  const cp=JSON.parse(JSON.stringify(b.checkpoint())),r=createEndlessSession({content,policy,checkpoint:cp});
  assert.deepEqual(r.mode().ledger,b.mode().ledger);
  const start=r.facts().n;
  assert.equal(r.reroll(),true);
  assert.equal(r.choose(0),true);
  assert.equal(r.facts().phase,'run');assert.equal(r.facts().n,start+4);
  assert.equal(r.mode().segment,2);
  assert.equal(r.mode().ledger.length,1);
  assert.equal(r.choose(0),false);
});
test('E07 product: real G02 generated road, boss, exact existing offer, reload and next segment',async()=>{
  const {newEndless}=await import('../../assets/core.js');
  const {makeEndlessProduct}=await import('../../assets/battle/endless-product.js');
  const {campaignBotInput}=await import('../../assets/battle/campaign-view.js');
  // First admission after C1 L115: trained leader + permanent upgrades; stage 1 offers.
  // This exercises offer/restore/choose, not winning with a hero-less stage 3 stress build.
  const screen=newEndless({seed:531,start:32,fire:10,hero:{id:'mungchi',lv:5},build:2,unl:1,gun:'rifle',ammoOpen:['pierce','rapid','frost']});
  const p=makeEndlessProduct({content,screen,runId:'real-g02'});
  // #375: basic SMG now has large ×1.0 rather than rifle ×1.2. This is a
  // bounded offer/reload integration test, not the old time-to-kill benchmark.
  for(let i=0;i<8000&&p.facts().phase!=='offer'&&!p.session.result();i++)p.step(campaignBotInput(p.screen));
  assert.equal(p.facts().phase,'offer',JSON.stringify(p.facts()));
  assert.equal(p.screen.endless.bosses,1);
  assert.equal(p.screen.bossLedger.length,1);
  assert.ok(p.screen.endless.offer.length>=2);
  // Use a rank card in the generated offer fixture without relying on its randomized deal.
  const offer=structuredClone(p.checkpoint());
  const card={k:'gun',n:2};
  offer.mode.offer.options[0].card=card;
  offer.mode.policy.endless.offer[0]=card;
  const rankCard=makeEndlessProduct({content,checkpoint:offer,runId:'real-g02'});
  const oldRank=rankCard.screen.squad.tier,oldLv=rankCard.screen.endless.bld.gl.rifle;
  assert.equal(rankCard.choose(0),true);
  assert.equal(rankCard.screen.endless.seg,2);
  assert.equal(rankCard.screen.squad.tier,Math.min(4,oldRank+2));
  assert.equal(rankCard.screen.endless.bld.gl.rifle,oldLv);
  const cardSave=rankCard.checkpoint();
  assert.equal(cardSave.battle.mods.find(x=>x.mod==='bmod:endless-weapon-rank').lv,rankCard.screen.squad.tier);
  const rankResume=makeEndlessProduct({content,checkpoint:cardSave,runId:'real-g02'});
  assert.deepEqual(rankResume.checkpoint(),cardSave);
  const restored=makeEndlessProduct({content,checkpoint:JSON.parse(JSON.stringify(p.checkpoint())),runId:'real-g02'});
  assert.deepEqual(restored.screen.endless.offer,p.screen.endless.offer);
  assert.equal(restored.reroll(),true);
  assert.equal(restored.choose(0),true);
  assert.equal(restored.screen.endless.seg,2);
  assert.equal(restored.screen.bossLedger.length,1);
  assert.equal(restored.facts().phase,'run');
  const before=restored.view().squad.z;
  for(let i=0;i<120;i++)restored.step(campaignBotInput(restored.screen));
  assert.ok(restored.view().squad.z>before);
});
test('E07: fourth special is gated by the adopted roster entitlement and persists after restore',async()=>{
  const {createBattle,restoreBattle}=await import('../../assets/battle/runtime.js');
  const b=createBattle({content,config:{runId:'g02-slots',seed:10,squad:'bsquad:main',mode:{win:'none',kind:'endless'},
    initial:{troops:70},loadout:{specialCap:4,startSpecialCap:3,facilities:[],
    specials:['bspecial:medic','bspecial:rocket','bspecial:sniper']},
    stage:{rows:[],props:[],foes:[],speed:0,window:{ahead:120,back:10}}}});
  b.command({kind:'addSpecial',special:'bspecial:flame'});
  assert.equal(b.facts().specials,3);
  assert.equal(b.command({kind:'setSpecialCap',cap:4}).ok,true);
  assert.equal(b.command({kind:'addSpecial',special:'bspecial:flame'}).ok,true);
  const r=restoreBattle({content,checkpoint:JSON.parse(JSON.stringify(b.checkpoint()))});
  assert.equal(r.facts().specials,4);
  assert.equal(r.command({kind:'setSpecialCap',cap:3}).ok,false);
});
test('E07: high-damage gate saturates without walking billions of increments',async()=>{
  const {onPort}=await import('../../assets/battle/field.js');
  const g={l2:1,row:0,cell:0,v:0,acc:0},closed=[];
  const ctx={l2:{setHittable:(id,v)=>closed.push([id,v])},st:{field:{gates:[g]}},stage:{rows:[{cells:[{shot:{per:.5,step:1,cap:10_000_000_000}}]}]}};
  assert.ok(onPort(ctx,{tgt:1,amount:1e12}));
  assert.equal(g.v,10_000_000_000);
  assert.equal(g.acc,0);
  assert.deepEqual(closed,[[1,false]],'a full cell lets later shots through');
});
test('E07: campaign gun/lucky crates claim their combat and coin rewards once across reload',async()=>{
  const {newCampaignDisplay,syncCampaignView}=await import('../../assets/battle/campaign-view.js');
  const level=prepareLevel(1),props=[
    {kind:'crate',x0:-1,x1:1,z:4,hp:1,id:101,reward:{type:'gun'}},
    {kind:'crate',x0:-1,x1:1,z:8,hp:1,id:102,reward:{type:'lucky',size:1}},
  ];
  const b=createCampaignSession({content,runId:'campaign-rank',level:{...level,props,speed:0,foes:[],rows:[]},
    biome:'desert',bossGap:BOSS_GAP,start:60});
  assert.ok(b.view().squad.shots>3,'many troops have a high shot tier');
  assert.equal(syncCampaignView(newCampaignDisplay(level),b).squad.tier,0,'no crate, no weapon rank');
  tick(b,300);
  const r=restore(b),snapshot=r.checkpoint().battle;
  assert.equal(snapshot.stats.rewards.length,2);
  assert.ok(snapshot.stats.rewards.every(x=>x.claimed));
  assert.equal(snapshot.squad.n,66);
  assert.equal(snapshot.mods.find(x=>x.mod==='bmod:campaign-crate-rank').lv,1);
  assert.equal(syncCampaignView(newCampaignDisplay(level),r).squad.tier,1,'actual rank survives restore');
  assert.equal(r.abort().ok,true);
  assert.equal(r.settlementFacts().crateCoins,13);
  assert.deepEqual(r.settlementFacts().unresolved,[]);
});
test('E07 review P1-01: real gate and cage acquisitions remain in run facts and logs after refresh',async()=>{
  const {newCampaignDisplay,syncCampaignView}=await import('../../assets/battle/campaign-view.js');
  const {entryOf}=await import('../../assets/playlog.js');
  const lv0=prepareLevel(1), level={...lv0,speed:0,foes:[],rows:[
    {z:8,cells:[{x0:-2,x1:2,op:'add',v:-1,step:.01,cap:2}]}
  ],props:[4,6,10].map((z,i)=>({kind:'cage',x0:-1,x1:1,z,hp:1,id:301+i,reward:{type:'unit',k:i<2?'medic':'sniper'}}))};
  const b=launch(1,1,{level,start:80,specials:[{id:'rocket',lv:2}]});
  assert.equal(b.view().activity.spGot,0);
  tick(b,250);
  const a=b.view().activity;
  assert.equal(a.flips,1);assert.equal(a.spGot,2);assert.equal(a.spUp,1);
  const r=restore(b);
  const project=x=>syncCampaignView(newCampaignDisplay(level),x);
  assert.deepEqual(project(r).stats,project(b).stats);
  assert.equal(entryOf(project(r)).start,80);
  assert.deepEqual(entryOf(project(r)).sp,{rocket:2,medic:2,sniper:1});
});
test('E07 review P1-02: settlement support has a stable independent roll and preserves odds/resonance',async()=>{
  const {supportCoinMultiplier}=await import('../../assets/battle/product.js');
  const terms={seed:123,outcome:'lost',supports:[{id:'puppy',lv:10}]};
  const ids=Array.from({length:64},(_,i)=>'coin-'+i);
  assert.deepEqual(new Set(ids.map(runId=>supportCoinMultiplier({...terms,runId}))),new Set([1,2]));
  assert.equal(supportCoinMultiplier({...terms,runId:'max',resonance:{puppy:70}}),3);
  assert.equal(supportCoinMultiplier({...terms,runId:'max',supports:[]}),1);
  assert.equal(supportCoinMultiplier({...terms,runId:'max',outcome:'aborted'}),1);
  const base=prepareLevel(1),level={...base,rows:[{z:0,cells:[{x0:-5,x1:5,op:'add',v:-1000}]}],props:[],foes:[]};
  const b=launch(1,1,{level,runId:'coin-end',coinSupports:terms.supports});
  assert.equal(b.coinMultiplier(),1);
  tick(b,4);
  const r=restore(b);
  assert.equal(r.result().outcome,'lost');
  assert.equal(b.coinMultiplier(),r.coinMultiplier());
  assert.equal(b.coinMultiplier(),supportCoinMultiplier({...terms,runId:'coin-end',seed:level.seed>>>0}));
});
test('E07 review P1-03: failed live reward hook leaves receipt and G02 stamp uncommitted',async()=>{
  const {createEndlessSession}=await import('../../assets/battle/endless-session.js');
  const stage={rows:[],props:[{def:'bprop:reward-crate',hp:1,x:0,z:3,rewardKey:'crate'}],foes:[],speed:0,window:{ahead:120,back:10}};
  const config={runId:'e07-rollback',seed:92,squad:'bsquad:main',mode:{win:'none',kind:'endless'},stage,initial:{troops:70},loadout:{specialCap:3,specials:[],facilities:[]}};
  const meta={segment:1,ledger:[],issued:{},rewards:{crate:{type:'gun'}},arena:{kind:'enterArena',boss:'bboss:desert',hp:10,dz:10}};
  const policy={reward:(r,live,seg,m)=>({commands:[{kind:'grantTroops',n:20},{kind:'setSpecialCap',cap:4}],next:{...m,issued:{crate:1},ledger:[{coin:99}]}})};
  const b=createEndlessSession({content,policy,config,meta});
  assert.throws(()=>tick(b,150),/ledger not committed/);
  assert.equal(b.facts().hookRejected,1);
  assert.equal(b.view().n,70);
  assert.equal(b.view().rewards[0].claimed,false);
  assert.deepEqual(b.mode().ledger,[]);
  assert.deepEqual(b.mode().issued,{});
  assert.throws(()=>b.checkpoint(),/blocked/);
});
test('E07 review P1-05: G02 real weapon crate rank raises rifle damage with no troop or gun Lv increase',async()=>{
  const {newEndless}=await import('../../assets/core.js');
  const {makeEndlessProduct}=await import('../../assets/battle/endless-product.js');
  function build(rank,crate) {
    const screen=newEndless({seed:151,start:200,fire:0,build:2,unl:3,gun:'rifle',lab:rank?['tier']:[],relicsOpen:['coil'],relics:['coil']});
    screen.speed=0;screen.rows=[];screen.arenaZ=120;screen.foes=[{kind:'grunt',x:0,z:11,hp:100000,spd:0}];
    screen.props=crate?[{id:883,kind:'crate',x0:-1,x1:1,z:4,hp:1,reward:{type:'gun'}}]:[];
    return makeEndlessProduct({content,screen,runId:'g02-review-rank'});
  }
  const baseline=build(false,false), initial=build(true,false), crate=build(false,true);
  const rankOf=p=>p.checkpoint().battle.mods.find(x=>x.mod==='bmod:endless-weapon-rank')?.lv??0;
  assert.equal(rankOf(initial),1);
  tick(baseline.session,110);tick(crate.session,110);tick(initial.session,110);
  const damage=p=>Object.values(p.checkpoint().battle.stats.damage).reduce((n,d)=>n+(d['bfoe:grunt']??0),0);
  assert.equal(rankOf(crate),1);
  assert.ok(damage(crate)>damage(baseline),JSON.stringify([damage(crate),damage(baseline)]));
  assert.ok(Math.abs(damage(initial)/damage(baseline)-1.35)<1e-9);
  assert.equal(crate.facts().n,baseline.facts().n);
  assert.equal(crate.session.mode().policy.endless.bld.gl.rifle,1);
  const restored=makeEndlessProduct({content,checkpoint:JSON.parse(JSON.stringify(crate.checkpoint())),runId:'g02-review-rank'});
  assert.equal(rankOf(restored),1);
});
import { isWorldEnd, c1BossHpMul } from '../../assets/c1.js';
test('E07 T: table-backed campaign 240 layouts and normal/elite/king launch grades survive cutover',()=>{
  const grades=new Map();
  for(let c=1;c<=4;c++)for(let L=1;L<=60;L++){
    const lv=prepareLevel(L,c),kind=c===1?'campaign':c===2?'learning':'patrol';
    const b=launch(L,c,{level:lv,kind}),m=b.checkpoint().battle.config.mode;
    // BT-C: 1회차 대왕은 c1.js 지역 끝(L15 · 35 · 55), 2회차부터는 10판 장 끝
    const grade=(c===1?isWorldEnd(L):L%10===0)?'king':L%5===0?'elite':'normal';
    assert.equal(m.grade,grade);assert.ok(m.arena.hp>0);
    // 체력 순서는 소개 판(L4 · L5 · L10 — 태그 전체 효과 전)에서 본다. 1회차 첫 대왕(L15)은 태그 전체가 걸린 짧은 판이라 체력이 작다 → 2회차 표로 본다
    if(c===2&&[4,5,10].includes(L))grades.set(grade,m.arena.hp);
  }
  assert.ok(grades.get('normal')<grades.get('elite')&&grades.get('elite')<grades.get('king'));
});

test('body weapon restoration: all three real campaign and endless launches, crate receipt, deterministic resume',async()=>{
  const {newEndless}=await import('../../assets/core.js');
  const {makeEndlessProduct}=await import('../../assets/battle/endless-product.js');
  const {bodyWeaponId}=await import('../../assets/battle/product.js');
  for(const [weapon,id] of Object.entries({rifle:'bweapon:smg',shotgun:'bweapon:shotgun',marksman:'bweapon:rifle'})){
    assert.equal(bodyWeaponId(weapon),id);
    const lv=prepareLevel(1), props=[{kind:'crate',x0:-2,x1:2,z:4,hp:1,id:91,reward:{type:'coin',v:23}}];
    const c=createCampaignSession({content,runId:'body-campaign-'+weapon,level:{...lv,speed:0,foes:[],props,rows:[]},biome:'desert',bossGap:BOSS_GAP,start:80,weapon});
    assert.equal(c.checkpoint().battle.forces.body.weapon,id);
    tick(c,30,{tx:0});
    const cr=restore(c);tick(c,250,{tx:0});tick(cr,250,{tx:0});
    assert.deepEqual(c.checkpoint(),cr.checkpoint());
    assert.equal(c.checkpoint().battle.stats.rewards.length,1);
    const screen=newEndless({seed:531,start:200,fire:12,build:2,unl:3,gun:weapon,ammoOpen:['pierce','rapid','frost']});
    screen.speed=0;screen.rows=[];screen.arenaZ=120;screen.foes=[];screen.props=props;
    const opts={content,runId:'body-endless-'+weapon};
    const e=makeEndlessProduct({...opts,screen});
    assert.equal(e.checkpoint().battle.forces.body.weapon,id);
    assert.equal(e.screen.endless.bld.gt,weapon);
    for(let i=0;i<30;i++)e.step({tx:0});
    const resumed=makeEndlessProduct({...opts,checkpoint:JSON.parse(JSON.stringify(e.checkpoint()))});
    for(let i=0;i<250;i++){e.step({tx:0});resumed.step({tx:0});}
    assert.deepEqual(JSON.parse(JSON.stringify(e.checkpoint())),JSON.parse(JSON.stringify(resumed.checkpoint())));
    assert.equal(e.checkpoint().battle.stats.rewards.length,1);
    assert.equal(e.screen.endless.bld.gt,weapon);
    const emptyActs=new Set();
    for(let i=0;i<60;i++){
      e.step({tx:0});
      const v=e.view();
      assert.equal(v.foes.length,0);
      for(const p of v.projectiles)if(p.source==='body')emptyActs.add(p.act);
    }
    assert.ok(emptyActs.size>=2,weapon+' endless empty road must keep firing');
  }
});


test('body continuous fire: every product body profile shoots without targets; other sources retain target gating',()=>{
  for(const w of content.battle.list('bweapon')) {
    const templates=[w.data.template,...(w.data.profiles??[]).map(p=>p.template)];
    for(const t of templates) for(const row of w.data.shotTable) {
      const a=content.l2.require('l2ability',t+'~x'+row.shots).data;
      assert.equal(a.autoTrigger,'continuous',t);
      assert.equal(a.targeting.mode,'forward');
      assert.equal(a.delivery.homing,undefined);
    }
  }
  for(const a of content.l2.list('l2ability')) {
    if(a.data.autoTrigger==='continuous') assert.ok(content.battle.list('bweapon').some(w=>[w.data.template,...(w.data.profiles??[]).map(p=>p.template)].some(t=>a.id===t||a.id.startsWith(t+'~x'))),a.id);
  }
  for(const weapon of ['rifle','shotgun','marksman']) {
    const level={...prepareLevel(1),speed:0,foes:[],props:[],rows:[],fires:[]};
    const b=launch(1,1,{level,weapon,start:80,specials:[{id:'rocket',lv:2},{id:'sniper',lv:2}]});
    const seen=new Set();
    const step=run=>{
      run.step({tx:0});
      const v=run.view();
      assert.equal(v.foes.length,0);
      for(const p of v.projectiles) {
        assert.equal(p.source,'body','specials must not shoot into empty space');
        // 산탄총은 부대 앞에서 바깥으로 퍼지는 부채꼴(12°), 나머지는 정면. 모였다 퍼지는 탄은 없다.
        if(weapon==='shotgun') assert.ok(Math.abs(p.dx)<=Math.sin(6*Math.PI/180)+1e-9&&p.dz>0&&p.dx*p.x>=-1e-9,'outward fan');
        else assert.ok(Math.abs(p.dx)<1e-9&&p.dz>0,'forward only');
        seen.add(p.act);
      }
    };
    for(let i=0;i<60;i++)step(b);
    assert.ok(seen.size>=2,weapon+' must fire repeatedly on an empty road');
    const r=restore(b);
    for(let i=0;i<90;i++){step(b);step(r);}
    assert.deepEqual(b.checkpoint(),r.checkpoint());
    assert.ok(b.abort().ok);
    // Terminal animation time still advances; combat, including L2, must be frozen.
    const end=b.checkpoint(), {clock:before,...frozen}=end.battle;
    const settlement=b.settlementFacts();
    for(let i=0;i<30;i++)b.step({tx:0});
    const {clock:after,...later}=b.checkpoint().battle;
    assert.equal(after.tick,before.tick+30);
    assert.ok(after.endT>before.endT);
    assert.deepEqual(later,frozen);
    assert.deepEqual(b.settlementFacts(),settlement);
    assert.deepEqual(b.cues(),[]);
  }
});


test('Boss pattern HUD follows indexed warnings and actual successful casts, not foe warnings',async()=>{
  const {bossPatternStates}=await import('../../assets/battle/campaign-view.js');
  const {telegraphShape}=await import('../../assets/battle/projection.js');
  const warning=telegraphShape(content,{pat:1,role:'line',kind:'summon',at:8});
  assert.equal(warning.pat,1);
  const screen={phase:'arena',boss:{dead:false},t:7,newTelegraphs:[warning,{source:'foe',pat:0}],bossPatternFired:[]};
  assert.deepEqual(bossPatternStates(screen,3),['idle','warn','idle']);
  screen.bossPatternFired[1]=7.35;
  assert.deepEqual(bossPatternStates(screen,3),['idle','fire','idle']);
  screen.newTelegraphs=[];screen.t=8;
  assert.deepEqual(bossPatternStates(screen,3),['idle','idle','idle']);
  screen.newTelegraphs=[warning];screen.boss.dead=true;
  assert.deepEqual(bossPatternStates(screen,3),['idle','idle','idle']);
});

test('Generated supply width is shared by actual collision bodies, screen and restored run',async()=>{
  const {newCampaignDisplay,syncCampaignView}=await import('../../assets/battle/campaign-view.js');
  const base=prepareLevel(1),level={...base,speed:0,foes:[],rows:[],props:[
    {id:101,kind:'crate',x0:-3.1,x1:-0.9,z:12,hp:100,reward:{type:'gun'}},
    {id:102,kind:'cage',x0:1,x1:3,z:14,hp:100,reward:{type:'unit',k:'medic'}},
    {id:103,kind:'crate',x0:-0.9,x1:0.9,z:16,hp:100,reward:{type:'lucky',size:1}},
  ]};
  const b=launch(1,1,{level,start:12});
  for(const session of [b,restore(b)]){
    const v=session.view(),screen=syncCampaignView(newCampaignDisplay(level),session);
    for(const item of level.props){
      const x=(item.x0+item.x1)/2, width=item.x1-item.x0;
      const p=v.field.props.find(o=>o.z===item.z);
      assert.ok(p);
      assert.ok(Math.abs(p.halfX*2-width)<1e-9);
      const body=v.bodies.find(o=>o.team==='enemy'&&o.circles.some(c=>Math.abs(c.z-item.z)<1e-9));
      assert.ok(body);
      assert.ok(Math.abs(Math.max(...body.circles.map(c=>Math.abs(c.x-x)+c.r))*2-width)<1e-9);
      const drawn=screen.props.find(o=>o.z===item.z);
      assert.ok(Math.abs(drawn.x1-drawn.x0-width)<1e-9);
    }
  }
});
test('Boss warning and judgement use widened catalog attack geometry',async()=>{
  const {telegraphShape}=await import('../../assets/battle/projection.js');
  const {telegraphOutline}=await import('../../assets/battle/telegraph-view.js');
  for(const [role,width] of [['slam',3.3],['charge',3.3],['double',3.3],['wide',5.2]]){
    const ability='l2ability:c-'+role;
    const t=telegraphShape(content,{ability,x:0,z:0,ox:0,oz:20,dx:0,dz:-1});
    assert.equal(t.width,width);
    const poly=telegraphOutline(t);
    assert.ok(Math.abs(Math.max(...poly.map(p=>p[0]))-Math.min(...poly.map(p=>p[0]))-width)<1e-9);
  }
});

// Actual runtime config and projection, not only the C1 lookup table.
test('BT-C: real C1 campaign launches the selected bosses; non-campaign modes retain their selection',()=>{
  const cases=[[1,'mid-lost-giant'],[5,'desert'],[10,'desert'],[14,'mid-lost-giant'],[15,'desert-king'],
    [16,'mid-yeti'],[20,'snow'],[25,'snow'],[30,'snow'],[35,'snow-king'],
    [39,'mid-demolition'],[40,'city'],[45,'city'],[46,'mid-demolition'],[50,'city'],[55,'city-king'],
    [59,'mid-mycelium'],[60,'forest'],[65,'forest'],[70,'mid-mycelium'],[71,'forest'],[72,'mid-mycelium'],[75,'forest-king'],
    [79,'mid-coal'],[80,'lava'],[85,'lava'],[90,'mid-coal'],[91,'lava'],[94,'mid-coal'],[95,'lava-king'],
    [99,'mid-conductor'],[100,'park'],[105,'mid-conductor'],[106,'park'],[109,'mid-conductor'],[110,'park'],[115,'park-king']];
  for(const [L,id] of cases){
    const b=launch(L,1,{kind:'campaign'});
    assert.equal(b.checkpoint().battle.config.mode.arena.boss,'bboss:'+id,'L'+L);
    assert.equal(b.checkpoint().battle.config.mode.arena.hp,prepareLevel(L,1).bossHp*c1BossHpMul(L));
  }
  assert.equal(launch(1,1,{kind:'attract'}).checkpoint().battle.config.mode.arena.boss,'bboss:desert');
  assert.equal(launch(1,2,{kind:'learning'}).checkpoint().battle.config.mode.arena.boss,'bboss:desert');
  assert.equal(launch(1,3,{kind:'patrol'}).checkpoint().battle.config.mode.arena.boss,'bboss:desert');
  const lv=prepareLevel(1,1);
  const b=createCampaignSession({content,runId:'midboss-projection',level:{...lv,arenaZ:0,rows:[],foes:[],props:[],saws:[],rocks:[],mines:[],divs:[],lanes:[],pads:[],winds:[],fires:[]},
    biome:'desert',bossGap:BOSS_GAP,start:80});
  for(let i=0;i<120&&!b.view().boss&&!b.result();i++)b.step({tx:0});
  assert.equal(b.view().boss?.def,'bboss:mid-lost-giant');
});

// The approved boss burst is presentation-only; verify actual terminal and settlement facts too.
test('BT-C: a real boss defeat emits one presentation cue including non-final named wins',async()=>{
  const {newCampaignDisplay,syncCampaignView}=await import('../../assets/battle/campaign-view.js');
  const cases=[[1,1,'campaign'],[5,1,'campaign'],[10,1,'campaign'],[15,1,'campaign'],
    [71,1,'campaign'],[106,1,'campaign'],[5,1,'attract'],[5,2,'learning']];
  for(const [L,cycle,kind] of cases){
    const base=prepareLevel(L,cycle);
    const level={...base,arenaZ:0,bossHp:1,rows:[],foes:[],props:[],saws:[],rocks:[],mines:[],divs:[],lanes:[],pads:[],winds:[],fires:[]};
    const b=createCampaignSession({content,runId:'boss-ending:'+L+':'+cycle+':'+kind,level,kind,biome:biomeOf(L).id,bossGap:6,start:300});
    const screen=newCampaignDisplay(level);
    syncCampaignView(screen,b);
    let deathEvents=0;
    for(let i=0;i<1200&&!b.result();i++){
      b.step({tx:0});syncCampaignView(screen,b,{events:true});
      deathEvents+=screen.ev.filter(e=>e.t==='bossDead').length;
    }
    assert.equal(b.result()?.outcome,'won','L'+L+' '+kind);
    // The terminal runtime removes the defeated entity; the presentation retains its identity.
    if(L===15&&cycle===1&&kind==='campaign')assert.equal(screen.boss?.def,'bboss:desert-king');
    assert.equal(b.settlementFacts()?.outcome,'won','settlement L'+L);
    assert.equal(b.view().cause,'boss','terminal cause L'+L+' '+kind);
    assert.equal(deathEvents,1,'presentation L'+L+' '+kind);
    syncCampaignView(screen,b,{events:true});
    assert.equal(screen.ev.filter(e=>e.t==='bossDead').length,0,'re-sync L'+L+' '+kind);
    assert.equal(screen.phase,'won');
  }
});

test('E07: campaign lucky group announces only its committed winner once, for all four grades',async()=>{
  const {newCampaignDisplay,syncCampaignView}=await import('../../assets/battle/campaign-view.js');
  for(const size of [0,1,2,3]){
    const level={...prepareLevel(1),speed:0,foes:[],rows:[],props:[
      {id:101,kind:'crate',x0:-1,x1:1,z:4,hp:1,reward:{type:'lucky',size},lg:'fixture'},
      {id:102,kind:'crate',x0:2,x1:4,z:4,hp:10000,reward:{type:'lucky',size:2},lg:'fixture'},
      {id:103,kind:'crate',x0:-4,x1:-2,z:4,hp:10000,reward:{type:'lucky',size:3},lg:'fixture'}
    ]};
    const b=launch(1,1,{level,start:60});
    const s=syncCampaignView(newCampaignDisplay(level),b);
    const seen=[];
    for(let i=0;i<45;i++){
      b.step({tx:0});syncCampaignView(s,b,{events:true});
      const lucky=s.ev.filter(e=>e.t==='crate'&&e.type==='lucky');
      if(lucky.length)assert.equal(s.ev.filter(e=>e.t==='propBreak').length,0,'winner sound must not repeat');
      seen.push(...lucky);
      // Reading/projecting the same tick is not a second opening.
      syncCampaignView(s,b,{events:true});
      assert.ok(!s.ev.some(e=>e.t==='crate'&&e.type==='lucky'));
    }
    const receipts=b.view().rewards;
    assert.equal(receipts.length,1); assert.equal(receipts[0].claimed,true);
    assert.equal(s.props.length,0,'the other two group members disappeared');
    assert.deepEqual(seen,[{t:'crate',type:'lucky',size,rawSize:size,grouped:true,treasure:false,
      troops:[-18,6,18,36][size],rank:size===3?1:undefined,
      coin:size===1?13:0,tier:size===3?1:0,x:0,z:4,receiptId:receipts[0].id}]);
    assert.equal(b.view().n,[42,66,78,96][size]);
    assert.equal(s.stats.coins,size===1?13:0);
    const cp=structuredClone(b.checkpoint());
    const r=restore(b), restoredDisplay=syncCampaignView(newCampaignDisplay(level),r);
    r.step({tx:0});syncCampaignView(restoredDisplay,r,{events:true});
    assert.ok(!restoredDisplay.ev.some(e=>e.t==='crate'&&e.type==='lucky'),'restored receipt must not replay');
    assert.deepEqual(b.checkpoint(),cp,'presentation never mutated authoritative battle or RNG');
  }
});

test('E07: capped campaign lucky rank gives actual fallback troops, not weapon',async()=>{
  const {newCampaignDisplay,syncCampaignView}=await import('../../assets/battle/campaign-view.js');
  const level={...prepareLevel(1),speed:0,foes:[],rows:[],props:[
    ...[4,6,8].map((z,i)=>({id:101+i,kind:'crate',x0:-1,x1:1,z,hp:1,reward:{type:'gun'}})),
    {id:104,kind:'crate',x0:-1,x1:1,z:12,hp:1,reward:{type:'lucky',size:3}}
  ]};
  const b=launch(1,1,{level,start:100});
  const s=syncCampaignView(newCampaignDisplay(level),b);
  const seen=[];
  for(let i=0;i<300;i++){ b.step({tx:0});syncCampaignView(s,b,{events:true});seen.push(...s.ev.filter(e=>e.t==='crate'&&e.type==='lucky')); }
  assert.equal(seen.length,1);
  assert.equal(seen[0].troops,70);
  assert.equal(seen[0].rank,undefined);
  assert.equal(b.view().n,170);
});

test('E07: endless big lucky crates at each weapon cap show the actual rank, ammo, gun level or coin',async()=>{
  const {newEndless,tierMax}=await import('../../assets/core.js');
  const {makeEndlessProduct}=await import('../../assets/battle/endless-product.js');
  const {BUILD}=await import('../../assets/roster.js');
  for(const target of ['rank','fx','gunlv','coin']){
    const screen=newEndless({seed:151,start:100,fire:10,build:2,unl:3,gun:'rifle',ammoOpen:target==='fx'?['rapid']:[]});
    Object.assign(screen,{speed:0,foes:[],rows:[],props:[
      {id:101,kind:'crate',x0:-1.2,x1:1.2,z:4,hp:1,reward:{type:'lucky',size:3}}
    ]});
    screen.squad.tier=target==='rank'?0:tierMax(screen);
    if(target==='coin')screen.endless.bld.gl.rifle=BUILD.evo;
    const p=makeEndlessProduct({content,screen,runId:'lucky-big-'+target});
    const seen=[];
    for(let i=0;i<30;i++){p.step({tx:0});seen.push(...p.screen.ev.filter(e=>e.t==='crate'&&e.type==='lucky'));}
    assert.equal(seen.length,1,target);const [e]=seen;
    assert.equal(e.troops,p.view().n-100,target);
    assert.equal(e.troops,40,target);
    if(target==='rank')assert.equal(e.stars,2);
    if(target==='fx'){assert.equal(e.ammo,'rapid');assert.equal(e.ammoLevel,1);}
    if(target==='gunlv'){assert.equal(e.gun,'rifle');assert.equal(e.gunLevel,3);}
    if(target==='coin')assert.ok(e.coin>0);
    assert.equal([e.stars,e.ammo,e.gun,e.coin||undefined].filter(x=>x!==undefined).length,1,target);
    const resumed=makeEndlessProduct({content,checkpoint:p.checkpoint(),runId:'lucky-big-'+target});
    resumed.step({tx:0});assert.ok(!resumed.screen.ev.some(e=>e.t==='crate'&&e.type==='lucky'),target);
  }
});

test('E07: same-tick endless lucky crates retain every actual relic-adjusted result, no duplicates or restore replay',async()=>{
  const {newEndless}=await import('../../assets/core.js');
  const {makeEndlessProduct}=await import('../../assets/battle/endless-product.js');
  const screen=newEndless({seed:151,start:200,fire:10,build:2,unl:3,gun:'shotgun',relicsOpen:['lucky'],relics:['lucky']});
  Object.assign(screen,{speed:0,foes:[],rows:[],props:[
    {id:101,kind:'crate',x0:-1.2,x1:1.2,z:4,hp:1,reward:{type:'lucky',size:0}},
    {id:102,kind:'crate',x0:-1.2,x1:1.2,z:4,hp:1,reward:{type:'lucky',size:1}}
  ]});
  const p=makeEndlessProduct({content,screen,runId:'lucky-two-crates'});
  const results=[];
  for(let i=0;i<30;i++){
    p.step({tx:0});
    const sameTick=p.screen.ev.filter(e=>e.t==='crate'&&e.type==='lucky');
    if(sameTick.length)assert.equal(sameTick.length,2,'both policy outcomes committed during the same tick');
    results.push(...sameTick);
  }
  assert.deepEqual(results.map(e=>[e.rawSize,e.size,e.coin,e.grouped]),[[0,1,13,false],[1,2,0,false]]);
  const receipts=p.view().rewards;
  assert.equal(receipts.length,2);assert.ok(receipts.every(r=>r.claimed));
  assert.deepEqual(results.map(e=>e.receiptId),receipts.map(r=>r.id));
  assert.equal(p.screen.stats.coins,13);
  assert.deepEqual(results.map(e=>e.troops),[20,66],'each receipt gets its actual committed gain, not the total of both');
  assert.deepEqual(p.screen.stats.luck,[1,1,0,0],'statistics retain authored grades');
  const cp=p.checkpoint(), r=makeEndlessProduct({content,checkpoint:structuredClone(cp),runId:'lucky-two-crates'});
  assert.deepEqual(r.checkpoint(),cp);
  assert.deepEqual(r.screen.ev,[]);
  r.step({tx:0});p.step({tx:0});
  assert.ok(!r.screen.ev.some(e=>e.t==='crate'&&e.type==='lucky'));
  assert.deepEqual(r.checkpoint(),p.checkpoint(),'event queue must not alter continuation');
});

test('equipped passive support identities project without adding attack, hitbox or saved state',async()=>{
  const {newCampaignDisplay,syncCampaignView}=await import('../../assets/battle/campaign-view.js');
  const level=prepareLevel(5,1);
  const opt={hero:{id:'bori',lv:4,charge:35},supports:[{id:'fox',lv:3},{id:'cat',lv:1},{id:'newt',lv:2}]};
  const session=launch(5,1,opt),screen=newCampaignDisplay(level,{hero:opt.hero,pets:[{id:'click',lv:10}]});
  syncCampaignView(screen,session);
  const cp=session.checkpoint();
  assert.deepEqual(screen.supportHeroes.map(x=>x.id),['fox','cat','newt']);
  const ids=screen.supportHeroes.map(x=>x.sourceId);
  assert.equal(new Set(ids).size,3);
  assert.ok(session.view().bodies.every(b=>!b.role?.startsWith('support:')));
  tick(session,90);syncCampaignView(screen,session,{events:true});
  assert.ok(session.view().projectiles.every(x=>x.source!=='support'));
  const resumed=restore(session), before=resumed.checkpoint();
  syncCampaignView(newCampaignDisplay(level),resumed);
  assert.deepEqual(resumed.checkpoint(),before);
  assert.deepEqual(resumed.view().supports.map(x=>x.id),ids);
  assert.deepEqual(cp.battle.forces.supports.map(x=>x.id),ids);
  const noSupport=launch(5);
  syncCampaignView(screen,noSupport);
  assert.deepEqual(screen.supportHeroes,[]);
});


test('selected endless rest-only support is visible without creating a BR attack kit',async()=>{
  const {newEndless}=await import('../../assets/core.js');
  const {makeEndlessProduct}=await import('../../assets/battle/endless-product.js');
  const content=await createProductBattleContent();
  const screen=newEndless({seed:151,start:64,fire:10,hero:{id:'mungchi',lv:5},pets:[{id:'click',lv:3},{id:'cat',lv:2}],build:2,unl:3,gun:'rifle'});
  const product=makeEndlessProduct({content,screen,runId:'visible-rest-support'});
  assert.deepEqual(product.screen.supportHeroes.map(x=>x.id),['cat','click']);
  assert.ok(product.session.view().supports.every(k=>k.def!=='bsupport:click'));
  const cp=product.checkpoint(),restored=makeEndlessProduct({content,checkpoint:structuredClone(cp),runId:'visible-rest-support'});
  assert.deepEqual(restored.screen.supportHeroes,product.screen.supportHeroes);
  assert.deepEqual(restored.checkpoint(),cp);
});

test('E07: ordinary troop chest announces only the committed capped delta once',async()=>{
  const {newCampaignDisplay,syncCampaignView}=await import('../../assets/battle/campaign-view.js');
  for(const cap of [60,65,100]){
    const level={...prepareLevel(1),speed:0,foes:[],rows:[],props:[
      {id:101,kind:'crate',x0:-1,x1:1,z:4,hp:1,reward:{type:'men',v:12}}
    ]};
    const b=launch(1,1,{level,start:60,cap});
    const s=syncCampaignView(newCampaignDisplay(level),b),seen=[];
    for(let i=0;i<45;i++){
      b.step({tx:0});syncCampaignView(s,b,{events:true});
      const e=s.ev.filter(e=>e.t==='crate'&&e.type==='men');
      if(e.length)assert.equal(s.ev.filter(x=>x.t==='propBreak').length,0,'no duplicate box break');
      seen.push(...e);
      syncCampaignView(s,b,{events:true});
      assert.ok(!s.ev.some(e=>e.t==='crate'&&e.type==='men'),'same tick must not replay');
    }
    assert.equal(b.view().n,Math.min(cap,72));
    assert.deepEqual(seen,[{t:'crate',type:'men',troops:Math.min(cap,72)-60,x:0,z:4,receiptId:b.view().rewards[0].id}]);
    const r=restore(b),restored=syncCampaignView(newCampaignDisplay(level),r);
    r.step({tx:0});syncCampaignView(restored,r,{events:true});
    assert.ok(!restored.ev.some(e=>e.t==='crate'&&e.type==='men'));
  }
});

test('E07: special loss or escort departure announces original role once and never on repeated projection',async()=>{
  const {newCampaignDisplay,syncCampaignView}=await import('../../assets/battle/campaign-view.js');
  for(const kind of ['specialLost','specialLeft']){
    const level={...prepareLevel(1),speed:0,foes:[],rows:[],props:[]};
    const b=launch(1,1,{level,start:60,specials:[{id:'medic',lv:2}]});
    const s=syncCampaignView(newCampaignDisplay(level),b);
    const order=b.view().squad.specials[0].order;
    b.step({tx:0});
    // Feed the actual product projector the runtime's documented removal cue
    // and post-removal projection. This tests display only, not casualty RNG.
    const p=b.view();
    const fixture={...b,view:()=>({...p,squad:{...p.squad,specials:[]}}),cues:()=>[{kind,order}]};
    syncCampaignView(s,fixture,{events:true});
    assert.deepEqual(s.ev.filter(e=>e.t==='spLose'),[{t:'spLose',id:order,k:'medic',lv:2,cause:kind==='specialLeft'?'escort':'hit',x:p.squad.x,z:p.squad.z}]);
    assert.equal(s.squad.sp.length,0);
    syncCampaignView(s,fixture,{events:true});
    assert.ok(!s.ev.some(e=>e.t==='spLose'));
  }
});

test('E07: actual contact loss projects every same-tick escort departure by role',async()=>{
  const {newCampaignDisplay,syncCampaignView}=await import('../../assets/battle/campaign-view.js');
  const level={...prepareLevel(1),seed:1,speed:0,foes:[{kind:'brute',x:0,z:2,hp:99999,spd:10}],rows:[],props:[]};
  const b=launch(1,1,{level,start:9,specials:['medic','sniper','rocket'].map(id=>({id,lv:1}))});
  const s=syncCampaignView(newCampaignDisplay(level),b),seen=[];
  for(let i=0;i<10;i++){
    b.step({tx:0});syncCampaignView(s,b,{events:true});seen.push(...s.ev.filter(e=>e.t==='spLose'));
    syncCampaignView(s,b,{events:true});assert.ok(!s.ev.some(e=>e.t==='spLose'));
  }
  assert.deepEqual(seen.map(e=>[e.k,e.cause]),[['rocket','escort'],['sniper','escort'],['medic','escort']]);
  assert.equal(s.squad.sp.length,0);assert.equal(s.squad.n,1);
});
