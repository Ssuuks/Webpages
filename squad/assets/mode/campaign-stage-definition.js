// Campaign scouting is a read-only view of the exact routed map definition.
// Trait scores have independent scales. They never select or alter a route.
import {C1_LEVELS} from '../c1.js';
import {prepareC01CampaignLevel} from './c01-campaign.js';
import {prepareC02CampaignLevel} from './c02-campaign.js';
import {MAP_TYPES} from './map-types.js';

const TRAITS=Object.freeze([
  {id:'T3',name:'함정',label:'함정 밀집'},
  {id:'T5',name:'정예',label:'정예 비중 높음'},
  {id:'T1',name:'물량',label:'적 무리 밀집'},
  {id:'T4',name:'보급',label:'보급 기회 많음'},
  {id:'T2',name:'장거리',label:'긴 진격로'},
].map(Object.freeze));
const HAZARDS=new Set(['saw','rock','mine','drum','roll']);
const clip=n=>Math.max(0,Math.min(1,n));
const ramp=(n,low,high)=>clip((n-low)/(high-low));
const lengthOf=n=>Number.isFinite(n)&&n>0?n:0;

// The player sees one vocabulary for every stage: the five map types. A generated stage names its own type; an older road is
// named after its strongest trait. Supply has no type of its own and stays a plain note.
const TRAIT_TYPE=Object.freeze({T0:'basic',T1:'swarm',T5:'elite',T2:'rough',T3:'rough'});
/** Sortie text of a prepared stage: {name, line, fits}. `line`/`fits` exist only where the map was built for the type;
 *  a stage with its own scene or without walls and traps brings its own line. */
export function stageTypeText(definition){
  const own=MAP_TYPES[definition.mapType];
  if(own)return {name:own.name,line:definition.mapLine??own.line,fits:definition.mapFits??own.fits};
  const {primary,secondary}=definition.encounterMix;
  const names=[primary,secondary].filter(Boolean).map(t=>MAP_TYPES[TRAIT_TYPE[t.id]]?.name??t.label);
  return {name:[...new Set(names)].join(' · '),line:'',fits:null};
}

// Where each trait starts to stand out ([none, full] of its metric). Every chapter 2 road carries hordes, traps and special leads
// (CD-BAL §3.27), so with chapter 1's marks all 90 stages read the same: there a trait counts only above the chapter's usual amount.
const MARKS=Object.freeze({
  1:Object.freeze({foes:[7,14],windows:[1,5],hazards:[.16,.56],elites:[.08,.27]}),
  2:Object.freeze({foes:[12,24],windows:[2,7],hazards:[.6,1.15],elites:[.68,.97]}),
});
const hordeBody=f=>String(f.as??'').startsWith('mob');

/** Metrics count the approach only, not the arena, the selected lane or expected bot behavior. `cycle` picks the chapter's marks;
 *  the plain horde bodies every chapter 2 road shares are left out of them. */
export function encounterMix(level,cycle=1) {
  const mark=MARKS[cycle];
  const end=level.arenaZ;
  if (!Number.isFinite(end)||end<=0) throw new TypeError('Campaign route requires its arena boundary');
  const road=x=>Number.isFinite(x?.z)&&x.z>=0&&x.z<end;
  const foes=(level.foes??[]).filter(f=>road(f)&&!hordeBody(f));
  const elites=foes.filter(f=>f.elite);
  const hp=rows=>rows.reduce((a,f)=>a+lengthOf(f.hp),0);
  const per100=n=>100*n/end;
  const waves=new Map();
  for(const f of foes){
    const bin=Math.floor(f.z/50);
    waves.set(bin,(waves.get(bin)??0)+1);
  }
  const denseWindows=[...waves.values()].filter(n=>n>=8).length;
  const props=(level.props??[]).filter(road);
  const hazards=new Set();
  for(const h of [...['saws','rocks','mines','fires'].flatMap(k=>level[k]??[]),
    ...props.filter(p=>HAZARDS.has(p.kind))].filter(road))hazards.add(Math.floor(h.z/20));
  // Forks are opportunities, not counts of units: only one gate is passable per row
  // and paired reward boxes in the same 20m band count as one opportunity.
  const specialSupply=new Set();
  for(const row of (level.rows??[]).filter(road)){
    if(row.cells.some(c=>c.op==='unit'))specialSupply.add(Math.floor(row.z/20));
  }
  for(const p of props)if(p.reward?.type==='unit')specialSupply.add(Math.floor(p.z/20));
  const reinforcementRows=(level.rows??[]).filter(r=>road(r)&&r.cells.some(c=>
    (c.op==='add'&&c.v>=15)||(c.op==='mul'&&c.v>=2))).length;
  const metrics=Object.freeze({
    metres:end,
    foes:foes.length,
    foesPer100m:per100(foes.length),
    denseWindows,
    hazardBands:hazards.size,
    hazardsPer100m:per100(hazards.size),
    specialSupplyBands:specialSupply.size,
    specialSupplyPer100m:per100(specialSupply.size),
    reinforcementRows,
    reinforcementsPer100m:per100(reinforcementRows),
    eliteFoes:elites.length,
    eliteHpShare:hp(elites)/Math.max(1,hp(foes)),
  });
  const m=metrics;
  const specialSupplyScore=ramp(m.specialSupplyPer100m,.15,.62);
  const reinforcementScore=.82*ramp(m.reinforcementsPer100m,.9,1.65);
  const abundant=Math.max(specialSupplyScore,reinforcementScore);
  const scarcity=m.metres<450?0:Math.min(1-ramp(m.specialSupplyPer100m,0,.28),1-ramp(m.reinforcementsPer100m,.42,1.08));
  const scores={
    T1: Math.max(ramp(m.foesPer100m,...mark.foes),.85*ramp(m.denseWindows,...mark.windows)),
    T2: ramp(m.metres,500,660),
    T3: ramp(m.hazardsPer100m,...mark.hazards),
    T4: Math.max(abundant,scarcity),
    T5: m.eliteFoes<2?0:ramp(m.eliteHpShare,...mark.elites),
  };
  const t4=scarcity>abundant?{label:'병력·상자 적음',direction:'scarce'}:
    {label:specialSupplyScore>=reinforcementScore?'특수병 보급 많음':'얻는 병력 많음',direction:'abundant'};
  const traits=TRAITS.map(t=>Object.freeze({...t,...(t.id==='T4'?t4:{}),score:Math.round(scores[t.id]*100)}));
  const ranked=traits.filter(t=>t.score>=60).sort((a,b)=>b.score-a.score).slice(0,2);
  const primary=ranked[0]??Object.freeze({id:'T0',name:'기본',label:'기본 혼합'});
  return Object.freeze({metrics,traits:Object.freeze(traits),primary,secondary:ranked[1]??null});
}

/** Sortie/inspection contract. Re-resolve after a route edit instead of hand-maintaining tags.
 * Deliberately not attached to BR state, saves or combat rules. */
export function prepareCampaignStageDefinition(L,cycle=1) {
  if(cycle!==1&&cycle!==2)throw new RangeError('Scouting supports C01/C02 only');
  if(!Number.isSafeInteger(L)||L<1||(cycle===1&&L>C1_LEVELS))throw new RangeError('Unknown campaign stage: '+L);
  const level=cycle===2?prepareC02CampaignLevel(L):prepareC01CampaignLevel(L);
  return Object.freeze({...level,encounterMix:encounterMix(level,cycle)});
}
