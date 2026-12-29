#!/usr/bin/env node
/* 공격전 교전 측정: 승패가 아니라 길에서 실제로 무슨 일이 일어나는지 잰다. 실제 세션, 저장 없음.
   쓰는 법: node squad/tools/encounter-check.mjs [--root 저장소] [--chapter 2] [--levels 10-12|3,7] [--gear low,mid,high] [--team plain,strong,cover] [--heroes fox,penguin] [--seeds 1]
     --root 를 바꾸면 같은 봇 · 시드 · 편성으로 다른 판(main 등)을 잰다. 결과는 판마다 JSON 한 줄.
     --static 은 전투 없이 배치만 센다. --dodge-leap 은 도약 예고만 회피한다. --dodge-gimmicks 는 실제 공중탄·도약·땅굴 경고를 피한다.
   road 길 초 · empty 앞 40m에 적이 없는 초 · hush 그 가운데 가장 긴 구간 · fight 앞 24m에 적이 있는 초 · near 앞 9m · touch 닿은 적 · passed 옆으로 지나간 적
   acts 도약 · 땅굴 · 돌진이 나간 수 · hurt 길에서 원인별로 잃은 병력 · dist 길의 적이 쓰러진 거리(중앙값) · share 피해 몫(본대 · 대장 · 특수병) · growth 보스 앞에서 대장의 전투 성장(%) · skill 대장 스킬 발동 수와 그때 앞 20m의 적 수
   사람의 체감이 아니라 전후를 비교하는 값이다. */
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {arenaBot} from './boss-duel-check.mjs';
import {roadX} from './map-type-check.mjs';
const arg=(k,d)=>{const i=process.argv.indexOf(k);return i<0?d:process.argv[i+1];};
const median=a=>{if(!a.length)return null;a=[...a].sort((x,y)=>x-y);const h=a.length>>1;return a.length%2?a[h]:(a[h-1]+a[h])/2;};
const r1=x=>x===null?null:Math.round(x*10)/10;
/** 강화 세 단계(CD-BAL §3.18·3.21과 같은 부대). */
export const GEAR=Object.freeze({low:{start:32,fire:10,lv:5},mid:{start:42,fire:15,lv:6},high:{start:52,fire:20,lv:7}});
/** 편성 셋: 아무 시너지 없음 · 대장의 강점을 키움 · 대장의 약점을 메움. unit = 첫 줄에서 고를 특수병. */
export const TEAMS=Object.freeze({
  plain:()=>({ammo:undefined,supports:[],unit:'medic'}),
  strong:hero=>({ammo:'pierce',supports:[({nabi:'cat',penguin:'fox',fox:'penguin',bori:'newt',newt:'nabi',sprite:'bori'})[hero]??'nabi'],unit:({nabi:'sniper',penguin:'rocket',bori:'medic'})[hero]??'sniper'}),
  cover:hero=>({ammo:'pierce',supports:[({nabi:'bori',penguin:'bori',fox:'nabi',bori:'nabi',newt:'sprite',sprite:'nabi'})[hero]??'bori'],unit:({nabi:'medic',penguin:'medic',bori:'sniper',fox:'sniper'})[hero]??'rocket'}),
});
export function layout(level){
  const road=level.foes.filter(f=>f.z<level.arenaZ).map(f=>f.z).sort((a,b)=>a-b),edge=[0,...road,level.arenaZ];
  return {foes:road.length,length:level.arenaZ,per100:r1(100*road.length/level.arenaZ),gap:Math.round(Math.max(...edge.slice(1).map((z,i)=>z-edge[i]))),kinds:[...new Set(level.foes.map(f=>f.elite??f.kind))]};
}
export async function loadGame(root=path.join(path.dirname(fileURLToPath(import.meta.url)),'../..')){
  const get=p=>import(pathToFileURL(path.join(root,'squad/assets',p+'.js')).href);
  const [core,{biomeOf},{growthV3Stage},{createProductBattleContent},session,c1,c2]=await Promise.all(['core','roster','c1','battle/product','battle/campaign-session','mode/c01-campaign','mode/c02-campaign'].map(get));
  return {core,biomeOf,growthV3Stage,create:session.createCampaignSession,content:await createProductBattleContent(),level:(L,c)=>c===2?c2.prepareC02CampaignLevel(L):c1.prepareC01CampaignLevel(L)};
}
// B3. 정수 병력에 10%를 더한 뒤 올림한다. 100 * 1.1 같은 부동소수점 오차를 피한다.
// goals(별 기준 병력)를 주면 보스 직전 별 줄도 잰다: ★1 구간의 끝 +10%가 최소, ★3 기준 +10%가 높은 성장·좋은 조합의 줄.
export function campaignDifficulty(par,arrive,stars,goals){
  const arrivalTarget=Math.ceil(par*11/10);
  const line=n=>Math.ceil(n*11/10),one=goals&&line(goals.two),three=goals&&line(goals.three);
  return {par,arrivalTarget,arrivalMet:arrive>=arrivalTarget,success:stars>=1,...(goals?{oneTarget:one,oneMet:arrive>=one,threeTarget:three,threeMet:arrive>=three}:{})};
}
/** React only to visible upcoming road warnings; no future positions or hidden state. */
export function roadThreatX(v,desired){
  const warnings=[...(v.spitFlights??[]),...(v.cannonFlights??[]),...(v.telegraphs??[]).filter(t=>t.source==='foe'&&['leap','burrow'].includes(t.kind))]
    .filter(t=>t.at>v.t&&t.at-v.t<=1.4);
  if(!warnings.length)return desired;
  const half=Math.min(1.8,v.squad.radius??1);
  const score=x=>warnings.reduce((sum,w)=>{
    const reach=(w.radius??1.2)+half;
    return sum+(Math.abs(x-w.x)<reach?100/(.25+w.at-v.t):0);
  },0)+Math.abs(x-desired)*.1;
  let best=desired;
  for(let x=-4.5;x<=4.5;x+=.5)if(score(x)<score(best))best=x;
  return best;
}
export function runEncounter(game,L,{chapter=2,gear='high',team='plain',hero='mungchi',seed=1,weapon='rifle',dodgeLeap=false,dodgeGimmicks=false,hold=null,level=game.level(L,chapter)}={}){
  const {core}=game,{start,fire,lv}=typeof gear==='string'?GEAR[gear]:gear,{ammo,supports,unit}=typeof team==='string'?TEAMS[team](hero):team,par=core.parFor(level),goals=core.starGoals(par,level),duel=arenaBot({react:.5,miss:.25,seed});
  const s=game.create({content:game.content,level,runId:'encounter:'+L,biome:level.mapId??game.biomeOf(L).id,bossGap:core.BOSS_GAP,star3Troops:goals.three,start,fire,weapon,growthV3:game.growthV3Stage(L,chapter),spitLead:true,troopPromotion:true,
    hero:{id:hero,lv,charge:35},supports:supports.map(id=>({id,lv:Math.max(1,lv-2)})),...(ammo?{ammo:[{id:ammo}]}:{}),traceFoes:true});
  let tx=0,arena=0,from=0,grown=0,empty=0,hush=0,run=0,fight=0,near=0,touch=0,passed=0,acts=0,casts=0,targets=0;const hurt={},boss={},dist=[],roadDamage={};
  while(!s.result()&&s.view().tick<60*220){
    const v=s.view(),duelNow=v.phase==='arena',z=v.squad.z;
    if(duelNow){if(!from){arena=v.n;from=v.tick;grown=v.growth?.bonusPct??0;Object.assign(roadDamage,s.checkpoint().battle.stats.damage);}tx=hold??duel(v);}
    else{
      if(v.tick%15===0)tx=roadX(level,v,unit);
      if(dodgeLeap){
        const jump=v.telegraphs.find(t=>t.kind==='leap');
        if(jump)tx=jump.x>0?-4:4;
      }
      if(dodgeGimmicks)tx=roadThreatX(v,tx);
      const ahead=v.foes.filter(f=>f.z>z-1&&f.z<z+40);
      if(!ahead.length){empty++;run++;hush=Math.max(hush,run);}else run=0;
      if(ahead.some(f=>f.z<z+24))fight++;if(ahead.some(f=>f.z<z+9))near++;
    }
    s.step({tx,autoSkill:true,skill:duelNow});
    for(const c of s.cues()){
      if(c.kind==='loss'){const o=duelNow?boss:hurt;o[c.cause]=(o[c.cause]??0)+c.amount;}
      if(duelNow)continue;
      if(c.kind==='foeTrace'){if(c.reason==='contactConsumed')touch++;else if(c.reason.startsWith('passed'))passed++;}
      else if(c.kind==='foeAct'&&c.ok)acts++;
      else if(c.kind==='kill'&&c.def.startsWith('bfoe:'))dist.push(c.z-z);
      else if(c.kind==='allied'&&c.what==='skill'&&c.source==='hero'&&c.ok){casts++;targets+=v.foes.filter(f=>f.z>z-2&&f.z<z+20).length;}
    }
  }
  const v=s.view(),result=s.result(),won=result?.outcome==='won',share={};let all=0;
  if(!from)Object.assign(roadDamage,result?.stats.damage??{});
  for(const [role,by] of Object.entries(roadDamage)){const k=role==='squad'?'body':role.split(':')[0],n=Object.entries(by).reduce((a,[d,x])=>a+(d.startsWith('bfoe:')?x:0),0);share[k]=(share[k]??0)+n;all+=n;}
  for(const k in share)share[k]=Math.round(100*share[k]/Math.max(1,all));
  const last=!won&&(Object.entries(from?boss:hurt).sort((a,b)=>b[1]-a[1])[0]?.[0]??result?.cause??'timeout');
  const stars=core.starsFor(par,v.n,won,level);
  return {L,chapter,...(dodgeLeap?{dodgeLeap}:{}),...(dodgeGimmicks?{dodgeGimmicks}:{}),gear:typeof gear==='string'?gear:'custom',team:typeof team==='string'?team:'custom',hero,seed,won,stars,...campaignDifficulty(par,arena,stars,goals),growth:grown,arrive:arena,left:v.n,
    road:r1((from||v.tick)/60),empty:r1(empty/60),hush:r1(hush/60),fight:r1(fight/60),near:r1(near/60),kills:dist.length,touch,passed,acts,dist:r1(median(dist)),hurt,bossS:from?r1((v.tick-from)/60):null,bossHurt:Object.values(boss).reduce((a,b)=>a+b,0),share,skill:[casts,casts?r1(targets/casts):0],...(last?{fail:(from?'boss:':'road:')+last}:{})};
}
export const levelsOf=text=>text.split(',').flatMap(x=>{const [a,b=a]=x.split('-').map(Number);return Array.from({length:b-a+1},(_,i)=>a+i);});
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const chapter=+arg('--chapter','2'),game=await loadGame(arg('--root',undefined)),levels=levelsOf(arg('--levels',chapter===2?'1-90':'1-115')),list=(k,d)=>arg(k,d).split(',');
  for(const L of levels){
    if(process.argv.includes('--static')){const l=game.level(L,chapter);console.log(JSON.stringify({L,map:l.mapId,type:l.mapName??l.mapType??(l.tag||'normal'),...layout(l)}));continue;}
    for(const gear of list('--gear','high'))for(const team of list('--team','plain'))for(const hero of list('--heroes','mungchi'))for(const seed of list('--seeds','1'))console.log(JSON.stringify(runEncounter(game,L,{chapter,gear,team,hero,seed:+seed,dodgeLeap:process.argv.includes('--dodge-leap'),dodgeGimmicks:process.argv.includes('--dodge-gimmicks')})));
  }
}
