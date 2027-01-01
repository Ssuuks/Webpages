// 보스 공격 예고: 채움이 부대에 닿는 순간 = 피해가 들어오는 순간, 모든 공격은 도로 안에서 피할 수 있다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {createCampaignSession} from '../../assets/battle/campaign-session.js';
import {prepareLevel,BOSS_GAP} from '../../assets/core.js';
import {bandReach,visibleTelegraph,telegraphFill,judgedAt,BAND_TAIL} from '../../assets/battle/telegraph-view.js';
import {dodgeDistance,dodgeable} from '../../assets/battle/content.js';
import {EDGE} from '../../assets/battle/geometry.js';
import {aimStrike,strikeSpan} from '../../assets/battle/strike-aim.js';

import {arenaBot} from '../../tools/boss-duel-check.mjs';

const content=await createProductBattleContent();
const EMPTY=['rows','foes','props','saws','marks','divs','lanes','pads','winds','fires','rocks','mines','zones'];
function arena(L,bossId,{troops=200,hp=60000}={}){
  const level=structuredClone(prepareLevel(L,1));for(const k of EMPTY)level[k]=[];level.arenaZ=8;level.bossHp=hp;
  return createCampaignSession({content,level,runId:'boss-warning',biome:'desert',bossGap:BOSS_GAP,start:troops,fire:0,weapon:'rifle',battleProfile:{bossId}});
}
const bosses=content.battle.list('bboss').filter(b=>b.data.patterns.length);

test('a boss band is shown up to the squad and its fill arrives with the damage, near or far',()=>{
  for(const oz of [28,14,5]){
    const t={source:'boss',shape:'line',kind:'strike',ox:0,oz,dx:0,dz:-1,x:0,z:0,length:26,width:3.3,at:2,judgeAt:2};
    assert.equal(bandReach(t,0),Math.min(26,oz));
    assert.ok(visibleTelegraph(t,0).length<=oz+BAND_TAIL);
    assert.equal(telegraphFill(t,0,1).length,Math.min(26,oz));
    assert.ok(telegraphFill(t,0,.9).length<oz);
  }
  const circle={source:'boss',shape:'circle',x:0,z:0,radius:1.8,at:1,judgeAt:1.3};
  assert.equal(visibleTelegraph(circle,0),circle);assert.equal(judgedAt(circle),1.3);
  const foe={source:'foe',shape:'line',ox:0,oz:9,dx:0,dz:-1,length:12};
  assert.equal(visibleTelegraph(foe,0),foe);
});

test('in real fights every boss loss lands on the judged moment the fill is drawn to',()=>{
  let hits=0;
  for(const [L,id] of [[5,'desert'],[40,'city'],[60,'forest'],[80,'lava']]){
    const s=arena(L,'bboss:'+id,{troops:900}),seen=new Map();
    for(let i=0;i<60*16&&!s.result();i++){
      const v=s.view();for(const t of v.telegraphs)if(t.source==='boss'&&t.kind!=='summon')seen.set(t.pat+':'+t.at,t);
      s.step({tx:0});
      const now=s.view().t;
      if(s.cues().some(c=>c.kind==='loss'&&c.cause==='boss')){
        hits++;assert.ok([...seen.values()].some(t=>Math.abs(judgedAt(t)-now)<=2/60+1e-9),`${id} loss at ${now}`);
      }
    }
  }
  assert.ok(hits>12,'the sample must contain real hits: '+hits);
});

test('every boss attack shape can be left inside the road, and the catalog rejects one that cannot',()=>{
  for(const b of bosses)for(const p of b.data.patterns){
    if(p.kind==='summon')continue;
    const id=b.data.slots.find(s=>s.role===p.role)?.ability??b.data.phases.flatMap(x=>x.slots).find(s=>s.role===p.role).ability;
    const shape=content.l2.require('l2ability',id).data.shape;
    assert.ok(dodgeDistance(shape)<=EDGE,`${b.id} ${p.role}`);
  }
  assert.equal(dodgeable({kind:'line',width:{value:6.6}}),false);
});

test('the wide slam misses a full squad that leaves the middle for either edge',()=>{
  for(const id of ['city','lava','city-king','lava-king'])for(const side of [-1,1]){
    let wide=0;
    for(const troops of [200,300,420,600,900]){const s=arena(40,'bboss:'+id,{troops}),steer=arenaBot({react:.2});let from=null; // several fights: the warning has to come while the squad stands in the middle
    for(let i=0;i<60*90&&!wide&&!s.result();i++){ // until the wide slam comes up; a player that dodges the rest lives that long
      const v=s.view(),w=v.telegraphs.find(t=>t.source==='boss'&&v.boss.patternRoles[t.pat]==='wide'),to=v.boss?steer(v):0;
      if(!w)from=null;else from??=v.squad.x; // where the squad stood when the warning came
      // The warning is slanted toward the squad, not just the boss center.
      // Inspect its warned span; an edge that is covered is not an evasion.
      const leaves=w&&Math.abs(from)<1,span=w&&strikeSpan(shapeOfTele(v,w),w,v.squad.z);
      const clear=x=>!span||x<span[0]-.04||x>span[1]+.04;
      const out=clear(side*EDGE)?side:-side;
      if(leaves)assert.ok(clear(out*EDGE),id+' must leave an edge open');
      s.step({tx:leaves?out*EDGE:to});
      const c=s.cues(),fired=c.find(x=>x.kind==='pattern'&&x.ok&&s.view().boss?.patternRoles[x.pat]==='wide');
      if(fired&&leaves){wide++;assert.ok(!c.some(x=>x.kind==='loss'&&x.cause==='boss'),`${id} side ${side}`);}
    }
    }
    assert.ok(wide>0,id+' must use the wide slam');
  }
});

