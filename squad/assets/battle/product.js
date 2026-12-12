// CD-E06 T: the sole production Catalog assembly. E07 owns live StageSpec/loadout/output integration.
import {assembleBattleContent,requiredAhead} from './content.js';
import {AFFINITY_ID,l2 as common} from '../catalog/battle-common.js';
import * as allies from '../catalog/battle-allies.js';
import * as foes from '../catalog/battle-foes.js';
import * as field from '../catalog/battle-field.js';
import * as facilities from '../catalog/battle-facilities.js';
import * as growth from '../catalog/battle-growth.js';
import * as variants from '../catalog/battle-variants.js';

const parts=[allies,foes,field,facilities,growth,variants];
const copy=v=>structuredClone(v);
const lookup=(map,key)=>{if(!map.has(key))throw new Error('Missing E06 template: '+key);return map.get(key);};
const newMap=(defs,kind)=>{
  const map=new Map();
  for (const d of defs) {if(map.has(d.id))throw new Error('Duplicate E06 '+kind+': '+d.id);map.set(d.id,d);}
  return map;
};
export const productCombos=Object.freeze(Object.fromEntries(Object.entries(variants.combos).map(([k,x])=>[
  k,Object.freeze({...x,need:Object.freeze([...x.need]),mods:Object.freeze([...x.mods])}),
])));
export const productBindings=Object.freeze((()=>{
  const result={};
  for(const p of parts)for(const [key,ids] of Object.entries(p.bindings)) {
    if(Object.hasOwn(result,key))throw new Error('Duplicate E06 binding: '+key);
    result[key]=Object.freeze([...ids]);
  }
  return result;
})());

function definitionSet() {
  const l2=newMap(copy([...common,...parts.flatMap(p=>p.l2)]),'L2');
  const battle=newMap(copy(parts.flatMap(p=>p.battle)),'Battle');
  for(const p of [...variants.weaponProfiles].sort((a,b)=>a.template<b.template?-1:a.template>b.template?1:0)) {
    const w=lookup(battle,'bweapon:'+p.weaponKey).data;
    const pristine=lookup(l2,w.template);
    const source=copy(pristine);source.id=p.template;source.source='battle-variants.js#'+p.key;
    const a=source.data;
    if(p.padScale!==undefined)a.volley.lane.pad*=p.padScale;
    a.delivery.pierce.maxTargets=p.hits;
    if(p.hits>1){a.delivery.pierce.retain=0.6;a.coefficient*=0.96;}
    if(l2.has(source.id)||w.profiles.some(q=>q.key===p.key))throw new Error('Duplicate E06 profile: '+p.key);
    l2.set(source.id,source);w.profiles.push({key:p.key,template:source.id});
  }
  for(const [key,lv,patch] of variants.specialPatches) {
    const u=lookup(battle,'bspecial:'+key).data;
    const prev=u.levels.slice(0,lv-2).reverse().find(x=>x.ability)?.ability??u.ability;
    const source=copy(lookup(l2,prev));
    source.id='l2ability:var-special-'+key+'-'+lv;source.source='battle-variants.js#'+key+'-'+lv;
    source.data={...source.data,...copy(patch)};
    if(l2.has(source.id))throw new Error('Duplicate E06 special variant: '+source.id);
    l2.set(source.id,source);u.levels[lv-2].ability=source.id;
  }
  for(const [key,ids] of Object.entries(productBindings))for(const ref of ids)if(!l2.has(ref)&&!battle.has(ref))throw new Error('Unbound E06 '+key+': '+ref);
  return {l2:[...l2.values()],battle:[...battle.values()]};
}

/** New instance has the same identity for the same committed definitions. */
export const createProductBattleContent=()=>assembleBattleContent({
  ...definitionSet(),profile:'product',affinity:AFFINITY_ID,descriptor:{app:'squad',profile:'cd-e06'},
});

const weapons=new Set(['rifle','shotgun','marksman']);
const ammoKinds=new Set(['pierce','burst','rapid','frost','shock','acid','execute']);
const levels=new Set([0,1,2]);
/** Exactly one profile: never equip base pierce and an evolution profile together.
 * gunTier and ammo tier: 0 baseline, 1/2 evolved. Use empty ammo for ordinary bullet.
 * Both axes preserve their contribution under the eight-profile limit. */
export function projectWeaponModifiers({weapon,gunTier=0,ammo=[]}) {
  if(!weapons.has(weapon)||!levels.has(gunTier)||!Array.isArray(ammo))throw new TypeError('E06 weapon/gunTier/ammo');
  const seen=new Set(), contributions=[];
  let pierceTier;
  for(const {id,tier=0} of ammo){
    if(!ammoKinds.has(id)||!levels.has(tier)||seen.has(id))throw new TypeError('E06 ammo acquisition or duplicate: '+id);
    seen.add(id);
    if(id==='pierce')pierceTier=tier;
    if(id!=='pierce'||!gunTier) contributions.push(...productBindings[(tier?'evo'+tier+':':'ammo:')+id]);
  }
  if(gunTier) {
    const g=variants.gunEvolution[weapon][gunTier-1];
    contributions.push(g.bonus,pierceTier===undefined?g.profileMod:variants.joinedProfiles[weapon][pierceTier]);
  }
  return contributions.sort();
}


/** Existing endless selection policy: only active COMBO_IDS2 rows contribute.
 * Product ownership/validity is checked by G02; this reads its resolved loadout.
 * Returns a set of real modifiers, not bonus grants on their own.
 */
export function projectComboModifiers({ammo=[],specials=[],hero}) {
  const have=new Set([
    ...ammo.map(x=>'ammo:'+x.id),
    ...specials.map(id=>id.replace(/^bspecial:/,'special:')),
    ...(hero?[hero.replace(/^bhero:/,'kit:')]:[]),
  ]);
  return [...new Set(Object.values(productCombos).filter(c=>c.active&&c.need.every(x=>have.has(x))).flatMap(c=>c.mods))].sort();
}

/** Conservative bound across all production weapons/loadouts and obtainable riders.
 * facilityMaxZ comes from E07 stage/layout, as lead relative to initial squad Z.
 * Pass a real stage (or maximal inventory skeleton) for its body geometry. */
export function productRequiredAhead(content,stage,{facilityMaxZ=0,initialSquadZ=0}={}) {
  if(!Number.isFinite(facilityMaxZ)||!Number.isFinite(initialSquadZ))throw new TypeError('E06 finite layout coordinates required');
  const entries=ns=>content.battle.list(ns).map(x=>x.id);
  const l={specials:entries('bspecial'),supports:entries('bsupport'),facilities:entries('bfacility').map(def=>({def,z:initialSquadZ+facilityMaxZ}))};
  return Math.max(...entries('bweapon').flatMap(weapon=>entries('bhero').map(hero=>requiredAhead(content,stage,{...l,weapon,hero},initialSquadZ))));
}
