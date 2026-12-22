// 보스 대결: 보스마다 다른 본싸움 + 기존 공격, 대왕은 연속기 추가. 결정론 · 복원 · 공정성 · 실제 단계에서 보이는지.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {createCampaignSession,restoreCampaignSession} from '../../assets/battle/campaign-session.js';
import {newCampaignDisplay,syncCampaignView} from '../../assets/battle/campaign-view.js';
import {endlessBossDef} from '../../assets/battle/endless-product.js';
import {bossHudModel,patIcon} from '../../assets/battle/hud-status.js';
import {questFactsFromBattle} from '../../assets/battle/campaign-quest-facts.js';
import {troopScale,LANES} from '../../assets/battle/boss-duel.js';
import {prepareLevel,segInfo,BOSS_GAP} from '../../assets/core.js';
import {biomeOf,BOSS_PAT} from '../../assets/roster.js';
import {ICONS} from '../../assets/pix/art.js';
import {actorRegion} from '../../assets/pix/bg3-native-roster.js';
import {arenaBot,runBossStage} from '../../tools/boss-duel-check.mjs';

const content=await createProductBattleContent(),clone=x=>JSON.parse(JSON.stringify(x));
const EMPTY=['rows','foes','props','saws','marks','divs','lanes','pads','winds','fires','rocks','mines','zones'];
function arena(id,{troops=120,hp=20000,runId='boss-duel'}={}){
  const level=structuredClone(prepareLevel(40,1));for(const k of EMPTY)level[k]=[];level.arenaZ=8;level.bossHp=hp;
  const s=createCampaignSession({content,level,runId,biome:'desert',bossGap:BOSS_GAP,start:troops,fire:0,weapon:'rifle',battleProfile:{bossId:'bboss:'+id}});
  return {s,level};
}
function play(id,{seconds=45,bot='careful',each=()=>{},...o}={}){
  let {s,level}=arena(id,o);const steer=bot==='still'?()=>0:arenaBot({react:.35}),cues=[];
  for(let i=0;i<60*seconds&&!s.result();i++){const v=s.view();s.step({tx:v.phase==='arena'?steer(v):0});cues.push(...s.cues().map(c=>({...c,t:v.t})));s=each(s,i,level)??s;}
  return {s,cues};
}
const NAMED=['desert','snow','city','forest','lava','park'],duels=content.battle.list('bboss').filter(b=>b.data.style);
const roles=id=>content.battle.require('bboss','bboss:'+id).data.patterns.map(p=>p.role);

test('six named bosses open different fights; each king keeps that fight and adds its own combo',()=>{
  assert.equal(duels.length,13);
  assert.equal(new Set(NAMED.map(id=>roles(id)[0])).size,6);
  const combos=NAMED.map(id=>{const k=content.battle.require('bboss','bboss:'+id+'-king').data;assert.equal(k.patterns.at(-1).kind,'combo');return k.patterns.at(-1).role;});
  assert.equal(new Set(combos).size,6);
  for(const id of NAMED)assert.ok(roles(id).some(r=>['slam','double','volley','wide','line'].includes(r)),id+' keeps shipped attacks');
});

test('every declared act really runs, with the shipped basics mixed in and an exposed window to win',()=>{
  for(const id of [...NAMED,...NAMED.map(x=>x+'-king')]){
    const {cues}=play(id),seen=new Set(cues.filter(c=>c.kind==='pattern'&&c.ok).map(c=>roles(id)[c.pat]));
    if(cues.some(c=>c.kind==='bossStagger'&&c.charge))seen.add('charge'); // a broken charge was still thrown
    for(const r of roles(id))assert.ok(seen.has(r),`${id} never used ${r}: ${[...seen]}`);
    if(id.endsWith('-king'))assert.ok(cues.some(c=>c.kind==='bossCombo'),id);
    if(!id.startsWith('lava'))assert.ok(cues.some(c=>c.kind==='bossRest'),id+' never exposed');
    else assert.ok(cues.some(c=>c.kind==='bossRecoil'),id+' drum never hurt the boss');
  }
});

test('the exposed boss takes more damage from the same squad',()=>{
  // Best full second of each state: shots already in the air at the start of the window were fired before it.
  const best={open:0,rest:0},log=[];
  play('park',{seconds:12,hp:60000,each:s=>{const b=s.view().boss;if(b)log.push([b.hp,b.duel.rest>0?'rest':'open']);}});
  for(let i=60;i<log.length;i++)if(log.slice(i-60,i+1).every(x=>x[1]===log[i][1]))best[log[i][1]]=Math.max(best[log[i][1]],log[i-60][0]-log[i][0]);
  assert.ok(best.open>0&&Math.abs(best.rest/best.open-1.8)<.15,JSON.stringify(best));
});

test('same input gives the same fight, and a checkpoint taken inside any act resumes it exactly',()=>{
  for(const id of ['desert-king','snow-king','city-king','forest-king','lava-king','park-king','grand']){
    const o={seconds:30,hp:9000},a=play(id,o).s,b=play(id,{...o,each:(s,i)=>i%97===0&&!s.result()?restoreCampaignSession({content,checkpoint:clone(s.checkpoint())}):null}).s;
    assert.deepEqual(clone(b.checkpoint()),clone(a.checkpoint()),id);
  }
});

