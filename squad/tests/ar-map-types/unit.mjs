// 2026-12-22 user decision: map types are variable bundles of one generator; twelve C02 stages use them (기본 + 네 유형 once each, 보급로 in seven later stages).
import test from 'node:test';
import assert from 'node:assert/strict';
import {MAP_TYPES,MAP_VARS,MAP_FOES,MAP_HP_SCALE,mapRecipe,mapPlan,buildMap,mapHpScale,CHASE,sendChasers} from '../../assets/mode/map-types.js';
import {C02_CHASED,C02_MAP_TYPES,c02BalanceIds,c02BossHpMul} from '../../assets/mode/c02-balance.js';
import {C02_STAGES,prepareC02CampaignLevel} from '../../assets/mode/c02-campaign.js';
import {prepareCampaignStageDefinition,stageTypeText} from '../../assets/mode/campaign-stage-definition.js';
import {ROAD,prepareLevel} from '../../assets/core.js';
import {AMMO,GUNS,HEROES} from '../../assets/roster.js';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {campaignGrowthReference,createCampaignSession} from '../../assets/battle/campaign-session.js';
import {playStage} from '../../tools/map-type-check.mjs';
import {growthEncounterScale} from '../../assets/battle/forces.js';

const base=prepareLevel(3,1),content=await createProductBattleContent();
const build=o=>buildMap(mapRecipe(o),base);

