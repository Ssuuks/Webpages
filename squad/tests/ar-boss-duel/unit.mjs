// 보스 대결: 보스마다 다른 본싸움 + 기존 공격, 대왕은 연속기 추가. 결정론 · 복원 · 공정성 · 실제 단계에서 보이는지.
import {prepareC02CampaignLevel} from '../../assets/mode/c02-campaign.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {createCampaignSession,restoreCampaignSession} from '../../assets/battle/campaign-session.js';
import {newCampaignDisplay,syncCampaignView} from '../../assets/battle/campaign-view.js';
import {endlessBossDef} from '../../assets/battle/endless-product.js';
import {bossHudModel,patIcon} from '../../assets/battle/hud-status.js';
import {questFactsFromBattle} from '../../assets/battle/campaign-quest-facts.js';
import {chapterFight,actUpdate,awayFromGap,bossInterval,bossTempo,rhythmDelay,laneOrders,styleMove,troopScale,LANES} from '../../assets/battle/boss-duel.js';
import {prepareLevel,segInfo,BOSS_GAP} from '../../assets/core.js';
import {BIOMES,BOSS_PAT} from '../../assets/roster.js';
import {ICONS} from '../../assets/pix/art.js';
import {actorRegion} from '../../assets/pix/bg3-native-roster.js';
import {C1_LEVELS,c1BossDef,isMidBossDef} from '../../assets/c1.js';
import {arenaBot,runBossStage} from '../../tools/boss-duel-check.mjs';
import {tempoProbe} from '../../tools/boss-tempo-check.mjs';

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

test('arena HP scales once at entry for duels and parade carts',()=>{
  for(const id of ['park','parade','mid-coal','mid-lost-giant']){
    const {s}=arena(id,{hp:20000});
    for(let i=0;i<300&&!s.view().boss;i++)s.step({tx:0});
    assert.equal(s.view().boss.maxHp,21000,id);
  }
});

test('six named bosses open different fights; each king keeps that fight and adds its own combo',()=>{
  assert.equal(duels.length,19); // 6 named, 6 finals, 6 midbosses, the endless great king
  assert.equal(new Set(NAMED.map(id=>roles(id)[0])).size,6);
  const combos=NAMED.map(id=>{const k=content.battle.require('bboss','bboss:'+id+'-king').data;assert.equal(k.patterns.at(-1).kind,'combo');return k.patterns.at(-1).role;});
  assert.equal(new Set(combos).size,6);
  for(const id of NAMED)assert.ok(roles(id).some(r=>['slam','double','volley','wide','line'].includes(r)),id+' keeps shipped attacks');
});

