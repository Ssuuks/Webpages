// 전투 성장 V3의 공식과 계수. 새 본편 출격과 새 무한에서 forces.js·runtime.js가 읽어 실제 공격에 쓴다.
export const WORLD_UNIT_MM = 1000;
export const KILLS_PER_STEP = 100;
export const DISTANCE_MM_PER_STEP = 10000;
export const GROWTH_STEP_PCT = 5;
export const MAX_GROWTH_BONUS_PCT = 100;
// CD-BAL 6: growth pace per mode kind (config.mode.kind): kills or mm per step and the bonus per step (pct), same
// +100% ceiling. Endless keeps the CG-01 pace (its hero presets are balanced on it). A V3 campaign stage holds 10–57
// growth-eligible kills (set by its foe count) and 336–616 m to the boss, so the CG-01 pace left attack captains at +0%
// and defense captains at the cap from 200 m. Campaign: +10% per 5 kills or per 100 m — both near +40–50% at a typical
// boss; the attack ceiling (50 kills) only on the most crowded mid/late P02 stages, defense never (it would need 1 km).
export const GROWTH_PACE = Object.freeze({
  default: Object.freeze({kills: KILLS_PER_STEP, mm: DISTANCE_MM_PER_STEP, pct: GROWTH_STEP_PCT}),
  campaign: Object.freeze({kills: 5, mm: 100000, pct: 10}),
});
/** 모드별 전투 성장 속도표를 고른다. */
export const growthPace = kind => Object.hasOwn(GROWTH_PACE, kind) ? GROWTH_PACE[kind] : GROWTH_PACE.default;
export const maxGrowthStep = (pace = GROWTH_PACE.default) => MAX_GROWTH_BONUS_PCT / pace.pct;

export const HERO_GROWTH_ROLES = Object.freeze({
  'bhero:mungchi': 'operations', 'bhero:cat': 'operations', 'bhero:puppy': 'operations', 'bhero:click': 'operations',
  'bhero:nabi': 'attack', 'bhero:fox': 'attack', 'bhero:penguin': 'attack',
  'bhero:bori': 'defense', 'bhero:sprite': 'defense', 'bhero:newt': 'defense', 'bhero:eutteum': 'defense',
});
export const SPECIAL_DAMAGE_COEFFICIENTS = Object.freeze({
  'bspecial:sniper': 1, 'bspecial:rocket': 0.45, 'bspecial:flame': 0.25, 'bspecial:medic': 0,
});

// CD-BAL hero presets (V3 only): basic-slot coefficient per captain on top of the CG-01 role budget (heroDps), default 1.
// Compensates kits whose basic attack lands less often than the role budget assumes, measured on the standard presets:
// 모루(fox, 9 m) and 영차(newt, 10 m) are melee reach; 나비(nabi) snipes one target at a time; Below 1: 짤랑(puppy) hits up to
// eight foes three times per cast, each at the single-target budget, so its area basic is cut (2026-12-22, was 1.5).
// Applied by forces.desired.
export const HERO_DAMAGE_COEFFICIENTS = Object.freeze({ 'bhero:fox': 1.5, 'bhero:nabi': 1.5, 'bhero:newt': 2, 'bhero:puppy': 0.4 });
/** 영웅별 피해 계수(표에 없으면 1). */
export const heroDamageCoefficient = id => HERO_DAMAGE_COEFFICIENTS[id] ?? 1;

// Body gun trade-off, one table for every mode (2026-12-22): range stays with the gun, so the long rifle really fires
// slower and the short shotgun hits harder. `rate` multiplies the live fire rate (the catalog period cannot do this:
// attackForDps gives a slower period a bigger shot); `power` multiplies damage per shot.
// `bodies` (2026-12-26): attackForDps budgets one body per round, so a gun that pierces by itself would get the others for
// free. It divides the shot by the bodies' worth of damage one round deals to road foes (measured on 10 stages: 1.4 of the
// 2.44 a full pierce would give). Pierce ammo is a chosen upgrade and is not charged. Missing = 1.
export const BODY_WEAPON_TUNING = Object.freeze({
  'bweapon:rifle': Object.freeze({rate: 0.92, power: 1, bodies: 1}),
  'bweapon:shotgun': Object.freeze({rate: 1, power: 1.2, bodies: 1.4}),
});
const PLAIN_WEAPON = Object.freeze({rate: 1, power: 1, bodies: 1});
/** 본대 총별 전투 성장 보정값. */
export const bodyWeaponTuning = id => Object.hasOwn(BODY_WEAPON_TUNING, id) ? BODY_WEAPON_TUNING[id] : PLAIN_WEAPON;
/** Crowd bonus of a kit's basic attack (kit data `crowd`, V3 only), whole percent: 0 at the reference troops, `bonusPct` at
 *  `fullRatio` times them. It follows the live count, so losses lower it. Kits without `crowd` have none. */
export const crowdBonusPct = (crowd, n, reference) => !crowd || !(reference > 0) ? 0
  : Math.floor(crowd.bonusPct * Math.max(0, Math.min(1, (n / reference - 1) / (crowd.fullRatio - 1))) + 1e-9);

