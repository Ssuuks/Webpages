import assert from 'node:assert/strict';
import {test} from 'node:test';
import {newEndless,prepareLevel,BOSS_GAP,cardInfo} from '../../assets/core.js';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {makeEndlessProduct} from '../../assets/battle/endless-product.js';
import {createCampaignSession,restoreCampaignSession} from '../../assets/battle/campaign-session.js';
import {campaignBotInput,newCampaignDisplay,syncCampaignView} from '../../assets/battle/campaign-view.js';
import {growthStatusModel,leaderStatusModel} from '../../assets/battle/hud-status.js';
import {GROWTH_PACE} from '../../assets/battle/growth.js';
import {growthOffer} from '../../assets/mode/endless.js';

const content=await createProductBattleContent();
const expedition=(hero,unl=3,build=2)=>makeEndlessProduct({content,runId:'cg56-test',growthV3:true,
  screen:newEndless({seed:531,start:64,fire:10,hero,build,unl,gun:'rifle',ammoOpen:['pierce','rapid','frost'],supply:{revive:true}})});
function offer(p){
  for(let i=0;i<9000&&p.facts().phase!=='offer'&&!p.result();i++)p.step(campaignBotInput(p.screen));
  assert.equal(p.facts().phase,'offer');
  assert.ok(p.screen.endless.offer.every(c=>c.k!=='men'));
  return p.screen.endless.offer;
}
const saved=p=>JSON.parse(JSON.stringify(p.checkpoint()));
const resume=p=>makeEndlessProduct({content,checkpoint:saved(p),runId:'cg56-test'});

test('CG-05 candidate sanitizes old troop, rare unit, no-captain and relic lanes',()=>{
  const s={hero:{id:'fox'},squad:{sp:[{k:'flame',lv:10}]},endless:{growthV3:true,seg:1}};
  const base=[{k:'men'},{k:'unit',u:'flame',n:3},{k:'unit',u:'sniper',n:3,sup:1},{k:'fx',a:'rapid'}];
  assert.deepEqual(growthOffer(s,base,3,12),[{k:'growth-body'},{k:'unit',u:'sniper',n:1},{k:'growth-hero'}]);
  for(const [id,offered] of [[undefined,false],['eutteum',true],['click',true]]){   // 2026-12-22: both captains have a growth role
    s.hero=id?{id}:null;
    assert.equal(growthOffer(s,base,3,10).some(c=>c.k==='growth-hero'),offered,id);
  }
  assert.deepEqual(growthOffer(s,[{k:'relic',r:'drum'}],3,10),[{k:'relic',r:'drum'}]);
  assert.deepEqual(growthOffer(s,[{k:'relic',r:'drum'},...base],3,10),growthOffer(s,base,3,10));
  s.endless.growthV3=false;
  assert.equal(growthOffer(s,base,3,10),base);
});

test('CG-05 actual endless: no captain keeps hero card out, including saved offers; lower deck tiers are filtered too',()=>{
  for(const [unl,build] of [[1,0],[2,0],[3,2]]){
    const p=expedition(undefined,unl,build);
    assert.ok(offer(p).some(c=>c.k==='growth-body'));
    assert.equal(p.screen.endless.offer.some(c=>c.k==='growth-hero'),false);
    assert.deepEqual(resume(p).screen.endless.offer,p.screen.endless.offer);
  }
});

test('CG-05 actual endless: reroll/frozen offer/choose, one card per transaction, persisted cards and P/K/D',()=>{
  let p=expedition({id:'nabi',lv:5});
  offer(p);
  const token=p.offerToken();
  assert.equal(p.reroll(token),true);
  assert.notEqual(p.offerToken(),token);
  assert.equal(p.choose(0,undefined,token),false);
  const before=p.session.growth(), q=resume(p);
  assert.deepEqual(q.screen.growth,before);
  const select=q.screen.endless.offer.findIndex(c=>c.k==='growth-body');
  assert.equal(cardInfo(q.screen,q.screen.endless.offer[select]).to,10);
  const beforeTroops=q.facts().n;
  assert.equal(q.choose(select),true);
  assert.equal(q.screen.endless.seg,2);
  const after=q.session.growth();
  assert.equal(after.distanceMm,before.distanceMm);
  assert.equal(after.eligibleKills,before.eligibleKills);
  assert.equal(after.segmentPeak,q.facts().n);
  assert.equal(q.facts().n,beforeTroops,'body card grants no troops');
  assert.deepEqual(q.checkpoint().battle.mode.growthCards,{body:1,hero:0});
  assert.deepEqual(resume(q).checkpoint(),q.checkpoint());
  p=resume(q);offer(p);
  assert.equal(p.choose(p.screen.endless.offer.findIndex(x=>x.k==='growth-body')),true);
  const cp=p.checkpoint().battle;
  assert.deepEqual(cp.mode.growthCards,{body:2,hero:0});
  assert.equal(cp.config.mode.growthV3,100,'fixed preview reference');
  const body=cp.forces.body;
  const a=content.l2.require('l2ability',cp.l2.entities.find(e=>e.id===body.l2).slots[0].ab).data;
  const nominal=body.atk*a.coefficient*a.volley.count*a.burst.count/a.period.value;
  const rank=cp.mods.find(m=>m.mod==='bmod:endless-weapon-rank');
  const rankMul=rank?content.battle.require('bmod',rank.mod).data.effects.find(e=>e.kind==='attack.mul').value[rank.lv-1]:1;
  assert.ok(Math.abs(nominal - cp.squad.n*cp.config.initial.attackMul*rankMul*1.2)<1e-7,'not 1.21x');
});

