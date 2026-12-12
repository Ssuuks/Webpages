// CD-E05-B/C TEST-ONLY content: one representative definition per enemy / boss / environment / facility family, built
// only from typed rules (bfoeMove, bdeath, boss patterns, bprop/bzone, bfacBehavior). Not product content, not balance:
// every number is an arbitrary fixture value. Layered on the E04 + E05-A fixture catalogs.
import { ability, effect } from '../ar-cd-e01/fixtures.mjs';
import { contentOf as e05aContent, E5_BATTLE } from '../ar-cd-e05a/content.mjs';

const S = v => ({ value: v, unit: 'Sec' }), M = v => ({ value: v, unit: 'M' });
const inst = { kind: 'instant' };
const near = mode => ({ mode, select: 'nearest' });
const area = (delay, pulses, interval, anchor) => ({ kind: 'area', delay: S(delay), pulses, interval: S(interval), anchor });
const b = (namespace, key, data) => ({ namespace, id: namespace + ':' + key, source: 'tests/ar-cd-e05bc/content.mjs', data });
const bite = { ability: 'l2ability:rt-bite', reach: 1.2 };

export const BC_L2 = [
  // Enemy movement / death abilities (self-targeted or point, burst 1, instant: event-shaped).
  ability('bc-leapslam', { attackType: 'heavy', range: M(3), targeting: { mode: 'self' }, delivery: inst, shape: { kind: 'circle', radius: M(2), maxTargets: 4 }, effects: ['l2effect:direct'] }),
  ability('bc-emerge', { attackType: 'heavy', range: M(3), targeting: { mode: 'self' }, delivery: inst, shape: { kind: 'circle', radius: M(1.5), maxTargets: 4 }, effects: ['l2effect:direct'] }),
  ability('bc-scorch', { attackType: 'heavy', period: S(0.5), range: M(3), targeting: near('target'), delivery: inst, effects: ['l2effect:direct'] }),
  ability('bc-mine', { attackType: 'heavy', range: M(30), targeting: near('point'), delivery: inst, shape: { kind: 'circle', radius: M(2), maxTargets: 4 }, effects: ['l2effect:direct'] }),
  ability('bc-contact-splash', { attackType: 'heavy', range: M(3), targeting: near('point'), targetLabels: ['foe', 'boss'], delivery: inst, shape: { kind: 'circle', radius: M(3), maxTargets: 8 }, effects: ['l2effect:direct'] }),
  // Boss pattern abilities: point, one shot, instant or fixed area, circle / line / cone (judged from the boss origin).
  ability('bc-line', { attackType: 'heavy', range: M(40), targeting: near('point'), delivery: inst, shape: { kind: 'line', length: M(20), width: M(2), maxTargets: 4 }, effects: ['l2effect:direct'] }),
  ability('bc-line2', { attackType: 'heavy', coefficient: 2, range: M(40), targeting: near('point'), delivery: inst, shape: { kind: 'line', length: M(20), width: M(2.4), maxTargets: 4 }, effects: ['l2effect:direct'] }),
  ability('bc-cone', { attackType: 'heavy', range: M(40), targeting: near('point'), delivery: inst, shape: { kind: 'cone', radius: M(16), angleDeg: 30, maxTargets: 4 }, effects: ['l2effect:direct'] }),
  ability('bc-ram', { attackType: 'heavy', range: M(40), targeting: near('point'), delivery: inst, shape: { kind: 'line', length: M(8), width: M(2), maxTargets: 4 }, effects: ['l2effect:direct'] }),
  ability('bc-lob', { attackType: 'heavy', range: M(40), targeting: near('point'), delivery: area(0.5, 1, 0, 'fixed'), shape: { kind: 'circle', radius: M(1.6), maxTargets: 4 }, effects: ['l2effect:direct'] }),
  // Not admissible as a pattern (source anchor) / unfair telegraph material (wide cone).
  ability('bc-srcarea', { attackType: 'heavy', range: M(40), targeting: { mode: 'self' }, delivery: area(0.5, 2, 0.5, 'source'), shape: { kind: 'circle', radius: M(1.6), maxTargets: 4 }, effects: ['l2effect:direct'] }),
  ability('bc-wide', { attackType: 'heavy', range: M(40), targeting: near('point'), delivery: inst, shape: { kind: 'cone', radius: M(16), angleDeg: 120, maxTargets: 4 }, effects: ['l2effect:direct'] }),
  // Facility abilities (C).
  ability('bc-tower', { attackType: 'sniper', period: S(1), range: M(18), targeting: near('target'), delivery: inst, effects: ['l2effect:direct'] }),
  ability('bc-mg', { attackType: 'light', coefficient: 0.5, period: S(1), range: M(14), targeting: near('target'), burst: { count: 4, interval: S(0.05) }, delivery: inst, effects: ['l2effect:direct'] }),
  ability('bc-mortar', { attackType: 'heavy', coefficient: 3, period: S(2), range: M(30), targeting: near('point'), delivery: area(0.6, 1, 0, 'fixed'), shape: { kind: 'circle', radius: M(2), maxTargets: 8 }, effects: ['l2effect:direct'] }),
  ability('bc-lamp', { coefficient: 0, period: S(1), range: M(6), targeting: { mode: 'self' }, delivery: area(0, 4, 0.5, 'source'), shape: { kind: 'circle', radius: M(6), maxTargets: 12 }, effects: ['l2effect:chill'] }),
  ability('bc-supply', { coefficient: 0, period: S(0.1), range: M(60), targeting: near('target'), filter: 'friendly', delivery: inst, effects: ['l2effect:bc-haste'] }),
  // Magazine support: a scheduled attack-speed buff on the squad body (ends before the next supply).
  // FOE-BOARD §5 officer check: a source-anchored friendly pulse that refreshes a move-speed status on nearby foes.
  ability('bc-rally', { coefficient: 0, period: S(0.5), range: M(4), targeting: { mode: 'self' }, filter: 'friendly', targetLabels: ['foe', 'boss'], delivery: area(0, 1, 0, 'source'), shape: { kind: 'circle', radius: M(4), maxTargets: 12 }, effects: ['l2effect:bc-rallied'] }),
  effect('bc-rallied', { op: { kind: 'stat', stat: 'moveSpeed', multiplier: 1.5 }, duration: S(1), group: 'officer-command', stacking: { policy: 'refresh', max: 1 } }),
  effect('bc-haste', { op: { kind: 'stat', stat: 'attackSpeed', multiplier: 1.5 }, duration: S(2), stacking: { policy: 'refresh', max: 1 } }),
];

