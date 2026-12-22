// 타격감(2026-12-22): 맞은 신호는 실제 체력 감소에서만 나오고, 표시는 전투 상태를 바꾸지 않는다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {newCampaignDisplay, syncCampaignView, hitForce} from '../../assets/battle/campaign-view.js';
import {createVfxBinding, SPECIAL_CUES} from '../../assets/pix/bg3-vfx-binding.js';
import {defs} from '../../assets/pix/bg3-vfx.js';
import {sfx} from '../../assets/audio.js';
import {muzzleLean, LEAN_REACH} from '../../assets/render.js';
import {launchLab, labContent} from '../../testlab/encounter.js';
import {campaignBotInput} from '../../assets/battle/campaign-view.js';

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
const shotHit=(proj,extra={})=>({t:'shotHit',proj,source:'body',sourceDef:'bweapon:smg',target:'boss',tgt:1,x:0,z:34.5,...extra});
const SPECIALS=[['bspecial:rocket','rocketHit'],['bspecial:sniper','snipeHit']];

test('a special or tank shot announces its hit from the real contact, including the finishing blow',()=>{
  for(const hp of [90,0])for(const [def,cue] of SPECIALS){
    const v=createVfxBinding(), own={source:'special',sourceDef:def};
    v.consume(frame(1,[bullet(5,0,34.5,own)],boss(100)),[],1);
    v.consume(frame(2,[],boss(hp)),[shotHit(5,own)],1.02);
    assert.deepEqual(v.takeCues().map(c=>[c.t,c.boss]),[[cue,true]],`${def} hp ${hp}`);
  }
  const v=createVfxBinding();
  v.consume(frame(1,[bullet(5,0,34.5),bullet(6,.5,34.5)],boss(100)),[],1);
  v.markShell(5);
  v.consume(frame(2,[],boss(0)),[shotHit(5),shotHit(6)],1.02);
  assert.deepEqual(v.takeCues().map(c=>c.t),['shellHit'],'only the marked bullet is a shell');
});

test('a special or shell that merely vanishes while another bullet hits is not a hit',()=>{
  for(const [def] of SPECIALS){
    const v=createVfxBinding();
    v.consume(frame(1,[bullet(5,1.5,34.5,{source:'special',sourceDef:def}),bullet(6,0,34.5)],boss(100)),[],1);
    v.consume(frame(2,[],boss(99)),[shotHit(6)],1.02);
    assert.deepEqual(v.takeCues(),[],def);
  }
  const v=createVfxBinding();
  v.consume(frame(1,[bullet(5,1.5,34.5),bullet(6,0,34.5)],boss(100)),[],1);
  v.markShell(5);
  v.consume(frame(2,[],boss(99)),[shotHit(6)],1.02);
  assert.deepEqual(v.takeCues(),[]);
});

test('one blast that strikes several foes announces once',()=>{
  const v=createVfxBinding(), own={source:'special',sourceDef:'bspecial:rocket',target:'foe'};
  v.consume(frame(1,[bullet(5,0,30,own)],null),[],1);
  v.consume(frame(2,[],null),[shotHit(5,{...own,tgt:7,z:30}),shotHit(5,{...own,tgt:8,z:30})],1.02);
  assert.deepEqual(v.takeCues().map(c=>[c.t,c.boss]),[['rocketHit',false]]);
});

test('a bullet drawing meets the judged lane and never crosses to its other side',()=>{
  for(const lean of [.74,-.74]){
    let last=Infinity;
    for(let d=0;d<=45;d+=.5){
      const off=muzzleLean(lean,d);
      assert.ok(off*lean>=0,`${lean} at ${d}m`);
      assert.ok(Math.abs(off)<=last,'the gap only closes');last=Math.abs(off);
    }
    assert.equal(muzzleLean(lean,0),lean,'starts at the muzzle');
    for(const d of [LEAN_REACH,28.5,30,40])assert.equal(Math.abs(muzzleLean(lean,d)),0,`${d}m`);
  }
});

