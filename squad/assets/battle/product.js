// CD-E06 T: the sole production Catalog assembly. E07 owns live StageSpec/loadout/output integration.
import {assembleBattleContent,requiredAhead} from './content.js';
import {AFFINITY_ID,l2 as common} from '../catalog/battle-common.js';
import * as allies from '../catalog/battle-allies.js';
import * as foes from '../catalog/battle-foes.js';
import * as field from '../catalog/battle-field.js';
import * as facilities from '../catalog/battle-facilities.js';
import * as growth from '../catalog/battle-growth.js';
import * as variants from '../catalog/battle-variants.js';
import {PETS,RES,petP} from '../roster.js';
import {keyedRng,rand} from '../kernel/rng.js';
import {WEAPON} from '../catalog/combat-tuning.js';
// Settlement is mode-owned; a run-ID keyed roll works identically after restore
// and on a second tab, without consuming combat or card RNG.
export function supportCoinMultiplier({runId,seed,outcome,supports,resonance={}}){
  if(outcome!=='won'&&outcome!=='lost')return 1;
  const p=supports.find(x=>PETS[x.id]?.fx==='coin');
  if(!p||p.avg)return 1;
  const odds=petP(p.id,p.lv)*(1+RES.sup*Math.max(0,resonance[p.id]|0));
  return rand(keyedRng('support:coin:settlement',seed,runId,p.id))<Math.min(1,odds)?1+Math.max(1,odds):1;
}
// Grade comes from the mode, not the biome/pattern. BR handles all pattern and phase execution.
export const bossGrade = tag=>tag==='super'?'king':tag==='hard'?'elite':'normal';
export const ENDLESS_WEAPON_RANK='bmod:endless-weapon-rank';
export const CAMPAIGN_CRATE_RANK='bmod:campaign-crate-rank';

export const bodyWeaponId=allies.bodyWeaponId;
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
  battle.set(CAMPAIGN_CRATE_RANK,{namespace:'bmod',id:CAMPAIGN_CRATE_RANK,source:'campaign legacy WEAPON rank (G01 crates)',
    data:{label:'campaign crate rank',maxLv:3,effects:[{kind:'attack.mul',value:WEAPON.slice(1,4),src:['body']}]}});
  battle.set(ENDLESS_WEAPON_RANK,{namespace:'bmod',id:ENDLESS_WEAPON_RANK,source:'endless legacy WEAPON rank',
    data:{label:'endless weapon rank',maxLv:WEAPON.length-1,effects:[{kind:'attack.mul',value:WEAPON.slice(1),src:['body']}]}});
  for(const p of [...variants.weaponProfiles].sort((a,b)=>a.template<b.template?-1:a.template>b.template?1:0)) {
    const w=lookup(battle,bodyWeaponId(p.weaponKey)).data;
    const pristine=lookup(l2,w.template);
    const source=copy(pristine);source.id=p.template;source.source='battle-variants.js#'+p.key;
    const a=source.data;
    if(p.padScale!==undefined){a.volley.lane.pad*=p.padScale;a.volley.spreadDeg*=p.padScale;}
    a.delivery.pierce.maxTargets=p.hits+pristine.data.delivery.pierce.maxTargets-1; // a gun's own pierce is kept
    if(p.hits>1){a.delivery.pierce.retain=p.retain??0.6;a.coefficient*=0.96;}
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

// Pre-cutover handoff: G02 supplies resolved eligibility, never raw card/Wallet state.
export const productScopedGrants=growth.scopedGrants;
export const productContentDescriptions=Object.freeze({...growth.descriptions,...variants.descriptions});

/**
 * Plan count-limited content supply against the current runtime checkpoint.
 * issued is run-local and must be persisted atomically with a successful command.
 * A consumed entry stays issued; command retries restore the matching pre-command pair.
 * segment is the monotonic G02 road segment, not BR's epoch (a boss entry also bumps that).
 * Call at real segment boundaries and eligibility changes, not on refresh/arena entry alone.
 */
export function planScopedBattleSupply({segment,eligible,issued={},activeMods=[]}) {
  const policies=Object.entries(productScopedGrants);
  if(!Number.isSafeInteger(segment)||segment<1||!Array.isArray(eligible)||
    eligible.some(id=>!Object.hasOwn(productScopedGrants,id))||!Array.isArray(activeMods)||
    !issued||typeof issued!=='object'||Array.isArray(issued)||
    Object.entries(issued).some(([id,n])=>!Object.hasOwn(productScopedGrants,id)||
      !Number.isSafeInteger(n)||(productScopedGrants[id].scope==='run'?n!==0:n<1||n>segment))) {
    throw new TypeError('E06 scoped supply: expected a forward segment and run-local grant stamps');
  }
  const allowed=new Set(eligible), nextIssued={...issued}, add=[], remove=[];
  for(const [src,{scope,mod}] of policies) {
    const stamp=scope==='run'?0:segment;
    const live=activeMods.some(m=>m.owner==='cmd'&&m.mod===mod&&m.src===src);
    // Fail closed if persisting Battle and G02 bookkeeping separately left an unresolved grant.
    if(live&&!Object.hasOwn(issued,src))throw new TypeError('E06 active supply without persisted stamp: '+src);
    if(live&&scope==='segment'&&(issued[src]!==stamp||!allowed.has(src)))remove.push({src,mod});
    if(allowed.has(src)&&issued[src]!==stamp) {
      add.push({src,mod}); nextIssued[src]=stamp;
    }
  }
  return {issued:nextIssued,command:add.length||remove.length?{kind:'setMods',add,remove}:null};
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
