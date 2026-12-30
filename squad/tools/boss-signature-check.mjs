// Same-input high-HP boss arena: existing signature bodies, actual contact/kill/passed, recovery and checkpoint.
// Copy this file to the base tree and use the same arguments. Actual stage clear uses boss-duel-check.mjs.
import {createProductBattleContent} from '../assets/battle/product.js';
import {createCampaignSession,restoreCampaignSession} from '../assets/battle/campaign-session.js';
import {prepareC02CampaignLevel} from '../assets/mode/c02-campaign.js';
import {BOSS_GAP} from '../assets/core.js';
import {arenaBot} from './boss-duel-check.mjs';
const content=await createProductBattleContent();const defByL={16:'bfoe:snowball',26:'bfoe:decoy',41:'bfoe:hot-coal',56:'bfoe:wall'};
for(const L of (process.argv[2]??'16,26,56').split(',').map(Number))for(const policy of ['still','counter']){
 const level=structuredClone(prepareC02CampaignLevel(L));for(const k of ['rows','foes','props','saws','marks','divs','lanes','pads','winds','fires','rocks','mines','zones'])level[k]=[];
 level.arenaZ=8;level.bossHp=900000;const s=createCampaignSession({content,level,runId:'strength-0',biome:level.mapId,bossGap:BOSS_GAP,start:2400,weapon:'rifle',traceFoes:true});
 const target=defByL[L],seen=new Set();let contacts=0,kills=0,passes=0,max=0,rest=0,shotLoss=0,allLoss=0,patterns={},copy;
 const d=content.battle.require('bboss',level.bossId).data, steer=arenaBot({react:.35});
 for(let i=0;i<1800&&!s.result();i++){const v=s.view(),b=v.boss, c=b?.duel?.counter, f=v.foes.filter(o=>o.def===target);for(const e of f)seen.add(e.id);max=Math.max(max,f.length);let x=0;
 if(policy==='counter'){x=c?.kind==='barrage'||c?.kind==='intermission'?c.x:b?steer(v):0;if(f.length&&L!==26&&c?.kind!=='barrage'){const lanes=[-3.333,0,3.333].filter(x=>f.every(o=>Math.abs(x-o.x)>o.r+1.5));if(lanes.length)x=lanes[0];}}
 if(!copy&&f.length)copy=restoreCampaignSession({content,checkpoint:JSON.parse(JSON.stringify(s.checkpoint())),traceFoes:true});
 s.step({tx:x});copy?.step({tx:x});for(const q of s.cues()){if(q.kind==='pattern'&&q.ok){const role=d.patterns[q.pat].role;patterns[role]=(patterns[role]??0)+1;}if(q.kind==='contact'&&q.ok&&q.def===target)contacts++;if(q.kind==='foeTrace'&&q.def===target){if(q.reason==='kill')kills++;if(q.reason==='passed')passes++;}if(q.kind==='loss'){allLoss+=q.amount;if(q.cause==='foe')shotLoss+=q.amount;}if(q.kind==='bossRest')rest++;}
 }
 console.log(JSON.stringify({L,policy,target,seen:seen.size,max,contacts,kills,passes,rest,shotLoss,allLoss,patterns,exact:!copy||JSON.stringify(copy.checkpoint())===JSON.stringify(s.checkpoint())}));
}
