// Chapter one roads (mode/c01-campaign.js): troops rise stage by stage under a thousand, plain stages by default, story stages carry
// their own set pieces, nothing appears before its first stage, and the real session plays them.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {createCampaignSession,mainStoryLevel} from '../../assets/battle/campaign-session.js';
import {C01_FIRST,C01_SCENES,c01Growth,c01Map,c01News,c01Troops,prepareC01CampaignLevel} from '../../assets/mode/c01-campaign.js';
import {prepareCampaignStageDefinition,stageTypeText} from '../../assets/mode/campaign-stage-definition.js';
import {MAP_TYPES,buildMap,mapRecipe} from '../../assets/mode/map-types.js';
import {C1_LEVELS,P01_END,isC1NamedEncounter,isWorldEnd} from '../../assets/c1.js';
import {BOSS_GAP,ROAD,START_N,coinsFor,levelTag,prepareLevel,stageTag,starGoals} from '../../assets/core.js';
import {productNarrativeDefinitions} from '../../assets/catalog/narrative-product.js';
import {biomeOf} from '../../assets/roster.js';
import {standardFormations} from '../../tools/combat-stage-recipes.mjs';
import {playStage} from '../../tools/map-type-check.mjs';

const content=await createProductBattleContent(),levels=Array.from({length:C1_LEVELS},(_,i)=>prepareC01CampaignLevel(i+1));
const STORY=Object.keys(C01_SCENES).map(Number);

