// C02 progress is never indexed by the donor stage's C01 L.
import {C02_REGIONS,C02_LEVELS} from '../c02.js';
export {C02_LEVELS};
import {chapterStageCandidates} from './chapter-stages.js';
import {prepareLevel} from '../core.js';
import {mainStoryLevel} from '../battle/campaign-session.js';

export const C02_STAGES=Object.freeze(C02_REGIONS.flatMap(region=>chapterStageCandidates(region,region.start-1)));
export const c02StageAt=L=>Number.isSafeInteger(L)&&L>=1?C02_STAGES[L-1]:undefined;

export function prepareC02CampaignLevel(L,{prepareDonor=prepareLevel}={}){
  const profile=c02StageAt(L);
  if(!profile)throw new RangeError('Unknown C02 stage: '+L);
  if(profile.status!=='candidate'||!profile.bossId)throw new RangeError('마지막 퍼레이드 차 전투 준비 중');
  // Apply only routes already suitable for the donor's legacy rules, before
  // reidentifying it. Never replay a C01 scope check against C02 progress.
  const donor=structuredClone(mainStoryLevel(prepareDonor(profile.sourceLevel,1)));
  return {...donor,L,cycle:2,mapId:profile.mapId,bossId:profile.bossId,stageId:profile.id,
    sourceLevel:profile.sourceLevel,battleProfile:profile};
}
