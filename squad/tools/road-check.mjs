// 2장 레벨이 실제로 어떻게 흘러가는지 잰다: 적이 하나도 없는 시간과, 적의 예고 공격이 부대 근처에 떨어지는지. 저장은 건드리지 않는다.
//   node squad/tools/road-check.mjs 58,65,84        레벨 목록(all = 90판)
import {runTrial} from './combat-growth-sim.mjs';
import {prepareC02CampaignLevel,C02_LEVELS} from '../assets/mode/c02-campaign.js';
import {createProductBattleContent} from '../assets/battle/product.js';

/** 부대 중심에서 이 거리(m) 안에 떨어지면 맞을 수 있는 공격으로 센다. */
const NEAR=3.5;
const SQUADS=[{start:32,fire:10,lv:5},{start:52,fire:20,lv:7}];

/** 한 레벨을 한 부대로 달려 빈 시간과 적의 예고 공격을 센다. */
export async function roadFacts(content,L,{start,fire,lv},policy='greedy'){
  let run=0,empty=0,now=0,longest=0,at=0;const shots={},open=new Map(),owner=new Map();
  const row=id=>shots[id]??={shots:0,near:0,troops:0};
  await runTrial({stageId:L,policy,restoreTick:0,loadout:{start,fire,hero:{id:'mungchi',lv},weapon:'rifle',experimental:true}},content,prepareC02CampaignLevel(L),{campaignChapter:2,skillTiming:'contextual',
    onTick(v,s){
      if(v.phase!=='run')return;
      run++;if(v.foes.length)now=0;else{empty++;if(++now>longest){longest=now;at=Math.round(v.squad.z);}}
      const l2=v.foes.length||open.size?s.checkpoint().battle.l2:null,live=new Set();
      if(l2)for(const e of l2.entities)if(e.team==='enemy'&&e.targetMeta?.definitionId)owner.set(e.id,e.targetMeta.definitionId);
      if(l2)for(const q of l2.queue){
        const from=l2.acts[q.act]?.src,id=owner.get(from);
        if(q.kind!=='pulse'||!q.fixed||!id)continue;
        live.add(q.act);if(!open.has(q.act)){open.set(q.act,{id,z:q.oz});row(id).shots++;}
      }
      for(const [act,o] of open)if(!live.has(act)){open.delete(act);if(Math.abs(v.squad.z-o.z)<=NEAR)row(o.id).near++;}
    },
    onCue(c){if(c.kind==='loss'&&c.role?.startsWith('foe:')&&shots['b'+c.role])row('b'+c.role).troops+=c.amount;}});
  return {L,start,run:run/60,empty:empty/60,longest:longest/60,at,shots};
}
if(process.argv[1]&&import.meta.url===new URL('file://'+process.argv[1]).href){
  const arg=process.argv[2]??'',levels=arg==='all'?Array.from({length:C02_LEVELS},(_,i)=>i+1):arg.split(',').map(Number);
  if(!levels.every(L=>Number.isInteger(L)&&L>=1&&L<=C02_LEVELS)){console.error('사용법: node squad/tools/road-check.mjs 58,65 | all');process.exit(2);}
  const content=await createProductBattleContent();
  console.log('| 2장 | 시작 병력 | 달린 시간 | 적 없는 시간 | 가장 긴 빈 구간 | 적의 예고 공격: 쏨 / 부대 근처 / 줄인 병력 |\n| --- | --- | --- | --- | --- | --- |');
  for(const L of levels)for(const squad of SQUADS){
    const r=await roadFacts(content,L,squad),s=n=>n.toFixed(0)+'초';
    console.log(`| L${L} | ${r.start} | ${s(r.run)} | ${s(r.empty)} (${Math.round(r.empty/r.run*100)}%) | ${s(r.longest)} (${r.at}m까지) | ${Object.entries(r.shots).map(([id,x])=>`${id.slice(5)} ${x.shots} / ${x.near} / ${x.troops}${x.shots&&!x.near?' ⚠ 다 빗나감':''}`).join(' · ')||'없음'} |`);
  }
}
