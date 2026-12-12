// CD-E05-A TEST-ONLY allied content: representative modifiers (one per contribution point), a profile-axis weapon,
// levelled specials, a hero kit and a support kit built only from typed actions. Not product content, not balance:
// every number is an arbitrary fixture value. Layered on the E04 fixture catalog.
import { ability, effect } from '../ar-cd-e01/fixtures.mjs';
import { contentOf as e04Content, stageOf, grunts, SHOT_TABLE } from '../ar-cd-e04/content.mjs';

const S = v => ({ value: v, unit: 'Sec' }), M = v => ({ value: v, unit: 'M' }), MPS = v => ({ value: v, unit: 'MPerSec' });
const proj = (speed, dist, extra = {}) => ({ kind: 'projectile', speed: MPS(speed), radius: M(0.1), maxDistance: M(dist), pierce: { maxTargets: 1, retain: 1 }, ...extra });
const b = (namespace, key, data) => ({ namespace, id: namespace + ':' + key, source: 'tests/ar-cd-e05a/content.mjs', data });
const lane = { count: 1, spreadDeg: 0, lane: { from: 'body', pad: 0.42, jitter: 0.8 } };
export const RIDERS = Array.from({ length: 9 }, (_, i) => 'l2effect:e5-r' + (i + 1));

export const E5_L2 = [
  // Profile-axis template of the e5 rifle (pierce): same role, different delivery. Burst 1 as every body profile.
  ability('e5-pierce', { attackType: 'rifle', coefficient: 2, period: S(0.3), range: M(14), volley: lane, delivery: proj(40, 14, { pierce: { maxTargets: 3, retain: 1 } }), effects: ['l2effect:direct'] }),
  ability('e5-smg', { attackType: 'light', period: S(0.2), range: M(12), volley: lane, delivery: proj(40, 12), effects: ['l2effect:direct'] }),
  ability('e5-medic2', { coefficient: 1, period: S(2), range: M(2), targeting: { mode: 'self' }, filter: 'friendly', delivery: { kind: 'instant' }, shape: { kind: 'circle', radius: M(2), maxTargets: 4 }, effects: ['l2effect:mend'] }),
  ability('e5-long', { attackType: 'sniper', period: S(1), range: M(40), targeting: { mode: 'target', select: 'nearest' }, delivery: { kind: 'instant' }, effects: ['l2effect:direct'] }),
  ability('e5-slowgun', { attackType: 'rifle', period: S(3), range: M(14), delivery: proj(4, 14), effects: ['l2effect:direct'] }),
  ability('e5-slowgun2', { attackType: 'rifle', coefficient: 2, period: S(3), range: M(14), delivery: proj(4, 14), effects: ['l2effect:direct'] }),
  // Friendly targeted heal (a kit picks an ally by the ability's own filter, V1-07).
  ability('e5-aid', { coefficient: 2, period: S(0.5), range: M(5), targeting: { mode: 'target', select: 'nearest' }, filter: 'friendly', delivery: { kind: 'instant' }, effects: ['l2effect:mend'] }),
  ...RIDERS.map(id => effect(id.slice('l2effect:'.length), { op: { kind: 'stat', stat: 'moveSpeed', multiplier: 0.9 }, duration: S(1), stacking: { policy: 'refresh', max: 1 } })),
];