test('CG-05 choosing a hero card consumes the offer and changes only the basic budget',()=>{
  const p=expedition({id:'bori',lv:5});
  const cards=offer(p), i=cards.findIndex(c=>c.k==='growth-hero');
  assert.ok(i>=0);
  const other=resume(p), old=other.checkpoint().battle;
  const tampered=saved(p); tampered.mode.offer.options[0].card={k:'men'};
  assert.throws(()=>makeEndlessProduct({content,checkpoint:tampered,runId:'cg56-test'}),/Troop card/);
  assert.equal(p.choose(i),true);
  assert.equal(other.choose(cards.findIndex(c=>c.k==='growth-body')),true);
  const after=p.checkpoint().battle, control=other.checkpoint().battle;
  assert.equal(after.squad.n,control.squad.n);
  assert.equal(after.squad.segmentPeak,control.squad.segmentPeak);
  const hero=(cp)=>cp.l2.entities.find(e=>e.id===cp.forces.hero.l2);
  assert.equal(after.mode.growthCards.hero,1);
  assert.equal(after.mode.growthCards.body,0);
  assert.deepEqual(hero(after).base,hero(control).base);
  assert.notEqual(hero(after).slots.find(s=>s.atk!==undefined).atk,hero(control).slots.find(s=>s.atk!==undefined).atk);
  assert.deepEqual(after.raidFac,old.raidFac);
});

test('CG-06 engine step projection and portrait flash initialize silently on restore',()=>{
  const lv=prepareLevel(1);
  const level={...lv,rows:[],foes:[],props:[],saws:[],rocks:[],mines:[],pads:[],fires:[],winds:[],speed:6};
  const s=createCampaignSession({content,level,runId:'cg56-hud',biome:'desert',bossGap:BOSS_GAP,growthV3:true,start:20,hero:{id:'bori',lv:1}});
  const screen=newCampaignDisplay(level,{hero:{id:'bori',lv:1}});
  syncCampaignView(screen,s);
  const state=s.checkpoint();
  // CD-BAL 6 campaign pace: 100 ticks at speed 6 = 10 m, so the first defense step is GROWTH_PACE.campaign.mm away.
  const ticks=Math.ceil(100*GROWTH_PACE.campaign.mm/10000);
  for(let i=0;i<ticks;i++){s.step();syncCampaignView(screen,s,{events:true});}
  assert.equal(growthStatusModel(screen).primary,'진군 '+GROWTH_PACE.campaign.mm/1000+'m');
  assert.equal(growthStatusModel(screen).damage,new Intl.NumberFormat('ko-KR',{maximumFractionDigits:2}).format(screen.hero.basicDps)); // canonical installed basic rate
  assert.equal(growthStatusModel(screen).flash,true);
  const replay=restoreCampaignSession({content,checkpoint:s.checkpoint()});
  syncCampaignView(screen,replay);
  assert.equal(growthStatusModel(screen).flash,false);
  assert.equal(replay.view().growth.bonusPct,GROWTH_PACE.campaign.pct);
  assert.deepEqual(s.checkpoint(),replay.checkpoint());
  const hidden=restoreCampaignSession({content,checkpoint:state});
  for(let i=0;i<ticks;i++)hidden.step();
  assert.deepEqual(s.checkpoint(),hidden.checkpoint(),'projection and DOM-free HUD do not change the battle');
  assert.equal(growthStatusModel({phase:'run',squad:{n:12}}),null);
});

test('shared leader HUD shows the same three measures and only highlights actual V3 growth',()=>{
  const screen={phase:'run',hero:{lv:7},squad:{n:42,z:124.5},stats:{kills:30}};
  assert.deepEqual(leaderStatusModel(screen),{level:'Lv7',primary:null,troops:'병력 42',kills:'처치 30',distance:'거리 124m'});
  for(const role of ['operations','attack','defense',null]){
    assert.deepEqual(leaderStatusModel({...screen,growth:{role,eligibleKills:12,distanceMm:125000}}),
      {level:'Lv7',primary:role,troops:'병력 42',kills:'처치 12',distance:'거리 125m'});
  }
  assert.deepEqual(leaderStatusModel({...screen,hero:null,growth:{role:'attack',eligibleKills:12,distanceMm:125000}}),
    {level:null,primary:null,troops:'병력 42',kills:'처치 12',distance:'거리 125m'});
  assert.equal(leaderStatusModel({...screen,phase:'won'}),null);
});

test('shared growth HUD ignores stale basic damage after battle ends or abandons to title',()=>{
  const screen={phase:'run',hero:{id:'nabi',lv:7,basicDps:42},squad:{n:42,z:124.5},growth:{role:'attack',segmentPeak:65,eligibleKills:12,distanceMm:125000}};
  assert.equal(growthStatusModel(screen).damage,'42');
  for(const phase of ['won','lost','title','town']) {
    const ended={...screen,phase};
    assert.equal(growthStatusModel(ended),null,phase);
    assert.equal(leaderStatusModel(ended),null,phase);
  }
  assert.equal(growthStatusModel(null),null);
});