test('same variables and seed give the same road; another seed gives another; the shell is never touched',()=>{
  const before=JSON.stringify(base);
  for(const preset of Object.keys(MAP_TYPES)){
    assert.deepEqual(build({preset,seed:7}),build({preset,seed:7}));
    assert.notDeepEqual(build({preset,seed:7}).foes,build({preset,seed:8}).foes);
  }
  assert.equal(JSON.stringify(base),before);
});
test('every type at every seed is a playable road: inside the lanes, before the arena, one thin wall, a choice first',()=>{
  for(const preset of Object.keys(MAP_TYPES))for(let seed=1;seed<=40;seed++){
    const r=mapRecipe({preset,seed,jitter:1,vars:{boxes:seed%3}}),l=buildMap(r,base),tag=preset+seed;
    assert.equal(l.arenaZ,r.vars.length);assert.equal(l.par,r.vars.troops);
    assert.ok(l.foes.every(f=>Math.abs(f.x)<=4.4&&f.z>0&&f.z<l.arenaZ&&f.hp>0&&f.hp===f.max),tag);
    for(const k of ['saws','rocks','mines','props'])assert.ok(l[k].every(p=>p.z>0&&p.z<l.arenaZ),tag+k);
    assert.deepEqual(l.rows[0].cells.map(c=>c.op),['unit','unit','unit']);
    for(const row of l.rows){assert.equal(row.cells[0].x0,-ROAD);assert.equal(row.cells.at(-1).x1,ROAD);}
    assert.ok(l.rows.slice(1).every(row=>row.cells.every(c=>c.op==='add'&&c.v>0)),tag);
    const walls=Map.groupBy(l.props.filter(p=>p.kind==='wall'),p=>p.z);
    assert.equal(walls.size,r.vars.walls);
    for(const w of walls.values()){assert.equal(w.length,3);assert.equal(w.filter(p=>p.hp===Math.min(...w.map(x=>x.hp))).length,1);}
    assert.equal(l.props.filter(p=>p.kind==='crate').length,r.vars.boxes);
    const ids=[...l.rows,...l.foes,...l.props,...l.saws].map(x=>x.id);assert.equal(new Set(ids).size,ids.length);
    assert.equal(mapPlan(r).length,r.vars.supply+r.vars.waves+r.vars.walls+r.vars.traps);
  }
});
test('a variable changes what it names, and wrong input is refused',()=>{
  const n=(vars,preset='basic')=>build({preset,seed:5,vars});
  assert.ok(n({crowd:16}).foes.length>n({crowd:8}).foes.length*1.8);
  assert.ok(Math.abs(n({tough:340}).foes[0].hp/n({tough:170}).foes[0].hp-2)<.01);
  assert.equal(n({walls:3}).props.filter(p=>p.kind==='wall').length,9);
  assert.throws(()=>mapRecipe({preset:'nope'}),RangeError);
  assert.throws(()=>mapRecipe({vars:{speed:2}}),RangeError);
  assert.throws(()=>mapRecipe({vars:{crowd:NaN}}),RangeError);
  assert.throws(()=>mapRecipe({mix:{ghost:1}}),RangeError);
});
test('the HP conversion table is the engine\'s own number for each allowed par',()=>{
  const d=MAP_VARS.troops;
  for(let t=d.min;t<=d.max;t+=d.step){
    const real=growthEncounterScale(content,campaignGrowthReference(t),'bweapon:smg');
    assert.ok(Math.abs(mapHpScale(t)-real)<1e-6,`${t}: ${mapHpScale(t)} / ${real}`);
  }
  assert.equal(Object.keys(MAP_HP_SCALE).length,(150-d.min)/d.step+1); // one row per allowed par up to the reference cap
});
test('types name only real guns, ammo, captains and road foes; 기본 favours nothing',()=>{
  for(const t of Object.values(MAP_TYPES)){
    assert.ok(t.fits.guns.every(id=>GUNS[id])&&t.fits.ammo.every(id=>AMMO[id])&&t.fits.heroes.every(id=>HEROES[id]));
    assert.ok(Object.keys(t.mix).every(k=>MAP_FOES[k]&&content.battle.require('bfoe','bfoe:'+k)));
  }
  assert.deepEqual(Object.values(MAP_TYPES.basic.fits).flat(),[]);
});
test('twelve C02 stages are drawn by type: the first five once each, then 보급로 in every later region; never double-tuned, the others keep their road',()=>{
  const ids=Object.keys(C02_MAP_TYPES);
  assert.deepEqual(ids.filter(id=>C02_MAP_TYPES[id].type==='supply').map(id=>id.split(':')[0]),['C02-P02','C02-P03','C02-P04','C02-P05','C02-P05','C02-P06','C02-P06']);
  assert.deepEqual(Object.values(C02_MAP_TYPES).map(x=>x.type).filter(t=>t!=='supply').sort(),Object.keys(MAP_TYPES).filter(t=>t!=='supply').sort());
  for(const profile of C02_STAGES){
    const level=prepareC02CampaignLevel(profile.chapterLevel),typed=C02_MAP_TYPES[profile.id];
    assert.equal(level.mapType,typed?.type);
    if(!typed)continue;
    assert.ok(!c02BalanceIds.includes(profile.id));assert.equal(c02BossHpMul(profile.chapterLevel),1);
    assert.equal(level.stageId,profile.id);assert.equal(level.bossId,profile.bossId);assert.equal(level.cycle,2);
    assert.notEqual(level.attempt,prepareLevel(profile.sourceLevel,1).attempt); // a saved run of the old road restarts
    const text=stageTypeText(prepareCampaignStageDefinition(profile.chapterLevel,2));
    assert.equal(text.name,MAP_TYPES[typed.type].name);assert.ok(text.line);
  }
  assert.equal(ids.length,12);
});
test('guarded 보급로 (user decision 2026-12-23): hazards stand only in the crates\' own lane, and 이슬 with 짤랑 beats either alone',()=>{
  const guarded=Object.entries(C02_MAP_TYPES).filter(([,x])=>x.vars.guard);
  assert.deepEqual(guarded.map(([id])=>id),['C02-P05:11','C02-P06:8','C02-P06:13']);
  const play=(L,hero,sup=[])=>[1,2,3].reduce((a,seed)=>{const r=playStage(content,L,{hero,supports:sup.map(id=>({id,lv:10})),unit:['medic','sniper','rocket'][seed-1],seed});assert.ok(r.won,hero+' L'+L);return a+r.troops;},0);
  for(const L of [66,78,83]){
    const level=prepareC02CampaignLevel(L),crates=level.props.filter(p=>p.reward?.type==='men'),near=z=>crates.find(c=>c.z-z>0&&c.z-z<=13);
    const text=stageTypeText(prepareCampaignStageDefinition(L,2));
    assert.deepEqual(text.fits.heroes,['puppy','sprite']);assert.match(text.line,/위험물/);
    // The guarded crates' hazards keep to the crate's half of the road, so walking past on the other side costs nothing.
    let lanes=0;for(const h of [...level.saws.map(x=>({x:x.x,z:x.z})),...level.rocks,...level.mines]){const c=near(h.z);if(c&&Math.abs(h.x-(c.x0+c.x1)/2)<=1.9)lanes++;}
    assert.ok(lanes>=12,'L'+L+' '+lanes);
  }
  // APPROVED-DIFF 2026-12-28 (user decision, CD-BAL §3.25): crates now charge 짤랑's skill, so alone on this crate road she grew from 830 to 930 troops
  // and 이슬 leading (884) no longer passes her. The pair is still the best squad with 짤랑 in front (1,234), so the comparison takes the better order.
  const alone={sprite:play(78,'sprite'),puppy:play(78,'puppy')},lead=play(78,'sprite',['puppy']);
  assert.ok(lead>alone.sprite*1.15);assert.ok(Math.max(lead,play(78,'puppy',['sprite']))>Math.max(alone.sprite,alone.puppy)*1.15);
});
test('보급로: crates carry about half of the growth, so the captain of crates arrives with clearly more troops',()=>{
  for(const L of [28,48]){
    const level=prepareC02CampaignLevel(L),men=level.props.filter(p=>p.reward?.type==='men');
    assert.equal(men.length,6);assert.ok(men.reduce((a,p)=>a+p.reward.v,0)>=level.par*.3,'L'+L);
    const arrive=hero=>[1,2,3].reduce((a,seed)=>a+playStage(content,L,{hero,unit:['medic','sniper','rocket'][seed-1],seed}).troops,0);
    assert.ok(arrive('puppy')>arrive('mungchi')*1.05,'L'+L);
  }
});
test('older roads use the same five names; a repeated name is written once',()=>{
  const mix=(...ids)=>stageTypeText({encounterMix:{primary:{id:ids[0],label:'x'},secondary:ids[1]?{id:ids[1],label:'병력·상자 적음'}:null}}).name;
  assert.equal(mix('T0'),'기본');assert.equal(mix('T1','T5'),'대량발생 · 정예 등장');
  assert.equal(mix('T2','T3'),'험난한 길');assert.equal(mix('T5','T4'),'정예 등장 · 병력·상자 적음');
});
test('the wall quest of the 험난한 길 stage is earned by a squad that keeps to the opened gap',()=>{
  const s=playStage(content,4,{hero:'mungchi',unit:'medic'});
  assert.ok(s.won);assert.equal(s.facts.lossesByCause.prop??0,0);
});
test('추격전 (user request 2026-12-28): a few 질주 좀비 run ahead of their wave; the road keeps its bodies and gets no more HP; 거구 stays slow',()=>{
  const level=build({preset:'basic',seed:7}),was=JSON.stringify(level),made=sendChasers(level),sent=made.foes.filter(f=>f.as==='chaser');
  assert.equal(JSON.stringify(level),was);assert.equal(made.foes.length,level.foes.length);
  assert.ok(sent.length>=CHASE.count*2&&sent.length<=CHASE.count*CHASE.packs&&sent.length%CHASE.count===0);
  const hp=l=>l.foes.reduce((a,f)=>a+f.hp,0);assert.ok(hp(made)<=hp(level)+.01);
  const old=new Map(level.foes.map(f=>[f.id,f]));
  for(const f of sent){assert.equal(old.get(f.id).kind,'grunt');assert.ok(f.z<old.get(f.id).z&&f.z>level.arenaZ*CHASE.from-CHASE.lead);assert.equal(f.spd,CHASE.speed);}
  for(const f of made.foes)if(f.as!=='chaser'){const o=old.get(f.id);assert.deepEqual([f.kind,f.elite,f.spd,f.x,f.z],[o.kind,o.elite,o.spd,o.x,o.z]);assert.ok(f.hp<=o.hp+.01);}
});
test('추격전: one bite takes the same share of a small squad and of a large one, and the sortie card names the map',()=>{
  const L=[...C02_CHASED][0],level=prepareC02CampaignLevel(L),text=stageTypeText(prepareCampaignStageDefinition(L,2));
  assert.deepEqual([text.name,text.line,text.fits.heroes],[CHASE.name,CHASE.line,['bori','newt']]);
  const one=level.foes.find(f=>f.as==='chaser'),lane={...level,foes:[{...one,x:0,z:30,hp:9e6,max:9e6}],props:[],rows:[],saws:[],rocks:[],mines:[],fires:[],pads:[],winds:[],divs:[],lanes:[],marks:[],flames:[]};
  const lost=n=>{const s=createCampaignSession({level:lane,content,runId:'chase',bossGap:8,start:n,biome:level.mapId});for(let t=0;t<600;t++){s.step({dir:0});const now=s.checkpoint().battle.squad.n;if(now<n)return (n-now)/n;}return 0;};
  for(const n of [40,400])assert.ok(Math.abs(lost(n)-.15)<=.02,n+': '+lost(n));
});