// Independent review of PR #642 (2026-12-22): a boss that followed the squad to one side and struck back across the road
// covered every spot. These two run the real engine from every side, near and far.
// Combo charges use the charge ability, not the enclosing combo lane shape (e.g. corner 2.8 m vs charge 3.3 m).
const shapeOfTele=(v,t)=>{
  const boss=content.battle.require('bboss',v.boss.def).data;
  const shape=content.l2.require('l2ability',boss.slots.concat(boss.phases.flatMap(x=>x.slots)).find(x=>x.role===(t.kind==='charge'?'charge':v.boss.patternRoles[t.pat])).ability).data.shape;
  if(t.kind==='charge')assert.equal(shape.width.value,t.width,'the dodge bot reads the actual visible charge width');
  return shape;
};
const lasts=(v,t)=>{const d=content.l2.require('l2ability','l2ability:c-'+v.boss.patternRoles[t.pat]).data.delivery;return d.kind==='area'?(d.pulses-1)*d.interval.value:0;};
const HABITS={right:()=>EDGE,left:()=>-EDGE,middle:()=>0,sweep:i=>Math.floor(i/150)%2?EDGE:-EDGE,lateRight:i=>i%240<200?EDGE:0,lateLeft:i=>i%240<200?-EDGE:0};
test('a slanted strike from the side is aimed so that a full squad still has a way out',()=>{
  const wide=content.l2.require('l2ability','l2ability:c-wide').data.shape,slam=content.l2.require('l2ability','l2ability:c-slam').data.shape;
  for(const shape of [wide,slam])for(const bx of [-4.4,-2,0,3,4.4])for(const x of [-4.4,-1.5,0,2,4.4])for(const near of [2,3,5,8,14,27]){
    const from={x:bx,z:near},aim=aimStrike({shape,from,squad:{x,z:0},left:1.1});
    if(!aim){assert.ok(near<=5,`${bx} ${x} ${near} must be aimable`);continue;}
    const dx=aim.x-bx,l=Math.hypot(dx,near),span=strikeSpan(shape,{ox:bx,oz:near,dx:dx/l,dz:-near/l},0);
    assert.ok(x>=span[0]&&x<=span[1],'the strike covers the squad');assert.ok(span[0]>-EDGE||span[1]<EDGE,'and leaves a side open');
  }
  const straight=aimStrike({shape:wide,from:{x:0,z:20},squad:{x:0,z:0},left:1.1});assert.equal(straight.x,0);
});
test('real fights: 900 soldiers that leave each warning lose nobody to a strike or a charge, wherever the boss stands',()=>{
  for(const b of bosses)for(const [habit,rest] of Object.entries(HABITS)){
    const s=arena(40,b.id,{troops:900,hp:4e6}),known=new Map();let warned=0;
    for(let i=0;i<60*60&&!s.result();i++){
      const v=s.view(),live=(v.telegraphs.filter(t=>t.source==='boss'&&t.kind!=='summon').forEach(t=>known.set([t.pat,t.at,t.ox].join(),t)),[...known.values()].filter(t=>t.judgeAt+lasts(v,t)>=v.t-1e-6&&(v.t>=t.at-1/30||v.telegraphs.some(x=>x.pat===t.pat&&x.at===t.at&&x.ox===t.ox))));warned+=live.length>0;
      // All warnings at once; a combo whose beats cover every lane in turn is left beat by beat, the first judged first.
      const q=v.squad.x,near=(a,c)=>Math.abs(a-q)-Math.abs(c-q),real=live.filter(t=>t.kind!=='light'),soonest=Math.min(...real.map(t=>t.judgeAt>=v.t-1e-6?t.judgeAt:Infinity));
      const pick=list=>{const bands=list.map(t=>({span:strikeSpan(shapeOfTele(v,t),t,v.squad.z),left:t.judgeAt-v.t})).filter(w=>w.span);
        const across=(x,{span,left})=>!(q>=span[0]&&q<=span[1])&&(q<span[0])!==(x<span[0])&&Math.abs(x-q)/12+.1>left;
        return [q,rest(i),...bands.flatMap(w=>[w.span[0]-.05,w.span[1]+.05])].filter(x=>Math.abs(x)<=EDGE&&bands.every(w=>(x<w.span[0]-.04||x>w.span[1]+.04)&&!across(x,w))).sort(near)[0];};
      s.step({tx:real.length?pick(real)??pick(real.filter(t=>t.judgeAt<=soonest+.05))??q:rest(i)});
      const hit=s.cues().find(c=>c.kind==='loss'&&c.amount&&['boss','fire'].includes(c.cause));
      assert.ok(!hit,`${b.id} ${habit} at ${v.t.toFixed(2)}: ${JSON.stringify(hit)} squad ${v.squad.x.toFixed(2)} boss ${v.boss?.x.toFixed(2)},${(v.boss?.z-v.squad.z).toFixed(2)}`);
    }
    assert.ok(warned>60,b.id+' '+habit);
  }
});

test('the Test Lab town port offers every name main.js imports from the product app port',async()=>{
  const {readFileSync}=await import('node:fs');
  const main=readFileSync(new URL('../../assets/main.js',import.meta.url),'utf8'),lab=readFileSync(new URL('../../testlab/town.js',import.meta.url),'utf8');
  const names=main.match(/import \{([^}]+)\} from '\.\/app\/product\.js'/)[1].split(',').map(x=>x.trim());
  for(const name of names)assert.match(lab,new RegExp('export [^;]*\\b'+name+'\\b'),name);
});
