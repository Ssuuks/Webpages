import test from 'node:test';
import assert from 'node:assert/strict';
import {crowdArrange,bg3LooseArrange,formGeom,troopBoost} from '../../assets/render.js';
import {DT} from '../../assets/kernel/contracts.js';
import {createBattle, restoreBattle} from '../../assets/battle/runtime.js';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {TROOP_PROMOTION_TRIAL} from '../../assets/battle/growth.js';
import {hudStatusModel} from '../../assets/battle/hud-status.js';

const content=await createProductBattleContent();
const stage={speed:10,rows:[],foes:[],props:[],window:{ahead:140,back:4}};
function battle(troops=99,{enabled=true,rows=[],ports,kind='endless'}={}){
  return createBattle({content,ports,config:{runId:'promotion-test',seed:812,squad:'bsquad:main',
    initial:{troops,cap:4000},
    stage:{...stage,rows},mode:{kind,win:'none',...(enabled?{troopPromotion:true}:{})},
    loadout:{specialCap:3,specials:['bspecial:rocket'],hero:'bhero:mungchi',facilities:[]}}});
}
const row=(z,value)=>({z,cells:[{op:'add',value,x0:-5,x1:5}]});
const fx=b=>b.view().timedMods.find(m=>m.mod==='troop-promotion');
const cues=b=>b.cues().filter(c=>c.kind==='troopPromotion');
const tick=(b,count=1)=>{for(let i=0;i<count;i++)b.step({tx:0});};
function runUntil(b,predicate,n=1000){for(let i=0;i<n;i++){tick(b);if(predicate())return;}assert.fail('condition not reached');}
function strength(b){const f=b.state().forces;return [f.body.atk,f.hero.atk,f.sources[0].atk];}
function close(n,x){assert.ok(Math.abs(n-x)<1e-7,`${n} versus ${x}`);}

