// 영웅별 연출(표시 전용): 모든 영웅이 평타·스킬에서 무언가를 그리고, 화면 상태를 바꾸지 않는다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHeroVfx,isSniperHit} from '../../assets/pix/hero-vfx.js';
import './sheet.mjs';
import {battle} from '../../assets/catalog/battle-allies.js';

const heroes=battle.filter(d=>d.namespace==='bhero').map(d=>d.id.split(':')[1]);
const ctx=()=>{const calls={n:0};return {calls,g:new Proxy({},{get:(_,k)=>k==='calls'?calls:(()=>{calls.n++;}),set:()=>true})};};
const project=(x,y,z)=>({x:x*10,y:200-y*10-z*4,s:10});

test('every catalog hero draws an effect for basic attacks and skill use, without mutating input',()=>{
  assert.equal(heroes.length,11);
  for(const id of heroes){
    const vfx=createHeroVfx(), {g,calls}=ctx();
    const s=Object.freeze({hero:Object.freeze({id})});
    const events=Object.freeze(['hit','instant','pulse'].flatMap(phase=>['heroBasicVfx','heroSkillVfx']
      .map(t=>Object.freeze({t,phase,x:0,z:6,act:1}))).concat([Object.freeze({t:'heroCast',id,x:0,z:2})]));
    vfx.events(s,events,0,{shake(){},flash(){}});
    assert.ok(vfx.size>0,id);
    const world={id,act:1,R:1,squad:{x:0,z:0},hero:{x:0,z:2}};
    for(const t of [0,.05,.1,.3,.6,1])vfx.draw(g,project,t,world);
    assert.ok(calls.n>0,id);
    vfx.draw(g,project,9,{...world,act:0});
    assert.equal(vfx.size,0,id+' effects expire');
  }
});

test('one attack hitting many foes shows at most three impact marks and the list stays bounded',()=>{
  const vfx=createHeroVfx(), s={hero:{id:'fox'}};
  vfx.events(s,Array.from({length:8},(_,i)=>({t:'heroBasicVfx',phase:'hit',x:i,z:4,act:7})),0);
  assert.equal(vfx.size,3);
  for(let a=0;a<200;a++)vfx.events(s,[{t:'heroBasicVfx',phase:'hit',x:0,z:4,act:100+a}],0);
  assert.ok(vfx.size<=90);
});

test('the sniper mark comes only from a real sniper hit record',()=>{
  const hit={t:'shotHit',source:'special',sourceDef:'bspecial:sniper',x:0,z:9};
  assert.equal(isSniperHit(hit),true);
  for(const e of [{...hit,sourceDef:'bspecial:rocket'},{...hit,source:'body'},{t:'vfxCast',source:'special',sourceDef:'bspecial:sniper'},undefined])
    assert.equal(isSniperHit(e),false);
});

test('shout words are held back while the skill cut-in shows the skill name',()=>{
  const words=cut=>{
    const vfx=createHeroVfx(), seen=[];
    const g=new Proxy({},{get:(_,k)=>k==='fillText'?t=>seen.push(t):()=>{},set:()=>true});
    vfx.events({hero:{id:'fox'}},[{t:'heroCast',id:'fox',x:0,z:2}],0,{shake(){},flash(){}});
    vfx.draw(g,project,.4,{id:'fox',act:1,cut,R:1,squad:{x:0,z:0},hero:{x:0,z:2}});
    return seen;
  };
  assert.ok(words(false).includes('카운터!'));
  assert.equal(words(true).includes('카운터!'),false);
});

test('shots stack body, then special, then hero, and drawing order never reads or changes a shot',async()=>{
  const {shotLayer}=await import('../../assets/render.js');
  const shots=Object.freeze(['hero','body','special','facility',undefined].map((source,id)=>Object.freeze({id,source})));
  assert.deepEqual(shots.map(shotLayer),[2,0,1,0,0]);
});

// 실제 전투: 저격 표시는 그 틱에 체력이 줄어든(또는 쓰러진) 적에게만 붙는다
test('in a real battle every sniper mark sits on a foe that lost health on that tick',async()=>{
  const {launchLab,labContent}=await import('../../testlab/encounter.js');
  const {syncCampaignView}=await import('../../assets/battle/campaign-view.js');
  const {session,screen}=launchLab(labContent,{level:30,scenario:'foe',troops:60,special:'sniper',specialLevel:3});
  const fired=new Set();let marks=0,hp=new Map();
  for(let i=0;i<900;i++){
    session.step({dir:0});syncCampaignView(screen,session,{events:true});
    for(const b of screen.bullets)if(b.source==='special')fired.add(b.id);
    const now=new Map([...screen.foes,...(screen.boss?[screen.boss]:[])].map(o=>[o.id,o.hp]));
    for(const e of screen.ev)if(isSniperHit(e)){marks++;assert.ok(fired.has(e.proj)||screen.ev.some(c=>c.t==='vfxCast'&&c.source==='special'&&c.sourceDef==='bspecial:sniper'),'a point-blank shot may hit on its own activation tick');assert.ok((now.get(e.tgt)??0)<hp.get(e.tgt),'the marked foe was really hit');}
    hp=now;
  }
  assert.ok(marks>0&&fired.size>0,JSON.stringify({marks,fired:fired.size}));
});

test('Yeongcha shows a live ready swing without combat cues, and real strike replaces it',()=>{
  const plays=[], vfx=createHeroVfx({play(_g,ramp,clip){plays.push([ramp,clip]);}});
  const {g}=ctx(), s={hero:{id:'newt'}};
  const world=Object.freeze({id:'newt',act:0,live:true,R:1,squad:{x:0,z:0},hero:{x:0,z:2}});
  vfx.draw(g,project,0,world);
  vfx.draw(g,project,.4,world);
  assert.deepEqual(plays,[['steel','spanner'],['steel','spanner']]);
  assert.equal(vfx.size,0,'readiness creates no timed hit effects');
  plays.length=0;
  vfx.draw(g,project,.5,{...world,live:false});
  assert.equal(plays.length,0);
  vfx.events(s,[{t:'heroBasicVfx',phase:'instant',act:1,x:0,z:2}],.6,{shake(){},flash(){}});
  vfx.draw(g,project,.6,world);
  assert.equal(plays.filter(x=>x[1]==='spanner').length,1,'ready overlay must not double the real strike');
});
