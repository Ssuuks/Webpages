// Chapter one after the first settlement: nobody wins by standing still in front of the boss, a player who moves does
// (user decision 2026-12-23). Whole stages in the real session, spread over workers because there are a hundred of them.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Worker,isMainThread,parentPort} from 'node:worker_threads';
import {availableParallelism} from 'node:os';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {START_N} from '../../assets/core.js';
import {C1_LEVELS,P01_END,c1BossDef,isMidBossDef} from '../../assets/c1.js';
import {prepareC01CampaignLevel} from '../../assets/mode/c01-campaign.js';
import {standardFormations} from '../../tools/combat-stage-recipes.mjs';
import {playStage} from '../../tools/map-type-check.mjs';

// The stage with its first ÷2 row taken wrong whatever the squad does: both sides halve.
const slipped=L=>{const level=structuredClone(prepareC01CampaignLevel(L)),row=level.rows.find(r=>r.cells.some(c=>c.op==='div')),bad=row.cells.find(c=>c.op==='div');
  for(const c of row.cells)Object.assign(c,structuredClone(bad),{x0:c.x0,x1:c.x1});return level;};
if(!isMainThread){
  const content=await createProductBattleContent();
  parentPort.on('message',job=>{
    if(!job)return parentPort.close();
    const {L,hold,unit='medic',gun,hero,half,full,slip,seed=1}=job,b=standardFormations(L,{locked:true}).find(x=>x.profile===(full?'favorable':'average')).loadout;
    // half = a squad with half of the upgrades a normal player owns there (L70: 22 troops, fire 5, captain Lv2)
    const f=half?{start:START_N+2*Math.floor((b.start-START_N)/4),fire:Math.floor(b.fire/2),hero:{id:hero??b.hero.id,lv:Math.max(1,Math.floor(b.hero.lv/2))}}:{...b,hero:hero?{...b.hero,id:hero}:b.hero};
    const r=playStage(content,L,{chapter:1,hero:f.hero?.id,heroLv:f.hero?.lv,start:f.start,fire:f.fire,unit,hold,seed,...(gun?{weapon:gun}:{}),...(slip?{level:slipped(L)}:{})});
    parentPort.postMessage({L,hold,unit,gun,hero,slip,won:r.won,left:r.left,troops:r.troops,seconds:r.seconds});
  });
  parentPort.postMessage(null);
}else{
  const play=jobs=>new Promise((done,fail)=>{
    const out=[];let next=0,open=Math.min(4,availableParallelism());
    for(let i=open;i>0;i--){
      const w=new Worker(new URL(import.meta.url));
      w.on('message',r=>{if(r)out.push(r);w.postMessage(jobs[next++]??null);});w.on('error',fail);w.on('exit',()=>{if(!--open)done(out);});
    }
  });
  const stages=Array.from({length:C1_LEVELS-P01_END},(_,i)=>P01_END+1+i);
  test('standing still in front of the boss loses on every stage after the first settlement; moving wins',async()=>{
    // Named bosses and finals are checked standing still from three places in ar-boss-duel.
    const jobs=stages.flatMap(L=>[...(isMidBossDef(c1BossDef(L))?[{L,hold:[0,-3,3][L%3]}]:[]),...(L%3===0?[{L,hold:null}]:[])]);
    assert.ok(jobs.filter(j=>j.hold!==null).length>=80);
    const runs=await play(jobs);
    assert.equal(runs.length,jobs.length);
    assert.deepEqual(runs.filter(r=>r.hold!==null&&(!r.troops||r.won)).map(r=>`L${r.L}@${r.hold} ${r.left}/${r.troops}`),[]);
    const moving=runs.filter(r=>r.hold===null);
    assert.deepEqual(moving.filter(r=>!r.won||r.left<r.troops*.35||r.seconds>60).map(r=>`L${r.L} ${r.left}/${r.troops} ${r.seconds}`),[]);
  });
  // The special unit picked first changes the road and the fight. These stages were won by standing still with another unit, or grew harder
  // with the rising gates (review of 2026-12-25): every unit must lose standing still and win moving.
  test('the same holds with each special unit on the stages that depend on it',async()=>{
    const units=['medic','sniper','rocket'],still=[17,34,46,56,64,68,72,84,98,108,111,112],moving=[15,24,41,111,112];
    const runs=await play([...still.flatMap(L=>units.flatMap(unit=>[0,-3].map(hold=>({L,hold,unit})))),...moving.flatMap(L=>units.map(unit=>({L,hold:null,unit})))]);
    assert.deepEqual(runs.filter(r=>r.hold===null?!r.won:!r.troops||r.won).map(r=>`L${r.L} ${r.unit}@${r.hold} ${r.left}/${r.troops}`),[]);
  });
  // 2026-12-26: the other two guns were never measured standing still, and 소총 won that way on every third stage. These are the stages
  // where one of them did; both must lose there now, and a squad that moves must still win with 기관단총. L45·48·50·53·112 joined when the boss began to follow its bodies down.
  test('the same holds with 산탄총 and 소총 on the stages they used to win standing still',async()=>{
    const still=[30,35,45,48,50,53,56,58,61,64,65,66,69,70,73,74,84,88,92,93,95,96,101,103,104,106,109,112,114],moving=[35,70,88,95,106,109];
    const runs=await play([...still.flatMap(L=>['shotgun','marksman'].flatMap(gun=>[[0,'sniper'],[-3,'medic'],[3,'medic']].map(([hold,unit])=>({L,hold,unit,gun})))),...moving.map(L=>({L,hold:null}))]);
    assert.deepEqual(runs.filter(r=>r.hold===null?!r.won:r.won).map(r=>`L${r.L} ${r.gun} ${r.unit}@${r.hold} ${r.left}/${r.troops}`),[]);
  });
  // 2027-01-01: the shop sells level 11 to 16 between L61 and L111. A squad that bought every level open there won these stages standing still.
  test('the same holds for a squad that bought every upgrade open there',async()=>{
    const stages=[86,93,99,101,102,103,109,110,111,113,114],full=true;
    const runs=await play(stages.flatMap(L=>[...['rifle','shotgun','marksman'].flatMap(gun=>[0,-3,3].map(hold=>({L,hold,gun,full}))),{L,hold:null,full}]));
    assert.deepEqual(runs.filter(r=>r.hold===null?!r.won:r.won).map(r=>`L${r.L} ${r.gun} @${r.hold} ${r.left}/${r.troops}`),[]);
  });
  // 2027-01-02 independent check: 나비's aimed shots end a fight soonest, and the levels above 10 let her win standing still on stages where she never had.
  test('나비 with every upgrade open there loses standing still on the stages she took that way, and wins moving',async()=>{
    const stages=[68,74,98,101,102,105,108,110,113],full=true,hero='nabi';
    const runs=await play(stages.flatMap(L=>[...['rifle','shotgun','marksman'].flatMap(gun=>[0,-3,3].map(hold=>({L,hold,gun,full,hero}))),{L,hold:null,full,hero}]));
    assert.deepEqual(runs.filter(r=>r.hold===null?!r.won:r.won).map(r=>`L${r.L} ${r.gun} @${r.hold} ${r.left}/${r.troops}`),[]);
  });
  // 2026-12-26 review: with the gun roles split, a weakly upgraded squad lost roads that 산탄총 used to carry. The gun that fits must
  // still carry it, and the two late bosses must fall to each gun with standard upgrades.
  test('a half-upgraded squad still clears with the gun that fits; late bosses fall to every gun',async()=>{
    const half=[[34,'fox'],[49,'mungchi'],[59,'mungchi'],[70,'fox'],[71,'mungchi'],[75,'mungchi'],[87,'mungchi'],[98,'fox'],[107,'mungchi'],[108,'mungchi'],[113,'mungchi'],[115,'mungchi']];
    const runs=await play([...half.flatMap(([L,hero])=>['rifle','shotgun','marksman'].map(gun=>({L,hold:null,gun,hero,half:true}))),...[104,109].flatMap(L=>['rifle','shotgun','marksman'].map(gun=>({L,hold:null,gun,hero:'bori'})))]);
    assert.deepEqual(half.filter(([L])=>!runs.some(r=>r.L===L&&r.won)).map(([L])=>L),[]);
    assert.ok(runs.find(r=>r.L===70&&r.gun==='shotgun').won);
    assert.deepEqual(runs.filter(r=>r.L===104||r.L===109).filter(r=>!r.won).map(r=>`L${r.L} ${r.gun}`),[]);
  });
  // 2026-12-26: on nine stages the road opens with ÷2, and one wrong step there ended the run in six seconds at any growth.
  test('one wrong ÷2 at the opening hurts but does not decide the run',async()=>{
    const stages=[41,55,69,83,97,111],runs=await play(stages.flatMap(L=>['rifle','shotgun','marksman'].flatMap(gun=>[['mungchi','sniper',2],['bori','rocket',3],['nabi','medic',4]].map(([hero,unit,seed])=>({L,hold:null,gun,hero,unit,seed,slip:true})))));
    assert.deepEqual(stages.filter(L=>runs.filter(r=>r.L===L&&r.won).length<2),[]);
    assert.ok(runs.filter(r=>r.won).length>=runs.length/2,`${runs.filter(r=>r.won).length}/${runs.length}`);
  });
}
