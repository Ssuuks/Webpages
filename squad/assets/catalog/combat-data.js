import {compileCatalog} from './compile.js';

// IDs are content, the profile kinds name engine behavior. Legacy wire IDs and
// serialized bullet markers are intentionally unchanged.
const weaponKinds = ['uniform', 'pellets', 'aimed'];
export const combatSchemas = {
  weapon: {fields:{pattern:{type:'enum',values:weaponKinds}, upgradeCurve:{type:'enum',values:weaponKinds}}},
};
export const weaponDefinitions = [
  {namespace:'weapon',id:'weapon:rifle',source:'roster.js#gunVal',data:{pattern:'uniform',upgradeCurve:'uniform'}},
  {namespace:'weapon',id:'weapon:shotgun',source:'roster.js#gunVal',data:{pattern:'pellets',upgradeCurve:'pellets'}},
  {namespace:'weapon',id:'weapon:marksman',source:'roster.js#gunVal',data:{pattern:'aimed',upgradeCurve:'aimed'}},
];

export function compileCombatCatalog(definitions=weaponDefinitions, profile='product') {
  return compileCatalog({schemaVersion:1,rulesVersion:1,profile,definitions},{schemas:combatSchemas});
}
