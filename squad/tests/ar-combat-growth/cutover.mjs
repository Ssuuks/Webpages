import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BOSS_GAP,prepareLevel,parFor,starGoals} from '../../assets/core.js';
import {createBattle,restoreBattle} from '../../assets/battle/runtime.js';
import {createCampaignSession,restoreCampaignSession,GROWTH_CAMPAIGN_REFERENCE} from '../../assets/battle/campaign-session.js';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {attackForDps,heroDps,specialDps,GROWTH_PACE} from '../../assets/battle/growth.js';
// Ticks to the first campaign defense step at speed 6 (100 ticks = 10 m): CD-BAL 6 campaign pace.
const FIRST_STEP_TICKS=Math.ceil(100*GROWTH_PACE.campaign.mm/10000);
import {bodyAbility,growthEncounterScale} from '../../assets/battle/forces.js';
import {specialLevel} from '../../assets/battle/content.js';
import {STAGE_ROUTES} from '../../assets/battle/stage-routes.js';

const C=await createProductBattleContent();
const near=(a,b)=>assert.ok(Math.abs(a-b)<=1e-9*Math.max(1,Math.abs(a),Math.abs(b)),`${a} != ${b}`);
const l2=id=>C.l2.require('l2ability',id).data;
const def=(ns,id)=>C.battle.require(ns,id).data;
const current=(cp,id)=>cp.l2.entities.find(e=>e.id===id);
const fixture=(growthV3=true,level=1,extra={})=>{
  const lv=prepareLevel(level);
  return createCampaignSession({content:C,level:lv,runId:'cg34-'+level,biome:'desert',bossGap:BOSS_GAP,
    star3Troops:starGoals(parFor(lv),lv).three,start:100,growthV3,hero:{id:'bori',lv:1},
    specials:[{id:'sniper',lv:3},{id:'rocket',lv:1},{id:'flame',lv:1},{id:'medic',lv:3}],specialCap:4,...extra});
};
const output=(a,attack)=>attack*a.coefficient*a.volley.count*a.burst.count*(a.delivery.kind==='area'?a.delivery.pulses:1)/a.period.value;

test('CG-03: normalize volley, burst and area once; preserve body ammo traits, attack-slot contracts, and dedicated healing power',()=>{
  const original=fixture(false).checkpoint().battle, now=fixture(true).checkpoint().battle;
  const g=now.forces.body, w=def('bweapon',g.weapon);
  const a=l2(bodyAbility(w,100));
  near(output(a,g.atk),100);
  assert.equal(g.tier,original.forces.body.tier);
  assert.equal(g.spd,original.forces.body.spd);
  assert.deepEqual(current(now,g.l2).slots,current(original,original.forces.body.l2).slots);
  for(const r of now.forces.sources){
    const before=original.forces.sources.find(x=>x.def===r.def);
    const lv=now.squad.sp.find(x=>x.kind===r.def).lv;
    const ability=l2(specialLevel(def('bspecial',r.def),lv).ability);
    assert.equal(r.spd,before.spd);
    if(r.def==='bspecial:medic'){
      assert.equal(r.atk,before.atk);
      const m=current(now,r.l2).slots[0], oldM=current(original,before.l2).slots[0];
      assert.equal(m.atk,undefined);
      assert.ok(Number.isFinite(m.heal)&&m.heal>0);
      near(m.heal,oldM.heal);
    }
    else near(output(ability,r.atk),specialDps({n:100,peak:100,level:lv,id:r.def}));
  }
  const hero=current(now,now.forces.hero.l2);
  const old=current(original,original.forces.hero.l2);
  assert.deepEqual(hero.base,old.base); // Basic attack growth must not redefine non-basic slot attack or source base.
  const basic=hero.slots.find(s=>s.ab===def('bhero','bhero:bori').basic.ability);
  near(output(l2(basic.ab),basic.atk),heroDps({n:100,peak:100,captain:'bhero:bori'}));
  assert.ok(hero.slots.filter(s=>s.ab!==basic.ab).every(s=>s.atk===undefined));
  const healSlot=hero.slots.find(s=>s.ab==='l2ability:ally-hero-bori');
  assert.ok(Number.isFinite(healSlot.heal)&&healSlot.heal>0);
  near(healSlot.heal,old.slots.find(s=>s.ab===healSlot.ab).heal);
  assert.equal(basic.heal,undefined);
  const synthetic={...a,volley:{count:3},burst:{count:2},delivery:{kind:'area',pulses:5}};
  near(output(synthetic,attackForDps(500,synthetic)),500);
});

