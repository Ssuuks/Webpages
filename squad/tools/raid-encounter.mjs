#!/usr/bin/env node
/* 방어전 교전 측정: 웨이브와 우두머리전을 나눠, 적이 왜 늦게 쓰러지고 병력이 어디서 줄어드는지 잰다. 실제 세션, 저장 없음.
   쓰는 법: node squad/tools/raid-encounter.mjs [--root 저장소] [--nights 2:1,2:2|1|2] [--sizes .65,1] [--town few,one,ref] [--heroes mungchi:5,fox:7] [--bots chase,still,dodge]
     --town few = 감시탑 · 바리케이드 1단계, one = 열린 시설 모두 1단계, ref = 그 밤까지 지을 만한 시설(raid-balance.mjs와 같다)
   n 오는 적 · fireS 기준 수비대가 다 쓰러뜨리는 데 드는 사격 초 · waveS 웨이브 초 · rate 웨이브에서 초당 처치 · kill 처치 비율 · touch 닿은 비율 · pass 방어선을 넘은 비율
   ttk 나타나서 쓰러질 때까지(중앙값, 초) · deadAt 쓰러진 거리(중앙값, m) · bossIn 우두머리가 나올 때 남은 병력(%) · end 끝난 뒤 병력(%) · waveLoss·bossLoss 구간마다 잃은 병력(시작 병력의 %, 합류 · 회복 전)
   share 웨이브 피해 몫 · skill 대장 스킬 발동. 봇의 값은 전후 비교용이다. */
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const arg=(k,d)=>{const i=process.argv.indexOf(k);return i<0?d:process.argv[i+1];};
const median=a=>{if(!a.length)return null;a=[...a].sort((x,y)=>x-y);const h=a.length>>1;return a.length%2?a[h]:(a[h-1]+a[h])/2;};
const r1=x=>x===null?null:Math.round(x*10)/10;
export async function loadRaid(root=path.join(path.dirname(fileURLToPath(import.meta.url)),'../..')){
  const get=p=>import(pathToFileURL(path.join(root,'squad/assets',p+'.js')).href);
  const [core,{biomeOf},{createProductBattleContent},{createRaidSession},{syncCampaignView,campaignBotInput},{FACILITY_UNLOCK,FACILITY_BP},{RAID_AT},{BLUEPRINTS,GUARD}]=
    await Promise.all(['core','roster','battle/product','battle/raid-session','battle/campaign-view','facilities','c1','guard'].map(get));
  return {core,biomeOf,content:await createProductBattleContent(),createRaidSession,syncCampaignView,campaignBotInput,FACILITY_UNLOCK,FACILITY_BP,RAID_AT,BLUEPRINTS,GUARD};
}
/** 그 밤의 마을 시설. ref는 raid-balance.mjs의 built와 같은 셈이다. */
export function townOf(g,c,k,kind){
  const ORDER=['barricade','tower','bell','lamp','infirmary','magazine'],BP=g.BLUEPRINTS.map(b=>b.id),row=g.core.raidRow(c,k);
  const open=c===1?ORDER.filter(id=>!g.FACILITY_UNLOCK[id]||g.FACILITY_UNLOCK[id]<=g.RAID_AT[k-1]+1):[...ORDER,...(k>=3?['mg_tower']:[]),...(k>=9?['mortar']:[])];
  const lv=Object.fromEntries(open.filter(id=>kind!=='few'||id==='tower'||id==='barricade').map(id=>[id,1])),have=c===1?BP.slice(0,k-1):BP;
  if(kind==='ref'){let left=g.GUARD.gearPer*(row.gun-1)-open.length;for(const cap of [2,3])for(const id of open.filter(id=>have.includes(g.FACILITY_BP[id]??id)))if(left>0&&lv[id]<cap){lv[id]++;left--;}}
  const sum=Object.values(lv).reduce((a,b)=>a+b,0);
  return {facilities:Object.entries(lv).map(([id,level])=>({id,level,active:true})),gear:kind==='ref'?row.gun:Math.min(g.GUARD.gearMax,1+Math.floor(sum/g.GUARD.gearPer))};
}
const away=s=>{const near=s.foes.filter(f=>f.z>-2&&f.z<12);let best=0,score=-1;
  for(let x=-4.4;x<=4.4;x+=.4){const d=Math.min(9,...near.map(f=>Math.abs(f.x-x)+f.z*.3))-Math.abs(x-s.squad.x)*.1;if(d>score){score=d;best=x;}}return best;};