test('troops rise on every stage and stay under a thousand; the road and the crowd grow with them',()=>{
  levels.forEach((lv,i)=>{assert.equal(lv.L,i+1);assert.equal(lv.par,c01Troops(i+1));if(i)assert.ok(lv.par>levels[i-1].par,'L'+lv.L);});
  assert.ok(levels[0].par<=50&&levels.at(-1).par>=700&&levels.at(-1).par<1000);
  const plain=(a,b)=>levels.slice(a-1,b).filter(x=>x.mapType==='basic'),mean=(list,f)=>list.reduce((n,x)=>n+f(x),0)/list.length;
  for(const f of [x=>x.foes.length,x=>x.arenaZ])assert.ok(mean(plain(1,35),f)<mean(plain(36,75),f)&&mean(plain(36,75),f)<mean(plain(76,115),f));
});
test('plain map by default; every fifth stage and every named boss stage has its own type and line',()=>{
  for(let L=1;L<=C1_LEVELS;L++){
    const story=L%5===0||isC1NamedEncounter(L)||isWorldEnd(L);
    assert.equal(STORY.includes(L),story,'L'+L);
    if(story){assert.ok(Object.hasOwn(MAP_TYPES,C01_SCENES[L].type)&&C01_SCENES[L].type!=='basic','L'+L);assert.ok(C01_SCENES[L].line.length<=34,'L'+L+' '+C01_SCENES[L].line.length);}
    else assert.equal(levels[L-1].mapType,'basic','L'+L);
  }
  assert.equal(new Set(STORY.map(L=>C01_SCENES[L].line)).size,STORY.length);
  assert.deepEqual([...new Set(STORY.map(L=>C01_SCENES[L].type))].sort(),['elite','rough','swarm','trick']);
});
test('nothing stands on the road before its first stage, and every listed piece is used',()=>{
  const seen={foes:new Set(),traps:new Set(),walls:new Set(),boxes:new Set(),gates:new Set()};
  const on={},put=(kind,k,L)=>{(on[L]??=new Set()).add(kind+':'+k);assert.ok(C01_FIRST[kind][k]<=L,`L${L} ${kind} ${k}`);seen[kind].add(k);};
  for(const lv of levels){
    for(const f of lv.foes)put('foes',f.elite??f.kind,lv.L);
    for(const p of lv.props){
      if(p.reward)put('boxes',p.reward.type==='unit'?p.reward.k:p.reward.type,lv.L);
      else if(Object.hasOwn(C01_FIRST.walls,p.kind))put('walls',p.kind,lv.L);else put('traps',p.kind,lv.L);
    }
    for(const [list,k] of [['saws','saw'],['rocks','rock'],['fires','fire'],['winds','wind'],['divs','fork']])if(lv[list].length)put('traps',k,lv.L);
    assert.equal(lv.mines.length,0,'mines start in chapter two');
    for(const r of lv.rows){
      if(r.cells.some(c=>c.op==='unit')){for(const c of r.cells)if(c.op==='unit')put('boxes',c.k,lv.L);continue;}
      put('gates',r.cells.length===1?'shoot':r.cells.length===3?'trio':r.cells.some(c=>c.op==='mul')?'mul':r.cells.some(c=>c.op==='div')?'div':r.cells.some(c=>c.v<0)?'minus':'add',lv.L);
    }
  }
  for(const [kind,set] of Object.entries(seen))assert.deepEqual([...set].sort(),Object.keys(C01_FIRST[kind]).sort(),kind);
  // The sortie card announces a piece on its first stage, so it has to stand there.
  for(const [kind,rows] of Object.entries(C01_FIRST))for(const [k,L] of Object.entries(rows))assert.ok(on[L]?.has(kind+':'+k),`${k} on L${L}`);
});
test('the story stage stands on what its line says',()=>{
  const at=L=>levels[L-1],kinds=(L,k)=>at(L).props.filter(p=>p.kind===k).length,foe=(L,...k)=>at(L).foes.filter(f=>k.includes(f.elite??f.kind)).length/at(L).foes.length;
  assert.ok(kinds(5,'wall')>=9);assert.ok(kinds(10,'cage')>=1&&foe(10,'brute')>.1);assert.ok(at(20).winds.length>=3&&kinds(20,'wall')>=6);
  assert.ok(at(25).props.some(p=>p.reward?.k==='sniper')&&foe(25,'shield')>.3);assert.ok(kinds(30,'door')>=9);assert.ok(foe(35,'shield','ice')>.6);
  assert.ok(kinds(40,'wall')>=12&&foe(40,'bomb')>.3);assert.ok(kinds(45,'drum')>=6&&foe(45,'cart')>.3);assert.ok(kinds(50,'roll')>=6);assert.ok(at(55).saws.length>=9&&kinds(55,'wall')>=12);
  assert.ok(foe(60,'spit')>.4);assert.ok(at(65).foes.length>1.4*at(64).foes.length);assert.ok(kinds(70,'wall')>=12&&foe(70,'mycelium')>.2);assert.ok(at(71).rocks.length>=16);assert.ok(foe(75,'split')>.2);
  assert.ok(foe(80,'firez')>.3&&kinds(80,'wall')>=6&&kinds(80,'drum')>=6);assert.ok(at(85).fires.length>=6&&foe(85,'cart')>.3);assert.ok(foe(90,'firez')>.3&&kinds(90,'shutter')>=6);assert.ok(at(91).fires.length>=8&&at(91).props.filter(p=>p.reward).length>=3);
  assert.ok(at(105).props.some(p=>p.reward?.type==='lucky'));assert.ok(foe(106,'shield','brute')>.6);assert.ok(kinds(110,'shutter')>=12);
  assert.equal(Math.max(...levels.map(x=>x.foes.length)),at(115).foes.length);
});
test('every regional boss stage is a hard one: grade, coins and a heavier road; the easy stage comes after it',()=>{
  for(let L=5;L<=C1_LEVELS;L++){
    const want=isWorldEnd(L)?'super':isC1NamedEncounter(L)||L%5===0?'hard':isC1NamedEncounter(L-1)||L%5===1?'rest':'';
    assert.equal(stageTag(L).tag,want,'L'+L);assert.equal(levels[L-1].tag,want,'L'+L);assert.equal(levels[L-1].params.tag,want,'L'+L);
  }
  assert.deepEqual([70,71,72,91,92,106,107].map(L=>stageTag(L).tag),['hard','hard','rest','hard','rest','hard','rest']);
  const none={stats:{kills:0,coins:0},squad:{sp:[]}};assert.equal(coinsFor({L:71,cycle:1},none,true,0),Math.round((10+142)*1.5));
  // Chapter two and the lent older roads keep their grade.
  assert.equal(levelTag(71).tag,'rest');assert.equal(stageTag(71,2).tag,levelTag(71,2).tag);
});
test('the sortie card names what is new on that stage and nothing else',()=>{
  const firsts=new Set(Object.values(C01_FIRST).flatMap(Object.values));
  for(let L=1;L<=C1_LEVELS;L++){const t=c01News(L);assert.equal(!!t,firsts.has(L),'L'+L);assert.ok(!t.includes('undefined'),t);}
  assert.match(c01News(5),/질주 좀비.*바리케이드/);assert.match(c01News(81),/불/);assert.equal(c01News(6),'');
});
test('the road is playable: inside the lanes, before the arena, in order, and the same every time',()=>{
  for(const lv of levels){
    for(const o of [...lv.foes,...lv.props,...lv.rows,...lv.saws,...lv.rocks,...lv.fires,...lv.winds])assert.ok(o.z>=0&&o.z<lv.arenaZ,'L'+lv.L);
    for(const f of lv.foes)assert.ok(Math.abs(f.x)<=ROAD&&f.hp>0,'L'+lv.L);
    for(const r of lv.rows){assert.equal(r.cells[0].x0,-ROAD);assert.equal(r.cells.at(-1).x1,ROAD);}
    assert.ok(lv.fires.every(f=>f.x-f.w/2>-ROAD-1&&f.w<ROAD),'one side always stays free of fire');
    assert.deepEqual(prepareC01CampaignLevel(lv.L),lv);
  }
  for(const L of [0,1.5,C1_LEVELS+1])assert.throws(()=>c01Map(L),RangeError);
});
test('the session reads a generated map as it is: no older route, opening or boss table on top',()=>{
  for(const L of [8,10,11,18,63]){
    const level=levels[L-1],s=createCampaignSession({content,level,runId:'c01:'+L,biome:biomeOf(L).id,bossGap:BOSS_GAP,star3Troops:starGoals(level.par,level).three,start:20,growthV3:true}).checkpoint().battle.config;
    assert.equal(mainStoryLevel(level,{growthV3:true}),level);
    assert.equal(s.mode.arena.hp,level.bossHp,'L'+L);assert.deepEqual(s.stage.foes.map(f=>f.z),level.foes.map(f=>f.z));
  }
});
test('the sortie card shows the type and the line of that stage',()=>{
  assert.deepEqual([1,7,30].map(L=>{const {name,line}=stageTypeText(prepareCampaignStageDefinition(L));return [name,line];}),
    [['기본','적을 헤치고 달리는 보통 길'],['기본','여러 적과 벽이 섞인 보통 길'],['험난한 길',C01_SCENES[30].line]]);
  assert.equal(stageTypeText(prepareCampaignStageDefinition(77)).line,MAP_TYPES.basic.line);
  // Advice is shown only where bots measured it on these roads.
  assert.deepEqual([90,65].map(L=>stageTypeText(prepareCampaignStageDefinition(L)).fits.guns),[['marksman'],[]]);
});
test('unknown pieces are refused, and a recipe without them keeps the plain set',()=>{
  for(const pieces of [{walls:['glass']},{doors:['wall']},{traps:[]}])assert.throws(()=>mapRecipe({pieces}),RangeError);
  const base=prepareLevel(3,1),lv=buildMap(mapRecipe({preset:'rough',seed:4}),base);
  assert.ok(lv.props.every(p=>p.kind==='wall'||p.kind==='crate'));
});
test('before the first settlement every stage is winnable without upgrades, since shop and help are still closed',()=>{
  for(let L=1;L<=P01_END;L++){
    assert.deepEqual([c01Growth(L).start,c01Growth(L).fire],[0,0]);
    const r=playStage(content,L,{chapter:1,hero:L>1?'mungchi':null,heroLv:1,start:START_N,fire:0,unit:'medic'});
    assert.ok(r.won,'L'+L);
  }
  assert.ok(c01Growth(P01_END+1).fire>0);
});
test('every story stage opens with a scene before its first sortie',()=>{
  const at=(d,kind)=>d.data.condition.children?.find(x=>x.metric?.kind===kind)?.value;
  const cards=productNarrativeDefinitions().filter(d=>d.data.trigger==='card'&&at(d,'trigger-cycle')===1).map(d=>at(d,'trigger-level'));
  assert.deepEqual(STORY.filter(L=>!cards.includes(L)),[]);
});
test('mycelium foes stand from stage 70 on, in the forest only',()=>{
  const at=Array.from({length:115},(_,i)=>i+1).filter(L=>prepareCampaignStageDefinition(L).foes.some(f=>JSON.stringify(f).includes('mycelium')));
  assert.equal(at[0],70);assert.ok(at.includes(71)&&at.every(L=>L<=75),at.join());
});
test('a squad that clears the road well and then stands still loses on every story stage, and wins by moving',()=>{
  const wins=[];
  const run=(L,hold)=>{const f=standardFormations(L,{locked:true}).find(x=>x.profile==='average').loadout;
    return playStage(content,L,{chapter:1,hero:f.hero?.id,heroLv:f.hero?.lv,start:f.start,fire:f.fire,unit:'medic',hold});};
  const fitted=[45,50,70,85,90,105];
  for(const L of STORY)for(const hold of fitted.includes(L)?[0,-3,3]:[0]){const r=run(L,hold);assert.ok(r.troops>0,'L'+L+' reached');if(r.won)wins.push(L+'@'+hold+':'+r.left);}
  assert.deepEqual(wins,[]);
  for(const L of fitted){const r=run(L,null);assert.ok(r.won&&r.left>=r.troops*.6,`L${L} moving ${r.left}/${r.troops}`);}
});
test('a stage may give its boss a heavier blow; other stages keep the definition',()=>{
  const arena=L=>{const level=prepareCampaignStageDefinition(L);return createCampaignSession({content,level,runId:'atk:'+L,biome:level.mapId??biomeOf(L).id,bossGap:BOSS_GAP,start:32}).checkpoint().battle.config.mode.arena;};
  assert.deepEqual([70,90,105].map(L=>arena(L).attack),[10,20,20]);assert.equal('attack' in arena(71),false);
  const level={...prepareCampaignStageDefinition(90),bossAttack:-1};
  assert.throws(()=>createCampaignSession({content,level,runId:'bad',biome:'lava',bossGap:BOSS_GAP,start:32}),/arena/);
});
test('an ordinary player clears each region with troops near the plan, never above a thousand',()=>{
  for(const L of [1,8,15,22,35,40,55,63,75,83,95,103,115]){
    const f=standardFormations(L,{locked:true}).find(x=>x.profile==='average').loadout,r=playStage(content,L,{chapter:1,hero:f.hero?.id,heroLv:f.hero?.lv,start:f.start,fire:f.fire,unit:'medic'});
    assert.ok(r.won,'L'+L);assert.ok(r.arrive>.5&&r.troops<1000,`L${L} ${r.troops}`);
  }
});
