#!/usr/bin/env node
/* 방어전 24밤 측정(1·2장 × 12밤 × 수비대 규모 셋). 실제 방어전 판을 그대로 돌린다.
   쓰는 법: node squad/tools/raid-balance.mjs [--root 저장소] [--cycle 1|2] [--hero-lv 1..10] [--nofolk] [--wave 적 체력 배수] [--sizes .65,.8,1] [--bot chase|dodge|still]
   봇 chase = 아래 기본 조작, dodge = 적을 피해 다니기만(돌파 규칙의 검사), still = 가운데 서 있기. 밤마다 O 이김 · B 방어선이 뚫림 · x 수비대 전멸.
   봇: 예고를 먼저 피하고, 주민이 가까우면 마중 나가고, 아니면 가장 가까운 적을 따라간다. 난수가 판에 거의 안 들어가 수비대 규모(80 · 100 · 120%)로 벌린다.
   대장 뭉치는 기존 비교 기준인 Lv3이 기본이며 --hero-lv로 1~10을 지정할 수 있다. 제품 출전은 보유 레벨을 사용한다.
   시설은 그 밤까지 열린 것을 1장 1단계 · 2장 2단계로 가정한다. 승률은 사람 승률이 아니라 안끼리의 비교로 읽는다. */
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const arg=(k,d)=>{const i=process.argv.indexOf(k);return i<0?d:process.argv[i+1];};
const heroLv=Number(arg('--hero-lv','3'));
if(!Number.isInteger(heroLv)||heroLv<1||heroLv>10)throw new Error('--hero-lv는 1~10의 정수여야 합니다.');
console.error(`측정 대장: 뭉치 Lv${heroLv}`);
const root=path.resolve(arg('--root',path.join(path.dirname(fileURLToPath(import.meta.url)),'../..')));
const get=p=>import(pathToFileURL(path.join(root,'squad/assets',p+'.js')).href);
const [core,{biomeOf},{createProductBattleContent},{createRaidSession},{syncCampaignView,campaignBotInput},{FACILITY_UNLOCK,FACILITY_BP},{RAID_AT},{BLUEPRINTS,GUARD}]=
  await Promise.all(['core','roster','battle/product','battle/raid-session','battle/campaign-view','facilities','c1','guard'].map(get));
const bot=arg('--bot','chase'),sizes=arg('--sizes','.8,1,1.2').split(',').map(Number);
/* 다가오는 적에게서 가장 먼 자리 */
const away=s=>{const near=s.foes.filter(f=>f.z>-2&&f.z<12);let best=0,score=-1;
  for(let x=-4.4;x<=4.4;x+=.4){const d=Math.min(9,...near.map(f=>Math.abs(f.x-x)+f.z*.3))-Math.abs(x-s.squad.x)*.1;if(d>score){score=d;best=x;}}return best;};
