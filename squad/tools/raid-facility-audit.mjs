#!/usr/bin/env node
/* Direct-defense facility audit. Uses the real launch/raid session and leaves all saves untouched.
   node squad/tools/raid-facility-audit.mjs [--root checkout] [--nights 1:6,2:4,2:10] [--sizes .65,1]
      [--town ref,one,noattack] [--heroes mungchi:5,fox:7] [--bots chase,still]
   noattack is an ablation: direct attack facilities are disabled, but the same gear, units and utility remain.
   auto reports the ordinary auto defense formula for this same synthetic unit/gear/facility setup, not a played auto raid.
   Damage is credited by source and target type (foes versus boss); raw loss excludes arrivals and healing. */
import {loadRaid,townOf} from './raid-encounter.mjs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const arg=(k,d)=>{const i=process.argv.indexOf(k);return i<0?d:process.argv[i+1];};
const root=path.resolve(arg('--root',path.join(path.dirname(fileURLToPath(import.meta.url)),'../..')));
const get=p=>import(pathToFileURL(path.join(root,'squad/assets',p+'.js')).href);
const [{DEF,raidKinds,powerOf,threatOf,raidOdds},{getFacilityAutoScore}]=await Promise.all([get('defense'),get('facilities')]);
const g=await loadRaid(root);
const atks=['tower','mg_tower','mortar'],sum=o=>Object.values(o??{}).reduce((a,b)=>a+b,0);
function play(c,k,size,town,hero,lv=5,bot='chase'){
 const row=g.core.raidRow(c,k),n=Math.max(1,Math.round(row.n*size)),level=g.core.buildRaid(k,c),t=townOf(g,c,k,town==='noattack'?'ref':town);
 const units=town==='ref'||town==='noattack'?row.units:row.units.slice(0,2).map(u=>({...u,grade:1}));
 const facilities=t.facilities.map(f=>({...f,active:town!=='noattack'||!atks.includes(f.id)})),gear=t.gear;
 const screen=g.core.newRaid({k,c,n,gun:gear,armor:gear,units,lead:{id:hero,lv},fixedFront:true,facilities});
 const b=g.createRaidSession({content:g.content,level,screen,runId:'raid-facility-pilot',biome:g.biomeOf(level.L).id,bossGap:g.core.BOSS_GAP,armorPerLevel:g.core.RAID.armor});
 let i=0,bossAt=null,bossIn=0,casts=0;const loss={wave:{},boss:{}},kills={wave:0,boss:0};
 for(;i<60*240&&!b.result();i++){
  g.syncCampaignView(screen,b);const v=b.view(),boss=v.phase==='arena';if(boss&&bossAt===null){bossAt=v.tick;bossIn=v.n;}
  const input=g.campaignBotInput(screen),warned=(screen.newTelegraphs??[]).some(x=>!['summon','light'].includes(x.kind)&&x.judgeAt>=screen.t);
  if(bot==='still')input.tx=0;else if(screen.phase==='run'&&!warned){const f=(b.folk()??[]).find(x=>x.state==='walk'&&x.z<14&&x.z>0),near=screen.foes.reduce((a,f)=>!a||f.z<a.z?f:a,null);input.tx=f?f.x:near?.x??0;}
  b.step(input);
  for(const q of b.cues()){
   if(q.kind==='loss'){const o=loss[boss?'boss':'wave'];o[q.cause]=(o[q.cause]??0)+q.amount;}
   if(q.kind==='kill'&&q.def.startsWith('bfoe:'))kills[boss?'boss':'wave']++;
   if(q.kind==='allied'&&q.what==='skill'&&q.source==='hero'&&q.ok)casts++;
  }
 }
 const r=b.result(),dmg={};for(const [role,targets] of Object.entries(r?.stats.damage??{})){const wave=Object.entries(targets).filter(([id])=>id.startsWith('bfoe:')).reduce((s,[,v])=>s+v,0),boss=Object.entries(targets).filter(([id])=>id.startsWith('bboss:')).reduce((s,[,v])=>s+v,0);if(wave+boss)dmg[role]={wave:Math.round(wave),boss:Math.round(boss)};}
 const kinds=raidKinds(c,k,units.some(u=>u.cls==='scout')),P=powerOf({n,gun:gear,armor:gear,units},kinds).P,T=threatOf(c,k),Q=DEF.fac*getFacilityAutoScore(facilities,T,kinds.all),auto={p:raidOdds((P+Q)/T),noFacilities:raidOdds(P/T),P,Q,T};
 return {c,k,size,town,hero,lv,bot,n,gear,facilities,units,outcome:r?.outcome??'timeout',cause:r?.cause??'',end:b.view().n,bossIn,bossS:bossAt===null?null:(i-bossAt)/60,sec:i/60,loss,kills,casts,damage:dmg,heal:r?.stats.healing,auto};
}

const list=(key,def)=>arg(key,def).split(',');
for(const night of list('--nights','1:6,2:4,2:10')){const [c,k]=night.split(':').map(Number);
 for(const size of list('--sizes','.65,1').map(Number))for(const town of list('--town','ref,one,noattack'))for(const h of list('--heroes','mungchi:5,fox:7'))for(const bot of list('--bots','chase')){
  const [hero,lv='5']=h.split(':');console.log(JSON.stringify(play(c,k,size,town,hero,+lv,bot)));
 }
}
