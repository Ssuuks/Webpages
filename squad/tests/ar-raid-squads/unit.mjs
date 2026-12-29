/* 방어전 분대가 실제로 하는 일(2026-12-28 사용자 결정, work/defense-remaster/RESCUE-JOIN.md '분대가 하는 일').
   공병조 바리케이드가 다시 서는지, 정찰조 조명탄이 적을 느리게 하는지, 한 일이 화면과 결과에 적히는지 실제 방어전 판으로 본다. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {RAID,RAID_SP,BOSS_GAP,buildRaid,newRaid,raidRow} from '../../assets/core.js';
import {biomeOf} from '../../assets/roster.js';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {createRaidSession} from '../../assets/battle/raid-session.js';
import {contentOf} from '../ar-cd-e05bc/content.mjs';
import {battle,restore} from '../ar-cd-e05bc/helpers.mjs';
import {syncCampaignView,campaignBotInput} from '../../assets/battle/campaign-view.js';
import {SQUAD_FLARE,SQUAD_WALL_REBUILD} from '../../assets/catalog/battle-facilities.js';
import {CLASSES,crewResultStats} from '../../assets/guard.js';

const content=await createProductBattleContent();
/** 한 판. units = 분대, tx = 서 있을 자리(없으면 자동 조작) */
function play({k=8,c=1,size=1,units=[],tx,facilities},seen=()=>{}){
  const row=raidRow(c,k),level=buildRaid(k,c),scout=units.find(u=>u.cls==='scout');
  const s=newRaid({k,c,n:Math.round(row.n*size),gun:row.gun,armor:row.armor,units,lead:{id:'mungchi',lv:3},fixedFront:true,...(scout?{flare:scout.grade}:{}),...(facilities?{facilities}:{})});
  const b=createRaidSession({content,level,screen:s,runId:'squads',biome:biomeOf(level.L).id,bossGap:BOSS_GAP,armorPerLevel:RAID.armor});
  for(let i=0;i<60*150&&!b.result();i++){syncCampaignView(s,b,{events:i>0});seen(s,b);b.step(tx===undefined?campaignBotInput(s):{tx,skill:false});}
  syncCampaignView(s,b,{events:true});seen(s,b);
  return {s,r:b.result(),facts:b.settlementFacts()};
}
const U=(cls,grade=1)=>[{cls,grade}];

const crewLog=log=>s=>{for(const e of s.ev)if(e.t.startsWith('crew'))log.push({at:s.t,...e});};

test('공병조 바리케이드는 부서져도 정한 시간 뒤에 다시 서서 또 막는다',()=>{
  const log=[];
  // APPROVED-DIFF 2026-12-29: 병사 수가 아니라 정한 양을 버티므로, 작은 수비대로 벽이 두 번 부서지는 열째 밤을 본다. 다시 세우는 규칙은 같다.
  const {s,r,facts}=play({k:10,c:2,size:.7,units:U('engineer',1)},crewLog(log));
  const only=t=>log.filter(e=>e.t===t),broke=only('crewBreak'),built=only('crewBuild');
  assert.ok(broke.length>=2&&built.length>=1,JSON.stringify({broke:broke.length,built:built.length}));
  built.forEach((e,i)=>assert.ok(Math.abs(e.at-broke[i].at-SQUAD_WALL_REBUILD)<.05,'부서진 뒤 정한 시간'));
  const saved=only('crewBlock').reduce((a,e)=>a+e.n,0),gear=s.crewGear.find(g=>g.cls==='engineer');
  assert.equal(saved,gear.contribution.absorbed,'화면에 적은 수 = 실제로 막은 수');
  assert.ok(only('crewBlock').some(e=>e.at>built[0].at),'다시 선 것도 막았다');
  assert.deepEqual(facts.townFacilities,[],'마을 시설이 아니다');
  assert.equal(facts.runOnlyFacilities.length,1);
  assert.deepEqual(crewResultStats(s),[{cls:'engineer',grade:1,saved,rebuilt:built.length}]);
  assert.equal(r.facilities.length,1);
});

// APPROVED-DIFF 2026-12-29: 바리케이드가 길을 막으므로 앞에 선 마을 것이 먼저 버티고, 공병조 것은 뒤에서 둘째 줄이 된다.
test('마을 바리케이드가 앞에서 먼저 막고, 부서지면 공병조 것이 뒤에서 막는다',()=>{
  const log=[],first={};
  play({k:10,c:2,units:U('engineer',1),facilities:[{id:'barricade',level:1,active:true}]},s=>{
    crewLog(log)(s);
    const town=s.raid.facilities[0],crew=s.crewGear[0];
    assert.ok(town.z>crew.z);
    if(first.at===undefined&&(town.contribution.absorbed>0||crew.contribution.absorbed>0)){first.at=s.t;first.crew=crew.contribution.absorbed;first.town=town.contribution.absorbed;}
    if(first.second===undefined&&crew.contribution.absorbed>0)first.second=town.state;
  });
  assert.ok(first.town>0&&first.crew===0);assert.equal(first.second,'BROKEN');
});

