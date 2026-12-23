// Body sizes of the running battle, from the modules that own them, for the drawing tests to compare against.
export { ROAD, SQUAD_DEPTH, hitHalf, touches, slamZone } from '../../assets/battle/geometry.js';
export { radius } from '../../assets/core.js';
export { FOE_BASE } from '../../assets/catalog/combat-tuning.js';
import { battle } from '../../assets/catalog/battle-foes.js';
const halves = new Set(battle.filter((x) => x.namespace === 'bboss').map((x) => x.data.halfX));
export const BOSS_HIT = [...halves];   // every boss body half-width in the catalog
