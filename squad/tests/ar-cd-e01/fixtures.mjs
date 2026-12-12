// CD-E01 TEST-ONLY catalog. Not product content, not balance: every number here is an arbitrary fixture value.
// Ability/effect keys are fixture names; the engine never sees them except as opaque IDs.
import { compileL2Catalog } from '../../assets/battle/l2/contracts.js';

const d = (namespace, key, data) => ({ namespace, id: namespace + ':' + key, source: 'tests/ar-cd-e01/fixtures.mjs', data });
const S = v => ({ value: v, unit: 'Sec' });
const M = v => ({ value: v, unit: 'M' });
const MPS = v => ({ value: v, unit: 'MPerSec' });

// Attack classes are Catalog data (2026-12-12 user decision: SMG/light, rifle, shotgun, heavy, sniper -> 5x4).
export const ATTACK_CLASSES = ['light', 'rifle', 'shotgun', 'heavy', 'sniper'];
// Injected 5x4 table: distinct test multipliers per column so every combination is observable. NOT approved values.
export const TEST_AFFINITY = {
  light: { human: 1, shield: 0.9, large: 0.8, building: 0.7 },
  rifle: { human: 1.1, shield: 1.2, large: 1.15, building: 0.9 },
  shotgun: { human: 1.6, shield: 0.5, large: 0.4, building: 0.3 },
  heavy: { human: 0.6, shield: 1.1, large: 1.5, building: 2 },
  sniper: { human: 1.2, shield: 1.7, large: 1.3, building: 0.25 },
};
// User initial 5x4 candidates (2026-12-12): comparison/simulation values for the approved roles, NOT final balance.
export const INITIAL_AFFINITY = {
  light: { human: 1.1, shield: 0.9, large: 1.0, building: 1.0 },
  rifle: { human: 1.0, shield: 1.2, large: 1.2, building: 1.0 },
  shotgun: { human: 1.5, shield: 0.7, large: 1.0, building: 1.5 },
  heavy: { human: 0.8, shield: 1.2, large: 1.5, building: 1.5 },
  sniper: { human: 1.2, shield: 1.5, large: 1.3, building: 0.5 },
};
const rows = table => ({ rows: Object.entries(table).map(([a, r]) => ({ attack: 'l2attack:' + a, ...r })) });

const hp = (mode, basis, factor) => ({ kind: 'hp', mode, basis, factor });
export const effect = (key, data) => d('l2effect', key, { trigger: 'hit', to: 'target', ...data });
export function fixtureEffects() {
  return [
    effect('direct', { op: hp('damage', 'unit', 1) }),
    effect('mend', { op: hp('heal', 'unit', 1) }),
    effect('chill', { op: { kind: 'stat', stat: 'moveSpeed', multiplier: 0.4 }, duration: S(2), stacking: { policy: 'refresh', max: 1 } }),
    effect('burn', { op: hp('damage', 'attack', 0.05), duration: S(3), interval: S(0.5), stacking: { policy: 'refresh', max: 1 }, group: 'burn' }),
    effect('toxin', { op: hp('damage', 'unit', 0.5), duration: S(2), interval: S(0.5), stacking: { policy: 'refresh', max: 1 }, group: 'toxin' }),
    effect('stun', { op: { kind: 'restrict', move: true, attack: true }, duration: S(1), stacking: { policy: 'refresh', max: 1 }, limit: { perActivation: 1, targetCooldown: S(3) } }),
    effect('push', { op: { kind: 'displace', distance: M(2) } }),
    effect('execute', { op: { kind: 'execute' }, when: { kind: 'compare', metric: { kind: 'hp-ratio' }, op: 'lte', value: 0.25 }, chance: 0.5, limit: { perActivation: 1 } }),
    // Follow-up casts (ricochet on hit, spread on kill) and a grouped slow for the extended set.
    effect('bounce', { op: { kind: 'cast', ability: 'l2ability:ricochet-shot' } }),
    effect('spread', { trigger: 'kill', op: { kind: 'cast', ability: 'l2ability:frost-nova' } }),
    effect('frostbite', { op: { kind: 'stat', stat: 'moveSpeed', multiplier: 0.5 }, duration: S(2), stacking: { policy: 'refresh', max: 1 }, group: 'slow' }),
    effect('rally', { op: { kind: 'stat', stat: 'attack', multiplier: 1.5 }, duration: S(5), stacking: { policy: 'refresh', max: 1 } }),
  ];
}

const base = { coefficient: 1, period: S(1), range: M(20), targeting: { mode: 'forward' }, filter: 'hostile',
  volley: { count: 1, spreadDeg: 0 }, burst: { count: 1, interval: S(0) }, shape: { kind: 'single' } };
