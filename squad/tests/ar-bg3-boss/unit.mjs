import assert from 'node:assert/strict';
import test from 'node:test';
import {matrixHDSource} from '../../assets/pix/matrix.js';
import {hdSheetSource} from '../../assets/pix/atlas.js';
import {SHEETS} from '../../assets/pix/art.js';
import {createBG3PilotSource} from '../../testlab/bg3.js';
import king from '../../testlab/bg3-candidates/p01-desert-king.mjs';
import normal from '../../testlab/bg3-candidates/p01-urak-normal.mjs';
import mid from '../../testlab/bg3-candidates/p01-lost-giant.mjs';
import yeti from '../../testlab/bg3-candidates/p02-yeti.mjs';
import snowKing from '../../testlab/bg3-candidates/p02-bingsu-king.mjs';
test('BG3-06 king uses the original boss walk, anticipation, slam, roar, stomp and collapse index contract', () => {
  const source=matrixHDSource(king);
  assert.equal(hdSheetSource('bg3_desert_king',source,SHEETS.boss),source);
  assert.equal(source.s,3);
  assert.equal(source.frames.length,11);
  assert.ok(source.frames.every(f=>JSON.stringify(f.slice(2))==='[330,318,165,312]'));
  assert.equal(new Set(king.frames.map(rows=>rows.join(''))).size,11);
  assert.ok(king.frames[4].slice(0,26).some(row=>/[^.]/.test(row)),'raised club windup occupies upper rows');
  assert.ok(king.frames[10].slice(0,84).every(row=>/^\.+$/.test(row)),'collapse shape stays grounded and visibly lower');
});
test('BG3-06 remains isolated from default gameplay and baseline Test Lab source', () => {
  assert.equal(createBG3PilotSource().get('bg3_desert_king'),null);
  assert.deepEqual(createBG3PilotSource({bg3_desert_king:king}).names(),['soldier','bg3_desert_king']);
});

test('BG3-06 ordinary Urak and Lost Giant have distinct, existing atlas contracts', () => {
  for(const [name,data,base,params] of [['bg3_desert_normal',normal,'boss',[11,330,318,165,312]],['bg3_mid_lost_giant',mid,'brute',[4,90,99,45,96]],['bg3_mid_yeti',yeti,'brute_snow',[4,90,99,45,96]],['bg3_snow_king',snowKing,'boss_snow',[11,330,318,165,312]]]) {
    const source=matrixHDSource(data);
    assert.equal(hdSheetSource(name,source,SHEETS[base]),source);
    assert.equal(source.s,3);
    assert.deepEqual([source.frames.length,...source.frames[0].slice(2)],params);
    assert.equal(new Set(data.frames.map(rows=>rows.join(''))).size,source.frames.length);
  }
});

test('BG3-06 P03 demolition candidate is the first city encounter and keeps the four-frame city brute atlas', async () => {
  const {c1BossDef}=await import('../../assets/c1.js');
  const {default:art}=await import('../../testlab/bg3-candidates/p03-demolition.mjs');
  assert.equal(c1BossDef(36),'bboss:mid-demolition');
  assert.equal(c1BossDef(40),'bboss:city');
  assert.equal(c1BossDef(55),'bboss:city-king');
  const src=matrixHDSource(art),key='bg3_mid_demolition';
  assert.equal(hdSheetSource(key,src,SHEETS.brute_city),src);
  assert.deepEqual([src.s,src.frames.length,...src.frames[0].slice(2)],[3,4,90,99,45,96]);
  assert.equal(new Set(art.frames.map(frame=>frame.join(''))).size,4);
  assert.ok(art.frames.every(f=>f.slice(96).every(row=>/^\.+$/.test(row))&&/[^.]/.test(f[95])));
  assert.equal(createBG3PilotSource().get(key),null);
});

test('BG3-06 P03 L40 ordinary Wajang uses eleven unique native HD3 poses without replacing king or demolition',async()=>{
  const {default:art}=await import('../../testlab/bg3-candidates/p03-wajang-normal.mjs');
  const {c1BossDef}=await import('../../assets/c1.js');
  assert.deepEqual([36,40,55].map(l=>c1BossDef(l)),['bboss:mid-demolition','bboss:city','bboss:city-king']);
  const key='bg3_wajang_normal',src=matrixHDSource(art);
  assert.equal(hdSheetSource(key,src,SHEETS.boss_city),src);
  assert.deepEqual([src.s,src.frames.length,...src.frames[0].slice(2)],[3,11,330,318,165,312]);
  assert.equal(new Set(art.frames.map(frame=>frame.join(''))).size,11);
  assert.equal(createBG3PilotSource().get(key),null);
});

