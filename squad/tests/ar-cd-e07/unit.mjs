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
    assert.equal(config.mode.arena.hp,lv.bossHp);
    assert.equal(config.stage.rows.length,lv.rows.length);
    assert.equal(config.stage.foes.length,lv.foes.length);
    assert.deepEqual(config.stage.foes.map(f=>f.hp).sort((a,b)=>a-b),lv.foes.map(f=>f.hp).sort((a,b)=>a-b));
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
  assert.equal(b.forces.body.atk/a.forces.body.atk,1.2);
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
  assert.equal(b.view().facilities.find(f=>f.def==='bfacility:barricade').durMax,28);
  assert.equal(b.view().foes.length,0);
  tick(b,140);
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
    specialLevels:{medic:10},enh:{medic:{l:1},rifle:{l:1}},relics:['guard','boots','resonator','pouch'],scoped:['supply:revive']}};
  const plan=(battle,issued,facts=input.facts)=>planEndlessLoadout({...input,facts,activeMods:battle.checkpoint().mods,issued});
  const first=plan(b,{});
  assert.deepEqual(first.unmapped,['relic:pouch']);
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
