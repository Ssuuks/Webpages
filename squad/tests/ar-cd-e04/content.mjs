// CD-E04 TEST-ONLY battle content (HANDOFF §6.4 fixtures). Not product content, not balance: every number is an
// arbitrary fixture value. Assembled with the product profile so identity/restore checks are never bypassed.
import { assembleBattleContent } from '../../assets/battle/content.js';
import { fixtureDefinitions, ability, effect, INITIAL_AFFINITY_ID } from '../ar-cd-e01/fixtures.mjs';

const S = v => ({ value: v, unit: 'Sec' }), M = v => ({ value: v, unit: 'M' }), MPS = v => ({ value: v, unit: 'MPerSec' });
const proj = (speed, dist, extra = {}) => ({ kind: 'projectile', speed: MPS(speed), radius: M(0.1), maxDistance: M(dist), pierce: { maxTargets: 1, retain: 1 }, ...extra });
const instant = { kind: 'instant' };
const near = mode => ({ mode, select: 'nearest' });
const b = (namespace, key, data) => ({ namespace, id: namespace + ':' + key, source: 'tests/ar-cd-e04/content.mjs', data });

/** Old volleySize table (min(12, 2 + floor(sqrt n))) as data rows (§6.15-1). */
export const SHOT_TABLE = [[1, 3], [4, 4], [9, 5], [16, 6], [25, 7], [36, 8], [49, 9], [64, 10], [81, 11], [100, 12]].map(([from, shots]) => ({ from, shots }));
export const volleySize = n => Math.min(12, 2 + Math.floor(Math.sqrt(Math.max(1, n))));

export const RT_L2 = [
  ability('rt-rifle', { attackType: 'rifle', period: S(0.3), range: M(14), volley: { count: 1, spreadDeg: 0, lane: { from: 'body', pad: 0.42, jitter: 0.8 } }, delivery: proj(40, 14), effects: ['l2effect:direct'] }),
  ability('rt-sniper', { attackType: 'sniper', period: S(1), range: M(20), targeting: near('target'), volley: { count: 1, spreadDeg: 0, lane: { from: 'body', pad: 0, jitter: 0 } }, delivery: proj(120, 22, { radius: M(0.05) }), effects: ['l2effect:direct'] }),
  ability('rt-bite', { attackType: 'light', range: M(1.5), targeting: near('target'), delivery: instant, effects: ['l2effect:direct'] }),
  ability('rt-crash', { attackType: 'heavy', range: M(3), targeting: near('target'), delivery: instant, effects: ['l2effect:direct'] }),
  ability('rt-blast', { attackType: 'heavy', range: M(30), targeting: near('point'), delivery: instant, shape: { kind: 'circle', radius: M(2.5), maxTargets: 8 }, effects: ['l2effect:direct'] }),
  ability('rt-slam', { attackType: 'heavy', range: M(40), targeting: near('point'), delivery: instant, shape: { kind: 'circle', radius: M(1.6), maxTargets: 4 }, effects: ['l2effect:direct'] }),
  ability('rt-slam2', { attackType: 'heavy', coefficient: 1.5, range: M(40), targeting: near('point'), delivery: instant, shape: { kind: 'circle', radius: M(2.2), maxTargets: 4 }, effects: ['l2effect:direct'] }),
  ability('rt-spit', { attackType: 'heavy', period: S(1.5), range: M(15), targeting: near('target'), delivery: proj(12, 16), effects: ['l2effect:direct'] }),
  ability('rt-grenade', { attackType: 'heavy', coefficient: 5, period: S(0.5), range: M(16), targeting: near('target'), delivery: instant, shape: { kind: 'circle', radius: M(2), maxTargets: 8 }, effects: ['l2effect:direct'] }),
  ability('rt-medic', { coefficient: 0.5, period: S(2), range: M(2), targeting: { mode: 'self' }, filter: 'friendly', delivery: instant, shape: { kind: 'circle', radius: M(2), maxTargets: 4 }, effects: ['l2effect:mend'] }),
  ability('rt-gunner', { attackType: 'sniper', coefficient: 2, period: S(0.5), range: M(14), targeting: near('target'), delivery: instant, effects: ['l2effect:direct'] }),
  ability('rt-turret', { attackType: 'rifle', period: S(0.5), range: M(12), targeting: near('target'), delivery: instant, effects: ['l2effect:direct'] }),
  ability('rt-mendzone', { coefficient: 1, period: S(1), range: M(3), targeting: { mode: 'self' }, filter: 'friendly', delivery: instant, shape: { kind: 'circle', radius: M(3), maxTargets: 8 }, effects: ['l2effect:mend'] }),
  ability('rt-regen', { coefficient: 0, period: S(5), range: M(3), targeting: { mode: 'self' }, filter: 'friendly', delivery: instant, shape: { kind: 'circle', radius: M(3), maxTargets: 8 }, effects: ['l2effect:rt-regen'] }),
  effect('rt-regen', { op: { kind: 'hp', mode: 'heal', basis: 'flat', factor: 1 }, duration: S(2), interval: S(0.5), stacking: { policy: 'refresh', max: 1 }, group: 'regen' }),
  ability('rt-volley-a', { attackType: 'light', coefficient: 0.5, period: S(1), range: M(16), targeting: near('target'), volley: { count: 3, spreadDeg: 0, lane: { from: 'fixed', half: 0.3, jitter: 0 } }, delivery: proj(30, 18), effects: ['l2effect:direct'] }),
  ability('rt-volley-h', { attackType: 'light', coefficient: 0.5, period: S(1), range: M(16), targeting: near('target'), volley: { count: 3, spreadDeg: 0, lane: { from: 'fixed', half: 0.3, jitter: 0 } }, delivery: proj(30, 18), effects: ['l2effect:direct'] }),
  ability('rt-poison', { attackType: 'heavy', period: S(4), range: M(16), targeting: near('target'), delivery: instant, effects: ['l2effect:direct', 'l2effect:burn'] }),
  ability('rt-slowshot', { attackType: 'rifle', period: S(3), range: M(14), delivery: proj(4, 14), effects: ['l2effect:direct'] }),
  ability('rt-wave', { attackType: 'light', range: M(30), targeting: near('point'), delivery: instant, shape: { kind: 'circle', radius: M(4), maxTargets: 12 }, effects: ['l2effect:direct'] }),
];