/** Unassigned captains have the temporary 0.20N budget, without a formal role. */
export const heroGrowthRole = id => Object.hasOwn(HERO_GROWTH_ROLES, id) ? HERO_GROWTH_ROLES[id] : null;
// First lifetime Peak crossings only. Percentages and seconds are trial tuning.
export const TROOP_PROMOTION_TRIAL = Object.freeze([
  Object.freeze({rank:1, threshold:100, name:'기관총병', pct:20, seconds:4}),
  Object.freeze({rank:2, threshold:500, name:'트랙터', pct:30, seconds:5}),
  Object.freeze({rank:3, threshold:1000, name:'전차', pct:50, seconds:6}),
]);
/** 최고 병력이 방금 넘은 병력 진급 단계를 찾는다. */
export function crossedTroopPromotion(previousPeak, peak){
  for(let i=TROOP_PROMOTION_TRIAL.length-1;i>=0;i--){
    const x=TROOP_PROMOTION_TRIAL[i];
    if(previousPeak<x.threshold&&peak>=x.threshold)return x;
  }
}
/** 문턱 병력 수로 진급 단계를 찾는다. */
export const troopPromotionTier = threshold => TROOP_PROMOTION_TRIAL.find(x=>x.threshold===threshold);
/** 지금 효과가 남아 있는 병력 진급 단계. */
export function activeTroopPromotion(growth,tick){
  const p=growth?.promotion;
  return p&&p.untilTick>tick?troopPromotionTier(p.threshold):null;
}
/** 병력 수와 보너스로 정하는 본대의 기준 초당 피해. */
export const bodyDps = (n, bonus = 0) => n * (1 + bonus);
/** 역할별 영웅 성장 단계(공격형은 처치 수, 방어형은 진군 거리). */
export const growthStep = (role, kills, mm, pace = GROWTH_PACE.default) => role === 'attack'
  ? Math.min(maxGrowthStep(pace), Math.floor(kills / pace.kills))
  : role === 'defense' ? Math.min(maxGrowthStep(pace), Math.floor(mm / pace.mm)) : 0;
export const growthMultiplier = (step, pace = GROWTH_PACE.default) => (100 + pace.pct * step) / 100;

/** 특수병의 기준 초당 피해(최고 병력 · 레벨 · 종류별 계수). */
export function specialDps({n, peak, level, id, bonus = 0}) {
  const coefficient = SPECIAL_DAMAGE_COEFFICIENTS[id] ?? 0;
  return n === 0 || level === 0 ? 0 : peak * (20 + 10 * level) / 100 * coefficient * (1 + bonus);
}

/** Basic slot only. No support damage, no permanent-level scaling, and no live modifiers read here. */
export function heroDps({n, peak, captain, kills = 0, mm = 0, cards = 0, bonus = 0, pace}) {
  if (!n || !captain) return 0;
  const role = heroGrowthRole(captain);
  const basis = role === 'attack' || role === 'defense' ? peak : n;
  const base = role === 'attack' ? (9 * n + 9 * peak) / 100
    : role === 'defense' ? (4 * n + 12 * peak) / 100 : n / 5;
  // Unassigned roles are not eligible for a role-specific card.
  return (base + (role === null ? 0 : basis * cards / 10)) * growthMultiplier(growthStep(role, kills, mm, pace), pace) * (1 + bonus);
}

/** 처치 성장에 한 마리를 더한다. 무리 좀비는 20분의 1이라, 20분의 1 단위로 맞춰 오차를 남기지 않는다. */
export const addKill = (kills, worth = 1) => Math.round((kills + worth) * 20) / 20;
export const killCount = n => Number.isFinite(n) && n >= 0 && n <= Number.MAX_SAFE_INTEGER / 20 && addKill(n, 0) === n;

/** 전투 성장 기록(처치 · 진군 거리)의 처음 값을 만든다. */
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
  return {eligibleKills: growth.eligibleKills, priorMm: distanceMm(growth), originZ, highZ: originZ, ...(growth.promotion?{promotion:growth.promotion}:{})};
}

/** `crowd` = {pct, max} of the live crowd bonus, for a captain whose kit has one. */
export function growthFacts(growth, squad, captain, pace = GROWTH_PACE.default, crowd = null) {
  const role = heroGrowthRole(captain), mm = distanceMm(growth);
  const step = growthStep(role, growth.eligibleKills, mm, pace);
  return {role, segmentStart: squad.segmentStart, segmentPeak: squad.segmentPeak, eligibleKills: growth.eligibleKills, distanceMm: mm, step,
    bonusPct: crowd ? crowd.pct : step * pace.pct, capped: crowd ? crowd.pct === crowd.max : step === maxGrowthStep(pace)};
}

/** Base single-target throughput excludes attack-speed buffs and bonus/rider effects. */
export function attackForDps(dps, ability) {
  const applications = ability.volley.count * ability.burst.count *
    (ability.delivery.kind === 'area' ? ability.delivery.pulses : 1);
  return dps * ability.period.value / (applications * ability.coefficient);
}