const content=await createProductBattleContent(),nofolk=process.argv.includes('--nofolk'),waveMul=Number(arg('--wave','1'));
/* 그 밤에 지었을 시설: 열린 것부터 1단계, 설계도를 얻은 차례로 2 · 3단계. 단계의 합은 기준 수비대의 장비 단계에서 거꾸로 센다. */
const BP=BLUEPRINTS.map(b=>b.id),ORDER=['barricade','tower','bell','lamp','infirmary','magazine'];
function built(c,k,gear){
  const open=c===1?ORDER.filter(id=>!FACILITY_UNLOCK[id]||FACILITY_UNLOCK[id]<=RAID_AT[k-1]+1):[...ORDER,...(k>=3?['mg_tower']:[]),...(k>=9?['mortar']:[])];
  const lv=Object.fromEntries(open.map(id=>[id,1])),have=c===1?BP.slice(0,k-1):BP;let left=GUARD.gearPer*(gear-1)-open.length;
  for(const cap of [2,3])for(const id of open.filter(id=>have.includes(FACILITY_BP[id]??id)))if(left>0&&lv[id]<cap){lv[id]++;left--;}
  return Object.entries(lv).map(([id,level])=>({id,level,active:true}));
}
const sum=o=>Object.values(o??{}).reduce((a,b)=>a+b,0);
function play(c,k,size,tune={}){
  const row=core.raidRow(c,k),n=Math.max(1,Math.round(row.n*size)),level=core.buildRaid(k,c);
  const screen=core.newRaid({k,c,n,gun:row.gun,armor:row.armor,units:row.units,lead:{id:'mungchi',lv:heroLv},fixedFront:true,facilities:built(c,k,row.gun)});
  const wave=waveMul*(tune.wave??1);
  screen.raid.front.bite*=tune.bite??1;
  if(wave!==1)for(const w of screen.raid.front.pending)w.foe.hp=w.foe.max=Math.max(1,Math.round(w.foe.hp*wave));
  if(nofolk&&screen.raid.front.folk)screen.raid.front.folk=[];
  const b=createRaidSession({content,level,screen,runId:'raid-balance',biome:biomeOf(level.L).id,bossGap:core.BOSS_GAP,armorPerLevel:core.RAID.armor});
  let i=0;
  for(;i<60*240&&!b.result();i++){
    syncCampaignView(screen,b);
    const input=campaignBotInput(screen),warned=(screen.newTelegraphs??[]).some(t=>!['summon','light'].includes(t.kind)&&t.judgeAt>=screen.t);
    if(bot==='dodge')input.tx=away(screen);else if(bot==='still')input.tx=0;
    else if(screen.phase==='run'&&!warned){
      const g=(screen.folk??[]).find(g=>g.state==='walk'&&g.z<14&&g.z>0),near=screen.foes.reduce((a,f)=>!a||f.z<a.z?f:a,null);
      input.tx=g?g.x:near?.x??0;
    }
    b.step(input);
  }
  const r=b.result();
  let fac=0,all=0;for(const [role,by] of Object.entries(r?.stats.damage??{})){const x=sum(by);all+=x;if(role.startsWith('facility:'))fac+=x;}
  return {won:r?.outcome==='won',breached:r?.cause==='breach',breach:r?.breach??0,left:(r?.troops.end??0)/n,fac,all,sec:i/60,joined:b.folkJoined?.()??0};
}
const cycles=arg('--cycle','')?[+arg('--cycle','')]:[1,2];
/* --tune wave|bite: 기준의 65%로는 이기고 50%로는 지는 세기를 밤마다 찾는다(별이 적은 사람도 막을 수 있고, 안 키우면 막히는 자리).
   병력이 많은 2장은 적 체력보다 공격(bite)이 세기를 정한다. */
const by=arg('--tune','');
if(by){
  for(const c of cycles)for(let k=1;k<=12;k++){
    let lo=.3,hi=by==='bite'?40:4;
    for(let i=0;i<8;i++){const m=Math.sqrt(lo*hi);if([.65,.7,.8,1].every(z=>play(c,k,z,{[by]:m}).won))lo=m;else hi=m;}
    console.log(`${c}:${k} ${by} ${((core.raidRow(c,k).front[by]??1)*lo).toFixed(2)} (x${lo.toFixed(2)}) · 50% ${play(c,k,.5,{[by]:lo}).won?'O':'x'} · 기준 남은 병력 ${(100*play(c,k,1,{[by]:lo}).left).toFixed(0)}%`);
  }
  process.exit(0);
}
for(const c of cycles){
  const nights=[],games=12*sizes.length;let won=0,breach=0,left=0,fac=0,all=0,sec=0,joined=0;
  for(let k=1;k<=12;k++){const rs=sizes.map(z=>play(c,k,z));nights.push(rs.map(r=>r.won?'O':r.breached?'B':'x').join('')+' '+Math.round(100*rs.reduce((a,r)=>a+r.fac,0)/rs.reduce((a,r)=>a+r.all,0))+'%');
    for(const r of rs){won+=r.won;breach+=r.breach;left+=r.won?r.left:0;fac+=r.fac;all+=r.all;sec+=r.sec;joined+=r.joined;}}
  console.log(`${c}장 ${won}/${games}승 · 이겼을 때 남은 병력 ${(100*left/Math.max(1,won)).toFixed(0)}% · 시설 피해 ${(100*fac/all).toFixed(1)}% · 평균 ${(sec/games).toFixed(0)}초 · 합류 ${joined}명 · 돌파 ${breach}마리`);
  console.log('  '+nights.map((x,i)=>`${i+1}:${x}`).join('  '));
}