test('a genuine gate crossing produces the tier cue, HUD and exact body-only trial increase',()=>{
  const rows=[row(1,10)], b=battle(95,{rows}), control=battle(95,{rows,enabled:false});
  assert.equal(fx(b),undefined);
  runUntil(b,()=>cues(b).length);
  tick(control,b.view().tick);
  assert.equal(b.view().n,105);
  assert.deepEqual(cues(b).map(c=>c.threshold),[100]);
  assert.equal(fx(b).left,4);
  const [body,hero,rocket]=strength(b), [base,heroBase,rocketBase]=strength(control);
  close(body,base*1.20);close(hero,heroBase);close(rocket,rocketBase);
  assert.match(hudStatusModel(b.view()).effects.find(e=>e.label.includes('등장')).label,/기관총병 등장!.*\+20%/);
  assert.equal(fx(control),undefined);
  tick(b,Math.round(4/DT)-1);assert.ok(fx(b));
  tick(b);assert.equal(fx(b),undefined);close(strength(b)[0],base);
});
// APPROVED-DIFF 2026-12-23 (사용자): 발동 조건·세기는 그대로, 지속 시간만 2·3·4초 → 4·5·6초.
test('duration is 4/5/6 s with the same thresholds and strength',()=>{
  assert.deepEqual(TROOP_PROMOTION_TRIAL.map(({threshold,pct,seconds})=>[threshold,pct,seconds]),[[100,20,4],[500,30,5],[1000,50,6]]);
});
test('a checkpoint saved under the shorter duration keeps its own remaining time',()=>{
  const b=battle(12);b.command({kind:'grantTroops',n:88});
  const saved=b.checkpoint();saved.growth.promotion.untilTick=saved.clock.tick+Math.round(2/DT);
  close(fx(restoreBattle({content,checkpoint:saved})).left,2);
});
test('the renderer/audio boost look follows the engine timer only, and only while fighting',()=>{
  const b=battle(12);b.command({kind:'grantTroops',n:88});
  const screen=phase=>({phase,timedMods:b.view().timedMods});
  assert.equal(troopBoost(screen('run')).promotion.threshold,100);
  assert.equal(troopBoost(screen('arena')).promotion.threshold,100);
  for(const phase of ['won','lost'])assert.equal(troopBoost(screen(phase)),null);
  tick(b,Math.round(4/DT));
  assert.equal(troopBoost(screen('run')),null);
  assert.equal(troopBoost({phase:'run'}),null);
});
test('exact first threshold, losses and return do not duplicate; higher stage replaces, no stack',()=>{
  const b=battle();
  assert.equal(fx(b),undefined);
  b.command({kind:'grantTroops',n:1});
  assert.equal(fx(b).promotion.threshold,100);
  assert.equal(fx(b).left,4);
  tick(b,5);
  b.command({kind:'trapLoss',n:2});
  assert.equal(b.view().n,98);
  b.command({kind:'grantTroops',n:2});
  assert.deepEqual(cues(b),[]);
  close(fx(b).left,4-5*DT);
  b.command({kind:'grantTroops',n:900}); // crosses 500 and 1000 in a single grant
  assert.deepEqual(cues(b).map(c=>c.threshold),[1000]);
  assert.equal(b.view().timedMods.filter(m=>m.mod==='troop-promotion').length,1);
  assert.equal(fx(b).left,6);
  const c=battle(1000,{enabled:false});
  close(strength(b)[0],strength(c)[0]*1.5);
});
test('starting at a tier neither triggers nor grants it after loss, and old runs remain unaltered',()=>{
  const b=battle(100);
  assert.equal(fx(b),undefined);
  b.command({kind:'trapLoss',n:1});
  b.command({kind:'grantTroops',n:1});
  assert.equal(fx(b),undefined);
  const old=battle(9,{enabled:false}),load=restoreBattle({content,checkpoint:old.checkpoint()});
  load.command({kind:'grantTroops',n:1000});tick(load);
  assert.equal(fx(load),undefined);
  assert.equal(load.checkpoint().growth.promotion,undefined);
  assert.throws(()=>battle(9,{kind:'defense'}),/troopPromotion/);
});
test('restore · segment changes retain exact remaining time and no saved cue; staged timer expires in sync',()=>{
  const b=battle(12);
  b.command({kind:'grantTroops',n:488});
  tick(b,37);
  const saved=b.checkpoint();
  const revived=restoreBattle({content,checkpoint:saved});
  assert.deepEqual(revived.checkpoint(),saved);
  assert.deepEqual(cues(revived),[]);
  close(fx(revived).left,5-37*DT);
  assert.equal(revived.command({kind:'beginSegment',stage}).ok,true);
  close(fx(revived).left,5-37*DT);
  const steps=Math.round(fx(revived).left/DT);
  tick(revived,steps-1);
  assert.ok(fx(revived));
  tick(revived);
  assert.equal(fx(revived),undefined);
  const plain=revived.checkpoint();
  assert.equal(plain.growth.promotion,undefined);
  assert.doesNotThrow(()=>restoreBattle({content,checkpoint:plain}));
});
test('two different gates on one tick report only the highest milestone',()=>{
  const b=battle(99,{rows:[row(1,11),row(1.02,490)]});
  runUntil(b,()=>cues(b).length);
  assert.equal(b.view().n,600);
  assert.deepEqual(cues(b).map(c=>c.threshold),[500]);
  assert.equal(fx(b).left,5);
});

test('same threshold controls actual sprite tier, with stable visual counts and legacy recipes unchanged',()=>{
  // 실제 렌즈(390px 보스전): 차량 줄은 화면에 투영된 폭으로 짠다
  const g=formGeom(1.4,15.74,8.29,8.63,16.06), old=[12,0,0,0];
  for(const [n,rank] of [[99,0],[100,1],[499,1],[500,2],[999,2],[1000,3]]){
    for(const art of [1,1.5]){
      for(const [arr,expectedCount] of [
        [crowdArrange(n,g,art,true),crowdArrange(n,g,art).count],
        [bg3LooseArrange(n,g,old,art,true),art===1?18:15],
      ]){
        assert.equal(Math.max(...arr.rows.flat()),rank,`${n} at ${art}`);
        // 2026-12-22 사용자 지시: 트랙터·전차가 서는 병력(500+)은 차량이 겹치지 않게 폭으로 줄을 짜고 사이를 병사로 메운다.
        // APPROVED-DIFF ALLY-FORM: 줄마다 실제 투영 폭을 채우므로 넓은 화면은 한 줄에 한 명씩 더 선다(그림 수만, 병력 불변).
        if(arr.packed)assert.ok(rank>=2&&arr.count<=26);
        else assert.equal(arr.count,expectedCount);
      }
    }
  }
  assert.equal(Math.max(...crowdArrange(100,g).rows.flat()),2);
});