test('every declared act really runs, with the shipped basics mixed in and an exposed window to win',()=>{
  for(const id of [...NAMED,...NAMED.map(x=>x+'-king')]){
    const {cues}=play(id,{seconds:75}),seen=new Set(cues.filter(c=>c.kind==='pattern'&&c.ok).map(c=>roles(id)[c.pat]));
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
  play('park',{seconds:20,hp:60000,each:s=>{const b=s.view().boss;if(b)log.push([b.hp,b.duel.rest>0?'rest':'open']);}});
  for(let i=60;i<log.length;i++)if(log.slice(i-60,i+1).every(x=>x[1]===log[i][1]))best[log[i][1]]=Math.max(best[log[i][1]],log[i-60][0]-log[i][0]);
  assert.ok(best.open>0&&Math.abs(best.rest/best.open-1.8)<.15,JSON.stringify(best));
});

test('same input gives the same fight, and a checkpoint taken inside any act resumes it exactly',()=>{
  for(const id of ['desert-king','snow-king','city-king','forest-king','lava-king','park-king','grand','mid-coal']){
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
  for(const seg of [1,2,3,4,5,7])assert.equal(endlessBossDef(seg),'bboss:'+BIOMES[segInfo(seg).biome].id);
  const d=content.battle.require('bboss','bboss:grand').data;
  assert.equal(actorRegion({group:'boss-named',id:segInfo(6).mapId+'-king'}),segInfo(6).mapId);   // endless-product.js dresses it in its region's king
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

test('no hit is ever multiplied for standing still, and a scene always asks for another lane',()=>{
  // Same boss, same squad size: later hits on a squad that never moved cost what the first one did (troops, not a growing rate).
  const {cues}=play('park',{seconds:14,bot:'still',troops:3000,hp:900000}),by={};
  for(const c of cues)if(c.kind==='loss'&&c.cause==='boss')(by[c.unit.slice(0,1)+c.role+Math.round(c.raw)]??=0,by[c.unit.slice(0,1)+c.role+Math.round(c.raw)]++);
  assert.ok(Object.values(by).some(n=>n>=2),'equal repeated hits: '+JSON.stringify(by));assert.ok(Object.keys(by).length<=3,JSON.stringify(by));
  for(const [id,foe] of [['city','wall-weak'],['lava','hot-drum']])for(const spot of [-3.3,-1.7,0,2,3.3]){
    const run=arena(id,{runId:'lane:'+spot}).s;let f;
    for(let i=0;i<600&&!f;i++){run.step({tx:spot});f=run.view().foes.find(x=>x.def==='bfoe:'+foe);}
    assert.ok(Math.abs(f.x-run.view().squad.x)>2.8,id+' '+spot);
  }
});

// Independent review of PR #643 (2026-12-22): frost slowed the entity but not the duel movement.
test('a slow reaches every duel movement: walk, side step, hop, retreat and split drift; a pounce keeps its judged time',()=>{
  const run=(id,duel,speed,canMove=true,ticks=20)=>{
    const d=content.battle.require('bboss','bboss:'+id).data,e={x:3,z:27,moveSpeed:speed,canMove,hp:1,maxHp:1},from={...e};
    const b={l2:1,phase:0,tele:[],rep:null,pats:[],duel:{walk:1.3,back:null,hop:null,split:null,wave:null,combo:null,rest:0,nextHop:0,...duel}};
    const ctx={st:{clock:{t:5},squad:{x:-3,z:0,n:100},foes:{active:[],boss:b},rng:{ai:[1,2,3,4]}},def:()=>d,cue(){},l2:{move:(_,x,z)=>Object.assign(e,{x,z}),body:()=>e}};
    for(let i=0;i<ticks;i++){if(!actUpdate(ctx,b,e,d))styleMove(ctx,b,e,d,1.3);ctx.st.clock.t+=1/60;}
    return {dx:Math.abs(e.x-from.x),dz:Math.abs(e.z-from.z)};
  };
  const near=(a,b,why)=>assert.ok(Math.abs(a-b)<1e-6,why+': '+a+' vs '+b);
  for(const [id,duel,keys] of [['desert',{},['dx','dz']],['snow',{},['dx','dz']],['city',{},['dx','dz']],['forest',{},['dx','dz']],['lava',{},['dx','dz']],
    ['mid-yeti',{},['dx','dz']],['snow',{back:60},['dz']],['forest',{split:{pat:0,until:99,acc:0,find:9,z:27}},['dz']]]){
    const full=run(id,duel,1.3),slow=run(id,duel,1.3*.75),held=run(id,duel,0,false);
    for(const k of keys){assert.ok(full[k]>0,id+' moves '+k);near(slow[k],full[k]*.75,id+' '+k);near(held[k],0,id+' held '+k);}
  }
  const hop=()=>({hop:{r:0,air:.5,x0:3,x1:-3,z0:27,z1:25}}),full=run('park',hop(),1.3),slow=run('park',hop(),1.3*.75);
  near(slow.dx,full.dx*.75,'hop');near(slow.dz,full.dz*.75,'hop');near(run('park',hop(),0,false).dx,0,'held hop');
  const pounce=()=>({hop:{r:0,strike:true,air:1.6,x0:3,x1:-3,z0:27,z1:3.4}});near(run('park',pounce(),.5).dz,run('park',pounce(),1.3).dz,'pounce');
});

test('product frost rounds hold the walking boss back exactly like the L2 slow says, and normal rounds do not',()=>{
  const walked=(id,ammo)=>{
    const level=structuredClone(prepareLevel(40,1));for(const k of EMPTY)level[k]=[];level.arenaZ=8;level.bossHp=4e6;
    const s=createCampaignSession({content,level,runId:'frost',biome:'desert',bossGap:BOSS_GAP,start:120,fire:0,weapon:'rifle',ammo,battleProfile:{bossId:'bboss:'+id}});
    let moved=0,ticks=0,last=null,slowed=0;
    for(let i=0;i<60*30&&ticks<90;i++){s.step({tx:0});const b=s.view().boss;if(!b)continue;
      const walk=last&&!b.duel.act&&b.z<last-1e-9;if(walk){moved+=last-b.z;ticks++;slowed+=b.speed<level.params.bossWalk-1e-9;}last=b.z;}
    return {pace:moved/ticks,slowed:slowed/ticks};
  };
  for(const id of ['desert','mid-lost-giant','snow','forest']){
    const plain=walked(id,[]),frost=walked(id,[{id:'frost'}]);
    assert.equal(plain.slowed,0);assert.ok(frost.slowed>.3,id+' was slowed '+JSON.stringify(frost));
    assert.ok(Math.abs(frost.pace/plain.pace-(1-.25*frost.slowed))<.03,id+' '+JSON.stringify({plain,frost}));
  }
});

test('midbosses fight like their region boss, scaled down: same style and act, weaker, slower, no combo',()=>{
  const pairs=[['mid-lost-giant','desert'],['mid-yeti','snow'],['mid-demolition','city'],['mid-mycelium','forest'],['mid-coal','lava'],['mid-conductor','park']];
  const OWN={'mid-yeti':'snowball','mid-coal':'coal','mid-conductor':'march'}; // acts that belong to the body, not to the region boss
  for(const [mid,named] of pairs){
    const m=content.battle.require('bboss','bboss:'+mid).data,n=content.battle.require('bboss','bboss:'+named).data;
    const line=({advance,...s})=>s; // the same line to hold; a midboss leaves it sooner, for one short trip
    if(mid!=='mid-conductor')assert.deepEqual(line(m.style),line(n.style),mid); // the conductor stands back and conducts
    if(m.style.advance){assert.ok(m.style.advance.first<=n.style.advance.first,mid);assert.ok(m.style.advance.routes.every(r=>r.length<=2&&r.filter(s=>s.close).length<=1),mid);}
    assert.equal(m.patterns[0].role,OWN[mid]??n.patterns[0].role,mid);
    assert.ok(m.attack<n.attack&&m.gap>n.gap&&m.tier<n.tier,mid);
    assert.ok(m.patterns.length<=n.patterns.length&&!m.patterns.some(p=>p.kind==='combo'),mid);
    const {cues}=play(mid,{seconds:40,hp:9000}),roleOf=i=>m.patterns[i].role;
    assert.ok(cues.some(c=>c.kind==='pattern'&&c.ok&&roleOf(c.pat)===m.patterns[0].role)||cues.some(c=>c.kind==='bossStagger'&&c.charge),mid+' showed its act');
  }
  const walls=play('mid-demolition',{seconds:6,each:s=>{const w=s.view().foes.filter(f=>f.def==='bfoe:wall');if(w.length)assert.equal(w.length,2);}});assert.ok(walls);
  let decoys=0;play('mid-mycelium',{seconds:6,each:s=>{decoys=Math.max(decoys,s.view().foes.filter(f=>f.def==='bfoe:decoy').length);}});assert.equal(decoys,1);
});

test('the conductor band steps together on the beat and opens him once it is broken; the coal worker throws coal, not drums',()=>{
  const {s}=arena('mid-conductor',{hp:60000,troops:200}),steps=new Map();let moving=0,halted=0,mixed=0,rest=0;
  for(let i=0;i<60*12&&!s.result();i++){const v=s.view(),b=v.foes.filter(f=>f.def==='bfoe:band'),d=b.filter(f=>steps.has(f.id)).map(f=>steps.get(f.id)-f.z>1e-6);
    if(d.length){if(d.every(Boolean))moving++;else if(!d.some(Boolean))halted++;else mixed++;}
    steps.clear();for(const f of b)steps.set(f.id,f.z);s.step({tx:0});rest+=s.cues().filter(c=>c.kind==='bossRest').length;}
  assert.ok(moving>20&&halted>20,JSON.stringify({moving,halted}));assert.equal(mixed,0);assert.ok(rest>=1);
  const seen=new Set();play('mid-coal',{seconds:10,hp:60000,each:s=>{for(const f of s.view().foes)seen.add(f.def);}});assert.deepEqual([...seen],['bfoe:hot-coal']);
});

test('the screen stops the band on the halting beat: no speed, planted feet, one half stride per beat',()=>{
  const {s}=arena('mid-conductor',{hp:60000,troops:200}),level=structuredClone(prepareLevel(40,1));let screen,prev=null;const seen={go:0,halt:0,feet:new Set()};
  for(let i=0;i<60*6&&!s.result();i++){
    screen??=newCampaignDisplay(level);syncCampaignView(screen,s,{events:true});
    const band=screen.foes.filter(f=>f.look==='band'),raw=s.view().foes.find(f=>f.def==='bfoe:band');
    s.step({tx:0});const next=raw&&s.view().foes.find(f=>f.id===raw.id);
    if(!band.length)continue;
    assert.equal(new Set(band.map(f=>JSON.stringify(f.march))).size,1,'the band shares one beat');
    const {march,spd}=band[0];assert.equal(spd===0,march.halt);
    if(next&&!s.result())assert.equal(next.z<raw.z-1e-9,!march.halt,'the picture and the body move together');
    if(march.halt){seen.halt++;assert.ok(Number.isInteger(march.stride));if(prev?.halt)assert.equal(march.stride,prev.stride);seen.feet.add((2+Math.floor(march.stride*4+1e-6))&7);}else seen.go++;
    prev=march;
  }
  assert.ok(seen.go>20&&seen.halt>20,JSON.stringify(seen));assert.deepEqual([...seen.feet].sort(),[2,6]);
});

test('a broken roll or recoil record is refused on restore, and a sound one continues the same',()=>{
  const grab=(id,def)=>{const {s}=arena(id,{hp:60000,troops:60});for(let i=0;i<60*20;i++){s.step({tx:0});const f=s.view().foes.find(x=>x.def===def);if(f&&i%3===0)return s;}throw Error(id+' showed no '+def);};
  const bad=(c,def,patch)=>{const x=clone(c);patch(x.battle.foes.active.find(f=>f.def===def),x);return ()=>restoreCampaignSession({content,checkpoint:x});};
  const ball=grab('mid-yeti','bfoe:snowball'),b=clone(ball.checkpoint());
  for(const grow of [undefined,null,5,{},{z:10},{z:null,attack:5},{z:'10',attack:5},{z:1e9,attack:5},{z:10,attack:0},{z:10,attack:-1},{z:10,attack:1e15},{z:10,attack:null},{z:10,attack:5,extra:1}])
    assert.throws(bad(b,'bfoe:snowball',f=>{if(grow===undefined)delete f.grow;else f.grow=grow;}),JSON.stringify(grow));
  const coal=grab('mid-coal','bfoe:hot-coal'),k=clone(coal.checkpoint());
  for(const patch of [{pat:9},{pat:1},{damage:null},{damage:-1},{damage:1e16},{within:99},{extra:1}])assert.throws(bad(k,'bfoe:hot-coal',f=>{f.recoil={...f.recoil,...patch};}),JSON.stringify(patch));
  assert.throws(bad(k,'bfoe:hot-coal',f=>{f.grow={z:10,attack:5};}),'only a growing body keeps a roll');
  for(const [live,c] of [[ball,b],[coal,k]]){const again=restoreCampaignSession({content,checkpoint:clone(c)});for(let i=0;i<240;i++){live.step({tx:0});again.step({tx:0});}assert.deepEqual(clone(again.checkpoint()),clone(live.checkpoint()));}
});

test('the yeti rolls one snowball down the squad column: it grows with distance, breaks into an opening, and can be left behind',()=>{
  const track=(o,steer)=>{const {s}=arena('mid-yeti',o),seen=[],out={seen,rest:0,lost:0,sentry:0};
    for(let i=0;i<60*9&&!s.result();i++){const v=s.view(),b=v.foes.find(f=>f.def==='bfoe:snowball');out.sentry+=v.foes.some(f=>f.def==='bfoe:sentry');if(b)seen.push({r:b.r,x:b.x,z:b.z,sx:v.squad.x});
      s.step({tx:steer(b,v)});for(const c of s.cues()){if(c.kind==='bossRest')out.rest++;if(c.kind==='loss'&&c.cause==='foe')out.lost+=c.amount;}}
    return out;};
  const hold=track({hp:20000},()=>0),leave=track({hp:900000,troops:10},(b,v)=>b?(b.x>0?-4:4):v.squad.x);
  assert.equal(hold.sentry,0);assert.ok(hold.seen.length>30);assert.ok(Math.abs(hold.seen[0].x-hold.seen[0].sx)<.6,'aimed at the squad');
  assert.ok(hold.seen[0].r<.7&&hold.seen.every((b,i,a)=>!i||b.z>a[i-1].z||b.r>=a[i-1].r-1e-9),'grows while it rolls');
  assert.ok(hold.rest>=1,'broken ball opens the boss');
  assert.ok(Math.max(...leave.seen.map(b=>b.r))>1.35,'full size when it is not broken');assert.equal(leave.lost,0,'the other lane is safe');assert.ok(leave.rest>=1);
});

// 2026-12-23 user: bosses only drifted left and right at the far end; melee ones should come up and hit.
const MELEE={snow:'sweep',city:'crush','mid-yeti':'stamp','mid-demolition':'stamp','mid-coal':'stamp',lava:'pound','snow-king':'sweep','city-king':'crush','lava-king':'pound'},STEPS=['forest','park','mid-mycelium','mid-conductor','forest-king','park-king'];
test('every boss leaves its line: melee ones come up to the squad, strike and walk back; the others step in and out',()=>{
  for(const id of [...Object.keys(MELEE),...STEPS]){
    const gaps=[],style=content.battle.require('bboss','bboss:'+id).data.style;let strikes=0,tooFar=0;
    play(id,{seconds:id.endsWith('-king')?48:32,hp:2e5,troops:600,each:s=>{const v=s.view();if(!v.boss)return;const gap=v.boss.z-v.squad.z;gaps.push(gap);
      for(const c of s.cues())if(c.kind==='pattern'&&c.ok&&roles(id)[c.pat]===MELEE[id]){strikes++;if(gap>6)tooFar++;}}});
    const near=Math.min(...gaps),at=gaps.findIndex(g=>g<near+.5);
    if(MELEE[id]){assert.ok(near<5.2,id+' came to '+near);assert.ok(strikes>=Math.min(...style.advance.routes.map(r=>r.filter(s=>s.close).length)),id+' struck '+strikes);assert.equal(tooFar,0,id+' struck from afar');}
    else assert.ok(near<=8,id+' came to '+near);
    assert.ok(Math.max(...gaps.slice(at))>=Math.min(style.keep,13)-1.5,id+' went back to '+Math.max(...gaps.slice(at)));
  }
});

test('a close strike misses a squad that steps out of its warning, costs one that stays, and opens the boss only when it misses',()=>{
  for(const id of ['snow','city','lava','mid-yeti','mid-demolition','mid-coal']){
    const run=dodge=>{const {s}=arena(id,{troops:900,hp:9e5}),out={fired:0,lost:0,open:0,early:0};
      for(let i=0;i<60*24&&!s.result();i++){const v=s.view(),w=v.telegraphs.find(t=>t.source==='boss'&&roles(id)[t.pat]===MELEE[id]);
        s.step({tx:w&&dodge?(w.x>0?-4.4:4.4):0});const c=s.cues();
        if(c.some(x=>x.kind==='pattern'&&x.ok&&roles(id)[x.pat]===MELEE[id])){out.fired++;out.lost+=c.filter(x=>x.kind==='loss'&&x.cause==='boss').reduce((n,x)=>n+x.amount,0);out.open+=c.some(x=>x.kind==='bossRest');}
        else if(w&&w.judgeAt>v.t+.05&&c.some(x=>x.kind==='loss'&&x.cause==='boss')&&!v.telegraphs.some(t=>t!==w&&t.source==='boss'))out.early++;}
      return out;};
    const stay=run(false),leave=run(true);
    assert.ok(stay.fired&&stay.lost>0,id+' '+JSON.stringify(stay));assert.ok(leave.fired&&leave.lost===0,id+' '+JSON.stringify(leave));
    assert.equal(stay.open,0,id);assert.equal(leave.open,leave.fired,id);assert.equal(stay.early,0,id);
  }
});

test('a boss never walks up behind something it threw: the strike and a rolling body do not come together',()=>{
  for(const id of ['lava','lava-king','mid-coal']){
    let visits=0;play(id,{seconds:60,hp:4e5,troops:90,each:s=>{const v=s.view();
      if(s.cues().some(c=>c.kind==='bossAdvance')){visits++;assert.equal(v.foes.filter(f=>['bfoe:hot-drum','bfoe:hot-coal'].includes(f.def)&&f.z>v.squad.z-.5).length,0,id);}}});
    assert.ok(visits>=1,id+' '+visits);
  }
});

// 2026-12-26 full balance: the snow bosses were still past 20 m when their bodies fell, so 산탄총 (16 m) never reached the opening it had earned.
test('a boss that sends rows or walls down the road follows them into 산탄총 reach, first wave included',()=>{
  for(const id of ['snow','city','mid-yeti','mid-demolition']){
    const nearest=[];let was=false;
    play(id,{seconds:40,hp:9e5,troops:600,each:s=>{const v=s.view(),on=!!v.boss&&v.foes.length>0;if(on&&!was)nearest.push(99);if(on)nearest[nearest.length-1]=Math.min(nearest.at(-1),v.boss.z-v.squad.z);was=on;}});
    assert.ok(nearest.length>=2&&nearest.slice(0,2).every(d=>d<=14),id+' '+nearest.map(d=>d.toFixed(1)));
  }
});

test('half HP lost during an advance never leaves the boss in the squad\'s face: it walks back before it calls anyone',()=>{
  for(const id of ['snow','snow-king','grand']){
    let during=0,called=0;
    // APPROVED-DIFF 2026-12-26: the boss follows its bodies down, so half HP falls at other moments; two more squads keep the king's case covered.
    for(const [hp,troops=300] of [[5e3],[7e3],[9e3],[12e3],[16e3],[2e4],[25e3],[3e4],[4e4],[1e4,150],[15e3,600]]){
      const {s}=arena(id,{troops,hp});let visiting=false;
      for(let i=0;i<60*40&&!s.result();i++){s.step({tx:0});const v=s.view();if(!v.boss)continue;const gap=v.boss.z-v.squad.z;
        for(const c of s.cues()){if(c.kind==='bossPhase'&&visiting)during++;if(c.kind==='pattern'&&c.ok&&['rollcall','split'].includes(roles(id)[c.pat])){called++;assert.ok(gap>=9,`${id} hp ${hp} called from ${gap.toFixed(1)}`);}}
        visiting=gap<14&&!v.boss.duel.act;}
    }
    assert.ok(called>=2&&(during>=1||id==='grand'),id+' '+JSON.stringify({during,called}));
  }
});

test('a broken advance record is refused on restore, and a sound one continues the same',()=>{
  const {s}=arena('snow',{hp:9e5,troops:600});let c=null;
  for(let i=0;i<60*30&&!c;i++){s.step({tx:0});const x=s.checkpoint();if(x.battle.foes.boss?.duel.adv)c=clone(x);}
  assert.ok(c,'saw an advance');
  const at={route:0,stop:0};
  for(const adv of [{},{from:1,at:null,left:1},{...at,from:1,at:null},{...at,from:1,at:'2',left:1},{...at,from:1,at:null,left:-1},{...at,from:1,at:null,left:1.5},{route:9,stop:0,from:1,at:null,left:1},{route:0,stop:9,from:1,at:null,left:1}]){
    const bad=clone(c);bad.battle.foes.boss.duel.adv=adv;assert.throws(()=>restoreCampaignSession({content,checkpoint:bad}),JSON.stringify(adv));
  }
  for(const k of ['nextAdv','calm']){const bad=clone(c);bad.battle.foes.boss.duel[k]=null;assert.throws(()=>restoreCampaignSession({content,checkpoint:bad}),k);}
  const again=restoreCampaignSession({content,checkpoint:clone(c)});for(let i=0;i<600;i++){s.step({tx:0});again.step({tx:0});}
  assert.deepEqual(clone(again.checkpoint()),clone(s.checkpoint()));
});

// 2026-12-24 user: the way in and out and the wall wait were free damage. The boss now throws whenever it has warned nothing.
const asks=v=>v.telegraphs.some(t=>t.source==='boss'&&t.kind!=='summon'&&t.kind!=='light');
// A body about to arrive asks for a place to stand by itself; anything else must be a warning.
const arriving=v=>v.foes.some(f=>f.z-v.squad.z>-.5&&f.z-v.squad.z<8);
test('no free time: walking in or out and rolling walls or balls, the boss asks the squad to move again within three seconds',()=>{
  for(const id of [...NAMED,'mid-lost-giant','mid-yeti','mid-demolition','mid-mycelium','mid-coal','mid-conductor']){
    let run=0,longest=0,seen=0,quiet=0;
    play(id,{seconds:40,hp:9e4,troops:600,each:s=>{const v=s.view(),b=v.boss;if(!b)return;
      if(b.duel.rest>0||b.duel.push||asks(v)||arriving(v)){run=0;}else{run++;quiet++;longest=Math.max(longest,run);}seen++;}});
    assert.ok(longest<=60*3,id+' left '+(longest/60).toFixed(1)+' s free');assert.ok(quiet/seen<=.45,id+' free share '+(quiet/seen).toFixed(2));
  }
});
// 2026-12-28: 이슬의 덩굴이 벽 한 장만 2초 붙잡으면 나머지 줄은 지나가고, 빈 칸에서 돌아오던 부대가 늦게 온 벽에 병력의 3분의 1을 잃었다.
test('a rolling wall is an obstacle: hero roots, stuns and pushes never pull one slab out of its row',()=>{
  for(const id of ['bfoe:wall','bfoe:wall-weak']){const d=content.battle.require('bfoe',id).data;assert.equal(d.targetLabel,'prop',id);assert.equal(d.pushable,false,id);}
  for(const hero of ['sprite','mungchi','fox','newt','eutteum']){
    const level=structuredClone(prepareLevel(40,1));for(const k of EMPTY)level[k]=[];level.arenaZ=8;level.bossHp=9e5;
    const s=createCampaignSession({content,level,runId:'wall-'+hero,biome:'desert',bossGap:BOSS_GAP,start:300,fire:0,weapon:'rifle',battleProfile:{bossId:'bboss:mid-demolition'},hero:{id:hero,lv:5,charge:100}});
    const steer=arenaBot({react:.35});let rows=0;
    for(let i=0;i<60*40&&!s.result();i++){
      s.step({tx:s.view().boss?steer(s.view()):0,autoSkill:true});
      const w=s.view().foes.filter(f=>f.def.startsWith('bfoe:wall')).map(f=>f.z).sort((a,b)=>a-b);
      // Two rows may share the road; slabs of one row stay side by side.
      for(let j=1;j<w.length;j++)assert.ok(w[j]-w[j-1]<.05||w[j]-w[j-1]>3,`${hero}: ${w.map(z=>z.toFixed(2))}`);
      if(w.length>1)rows++;
    }
    assert.ok(rows>60,hero+' met no wall row');
  }
});

test('a throw never traps the squad: none starts while a wall is too near to come back or still beside it, and dodging costs nothing',()=>{
  for(const id of ['mid-demolition','city']){
    // APPROVED-DIFF 2026-12-26: 40 → 45 s. The boss now stands nearer to the wall it rolled and waits for it a little more often.
    const {s}=arena(id,{troops:900,hp:9e5}),steer=arenaBot({react:.2});let thrown=0,last=null,wall=0,jab=0;
    for(let i=0;i<60*45&&!s.result();i++){const v=s.view(),t=v.telegraphs.find(t=>t.quick);
      if(t&&t.at!==last){last=t.at;thrown++;for(const f of v.foes)if(f.def.startsWith('bfoe:wall')){const dz=f.z-v.squad.z,touch=f.r+1.3;assert.ok(dz<-touch||(dz-touch)/f.speed>=1.4,`${id} thrown with a wall at ${dz.toFixed(1)} m`);}}
      s.step({tx:v.boss?steer(v):0});for(const c of s.cues())if(c.kind==='loss'){if(c.cause==='foe')wall+=c.amount;else jab+=c.amount;}}
    assert.ok(thrown>=12,id+' threw '+thrown);if(id==='mid-demolition')assert.equal(wall+jab,0,id); // the city walls also ask for fire; ar-boss-warning checks every boss for a way out
  }
});
test('the route goes back and forth: attacks from middle distance and from up close in one trip, and the boss walks while its throw is in the air',()=>{
  for(const id of ['snow','city','lava']){
    const {s}=arena(id,{troops:900,hp:9e4}),trips=[],steer=arenaBot({react:.35});let walked=0,z=null;
    for(let i=0;i<60*60&&!s.result();i++){const v=s.view();s.step({tx:v.boss?steer(v):0});const n=s.view(),b=n.boss;if(!b)continue;const gap=b.z-n.squad.z;
      for(const c of s.cues()){if(c.kind==='bossAdvance')trips.push([]);if(c.kind==='pattern'&&c.ok&&trips.length)trips.at(-1).push(gap<6?'near':gap<14?'mid':'far');}
      if(z!==null&&Math.abs(b.z-z)>.05&&n.telegraphs.some(t=>t.quick))walked++;z=b.z;}
    assert.ok(trips.length>=2,id);assert.ok(trips.slice(0,-1).every(t=>t.includes('near')&&t.includes('mid')),id+' '+JSON.stringify(trips));assert.ok(walked>60,id+' '+walked);
  }
});
test('a king still gets its combo turn: throws and basics never take it',()=>{
  for(const id of NAMED.map(x=>x+'-king')){const {cues}=play(id,{seconds:60,hp:9e4,troops:900});assert.ok(cues.some(c=>c.kind==='bossCombo'),id);}
});
test('a throw keeps its mark in a checkpoint, and only a throw may carry it',()=>{
  const {s}=arena('city',{hp:9e5,troops:600});let c=null;
  for(let i=0;i<60*20&&!c;i++){s.step({tx:0});const x=s.checkpoint();if(x.battle.foes.boss?.tele.some(t=>t.quick))c=clone(x);}
  assert.ok(c);const bad=clone(c);delete bad.battle.foes.boss.tele.find(t=>t.quick).quick;assert.throws(()=>restoreCampaignSession({content,checkpoint:bad}));
  const again=restoreCampaignSession({content,checkpoint:clone(c)});for(let i=0;i<600;i++){s.step({tx:0});again.step({tx:0});}assert.deepEqual(clone(again.checkpoint()),clone(s.checkpoint()));
});

test('real stages: a midboss shows its act and an average squad clears it',()=>{
  for(const L of [1,4,9,17,24,33,39,47,59,83,99]){const r=runBossStage(content,L,{bot:'person1'});assert.equal(r.outcome,'won','L'+L);assert.ok(r.seconds>=7,JSON.stringify(r));assert.ok(r.acts>=1||r.lost['boss-clash'],JSON.stringify(r));}
});

// The stages of chapter one where a named boss or a final waits. ar-c01-stand checks every other stage.
const BOSS_STAGES=Array.from({length:C1_LEVELS},(_,i)=>i+1).filter(L=>!isMidBossDef(c1BossDef(L)));
test('real stages: an average squad that never moves loses to every named boss and final it reaches',()=>{
  const wins=[];
  for(const L of BOSS_STAGES)for(const bot of ['still','still-4','still4']){
    const r=runBossStage(content,L,{bot});
    assert.ok(r.seconds>0,'L'+L+' reached');if(r.outcome==='won')wins.push(L+':'+bot);
  }
  for(const L of [15,25,40,55,70])for(const bot of ['still','still-4','still4']){const r=runBossStage(content,L,{bot,chapter:2});assert.ok(r.seconds>0);if(r.outcome==='won')wins.push('2:'+L+':'+bot);}
  assert.deepEqual(wins,[]);
  // C02 L15, L55 and L70 are won by a moving squad in ar-cd-bal, with their length and acts.
  for(const L of [25,40])assert.equal(runBossStage(content,L,{bot:'person1',chapter:2}).outcome,'won','2:'+L);
  // L50 must remain winnable with a normal reaction delay and occasional missed warnings.
  const city=runBossStage(content,50,{bot:'person1'});assert.equal(city.outcome,'won',JSON.stringify(city));
});

test('real stages: an average formation sees the fight and wins it; finals show their combo',()=>{
  for(const L of [5,10,15,40,75,95]){
    const r=runBossStage(content,L);assert.equal(r.outcome,'won','L'+L);assert.ok(r.acts>=2&&r.seconds>=10&&r.seconds<=60,JSON.stringify(r));
    if(r.boss.endsWith('-king'))assert.ok(r.combos>=1,JSON.stringify(r));
  }
});

function rematch(L,{troops=120,hp=20000,cycle=2,weapon='rifle'}={}){
  const level=structuredClone(prepareC02CampaignLevel(L));
  for(const k of EMPTY)level[k]=[];
  level.arenaZ=8;level.bossHp=hp;level.cycle=cycle;
  return createCampaignSession({content,level,runId:'rematch',biome:level.mapId,bossGap:BOSS_GAP,start:troops,weapon});
}

test('2장 지역 보스는 같은 보스의 1장 전투와 다른 첫 기술과 대응 안내를 보여 준다',()=>{
  for(const [L,tactic,label] of [[25,'escort','얼음'],[40,'swap','반대로'],[55,'twin','증기']]){
    for(const cycle of [1,2]){
      const s=rematch(L,{cycle});
      for(let i=0;i<240&&!s.view().foes.length;i++)s.step({tx:0});
      const v=s.view(),foes=v.foes;
      assert.equal(v.boss.duel.tactic,cycle===2?tactic:undefined);
      if(L===25){
        const ball=foes.find(f=>f.def==='bfoe:snowball'),guards=foes.filter(f=>f.def==='bfoe:sentry');
        assert.equal(guards.length,21);
        if(cycle===2)assert.ok(ball.x===v.squad.x&&guards.every(f=>ball.z<f.z));
        else assert.equal(ball,undefined);
      }
      if(L===55){
        assert.equal(foes.length,cycle);
        if(cycle===2)assert.ok(foes[0].z<foes[1].z&&Math.abs(foes[0].x-foes[1].x)>2.9);
      }
      if(cycle===2){
        const screen=newCampaignDisplay(prepareC02CampaignLevel(L));syncCampaignView(screen,s);
        assert.ok(bossHudModel(screen).some(x=>x.label.includes(label)));
      }
    }
  }
});

test('뽀글이는 분신과 한 번만 자리를 바꾸고 추적 사격으로 빈틈을 열 수 있다',()=>{
  let s=rematch(40),swaps=0,found=false;
  const steer=arenaBot({react:.25});
  for(let i=0;i<650&&!found;i++){
    const v=s.view();s.step({tx:steer(v)});
    const b=s.view().boss;
    if(v.boss?.duel.tactic==='swap'&&b.duel.tactic==='swapped'){
      swaps++;
      assert.ok(Math.abs(v.boss.x-b.x)>2.9);
      assert.ok(s.view().foes.some(f=>f.def==='bfoe:decoy'&&Math.abs(f.x-v.boss.x)<.1));
      const cp=clone(s.checkpoint());
      s=restoreCampaignSession({content,checkpoint:cp});
      assert.equal(s.view().boss.duel.tactic,'swapped');
      cp.battle.foes.boss.duel.split.swapped=1;
      assert.throws(()=>restoreCampaignSession({content,checkpoint:cp}));
    }
    found=s.cues().some(c=>c.kind==='bossRest'&&c.why==='found');
  }
  assert.equal(swaps,1);assert.ok(found);
});

test('화르륵의 두 드럼통을 가까이서 깨면 각각 보스 체력이 줄어든다',()=>{
  const s=rematch(55),steer=arenaBot({react:.25});
  let hits=0;
  for(let i=0;i<340;i++){
    const v=s.view();s.step({tx:steer(v)});
    if(s.cues().some(c=>c.kind==='bossRecoil')){
      hits++;assert.ok(v.boss.hp-s.view().boss.hp>=1200);
    }
  }
  assert.equal(hits,2);
});

test('빙수의 눈덩이는 보초보다 먼저 닿고 옆으로 피하면 병력을 잃지 않는다',()=>{
  function incoming(dodge){
    const s=rematch(25,{troops:40,hp:900000});
    let seen=false,lost=0;
    for(let i=0;i<450;i++){
      const v=s.view(),ball=v.foes.find(f=>f.def==='bfoe:snowball');
      if(!ball&&seen)break;
      seen||=!!ball;
      s.step({tx:dodge&&ball?4:0});
      for(const c of s.cues())if(c.kind==='loss'&&c.cause==='foe')lost+=c.amount;
    }
    assert.ok(seen);
    return lost;
  }
  assert.ok(incoming(false)>0);
  assert.equal(incoming(true),0);
});

function counterRun(L, steer, done) {
  const s=rematch(L), history=[];
  let restored;
  for(let tick=0;tick<900&&!s.result();tick++){
    const v=s.view(),c=v.boss?.duel.counter;
    if(c&&!restored&&(c.side||c.progress>0||c.aimed)){
      restored=restoreCampaignSession({content,checkpoint:clone(s.checkpoint())});
    }
    const input={tx:c?steer(c,v):0};
    s.step(input);restored?.step(input);
    if(!c)continue;
    const after=s.view();
    history.push({c,before:v,after,cues:s.cues()});
    if(done(history.at(-1)))break;
  }
  if(restored)assert.deepEqual(clone(restored.checkpoint()),clone(s.checkpoint()));
  return history;
}
const success=kind=>({after})=>after.boss?.duel.counter?.kind===kind;

test('빙수의 얼음판은 한쪽에 머물면 금만 가고 반대편에 닿아야 보초와 눈덩이를 걷어낸다',()=>{
  const run=counterRun(25,c=>c.side===0?-4:4,success('shatter'));
  assert.ok(run.some(({c,after})=>c.side===-1&&after.foes.length>0));
  const hit=run.at(-1);
  assert.ok(success('shatter')(hit)&&hit.before.foes.length>0);
  assert.equal(hit.after.foes.length,0);
  assert.ok(hit.after.boss.duel.rest>0);
  assert.equal(hit.before.kills,hit.after.kills);
});

test('반대로 움직이는 포자 줄기는 조준을 놓쳐도 채운 만큼 남고 분신을 해제한다',()=>{
  let pause=0;
  const run=counterRun(40,(c,v)=>{
    assert.equal(c.x,-v.squad.x);
    return c.progress>.25&&pause++<26?0:-v.boss.x;
  },success('reveal'));
  assert.ok(run.some(({c,after})=>c.progress>0&&!c.aligned&&c.progress===after.boss.duel.counter?.progress));
  assert.ok(success('reveal')(run.at(-1)));
  assert.ok(run.at(-1).after.boss.duel.rest>0);
  assert.equal(run.at(-1).after.foes.length,0);
});

test('화르륵의 투척을 증기 틈에 유도하고 피해야 반격한다',()=>{
  for(const dodge of [true,false]){
    const run=counterRun(55,c=>dodge&&c.aimed?-c.x:c.x,
      ({c,after})=>c.aimed&&!after.boss.duel.counter?.aimed);
    const hit=run.at(-1);
    assert.ok(hit.c.aimed);
    assert.equal(success('steam')(hit),dodge);
    assert.equal(hit.cues.some(c=>c.kind==='loss'&&c.cause==='boss'),!dodge);
    if(dodge)assert.ok(hit.before.boss.hp-hit.after.boss.hp>=1000);
  }
});

test('와장창은 다섯 박자에 한 칸씩 길을 바꾸고 마지막 벽이 지난 뒤 3.5초간 탈진한다',()=>{
  const s=rematch(70,{troops:900,hp:900000}),beats=[],gaps=[];
  let restHp,restTicks=0,restored,loss=0;
  for(let i=0;i<1000&&!s.result();i++){
    const v=s.view(),c=v.boss?.duel.counter;
    if(c?.kind==='barrage'){
      assert.equal(v.telegraphs.filter(t=>t.source==='boss').length,0);
      if(c.row!==gaps.length){
        gaps.push(c.x);
        const slabs=v.foes.filter(f=>f.def==='bfoe:wall'&&f.z>v.squad.z);
        assert.equal(slabs.length,2);
        assert.deepEqual(LANES.filter(x=>!slabs.some(f=>f.x===x)),[c.x]);
        if(c.row===3){
          const cp=clone(s.checkpoint());
          restored=restoreCampaignSession({content,checkpoint:cp});
          cp.battle.foes.boss.duel.wave.row=6;
          assert.throws(()=>restoreCampaignSession({content,checkpoint:cp}));
        }
      }
    }else if(c?.kind==='exhausted'){
      if(!restTicks)restHp=v.boss.hp;
      restTicks++;
      assert.ok(v.boss.duel.rest>0);
      assert.ok(v.foes.every(f=>f.z<v.squad.z-2.3));
      assert.equal(v.telegraphs.filter(t=>t.source==='boss').length,0);
    }else if(restTicks)break;
    const input={tx:c?.kind==='barrage'?c.x:v.boss?.x??0};
    s.step(input);restored?.step(input);
    for(const cue of s.cues()){
      if(cue.kind==='pattern'&&cue.ok&&v.boss.patternRoles[cue.pat]==='wall')beats.push(i);
      if(cue.kind==='loss')loss+=cue.amount;
    }
  }
  assert.equal(loss,0);
  assert.deepEqual(beats.map(t=>t-beats[0]),[0,84,168,252,336]);
  assert.equal(gaps.length,5);
  assert.ok(gaps.every((x,i)=>!i||Math.abs(Math.abs(x-gaps[i-1])-10/3)<1e-9),'one lane at a time '+gaps);
  assert.equal(restTicks,210);
  assert.ok(restHp>s.view().boss.hp);
  assert.deepEqual(clone(restored.checkpoint()),clone(s.checkpoint()));
});

test('와장창의 연속 벽은 빈칸을 놓치면 실제 병력을 깎고 1장의 금 간 벽은 그대로 남는다',()=>{
  const s=rematch(70,{troops:900,hp:900000});
  let lost=0;
  for(let i=0;i<460&&!s.result();i++){
    s.step({tx:0});
    for(const cue of s.cues())if(cue.kind==='loss'&&cue.cause==='foe')lost+=cue.amount;
  }
  assert.ok(lost>0);
  const original=rematch(70,{cycle:1});
  for(let i=0;i<240&&!original.view().foes.length;i++)original.step({tx:0});
  assert.ok(original.view().foes.some(f=>f.def==='bfoe:wall-weak'));
  assert.equal(original.view().boss.duel.counter,undefined);
});

test('2장 행진은 악단 지휘자와 퍼레이드 차만 사용하고 나머지는 고유 기술로 싸운다',()=>{
  const expected=new Map([
    [1,['charge','slam']], [15,['charge','slam']], [16,['snowball','stamp']],
    [25,['rollcall','sweep']], [26,['split','volley']], [40,['split','line','volley']],
    [41,['coal','stamp']], [55,['throw','pound','jab']], [56,['wall']],
    [70,['wall','crush']], [71,['march']], [75,['hug']], [85,[]], [90,['double']],
  ]);
  const ids=new Set();
  for(const [L,roles] of expected){
    const s=rematch(L,{troops:900,hp:900000});
    while(!s.view().boss && s.view().tick<120)s.step({tx:0});
    const b=s.view().boss;
    ids.add(b.def);
    assert.deepEqual(chapterFight({kind:'campaign',cycle:2},b.def).roles,roles,'L'+L);
    assert.equal(!!s.checkpoint().battle.foes.boss.rhythm,[71,85,90].includes(L));
    for(let i=0;i<1100&&!s.result();i++){
      const v=s.view();
      s.step({tx:v.boss.x});
      for(const e of s.cues()){
        if(e.kind==='bossBeat')assert.ok([71,85,90].includes(L),'unexpected march L'+L);
        if(e.kind==='pattern'&&e.ok)assert.ok(roles.includes(content.battle.require('bboss',b.def).data.patterns[e.pat].role),'L'+L);
      }
    }
  }
  assert.deepEqual(ids,new Set(Array.from({length:90},(_,i)=>prepareC02CampaignLevel(i+1).bossId)));
});

test('2장 행진은 예고한 칸만 때리고 탈진 중에는 멈춘다',()=>{
  const cases=[[71,5],[85,8],[90,8]];
  for(const [L,count] of cases){
    for(const dodge of [true,false]){
      // A deliberately missed full march is lethal for normal formations.
      const s=rematch(L,{troops:dodge?900:2400,hp:900000,weapon:dodge?'shotgun':'rifle'});
      let beats=0,loss=0,hp,rest=0,copy,interval,pause=0,between,prev,awayTicks=0,atTargetTicks=0;
      for(let i=0;i<1700&&!s.result();i++){
        const v=s.view(),b=v.boss,c=b?.duel?.counter,active=c?.kind==='barrage';
        let tx=c?.kind==='ice'?(c.side===0?-4:4):c?.kind==='spores'?-b.x:b?.x??0;
        if(active){
          const lines=v.telegraphs.filter(t=>t.source==='boss');
          assert.deepEqual(lines.map(t=>t.ox),LANES.filter(x=>x!==c.x));
          assert.ok(lines.every(t=>t.shape==='line'&&t.at===lines[0].at));
          assert.equal(c.row,beats+1);
          if(prev?.row===c.row&&prev.gap===c.x){
            const expected=awayFromGap(prev.x,c.x,5/60);
            const dx=b.x-prev.x;
            assert.ok(Math.abs(dx)<=5/60+1e-8,'no teleport L'+L);
            if(Math.abs(dx)>1e-8){assert.equal(Math.sign(dx),Math.sign(expected-prev.x),'move away L'+L);awayTicks++;}
            if(Math.abs(expected-prev.x)<1e-8)atTargetTicks++;
          }
          prev={row:c.row,gap:c.x,x:b.x};
          if(!copy){
            interval=lines[0].at-v.t;
            const cp=clone(s.checkpoint());
            copy=restoreCampaignSession({content,checkpoint:cp});
            cp.battle.foes.boss.rhythm.row=count;
            assert.throws(()=>restoreCampaignSession({content,checkpoint:cp}));
          }
          if(c.progress<1e-6)assert.ok(Math.abs(lines[0].at-v.t-(L===90?(c.row>4?1.2:1.5):interval))<1e-6);
          tx=dodge?c.x:lines[0].ox;
        }else if(c?.kind==='intermission'){
          assert.equal(beats,4);
          assert.equal(v.telegraphs.filter(t=>t.source==='boss').length,0);
          if(!pause++)between=restoreCampaignSession({content,checkpoint:clone(s.checkpoint())});
          tx=c.x;
        }else if(c?.kind==='exhausted'){
          if(!rest)hp=b.hp;
          assert.ok(b.z-v.squad.z<=13.01);
          rest++;
          assert.ok(!v.telegraphs.some(t=>t.source==='boss'));
          assert.ok(b.duel.rest>0);
        }else if(rest)break;
        s.step({tx});copy?.step({tx});between?.step({tx});
        for(const e of s.cues()){
          if(e.kind==='bossBeat')beats++;
          if(e.kind==='loss'&&active)loss+=e.amount;
          if(c?.kind==='exhausted')assert.ok(!['loss','pattern','bossBeat'].includes(e.kind));
        }
        if(L===90&&beats===count)break; // final cart proceeds straight to the next pair of strikes
      }
      assert.equal(beats,count,'L'+L);
      assert.ok(awayTicks>0||atTargetTicks>60,'actual retreat or already in far lane L'+L);
      assert.equal(loss===0,dodge,'L'+L);
      assert.equal(pause,L===90?48:0);
      if(between)assert.deepEqual(clone(between.checkpoint()),clone(s.checkpoint()));
      assert.equal(rest,L===90?0:L===71?150:210);
      if(L!==90)assert.ok(s.view().boss.hp<hp);
      assert.deepEqual(clone(copy.checkpoint()),clone(s.checkpoint()));
    }
    const first=rematch(L,{cycle:1});
    for(let i=0;i<120&&!first.view().boss;i++)first.step({tx:0});
    assert.equal(first.checkpoint().battle.foes.boss.rhythm,undefined);
  }
});

test('2장 거인·설인·철거 작업자는 체력 경계를 지나도 행진으로 전환하지 않는다',()=>{
  for(const L of [1,16,56]){
    const s=rematch(L,{troops:900,hp:6000}), steer=arenaBot({react:.35});
    let second=false;
    for(let i=0;i<1500&&!s.result();i++){
      const b=s.view().boss;
      if(b?.phase)second=true;
      if(b)assert.notEqual(b.duel.counter?.kind,'barrage');
      // Aim through the safe lane so the wall does not block the phase transition.
      s.step({tx:b?steer(s.view()):0});
    }
    assert.ok(second,'L'+L);
  }
});

test('지휘자는 두 번째 행진을 다른 칸에서 시작하고 두 위험 칸 경계에서도 한 번만 때린다',()=>{
  const s=rematch(76,{troops:5000,hp:900000}),gaps=[];
  let resumed,hits=0;
  // The second march is delayed by the personality clock and any signature act already in progress.
  // Keep both complete marches and all hit/restore assertions; allow a 50 s observation window.
  for(let i=0;i<3000&&!s.result()&&gaps.length<10;i++){
    const v=s.view(),c=v.boss?.duel.counter;
    const tx=c?.march?(gaps.length===0?5/3:c.x):v.boss?.x??0;
    s.step({tx});resumed?.step({tx});
    const cues=s.cues();
    if(cues.some(e=>e.kind==='bossBeat')){
      if(!gaps.length)hits=cues.filter(e=>e.kind==='loss'&&e.cause==='boss').length;
      gaps.push(c.x);
    }
    if(gaps.length===5&&!resumed&&!c&&v.boss?.duel.rest===0)
      resumed=restoreCampaignSession({content,checkpoint:clone(s.checkpoint())});
  }
  assert.equal(hits,1);
  assert.equal(gaps.length,10);
  assert.notEqual(gaps[0],gaps[5]);
  for(const march of [gaps.slice(0,5),gaps.slice(5)])
    assert.ok(march.every((x,i)=>!i||Math.abs(Math.abs(x-march[i-1])-10/3)<1e-9),'one lane at a time '+march);
  assert.ok(resumed);
  assert.deepEqual(clone(resumed.checkpoint()),clone(s.checkpoint()));
});

test('보스의 안전 칸 순서와 분신 자리는 출격마다 달라지고, 같은 출격은 이어서 해도 같다',()=>{
  const fight=(L,runId)=>{
    const level=structuredClone(prepareC02CampaignLevel(L));
    for(const k of EMPTY)level[k]=[];
    level.arenaZ=8;level.bossHp=900000;
    const s=createCampaignSession({content,level,runId,biome:level.mapId,bossGap:BOSS_GAP,start:2400,weapon:'rifle'});
    let lanes='',real='',split=false,copy;
    for(let i=0;i<1500&&!s.result();i++){
      const v=s.view(),b=v.boss,c=b?.duel?.counter,n=x=>LANES.indexOf(x);
      const on=b?.duel?.act==='split';if(on&&!split)real+=n(b.x);split=on;
      if(c?.kind==='barrage'&&c.row>lanes.length)lanes+=n(c.x);
      if(i===300)copy=restoreCampaignSession({content,checkpoint:clone(s.checkpoint())});
      const input={tx:c?.x??0};s.step(input);copy?.step(input);
    }
    assert.deepEqual(clone(copy.checkpoint()),clone(s.checkpoint()));
    return {lanes,real};
  };
  for(const L of [26,70,76,85,90]){
    const all=Array.from({length:8},(_,i)=>fight(L,'sortie'+i));
    if(L===26)assert.ok(all.every(x=>!x.lanes));
    else assert.ok(new Set(all.map(x=>x.lanes)).size>=3,`L${L} ${all.map(x=>x.lanes)}`);
    assert.deepEqual(fight(L,'sortie0'),all[0]);
    if(L===26)assert.equal(new Set(all.map(x=>x.real[0])).size,2,all.map(x=>x.real).join());
  }
});

test('뽑은 순서는 정해 둔 순서보다 어렵거나 쉽지 않다',()=>{
  const far=g=>g.filter((x,i)=>i&&Math.abs(x-g[i-1])===2).length,mid=g=>g.filter(x=>x===1).length;
  for(const [gaps,cover] of [[[1,0,1]],[[2,0,1]],[[0,1,2,1,0],.3],[[0,1,2,0,2,1,0,2],.3]]){
    const all=laneOrders({gaps,cover});
    assert.ok(all.some(g=>g.join()===gaps.join()));
    for(const g of all){
      assert.equal(g.length,gaps.length);
      assert.ok(g.every((x,i)=>!i||x!==g[i-1]));
      assert.ok(far(g)<=Math.max(far(gaps),cover?0:1)&&mid(g)<=mid(gaps)&&mid(g)>=mid(gaps)-1);
    }
  }
});


test('2장 연속 회피 중 보스는 예고 안전 칸의 반대쪽으로 이동하고 탈진할 때 실제로 쏠 수 있다',()=>{
  const near=LANES[0],far=LANES[2];
  assert.equal(awayFromGap(0,near,1),1);
  assert.equal(awayFromGap(0,far,1),-1);
  assert.equal(awayFromGap(-1,0,1),-2);
  assert.equal(awayFromGap(1,0,1),2);
  assert.equal(awayFromGap(far-.1,near,1),far);
  // The ordinary march and moving wall keep their real counterattack openings.
  // L90 has no exhausted state; its separate continuous-finale test below covers that exception.
  for(const L of [71,70]){
    const a=rematch(L,{troops:2400,hp:900000,weapon:'shotgun'}),data=[];
    let prev,restDmg=0,restTicks=0,copy;
    for(let i=0;i<2200&&!a.result();i++){
      const v=a.view(),b=v.boss,c=b?.duel?.counter,active=c?.kind==='barrage'||c?.kind==='intermission';
      if(active){
        if(!copy)copy=restoreCampaignSession({content,checkpoint:clone(a.checkpoint())});
        if(prev?.c?.kind===c.kind&&prev.c.row===c.row&&prev.c.x===c.x){
          // Regular cadence has the old 5m/s approach pace on x too;
          // city can additionally be slowed, so its x step may be shorter.
          assert.ok(Math.abs(b.x-prev.x)<=5/60+1e-8, 'no teleport '+L);
          const target=awayFromGap(prev.x,c.x,5/60);
          assert.ok(Math.abs(b.x-prev.x)<1e-9||Math.sign(b.x-prev.x)===Math.sign(target-prev.x), 'moves away '+L);
          data.push(Math.abs(b.x-c.x));
        }
        prev={c,x:b.x};
      }else prev=null;
      if(c?.kind==='exhausted'){
        restTicks++;
        assert.ok(b.z-v.squad.z<=13.01,'short range opening '+L);
      }else if(restTicks)break;
      const tx=active?c.x:b?.x??0;
      a.step({tx});copy?.step({tx});
      if(c?.kind==='exhausted')restDmg+=b.hp-(a.view().boss?.hp??0);
    }
    assert.ok(data.length>60&&data.reduce((x,y)=>x+y,0)/data.length>3.4,'separation '+L);
    assert.ok(restDmg>0&&restTicks>0,'earned counterattack '+L);
    assert.deepEqual(clone(copy.checkpoint()),clone(a.checkpoint()),'checkpoint '+L);
  }
});


test('C02 personality covers every boss and varies the clocks without changing warnings or the C1 path',()=>{
  const ids=new Set(Array.from({length:90},(_,i)=>prepareC02CampaignLevel(i+1).bossId));
  assert.equal(ids.size,14);
  assert.deepEqual([...ids].filter(id=>content.battle.require('bboss',id).data.c02Tempo.varyOpening),['bboss:mid-lost-giant']);
  assert.deepEqual(ids,new Set(content.battle.list('bboss').filter(b=>b.data.c02Tempo).map(b=>b.id)));
  for(const id of ids){
    const d=content.battle.require('bboss',id).data,p=d.c02Tempo;
    const context=(runId,cycle=2)=>({cfg:{mode:{kind:'campaign',cycle},runId,seed:123},st:{clock:{t:12}}});
    assert.equal(bossTempo(context('same'),d),p);
    assert.equal(bossTempo(context('same',1),d),undefined);
    for(const a of d.patterns){
      const base=a.first??a.every,values=Array.from({length:20},(_,i)=>bossInterval(context('sortie'+i),d,a,base,'next'));
      const first=Array.from({length:20},(_,i)=>bossInterval(context('sortie'+i),d,a,base,'first'));
      if(p.varyOpening&&base&&!a.close&&a.kind!=='combo') {
        assert.ok(new Set(first).size>1,id+' variable brawler opening');
        assert.ok(first.every(v=>v>=base*(1-p.spread)-1e-9&&v<=base*(1+p.spread)+1e-9));
      } else assert.ok(first.every(v=>v===base),id+' deliberate opening');
      for(let i=0;i<20;i++)assert.equal(bossInterval(context('sortie'+i),d,a,base,'phase'),base,id+' deliberate phase opening');
      assert.ok(values.every(v=>v>=base*(1-p.spread)-1e-9&&v<=base*(1+p.spread)+1e-9));
      assert.equal(bossInterval(context('same',1),d,a,base,'next'),base);
      assert.equal(bossInterval(context('same'),d,a,base,'next'),bossInterval(context('same'),d,a,base,'next'));
      if(base&&!a.close&&a.kind!=='combo')assert.ok(new Set(values).size>1,id+' '+a.role);
    }
    if(d.rhythm){
      const values=Array.from({length:20},(_,i)=>rhythmDelay(context('sortie'+i),d,d.rhythm.delay,'first'));
      assert.ok(values.every(v=>v===d.rhythm.delay),id+' authored first rhythm');
      if(d.rhythm.reprise){
        const repeats=Array.from({length:20},(_,i)=>rhythmDelay(context('sortie'+i),d,d.rhythm.reprise,'reprise'));
        assert.ok(repeats.every(v=>v>=d.rhythm.reprise&&v<=d.rhythm.reprise+p.rhythmJitter*.5+1e-9));
        assert.ok(new Set(repeats).size>1,id+' variable reprises');
        assert.equal(rhythmDelay(context('same',1),d,d.rhythm.reprise,'reprise'),d.rhythm.reprise);
      }
    }
  }
});

test('three product boss personalities actually use different signature attacks without a common barrage',()=>{
  for(const [L,signature] of [[1,'charge'],[26,'split'],[41,'coal']]){
    const seconds=L===41?60:32; // slower coal cycle needs its full later attacks
    const runs=Array.from({length:3},(_,i)=>tempoProbe(content,L,'tempo-'+i,{seconds,restore:i===0}));
    assert.ok(runs.every(r=>r.exact&&r.beats===0&&r.rest===0&&!r.roles.jab),JSON.stringify(runs));
    assert.ok(runs.some(r=>r.roles[signature]>0),L+' '+signature);
    const brawl=content.battle.require('bboss',prepareC02CampaignLevel(L).bossId).data.c02Tempo.varyOpening;
    const firstClocks=new Set(runs.map(r=>JSON.stringify(r.first))).size;
    if(brawl)assert.ok(firstClocks>1,L+' variable brawler opening');
    else assert.equal(firstClocks,1,L+' authored first opportunities');
    assert.ok(new Set(runs.map(r=>JSON.stringify(r.timeline))).size>1,L+' later opportunities vary');
    assert.deepEqual(tempoProbe(content,L,'tempo-0',{seconds,restore:true}),runs[0]);
  }
});


test('세 판의 고유 패턴 강화: 설인은 눈덩이 두 개, 균사는 분신 둘, 철거는 같은 빈칸의 벽 두 줄',()=>{
  const spec=[[16,'bfoe:snowball',2,1],[26,'bfoe:decoy',2,1],[56,'bfoe:wall',4,2]];
  const make=(L,cycle,hp=900000,troops=2400,runId='strength-0')=>{
    const l=structuredClone(prepareC02CampaignLevel(L));for(const k of EMPTY)l[k]=[];
    l.arenaZ=8;l.bossHp=hp;l.cycle=cycle;
    return createCampaignSession({content,level:l,runId,biome:l.mapId,bossGap:BOSS_GAP,start:troops,weapon:'rifle'});
  };
  for(const [L,def,n,old] of spec){
    for(const cycle of [1,2]){
      const a=make(L,cycle);let seen=[];
      for(let i=0;i<900&&!a.result();i++){seen=a.view().foes.filter(f=>f.def===def);if(seen.length)break;a.step({tx:0});}
      assert.equal(seen.length,cycle===2?n:old,'body count L'+L+' cycle '+cycle);
      const marked=a.checkpoint().battle.foes.active.filter(f=>f.independentWave);
      assert.equal(marked.length,cycle===2&&L===16?1:0,'only extra roll is independent');
      if(marked.length){
        const primary=seen.find(f=>f.id!==marked[0].id),extra=seen.find(f=>f.id===marked[0].id);
        assert.equal(primary.x,a.view().squad.x,'original target column');
        assert.ok(primary.z>extra.z,'the original roll keeps its original distance');
      }
      if(cycle===2&&L!==26){
        const safe=LANES.find(x=>seen.every(f=>Math.abs(f.x-x)>=2.9));
        assert.ok(safe!==undefined,'a real safe lane remains L'+L);
        assert.ok(new Set(seen.map(f=>Math.round(f.z*100))).size===2,'two distinct distances');
        if(L===56)assert.equal(new Set(seen.map(f=>f.x)).size,2,'two rows share the same gap');
      }
      const b=restoreCampaignSession({content,checkpoint:clone(a.checkpoint())});
      for(let i=0;i<120&&!a.result();i++){a.step({tx:0});b.step({tx:0});}
      assert.deepEqual(clone(a.checkpoint()),clone(b.checkpoint()));
    }
  }
  // A ball and a wall have real contacts, and choosing the remaining lane
  // leaves both rows behind. No invented damage or fake cue is counted.
  for(const [L,def] of [spec[0],spec[2]])for(const dodge of [false,true]){
    const a=make(L,2),seen=new Set();let loss=0,contacts=0,open=0;
    for(let i=0;i<1800&&!a.result();i++){
      const v=a.view(),f=v.foes.filter(o=>o.def===def),c=v.boss?.duel?.counter;
      for(const q of f)seen.add(q.id);
      let x=0;
      if(dodge){
        x=c?.kind==='barrage'?c.x:v.boss?.x??0;
        if(f.length&&c?.kind!=='barrage'){
          const lane=LANES.find(x=>f.every(o=>Math.abs(x-o.x)>o.r+1.5));
          if(lane!==undefined)x=lane;
        }
      }
      a.step({tx:x});
      for(const q of a.cues()){
        if(q.kind==='contact'&&q.ok&&q.def===def)contacts++;
        if(q.kind==='loss'&&q.cause==='foe')loss+=q.amount;
        if(q.kind==='bossRest')open++;
      }
    }
    assert.ok(seen.size>=2&&open>0,'actual bodies and opening '+L);
    assert.equal(contacts===0,dodge,'actual target contacts '+L);
    assert.equal(loss===0,dodge,'actual rolling harm '+L);
  }
  // The cloned bodies are a targeting puzzle, not a requirement to take a
  // contact hit: aim at the real boss to earn the original opening.
  for(const trueAim of [false,true]){
    const a=make(26,2,20000,240,'split-strength');let seen=false,found=false,kills=0;
    for(let i=0;i<600&&!a.result();i++){
      const v=a.view(),f=v.foes.filter(o=>o.def==='bfoe:decoy'),split=a.checkpoint().battle.foes.boss?.duel?.split;
      if(split)seen=true;
      if(seen&&!split)break;
      a.step({tx:!seen||trueAim?v.boss?.x??0:f[0]?.x??0});
      if(a.cues().some(c=>c.kind==='bossRest'&&c.why==='found'))found=true;
      kills+=a.cues().filter(c=>c.kind==='kill'&&c.def==='bfoe:decoy').length;
    }
    assert.ok(seen);assert.equal(found,trueAim);
    if(!trueAim)assert.equal(kills,2);
  }
});

test('C02 L1 delayed dodge remains winnable and L85 moving clears after boss lane retreat',()=>{
  for(const L of [1,85]){
    for(const bot of ['person1','careful']){
      const r=runBossStage(content,L,{chapter:2,bot});
      assert.ok(r.outcome==='won'&&r.stars>=1,JSON.stringify(r));
    }
    const still=runBossStage(content,L,{chapter:2,bot:'still'});
    assert.equal(still.outcome,'lost',JSON.stringify(still));
  }
});

test('C02 signature strengthening keeps the three product stages winnable with movement but not while standing',()=>{
  for(const [L,stars] of [[16,2],[26,2],[56,3]]){
    for(const bot of ['careful','person1']){
      const r=runBossStage(content,L,{chapter:2,bot});
      assert.equal(r.outcome,'won',JSON.stringify(r));
      assert.ok(r.stars>=stars,JSON.stringify(r));
    }
    const r=runBossStage(content,L,{chapter:2,bot:'still'});
    assert.ok(r.troops>0,JSON.stringify(r));
    assert.equal(r.outcome,'lost',JSON.stringify(r));
    if(L===56)assert.ok(r.seconds>10,JSON.stringify(r));
  }
});

test('C02 early slam and heavy coal punish standing while both dodge timings clear',()=>{
  for(const L of [5,8,50]){
    for(const bot of ['still','person1','careful']){
      const r=runBossStage(content,L,{chapter:2,bot});
      assert.ok(r.troops>0,JSON.stringify(r));
      assert.equal(r.outcome,bot==='still'?'lost':'won',JSON.stringify(r));
    }
  }
});

test('C02 restore retires pending legacy marches without changing the source save',()=>{
  for(const L of [1,26,71]){
    const s=rematch(L,{troops:900,hp:900000});
    while(!s.view().boss && s.view().tick<120)s.step({tx:0});
    const cp=clone(s.checkpoint()), b=cp.battle.foes.boss;
    b.rhythm ??= {due:cp.battle.clock.t+1};
    const copy=restoreCampaignSession({content,checkpoint:cp});
    assert.ok(b.rhythm);
    assert.deepEqual(copy.checkpoint().battle.foes.boss.rhythm,L===71?b.rhythm:undefined);
  }
});

test('C02 L50 survives a missed stamp on the second dodge seed',()=>{
  const r=runBossStage(content,50,{chapter:2,bot:'person2'});
  assert.equal(r.outcome,'won',JSON.stringify(r));
  assert.ok(r.lost.boss>0,JSON.stringify(r));
});

test('L90 finale sustains march and aimed pairs without a free damage window, with repeat restore and fair lanes',()=>{
  const a=rematch(90,{troops:2400,hp:900000}),steer=arenaBot({react:.35});
  let count=0,rest=0,pairs=0,copy,firstEnd=null,nextWarnings=null,secondStart=null,prev=null,far=0,loss=0;
  for(let i=0;i<3600&&!a.result()&&count<16;i++){
    const v=a.view(), b=v.boss,c=b?.duel?.counter;
    if(c?.kind==='barrage'){
      if(count>=8&&secondStart===null)secondStart=v.t;
      if(prev?.row===c.row&&prev.x===c.x){
        assert.ok(Math.abs(b.x-prev.bx)<=5/60+1e-8);
        far+=Math.abs(b.x-c.x)>3.3;
      }
      prev={row:c.row,x:c.x,bx:b.x};
    }else prev=null;
    if(firstEnd!==null&&nextWarnings===null&&v.telegraphs.some(t=>t.source==='boss'&&t.kind!=='lane'))nextWarnings=v.t;
    if(firstEnd!==null&&!copy)copy=restoreCampaignSession({content,checkpoint:clone(a.checkpoint())});
    const tx=c?.kind==='barrage'||c?.kind==='intermission'?c.x:b?steer(v):0;
    a.step({tx});copy?.step({tx});
    for(const e of a.cues()){
      if(e.kind==='bossBeat'){count++;if(count===8)firstEnd=v.t;}
      if(e.kind==='bossRest')rest++;
      if(e.kind==='pattern'&&e.ok&&count>=8&&count<16)pairs++;
      if(e.kind==='loss'&&c?.kind==='barrage')loss+=e.amount;
    }
  }
  assert.equal(count,16);assert.equal(rest,0);assert.ok(pairs>=1,'aimed attack actually resolves (a second warning may be rejected for fairness)');assert.ok(far>60);
  assert.ok(secondStart!==null&&secondStart-firstEnd<5,'no idle after the finale');
  assert.ok(nextWarnings!==null&&nextWarnings-firstEnd<1,'aimed warnings immediately follow the march');
  assert.equal(loss,0,'safe lanes remain fair');
  assert.deepEqual(clone(copy.checkpoint()),clone(a.checkpoint()));
  const l=prepareC02CampaignLevel(90);
  assert.equal(l.arenaZ,636);assert.ok(l.peakZ>l.arenaZ*.6&&l.peakZ<l.arenaZ*.72);
  assert.ok(l.foes.length>200&&l.foes.some(f=>f.z>600));
  for(const bot of ['person1','careful','still']){
    const r=runBossStage(content,90,{chapter:2,bot});
    assert.equal(r.outcome,bot==='still'?'lost':'won',JSON.stringify(r));
    assert.equal(r.exposed,0);
  }
  // The longer road brings about twice the troops; the sturdy captains must not stand through the finale (B7, user 2027-01-01).
  for(const captain of ['bori','newt','sprite'])for(const bot of ['person1','still']){
    const r=runBossStage(content,90,{chapter:2,bot,captain});
    assert.equal(r.outcome,bot==='still'?'lost':'won',JSON.stringify(r));
  }
});
test('Great Urak stays within the short gun range after the first charge interrupt', ()=>{
  const level=structuredClone(prepareLevel(40,1));
  for(const k of ['rows','foes','props','saws','marks','divs','lanes','pads','winds','fires','rocks','mines','zones']) level[k]=[];
  level.arenaZ=8;level.bossHp=15000;
  const s=createCampaignSession({content,level,runId:'qa-kb-desert-kingshotgunfox',biome:'desert',bossGap:BOSS_GAP,start:120,fire:0,weapon:'shotgun',growthV3:true,battleProfile:{bossId:'bboss:desert-king'},hero:{id:'fox',lv:5,charge:100}});
  const steer=arenaBot({react:.35});
  let charge=0,knock=0,far=0;
  for(let i=0;i<60*45&&!s.result();i++){
    const v=s.view();
    s.step({tx:v.phase==='arena'?steer(v):0,skill:true});
    const a=s.view();
    if(!v.boss||!a.boss)continue;
    const cue=s.cues().find(x=>x.kind==='bossStagger');
    if(cue){
      knock++;if(cue.charge)charge++;
      assert.ok(a.boss.z-v.boss.z<=2+1e-6,'only 2m knockback');
      if(cue.charge)assert.equal(a.boss.chargeInterrupt,null);
    }
    if(charge&&a.boss.z-a.squad.z>16)far++;
  }
  assert.ok(knock>=3&&charge>=3,'repeated genuine charge interrupt');
  assert.equal(far,0,'the boss must not be pushed out of shotgun range after interrupt');
  assert.equal(s.result()?.outcome,'won');
  const normal=content.battle.require('bboss','bboss:desert').data;
  const king=content.battle.require('bboss','bboss:desert-king').data;
  assert.equal(normal.stagger.push,9,'regular Urak unchanged');
  assert.equal(king.stagger.damage,normal.stagger.damage);
  assert.equal(king.stagger.time,normal.stagger.time);
});

test('P01 charges are presented before the midboss dies, can resolve or be interrupted, and preserve clearability',()=>{
  let fired=0,blocked=0;
  for(let L=1;L<=15;L++){
    const r=runBossStage(content,L,{bot:'careful'});
    assert.equal(r.outcome,'won','L'+L);
    assert.ok(r.chargeWarns>=1,'L'+L+' no charge warning');
    fired+=r.chargeFired;blocked+=r.chargeBlocked;
  }
  assert.ok(fired>0&&blocked>0,JSON.stringify({fired,blocked}));
  // More imperfect reactions still have a path in each named fight.
  for(const L of [5,10,15])for(const bot of ['person1','person2']){
    const r=runBossStage(content,L,{bot});
    assert.equal(r.outcome,'won',JSON.stringify(r));
  }
});
