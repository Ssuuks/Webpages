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
