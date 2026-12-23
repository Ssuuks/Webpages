// Chapter one after the first settlement: nobody wins by standing still in front of the boss, a player who moves does
// (user decision 2026-12-23). Whole stages in the real session, spread over workers because there are a hundred of them.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Worker,isMainThread,parentPort} from 'node:worker_threads';
import {availableParallelism} from 'node:os';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {C1_LEVELS,P01_END} from '../../assets/c1.js';
import {standardFormations} from '../../tools/combat-stage-recipes.mjs';
import {playStage} from '../../tools/map-type-check.mjs';

if(!isMainThread){
  const content=await createProductBattleContent();
  parentPort.on('message',job=>{
    if(!job)return parentPort.close();
    const {L,hold}=job,f=standardFormations(L,{locked:true}).find(x=>x.profile==='average').loadout;
    const r=playStage(content,L,{chapter:1,hero:f.hero?.id,heroLv:f.hero?.lv,start:f.start,fire:f.fire,unit:'medic',hold});
    parentPort.postMessage({L,hold,won:r.won,left:r.left,troops:r.troops,seconds:r.seconds});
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
    const runs=await play(stages.flatMap(L=>[{L,hold:[0,-3,3][L%3]},...(L%3===0?[{L,hold:null}]:[])]));
    assert.equal(runs.length,stages.length+stages.filter(L=>L%3===0).length);
    assert.deepEqual(runs.filter(r=>r.hold!==null&&(!r.troops||r.won)).map(r=>`L${r.L}@${r.hold} ${r.left}/${r.troops}`),[]);
    const moving=runs.filter(r=>r.hold===null);
    assert.deepEqual(moving.filter(r=>!r.won||r.left<r.troops*.35||r.seconds>60).map(r=>`L${r.L} ${r.left}/${r.troops} ${r.seconds}`),[]);
  });
}
