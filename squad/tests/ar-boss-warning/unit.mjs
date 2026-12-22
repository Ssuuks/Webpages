// 보스 공격 예고: 채움이 부대에 닿는 순간 = 피해가 들어오는 순간, 모든 공격은 도로 안에서 피할 수 있다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {createCampaignSession} from '../../assets/battle/campaign-session.js';
import {prepareLevel,BOSS_GAP} from '../../assets/core.js';
import {bandReach,visibleTelegraph,telegraphFill,judgedAt,BAND_TAIL} from '../../assets/battle/telegraph-view.js';
import {dodgeDistance,dodgeable} from '../../assets/battle/content.js';
import {EDGE} from '../../assets/battle/geometry.js';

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
    const s=arena(L,'bboss:'+id,{troops:900,hp:400000}),seen=new Map();
    for(let i=0;i<60*30&&!s.result();i++){
      const v=s.view();for(const t of v.telegraphs)if(t.source==='boss'&&t.kind!=='summon')seen.set(t.pat+':'+t.at,t);
      s.step({tx:0});
      const now=s.view().t;
      if(s.cues().some(c=>c.kind==='loss'&&c.cause==='boss')){
        hits++;assert.ok([...seen.values()].some(t=>Math.abs(judgedAt(t)-now)<=2/60+1e-9),`${id} loss at ${now}`);
      }
    }
  }
  assert.ok(hits>=8,'the sample must contain real hits: '+hits);
});

test('every boss attack shape can be left inside the road, and the catalog rejects one that cannot',()=>{
  for(const b of bosses)for(const p of b.data.patterns){
    if(p.kind==='summon')continue; // a combo is checked step by step in ar-boss-duel
    const id=b.data.slots.find(s=>s.role===p.role)?.ability??b.data.phases.flatMap(x=>x.slots).find(s=>s.role===p.role).ability;
    const shape=content.l2.require('l2ability',id).data.shape;
    assert.ok(dodgeDistance(shape)<=EDGE,`${b.id} ${p.role}`);
  }
  assert.equal(dodgeable({kind:'line',width:{value:6.6}}),false);
});

test('the wide slam misses a full squad that leaves the middle for either edge, or its side for the far one',()=>{
  for(const id of ['city','lava','city-king','lava-king','mid-demolition','mid-conductor'])for(const side of [-1,1]){
    const s=arena(40,'bboss:'+id);let wide=0;
    for(let i=0;i<60*20&&!s.result();i++){
      const v=s.view(),w=v.telegraphs.find(t=>t.source==='boss'&&v.boss.patternRoles[t.pat]==='wide');
      s.step({tx:w?(Math.abs(w.x)>.5?-Math.sign(w.x):side)*EDGE:Math.floor(i/80)%2?2:-2}); // a squad that never moves would not live to see it
      const c=s.cues(),fired=c.find(x=>x.kind==='pattern'&&x.ok&&s.view().boss?.patternRoles[x.pat]==='wide');
      if(fired){wide++;assert.ok(!c.some(x=>x.kind==='loss'&&x.cause==='boss'),`${id} side ${side}`);}
    }
    assert.ok(wide>0,id+' must use the wide slam');
  }
});

test('the Test Lab town port offers every name main.js imports from the product app port',async()=>{
  const {readFileSync}=await import('node:fs');
  const main=readFileSync(new URL('../../assets/main.js',import.meta.url),'utf8'),lab=readFileSync(new URL('../../testlab/town.js',import.meta.url),'utf8');
  const names=main.match(/import \{([^}]+)\} from '\.\/app\/product\.js'/)[1].split(',').map(x=>x.trim());
  for(const name of names)assert.match(lab,new RegExp('export [^;]*\\b'+name+'\\b'),name);
});
