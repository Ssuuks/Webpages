// Pure C02 progression geometry. No store, engine, or roster dependency.
import {C02_REGION_DESIGN} from './catalog/c02-regions.generated.js';
let cursor=1;
export const C02_REGIONS=Object.freeze(C02_REGION_DESIGN.map((region,index)=>{
  const start=cursor,end=start+region.provisionalStageCount-1;
  cursor=end+1;
  return Object.freeze({...region,index,start,end});
}));
export const C02_LEVELS=cursor-1;
export const c02RegionAt=L=>Number.isSafeInteger(L)?C02_REGIONS.find(r=>L>=r.start&&L<=r.end):undefined;
export const c02ChaptersCleared=maxLevel=>C02_REGIONS.filter(r=>maxLevel>r.end).length;
export const C02_FINAL_BOSS='bboss:last-parade';
export const c02Playable=L=>!!c02RegionAt(L);

const rosterAmmo=new Set(['rapid','frost','acid','burst','shock']);
// The stage whose clear opens a reward: its own stage in the region, otherwise the region's last.
const rewardLevel=(r,reward)=>reward.afterStage?r.start+reward.afterStage-1:r.end;
export const c02RewardLevel=id=>{
  for(const r of C02_REGIONS)for(const x of r.rewardCandidates??[])if(x.id===id)return rewardLevel(r,x);
  return Infinity;
};
export const c02RewardUnlocked=(id,maxLevel)=>C02_REGIONS.some(r=>r.rewardCandidates?.some(x=>x.id===id&&maxLevel>rewardLevel(r,x)));
export const c02AmmoRegion=id=>C02_REGIONS.find(r=>rosterAmmo.has(id)&&r.rewardCandidates?.some(reward=>reward.id===id));
// The village scene that opens this ammo, when it is a star reward rather than a stage reward.
export const c02AmmoEvent=id=>{
  const scene=c02AmmoRegion(id)?.rewardCandidates.find(x=>x.id===id).scene;
  return scene?'narrative-scene:'+scene:null;
};
export const c02AmmoUnlocked=(id,maxLevel)=>rosterAmmo.has(id)&&c02RewardUnlocked(id,maxLevel);
export function c02WorldUnlocks(maxLevel){
  const out={slots:0,unl:0,ammo:[]};
  for(const r of C02_REGIONS){
    for(const reward of r.rewardCandidates??[]){
      if(maxLevel<=rewardLevel(r,reward))continue;
      const {id}=reward;
      if(rosterAmmo.has(id)&&!reward.scene)out.ammo.push(id);
      if(id==='slot2')out.slots=Math.max(out.slots,2);
      if(id==='slot3')out.slots=Math.max(out.slots,3);
      if(id==='relics')out.unl=Math.max(out.unl,3);
    }
  }
  return out;
}
