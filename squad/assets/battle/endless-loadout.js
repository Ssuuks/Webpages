// CD-E07 B1/B2: translate already-owned G02 facts into E06 definitions.
// No decisions about which cards, relics, modifiers or equipment are earned here.
import {ENDLESS_WEAPON_RANK,projectComboModifiers,projectWeaponModifiers,productBindings,productScopedGrants,planScopedBattleSupply} from './product.js';

const capLevel = (content,mod,lv) => Math.min(content.battle.require('bmod',mod).data.maxLv,lv);
const kitTail = id => id?.replace(/^bhero:/,'');
const actualAmmo = id => id==='cure'?'execute':id;
const tierAt = (n,from,to) => n>=to?2:n>=from?1:0;
const link=(key,lv=1)=>({key,lv});
const modKey=x=>x.src+'|'+x.mod;
// Owned by G02's offer/generator/reward/roster policy, not missing combat modifiers.
const MODE_ONLY=new Set(['compass','dice','megaphone','coil','loot','scope','fourth','pledge','bag','pouch','lucky','hoard','manual']);
export const ENDLESS_DEFERRED_RELICS=Object.freeze(['drum','charge','ladder']);

/** A stage-boundary command and the matching next stamp. Caller must commit the stamp
 * only if the exact BR command succeeds, in the same active-run checkpoint. */
export function planEndlessLoadout({content,facts,activeMods,issued}) {
  const {segment,weapon,weaponLevel=1,gunStars=0,ammoLevels={},specialLevels={},hero,enh={},relics=[],scoped=[],upgrades=[],mutationRush=0}=facts;
  const ammo=Object.entries(ammoLevels).filter(([,lv])=>lv>0)
    .map(([id,lv])=>({id:actualAmmo(id),tier:tierAt(lv,5,10)}));
  const specials=Object.keys(specialLevels).filter(id=>specialLevels[id]>0).map(id=>'bspecial:'+id);
  const targetSources=new Set(['loadout:weapon','loadout:combo']);
  const entries=new Map();
  const push=(src,mod,lv=1)=>{
    const cfg={src,mod,lv:capLevel(content,mod,lv)};
    targetSources.add(src);entries.set(modKey(cfg),cfg);
  };
  for(const mod of projectWeaponModifiers({weapon,gunTier:tierAt(weaponLevel,5,10),ammo}))push('loadout:weapon',mod);
  if(gunStars>0)push('loadout:weapon-star',ENDLESS_WEAPON_RANK,gunStars);
  for(const mod of projectComboModifiers({ammo,specials,hero:hero?'bhero:'+kitTail(hero):undefined}))push('loadout:combo',mod);
  const known=[...upgrades, ...(mutationRush>0?[link('mutation:rush',mutationRush)]:[]),
    ...relics.filter(id=>!MODE_ONLY.has(id)).map(id=>link('relic:'+id)),
    ...Object.entries(enh).flatMap(([id,v])=>{
      const k=actualAmmo(id);
      const active=k===weapon||ammo.some(a=>a.id===k)||specials.includes('bspecial:'+k);
      return active?['rare','legend'].flatMap((rank,j)=>v[j?'l':'r']>0?[link('enh:'+k+'.'+rank,v[j?'l':'r'])]:[]):[];
    })];
  const eligible=new Set(scoped), unmapped=[];
  if(specialLevels.medic>=5)known.push(link('spevo1:medic'));
  if(specialLevels.medic>=10)eligible.add('spevo2:medic');
  for(const {key,lv} of known) {
    if(Object.hasOwn(productScopedGrants,key)){eligible.add(key);continue;}
    const binding=productBindings[key]?.filter(id=>id.startsWith('bmod:'));
    if(!binding?.length){unmapped.push(key);continue;}
    for(const mod of binding)push('loadout:'+key,mod,lv);
  }
  const mine=activeMods.filter(m=>m.owner==='cmd'&&(targetSources.has(m.src)||m.src.startsWith('loadout:')));
  const held=new Map(mine.map(x=>[modKey(x),x]));
  const remove=mine.filter(x=>!entries.has(modKey(x))).map(({src,mod})=>({src,mod}));
  const add=[...entries.values()].filter(x=>!held.has(modKey(x)));
  const levels=[...entries.values()].filter(x=>held.has(modKey(x))&&held.get(modKey(x)).lv!==x.lv);
  const fixed=planScopedBattleSupply({segment,eligible:[...eligible],activeMods,issued});
  add.push(...(fixed.command?.add??[]));remove.push(...(fixed.command?.remove??[]));
  return {issued:fixed.issued,unmapped:[...new Set(unmapped)].sort(),
    command:add.length||remove.length||levels.length?{kind:'setMods',remove,add,levels}:null};
}
