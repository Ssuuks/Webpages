import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bossUpdate, chargeInterruptNeed, onBossDamage, resolvePatterns } from '../../assets/battle/foes.js';
import { battle } from '../../assets/catalog/battle-foes.js';

function setup(key, kind='charge') {
  const d=battle.find(x=>x.id==='bboss:'+key).data;
  const i=d.patterns.findIndex(x=>x.kind===kind);
  const b={l2:1,def:key,stun:0,acc:0,tele:[{at:11,kind,ability:1,pat:i,ox:0,oz:28,dx:0,dz:-1}],
    phase:0,rep:null,slots:{[d.clash]:2},pats:d.patterns.map(()=>Infinity)};
  const e={alive:true,hp:d.hp,maxHp:d.hp,x:0,z:28};
  const cues=[];
  const ctx={st:{foes:{boss:b},clock:{t:10},squad:{x:0,z:0,n:20}},def:()=>d,
    l2:{body:()=>e,move:(_,x,z)=>Object.assign(e,{x,z}),slots:()=>[],activate:()=>({ok:true})},
    content:{l2:{require:()=>({data:{shape:{length:{value:12}}}})}},cue:x=>cues.push(x)};
  return {ctx,b,e,cues,d,need:chargeInterruptNeed(d), contactNeed:d.stagger.damage};
}
for(const key of ['mid-lost-giant','desert','desert-king']) {
  test(key+' charge accumulates across ticks; a threshold hit prevents activation',()=>{
    const {ctx,b,e,cues,d,need}=setup(key);
    onBossDamage(ctx,need-1);
    bossUpdate(ctx);
    assert.equal(b.acc,need-1);
    ctx.st.clock.t=10.5;
    onBossDamage(ctx,1);
    assert.equal(b.acc,0);
    assert.equal(b.stun,10.5+d.stagger.time);
    assert.deepEqual(cues,[{kind:'bossStagger',until:10.5+d.stagger.time,cancelled:1,charge:true}]);
    ctx.st.clock.t=11;
    assert.deepEqual(resolvePatterns(ctx).results,[]);
    assert.equal(e.z,28+d.stagger.push);
  });
  test(key+' low damage expires, and regular warnings cannot be interrupted from range',()=>{
    const {ctx,b,e,need}=setup(key);
    onBossDamage(ctx,need-1);
    ctx.st.clock.t=11;
    assert.equal(resolvePatterns(ctx).results[0].ok,true);
    assert.equal(e.z,16);
    assert.equal(b.acc,0);
    const regular=setup(key,'strike');
    onBossDamage(regular.ctx,need+1);
    assert.equal(regular.b.acc,0);
    assert.equal(regular.cues.length,0);
    regular.e.z=0;
    regular.b.tele=[];
    onBossDamage(regular.ctx,regular.contactNeed);
    assert.deepEqual(regular.cues,[{kind:'bossStagger',until:10+regular.d.stagger.time,cancelled:0}]);
  });
}

test('product BR: ordinary early loadouts can break each P01 charge, without a skill or attack boost',async()=>{
  const { createBattle } = await import('../../assets/battle/runtime.js');
  const { createProductBattleContent } = await import('../../assets/battle/product.js');
  const content=await createProductBattleContent();
  for (const [boss,troops,need] of [
    ['bboss:mid-lost-giant',10,21],['bboss:desert',40,32],['bboss:desert-king',40,32],
  ]) {
    const config={runId:'charge',seed:7,squad:'bsquad:main',
      stage:{speed:6,rows:[],foes:[],props:[],window:{ahead:96,back:4}},
      mode:{win:'boss'},initial:{troops},
      loadout:{specials:[],facilities:[],specialCap:4}};
    const bt=createBattle({config,content});
    // A duel boss closes in and charges after its opening brawl, so it needs HP to live that long.
    bt.command({kind:'enterArena',boss,dz:28,hp:6000});
    let progress=false, blocked=false;
    for(let i=0;i<2400&&!bt.result()&&!blocked;i++){
      bt.step({tx:Math.floor(i/80)%2?2:-2}); // side-stepping: standing still loses to a duel boss
      const window=bt.view().boss?.chargeInterrupt;
      if(window){
        assert.equal(window.need,need);
        assert.ok(window.damage>=0&&window.damage<need);
        if(window.damage>0) progress=true;
      }
      if(bt.cues().some(c=>c.kind==='bossStagger'&&c.charge)){
        assert.equal(bt.view().boss.chargeInterrupt,null);
        blocked=true;
      }
    }
    assert.ok(progress,boss+' should show damage progress');
    assert.ok(blocked,boss+' should be interrupted');
  }
});