test('a broken duel record is refused on restore',()=>{
  const {s}=play('forest',{seconds:6});const c=clone(s.checkpoint());assert.ok(c.battle.foes.boss.duel);
  for(const patch of [{k:99},{rest:null},{split:{pat:99}},{combo:{pat:0,v:0,i:0,t0:0,k:1}}]){
    const bad=clone(c);Object.assign(bad.battle.foes.boss.duel,patch);assert.throws(()=>restoreCampaignSession({content,checkpoint:bad}),JSON.stringify(patch));
  }
});

test('combos are fair: at every judged moment some reachable lane is safe',()=>{
  const speed=9; // the real lateral speed is 16 m/s
  for(const {id,data} of duels)for(const p of data.patterns.filter(x=>x.kind==='combo'))for(const steps of p.combo){
    let lanes=[0,1,2],at=0;
    for(const s of steps.filter(x=>x.lanes&&!x.feint)){
      const safe=[0,1,2].filter(i=>!s.lanes.includes(i)),t=s.t+s.warn,tempo=p.tempo??1;
      assert.ok(safe.length,id+' '+p.role);
      for(const from of lanes)assert.ok(safe.some(to=>Math.abs(LANES[to]-LANES[from])/speed<=Math.max(s.warn,t-at)*tempo),`${id} ${p.role} at ${t}`);
      lanes=safe;at=t;
    }
  }
});

test('hits follow the troops that entered: sublinear, bounded, monotonic',()=>{
  let last=0;for(const n of [1,20,80,300,1000,1e6]){const k=troopScale(n);assert.ok(k>=last&&k>=.35&&k<=8);last=k;}
  assert.equal(troopScale(80),1);assert.ok(troopScale(800)<10);
});

test('the endless great king changes its fight twice and wears a sprite its region has loaded',()=>{
  assert.equal(endlessBossDef(6),'bboss:grand');assert.equal(endlessBossDef(12),'bboss:grand');
  for(const seg of [1,2,3,4,5,7])assert.equal(endlessBossDef(seg),'bboss:'+biomeOf(segInfo(seg).L).id);
  const d=content.battle.require('bboss','bboss:grand').data;
  assert.equal(actorRegion({group:'boss-named',id:d.look}),biomeOf(segInfo(6).L).id);
  const phases=new Set(),used=new Set();play('grand',{seconds:120,hp:14000,troops:200,each:s=>{const b=s.view().boss;if(b){phases.add(b.phase);if(b.duel.act)used.add(b.duel.act);}}});
  assert.deepEqual([...phases],[0,1,2]);for(const r of ['rollcall','split','corner'])assert.ok(used.has(r),r+': '+[...used]);
});

test('the screen adapter shows the act and never mistakes scenery for zombies',()=>{
  const shown={city:0,forest:0,snow:0,lava:0},labels=new Set();
  for(const id of Object.keys(shown)){
    let screen;
    play(id,{seconds:16,each:(s,_,level)=>{
      screen??=newCampaignDisplay(level);syncCampaignView(screen,s,{events:true});
      if(id==='city')shown.city+=screen.props.some(p=>p.kind==='wall')&&!screen.foes.length;
      if(id==='forest')shown.forest+=screen.bossClones.length===2&&!screen.foes.some(f=>f.elite==='decoy');
      if(id==='snow')shown.snow+=screen.foes.some(f=>f.look==='sentry'&&!f.elite);
      if(id==='lava')shown.lava+=screen.foes.some(f=>f.elite==='rolling-drum');
      for(const m of bossHudModel(screen))labels.add(m.label);
    }});
  }
  for(const [id,n] of Object.entries(shown))assert.ok(n>10,id+' '+n);
  for(const r of ['wall','split','rollcall'])assert.ok(labels.has(BOSS_PAT[r].do),r+': '+[...labels]);
  assert.ok([...labels].some(x=>x.startsWith('빈틈!')));
});

test('every pattern of every boss has a name, a description and an existing icon',()=>{
  for(const {id,data} of content.battle.list('bboss'))for(const p of data.patterns){
    assert.ok(BOSS_PAT[p.role]?.name&&BOSS_PAT[p.role].text().length>5,id+' '+p.role);assert.ok(ICONS[patIcon(p.role)],p.role);
  }
});

test('burning drums count for drum quests, boss walls for wall quests, decoys for neither',()=>{
  const f=questFactsFromBattle({outcome:'won',kills:{byDef:{'bfoe:hot-drum':2,'bfoe:wall-weak':1,'bfoe:decoy':2,'bfoe:grunt':3}},stats:{rewards:[],kills:{'special:rocket':{'bfoe:hot-drum':1,'bfoe:wall':1,'bfoe:grunt':2}}},troops:{end:1,peak:1,byCause:{}},contributions:{byRole:{}}},()=>null);
  assert.equal(f.drums,2);assert.equal(f.walls,1);assert.equal(f.specialKills,2);
});

test('real stages: an average formation sees the fight and wins it; finals show their combo',()=>{
  for(const L of [5,10,15,40,75,95]){
    const r=runBossStage(content,L);assert.equal(r.outcome,'won','L'+L);assert.ok(r.acts>=2&&r.seconds>=10&&r.seconds<=60,JSON.stringify(r));
    if(r.boss.endsWith('-king'))assert.ok(r.combos>=1,JSON.stringify(r));
  }
});