const proj = (speed, maxDistance, extra = {}) => ({ kind: 'projectile', speed: MPS(speed), radius: M(0.1), maxDistance: M(maxDistance), pierce: { maxTargets: 1, retain: 1 }, ...extra });
const area = (delay, pulses, interval, anchor) => ({ kind: 'area', delay: S(delay), pulses, interval: S(interval), anchor });
const attackRef = a => (a === undefined || a.includes(':') ? a : 'l2attack:' + a);
export const ability = (key, data) => {
  const x = { ...base, ...data };
  if (x.attackType === undefined) delete x.attackType; else x.attackType = attackRef(x.attackType);
  return d('l2ability', key, x);
};
const nearest = mode => ({ mode, select: 'nearest' });

/** The 18 required representative attacks (CD-E01 §6). Test definitions only.
 * coefficient = damage per projectile/pulse/instant application (E02-04): total = hits x unit, never split by shot count.
 * healgun/healzone heal HP entities only as NON-PRODUCT engine-semantics fixtures (2026-12-12 direction: no ally HP healing in the
 * product contract). healzone on a port target shows the product direction: a port 'heal' request (troop recovery owner). */
export function fixtureAbilities() {
  return [
    ability('pistol', { attackType: 'light', period: S(0.5), delivery: proj(30, 20), effects: ['l2effect:direct'] }),
    ability('rifle', { attackType: 'rifle', period: S(0.2), range: M(22), delivery: proj(40, 22), effects: ['l2effect:direct'] }),
    ability('machinegun', { attackType: 'light', coefficient: 0.3, period: S(0.08), range: M(22), volley: { count: 2, spreadDeg: 6 }, delivery: proj(45, 22), effects: ['l2effect:direct'] }),
    ability('burst', { attackType: 'light', coefficient: 1, period: S(1), burst: { count: 3, interval: S(0.1) }, delivery: proj(40, 20), effects: ['l2effect:direct'] }),
    ability('shotgun', { attackType: 'shotgun', coefficient: 0.7, range: M(8), volley: { count: 6, spreadDeg: 30 }, delivery: proj(25, 8), effects: ['l2effect:direct'] }),
    ability('sniper', { attackType: 'sniper', coefficient: 10, period: S(2), range: M(40), targeting: nearest('target'), delivery: proj(240, 40, { radius: M(0.05), pierce: { maxTargets: 3, retain: 0.5 } }), effects: ['l2effect:direct'] }),
    ability('rocket', { attackType: 'heavy', coefficient: 6, period: S(2), range: M(25), targeting: nearest('target'), delivery: proj(15, 25, { radius: M(0.2) }), shape: { kind: 'circle', radius: M(2.5), maxTargets: 8 }, effects: ['l2effect:direct'] }),
    ability('mortar', { attackType: 'heavy', coefficient: 6, period: S(3), range: M(30), targeting: nearest('point'), delivery: area(1.2, 1, 0, 'fixed'), shape: { kind: 'circle', radius: M(2), maxTargets: 8 }, effects: ['l2effect:direct'] }),
    ability('laser', { attackType: 'light', coefficient: 2, range: M(18), delivery: { kind: 'instant' }, shape: { kind: 'line', length: M(18), width: M(1), maxTargets: 6 }, effects: ['l2effect:direct'] }),
    ability('flamer', { attackType: 'light', coefficient: 0.5, period: S(1.5), range: M(6), delivery: area(0, 6, 0.25, 'source'), shape: { kind: 'cone', radius: M(6), angleDeg: 60, maxTargets: 8 }, effects: ['l2effect:direct', 'l2effect:burn'] }),
    ability('frost', { attackType: 'light', period: S(0.6), targeting: nearest('target'), delivery: proj(30, 20), effects: ['l2effect:direct', 'l2effect:chill'] }),
    ability('gas', { attackType: 'heavy', coefficient: 0.25, period: S(4), targeting: nearest('point'), delivery: area(0.5, 8, 0.5, 'fixed'), shape: { kind: 'circle', radius: M(3), maxTargets: 10 }, effects: ['l2effect:direct', 'l2effect:toxin'] }),
    ability('shock', { attackType: 'light', coefficient: 2, period: S(1.2), range: M(10), targeting: nearest('target'), delivery: { kind: 'instant' }, effects: ['l2effect:direct', 'l2effect:stun'] }),
    ability('impact', { attackType: 'heavy', coefficient: 3, period: S(2.5), range: M(4), targeting: { mode: 'self' }, delivery: { kind: 'instant' }, shape: { kind: 'circle', radius: M(4), maxTargets: 8 }, effects: ['l2effect:direct', 'l2effect:push'] }),
    ability('executioner', { attackType: 'sniper', coefficient: 2, period: S(1.5), range: M(30), targeting: nearest('target'), delivery: proj(60, 30), effects: ['l2effect:direct', 'l2effect:execute'] }),
    ability('healgun', { coefficient: 1, period: S(0.5), range: M(12), targeting: { mode: 'target', select: 'mostInjured' }, filter: 'friendly', delivery: proj(30, 12, { radius: M(0.2) }), effects: ['l2effect:mend'] }),
    ability('healzone', { coefficient: 0.1, period: S(5), range: M(5), targeting: { mode: 'self' }, filter: 'friendly', delivery: area(0, 5, 1, 'source'), shape: { kind: 'circle', radius: M(5), maxTargets: 10 }, effects: ['l2effect:mend'] }),
    ability('warcry', { coefficient: 0, period: S(10), range: M(6), targeting: { mode: 'self' }, filter: 'friendly', delivery: { kind: 'instant' }, shape: { kind: 'circle', radius: M(6), maxTargets: 10 }, effects: ['l2effect:rally'] }),
    // Generic enemy-side fixtures (contact bite, ranged spit). Same rules, different source data.
    ability('bite', { attackType: 'light', range: M(1), targeting: nearest('target'), delivery: { kind: 'instant' }, effects: ['l2effect:direct'] }),
    ability('spit', { attackType: 'heavy', period: S(1.5), range: M(15), targeting: nearest('target'), delivery: proj(12, 15), effects: ['l2effect:direct'] }),
    // Extended (CD-E02 re-review §3): guidance levels, point detonation, chain, follow-up casts. Fixture values only.
    ability('seeker', { attackType: 'heavy', coefficient: 4, period: S(1.5), range: M(25), targeting: nearest('target'), delivery: proj(14, 30, { radius: M(0.2), homing: { turnRateDeg: 90, onLost: 'straight' } }), shape: { kind: 'circle', radius: M(1.5), maxTargets: 6 }, effects: ['l2effect:direct'] }),
    ability('marksman', { attackType: 'sniper', coefficient: 8, period: S(1.5), range: M(40), targeting: nearest('target'), delivery: proj(120, 45, { radius: M(0.05), homing: { turnRateDeg: 1e5, onLost: 'expire' } }), effects: ['l2effect:direct'] }),
    ability('airburst', { attackType: 'heavy', coefficient: 4, period: S(2), range: M(25), targeting: nearest('point'), delivery: proj(20, 30, { radius: M(0.2) }), shape: { kind: 'circle', radius: M(2), maxTargets: 8 }, effects: ['l2effect:direct'] }),
    ability('chainshock', { attackType: 'light', coefficient: 2, period: S(1), range: M(12), targeting: nearest('target'), delivery: { kind: 'instant' }, chain: { jumps: 3, range: M(3), falloff: 0.5 }, effects: ['l2effect:direct'] }),
    ability('ricochet', { attackType: 'light', period: S(0.6), range: M(20), targeting: nearest('target'), delivery: proj(40, 20), effects: ['l2effect:direct', 'l2effect:bounce'] }),
    ability('ricochet-shot', { attackType: 'light', coefficient: 0.5, range: M(4), targeting: nearest('target'), delivery: { kind: 'instant' }, effects: ['l2effect:direct'] }),
    ability('harvester', { attackType: 'sniper', coefficient: 3, period: S(1), range: M(20), targeting: nearest('target'), delivery: { kind: 'instant' }, effects: ['l2effect:direct', 'l2effect:spread'] }),
    ability('frost-nova', { coefficient: 0, range: M(3), targeting: { mode: 'self' }, delivery: { kind: 'instant' }, shape: { kind: 'circle', radius: M(3), maxTargets: 8 }, effects: ['l2effect:frostbite'] }),
  ];
}
/** Extended combat-judgement set added by the re-review (guidance, detonation, chain, follow-up). */
export const EXTENDED = ['seeker', 'marksman', 'airburst', 'chainshock', 'ricochet', 'harvester'];
export const REPRESENTATIVE = ['pistol', 'rifle', 'machinegun', 'burst', 'shotgun', 'sniper', 'rocket', 'mortar', 'laser', 'flamer', 'frost', 'gas', 'shock', 'impact', 'executioner', 'healgun', 'healzone', 'warcry'];

