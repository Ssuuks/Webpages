// 2장 길 구간의 빈 시간, 고정 예고 공격 대기열과 실제 적 역할별 병력 손실을 잰다. 명중·화면·재미의 단독 판정이 아니다. 저장은 건드리지 않는다.
//   node squad/tools/road-check.mjs 58,65,84        레벨 목록(all = 90판)
import {runTrial} from './combat-growth-sim.mjs';
import {prepareC02CampaignLevel,C02_LEVELS} from '../assets/mode/c02-campaign.js';
import {createProductBattleContent} from '../assets/battle/product.js';

/** z축 근접 지표일 뿐 실제 명중이나 착탄은 아니다(좌우 위치 및 취소 가능성 제외). */
const NEAR=3.5;
const WATCHED=new Set(['bfoe:cannon','bfoe:spit']);
const SQUADS=[{start:32,fire:10,lv:5},{start:52,fire:20,lv:7}];

/** 한 길 구간의 계측. 적이 나타났지만 한 번도 쏘지 못한 경우도 숨기지 않는다. */
export function createRoadObserver(){
  let run=0,empty=0,now=0,longest=0,at=0,roadTick=false;const shots={},open=new Map(),owner=new Map(),seen=new Set();
  const row=id=>shots[id]??={seen:0,shots:0,near:0,resolved:0,pending:0,troops:0};
  return {
    onTick(v,s){
      roadTick=v.phase==='run';if(!roadTick)return;
      run++;if(v.foes.length)now=0;else{empty++;if(++now>longest){longest=now;at=Math.round(v.squad.z);}}
      const l2=v.foes.length||open.size?s.checkpoint().battle.l2:null,live=new Set();
      if(l2)for(const e of l2.entities)if(e.team==='enemy'&&e.targetMeta?.definitionId){
        const id=e.targetMeta.definitionId;owner.set(e.id,id);
        if(!seen.has(e.id)){seen.add(e.id);if(WATCHED.has(id))row(id).seen++;}
      }
      if(l2)for(const q of l2.queue){
        const from=l2.acts[q.act]?.src,id=owner.get(from);
        if(q.kind!=='pulse'||!q.fixed||!id)continue;
        live.add(q.act);if(!open.has(q.act)){open.set(q.act,{id,z:q.oz});row(id).shots++;}
      }
      for(const [act,o] of open)if(!live.has(act)){open.delete(act);row(o.id).resolved++;if(Math.abs(v.squad.z-o.z)<=NEAR)row(o.id).near++;}
    },
    onCue(c){if(roadTick&&c.kind==='loss'&&c.role?.startsWith('foe:')&&(WATCHED.has('b'+c.role)||shots['b'+c.role]))row('b'+c.role).troops+=c.amount;},
    facts(){const measured=Object.fromEntries(Object.entries(shots).map(([id,r])=>[id,{...r,pending:r.shots-r.resolved}]));
      return {run:run/60,empty:empty/60,longest:longest/60,at,shots:measured};}
  };
}
/** 제품 시뮬레이터의 명시적인 길 구간만 계측한다. */
export async function roadFacts(content,L,{start,fire,lv},policy='greedy'){
  const observer=createRoadObserver();
  await runTrial({stageId:L,policy,restoreTick:0,loadout:{start,fire,hero:{id:'mungchi',lv},weapon:'rifle',experimental:true}},content,prepareC02CampaignLevel(L),{campaignChapter:2,skillTiming:'contextual',onTick:observer.onTick,onCue:observer.onCue});
  return {L,start,...observer.facts()};
}
if(process.argv[1]&&import.meta.url===new URL('file://'+process.argv[1]).href){
  const arg=process.argv[2]??'',levels=arg==='all'?Array.from({length:C02_LEVELS},(_,i)=>i+1):arg.split(',').map(Number);
  if(!levels.every(L=>Number.isInteger(L)&&L>=1&&L<=C02_LEVELS)){console.error('사용법: node squad/tools/road-check.mjs 58,65 | all');process.exit(2);}
  const content=await createProductBattleContent();
  console.log('| 2장 | 시작 병력 | 달린 시간 | 적 없는 시간 | 가장 긴 빈 구간 | 적: 관측(대포·독침) / 대기열 / 종료 / z근접 / 미종료 / 역할 손실 |\n| --- | --- | --- | --- | --- | --- |');
  for(const L of levels)for(const squad of SQUADS){
    const r=await roadFacts(content,L,squad),s=n=>n.toFixed(0)+'초';
    console.log(`| L${L} | ${r.start} | ${s(r.run)} | ${s(r.empty)} (${r.run?Math.round(r.empty/r.run*100)+'%':'미측정'}) | ${s(r.longest)} (${r.at}m까지) | ${Object.entries(r.shots).map(([id,x])=>`${id.slice(5)} ${WATCHED.has(id)?x.seen:'–'} / ${x.shots} / ${x.resolved} / ${x.near} / ${x.pending} / ${x.troops}${WATCHED.has(id)&&x.seen&&!x.shots?' ⚠ 발동 미관측':x.shots&&!x.troops?' ⚠ 역할 손실 미관측':''}`).join(' · ')||'없음'} |`);
  }
}
