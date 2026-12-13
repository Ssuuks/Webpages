import {AMMO_NUM,FOE_BASE} from '../../../assets/catalog/combat-tuning.js';
import {compileCatalog} from '../../../assets/catalog/compile.js';

// IDs are content, the profile kinds name engine behavior. Legacy wire IDs and
// serialized bullet markers are intentionally unchanged.
const profiles = {
  mungchi:'charge-horn', bori:'triage', nabi:'support-marksman',
  fox:'contact-counter', penguin:'targeted-shells', cat:'gate-pull',
  sprite:'road-aegis', newt:'unit-chorus', puppy:'crate-deal',
};
const foeProfiles = {grunt:'walk',runner:'walk',brute:'heavy',spit:'ranged'};
// Elite IDs are the legacy f.elite wire values; behaviors name the R04 rule the
// engine runs. Tuning numbers stay in combat-tuning/roster records.
const eliteProfiles = {
  toxic:'toxic', split:'split', shield:'shield', bomb:'explode', cart:'cart', leap:'leap',
  healer:'heal', thief:'steal', firez:'fire', mole:'burrow', cannon:'cannon', ice:'freeze',
};
// Special-unit IDs are roster.UNITS keys (squad.sp[].k); behaviors name the R07 special rule.
const specialProfiles = {medic:'medic', sniper:'marksman', rocket:'rocket', flame:'flamer'};
// Boss pattern IDs are roster.BOSS_PAT keys (cooldown/state/cue keys stay those IDs);
// behaviors name the R05 pattern rule. Each product behavior has one pattern; basePattern
// resolves it where the boss list does not carry it (base slam, endless road patterns).
const bossPatternProfiles = {
  slam:'slam', volley:'barrage', charge:'dash', line:'wall', wide:'wide-slam',
  double:'double-slam', drumroll:'roll', firespray:'spray',
};
const optionalNumber={type:'number',min:0,optional:true};
const ammoNumbers=['dmg','range','pierce','splash','r','slow','T','chain','acid','cure'];
const weaponKinds = ['uniform', 'pellets', 'aimed'];
export const combatSchemas = {
  ammo: {fields:Object.fromEntries(ammoNumbers.map(key=>[key,optionalNumber]))},
  kit: {fields:{behavior:{type:'enum',values:Object.values(profiles)}}},
  opponent: {fields:{behavior:{type:'enum',values:['walk','heavy','ranged']}}},
  elite: {fields:{behavior:{type:'enum',values:Object.values(eliteProfiles)}}},
  special: {fields:{behavior:{type:'enum',values:Object.values(specialProfiles)}}},
  bossPattern: {fields:{behavior:{type:'enum',values:Object.values(bossPatternProfiles)}}},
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
export const eliteDefinitions = entries('elite','roster.js#ELITE+combat-tuning.js#TRAP3/FOE2',eliteProfiles);
export const specialDefinitions = entries('special','roster.js#UNITS',specialProfiles);
export const bossPatternDefinitions = entries('bossPattern','roster.js#BOSS_PAT',bossPatternProfiles);
export const ammoDefinitions = Object.entries(AMMO_NUM).map(([id,definition])=>({
  namespace:'ammo',id:'ammo:'+id,source:'roster.js#AMMO',
  data:Object.fromEntries(ammoNumbers.filter(key=>Object.hasOwn(definition,key)).map(key=>[key,definition[key]])),
}));
export const combatDefinitions = [...weaponDefinitions,...kitDefinitions,...opponentDefinitions,...eliteDefinitions,...specialDefinitions,...bossPatternDefinitions,...ammoDefinitions];

export function compileCombatCatalog(definitions=combatDefinitions, profile='product') {
  return compileCatalog({schemaVersion:1,rulesVersion:1,profile,definitions},{schemas:combatSchemas});
}

export function battleBehaviors(catalog, namespace) {
  const kinds = new Map(catalog.list(namespace).map(({id,data})=>[id.slice(namespace.length+1),data.behavior]));
  return id=>kinds.get(id);
}
