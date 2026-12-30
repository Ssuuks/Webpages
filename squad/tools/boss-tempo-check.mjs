// Same-input C02 boss sequence probe. This strips the road to see boss behaviour;
// it is not a claim about ordinary stage win rate. No application save writes.
import {createProductBattleContent} from '../assets/battle/product.js';
import {createCampaignSession,restoreCampaignSession} from '../assets/battle/campaign-session.js';
import {prepareC02CampaignLevel} from '../assets/mode/c02-campaign.js';
import {BOSS_GAP} from '../assets/core.js';
import {arenaBot} from './boss-duel-check.mjs';
import {pathToFileURL} from 'node:url';
const clone=x=>JSON.parse(JSON.stringify(x));
export function tempoProbe(content,L,runId,{seconds=32,restore=false}={}){
  const level=structuredClone(prepareC02CampaignLevel(L));
  for(const k of ['rows','foes','props','saws','marks','divs','lanes','pads','winds','fires','rocks','mines','zones'])level[k]=[];
  level.arenaZ=8;level.bossHp=900000;
  const def=content.battle.require('bboss',level.bossId).data;
  const s=createCampaignSession({content,level,runId,biome:level.mapId,bossGap:BOSS_GAP,start:2400,weapon:'rifle'});
  const steer=arenaBot({react:.35}),timeline=[],hit={},roles={},first=[];let at,copy,beats=0,seq=0,last,rest=0,damage=0;
  for(let i=0;i<seconds*60&&!s.result();i++){
    const v=s.view(),b=v.boss,c=b?.duel?.counter;
    if(b&&at===undefined){at=v.t;first.push(...s.checkpoint().battle.foes.boss.pats.map(x=>+(x-at).toFixed(3)));}
    if(c?.kind==='barrage'&&last!=='barrage'){seq++;timeline.push(['3칸',+(v.t-at).toFixed(2)]);}
    if(c?.kind==='exhausted'&&last!=='exhausted'){rest++;timeline.push(['탈진',+(v.t-at).toFixed(2)]);}
    last=c?.kind;
    if(restore&&i===390)copy=restoreCampaignSession({content,checkpoint:clone(s.checkpoint())});
    const tx=c?.kind==='barrage'||c?.kind==='intermission'?c.x:c?.kind==='ice'?(c.side===0?-4:4):c?.kind==='spores'?-b.x:b?steer(v):0;
    s.step({tx});copy?.step({tx});
    for(const q of s.cues()){
      if(q.kind==='pattern'&&q.ok){const role=def.patterns[q.pat]?.role??'unknown';roles[role]=(roles[role]??0)+1;timeline.push([role,+(v.t-at).toFixed(2)]);}
      if(q.kind==='bossStagger'&&q.charge){roles.charge=(roles.charge??0)+1;timeline.push(['charge-break',+(v.t-at).toFixed(2)]);}
      if(q.kind==='bossBeat')beats++;
      if(q.kind==='loss'){hit[q.cause]=(hit[q.cause]??0)+q.amount;damage+=q.amount;}
    }
  }
  return {L,id:level.bossId,runId,first,roles,timeline,beats,seq,rest,damage,hit,exact:!copy||JSON.stringify(copy.checkpoint())===JSON.stringify(s.checkpoint())};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const content=await createProductBattleContent();
  for(const L of (process.argv[2]??'1,26,41').split(',').map(Number))for(let i=0;i<3;i++)console.log(JSON.stringify(tempoProbe(content,L,'tempo-'+i,{restore:i===0})));
}
