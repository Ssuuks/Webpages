// Fixed-seed measurement of actual C02 boss cadence, not a road balance simulator.
// node squad/tools/boss-gap-check.mjs 15,70,90 (copy to base tree for same input comparison)
import {createProductBattleContent} from '../assets/battle/product.js';
import {createCampaignSession,restoreCampaignSession} from '../assets/battle/campaign-session.js';
import {prepareC02CampaignLevel} from '../assets/mode/c02-campaign.js';
import {BOSS_GAP} from '../assets/core.js';
const content=await createProductBattleContent();
for(const L of (process.argv[2]??'1,15,26,55,70,76,85,90').split(',').map(Number))for(const dodge of [true,false]) {
 const level=structuredClone(prepareC02CampaignLevel(L));for(const k of ['rows','foes','props','saws','marks','divs','lanes','pads','winds','fires','rocks','mines','zones'])level[k]=[];
 level.arenaZ=8;level.bossHp=900000;const s=createCampaignSession({content,level,runId:'boss-safe-'+L,biome:level.mapId,bossGap:BOSS_GAP,start:2400,weapon:'shotgun'});let prev,beats=0,dmg=0,loss=0,wallLoss=0,distance=0,gapTime=0,hitDist=0,minReach=Infinity,rest=0,restDamage=0,gaps=[],s0,checkpoint, copy;
 for(let i=0;i<2200&&!s.result();i++){
  const v=s.view(),b=v.boss,c=b?.duel?.counter;if(c?.kind==='barrage'){const d=Math.abs(b.x-c.x);distance+=d;gapTime++;if(!checkpoint){checkpoint=JSON.parse(JSON.stringify(s.checkpoint()));copy=restoreCampaignSession({content,checkpoint});} if(c.row!==prev?.duel?.counter?.row){gaps.push(c.x);}}
  if(c?.kind==='exhausted'){rest++;minReach=Math.min(minReach,Math.hypot(b.x-v.squad.x,b.z-v.squad.z));}
  let target=b?.x??0;if(c?.kind==='barrage'||c?.kind==='intermission')target=dodge?c.x:0;
  s.step({tx:target});copy?.step({tx:target});const now=s.view();if(c?.kind==='barrage'){dmg+=Math.max(0,b.hp-(now.boss?.hp??0));for(const e of s.cues()){if(e.kind==='loss'){if(e.cause==='boss')loss+=e.amount;else wallLoss+=e.amount;}if(e.kind==='bossBeat'){beats++;hitDist+=Math.abs(b.x-c.x);}}}
  if(c?.kind==='exhausted')restDamage+=Math.max(0,b.hp-(now.boss?.hp??0));
  if(rest>0&&c?.kind!=='exhausted')break;prev=b;
 }
 console.log(JSON.stringify({L,dodge,beats,gaps,mean:+(distance/gapTime).toFixed(2),hitDist:+(hitDist/beats).toFixed(2),dmg:Math.round(dmg),loss,wallLoss,rest,restDamage:Math.round(restDamage),reach:+minReach.toFixed(2),exact:!copy||JSON.stringify(copy.checkpoint())===JSON.stringify(s.checkpoint())}));
}
