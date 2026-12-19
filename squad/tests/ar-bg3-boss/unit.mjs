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
  assert.equal(bossHudModel(screen)[0].label,'돌진 예고 · 저지 피해 41 남음');
  assert.equal(bossHudModel({...screen,boss:{...boss,stun:1},bossChargeBlockedUntil:2.5})[0].label,'돌진 저지!');
  assert.equal(bossHudModel({...screen,boss:{...boss,stun:1}})[0].label,'경직');
});

test('C1 L5/L10 Urak uses a proper name; legacy tiers, C2 and the final boss stay intact',async()=>{
  const {bossBand}=await import('../../assets/chronicle.js');
  const {levelTag}=await import('../../assets/core.js');
  for(const l of [5,10]){
    assert.equal(levelTag(l,1).tag,'hard');
    assert.equal(bossBand(1,l,'hard').name,'우락이');
    assert.equal(bossBand(1,l,'hard',null).name,'우락이');
    assert.equal(bossBand(2,l,'hard').name,'정예 우락이');
  }
  assert.equal(bossBand(1,15,'super').name,'대왕 우락이');
  assert.equal(bossBand(1,20,'hard').name,'정예 빙수');
});