export function fixtureDefinitions(extra = []) {
  return structuredClone([...ATTACK_CLASSES.map(a => d('l2attack', a, {})), d('l2affinity', 'test', rows(TEST_AFFINITY)), d('l2affinity', 'initial', rows(INITIAL_AFFINITY)),
    ...fixtureEffects(), ...fixtureAbilities(), ...extra]);
}
export function fixtureCatalog(extra = []) { return compileL2Catalog({ profile: 'fixture', definitions: fixtureDefinitions(extra) }); }
export const AFFINITY_ID = 'l2affinity:test';
export const INITIAL_AFFINITY_ID = 'l2affinity:initial';

/** Spawn spec helper with explicit full fields (the engine has no defaults). */
export function unitSpec(o = {}) {
  const port = o.vitals === 'port';
  const spec = { label: 'unit', team: 'enemy', defense: 'human', vitals: 'hp', hp: 100, maxHp: 100, x: 0, z: 10, r: 0.5,
    attack: 10, attackSpeed: 1, moveSpeed: 2, killable: true, displaceable: true, hittable: true, guidance: 'full', abilities: [], reactions: [], ...o };
  if (port) { delete spec.hp; delete spec.maxHp; if (!Object.hasOwn(o, 'portAffinity')) spec.portAffinity = 'l2'; } // CD-E04 S7: port input only (§6.14.3)
  return spec;
}
export const slot = (key, auto = true) => ({ ability: 'l2ability:' + key, auto });