test('A real boss charge travels along its fired lane and settles at the authoritative landing', async () => {
  const {chargeMotionForCue,bossChargePose,CHARGE_SLIDE,CHARGE_SETTLE}=await import('../../assets/battle/campaign-view.js');
  const from={id:14,x:1,z:34,hp:100}, to={id:14,x:-2,z:23,hp:100};
  const cue={kind:'pattern',pat:2,ok:true}, warning={source:'boss',kind:'charge',pat:2};
  const m=chargeMotionForCue(cue,[warning],from,to,0);
  assert.deepEqual(m,{pat:2,fromX:1,fromZ:34,toX:-2,toZ:23,at:0});
  assert.equal(bossChargePose(m,to,0).z,34);
  const middle=bossChargePose(m,to,CHARGE_SLIDE/2);
  assert.equal(middle.z,28.5);
  assert.equal(middle.x,-.5);
  assert.ok(middle.lift>0);
  const land=bossChargePose(m,to,CHARGE_SLIDE);
  assert.equal(land.z,23);
  assert.equal(land.travelling,false);
  assert.ok(land.squash<1);
  assert.equal(bossChargePose(m,to,CHARGE_SLIDE+CHARGE_SETTLE),null);
  assert.equal(chargeMotionForCue({...cue,ok:false},[warning],from,to,0),null);
  assert.equal(chargeMotionForCue(cue,[],from,to,0),null);
  assert.equal(chargeMotionForCue(cue,[warning],from,{...to,id:15},0),null);
  assert.equal(bossChargePose(m,{...to,hp:0},.1),null);
});
test('Front depth goes further forward without moving rear slots', async()=>{
  const {heroDepthOffset,SQUAD_DEPTH}=await import('../../assets/battle/geometry.js');
  assert.equal(heroDepthOffset('front',2),2*SQUAD_DEPTH+1.5);
  assert.equal(heroDepthOffset('rear',2),-(2*SQUAD_DEPTH+.8));
  assert.equal(heroDepthOffset(null,2),0);
});

test('Boss HUD shows genuine charge progress and does not label ordinary stun as a stop', async()=>{
  const {bossHudModel}=await import('../../assets/battle/hud-status.js');
  const boss={hp:450,patternRoles:['charge'],chargeInterrupt:{need:60,damage:19.6}};
  const screen={L:1,t:2,phase:'arena',boss,newTelegraphs:[{source:'boss',pat:0}]};
  assert.equal(bossHudModel(screen)[0].label,'돌진 예고 · 쏴서 막기 41');
  assert.equal(bossHudModel({...screen,boss:{...boss,stun:1},bossChargeBlockedUntil:2.5})[0].label,'돌진 저지!');
  assert.equal(bossHudModel({...screen,boss:{...boss,stun:1}})[0].label,'보스 멈춤');
});

test('C1 boss display uses the authored form for all 115 levels, not the difficulty tag',async()=>{
  const {bossBand}=await import('../../assets/chronicle.js');
  const {levelTag}=await import('../../assets/core.js');
  const {c1BossDef}=await import('../../assets/c1.js');
  const rows = [
    ['desert','mid-lost-giant','길 잃은 거인','우락이',15,[5,10]],
    ['snow','mid-yeti','설인','빙수',35,[20,25,30]],
    ['city','mid-demolition','철거 작업자','와장창',55,[40,45,50]],
    ['forest','mid-mycelium','균사 거인','뽀글이',75,[60,65,71]],
    ['lava','mid-coal','석탄 노동 거인','화르륵',95,[80,85,91]],
    ['park','mid-conductor','악단 지휘자','곰곰이',115,[100,106,110]],
  ];
  let l=1;
  const seen = new Set();
  for (const [region,midDef,mid,named,end,anchors] of rows) {
    for (;l<=end;l++) {
      const final = l===end, namedScene = anchors.includes(l);
      const expected = final ? '대왕 '+named : namedScene ? named : mid;
      const form = final ? region+'-king' : namedScene ? region : midDef;
      const def = 'bboss:'+form, check = 'C1 L'+l;
      const {tag} = levelTag(l,1);
      assert.equal(tag,final?'super':l>=5 && l%5===0?'hard':l>=5 && l%5===1?'rest':'',check+' difficulty');
      assert.equal(c1BossDef(l),def,check+' encounter ID');
      assert.equal(bossBand(1,l,tag,null).name,expected,check+' preview');
      assert.equal(bossBand(1,l,tag,def).name,expected,check+' live');
      assert.equal(bossBand(1,l,final?'hard':'super',def).name,expected,check+' grade independence');
      seen.add(def);
    }
  }
  assert.equal(l,116);
  assert.equal(seen.size,18);
});