const tiers = template => ({ template: 'l2ability:' + template, role: 'gun', shotTable: SHOT_TABLE, shotAttack: [{ n: 1, value: 3 }, { n: 200, value: 6 }] });
export const RT_BATTLE = [
  b('bweapon', 'rifle', tiers('rt-rifle')),
  b('bweapon', 'sniper', { ...tiers('rt-sniper'), aim: 'nearest' }),
  b('bweapon', 'sniper-hp', { ...tiers('rt-sniper'), aim: 'highestHp' }),
  b('bweapon', 'carbine', { ...tiers('rt-rifle'), shotAttack: [{ n: 1, value: 2 }, { n: 200, value: 4 }] }),
  b('bsquad', 'main', { start: 10, nMax: 300, weapon: 'bweapon:rifle', label: 'main', death: { minLoss: 3, frac: 0.2, chance: 1 }, escortMin: 3 }),
  b('bsquad', 'marks', { start: 10, nMax: 300, weapon: 'bweapon:sniper', label: 'marks', death: { minLoss: 3, frac: 0.2, chance: 1 }, escortMin: 3 }),
  b('bfoe', 'grunt', { label: 'grunt', defense: 'human', hp: 6, r: 0.35, speed: 2, attack: 1, contact: { ability: 'l2ability:rt-bite', reach: 1.2 } }),
  b('bfoe', 'brute', { label: 'brute', defense: 'human', hp: 30, r: 0.5, speed: 1.5, attack: 4, contact: { ability: 'l2ability:rt-bite', reach: 1.2 } }),
  b('bfoe', 'mender', { label: 'mender', defense: 'human', hp: 20, r: 0.35, speed: 0, attack: 2, contact: { ability: 'l2ability:rt-bite', reach: 1.2 }, abilities: ['l2ability:rt-mendzone'] }),
  b('bprop', 'drum', { label: 'drum', defense: 'building', hp: 4, halfX: 0.45, halfZ: 0.45, attack: 3, contact: { ability: 'l2ability:rt-crash', reach: 1 }, death: { ability: 'l2ability:rt-blast', attack: 8, kind: 'explode' } }),
  b('bprop', 'wall', { label: 'wall', defense: 'building', hp: 60, halfX: 1.6, halfZ: 0.35, attack: 4, contact: { ability: 'l2ability:rt-crash', reach: 1 } }),
  b('bboss', 'golem', { label: 'golem', defense: 'large', hp: 2000, halfX: 1.8, depth: 0.8, attack: 6,
    slots: [{ ability: 'l2ability:rt-spit', role: 'spit', auto: true }, { ability: 'l2ability:rt-slam', role: 'slam', auto: false }],
    phases: [{ below: 0.5, slots: [{ ability: 'l2ability:rt-spit', role: 'spit', auto: true }, { ability: 'l2ability:rt-slam2', role: 'slam', auto: false }], defense: 'shield', depth: 0.5 }],
    patterns: [{ role: 'slam', every: 3, warn: 1 }] }),
  b('bspecial', 'medic', { label: 'medic', ability: 'l2ability:rt-medic', role: 'heal', policy: 'auto', attackScale: 0.5 }),
  b('bspecial', 'gunner', { label: 'gunner', ability: 'l2ability:rt-gunner', role: 'gunner', policy: 'targeted', select: 'highestHp', attackScale: 1 }),
  b('bhero', 'captain', { label: 'captain', ability: 'l2ability:rt-grenade', chargeMax: 100, chargePerSec: 20, cost: 50, cd: 1 }),
  b('bfacility', 'turret', { label: 'turret', ability: 'l2ability:rt-turret', select: 'nearest', attack: 2 }),
  b('bsquad', 'solo', { start: 1, nMax: 300, weapon: 'bweapon:rifle', label: 'solo', death: { minLoss: 3, frac: 0.2, chance: 1 }, escortMin: 3 }),
  b('bsquad', 'one', { start: 1, nMax: 300, weapon: 'bweapon:rifle', label: 'one', death: { minLoss: 3, frac: 0.2, chance: 1 }, escortMin: 0 }),
  b('bsquad', 'nine', { start: 9, nMax: 300, weapon: 'bweapon:carbine', label: 'nine', death: { minLoss: 3, frac: 0.2, chance: 1 }, escortMin: 0 }),
  b('bsquad', 'marks9', { start: 9, nMax: 300, weapon: 'bweapon:sniper-hp', label: 'marks9', death: { minLoss: 3, frac: 0.2, chance: 1 }, escortMin: 0 }),
  b('bsquad', 'still', { start: 10, nMax: 300, weapon: 'bweapon:carbine', label: 'still', death: { minLoss: 3, frac: 0.2, chance: 1 }, escortMin: 0 }),
  b('bfoe', 'post', { label: 'post', defense: 'human', hp: 1e5, r: 0.35, speed: 0, attack: 1, contact: { ability: 'l2ability:rt-bite', reach: 1.2 } }),
  b('bprop', 'bigdrum', { label: 'bigdrum', defense: 'building', hp: 1e5, halfX: 0.45, halfZ: 0.45, attack: 3, contact: { ability: 'l2ability:rt-crash', reach: 1 }, death: { ability: 'l2ability:rt-blast', attack: 8, kind: 'explode' } }),
  b('bfoe', 'tower', { label: 'tower', defense: 'human', hp: 5e5, r: 0.35, speed: 0, attack: 1, contact: { ability: 'l2ability:rt-bite', reach: 1.2 } }),
  b('bfoe', 'tank', { label: 'tank', defense: 'human', hp: 1e5, r: 0.35, speed: 2, attack: 1, contact: { ability: 'l2ability:rt-bite', reach: 1.2 } }),
  b('bfoe', 'ogre', { label: 'ogre', defense: 'human', hp: 1e5, r: 0.35, speed: 2, attack: 5, contact: { ability: 'l2ability:rt-bite', reach: 1.2 } }),
  b('bfoe', 'volley-a', { label: 'volley-a', defense: 'human', hp: 1e5, r: 0.35, speed: 0, attack: 1, contact: { ability: 'l2ability:rt-bite', reach: 1.2 }, abilities: ['l2ability:rt-volley-a'] }),
  b('bfoe', 'volley-h', { label: 'volley-h', defense: 'human', hp: 1e5, r: 0.35, speed: 0, attack: 1, contact: { ability: 'l2ability:rt-bite', reach: 1.2 }, abilities: ['l2ability:rt-volley-h'] }),
  b('bfoe', 'toxer', { label: 'toxer', defense: 'human', hp: 1e5, r: 0.35, speed: 0, attack: 4, contact: { ability: 'l2ability:rt-bite', reach: 1.2 }, abilities: ['l2ability:rt-poison'] }),
  b('bfoe', 'regen', { label: 'regen', defense: 'human', hp: 20, r: 0.35, speed: 0, attack: 2, contact: { ability: 'l2ability:rt-bite', reach: 1.2 }, abilities: ['l2ability:rt-regen'] }),
  b('bfoe', 'bomber', { label: 'bomber', defense: 'human', hp: 1e5, r: 0.35, speed: 0, attack: 0.5, contact: { ability: 'l2ability:rt-bite', reach: 1.2 }, abilities: ['l2ability:rt-wave'] }),
  b('bboss', 'dummy', { label: 'dummy', defense: 'large', hp: 10, halfX: 0.5, depth: 0.5, attack: 1, slots: [], phases: [], patterns: [] }),
  b('bboss', 'spitter', { label: 'spitter', defense: 'large', hp: 5, halfX: 0.5, depth: 0.5, attack: 6, slots: [{ ability: 'l2ability:rt-spit', role: 'spit', auto: true }], phases: [], patterns: [] }),
  b('bspecial', 'rifleman', { label: 'rifleman', ability: 'l2ability:rt-slowshot', role: 'gun2', policy: 'auto', attackScale: 1 }),
  b('bspecial', 'bigmedic', { label: 'bigmedic', ability: 'l2ability:rt-medic', role: 'heal', policy: 'auto', attackScale: 2 }),
  b('bpolicy', 'volley-a', { ability: 'l2ability:rt-volley-a', lossUnit: 'activation', threat: 'normal', cause: 'volley' }),
  b('bpolicy', 'volley-h', { ability: 'l2ability:rt-volley-h', lossUnit: 'hit', threat: 'normal', cause: 'volley' }),
  b('bpolicy', 'slam', { ability: 'l2ability:rt-slam', lossUnit: 'activation', threat: 'heavy', cause: 'boss' }),
  b('bpolicy', 'slam2', { ability: 'l2ability:rt-slam2', lossUnit: 'activation', threat: 'heavy', cause: 'boss' }),
  b('bpolicy', 'wave', { ability: 'l2ability:rt-wave', lossUnit: 'hit', threat: 'normal', cause: 'wave' }),
];
export const DESCRIPTOR = Object.freeze({ app: 'squad-ar-test', fixture: 'cd-e04' });
export const contentOf = (o = {}) => assembleBattleContent({ profile: 'product', l2: fixtureDefinitions([...RT_L2, ...(o.l2 ?? [])]),
  battle: structuredClone([...RT_BATTLE, ...(o.battle ?? [])]), affinity: o.affinity ?? INITIAL_AFFINITY_ID, descriptor: DESCRIPTOR });

