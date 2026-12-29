// Project the same authored frames as Test Lab into the persistent N01 scene queue.
import {C02_PREVIEW_REGIONS} from './catalog/c02-vn.generated.js';
import {C02_REGIONS} from './c02.js';
import {AMMO} from './roster.js';
// Fired by the village screen itself, so it never delays the next sortie.
export const TOWN_VISIT='town-visit';
// Fired by the sortie card. Ammo is chosen there, so the scene that opens it plays there (2026-12-24 user decision).
export const ENDLESS_PREP='endless-prep';
export const SORTIE_PREP='sortie-prep';
// C1 village talk. One scene per return from a sortie; the main line never depends on it.
export const TOWN_TALK='town-talk';
// Village unlock scenes in both chapters. The condition is the unlock itself (feature-new), never a stage number.
export const TOWN_UNLOCK='town-unlock';
const vnId=id=>'narrative-scene:'+id;
const eq=(kind,value)=>({kind:'compare',metric:{kind},op:'eq',value});
const clear=L=>({kind:'compare',metric:{kind:'max-cleared-level',cycle:2},op:'gte',value:L});
/** 2회차 장면 원고를 카탈로그 정의(여는 조건 · 순서 · 대사)로 바꾼다. */
export function c02NarrativeDefinitions(regions=C02_PREVIEW_REGIONS){
  let priority=0;
  const batches=new Map();
  return regions.flatMap((region,index)=>{
    const {start,end}=C02_REGIONS[index];
    return region.scenes.map(scene=>{
      const card=scene.phase==='entry'||scene.phase==='preBoss';
      const endless=scene.phase==='endlessPrep';
      const trigger=endless||scene.opens||scene.joins?'event':card?'card':scene.phase==='ending'?'ending':'after';
      const L=card&&scene.phase==='entry'?start:scene.afterStage?start+scene.afterStage-1:end;
      // A new companion's scene comes with the join receipt. A save that already had them sees it once in the
      // village, until the next stage is cleared.
      const rules=endless
        ?[eq('trigger-event',ENDLESS_PREP),clear(L)]
        :scene.joins&&scene.after==='ending2'
        ?[eq('trigger-event','join:'+scene.joins),{kind:'fact',fact:{kind:'member-owned',id:'mate:'+scene.joins}}]
        :scene.joins
        ?[{kind:'any',children:[eq('trigger-event','join:'+scene.joins),{kind:'all',children:[eq('trigger-event',TOWN_VISIT),
          {kind:'fact',fact:{kind:'member-owned',id:'mate:'+scene.joins}},clear(L),{...clear(L+1),op:'lt'}]}]}]
        :scene.opens
        ?[eq('trigger-event',SORTIE_PREP),clear(L),{kind:'compare',metric:{kind:'total-stars'},op:'gte',value:AMMO[scene.opens].stars}]
        :[eq('trigger-cycle',2),card?eq('trigger-level',L):clear(L)];
      const batch=region.id+':'+trigger+':'+L;
      // Town talk belongs to its region: once the region is over it no longer queues up.
      if(scene.optional) {
        const cutoff=region.scenes.find(s=>s.phase==='preBoss'&&s.afterStage>scene.afterStage&&s.id==='c02p06_cart');
        rules.push({...clear(cutoff?start+cutoff.afterStage-2:end),op:'lt'});
      }
      const previous=scene.after;
      if(previous&&batches.get(previous)!==batch)rules.push({kind:'fact',fact:{kind:'scene-seen',id:vnId(previous)}});
      batches.set(scene.id,batch);
      return {namespace:'narrative-scene',id:vnId(scene.id),source:scene.source.path+':'+scene.source.lines[0],
        data:{title:scene.title,trigger,priority:priority++,condition:{kind:'all',children:rules},...(scene.bgm?{bgm:scene.bgm}:{}),frames:scene.frames}};
    });
  });
}