const foe = (key, data) => b('bfoe', key, { label: key, defense: 'human', hp: 1e5, r: 0.35, speed: 2, attack: 1, contact: bite, ...data });
export const BC_BATTLE = [
  // ---- enemies (B1) ----
  foe('walker', { move: { kind: 'walk' } }),
  foe('archer', { speed: 3, attack: 2, abilities: ['l2ability:rt-spit'], move: { kind: 'walk', stopAt: 8 } }),
  foe('rammer', { speed: 2, move: { kind: 'charge', trigger: 7, warn: 0.5, speed: 14, length: 9 } }),
  foe('leaper', { speed: 1, attack: 4, move: { kind: 'leap', trigger: 9, warn: 0.6, ability: 'l2ability:bc-leapslam' } }),
  foe('digger', { speed: 2, attack: 3, move: { kind: 'burrow', trigger: 10, time: 1, ability: 'l2ability:bc-emerge' } }),
  foe('dodger', { speed: 0, evade: { every: 0.5, dx: 1 } }),
  foe('mite', { hp: 1, speed: 0 }),
  foe('splitter', { hp: 1, speed: 0, attack: 2, death: [{ kind: 'event', ability: 'l2ability:rt-blast', attack: 2 }, { kind: 'spawn', foe: 'bfoe:mite', count: 3, spread: 1 }] }),
  foe('nest', { hp: 1, speed: 0, death: [{ kind: 'spawn', foe: 'bfoe:splitter', count: 2, spread: 0.5 }] }),
  foe('slowpoke', { hp: 1, speed: 0 }),
  foe('contact-exploder', { hp: 1e5, speed: 0, contact: { ...bite, events: [{ ability: 'l2ability:bc-contact-splash', attack: 10, team: 'ally' }, { ability: 'l2ability:rt-blast', attack: 2, team: 'enemy' }] }, death: [{ kind: 'event', ability: 'l2ability:rt-blast', attack: 2 }] }),
  foe('contact-dot', { speed: 0, attack: 4, contact: { ability: 'l2ability:rt-poison', reach: 1.2 } }),
  foe('officer', { speed: 0, abilities: ['l2ability:bc-rally'] }),
  // ---- environment (B3) ----
  b('bprop', 'saw', { label: 'saw', defense: 'building', hp: 1e5, halfX: 0.6, halfZ: 0.3, attack: 1, contact: { ability: 'l2ability:rt-crash', reach: 1, every: 1 }, hittable: false, move: { kind: 'sway', amp: 2, period: 4 } }),
  b('bprop', 'boulder', { label: 'boulder', defense: 'building', hp: 1e5, halfX: 0.6, halfZ: 0.6, attack: 3, contact: { ability: 'l2ability:rt-crash', reach: 1 }, hittable: false, move: { kind: 'roll', speed: 3 } }),
  b('bprop', 'mine', { label: 'mine', defense: 'building', hp: 1e5, halfX: 0.3, halfZ: 0.3, attack: 3, hittable: false, trigger: { dist: 4, warn: 0.8, ability: 'l2ability:bc-mine', attack: 3, team: 'enemy' } }),
  b('bprop', 'crate', { label: 'crate', defense: 'building', hp: 2, halfX: 0.4, halfZ: 0.4, attack: 1, reward: { kind: 'troops', n: 4 } }),
  b('bprop', 'cage', { label: 'cage', defense: 'building', hp: 2, halfX: 0.4, halfZ: 0.4, attack: 1, reward: { kind: 'special', special: 'bspecial:medic' } }),
  // shutter (opens 1.2 s of every 3 s), lucky boxes (a blank that costs soldiers, an empty one), thief (drains add gates)
  b('bprop', 'shutter', { label: 'shutter', defense: 'building', hp: 1e5, halfX: 1, halfZ: 0.3, attack: 2, contact: { ability: 'l2ability:rt-crash', reach: 1 }, cycle: { period: 3, open: 1.2 } }),
  b('bprop', 'blank', { label: 'blank', defense: 'building', hp: 2, halfX: 0.4, halfZ: 0.4, attack: 1, reward: { kind: 'lose', n: 3 } }),
  b('bprop', 'empty', { label: 'empty', defense: 'building', hp: 2, halfX: 0.4, halfZ: 0.4, attack: 1, reward: { kind: 'none' } }),
  foe('thief', { hp: 1e5, speed: 0, drain: { reach: 3, frac: 0.5 } }),
  b('bzone', 'fire', { label: 'fire', ability: 'l2ability:bc-scorch', attack: 1, every: 0.5 }),
  // ---- bosses (B2) ----
  b('bboss', 'liner', { label: 'liner', defense: 'large', hp: 1e6, halfX: 1, depth: 0.6, attack: 4, slots: [{ ability: 'l2ability:bc-line', role: 'line', auto: false }], phases: [], patterns: [{ role: 'line', every: 2, warn: 1 }] }),
  b('bboss', 'coner', { label: 'coner', defense: 'large', hp: 1e6, halfX: 1, depth: 0.6, attack: 4, slots: [{ ability: 'l2ability:bc-cone', role: 'cone', auto: false }], phases: [], patterns: [{ role: 'cone', every: 2, warn: 1.2 }] }),
  b('bboss', 'lobber', { label: 'lobber', defense: 'large', hp: 1e6, halfX: 1, depth: 0.6, attack: 4, slots: [{ ability: 'l2ability:bc-lob', role: 'lob', auto: false }], phases: [], patterns: [{ role: 'lob', every: 2, warn: 0.5 }] }),
  b('bboss', 'charger', { label: 'charger', defense: 'large', hp: 1e6, halfX: 1, depth: 0.6, attack: 4, slots: [{ ability: 'l2ability:bc-ram', role: 'ram', auto: false }], phases: [], patterns: [{ role: 'ram', every: 3, warn: 1, kind: 'charge' }] }),
  b('bboss', 'caller', { label: 'caller', defense: 'large', hp: 1e6, halfX: 1, depth: 0.6, attack: 4, slots: [{ ability: 'l2ability:rt-slam', role: 'call', auto: false }], phases: [],
    patterns: [{ role: 'call', every: 2, warn: 0.5, kind: 'summon', foe: 'bfoe:walker', count: 3, spread: 1.5 }] }),
  b('bboss', 'mixer', { label: 'mixer', defense: 'large', hp: 1e6, halfX: 1, depth: 0.6, attack: 4, gap: 0.6, move: { speed: 2 },
    slots: [{ ability: 'l2ability:rt-slam', role: 'slam', auto: false }, { ability: 'l2ability:bc-line', role: 'line', auto: false }, { ability: 'l2ability:bc-cone', role: 'cone', auto: false }],
    phases: [], patterns: [{ role: 'slam', every: 0.5, warn: 1, weight: 3, repeat: { count: 2, gap: 1 } }, { role: 'line', every: 0.5, warn: 1, weight: 1 }, { role: 'cone', every: 0.5, warn: 1.2, weight: 1 }] }),
  b('bboss', 'phaser', { label: 'phaser', defense: 'large', hp: 600, halfX: 1, depth: 0.6, attack: 4,
    slots: [{ ability: 'l2ability:rt-slam', role: 'slam', auto: false }, { ability: 'l2ability:bc-line', role: 'line', auto: false }],
    phases: [{ below: 0.5, slots: [{ ability: 'l2ability:rt-slam', role: 'slam', auto: false }, { ability: 'l2ability:bc-line2', role: 'line', auto: false }], defense: 'shield', depth: 0.4, rate: 2 }],
    patterns: [{ role: 'slam', every: 0.4, warn: 2 }, { role: 'line', every: 0.4, warn: 2 }] }),
  b('bboss', 'brute', { label: 'brute', defense: 'large', hp: 1e6, halfX: 1, depth: 0.6, attack: 4, slots: [{ ability: 'l2ability:rt-slam', role: 'slam', auto: false }], phases: [],
    patterns: [{ role: 'slam', every: 0.5, warn: 1 }], stagger: { damage: 300, time: 2, push: 1.5 } }),
  b('bboss', 'liner2', { label: 'liner2', defense: 'large', hp: 1e6, halfX: 1, depth: 0.6, attack: 4, slots: [{ ability: 'l2ability:rt-slam', role: 'call', auto: false }], phases: [],
    patterns: [{ role: 'call', every: 2, warn: 0.5, kind: 'summon', foe: 'bfoe:walker', count: 5, spread: 4, line: { gaps: 1, rows: 2, dz: 1.5 } }] }),
  b('bpolicy', 'leapslam', { ability: 'l2ability:bc-leapslam', lossUnit: 'activation', threat: 'heavy', cause: 'leap' }),
  b('bpolicy', 'line', { ability: 'l2ability:bc-line', lossUnit: 'activation', threat: 'heavy', cause: 'boss' }),
  b('bpolicy', 'cone', { ability: 'l2ability:bc-cone', lossUnit: 'activation', threat: 'heavy', cause: 'boss' }),
  b('bpolicy', 'ram', { ability: 'l2ability:bc-ram', lossUnit: 'activation', threat: 'heavy', cause: 'boss' }),
  b('bpolicy', 'mine', { ability: 'l2ability:bc-mine', lossUnit: 'activation', threat: 'heavy', cause: 'mine' }),
  b('bpolicy', 'scorch', { ability: 'l2ability:bc-scorch', lossUnit: 'hit', threat: 'normal', cause: 'fire' }),
  // ---- modifiers on the new points (B5 / C) ----
  b('bmod', 'xslow', { label: 'xslow', maxLv: 1, effects: [{ kind: 'foe.move', value: [0.5] }] }),
  b('bmod', 'xrage', { label: 'xrage', maxLv: 1, effects: [{ kind: 'boss.rate', value: [2] }] }),
  b('bmod', 'xbonus', { label: 'xbonus', maxLv: 1, effects: [{ kind: 'gate.bonus', value: [3] }] }),
  b('bmod', 'xcross', { label: 'xcross', maxLv: 1, effects: [{ kind: 'field.cross', value: [1] }] }),
  b('bmod', 'xfire', { label: 'xfire', maxLv: 1, effects: [{ kind: 'facility.attack', value: [2] }] }),
  b('bmod', 'xwall', { label: 'xwall', maxLv: 1, effects: [{ kind: 'facility.dur', value: [2] }] }),
  // ---- kits using fieldAction (B5) ----
  b('bhero', 'puller', { label: 'puller', ability: 'l2ability:rt-medic', chargeMax: 10, chargePerSec: 100, cost: 10, cd: 1,
    actions: [{ kind: 'l2Activate', ability: 'l2ability:rt-medic' }, { kind: 'fieldAction', field: 'gatePull' }] }),
  b('bhero', 'guard', { label: 'guard', ability: 'l2ability:rt-medic', chargeMax: 10, chargePerSec: 100, cost: 10, cd: 1,
    actions: [{ kind: 'fieldAction', field: 'pathGuard', dist: 10 }] }),
  b('bsupport', 'xwallkit', { label: 'xwallkit', ability: 'l2ability:rt-medic', chargeMax: 10, chargePerSec: 1, cost: 10, cd: 1, passive: [{ mod: 'bmod:xwall' }] }),
  // ---- defence squad (C): contact losses ('foe') never enter the recovery pool, so they are facility-heal eligible ----
  b('bsquad', 'raid', { start: 20, nMax: 300, weapon: 'bweapon:carbine', label: 'raid', death: { minLoss: 3, frac: 0.2, chance: 1 }, escortMin: 0, pool: { exclude: ['foe'] } }),
  // ---- facilities (C): the 8 kinds from 4 behaviour kinds + data (bell / infirmary sit behind the line: no breach) ----
  b('bfacility', 'barricade', { label: 'barricade', attack: 1, behavior: { kind: 'barricade' }, dur: { value: 0.6, per: 'troops' } }),
  b('bfacility', 'tower', { label: 'tower', ability: 'l2ability:bc-tower', select: 'nearest', attack: 4, behavior: { kind: 'attack', mark: 2 }, dur: { value: 6, per: 'flat' }, breach: true }),
  b('bfacility', 'mg', { label: 'mg', ability: 'l2ability:bc-mg', select: 'nearest', attack: 1, behavior: { kind: 'attack', markFirst: true }, dur: { value: 6, per: 'flat' }, breach: true }),
  b('bfacility', 'mortar', { label: 'mortar', ability: 'l2ability:bc-mortar', select: 'densest', attack: 2, behavior: { kind: 'attack', minRange: 6 }, dur: { value: 6, per: 'flat' }, breach: true }),
  b('bfacility', 'lamp', { label: 'lamp', ability: 'l2ability:bc-lamp', attack: 1, behavior: { kind: 'attack' }, dur: { value: 6, per: 'flat' }, breach: true }),
  b('bfacility', 'magazine', { label: 'magazine', ability: 'l2ability:bc-supply', attack: 1, behavior: { kind: 'supply', every: 3 }, dur: { value: 6, per: 'flat' }, breach: true }),
  b('bfacility', 'bell', { label: 'bell', attack: 1, behavior: { kind: 'restore', below: 0.5, frac: 0.3 }, dur: { value: 6, per: 'flat' } }),
  b('bfacility', 'infirmary', { label: 'infirmary', attack: 1, behavior: { kind: 'restore', every: 1, frac: 0.1, budget: 0.3 }, dur: { value: 6, per: 'flat' } }),
];

export const contentOf = (o = {}) => e05aContent({ l2: [...BC_L2, ...(o.l2 ?? [])], battle: [...BC_BATTLE, ...(o.battle ?? [])] });
export { E5_BATTLE };

export function stageOf(o = {}) {
  const s = { speed: o.speed ?? 0, rows: o.rows ?? [], foes: o.foes ?? [], props: o.props ?? [], window: { ahead: o.ahead ?? 40, back: o.back ?? 4 } };
  for (const k of ['arenaZ', 'walls', 'pads', 'winds', 'zones']) if (o[k] !== undefined) s[k] = o[k];
  return s;
}
export function configOf(o = {}) {
  return { runId: o.runId ?? 'e05bc-test', seed: o.seed ?? 7, squad: o.squad ?? 'bsquad:still', stage: stageOf(o.stage), mode: o.mode ?? { win: 'none' },
    loadout: { specials: o.specials ?? [], facilities: o.facilities ?? [], specialCap: o.specialCap ?? 4, ...(o.hero ? { hero: o.hero } : {}), ...(o.supports ? { supports: o.supports } : {}) } };
}
