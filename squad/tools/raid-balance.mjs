#!/usr/bin/env node
/* 방어전 24밤 측정(1·2장 × 12밤 × 수비대 규모 셋). 실제 방어전 판을 그대로 돌린다.
   쓰는 법: node squad/tools/raid-balance.mjs [--root 저장소] [--cycle 1|2] [--nofolk] [--wave 적 체력 배수]
   봇: 예고를 먼저 피하고, 주민이 가까우면 마중 나가고, 아니면 가장 가까운 적을 따라간다. 난수가 판에 거의 안 들어가 수비대 규모(80 · 100 · 120%)로 벌린다.
   시설은 그 밤까지 열린 것을 1장 1단계 · 2장 2단계로 가정한다. 승률은 사람 승률이 아니라 안끼리의 비교로 읽는다. */
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const arg=(k,d)=>{const i=process.argv.indexOf(k);return i<0?d:process.argv[i+1];};
const root=path.resolve(arg('--root',path.join(path.dirname(fileURLToPath(import.meta.url)),'../..')));
const get=p=>import(pathToFileURL(path.join(root,'squad/assets',p+'.js')).href);
const [core,{biomeOf},{createProductBattleContent},{createRaidSession},{syncCampaignView,campaignBotInput},{FACILITY_UNLOCK},{RAID_AT}]=
  await Promise.all(['core','roster','battle/product','battle/raid-session','battle/campaign-view','facilities','c1'].map(get));
const content=await createProductBattleContent(),nofolk=process.argv.includes('--nofolk'),wave=Number(arg('--wave','1'));
const C1=['barricade','tower','lamp','bell','infirmary','magazine'];
const built=(c,k)=>c===1?C1.filter(id=>!FACILITY_UNLOCK[id]||FACILITY_UNLOCK[id]<=RAID_AT[k-1]+1).map(id=>({id,level:1,active:true}))
  :[...C1,...(k>=3?['mg_tower']:[]),...(k>=9?['mortar']:[])].map(id=>({id,level:2,active:true}));
const sum=o=>Object.values(o??{}).reduce((a,b)=>a+b,0);
function play(c,k,size){
  const row=core.raidRow(c,k),n=Math.max(1,Math.round(row.n*size)),level=core.buildRaid(k,c,{});
  const screen=core.newRaid({k,c,n,gun:row.gun,armor:row.armor,units:row.units,lead:{id:'mungchi'},fixedFront:true,facilities:built(c,k)});
  if(wave!==1)for(const w of screen.raid.front.pending)w.foe.hp=w.foe.max=Math.max(1,Math.round(w.foe.hp*wave));
  if(nofolk&&screen.raid.front.folk)screen.raid.front.folk=[];
  const b=createRaidSession({content,level,screen,runId:'raid-balance',biome:biomeOf(level.L).id,bossGap:core.BOSS_GAP,armorPerLevel:core.RAID.armor});
  let i=0;
  for(;i<60*240&&!b.result();i++){
    syncCampaignView(screen,b);
    const input=campaignBotInput(screen),warned=(screen.newTelegraphs??[]).some(t=>!['summon','light'].includes(t.kind)&&t.judgeAt>=screen.t);
    if(screen.phase==='run'&&!warned){
      const g=(screen.folk??[]).find(g=>g.state==='walk'&&g.z<14&&g.z>0),near=screen.foes.reduce((a,f)=>!a||f.z<a.z?f:a,null);
      input.tx=g?g.x:near?.x??0;
    }
    b.step(input);
  }
  const r=b.result();
  let fac=0,all=0;for(const [role,by] of Object.entries(r?.stats.damage??{})){const x=sum(by);all+=x;if(role.startsWith('facility:'))fac+=x;}
  return {won:r?.outcome==='won',left:(r?.troops.end??0)/n,fac,all,sec:i/60,joined:b.folkJoined?.()??0};
}
for(const c of (arg('--cycle','')?[+arg('--cycle','')]:[1,2])){
  const nights=[];let won=0,left=0,fac=0,all=0,sec=0,joined=0;
  for(let k=1;k<=12;k++){const rs=[.8,1,1.2].map(z=>play(c,k,z));nights.push(rs.map(r=>r.won?'O':'x').join('')+' '+Math.round(100*rs.reduce((a,r)=>a+r.fac,0)/rs.reduce((a,r)=>a+r.all,0))+'%');
    for(const r of rs){won+=r.won;left+=r.won?r.left:0;fac+=r.fac;all+=r.all;sec+=r.sec;joined+=r.joined;}}
  console.log(`${c}장 ${won}/36승 · 이겼을 때 남은 병력 ${(100*left/Math.max(1,won)).toFixed(0)}% · 시설 피해 ${(100*fac/all).toFixed(1)}% · 평균 ${(sec/36).toFixed(0)}초 · 합류 ${joined}명`);
  console.log('  '+nights.map((x,i)=>`${i+1}:${x}`).join('  '));
}
