// Projects existing, calibrated roads into a new chapter without re-running
// generation with a new L (which would change the road and the source biome).
// The supplied chapter plan owns phase order and provisional stage counts.
import {worldStart,worldEnd,c1BossDef,isMidBossDef} from '../c1.js';
import {BIOMES} from '../roster.js';

/** 2회차 지역의 각 판이 빌려 쓸 1회차 길과 보스를 정한다. */
export function chapterStageCandidates(region,chapterOffset=0,{finaleBossId}={}){
  const world=BIOMES.findIndex(b=>b.id===region.mapId);
  const n=region.provisionalStageCount;
  if(world<0||!Number.isSafeInteger(n)||n<2)throw new TypeError('Invalid chapter region');
  const levels=Array.from({length:worldEnd(world)-worldStart(world)+1},(_,i)=>worldStart(world)+i);
  if(n>levels.length)throw new RangeError('Not enough donor roads for '+region.id);
  const mid=c1BossDef(levels[0]);
  if(!isMidBossDef(mid))throw new TypeError('Missing road boss for '+region.mapId);
  const named=levels.find(l=>c1BossDef(l)==='bboss:'+region.mapId);
  if(!named)throw new TypeError('Missing named boss for '+region.mapId);
  // Reserve the actual named encounter's road and combat stats for the climax.
  // The park supplies its own boss; only the established park road is reused.
  const isFinale=region.mapId==='park';
  const roadDonors=levels.slice(0,-1).filter(l=>isFinale||l!==named);
  // If the region uses every donor road, reuse the final road early with the
  // ordinary regional boss; no duplicate road or premature story boss.
  if(!isFinale&&roadDonors.length<n-1)roadDonors.push(levels.at(-1));
  return Object.freeze(Array.from({length:n},(_,i)=>{
    const last=i===n-1,finale=last&&isFinale,blocked=finale&&!finaleBossId;
    return Object.freeze({id:region.id+':'+(i+1),chapterLevel:chapterOffset+i+1,local:i+1,mapId:region.mapId,
      sourceLevel:blocked?null:finale?levels.at(-1):last?named:roadDonors[i],bossId:blocked?null:finale?finaleBossId:last?'bboss:'+region.mapId:region.encounters?.[i+1]??mid,
      status:blocked?'blocked':'candidate'});
  }));
}