const lv = (...v) => v;
const mod = (key, maxLv, effects, extra = {}) => b('bmod', key, { label: key, maxLv, effects, ...extra });
const kit = (o = {}) => ({ label: 'kit', chargeMax: 100, chargePerSec: 50, cost: 50, cd: 1, ...o });
export const E5_BATTLE = [
  b('bweapon', 'e5rifle', { template: 'l2ability:rt-rifle', role: 'gun', profiles: [{ key: 'pierce', template: 'l2ability:e5-pierce' }], shotTable: SHOT_TABLE, shotAttack: [{ n: 1, value: 3 }, { n: 200, value: 6 }] }),
  b('bweapon', 'e5smg', { template: 'l2ability:e5-smg', role: 'gun', shotTable: SHOT_TABLE, shotAttack: [{ n: 1, value: 2 }, { n: 200, value: 4 }] }),
  b('bsquad', 'e5', { start: 10, nMax: 300, weapon: 'bweapon:e5rifle', label: 'e5', death: { minLoss: 3, frac: 0.2, chance: 1 }, escortMin: 0, pool: { exclude: ['wave'] } }),
  b('bspecial', 'lvmedic', { label: 'lvmedic', ability: 'l2ability:rt-medic', role: 'heal', policy: 'auto', attackScale: 0.5,
    levels: [{ ability: 'l2ability:e5-medic2', attackScale: 1 }, { attackScale: 2 }], fallback: 4 }),
  b('bspecial', 'lvgun', { label: 'lvgun', ability: 'l2ability:e5-slowgun', role: 'gun2', policy: 'auto', attackScale: 1, levels: [{ ability: 'l2ability:e5-slowgun2', attackScale: 1.5 }] }),
  b('bspecial', 'plain', { label: 'plain', ability: 'l2ability:rt-gunner', role: 'gunner', policy: 'targeted', select: 'densest', attackScale: 1 }),
  b('bspecial', 'longeye', { label: 'longeye', ability: 'l2ability:rt-medic', role: 'heal', policy: 'auto', attackScale: 1, levels: [{ ability: 'l2ability:e5-long', attackScale: 1 }] }),
  // One modifier per contribution point (declaration order = sorted id).
  mod('armor', 2, [{ kind: 'loss.reduce', value: lv(0.5, 0.75) }]),
  mod('shield', 1, [{ kind: 'loss.contact', value: lv(1) }]),
  mod('dodge', 1, [{ kind: 'loss.evade', value: lv(1) }], { uses: 2 }),
  mod('phoenix', 1, [{ kind: 'loss.revive', value: lv(6) }], { uses: 1 }),
  mod('guard', 1, [{ kind: 'death.guard', value: lv(1) }]),
  mod('regen', 1, [{ kind: 'heal.periodic', value: lv(3) }]),
  mod('medkit', 1, [{ kind: 'heal.mul', value: lv(2) }]),
  mod('recruit', 1, [{ kind: 'gain.mul', value: lv(2), causes: ['skill'] }]),
  mod('gatekeep', 1, [{ kind: 'gate.reduce', value: lv(0.5) }]),
  mod('swift', 1, [{ kind: 'move.mul', value: lv(2) }]),
  mod('power', 2, [{ kind: 'attack.mul', value: lv(2, 3), src: ['body'] }]),
  mod('haste', 1, [{ kind: 'attack.speed', value: lv(1.5), src: ['body', 'special'] }]),
  mod('frost', 2, [{ kind: 'attack.rider', ids: ['l2effect:chill', 'l2effect:burn'], src: ['body'] }]),
  mod('ammo', 1, [{ kind: 'attack.profile', key: 'pierce' }]),
  // Strong-build modifiers at the top of their admitted ranges (technical saturation, V1-04).
  mod('mega', 1, [{ kind: 'attack.mul', value: lv(1e6), src: ['body'] }]),
  mod('hyper', 1, [{ kind: 'attack.speed', value: lv(100), src: ['body'] }]),
  // Finite composition (V2-01): strong multipliers per point and a 0x one declared after them (sorted id order).
  mod('surge', 1, [{ kind: 'gain.mul', value: lv(100) }]),
  mod('tonic', 1, [{ kind: 'heal.mul', value: lv(100) }]),
  mod('jet', 1, [{ kind: 'move.mul', value: lv(10) }]),
  mod('zgain', 1, [{ kind: 'gain.mul', value: lv(0) }]),
  mod('zheal', 1, [{ kind: 'heal.mul', value: lv(0) }]),
  mod('zmove', 1, [{ kind: 'move.mul', value: lv(0) }]),
  mod('zmul', 1, [{ kind: 'attack.mul', value: lv(0), src: ['body'] }]),
  mod('rush', 1, [{ kind: 'attack.mul', value: lv(2), src: ['body'] }], { duration: 1 }),
  mod('capa', 1, [{ kind: 'attack.rider', ids: [RIDERS[0]], src: ['body'] }, { kind: 'attack.rider', ids: [RIDERS[1]], src: ['body'] }, { kind: 'attack.rider', ids: [RIDERS[2]], src: ['body'] }, { kind: 'attack.rider', ids: [RIDERS[3]], src: ['body'] }, { kind: 'attack.rider', ids: [RIDERS[4]], src: ['body'] }]),
  mod('capb', 1, [{ kind: 'attack.rider', ids: [RIDERS[5]], src: ['body'] }, { kind: 'attack.rider', ids: [RIDERS[6]], src: ['body'] }, { kind: 'attack.rider', ids: [RIDERS[7]], src: ['body'] }, { kind: 'attack.rider', ids: [RIDERS[8]], src: ['body'] }]),
  // Hero: one L2 activation first, then typed domain actions (troops, recruit) in declared order.
  b('bhero', 'chief', kit({ label: 'chief', ability: 'l2ability:rt-grenade', duration: 0.5,
    actions: [{ kind: 'l2Activate', ability: 'l2ability:rt-grenade' }, { kind: 'grantTroops', n: 5 }, { kind: 'recruitSpecial', special: 'bspecial:lvmedic' }] })),
  // Hero with only domain actions, auto when troops fall to half of the peak.
  b('bhero', 'saver', kit({ label: 'saver', ability: 'l2ability:rt-medic', cost: 10, chargeMax: 10, chargePerSec: 100, cd: 5,
    actions: [{ kind: 'grantTroops', n: 3 }], auto: { when: 'troopsBelow', frac: 0.5 } })),
  // Hero whose timed modifier pushes the body past the rider cap with capa+capb (riders saturate at MAX_RIDERS).
  b('bhero', 'overload', kit({ label: 'overload', ability: 'l2ability:rt-medic', cost: 10, chargeMax: 10, chargePerSec: 100, actions: [{ kind: 'timedModifier', mod: 'bmod:capb', duration: 2 }] })),
  // Support: kit passive (permanent kit instance) + auto timed modifier with a use cap.
  b('bsupport', 'drum', kit({ label: 'drum', ability: 'l2ability:rt-medic', cost: 10, chargeMax: 10, chargePerSec: 100, cd: 2, uses: 2,
    actions: [{ kind: 'timedModifier', mod: 'bmod:rush', duration: 0.5 }], auto: { when: 'ready' }, passive: [{ mod: 'bmod:armor' }] })),
  // Second support granting the SAME passive and timed mod: separate sources, separate instances (V1-01).
  b('bsupport', 'drum2', kit({ label: 'drum2', ability: 'l2ability:rt-medic', cost: 10, chargeMax: 10, chargePerSec: 100, cd: 2, uses: 2,
    actions: [{ kind: 'timedModifier', mod: 'bmod:rush', duration: 0.5 }], auto: { when: 'ready' }, passive: [{ mod: 'bmod:armor' }] })),
  // Hero healing an ally with a friendly targeted L2 ability (auto when a target exists).
  b('bhero', 'nurse', kit({ label: 'nurse', ability: 'l2ability:e5-aid', cost: 10, chargeMax: 10, chargePerSec: 100, cd: 0.5, auto: { when: 'target' } })),
  b('bsupport', 'sniper', kit({ label: 'sniper', ability: 'l2ability:e5-long', cost: 10, chargeMax: 10, chargePerSec: 100, cd: 1, auto: { when: 'target' } })),
];

export const contentOf = (o = {}) => e04Content({ l2: [...E5_L2, ...(o.l2 ?? [])], battle: [...E5_BATTLE, ...(o.battle ?? [])] });
export { stageOf, grunts };
export function configOf(o = {}) {
  return { runId: o.runId ?? 'e05a-test', seed: o.seed ?? 7, squad: o.squad ?? 'bsquad:e5', stage: stageOf(o.stage), mode: o.mode ?? { win: 'none' },
    loadout: { specials: o.specials ?? [], facilities: o.facilities ?? [], specialCap: o.specialCap ?? 4, ...(o.hero ? { hero: o.hero } : {}), ...(o.supports ? { supports: o.supports } : {}) } };
}
