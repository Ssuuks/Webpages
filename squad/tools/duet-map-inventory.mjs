// Offline map/supply inventory. Run on the integrated candidate runtime; no product writes.
import {prepareCampaignStageDefinition,encounterMix,stageTypeText} from '../assets/mode/campaign-stage-definition.js';
import {mainStoryLevel} from '../assets/battle/campaign-session.js';
import {C1_LEVELS,c1BossDef,worldOf} from '../assets/c1.js';
import {C02_LEVELS,c02RegionAt} from '../assets/c02.js';
import {MATES_DATA,GUN_DATA} from '../assets/catalog/roster-legacy-data.js';
import {biomeOf} from '../assets/roster.js';
const tally=list=>Object.fromEntries([...list.reduce((m,x)=>m.set(x,(m.get(x)??0)+1),new Map()).entries()].sort(([a],[b])=>a.localeCompare(b)));
const asPairs=o=>Object.entries(o).map(([k,v])=>k+':'+v).join(';');
const q=x=>Math.round(x*100)/100;
const quote=x=>'"'+String(x??'').replaceAll('"','""')+'"';
const fields=['chapter','level','region','authoredMapType','displayType','trait1','trait2','roadMetres','foes','foesPer100m','denseWindows','denseNeighbours2_4mPct','eliteHpShare','foeMix','roadHpRaw','hazardBands','walls','saws','rocks','mines','fire','reinforcementRows','gateOps','specialGateRows','specialGateChoices','specialCages','menCrates','bossId','bossHpRaw','fitHeroes','firstProgressEligibleHeroes','firstConditionalHeroes','fitHeroesNotYetEligible','firstProgressEligibleGuns','firstConditionalGuns'];
console.log(fields.map(quote).join(','));
for(const c of [1,2])for(let L=1;L<=(c===1?C1_LEVELS:C02_LEVELS);L++){
 const level=mainStoryLevel(prepareCampaignStageDefinition(L,c),{growthV3:true}),mix=encounterMix(level),t=stageTypeText({...level,encounterMix:mix}),ms=mix.metrics;
 const lo=c===1?L-1:C1_LEVELS+L-1,hi=3*lo;
 const eligible=(m,stars)=>{
  if(m.joinKind==='stars')return stars>=m.joinAt;
  if(m.joinKind==='clear')return c===2||L>m.joinAt;
  if(m.joinKind==='c02-clear')return c===2&&L>m.joinAt;
  return false; // end/perfect heroes only available after their required progression; no radio assumptions
 };
 const heroes=MATES_DATA.filter(m=>eligible(m,lo)).map(m=>m.key),possible=MATES_DATA.filter(m=>eligible(m,hi)).map(m=>m.key),conditional=possible.filter(h=>!heroes.includes(h));
 const guns=GUN_DATA.filter(g=>g.stars<=lo).map(g=>g.key),gunConditional=GUN_DATA.filter(g=>g.stars>lo&&g.stars<=hi).map(g=>g.key);
 const road=(x)=>x.z>=0&&x.z<level.arenaZ,foes=level.foes.filter(road),prop=level.props.filter(road);
 const packed=foes.filter((f,i)=>foes.filter((a,j)=>i!==j&&Math.hypot(a.x-f.x,a.z-f.z)<=2.4).length>=3).length;
 const gates=level.rows.filter(road),cells=gates.flatMap(r=>r.cells),specials=cells.filter(c=>c.op==='unit');
 const fit=t.fits?.heroes??[];
 const o={chapter:c,level:L,region:c===1?biomeOf(L).id:c02RegionAt(L).mapId,authoredMapType:level.mapType??'donor',displayType:t.name,trait1:mix.primary.label,trait2:mix.secondary?.label,roadMetres:q(ms.metres),foes:ms.foes,foesPer100m:q(ms.foesPer100m),denseWindows:ms.denseWindows,denseNeighbours2_4mPct:q(100*packed/Math.max(1,foes.length)),eliteHpShare:q(ms.eliteHpShare),foeMix:asPairs(tally(foes.map(f=>f.elite??f.kind))),roadHpRaw:q(foes.reduce((n,f)=>n+f.hp,0)),hazardBands:ms.hazardBands,walls:prop.filter(p=>['wall','door','shutter'].includes(p.kind)).length,saws:level.saws?.length??0,rocks:level.rocks?.length??0,mines:level.mines?.length??0,fire:(level.fires?.length??0)+(level.flames?.length??0),reinforcementRows:ms.reinforcementRows,gateOps:asPairs(tally(cells.map(c=>c.op))),specialGateRows:gates.filter(r=>r.cells.some(c=>c.op==='unit')).length,specialGateChoices:asPairs(tally(specials.map(c=>c.k))),specialCages:asPairs(tally(prop.filter(p=>p.reward?.type==='unit').map(p=>p.reward.k))),menCrates:prop.filter(p=>p.reward?.type==='men').length,bossId:level.bossId??c1BossDef(L,c),bossHpRaw:q(level.bossHp),fitHeroes:fit.join(';'),firstProgressEligibleHeroes:heroes.join(';'),firstConditionalHeroes:conditional.join(';'),fitHeroesNotYetEligible:fit.filter(h=>!possible.includes(h)).join(';'),firstProgressEligibleGuns:guns.join(';'),firstConditionalGuns:gunConditional.join(';')};
 console.log(fields.map(k=>quote(o[k])).join(','));
}
