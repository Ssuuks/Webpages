// Pure C02 progression geometry. No store, engine, or roster dependency.
import {C02_REGION_DESIGN} from './catalog/c02-regions.generated.js';
// Story encounters replace only the boss. Donor roads and the regional finale stay intact.
const encounters = {
  'C02-P06': Object.freeze({5:'bboss:park',15:'bboss:parade'}),
};
let cursor=1;
export const C02_REGIONS=Object.freeze(C02_REGION_DESIGN.map((region,index)=>{
  const start=cursor,end=start+region.provisionalStageCount-1;
  cursor=end+1;
  return Object.freeze({...region,index,start,end,encounters:encounters[region.id]});
}));
export const C02_LEVELS=cursor-1;
/** 2회차 레벨 번호가 속한 지역. */
export const c02RegionAt=L=>Number.isSafeInteger(L)?C02_REGIONS.find(r=>L>=r.start&&L<=r.end):undefined;
/** 2회차에서 끝까지 깬 지역 수. */
export const c02ChaptersCleared=maxLevel=>C02_REGIONS.filter(r=>maxLevel>r.end).length;
export const C02_FINAL_BOSS='bboss:last-parade';
/** 2회차에 있는 레벨 번호인지 본다. */
export const c02Playable=L=>!!c02RegionAt(L);

const rosterAmmo=new Set(['rapid','frost','acid','burst','shock']);
// The stage whose clear opens a reward: its own stage in the region, otherwise the region's last.
const rewardLevel=(r,reward)=>reward.afterStage?r.start+reward.afterStage-1:r.end;
/** 2회차 보상이 열리는 레벨(없는 보상이면 무한대). */
export const c02RewardLevel=id=>{
  for(const r of C02_REGIONS)for(const x of r.rewardCandidates??[])if(x.id===id)return rewardLevel(r,x);
  return Infinity;
};
/** 2회차 진행도로 이 보상이 열렸는지 본다. */
export const c02RewardUnlocked=(id,maxLevel)=>C02_REGIONS.some(r=>r.rewardCandidates?.some(x=>x.id===id&&maxLevel>rewardLevel(r,x)));
/** 이 탄종을 주는 2회차 지역. */
export const c02AmmoRegion=id=>C02_REGIONS.find(r=>rosterAmmo.has(id)&&r.rewardCandidates?.some(reward=>reward.id===id));
// The village scene that opens this ammo, when it is a star reward rather than a stage reward.
export const c02AmmoEvent=id=>{
  const scene=c02AmmoRegion(id)?.rewardCandidates.find(x=>x.id===id).scene;
  return scene?'narrative-scene:'+scene:null;
};
/** 2회차 진행도로 이 탄종이 열렸는지 본다. */
export const c02AmmoUnlocked=(id,maxLevel)=>rosterAmmo.has(id)&&c02RewardUnlocked(id,maxLevel);
/** 2회차 진행도로 열린 지원 칸 · 무한모드 단계 · 탄종을 모은다. */
export function c02WorldUnlocks(maxLevel,endSeen=0){
  const out={slots:0,unl:0,ammo:[]};
  for(const r of C02_REGIONS){
    for(const reward of r.rewardCandidates??[]){
      if(maxLevel<=rewardLevel(r,reward))continue;
      const {id}=reward;
      if(rosterAmmo.has(id)&&!reward.scene)out.ammo.push(id);
      if(id==='slot2')out.slots=Math.max(out.slots,2);
      if(id==='slot3'&&endSeen>=2)out.slots=Math.max(out.slots,3);
      if(id==='relics')out.unl=Math.max(out.unl,3);
    }
  }
  return out;
}

// 파견과 호출은 첫 수색 보스 승리부터. 호출 시점은 여기서만 정한다.
export const dispatchReady = d => (d.endless?.best | 0) > 0;
export const callOpen = d => dispatchReady(d);