test('CG-03: growth step refreshes only the basic slot without changing N, skills, ally support, or active cooldowns',()=>{
  const lv=prepareLevel(1);
  const session=fixture(true,1,{level:{...lv,rows:[],foes:[],props:[],saws:[],rocks:[],mines:[],pads:[],fires:[],winds:[],speed:6},
    supports:[{id:'nabi',lv:1}],specials:[]});
  const cp=session.checkpoint().battle, hero=cp.forces.hero.l2, support=cp.forces.supports[0].l2;
  const start=current(cp,hero).slots.find(x=>x.atk!==undefined);
  for(let i=0;i<FIRST_STEP_TICKS;i++) session.step();
  const end=session.checkpoint().battle, currentHero=current(end,hero);
  const basic=currentHero.slots.find(x=>x.atk!==undefined);
  assert.equal(session.growth().step,1);
  assert.equal(cp.squad.n,end.squad.n);
  near(basic.atk,start.atk*(1+GROWTH_PACE.campaign.pct/100)); // CD-BAL 6: campaign step +10% (CG-01 +5% elsewhere)
  assert.deepEqual(currentHero.base,current(cp,hero).base);
  assert.equal(current(end,support).slots.some(x=>x.atk!==undefined),false);
  const restored=restoreCampaignSession({content:C,checkpoint:JSON.parse(JSON.stringify(session.checkpoint()))});
  for(let i=0;i<101;i++){session.step({skill:true});restored.step({skill:true});}
  assert.deepEqual(session.checkpoint(),restored.checkpoint());
});

test('CG-04: same frozen B regardless of start, weapon, and grade; convert original and summoned enemy HP and boss stagger units, not contact source damage',()=>{
  const old=fixture(false).checkpoint().battle;
  const session=fixture(), cp=session.checkpoint().battle;
  const alt=fixture(true,1,{start:170,fire:3,weapon:'shotgun'}).checkpoint().battle;
  assert.equal(cp.config.mode.growthV3,alt.config.mode.growthV3);
  assert.equal(cp.config.mode.growthV3,Math.round(prepareLevel(1).par*GROWTH_CAMPAIGN_REFERENCE));
  const defaultWeapon=C.battle.require('bsquad',cp.config.squad).data.weapon;
  const ratio=growthEncounterScale(C,cp.config.mode.growthV3,defaultWeapon);
  // Spawned rows are empty at t=0 on some levels; activate the actual runtime arena and a paired opening wave.
  const withRow=source=>{
    const config=structuredClone(source.config);
    config.stage.foes.unshift({def:'bfoe:grunt',x:0,z:18,hp:100});
    return createBattle({content:C,config});
  };
  const a=withRow(old), b=withRow(cp);
  const qa=a.checkpoint(), qb=b.checkpoint();
  const find=(x,kind)=>x.l2.entities.find(e=>e.label===kind);
  near(find(qb,'foe').hp,find(qa,'foe').hp*ratio);
  assert.equal(find(qb,'foe').base.attack,find(qa,'foe').base.attack);
  const arena=cp.config.mode.arena;
  assert.ok(a.command(arena).ok);assert.ok(b.command(arena).ok);
  near(b.view().boss.maxHp,a.view().boss.maxHp*ratio);
  const saved=b.checkpoint(), resumed=restoreBattle({content:C,checkpoint:saved});
  assert.equal(resumed.digest(),b.digest());
  assert.equal(fixture(false,15).checkpoint().battle.config.mode.growthV3,undefined);
  // APPROVED-DIFF (2026-12-22): every chapter 1 stage launches V3, so the refusal moves past the chapter end (L116).
  assert.equal(fixture(true,16).checkpoint().battle.config.mode.level,16);
  assert.equal(fixture(true,36).checkpoint().battle.config.mode.level,36);
  assert.throws(()=>fixture(true,116),/chapter 1–2 campaign/);
});

test('CG-04 pilot paces only the three opening waves and uses frozen stage supply, without mutating original recipes',()=>{
  for (const [level,supply] of [[8,12],[9,24],[11,14]]) {
    const old=fixture(false,level).checkpoint().battle.config.stage;
    const fresh=fixture(true,level).checkpoint().battle.config.stage;
    assert.equal(old.foes.length,fresh.foes.length);
    assert.notDeepEqual(old.foes.map(f=>f.z),fresh.foes.map(f=>f.z));
    assert.deepEqual(old.foes.map(({z,...f})=>f),fresh.foes.map(({z,...f})=>f));
    assert.deepEqual(old.props,fresh.props);
    assert.equal(old.arenaZ,fresh.arenaZ);
    const defaultArena=fixture(false,level).checkpoint().battle.config.mode.arena;
    const pilotArena=fixture(true,level).checkpoint().battle.config.mode.arena;
    assert.equal(pilotArena.boss,defaultArena.boss);
    near(pilotArena.hp,defaultArena.hp*(level===11?0.72:1));
    assert.deepEqual(old.rows.map(r=>r.z),fresh.rows.map(r=>r.z));
    assert.ok(fresh.rows[0].cells.some(c=>c.op==='add'&&c.value===supply));
    assert.deepEqual(fixture(false,level).checkpoint().battle.config.stage,old);
  }
  // L10 has no pilot opening row; its V3 road comes from the approved stage route (stage-routes.js), foe placement only.
  const reference=fixture(false,10).checkpoint().battle.config.stage, routed=fixture(true,10).checkpoint().battle.config.stage;
  assert.deepEqual(routed.foes.map(({z,...f})=>f),reference.foes.map(({z,...f})=>f));
  assert.deepEqual(routed.foes.map(f=>f.z),[...STAGE_ROUTES['1:10'].patch.foes.map(f=>f.z)].sort((a,b)=>a-b));
  assert.deepEqual({...routed,foes:[]},{...reference,foes:[]});
});
