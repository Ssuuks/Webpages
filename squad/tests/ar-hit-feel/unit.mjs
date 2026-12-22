// 타격감(2026-12-22): 맞은 신호는 실제 체력 감소에서만 나오고, 표시는 전투 상태를 바꾸지 않는다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {newCampaignDisplay, syncCampaignView, hitForce} from '../../assets/battle/campaign-view.js';
import {createVfxBinding, SPECIAL_CUES} from '../../assets/pix/bg3-vfx-binding.js';
import {defs} from '../../assets/pix/bg3-vfx.js';
import {sfx} from '../../assets/audio.js';

function fixture(){
  const screen=newCampaignDisplay({L:15,arenaZ:25,rows:[],speed:1});
  let p,cues=[];
  const session={view:()=>p,cues:()=>cues,result:()=>null};
  const step=(tick,{bossHp=100,foes=[],telegraphs=[],shots=[],events=true,phase='arena',n=60,cue=[]}={})=>{
    cues=cue;
    p={tick,t:tick/60,phase,n,peak:n,squad:{x:0,z:25,specials:[]},field:{row:0,props:[]},gates:[],foes,projectiles:shots,telegraphs,
      activity:{spPk:{},kb:{}},ledger:{},rewards:[],
      boss:{id:1,def:'bboss:desert',x:0,z:35,hp:bossHp,maxHp:100,down:bossHp===0,patternRoles:['slam','line']}};
    const before=JSON.stringify(p);
    syncCampaignView(screen,session,{events});
    assert.equal(JSON.stringify(p),before,'projection is read-only');
    return screen.ev;
  };
  return {screen,step};
}
const kinds=ev=>ev.map(e=>e.t);
const foe=(id,hp)=>({id,def:'bfoe:grunt',x:1,z:30,hp,maxHp:30,speed:1});

test('boss hits, quarter breaks and foe hits come only from a real one-tick HP loss',()=>{
  const {screen,step}=fixture();
  step(50,{foes:[foe(7,30)]});
  let ev=step(51,{bossHp:90,foes:[foe(7,20)]});
  assert.equal(ev.find(e=>e.t==='bossHit').dmg,10);
  assert.equal(ev.find(e=>e.t==='foeHit').n,1);
  assert.equal(screen.foes[0].hitT,51/60);
  assert.ok(!kinds(ev).includes('bossBreak'));
  ev=step(52,{bossHp:74,foes:[foe(7,20)]});
  assert.equal(ev.find(e=>e.t==='bossBreak').left,3);
  assert.ok(!kinds(ev).includes('foeHit'));
  assert.equal(screen.foes[0].hitT,51/60,'the last hit time is kept for the flash');
  assert.ok(!kinds(step(53,{bossHp:80})).includes('bossHit'),'healing is not a hit');
  assert.deepEqual(kinds(step(90,{bossHp:40})).filter(t=>/Hit|Break/.test(t)),[],'a skipped tick is not a hit');
  assert.deepEqual(kinds(step(91,{bossHp:30,events:false})),[],'a restored snapshot has no hit');
});

test('each boss warning and cast is announced once with its role',()=>{
  const {step}=fixture(), tele=[{source:'boss',pat:0,kind:'strike',at:62/60,judgeAt:110/60}];
  step(50);
  assert.equal(kinds(step(51,{telegraphs:tele})).filter(t=>t==='bossWarn').length,1);
  assert.equal(kinds(step(52,{telegraphs:tele})).filter(t=>t==='bossWarn').length,0);
  const ev=step(53,{cue:[{kind:'pattern',pat:1,ok:true,tick:53}]});
  assert.equal(ev.find(e=>e.t==='bossCast').role,'line');
});

test('impact weight grows with troops and stays bounded',()=>{
  assert.equal(hitForce(1),hitForce(10));
  assert.ok(hitForce(60)<hitForce(300)&&hitForce(300)<hitForce(1500));
  assert.ok(hitForce(1e9)<=1&&hitForce(1)>=.2);
});

const bullet=(id,x,z,extra={})=>({id,x,z,source:'body',sourceId:1,sourceDef:'bweapon:smg',...extra});
const boss=hp=>({id:1,x:0,z:35,hp});
const frame=(tick,bullets,b,foes=[])=>({tick,bullets,foes,boss:b,squad:{x:0,z:25,n:300},stats:{}});

test('special and tank shots announce their own hit; a miss and an ordinary shot do not',()=>{
  const cases=[['bspecial:rocket','rocketHit'],['bspecial:sniper','snipeHit']];
  for(const [def,cue] of cases){
    const v=createVfxBinding();
    v.consume(frame(1,[bullet(5,0,34.5,{source:'special',sourceDef:def})],boss(100)),[],1);
    v.consume(frame(2,[],boss(90)),[],1.02);
    assert.deepEqual(v.takeCues().map(c=>[c.t,c.boss]),[[cue,true]]);
    v.reset();
    v.consume(frame(1,[bullet(5,0,34.5,{source:'special',sourceDef:def})],boss(100)),[],2);
    v.consume(frame(2,[],boss(100)),[],2.02);
    assert.deepEqual(v.takeCues(),[],'no HP loss, no hit');
  }
  const v=createVfxBinding();
  v.consume(frame(1,[bullet(5,0,34.5),bullet(6,.5,34.5)],boss(100)),[],1);
  v.markShell(5);
  v.consume(frame(2,[],boss(90)),[],1.02);
  assert.deepEqual(v.takeCues().map(c=>c.t),['shellHit'],'only the marked bullet is a shell');
});

test('every cue has a sound and every hit drawing exists; sounds are safe before audio unlock',()=>{
  for(const c of Object.values(SPECIAL_CUES))for(const t of [c.fire,c.hit])assert.doesNotThrow(()=>sfx.cue(t));
  for(const t of ['volley','tankFire','shellHit'])assert.doesNotThrow(()=>sfx.cue(t,[1,1,1]));
  for(const k of ['bossImpact','snipeHit','explosion','hit','dustHit'])assert.ok(defs[k],k);
  for(const f of ['hit','bossHit','bossBreak','loss','bossCast','slamWarn'])assert.equal(typeof sfx[f],'function',f);
});
