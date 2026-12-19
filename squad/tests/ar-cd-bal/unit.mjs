// CD-BAL 3·4단계: 무한모드 첫 보스 0.7, 추적 세기 1, 적 공격력 성장(무한모드 전용).
import test from 'node:test';
import assert from 'node:assert/strict';
import {newEndless,trimT,ENDLESS} from '../../assets/core.js';
import {makeEndlessProduct} from '../../assets/battle/endless-product.js';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {campaignBotInput} from '../../assets/battle/campaign-view.js';
import {ENDLESS_ATTACK_GROWTH as G,endlessAttackMul,PURSUIT_MODE_SCALE} from '../../assets/catalog/battle-foes.js';
const content=await createProductBattleContent();
const atk=def=>content.battle.require('bfoe',def).data.attack;
const run=(seed=1001)=>makeEndlessProduct({content,runId:'cd-bal-'+seed,growthV3:true,
  screen:newEndless({seed,start:64,fire:10,hero:{id:'mungchi',lv:5},build:2,unl:3,gun:'rifle',ammoOpen:['pierce','rapid','frost']})});
const stageFoes=p=>{const b=p.checkpoint().battle;return (b.field.stage??b.config.stage).foes;};

test('CD-BAL defaults: first boss 0.7, endless pursuit 1, campaign 0.7, attack growth from segment 2',()=>{
  assert.equal(ENDLESS.bossMul0,0.7);
  assert.deepEqual({...PURSUIT_MODE_SCALE},{campaign:0.7,endless:1,raid:1});
  assert.equal(G.from,2);assert.ok(G.share>0&&G.share<0.2);
});
test('CD-BAL attack growth: never below 1x, no growth in segment 1, linear in the reference troops after',()=>{
  assert.equal(endlessAttackMul(1,1e6),1);
  assert.equal(endlessAttackMul(2,1),1);
  const ref=1000;assert.ok(Math.abs(endlessAttackMul(2,ref)-G.share*ref/G.base)<1e-12);
  assert.ok(Math.abs(endlessAttackMul(7,2*ref)-2*endlessAttackMul(7,ref))<1e-9);
});
test('CD-BAL endless stage: segment 1 keeps catalog attack; segment 2 foes carry the scaled attack for min(start troops, B(k))',()=>{
  const p=run();
  for(const f of stageFoes(p))assert.equal(f.attack,undefined,'segment 1 has no override');
  for(let i=0;i<60*400&&p.screen.endless.seg<2&&!p.result();i++){if(p.facts().phase==='offer'){p.choose(0);continue;}p.step(campaignBotInput(p.screen));}
  assert.equal(p.screen.endless.seg,2,'reached segment 2');
  const n=p.view().n, mul=endlessAttackMul(2,Math.min(n,trimT(2)));
  const foes=stageFoes(p);assert.ok(foes.length>0);
  for(const f of foes)assert.ok(Math.abs(f.attack-atk(f.def)*Math.max(1,mul))<1e-9,f.def);
  // Same seed, same input -> same stage (deterministic, no new saved state).
  const q=run();for(let i=0;i<60*400&&q.screen.endless.seg<2&&!q.result();i++){if(q.facts().phase==='offer'){q.choose(0);continue;}q.step(campaignBotInput(q.screen));}
  assert.deepEqual(stageFoes(q),foes);
});
