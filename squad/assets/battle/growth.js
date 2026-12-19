// CG-01/02: V3 budgets are calculated here but are not installed as live attacks.
export const WORLD_UNIT_MM = 1000;
export const KILLS_PER_STEP = 100;
export const DISTANCE_MM_PER_STEP = 10000;
export const MAX_GROWTH_STEP = 20;

export const HERO_GROWTH_ROLES = Object.freeze({
  'bhero:mungchi': 'operations', 'bhero:cat': 'operations', 'bhero:puppy': 'operations',
  'bhero:nabi': 'attack', 'bhero:fox': 'attack', 'bhero:penguin': 'attack',
  'bhero:bori': 'defense', 'bhero:sprite': 'defense', 'bhero:newt': 'defense',
});
export const SPECIAL_DAMAGE_COEFFICIENTS = Object.freeze({
  'bspecial:sniper': 1, 'bspecial:rocket': 0.45, 'bspecial:flame': 0.25, 'bspecial:medic': 0,
});

/** Unassigned captains have the temporary 0.20N budget, without a formal role. */
export const heroGrowthRole = id => Object.hasOwn(HERO_GROWTH_ROLES, id) ? HERO_GROWTH_ROLES[id] : null;
export const bodyDps = (n, bonus = 0) => n * (1 + bonus);
export const growthStep = (role, kills, mm) => role === 'attack'
  ? Math.min(MAX_GROWTH_STEP, Math.floor(kills / KILLS_PER_STEP))
  : role === 'defense' ? Math.min(MAX_GROWTH_STEP, Math.floor(mm / DISTANCE_MM_PER_STEP)) : 0;
export const growthMultiplier = step => (100 + 5 * step) / 100;

export function specialDps({n, peak, level, id, bonus = 0}) {
  const coefficient = SPECIAL_DAMAGE_COEFFICIENTS[id] ?? 0;
  return n === 0 || level === 0 ? 0 : peak * (20 + 10 * level) / 100 * coefficient * (1 + bonus);
}

/** Basic slot only. No support damage, no permanent-level scaling, and no live modifiers read here. */
export function heroDps({n, peak, captain, kills = 0, mm = 0, cards = 0, bonus = 0}) {
  if (!n || !captain) return 0;
  const role = heroGrowthRole(captain);
  const basis = role === 'attack' || role === 'defense' ? peak : n;
  const base = role === 'attack' ? (9 * n + 9 * peak) / 100
    : role === 'defense' ? (4 * n + 12 * peak) / 100 : n / 5;
  // Unassigned roles are not eligible for a role-specific card.
  return (base + (role === null ? 0 : basis * cards / 10)) * growthMultiplier(growthStep(role, kills, mm)) * (1 + bonus);
}

export function createGrowth(z = 0) {
  return {eligibleKills: 0, priorMm: 0, originZ: z, highZ: z};
}

/** Use a segment's net forward record, not per-tick rounded movement. */
export function distanceMm(growth) {
  const z = (growth.highZ - growth.originZ) * WORLD_UNIT_MM;
  // Movement is stored in world coordinates. Correct sub-micrometer floating point
  // drift at exact millimeter boundaries, not the real 9.999 m gameplay boundary.
  return growth.priorMm + Math.floor(z + 1e-7);
}

/** Rebase at the record even if the squad has retreated across the boundary. */
export function nextGrowthSegment(growth, z) {
  const originZ = Math.max(z, growth.highZ);
  return {eligibleKills: growth.eligibleKills, priorMm: distanceMm(growth), originZ, highZ: originZ};
}

export function growthFacts(growth, squad, captain) {
  const role = heroGrowthRole(captain), mm = distanceMm(growth);
  const step = growthStep(role, growth.eligibleKills, mm);
  return {role, segmentPeak: squad.segmentPeak, eligibleKills: growth.eligibleKills,
    distanceMm: mm, step, bonusPct: step * 5, capped: step === MAX_GROWTH_STEP};
}

/** Base single-target throughput excludes attack-speed buffs and bonus/rider effects. */
export function attackForDps(dps, ability) {
  const applications = ability.volley.count * ability.burst.count *
    (ability.delivery.kind === 'area' ? ability.delivery.pulses : 1);
  return dps * ability.period.value / (applications * ability.coefficient);
}
