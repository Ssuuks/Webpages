// Link to the shipped renderer's region art without pretending the current
// C01 levels are the C02 layouts. C02 order belongs to the VN plan, not L.
import {BIOMES,biomeOf} from '../assets/roster.js';
import {c1BossDef,worldEnd,worldStart} from '../assets/c1.js';
import {BIOME} from '../assets/pix/art.js';

export function battleScenerySample(mapId){
  const index=BIOMES.findIndex(b=>b.id===mapId);
  if(index<0||!Object.hasOwn(BIOME,mapId))throw Error('전투 배경이 연결되지 않은 지역: '+mapId);
  const level=worldStart(index);
  if(biomeOf(level).id!==mapId)throw Error('전투 배경 검수 판의 지역 불일치: '+mapId);
  return {level,mapId,params:new URLSearchParams({level:String(level),scenario:'empty',hold:'1',route:'0'})};
}

// P01–P05 reuse the exact named C01 boss asset (not the regional mid-boss).
// The C02 park finale is a different boss with no approved combat binding.
export function battleBossSample(mapId){
  const stage=battleScenerySample(mapId);
  if(mapId==='park')return {label:'마지막 퍼레이드 차',assetStatus:'pending',params:null};
  const index=BIOMES.findIndex(b=>b.id===mapId),wanted='bboss:'+mapId;
  for(let level=stage.level;level<=worldEnd(index);level++){
    if(c1BossDef(level)===wanted)return {label:BIOMES[index].boss.name,assetStatus:'reuse',id:wanted,level,
      params:new URLSearchParams({level:String(level),scenario:'boss',route:'0'})};
  }
  throw Error('재사용할 네임드 보스 미연결: '+mapId);
}