test('정찰조 조명탄은 길 위의 적을 정한 시간 동안 느리게 하고, 등급이 오르면 더 오래 간다',()=>{
  const slowed=grade=>{
    const log=[];let ticks=0,least=1;
    const {s}=play({k:8,units:U('scout',grade)},x=>{crewLog(log)(x);for(const f of x.foes)if(f.slowT>x.t){ticks++;least=Math.min(least,f.spd/f.top);}});
    const flares=log.filter(e=>e.t==='crewFlare');
    assert.ok(flares.length>=2);
    for(let i=1;i<flares.length;i++)assert.ok(flares[i].at-flares[i-1].at>=SQUAD_FLARE.every-.05,'간격');
    assert.ok(flares.every(e=>e.secs===SQUAD_FLARE.secs[grade-1]));
    assert.ok(Math.abs(least-SQUAD_FLARE.slow)<1e-6,'느려진 걸음 '+least);
    assert.deepEqual(crewResultStats(s),[{cls:'scout',grade,flares:flares.length}]);
    return ticks/flares.length;
  };
  assert.ok(slowed(3)>slowed(1));
  let none=0;play({k:8},s=>{none+=s.foes.filter(f=>f.slowT>s.t).length;});
  assert.equal(none,0,'정찰조가 없으면 느려지지 않는다');
});

test('특수병을 데려가는 분대의 피해와 되살린 병사도 결과에 실제 수로 적힌다',()=>{
  let displayed=0;
  const {s,r}=play({k:8,c:2,units:[{cls:'sniper',grade:2},{cls:'heavy',grade:2},{cls:'medic',grade:2}]},screen=>{
    for(const e of screen.ev)if(e.t==='recovered')displayed+=e.n;
    assert.equal(displayed,screen.stats.healed,'매 틱 실제로 복귀한 수만 한 번씩 표시');
  });
  assert.equal(displayed,r.troops.healed);
  const by=Object.fromEntries(crewResultStats(s).map(x=>[x.cls,x]));
  assert.ok(by.sniper.damage>0&&by.heavy.damage>0);
  assert.ok(by.sniper.share>0&&by.sniper.share+by.heavy.share<1);
  assert.ok(by.medic.healed>0&&by.medic.healed<=r.troops.healed);
  for(const c of CLASSES)assert.equal(!!RAID_SP[c.id],!!c.sp,c.id);
});

test('부서진 채로 저장했다 열어도 같은 때에 다시 선다. rebuild가 없는 것은 부서진 채 남는다',async()=>{
  const wall=(key,extra)=>({namespace:'bfacility',id:'bfacility:'+key,source:'t',data:{label:key,attack:1,dur:{value:.6,per:'troops'},behavior:{kind:'barricade',...extra}}});
  const C=await contentOf({battle:[wall('again',{rebuild:2}),wall('once',{})]});
  const foes=[0,1,2,3,4,5].map(i=>({z:4+i*2,x:0,def:'bfoe:ogre'}));
  const a=battle({content:C,squad:'bsquad:raid',mode:{win:'none'},facilities:[{def:'bfacility:once',x:0,z:1},{def:'bfacility:again',x:0,z:1}],stage:{foes}});a.command({kind:'grantTroops',n:100});
  const list=bt=>bt.state().raidFac.list;
  for(let i=0;i<1200&&list(a)[1].state!=='BROKEN';i++)a.step({tx:0});
  assert.equal(list(a)[1].state,'BROKEN');assert.equal(list(a)[1].c.absorbed,list(a)[1].durMax);
  assert.equal(list(a)[0].state,'READY','다시 서는 것이 먼저 닳고 남은 것만 넘어온다');
  const b=restore(JSON.parse(JSON.stringify(a.checkpoint())),C);
  for(let i=0;i<150;i++){a.step({tx:0});b.step({tx:0});}
  assert.deepEqual(a.checkpoint(),b.checkpoint());
  assert.equal(list(a)[1].c.acts,1);
  assert.equal(list(a)[0].state==='BROKEN'?list(a)[0].next:null,null);
});