test('C02 uses reordered map identities and Endless names remain unchanged',async()=>{
  const {bossBand}=await import('../../assets/chronicle.js');
  assert.equal(bossBand(2,5,'hard').name,'길 잃은 거인');
  assert.equal(bossBand(2,70,'hard').name,'와장창');
  assert.equal(bossBand(2,40,'hard').name,'뽀글이');
  assert.equal(bossBand(2,55,'hard').name,'화르륵');
  assert.equal(bossBand(2,90,'').name,'마지막 퍼레이드 차');
  assert.equal(bossBand(1,85,'hard','bboss:lava',true).name,'정예 화르륵');
  assert.equal(bossBand(1,62,'',null,true).name,'뽀글이');
  assert.equal(bossBand(1,116,'super').name,'대왕 우락이');
});

test('All C1 boss victory forms share one burst; wipes, non-boss wins and restores never burst', async()=>{
  const {newCampaignDisplay,syncCampaignView}=await import('../../assets/battle/campaign-view.js');
  const {c1BossDef}=await import('../../assets/c1.js');
  const boss = level=>({id:7,def:c1BossDef(level),x:-1,z:32,hp:10,maxHp:10,down:false});
  const snapshot=(phase,b,cause,tick=2)=>({phase,boss:b,cause,tick,t:tick/60,endT:0,n:20,peak:20,
    squad:{x:0,z:12,vx:0,pool:0,specials:[]},field:{row:0,props:[]},gates:[],foes:[],
    projectiles:[],bodies:[],telegraphs:[],facilities:[],timedMods:[],losses:{},activity:{spPk:{},kb:{}},
    ledger:{lost:0,healed:0,gained:0},rewards:[]});
  const start=(level,cycle=1,def=c1BossDef(level))=>{
    const screen=newCampaignDisplay({L:level,cycle,rows:[]});
    let view=snapshot('arena',{...boss(level),def},null,1);
    const session={view:()=>view,result:()=>view.phase==='won'?{mode:{kind:'campaign',level,cycle},contributions:{byRole:{}}}:null,
      cues:()=>[],settlementFacts:()=>null};
    syncCampaignView(screen,session);
    return (next,events=true)=>{
      view=next;
      syncCampaignView(screen,session,{events});
      return screen.ev.filter(e=>e.t==='bossDead'||e.t==='bossRetreat');
    };
  };
  for(let level=1;level<=115;level++) {
    const step=start(level), terminal=snapshot('won',null,'boss');
    assert.deepEqual(step(terminal),[{t:'bossDead',x:-1,z:32}],`L${level}`);
    assert.deepEqual(step(terminal),[]);
  }
  for(const [L,def,t] of [[75,'park','bossRetreat'],[85,'parade','bossRetreat'],[90,'last-parade','bossDead']]){
    const step=start(L,2,'bboss:'+def);
    assert.deepEqual(step(snapshot('won',null,'boss')),[{t,x:-1,z:32}]);
    assert.deepEqual(step(snapshot('won',null,'boss')),[]);
  }
  assert.deepEqual(start(5)(snapshot('lost',{...boss(5),hp:0,down:true},'wipe')),[]);
  assert.deepEqual(start(5)(snapshot('won',null,'distance')),[]);
  assert.deepEqual(start(5)(snapshot('offer',null,null)),[]);
  const restore=start(5), terminal=snapshot('won',null,'boss');
  assert.deepEqual(restore(terminal,false),[]);
  assert.deepEqual(restore(terminal,true),[]);
});
