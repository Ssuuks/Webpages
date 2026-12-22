// Project the same authored frames as Test Lab into the persistent N01 scene queue.
import {C02_PREVIEW_REGIONS} from './catalog/c02-vn.generated.js';
import {C02_REGIONS} from './c02.js';
import {AMMO} from './roster.js';
// Fired by the village screen itself, so it never delays the next sortie.
export const TOWN_VISIT='town-visit';
const vnId=id=>'narrative-scene:'+id;
const eq=(kind,value)=>({kind:'compare',metric:{kind},op:'eq',value});
const clear=L=>({kind:'compare',metric:{kind:'max-cleared-level',cycle:2},op:'gte',value:L});
export function c02NarrativeDefinitions(regions=C02_PREVIEW_REGIONS){
  let priority=0;
  const batches=new Map();
  return regions.flatMap((region,index)=>{
    const {start,end}=C02_REGIONS[index];
    return region.scenes.map(scene=>{
      const card=scene.phase==='entry'||scene.phase==='preBoss';
      const trigger=scene.opens?'event':card?'card':scene.phase==='ending'?'ending':'after';
      const L=card&&scene.phase==='entry'?start:scene.afterStage?start+scene.afterStage-1:end;
      const rules=scene.opens
        ?[eq('trigger-event',TOWN_VISIT),clear(L),{kind:'compare',metric:{kind:'total-stars'},op:'gte',value:AMMO[scene.opens].stars}]
        :[eq('trigger-cycle',2),card?eq('trigger-level',L):clear(L)];
      const batch=region.id+':'+trigger+':'+L;
      // Town talk belongs to its region: once the region is over it no longer queues up.
      if(scene.optional)rules.push({...clear(end),op:'lt'});
      const previous=scene.after;
      if(previous&&batches.get(previous)!==batch)rules.push({kind:'fact',fact:{kind:'scene-seen',id:vnId(previous)}});
      batches.set(scene.id,batch);
      return {namespace:'narrative-scene',id:vnId(scene.id),source:scene.source.path+':'+scene.source.lines[0],
        data:{title:scene.title,trigger,priority:priority++,condition:{kind:'all',children:rules},frames:scene.frames}};
    });
  });
}