test('real sessions: every announced shot names a live ally projectile that ended or pierced, and kills are included',()=>{
  const totals={rocket:0,sniper:0,final:0,ticks:0};
  for(const special of ['rocket','sniper']){
    const run=launchLab(labContent,{level:30,scenario:'boss',troops:300,fire:5,special,specialLevel:3});
    const s=run.screen, v=createVfxBinding();
    let before=new Map();
    // #643 boss duels can take longer than 60 s at the same formation.
    for(let i=0;i<5400&&s.phase!=='won'&&s.phase!=='lost';i++){
      const input=campaignBotInput(s);
      run.session.step({dir:input.dir??0,...(Number.isFinite(input.tx)?{tx:input.tx}:{})});
      syncCampaignView(s,run.session,{events:true});
      const hits=s.ev.filter(e=>e.t==='shotHit');
      for(const h of hits){
        const p=before.get(h.proj);
        if(p){assert.equal(p.source,h.source);assert.ok(Math.hypot(p.x-h.x,p.z-h.z)<4,'contact is on the flight path');}
      }
      v.consume(s,s.ev,i/60);
      const own=new Set(hits.filter(h=>h.source==='special').map(h=>h.proj)).size;
      const cues=v.takeCues().filter(c=>c.t===(special==='rocket'?'rocketHit':'snipeHit')).length;
      assert.equal(cues,own,'one cue per special projectile that touched, no more and no less');
      totals[special]+=cues;totals.ticks++;
      if(s.phase==='won'&&hits.some(h=>h.target==='boss'))totals.final++;
      before=new Map(s.bullets.map(b=>[b.id,b]));
    }
    assert.equal(s.phase,'won','the same formation must finish the actual boss fight');
  }
  assert.ok(totals.rocket>0&&totals.sniper>0,JSON.stringify(totals));
  assert.ok(totals.final>0,'the finishing shot is reported: '+JSON.stringify(totals));
});

test('every cue has a sound and every hit drawing exists; sounds are safe before audio unlock',()=>{
  for(const c of Object.values(SPECIAL_CUES))for(const t of [c.fire,c.hit])assert.doesNotThrow(()=>sfx.cue(t));
  for(const t of ['volley','tankFire','shellHit'])assert.doesNotThrow(()=>sfx.cue(t,[1,1,1]));
  for(const k of ['bossImpact','snipeHit','explosion','hit','dustHit'])assert.ok(defs[k],k);
  for(const f of ['hit','bossHit','bossBreak','loss','bossCast','slamWarn'])assert.equal(typeof sfx[f],'function',f);
});

test('duel scenery and ordinary hits preserve projection identities, hit cues, and rewind silence',()=>{
  const {screen,step}=fixture();
  const actors=hp=>['decoy','wall','sentry','hot-drum','grunt'].map((kind,i)=>({...foe(i+7,hp),def:'bfoe:'+kind}));
  step(101,{foes:actors(30)});const ev=step(102,{foes:actors(20)});
  assert.equal(screen.bossClones.length,1);assert.equal(screen.bossClones[0].id,7);assert.equal(screen.bossClones[0].hitT,102/60);
  assert.ok(screen.props.some(p=>p.id==='duel:8'&&p.kind==='wall'&&p.hitT===102/60));
  assert.deepEqual(screen.foes.map(f=>f.id),[9,10,11]);assert.equal(screen.foes[0].look,'sentry');assert.equal(screen.foes[1].elite,'rolling-drum');
  assert.ok(screen.foes.every(f=>f.hitT===102/60));assert.equal(ev.find(e=>e.t==='foeHit').n,5);
  assert.deepEqual(kinds(step(110,{foes:actors(10),events:false})).filter(t=>/Hit/.test(t)),[]);
  assert.ok(screen.foes.every(f=>f.hitT===-9));assert.equal(screen.bossClones[0].hitT,-9);
});