/** Stage builder: rows [{z, cells}], foes [{z, x, def}], props [{z, x, def}]. Default ahead 26 meets the V1-04 window
 *  contract for every fixture loadout (sniper reach 22.05 + wall half 1.6 + margin 1 = 24.65): contract-conforming input. */
export function stageOf(o = {}) {
  return { speed: o.speed ?? 6, rows: o.rows ?? [], foes: o.foes ?? [], props: o.props ?? [], window: { ahead: o.ahead ?? 26, back: o.back ?? 4 }, ...(o.arenaZ !== undefined ? { arenaZ: o.arenaZ } : {}) };
}
export function configOf(o = {}) {
  return { runId: o.runId ?? 'e04-test', seed: o.seed ?? 7, squad: o.squad ?? 'bsquad:main', stage: stageOf(o.stage), mode: o.mode ?? { win: 'none' },
    loadout: { specials: o.specials ?? [], facilities: o.facilities ?? [], specialCap: o.specialCap ?? 4, ...(o.hero ? { hero: o.hero } : {}) } };
}
/** Deterministic grunt stream: count foes every `gap` m from z0 across lanes. */
export function grunts(count, z0 = 12, gap = 1.5, def = 'bfoe:grunt') {
  return Array.from({ length: count }, (_, i) => ({ z: z0 + i * gap, x: ((i * 7) % 9) - 4, def }));
}
