import {AMMO_NUM,FOE_BASE} from './combat-tuning.js';
import {compileCatalog} from './compile.js';

// IDs are content, the profile kinds name engine behavior. Legacy wire IDs and
// serialized bullet markers are intentionally unchanged.
const profiles = {
  mungchi:'charge-horn', bori:'triage', nabi:'support-marksman',
  fox:'contact-counter', penguin:'targeted-shells', cat:'gate-pull',
  sprite:'road-aegis', newt:'unit-chorus', puppy:'crate-deal',
};
const foeProfiles = {grunt:'walk',runner:'walk',brute:'heavy',spit:'ranged'};
const optionalNumber={type:'number',min:0,optional:true};
const ammoNumbers=['dmg','range','pierce','splash','r','slow','T','chain','acid','cure'];
const weaponKinds = ['uniform', 'pellets', 'aimed'];
export const combatSchemas = {
  ammo: {fields:Object.fromEntries(ammoNumbers.map(key=>[key,optionalNumber]))},
  kit: {fields:{behavior:{type:'enum',values:Object.values(profiles)}}},
  opponent: {fields:{behavior:{type:'enum',values:['walk','heavy','ranged']}}},
  weapon: {fields:{pattern:{type:'enum',values:weaponKinds}, upgradeCurve:{type:'enum',values:weaponKinds}}},
};
export const weaponDefinitions = [
  {namespace:'weapon',id:'weapon:rifle',source:'roster.js#gunVal',data:{pattern:'uniform',upgradeCurve:'uniform'}},
  {namespace:'weapon',id:'weapon:shotgun',source:'roster.js#gunVal',data:{pattern:'pellets',upgradeCurve:'pellets'}},
  {namespace:'weapon',id:'weapon:marksman',source:'roster.js#gunVal',data:{pattern:'aimed',upgradeCurve:'aimed'}},
];

const entries = (namespace, source, table) => Object.entries(table).map(([id,behavior])=>({namespace,id:namespace+':'+id,source,data:{behavior}}));
export const kitDefinitions = entries('kit','roster.js#HEROES',profiles);
export const opponentDefinitions = entries('opponent','core.js#FOE_BASE',foeProfiles);
export const ammoDefinitions = Object.entries(AMMO_NUM).map(([id,definition])=>({
  namespace:'ammo',id:'ammo:'+id,source:'roster.js#AMMO',
  data:Object.fromEntries(ammoNumbers.filter(key=>Object.hasOwn(definition,key)).map(key=>[key,definition[key]])),
}));
export const combatDefinitions = [...weaponDefinitions,...kitDefinitions,...opponentDefinitions,...ammoDefinitions];

export function compileCombatCatalog(definitions=combatDefinitions, profile='product') {
  return compileCatalog({schemaVersion:1,rulesVersion:1,profile,definitions},{schemas:combatSchemas});
}

export function battleBehaviors(catalog, namespace) {
  const kinds = new Map(catalog.list(namespace).map(({id,data})=>[id.slice(namespace.length+1),data.behavior]));
  return id=>kinds.get(id);
}
