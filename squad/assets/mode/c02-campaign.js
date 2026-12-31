// C02 progress is never indexed by the donor stage's C01 L.
import {C01_END_MOVE} from './c01-campaign.js';
import {C02_REGIONS,C02_LEVELS,C02_FINAL_BOSS} from '../c02.js';
export {C02_LEVELS};
import {chapterStageCandidates} from './chapter-stages.js';
import {prepareDonorLevel,levelTag,levelTagInfo} from '../core.js';
import {mainStoryLevel} from '../battle/campaign-session.js';
import {tuneC02Stage,C02_MAP_TYPES,C02_START,c02BossAttack,reuseC02Foes} from './c02-balance.js';
import {mapRecipe,buildMap} from './map-types.js';
import {addHordes,dodgeBombs} from './c02-hordes.js';
import {growEarly} from './c02-growth.js';

export const C02_STAGES=Object.freeze(C02_REGIONS.flatMap(region=>chapterStageCandidates(region,region.start-1,{finaleBossId:C02_FINAL_BOSS})));
/** 2회차 레벨 번호의 배치 정보. */
export const c02StageAt=L=>Number.isSafeInteger(L)&&L>=1?C02_STAGES[L-1]:undefined;

// Named regional climaxes are elite; a reused king road never makes its C02 midboss a king.
export function c02StageTag(L){
  const p=c02StageAt(L);
  if(!p?.sourceLevel)return levelTagInfo('');
  if(p.bossId===C02_FINAL_BOSS)return levelTagInfo('super');
  const donor=levelTag(p.sourceLevel,1).tag;
  return levelTagInfo(p.bossId==='bboss:'+p.mapId||p.bossId==='bboss:parade'||donor==='super'?'hard':donor);
}

/** 2장은 1장 마지막 판의 걸음에서 시작해 끝까지 더 빨라진다(사용자 2026-12-29: "1.7배에서 시작해서 더 빠르거 해도 되겠다", "밸런싱 자체가 1장마지막보다 올라가야한다").
 *  빌린 길은 1장 첫 판의 걸음이었다. 모든 종류에 같은 배수를 쓰고 판마다 따로 두지 않는다. 부대의 전진도 1장 끝과 같다. */
const PACE_RISE=.5,onward=level=>{
  const pace=C01_END_MOVE.pace+PACE_RISE*(level.L-1)/(C02_LEVELS-1);
  return {...level,gateClear:true,speed:Math.max(level.speed,C01_END_MOVE.speed),pursuit:C01_END_MOVE.pursuit,foes:level.foes.map(f=>f.spd>0?{...f,spd:Math.round(f.spd*pace*1000)/1000}:f)};
};
// The final road is a full-length approach, not the short C01 finale donor.
// Keep the opening gate where it teaches the player; stretch the remaining
// road before growth and horde generation, which place real encounters.
function finaleRoad(level){
  if(level.bossId!==C02_FINAL_BOSS)return level;
  const first=level.rows[0].z,arenaZ=636,scale=(arenaZ-first)/(level.arenaZ-first);
  const z=x=>x<=first?x:Math.round((first+(x-first)*scale)*1000)/1000;
  const out={...level,arenaZ};
  for(const k of ['rows','foes','props','saws','marks','rocks','mines','fires','winds','pads','zones','flames','chunks']){
    if(level[k])out[k]=level[k].map(o=>({...o,z:z(o.z),...(Number.isFinite(o.len)?{len:z(o.z+o.len)-z(o.z)}:{})}));
  }
  return out;
}
/** 1회차 길이나 맵 유형으로 2회차 레벨을 준비한다. */
export function prepareC02CampaignLevel(L,{prepareDonor=prepareDonorLevel}={}){
  const profile=c02StageAt(L);
  if(!profile)throw new RangeError('Unknown C02 stage: '+L);
  if(profile.status!=='candidate'||!profile.bossId)throw new RangeError('마지막 퍼레이드 차 전투 준비 중');
  const tag=c02StageTag(L).tag;
  const identity=shell=>({...shell,tag,params:{...shell.params,tag},L,cycle:2,mapId:profile.mapId,bossId:profile.bossId,stageId:profile.id,
    sourceLevel:profile.sourceLevel,battleProfile:profile});
  const typed=C02_MAP_TYPES[profile.id];
  if(typed)return {...onward(dodgeBombs(buildMap(mapRecipe({preset:typed.type,seed:typed.seed,vars:typed.vars,mix:typed.mix,pieces:typed.pieces}),identity(structuredClone(prepareDonor(profile.sourceLevel,1))),{start:C02_START,bossSecs:typed.bossSecs,bossAttack:c02BossAttack(L,profile.bossId)}))),
    ...(typed.line?{mapLine:typed.line}:{}),...(typed.fits?{mapFits:typed.fits}:{})};
  // Apply only routes already suitable for the donor's legacy rules, before
  // reidentifying it. Never replay a C01 scope check against C02 progress.
  const donor=structuredClone(mainStoryLevel(prepareDonor(profile.sourceLevel,1)));
  // Hordes come last: they fill what is still empty and never touch a gate, special or id above.
  return onward(dodgeBombs(addHordes(growEarly(finaleRoad(reuseC02Foes(tuneC02Stage(identity(donor))))),{turn:L})));
}