export function runRaid(g,c,k,{size=1,town='ref',hero='mungchi',lv=5,bot='chase'}={}){
  const row=g.core.raidRow(c,k),n=Math.max(1,Math.round(row.n*size)),level=g.core.buildRaid(k,c),{facilities,gear}=townOf(g,c,k,town);
  const units=town==='ref'?row.units:row.units.slice(0,2).map(u=>({...u,grade:1}));
  const screen=g.core.newRaid({k,c,n,gun:gear,armor:gear,units,lead:{id:hero,lv},fixedFront:true,facilities}),pending=screen.raid.front.pending;
  const hp=pending.reduce((a,w)=>a+w.foe.hp,0),fireS=hp/g.core.dps(row.n,0,row.gun),total=pending.length;
  const b=g.createRaidSession({content:g.content,level,screen,runId:'raid-encounter',biome:g.biomeOf(level.L).id,bossGap:g.core.BOSS_GAP,armorPerLevel:g.core.RAID.armor});
  const born=new Map(),ttk=[],at=[];let i=0,bossAt=null,inN=0,kills=0,touch=0,pass=0,casts=0,peak=0,left=0,first=null;const loss={wave:{},boss:{}},hitBy={};let dmg={};
  for(;i<60*240&&!b.result();i++){
    g.syncCampaignView(screen,b);const v=b.view(),boss=v.phase==='arena';
    if(boss&&bossAt===null){bossAt=v.tick;inN=v.n;left=v.foes.length;}
    for(const f of v.foes)if(!born.has(f.id))born.set(f.id,v.t);peak=Math.max(peak,v.foes.length);
    const input=g.campaignBotInput(screen),warned=(screen.newTelegraphs??[]).some(t=>!['summon','light'].includes(t.kind)&&t.judgeAt>=screen.t);
    if(bot==='dodge')input.tx=away(screen);else if(bot==='still')input.tx=0;
    else if(screen.phase==='run'&&!warned){const w=(b.folk()??[]).find(x=>x.state==='walk'&&x.z<14&&x.z>0),near=screen.foes.reduce((a,f)=>!a||f.z<a.z?f:a,null);input.tx=w?w.x:near?.x??0;}
    b.step(input);
    for(const q of b.cues()){
      if(q.kind==='loss'){const o=loss[boss?'boss':'wave'];o[q.cause]=(o[q.cause]??0)+q.amount;}
      else if(q.kind==='kill'&&q.def.startsWith('bfoe:')){if(!boss||left>0){kills++;ttk.push((36-q.z)/5);at.push(q.z);}}
      else if(q.kind==='contact'&&q.owner==='foe'&&q.ok)touch++;else if(q.kind==='breach')pass++;
      else if(q.kind==='allied'&&q.what==='skill'&&q.source==='hero'&&q.ok)casts++;
    }
  }
  const r=b.result(),share={};let all=0;
  for(const [role,by] of Object.entries(r?.stats.damage??{})){const key=role==='squad'?'body':role.split(':')[0],x=Object.entries(by).reduce((a,[d,y])=>a+(d.startsWith('bfoe:')?y:0),0);share[key]=(share[key]??0)+x;all+=x;}
  for(const key in share)share[key]=Math.round(100*share[key]/Math.max(1,all));
  const sum=o=>Object.values(o).reduce((a,x)=>a+x,0),pc=x=>Math.round(100*x),end=b.view().n,waveS=(bossAt??i)/60;
  return {c,k,size,town,hero:hero+lv,bot,won:r?.outcome==='won',cause:r?.outcome==='won'?'':r?.cause??'timeout',n,foes:total,fireS:r1(fireS),waveS:r1(waveS),rate:r1(kills/waveS),kill:pc(kills/total),touch:pc(touch/total),pass:pc(pass/total),
    ttk:r1(median(ttk)),deadAt:r1(median(at)),peak,leftAtBoss:left,bossIn:bossAt===null?0:pc(inN/n),end:pc(end/n),waveLoss:pc(sum(loss.wave)/n),bossLoss:pc(sum(loss.boss)/n),bossS:bossAt===null?null:r1((i-bossAt)/60),causes:{...loss.wave},share,skill:casts};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const g=await loadRaid(arg('--root',undefined)),list=(k,d)=>arg(k,d).split(',');
  const nights=list('--nights','1,2').flatMap(x=>x.includes(':')?[x.split(':').map(Number)]:Array.from({length:12},(_,i)=>[+x,i+1]));
  for(const [c,k] of nights)for(const town of list('--town','ref'))for(const size of list('--sizes','1'))for(const h of list('--heroes','mungchi:5'))for(const bot of list('--bots','chase')){
    const [hero,lv='5']=h.split(':');console.log(JSON.stringify(runRaid(g,c,k,{size:+size,town,hero,lv:+lv,bot})));
  }
}