test('Charge requirement grows with the fixed level target, not the live force', async()=>{
  const {chargeInterruptNeed}=await import('../../assets/battle/foes.js');
  const d=key=>battle.find(x=>x.id==='bboss:'+key).data;
  const giant=d('mid-lost-giant'), urak=d('desert');
  assert.equal(chargeInterruptNeed(giant,277),45);
  assert.equal(chargeInterruptNeed(urak,74),35);
  assert.equal(chargeInterruptNeed(urak,130),47);
  assert.equal(chargeInterruptNeed(d('desert-king'),41),32);
  const { createBattle, restoreBattle } = await import('../../assets/battle/runtime.js');
  const { createProductBattleContent } = await import('../../assets/battle/product.js');
  const content=await createProductBattleContent();
  const config={runId:'tier-snapshot',seed:7,squad:'bsquad:main',
    stage:{speed:6,rows:[],foes:[],props:[],window:{ahead:96,back:4},star3Troops:277},
    mode:{win:'boss'},initial:{troops:10},loadout:{specials:[],facilities:[],specialCap:4}};
  const session=createBattle({config,content});
  session.command({kind:'enterArena',boss:'bboss:mid-lost-giant',dz:28,hp:6000});
  for(let i=0;i<2400&&!session.view().boss?.chargeInterrupt&&!session.result();i++)session.step({tx:Math.floor(i/80)%2?2:-2});
  const first=session.view().boss?.chargeInterrupt;
  assert.equal(first?.need,45);
  assert.deepEqual(restoreBattle({content,checkpoint:session.checkpoint()}).view().boss?.chargeInterrupt,first);
});

test('P01 charge threshold uses the fixed target, not live troops; later chapters and brawls retain their thresholds',()=>{
  const d=key=>battle.find(x=>x.id==='bboss:'+key).data;
  const m={kind:'campaign',cycle:1,level:1};
  assert.equal(chargeInterruptNeed(d('mid-lost-giant'),36,1,m),162);
  assert.equal(chargeInterruptNeed(d('desert'),59,1,{...m,level:5}),89);
  assert.equal(chargeInterruptNeed(d('desert-king'),122,.5,{...m,level:15}),91.5);
  for(const mode of [{...m,cycle:2},{...m,level:16},{...m,kind:'endless'},undefined])
    assert.equal(chargeInterruptNeed(d('desert'),59,1,mode),32);
});

test('P01 charge meter uses the tuned threshold through checkpoint restore',async()=>{
  const {createProductBattleContent}=await import('../../assets/battle/product.js');
  const {createCampaignSession,restoreCampaignSession}=await import('../../assets/battle/campaign-session.js');
  const {prepareC01CampaignLevel}=await import('../../assets/mode/c01-campaign.js');
  const {BOSS_GAP,parFor,starGoals}=await import('../../assets/core.js');
  const {campaignBotInput,newCampaignDisplay,syncCampaignView}=await import('../../assets/battle/campaign-view.js');
  const content=await createProductBattleContent(),level=prepareC01CampaignLevel(1),goal=starGoals(parFor(level),level).three;
  let s=createCampaignSession({content,level,runId:'p01-charge-restore',biome:level.mapId,bossGap:BOSS_GAP,start:12,star3Troops:goal,weapon:'rifle',troopPromotion:true});
  const screen=newCampaignDisplay(level);
  for(let i=0;i<60*150&&!s.result();i++){
    syncCampaignView(screen,s);s.step({...campaignBotInput(screen),skill:false});
    const w=s.view().boss?.chargeInterrupt;
    if(!w||w.damage<=0)continue;
    assert.ok(w.need>w.damage);
    const restored=restoreCampaignSession({content,checkpoint:JSON.parse(JSON.stringify(s.checkpoint()))});
    assert.deepEqual(restored.view().boss.chargeInterrupt,w);
    const input={tx:s.view().squad.x,skill:false};
    for(let t=0;t<120&&!s.result();t++){s.step(input);restored.step(input);}
    assert.deepEqual(restored.checkpoint(),s.checkpoint());
    return;
  }
  assert.fail('no active charge buildup reached in P01');
});
